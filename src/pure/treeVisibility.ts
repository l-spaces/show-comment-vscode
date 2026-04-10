import * as path from 'path';
import { FileVisibilityConfig, shouldShowWorkspaceFile } from './fileVisibility';
import { isExcludedWorkspaceRelativePath, toWorkspaceRelativePath } from './path';

export interface DirectoryEntry {
  name: string;
  kind: 'file' | 'directory';
}

export interface TreeVisibilityOptions {
  fileVisibility: FileVisibilityConfig;
  exclude: string[];
}

export type DirectoryReader = (fsPath: string) => Promise<readonly DirectoryEntry[] | undefined>;

export async function hasVisibleTreeContent(
  workspaceRootFsPath: string,
  targetFsPath: string,
  options: TreeVisibilityOptions,
  readDirectory: DirectoryReader,
  memo = new Map<string, boolean>()
): Promise<boolean> {
  const cacheKey = targetFsPath;
  const cached = memo.get(cacheKey);

  if (cached !== undefined) {
    return cached;
  }

  const entries = await readDirectory(targetFsPath);

  if (!entries) {
    memo.set(cacheKey, false);
    return false;
  }

  for (const entry of entries) {
    const childFsPath = path.join(targetFsPath, entry.name);
    const relativePath = toWorkspaceRelativePath(workspaceRootFsPath, childFsPath);

    if (relativePath && isExcludedWorkspaceRelativePath(relativePath, options.exclude)) {
      continue;
    }

    if (entry.kind === 'file') {
      if (shouldShowWorkspaceFile(childFsPath, options.fileVisibility)) {
        memo.set(cacheKey, true);
        return true;
      }
      continue;
    }

    if (await hasVisibleTreeContent(workspaceRootFsPath, childFsPath, options, readDirectory, memo)) {
      memo.set(cacheKey, true);
      return true;
    }
  }

  memo.set(cacheKey, false);
  return false;
}
