import { defineConfig } from "drizzle-kit";
import { readFile } from "fs/promises";
import { join } from "path";
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/database/schema.ts",
  out: "./drizzle",
  dbCredentials: {
    // token: await readFile(join('data', 'token.txt'), 'utf-8'),
    url: 'file:./data/db.sqlite'
  }
});
