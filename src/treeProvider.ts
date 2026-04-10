import * as vscode from 'vscode';
import { getShowCommentConfig } from './config';
import { CommentIndex, CommentTarget } from './commentIndex';
import { isExcludedWorkspaceRelativePath, toWorkspaceRelativePath } from './pure/path';
import { truncateVisibleText } from './pure/commentText';
import { shouldShowWorkspaceFile } from './pure/fileVisibility';
import { hasVisibleTreeContent } from './pure/treeVisibility';
import { ResolvedComment } from './types';

export interface ShowCommentNode extends CommentTarget {
  label: string;
  comment?: ResolvedComment;
}

export class ShowCommentTreeDataProvider implements vscode.TreeDataProvider<ShowCommentNode>, vscode.Disposable {
  private readonly emitter = new vscode.EventEmitter<ShowCommentNode | undefined | void>();
  private readonly treeVisibilityCache = new Map<string, boolean>();

  readonly onDidChangeTreeData = this.emitter.event;

  constructor(private readonly index: CommentIndex) {}

  dispose(): void {
    this.emitter.dispose();
    this.treeVisibilityCache.clear();
  }

  refresh(node?: ShowCommentNode): void {
    this.treeVisibilityCache.clear();
    this.emitter.fire(node);
  }

  async getChildren(element?: ShowCommentNode): Promise<ShowCommentNode[]> {
    const config = getShowCommentConfig();
    if (!config.enabled) {
      return [];
    }

    if (!element) {
      const folders = vscode.workspace.workspaceFolders ?? [];
      const nodes: ShowCommentNode[] = [];

      for (const folder of folders) {
        if (!(await this.shouldShowDirectory(folder.uri.fsPath, folder.uri.fsPath, config))) {
          continue;
        }

        nodes.push({
          label: folder.name,
          kind: 'root',
          uri: folder.uri,
          workspaceFolderUri: folder.uri
        });
      }

      return Promise.all(nodes.map((node) => this.attachComment(node)));
    }

    const entries = await safeReadDirectory(element.uri);
    if (!entries) {
      return [];
    }

    const children: ShowCommentNode[] = [];

    for (const [name, type] of entries) {
      const childUri = vscode.Uri.joinPath(element.uri, name);
      const workspaceRelativePath = toWorkspaceRelativePath(element.workspaceFolderUri.fsPath, childUri.fsPath);

      if (workspaceRelativePath && isExcludedWorkspaceRelativePath(workspaceRelativePath, config.exclude)) {
        continue;
      }

      if (type !== vscode.FileType.Directory) {
        const shouldShow = shouldShowWorkspaceFile(childUri.fsPath, config.fileVisibility);

        if (!shouldShow) {
          continue;
        }
      }

      if (type === vscode.FileType.Directory && !(await this.shouldShowDirectory(childUri.fsPath, element.workspaceFolderUri.fsPath, config))) {
        continue;
      }

      children.push({
        label: name,
        kind: type === vscode.FileType.Directory ? 'directory' : 'file',
        uri: childUri,
        workspaceFolderUri: element.workspaceFolderUri
      });
    }

    children.sort((left, right) => {
      if (left.kind !== right.kind) {
        return left.kind === 'directory' ? -1 : 1;
      }

      return left.label.localeCompare(right.label);
    });

    return Promise.all(children.map((node) => this.attachComment(node)));
  }

  getTreeItem(element: ShowCommentNode): vscode.TreeItem {
    const item = new vscode.TreeItem(
      element.label,
      element.kind === 'file' ? vscode.TreeItemCollapsibleState.None : vscode.TreeItemCollapsibleState.Collapsed
    );

    item.resourceUri = element.uri;
    item.contextValue = element.kind;

    if (element.comment) {
      this.applyCommentToTreeItem(item, element.comment, getShowCommentConfig().maxDisplayLength, getShowCommentConfig().showTooltip);
    }

    if (element.kind === 'file') {
      item.command = {
        command: 'vscode.open',
        title: 'Open',
        arguments: [element.uri]
      };
    }

    return item;
  }

  async resolveTreeItem(item: vscode.TreeItem, element: ShowCommentNode): Promise<vscode.TreeItem> {
    const config = getShowCommentConfig();
    const comment = element.comment ?? await this.index.getComment(element);
    this.applyCommentToTreeItem(item, comment, config.maxDisplayLength, config.showTooltip);
    return item;
  }

  private applyCommentToTreeItem(
    item: vscode.TreeItem,
    comment: ResolvedComment | undefined,
    maxDisplayLength: number,
    showTooltip: boolean
  ): void {
    if (!comment || !comment.text.trim()) {
      item.description = undefined;
      item.tooltip = undefined;
      return;
    }

    item.description = truncateVisibleText(comment.text, maxDisplayLength);
    item.tooltip = showTooltip ? comment.text : undefined;
  }

  private async attachComment(node: ShowCommentNode): Promise<ShowCommentNode> {
    return {
      ...node,
      comment: await this.index.getComment(node)
    };
  }

  private async shouldShowDirectory(
    directoryFsPath: string,
    workspaceRootFsPath: string,
    config: ReturnType<typeof getShowCommentConfig>
  ): Promise<boolean> {
    const cacheKey = `${workspaceRootFsPath}|${directoryFsPath}|${config.fileVisibility.visibleExtensions.join(',')}|${config.exclude.join(',')}`;
    const cached = this.treeVisibilityCache.get(cacheKey);

    if (cached !== undefined) {
      return cached;
    }

    const result = await hasVisibleTreeContent(
      workspaceRootFsPath,
      directoryFsPath,
      {
        fileVisibility: config.fileVisibility,
        exclude: config.exclude
      },
      async (fsPath) => safeReadDirectoryByFsPath(fsPath)
    );

    this.treeVisibilityCache.set(cacheKey, result);
    return result;
  }
}

async function safeReadDirectory(uri: vscode.Uri): Promise<readonly [string, vscode.FileType][] | undefined> {
  try {
    return await vscode.workspace.fs.readDirectory(uri);
  } catch {
    return undefined;
  }
}

async function safeReadDirectoryByFsPath(
  fsPath: string
): Promise<readonly { name: string; kind: 'file' | 'directory' }[] | undefined> {
  const entries = await safeReadDirectory(vscode.Uri.file(fsPath));

  if (!entries) {
    return undefined;
  }

  return entries.map(([name, type]) => ({
    name,
    kind: type === vscode.FileType.Directory ? 'directory' : 'file'
  }));
}
