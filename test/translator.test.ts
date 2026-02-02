import { describe, it, before } from "node:test";
import assert from "node:assert";
import { config } from "dotenv";
import { translateEntries, testApiKey } from "../src/lib/translator.js";
import type { TranslationEntry } from "../src/types.js";

// Load .env file
config();

const openaiKey = process.env.OPENAI_API_KEY;
const anthropicKey = process.env.ANTHROPIC_API_KEY;

describe("Translator Integration Tests", () => {
  describe("OpenAI Provider", () => {
    before(() => {
      if (!openaiKey) {
        console.log("Skipping OpenAI tests - no OPENAI_API_KEY found");
      }
    });

    it("should test API key validity", async () => {
      if (!openaiKey) return;

      const isValid = await testApiKey(openaiKey, "openai");
      assert.strictEqual(isValid, true);
    });

    it("should translate simple text", async () => {
      if (!openaiKey) return;

      const entries: TranslationEntry[] = [{ msgid: "Hello", msgstr: "" }];

      const results = await translateEntries(
        entries,
        {
          apiKey: openaiKey,
          provider: "openai",
          model: "gpt-4o-mini",
          sourceLanguage: "en",
          targetLanguage: "sv",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(results[0].translation.length > 0);
      console.log(`  "Hello" -> "${results[0].translation}"`);
    });

    it("should preserve numbered placeholders", async () => {
      if (!openaiKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "You have {0} new messages", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: openaiKey,
          provider: "openai",
          model: "gpt-4o-mini",
          sourceLanguage: "en",
          targetLanguage: "de",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(
        results[0].translation.includes("{0}"),
        `Missing {0} in: "${results[0].translation}"`
      );
      console.log(
        `  "You have {0} new messages" -> "${results[0].translation}"`
      );
    });

    it("should preserve named placeholders", async () => {
      if (!openaiKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "Welcome, {name}!", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: openaiKey,
          provider: "openai",
          model: "gpt-4o-mini",
          sourceLanguage: "en",
          targetLanguage: "fr",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(
        results[0].translation.includes("{name}"),
        `Missing {name} in: "${results[0].translation}"`
      );
      console.log(`  "Welcome, {name}!" -> "${results[0].translation}"`);
    });

    it("should preserve JSX-like tags", async () => {
      if (!openaiKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "Click <0>here</0> to continue", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: openaiKey,
          provider: "openai",
          model: "gpt-4o-mini",
          sourceLanguage: "en",
          targetLanguage: "sv",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(
        results[0].translation.includes("<0>"),
        `Missing <0> in: "${results[0].translation}"`
      );
      assert.ok(
        results[0].translation.includes("</0>"),
        `Missing </0> in: "${results[0].translation}"`
      );
      console.log(
        `  "Click <0>here</0> to continue" -> "${results[0].translation}"`
      );
    });

    it("should handle batch translations", async () => {
      if (!openaiKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "Save", msgstr: "" },
        { msgid: "Cancel", msgstr: "" },
        { msgid: "Delete", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: openaiKey,
          provider: "openai",
          model: "gpt-4o-mini",
          sourceLanguage: "en",
          targetLanguage: "sv",
        },
        undefined,
        3 // batch size
      );

      assert.strictEqual(results.length, 3);
      for (const result of results) {
        assert.ok(!result.error, `Error: ${result.error}`);
        assert.ok(result.translation.length > 0);
        console.log(`  "${result.msgid}" -> "${result.translation}"`);
      }
    });
  });

  describe("Anthropic Provider", () => {
    before(() => {
      if (!anthropicKey) {
        console.log("Skipping Anthropic tests - no ANTHROPIC_API_KEY found");
      }
    });

    it("should test API key validity", async () => {
      if (!anthropicKey) return;

      const isValid = await testApiKey(anthropicKey, "anthropic");
      assert.strictEqual(isValid, true);
    });

    it("should translate simple text", async () => {
      if (!anthropicKey) return;

      const entries: TranslationEntry[] = [{ msgid: "Hello", msgstr: "" }];

      const results = await translateEntries(
        entries,
        {
          apiKey: anthropicKey,
          provider: "anthropic",
          model: "claude-3-haiku-20240307",
          sourceLanguage: "en",
          targetLanguage: "sv",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(results[0].translation.length > 0);
      console.log(`  "Hello" -> "${results[0].translation}"`);
    });

    it("should preserve numbered placeholders", async () => {
      if (!anthropicKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "Page {0} of {1}", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: anthropicKey,
          provider: "anthropic",
          model: "claude-3-haiku-20240307",
          sourceLanguage: "en",
          targetLanguage: "de",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(
        results[0].translation.includes("{0}"),
        `Missing {0} in: "${results[0].translation}"`
      );
      assert.ok(
        results[0].translation.includes("{1}"),
        `Missing {1} in: "${results[0].translation}"`
      );
      console.log(`  "Page {0} of {1}" -> "${results[0].translation}"`);
    });

    it("should preserve complex placeholders", async () => {
      if (!anthropicKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "Are you sure you want to delete {documentName}?", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: anthropicKey,
          provider: "anthropic",
          model: "claude-3-haiku-20240307",
          sourceLanguage: "en",
          targetLanguage: "sv",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(
        results[0].translation.includes("{documentName}"),
        `Missing {documentName} in: "${results[0].translation}"`
      );
      console.log(
        `  "Are you sure you want to delete {documentName}?" -> "${results[0].translation}"`
      );
    });

    it("should preserve multiple JSX tags", async () => {
      if (!anthropicKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "<0>Bold</0> and <1>italic</1> text", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: anthropicKey,
          provider: "anthropic",
          model: "claude-3-haiku-20240307",
          sourceLanguage: "en",
          targetLanguage: "de",
        },
        undefined,
        1
      );

      assert.strictEqual(results.length, 1);
      assert.ok(!results[0].error, `Error: ${results[0].error}`);
      assert.ok(
        results[0].translation.includes("<0>") &&
          results[0].translation.includes("</0>"),
        `Missing <0></0> tags in: "${results[0].translation}"`
      );
      assert.ok(
        results[0].translation.includes("<1>") &&
          results[0].translation.includes("</1>"),
        `Missing <1></1> tags in: "${results[0].translation}"`
      );
      console.log(
        `  "<0>Bold</0> and <1>italic</1> text" -> "${results[0].translation}"`
      );
    });

    it("should handle batch translations", async () => {
      if (!anthropicKey) return;

      const entries: TranslationEntry[] = [
        { msgid: "Yes", msgstr: "" },
        { msgid: "No", msgstr: "" },
        { msgid: "Maybe", msgstr: "" },
      ];

      const results = await translateEntries(
        entries,
        {
          apiKey: anthropicKey,
          provider: "anthropic",
          model: "claude-3-haiku-20240307",
          sourceLanguage: "en",
          targetLanguage: "fr",
        },
        undefined,
        3
      );

      assert.strictEqual(results.length, 3);
      for (const result of results) {
        assert.ok(!result.error, `Error: ${result.error}`);
        assert.ok(result.translation.length > 0);
        console.log(`  "${result.msgid}" -> "${result.translation}"`);
      }
    });
  });
});
