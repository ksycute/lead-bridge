// Builds the single-file executable: `bun run build:win` (Windows x64, from
// Windows or Linux/WSL). `bun run build:win -- --target=linux` builds a Linux
// executable of the same thing for local testing.
//
//   1. next build (standalone output)
//   2. stage the server: standalone + static files + migrations + the native
//      modules for the target OS (sharp), all of drizzle-orm (the bun:sqlite
//      driver is loaded at runtime, so the tracer can't see it)
//   3. pack it as .build/app.tar.gz, which packaging/launcher.ts embeds
//   4. bun build --compile packaging/launcher.ts -> dist/
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const target = process.argv.includes("--target=linux") ? "linux" : "windows";
const skipNextBuild = process.argv.includes("--skip-next-build");
const build = path.join(root, ".build");
const stage = path.join(build, "app");
const cache = path.join(build, "cache");
const dist = path.join(root, "dist");
const outName = target === "windows" ? "lead-bridge.exe" : "lead-bridge";

function step(title: string) {
  console.log(`\n▶ ${title}`);
}

function run(cmd: string, args: string[], env: Record<string, string> = {}) {
  const result = spawnSync(cmd, args, { cwd: root, stdio: "inherit", env: { ...process.env, ...env } });
  if (result.status !== 0) {
    console.error(`\n✖ ${cmd} ${args.join(" ")} failed (${result.status ?? result.error?.message})`);
    process.exit(1);
  }
}

function copyDir(from: string, to: string) {
  fs.rmSync(to, { recursive: true, force: true });
  fs.cpSync(from, to, { recursive: true, dereference: true });
}

const pkgVersion = (name: string) =>
  JSON.parse(fs.readFileSync(path.join(root, "node_modules", name, "package.json"), "utf8")).version as string;

// 1. Next.js standalone build ---------------------------------------------------------
if (!skipNextBuild) {
  step("Next.js 빌드 (standalone)");
  run(process.platform === "win32" ? "npx.cmd" : "npx", ["next", "build"], { LEAD_BRIDGE_STANDALONE: "1" });
}
const standalone = path.join(root, ".next", "standalone");
if (!fs.existsSync(path.join(standalone, "server.js"))) {
  console.error("✖ .next/standalone/server.js가 없습니다. --skip-next-build 없이 다시 실행해 주세요.");
  process.exit(1);
}

// 2. Stage the server -----------------------------------------------------------------
step(`서버 파일 모으기 (${target})`);
fs.rmSync(stage, { recursive: true, force: true });
fs.mkdirSync(stage, { recursive: true });
fs.cpSync(standalone, stage, { recursive: true, dereference: true });
copyDir(path.join(root, ".next", "static"), path.join(stage, ".next", "static"));
if (fs.existsSync(path.join(root, "public"))) copyDir(path.join(root, "public"), path.join(stage, "public"));
copyDir(path.join(root, "drizzle"), path.join(stage, "drizzle"));
// Never ship local secrets, data or source files that the tracer may have picked up.
for (const name of [".env", ".env.local", "data", "src"]) fs.rmSync(path.join(stage, name), { recursive: true, force: true });

// drizzle-orm in full: drizzle-orm/bun-sqlite is required at runtime only under Bun.
copyDir(path.join(root, "node_modules", "drizzle-orm"), path.join(stage, "node_modules", "drizzle-orm"));
// sharp is imported lazily (business cards); make sure its JS is there.
copyDir(path.join(root, "node_modules", "sharp"), path.join(stage, "node_modules", "sharp"));
copyDir(path.join(root, "node_modules", "detect-libc"), path.join(stage, "node_modules", "detect-libc"));
copyDir(path.join(root, "node_modules", "semver"), path.join(stage, "node_modules", "semver"));

// @img holds sharp's platform binaries (sharp-<os>-<arch>, sharp-libvips-<os>-<arch>) and also
// plain JS helpers it needs everywhere (e.g. @img/colour): copy the helpers, then the binaries
// for the target only.
const imgDir = path.join(stage, "node_modules", "@img");
const isPlatformBinary = (name: string) => /^sharp-(libvips-)?(linux|linuxmusl|darwin|win32|wasm32)/.test(name);
fs.rmSync(imgDir, { recursive: true, force: true });
for (const name of fs.readdirSync(path.join(root, "node_modules", "@img"))) {
  if (!isPlatformBinary(name) || target === "linux") {
    copyDir(path.join(root, "node_modules", "@img", name), path.join(imgDir, name));
  }
}
if (target === "windows") {
  // The Linux binaries installed here are useless on Windows; fetch sharp's Windows build.
  fs.mkdirSync(cache, { recursive: true });
  const version = pkgVersion("sharp");
  const tgz = path.join(cache, `img-sharp-win32-x64-${version}.tgz`);
  if (!fs.existsSync(tgz)) {
    run(process.platform === "win32" ? "npm.cmd" : "npm", ["pack", `@img/sharp-win32-x64@${version}`, "--pack-destination", cache]);
    fs.renameSync(path.join(cache, `img-sharp-win32-x64-${version}.tgz`), tgz);
  }
  const dest = path.join(imgDir, "sharp-win32-x64");
  fs.mkdirSync(dest, { recursive: true });
  run("tar", ["-xzf", tgz, "-C", dest, "--strip-components=1"]);
}
console.log(`  @img: ${fs.readdirSync(imgDir).join(", ")}`);

// 3. Pack -----------------------------------------------------------------------------
step("압축");
const archive = path.join(build, "app.tar.gz");
fs.rmSync(archive, { force: true });
run("tar", ["-czf", archive, "-C", stage, "."]);
const buildId = createHash("sha256").update(fs.readFileSync(archive)).digest("hex").slice(0, 12);
console.log(`  ${(fs.statSync(archive).size / 1024 / 1024).toFixed(1)}MB, build ${buildId}`);

// 4. Compile the launcher -------------------------------------------------------------
step("실행 파일 만들기");
fs.mkdirSync(dist, { recursive: true });
const outfile = path.join(dist, outName);
const args = [
  "build",
  "--compile",
  `--target=${target === "windows" ? "bun-windows-x64" : "bun-linux-x64"}`,
  "--minify",
  "--define",
  `LEAD_BRIDGE_BUILD=${JSON.stringify(buildId)}`,
  path.join(root, "packaging", "launcher.ts"),
  "--outfile",
  outfile,
];
// Icon and version info need Windows APIs, so they only work when building on Windows.
const icon = path.join(root, "packaging", "icon.ico");
if (target === "windows" && process.platform === "win32" && fs.existsSync(icon)) {
  args.push(`--windows-icon=${icon}`);
}
run(process.execPath, args);

// Ship an example settings file next to the executable.
fs.copyFileSync(path.join(root, "packaging", "env.local.example"), path.join(dist, ".env.local.example"));
fs.copyFileSync(path.join(root, "packaging", "README.txt"), path.join(dist, "README.txt"));

console.log(`\n✔ ${path.relative(root, outfile)} (${(fs.statSync(outfile).size / 1024 / 1024).toFixed(1)}MB)`);
