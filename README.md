# Cognify

A personal knowledge workspace for self-directed learners. Keep your PDFs, documents, links and notes in one place, ask questions about your own material, and continue where you left off.

**Live demo:** https://cognify-orpin-zeta.vercel.app

## The problem

Learning is scattered across PDFs, videos, articles, notes and AI chats. A week later it is hard to remember what you saved, where it is and where you stopped.

## Features

- Workspaces for each topic
- Upload PDF, Word (.docx) and TXT files (up to 4 MB); save article and video links
- Write notes and link them to a resource
- Ask AI about your own material, with sources shown
- Summarize a note, document or article
- Continue where you left off
- Separate chat history for each workspace, note and resource
- Email-code signup, password reset and account deletion

## How it works

```mermaid
flowchart LR
  A[PDF, Word, TXT, article, note] --> B[Extract text]
  B --> C[Split into chunks]
  C --> D[Gemini embeddings]
  D --> E[(Postgres + pgvector)]
  Q[Your question] --> F[Embed question]
  F --> E
  E --> G[Closest chunks]
  G --> H[Gemini answer with sources]
```

This is retrieval-augmented generation (RAG). Search is limited to the signed-in user's own workspace.

## Tech stack

| Part | Choice |
|---|---|
| App | Next.js 16 (App Router), TypeScript, Tailwind CSS v4 |
| Database | PostgreSQL with pgvector (Supabase), Prisma 7 |
| File storage | Supabase Storage (private bucket) |
| AI | Gemini (chat and embeddings) |
| Email | SMTP, for 6-digit codes |
| Hosting | Vercel |

## Run it locally

You need Node.js 22, a Supabase project, a Gemini API key and an email account that allows SMTP.

```bash
git clone https://github.com/HariPriya06-N/cognify.git
cd cognify
npm install
```

Create a `.env` file in the project root:

```
DATABASE_URL=
JWT_SECRET=
GEMINI_API_KEY=
SUPABASE_URL=
SUPABASE_SECRET_KEY=
SMTP_USER=
SMTP_PASS=
```

In Supabase Storage, create a **private** bucket named `resources`. Use the Session Pooler connection string for `DATABASE_URL`.

Then set up the database and start the app:

```bash
npx prisma migrate deploy
npx prisma generate
npm run dev
```

Open http://localhost:3000.

## Project structure

```
app/          pages and API routes
components/   UI components
lib/          ingestion, search, AI, auth and validation
prisma/       schema and migrations
proxy.ts      sends logged-out users to login
```

## Security

- Passwords are hashed; sessions use an `httpOnly` cookie
- Data routes check that the item belongs to the signed-in user
- Input is validated on the server
- Limits on failed logins, email codes and AI requests
- Protection against requests to private addresses when fetching links
- A password reset logs out other devices

## Privacy

The app uses Gemini's free tier, where Google may use submitted content to improve its products and people may review it. Do not upload confidential or personal material.

## Known limits

- Videos are saved but the AI cannot answer from them
- Scanned (image-only) PDFs are not readable
- Source citations are written by the model and not verified
- Some JavaScript-rendered web pages give no text
- The free database pauses after a week of very low activity

## Possible next steps

Video transcripts, OCR for scanned files, flashcards, search and tags.