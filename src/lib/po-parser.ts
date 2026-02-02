import * as fs from "fs";
import * as path from "path";
import * as gettextParser from "gettext-parser";
import type { POFile, TranslationEntry } from "../types.js";

export function parsePOFile(filePath: string): POFile {
  const content = fs.readFileSync(filePath, "utf-8");
  const parsed = gettextParser.po.parse(content);

  const language = parsed.headers?.["Language"] || extractLanguageFromPath(filePath);
  const entries: TranslationEntry[] = [];

  for (const [context, messages] of Object.entries(parsed.translations)) {
    for (const [msgid, translation] of Object.entries(messages)) {
      if (!msgid) continue; // Skip header entry

      const entry: TranslationEntry = {
        msgid,
        msgstr: Array.isArray(translation.msgstr)
          ? translation.msgstr[0] || ""
          : translation.msgstr || "",
      };

      if (translation.comments) {
        entry.comments = {
          reference: translation.comments.reference,
          extracted: translation.comments.extracted,
          translator: translation.comments.translator,
          flag: translation.comments.flag,
          previous: translation.comments.previous,
        };
      }

      entries.push(entry);
    }
  }

  return {
    path: filePath,
    language,
    entries,
    headers: parsed.headers || {},
  };
}

export function writePOFile(poFile: POFile, translations: Map<string, string>): void {
  const content = fs.readFileSync(poFile.path, "utf-8");
  const parsed = gettextParser.po.parse(content);

  for (const [context, messages] of Object.entries(parsed.translations)) {
    for (const [msgid, translation] of Object.entries(messages)) {
      if (!msgid) continue;

      const newTranslation = translations.get(msgid);
      if (newTranslation !== undefined) {
        translation.msgstr = [newTranslation];
      }
    }
  }

  const output = gettextParser.po.compile(parsed);
  fs.writeFileSync(poFile.path, output);
}

export function findPOFiles(directory: string): string[] {
  const files: string[] = [];

  function scanDir(dir: string) {
    const entries = fs.readdirSync(dir, { withFileTypes: true });

    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);

      if (entry.isDirectory()) {
        scanDir(fullPath);
      } else if (entry.name.endsWith(".po")) {
        files.push(fullPath);
      }
    }
  }

  if (fs.existsSync(directory)) {
    scanDir(directory);
  }

  return files;
}

export function detectTranslationsDir(cwd: string = process.cwd()): string | null {
  const commonPaths = [
    "locales",
    "translations",
    "src/locales",
    "src/translations",
    "lib/translations",
    "lib/locales",
    "i18n",
    "src/i18n",
  ];

  for (const p of commonPaths) {
    const fullPath = path.join(cwd, p);
    if (fs.existsSync(fullPath)) {
      const poFiles = findPOFiles(fullPath);
      if (poFiles.length > 0) {
        return fullPath;
      }
    }
  }

  return null;
}

export function detectLanguages(directory: string): string[] {
  const poFiles = findPOFiles(directory);
  const languages = new Set<string>();

  for (const file of poFiles) {
    const language = extractLanguageFromPath(file);
    if (language) {
      languages.add(language);
    }
  }

  return Array.from(languages).sort();
}

function extractLanguageFromPath(filePath: string): string {
  const parts = filePath.split(path.sep);
  const fileName = path.basename(filePath, ".po");

  // Check filename first (e.g., messages.sv.po or sv.po)
  const fileMatch = fileName.match(/\.([a-z]{2}(?:-[A-Z]{2})?)$/) || fileName.match(/^([a-z]{2}(?:-[A-Z]{2})?)$/);
  if (fileMatch) {
    return fileMatch[1];
  }

  // Check parent directory (e.g., locales/sv/messages.po)
  for (let i = parts.length - 2; i >= 0; i--) {
    const part = parts[i];
    if (/^[a-z]{2}(?:-[A-Z]{2})?$/.test(part)) {
      return part;
    }
  }

  return fileName;
}

export function getPOFileForLanguage(directory: string, language: string): string | null {
  const poFiles = findPOFiles(directory);

  for (const file of poFiles) {
    const fileLang = extractLanguageFromPath(file);
    if (fileLang === language) {
      return file;
    }
  }

  return null;
}

export function getMissingTranslations(poFile: POFile): TranslationEntry[] {
  return poFile.entries.filter((entry) => !entry.msgstr || entry.msgstr.trim() === "");
}
