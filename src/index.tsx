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
    --dir, -d           Translations directory path
    --source, -s        Source language code
    --dry-run           Preview without saving changes
    --api-key           API key (or use OPENAI_API_KEY env)
    --model, -m         Model to use (default: gpt-5-mini-2025-08-07)
    --batch-size, -b    Entries per API call (default: 10)
    --concurrency, -c   Parallel API calls (default: 5)
    --help              Show this help message
    --version           Show version

  Examples
    $ lingui-auto-translate
    $ lingui-auto-translate --dir ./locales --source en
    $ lingui-auto-translate --dry-run
    $ lingui-auto-translate --concurrency 10 --batch-size 20

  Configuration
    You can also create a .lingui-translate.json file:
    {
      "translationsDir": "./lib/translations",
      "sourceLanguage": "sv",
      "model": "gpt-5-mini-2025-08-07",
      "batchSize": 10,
      "concurrency": 5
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
      model: {
        type: "string",
        shortFlag: "m",
      },
      batchSize: {
        type: "number",
        shortFlag: "b",
      },
      concurrency: {
        type: "number",
        shortFlag: "c",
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
  model: cli.flags.model,
  batchSize: cli.flags.batchSize,
  concurrency: cli.flags.concurrency,
};

const initialConfig = mergeConfig(flags, fileConfig);

// Render the Ink app
render(<App initialConfig={initialConfig} />);
