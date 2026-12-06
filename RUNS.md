# Agent runs

Each task below was given to a coding agent as written, through a Tokenomat API key, on December 6, 2026.
The full write-up with an itemized receipt: https://tokenomat.ai/blog/coding-agent-task-cost-receipt

| # | Task | Agent and model | Commit | Requests | Charged |
|---|---|---|---|---|---|
| 1 | Add `PATCH /bookmarks/:id` with validation, tests and docs | Claude Code 2.1.329, Claude Sonnet 5.5 | [1b75b2e](https://github.com/Tokenomat-ai/agent-tasks/commit/1b75b2e) | 10 | $0.261062 |

Prices are the model developer's list prices as of the run date.

## Task 1 prompt (Claude Code)

```text
Add a PATCH /bookmarks/:id endpoint for partial updates of a bookmark's url, title and tags.

- Reuse the validation rules that POST /bookmarks already uses for each field.
- Return 400 for an empty body, a non-object body or unknown fields; 404 for a bookmark that does not exist.
- Return the updated bookmark with 200. Keep id and createdAt unchanged.
- Add tests for the success path and for each error case, and document the endpoint in README.md.

Run `npm test` and `npm run typecheck` before you finish; both must pass. Then commit the change with a short message.
```
