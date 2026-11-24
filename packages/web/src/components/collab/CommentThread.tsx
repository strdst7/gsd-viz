import React, { useState, useEffect } from 'react';
import { useProjectStore } from '../../store/project-store.ts';
import type { CommentEntityType, CreateCommentInput } from '@gsd-viz/shared';
import { CommentList } from './CommentList.tsx';
import { MentionInput } from './MentionInput.tsx';
import { MessageSquare, Send, RefreshCw } from 'lucide-react';

export interface CommentThreadProps {
  entityType: CommentEntityType;
  entityId: string;
  className?: string;
}

export const CommentThread: React.FC<CommentThreadProps> = ({
  entityType,
  entityId,
  className = '',
}) => {
  const [newCommentText, setNewCommentText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authorName, setAuthorName] = useState('alice');

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  const key = `${entityType}:${entityId}`;
  const comments = useProjectStore((s) => s.commentsByEntity[key] || []);
  const fetchComments = useProjectStore((s) => s.fetchComments);
  const addComment = useProjectStore((s) => s.addComment);
  const deleteComment = useProjectStore((s) => s.deleteComment);

  useEffect(() => {
    if (entityType && entityId) {
      fetchComments(entityType, entityId);
    }
  }, [entityType, entityId, fetchComments]);

  const handlePostComment = async () => {
    if (!newCommentText.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const input: CreateCommentInput = {
        entity_type: entityType,
        entity_id: entityId,
        author: authorName,
        content: newCommentText.trim(),
        avatar: authorName === 'alice' ? '👩‍💻' : authorName === 'bob' ? '👨‍💻' : '🧑‍💻',
      };
      await addComment(input);
      setNewCommentText('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: string, content: string) => {
    const input: CreateCommentInput = {
      entity_type: entityType,
      entity_id: entityId,
      parent_id: parentId,
      author: authorName,
      content,
      avatar: authorName === 'alice' ? '👩‍💻' : authorName === 'bob' ? '👨‍💻' : '🧑‍💻',
    };
    await addComment(input);
  };

  const handleDelete = async (commentId: string) => {
    await deleteComment(commentId, entityType, entityId);
  };

  return (
    <div
      className={`flex flex-col h-full ${
        isWipeout
          ? 'bg-white text-black'
          : 'bg-slate-950/40 text-slate-100'
      } ${className}`}
    >
      {/* Header bar */}
      <div
        className={`p-3 border-b flex items-center justify-between shrink-0 ${
          isWipeout
            ? 'bg-neutral-100 border-black'
            : 'border-slate-800 bg-slate-900/60'
        }`}
      >
        <div className="flex items-center gap-2">
          <MessageSquare className={`w-4 h-4 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
          <span className={`font-semibold text-xs ${isWipeout ? 'text-black font-condensed font-black uppercase' : 'text-slate-200'}`}>
            Discussion
          </span>
          <span
            className={`text-[10px] font-mono px-1.5 py-0.2 border ${
              isWipeout
                ? 'bg-black text-white border-black font-bold'
                : 'rounded-full bg-slate-800 text-cyan-300 border-slate-700'
            }`}
          >
            {comments.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Mock Current User Switcher */}
          <select
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            className={`text-[10px] border px-1.5 py-0.5 font-mono focus:outline-none ${
              isWipeout
                ? 'bg-white border-black text-black font-bold focus:border-[#ff001e]'
                : 'bg-slate-900 border-slate-700 rounded text-slate-300 focus:border-cyan-500'
            }`}
          >
            <option value="alice">Alice (Lead)</option>
            <option value="bob">Bob (Engineer)</option>
            <option value="charlie">Charlie (Architect)</option>
          </select>

          <button
            type="button"
            onClick={() => fetchComments(entityType, entityId)}
            title="Refresh comments"
            className={`p-1 transition-colors cursor-pointer ${
              isWipeout
                ? 'text-neutral-600 hover:text-black hover:bg-neutral-200'
                : 'text-slate-400 hover:text-white rounded hover:bg-slate-800'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Comment List */}
      <div className={`flex-1 overflow-y-auto p-3 space-y-3 ${isWipeout ? 'bg-[#f7f9fb]' : ''}`}>
        <CommentList
          comments={comments}
          onReply={handleReply}
          onDelete={handleDelete}
          currentAuthor={authorName}
        />
      </div>

      {/* Input bar */}
      <div
        className={`p-3 border-t space-y-2 shrink-0 ${
          isWipeout
            ? 'bg-white border-black'
            : 'border-slate-800 bg-slate-900/80'
        }`}
      >
        <MentionInput
          value={newCommentText}
          onChange={setNewCommentText}
          onSubmit={handlePostComment}
          placeholder="Leave a comment or type @ to mention..."
          rows={3}
        />
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-mono ${isWipeout ? 'text-black font-medium font-mono-tech' : 'text-slate-500'}`}>
            Markdown and @mentions supported
          </span>
          <button
            type="button"
            disabled={!newCommentText.trim() || isSubmitting}
            onClick={handlePostComment}
            className={`inline-flex items-center gap-1.5 px-3 py-1 font-medium text-xs transition-colors disabled:opacity-40 cursor-pointer shadow-sm ${
              isWipeout
                ? 'bg-black hover:bg-neutral-800 text-white font-bold font-mono-tech'
                : 'bg-cyan-600 hover:bg-cyan-500 text-white rounded-lg shadow-cyan-950'
            }`}
          >
            <Send className="w-3 h-3" />
            <span>{isSubmitting ? 'Posting...' : 'Post'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
