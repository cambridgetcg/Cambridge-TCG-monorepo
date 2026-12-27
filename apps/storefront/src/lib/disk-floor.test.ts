/** The free-disk check both apps' next and vitest configs use (scripts/disk-floor.ts). */
import { existsSync } from "node:fs";
import { isAbsolute } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lowDiskMessage, testWorkers } from "../../../../scripts/disk-floor";
import vitestConfig from "../../vitest.config";

const CI_VARIABLES = ["CI", "CONTINUOUS_INTEGRATION", "BUILD_NUMBER", "GITHUB_ACTIONS", "VERCEL"];
const gb = (n: number) => () => n * 1e9;

describe("the message", () => {
  it("says how much is free, why it matters and how to go ahead", () => {
    const message = lowDiskMessage({}, "darwin", gb(9.97))!;
    expect(message).toContain("this disk has 9.9 GB free, and the limit is 10 GB");
    expect(message).toContain("the Mac can crash");
    expect(message).toContain("MIN_FREE_DISK_GB=0");
  });

  it("stays away when there is enough", () => {
    expect(lowDiskMessage({}, "darwin", gb(10))).toBeNull();
  });

  it.each(CI_VARIABLES)("never comes where %s is set", (name) => {
    expect(lowDiskMessage({ [name]: "1" }, "darwin", gb(0))).toBeNull();
  });

  it("never comes on Linux, where Vercel builds, even with no CI variable set", () => {
    expect(lowDiskMessage({}, "linux", gb(0))).toBeNull();
  });

  it("lets the work go on when the free space can't be read", () => {
    const fail = () => {
      throw new Error("no statfs");
    };
    expect(lowDiskMessage({}, "darwin", fail)).toBeNull();
    expect(lowDiskMessage({}, "darwin", () => NaN)).toBeNull();
  });

  it("reads the real disk", () => {
    expect(lowDiskMessage({ MIN_FREE_DISK_GB: "1e9" }, "darwin")).toMatch(/has \d+\.\d GB free/);
  });
});

describe("MIN_FREE_DISK_GB", () => {
  it("changes the limit, and 0 turns the check off", () => {
    expect(lowDiskMessage({ MIN_FREE_DISK_GB: "5" }, "darwin", gb(6))).toBeNull();
    expect(lowDiskMessage({ MIN_FREE_DISK_GB: "20" }, "darwin", gb(12))).toContain("the limit is 20 GB");
    expect(lowDiskMessage({ MIN_FREE_DISK_GB: "0" }, "darwin", gb(0))).toBeNull();
  });

  it.each(["", " ", "ten"])("keeps the default for %j", (value) => {
    expect(lowDiskMessage({ MIN_FREE_DISK_GB: value }, "darwin", gb(9))).toContain("the limit is 10 GB");
    expect(lowDiskMessage({ MIN_FREE_DISK_GB: value }, "darwin", gb(11))).toBeNull();
  });
});

describe("test workers", () => {
  it("are 2 on a Mac and Vitest's own choice in CI", () => {
    expect(testWorkers({}, "darwin")).toBe(2);
    expect(testWorkers({ CI: "true" }, "darwin")).toBeUndefined();
    expect(testWorkers({}, "linux")).toBeUndefined();
  });
});

it("vitest finds the check from any folder", () => {
  // Vitest looks for a relative path from the folder it runs in, not from the config.
  const file = String(vitestConfig.test?.globalSetup);
  expect(isAbsolute(file)).toBe(true);
  expect(existsSync(file)).toBe(true);
});

describe("in a running program", () => {
  const { argv, platform } = process;

  /**
   * A Mac outside CI with a limit no disk can meet, running `next <command>`,
   * or a process that Next starts for itself, which has no command.
   */
  function lowMac(command: string | undefined, nodeEnv: string) {
    for (const name of CI_VARIABLES) vi.stubEnv(name, undefined);
    vi.stubEnv("MIN_FREE_DISK_GB", "1e9");
    vi.stubEnv("NODE_ENV", nodeEnv);
    process.argv = ["node", "next", ...(command ? [command] : [])];
    Object.defineProperty(process, "platform", { value: "darwin" });
  }

  /** Loads the helper afresh, as a new process would, and lists the exits. */
  async function exits(check: "checkDiskForNext" | "setup", times = 1) {
    vi.resetModules();
    const helper = await import("../../../../scripts/disk-floor");
    const exit = vi.spyOn(process, "exit").mockImplementation((() => undefined) as never);
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    for (let i = 0; i < times; i++) helper[check]();
    expect(error).toHaveBeenCalledTimes(exit.mock.calls.length);
    return exit.mock.calls;
  }

  afterEach(() => {
    process.argv = argv;
    Object.defineProperty(process, "platform", { value: platform });
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it.each(["build", "dev"])("next %s stops, once", async (command) => {
    lowMac(command, "production");
    expect(await exits("checkDiskForNext", 2)).toEqual([[1]]);
  });

  it("the server that next dev starts, or restarts, stops too", async () => {
    lowMac(undefined, "production");
    vi.stubEnv("NEXT_PRIVATE_WORKER", "1");
    expect(await exits("checkDiskForNext")).toEqual([[1]]);
  });

  // A shell may set NODE_ENV to "development" for any command.
  it.each(["start", "typegen", "info", "lint"])("next %s is left alone", async (command) => {
    lowMac(command, "development");
    expect(await exits("checkDiskForNext")).toEqual([]);
  });

  it("a build's own workers are left alone", async () => {
    lowMac(undefined, "development"); // `next build --debug-prerender` sets it too.
    expect(await exits("checkDiskForNext")).toEqual([]);
  });

  it("next build goes on in CI", async () => {
    lowMac("build", "production");
    vi.stubEnv("CI", "true");
    expect(await exits("checkDiskForNext")).toEqual([]);
  });

  it("a test run stops, except in CI", async () => {
    lowMac("run", "test");
    expect(await exits("setup")).toEqual([[1]]);
    vi.restoreAllMocks();
    vi.stubEnv("CI", "true");
    expect(await exits("setup")).toEqual([]);
  });
});
