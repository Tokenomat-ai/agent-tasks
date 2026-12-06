import type { IncomingMessage, ServerResponse } from "node:http";
import { BookmarkStore } from "./store.ts";
import { paginate } from "./paginate.ts";
import {
  ValidationError,
  parseBookmarkPatch,
  parseNewBookmark,
  parsePositiveInt,
  parseTags,
} from "./validate.ts";

const MAX_BODY_BYTES = 64 * 1024;

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

function send(res: ServerResponse, status: number, body?: unknown): void {
  if (body === undefined) {
    res.writeHead(status).end();
    return;
  }
  res.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(body));
}

async function readJson(req: IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) throw new HttpError(413, "body too large");
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "body must be valid JSON");
  }
}

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(404, "bookmark not found");
  return id;
}

export function createApp(store = new BookmarkStore()) {
  return async function handle(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const url = new URL(req.url ?? "/", "http://localhost");
    const parts = url.pathname.split("/").filter(Boolean);

    try {
      if (parts.length === 1 && parts[0] === "health" && req.method === "GET") {
        return send(res, 200, { ok: true });
      }

      if (parts[0] !== "bookmarks" || parts.length > 2) {
        throw new HttpError(404, "not found");
      }

      if (parts.length === 1) {
        if (req.method === "GET") {
          const page = parsePositiveInt(url.searchParams.get("page"), "page", 1, 10_000);
          const limit = parsePositiveInt(url.searchParams.get("limit"), "limit", 20, 100);
          const tagParam = url.searchParams.get("tag");
          const tag = tagParam === null ? undefined : parseTags([tagParam])[0];
          return send(res, 200, paginate(store.list({ tag }), page, limit));
        }
        if (req.method === "POST") {
          const bookmark = store.add(parseNewBookmark(await readJson(req)));
          return send(res, 201, bookmark);
        }
        throw new HttpError(405, "method not allowed");
      }

      const id = parseId(parts[1]);
      if (req.method === "GET") {
        const bookmark = store.get(id);
        if (!bookmark) throw new HttpError(404, "bookmark not found");
        return send(res, 200, bookmark);
      }
      if (req.method === "PATCH") {
        const patch = parseBookmarkPatch(await readJson(req));
        const bookmark = store.update(id, patch);
        if (!bookmark) throw new HttpError(404, "bookmark not found");
        return send(res, 200, bookmark);
      }
      if (req.method === "DELETE") {
        if (!store.remove(id)) throw new HttpError(404, "bookmark not found");
        return send(res, 204);
      }
      throw new HttpError(405, "method not allowed");
    } catch (err) {
      if (err instanceof ValidationError) {
        return send(res, 400, { error: err.message, field: err.field });
      }
      if (err instanceof HttpError) {
        return send(res, err.status, { error: err.message });
      }
      console.error(err);
      return send(res, 500, { error: "internal error" });
    }
  };
}
