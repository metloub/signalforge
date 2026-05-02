import { describe, expect, it } from "vitest";
import { cosineSimilarity, deterministicEmbedding } from "../src/vector.js";

describe("deterministicEmbedding", () => {
  it("creates stable vectors for the same text", () => {
    expect(deterministicEmbedding("risk blocked launch")).toEqual(deterministicEmbedding("risk blocked launch"));
  });

  it("scores related text higher than unrelated text", () => {
    const query = deterministicEmbedding("blocked launch risk");
    const related = deterministicEmbedding("launch is blocked by a risk");
    const unrelated = deterministicEmbedding("invoice payment schedule");

    expect(cosineSimilarity(query, related)).toBeGreaterThan(cosineSimilarity(query, unrelated));
  });
});
