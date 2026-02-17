# Overview

This is a multi-tenant SaaS platform for managing customer service via WhatsApp Business (Meta Cloud API) with Google Calendar integration. The application allows companies to connect their WhatsApp Business accounts, manage support agents, handle customer conversations in a shared inbox, build automated chatbot flows, and schedule appointments. The UI is in Brazilian Portuguese.

Key features:

- **Multi-tenant architecture**: Each company (tenant) has its own users, contacts, queues, and conversations
- **WhatsApp Business integration**: Connect to Meta Cloud API for sending/receiving messages
- **Shared inbox**: Real-time conversation management with agent assignment, queue routing, conversation delete, and quick replies
- **Chatbot builder**: Visual flow-based chatbot creation with trigger keywords, drag-and-drop node editor, SVG edge connections
- **Team management**: RBAC with 4 roles (admin, supervisor, atendente, leitura), edit/delete users, active/inactive toggle
- **Quick replies**: Pre-defined message templates with shortcuts (accessible via "/" in chat input)
- **Conversation management**: Delete conversations, status management (aberto/aguardando/resolvido)
- **Dashboard**: Analytics with conversation stats and charts
- **Google Calendar integration**: Full appointment scheduling with clinic management, calendar linking, and chatbot auto-scheduling
- **Clinic management**: CRUD for clinics with working hours, break times, slot duration, and active/inactive toggle
- **Chatbot auto-scheduling**: Automated WhatsApp chatbot flow that lists clinics, checks availability via Google Calendar freebusy API, collects client data (name, company), and creates Google Calendar events

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

- **Framework**: React 18 with TypeScript, built with Vite
- **Routing**: Wouter (lightweight React router)
- **State/Data fetching**: TanStack React Query for server state management with polling-based real-time updates (conversations refetch every 3-5 seconds)
- **UI Components**: shadcn/ui component library (new-york style) built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming, custom color palette with dark sidebar
- **Charts**: Recharts for dashboard analytics
- **Forms**: React Hook Form with Zod validation via @hookform/resolvers
- **Path aliases**: `@/` maps to `client/src/`, `@shared/` maps to `shared/`

### Backend Architecture

- **Runtime**: Node.js with Express 5
- **Language**: TypeScript, compiled with tsx for development and esbuild for production
- **Authentication**: Passport.js with local strategy (username/password), session-based auth using express-session with MemoryStore
- **Password hashing**: Node.js crypto scrypt (not bcrypt)
- **API structure**: RESTful endpoints under `/api/` prefix, route definitions shared between client and server via `shared/routes.ts`
- **Server structure**: Single `server/routes.ts` file registers all routes, `server/storage.ts` provides the data access layer with an `IStorage` interface and `DatabaseStorage` implementation

### Shared Code (`shared/` directory)

- `shared/schema.ts`: Drizzle ORM table definitions and Zod insert schemas - this is the single source of truth for the data model
- `shared/routes.ts`: API route definitions with Zod input/output schemas, used by both client and server for type safety

### Data Storage

- **Database**: PostgreSQL with Drizzle ORM
- **Schema management**: `drizzle-kit push` for schema migrations (use `npm run db:push`)
- **Connection**: node-postgres (pg) Pool, connection string from `DATABASE_URL` environment variable
- **Key tables**: companies (tenants), users, contacts, queues, conversations, messages, chatbot_flows, quick_replies, appointments, clinics, calendar_links
- **Enums**: user_role (admin/supervisor/atendente/leitura), conversation_status (aberto/aguardando/resolvido), message_type (texto/imagem/documento/audio/template)

### Multi-Tenancy

- Company-scoped data isolation: all queries filter by `companyId`
- Users belong to a company via `companyId` foreign key
- Each company stores its own WhatsApp Business credentials (phone ID, WABA ID, token)

### Build System

- **Development**: `npm run dev` runs tsx with Vite dev server middleware for HMR
- **Production build**: Custom `script/build.ts` that runs Vite build for client and esbuild for server, outputting to `dist/`
- **Production start**: `npm start` runs the compiled `dist/index.cjs`

### Key Design Patterns

- **Storage interface pattern**: `IStorage` interface in `server/storage.ts` abstracts database operations, making it possible to swap implementations
- **Shared route contracts**: Route definitions with Zod schemas in `shared/routes.ts` ensure type-safe API communication between client and server
- **Protected routes**: Client-side `ProtectedRoute` component checks auth state and redirects to `/auth` if not logged in
- **AppLayout wrapper**: Authenticated pages render inside `AppLayout` which provides sidebar navigation

## External Dependencies

### Required Services

- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Meta WhatsApp Business Cloud API**: For sending/receiving WhatsApp messages (credentials stored per-company: phone ID, WABA ID, access token, verify token)
- **Google Calendar API**: For appointment scheduling integration (google_integrations table exists in schema)

### Environment Variables

- `DATABASE_URL` (required): PostgreSQL connection string
- `SESSION_SECRET` (optional, defaults to "dev_secret"): Express session secret

### Key npm Dependencies

- `drizzle-orm` + `drizzle-zod` + `drizzle-kit`: ORM and schema management
- `express` v5: HTTP server
- `passport` + `passport-local`: Authentication
- `express-session` + `memorystore`: Session management (note: MemoryStore is for dev; production should use `connect-pg-simple`)
- `@tanstack/react-query`: Client-side data fetching
- `recharts`: Dashboard charts
- `date-fns`: Date formatting
- `wouter`: Client-side routing
- `zod`: Schema validation (shared between client and server)
- `react-hook-form`: Form state management
