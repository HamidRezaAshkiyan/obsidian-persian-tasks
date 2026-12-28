import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = resolve("scripts/prepare-release.mjs");
let cwd: string;
const files = ["manifest.json", "package.json", "versions.json"];

function put(file: string, value: unknown) {
  writeFileSync(join(cwd, file), JSON.stringify(value, null, 2) + "\n");
}
function get(file: string): unknown {
  return JSON.parse(readFileSync(join(cwd, file), "utf8"));
}
function snapshot() {
  return files.map((file) => readFileSync(join(cwd, file), "utf8"));
}
function rejectVersion(version: string) {
  const before = snapshot();
  const result = spawnSync(process.execPath, [script, version], { cwd });
  expect(result.status).not.toBe(0);
  expect(snapshot()).toEqual(before);
}

beforeEach(() => {
  cwd = mkdtempSync(join(tmpdir(), "persian-tasks-release-"));
  put("manifest.json", {
    id: "persian-tasks",
    version: "1.0.1",
    minAppVersion: "1.13.0",
  });
  put("package.json", {
    name: "persian-tasks",
    version: "1.0.1",
    dependencies: { "persian-date-engine": "^1.0.1" },
  });
  put("versions.json", { "1.0.0": "1.6.0", "1.0.1": "1.13.0" });
});
afterEach(() => rmSync(cwd, { recursive: true, force: true }));

describe("prepare-release", () => {
  it("bumps the version consistently, preserving compatibility history and unrelated keys", () => {
    execFileSync(process.execPath, [script, "1.0.2"], { cwd });
    expect(get("manifest.json")).toEqual({
      id: "persian-tasks",
      version: "1.0.2",
      minAppVersion: "1.13.0",
    });
    expect(get("package.json")).toEqual({
      name: "persian-tasks",
      version: "1.0.2",
      dependencies: { "persian-date-engine": "^1.0.1" },
    });
    expect(get("versions.json")).toEqual({
      "1.0.0": "1.6.0",
      "1.0.1": "1.13.0",
      "1.0.2": "1.13.0",
    });
  });

  it.each([
    "1.0.1",
    "1.0.0",
    "v1.0.2",
    "1.0",
    "01.0.2",
    "1.0.2-beta",
    "1.0.2+build",
    "1.0.2; echo unsafe",
  ])("rejects %s without modifying metadata", rejectVersion);

  it("compares numeric version components rather than strings", () => {
    execFileSync(process.execPath, [script, "1.0.10"], { cwd });
    expect(get("manifest.json")).toMatchObject({ version: "1.0.10" });
    rejectVersion("1.0.9");
  });

  it("rejects a future version that is already in versions.json", () => {
    put("versions.json", {
      "1.0.0": "1.6.0",
      "1.0.1": "1.13.0",
      "1.0.2": "1.13.0",
    });
    rejectVersion("1.0.2");
  });

  it("rejects mismatched package metadata without partial changes", () => {
    put("package.json", { version: "1.0.0" });
    rejectVersion("1.0.2");
  });

  it("rejects mismatched compatibility history without partial changes", () => {
    put("versions.json", { "1.0.1": "1.6.0" });
    rejectVersion("1.0.2");
  });
});
