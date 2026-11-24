import React, { useState, useRef } from 'react';
import { AtSign } from 'lucide-react';
import { useProjectStore } from '../../store/project-store.ts';

export interface MentionInputProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit?: () => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  rows?: number;
}

export const TEAMMATE_SUGGESTIONS = [
  { username: 'alice', role: 'Frontend Lead', avatar: '👩‍💻' },
  { username: 'bob', role: 'Backend Engineer', avatar: '👨‍💻' },
  { username: 'charlie', role: 'Platform Architect', avatar: '🛠️' },
  { username: 'architect', role: 'System Architect', avatar: '📐' },
  { username: 'reviewer', role: 'Security Reviewer', avatar: '🛡️' },
];

export const MentionInput: React.FC<MentionInputProps> = ({
  value,
  onChange,
  onSubmit,
  placeholder = 'Add a comment or @mention a teammate... (Press Enter to post, Shift+Enter for newline)',
  disabled = false,
  className = '',
  rows = 3,
}) => {
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState<number>(-1);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeTheme = useProjectStore((s) => s.activeTheme);
  const isWipeout = activeTheme === 'wipeout';

  // Filter teammates based on mentionQuery
  const filteredTeammates = React.useMemo(() => {
    if (mentionQuery === null) return [];
    const query = mentionQuery.toLowerCase();
    return TEAMMATE_SUGGESTIONS.filter((m) =>
      m.username.toLowerCase().startsWith(query)
    );
  }, [mentionQuery]);

  // Detect @ mentions when text changes or cursor moves
  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const text = e.target.value;
    onChange(text);

    const cursorPos = e.target.selectionStart;
    const textBeforeCursor = text.slice(0, cursorPos);

    // Look for @word immediately preceding cursor
    const match = /(?:^|\s)@([a-zA-Z0-9_-]*)$/.exec(textBeforeCursor);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(match.index + (match[0].startsWith(' ') ? 1 : 0));
      setSelectedIndex(0);
    } else {
      setMentionQuery(null);
      setMentionIndex(-1);
    }
  };

  const insertMention = (username: string) => {
    if (!textareaRef.current || mentionIndex < 0) return;

    const cursorPos = textareaRef.current.selectionStart;
    const before = value.slice(0, mentionIndex);
    const after = value.slice(cursorPos);
    const updated = `${before}@${username} ${after}`;

    onChange(updated);
    setMentionQuery(null);
    setMentionIndex(-1);

    setTimeout(() => {
      if (textareaRef.current) {
        const nextPos = mentionIndex + username.length + 2; // @ + username + space
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(nextPos, nextPos);
      }
    }, 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && filteredTeammates.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredTeammates.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredTeammates.length) % filteredTeammates.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        const selected = filteredTeammates[selectedIndex];
        if (selected) {
          insertMention(selected.username);
        }
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setMentionQuery(null);
        return;
      }
    }

    // Submit on Enter without shift
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      onSubmit?.();
    }
  };

  return (
    <div className={`relative ${className}`}>
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleTextChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        rows={rows}
        className={`w-full border p-2.5 text-xs resize-none font-sans leading-relaxed transition-all focus:outline-none ${
          isWipeout
            ? 'bg-white border-2 border-black rounded-none text-black placeholder-neutral-500 focus:border-[#ff001e] focus:ring-1 focus:ring-[#ff001e]'
            : 'bg-slate-950/80 border-slate-800 rounded-lg text-slate-200 placeholder-slate-500 focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500'
        }`}
      />

      {/* Floating Mention Autocomplete Dropdown */}
      {mentionQuery !== null && filteredTeammates.length > 0 && (
        <div
          className={`absolute left-2 bottom-full mb-1 w-64 border shadow-xl overflow-hidden z-50 animate-in fade-in slide-in-from-bottom-2 duration-150 ${
            isWipeout
              ? 'bg-white border-2 border-black rounded-none text-black'
              : 'bg-slate-900 border-slate-700/80 rounded-lg'
          }`}
        >
          <div
            className={`px-2.5 py-1.5 border-b text-[10px] font-mono flex items-center gap-1 ${
              isWipeout
                ? 'bg-neutral-100 border-black text-black font-bold font-mono-tech'
                : 'bg-slate-950/60 border-slate-800 text-slate-400'
            }`}
          >
            <AtSign className={`w-3 h-3 ${isWipeout ? 'text-[#ff001e]' : 'text-cyan-400'}`} />
            <span>Mention teammate</span>
          </div>
          <div className={`max-h-48 overflow-y-auto divide-y ${isWipeout ? 'divide-neutral-200' : 'divide-slate-800/40'}`}>
            {filteredTeammates.map((teammate, i) => {
              const isSelected = i === selectedIndex;
              return (
                <button
                  key={teammate.username}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    insertMention(teammate.username);
                  }}
                  className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? isWipeout
                        ? 'bg-neutral-200 text-black font-bold'
                        : 'bg-cyan-950/70 text-cyan-200'
                      : isWipeout
                      ? 'text-black hover:bg-neutral-100'
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <span className="text-base leading-none select-none">{teammate.avatar}</span>
                  <div className="min-w-0 flex-1">
                    <span className={`font-semibold block font-mono ${isWipeout ? 'text-[#ff001e] font-mono-tech' : 'text-cyan-400'}`}>
                      @{teammate.username}
                    </span>
                    <span className={`text-[10px] block truncate ${isWipeout ? 'text-black font-medium' : 'text-slate-400'}`}>
                      {teammate.role}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
