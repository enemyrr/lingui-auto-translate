#!/usr/bin/env node
import { render } from "ink";
import meow from "meow";
import { App } from "./App.js";
import { loadConfigFile, mergeConfig } from "./lib/config.js";
import type { CLIFlags } from "./types.js";

const cli = meow(
  `
  Usage
    $ lingui-auto-translate [options]

  Options
    --dir, -d        Translations directory path
    --source, -s     Source language code
    --dry-run        Preview without saving changes
    --api-key        API key (or use OPENAI_API_KEY / ANTHROPIC_API_KEY env)
    --provider, -p   AI provider: openai or anthropic (default: openai)
    --model, -m      Model to use (default: gpt-4o-mini or claude-3-haiku)
    --help           Show this help message
    --version        Show version

  Examples
    $ lingui-auto-translate
    $ lingui-auto-translate --dir ./locales --source en
    $ lingui-auto-translate --dry-run
    $ lingui-auto-translate --provider anthropic --api-key sk-...

  Configuration
    You can also create a .lingui-translate.json file:
    {
      "translationsDir": "./lib/translations",
      "sourceLanguage": "sv",
      "model": "gpt-4o-mini",
      "batchSize": 5
    }
`,
  {
    importMeta: import.meta,
    flags: {
      dir: {
        type: "string",
        shortFlag: "d",
      },
      source: {
        type: "string",
        shortFlag: "s",
      },
      dryRun: {
        type: "boolean",
        default: false,
      },
      apiKey: {
        type: "string",
      },
      provider: {
        type: "string",
        shortFlag: "p",
      },
      model: {
        type: "string",
        shortFlag: "m",
      },
    },
  }
);

// Load configuration
const fileConfig = loadConfigFile();
const flags: CLIFlags = {
  dir: cli.flags.dir,
  source: cli.flags.source,
  dryRun: cli.flags.dryRun,
  apiKey: cli.flags.apiKey,
  provider: cli.flags.provider,
  model: cli.flags.model,
};

const initialConfig = mergeConfig(flags, fileConfig);

// Render the Ink app
render(<App initialConfig={initialConfig} />);
