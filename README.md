# SignalForge

SignalForge is a memory-driven project intelligence system for the OpenAI Discord dev challenge. It turns messy project notes into persistent state: durable memories, ranked actions, semantic retrieval, and cited mission briefs.

This is deliberately not a chat UI. The app has a data model, state transitions, retrieval, action status updates, and repeatable workflows.

## What It Builds

- A local web app for ingesting messy project notes.
- A persistent JSON state store for projects, notes, memories, actions, and briefs.
- A retrieval layer that ranks stored memory by semantic similarity plus importance.
- A brief generator that cites memory IDs instead of inventing context.
- A CLI for ingestion and brief generation.
- A demo mode that runs without an API key, so reviewers can try the system safely.

## How It Uses OpenAI APIs

SignalForge uses two OpenAI API capabilities when `OPENAI_API_KEY` is set:

- **Responses API with structured outputs** extracts a typed object from raw notes: project summary, durable memory, and action items.
- **Embeddings API** embeds each memory and each brief query so the system can retrieve relevant historical context before generating a brief.

The implementation follows the official OpenAI JavaScript SDK pattern using `openai.responses.parse(...)`, Zod schemas, and `openai.embeddings.create(...)`.

## Why AI Was Necessary

The core problem is transforming unstructured human project notes into reusable operational state. A rules-only app can store notes, but it cannot reliably identify what is a decision, risk, constraint, artifact, owner, or next action across arbitrary phrasing. OpenAI provides the semantic extraction and retrieval substrate; the app provides the system around it: persistence, ranking, citations, and state changes.

## How To Run

Install dependencies:

```bash
npm install
```

Run in demo mode:

```bash
npm run dev
```

Open:

```text
http://localhost:8787
```

Run with OpenAI APIs:

```bash
cp .env.example .env
```

Add your key to `.env`:

```bash
OPENAI_API_KEY=sk-...
```

Start the app:

```bash
npm run dev
```

If your key has no remaining quota, OpenAI returns `429 insufficient_quota`. Add billing credits or use a funded OpenAI project key. SignalForge will fall back to deterministic demo behavior instead of crashing, so the app remains reviewable.

To force demo mode even when `OPENAI_API_KEY` is present:

```bash
FORCE_DEMO_MODE=true npm run dev
```

## CLI

Ingest a note:

```bash
npm run ingest -- --project "Discord Challenge Build" --note "We decided to build a stateful AI system. Risk: shallow demo. Need retrieval and action tracking."
```

Quotes are recommended for shell safety, but the CLI also accepts multi-word values after `--project`, `--note`, and `--question`.

Generate a brief:

```bash
npm run brief -- --project "Discord Challenge Build" --question "What should happen next?"
```

## Scripts

```bash
npm run dev      # start the web app with auto-reload
npm start        # start the web app once
npm run build    # TypeScript check
npm test         # run unit tests
```

## Data And Secrets

- Local state is saved to `data/signalforge.json`.
- `data/` is ignored by git.
- `.env` is ignored by git.
- No API keys are committed.

## Suggested Demo Flow

1. Start the app.
2. Paste a messy note containing decisions, blockers, owners, and tasks.
3. Click **Ingest note**.
4. Show that the system creates persistent memories, open actions, and a cited brief.
5. Mark an action done, ingest another note, and regenerate the brief to show stateful behavior.
