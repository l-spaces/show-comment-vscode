import * as vscode from 'vscode';
import { isShowCommentConfigurationChange } from './config';
import { CommentIndex } from './commentIndex';
import { ExternalTsvResolver } from './externalTsvResolver';
import { HeaderCommentResolver } from './headerCommentResolver';
import { ReadmeResolver } from './readmeResolver';
import { buildExtensionSettingsQuery } from './pure/settings';
import { ShowCommentTreeDataProvider } from './treeProvider';

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  const output = vscode.window.createOutputChannel('Show Comment');
  const externalResolver = new ExternalTsvResolver();
  const headerResolver = new HeaderCommentResolver();
  const readmeResolver = new ReadmeResolver();
  const index = new CommentIndex(externalResolver, headerResolver, readmeResolver, output);
  const provider = new ShowCommentTreeDataProvider(index);
  const treeView = vscode.window.createTreeView('showCommentView', {
    treeDataProvider: provider,
    showCollapseAll: true
  });
  treeView.title = '\u6ce8\u91ca\u6811';
  treeView.description = undefined;
  const scheduleRefresh = createRefreshScheduler(() => provider.refresh());

  context.subscriptions.push(output, externalResolver, index, provider, treeView, scheduleRefresh);

  context.subscriptions.push(
    vscode.commands.registerCommand('showComment.refresh', async () => {
      index.invalidateAll();
      provider.refresh();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('showComment.openSettings', async () => {
      const query = buildExtensionSettingsQuery(context.extension.id);
      await vscode.commands.executeCommand('workbench.action.openSettings', query);
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(async (document) => {
      const workspaceFolder = vscode.workspace.getWorkspaceFolder(document.uri);

      if (!workspaceFolder) {
        return;
      }

      if (document.uri.fsPath.endsWith('.show-comment.tree.tsv')) {
        await index.refreshWorkspaceFolder(workspaceFolder);
      } else {
        index.invalidateUri(document.uri);
      }

      scheduleRefresh();
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidCreateFiles((event) => {
      for (const uri of event.files) {
        index.invalidateUri(uri);
      }
      scheduleRefresh();
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidDeleteFiles((event) => {
      for (const uri of event.files) {
        index.invalidateUri(uri);
      }
      scheduleRefresh();
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidRenameFiles((event) => {
      for (const file of event.files) {
        index.invalidateUri(file.oldUri);
        index.invalidateUri(file.newUri);
      }
      scheduleRefresh();
    })
  );

  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((event) => {
      if (!isShowCommentConfigurationChange(event)) {
        return;
      }

      index.invalidateAll();
      provider.refresh();
    })
  );

  const tsvWatcher = vscode.workspace.createFileSystemWatcher('**/.show-comment.tree.tsv');
  tsvWatcher.onDidChange(async (uri) => {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
    if (workspaceFolder) {
      await index.refreshWorkspaceFolder(workspaceFolder);
    } else {
      index.invalidateAll();
    }
    scheduleRefresh();
  });
  tsvWatcher.onDidCreate(async (uri) => {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
    if (workspaceFolder) {
      await index.refreshWorkspaceFolder(workspaceFolder);
    } else {
      index.invalidateAll();
    }
    scheduleRefresh();
  });
  tsvWatcher.onDidDelete((uri) => {
    const workspaceFolder = vscode.workspace.getWorkspaceFolder(uri);
    if (workspaceFolder) {
      index.invalidateWorkspaceFolder(workspaceFolder);
    } else {
      index.invalidateAll();
    }
    scheduleRefresh();
  });
  context.subscriptions.push(tsvWatcher);
}

export function deactivate(): void | Thenable<void> {
  return undefined;
}

type RefreshScheduler = (() => void) & { dispose: () => void };

function createRefreshScheduler(callback: () => void, delayMs = 120): RefreshScheduler {
  let timer: NodeJS.Timeout | undefined;

  const schedule = () => {
    if (timer) {
      clearTimeout(timer);
    }

    timer = setTimeout(() => {
      timer = undefined;
      callback();
    }, delayMs);
  };

  schedule.dispose = () => {
    if (timer) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  return schedule;
}
