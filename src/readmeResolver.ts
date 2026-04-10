import * as vscode from 'vscode';
import { extractReadmeSummary } from './pure/commentText';

export class ReadmeResolver {
  async resolve(directoryUri: vscode.Uri): Promise<string | undefined> {
    const readmeUri = vscode.Uri.joinPath(directoryUri, 'README.md');

    try {
      const bytes = await vscode.workspace.fs.readFile(readmeUri);
      const text = new TextDecoder('utf-8').decode(bytes);
      return extractReadmeSummary(text);
    } catch {
      return undefined;
    }
  }
}
