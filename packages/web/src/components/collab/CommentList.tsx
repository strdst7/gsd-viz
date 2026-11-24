import React from 'react';
import type { Comment } from '@gsd-viz/shared';
import { CommentCard } from './CommentCard.tsx';
import { useProjectStore } from '../../store/project-store.ts';

export interface CommentListProps {
  comments: Comment[];
  onReply?: (parentId: string, content: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  currentAuthor?: string;
  className?: string;
}

export const CommentList: React.FC<CommentListProps> = ({
  comments,
  onReply,
  onDelete,
  currentAuthor,
  className = '',
}) => {
  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';
  // Separate top-level comments and nested replies
  const { topLevelComments, repliesByParent } = React.useMemo(() => {
    const topLevel: Comment[] = [];
    const replies: Record<string, Comment[]> = {};

    for (const c of comments) {
      if (c.parent_id) {
        if (!replies[c.parent_id]) {
          replies[c.parent_id] = [];
        }
        replies[c.parent_id].push(c);
      } else {
        topLevel.push(c);
      }
    }

    // Sort replies chronologically
    for (const parentId in replies) {
      replies[parentId].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
    }

    return { topLevelComments: topLevel, repliesByParent: replies };
  }, [comments]);

  if (comments.length === 0) {
    return (
      <div className={`py-8 text-center font-sans text-xs ${isWipeout ? 'text-black font-medium' : 'text-slate-500'}`}>
        No comments yet. Start a discussion or mention a teammate!
      </div>
    );
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {topLevelComments.map((comment) => (
        <CommentCard
          key={comment.id}
          comment={comment}
          replies={repliesByParent[comment.id] || []}
          onReply={onReply}
          onDelete={onDelete}
          currentAuthor={currentAuthor}
        />
      ))}
    </div>
  );
};
