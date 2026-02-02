import React from "react";
import { Box, Text } from "ink";
import { ProgressBar, Spinner } from "@inkjs/ui";
import type { TranslationProgress } from "../../types.js";

interface LanguageProgressProps {
  progress: TranslationProgress;
  isActive?: boolean;
}

export function LanguageProgress({ progress, isActive = false }: LanguageProgressProps) {
  const { language, total, completed, failed } = progress;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;
  const isComplete = completed + failed >= total;

  return (
    <Box flexDirection="column" marginBottom={1}>
      <Box>
        {isActive && !isComplete ? (
          <Box marginRight={1}>
            <Spinner label="" />
          </Box>
        ) : null}
        <Text bold>{language.toUpperCase()}</Text>
        <Text color="gray"> - </Text>
        <Text>
          {completed}/{total}
        </Text>
        {failed > 0 && (
          <Text color="red"> ({failed} failed)</Text>
        )}
        {isComplete && (
          <Text color="green"> ✓</Text>
        )}
      </Box>
      <Box width={40}>
        <ProgressBar value={percentage} />
      </Box>
    </Box>
  );
}

interface MultiLanguageProgressProps {
  progressList: TranslationProgress[];
  activeLanguage?: string;
}

export function MultiLanguageProgress({
  progressList,
  activeLanguage,
}: MultiLanguageProgressProps) {
  return (
    <Box flexDirection="column">
      {progressList.map((progress) => (
        <LanguageProgress
          key={progress.language}
          progress={progress}
          isActive={progress.language === activeLanguage}
        />
      ))}
    </Box>
  );
}
