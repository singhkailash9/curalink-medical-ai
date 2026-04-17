# Curalink — AI Medical Research Assistant

A full-stack MERN application that retrieves and synthesizes medical research in real-time. Features intelligent query expansion, deep publication/trial ranking, and LLM-powered structured answers backed by actual peer-reviewed research.

**Tech Stack:** React (Vite) · Express · MongoDB · Groq API (open-source LLMs) · PubMed/OpenAlex/ClinicalTrials APIs

---

## 🚀 Quick Start

### Prerequisites
- **Node.js 18+**
- **MongoDB** running locally (`mongod`)
- **Groq API key** (free, no credit card required) — [get it here](https://console.groq.com/keys)
- **HuggingFace token** (free READ-only) — [get it here](https://huggingface.co/settings/tokens) (optional fallback)

### 1. Setup Backend

```bash
cd server
npm install
```
- Create .env file and add your API keys
- All the .env variables are in ahead section

Start the server
```
npm run dev
```
- Server runs on http://localhost:5000


### 2. Setup Frontend

```bash
cd client
npm install
npm run dev
```


**Open http://localhost:5173 in your browser, register, and start researching.**

---

## 🔑 Getting API Keys (2 min setup)

### Groq (Primary LLM)
1. Go to [console.groq.com/keys](https://console.groq.com/keys)
2. Sign up (GitHub, Google, or email)
3. Click **Create API Key**
4. Copy the key (format: `gsk_...`) into `server/.env` as `GROQ_API_KEY`

**That's it.** Groq is free, instant, and uses open-source models (Llama 3.3 70B, Mistral, etc.).

### HuggingFace (Fallback)
1. Go to [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens)
2. Sign up or log in
3. Click **New token**
4. Set **Type** to "Read" (default is fine)
5. Copy into `server/.env` as `HF_TOKEN`

Fallback only — Groq is the main engine.

---

## 📋 `.env` Reference (server)

```bash
# Database
MONGO_URI=mongodb://localhost:27017/curalink

# Auth
JWT_SECRET=curalink_super_secret_key_change_this_in_production

# Server
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173

# LLM — Groq (primary, free, fast)
GROQ_API_KEY=gsk_...your_key_here...

# LLM — HuggingFace (fallback, free)
HF_TOKEN=hf_...your_token_here...
```

---

## 🏗️ Architecture

```
User Query (e.g., "latest treatment for lung cancer")
  ↓
React ChatWindow (handles auth, chat history, UI)
  ↓
Express Backend (JWT protected)
  ↓
AI Pipeline (server/services/pipeline.js)
  ├─ Query Expansion: "lung cancer" + user disease context
  ├─ Parallel Fetchers:
  │   ├─ PubMed API → 80 papers
  │   ├─ OpenAlex API → 80 papers
  │   └─ ClinicalTrials.gov API → 40 trials
  ├─ Smart Ranker: keyword match + recency + credibility
  │   → Top 8 publications + Top 6 trials
  ├─ LLM Prompt Builder: research + conversation history
  └─ LLM Call:
      ├─ Primary: Groq (llama-3.3-70b, mistral-saba-24b, etc.)
      └─ Fallback: HuggingFace (Mistral-7B-Instruct)
  ↓
Structured Response:
  - Markdown-formatted answer with citations
  - Publication cards (title, authors, year, link)
  - Clinical trial cards (status, location, eligibility)
  ↓
Save to MongoDB + Return to React
```

---

## 🎯 Key Features

✅ **Real Medical Research** — Fetches from PubMed, OpenAlex, ClinicalTrials.gov  
✅ **Smart Ranking** — Not just keyword matching; considers recency, credibility, relevance  
✅ **Structured Answers** — LLM generates formatted responses with citations [1], [2]  
✅ **Multi-Turn Conversations** — Maintains context across messages  
✅ **Chat History** — Sidebar shows all past research sessions with timestamps  
✅ **Patient Context** — Optionally store disease/patient/location for personalized results  
✅ **Typed Model Selector** — Switch between Llama 3.3 70B, Mistral, etc. (UI shows friendly names, backend routes to correct Groq model)  
✅ **Error Resilience** — Fallback to HuggingFace if Groq unavailable  
✅ **JWT Auth** — Secure login/register; tokens stored in localStorage  

---

## 🔬 Available Models (Groq + HuggingFace)

| UI Label | Groq Model | Speed | Best For |
|----------|-----------|-------|----------|
| Llama 3.3 70B | `llama-3.3-70b-versatile` | Balanced | Default, most accurate |
| Mistral Saba 24B | `mistral-saba-24b` | Fast | Quick responses |
| Llama 3.3 70B Bio | `llama-3.3-70b-versatile` | Balanced | Biomedical (remapped to best available) |
| Llama 3.1 8B | `llama-3.1-8b-instant` | Very Fast | Demo/low-latency |

**Fallback (HuggingFace):** Mistral-7B-Instruct v0.3 (fully open-source, no gating)

All models are **open-source**. No proprietary APIs needed.

---

## 📡 API Endpoints

### Auth
- `POST /api/auth/register` — Create account
- `POST /api/auth/login` — Sign in
- `GET /api/auth/me` — Get current user
- `PATCH /api/auth/model` — Save model preference

### Chats
- `GET /api/chats` — List all chats
- `POST /api/chats` — Create new chat
- `GET /api/chats/:id` — Get full chat with messages
- `DELETE /api/chats/:id` — Delete chat
- `POST /api/chats/:id/message` — Send message (triggers full pipeline)

---

## 🛠️ Development

### Folder Structure
```
curalink/
├── server/
│   ├── services/
│   │   ├── llm.js          ← Groq + HuggingFace caller
│   │   ├── pipeline.js     ← Research fetching + LLM orchestration
│   │   ├── research.js     ← PubMed, OpenAlex, ClinicalTrials APIs
│   │   └── ranker.js       ← Publication/trial ranking logic
│   ├── routes/
│   │   ├── auth.js
│   │   └── chats.js
│   ├── models/
│   │   ├── User.js
│   │   └── Chat.js
│   └── index.js
└── client/
    ├── src/
    │   ├── pages/
    │   │   ├── AuthPage.jsx
    │   │   └── ChatPage.jsx
    │   ├── components/
    │   │   ├── ChatWindow.jsx
    │   │   ├── Sidebar.jsx
    │   │   ├── SourceCard.jsx
    │   │   ├── TrialCard.jsx
    │   │   ├── ProModal.jsx (UI-only upgrade modal)
    │   │   └── ModelSelector.jsx
    │   └── context/
    │       └── AuthContext.jsx
    └── index.css
```

### Linting & Building

```bash
# Frontend lint
cd client && npm run lint

# Build for production
npm run build

# Backend runs on Node
cd server && npm run dev
```

---

## 🧪 Testing the Full Flow

1. **Start MongoDB:** `mongod` in a new terminal
2. **Start Server:** `cd server && npm run dev`
3. **Start Frontend:** `cd client && npm run dev`
4. **Register:** Sign up at http://localhost:5173
5. **Create Chat:** Click "New chat", enter disease (e.g., "Parkinson's disease")
6. **Ask a Question:** "Deep brain stimulation latest research 2024"
7. **Watch:** 
   - Research fetches from 3 APIs in parallel
   - Results rank and filter to top 8 pubs + 6 trials
   - Groq generates structured answer with citations
   - Answer + source cards appear in chat

---

## 🚨 Troubleshooting

### Groq key invalid
→ Double-check it starts with `gsk_`. Get a new one at [console.groq.com/keys](https://console.groq.com/keys).

### No publications returned
→ Check internet connection. Research APIs (PubMed, OpenAlex) may be rate-limited. Wait 30 seconds and retry.

### MongoDB connection error
→ Start MongoDB: `mongod` in a new terminal window.

### Port 5000 or 5173 already in use
→ Kill the process or change PORT in `.env`:
```bash
# Change server port
PORT=5001
# Or kill process:
lsof -ti:5000 | xargs kill -9
```

---

## 📊 Performance Notes

- **Research Fetching:** ~2-5 seconds (parallel calls to 3 APIs)
- **LLM Generation:** ~3-8 seconds (Groq is very fast; HuggingFace may be slower if model is cold)
- **Total end-to-end:** ~5-15 seconds per query

Groq is free and **extremely fast** (0.1-2 sec response). HuggingFace fallback may take 10-30 sec if the model needs to spin up.

---

## 📝 Notes

- This is a **demonstration prototype**. For production, use proper secrets management (AWS Secrets Manager, etc.), add rate limiting, and validate all inputs.
- The model selector in the UI is **functional**—changing it actually routes to different Groq models server-side.
- The "Upgrade to Pro" button is **UI-only** for demo purposes; no payment processing is implemented.
- All research data is **real and from authoritative sources** (PubMed, OpenAlex, ClinicalTrials.gov).
- The LLM is instructed to **never fabricate studies**; if data is insufficient, it says so.


---

## 📄 License

MIT. Built for the Curalink AI Medical Research Assistant Hackathon.