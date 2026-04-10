import * as vscode from 'vscode';
import { CommentSource, ShowCommentConfig } from './types';
import { normalizeFileVisibilityConfig } from './pure/fileVisibility';

const defaultSourceOrder: CommentSource[] = ['external-tsv', 'header-comment', 'readme'];
const defaultExcludePatterns = ['.git', 'node_modules', 'dist', 'out', 'target'];

export function getShowCommentConfig(): ShowCommentConfig {
  const configuration = vscode.workspace.getConfiguration('showComment');

  return {
    enabled: configuration.get<boolean>('enabled', true),
    maxDisplayLength: Math.max(1, configuration.get<number>('maxDisplayLength', 8)),
    commentSourceOrder: normalizeSourceOrder(
      configuration.get<string[]>('commentSourceOrder', defaultSourceOrder)
    ),
    exclude: configuration.get<string[]>('exclude', defaultExcludePatterns),
    showTooltip: configuration.get<boolean>('showTooltip', true),
    fileVisibility: normalizeFileVisibilityConfig(configuration.get('fileVisibility'))
  };
}

export function isShowCommentConfigurationChange(event: vscode.ConfigurationChangeEvent): boolean {
  return event.affectsConfiguration('showComment');
}

function normalizeSourceOrder(values: string[]): CommentSource[] {
  const allowedSources: CommentSource[] = ['external-tsv', 'header-comment', 'readme'];
  const normalized = values.filter((value): value is CommentSource => allowedSources.includes(value as CommentSource));

  return normalized.length > 0 ? normalized : defaultSourceOrder;
}
