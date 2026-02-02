import React, { useState } from "react";
import { Box, Text } from "ink";
import { Select, Spinner } from "@inkjs/ui";
import {
  getPOFileForLanguage,
  parsePOFile,
  writePOFile,
} from "../../lib/po-parser.js";
import type { AppConfig, TranslationResult } from "../../types.js";

interface ReviewStepProps {
  config: AppConfig;
  results: TranslationResult[];
  onComplete: () => void;
}

type ReviewPhase = "preview" | "confirm" | "saving" | "done";

export function ReviewStep({ config, results, onComplete }: ReviewStepProps) {
  const [phase, setPhase] = useState<ReviewPhase>("preview");
  const [savedCount, setSavedCount] = useState(0);

  const totalSuccess = results.reduce((sum, r) => sum + r.success, 0);
  const totalFailed = results.reduce((sum, r) => sum + r.failed, 0);

  const handleConfirm = async (value: string) => {
    if (value === "save") {
      if (config.dryRun) {
        setPhase("done");
        setTimeout(onComplete, 1000);
        return;
      }

      setPhase("saving");

      // Save translations to PO files
      for (const result of results) {
        const filePath = getPOFileForLanguage(
          config.translationsDir,
          result.language
        );
        if (!filePath) continue;

        const poFile = parsePOFile(filePath);
        const translations = new Map<string, string>();

        for (const entry of result.entries) {
          if (entry.translation && !entry.error) {
            translations.set(entry.msgid, entry.translation);
          }
        }

        writePOFile(poFile, translations);
        setSavedCount((prev) => prev + 1);
      }

      setPhase("done");
      setTimeout(onComplete, 1500);
    } else {
      // Discard
      setPhase("done");
      setTimeout(onComplete, 500);
    }
  };

  if (phase === "preview") {
    return (
      <Box flexDirection="column">
        <Text bold>Translation Summary</Text>

        <Box marginTop={1} flexDirection="column">
          {results.map((result) => (
            <Box key={result.language} flexDirection="column" marginBottom={1}>
              <Text bold color="blue">
                {result.language.toUpperCase()}
              </Text>
              {result.entries.slice(0, 3).map((entry, i) => (
                <Box key={i} flexDirection="column" marginLeft={2}>
                  <Text color="gray">{truncate(entry.msgid, 50)}</Text>
                  <Text color={entry.error ? "red" : "green"}>
                    → {entry.error || truncate(entry.translation, 50)}
                  </Text>
                </Box>
              ))}
              {result.entries.length > 3 && (
                <Text color="gray" marginLeft={2}>
                  ... and {result.entries.length - 3} more
                </Text>
              )}
            </Box>
          ))}
        </Box>

        <Box marginTop={1}>
          <Text>
            Total: <Text color="green">{totalSuccess} translated</Text>
            {totalFailed > 0 && (
              <Text color="red">, {totalFailed} failed</Text>
            )}
          </Text>
        </Box>

        {config.dryRun && (
          <Box marginTop={1}>
            <Text color="yellow">DRY RUN - No files will be modified</Text>
          </Box>
        )}

        <Box marginTop={1} flexDirection="column">
          <Text bold>What would you like to do?</Text>
          <Select
            options={[
              {
                label: config.dryRun
                  ? "Preview complete (dry run)"
                  : "Save translations to PO files",
                value: "save",
              },
              { label: "Discard and exit", value: "discard" },
            ]}
            onChange={handleConfirm}
          />
        </Box>
      </Box>
    );
  }

  if (phase === "saving") {
    return (
      <Box flexDirection="column">
        <Spinner label={`Saving translations (${savedCount}/${results.length} files)...`} />
      </Box>
    );
  }

  if (phase === "done") {
    return (
      <Box flexDirection="column">
        {config.dryRun ? (
          <Text color="yellow">Dry run complete - no files were modified</Text>
        ) : savedCount > 0 ? (
          <>
            <Text color="green">
              Successfully saved translations to {savedCount} PO file(s)
            </Text>
            <Box marginTop={1}>
              <Text color="gray">
                Run your Lingui compile command to generate message catalogs.
              </Text>
            </Box>
          </>
        ) : (
          <Text color="gray">No changes saved</Text>
        )}
      </Box>
    );
  }

  return null;
}

function truncate(str: string, maxLength: number): string {
  if (str.length <= maxLength) return str;
  return str.slice(0, maxLength - 3) + "...";
}
