import React, { useState, useEffect } from "react";
import { Box, Text } from "ink";
import { translateEntries } from "../../lib/translator.js";
import { MultiLanguageProgress } from "../ui/LanguageProgress.js";
import type {
  AppConfig,
  ScanResult,
  TranslationProgress,
  TranslationResult,
} from "../../types.js";

interface TranslateStepProps {
  config: AppConfig;
  scanResults: ScanResult[];
  onComplete: (results: TranslationResult[]) => void;
}

export function TranslateStep({
  config,
  scanResults,
  onComplete,
}: TranslateStepProps) {
  const [progressList, setProgressList] = useState<TranslationProgress[]>([]);
  const [activeLanguage, setActiveLanguage] = useState<string>("");
  const [results, setResults] = useState<TranslationResult[]>([]);
  const [isComplete, setIsComplete] = useState(false);
  const [startTime] = useState(Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // Update elapsed time
  useEffect(() => {
    if (isComplete) return;
    const interval = setInterval(() => {
      setElapsedSeconds(Math.floor((Date.now() - startTime) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime, isComplete]);

  useEffect(() => {
    // Initialize progress for all languages
    const initialProgress: TranslationProgress[] = scanResults
      .filter((r) => r.missing > 0)
      .map((r) => ({
        language: r.language,
        total: r.missing,
        completed: 0,
        failed: 0,
      }));

    setProgressList(initialProgress);

    const translateAll = async () => {
      const allResults: TranslationResult[] = [];

      for (const scanResult of scanResults) {
        if (scanResult.missing === 0) continue;

        setActiveLanguage(scanResult.language);

        const translatedEntries = await translateEntries(
          scanResult.missingEntries,
          {
            apiKey: config.apiKey,
            model: config.model,
            sourceLanguage: config.sourceLanguage,
            targetLanguage: scanResult.language,
          },
          (progress) => {
            setProgressList((prev) =>
              prev.map((p) =>
                p.language === scanResult.language
                  ? {
                      ...p,
                      completed: progress.completed,
                      failed: progress.failed,
                    }
                  : p
              )
            );
          },
          config.batchSize,
          config.concurrency
        );

        const successCount = translatedEntries.filter((e) => !e.error).length;
        const failedCount = translatedEntries.filter((e) => e.error).length;

        allResults.push({
          language: scanResult.language,
          entries: translatedEntries,
          success: successCount,
          failed: failedCount,
        });
      }

      setResults(allResults);
      setIsComplete(true);
      setActiveLanguage("");

      // Proceed to next step
      setTimeout(() => {
        onComplete(allResults);
      }, 1000);
    };

    translateAll();
  }, [config, scanResults, onComplete]);

  const totalToTranslate = scanResults.reduce((sum, r) => sum + r.missing, 0);
  const totalCompleted = progressList.reduce((sum, p) => sum + p.completed, 0);
  const totalFailed = progressList.reduce((sum, p) => sum + p.failed, 0);
  const totalDone = totalCompleted + totalFailed;

  // Calculate throughput and ETA
  const throughput = elapsedSeconds > 0 ? totalDone / elapsedSeconds : 0;
  const remaining = totalToTranslate - totalDone;
  const etaSeconds = throughput > 0 ? Math.ceil(remaining / throughput) : 0;

  const formatTime = (seconds: number) => {
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}m ${secs}s`;
  };

  return (
    <Box flexDirection="column">
      <Text bold>
        {isComplete ? "Translation complete!" : "Translating..."}
      </Text>
      <Text color="gray">
        Using OpenAI ({config.model}) | batch: {config.batchSize}, concurrency: {config.concurrency}
      </Text>

      <Box marginTop={1}>
        <MultiLanguageProgress
          progressList={progressList}
          activeLanguage={activeLanguage}
        />
      </Box>

      <Box marginTop={1} flexDirection="column">
        <Text>
          Progress: {totalDone}/{totalToTranslate}
          {totalFailed > 0 && (
            <Text color="red"> ({totalFailed} failed)</Text>
          )}
        </Text>
        {!isComplete && totalDone > 0 && (
          <Text color="gray">
            Speed: {throughput.toFixed(1)}/s | Elapsed: {formatTime(elapsedSeconds)}
            {etaSeconds > 0 && ` | ETA: ${formatTime(etaSeconds)}`}
          </Text>
        )}
      </Box>

      {isComplete && (
        <Box marginTop={1}>
          <Text color="green">
            Translated {totalCompleted} entries in {formatTime(elapsedSeconds)}
            {throughput > 0 && ` (${throughput.toFixed(1)}/s)`}
          </Text>
        </Box>
      )}
    </Box>
  );
}
