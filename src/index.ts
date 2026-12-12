#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { quote, snapshot } from "./pricing.js";

const model = "gpt-6.3-astra";
const server = new McpServer({ name: "gpt-6-3-astra-mcp", version: "0.1.0" });
const count = z.number().int().nonnegative();
const usage = {
  input_tokens: count.default(0).describe("Total input in one request, including cache reads and writes"),
  cached_tokens: count.default(0), cache_write_tokens: count.default(0), output_tokens: count.default(0)
};
function result(data: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }] };
}
async function respond(body: Record<string, unknown>) {
  const key = process.env.BEATAPI_API_KEY;
  if (!key) throw new Error("Set BEATAPI_API_KEY for online requests");
  const response = await fetch("https://api.beatapi.io/v1/responses", {
    method: "POST", headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
    body: JSON.stringify({ ...body, model }), signal: AbortSignal.timeout(120000), redirect: "error"
  });
  if (!response.ok) throw new Error("BeatAPI HTTP " + response.status + ". Check quota, model access and input format.");
  return response.json();
}

server.registerTool("gpt_6_3_astra_respond", {
  description: "Send a Responses request. Input accepts message arrays with image URLs or hosted video references; tool calls are returned to the client.",
  inputSchema: {
    model: z.literal(model).optional(), input: z.union([z.string().min(1), z.array(z.record(z.unknown())).nonempty()]),
    instructions: z.string().optional(), system: z.string().optional(),
    reasoning_effort: z.enum(["low", "medium", "high"]).optional(),
    tools: z.array(z.record(z.unknown())).optional(), text_format: z.record(z.unknown()).optional(),
    max_output_tokens: count.min(1).max(128000).default(2000)
  }
}, async ({ input, instructions, system, reasoning_effort, tools, text_format, max_output_tokens }) =>
  result(await respond({ input, instructions: [system, instructions].filter(Boolean).join("\n") || undefined,
    tools, reasoning: reasoning_effort && { effort: reasoning_effort }, text: text_format && { format: text_format }, max_output_tokens })));

server.registerTool("gpt_6_3_astra_pricing", {
  description: "Compare token costs for one request in USD using the December 12 public rate card.", inputSchema: usage
}, async args => result({ ...snapshot, usage: args, estimate: quote(args) }));

server.registerTool("gpt_6_3_astra_persistent_plan", {
  description: "Plan a clock-budgeted project. Offline by default. Online adds one paid planning response.",
  inputSchema: {
    task: z.string().trim().min(1), hours: z.number().min(4).max(24), interval_minutes: z.number().int().min(5).max(240).default(60),
    input_tokens: count.default(4000), cached_tokens: usage.cached_tokens, cache_write_tokens: usage.cache_write_tokens,
    output_tokens: count.default(1000), online: z.boolean().default(false)
  }
}, async ({ task, hours, interval_minutes, online, ...usage }) => {
  const steps = Math.ceil(hours * 60 / interval_minutes);
  const perCall = quote(usage);
  const stages = [
    { until_minute: hours * 6, action: "Define an observable acceptance test and save the baseline." },
    { until_minute: hours * 42, action: "Revise one artifact per checkpoint. Save the artifact and evaluate the acceptance test." },
    { until_minute: hours * 54, action: "Repeat the test against the baseline and investigate the largest remaining discrepancy." },
    { until_minute: hours * 60, action: "Export the best artifact, evidence and remaining issues." }
  ];
  const plan = { task, hours, interval_minutes, stages, max_calls: steps, per_call_tokens: usage, per_call_estimate: perCall,
    estimated_beatapi_usd: Number((perCall.beatapi_usd * steps).toFixed(7)),
    estimated_openai_usd: Number((perCall.openai_usd * steps).toFixed(7)),
    stop: "Stop on acceptance, deadline or call cap. Resume with the original deadline.",
    assumptions: "One request per checkpoint at the stated token counts. Online planning and ancillary media charges are additional." };
  const detail = online ? await respond({ instructions: "Give task-specific deliverables, criteria and evidence for each stage.",
    input: JSON.stringify(plan), max_output_tokens: 1500 }) : undefined;
  return result({ ...plan, detail });
});

const configs = { claude_code: "claude-host.sh", codex: "codex.toml", cursor: "cursor.txt", opencode: "opencode.json", openai_sdk: "sdk.py" };
server.registerTool("gpt_6_3_astra_client_config", {
  description: "Read the setup snippet for your client. Claude Code can use the supplied local Messages bridge.",
  inputSchema: { client: z.enum(["claude_code", "codex", "cursor", "opencode", "openai_sdk"]).default("codex") }
}, async ({ client }) => {
  const read = (name: string) => readFile(new URL("../configs/" + name, import.meta.url), "utf8");
  return result({ client, snippet: await read(configs[client]),
    gateway_yaml: client === "claude_code" ? await read("claude-gateway.yaml") : undefined });
});

await server.connect(new StdioServerTransport());
