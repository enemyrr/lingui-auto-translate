import * as fs from "fs";
import * as path from "path";
import type { AppConfig, CLIFlags } from "../types.js";

const CONFIG_FILENAME = ".lingui-translate.json";

interface FileConfig {
  translationsDir?: string;
  sourceLanguage?: string;
  model?: string;
  batchSize?: number;
  provider?: "openai" | "anthropic";
}

export function loadConfigFile(cwd: string = process.cwd()): FileConfig | null {
  const configPath = path.join(cwd, CONFIG_FILENAME);

  if (!fs.existsSync(configPath)) {
    return null;
  }

  try {
    const content = fs.readFileSync(configPath, "utf-8");
    return JSON.parse(content) as FileConfig;
  } catch {
    return null;
  }
}

export function getApiKeyFromEnv(provider: "openai" | "anthropic"): string | undefined {
  if (provider === "anthropic") {
    return process.env.ANTHROPIC_API_KEY;
  }
  return process.env.OPENAI_API_KEY;
}

export function mergeConfig(
  flags: CLIFlags,
  fileConfig: FileConfig | null
): Partial<AppConfig> {
  return {
    translationsDir: flags.dir || fileConfig?.translationsDir,
    sourceLanguage: flags.source || fileConfig?.sourceLanguage,
    model: flags.model || fileConfig?.model || "gpt-4o-mini",
    provider: (flags.provider as "openai" | "anthropic") || fileConfig?.provider || "openai",
    batchSize: fileConfig?.batchSize || 5,
    dryRun: flags.dryRun || false,
    apiKey: flags.apiKey || getApiKeyFromEnv(
      (flags.provider as "openai" | "anthropic") || fileConfig?.provider || "openai"
    ) || "",
  };
}

export function createDefaultConfig(): Partial<AppConfig> {
  return {
    model: "gpt-4o-mini",
    provider: "openai",
    batchSize: 5,
    dryRun: false,
    targetLanguages: [],
  };
}

export function validateConfig(config: Partial<AppConfig>): string[] {
  const errors: string[] = [];

  if (!config.translationsDir) {
    errors.push("Translations directory is required");
  } else if (!fs.existsSync(config.translationsDir)) {
    errors.push(`Translations directory not found: ${config.translationsDir}`);
  }

  if (!config.sourceLanguage) {
    errors.push("Source language is required");
  }

  if (!config.apiKey) {
    errors.push("API key is required");
  }

  if (!config.targetLanguages || config.targetLanguages.length === 0) {
    errors.push("At least one target language is required");
  }

  return errors;
}
