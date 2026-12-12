// USD per million tokens. Input totals include cache reads and writes.
export const snapshot = {
  date: "2026-12-12", currency: "USD", unit: "1M tokens", threshold: 272000,
  tiers: {
    "0_272k": { beatapi: [2, 0.1, 2.5, 10], openai: [8, 0.4, 10, 40] },
    "272k_plus": { beatapi: [4, 0.2, 5, 15], openai: [16, 0.8, 20, 60] }
  }, columns: ["uncached_input", "cached_input", "cache_write", "output"]
};
export interface Usage { input_tokens: number; cached_tokens: number; cache_write_tokens: number; output_tokens: number }
export function quote(u: Usage) {
  const { input_tokens, cached_tokens, cache_write_tokens, output_tokens } = u;
  if (Object.values(u).some(v => !Number.isSafeInteger(v) || v < 0)) throw new Error("Expected non-negative integer counts");
  if (cached_tokens + cache_write_tokens > input_tokens) throw new Error("Cache buckets exceed total input");
  if (input_tokens + output_tokens > 1050000 || output_tokens > 128000) throw new Error("Counts exceed model limits");
  const tier = input_tokens <= snapshot.threshold ? "0_272k" : "272k_plus";
  const counts = [input_tokens - cached_tokens - cache_write_tokens, cached_tokens, cache_write_tokens, output_tokens];
  const units = counts.reduce((sum, count, index) => sum + count * Math.round(snapshot.tiers[tier].beatapi[index] * 10), 0);
  return { tier, beatapi_usd: units / 1e7, openai_usd: 4 * units / 1e7, savings_usd: 3 * units / 1e7, rate_discount_percent: 75 };
}
