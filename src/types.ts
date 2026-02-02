export interface TranslationEntry {
  msgid: string;
  msgstr: string;
  comments?: {
    reference?: string;
    extracted?: string;
    translator?: string;
    flag?: string;
    previous?: string;
  };
}

export interface POFile {
  path: string;
  language: string;
  entries: TranslationEntry[];
  headers: Record<string, string>;
}

export interface ScanResult {
  language: string;
  filePath: string;
  total: number;
  missing: number;
  missingEntries: TranslationEntry[];
}

export interface TranslationProgress {
  language: string;
  total: number;
  completed: number;
  failed: number;
}

export interface AppConfig {
  translationsDir: string;
  sourceLanguage: string;
  targetLanguages: string[];
  apiKey: string;
  model: string;
  batchSize: number;
  concurrency: number;
  dryRun: boolean;
}

export interface CLIFlags {
  dir?: string;
  source?: string;
  dryRun?: boolean;
  apiKey?: string;
  model?: string;
  batchSize?: number;
  concurrency?: number;
}

export type Step = "config" | "scan" | "translate" | "review";

export interface TranslatedEntry extends TranslationEntry {
  translation: string;
  error?: string;
}

export interface TranslationResult {
  language: string;
  entries: TranslatedEntry[];
  success: number;
  failed: number;
}
