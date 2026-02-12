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
  // === AUTH SETUP ===
  const SessionStore = MemoryStore(session);
  app.use(
    session({
      secret: process.env.SESSION_SECRET || "dev_secret",
      resave: false,
      saveUninitialized: false,
      store: new SessionStore({
        checkPeriod: 86400000,
      }),
      cookie: { secure: app.get("env") === "production" },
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

  // === AUTH ROUTES ===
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
    // Verify token verification
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    // In a real app, check against company.whatsappVerifyToken
    // For MVP/Demo, we assume a static token or check against first company
    if (mode === "subscribe" && token === "my_verify_token") {
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  });

  app.post("/api/webhook/meta", async (req, res) => {
    // Handle incoming messages
    // Simplified logic for MVP:
    // 1. Extract phone number and message
    // 2. Find/Create contact
    // 3. Create message in DB
    // 4. (Optional) Trigger chatbot logic
    try {
      const entry = req.body.entry?.[0];
      const changes = entry?.changes?.[0];
      const value = changes?.value;
      const message = value?.messages?.[0];

      if (message) {
        const from = message.from; // Phone number
        const text = message.text?.body || "";
        const type = message.type;
        const companyId = 1; // Default to first company for demo

        // Find/Create Contact
        let contact = await storage.getContactByPhone(companyId, from);
        if (!contact) {
          contact = await storage.createContact({
            companyId,
            phone: from,
            name: value?.contacts?.[0]?.profile?.name || from,
            tags: ["New"],
          });
        }

        // Find/Create Conversation
        let conversations = await storage.getConversations(companyId, { status: "open" });
        // Filter by contact manually since storage method is simplified
        let conversation = conversations.find(c => c.contactId === contact!.id);
        
        if (!conversation) {
          conversation = await storage.createConversation({
            companyId,
            contactId: contact.id,
            status: "open",
          });
        }

        // Save Message
        await storage.createMessage({
          conversationId: conversation.id,
          content: text,
          type: type === "text" ? "text" : "image", // simplified mapping
          fromMe: false,
          whatsappMessageId: message.id
        });

        // TODO: Trigger Chatbot Logic here
      }
      res.sendStatus(200);
    } catch (err) {
      console.error("Webhook Error:", err);
      res.sendStatus(500);
    }
  });


  // === API ROUTES ===
  
  // Middleware to check auth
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
      res.status(400).json({ message: "Error creating user" });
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
    if (!conversation) return res.status(404).json({ message: "Not found" });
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
    // @ts-ignore
    const flow = await storage.createChatbotFlow({ ...req.body, companyId: req.user.companyId });
    res.status(201).json(flow);
  });

  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const stats = await storage.getDashboardStats(req.user.companyId);
    // Mock active agents for now
    res.json({ ...stats, activeAgents: 3 });
  });

  // === SEED DATA ===
  await seed();

  return httpServer;
}

async function seed() {
  const existingUser = await storage.getUserByUsername("admin");
  if (!existingUser) {
    // Create Company
    const company = await storage.createCompany({
      name: "Demo Corp",
      whatsappPhoneId: "123456",
      whatsappVerifyToken: "my_verify_token"
    });

    // Create Admin
    const adminPassword = await hashPassword("admin");
    await storage.createUser({
      username: "admin",
      password: adminPassword,
      name: "System Admin",
      role: "admin",
      companyId: company.id
    });

    // Create Agent
    const agentPassword = await hashPassword("agent");
    const agent = await storage.createUser({
      username: "agent",
      password: agentPassword,
      name: "Support Agent",
      role: "agent",
      companyId: company.id
    });

    // Create Queue
    await storage.createQueue({
      companyId: company.id,
      name: "Support",
      slaMinutes: 60,
      color: "#3b82f6"
    });

    // Create Contact
    const contact = await storage.createContact({
      companyId: company.id,
      phone: "5511999999999",
      name: "John Doe",
      tags: ["VIP"],
    });

    // Create Conversation
    const conv = await storage.createConversation({
      companyId: company.id,
      contactId: contact.id,
      status: "open",
      assignedToId: agent.id
    });

    // Create Messages
    await storage.createMessage({
      conversationId: conv.id,
      content: "Hello, I need help with my invoice.",
      type: "text",
      fromMe: false
    });

    await storage.createMessage({
      conversationId: conv.id,
      content: "Hi John! Sure, I can help you with that. Can you send me the invoice number?",
      type: "text",
      fromMe: true
    });

    // Create Chatbot Flow
    await storage.createChatbotFlow({
      companyId: company.id,
      name: "Welcome Flow",
      active: true,
      triggerKeyword: "hi",
      nodes: [
        { id: "1", type: "message", content: "Welcome to Demo Corp! How can we help?", position: { x: 100, y: 100 } },
        { id: "2", type: "menu", content: "1. Support\n2. Sales", position: { x: 100, y: 200 } }
      ],
      edges: [
        { id: "e1-2", source: "1", target: "2" }
      ]
    });
  }
}
