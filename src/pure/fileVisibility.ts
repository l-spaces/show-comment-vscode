import * as path from 'path';

export const defaultVisibleExtensions = [
  'java',
  'kt',
  'kts',
  'groovy',
  'gradle',
  'scala',
  'c',
  'h',
  'cc',
  'cpp',
  'cxx',
  'hpp',
  'hh',
  'm',
  'mm',
  'py',
  'go',
  'rs',
  'rb',
  'html',
  'htm',
  'css',
  'vue',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'ts',
  'tsx',
  'mts',
  'cts',
  'php',
  'sql',
  'yaml',
  'yml'
] as const;

export type FileVisibilityExtension = (typeof defaultVisibleExtensions)[number];

export type RawFileVisibilityConfig = Partial<Record<FileVisibilityExtension, boolean>>;

export interface FileVisibilityConfig {
  visibleExtensions: string[];
}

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
  return defaultVisibleExtensions.filter((extension) => raw[extension]);
}
