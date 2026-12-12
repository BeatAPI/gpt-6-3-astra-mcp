// Loaded only by the subprocess transport test. Reject every unexpected request.
import assert from "node:assert/strict";
globalThis.fetch = async (url, options) => {
  assert.equal(url, "https://api.beatapi.io/v1/responses");
  assert.equal(options.method, "POST");
  assert.equal(options.headers.Authorization, "Bearer offline-fixture");
  const body = JSON.parse(options.body);
  assert.equal(body.model, "gpt-6.3-astra");
  return Response.json({ object: "response", received: body });
};
