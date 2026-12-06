import { createServer } from "node:http";
import { createApp } from "./app.ts";

const port = Number(process.env.PORT ?? 3000);

createServer(createApp()).listen(port, () => {
  console.log(`bookmarks-api listening on http://localhost:${port}`);
});
