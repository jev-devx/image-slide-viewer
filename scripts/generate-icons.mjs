#!/usr/bin/env node
/**
 * Generate PNG icons from icon.svg at all required sizes.
 * Run: node scripts/generate-icons.mjs
 */
import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const svgPath = join(__dirname, "../icons/icon.svg");
const svgData = readFileSync(svgPath, "utf-8");

const sizes = [16, 32, 48, 128];

for (const size of sizes) {
  const resvg = new Resvg(svgData, {
    fitTo: { mode: "width", value: size },
  });
  const rendered = resvg.render();
  const pngBuffer = rendered.asPng();
  const outPath = join(__dirname, `../icons/icon${size}.png`);
  writeFileSync(outPath, pngBuffer);
  console.log(`✓ icon${size}.png`);
}
