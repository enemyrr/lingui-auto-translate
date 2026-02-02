import React from "react";
import { Box, Text } from "ink";
import type { Step } from "../../types.js";

interface StepIndicatorProps {
  currentStep: Step;
}

const STEPS: { key: Step; label: string }[] = [
  { key: "config", label: "Configuration" },
  { key: "scan", label: "Scan" },
  { key: "translate", label: "Translate" },
  { key: "review", label: "Review" },
];

export function StepIndicator({ currentStep }: StepIndicatorProps) {
  const currentIndex = STEPS.findIndex((s) => s.key === currentStep);

  return (
    <Box marginBottom={1}>
      {STEPS.map((step, index) => {
        const isActive = step.key === currentStep;
        const isCompleted = index < currentIndex;

        let indicator = "○";
        let color: string | undefined;

        if (isCompleted) {
          indicator = "●";
          color = "green";
        } else if (isActive) {
          indicator = "◉";
          color = "blue";
        } else {
          color = "gray";
        }

        return (
          <Box key={step.key} marginRight={2}>
            <Text color={color}>
              {indicator} {step.label}
            </Text>
            {index < STEPS.length - 1 && (
              <Text color="gray"> → </Text>
            )}
          </Box>
        );
      })}
    </Box>
  );
}
