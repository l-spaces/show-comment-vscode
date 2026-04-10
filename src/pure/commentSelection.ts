import { CommentSource } from '../types';

export function chooseCommentText(
  order: readonly CommentSource[],
  candidates: Partial<Record<CommentSource, string | undefined>>
): string | undefined {
  for (const source of order) {
    if (Object.prototype.hasOwnProperty.call(candidates, source)) {
      return candidates[source];
    }
  }

  return undefined;
}
