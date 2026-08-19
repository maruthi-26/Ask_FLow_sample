# AskFlow AI - Intelligent Conversational Workspace

AskFlow AI is a full-stack AI application powered by **Google Gemini AI**, **React.js**, **Node.js (Express.js)**, **Supabase (Auth & PostgreSQL)**, and **Tailwind CSS**.

---

## 🚀 Features

- **Authentication**: User Signup, Login, and Logout via Supabase Auth.
- **Protected Navigation**: Auth guard protection for internal application routes.
- **Responsive Layout**: Persistent left sidebar navigation with mobile drawer support, displaying user profile metadata and a logout trigger.
- **Dashboard**:
  - Personalized welcome banner.
  - **Total AI Conversations** counter card.
  - **Start New Chat** action button.
- **Full-Page AI Chatbot**:
  - Utilizes 100% of available viewport area.
  - Message bubble stream for User and AI assistant.
  - Real-time loading indicator spinner while generating content.
  - New chat session generator and conversation thread switcher.
  - Auto-scrolling and keyboard shortcut support (Enter to send).
- **Security & RLS**:
  - Server-side Gemini API invocation using `@google/genai` (API key never exposed to frontend).
  - Supabase JWT validation on Node.js backend.
  - Row Level Security (RLS) policies on `conversations` and `messages` PostgreSQL tables.
- **Validation**: Strict Zod input validation on both client forms and backend endpoints.

---

## 🛠️ Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, React Router DOM, Lucide Icons |
| **Backend** | Node.js, Express.js, `@google/genai`, Zod, Cors, TypeScript |
| **Database & Auth** | Supabase Auth, PostgreSQL, Row Level Security (RLS) |

---

## 📁 Repository Structure

```
BTS_SAMPLE_PROJECT/
├── client/                     # React + Vite Frontend
│   ├── src/
│   │   ├── components/         # Sidebar, ProtectedRoute, Layout
│   │   ├── context/            # AuthContext (Supabase Auth & Session)
│   │   ├── lib/                # Supabase SDK & API service layer
│   │   ├── pages/              # Login, Signup, Dashboard, Chatbot
│   │   ├── App.tsx             # React Router routing configuration
│   │   ├── main.tsx            # App entry point
│   │   └── index.css           # Tailwind CSS & custom styling
│   ├── index.html
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   └── .env.example
├── server/                     # Node.js + Express Backend
│   ├── src/
│   │   ├── middleware/         # Auth token verification middleware
│   │   ├── routes/             # /api/chat route handler
│   │   ├── services/           # @google/genai Gemini API service
│   │   ├── validators/         # Zod schemas
│   │   └── index.ts            # Server entry point
│   ├── tsconfig.json
│   └── .env.example
├── supabase/
│   └── schema.sql              # SQL Schema & Row Level Security (RLS) migration
├── package.json                # Monorepo root script runner
└── README.md                   # Setup documentation
```

---

## ⚙️ Quick Setup Guide

### 1. Install Dependencies

In the root directory, run:

```bash
npm run install:all
```

Or install manually in each folder:

```bash
npm install
cd server && npm install
cd ../client && npm install
```

---

### 2. Configure Environment Variables

#### Backend (`server/.env`):
Copy `server/.env.example` to `server/.env` and update the values:

```env
PORT=5000
GEMINI_API_KEY=your_google_gemini_api_key
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
```

#### Frontend (`client/.env`):
Copy `client/.env.example` to `client/.env` and update the values:

```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
VITE_API_BASE_URL=http://localhost:5000
```

---

### 3. Supabase Database Migration

Execute the SQL script in `supabase/schema.sql` inside your **Supabase SQL Editor**:

1. Open your Supabase Dashboard project.
2. Go to **SQL Editor** -> **New Query**.
3. Copy and paste the contents of [`supabase/schema.sql`](supabase/schema.sql).
4. Click **Run** to create tables and enable RLS policies.

---

### 4. Launch Application

Start both client and server concurrently from the root directory:

```bash
npm run dev
```

- **Frontend**: Accessible at `http://localhost:3000`
- **Backend API**: Accessible at `http://localhost:5000`

---

## 🔒 Security Architecture

1. **Gemini API Isolation**: The frontend makes requests exclusively to the Node.js Express backend (`POST /api/chat`). The Gemini API key is stored strictly on the server and accessed via `@google/genai`.
2. **PostgreSQL Row Level Security (RLS)**:
   - Conversations and Messages are restricted so users can only `SELECT`, `INSERT`, `UPDATE`, and `DELETE` records matching `auth.uid() = user_id`.
