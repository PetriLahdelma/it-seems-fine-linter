import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defaultPhrases } from "../dist/phrases.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const distCli = path.join(root, "dist", "index.js");
const fixture = path.join(root, "test", "fixtures", "sample.ts");
const configPath = path.join(root, "test", "fixtures", "config.json");

assert.ok(defaultPhrases.length > 0);
assert.ok(fs.existsSync(distCli), "dist CLI missing - run build first");

const run = args =>
  spawnSync(process.execPath, [distCli, ...args], {
    encoding: "utf8"
  });

const jsonRun = run(["--paths", fixture, "--json"]);
assert.equal(jsonRun.status, 0, jsonRun.stderr);
const json = JSON.parse(jsonRun.stdout);
assert.equal(json.matchCount, 2);
assert.ok(json.score > 0);

const strictRun = run(["--paths", fixture, "--strict", "--threshold", "0"]);
assert.equal(strictRun.status, 2);

const configRun = run(["--paths", fixture, "--config", configPath, "--json"]);
assert.equal(configRun.status, 0, configRun.stderr);
const configJson = JSON.parse(configRun.stdout);
assert.equal(configJson.matchCount, 1);

const missingConfig = run(["--paths", fixture, "--config", path.join(root, "test", "fixtures", "missing.json")]);
assert.equal(missingConfig.status, 1);
assert.match(missingConfig.stderr, /Config not found/);

const invalidConfigDir = fs.mkdtempSync(path.join(os.tmpdir(), "it-seems-fine-config-"));
const negativeThresholdPath = path.join(invalidConfigDir, "negative-threshold.json");
fs.writeFileSync(negativeThresholdPath, JSON.stringify({ threshold: -1 }));
const negativeThresholdRun = run(["--paths", fixture, "--config", negativeThresholdPath]);
assert.equal(negativeThresholdRun.status, 1);
assert.match(negativeThresholdRun.stderr, /Config threshold must be a non-negative number/);

const negativeSeverityPath = path.join(invalidConfigDir, "negative-severity.json");
fs.writeFileSync(negativeSeverityPath, JSON.stringify({ phrases: [{ phrase: "ship it", severity: -2 }] }));
const negativeSeverityRun = run(["--paths", fixture, "--config", negativeSeverityPath]);
assert.equal(negativeSeverityRun.status, 1);
assert.match(negativeSeverityRun.stderr, /Config phrases\[0\]\.severity must be a non-negative number/);

console.log("score.test.js ok");
