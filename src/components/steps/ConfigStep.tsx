import React, { useState, useEffect } from "react";
import { Box, Text } from "ink";
import { Select, TextInput, Spinner, MultiSelect } from "@inkjs/ui";
import {
  detectTranslationsDir,
  detectLanguages,
} from "../../lib/po-parser.js";
import { getApiKeyFromEnv } from "../../lib/config.js";
import type { AppConfig } from "../../types.js";

interface ConfigStepProps {
  initialConfig: Partial<AppConfig>;
  onComplete: (config: AppConfig) => void;
}

type ConfigPhase =
  | "detecting"
  | "translations-dir"
  | "source-language"
  | "target-languages"
  | "provider"
  | "api-key"
  | "complete";

export function ConfigStep({ initialConfig, onComplete }: ConfigStepProps) {
  const [phase, setPhase] = useState<ConfigPhase>("detecting");
  const [translationsDir, setTranslationsDir] = useState(
    initialConfig.translationsDir || ""
  );
  const [languages, setLanguages] = useState<string[]>([]);
  const [sourceLanguage, setSourceLanguage] = useState(
    initialConfig.sourceLanguage || ""
  );
  const [targetLanguages, setTargetLanguages] = useState<string[]>(
    initialConfig.targetLanguages || []
  );
  const [provider, setProvider] = useState<"openai" | "anthropic">(
    initialConfig.provider || "openai"
  );
  const [apiKey, setApiKey] = useState(initialConfig.apiKey || "");
  const [dirInput, setDirInput] = useState("");

  // Auto-detect translations directory
  useEffect(() => {
    if (phase === "detecting") {
      const detected = initialConfig.translationsDir || detectTranslationsDir();
      if (detected) {
        setTranslationsDir(detected);
        const langs = detectLanguages(detected);
        setLanguages(langs);

        if (initialConfig.sourceLanguage && langs.includes(initialConfig.sourceLanguage)) {
          setSourceLanguage(initialConfig.sourceLanguage);
          setPhase("target-languages");
        } else {
          setPhase("source-language");
        }
      } else {
        setPhase("translations-dir");
      }
    }
  }, [phase, initialConfig]);

  // Handle completing configuration
  useEffect(() => {
    if (phase === "complete") {
      onComplete({
        translationsDir,
        sourceLanguage,
        targetLanguages,
        apiKey,
        provider,
        model: provider === "openai" ? "gpt-4o-mini" : "claude-3-haiku-20240307",
        batchSize: initialConfig.batchSize || 5,
        dryRun: initialConfig.dryRun || false,
      });
    }
  }, [phase]);

  const handleDirSubmit = () => {
    const dir = dirInput.trim();
    if (dir) {
      setTranslationsDir(dir);
      const langs = detectLanguages(dir);
      setLanguages(langs);
      if (langs.length > 0) {
        setPhase("source-language");
      }
    }
  };

  const handleSourceSelect = (value: string) => {
    setSourceLanguage(value);
    setPhase("target-languages");
  };

  const handleTargetSelect = (values: string[]) => {
    setTargetLanguages(values);
    setPhase("provider");
  };

  const handleProviderSelect = (value: string) => {
    const selectedProvider = value as "openai" | "anthropic";
    setProvider(selectedProvider);

    // Check for existing API key in environment
    const envKey = getApiKeyFromEnv(selectedProvider);
    if (envKey) {
      setApiKey(envKey);
      setPhase("complete");
    } else {
      setPhase("api-key");
    }
  };

  const handleApiKeySubmit = () => {
    if (apiKey.trim()) {
      setPhase("complete");
    }
  };

  if (phase === "detecting") {
    return (
      <Box>
        <Spinner label="Detecting translations directory..." />
      </Box>
    );
  }

  if (phase === "translations-dir") {
    return (
      <Box flexDirection="column">
        <Text>Could not auto-detect translations directory.</Text>
        <Box marginTop={1}>
          <Text>Enter path to translations: </Text>
          <TextInput
            value={dirInput}
            onChange={setDirInput}
            onSubmit={handleDirSubmit}
            placeholder="./locales"
          />
        </Box>
      </Box>
    );
  }

  if (phase === "source-language") {
    return (
      <Box flexDirection="column">
        <Text color="green">Found translations in: {translationsDir}</Text>
        <Text color="gray">Detected languages: {languages.join(", ")}</Text>
        <Box marginTop={1} flexDirection="column">
          <Text bold>Select source language:</Text>
          <Select
            options={languages.map((lang) => ({ label: lang.toUpperCase(), value: lang }))}
            onChange={handleSourceSelect}
          />
        </Box>
      </Box>
    );
  }

  if (phase === "target-languages") {
    const targetOptions = languages
      .filter((lang) => lang !== sourceLanguage)
      .map((lang) => ({ label: lang.toUpperCase(), value: lang }));

    return (
      <Box flexDirection="column">
        <Text color="gray">Source: {sourceLanguage.toUpperCase()}</Text>
        <Box marginTop={1} flexDirection="column">
          <Text bold>Select target languages (space to select, enter to confirm):</Text>
          <MultiSelect
            options={targetOptions}
            onSubmit={handleTargetSelect}
          />
        </Box>
      </Box>
    );
  }

  if (phase === "provider") {
    return (
      <Box flexDirection="column">
        <Text color="gray">
          Source: {sourceLanguage.toUpperCase()} → Targets:{" "}
          {targetLanguages.map((l) => l.toUpperCase()).join(", ")}
        </Text>
        <Box marginTop={1} flexDirection="column">
          <Text bold>Select AI provider:</Text>
          <Select
            options={[
              { label: "OpenAI (GPT-4o-mini)", value: "openai" },
              { label: "Anthropic (Claude 3 Haiku)", value: "anthropic" },
            ]}
            onChange={handleProviderSelect}
          />
        </Box>
      </Box>
    );
  }

  if (phase === "api-key") {
    const envVarName = provider === "openai" ? "OPENAI_API_KEY" : "ANTHROPIC_API_KEY";
    return (
      <Box flexDirection="column">
        <Text color="yellow">
          No {envVarName} found in environment.
        </Text>
        <Box marginTop={1}>
          <Text>Enter API key: </Text>
          <TextInput
            value={apiKey}
            onChange={setApiKey}
            onSubmit={handleApiKeySubmit}
            mask="*"
          />
        </Box>
      </Box>
    );
  }

  return null;
}
