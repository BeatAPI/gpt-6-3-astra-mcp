import assert from "node:assert/strict";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { quote } from "../dist/pricing.js";

test("exact inclusive threshold, cache split and long rates", () => {
  const usage = {input_tokens:272000,cached_tokens:1000,cache_write_tokens:1000,output_tokens:100};
  assert.deepEqual(quote(usage),{tier:"0_272k",beatapi_usd:0.5436,openai_usd:2.1744,savings_usd:1.6308,rate_discount_percent:75});
  assert.equal(quote({...usage,input_tokens:272001}).beatapi_usd,1.086704);
  assert.throws(()=>quote({...usage,cached_tokens:272000}));
  assert.throws(()=>quote({...usage,output_tokens:128001}));
});
test("initialize compiled stdio server and call offline tools", async () => {
  const transport=new StdioClientTransport({command:process.execPath,args:["dist/index.js"],env:{BEATAPI_API_KEY:""}});
  const client=new Client({name:"local-smoke",version:"1.0.0"});
  await client.connect(transport);
  try {
    assert.equal(client.getServerVersion().version,"0.1.0");
    const names=(await client.listTools()).tools.map(t=>t.name);
    assert.equal(names.length,4);
    const call=async (tool,args) => {
      const out=await client.callTool({name:"gpt_6_3_astra_"+tool,arguments:args});
      assert.ok(!out.isError,out.content[0].text);
      return JSON.parse(out.content[0].text);
    };
    assert.equal((await call("pricing",{input_tokens:1000})).estimate.beatapi_usd,0.002);
    const plan=await call("persistent_plan",{hours:8,task:"Light a turntable"});
    assert.equal(plan.max_calls,8);
    assert.equal(plan.estimated_openai_usd,4*plan.estimated_beatapi_usd);
    for(const name of ["claude_code","codex","cursor","opencode","openai_sdk"]) {
      assert.ok((await call("client_config",{client:name})).snippet.length>30);
    }
    const missing=await client.callTool({name:"gpt_6_3_astra_respond",arguments:{input:"test"}});
    assert.equal(missing.isError,true);
  } finally { await client.close(); }
});

test("online tools forward a single request through a mocked server transport",async()=>{
  const transport=new StdioClientTransport({command:process.execPath,args:["--import","./tests/mock-fetch.mjs","dist/index.js"],env:{BEATAPI_API_KEY:"offline-fixture"}});
  const client=new Client({name:"forwarding-test",version:"1.0.0"});
  await client.connect(transport);
  try {
    const input=[{role:"user",content:[{type:"input_image",image_url:"https://fixture.invalid/frame.png"}]}];
    const response=await client.callTool({name:"gpt_6_3_astra_respond",arguments:{input,
      instructions:"Inspect exposure",system:"Review this frame",reasoning_effort:"medium",text_format:{type:"json_object"},
      tools:[{type:"function",name:"scene_fps",parameters:{type:"object",properties:{}}}]}});
    assert.ok(!response.isError,response.content[0].text);
    const {received}=JSON.parse(response.content[0].text);
    assert.deepEqual(received.input,input);
    assert.equal(received.reasoning.effort,"medium");
    assert.equal(received.text.format.type,"json_object");
    assert.equal(received.tools[0].name,"scene_fps");
    const plan=await client.callTool({name:"gpt_6_3_astra_persistent_plan",arguments:{task:"Review lighting",hours:24,online:true}});
    assert.ok(!plan.isError,plan.content[0].text);
    assert.equal(JSON.parse(plan.content[0].text).detail.received.model,"gpt-6.3-astra");
  } finally { await client.close(); }
});
