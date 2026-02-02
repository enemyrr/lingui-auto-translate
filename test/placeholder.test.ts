import { describe, it } from "node:test";
import assert from "node:assert";
import {
  protectPlaceholders,
  restorePlaceholders,
  validatePlaceholders,
} from "../src/lib/placeholder.js";

describe("Placeholder Protection", () => {
  describe("protectPlaceholders", () => {
    it("should protect numbered placeholders", () => {
      const result = protectPlaceholders("You have {0} new messages");

      assert.ok(result.processed.includes("__PH"));
      assert.ok(!result.processed.includes("{0}"));
      assert.ok(result.placeholders.size > 0);
    });

    it("should protect named placeholders", () => {
      const result = protectPlaceholders("Welcome, {name}!");

      assert.ok(result.processed.includes("__PH"));
      assert.ok(!result.processed.includes("{name}"));
    });

    it("should protect multiple placeholders", () => {
      const result = protectPlaceholders("Page {0} of {1}");

      assert.strictEqual(result.placeholders.size, 2);
      assert.ok(!result.processed.includes("{0}"));
      assert.ok(!result.processed.includes("{1}"));
    });

    it("should protect JSX-like tags", () => {
      const result = protectPlaceholders("Click <0>here</0> to continue");

      assert.ok(!result.processed.includes("<0>"));
      assert.ok(!result.processed.includes("</0>"));
    });

    it("should protect complex nested tags", () => {
      const result = protectPlaceholders("<0>Bold</0> and <1>italic</1> text");

      assert.ok(!result.processed.includes("<0>"));
      assert.ok(!result.processed.includes("</0>"));
      assert.ok(!result.processed.includes("<1>"));
      assert.ok(!result.processed.includes("</1>"));
    });

    it("should protect self-closing tags", () => {
      const result = protectPlaceholders("Line 1<br/>Line 2");

      assert.ok(!result.processed.includes("<br/>"));
    });

    it("should handle mixed placeholder types", () => {
      const result = protectPlaceholders(
        "Hello {name}, you have <0>{count}</0> items"
      );

      assert.ok(!result.processed.includes("{name}"));
      assert.ok(!result.processed.includes("{count}"));
      assert.ok(!result.processed.includes("<0>"));
      assert.ok(!result.processed.includes("</0>"));
    });
  });

  describe("restorePlaceholders", () => {
    it("should restore numbered placeholders", () => {
      const original = "You have {0} new messages";
      const protected_ = protectPlaceholders(original);

      // Simulate translation
      const translated = protected_.processed.replace("You have", "Du har");
      const restored = restorePlaceholders(translated, protected_);

      assert.ok(restored.includes("{0}"));
      assert.ok(restored.includes("Du har"));
    });

    it("should restore named placeholders", () => {
      const original = "Welcome, {name}!";
      const protected_ = protectPlaceholders(original);

      const translated = protected_.processed.replace("Welcome", "Willkommen");
      const restored = restorePlaceholders(translated, protected_);

      assert.ok(restored.includes("{name}"));
      assert.ok(restored.includes("Willkommen"));
    });

    it("should restore JSX tags", () => {
      const original = "Click <0>here</0> to continue";
      const protected_ = protectPlaceholders(original);

      const translated = protected_.processed
        .replace("Click", "Klicka")
        .replace("to continue", "for att fortsatta");
      const restored = restorePlaceholders(translated, protected_);

      assert.ok(restored.includes("<0>"));
      assert.ok(restored.includes("</0>"));
    });

    it("should handle round-trip correctly", () => {
      const original = "Are you sure you want to delete {documentName}?";
      const protected_ = protectPlaceholders(original);
      const restored = restorePlaceholders(protected_.processed, protected_);

      assert.strictEqual(restored, original);
    });
  });

  describe("validatePlaceholders", () => {
    it("should validate matching placeholders", () => {
      const original = "Hello {name}!";
      const translated = "Hej {name}!";
      const result = validatePlaceholders(original, translated);

      assert.strictEqual(result.valid, true);
      assert.strictEqual(result.missing.length, 0);
      assert.strictEqual(result.extra.length, 0);
    });

    it("should detect missing placeholders", () => {
      const original = "Hello {name}!";
      const translated = "Hej!";
      const result = validatePlaceholders(original, translated);

      assert.strictEqual(result.valid, false);
      assert.ok(result.missing.includes("{name}"));
    });

    it("should detect extra placeholders", () => {
      const original = "Hello!";
      const translated = "Hej {name}!";
      const result = validatePlaceholders(original, translated);

      assert.strictEqual(result.valid, false);
      assert.ok(result.extra.includes("{name}"));
    });

    it("should validate complex placeholders", () => {
      const original = "Page {0} of {1}";
      const translated = "Sida {0} av {1}";
      const result = validatePlaceholders(original, translated);

      assert.strictEqual(result.valid, true);
    });

    it("should validate JSX tags", () => {
      const original = "Click <0>here</0>";
      const translated = "Klicka <0>har</0>";
      const result = validatePlaceholders(original, translated);

      assert.strictEqual(result.valid, true);
    });
  });
});
