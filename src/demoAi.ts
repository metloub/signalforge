import { ActionItem, Brief, ExtractionResult, Memory, Priority, RetrievedContext } from "./types.js";
import { createId, nowIso } from "./ids.js";

const priorityWords: Record<Priority, string[]> = {
  high: ["urgent", "blocked", "blocker", "critical", "risk", "today", "asap", "security"],
  medium: ["soon", "next", "should", "need", "follow up", "review"],
  low: ["later", "nice", "maybe", "consider"]
};

export function demoExtract(note: string): ExtractionResult {
  const sentences = note
    .split(/(?<=[.!?])\s+|\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length > 8)
    .slice(0, 12);

  const memories = sentences.map((sentence) => ({
    kind: inferKind(sentence),
    text: sentence,
    importance: inferImportance(sentence)
  }));

  const actions = sentences
    .filter((sentence) => /\b(todo|need|should|must|follow up|investigate|build|fix|ship|review|decide)\b/i.test(sentence))
    .slice(0, 6)
    .map((sentence) => ({
      title: sentence.replace(/^(todo|action|need to|we should|should|must):?\s*/i, "").slice(0, 120),
      priority: inferPriority(sentence),
      rationale: `Extracted from note: "${sentence.slice(0, 140)}"`
    }));

  return {
    projectSummary: summarize(sentences),
    memories: memories.length > 0 ? memories : [{ kind: "fact", text: note.slice(0, 500), importance: 2 }],
    actions
  };
}

export function demoBrief(projectName: string, question: string, context: RetrievedContext): Brief {
  const topMemories = context.memories.slice(0, 5);
  const openActions = context.actions.filter((action) => action.status === "open").slice(0, 5);
  const risks = topMemories.filter((memory) => memory.kind === "risk").map((memory) => memory.text);

  return {
    id: createId("brief"),
    projectId: topMemories[0]?.projectId ?? openActions[0]?.projectId ?? "",
    title: question ? `Brief: ${question}` : `${projectName} mission brief`,
    summary:
      topMemories.length > 0
        ? `The strongest current signal is: ${topMemories[0].text}`
        : "No project memory has been captured yet.",
    nextSteps: openActions.length > 0 ? openActions.map((action) => action.title) : ["Ingest a project note with decisions, risks, and tasks."],
    risks: risks.length > 0 ? risks : ["No explicit risks were found in the retrieved memory."],
    questions: ["What changed since the last note?", "Which open action should be closed next?"],
    citedMemoryIds: topMemories.map((memory) => memory.id),
    createdAt: nowIso()
  };
}

function inferKind(sentence: string): ExtractionResult["memories"][number]["kind"] {
  if (/\b(decided|decision|choose|chosen|approved)\b/i.test(sentence)) return "decision";
  if (/\b(risk|blocked|blocker|concern|issue|failure|problem)\b/i.test(sentence)) return "risk";
  if (/\b(must|cannot|constraint|requirement|required|deadline)\b/i.test(sentence)) return "constraint";
  if (/\b(api|repo|doc|database|dashboard|artifact|file)\b/i.test(sentence)) return "artifact";
  if (/\b[A-Z][a-z]+\b/.test(sentence) && /\b(owner|lead|stakeholder|user|customer)\b/i.test(sentence)) return "person";
  return "fact";
}

function inferPriority(sentence: string): Priority {
  const lower = sentence.toLowerCase();
  if (priorityWords.high.some((word) => lower.includes(word))) return "high";
  if (priorityWords.low.some((word) => lower.includes(word))) return "low";
  return "medium";
}

function inferImportance(sentence: string): number {
  if (inferPriority(sentence) === "high") return 5;
  if (/\b(decided|must|required|deadline|customer)\b/i.test(sentence)) return 4;
  return 3;
}

function summarize(sentences: string[]): string {
  if (sentences.length === 0) return "No summary could be extracted yet.";
  return sentences.slice(0, 2).join(" ");
}
