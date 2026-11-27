import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

if (pdfjsLib.GlobalWorkerOptions.workerSrc !== pdfjsWorkerUrl) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;
}

interface PositionedTextItem {
  str: string;
  x: number;
  y: number;
  height: number;
}

function groupPageItemsIntoLines(items: any[]): Array<{ text: string; maxHeight: number; y: number }> {
  const positioned: PositionedTextItem[] = [];
  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue;
    const str = item.str.replace(/\s+/g, ' ').trim();
    if (!str) continue;
    const transform = Array.isArray(item.transform) ? item.transform : [1, 0, 0, 12, 0, 0];
    const x = Number(transform[4]) || 0;
    const y = Number(transform[5]) || 0;
    const height = Math.abs(Number(item.height) || Number(transform[3]) || Number(transform[0]) || 12);
    positioned.push({ str, x, y, height });
  }

  if (positioned.length === 0) return [];

  // Sort top-to-bottom (higher y in PDF coordinate space comes first), then left-to-right
  positioned.sort((a, b) => {
    if (Math.abs(b.y - a.y) > 4.5) return b.y - a.y;
    return a.x - b.x;
  });

  const rows: Array<{ items: PositionedTextItem[]; y: number; maxHeight: number }> = [];
  for (const item of positioned) {
    const existing = rows.find((r) => Math.abs(r.y - item.y) <= 4.5);
    if (existing) {
      existing.items.push(item);
      existing.maxHeight = Math.max(existing.maxHeight, item.height);
    } else {
      rows.push({ items: [item], y: item.y, maxHeight: item.height });
    }
  }

  return rows.map((row) => {
    row.items.sort((a, b) => a.x - b.x);
    let text = '';
    let prevXEnd: number | null = null;
    for (const part of row.items) {
      if (prevXEnd !== null && part.x - prevXEnd > 18) {
        text += '   ';
      } else if (text.length > 0) {
        text += ' ';
      }
      text += part.str;
      prevXEnd = part.x + part.str.length * (part.height * 0.48);
    }
    return { text: text.trim(), maxHeight: row.maxHeight, y: row.y };
  });
}

export interface ParseAnswerKeyOptions {
  assumeKeyDocument?: boolean;
}

export type AnswerKeySourceFormat = 'pdf' | 'json' | 'txt' | 'image';

export interface AnswerKeyScanResult {
  fileName: string;
  format: AnswerKeySourceFormat;
  answerKey: Record<number, string>;
  detectedCount: number;
  detectedTotalItems: number;
  detectedNumChoices: 4 | 5;
  suggestedTitle?: string;
  sourceSummary: string;
}

const VALID_LETTERS = new Set(['A', 'B', 'C', 'D', 'E']);

/**
 * Parses answer key pairs from reconstructed text lines, supporting:
 * - "1. A", "1) B", "1 - C", "1: D", "#1 E", "01. A"
 * - Multi-column tabular lines like "1 A   26 B   51 C   76 D"
 * - CSV/TSV pairs like "1,A" or "1; B" or "1\tC"
 * - Sequential letter-per-line lists when assumeKeyDocument is true
 */
export function parseAnswerKeyFromText(
  rawText: string,
  options?: ParseAnswerKeyOptions
): Record<number, string> {
  const answerKey: Record<number, string> = {};
  if (!rawText.trim()) return answerKey;

  const assumeKeyDoc = Boolean(options?.assumeKeyDocument);
  const lines = rawText.split(/\r?\n/);

  const upperPunctuatedRegex =
    /(?:^|[\s|,;])(?:#|no\.?\s*|item\s*)?(\d{1,3})\s*(?:[.):\-–—]|=>)\s*([A-E])(?=$|[\s.,;)|\]/])/g;
  const anyCasePunctuatedRegex =
    /(?:^|[\s|,;])(?:#|no\.?\s*|item\s*)?(\d{1,3})\s*(?:[.):\-–—]|=>)\s*([A-Ea-e])(?=$|[\s.,;)|\]/])/g;
  const csvPairRegex =
    /(?:^|\s)(?:#|no\.?\s*|item\s*)?(\d{1,3})\s*[,;\t]\s*([A-Ea-e])(?=$|[\s,;])/g;

  let hasExplicitKeyHeader = assumeKeyDoc;
  for (const line of lines) {
    if (/answer\s*key|key\s*to\s*correction|correct\s*answers|solutions\s*key/i.test(line)) {
      hasExplicitKeyHeader = true;
    }
    const regex = hasExplicitKeyHeader ? anyCasePunctuatedRegex : upperPunctuatedRegex;
    let match: RegExpExecArray | null;
    regex.lastIndex = 0;
    while ((match = regex.exec(line)) !== null) {
      const itemNum = Number(match[1]);
      const letter = match[2].toUpperCase();
      if (itemNum >= 1 && itemNum <= 250 && VALID_LETTERS.has(letter)) {
        answerKey[itemNum] = letter;
      }
    }

    if (assumeKeyDoc) {
      let csvMatch: RegExpExecArray | null;
      csvPairRegex.lastIndex = 0;
      while ((csvMatch = csvPairRegex.exec(line)) !== null) {
        const itemNum = Number(csvMatch[1]);
        const letter = csvMatch[2].toUpperCase();
        if (itemNum >= 1 && itemNum <= 250 && !answerKey[itemNum]) {
          answerKey[itemNum] = letter;
        }
      }
    }
  }

  // Pass 2: Grid/table style pairs without punctuation ("1 A   26 B   51 C" or "1\tA")
  const gridPairRegex = /(?:^|\s{2,}|\t)(\d{1,3})\s+([A-E])(?=$|\s{2,}|\t|\s+\d{1,3}\s+[A-E])/g;
  for (const line of lines) {
    const trimmed = line.trim();
    const isolatedSingle = assumeKeyDoc
      ? /^(\d{1,3})\s+([A-Ea-e])$/.exec(trimmed)
      : /^(\d{1,3})\s+([A-E])$/.exec(trimmed);
    if (isolatedSingle) {
      const itemNum = Number(isolatedSingle[1]);
      const letter = isolatedSingle[2].toUpperCase();
      if (itemNum >= 1 && itemNum <= 250 && !answerKey[itemNum]) {
        answerKey[itemNum] = letter;
      }
      continue;
    }

    let match: RegExpExecArray | null;
    gridPairRegex.lastIndex = 0;
    while ((match = gridPairRegex.exec(`  ${trimmed}  `)) !== null) {
      const itemNum = Number(match[1]);
      const letter = match[2].toUpperCase();
      if (itemNum >= 1 && itemNum <= 250 && !answerKey[itemNum]) {
        answerKey[itemNum] = letter;
      }
    }
  }

  // Pass 3: Fallback scan if nothing found yet — relax whitespace pairing
  if (Object.keys(answerKey).length === 0) {
    const looseRegex = /(?:^|\s)(\d{1,3})\s*([A-Ea-e])(?=\s|$)/g;
    let inKeySection = assumeKeyDoc;
    for (const line of lines) {
      if (/answer\s*key|key\s*to\s*correction|correct\s*answers|solutions/i.test(line)) {
        inKeySection = true;
      }
      if (!inKeySection) continue;
      let match: RegExpExecArray | null;
      looseRegex.lastIndex = 0;
      while ((match = looseRegex.exec(line)) !== null) {
        const itemNum = Number(match[1]);
        const letter = match[2].toUpperCase();
        if (itemNum >= 1 && itemNum <= 250) {
          answerKey[itemNum] = letter;
        }
      }
    }
  }

  // Pass 4: Pure letter-per-line list for dedicated key files (e.g. A\nB\nC\nD...)
  if (assumeKeyDoc && Object.keys(answerKey).length === 0) {
    const singleLetters: string[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (/^[A-Ea-e]$/.test(trimmed)) {
        singleLetters.push(trimmed.toUpperCase());
      }
    }
    if (singleLetters.length >= 3) {
      singleLetters.slice(0, 250).forEach((letter, idx) => {
        answerKey[idx + 1] = letter;
      });
    }
  }

  return answerKey;
}

function normalizeAnswerLetter(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return null;
  const first = trimmed.charAt(0);
  return VALID_LETTERS.has(first) ? first : null;
}

function parseAnswerKeyFromJsonText(rawText: string): {
  answerKey: Record<number, string>;
  suggestedTitle?: string;
  explicitTotalItems?: number;
  explicitNumChoices?: 4 | 5;
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Invalid JSON syntax. Please upload a valid .json answer key file.');
  }

  const answerKey: Record<number, string> = {};
  let suggestedTitle: string | undefined;
  let explicitTotalItems: number | undefined;
  let explicitNumChoices: 4 | 5 | undefined;

  const ingestObjectMap = (obj: Record<string, unknown>) => {
    for (const [k, v] of Object.entries(obj)) {
      const num = Number(k);
      if (!Number.isInteger(num) || num < 1 || num > 250) continue;
      const letter = normalizeAnswerLetter(v);
      if (letter) {
        answerKey[num] = letter;
      }
    }
  };

  const ingestArray = (arr: unknown[]) => {
    arr.forEach((entry, idx) => {
      if (typeof entry === 'string') {
        const num = idx + 1;
        const letter = normalizeAnswerLetter(entry);
        if (num <= 250 && letter) {
          answerKey[num] = letter;
        }
        return;
      }
      if (entry && typeof entry === 'object') {
        const obj = entry as Record<string, unknown>;
        const rawNum =
          obj.itemNumber ?? obj.item ?? obj.number ?? obj.no ?? obj.q ?? obj.question ?? obj.index ?? obj.id;
        const num = typeof rawNum === 'number' || typeof rawNum === 'string' ? Number(rawNum) : idx + 1;
        const rawLetter = obj.answer ?? obj.key ?? obj.ans ?? obj.letter ?? obj.choice ?? obj.correct;
        const letter = normalizeAnswerLetter(rawLetter);
        if (Number.isInteger(num) && num >= 1 && num <= 250 && letter) {
          answerKey[num] = letter;
        }
      }
    });
  };

  if (Array.isArray(parsed)) {
    ingestArray(parsed);
  } else if (parsed && typeof parsed === 'object') {
    const root = parsed as Record<string, unknown>;
    if (typeof root.title === 'string' && root.title.trim()) {
      suggestedTitle = root.title.trim();
    } else if (typeof root.name === 'string' && root.name.trim()) {
      suggestedTitle = root.name.trim();
    }
    if (typeof root.totalItems === 'number' && Number.isFinite(root.totalItems)) {
      explicitTotalItems = Math.max(1, Math.min(250, Math.round(root.totalItems)));
    }
    if (root.numChoices === 4 || root.numChoices === 5) {
      explicitNumChoices = root.numChoices;
    }

    const nestedSource = root.answerKey ?? root.answers ?? root.keys ?? root.items ?? root.data;
    if (Array.isArray(nestedSource)) {
      ingestArray(nestedSource);
    } else if (nestedSource && typeof nestedSource === 'object') {
      ingestObjectMap(nestedSource as Record<string, unknown>);
    } else {
      ingestObjectMap(root);
    }
  }

  return {
    answerKey,
    suggestedTitle,
    explicitTotalItems,
    explicitNumChoices,
  };
}

async function releasePdfDocument(
  doc: pdfjsLib.PDFDocumentProxy | null | undefined
): Promise<void> {
  if (!doc) return;
  try {
    await doc.cleanup();
  } catch {
    // ignore cleanup issues
  }
  const maybeDestroy = (doc as unknown as { destroy?: () => Promise<void> | void }).destroy;
  if (typeof maybeDestroy === 'function') {
    try {
      await maybeDestroy.call(doc);
    } catch {
      // ignore destroy issues
    }
  }
}

async function compressImageForAnswerKeyScan(
  file: File
): Promise<{ base64: string; mimeType: string }> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the uploaded answer key image.'));
      el.src = objectUrl;
    });

    const maxDim = 1600;
    const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
    const targetWidth = Math.max(1, Math.round((img.width || 1) * scale));
    const targetHeight = Math.max(1, Math.round((img.height || 1) * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Could not initialize image canvas for scanning.');
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    return { base64, mimeType: 'image/jpeg' };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function scanImageAnswerKeyViaApi(
  file: File
): Promise<Record<number, string>> {
  const { base64, mimeType } = await compressImageForAnswerKeyScan(file);
  const response = await fetch('/api/parse-answer-key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      imageBase64: base64,
      imageMimeType: mimeType,
      totalItems: 250,
      numberOfChoices: 5,
    }),
  });

  const payload = await response.json().catch(() => null);
  if (!response.ok || !payload?.success) {
    throw new Error(
      payload?.error || 'Could not extract answer key from this image. Try a clearer photo or upload PDF/JSON/TXT.'
    );
  }

  const normalized: Record<number, string> = {};
  if (payload.answerKey && typeof payload.answerKey === 'object') {
    for (const [k, v] of Object.entries(payload.answerKey)) {
      const num = Number(k);
      const letter = normalizeAnswerLetter(v);
      if (Number.isInteger(num) && num >= 1 && num <= 250 && letter) {
        normalized[num] = letter;
      }
    }
  }
  return normalized;
}

/**
 * Parses an uploaded Answer Key file in-memory only (PDF, JSON, TXT/CSV, or Image).
 * Never caches or hosts exam PDFs on disk or IndexedDB.
 */
export async function scanAnswerKeyFile(file: File): Promise<AnswerKeyScanResult> {
  const lowerName = file.name.toLowerCase();
  const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';
  const isJson = lowerName.endsWith('.json') || file.type === 'application/json';
  const isText =
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.csv') ||
    lowerName.endsWith('.tsv') ||
    lowerName.endsWith('.md') ||
    file.type.startsWith('text/');
  const isImage =
    file.type.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif|bmp|heic|heif)$/i.test(lowerName);

  if (!isPdf && !isJson && !isText && !isImage) {
    throw new Error('Unsupported format. Upload an answer key in PDF, JSON, TXT, or Image format.');
  }

  if (isJson) {
    const rawJson = await file.text();
    const { answerKey, suggestedTitle, explicitTotalItems, explicitNumChoices } =
      parseAnswerKeyFromJsonText(rawJson);
    const nums = Object.keys(answerKey).map(Number);
    const detectedCount = nums.length;
    const maxItemNum = detectedCount > 0 ? Math.max(...nums) : 0;
    const hasChoiceE = Object.values(answerKey).some((l) => l === 'E');
    return {
      fileName: file.name,
      format: 'json',
      answerKey,
      detectedCount,
      detectedTotalItems:
        explicitTotalItems ||
        (maxItemNum > 0 ? Math.min(250, Math.max(maxItemNum, detectedCount)) : 0),
      detectedNumChoices: explicitNumChoices || (hasChoiceE ? 5 : 4),
      suggestedTitle,
      sourceSummary: `Parsed JSON answer key "${file.name}" (${detectedCount} keys)`,
    };
  }

  if (isImage) {
    const answerKey = await scanImageAnswerKeyViaApi(file);
    const nums = Object.keys(answerKey).map(Number);
    const detectedCount = nums.length;
    const maxItemNum = detectedCount > 0 ? Math.max(...nums) : 0;
    const hasChoiceE = Object.values(answerKey).some((l) => l === 'E');
    return {
      fileName: file.name,
      format: 'image',
      answerKey,
      detectedCount,
      detectedTotalItems: maxItemNum > 0 ? Math.min(250, Math.max(maxItemNum, detectedCount)) : 0,
      detectedNumChoices: hasChoiceE ? 5 : 4,
      sourceSummary: `Scanned answer key image "${file.name}" (${detectedCount} keys)`,
    };
  }

  let rawText = '';
  let sourceSummary = '';
  let format: AnswerKeySourceFormat = 'txt';

  if (isPdf) {
    format = 'pdf';
    const buffer = await file.arrayBuffer();
    const loadingTask = pdfjsLib.getDocument({ data: buffer });
    const pdfDoc = await loadingTask.promise;
    try {
      const numPages = pdfDoc.numPages;
      const allLines: string[] = [];
      for (let p = 1; p <= numPages; p++) {
        const page = await pdfDoc.getPage(p);
        const content = await page.getTextContent();
        const lines = groupPageItemsIntoLines(content.items);
        allLines.push(...lines.map((l) => l.text));
        try {
          page.cleanup();
        } catch {
          // ignore cleanup issues
        }
      }
      rawText = allLines.join('\n');
      sourceSummary = `Extracted keys in-memory from "${file.name}" (${numPages} page${
        numPages > 1 ? 's' : ''
      })`;
    } finally {
      await releasePdfDocument(pdfDoc);
    }
  } else {
    rawText = await file.text();
    sourceSummary = `Parsed text answer key "${file.name}"`;
  }

  const answerKey = parseAnswerKeyFromText(rawText, { assumeKeyDocument: true });
  const detectedItemNumbers = Object.keys(answerKey).map(Number);
  const detectedCount = detectedItemNumbers.length;
  const maxItemNum = detectedCount > 0 ? Math.max(...detectedItemNumbers) : 0;
  const hasChoiceE = Object.values(answerKey).some((letter) => letter === 'E');

  return {
    fileName: file.name,
    format,
    answerKey,
    detectedCount,
    detectedTotalItems:
      maxItemNum > 0 ? Math.min(250, Math.max(maxItemNum, detectedCount)) : 0,
    detectedNumChoices: hasChoiceE ? 5 : 4,
    sourceSummary,
  };
}
