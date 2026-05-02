import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import { config, hasOpenAIKey } from "./config.js";
import { demoBrief, demoExtract } from "./demoAi.js";
import { deterministicEmbedding } from "./vector.js";
import { Brief, ExtractionResult, RetrievedContext } from "./types.js";
import { createId, nowIso } from "./ids.js";

const ExtractionSchema = z.object({
  projectSummary: z.string(),
  memories: z.array(
    z.object({
      kind: z.enum(["fact", "decision", "risk", "constraint", "person", "artifact"]),
      text: z.string(),
      importance: z.number().min(1).max(5)
    })
  ),
  actions: z.array(
    z.object({
      title: z.string(),
      priority: z.enum(["low", "medium", "high"]),
      rationale: z.string()
    })
  )
});

const BriefSchema = z.object({
  title: z.string(),
  summary: z.string(),
  nextSteps: z.array(z.string()),
  risks: z.array(z.string()),
  questions: z.array(z.string()),
  citedMemoryIds: z.array(z.string())
});

export class AiClient {
  private readonly client: OpenAI | null;
  private warnedAboutFallback = false;

  constructor() {
    this.client = hasOpenAIKey ? new OpenAI({ apiKey: config.openaiApiKey }) : null;
  }

  get mode(): "openai" | "demo" {
    return this.client ? "openai" : "demo";
  }

  async extract(note: string): Promise<ExtractionResult> {
    if (!this.client) return demoExtract(note);

    try {
      const response = await this.client.responses.parse({
        model: config.model,
        input: [
          {
            role: "system",
            content:
              "Extract durable project memory and actionable work from messy notes. Keep each memory atomic, factual, and reusable for future retrieval."
          },
          {
            role: "user",
            content: note
          }
        ],
        text: {
          format: zodTextFormat(ExtractionSchema, "project_extraction")
        }
      });

      return ExtractionSchema.parse(response.output_parsed);
    } catch (error) {
      this.warnAndFallback(error);
      return demoExtract(note);
    }
  }

  async embed(text: string): Promise<number[]> {
    if (!this.client) return deterministicEmbedding(text);

    try {
      const response = await this.client.embeddings.create({
        model: config.embeddingModel,
        input: text
      });

      return response.data[0].embedding;
    } catch (error) {
      this.warnAndFallback(error);
      return deterministicEmbedding(text);
    }
  }

  async brief(projectName: string, projectId: string, question: string, context: RetrievedContext): Promise<Brief> {
    if (!this.client) {
      return { ...demoBrief(projectName, question, context), projectId };
    }

    try {
      const response = await this.client.responses.parse({
        model: config.model,
        input: [
          {
            role: "system",
            content:
              "Create an operational project brief from retrieved memory. Cite only memory IDs that appear in the provided context. Do not invent state."
          },
          {
            role: "user",
            content: JSON.stringify(
              {
                projectName,
                question: question || "What should happen next?",
                memories: context.memories.map(({ embedding, score, ...memory }) => ({ ...memory, score })),
                actions: context.actions
              },
              null,
              2
            )
          }
        ],
        text: {
          format: zodTextFormat(BriefSchema, "project_brief")
        }
      });

      const parsed = BriefSchema.parse(response.output_parsed);

      return {
        id: createId("brief"),
        projectId,
        ...parsed,
        createdAt: nowIso()
      };
    } catch (error) {
      this.warnAndFallback(error);
      return { ...demoBrief(projectName, question, context), projectId };
    }
  }

  private warnAndFallback(error: unknown): void {
    if (this.warnedAboutFallback) return;

    const message = error instanceof Error ? error.message : "Unknown OpenAI API error";
    console.warn(`OpenAI API unavailable; falling back to demo mode. Reason: ${message}`);
    this.warnedAboutFallback = true;
  }
}
