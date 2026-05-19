import fs from "node:fs";

export type PhraseConfig = { phrase: string; severity: number };
export type UserConfig = { threshold?: number; phrases?: PhraseConfig[] };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function loadConfig(path?: string): UserConfig {
  if (!path) return {};
  if (!fs.existsSync(path)) {
    throw new Error(`Config not found: ${path}`);
  }

  const raw = fs.readFileSync(path, "utf8");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error(`Config is not valid JSON: ${path}`);
  }

  if (!isRecord(parsed)) {
    throw new Error(`Config must be an object: ${path}`);
  }

  const config = parsed as UserConfig;

  if (config.threshold !== undefined) {
    if (!Number.isFinite(config.threshold) || config.threshold < 0) {
      throw new Error(`Config threshold must be a non-negative number: ${path}`);
    }
  }

  if (config.phrases !== undefined) {
    if (!Array.isArray(config.phrases)) {
      throw new Error(`Config phrases must be an array: ${path}`);
    }
    for (const [index, phrase] of config.phrases.entries()) {
      if (!isRecord(phrase)) {
        throw new Error(`Config phrases[${index}] must be an object: ${path}`);
      }
      if (typeof phrase.phrase !== "string" || phrase.phrase.trim() === "") {
        throw new Error(`Config phrases[${index}].phrase must be a non-empty string: ${path}`);
      }
      if (!Number.isFinite(phrase.severity) || phrase.severity < 0) {
        throw new Error(`Config phrases[${index}].severity must be a non-negative number: ${path}`);
      }
    }
  }

  return config;
}
