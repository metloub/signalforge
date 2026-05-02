import "dotenv/config";

export const config = {
  port: Number(process.env.PORT ?? 8787),
  openaiApiKey: process.env.OPENAI_API_KEY ?? "",
  forceDemoMode: process.env.FORCE_DEMO_MODE === "true",
  model: process.env.OPENAI_MODEL ?? "gpt-4.1-mini",
  embeddingModel: process.env.OPENAI_EMBEDDING_MODEL ?? "text-embedding-3-small",
  dataFile: process.env.DATA_FILE ?? "data/signalforge.json"
};

export const hasOpenAIKey = !config.forceDemoMode && config.openaiApiKey.trim().length > 0;
