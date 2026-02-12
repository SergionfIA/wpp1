import { pgTable, text, serial, integer, boolean, timestamp, jsonb, pgEnum } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === ENUMS ===
export const userRoleEnum = pgEnum("user_role", ["admin", "supervisor", "agent", "read_only"]);
export const conversationStatusEnum = pgEnum("conversation_status", ["open", "waiting", "solved"]);
export const messageTypeEnum = pgEnum("message_type", ["text", "image", "document", "audio", "template"]);

// === TABLES ===

// Companies (Tenants)
export const companies = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  whatsappPhoneId: text("whatsapp_phone_id"),
  whatsappWabaId: text("whatsapp_waba_id"),
  whatsappToken: text("whatsapp_token"),
  whatsappVerifyToken: text("whatsapp_verify_token"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Users
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  role: userRoleEnum("role").default("agent").notNull(),
  companyId: integer("company_id").references(() => companies.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Contacts (Customers)
export const contacts = pgTable("contacts", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  phone: text("phone").notNull(),
  name: text("name"),
  email: text("email"),
  tags: text("tags").array(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Queues
export const queues = pgTable("queues", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  name: text("name").notNull(),
  slaMinutes: integer("sla_minutes").default(60),
  color: text("color").default("#000000"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Conversations
export const conversations = pgTable("conversations", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  contactId: integer("contact_id").references(() => contacts.id).notNull(),
  assignedToId: integer("assigned_to_id").references(() => users.id),
  queueId: integer("queue_id").references(() => queues.id),
  status: conversationStatusEnum("status").default("open").notNull(),
  lastMessageAt: timestamp("last_message_at").defaultNow(),
  unreadCount: integer("unread_count").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

// Messages
export const messages = pgTable("messages", {
  id: serial("id").primaryKey(),
  conversationId: integer("conversation_id").references(() => conversations.id).notNull(),
  type: messageTypeEnum("type").default("text").notNull(),
  content: text("content").notNull(),
  fromMe: boolean("from_me").notNull(),
  whatsappMessageId: text("whatsapp_message_id"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Chatbot Flows
export const chatbotFlows = pgTable("chatbot_flows", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  name: text("name").notNull(),
  active: boolean("active").default(false),
  triggerKeyword: text("trigger_keyword"),
  nodes: jsonb("nodes").$type<any[]>().notNull(), // Stores the visual nodes
  edges: jsonb("edges").$type<any[]>().notNull(), // Stores the connections
  createdAt: timestamp("created_at").defaultNow(),
});

// Google Integrations
export const googleIntegrations = pgTable("google_integrations", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  calendarId: text("calendar_id"), // The specific calendar to sync
  credentials: jsonb("credentials"), // OAuth tokens
  createdAt: timestamp("created_at").defaultNow(),
});

// Appointments
export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").references(() => companies.id).notNull(),
  contactId: integer("contact_id").references(() => contacts.id).notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  title: text("title").notNull(),
  description: text("description"),
  googleEventId: text("google_event_id"),
  status: text("status").default("confirmed"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===
export const companiesRelations = relations(companies, ({ many }) => ({
  users: many(users),
  contacts: many(contacts),
  queues: many(queues),
  flows: many(chatbotFlows),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
  conversations: many(conversations),
}));

export const conversationsRelations = relations(conversations, ({ one, many }) => ({
  contact: one(contacts, { fields: [conversations.contactId], references: [contacts.id] }),
  assignedTo: one(users, { fields: [conversations.assignedToId], references: [users.id] }),
  queue: one(queues, { fields: [conversations.queueId], references: [queues.id] }),
  messages: many(messages),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  conversation: one(conversations, { fields: [messages.conversationId], references: [conversations.id] }),
}));

// === ZOD SCHEMAS ===
export const insertCompanySchema = createInsertSchema(companies).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertContactSchema = createInsertSchema(contacts).omit({ id: true, createdAt: true });
export const insertQueueSchema = createInsertSchema(queues).omit({ id: true, createdAt: true });
export const insertChatbotFlowSchema = createInsertSchema(chatbotFlows).omit({ id: true, createdAt: true });
export const insertAppointmentSchema = createInsertSchema(appointments).omit({ id: true, createdAt: true });
export const insertMessageSchema = createInsertSchema(messages).omit({ id: true, createdAt: true, whatsappMessageId: true });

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
