import express from "express";
import cors from "cors";
import { resolve } from "node:path";
import { config } from "./config.js";
import { SignalForge } from "./pipeline.js";
import { ActionStatus } from "./types.js";

const app = express();
const system = new SignalForge();

app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use(express.static(resolve("public")));

app.get("/api/health", (_request, response) => {
  response.json({ ok: true, mode: system.mode });
});

app.get("/api/state", async (_request, response, next) => {
  try {
    response.json({ mode: system.mode, state: await system.state() });
  } catch (error) {
    next(error);
  }
});

app.post("/api/ingest", async (request, response, next) => {
  try {
    const { projectName, note } = request.body as { projectName?: string; note?: string };
    if (!note?.trim()) {
      response.status(400).json({ error: "note is required" });
      return;
    }

    const result = await system.ingest(projectName ?? "Default Project", note);
    response.json({ mode: system.mode, ...result, state: await system.state() });
  } catch (error) {
    next(error);
  }
});

app.post("/api/brief", async (request, response, next) => {
  try {
    const { projectId, question } = request.body as { projectId?: string; question?: string };
    if (!projectId) {
      response.status(400).json({ error: "projectId is required" });
      return;
    }

    const brief = await system.createBrief(projectId, question ?? "What should happen next?");
    response.json({ brief, state: await system.state() });
  } catch (error) {
    next(error);
  }
});

app.patch("/api/actions/:id", async (request, response, next) => {
  try {
    const status = request.body.status as ActionStatus;
    if (!["open", "done", "deferred"].includes(status)) {
      response.status(400).json({ error: "status must be open, done, or deferred" });
      return;
    }

    const state = await system.setActionStatus(request.params.id, status);
    response.json({ state });
  } catch (error) {
    next(error);
  }
});

app.use((error: unknown, _request: express.Request, response: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Unknown error";
  response.status(500).json({ error: message });
});

app.listen(config.port, () => {
  console.log(`SignalForge running at http://localhost:${config.port}`);
  console.log(`AI mode: ${system.mode}`);
});
