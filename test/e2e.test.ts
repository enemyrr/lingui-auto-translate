import { describe, it, before, after } from "node:test";
import assert from "node:assert";
import * as fs from "fs";
import * as path from "path";
import { config } from "dotenv";
import {
  parsePOFile,
  getMissingTranslations,
  writePOFile,
  detectTranslationsDir,
  detectLanguages,
  getPOFileForLanguage,
} from "../src/lib/po-parser.js";
import { translateEntries } from "../src/lib/translator.js";

config();

const fixturesDir = path.join(import.meta.dirname, "fixtures/locales");
const openaiKey = process.env.OPENAI_API_KEY;

describe("E2E Translation Flow", () => {
  let originalSvContent: string;
  const svPath = path.join(fixturesDir, "sv/messages.po");

  before(() => {
    // Backup original content
    originalSvContent = fs.readFileSync(svPath, "utf-8");
  });

  after(() => {
    // Restore original content
    fs.writeFileSync(svPath, originalSvContent);
  });

  it("should detect translations directory", () => {
    // Test with explicit path
    const languages = detectLanguages(fixturesDir);
    assert.ok(languages.includes("en"));
    assert.ok(languages.includes("sv"));
    assert.ok(languages.includes("de"));
  });

  it("should scan and find missing translations", () => {
    const svFile = parsePOFile(svPath);
    const missing = getMissingTranslations(svFile);

    assert.strictEqual(missing.length, 8);
    console.log(`  Found ${missing.length} missing translations in Swedish`);
  });

  it("should translate missing entries and write to PO file", async () => {
    if (!openaiKey) {
      console.log("  Skipping - no OPENAI_API_KEY");
      return;
    }

    const svFile = parsePOFile(svPath);
    const missing = getMissingTranslations(svFile);

    // Translate just 3 entries for the test
    const toTranslate = missing.slice(0, 3);
    console.log(`  Translating ${toTranslate.length} entries...`);

    const results = await translateEntries(
      toTranslate,
      {
        apiKey: openaiKey,
        provider: "openai",
        model: "gpt-5-mini-2025-08-07",
        sourceLanguage: "en",
        targetLanguage: "sv",
      },
      undefined,
      3
    );

    // Verify translations
    const successCount = results.filter((r) => !r.error).length;
    assert.ok(successCount > 0, "Should have at least one successful translation");
    console.log(`  Successfully translated ${successCount}/${results.length} entries`);

    // Write to PO file
    const translations = new Map<string, string>();
    for (const result of results) {
      if (result.translation && !result.error) {
        translations.set(result.msgid, result.translation);
        console.log(`  "${result.msgid}" -> "${result.translation}"`);
      }
    }

    writePOFile(svFile, translations);

    // Verify the file was updated
    const updatedFile = parsePOFile(svPath);
    const stillMissing = getMissingTranslations(updatedFile);

    assert.ok(
      stillMissing.length < missing.length,
      `Should have fewer missing translations (was ${missing.length}, now ${stillMissing.length})`
    );
    console.log(`  Missing translations reduced from ${missing.length} to ${stillMissing.length}`);
  });

  it("should preserve placeholders in real translations", async () => {
    if (!openaiKey) {
      console.log("  Skipping - no OPENAI_API_KEY");
      return;
    }

    // Test with placeholder entries specifically
    const entriesWithPlaceholders = [
      { msgid: "Page {0} of {1}", msgstr: "" },
      { msgid: "Hello, {userName}!", msgstr: "" },
      { msgid: "Click <0>here</0> to learn more", msgstr: "" },
    ];

    const results = await translateEntries(
      entriesWithPlaceholders,
      {
        apiKey: openaiKey,
        provider: "openai",
        model: "gpt-5-mini-2025-08-07",
        sourceLanguage: "en",
        targetLanguage: "sv",
      },
      undefined,
      3
    );

    for (const result of results) {
      assert.ok(!result.error, `Error for "${result.msgid}": ${result.error}`);
      console.log(`  "${result.msgid}" -> "${result.translation}"`);

      // Verify placeholders are preserved
      if (result.msgid.includes("{0}")) {
        assert.ok(
          result.translation.includes("{0}"),
          `{0} missing in: "${result.translation}"`
        );
      }
      if (result.msgid.includes("{1}")) {
        assert.ok(
          result.translation.includes("{1}"),
          `{1} missing in: "${result.translation}"`
        );
      }
      if (result.msgid.includes("{userName}")) {
        assert.ok(
          result.translation.includes("{userName}"),
          `{userName} missing in: "${result.translation}"`
        );
      }
      if (result.msgid.includes("<0>")) {
        assert.ok(
          result.translation.includes("<0>") && result.translation.includes("</0>"),
          `<0></0> tags missing in: "${result.translation}"`
        );
      }
    }
  });
});
