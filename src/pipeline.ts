import { AiClient } from "./openaiClient.js";
import { Store } from "./store.js";
import { cosineSimilarity } from "./vector.js";
import { config } from "./config.js";
import { ActionItem, Brief, Memory, RetrievedContext } from "./types.js";
import { createId, nowIso } from "./ids.js";

export class SignalForge {
  private readonly ai = new AiClient();
  private readonly store = new Store(config.dataFile);

  get mode(): "openai" | "demo" {
    return this.ai.mode;
  }

  async state() {
    return this.store.read();
  }

  async ingest(projectName: string, noteContent: string): Promise<{ projectId: string; brief: Brief }> {
    const project = await this.store.findOrCreateProject(projectName);
    const extracted = await this.ai.extract(noteContent);
    const timestamp = nowIso();
    const sourceNote = {
      id: createId("note"),
      projectId: project.id,
      content: noteContent,
      createdAt: timestamp
    };

    const memories: Memory[] = [];
    for (const item of extracted.memories) {
      memories.push({
        id: createId("mem"),
        projectId: project.id,
        sourceNoteId: sourceNote.id,
        kind: item.kind,
        text: item.text,
        importance: Math.max(1, Math.min(5, Math.round(item.importance))),
        embedding: await this.ai.embed(`${item.kind}: ${item.text}`),
        createdAt: timestamp
      });
    }

    const actions: ActionItem[] = extracted.actions.map((action) => ({
      id: createId("act"),
      projectId: project.id,
      sourceNoteId: sourceNote.id,
      title: action.title,
      priority: action.priority,
      status: "open",
      rationale: action.rationale,
      createdAt: timestamp,
      updatedAt: timestamp
    }));

    await this.store.update((state) => {
      const currentProject = state.projects.find((item) => item.id === project.id);
      if (currentProject) {
        currentProject.summary = extracted.projectSummary;
        currentProject.updatedAt = timestamp;
      }
      state.notes.push(sourceNote);
      state.memories.push(...memories);
      state.actions.push(...actions);
    });

    const brief = await this.createBrief(project.id, "What changed and what should happen next?");
    return { projectId: project.id, brief };
  }

  async createBrief(projectId: string, question: string): Promise<Brief> {
    const state = await this.store.read();
    const project = state.projects.find((item) => item.id === projectId);
    if (!project) throw new Error(`Unknown project: ${projectId}`);

    const context = await this.retrieve(projectId, question || project.summary);
    const brief = await this.ai.brief(project.name, project.id, question, context);

    await this.store.update((nextState) => {
      nextState.briefs.push(brief);
    });

    return brief;
  }

  async retrieve(projectId: string, query: string, limit = 8): Promise<RetrievedContext> {
    const state = await this.store.read();
    const queryEmbedding = await this.ai.embed(query);
    const memories = state.memories
      .filter((memory) => memory.projectId === projectId)
      .map((memory) => ({
        ...memory,
        score: cosineSimilarity(queryEmbedding, memory.embedding) * 0.75 + (memory.importance / 5) * 0.25
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    const actions = state.actions
      .filter((action) => action.projectId === projectId)
      .sort((a, b) => priorityRank(b.priority) - priorityRank(a.priority) || a.createdAt.localeCompare(b.createdAt))
      .slice(0, 12);

    return { memories, actions };
  }

  async setActionStatus(actionId: string, status: ActionItem["status"]) {
    return this.store.update((state) => {
      const action = state.actions.find((item) => item.id === actionId);
      if (!action) throw new Error(`Unknown action: ${actionId}`);
      action.status = status;
      action.updatedAt = nowIso();
    });
  }
}

function priorityRank(priority: ActionItem["priority"]): number {
  return { low: 1, medium: 2, high: 3 }[priority];
}
