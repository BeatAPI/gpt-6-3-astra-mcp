<a href="https://beatapi.io/gpt-6-3-astra-api?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp"><img src="./assets/readme-hero.webp" width="100%" alt="GPT-6.3 Astra developer tools on BeatAPI"></a>

[Astra prompts](https://github.com/BeatAPI/awesome-gpt-6-3-astra-prompts?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [3D prompt library](https://github.com/BeatAPI/awesome-3d-prompts?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [API starter](https://github.com/BeatAPI/gpt-6-3-astra-api?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [MCP server](https://github.com/BeatAPI/gpt-6-3-astra-mcp?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [n8n workflows](https://github.com/BeatAPI/n8n-nodes-gpt-6-3-astra?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp)

# GPT-6.3 Astra MCP server

Plan a time budget, estimate token costs and call Astra from an MCP client.

## Choose a connection

For a managed connection, start with [BeatAPI Hosted MCP](https://beatapi.io/mcp?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp). Its page lists supported clients and tools. The four tool names below belong to this stdio server (`io.github.BeatAPI/gpt-6-3-astra-mcp`).

### Quick start via npm (`npx`)

```json
{
  "mcpServers": {
    "gpt-6-3-astra": {
      "command": "npx",
      "args": ["-y", "@beatapi/gpt-6-3-astra-mcp"],
      "env": {
        "BEATAPI_API_KEY": "sk-your-beatapi-key"
      }
    }
  }
}
```

Or run directly from a shell:

```sh
npx -y @beatapi/gpt-6-3-astra-mcp
```

### Build from source or Docker

```sh
npm ci
npm run build
node dist/index.js
```

Point your MCP client's stdio command at `node` with the absolute path to `dist/index.js`. The process waits for MCP frames on stdin. To check the handshake and tools interactively through the test client, run `npm test`. Export `BEATAPI_API_KEY` to the process for online calls. Docker users can build the local Dockerfile and run with `docker run -i --rm -e BEATAPI_API_KEY astra-mcp` after tagging the image `astra-mcp`.

| Tool | Example arguments | Result |
|---|---|---|
| `gpt_6_3_astra_respond` | `{"input":"Design a tabletop lighting rig","reasoning_effort":"medium"}` | One paid Responses result; optional instructions, tool schemas, media input content and structured format |
| `gpt_6_3_astra_persistent_plan` | `{"task":"Review a turntable shot","hours":8,"interval_minutes":60}` | Four phases, acceptance checks, maximum requests and per-call assumptions |
| `gpt_6_3_astra_pricing` | `{"input_tokens":100000,"cached_tokens":20000,"output_tokens":1000}` | Tier, estimated USD and savings; total input includes cache reads and writes |
| `gpt_6_3_astra_client_config` | `{"client":"codex"}` | Snippet for `codex`, `claude_code`, `cursor`, `opencode` or `openai_sdk` |

For image URLs, pass a user message containing `{"type":"input_image","image_url":"<your HTTPS image URL>"}`. For video with a compatible file ID, use `input_video_reference` and the server-side `video_read` tool. The server forwards tool calls and structured output; execution of custom functions belongs to the caller. Use `online:true` in the planner only when you want a separate paid request to tailor its criteria.

## Estimate a run

| Input length per request | Rate card | Input | Cached input | Cache write | Output |
|---|---|---:|---:|---:|---:|
| ≤272,000 tokens | BeatAPI | $2.00 | $0.10 | $2.50 | $10.00 |
| ≤272,000 tokens | OpenAI Standard | $8.00 | $0.40 | $10.00 | $40.00 |
| >272,000 tokens | BeatAPI | $4.00 | $0.20 | $5.00 | $15.00 |
| >272,000 tokens | OpenAI Standard | $16.00 | $0.80 | $20.00 | $60.00 |

USD per million tokens, checked December 12, 2026. Each BeatAPI rate is one quarter of the corresponding standard rate, matching GPT-6.2 Astra on this card. With 100,000 uncached input tokens and 1,000 output tokens, one standard-length request costs an estimated **$0.21 on BeatAPI** and **$0.84 at OpenAI Standard**. Media processing, retries and additional calls can change the total.

A plan reserves no quota and starts no scheduled work. Apply the token estimates to **each checkpoint**. Reusing a large prior response can move the next request into the long-context band. Authentication, native media and the managed server's current tool set require separate live verification.

[Model overview](https://beatapi.io/gpt-6-3-astra-api?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [Pricing](https://beatapi.io/pricing?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [API keys](https://beatapi.io/dashboard/apikeys?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp) · [Documentation](https://beatapi.io/docs?utm_source=github&utm_medium=referral&utm_campaign=gpt-6-3-astra-mcp)
