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

  test("PATCH /bookmarks/:id updates url, title and tags", async () => {
    const created = await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/before", title: "Before", tags: ["old"] }),
    });
    const id = created.body.id;

    const res = await json(`${server.url}/bookmarks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ url: "https://example.com/after", title: "  After  ", tags: ["New", "new", "reading"] }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.id, id);
    assert.equal(res.body.createdAt, created.body.createdAt);
    assert.equal(res.body.url, new URL("https://example.com/after").toString());
    assert.equal(res.body.title, "After");
    assert.deepEqual(res.body.tags, ["new", "reading"]);

    const fetched = await json(`${server.url}/bookmarks/${id}`);
    assert.deepEqual(fetched.body, res.body);
  });

  test("PATCH /bookmarks/:id updates only the provided fields", async () => {
    const created = await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/partial", title: "Partial", tags: ["keep"] }),
    });
    const id = created.body.id;

    const res = await json(`${server.url}/bookmarks/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ title: "Renamed" }),
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.title, "Renamed");
    assert.equal(res.body.url, created.body.url);
    assert.deepEqual(res.body.tags, ["keep"]);
    assert.equal(res.body.createdAt, created.body.createdAt);
  });

  test("PATCH /bookmarks/:id rejects invalid input", async () => {
    const created = await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/valid", title: "Valid", tags: ["docs"] }),
    });
    const id = created.body.id;

    const cases: Array<[unknown, string]> = [
      [{}, "body"],
      [[1, 2], "body"],
      [{ id: 2 }, "id"],
      [{ createdAt: "2020-01-01T00:00:00.000Z" }, "createdAt"],
      [{ url: "javascript:alert(1)" }, "url"],
      [{ title: "   " }, "title"],
      [{ tags: "docs" }, "tags"],
    ];
    for (const [body, field] of cases) {
      const res = await json(`${server.url}/bookmarks/${id}`, { method: "PATCH", body: JSON.stringify(body) });
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.equal(res.body.field, field);
    }

    const unchanged = await json(`${server.url}/bookmarks/${id}`);
    assert.equal(unchanged.body.title, "Valid");
    assert.deepEqual(unchanged.body.tags, ["docs"]);
  });

  test("PATCH /bookmarks/:id rejects an empty body", async () => {
    const created = await json(`${server.url}/bookmarks`, {
      method: "POST",
      body: JSON.stringify({ url: "https://example.com/empty-patch", title: "Empty" }),
    });
    const res = await json(`${server.url}/bookmarks/${created.body.id}`, { method: "PATCH" });
    assert.equal(res.status, 400);
  });

  test("PATCH /bookmarks/:id returns 404 for a missing bookmark", async () => {
    const res = await json(`${server.url}/bookmarks/999999`, {
      method: "PATCH",
      body: JSON.stringify({ title: "Missing" }),
    });
    assert.equal(res.status, 404);
    assert.equal(res.body.error, "bookmark not found");
  });

  test("GET /bookmarks validates paging parameters", async () => {
    assert.equal((await json(`${server.url}/bookmarks?limit=0`)).status, 400);
    assert.equal((await json(`${server.url}/bookmarks?page=abc`)).status, 400);
  });
});
