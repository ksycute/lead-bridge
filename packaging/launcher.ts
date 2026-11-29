// Entry point of the single-file executable (built by scripts/build-windows.ts).
//
// The executable carries the Bun runtime plus a .tar.gz of the Next.js
// standalone server. On start it:
//   1. unpacks that archive once per build into a per-user app folder,
//   2. reads API keys from .env.local / .env next to the executable,
//   3. starts the server by re-running itself as plain Bun (BUN_BE_BUN=1),
//      bound to 127.0.0.1 only, with data in the "data" folder next to the exe,
//   4. opens the browser, and stops the server when this window closes.
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
// Embedded into the executable at build time.
import archive from "../.build/app.tar.gz" with { type: "file" };

declare const LEAD_BRIDGE_BUILD: string; // injected with --define

const isWindows = process.platform === "win32";
const exeDir = path.dirname(process.execPath);

function fail(message: string): never {
  console.error(`\n[오류] ${message}`);
  if (isWindows) {
    console.error("\n이 창은 Enter를 누르면 닫힙니다.");
    try {
      fs.readSync(0, Buffer.alloc(1));
    } catch {}
  }
  process.exit(1);
}

/** Per-user folder for the unpacked app (not the data). */
function appRoot(): string {
  if (isWindows) {
    const base = process.env.LOCALAPPDATA ?? path.join(os.homedir(), "AppData", "Local");
    return path.join(base, "LeadBridge", "app");
  }
  return path.join(process.env.XDG_DATA_HOME ?? path.join(os.homedir(), ".local", "share"), "lead-bridge", "app");
}

/** Unpacks the embedded server once per build; removes older builds. */
function unpack(): string {
  const root = appRoot();
  const dir = path.join(root, LEAD_BRIDGE_BUILD);
  if (fs.existsSync(path.join(dir, ".ready"))) return dir;

  console.log("처음 실행이라 앱 파일을 준비하고 있습니다… (한 번만, 잠시 걸립니다)");
  fs.mkdirSync(root, { recursive: true });
  const tmp = `${dir}.tmp-${process.pid}`;
  const tgz = path.join(root, `${LEAD_BRIDGE_BUILD}.tar.gz`);
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });
  fs.writeFileSync(tgz, fs.readFileSync(archive));

  // Windows 10+ ships bsdtar in System32 (use it explicitly: Git's tar can't read "C:\" paths).
  const tar = isWindows ? path.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "tar.exe") : "tar";
  const result = spawnSync(tar, ["-xzf", tgz, "-C", tmp], { stdio: "inherit" });
  fs.rmSync(tgz, { force: true });
  if (result.status !== 0) fail(`앱 파일을 풀지 못했습니다 (${result.error?.message ?? `tar 종료 코드 ${result.status}`}).`);

  fs.writeFileSync(path.join(tmp, ".ready"), LEAD_BRIDGE_BUILD);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.renameSync(tmp, dir);
  for (const old of fs.readdirSync(root)) {
    if (old !== LEAD_BRIDGE_BUILD) fs.rmSync(path.join(root, old), { recursive: true, force: true });
  }
  return dir;
}

/** The "data" folder next to the exe, or a per-user one if that folder isn't writable. */
function dataDir(): string {
  const candidates = [
    process.env.LEAD_BRIDGE_DATA_DIR,
    path.join(exeDir, "data"),
    path.join(path.dirname(appRoot()), "data"),
  ].filter((d): d is string => !!d);
  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, `.write-test-${process.pid}`);
      fs.writeFileSync(probe, "");
      fs.rmSync(probe);
      return path.resolve(dir);
    } catch {}
  }
  fail("데이터 폴더를 만들 수 없습니다. 실행 파일을 쓰기 가능한 폴더(예: 문서)로 옮겨 주세요.");
}

/** KEY=VALUE lines from .env.local and .env next to the exe (earlier files win; real env wins over both). */
function envFromFiles(): Record<string, string> {
  const env: Record<string, string> = {};
  for (const name of [".env.local", ".env"]) {
    const file = path.join(exeDir, name);
    if (!fs.existsSync(file)) continue;
    for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
      if (!m || m[1] in env) continue;
      env[m[1]] = m[2].replace(/^(['"])(.*)\1$/, "$2");
    }
  }
  return env;
}

function portIsFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once("error", () => resolve(false));
    server.listen(port, "127.0.0.1", () => server.close(() => resolve(true)));
  });
}

async function pickPort(): Promise<number> {
  if (process.env.PORT) return Number(process.env.PORT);
  for (let port = 3000; port <= 3020; port++) if (await portIsFree(port)) return port;
  fail("3000~3020번 포트가 모두 사용 중입니다. 다른 프로그램을 닫고 다시 실행해 주세요.");
}

async function waitForServer(url: string, child: ReturnType<typeof spawn>): Promise<boolean> {
  for (let i = 0; i < 300; i++) {
    if (child.exitCode !== null) return false;
    try {
      await fetch(url);
      return true;
    } catch {}
    await new Promise((r) => setTimeout(r, 200));
  }
  return false;
}

function openBrowser(url: string) {
  if (process.env.LEAD_BRIDGE_NO_BROWSER === "1") return;
  const [cmd, args] = isWindows ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

async function main() {
  const appDir = unpack();
  const data = dataDir();
  const port = await pickPort();
  const url = `http://127.0.0.1:${port}`;

  const child = spawn(process.execPath, [path.join(appDir, "server.js")], {
    cwd: appDir,
    stdio: ["ignore", "inherit", "inherit"],
    env: {
      ...envFromFiles(),
      ...process.env,
      BUN_BE_BUN: "1", // run this same executable as the plain Bun runtime
      NODE_ENV: "production",
      HOSTNAME: "127.0.0.1", // never reachable from other machines
      PORT: String(port),
      LEAD_BRIDGE_DATA_DIR: data,
    },
  });
  const stop = () => {
    if (child.exitCode === null) child.kill();
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  process.on("exit", stop);
  child.on("exit", (code) => process.exit(code ?? 0));

  if (!(await waitForServer(url, child))) fail("앱 서버가 시작되지 않았습니다. 위의 메시지를 확인해 주세요.");
  console.log(`
  Lead Bridge가 실행 중입니다.
    주소:        ${url}
    데이터 폴더: ${data}
  브라우저가 열리지 않으면 위 주소를 직접 여세요. 끝내려면 이 창을 닫으세요.
`);
  openBrowser(url);
}

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));
