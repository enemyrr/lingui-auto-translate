import { describe, it } from "node:test";
import assert from "node:assert";
import * as path from "path";
import {
  parsePOFile,
  findPOFiles,
  detectLanguages,
  getMissingTranslations,
} from "../src/lib/po-parser.js";

const fixturesDir = path.join(import.meta.dirname, "fixtures/locales");

describe("PO Parser", () => {
  describe("parsePOFile", () => {
    it("should parse a PO file correctly", () => {
      const poFile = parsePOFile(path.join(fixturesDir, "en/messages.po"));

      assert.strictEqual(poFile.language, "en");
      assert.ok(poFile.entries.length > 0);
      assert.ok(poFile.entries.some((e) => e.msgid === "Hello"));
    });

    it("should extract entries with placeholders", () => {
      const poFile = parsePOFile(path.join(fixturesDir, "en/messages.po"));

      const namedPlaceholder = poFile.entries.find((e) =>
        e.msgid.includes("{name}")
      );
      assert.ok(namedPlaceholder);
      assert.strictEqual(namedPlaceholder.msgid, "Welcome, {name}!");

      const numberedPlaceholder = poFile.entries.find((e) =>
        e.msgid.includes("{0}")
      );
      assert.ok(numberedPlaceholder);
    });

    it("should extract entries with JSX-like tags", () => {
      const poFile = parsePOFile(path.join(fixturesDir, "en/messages.po"));

      const tagEntry = poFile.entries.find((e) => e.msgid.includes("<0>"));
      assert.ok(tagEntry);
      assert.ok(tagEntry.msgid.includes("</0>"));
    });
  });

  describe("findPOFiles", () => {
    it("should find all PO files in directory", () => {
      const files = findPOFiles(fixturesDir);

      assert.strictEqual(files.length, 3);
      assert.ok(files.some((f) => f.includes("en")));
      assert.ok(files.some((f) => f.includes("sv")));
      assert.ok(files.some((f) => f.includes("de")));
    });
  });

  describe("detectLanguages", () => {
    it("should detect all languages", () => {
      const languages = detectLanguages(fixturesDir);

      assert.ok(languages.includes("en"));
      assert.ok(languages.includes("sv"));
      assert.ok(languages.includes("de"));
    });
  });

  describe("getMissingTranslations", () => {
    it("should find missing translations in Swedish file", () => {
      const poFile = parsePOFile(path.join(fixturesDir, "sv/messages.po"));
      const missing = getMissingTranslations(poFile);

      // Swedish has 2 translated (Hello, Save) and 8 missing
      assert.strictEqual(missing.length, 8);
    });

    it("should find all missing translations in German file", () => {
      const poFile = parsePOFile(path.join(fixturesDir, "de/messages.po"));
      const missing = getMissingTranslations(poFile);

      // German has all 10 entries missing
      assert.strictEqual(missing.length, 10);
    });

    it("should find no missing translations in English file", () => {
      const poFile = parsePOFile(path.join(fixturesDir, "en/messages.po"));
      const missing = getMissingTranslations(poFile);

      assert.strictEqual(missing.length, 0);
    });
  });
});
