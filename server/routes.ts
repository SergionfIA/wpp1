import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import session from "express-session";
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import MemoryStore from "memorystore";

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedPasswordBuf = Buffer.from(hashed, "hex");
  const suppliedPasswordBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedPasswordBuf, suppliedPasswordBuf);
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // === CONFIGURAÇÃO DE SESSÃO ===
  app.set("trust proxy", 1);
  const SessionStore = MemoryStore(session);
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "dev_secret",
      resave: false,
      saveUninitialized: false,
      store: new SessionStore({
        checkPeriod: 86400000,
      }),
      cookie: {
        secure: app.get("env") === "production",
        sameSite: "lax",
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user) return done(null, false);
        const isValid = await comparePasswords(password, user.password);
        if (!isValid) return done(null, false);
        return done(null, user);
      } catch (err) {
        return done(err);
      }
    })
  );

  passport.serializeUser((user: any, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (err) {
      done(err);
    }
  });

  // === ROTAS DE AUTENTICAÇÃO ===
  app.post(api.auth.login.path, passport.authenticate("local"), (req, res) => {
    res.json(req.user);
  });

  app.post(api.auth.logout.path, (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get(api.auth.me.path, (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    res.json(req.user);
  });

  // === WEBHOOK (Meta WhatsApp) ===
  app.get("/api/webhook/meta", (req, res) => {
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === "my_verify_token") {
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  });

  app.post("/api/webhook/meta", async (req, res) => {
    try {
      const entry = req.body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const message = value?.messages?.[0];

      if (message) {
        const from = message.from;
        const text = message.text?.body || "";
        const type = message.type;
        const companyId = 1;

        let contact = await storage.getContactByPhone(companyId, from);
        if (!contact) {
          contact = await storage.createContact({
            companyId,
            phone: from,
            name: value?.contacts?.[0]?.profile?.name || from,
            tags: ["Novo"],
          });
        }

        const allConversations = await storage.getConversations(companyId, { status: "aberto" });
        const existingConv = allConversations.find(c => c.contactId === contact!.id);
        
        let conversationId: number;
        if (!existingConv) {
          const newConv = await storage.createConversation({
            companyId,
            contactId: contact.id,
            status: "aberto",
          });
          conversationId = newConv.id;
        } else {
          conversationId = existingConv.id;
        }

        await storage.createMessage({
          conversationId,
          content: text,
          type: type === "text" ? "texto" : "imagem",
          fromMe: false,
          whatsappMessageId: message.id
        });
      }
      res.sendStatus(200);
    } catch (err) {
      console.error("Webhook Error:", err);
      res.sendStatus(500);
    }
  });


  // === ROTAS DA API ===
  
  const requireAuth = (req: any, res: any, next: any) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    next();
  };

  app.get(api.company.get.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const company = await storage.getCompany(req.user.companyId);
    res.json(company);
  });

  app.patch(api.company.update.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const company = await storage.updateCompany(req.user.companyId, req.body);
    res.json(company);
  });

  app.get(api.users.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const users = await storage.getUsersByCompany(req.user.companyId);
    res.json(users);
  });

  app.post(api.users.create.path, requireAuth, async (req, res) => {
    try {
      // @ts-ignore
      const hashedPassword = await hashPassword(req.body.password);
      // @ts-ignore
      const user = await storage.createUser({ ...req.body, password: hashedPassword, companyId: req.user.companyId });
      res.status(201).json(user);
    } catch (err) {
      res.status(400).json({ message: "Erro ao criar usuário" });
    }
  });

  app.get(api.queues.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const queues = await storage.getQueues(req.user.companyId);
    res.json(queues);
  });

  app.post(api.queues.create.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const queue = await storage.createQueue({ ...req.body, companyId: req.user.companyId });
    res.status(201).json(queue);
  });

  app.get(api.conversations.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const conversations = await storage.getConversations(req.user.companyId, req.query);
    res.json(conversations);
  });

  app.get(api.conversations.get.path, requireAuth, async (req, res) => {
    const conversation = await storage.getConversation(Number(req.params.id));
    if (!conversation) return res.status(404).json({ message: "Não encontrado" });
    res.json(conversation);
  });

  app.patch(api.conversations.update.path, requireAuth, async (req, res) => {
    const conversation = await storage.updateConversation(Number(req.params.id), req.body);
    res.json(conversation);
  });

  app.post(api.messages.create.path, requireAuth, async (req, res) => {
    const message = await storage.createMessage({
      conversationId: Number(req.params.conversationId),
      content: req.body.content,
      type: req.body.type,
      fromMe: true
    });
    res.status(201).json(message);
  });

  app.get(api.chatbots.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const flows = await storage.getChatbotFlows(req.user.companyId);
    res.json(flows);
  });

  app.post(api.chatbots.create.path, requireAuth, async (req, res) => {
    try {
      // @ts-ignore
      const flow = await storage.createChatbotFlow({ ...req.body, companyId: req.user.companyId });
      res.status(201).json(flow);
    } catch (err) {
      res.status(400).json({ message: "Erro ao criar fluxo de chatbot" });
    }
  });

  app.patch("/api/chatbots/:id", requireAuth, async (req, res) => {
    try {
      const flow = await storage.updateChatbotFlow(Number(req.params.id), req.body);
      res.json(flow);
    } catch (err) {
      res.status(400).json({ message: "Erro ao atualizar fluxo" });
    }
  });

  app.delete("/api/chatbots/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteChatbotFlow(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ message: "Erro ao excluir fluxo" });
    }
  });

  app.patch("/api/users/:id", requireAuth, async (req, res) => {
    try {
      const updateData: any = { ...req.body };
      if (updateData.password) {
        updateData.password = await hashPassword(updateData.password);
      }
      const user = await storage.updateUser(Number(req.params.id), updateData);
      res.json(user);
    } catch (err) {
      res.status(400).json({ message: "Erro ao atualizar usuário" });
    }
  });

  app.delete("/api/users/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteUser(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ message: "Erro ao excluir usuário" });
    }
  });

  app.delete("/api/conversations/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteConversation(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ message: "Erro ao excluir conversa" });
    }
  });

  // === RESPOSTAS RÁPIDAS ===
  app.get(api.quickReplies.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const replies = await storage.getQuickReplies(req.user.companyId);
    res.json(replies);
  });

  app.post(api.quickReplies.create.path, requireAuth, async (req, res) => {
    try {
      // @ts-ignore
      const reply = await storage.createQuickReply({ ...req.body, companyId: req.user.companyId });
      res.status(201).json(reply);
    } catch (err) {
      res.status(400).json({ message: "Erro ao criar resposta rápida" });
    }
  });

  app.patch("/api/quick-replies/:id", requireAuth, async (req, res) => {
    try {
      const reply = await storage.updateQuickReply(Number(req.params.id), req.body);
      res.json(reply);
    } catch (err) {
      res.status(400).json({ message: "Erro ao atualizar resposta rápida" });
    }
  });

  app.delete("/api/quick-replies/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteQuickReply(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ message: "Erro ao excluir resposta rápida" });
    }
  });

  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const stats = await storage.getDashboardStats(req.user.companyId);
    res.json({ ...stats, activeAgents: 3 });
  });

  await seed();

  return httpServer;
}

async function seed() {
  const existingUser = await storage.getUserByUsername("admin");
  if (!existingUser) {
    const company = await storage.createCompany({
      name: "Empresa Demo",
      whatsappPhoneId: "123456",
      whatsappVerifyToken: "my_verify_token"
    });

    const adminPassword = await hashPassword("admin");
    await storage.createUser({
      username: "admin",
      password: adminPassword,
      name: "Administrador do Sistema",
      role: "admin",
      companyId: company.id
    });

    const agentPassword = await hashPassword("atendente");
    const agent = await storage.createUser({
      username: "atendente",
      password: agentPassword,
      name: "Atendente de Suporte",
      role: "atendente",
      companyId: company.id
    });

    await storage.createQueue({
      companyId: company.id,
      name: "Suporte",
      slaMinutes: 60,
      color: "#3b82f6"
    });

    const contact = await storage.createContact({
      companyId: company.id,
      phone: "5511999999999",
      name: "João Silva",
      tags: ["VIP"],
    });

    const conv = await storage.createConversation({
      companyId: company.id,
      contactId: contact.id,
      status: "aberto",
      assignedToId: agent.id
    });

    await storage.createMessage({
      conversationId: conv.id,
      content: "Olá, preciso de ajuda com minha fatura.",
      type: "texto",
      fromMe: false
    });

    await storage.createMessage({
      conversationId: conv.id,
      content: "Olá João! Com certeza, posso te ajudar. Pode me enviar o número da fatura?",
      type: "texto",
      fromMe: true
    });

    await storage.createChatbotFlow({
      companyId: company.id,
      name: "Fluxo de Boas-vindas",
      active: true,
      triggerKeyword: "oi",
      nodes: [
        { id: "1", type: "message", content: "Bem-vindo à Empresa Demo! Como podemos ajudar?", position: { x: 100, y: 100 } },
        { id: "2", type: "menu", content: "1. Suporte\n2. Vendas", position: { x: 100, y: 200 } }
      ] as any,
      edges: [
        { id: "e1-2", source: "1", target: "2" }
      ] as any
    });
  }
}
