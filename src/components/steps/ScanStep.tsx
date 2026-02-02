import React, { useState, useEffect } from "react";
import { Box, Text } from "ink";
import { Spinner } from "@inkjs/ui";
import {
  getPOFileForLanguage,
  parsePOFile,
  getMissingTranslations,
} from "../../lib/po-parser.js";
import type { AppConfig, ScanResult } from "../../types.js";

interface ScanStepProps {
  config: AppConfig;
  onComplete: (results: ScanResult[]) => void;
}

export function ScanStep({ config, onComplete }: ScanStepProps) {
  const [scanning, setScanning] = useState(true);
  const [results, setResults] = useState<ScanResult[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState("");

  useEffect(() => {
    const scanLanguages = async () => {
      const scanResults: ScanResult[] = [];

      for (const language of config.targetLanguages) {
        setCurrentLanguage(language);

        const filePath = getPOFileForLanguage(config.translationsDir, language);
        if (!filePath) {
          continue;
        }

        const poFile = parsePOFile(filePath);
        const missingEntries = getMissingTranslations(poFile);

        scanResults.push({
          language,
          filePath,
          total: poFile.entries.length,
          missing: missingEntries.length,
          missingEntries,
        });

        // Small delay to show progress
        await new Promise((resolve) => setTimeout(resolve, 100));
      }

      setResults(scanResults);
      setScanning(false);

      // Auto-complete after showing results
      setTimeout(() => {
        onComplete(scanResults);
      }, 1500);
    };

    scanLanguages();
  }, [config, onComplete]);

  if (scanning) {
    return (
      <Box flexDirection="column">
        <Text bold>Scanning PO files...</Text>
        <Box marginTop={1}>
          <Spinner label={`Scanning ${currentLanguage.toUpperCase()}...`} />
        </Box>
      </Box>
    );
  }

  const totalMissing = results.reduce((sum, r) => sum + r.missing, 0);
  const hasTranslationsNeeded = totalMissing > 0;

  return (
    <Box flexDirection="column">
      <Text bold color="green">Scan complete!</Text>
      <Box marginTop={1} flexDirection="column">
        {results.map((result) => (
          <Box key={result.language}>
            <Text>
              <Text bold>{result.language.toUpperCase()}</Text>
              <Text color="gray">: </Text>
              {result.missing > 0 ? (
                <Text color="yellow">
                  {result.missing} missing
                </Text>
              ) : (
                <Text color="green">All translated</Text>
              )}
              <Text color="gray"> / {result.total} total</Text>
            </Text>
          </Box>
        ))}
      </Box>
      <Box marginTop={1}>
        {hasTranslationsNeeded ? (
          <Text>
            Total: <Text bold color="yellow">{totalMissing}</Text> translations needed
          </Text>
        ) : (
          <Text color="green">All translations are complete!</Text>
        )}
      </Box>
    </Box>
  );
}
