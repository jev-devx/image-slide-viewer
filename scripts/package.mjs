import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, renameSync, rmdirSync, unlinkSync } from "node:fs";
import { basename, dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

const projectRoot = dirname(dirname(fileURLToPath(import.meta.url)));
const outputPath = resolve(projectRoot, "../image-slide-viewer.zip");

if (existsSync(outputPath)) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question(`${basename(outputPath)} already exists. Overwrite? [y/N] `);
  rl.close();
  if (answer.toLowerCase() !== "y") {
    console.log("Aborted.");
    process.exit(1);
  }
}

const files = [
  "manifest.json",
  "dist/content.js",
  "dist/content.css",
  "dist/popup.js",
  "popup/popup.html",
  "popup/popup.css",
  "background/serviceWorker.js",
  ...[16, 32, 48, 128].map((size) => `icons/icon${size}.png`),
];
const tempDir = mkdtempSync(resolve(dirname(outputPath), ".isv-package-"));
const archive = resolve(tempDir, basename(outputPath));
try {
  const options = { stdio: "inherit", cwd: projectRoot };
  if (process.platform === "win32") {
    execFileSync("tar.exe", ["-a", "-cf", archive, ...files], options);
  } else {
    execFileSync("zip", [archive, ...files], options);
  }
  renameSync(archive, outputPath);
  console.log(`Created: ${outputPath}`);
} finally {
  if (existsSync(archive)) unlinkSync(archive);
  rmdirSync(tempDir);
}
