import { spawn, spawnSync, type ChildProcess } from "child_process";
import { existsSync } from "fs";
import { join } from "path";

const SERVER_ROOT = join(__dirname, "..", "..");

const SCRIPTS: Record<string, string> = {
  "top-workplaces": "top-workplaces.ts",
  "top-workers": "top-workers.ts",
};

const DEFAULT_BASE = "http://127.0.0.1:3000";

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/$/, "");
}

function isLocalDefaultApiUrl(baseUrl: string): boolean {
  const n = normalizeBaseUrl(baseUrl);
  return n === "http://127.0.0.1:3000" || n === "http://localhost:3000";
}

async function apiReachable(baseUrl: string): Promise<boolean> {
  try {
    const r = await fetch(`${normalizeBaseUrl(baseUrl)}/workplaces`);
    return r.ok;
  } catch {
    return false;
  }
}

async function waitForApi(baseUrl: string, maxMs: number): Promise<void> {
  const normalized = normalizeBaseUrl(baseUrl);
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    if (await apiReachable(normalized)) return;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Timed out after ${maxMs}ms waiting for API at ${normalized}`);
}

function startNestServer(): ChildProcess {
  const nestJs = join(SERVER_ROOT, "node_modules", "@nestjs", "cli", "bin", "nest.js");
  if (!existsSync(nestJs)) {
    throw new Error("Nest CLI not found. Run npm install in the server directory.");
  }
  return spawn(process.execPath, [nestJs, "start"], {
    cwd: SERVER_ROOT,
    stdio: "ignore",
    env: process.env,
  });
}

function runAnalyticsScript(scriptFile: string): number {
  const tsNodeBin = join(SERVER_ROOT, "node_modules", "ts-node", "dist", "bin.js");
  if (!existsSync(tsNodeBin)) {
    throw new Error("ts-node not found. Run npm install in the server directory.");
  }
  const scriptPath = join(SERVER_ROOT, "src", "scripts", scriptFile);
  const result = spawnSync(process.execPath, [tsNodeBin, scriptPath], {
    cwd: SERVER_ROOT,
    stdio: "inherit",
    env: process.env,
  });
  return result.status ?? 1;
}

async function main(): Promise<number> {
  const which = process.argv[2];
  const scriptFile = SCRIPTS[which ?? ""];
  if (!scriptFile) {
    process.stderr.write(
      `Usage: ts-node run-with-server.ts <${Object.keys(SCRIPTS).join(" | ")}>\n`,
    );
    return 1;
  }

  const baseUrl = process.env.API_BASE_URL ?? DEFAULT_BASE;
  let serverProc: ChildProcess | null = null;
  let startedByUs = false;

  try {
    if (!(await apiReachable(baseUrl))) {
      if (!isLocalDefaultApiUrl(baseUrl)) {
        process.stderr.write(
          `Cannot reach API at ${baseUrl}. Check API_BASE_URL or start the server yourself.\n`,
        );
        return 1;
      }
      serverProc = startNestServer();
      startedByUs = true;
      serverProc.on("error", (err) => {
        process.stderr.write(String(err) + "\n");
      });
      await waitForApi(baseUrl, 60_000);
    }

    return runAnalyticsScript(scriptFile);
  } finally {
    if (startedByUs && serverProc && !serverProc.killed) {
      try {
        serverProc.kill("SIGTERM");
      } catch {
        /* ignore */
      }
    }
  }
}

main()
  .then((code) => process.exit(code))
  .catch((err) => {
    process.stderr.write(String(err) + "\n");
    process.exit(1);
  });
