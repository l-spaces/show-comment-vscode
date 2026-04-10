const markdownLinkPattern = /\[([^\]]+)\]\(([^)]+)\)/g;
const markdownImagePattern = /!\[([^\]]*)\]\(([^)]+)\)/g;

export function truncateVisibleText(text: string, maxVisibleCharacters: number): string {
  if (maxVisibleCharacters <= 0) {
    return '';
  }

  const characters = Array.from(text);
  if (characters.length <= maxVisibleCharacters) {
    return text;
  }

  return characters.slice(0, maxVisibleCharacters).join('');
}

export function normalizeCommentText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function cleanMarkdownText(text: string): string {
  return normalizeCommentText(
    text
      .replace(markdownImagePattern, '$1')
      .replace(markdownLinkPattern, '$1')
      .replace(/[`*_~]/g, '')
  );
}

export function parseExternalTsvText(text: string): Map<string, string> {
  const entries = new Map<string, string>();
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);

  for (const rawLine of lines) {
    if (!rawLine.trim() || rawLine.trimStart().startsWith('#')) {
      continue;
    }

    const tabIndex = rawLine.indexOf('\t');
    const pathText = tabIndex === -1 ? rawLine : rawLine.slice(0, tabIndex);
    const commentText = tabIndex === -1 ? '' : rawLine.slice(tabIndex + 1);
    const normalizedPath = normalizeRelativePath(pathText);

    if (!normalizedPath) {
      continue;
    }

    entries.set(normalizedPath, normalizeCommentText(commentText));
  }

  return entries;
}

export function extractHeaderCommentText(text: string): string | undefined {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).slice(0, 50);
  let index = 0;

  while (index < lines.length) {
    const trimmed = lines[index].trim();

    if (!trimmed) {
      index += 1;
      continue;
    }

    if (trimmed.startsWith('#!')) {
      index += 1;
      continue;
    }

    const line = lines[index].trimStart();

    if (line.startsWith('/*')) {
      return parseBlockComment(lines, index, '*/', stripBlockCommentLine);
    }

    if (line.startsWith('<!--')) {
      return parseBlockComment(lines, index, '-->', stripHtmlCommentLine);
    }

    if (line.startsWith('//')) {
      return parseLineCommentBlock(lines, index, '//');
    }

    if (line.startsWith('#')) {
      return parseLineCommentBlock(lines, index, '#');
    }

    if (line.startsWith('--')) {
      return parseLineCommentBlock(lines, index, '--');
    }

    return undefined;
  }

  return undefined;
}

export function extractReadmeSummary(text: string): string | undefined {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,6}\s+(.+)$/);
    if (headingMatch) {
      const heading = cleanMarkdownText(headingMatch[1]);
      if (heading) {
        return heading;
      }
    }
  }

  const paragraph: string[] = [];

  for (const line of lines) {
    const trimmed = line.trim();

    if (!trimmed) {
      if (paragraph.length > 0) {
        break;
      }
      continue;
    }

    if (trimmed.startsWith('<!--') && trimmed.endsWith('-->')) {
      continue;
    }

    paragraph.push(line.trim());
  }

  if (paragraph.length === 0) {
    return undefined;
  }

  const summary = cleanMarkdownText(paragraph.join(' '));
  return summary || undefined;
}

export function normalizeRelativePath(pathText: string): string {
  const normalized = pathText.trim().replace(/\\/g, '/').replace(/^\.\/+/, '');

  if (!normalized || normalized === './') {
    return '.';
  }

  return normalized.replace(/\/+$/, '');
}

function parseLineCommentBlock(lines: string[], startIndex: number, prefix: string): string | undefined {
  const collected: string[] = [];

  for (let index = startIndex; index < lines.length; index += 1) {
    const trimmed = lines[index].trimStart();

    if (prefix === '#' && trimmed.startsWith('#!')) {
      break;
    }

    if (!trimmed.startsWith(prefix)) {
      break;
    }

    const body = trimmed.slice(prefix.length).replace(/^\s?/, '');
    collected.push(body);
  }

  const result = normalizeCommentText(collected.join(' '));
  return result || undefined;
}

function parseBlockComment(
  lines: string[],
  startIndex: number,
  terminator: string,
  stripLine: (line: string, isFirst: boolean, isLast: boolean) => string
): string | undefined {
  const collected: string[] = [];

  for (let index = startIndex; index < lines.length; index += 1) {
    collected.push(lines[index]);
    if (lines[index].includes(terminator)) {
      const processed = collected
        .map((line, lineIndex) => stripLine(line, lineIndex === 0, lineIndex === collected.length - 1))
        .join(' ');
      const result = normalizeCommentText(processed);
      return result || undefined;
    }
  }

  return undefined;
}

function stripBlockCommentLine(line: string, isFirst: boolean, isLast: boolean): string {
  let output = line;

  if (isFirst) {
    output = output.replace(/^\s*\/\*+\s?/, '');
  }

  if (isLast) {
    output = output.replace(/\*\/\s*$/, '');
  }

  return output.replace(/^\s*\*\s?/, '').trim();
}

function stripHtmlCommentLine(line: string, isFirst: boolean, isLast: boolean): string {
  let output = line;

  if (isFirst) {
    output = output.replace(/^\s*<!--\s?/, '');
  }

  if (isLast) {
    output = output.replace(/\s?-->\s*$/, '');
  }

  return output.trim();
}
