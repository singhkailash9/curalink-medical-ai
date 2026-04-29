# Curalink — AI Medical Research Assistant

A full-stack MERN application that retrieves and synthesizes medical research in real-time. Features intelligent query expansion, deep publication/trial ranking, and LLM-powered structured answers backed by a **custom cloud GPU pipeline** running open-weight medical and reasoning models.

**Tech Stack:** 
React (Vite) 
· Node.js/Express · MongoDB Atlas · Ollama · Dataoorts Cloud GPU · Ngrok · PubMed/OpenAlex/ClinicalTrials APIs

---

## 🚀 Quick Start (Local Development)

### Prerequisites
- **Node.js 18+**
- **MongoDB** running locally or via Atlas.
- **Active Ngrok Tunnel** connected to your Dataoorts GPU instance running Ollama.

### 1. Setup Backend

```bash
cd server
npm install
```
- Create a `.env` file (see reference below).
- Start the server:
```bash
npm run dev
```

### 2. Setup Frontend

```bash
cd client
npm install
npm run dev
```

**Open http://localhost:5173 in your browser, register, and start researching.**

---

## ☁️ Live Demo Deployment
- **Frontend:** Hosted on [Vercel](https://vercel.com)
- **Backend:** Hosted on [Render](https://render.com) (Kept awake via UptimeRobot)
- **Database:** MongoDB Atlas
- **Inference:** Dedicated RTX A4000 GPU via Dataoorts Cloud

---

## 📋 `.env` Reference (server)

```bash
# Database
MONGO_URI=mongodb+srv://<user>:<password>@cluster...

# Auth
JWT_SECRET=your_jwt_secret_key

# Server
PORT=5000
NODE_ENV=production
CLIENT_URL=https://your-vercel-app-url.vercel.app

# Custom GPU LLM Pipeline
# Your active Ngrok tunnel URL forwarding to Dataoorts port 11434
OLLAMA_URL=<https://your-ngrok-url.ngrok-free.dev>
```

---

## 🎯 Key Features

✅ **Dual-Model Inference Engine** — Bypasses rate-limited commercial APIs by routing requests to a dedicated cloud GPU. Dynamically switches between models and system prompts based on user expertise.

✅ **Real Medical Research** — Fetches live data from PubMed, OpenAlex, and ClinicalTrials.gov.

✅ **🎙️ Voice-to-Text Integration** — Hands-free querying using native browser SpeechRecognition APIs.

✅ **📱 Mobile-First Design** — Fully responsive UI with an off-canvas drawer sidebar and optimized chat views.

✅ **💾 Data Portability** — 1-click JSON export of a user's entire research history for EHR integration or backup.

✅ **Smart Ranking** — Filters research by recency, credibility, and relevance before injecting into the LLM context.

---

## 🔬 The Models: Patient vs. Clinical Routing

Curalink features a dynamic routing architecture that completely changes the AI's behavior and formatting based on the target audience. We achieve this using custom `Modelfiles`:

| UI Label | Backend Model | Target Audience | Behavior |
|----------|-----------|-------|----------|
| **Curalink** | `llama3.1:8b` | Patients & Public | Friendly, empathetic. Explains complex medical research clearly with standard Markdown and bullet points. |
| **Curatron** | `phi3.5:3.8b` | Doctors & Specialists | Cold, dense, and strictly clinical. Strips all conversational filler and outputs advanced medical terminology and pathophysiology. |

---

## 🏗️ Architecture Flow

```text
User Query (e.g., "latest treatment for lung cancer")
  ↓
React ChatWindow (handles auth, voice input, UI)
  ↓
Express Backend (JWT protected)
  ↓
AI Pipeline (server/services/pipeline.js)
  ├─ Query Expansion: Adds user disease context
  ├─ Parallel Fetchers: PubMed, OpenAlex, ClinicalTrials
  ├─ Smart Ranker: Ranks top 8 publications + top 6 trials
  ├─ LLM Prompt Builder: Injects research + chat history
  └─ Custom GPU Inference:
      └─ Ngrok Tunnel → Dataoorts GPU Server → Ollama
  ↓
Structured Response:
  - Formatted answer with precise inline citations [1]
  - Expandable Publication & Clinical Trial cards
  ↓
Save to MongoDB Atlas + Return to React UI
```

---

## 📡 API Endpoints

### Auth & User Data
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Sign in
- `GET /api/auth/me` — Get current user

### Chats
- `GET /api/chats` — List all chats
- `POST /api/chats` — Create new chat
- `GET /api/chats/export` — Download all user chats as a formatted JSON file
- `GET /api/chats/:id` — Get full chat with messages
- `POST /api/chats/:id/message` — Send message (triggers full pipeline)

---

## 📄 License

MIT. Built for the Curalink AI Medical Research Assistant Hackathon.