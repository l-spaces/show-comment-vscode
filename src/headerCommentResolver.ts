import * as fs from 'fs';
import * as readline from 'readline';
import * as vscode from 'vscode';
import { extractHeaderCommentText } from './pure/commentText';

export class HeaderCommentResolver {
  async resolve(uri: vscode.Uri): Promise<string | undefined> {
    try {
      const text = await readLeadingText(uri, 50);
      return extractHeaderCommentText(text);
    } catch {
      return undefined;
    }
  }
}

async function readLeadingText(uri: vscode.Uri, maxLines: number): Promise<string> {
  if (uri.scheme !== 'file') {
    const bytes = await vscode.workspace.fs.readFile(uri);
    const text = new TextDecoder('utf-8').decode(bytes);
    return text
      .split(/\r?\n/)
      .slice(0, maxLines)
      .join('\n');
  }

  return new Promise<string>((resolve, reject) => {
    const lines: string[] = [];
    const stream = fs.createReadStream(uri.fsPath, { encoding: 'utf8' });
    const reader = readline.createInterface({ input: stream, crlfDelay: Infinity });

    reader.on('line', (line) => {
      lines.push(line);
      if (lines.length >= maxLines) {
        reader.close();
      }
    });

    reader.on('close', () => resolve(lines.join('\n')));
    reader.on('error', reject);
    stream.on('error', reject);
  });
}
