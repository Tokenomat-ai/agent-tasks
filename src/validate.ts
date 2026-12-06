import type { NewBookmark } from "./store.ts";

export class ValidationError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(message);
    this.field = field;
  }
}

const TAG = /^[a-z0-9-]{1,30}$/;
const MAX_TAGS = 10;
const MAX_TITLE = 200;

export function parseUrl(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new ValidationError("url", "url is required");
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ValidationError("url", "url must be an absolute URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ValidationError("url", "url must use http or https");
  }
  return parsed.toString();
}

export function parseTitle(value: unknown): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError("title", "title is required");
  }
  const title = value.trim();
  if (title.length > MAX_TITLE) {
    throw new ValidationError("title", `title must be at most ${MAX_TITLE} characters`);
  }
  return title;
}

export function parseTags(value: unknown): string[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw new ValidationError("tags", "tags must be an array");
  if (value.length > MAX_TAGS) throw new ValidationError("tags", `at most ${MAX_TAGS} tags`);
  const tags = value.map((tag) => {
    if (typeof tag !== "string") throw new ValidationError("tags", "tags must be strings");
    const normalized = tag.trim().toLowerCase();
    if (!TAG.test(normalized)) {
      throw new ValidationError("tags", "tags may contain a-z, 0-9 and '-', up to 30 characters");
    }
    return normalized;
  });
  return [...new Set(tags)];
}

export function parseNewBookmark(body: unknown): NewBookmark {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("body", "body must be a JSON object");
  }
  const input = body as Record<string, unknown>;
  return {
    url: parseUrl(input.url),
    title: parseTitle(input.title),
    tags: parseTags(input.tags),
  };
}

export type BookmarkPatch = Partial<NewBookmark>;

const PATCH_FIELDS = ["url", "title", "tags"] as const;
type PatchField = (typeof PATCH_FIELDS)[number];

export function parseBookmarkPatch(body: unknown): BookmarkPatch {
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ValidationError("body", "body must be a JSON object");
  }
  const input = body as Record<string, unknown>;
  const keys = Object.keys(input);
  if (keys.length === 0) {
    throw new ValidationError("body", "body must contain url, title or tags");
  }
  const patch: BookmarkPatch = {};
  for (const key of keys) {
    if (!(PATCH_FIELDS as readonly string[]).includes(key)) {
      throw new ValidationError(key, `unknown field: ${key}`);
    }
    switch (key as PatchField) {
      case "url":
        patch.url = parseUrl(input.url);
        break;
      case "title":
        patch.title = parseTitle(input.title);
        break;
      case "tags":
        patch.tags = parseTags(input.tags);
        break;
    }
  }
  return patch;
}

export function parsePositiveInt(value: string | null, field: string, fallback: number, max: number): number {
  if (value === null) return fallback;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1 || n > max) {
    throw new ValidationError(field, `${field} must be an integer from 1 to ${max}`);
  }
  return n;
}
