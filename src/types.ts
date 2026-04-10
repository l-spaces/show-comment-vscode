export type CommentSource = 'external-tsv' | 'header-comment' | 'readme';

export interface ShowCommentConfig {
  enabled: boolean;
  maxDisplayLength: number;
  commentSourceOrder: CommentSource[];
  exclude: string[];
  showTooltip: boolean;
  fileVisibility: FileVisibilityConfig;
}

export interface ResolvedComment {
  text: string;
  source: CommentSource;
}

export interface FileVisibilityConfig {
  visibleExtensions: string[];
}
