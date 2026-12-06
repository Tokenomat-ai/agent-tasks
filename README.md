# bookmarks-api

A small bookmarks REST API on plain `node:http` and TypeScript, with no runtime dependencies.
Node.js 22.18 or newer runs the `.ts` files directly.

We use this repository as a sandbox for real coding-agent tasks run through [Tokenomat](https://tokenomat.ai).
Each task is done on its own branch and merged into `main`, so you can see exactly what the agent changed.
The tasks, prompts and the cost of each run are in [RUNS.md](RUNS.md).

## Run

```bash
npm install        # only TypeScript and Node types, for the type check
npm test           # node --test
npm run typecheck  # tsc --noEmit
npm start          # http://localhost:3000
```

## API

| Method | Path | Description |
|---|---|---|
| `GET` | `/health` | Liveness check |
| `GET` | `/bookmarks?page=1&limit=20&tag=docs` | List bookmarks, newest last; `limit` is 1–100 |
| `POST` | `/bookmarks` | Create a bookmark: `{ "url": "https://…", "title": "…", "tags": ["docs"] }` |
| `GET` | `/bookmarks/:id` | Get one bookmark |
| `PATCH` | `/bookmarks/:id` | Partially update a bookmark: any of `url`, `title`, `tags`; returns the updated bookmark |
| `DELETE` | `/bookmarks/:id` | Delete a bookmark |

Validation errors return `400` with `{ "error": "…", "field": "…" }`.

- `url`: absolute `http` or `https` URL.
- `title`: 1–200 characters after trimming.
- `tags`: up to 10 tags; each is lowercased and must match `[a-z0-9-]{1,30}`. Duplicates are removed.

`PATCH /bookmarks/:id` accepts any non-empty subset of `url`, `title` and `tags`, using the same
validation rules as `POST /bookmarks`. Omitted fields keep their current values, and `id` and
`createdAt` are never changed. An empty body, a non-object body or an unknown field returns `400`;
a bookmark that does not exist returns `404`.

Data lives in memory and is lost on restart.

## License

MIT
