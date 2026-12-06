import { test, describe, before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, json, type TestServer } from "./helpers.ts";

describe("bookmarks API", () => {
  let server: TestServer;
  before(async () => {
    server = await startServer();
  });
  after(async () => {
    await server.close();
  });

  test("GET /health", async () => {
    const res = await json(`${server.url}/health`);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ok: true });
  });

  test("POST /bookmarks creates a bookmark and normalizes tags", async () => {
    const res = await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://nodejs.org/api/test.html", title: "  node:test  ", tags: ["Docs", "node", "docs"] }),
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.title, "node:test");
    assert.deepEqual(res.body.tags, ["docs", "node"]);
    assert.equal(typeof res.body.id, "number");
  });

  test("POST /bookmarks rejects invalid input", async () => {
    const cases: Array<[unknown, string]> = [
      [{ title: "no url" }, "url"],
      [{ url: "javascript:alert(1)", title: "x" }, "url"],
      [{ url: "https://example.com" }, "title"],
      [{ url: "https://example.com", title: "x", tags: "docs" }, "tags"],
      [[1, 2], "body"],
    ];
    for (const [body, field] of cases) {
      const res = await json(`${server.url}/bookmarks`, { method: "POST", body: JSON.stringify(body) });
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.equal(res.body.field, field);
    }
  });

  test("GET /bookmarks/:id and DELETE", async () => {
    const created = await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/a", title: "A" }),
    });
    const id = created.body.id;
    assert.equal((await json(`${server.url}/bookmarks/${id}`)).body.title, "A");
    assert.equal((await json(`${server.url}/bookmarks/${id}`, { method: "DELETE" })).status, 204);
    assert.equal((await json(`${server.url}/bookmarks/${id}`)).status, 404);
  });

  test("GET /bookmarks filters by tag", async () => {
    await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/tagged", title: "Tagged", tags: ["reading"] }),
    });
    const res = await json(`${server.url}/bookmarks?tag=Reading`);
    assert.equal(res.status, 200);
    assert.equal(res.body.items.length, 1);
    assert.equal(res.body.items[0].title, "Tagged");
  });

  test("GET /bookmarks validates paging parameters", async () => {
    assert.equal((await json(`${server.url}/bookmarks?limit=0`)).status, 400);
    assert.equal((await json(`${server.url}/bookmarks?page=abc`)).status, 400);
  });
});
