/**
 * Placeholder protection for translation
 *
 * Replaces placeholders with tokens before translation and restores them after.
 * This ensures placeholders are preserved exactly during AI translation.
 */

export interface PlaceholderMap {
  original: string;
  processed: string;
  placeholders: Map<string, string>;
}

// Patterns for different placeholder types
const PLACEHOLDER_PATTERNS = [
  // ICU numbered placeholders: {0}, {1}, etc.
  /\{(\d+)\}/g,
  // ICU named placeholders: {name}, {documentName}, etc.
  /\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g,
  // React/JSX-like tags: <0>, </0>, <1>text</1>, <Tag>, </Tag>
  /<\/?(\d+|[A-Z][a-zA-Z0-9]*)>/g,
  // Self-closing tags: <0/>, <br/>, etc.
  /<(\d+|[a-zA-Z]+)\s*\/>/g,
  // Lingui Trans component tags: <0>content</0>
  /<(\d+)>([^<]*)<\/\1>/g,
];

/**
 * Replace all placeholders with tokens
 */
export function protectPlaceholders(text: string): PlaceholderMap {
  const placeholders = new Map<string, string>();
  let processed = text;
  let counter = 0;

  // First pass: protect complex patterns (tags with content)
  processed = processed.replace(/<(\d+)>([^<]*)<\/\1>/g, (match) => {
    const token = `__PH${counter}__`;
    placeholders.set(token, match);
    counter++;
    return token;
  });

  // Second pass: protect remaining tags
  processed = processed.replace(/<\/?(\d+|[A-Z][a-zA-Z0-9]*)>/g, (match) => {
    // Check if already protected
    if (match.includes("__PH")) return match;
    const token = `__PH${counter}__`;
    placeholders.set(token, match);
    counter++;
    return token;
  });

  // Third pass: protect self-closing tags
  processed = processed.replace(/<(\d+|[a-zA-Z]+)\s*\/>/g, (match) => {
    if (match.includes("__PH")) return match;
    const token = `__PH${counter}__`;
    placeholders.set(token, match);
    counter++;
    return token;
  });

  // Fourth pass: protect ICU placeholders
  processed = processed.replace(/\{(\d+|[a-zA-Z_][a-zA-Z0-9_]*)\}/g, (match) => {
    if (match.includes("__PH")) return match;
    const token = `__PH${counter}__`;
    placeholders.set(token, match);
    counter++;
    return token;
  });

  return {
    original: text,
    processed,
    placeholders,
  };
}

/**
 * Restore placeholders from tokens
 */
export function restorePlaceholders(
  translated: string,
  placeholderMap: PlaceholderMap
): string {
  let result = translated;

  for (const [token, original] of placeholderMap.placeholders) {
    // First try exact match
    result = result.replace(new RegExp(escapeRegExp(token), "g"), original);

    // Handle case where AI might add spaces inside the token (e.g., "__ PH0 __")
    const tokenWithSpaces = token
      .replace(/__/g, "__\\s*")
      .replace(/(\d+)/, "\\s*$1\\s*");
    const tokenPattern = new RegExp(tokenWithSpaces, "g");
    result = result.replace(tokenPattern, original);
  }

  return result;
}

function escapeRegExp(string: string): string {
  return string.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Validate that all placeholders are preserved in translation
 */
export function validatePlaceholders(
  original: string,
  translated: string
): { valid: boolean; missing: string[]; extra: string[] } {
  const originalPlaceholders = extractAllPlaceholders(original);
  const translatedPlaceholders = extractAllPlaceholders(translated);

  const missing = originalPlaceholders.filter(
    (p) => !translatedPlaceholders.includes(p)
  );
  const extra = translatedPlaceholders.filter(
    (p) => !originalPlaceholders.includes(p)
  );

  return {
    valid: missing.length === 0 && extra.length === 0,
    missing,
    extra,
  };
}

function extractAllPlaceholders(text: string): string[] {
  const placeholders: string[] = [];

  // Extract ICU placeholders
  const icuMatches = text.match(/\{(\d+|[a-zA-Z_][a-zA-Z0-9_]*)\}/g);
  if (icuMatches) {
    placeholders.push(...icuMatches);
  }

  // Extract tags
  const tagMatches = text.match(/<\/?(\d+|[A-Z][a-zA-Z0-9]*)>/g);
  if (tagMatches) {
    placeholders.push(...tagMatches);
  }

  // Extract self-closing tags
  const selfClosingMatches = text.match(/<(\d+|[a-zA-Z]+)\s*\/>/g);
  if (selfClosingMatches) {
    placeholders.push(...selfClosingMatches);
  }

  return placeholders.sort();
}
