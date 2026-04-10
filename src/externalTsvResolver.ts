import * as fs from 'fs/promises';
import * as vscode from 'vscode';
import { parseExternalTsvText } from './pure/commentText';

interface CachedExternalMap {
  modifiedTime: number;
  entries: Map<string, string>;
}

export class ExternalTsvResolver implements vscode.Disposable {
  private readonly cache = new Map<string, CachedExternalMap>();

  dispose(): void {
    this.cache.clear();
  }

  invalidate(workspaceFolder?: vscode.WorkspaceFolder): void {
    if (!workspaceFolder) {
      this.cache.clear();
      return;
    }

    this.cache.delete(workspaceFolder.uri.toString());
  }

  async getEntries(workspaceFolder: vscode.WorkspaceFolder): Promise<Map<string, string>> {
    const cacheKey = workspaceFolder.uri.toString();
    const configUri = vscode.Uri.joinPath(workspaceFolder.uri, '.show-comment.tree.tsv');

    try {
      const stat = await vscode.workspace.fs.stat(configUri);
      const cached = this.cache.get(cacheKey);

      if (cached && cached.modifiedTime === stat.mtime) {
        return cached.entries;
      }

      const text = await readText(configUri);
      const entries = parseExternalTsvText(text);
      this.cache.set(cacheKey, {
        modifiedTime: stat.mtime,
        entries
      });
      return entries;
    } catch {
      this.cache.delete(cacheKey);
      return new Map<string, string>();
    }
  }
}

async function readText(uri: vscode.Uri): Promise<string> {
  if (uri.scheme === 'file') {
    return fs.readFile(uri.fsPath, 'utf8');
  }

  const bytes = await vscode.workspace.fs.readFile(uri);
  return new TextDecoder('utf-8').decode(bytes);
}
