// Update only the version metadata for an explicit, new stable Obsidian release.
// Run from the repository root, e.g. node scripts/prepare-release.mjs 1.0.2.
import { readFileSync, writeFileSync } from "node:fs";

const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const writeJson = (file, value) =>
  writeFileSync(file, JSON.stringify(value, null, 2) + "\n");

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

function compareVersions(left, right) {
  const a = left.split(".").map(BigInt);
  const b = right.split(".").map(BigInt);
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return 1;
    if (a[i] < b[i]) return -1;
  }
  return 0;
}

const [version, ...extra] = process.argv.slice(2);
assert(
  typeof version === "string" && stableVersion.test(version) && !extra.length,
  "Provide exactly one stable Obsidian version (x.y.z, no v prefix).",
);

const manifest = readJson("manifest.json");
const pkg = readJson("package.json");
const versions = readJson("versions.json");

assert(
  stableVersion.test(manifest.version),
  "Current manifest version is not a stable version.",
);
assert(
  pkg.version === manifest.version,
  "Manifest and package versions differ.",
);
assert(
  stableVersion.test(manifest.minAppVersion),
  "Manifest minimum app version is invalid.",
);
assert(
  versions[manifest.version] === manifest.minAppVersion,
  "Current version history does not match the manifest.",
);
assert(
  compareVersions(version, manifest.version) > 0,
  "New version must be greater than the current version.",
);
assert(
  !Object.hasOwn(versions, version),
  "Requested version already exists in versions.json.",
);

// Validate all input and metadata before the first write.
manifest.version = version;
pkg.version = version;
versions[version] = manifest.minAppVersion;
writeJson("manifest.json", manifest);
writeJson("package.json", pkg);
writeJson("versions.json", versions);
console.log(`Prepared ${version} (minimum Obsidian ${manifest.minAppVersion})`);
