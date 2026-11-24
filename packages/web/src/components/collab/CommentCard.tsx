import React, { useState } from 'react';
import type { Comment } from '@gsd-viz/shared';
import DOMPurify from 'dompurify';
import { marked } from 'marked';
import { CornerDownRight, Trash2, Clock } from 'lucide-react';
import { MentionInput } from './MentionInput.tsx';
import { useProjectStore } from '../../store/project-store.ts';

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

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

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
    const mentionBadgeClass = isWipeout
      ? 'inline-flex items-center text-black font-bold bg-neutral-200 px-1 py-0.2 border border-black font-mono-tech'
      : 'inline-flex items-center text-cyan-400 font-semibold bg-cyan-950/80 px-1 py-0.2 rounded border border-cyan-800/40';
    const textWithStyledMentions = comment.content.replace(
      /@([a-zA-Z0-9_-]+)/g,
      `<span class="${mentionBadgeClass}">@$1</span>`
    );
    const parsed = marked.parse(textWithStyledMentions, { async: false }) as string;
    return DOMPurify.sanitize(parsed);
  }, [comment.content, isWipeout]);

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
    <div
      className={`border p-3 space-y-2.5 transition-all text-left ${
        isWipeout
          ? 'bg-white border-2 border-black rounded-none shadow-sm text-black'
          : 'bg-slate-900/90 border-slate-800 rounded-xl'
      }`}
    >
      {/* Header: Author Avatar & Name, Date, Delete button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-6 h-6 flex items-center justify-center text-xs shrink-0 select-none ${
              isWipeout
                ? 'bg-neutral-100 border border-black rounded-none text-black'
                : 'rounded-full bg-slate-800 border border-slate-700'
            }`}
          >
            {comment.avatar || '👤'}
          </div>
          <span className={`font-semibold text-xs truncate ${isWipeout ? 'text-black font-condensed font-bold' : 'text-slate-200'}`}>
            {comment.author}
          </span>
          <span className={`text-[10px] font-mono flex items-center gap-1 shrink-0 ${isWipeout ? 'text-black font-bold font-mono-tech' : 'text-slate-500'}`}>
            <Clock className={`w-2.5 h-2.5 ${isWipeout ? 'text-[#ff001e]' : ''}`} />
            {formattedDate}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {onDelete && (
            <button
              type="button"
              onClick={() => onDelete(comment.id)}
              title="Delete comment"
              className={`p-1 rounded transition-colors ${
                isWipeout
                  ? 'text-neutral-700 hover:text-[#ff001e] hover:bg-neutral-100'
                  : 'text-slate-500 hover:text-rose-400 hover:bg-slate-800'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Rendered Markdown Body with DOMPurify sanitization */}
      <div
        className={`text-xs font-sans leading-relaxed break-words prose prose-xs max-w-none ${
          isWipeout ? 'text-black prose-p:text-black prose-p:my-1' : 'prose-invert text-slate-300'
        }`}
        dangerouslySetInnerHTML={{ __html: renderedContent }}
      />

      {/* Actions: Reply button & Collapse replies */}
      <div className={`flex items-center justify-between pt-1 border-t text-[11px] ${
        isWipeout ? 'border-neutral-200' : 'border-slate-800/60'
      }`}>
        <button
          type="button"
          onClick={() => setIsReplying((prev) => !prev)}
          className={`inline-flex items-center gap-1 transition-colors cursor-pointer ${
            isWipeout
              ? 'text-black hover:text-[#ff001e] font-bold font-mono-tech'
              : 'text-slate-400 hover:text-cyan-400'
          }`}
        >
          <CornerDownRight className="w-3 h-3" />
          <span>Reply</span>
        </button>

        {replies.length > 0 && (
          <button
            type="button"
            onClick={() => setShowReplies((prev) => !prev)}
            className={`text-[10px] font-mono transition-colors ${
              isWipeout
                ? 'text-black hover:text-[#ff001e] font-bold font-mono-tech'
                : 'text-cyan-400/80 hover:text-cyan-300'
            }`}
          >
            {showReplies ? `Hide ${replies.length} replies` : `Show ${replies.length} replies`}
          </button>
        )}
      </div>

      {/* Reply input box */}
      {isReplying && (
        <div className={`pl-3 border-l-2 pt-2 space-y-2 ${isWipeout ? 'border-black' : 'border-cyan-500/50'}`}>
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
              className={`px-2 py-0.5 text-[11px] transition-colors ${
                isWipeout ? 'text-black hover:bg-neutral-200 rounded-none' : 'text-slate-400 hover:text-white rounded'
              }`}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!replyText.trim() || isSubmitting}
              onClick={handlePostReply}
              className={`px-2.5 py-0.5 font-medium text-[11px] transition-colors disabled:opacity-40 ${
                isWipeout
                  ? 'bg-black text-white hover:bg-neutral-800 rounded-none font-bold'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white rounded'
              }`}
            >
              {isSubmitting ? 'Posting...' : 'Reply'}
            </button>
          </div>
        </div>
      )}

      {/* Nested Replies */}
      {showReplies && replies.length > 0 && (
        <div className={`pl-3 border-l-2 space-y-2 mt-2 ${isWipeout ? 'border-black' : 'border-slate-800'}`}>
          {replies.map((reply) => {
            const mentionClass = isWipeout
              ? 'inline-flex items-center text-black font-bold bg-neutral-200 px-1 py-0.2 border border-black font-mono-tech'
              : 'inline-flex items-center text-cyan-400 font-semibold bg-cyan-950/80 px-1 py-0.2 rounded border border-cyan-800/40';
            const replyRendered = DOMPurify.sanitize(
              marked.parse(
                reply.content.replace(
                  /@([a-zA-Z0-9_-]+)/g,
                  `<span class="${mentionClass}">@$1</span>`
                ),
                { async: false }
              ) as string
            );

            return (
              <div
                key={reply.id}
                className={`border p-2.5 space-y-1.5 ${
                  isWipeout
                    ? 'bg-neutral-50 border-neutral-300 rounded-none text-black'
                    : 'bg-slate-950/60 border-slate-800/80 rounded-lg'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="text-xs select-none">{reply.avatar || '👤'}</span>
                    <span className={`font-semibold text-[11px] truncate ${isWipeout ? 'text-black font-condensed font-bold' : 'text-slate-200'}`}>
                      {reply.author}
                    </span>
                    <span className={`text-[9px] font-mono ${isWipeout ? 'text-black font-bold font-mono-tech' : 'text-slate-500'}`}>
                      {new Date(reply.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {onDelete && (
                    <button
                      type="button"
                      onClick={() => onDelete(reply.id)}
                      title="Delete reply"
                      className={`p-1 rounded transition-colors ${
                        isWipeout ? 'text-neutral-700 hover:text-[#ff001e]' : 'text-slate-500 hover:text-rose-400'
                      }`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div
                  className={`text-xs font-sans leading-relaxed break-words prose prose-xs max-w-none ${
                    isWipeout ? 'text-black prose-p:text-black prose-p:my-1' : 'prose-invert text-slate-300'
                  }`}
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
