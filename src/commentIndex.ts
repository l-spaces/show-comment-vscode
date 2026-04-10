import * as path from 'path';
import * as vscode from 'vscode';
import { getShowCommentConfig } from './config';
import { ExternalTsvResolver } from './externalTsvResolver';
import { HeaderCommentResolver } from './headerCommentResolver';
import { ReadmeResolver } from './readmeResolver';
import { toWorkspaceRelativePath } from './pure/path';
import { ResolvedComment } from './types';

export interface CommentTarget {
  uri: vscode.Uri;
  kind: 'root' | 'directory' | 'file';
  workspaceFolderUri: vscode.Uri;
}

interface CachedComment {
  rootKey: string;
  relativePath: string;
  comment: ResolvedComment | undefined;
}

export class CommentIndex implements vscode.Disposable {
  private readonly cache = new Map<string, CachedComment>();

  constructor(
    private readonly externalResolver: ExternalTsvResolver,
    private readonly headerResolver: HeaderCommentResolver,
    private readonly readmeResolver: ReadmeResolver,
    private readonly logger: vscode.OutputChannel
  ) {}

  dispose(): void {
    this.cache.clear();
  }

  invalidateAll(): void {
    this.cache.clear();
    this.externalResolver.invalidate();
  }

  invalidateWorkspaceFolder(workspaceFolder: vscode.WorkspaceFolder): void {
    const rootKey = workspaceFolder.uri.toString();

    for (const [key, entry] of this.cache.entries()) {
      if (entry.rootKey === rootKey) {
        this.cache.delete(key);
      }
    }

    this.externalResolver.invalidate(workspaceFolder);
  }

  invalidateUri(uri: vscode.Uri): void {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);

    if (!workspaceFolder) {
      return;
    }

    const rootKey = workspaceFolder.uri.toString();
    const relativePath = toWorkspaceRelativePath(workspaceFolder.uri.fsPath, uri.fsPath);

    if (relativePath) {
      this.cache.delete(this.buildCacheKey(rootKey, relativePath));
    }

    if (path.basename(uri.fsPath).toLowerCase() === 'readme.md') {
      const parentRelativePath = this.getParentRelativePath(workspaceFolder.uri.fsPath, uri.fsPath);
      this.cache.delete(this.buildCacheKey(rootKey, parentRelativePath));
    }
  }

  async getComment(target: CommentTarget): Promise<ResolvedComment | undefined> {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(target.uri);

    if (!workspaceFolder) {
      return undefined;
    }

    const rootKey = workspaceFolder.uri.toString();
    const relativePath = toWorkspaceRelativePath(workspaceFolder.uri.fsPath, target.uri.fsPath);

    if (!relativePath) {
      return undefined;
    }

    const cacheKey = this.buildCacheKey(rootKey, relativePath);
    const cached = this.cache.get(cacheKey);

    if (cached) {
      return cached.comment;
    }

    const comment = await this.resolveComment(target, workspaceFolder, relativePath);
    this.cache.set(cacheKey, {
      rootKey,
      relativePath,
      comment
    });
    return comment;
  }

  async refreshWorkspaceFolder(workspaceFolder: vscode.WorkspaceFolder): Promise<void> {
    this.invalidateWorkspaceFolder(workspaceFolder);
    await this.externalResolver.getEntries(workspaceFolder);
  }

  private async resolveComment(
    target: CommentTarget,
    workspaceFolder: vscode.WorkspaceFolder,
    relativePath: string
  ): Promise<ResolvedComment | undefined> {
    const config = getShowCommentConfig();

    for (const source of config.commentSourceOrder) {
      try {
        let candidate: string | undefined;

        switch (source) {
          case 'external-tsv': {
            const entries = await this.externalResolver.getEntries(workspaceFolder);
            if (entries.has(relativePath)) {
              candidate = entries.get(relativePath);
            }
            break;
          }
          case 'header-comment': {
            if (target.kind === 'file') {
              candidate = await this.headerResolver.resolve(target.uri);
            }
            break;
          }
          case 'readme': {
            if (target.kind !== 'file') {
              candidate = await this.readmeResolver.resolve(target.uri);
            }
            break;
          }
        }

        if (candidate !== undefined) {
          return {
            text: candidate,
            source
          };
        }
      } catch (error) {
        this.logger.appendLine(`Show Comment: failed to resolve ${source} for ${target.uri.fsPath}`);
        this.logger.appendLine(String(error));
      }
    }

    return undefined;
  }

  private buildCacheKey(rootKey: string, relativePath: string): string {
    return `${rootKey}|${relativePath}`;
  }

  private getParentRelativePath(rootFsPath: string, targetFsPath: string): string {
    const parentFsPath = path.dirname(targetFsPath);
    const relativePath = toWorkspaceRelativePath(rootFsPath, parentFsPath);
    return relativePath ?? '.';
  }
}
