// main.ts — entry program for the make.fun bounty
// "The agent builds a game from one prompt" (post-x-the-agent-builds-a-game-from-20261202-0800).
//
// This entry is a post on X, so the program does exactly one thing: it takes
// POST.json — the file that names that post's address — out of this repository
// and puts a byte-identical copy where the grader looks for it, in the output
// directory the harness hands us through MAKEFUN_OUTPUT_DIR. The house reads
// the post itself, straight from X; nothing written here counts toward it.

import { copyFile, mkdir, readFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? "out");

async function main(): Promise<void> {
  const source = join(repoRoot, "POST.json");
  const raw = await readFile(source, "utf8");

  if (Buffer.byteLength(raw, "utf8") > 16384) {
    throw new Error("POST.json is over the 16384 byte limit");
  }

  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("POST.json must hold a JSON object with a url field");
  }
  const url = (parsed as Record<string, unknown>).url;
  if (typeof url !== "string" || !/^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/[^/]+\/status\/\d+/.test(url)) {
    throw new Error("POST.json url is not an X post address");
  }
  const postId = url.match(/status\/(\d+)/)?.[1] ?? "unknown";
  if (postId === "unknown" || postId === "0") {
    throw new Error("POST.json url must name a real posted X post (status/0 is only a placeholder)");
  }

  await mkdir(outDir, { recursive: true });
  await copyFile(source, join(outDir, "POST.json"));
  const copied = await readFile(join(outDir, "POST.json"), "utf8");
  if (copied !== raw) {
    throw new Error("POST.json copy differs from the source");
  }
  console.log(`POST.json copied to ${join(outDir, "POST.json")} (post ${postId})`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
