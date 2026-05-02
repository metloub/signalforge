export type MemoryKind = "fact" | "decision" | "risk" | "constraint" | "person" | "artifact";
export type Priority = "low" | "medium" | "high";
export type ActionStatus = "open" | "done" | "deferred";

export interface Project {
  id: string;
  name: string;
  summary: string;
  createdAt: string;
  updatedAt: string;
}

export interface SourceNote {
  id: string;
  projectId: string;
  content: string;
  createdAt: string;
}

export interface Memory {
  id: string;
  projectId: string;
  sourceNoteId: string;
  kind: MemoryKind;
  text: string;
  importance: number;
  embedding: number[];
  createdAt: string;
}

export interface ActionItem {
  id: string;
  projectId: string;
  sourceNoteId?: string;
  title: string;
  priority: Priority;
  status: ActionStatus;
  rationale: string;
  createdAt: string;
  updatedAt: string;
}

export interface Brief {
  id: string;
  projectId: string;
  title: string;
  summary: string;
  nextSteps: string[];
  risks: string[];
  questions: string[];
  citedMemoryIds: string[];
  createdAt: string;
}

export interface AppState {
  projects: Project[];
  notes: SourceNote[];
  memories: Memory[];
  actions: ActionItem[];
  briefs: Brief[];
}

export interface ExtractedMemory {
  kind: MemoryKind;
  text: string;
  importance: number;
}

export interface ExtractedAction {
  title: string;
  priority: Priority;
  rationale: string;
}

export interface ExtractionResult {
  projectSummary: string;
  memories: ExtractedMemory[];
  actions: ExtractedAction[];
}

export interface RetrievedContext {
  memories: Array<Memory & { score: number }>;
  actions: ActionItem[];
}
