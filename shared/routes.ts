import { z } from "zod";
import {
  insertUserSchema,
  insertCompanySchema,
  insertContactSchema,
  insertQueueSchema,
  insertChatbotFlowSchema,
  insertAppointmentSchema,
  insertQuickReplySchema,
  insertClinicSchema,
  insertCalendarLinkSchema,
  users,
  companies,
  contacts,
  queues,
  conversations,
  messages,
  chatbotFlows,
  quickReplies,
  clinics,
  calendarLinks,
  appointments,
} from "./schema";

// Schemas de erro compartilhados
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  internal: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

export const api = {
  // === AUTH & USUÁRIO ===
  auth: {
    login: {
      method: "POST" as const,
      path: "/api/login" as const,
      input: z.object({
        username: z.string(),
        password: z.string(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: "POST" as const,
      path: "/api/logout" as const,
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: "GET" as const,
      path: "/api/user" as const,
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
  },

  // === EMPRESA ===
  company: {
    get: {
      method: "GET" as const,
      path: "/api/company" as const,
      responses: {
        200: z.custom<typeof companies.$inferSelect>(),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/company" as const,
      input: insertCompanySchema.partial(),
      responses: {
        200: z.custom<typeof companies.$inferSelect>(),
      },
    },
  },

  // === USUÁRIOS (EQUIPE) ===
  users: {
    list: {
      method: "GET" as const,
      path: "/api/users" as const,
      responses: {
        200: z.array(z.custom<typeof users.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/users" as const,
      input: insertUserSchema.omit({ companyId: true }),
      responses: {
        201: z.custom<typeof users.$inferSelect>(),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/users/:id" as const,
      input: z.object({
        name: z.string().optional(),
        role: z
          .enum(["admin", "supervisor", "atendente", "leitura"])
          .optional(),
        password: z.string().optional(),
        active: z.boolean().optional(),
      }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/users/:id" as const,
      responses: {
        204: z.void(),
      },
    },
  },

  // === FILAS ===
  queues: {
    list: {
      method: "GET" as const,
      path: "/api/queues" as const,
      responses: {
        200: z.array(z.custom<typeof queues.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/queues" as const,
      input: insertQueueSchema,
      responses: {
        201: z.custom<typeof queues.$inferSelect>(),
      },
    },
  },

  // === CONVERSAS ===
  conversations: {
    list: {
      method: "GET" as const,
      path: "/api/conversations" as const,
      input: z
        .object({
          status: z.enum(["aberto", "aguardando", "resolvido"]).optional(),
          assignedToMe: z.string().optional(),
          queueId: z.string().optional(),
        })
        .optional(),
      responses: {
        200: z.array(
          z.custom<
            typeof conversations.$inferSelect & {
              contact: typeof contacts.$inferSelect;
              lastMessage?: typeof messages.$inferSelect;
              unreadCount: number;
            }
          >(),
        ),
      },
    },
    get: {
      method: "GET" as const,
      path: "/api/conversations/:id" as const,
      responses: {
        200: z.custom<
          typeof conversations.$inferSelect & {
            contact: typeof contacts.$inferSelect;
            messages: (typeof messages.$inferSelect)[];
          }
        >(),
        404: errorSchemas.notFound,
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/conversations/:id" as const,
      input: z.object({
        status: z.enum(["aberto", "aguardando", "resolvido"]).optional(),
        assignedToId: z.number().nullable().optional(),
        queueId: z.number().nullable().optional(),
      }),
      responses: {
        200: z.custom<typeof conversations.$inferSelect>(),
      },
    },
  },

  // === EXCLUIR CONVERSA ===
  conversationDelete: {
    delete: {
      method: "DELETE" as const,
      path: "/api/conversations/:id" as const,
      responses: {
        204: z.void(),
      },
    },
  },

  // === MENSAGENS ===
  messages: {
    create: {
      method: "POST" as const,
      path: "/api/conversations/:conversationId/messages" as const,
      input: z.object({
        content: z.string(),
        type: z
          .enum(["texto", "imagem", "documento", "template"])
          .default("texto"),
      }),
      responses: {
        201: z.custom<typeof messages.$inferSelect>(),
      },
    },
  },

  // === CHATBOT ===
  chatbots: {
    list: {
      method: "GET" as const,
      path: "/api/chatbots" as const,
      responses: {
        200: z.array(z.custom<typeof chatbotFlows.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/chatbots" as const,
      input: insertChatbotFlowSchema.omit({ companyId: true }),
      responses: {
        201: z.custom<typeof chatbotFlows.$inferSelect>(),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/chatbots/:id" as const,
      input: insertChatbotFlowSchema.omit({ companyId: true }).partial(),
      responses: {
        200: z.custom<typeof chatbotFlows.$inferSelect>(),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/chatbots/:id" as const,
      responses: {
        204: z.void(),
      },
    },
  },

  // === RESPOSTAS RÁPIDAS ===
  quickReplies: {
    list: {
      method: "GET" as const,
      path: "/api/quick-replies" as const,
      responses: {
        200: z.array(z.custom<typeof quickReplies.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/quick-replies" as const,
      input: insertQuickReplySchema.omit({ companyId: true }),
      responses: {
        201: z.custom<typeof quickReplies.$inferSelect>(),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/quick-replies/:id" as const,
      input: insertQuickReplySchema.omit({ companyId: true }).partial(),
      responses: {
        200: z.custom<typeof quickReplies.$inferSelect>(),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/quick-replies/:id" as const,
      responses: {
        204: z.void(),
      },
    },
  },

  // === CLÍNICAS ===
  clinics: {
    list: {
      method: "GET" as const,
      path: "/api/clinics" as const,
      responses: {
        200: z.array(z.custom<typeof clinics.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/clinics" as const,
      input: insertClinicSchema.omit({ companyId: true }),
      responses: {
        201: z.custom<typeof clinics.$inferSelect>(),
      },
    },
    update: {
      method: "PATCH" as const,
      path: "/api/clinics/:id" as const,
      input: insertClinicSchema.omit({ companyId: true }).partial(),
      responses: {
        200: z.custom<typeof clinics.$inferSelect>(),
      },
    },
    delete: {
      method: "DELETE" as const,
      path: "/api/clinics/:id" as const,
      responses: {
        204: z.void(),
      },
    },
  },

  // === GOOGLE CALENDAR ===
  calendar: {
    listCalendars: {
      method: "GET" as const,
      path: "/api/calendar/list" as const,
      responses: {
        200: z.array(
          z.object({
            id: z.string(),
            summary: z.string(),
            description: z.string(),
            primary: z.boolean(),
          }),
        ),
      },
    },
    links: {
      method: "GET" as const,
      path: "/api/calendar/links" as const,
      responses: {
        200: z.array(
          z.custom<
            typeof calendarLinks.$inferSelect & {
              clinic?: typeof clinics.$inferSelect;
            }
          >(),
        ),
      },
    },
    createLink: {
      method: "POST" as const,
      path: "/api/calendar/links" as const,
      input: insertCalendarLinkSchema.omit({ companyId: true }),
      responses: {
        201: z.custom<typeof calendarLinks.$inferSelect>(),
      },
    },
    deleteLink: {
      method: "DELETE" as const,
      path: "/api/calendar/links/:id" as const,
      responses: {
        204: z.void(),
      },
    },
    availability: {
      method: "GET" as const,
      path: "/api/calendar/availability/:clinicId" as const,
      responses: {
        200: z.array(
          z.object({
            start: z.string(),
            end: z.string(),
            display: z.string(),
          }),
        ),
      },
    },
  },

  // === AGENDAMENTOS ===
  appointments: {
    list: {
      method: "GET" as const,
      path: "/api/appointments" as const,
      responses: {
        200: z.array(z.custom<typeof appointments.$inferSelect>()),
      },
    },
    create: {
      method: "POST" as const,
      path: "/api/appointments" as const,
      input: z.object({
        clinicId: z.number(),
        contactName: z.string(),
        contactCompany: z.string(),
        contactPhone: z.string(),
        startTime: z.string(),
        endTime: z.string(),
      }),
      responses: {
        201: z.custom<typeof appointments.$inferSelect>(),
      },
    },
  },

  // === DASHBOARD ===
  dashboard: {
    stats: {
      method: "GET" as const,
      path: "/api/dashboard/stats" as const,
      responses: {
        200: z.object({
          openConversations: z.number(),
          waitingConversations: z.number(),
          solvedToday: z.number(),
          activeAgents: z.number(),
        }),
      },
    },
  },
};

export function buildUrl(
  path: string,
  params?: Record<string, string | number>,
): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
