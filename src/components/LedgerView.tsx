import React, { useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { LedgerEntry } from '../types';
import {
  BarChart3,
  Check,
  Edit3,
  Plus,
  Search,
  Star,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';
import { getLocalDateString } from './DateRangeFilter';
import { TagSelector } from './TagSelector';
import { getTagBadgeClasses, hasTag, normalizeTags } from '../utils/studyTags';

export const LedgerView: React.FC = () => {
  const {
    ledgerEntries,
    studyLogs,
    addLedgerEntry,
    updateLedgerEntry,
    deleteLedgerEntry,
    toggleStarLedger,
    setView,
    showToast,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArea, setSelectedArea] = useState<'ALL' | 'PSAD' | 'HPGE' | 'MSTE'>('ALL');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showOnlyStarred, setShowOnlyStarred] = useState(false);

  // Add / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);

  // Inline quick tag editor per card
  const [inlineTagEditId, setInlineTagEditId] = useState<string | null>(null);
  const [inlineTagsDraft, setInlineTagsDraft] = useState<string[]>([]);

  useModalDismiss(isModalOpen, () => {
    setIsModalOpen(false);
    setEditingEntryId(null);
  });

  // Form states
  const [area, setArea] = useState<'PSAD' | 'HPGE' | 'MSTE'>('PSAD');
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [solution, setSolution] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  // Collect all tags across Ledger entries and Study Logs for quick suggestions
  const suggestedTags = useMemo(() => {
    const all: string[] = [];
    ledgerEntries.forEach((e) => {
      if (!e.isDeleted && Array.isArray(e.tags)) {
        all.push(...e.tags);
      }
    });
    studyLogs.forEach((l) => {
      if (!l.isDeleted && Array.isArray(l.tags)) {
        all.push(...l.tags);
      }
    });
    return normalizeTags(all);
  }, [ledgerEntries, studyLogs]);

  // Tag counts specifically present on active Ledger entries
  const ledgerTagCounts = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    ledgerEntries.forEach((entry) => {
      if (entry.isDeleted || !Array.isArray(entry.tags)) return;
      const uniqueEntryTags = normalizeTags(entry.tags);
      uniqueEntryTags.forEach((tag) => {
        const key = tag.toLowerCase();
        const existing = counts.get(key);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(key, { label: tag, count: 1 });
        }
      });
    });
    return Array.from(counts.values()).sort(
      (a, b) => b.count - a.count || a.label.localeCompare(b.label)
    );
  }, [ledgerEntries]);

  const filteredItems = useMemo(() => {
    return ledgerEntries.filter((item) => {
      if (item.isDeleted) return false;
      if (selectedArea !== 'ALL' && item.area !== selectedArea) return false;
      if (showOnlyStarred && !item.starred) return false;
      if (selectedTag && !hasTag(item.tags, selectedTag)) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTags = Array.isArray(item.tags)
          ? item.tags.some((t) => t.toLowerCase().includes(q))
          : false;
        return (
          item.topic.toLowerCase().includes(q) ||
          item.difficulty.toLowerCase().includes(q) ||
          item.solution.toLowerCase().includes(q) ||
          matchesTags
        );
      }
      return true;
    });
  }, [ledgerEntries, selectedArea, showOnlyStarred, selectedTag, searchQuery]);

  const openCreateModal = () => {
    setEditingEntryId(null);
    setArea('PSAD');
    setTopic('');
    setDifficulty('');
    setSolution('');
    setTags(selectedTag ? [selectedTag] : []);
    setIsModalOpen(true);
  };

  const openEditModal = (entry: LedgerEntry) => {
    setEditingEntryId(entry.id);
    setArea(entry.area);
    setTopic(entry.topic);
    setDifficulty(entry.difficulty);
    setSolution(entry.solution || '');
    setTags(normalizeTags(entry.tags));
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim() || !difficulty.trim()) {
      showToast('Please enter a topic and mistake/difficulty description.');
      return;
    }

    const cleanedTags = normalizeTags(tags);

    if (editingEntryId) {
      updateLedgerEntry(editingEntryId, {
        area,
        topic: topic.trim(),
        difficulty: difficulty.trim(),
        solution: solution.trim(),
        tags: cleanedTags,
      });
    } else {
      const todayStr = getLocalDateString();
      addLedgerEntry({
        area,
        topic: topic.trim(),
        difficulty: difficulty.trim(),
        solution: solution.trim(),
        date: todayStr,
        starred: false,
        ...(cleanedTags.length > 0 ? { tags: cleanedTags } : {}),
      });
    }

    setTopic('');
    setDifficulty('');
    setSolution('');
    setTags([]);
    setEditingEntryId(null);
    setIsModalOpen(false);
  };

  const handleStartInlineTagEdit = (entry: LedgerEntry) => {
    if (inlineTagEditId === entry.id) {
      setInlineTagEditId(null);
      return;
    }
    setInlineTagEditId(entry.id);
    setInlineTagsDraft(normalizeTags(entry.tags));
  };

  const handleSaveInlineTags = (entryId: string) => {
    const cleaned = normalizeTags(inlineTagsDraft);
    updateLedgerEntry(entryId, { tags: cleaned });
    setInlineTagEditId(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header Banner */}
      <div className="p-5 sm:p-8 rounded-3xl bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 shadow-2xl relative overflow-hidden flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Problem Ledger
          </h1>
          <p className="text-xs font-mono text-zinc-400">
            Tag sessions &amp; mistake notes (e.g. Hydraulics, Steel Design, Review) for targeted filtering and Dashboard tracking.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setView('dashboard')}
            className="px-4 py-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 font-bold font-mono text-xs transition-all flex items-center space-x-2 cursor-pointer whitespace-nowrap"
          >
            <BarChart3 className="w-4 h-4 text-amber-400 shrink-0" />
            <span>TRACK TAGS IN DASHBOARD</span>
          </button>

          <button
            onClick={openCreateModal}
            className="px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold font-mono text-xs transition-all flex items-center space-x-2 shadow-lg shadow-amber-500/20 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>LOG NEW PROBLEM</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Controls */}
      <div className="p-4 sm:p-5 rounded-2xl bg-zinc-900 border border-zinc-800 space-y-3.5 shadow-lg min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-0 max-w-md w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search problems, formulas, topics, or #tags..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white placeholder-zinc-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Filter Buttons */}
          <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
            {(['ALL', 'PSAD', 'HPGE', 'MSTE'] as const).map((cluster) => (
              <button
                key={cluster}
                onClick={() => setSelectedArea(cluster)}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all cursor-pointer ${
                  selectedArea === cluster
                    ? 'bg-amber-500 text-black shadow'
                    : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800'
                }`}
              >
                {cluster}
              </button>
            ))}

            <button
              onClick={() => setShowOnlyStarred(!showOnlyStarred)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center space-x-1 cursor-pointer ${
                showOnlyStarred
                  ? 'bg-amber-500 text-black shadow'
                  : 'bg-zinc-950 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              <Star className="w-3.5 h-3.5 fill-current" />
              <span>Starred</span>
            </button>
          </div>
        </div>

        {/* Tag Filter Pills */}
        <div className="pt-3 border-t border-zinc-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="inline-flex items-center space-x-1 text-[10px] font-mono font-bold text-zinc-500 uppercase mr-1">
              <Tag className="w-3 h-3 text-amber-400" />
              <span>Filter by Tag:</span>
            </span>

            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer border ${
                selectedTag === null
                  ? 'bg-amber-500 text-black border-amber-500 shadow-sm'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              All Tags ({ledgerEntries.filter((e) => !e.isDeleted).length})
            </button>

            {ledgerTagCounts.map(({ label, count }) => {
              const active = selectedTag?.toLowerCase() === label.toLowerCase();
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSelectedTag(active ? null : label)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer border flex items-center space-x-1.5 ${
                    active
                      ? 'bg-amber-500 text-black border-amber-500 shadow-sm'
                      : getTagBadgeClasses(label, false)
                  }`}
                >
                  <span>#{label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded text-[10px] ${
                      active ? 'bg-black/20 text-black' : 'bg-black/30 text-current'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {ledgerTagCounts.length === 0 && (
              <span className="text-[11px] font-mono text-zinc-500 italic">
                No tags yet — click the Tag icon on any card or log a tagged entry!
              </span>
            )}
          </div>

          <span className="text-[11px] font-mono text-zinc-500 shrink-0">
            Showing {filteredItems.length} of {ledgerEntries.filter((e) => !e.isDeleted).length}
          </span>
        </div>
      </div>

      {/* Ledger Items Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredItems.map((item) => {
          const itemTags = normalizeTags(item.tags);
          const isEditingInlineTags = inlineTagEditId === item.id;

          return (
            <div
              key={item.id}
              className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 hover:border-zinc-700 transition-all space-y-3 shadow-lg flex flex-col justify-between min-w-0 overflow-hidden"
            >
              <div className="space-y-2.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                      item.area === 'PSAD'
                        ? 'bg-orange-500/20 text-orange-400'
                        : item.area === 'HPGE'
                        ? 'bg-amber-500/20 text-amber-400'
                        : 'bg-yellow-500/20 text-yellow-400'
                    }`}
                  >
                    {item.area}
                  </span>

                  <div className="flex items-center space-x-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleStartInlineTagEdit(item)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        isEditingInlineTags
                          ? 'bg-amber-500/20 text-amber-400'
                          : 'hover:bg-zinc-800 text-zinc-400 hover:text-amber-400'
                      }`}
                      title="Edit session tags"
                    >
                      <Tag className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                      title="Edit entry & tags"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleStarLedger(item.id)}
                      className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                      title="Toggle Star"
                    >
                      <Star className={`w-4 h-4 ${item.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteLedgerEntry(item.id)}
                      className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-500 hover:text-rose-400 transition-colors cursor-pointer"
                      title="Delete item"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-base text-white break-words">{item.topic}</h3>

                {/* Session Tag Chips */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {itemTags.map((tag) => {
                    const isFiltered = selectedTag?.toLowerCase() === tag.toLowerCase();
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(isFiltered ? null : tag)}
                        className={`px-2 py-0.5 rounded-lg border text-[10px] font-mono font-bold transition-all cursor-pointer ${
                          isFiltered
                            ? 'bg-amber-500 text-black border-amber-500'
                            : getTagBadgeClasses(tag, false)
                        }`}
                        title={isFiltered ? 'Clear tag filter' : `Filter ledger by #${tag}`}
                      >
                        #{tag}
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => handleStartInlineTagEdit(item)}
                    className="px-2 py-0.5 rounded-lg border border-dashed border-zinc-700 hover:border-amber-500/60 text-[10px] font-mono text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                  >
                    {itemTags.length > 0 ? '+ Edit Tags' : '+ Add Tag'}
                  </button>
                </div>

                {/* Inline Tag Editor */}
                {isEditingInlineTags && (
                  <div className="p-3 rounded-xl bg-zinc-950 border border-amber-500/40 space-y-2.5">
                    <TagSelector
                      tags={inlineTagsDraft}
                      onChange={setInlineTagsDraft}
                      suggestedTags={suggestedTags}
                      label="EDIT ENTRY TAGS"
                      compact
                    />
                    <div className="flex items-center justify-end space-x-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setInlineTagEditId(null)}
                        className="px-2.5 py-1 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-zinc-400 text-[11px] font-mono cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveInlineTags(item.id)}
                        className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-extrabold text-[11px] font-mono flex items-center space-x-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        <span>Save Tags</span>
                      </button>
                    </div>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 space-y-1">
                  <span className="text-[10px] font-mono text-amber-400 uppercase font-bold block">
                    Mistake / Difficulty Encountered:
                  </span>
                  <p className="whitespace-pre-wrap break-words">{item.difficulty}</p>
                </div>

                {item.solution && (
                  <div className="p-3 rounded-xl bg-amber-500/5 border border-amber-500/20 text-xs text-zinc-200 space-y-1">
                    <span className="text-[10px] font-mono text-emerald-400 uppercase font-bold block">
                      Key Concept / Correct Takeaway:
                    </span>
                    <p className="whitespace-pre-wrap break-words">{item.solution}</p>
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-zinc-800 text-[10px] font-mono text-zinc-500 flex flex-wrap justify-between gap-2">
                <span>Date: {item.date}</span>
                <span>Ref: #{item.id.slice(-4)}</span>
              </div>
            </div>
          );
        })}

        {filteredItems.length === 0 && (
          <div className="col-span-full py-12 text-center p-8 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500 font-mono text-sm space-y-2">
            <p>
              {selectedTag
                ? `No ledger entries found with tag #${selectedTag}.`
                : 'No ledger entries found. Tap "Log New Problem" to record tricky questions or formulas!'}
            </p>
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer"
              >
                Clear #{selectedTag} Filter
              </button>
            )}
          </div>
        )}
      </div>

      {/* Add / Edit Ledger Modal */}
      {isModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setIsModalOpen(false);
              setEditingEntryId(null);
            }
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto"
        >
          <SwipeableModalCard
            onClose={() => {
              setIsModalOpen(false);
              setEditingEntryId(null);
            }}
            className="w-full max-w-xl landscape:max-w-4xl md:max-w-3xl bg-zinc-950 border border-zinc-800 rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 duration-200 max-h-[96vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
              <div>
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {editingEntryId ? 'Edit Problem & Tags in Ledger' : 'Record Problem in Ledger'}
                </h3>
                <p className="text-[10px] font-mono text-zinc-400">
                  Mistake analysis &amp; session tags &bull; Syncs with Dashboard analytics
                </p>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingEntryId(null);
                }}
                className="p-1.5 sm:p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-900 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 landscape:space-y-2.5 text-xs font-mono">
              <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
                {/* Left Column: Subject, Topic, Tags & Mistake */}
                <div className="space-y-3 landscape:space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-zinc-400 mb-1 font-bold">CELE SUBJECT</label>
                      <select
                        value={area}
                        onChange={(e) => setArea(e.target.value as 'PSAD' | 'HPGE' | 'MSTE')}
                        className="w-full p-2.5 sm:p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-amber-400 font-bold focus:outline-none focus:border-amber-500"
                      >
                        <option value="PSAD">PSAD (Structures)</option>
                        <option value="HPGE">HPGE (Hydraulics/Geo)</option>
                        <option value="MSTE">MSTE (Math/Surveying)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-zinc-400 mb-1 font-bold">TOPIC / TITLE</label>
                      <input
                        type="text"
                        required
                        value={topic}
                        onChange={(e) => setTopic(e.target.value)}
                        placeholder="e.g. NSCP Two-Way Slab"
                        className="w-full p-2.5 sm:p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-white focus:outline-none focus:border-amber-500"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-zinc-400 mb-1 font-bold">MISTAKE OR CONFUSING CONCEPT</label>
                    <textarea
                      rows={3}
                      required
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value)}
                      placeholder="What was given? What trap caused the wrong answer?"
                      className="w-full p-2.5 sm:p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-white focus:outline-none focus:border-amber-500 resize-none landscape:rows-3"
                    />
                  </div>
                </div>

                {/* Right Column: Solution, Tags & Save */}
                <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
                  <div className="space-y-3">
                    <div>
                      <label className="block text-zinc-400 mb-1 font-bold">CORRECT FORMULA & GOLDEN TAKEAWAY</label>
                      <textarea
                        rows={3}
                        value={solution}
                        onChange={(e) => setSolution(e.target.value)}
                        placeholder="The correct solution steps, formulas, or code clause to remember."
                        className="w-full p-2.5 sm:p-3 rounded-xl bg-zinc-900 border border-zinc-800 text-white focus:outline-none focus:border-amber-500 resize-none"
                      />
                    </div>

                    <div className="p-3 rounded-2xl bg-zinc-900/60 border border-zinc-800">
                      <TagSelector
                        tags={tags}
                        onChange={setTags}
                        suggestedTags={suggestedTags}
                        label="SESSION TAGS"
                        compact
                      />
                    </div>
                  </div>

                  <div className="pt-1 flex justify-end space-x-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setIsModalOpen(false);
                        setEditingEntryId(null);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-zinc-300 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-black font-extrabold cursor-pointer transition-all shadow-md shadow-amber-500/20"
                    >
                      {editingEntryId ? 'UPDATE LEDGER ENTRY' : 'SAVE TO LEDGER'}
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </SwipeableModalCard>
        </div>
      )}
    </div>
  );
};
