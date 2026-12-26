export function stripMarkdownAndExtraneousText(rawText: string): string {
  const trimmed = rawText.trim();
  if (!trimmed) {
    throw new Error('Empty response text');
  }

  if (/^<!doctype\s|^<html[\s>]/i.test(trimmed)) {
    throw new Error('Received HTML instead of JSON');
  }

  // Extract content inside Markdown fenced code block if present
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  const unfenced = (fencedMatch ? fencedMatch[1] : trimmed)
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  // Fast path if already clean JSON
  if (
    (unfenced.startsWith('{') && unfenced.endsWith('}')) ||
    (unfenced.startsWith('[') && unfenced.endsWith(']'))
  ) {
    try {
      JSON.parse(unfenced);
      return unfenced;
    } catch {
      // Fall through to balanced JSON extraction if trailing/extra text exists
    }
  }

  // Locate the first balanced JSON object or array while respecting string literals & escapes
  const firstObj = unfenced.indexOf('{');
  const firstArr = unfenced.indexOf('[');
  let startIdx = -1;
  if (firstObj !== -1 && firstArr !== -1) {
    startIdx = Math.min(firstObj, firstArr);
  } else {
    startIdx = firstObj !== -1 ? firstObj : firstArr;
  }

  if (startIdx === -1) {
    throw new Error('No JSON object or array found in response');
  }

  const openChar = unfenced[startIdx];
  const closeChar = openChar === '{' ? '}' : ']';
  let depth = 0;
  let inString = false;
  let escaped = false;

  for (let i = startIdx; i < unfenced.length; i += 1) {
    const ch = unfenced[i];
    if (inString) {
      if (escaped) {
        escaped = false;
      } else if (ch === '\\') {
        escaped = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) {
        return unfenced.slice(startIdx, i + 1);
      }
    }
  }

  return unfenced.slice(startIdx);
}

export function parseRobustJson<T>(rawText: string): T {
  const cleaned = stripMarkdownAndExtraneousText(rawText);
  return JSON.parse(cleaned) as T;
}
