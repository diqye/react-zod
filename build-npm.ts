#!/usr/bin/env bun
import plugin from "bun-plugin-tailwind";
import { existsSync } from "fs";
import { rm } from "fs/promises";
import path from "path";



const formatFileSize = (bytes: number): string => {
  const units = ["B", "KB", "MB", "GB"];
  let size = bytes;
  let unitIndex = 0;

  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }

  return `${size.toFixed(2)} ${units[unitIndex]}`;
};

console.log("\n🚀 Starting build process...\n");

const outdir = path.join(process.cwd(), "dist-npm");

if (existsSync(outdir)) {
  console.log(`🗑️ Cleaning previous build at ${outdir}`);
  await rm(outdir, { recursive: true, force: true });
}

const start = performance.now();
await Bun.$`bunx tsc -p tsconfig.build.json`
console.log("\nTypescript 类型声明文件 -> 成功\n\n")

const entrypoint = "src/core/core.tsx"

// "peerDependencies": {
//   "react": "^19",
//   "react-dom": "^19",
//   "zod": "^4.2.1"
// },
const result = await Bun.build({
  entrypoints: [entrypoint],
  outdir,
  // plugins: [plugin],
  // minify: true,
  target: "browser",
  external: ["react","react-dom","zod"],
  // sourcemap: "linked",
  format: "esm",
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
});


const css_file = Bun.file("styles/globals.css")
const css_text = await css_file.text()
const start_flag = "/* bundle start */"
const start_index = css_text.indexOf(start_flag)
await Bun.write("dist.css",`
/* 本文件是自动生成的，请务修改 */
@source "./dist-npm/core.js";
${css_text.slice(start_index + start_flag.length)}
`)
console.log("css文件 -> 成功\n\n")

const core_file = Bun.file("dist-npm/core.js")
const js_text = await core_file.text()
await Bun.write("dist-npm/core.js",js_text.replaceAll('"use client"',""))
console.log("删除 use client  -> 成功\n\n")

const end = performance.now();

const output_to_table = (output: Bun.BuildArtifact) => ({
  File: path.relative(process.cwd(), output.path),
  Type: output.kind,
  Size: formatFileSize(output.size),
})
const outputTable = result.outputs.map(output_to_table);

console.table(outputTable);
const buildTime = (end - start).toFixed(2);

console.log(`\n✅ Build completed in ${buildTime}ms\n`);
