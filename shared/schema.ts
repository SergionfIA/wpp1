import {
  pgTable,
  text,
  serial,
  integer,
  boolean,
  timestamp,
  jsonb,
  pgEnum,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === ENUMS ===
export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "supervisor",
  "atendente",
  "leitura",
]);
export const conversationStatusEnum = pgEnum("conversation_status", [
  "aberto",
  "aguardando",
  "resolvido",
]);
export const messageTypeEnum = pgEnum("message_type", [
  "texto",
  "imagem",
  "documento",
  "audio",
  "template",
]);

// === TABLES ===

// Empresas (Tenants)
export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  whatsappPhoneId: text("whatsapp_phone_id"),
  whatsappWabaId: text("whatsapp_waba_id"),
  whatsappToken: text("whatsapp_token"),
  whatsappVerifyToken: text("whatsapp_verify_token"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Usuários
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: userRoleEnum("role").default("atendente").notNull(),
  active: boolean("active").default(true).notNull(),
  companyId: integer("company_id").references(() => companies.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Contatos (Clientes)
export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  phone: text("phone").notNull(),
  name: text("name"),
  email: text("email"),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Filas
export const queues = pgTable("queues", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  name: text("name").notNull(),
  slaMinutes: integer("sla_minutes").default(60),
  color: text("color").default("#000000"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Conversas
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  contactId: integer("contact_id")
    .references(() => contacts.id)
    .notNull(),
  assignedToId: integer("assigned_to_id").references(() => users.id),
  queueId: integer("queue_id").references(() => queues.id),
  status: conversationStatusEnum("status").default("aberto").notNull(),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  unreadCount: integer("unread_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Mensagens
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id")
    .references(() => conversations.id)
    .notNull(),
  type: messageTypeEnum("type").default("texto").notNull(),
  content: text("content").notNull(),
  fromMe: boolean("from_me").notNull(),
  whatsappMessageId: text("whatsapp_message_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Fluxos do Chatbot
export const chatbotFlows = pgTable("chatbot_flows", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  name: text("name").notNull(),
  active: boolean("active").default(false),
  triggerKeyword: text("trigger_keyword"),
  nodes: jsonb("nodes").$type<any[]>().notNull(),
  edges: jsonb("edges").$type<any[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Integrações Google
export const googleIntegrations = pgTable("google_integrations", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  calendarId: text("calendar_id"),
  credentials: jsonb("credentials"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Agendamentos
export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  contactId: integer("contact_id")
    .references(() => contacts.id)
    .notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  googleEventId: text("google_event_id"),
  status: text("status").default("confirmado"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Clínicas
export const clinics = pgTable("clinics", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  name: text("name").notNull(),
  address: text("address"),
  startTime: text("start_time").notNull(),
  breakStartTime: text("break_start_time"),
  breakEndTime: text("break_end_time"),
  endTime: text("end_time").notNull(),
  slotDurationMinutes: integer("slot_duration_minutes").default(30),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Vínculos Google Calendar <-> Clínica
export const calendarLinks = pgTable("calendar_links", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  clinicId: integer("clinic_id")
    .references(() => clinics.id)
    .notNull(),
  calendarId: text("calendar_id").notNull(),
  calendarName: text("calendar_name"),
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Respostas Rápidas (Tags com mensagens pré-definidas)
export const quickReplies = pgTable("quick_replies", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id")
    .references(() => companies.id)
    .notNull(),
  title: text("title").notNull(),
  content: text("content").notNull(),
  shortcut: text("shortcut"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELAÇÕES ===
export const companiesRelations = relations(companies, ({ many }) => ({
  users: many(users),
  contacts: many(contacts),
  queues: many(queues),
  flows: many(chatbotFlows),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, {
    fields: [users.companyId],
    references: [companies.id],
  }),
  conversations: many(conversations),
}));

export const conversationsRelations = relations(
  conversations,
  ({ one, many }) => ({
    contact: one(contacts, {
      fields: [conversations.contactId],
      references: [contacts.id],
    }),
    assignedTo: one(users, {
      fields: [conversations.assignedToId],
      references: [users.id],
    }),
    queue: one(queues, {
      fields: [conversations.queueId],
      references: [queues.id],
    }),
    messages: many(messages),
  }),
);

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, {
    fields: [messages.conversationId],
    references: [conversations.id],
  }),
}));

// === ZOD SCHEMAS ===
export const insertCompanySchema = createInsertSchema(companies).omit({
  id: true,
  createdAt: true,
});
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});
export const insertContactSchema = createInsertSchema(contacts).omit({
  id: true,
  createdAt: true,
});
export const insertQueueSchema = createInsertSchema(queues).omit({
  id: true,
  createdAt: true,
});
export const insertChatbotFlowSchema = createInsertSchema(chatbotFlows).omit({
  id: true,
  createdAt: true,
});
export const insertAppointmentSchema = createInsertSchema(appointments).omit({
  id: true,
  createdAt: true,
});
export const insertMessageSchema = createInsertSchema(messages).omit({
  id: true,
  createdAt: true,
  whatsappMessageId: true,
});
export const insertClinicSchema = createInsertSchema(clinics).omit({
  id: true,
  createdAt: true,
});
export const insertCalendarLinkSchema = createInsertSchema(calendarLinks).omit({
  id: true,
  createdAt: true,
});
export const insertQuickReplySchema = createInsertSchema(quickReplies).omit({
  id: true,
  createdAt: true,
});

// === TYPES ===
export type Company = typeof companies.$inferSelect;
export type User = typeof users.$inferSelect;
export type Contact = typeof contacts.$inferSelect;
export type Queue = typeof queues.$inferSelect;
export type Conversation = typeof conversations.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type ChatbotFlow = typeof chatbotFlows.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type GoogleIntegration = typeof googleIntegrations.$inferSelect;
export type Clinic = typeof clinics.$inferSelect;
export type CalendarLink = typeof calendarLinks.$inferSelect;
export type QuickReply = typeof quickReplies.$inferSelect;

export type InsertClinic = z.infer<typeof insertClinicSchema>;
export type InsertCalendarLink = z.infer<typeof insertCalendarLinkSchema>;
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertContact = z.infer<typeof insertContactSchema>;
export type InsertQueue = z.infer<typeof insertQueueSchema>;
export type InsertChatbotFlow = z.infer<typeof insertChatbotFlowSchema>;
export type InsertAppointment = z.infer<typeof insertAppointmentSchema>;
export type InsertMessage = z.infer<typeof insertMessageSchema>;
export type InsertQuickReply = z.infer<typeof insertQuickReplySchema>;
