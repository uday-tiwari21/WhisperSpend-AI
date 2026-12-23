<div align="center">

# 🎙️ WhisperSpend AI

**Speak your spending. Understand your money.**

A voice-first personal finance tracker with a ledger-grade backend, a rich analytics dashboard, and **Dime**, a RAG-powered AI assistant.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-whisperspend--ai.vercel.app-38bdf8?style=for-the-badge&logo=vercel&logoColor=white)](https://whisperspend-ai.vercel.app/)

![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?logo=nodedotjs&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Neon_Postgres-4169E1?logo=postgresql&logoColor=white)
![Gemini](https://img.shields.io/badge/Google_Gemini-8E75B2?logo=googlegemini&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed_on-Vercel-000000?logo=vercel&logoColor=white)

[Live Demo](https://whisperspend-ai.vercel.app/) · [Report a Bug](https://github.com/uday-tiwari21/WhisperSpend-AI/issues) · [Request a Feature](https://github.com/uday-tiwari21/WhisperSpend-AI/issues)

</div>

---

## 📖 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Architecture](#-architecture)
- [How Dime (RAG) Works](#-how-dime-rag-works)
- [How Voice Entry Works](#-how-voice-entry-works)
- [Project Structure](#-project-structure)
- [Getting Started](#-getting-started)
- [Environment Variables](#-environment-variables)
- [API Overview](#-api-overview)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [Design Decisions](#-design-decisions)
- [Roadmap](#-roadmap)
- [Contributing](#-contributing)
- [License](#-license)
- [Author](#-author)

---

## 🌟 Overview

Logging expenses is tedious, so most people stop doing it. **WhisperSpend AI** removes the friction: just say what you spent.

> *"Bought rice 500 and milk 100"*

The app turns that sentence into a structured, itemized transaction, asks you to confirm it, and records it in a double-entry-style ledger. A live dashboard then shows where your money goes, how your budgets are holding up, and who owes whom. When you have a question, **Dime**, the built-in RAG assistant, answers it.

**Who it's for:** anyone who wants to track money quickly and accurately, including cash-heavy, everyday spending where itemized receipts rarely exist.

---

## ✨ Features

### 🎤 Voice-first entry
- Speak a transaction and review it on a **confirmation card** before it is saved
- Understands expenses, income, borrowing, lending and repayments
- Captures **line items** (name, quantity, unit, amount) so you can see what you buy most

### 📒 Ledger-grade accounting
- Accounts with balances derived from ledger entries
- Exact **integer (paise) money math**, with no floating-point arithmetic on money
- **Idempotency keys** on transaction creation, so a double click or retry never creates a duplicate

### 💸 Debts
- Track money you **owe** and money **owed to you**, per person
- Record partial repayments and see outstanding liabilities and receivables
- Summary KPIs for total borrowed, total lent, and outstanding balances

### 🎯 Budgets
- Monthly spending limits per category
- Progress bars with utilization %, remaining amount, and an **exceeded** state

### 📊 Dashboard and analytics
- KPI cards: total income, total expenses, net cash flow, savings rate
- Income vs expense trend (daily buckets for short ranges, monthly for long ones)
- **Spending breakdown** by category and by item (most spent / most frequent)
- Range filters: presets plus a custom date range, timezone-aware

### 🤖 Dime, your AI assistant
- A RAG chatbot grounded in a curated knowledge base
- Answers questions about the app and personal finance
- Embedded mascot widget that greets you on the dashboard

### ⚙️ Settings and polish
- Profile, preferences (currency, timezone, date format, language), notifications, voice and AI, data and privacy
- Glassmorphism UI with Motion animations that respect `prefers-reduced-motion`
- Responsive layout for mobile and desktop

### 🔐 Security
- Access and refresh token sessions with an HTTP-only refresh cookie
- CSRF protection and rate limiting
- Password hashing and schema validation on every request

---

## 🖼️ Screenshots


| Landing Page | Dashboard |
| :---: | :---: |
| ![Landing page](docs/screenshots/landing.png) | ![Dashboard](docs/screenshots/dashboard.png) |

| Voice Entry | Spending Breakdown |
| :---: | :---: |
| ![Voice entry flow](docs/screenshots/voiceoverflow.png) | ![Spending breakdown](docs/screenshots/spending_bg.png) |

| Budgets | Debts |
| :---: | :---: |
| ![Budgets](docs/screenshots/budgets.png) | ![Debts](docs/screenshots/debts.png) |

| Dime Chatbot | Settings |
| :---: | :---: |
| ![Dime chatbot](docs/screenshots/dime.png) | ![Settings](docs/screenshots/settings.png) |

---

## 🧰 Tech Stack

| Layer | Technology |
| --- | --- |
| **Frontend** | React, TypeScript, Vite, React Router, Tailwind CSS, Motion (Framer Motion), Lucide icons, TanStack Query |
| **Backend** | Node.js, TypeScript, REST API with schema validation |
| **Database** | PostgreSQL on **Neon**, accessed through **Prisma** |
| **AI / LLM** | **Google Gemini**, for voice transcript parsing and Dime's answers |
| **RAG** | Gemini embeddings stored in the database, with similarity retrieval over a seeded knowledge base |
| **Voice input** | Browser Speech Recognition API |
| **Testing** | Vitest |
| **Deployment** | **Vercel** (frontend and backend) |

---

## 🏗️ Architecture

```mermaid
flowchart LR
    U([User]) -->|speaks or types| FE[React SPA<br/>Vercel]
    FE -->|REST + cookies| BE[API<br/>Vercel]
    BE -->|read / write| DB[(Neon PostgreSQL<br/>Prisma)]
    BE -->|parse transcript| G1[Gemini<br/>voice parsing]
    BE -->|route, embed, phrase| G2[Gemini<br/>Dime assistant]
    BE --> V[Cosine ranking<br/>in the backend]
    V -->|load stored vectors| DB
```

**Backend modules:** `auth` · `accounts` · `transactions` · `categories` · `budgets` · `debts` · `analytics` · `voice` · `chat` · `settings` · `health`

Each module follows the same layout: `*.routes.ts` (HTTP), `*.schemas.ts` (validation), `*.service.ts` (business logic).

---

## 🤖 How Dime Works

```mermaid
flowchart TD
    Q[User message + chat history] --> R{Gemini router<br/>Zod-validated JSON}
    R -->|NUMERIC| T[Analytics tools<br/>summary · debts · categories]
    R -->|SEMANTIC| S[Cosine search over<br/>your transactions and debts]
    R -->|ADVICE| K[Cosine search over<br/>knowledge base]
    R -->|GREETING| P
    R -->|CLARIFY| C[Ask a clarifying question]
    T --> P[Gemini phrases the answer<br/>from facts only]
    S --> P
    K --> P
    P --> A[Reply]
```

1. **Route:** Gemini classifies the message into one of five intents (numeric, semantic, advice, greeting, clarify) and returns JSON that is validated before use.
2. **Retrieve:** numeric questions call the same SQL analytics that power the dashboard. Semantic questions rank your own embedded transaction items and debts by cosine similarity (top 5, minimum score 0.3). Advice questions rank the shared knowledge base (top 3).
3. **Phrase:** a second Gemini call turns the retrieved facts into a short answer and is instructed to use only those facts.
4. **Fail safe:** if any LLM step fails, Dime returns a friendly message or the raw fact instead of an error.

Embeddings are generated when data is saved, stored in PostgreSQL, and ranked in the backend. Indexing is best-effort, so an embedding failure never blocks saving a transaction.

---

## 🎙️ How Voice Entry Works

1. The browser's speech recognition converts your voice to text.
2. The backend sends the text to Gemini, which returns a **structured proposal**: type, amount, items, category, person and description. If it is ambiguous, it asks for clarification instead of guessing.
3. You review the proposal on a **confirmation card** and can correct anything.
4. On confirm, the transaction is saved with an idempotency key and posted to the ledger.

Nothing is saved without your confirmation.

---

## 📁 Project Structure

```
WhisperSpend-AI/
├── BE/                          # Backend API
│   ├── prisma/                  # schema.prisma + migrations
│   ├── scripts/                 # seedKnowledgeBase.ts
│   ├── src/
│   │   ├── common/              # csrf, dates, money, errors, rate limit, idempotency
│   │   ├── config/              # env validation
│   │   ├── database/            # Prisma client
│   │   └── modules/             # auth, accounts, transactions, budgets, debts,
│   │                            # analytics, voice, chat, categories, settings, health
│   └── tests/                   # Vitest suites
├── FE/                          # Frontend app
│   └── src/
│       ├── components/          # dashboard, voice, mascot, layout, ui
│       ├── features/            # auth, voice hooks
│       ├── lib/                 # api client, endpoints, motion, date ranges
│       └── pages/               # Dashboard, Transactions, Budgets, Debts, Accounts, Settings
└── docs/
    └── financial-rules.md       # How money is stored and calculated
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** 20 or newer
- **npm**
- A **PostgreSQL** database ([Neon](https://neon.tech) free tier works well)
- A **Google Gemini API key** ([Google AI Studio](https://aistudio.google.com/))

### 1. Clone the repository

```bash
git clone https://github.com/uday-tiwari21/WhisperSpend-AI.git
cd WhisperSpend-AI
```

### 2. Set up the backend

```bash
cd BE
npm install
cp .env.example .env          # then fill in the values (see below)

# Apply database migrations
npx prisma migrate deploy

# Seed Dime's knowledge base (generates embeddings, needs the Gemini key)
npx tsx scripts/seedKnowledgeBase.ts

npm run dev
```

### 3. Set up the frontend

```bash
cd ../FE
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` by default. Point it at your backend through the API URL setting in `FE/src/lib/config.ts` (or its environment variable).

---

## 🔑 Environment Variables

### Backend (`BE/.env`)

| Variable | Description |
| --- | --- |
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `GEMINI_API_KEY` | Google Gemini API key (voice parsing, embeddings, Dime) |
| `JWT_ACCESS_SECRET` | Secret for signing access tokens |
| `JWT_REFRESH_SECRET` | Secret for signing refresh tokens |
| `CORS_ORIGIN` / frontend URL | Allowed frontend origin(s) |
| `NODE_ENV` | `development`, `test` or `production` |

### Frontend

| Variable | Description |
| --- | --- |
| `VITE_API_URL` | Base URL of the deployed or local backend |

> Variable names above are the common ones. The source of truth is `BE/.env.example` and `BE/src/config/env.ts`.

---

## 🔌 API Overview

All routes are prefixed with `/api`.

| Group | Examples |
| --- | --- |
| **Auth** | register, login, refresh, logout, `GET/PATCH /auth/me` |
| **Accounts** | list and manage accounts and balances |
| **Transactions** | `GET /transactions`, `POST /transactions` (idempotent), `DELETE /transactions/:id` |
| **Categories** | `GET /categories?kind=EXPENSE\|INCOME` |
| **Budgets** | `GET /budgets?month=`, `PUT /budgets`, `DELETE /budgets/:id` |
| **Debts** | `GET/POST /debts`, `POST /debts/:id/repayments`, `GET /debts/summary` |
| **Analytics** | `/analytics/summary`, `/analytics/trend`, `/analytics/categories`, `/analytics/items` |
| **Voice** | `POST /voice/parse-transaction` |
| **Chat (Dime)** | `POST /chat` |
| **Settings** | `PATCH /settings` |
| **Health** | `GET /health` |

---

## 🧪 Testing

The backend has a Vitest suite covering accounts, analytics, auth, budgets, categories, chat, dates, debts, health, token refresh, transactions and voice.

```bash
cd BE
cp .env.example .env.test     # point at a separate test database
npm test
```

---

## ☁️ Deployment

Both apps are deployed on **Vercel**, with **Neon** as the database.

- **Frontend:** import the `FE` folder as a Vercel project (framework preset: Vite), and set `VITE_API_URL` to the backend's URL.
- **Backend:** import the `BE` folder as a separate Vercel project and set the backend environment variables above.
- **Database:** create a Neon project, copy its connection string into `DATABASE_URL`, and run `npx prisma migrate deploy` against it.
- **Cookies and CORS:** because the frontend and backend live on different Vercel domains, make sure the backend allows the frontend origin with credentials, and that the refresh cookie's `SameSite` and `Secure` settings suit a cross-site setup.

**Live app:** https://whisperspend-ai.vercel.app/

---

## 🧠 Design Decisions

- **Integer money math.** Every total is computed in paise using `BigInt`, then formatted at the edge. Floats never touch stored or summed money. See [`docs/financial-rules.md`](docs/financial-rules.md).
- **Ledger entries over mutable balances.** Balances come from immutable ledger entries, which makes history auditable.
- **Idempotent writes.** Transaction creation requires an `Idempotency-Key`, which protects against retries and double submits.
- **Confirm before save.** AI output is a proposal, never a write. A human always confirms.
- **Accessible motion.** Entrance and progress animations are skipped when the user prefers reduced motion.
- **Timezone-aware analytics.** Date ranges resolve against the user's timezone (default `Asia/Kolkata`), so "this month" means what the user expects.

---

## 🗺️ Roadmap

- [ ] Recurring transactions and subscriptions
- [ ] Receipt scanning (photo to itemized expense)
- [ ] Multi-currency support
- [ ] CSV / PDF export
- [ ] Push and email budget alerts
- [ ] Hindi and other regional-language voice input
- [ ] Dime tools: let the assistant query your own spending data
- [ ] Installable PWA

---

## 🤝 Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit your changes: `git commit -m "Add amazing feature"`
4. Push the branch: `git push origin feature/amazing-feature`
5. Open a pull request

Please run the backend tests and the frontend linter before submitting.

---

## 📄 License

Distributed under the **MIT License**. See [`LICENSE`](LICENSE) for details.

---

## 👤 Author

**Uday Tiwari**

- GitHub: [@uday-tiwari21](https://github.com/uday-tiwari21)
- Project: [WhisperSpend-AI](https://github.com/uday-tiwari21/WhisperSpend-AI)

---

<div align="center">

If you find this project useful, consider giving it a ⭐

</div>
