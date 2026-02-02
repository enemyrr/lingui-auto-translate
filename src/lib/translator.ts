import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import {
  protectPlaceholders,
  restorePlaceholders,
  type PlaceholderMap,
} from "./placeholder.js";
import type { TranslationEntry, TranslatedEntry } from "../types.js";

export interface TranslatorConfig {
  apiKey: string;
  provider: "openai" | "anthropic";
  model: string;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface BatchProgress {
  total: number;
  completed: number;
  failed: number;
}

type ProgressCallback = (progress: BatchProgress) => void;

function getLanguageName(code: string): string {
  const languages: Record<string, string> = {
    en: "English",
    sv: "Swedish",
    de: "German",
    fr: "French",
    es: "Spanish",
    it: "Italian",
    pt: "Portuguese",
    nl: "Dutch",
    da: "Danish",
    no: "Norwegian",
    fi: "Finnish",
    pl: "Polish",
    cs: "Czech",
    sk: "Slovak",
    hu: "Hungarian",
    ro: "Romanian",
    bg: "Bulgarian",
    el: "Greek",
    tr: "Turkish",
    ru: "Russian",
    uk: "Ukrainian",
    ja: "Japanese",
    ko: "Korean",
    zh: "Chinese",
    ar: "Arabic",
    he: "Hebrew",
    th: "Thai",
    vi: "Vietnamese",
    id: "Indonesian",
    ms: "Malay",
  };

  return languages[code.toLowerCase()] || code;
}

function createModel(config: TranslatorConfig) {
  if (config.provider === "anthropic") {
    const anthropic = createAnthropic({ apiKey: config.apiKey });
    return anthropic(config.model);
  }

  const openai = createOpenAI({ apiKey: config.apiKey });
  return openai(config.model);
}

async function translateSingle(
  entry: TranslationEntry,
  config: TranslatorConfig
): Promise<TranslatedEntry> {
  const placeholderMap = protectPlaceholders(entry.msgid);
  const model = createModel(config);

  const sourceLang = getLanguageName(config.sourceLanguage);
  const targetLang = getLanguageName(config.targetLanguage);

  const systemPrompt = `You are a professional translator for software UI.
Translate from ${sourceLang} to ${targetLang}.

CRITICAL RULES:
1. Preserve ALL placeholder tokens exactly as they appear (__PH0__, __PH1__, etc.)
2. Return ONLY the translated text, no explanations or quotes
3. Maintain the same tone and formality as the original
4. Keep technical terms when appropriate`;

  try {
    const { text } = await generateText({
      model,
      system: systemPrompt,
      prompt: placeholderMap.processed,
    });

    const translation = restorePlaceholders(text.trim(), placeholderMap);

    return {
      ...entry,
      translation,
    };
  } catch (error) {
    return {
      ...entry,
      translation: "",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function translateBatch(
  entries: TranslationEntry[],
  config: TranslatorConfig
): Promise<TranslatedEntry[]> {
  const model = createModel(config);

  const sourceLang = getLanguageName(config.sourceLanguage);
  const targetLang = getLanguageName(config.targetLanguage);

  // Protect placeholders for all entries
  const protectedEntries: Array<{ entry: TranslationEntry; map: PlaceholderMap }> =
    entries.map((entry) => ({
      entry,
      map: protectPlaceholders(entry.msgid),
    }));

  const systemPrompt = `You are a professional translator for software UI.
Translate from ${sourceLang} to ${targetLang}.

CRITICAL RULES:
1. Preserve ALL placeholder tokens exactly as they appear (__PH0__, __PH1__, etc.)
2. Return ONLY the translations in JSON array format
3. Maintain the same tone and formality as the original
4. Keep technical terms when appropriate

Input will be a JSON array of strings. Output must be a JSON array with the same number of translated strings in the same order.`;

  const inputTexts = protectedEntries.map((p) => p.map.processed);

  try {
    const { text } = await generateText({
      model,
      system: systemPrompt,
      prompt: JSON.stringify(inputTexts),
    });

    // Parse the JSON response
    let translations: string[];
    try {
      // Try to extract JSON from the response
      const jsonMatch = text.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        translations = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error("No JSON array found in response");
      }
    } catch {
      // Fallback: split by newlines if JSON parsing fails
      translations = text
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line && !line.startsWith("[") && !line.startsWith("]"));
    }

    return protectedEntries.map((p, i) => {
      const translated = translations[i];
      if (translated) {
        return {
          ...p.entry,
          translation: restorePlaceholders(translated, p.map),
        };
      }
      return {
        ...p.entry,
        translation: "",
        error: "Missing translation in batch response",
      };
    });
  } catch (error) {
    // Return all entries as failed
    return protectedEntries.map((p) => ({
      ...p.entry,
      translation: "",
      error: error instanceof Error ? error.message : "Unknown error",
    }));
  }
}

export async function translateEntries(
  entries: TranslationEntry[],
  config: TranslatorConfig,
  onProgress?: ProgressCallback,
  batchSize: number = 5,
  concurrency: number = 3
): Promise<TranslatedEntry[]> {
  const results: TranslatedEntry[] = [];
  const progress: BatchProgress = {
    total: entries.length,
    completed: 0,
    failed: 0,
  };

  // Split into batches
  const batches: TranslationEntry[][] = [];
  for (let i = 0; i < entries.length; i += batchSize) {
    batches.push(entries.slice(i, i + batchSize));
  }

  // Process batches with concurrency limit
  for (let i = 0; i < batches.length; i += concurrency) {
    const batchGroup = batches.slice(i, i + concurrency);

    const batchResults = await Promise.all(
      batchGroup.map(async (batch) => {
        // Use single translation for batch size of 1, otherwise batch
        if (batch.length === 1) {
          const result = await translateSingle(batch[0], config);
          return [result];
        }
        return translateBatch(batch, config);
      })
    );

    for (const batchResult of batchResults) {
      for (const entry of batchResult) {
        results.push(entry);
        if (entry.error) {
          progress.failed++;
        } else {
          progress.completed++;
        }
        onProgress?.(progress);
      }
    }

    // Small delay between batch groups for rate limiting
    if (i + concurrency < batches.length) {
      await sleep(100);
    }
  }

  return results;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function testApiKey(
  apiKey: string,
  provider: "openai" | "anthropic"
): Promise<boolean> {
  try {
    const config: TranslatorConfig = {
      apiKey,
      provider,
      model: provider === "openai" ? "gpt-5.2-2025-12-11" : "claude-haiku-4-5-20251001",
      sourceLanguage: "en",
      targetLanguage: "es",
    };

    const result = await translateSingle(
      { msgid: "Hello", msgstr: "" },
      config
    );

    return !result.error;
  } catch {
    return false;
  }
}
