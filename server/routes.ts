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
  app: Express,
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
    }),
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
    }),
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

        const allConversations = await storage.getConversations(companyId, {
          status: "aberto",
        });
        const existingConv = allConversations.find(
          (c) => c.contactId === contact!.id,
        );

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
          whatsappMessageId: message.id,
        });

        if (type === "text" && text) {
          const company = await storage.getCompany(companyId);
          const { processChatbotMessage } = await import("./chatbot-engine");

          const sendWhatsAppReply = async (replyText: string) => {
            if (company?.whatsappToken && company?.whatsappPhoneId) {
              try {
                await fetch(
                  `https://graph.facebook.com/v18.0/${company.whatsappPhoneId}/messages`,
                  {
                    method: "POST",
                    headers: {
                      Authorization: `Bearer ${company.whatsappToken}`,
                      "Content-Type": "application/json",
                    },
                    body: JSON.stringify({
                      messaging_product: "whatsapp",
                      to: from,
                      type: "text",
                      text: { body: replyText },
                    }),
                  },
                );
              } catch (sendErr) {
                console.error("Erro ao enviar resposta WhatsApp:", sendErr);
              }
            }
          };

          await processChatbotMessage(
            storage,
            companyId,
            from,
            text,
            conversationId,
            sendWhatsAppReply,
          );
        }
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
      const user = await storage.createUser({
        ...req.body,
        password: hashedPassword,
        companyId: req.user.companyId,
      });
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
    const queue = await storage.createQueue({
      ...req.body,
      companyId: req.user.companyId,
    });
    res.status(201).json(queue);
  });

  app.get(api.conversations.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const conversations = await storage.getConversations(
      req.user.companyId,
      req.query,
    );
    res.json(conversations);
  });

  app.get(api.conversations.get.path, requireAuth, async (req, res) => {
    const conversation = await storage.getConversation(Number(req.params.id));
    if (!conversation)
      return res.status(404).json({ message: "Não encontrado" });
    res.json(conversation);
  });

  app.patch(api.conversations.update.path, requireAuth, async (req, res) => {
    const conversation = await storage.updateConversation(
      Number(req.params.id),
      req.body,
    );
    res.json(conversation);
  });

  app.post(api.messages.create.path, requireAuth, async (req, res) => {
    const message = await storage.createMessage({
      conversationId: Number(req.params.conversationId),
      content: req.body.content,
      type: req.body.type,
      fromMe: true,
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
      const flow = await storage.createChatbotFlow({
        ...req.body,
        companyId: req.user.companyId,
      });
      res.status(201).json(flow);
    } catch (err) {
      res.status(400).json({ message: "Erro ao criar fluxo de chatbot" });
    }
  });

  app.patch("/api/chatbots/:id", requireAuth, async (req, res) => {
    try {
      const flow = await storage.updateChatbotFlow(
        Number(req.params.id),
        req.body,
      );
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
      const reply = await storage.createQuickReply({
        ...req.body,
        companyId: req.user.companyId,
      });
      res.status(201).json(reply);
    } catch (err) {
      res.status(400).json({ message: "Erro ao criar resposta rápida" });
    }
  });

  app.patch("/api/quick-replies/:id", requireAuth, async (req, res) => {
    try {
      const reply = await storage.updateQuickReply(
        Number(req.params.id),
        req.body,
      );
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

  // === CLÍNICAS ===
  app.get(api.clinics.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const result = await storage.getClinics(req.user.companyId);
    res.json(result);
  });

  app.post(api.clinics.create.path, requireAuth, async (req, res) => {
    try {
      // @ts-ignore
      const clinic = await storage.createClinic({
        ...req.body,
        companyId: req.user.companyId,
      });
      res.status(201).json(clinic);
    } catch (err) {
      res.status(400).json({ message: "Erro ao criar clinica" });
    }
  });

  app.patch("/api/clinics/:id", requireAuth, async (req, res) => {
    try {
      const clinic = await storage.updateClinic(
        Number(req.params.id),
        req.body,
      );
      res.json(clinic);
    } catch (err) {
      res.status(400).json({ message: "Erro ao atualizar clinica" });
    }
  });

  app.delete("/api/clinics/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteClinic(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ message: "Erro ao excluir clinica" });
    }
  });

  // === GOOGLE CALENDAR ===
  app.get(api.calendar.listCalendars.path, requireAuth, async (req, res) => {
    try {
      const { listCalendars } = await import("./google-calendar");
      const calendars = await listCalendars();
      res.json(calendars);
    } catch (err: any) {
      res
        .status(500)
        .json({ message: err.message || "Erro ao listar calendarios" });
    }
  });

  app.get(api.calendar.links.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const links = await storage.getCalendarLinks(req.user.companyId);
    res.json(links);
  });

  app.post(api.calendar.createLink.path, requireAuth, async (req, res) => {
    try {
      // @ts-ignore
      const link = await storage.createCalendarLink({
        ...req.body,
        companyId: req.user.companyId,
      });
      res.status(201).json(link);
    } catch (err) {
      res.status(400).json({ message: "Erro ao vincular calendario" });
    }
  });

  app.delete("/api/calendar/links/:id", requireAuth, async (req, res) => {
    try {
      await storage.deleteCalendarLink(Number(req.params.id));
      res.sendStatus(204);
    } catch (err) {
      res.status(400).json({ message: "Erro ao desvincular calendario" });
    }
  });

  app.get(
    "/api/calendar/availability/:clinicId",
    requireAuth,
    async (req, res) => {
      try {
        const clinicId = Number(req.params.clinicId);
        const date =
          (req.query as any).date || new Date().toISOString().split("T")[0];

        const clinic = await storage.getClinic(clinicId);
        if (!clinic)
          return res.status(404).json({ message: "Clinica nao encontrada" });

        const link = await storage.getCalendarLinkByClinic(clinicId);
        if (!link)
          return res
            .status(404)
            .json({ message: "Calendario nao vinculado a esta clinica" });

        const { getAvailableSlots } = await import("./google-calendar");
        const slots = await getAvailableSlots(
          link.calendarId,
          date,
          clinic.startTime,
          clinic.endTime,
          clinic.breakStartTime,
          clinic.breakEndTime,
          clinic.slotDurationMinutes || 30,
        );
        res.json(slots);
      } catch (err: any) {
        res
          .status(500)
          .json({ message: err.message || "Erro ao buscar disponibilidade" });
      }
    },
  );

  // === AGENDAMENTOS ===
  app.get(api.appointments.list.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const appts = await storage.getAppointments(req.user.companyId);
    res.json(appts);
  });

  app.post(api.appointments.create.path, requireAuth, async (req, res) => {
    try {
      const {
        clinicId,
        contactName,
        contactCompany,
        contactPhone,
        startTime,
        endTime,
      } = req.body;

      const clinic = await storage.getClinic(clinicId);
      if (!clinic)
        return res.status(404).json({ message: "Clinica nao encontrada" });

      const link = await storage.getCalendarLinkByClinic(clinicId);
      if (!link)
        return res.status(404).json({ message: "Calendario nao vinculado" });

      // @ts-ignore
      let contact = await storage.getContactByPhone(
        req.user.companyId,
        contactPhone,
      );
      if (!contact) {
        // @ts-ignore
        contact = await storage.createContact({
          companyId: req.user.companyId,
          phone: contactPhone,
          name: contactName,
        });
      }

      const { createCalendarEvent } = await import("./google-calendar");
      const description = `Nome: ${contactName}\nEmpresa: ${contactCompany}\nTelefone: ${contactPhone}`;
      const eventResult = await createCalendarEvent(
        link.calendarId,
        `Consulta - ${contactName} (${contactCompany})`,
        description,
        startTime,
        endTime,
      );

      const appointment = await storage.createAppointment({
        // @ts-ignore
        companyId: req.user.companyId,
        contactId: contact.id,
        startTime: new Date(startTime),
        endTime: new Date(endTime),
        title: `Consulta - ${contactName}`,
        description,
        googleEventId: eventResult.eventId,
        status: "confirmado",
      });

      res.status(201).json(appointment);
    } catch (err: any) {
      res
        .status(500)
        .json({ message: err.message || "Erro ao criar agendamento" });
    }
  });

  app.get(api.dashboard.stats.path, requireAuth, async (req, res) => {
    // @ts-ignore
    const stats = await storage.getDashboardStats(req.user.companyId);
    res.json({ ...stats, activeAgents: 3 });
  });

  app.get("/api/guide/chatbot-pdf", requireAuth, async (req, res) => {
    const PDFDocument = (await import("pdfkit")).default;
    const doc = new PDFDocument({ size: "A4", margin: 50 });

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=guia-chatbot-fluxos.pdf",
    );
    doc.pipe(res);

    const primaryColor = "#2563eb";
    const darkColor = "#1e293b";
    const grayColor = "#64748b";

    doc.rect(0, 0, doc.page.width, 120).fill(primaryColor);
    doc
      .fillColor("#ffffff")
      .fontSize(28)
      .font("Helvetica-Bold")
      .text("Guia do Construtor de Fluxos", 50, 35);
    doc
      .fontSize(14)
      .font("Helvetica")
      .text("Como montar chatbots automatizados", 50, 72);

    doc
      .fillColor(darkColor)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("1. Introducao", 50, 150);
    doc
      .fontSize(11)
      .font("Helvetica")
      .fillColor(grayColor)
      .text(
        "O Construtor de Fluxos permite criar chatbots visuais que respondem automaticamente as mensagens dos clientes no WhatsApp. Voce pode montar fluxos arrastando blocos (nos) e conectando-os para criar conversas interativas.",
        50,
        178,
        { width: 495, lineGap: 4 },
      );

    doc
      .fillColor(darkColor)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("2. Tipos de Nos (Blocos)", 50, 250);

    const nodeTypes = [
      {
        name: "Mensagem",
        color: "#3b82f6",
        desc: "Envia uma mensagem de texto ao cliente. Use para saudacoes, informacoes e respostas.",
      },
      {
        name: "Menu",
        color: "#10b981",
        desc: "Exibe opcoes numeradas para o cliente escolher. Ex: 1. Suporte  2. Vendas  3. Financeiro",
      },
      {
        name: "Condicao",
        color: "#f59e0b",
        desc: "Cria uma bifurcacao no fluxo baseada em uma regra. Ex: Se horario comercial, siga caminho A.",
      },
      {
        name: "Acao",
        color: "#8b5cf6",
        desc: "Executa uma acao automatica como transferir para fila, marcar tag ou agendar reuniao.",
      },
    ];

    let yPos = 280;
    nodeTypes.forEach((nt) => {
      doc.rect(50, yPos, 8, 50).fill(nt.color);
      doc
        .fillColor(darkColor)
        .fontSize(13)
        .font("Helvetica-Bold")
        .text(nt.name, 68, yPos + 5);
      doc
        .fillColor(grayColor)
        .fontSize(10)
        .font("Helvetica")
        .text(nt.desc, 68, yPos + 22, { width: 475, lineGap: 3 });
      yPos += 65;
    });

    doc
      .fillColor(darkColor)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("3. Como Criar um Fluxo", 50, yPos + 15);

    const steps = [
      "Acesse o menu Chatbots na barra lateral.",
      'Clique em "Novo Fluxo" e de um nome ao seu chatbot.',
      'Defina a palavra-chave de ativacao (ex: "oi", "menu", "ajuda").',
      'Clique em "Editor" para abrir o construtor visual.',
      "Na barra lateral do editor, clique no tipo de no desejado para adiciona-lo.",
      "Arraste os nos pela area de trabalho segurando o icone de arraste.",
      "Clique no texto do no para editar seu conteudo.",
      "Para conectar nos: clique no botao de conexao de um no, depois clique no no de destino.",
      'Clique em "Salvar Fluxo" para guardar suas alteracoes.',
    ];

    yPos += 45;
    steps.forEach((step, i) => {
      doc
        .fillColor(primaryColor)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text(`${i + 1}.`, 50, yPos);
      doc
        .fillColor(darkColor)
        .fontSize(11)
        .font("Helvetica")
        .text(step, 70, yPos, { width: 475 });
      yPos += 22;
    });

    doc.addPage();

    doc
      .fillColor(darkColor)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("4. Exemplo Pratico: Fluxo de Atendimento", 50, 50);

    doc
      .fillColor(grayColor)
      .fontSize(11)
      .font("Helvetica")
      .text(
        "Veja abaixo um exemplo de fluxo completo de atendimento ao cliente:",
        50,
        78,
        { width: 495, lineGap: 4 },
      );

    const exampleSteps = [
      {
        type: "Mensagem",
        content: '"Ola! Bem-vindo ao nosso atendimento. Como posso ajudar?"',
        color: "#3b82f6",
      },
      {
        type: "Menu",
        content:
          '"1. Suporte Tecnico\\n2. Financeiro\\n3. Vendas\\n4. Falar com atendente"',
        color: "#10b981",
      },
      {
        type: "Condicao",
        content:
          '"Se opcao = 1 -> ir para Suporte\\nSe opcao = 2 -> ir para Financeiro\\nSe opcao = 4 -> Transferir"',
        color: "#f59e0b",
      },
      {
        type: "Acao",
        content: '"Transferir conversa para a fila de Suporte Tecnico"',
        color: "#8b5cf6",
      },
      {
        type: "Mensagem",
        content:
          '"Voce foi transferido para nossa equipe. Um atendente respondera em breve!"',
        color: "#3b82f6",
      },
    ];

    yPos = 115;
    exampleSteps.forEach((step, i) => {
      doc.rect(70, yPos, 430, 48).lineWidth(1).strokeColor(step.color).stroke();
      doc.rect(70, yPos, 6, 48).fill(step.color);
      doc
        .fillColor(darkColor)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text(`Passo ${i + 1} - ${step.type}`, 86, yPos + 8);
      doc
        .fillColor(grayColor)
        .fontSize(10)
        .font("Helvetica")
        .text(step.content, 86, yPos + 24, { width: 400 });
      if (i < exampleSteps.length - 1) {
        doc
          .fillColor("#cbd5e1")
          .fontSize(16)
          .text("|", 283, yPos + 48);
        doc.text("v", 282, yPos + 56);
      }
      yPos += 72;
    });

    doc
      .fillColor(darkColor)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("5. Dicas Importantes", 50, yPos + 20);

    const tips = [
      "Sempre comece o fluxo com um no de Mensagem de boas-vindas.",
      "Use nos de Menu para oferecer opcoes claras e numeradas ao cliente.",
      "Conecte todos os nos - um no sem conexao nao sera executado.",
      "Teste a palavra-chave de ativacao enviando mensagem no WhatsApp.",
      "Use nos de Acao para transferir para filas ou atendentes humanos.",
      "Voce pode ter multiplos fluxos com palavras-chave diferentes.",
      "Ative/desative fluxos usando o botao de toggle na pagina de Chatbots.",
      "Use Respostas Rapidas (/ no chat) para templates de mensagens frequentes.",
    ];

    yPos += 50;
    tips.forEach((tip) => {
      doc
        .fillColor(primaryColor)
        .fontSize(10)
        .font("Helvetica")
        .text("\u2022", 55, yPos);
      doc
        .fillColor(darkColor)
        .fontSize(10)
        .font("Helvetica")
        .text(tip, 70, yPos, { width: 475 });
      yPos += 20;
    });

    doc
      .fillColor(darkColor)
      .fontSize(20)
      .font("Helvetica-Bold")
      .text("6. Respostas Rapidas (Tags)", 50, yPos + 20);

    yPos += 50;
    doc
      .fillColor(grayColor)
      .fontSize(11)
      .font("Helvetica")
      .text(
        "As Respostas Rapidas sao mensagens pre-definidas que voce pode usar durante o atendimento:",
        50,
        yPos,
        { width: 495, lineGap: 4 },
      );

    yPos += 35;
    const qrSteps = [
      "Va em Configuracoes > Respostas Rapidas.",
      'Clique em "Nova Resposta" e preencha titulo, atalho e mensagem.',
      'Na Caixa de Entrada, clique no icone de raio ou digite "/" seguido do atalho.',
      "Selecione a resposta desejada e ela sera inserida no campo de mensagem.",
    ];

    qrSteps.forEach((step, i) => {
      doc
        .fillColor(primaryColor)
        .fontSize(11)
        .font("Helvetica-Bold")
        .text(`${i + 1}.`, 50, yPos);
      doc
        .fillColor(darkColor)
        .fontSize(11)
        .font("Helvetica")
        .text(step, 70, yPos, { width: 475 });
      yPos += 22;
    });

    doc.rect(0, doc.page.height - 50, doc.page.width, 50).fill("#f1f5f9");
    doc
      .fillColor(grayColor)
      .fontSize(9)
      .font("Helvetica")
      .text(
        "Guia do Construtor de Fluxos - Gerado automaticamente pela plataforma",
        50,
        doc.page.height - 35,
        { align: "center", width: 495 },
      );

    doc.end();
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
      whatsappVerifyToken: "my_verify_token",
    });

    const adminPassword = await hashPassword("admin");
    await storage.createUser({
      username: "admin",
      password: adminPassword,
      name: "Administrador do Sistema",
      role: "admin",
      companyId: company.id,
    });

    const agentPassword = await hashPassword("atendente");
    const agent = await storage.createUser({
      username: "atendente",
      password: agentPassword,
      name: "Atendente de Suporte",
      role: "atendente",
      companyId: company.id,
    });

    await storage.createQueue({
      companyId: company.id,
      name: "Suporte",
      slaMinutes: 60,
      color: "#3b82f6",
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
      assignedToId: agent.id,
    });

    await storage.createMessage({
      conversationId: conv.id,
      content: "Olá, preciso de ajuda com minha fatura.",
      type: "texto",
      fromMe: false,
    });

    await storage.createMessage({
      conversationId: conv.id,
      content:
        "Olá João! Com certeza, posso te ajudar. Pode me enviar o número da fatura?",
      type: "texto",
      fromMe: true,
    });

    await storage.createChatbotFlow({
      companyId: company.id,
      name: "Fluxo de Boas-vindas",
      active: true,
      triggerKeyword: "oi",
      nodes: [
        {
          id: "1",
          type: "message",
          content: "Bem-vindo à Empresa Demo! Como podemos ajudar?",
          position: { x: 100, y: 100 },
        },
        {
          id: "2",
          type: "menu",
          content: "1. Suporte\n2. Vendas",
          position: { x: 100, y: 200 },
        },
      ] as any,
      edges: [{ id: "e1-2", source: "1", target: "2" }] as any,
    });

    await storage.createChatbotFlow({
      companyId: company.id,
      name: "Agendamento de Consultas",
      active: true,
      triggerKeyword: "agendar,agendamento,consulta,marcar",
      nodes: [
        {
          id: "1",
          type: "agendamento",
          content:
            "Fluxo automatico de agendamento. O chatbot ira listar clinicas, datas, horarios disponiveis, coletar dados do paciente e criar o evento no Google Calendar.",
          position: { x: 100, y: 100 },
        },
      ] as any,
      edges: [] as any,
    });
  }
}
