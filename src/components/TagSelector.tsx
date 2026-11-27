import React, { useMemo, useState } from 'react';
import { Plus, Tag, X } from 'lucide-react';
import {
  PRESET_STUDY_TAGS,
  getTagBadgeClasses,
  hasTag,
  normalizeTags,
  parseTagInput,
} from '../utils/studyTags';

interface TagSelectorProps {
  tags: string[];
  onChange: (nextTags: string[]) => void;
  suggestedTags?: string[];
  isLight?: boolean;
  label?: string;
  compact?: boolean;
}

export const TagSelector: React.FC<TagSelectorProps> = ({
  tags,
  onChange,
  suggestedTags = [],
  isLight = false,
  label = 'SESSION TAGS',
  compact = false,
}) => {
  const [draft, setDraft] = useState('');

  const availableSuggestions = useMemo(() => {
    const merged = normalizeTags([...PRESET_STUDY_TAGS, ...suggestedTags]);
    return merged;
  }, [suggestedTags]);

  const handleToggleTag = (tag: string) => {
    if (hasTag(tags, tag)) {
      onChange(tags.filter((t) => t.toLowerCase() !== tag.toLowerCase()));
    } else {
      onChange(normalizeTags([...tags, tag]));
    }
  };

  const handleAddDraft = () => {
    const parsed = parseTagInput(draft);
    if (parsed.length === 0) return;
    onChange(normalizeTags([...tags, ...parsed]));
    setDraft('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      e.stopPropagation();
      handleAddDraft();
    }
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-2.5'}>
      <div className="flex items-center justify-between gap-2">
        <label
          className={`flex items-center space-x-1.5 text-[11px] font-mono font-bold ${
            isLight ? 'text-zinc-600' : 'text-zinc-400'
          }`}
        >
          <Tag className="w-3.5 h-3.5 text-amber-500" />
          <span>{label}</span>
        </label>
        {tags.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className={`text-[10px] font-mono cursor-pointer transition-colors ${
              isLight
                ? 'text-zinc-500 hover:text-rose-600'
                : 'text-zinc-500 hover:text-rose-400'
            }`}
          >
            Clear ({tags.length})
          </button>
        )}
      </div>

      {/* Selected Tags Display */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className={`inline-flex items-center space-x-1 px-2 py-0.5 rounded-lg border text-[11px] font-mono font-bold ${getTagBadgeClasses(
                tag,
                isLight
              )}`}
            >
              <span>#{tag}</span>
              <button
                type="button"
                onClick={() => handleToggleTag(tag)}
                className="opacity-75 hover:opacity-100 cursor-pointer"
                aria-label={`Remove tag ${tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Custom Tag Input */}
      <div className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Add tag (e.g. Hydraulics, Steel Design, Review)..."
          className={`flex-1 min-w-0 px-2.5 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 ${
            isLight
              ? 'bg-zinc-50 border-zinc-300 text-zinc-900 placeholder:text-zinc-400'
              : 'bg-zinc-900 border-zinc-800 text-white placeholder:text-zinc-500'
          }`}
        />
        <button
          type="button"
          onClick={handleAddDraft}
          disabled={!draft.trim()}
          className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-1 transition-all shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
            isLight
              ? 'bg-amber-100 hover:bg-amber-200 text-amber-800 border border-amber-300'
              : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>

      {/* Quick Preset & Existing Tag Suggestions */}
      <div className="flex flex-wrap gap-1.5">
        {availableSuggestions.map((tag) => {
          const active = hasTag(tags, tag);
          return (
            <button
              key={tag}
              type="button"
              onClick={() => handleToggleTag(tag)}
              className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-amber-500 text-black border-amber-500 shadow-sm'
                  : isLight
                  ? 'bg-zinc-100 border-zinc-200 text-zinc-600 hover:border-amber-400 hover:text-zinc-900'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200'
              }`}
            >
              {active ? `✓ ${tag}` : `+ ${tag}`}
            </button>
          );
        })}
      </div>
    </div>
  );
};
