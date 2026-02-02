import React, { useState } from "react";
import { Box, Text } from "ink";
import { StepIndicator } from "./components/ui/StepIndicator.js";
import { ConfigStep } from "./components/steps/ConfigStep.js";
import { ScanStep } from "./components/steps/ScanStep.js";
import { TranslateStep } from "./components/steps/TranslateStep.js";
import { ReviewStep } from "./components/steps/ReviewStep.js";
import type { AppConfig, ScanResult, Step, TranslationResult } from "./types.js";

interface AppProps {
  initialConfig: Partial<AppConfig>;
}

export function App({ initialConfig }: AppProps) {
  const [currentStep, setCurrentStep] = useState<Step>("config");
  const [config, setConfig] = useState<AppConfig | null>(null);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [translationResults, setTranslationResults] = useState<TranslationResult[]>([]);
  const [isComplete, setIsComplete] = useState(false);

  const handleConfigComplete = (newConfig: AppConfig) => {
    setConfig(newConfig);
    setCurrentStep("scan");
  };

  const handleScanComplete = (results: ScanResult[]) => {
    setScanResults(results);

    // Check if there are any translations needed
    const totalMissing = results.reduce((sum, r) => sum + r.missing, 0);
    if (totalMissing === 0) {
      setIsComplete(true);
    } else {
      setCurrentStep("translate");
    }
  };

  const handleTranslateComplete = (results: TranslationResult[]) => {
    setTranslationResults(results);
    setCurrentStep("review");
  };

  const handleReviewComplete = () => {
    setIsComplete(true);
  };

  if (isComplete) {
    return (
      <Box flexDirection="column" paddingY={1}>
        <Text color="green" bold>
          Done!
        </Text>
      </Box>
    );
  }

  return (
    <Box flexDirection="column" paddingY={1}>
      <Box marginBottom={1}>
        <Text bold color="blue">
          Lingui Auto-Translate
        </Text>
      </Box>

      <StepIndicator currentStep={currentStep} />

      <Box marginTop={1}>
        {currentStep === "config" && (
          <ConfigStep
            initialConfig={initialConfig}
            onComplete={handleConfigComplete}
          />
        )}

        {currentStep === "scan" && config && (
          <ScanStep config={config} onComplete={handleScanComplete} />
        )}

        {currentStep === "translate" && config && (
          <TranslateStep
            config={config}
            scanResults={scanResults}
            onComplete={handleTranslateComplete}
          />
        )}

        {currentStep === "review" && config && (
          <ReviewStep
            config={config}
            results={translationResults}
            onComplete={handleReviewComplete}
          />
        )}
      </Box>
    </Box>
  );
}
