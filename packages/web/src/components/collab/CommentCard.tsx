import React, { useState } from 'react';
import type { Comment } from '@gsd-viz/shared';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { CornerDownRight, Trash2, Clock } from 'lucide-react';
import { MentionInput } from './MentionInput.tsx';

export interface CommentCardProps {
  comment: Comment;
  replies?: Comment[];
  onReply?: (parentId: string, content: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  currentAuthor?: string;
}

export const CommentCard: React.FC<CommentCardProps> = ({
  comment,
  replies = [],
  onReply,
  onDelete,
}) => {
  const [isReplying, setIsReplying] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showReplies, setShowReplies] = useState(true);

  // Format timestamp
  const formattedDate = React.useMemo(() => {
    try {
      const d = new Date(comment.created_at);
      return d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return comment.created_at;
    }
  }, [comment.created_at]);

  // Sanitize comment content to eliminate XSS (STRIDE T-07-07)
  const renderedContent = React.useMemo(() => {
    // Replace @mentions with highlighted badge styling
    const textWithStyledMentions = comment.content.replace(
      /@([a-zA-Z0-9_-]+)/g,
      '<span class="inline-flex items-center text-cyan-400 font-semibold bg-cyan-950/80 px-1 py-0.2 rounded border border-cyan-800/40">@$1</span>'
    );
    const parsed = marked.parse(textWithStyledMentions, { async: false }) as string;
    return DOMPurify.sanitize(parsed);
  }, [comment.content]);

  const handlePostReply = async () => {
    if (!replyText.trim() || !onReply) return;
    setIsSubmitting(true);
    try {
      await onReply(comment.id, replyText.trim());
      setReplyText('');
      setIsReplying(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 space-y-2.5 transition-all text-left">
      {/* Header: Author Avatar & Name, Date, Delete button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs shrink-0 select-none">
            {comment.avatar || '👤'}
          </div>
          <span className="font-semibold text-xs text-slate-200 truncate">
            {comment.author}
          </span>
          <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1 shrink-0">
            <Clock className="w-2.5 h-2.5" />
            {formattedDate}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(comment.id)}
              title="Delete comment"
              className="p-1 text-slate-500 hover:text-rose-400 hover:bg-slate-800 rounded transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Rendered Markdown Body with DOMPurify sanitization */}
      <div
        className="text-xs text-slate-300 font-sans leading-relaxed break-words prose prose-invert prose-xs max-w-none"
        dangerouslySetInnerHTML={{ __html: renderedContent }}
      />

      {/* Actions: Reply button & Collapse replies */}
      <div className="flex items-center justify-between pt-1 border-t border-slate-800/60 text-[11px]">
        <button
          type="button"
          onClick={() => setIsReplying((prev) => !prev)}
          className="inline-flex items-center gap-1 text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
        >
          <CornerDownRight className="w-3 h-3" />
          <span>Reply</span>
        </button>

        {replies.length > 0 && (
          <button
            type="button"
            onClick={() => setShowReplies((prev) => !prev)}
            className="text-[10px] font-mono text-cyan-400/80 hover:text-cyan-300 transition-colors"
          >
            {showReplies ? `Hide ${replies.length} replies` : `Show ${replies.length} replies`}
          </button>
        )}
      </div>

      {/* Reply input box */}
      {isReplying && (
        <div className="pl-3 border-l-2 border-cyan-500/50 pt-2 space-y-2">
          <MentionInput
            value={replyText}
            onChange={setReplyText}
            onSubmit={handlePostReply}
            placeholder={`Reply to @${comment.author}...`}
            rows={2}
          />
          <div className="flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setIsReplying(false)}
              className="px-2 py-0.5 text-[11px] text-slate-400 hover:text-white rounded"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!replyText.trim() || isSubmitting}
              onClick={handlePostReply}
              className="px-2.5 py-0.5 bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-[11px] rounded transition-colors disabled:opacity-40"
            >
              {isSubmitting ? 'Posting...' : 'Reply'}
            </button>
          </div>
        </div>
      )}

      {/* Nested Replies */}
      {showReplies && replies.length > 0 && (
        <div className="pl-3 border-l-2 border-slate-800 space-y-2 mt-2">
          {replies.map((reply) => {
            const replyRendered = DOMPurify.sanitize(
              marked.parse(
                reply.content.replace(
                  /@([a-zA-Z0-9_-]+)/g,
                  '<span class="inline-flex items-center text-cyan-400 font-semibold bg-cyan-950/80 px-1 py-0.2 rounded border border-cyan-800/40">@$1</span>'
                ),
                { async: false }
              ) as string
            );

            return (
              <div key={reply.id} className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5 space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs select-none">{reply.avatar || '👤'}</span>
                    <span className="font-semibold text-[11px] text-slate-200 truncate">
                      {reply.author}
                    </span>
                    <span className="text-[9px] text-slate-500 font-mono">
                      {new Date(reply.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(reply.id)}
                      title="Delete reply"
                      className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div
                  className="text-xs text-slate-300 font-sans leading-relaxed break-words prose prose-invert prose-xs max-w-none"
                  dangerouslySetInnerHTML={{ __html: replyRendered }}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
