import * as path from 'path';

export function toWorkspaceRelativePath(rootFsPath: string, targetFsPath: string): string | undefined {
  const relativePath = path.relative(rootFsPath, targetFsPath);

  if (!relativePath || relativePath === '') {
    return '.';
  }

  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    return undefined;
  }

  return relativePath.replace(/\\/g, '/');
}

export function isExcludedWorkspaceRelativePath(relativePath: string, patterns: readonly string[]): boolean {
  if (!relativePath || relativePath === '.') {
    return false;
  }

  const normalizedPath = relativePath.replace(/\\/g, '/');
  const segments = normalizedPath.split('/').filter(Boolean);

  for (const pattern of patterns) {
    const trimmed = pattern.trim();

    if (!trimmed) {
      continue;
    }

    if (!hasGlobCharacters(trimmed)) {
      if (segments.includes(trimmed) || normalizedPath === trimmed || normalizedPath.startsWith(`${trimmed}/`) || normalizedPath.includes(`/${trimmed}/`)) {
        return true;
      }
      continue;
    }

    if (globToRegExp(trimmed).test(normalizedPath)) {
      return true;
    }
  }

  return false;
}

function hasGlobCharacters(pattern: string): boolean {
  return /[*?\[]/.test(pattern);
}

function globToRegExp(pattern: string): RegExp {
  let source = '^';

  for (let index = 0; index < pattern.length; index += 1) {
    const character = pattern[index];

    if (character === '*') {
      if (pattern[index + 1] === '*') {
        source += '.*';
        index += 1;
      } else {
        source += '[^/]*';
      }
      continue;
    }

    if (character === '?') {
      source += '[^/]';
      continue;
    }

    if ('\\^$+.|(){}[]'.includes(character)) {
      source += `\\${character}`;
      continue;
    }

    source += character;
  }

  source += '$';
  return new RegExp(source);
}
