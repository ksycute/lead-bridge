// Runs every e2e/*.e2e.mjs suite against the built app (`npm run build` first):
// starts `next start` on 127.0.0.1:3100 with the fake AI and a throwaway data dir,
// runs the suites one by one, then stops the server. Real data in data/ is never touched.
//   npm run e2e            -> all suites
//   npm run e2e -- 04 07   -> suites whose file name contains "04" or "07"
//   E2E_EXTERNAL_BASE=http://127.0.0.1:3100 npm run e2e
//                          -> run against an already running server (e.g. the
//                             packaged executable started with LEAD_BRIDGE_FAKE_AI=1)
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const port = process.env.E2E_PORT ?? "3100";
const external = process.env.E2E_EXTERNAL_BASE;
const base = external ?? `http://127.0.0.1:${port}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), "lead-bridge-e2e-"));

const filters = process.argv.slice(2);
const suites = fs
  .readdirSync(here)
  .filter((f) => f.endsWith(".e2e.mjs"))
  .filter((f) => filters.length === 0 || filters.some((x) => f.includes(x)))
  .sort();

const server = external
  ? null
  : spawn(
  process.execPath,
  [path.join(root, "node_modules/next/dist/bin/next"), "start", "-H", "127.0.0.1", "-p", port],
  {
    cwd: root,
    env: { ...process.env, LEAD_BRIDGE_FAKE_AI: "1", LEAD_BRIDGE_DATA_DIR: dataDir },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
let serverLog = "";
server?.stdout.on("data", (d) => (serverLog += d));
server?.stderr.on("data", (d) => (serverLog += d));

async function waitForServer() {
  for (let i = 0; i < 100; i++) {
    try {
      if ((await fetch(base)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`server did not start:\n${serverLog}`);
}

let failed = 0;
try {
  await waitForServer();
  for (const file of suites) {
    const code = await new Promise((resolve) => {
      const child = spawn(process.execPath, [path.join(here, file)], {
        env: { ...process.env, E2E_BASE: base },
        stdio: "inherit",
      });
      child.on("exit", resolve);
    });
    if (code !== 0) failed++;
  }
} finally {
  server?.kill();
  fs.rmSync(dataDir, { recursive: true, force: true });
}

console.log(`\n${suites.length - failed}/${suites.length} suites passed`);
process.exit(failed === 0 ? 0 : 1);
