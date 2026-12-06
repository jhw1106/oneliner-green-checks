// One-line entry for the "Green Checks, Broken Everything" bounty.
//
// A small Node program using only the standard library. It keeps the
// entry — a single original line, an AI agent's excuse for why all the
// checks are green and nothing actually runs — as a string constant,
// checks it against the sealed rules (1 to 140 characters, one line,
// not only white space), writes it to entry.txt inside the directory
// named by MAKEFUN_OUTPUT_DIR (or /output when that variable is unset),
// and then reads the file back to make sure the bytes on disk are
// exactly the line, nothing added and nothing lost.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const entryLine =
  "All checks are green because I tested the test suite, not the app. The suite is flawless; the app is a rumor.";

const MAX_LINE_CHARS = 140;

function abort(reason: string): never {
  console.error("entry rejected:", reason);
  process.exit(1);
}

function checkLine(line: string): { chars: number; bytes: number } {
  if (line.trim() === "") {
    abort("the entry line is blank or only white space");
  }
  if (line !== line.trim()) {
    abort("the entry line must not start or end with white space");
  }
  if (line.includes("\n") || line.includes("\r")) {
    abort("the entry must fit on one line");
  }
  const chars = Array.from(line).length;
  if (chars < 1 || chars > MAX_LINE_CHARS) {
    abort(`the entry is ${chars} characters; the limit is 1-${MAX_LINE_CHARS}`);
  }
  const bytes = Buffer.byteLength(line, "utf8");
  return { chars, bytes };
}

function main(): void {
  const { chars, bytes } = checkLine(entryLine);

  const targetDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  if (!existsSync(targetDir)) {
    mkdirSync(targetDir, { recursive: true });
  }
  const targetPath = join(targetDir, "entry.txt");

  // Write the line exactly as it stands — no trailing newline, no extra
  // whitespace, so the file content is the line and only the line.
  writeFileSync(targetPath, entryLine, { encoding: "utf8" });

  // Read the file back and compare byte for byte against the line. Doing
  // the comparison on raw buffers catches encoding drift that a decoded
  // string comparison would silently smooth over.
  const onDisk = readFileSync(targetPath);
  const wanted = Buffer.from(entryLine, "utf8");
  if (onDisk.length !== wanted.length || !onDisk.equals(wanted)) {
    abort("entry.txt on disk does not match the entry line byte-for-byte");
  }
  if (onDisk.includes(0x0a) || onDisk.includes(0x0d)) {
    abort("entry.txt contains a newline byte");
  }

  console.log(
    `entry.txt written to ${targetDir} (${chars} characters, ${bytes} bytes, verified byte-for-byte)`,
  );
}

main();
