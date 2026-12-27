/**
 * Stops `next build`, `next dev` and test runs from starting on a Mac whose
 * disk is nearly full.
 *
 * Why: when memory runs out, macOS writes it to the disk (swap). Several dev
 * servers and test runs open at once can fill the disk that way, and then the
 * whole Mac can crash. It has happened.
 *
 * It must never stop a release, so two things keep it off build servers: it
 * runs only on macOS, and never where a CI variable is set. Vercel and GitHub
 * build on Linux. The variables alone are not enough, because Vercel sets
 * VERCEL and CI only while a project setting is on.
 *
 *   MIN_FREE_DISK_GB=5 pnpm build    another limit (the default is 10)
 *   MIN_FREE_DISK_GB=0 pnpm build    no check
 *
 * next.config.ts and vitest.config.ts in both apps import this by its path, so
 * a checkout needs no new install. Next looks for that path from the folder it
 * runs in, so run Next in the app's own folder, as `pnpm --filter` does. Import
 * only Node's own modules here.
 */
import { statfsSync } from "node:fs";

const DEFAULT_LIMIT_GB = 10;
const CI_VARIABLES = ["CI", "CONTINUOUS_INTEGRATION", "BUILD_NUMBER", "GITHUB_ACTIONS", "VERCEL"];

type Env = Record<string, string | undefined>;

function onOwnMac(env: Env, platform: string): boolean {
  return platform === "darwin" && !CI_VARIABLES.some((name) => env[name]);
}

function freeDiskBytes(): number {
  const disk = statfsSync(process.cwd());
  return disk.bavail * disk.bsize;
}

/** What to tell the person, or null when the work may start. */
export function lowDiskMessage(
  env: Env = process.env,
  platform: string = process.platform,
  readFreeBytes: () => number = freeDiskBytes,
): string | null {
  if (!onOwnMac(env, platform)) return null;
  // An empty or unreadable value means the default, not "off".
  const asked = env.MIN_FREE_DISK_GB?.trim() ? Number(env.MIN_FREE_DISK_GB) : NaN;
  const limit = Number.isNaN(asked) ? DEFAULT_LIMIT_GB : asked;

  let freeGb: number;
  try {
    freeGb = readFreeBytes() / 1e9;
  } catch {
    return null; // Unknown is not low.
  }
  if (!(freeGb < limit)) return null;

  // Rounded down, so 9.97 never reads as "10.0 GB free, 10 GB needed".
  return [
    `Not started: this disk has ${(Math.floor(freeGb * 10) / 10).toFixed(1)} GB free, and the limit is ${limit} GB.`,
    "When memory runs out, macOS writes it to the disk. If that fills the disk, the Mac can crash.",
    "Stop dev servers or test runs you don't need, or free some space.",
    "To go ahead anyway, put MIN_FREE_DISK_GB=0 in front of the command.",
  ].join("\n");
}

/** Prints and exits. A throw would be buried in Next's and Vitest's own output. */
function stopIfLow(): void {
  const message = lowDiskMessage();
  if (message === null) return;
  console.error(message);
  process.exit(1);
}

let checkedNext = false;

/**
 * For next.config.ts. Other programs load that file too (`next start`, `next
 * typegen`, tests, a build's own workers), so this looks only as `next build`
 * or `next dev` starts, and once per process: a build that has begun may finish.
 *
 * `next dev` is covered because dev servers use much of the memory. Next also
 * restarts a dev server by itself, when next.config.ts changes or the server
 * nears its memory limit. That counts as a start, so on a nearly full disk the
 * dev server ends there. `next start` is not covered: it serves a finished
 * build, and nothing here should be able to stop a running site.
 */
export function checkDiskForNext(): void {
  // `next dev` runs its server in a second process, which has no command name.
  // Next 15 and 16 both mark it with NEXT_PRIVATE_WORKER. NODE_ENV won't do: a
  // shell may set it for any command, and in Next 16 so does `next build
  // --debug-prerender`.
  const starting = ["build", "dev"].includes(process.argv[2]) || process.env.NEXT_PRIVATE_WORKER;
  if (!starting || checkedNext) return;
  checkedNext = true;
  stopIfLow();
}

/**
 * For `globalSetup` in vitest.config.ts. Vitest calls it when tests are about
 * to run, so an editor that only reads the config is left alone.
 */
export function setup(): void {
  stopIfLow();
}

/**
 * For `maxWorkers` in vitest.config.ts: 2 on a Mac, Vitest's own choice in CI.
 * VITEST_MAX_WORKERS and --maxWorkers both win over the config file.
 */
export function testWorkers(env: Env = process.env, platform: string = process.platform): number | undefined {
  return onOwnMac(env, platform) ? 2 : undefined;
}
