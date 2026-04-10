import * as path from 'path';

export interface RawFileVisibilityConfig {
  vue?: boolean;
  ts?: boolean;
  css?: boolean;
}

export interface FileVisibilityConfig {
  visibleExtensions: string[];
}

export const defaultVisibleExtensions = ['vue', 'ts', 'css'] as const;

export function normalizeFileVisibilityConfig(value: unknown): FileVisibilityConfig {
  if (!value || typeof value !== 'object') {
    return {
      visibleExtensions: [...defaultVisibleExtensions]
    };
  }

  const raw = value as RawFileVisibilityConfig;
  const selectedExtensions = normalizeSelectedExtensions(raw);

  return {
    visibleExtensions: selectedExtensions
  };
}

export function shouldShowWorkspaceFile(fsPath: string, visibility: FileVisibilityConfig): boolean {
  const extension = path.extname(fsPath).toLowerCase().replace(/^\./, '');

  if (!extension) {
    return false;
  }

  return visibility.visibleExtensions.includes(extension);
}

function normalizeSelectedExtensions(raw: RawFileVisibilityConfig): string[] {
  const values: string[] = [];
  if (raw.vue) values.push('vue');
  if (raw.ts) values.push('ts');
  if (raw.css) values.push('css');

  return values;
}
