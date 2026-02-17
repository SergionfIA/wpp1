import { db } from "./db";
import {
  users,
  companies,
  contacts,
  queues,
  conversations,
  messages,
  chatbotFlows,
  appointments,
  googleIntegrations,
  quickReplies,
  clinics,
  calendarLinks,
  type User,
  type Company,
  type Contact,
  type Queue,
  type Conversation,
  type Message,
  type ChatbotFlow,
  type Appointment,
  type GoogleIntegration,
  type QuickReply,
  type Clinic,
  type CalendarLink,
  type InsertUser,
  type InsertCompany,
  type InsertContact,
  type InsertQueue,
  type InsertChatbotFlow,
  type InsertAppointment,
  type InsertQuickReply,
  type InsertClinic,
  type InsertCalendarLink,
} from "@shared/schema";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Usuários & Autenticação
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getUsersByCompany(companyId: number): Promise<User[]>;

  updateUser(id: number, data: Partial<InsertUser>): Promise<User>;
  deleteUser(id: number): Promise<void>;

  // Empresas
  getCompany(id: number): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  updateCompany(id: number, data: Partial<InsertCompany>): Promise<Company>;

  // Contatos
  getContact(id: number): Promise<Contact | undefined>;
  getContactByPhone(
    companyId: number,
    phone: string,
  ): Promise<Contact | undefined>;
  createContact(contact: InsertContact): Promise<Contact>;

  // Filas
  getQueues(companyId: number): Promise<Queue[]>;
  createQueue(queue: InsertQueue): Promise<Queue>;

  // Conversas
  getConversations(
    companyId: number,
    filters?: { status?: string; assignedToId?: number; queueId?: number },
  ): Promise<(Conversation & { contact: Contact; unreadCount: number })[]>;
  getConversation(
    id: number,
  ): Promise<
    (Conversation & { contact: Contact; messages: Message[] }) | undefined
  >;
  createConversation(
    conversation: Partial<Conversation> & {
      companyId: number;
      contactId: number;
    },
  ): Promise<Conversation>;
  updateConversation(
    id: number,
    data: Partial<Conversation>,
  ): Promise<Conversation>;

  // Mensagens
  createMessage(message: {
    conversationId: number;
    content: string;
    type: string;
    fromMe: boolean;
    whatsappMessageId?: string;
  }): Promise<Message>;
  getMessages(conversationId: number): Promise<Message[]>;

  deleteConversation(id: number): Promise<void>;

  // Chatbots
  getChatbotFlows(companyId: number): Promise<ChatbotFlow[]>;
  createChatbotFlow(flow: InsertChatbotFlow): Promise<ChatbotFlow>;
  updateChatbotFlow(
    id: number,
    data: Partial<InsertChatbotFlow>,
  ): Promise<ChatbotFlow>;
  deleteChatbotFlow(id: number): Promise<void>;

  // Respostas Rápidas
  getQuickReplies(companyId: number): Promise<QuickReply[]>;
  createQuickReply(reply: InsertQuickReply): Promise<QuickReply>;
  updateQuickReply(
    id: number,
    data: Partial<InsertQuickReply>,
  ): Promise<QuickReply>;
  deleteQuickReply(id: number): Promise<void>;

  // Clínicas
  getClinics(companyId: number): Promise<Clinic[]>;
  getClinic(id: number): Promise<Clinic | undefined>;
  createClinic(clinic: InsertClinic): Promise<Clinic>;
  updateClinic(id: number, data: Partial<InsertClinic>): Promise<Clinic>;
  deleteClinic(id: number): Promise<void>;

  // Vínculos Calendário
  getCalendarLinks(
    companyId: number,
  ): Promise<(CalendarLink & { clinic?: Clinic })[]>;
  createCalendarLink(link: InsertCalendarLink): Promise<CalendarLink>;
  updateCalendarLink(
    id: number,
    data: Partial<InsertCalendarLink>,
  ): Promise<CalendarLink>;
  deleteCalendarLink(id: number): Promise<void>;
  getCalendarLinkByClinic(clinicId: number): Promise<CalendarLink | undefined>;

  // Agendamentos
  createAppointment(appointment: InsertAppointment): Promise<Appointment>;
  getAppointments(companyId: number): Promise<Appointment[]>;

  // Dashboard Stats
  getDashboardStats(
    companyId: number,
  ): Promise<{ open: number; waiting: number; solved: number }>;
}

export class DatabaseStorage implements IStorage {
  // === USUÁRIOS ===
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsersByCompany(companyId: number): Promise<User[]> {
    return db.select().from(users).where(eq(users.companyId, companyId));
  }

  async updateUser(id: number, data: Partial<InsertUser>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(users).where(eq(users.id, id));
  }

  // === EMPRESAS ===
  async getCompany(id: number): Promise<Company | undefined> {
    const [company] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, id));
    return company;
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const [company] = await db
      .insert(companies)
      .values(insertCompany)
      .returning();
    return company;
  }

  async updateCompany(
    id: number,
    data: Partial<InsertCompany>,
  ): Promise<Company> {
    const [company] = await db
      .update(companies)
      .set(data)
      .where(eq(companies.id, id))
      .returning();
    return company;
  }

  // === CONTATOS ===
  async getContact(id: number): Promise<Contact | undefined> {
    const [contact] = await db
      .select()
      .from(contacts)
      .where(eq(contacts.id, id));
    return contact;
  }

  async getContactByPhone(
    companyId: number,
    phone: string,
  ): Promise<Contact | undefined> {
    const [contact] = await db
      .select()
      .from(contacts)
      .where(and(eq(contacts.companyId, companyId), eq(contacts.phone, phone)));
    return contact;
  }

  async createContact(insertContact: InsertContact): Promise<Contact> {
    const [contact] = await db
      .insert(contacts)
      .values(insertContact)
      .returning();
    return contact;
  }

  // === FILAS ===
  async getQueues(companyId: number): Promise<Queue[]> {
    return db.select().from(queues).where(eq(queues.companyId, companyId));
  }

  async createQueue(insertQueue: InsertQueue): Promise<Queue> {
    const [queue] = await db.insert(queues).values(insertQueue).returning();
    return queue;
  }

  // === CONVERSAS ===
  async getConversations(
    companyId: number,
    filters?: { status?: string; assignedToId?: number; queueId?: number },
  ): Promise<(Conversation & { contact: Contact; unreadCount: number })[]> {
    const conditions: any[] = [eq(conversations.companyId, companyId)];

    if (filters?.status) {
      conditions.push(eq(conversations.status, filters.status as any));
    }
    if (filters?.assignedToId) {
      conditions.push(eq(conversations.assignedToId, filters.assignedToId));
    }
    if (filters?.queueId) {
      conditions.push(eq(conversations.queueId, filters.queueId));
    }

    const results = await db
      .select({
        conversation: conversations,
        contact: contacts,
      })
      .from(conversations)
      .innerJoin(contacts, eq(conversations.contactId, contacts.id))
      .where(and(...conditions))
      .orderBy(desc(conversations.lastMessageAt));

    return results.map((r) => ({
      ...r.conversation,
      contact: r.contact,
      unreadCount: r.conversation.unreadCount || 0,
    }));
  }

  async getConversation(
    id: number,
  ): Promise<
    (Conversation & { contact: Contact; messages: Message[] }) | undefined
  > {
    const [result] = await db
      .select({
        conversation: conversations,
        contact: contacts,
      })
      .from(conversations)
      .innerJoin(contacts, eq(conversations.contactId, contacts.id))
      .where(eq(conversations.id, id));

    if (!result) return undefined;

    const msgs = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, id))
      .orderBy(messages.createdAt);

    return {
      ...result.conversation,
      contact: result.contact,
      messages: msgs,
    };
  }

  async createConversation(
    data: Partial<Conversation> & { companyId: number; contactId: number },
  ): Promise<Conversation> {
    const [conv] = await db
      .insert(conversations)
      .values({
        ...data,
        status: "aberto",
        unreadCount: 0,
      })
      .returning();
    return conv;
  }

  async updateConversation(
    id: number,
    data: Partial<Conversation>,
  ): Promise<Conversation> {
    const [conv] = await db
      .update(conversations)
      .set(data)
      .where(eq(conversations.id, id))
      .returning();
    return conv;
  }

  // === MENSAGENS ===
  async createMessage(data: {
    conversationId: number;
    content: string;
    type: string;
    fromMe: boolean;
    whatsappMessageId?: string;
  }): Promise<Message> {
    const [msg] = await db
      .insert(messages)
      .values({
        ...data,
        // @ts-ignore
        type: data.type,
      })
      .returning();

    // Atualiza timestamp da conversa e contador de não lidas
    await db
      .update(conversations)
      .set({
        lastMessageAt: new Date(),
        unreadCount: data.fromMe ? 0 : sql`${conversations.unreadCount} + 1`,
      })
      .where(eq(conversations.id, data.conversationId));

    return msg;
  }

  async getMessages(conversationId: number): Promise<Message[]> {
    return db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(messages.createdAt);
  }

  // === CHATBOTS ===
  async getChatbotFlows(companyId: number): Promise<ChatbotFlow[]> {
    return db
      .select()
      .from(chatbotFlows)
      .where(eq(chatbotFlows.companyId, companyId));
  }

  async createChatbotFlow(insertFlow: InsertChatbotFlow): Promise<ChatbotFlow> {
    const [flow] = await db.insert(chatbotFlows).values(insertFlow).returning();
    return flow;
  }

  async updateChatbotFlow(
    id: number,
    data: Partial<InsertChatbotFlow>,
  ): Promise<ChatbotFlow> {
    const [flow] = await db
      .update(chatbotFlows)
      .set(data)
      .where(eq(chatbotFlows.id, id))
      .returning();
    return flow;
  }

  async deleteChatbotFlow(id: number): Promise<void> {
    await db.delete(chatbotFlows).where(eq(chatbotFlows.id, id));
  }

  // === EXCLUIR CONVERSA ===
  async deleteConversation(id: number): Promise<void> {
    await db.delete(messages).where(eq(messages.conversationId, id));
    await db.delete(conversations).where(eq(conversations.id, id));
  }

  // === RESPOSTAS RÁPIDAS ===
  async getQuickReplies(companyId: number): Promise<QuickReply[]> {
    return db
      .select()
      .from(quickReplies)
      .where(eq(quickReplies.companyId, companyId));
  }

  async createQuickReply(data: InsertQuickReply): Promise<QuickReply> {
    const [reply] = await db.insert(quickReplies).values(data).returning();
    return reply;
  }

  async updateQuickReply(
    id: number,
    data: Partial<InsertQuickReply>,
  ): Promise<QuickReply> {
    const [reply] = await db
      .update(quickReplies)
      .set(data)
      .where(eq(quickReplies.id, id))
      .returning();
    return reply;
  }

  async deleteQuickReply(id: number): Promise<void> {
    await db.delete(quickReplies).where(eq(quickReplies.id, id));
  }

  // === CLÍNICAS ===
  async getClinics(companyId: number): Promise<Clinic[]> {
    return db.select().from(clinics).where(eq(clinics.companyId, companyId));
  }

  async getClinic(id: number): Promise<Clinic | undefined> {
    const [clinic] = await db.select().from(clinics).where(eq(clinics.id, id));
    return clinic;
  }

  async createClinic(data: InsertClinic): Promise<Clinic> {
    const [clinic] = await db.insert(clinics).values(data).returning();
    return clinic;
  }

  async updateClinic(id: number, data: Partial<InsertClinic>): Promise<Clinic> {
    const [clinic] = await db
      .update(clinics)
      .set(data)
      .where(eq(clinics.id, id))
      .returning();
    return clinic;
  }

  async deleteClinic(id: number): Promise<void> {
    await db.delete(calendarLinks).where(eq(calendarLinks.clinicId, id));
    await db.delete(clinics).where(eq(clinics.id, id));
  }

  // === VÍNCULOS CALENDÁRIO ===
  async getCalendarLinks(
    companyId: number,
  ): Promise<(CalendarLink & { clinic?: Clinic })[]> {
    const results = await db
      .select({
        link: calendarLinks,
        clinic: clinics,
      })
      .from(calendarLinks)
      .leftJoin(clinics, eq(calendarLinks.clinicId, clinics.id))
      .where(eq(calendarLinks.companyId, companyId));

    return results.map((r) => ({
      ...r.link,
      clinic: r.clinic || undefined,
    }));
  }

  async createCalendarLink(data: InsertCalendarLink): Promise<CalendarLink> {
    const [link] = await db.insert(calendarLinks).values(data).returning();
    return link;
  }

  async updateCalendarLink(
    id: number,
    data: Partial<InsertCalendarLink>,
  ): Promise<CalendarLink> {
    const [link] = await db
      .update(calendarLinks)
      .set(data)
      .where(eq(calendarLinks.id, id))
      .returning();
    return link;
  }

  async deleteCalendarLink(id: number): Promise<void> {
    await db.delete(calendarLinks).where(eq(calendarLinks.id, id));
  }

  async getCalendarLinkByClinic(
    clinicId: number,
  ): Promise<CalendarLink | undefined> {
    const [link] = await db
      .select()
      .from(calendarLinks)
      .where(eq(calendarLinks.clinicId, clinicId));
    return link;
  }

  // === AGENDAMENTOS ===
  async createAppointment(data: InsertAppointment): Promise<Appointment> {
    const [appt] = await db.insert(appointments).values(data).returning();
    return appt;
  }

  async getAppointments(companyId: number): Promise<Appointment[]> {
    return db
      .select()
      .from(appointments)
      .where(eq(appointments.companyId, companyId))
      .orderBy(desc(appointments.startTime));
  }

  // === DASHBOARD ===
  async getDashboardStats(
    companyId: number,
  ): Promise<{ open: number; waiting: number; solved: number }> {
    const open = await db
      .select({ count: sql<number>`count(*)` })
      .from(conversations)
      .where(
        and(
          eq(conversations.companyId, companyId),
          eq(conversations.status, "aberto"),
        ),
      );
    const waiting = await db
      .select({ count: sql<number>`count(*)` })
      .from(conversations)
      .where(
        and(
          eq(conversations.companyId, companyId),
          eq(conversations.status, "aguardando"),
        ),
      );
    const solved = await db
      .select({ count: sql<number>`count(*)` })
      .from(conversations)
      .where(
        and(
          eq(conversations.companyId, companyId),
          eq(conversations.status, "resolvido"),
        ),
      );

    return {
      open: Number(open[0]?.count || 0),
      waiting: Number(waiting[0]?.count || 0),
      solved: Number(solved[0]?.count || 0),
    };
  }
}

export const storage = new DatabaseStorage();
