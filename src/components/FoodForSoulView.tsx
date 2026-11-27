import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { VERSE_CATEGORIES, INITIAL_BIBLE_VERSES } from '../data/bibleVerses';
import { VerseCategory } from '../types';
import {
  Heart,
  Sparkles,
  Shuffle,
  Copy,
  Check,
  Star,
  Search,
  BookOpen,
  X,
} from 'lucide-react';

export const FoodForSoulView: React.FC = () => {
  const { favoriteVerseIds, toggleFavoriteVerse, showToast, activeThemeId } = useApp();
  const isLight = isLightTheme(activeThemeId);

  const [selectedCategory, setSelectedCategory] = useState<VerseCategory | 'ALL' | 'FAVORITES'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Spotlight random verse
  const [spotlightIndex, setSpotlightIndex] = useState<number>(0);

  const filteredVerses = INITIAL_BIBLE_VERSES.filter((v) => {
    if (selectedCategory === 'FAVORITES') {
      if (!favoriteVerseIds.includes(v.id)) return false;
    } else if (selectedCategory !== 'ALL' && v.category !== selectedCategory) {
      return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        v.text.toLowerCase().includes(q) ||
        v.ref.toLowerCase().includes(q) ||
        v.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const spotlightVerse = INITIAL_BIBLE_VERSES[spotlightIndex];

  const handleShuffle = () => {
    const nextIdx = Math.floor(Math.random() * INITIAL_BIBLE_VERSES.length);
    setSpotlightIndex(nextIdx);
    showToast('✨ Shuffled a fresh scripture!');
  };

  const handleCopy = (id: string, text: string, ref: string) => {
    navigator.clipboard.writeText(`"${text}" — ${ref}`);
    setCopiedId(id);
    showToast('Verse copied to clipboard!');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300 min-w-0 max-w-full overflow-hidden">
      {/* Spotlight Inspirational Card */}
      <div className="p-5 sm:p-10 rounded-3xl bg-gradient-to-br from-zinc-900 via-zinc-950 to-zinc-900 border border-amber-500/40 text-center shadow-2xl relative overflow-hidden max-w-full">
        <div className="absolute top-0 right-0 w-80 h-80 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-2xl mx-auto space-y-5 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center text-2xl mx-auto shadow-lg">
            <Heart className="w-7 h-7 fill-amber-400/20 stroke-amber-400" />
          </div>

          <div className="inline-block px-3 py-1 rounded-full bg-zinc-950 border border-amber-500/30 text-amber-400 font-mono text-xs font-bold uppercase tracking-wider">
            {spotlightVerse.category}
          </div>

          <blockquote className={`text-xl sm:text-2xl font-serif italic leading-relaxed ${
            isLight ? 'text-[#b45309]' : 'text-white'
          }`}>
            "{spotlightVerse.text}"
          </blockquote>

          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 max-w-full">
            <span className="font-mono font-bold text-amber-400 text-sm bg-zinc-950 px-4 py-1.5 rounded-xl border border-zinc-800">
              {spotlightVerse.ref}
            </span>

            <button
              onClick={() => toggleFavoriteVerse(spotlightVerse.id)}
              className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-amber-400 hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Save to favorites"
            >
              <Star
                className={`w-4 h-4 ${
                  favoriteVerseIds.includes(spotlightVerse.id)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-zinc-400'
                }`}
              />
            </button>

            <button
              onClick={() => handleCopy(spotlightVerse.id, spotlightVerse.text, spotlightVerse.ref)}
              className="p-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Copy verse"
            >
              {copiedId === spotlightVerse.id ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
            </button>
          </div>

          <button
            onClick={handleShuffle}
            className={`mt-2 px-6 py-3 rounded-xl text-black font-extrabold font-mono text-xs transition-all inline-flex items-center space-x-2 shadow-lg shadow-amber-500/20 cursor-pointer ${
              isLight
                ? 'bg-amber-500 hover:bg-amber-600'
                : 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400'
            }`}
          >
            <Shuffle className="w-4 h-4" />
            <span>SHUFFLE DAILY SCRIPTURE ✨</span>
          </button>
        </div>
      </div>

      {/* Compact Category Dropdown & Search Toolbar */}
      <div
        className={`p-3 sm:p-4 rounded-2xl border shadow-lg overflow-hidden max-w-full min-w-0 ${
          isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 min-w-0">
          <div className="flex items-center space-x-2 min-w-0">
            <BookOpen className="w-4 h-4 text-amber-500 shrink-0" />
            <h3 className={`font-bold text-sm truncate ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
              Spiritual Nourishment Library
            </h3>
            <span className={`text-xs font-mono tabular-nums shrink-0 ${isLight ? 'text-[#5a5247]' : 'text-zinc-400'}`}>
              &middot; {filteredVerses.length} verses
            </span>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
            <div className="relative flex-1 sm:w-48 sm:flex-none min-w-[150px]">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search verses..."
                className={`w-full pl-8 pr-7 py-2 rounded-xl border text-xs font-mono focus:outline-none focus:border-amber-500 ${
                  isLight
                    ? 'bg-white border-[#ded7c8] text-[#28231d] placeholder:text-zinc-400'
                    : 'bg-zinc-950 border-zinc-800 text-white placeholder:text-zinc-500'
                }`}
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear verse search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-zinc-400 hover:text-amber-500 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter verses by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as VerseCategory | 'ALL' | 'FAVORITES')}
              className={`flex-1 sm:flex-none sm:w-52 px-2.5 py-2 rounded-xl border text-xs font-mono font-bold focus:outline-none focus:border-amber-500 cursor-pointer ${
                selectedCategory !== 'ALL' && selectedCategory !== 'FAVORITES'
                  ? 'border-amber-500/60 text-amber-500 ' + (isLight ? 'bg-amber-50' : 'bg-amber-500/10')
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-[#28231d]'
                  : 'bg-zinc-950 border-zinc-800 text-white'
              }`}
            >
              <option value="ALL">All Categories ({INITIAL_BIBLE_VERSES.length})</option>
              {selectedCategory === 'FAVORITES' && (
                <option value="FAVORITES">Saved Verses ({favoriteVerseIds.length})</option>
              )}
              {VERSE_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setSelectedCategory((prev) => (prev === 'FAVORITES' ? 'ALL' : 'FAVORITES'))
              }
              className={`px-3 py-2 rounded-xl border text-xs font-mono font-bold transition-all inline-flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                selectedCategory === 'FAVORITES'
                  ? 'bg-amber-500 text-black border-amber-400 shadow-sm'
                  : isLight
                  ? 'bg-white border-[#ded7c8] text-[#28231d] hover:border-amber-500'
                  : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-white'
              }`}
            >
              <Star className={`w-3.5 h-3.5 ${selectedCategory === 'FAVORITES' ? 'fill-black' : 'text-amber-400 fill-amber-400'}`} />
              <span>Saved ({favoriteVerseIds.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Verses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 min-w-0 max-w-full">
        {filteredVerses.map((v) => {
          const isFav = favoriteVerseIds.includes(v.id);

          return (
            <div
              key={v.id}
              className="p-5 rounded-2xl bg-zinc-900/80 border border-zinc-800 hover:border-zinc-700 transition-all flex flex-col justify-between space-y-4 shadow-lg group min-w-0 max-w-full overflow-hidden"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-zinc-950 text-amber-400 border border-zinc-800 font-bold uppercase">
                    {v.category}
                  </span>

                  <button
                    onClick={() => toggleFavoriteVerse(v.id)}
                    className="p-1.5 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-amber-400 transition-colors cursor-pointer"
                    title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                  >
                    <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </button>
                </div>

                <p className={`text-sm font-serif italic leading-relaxed ${
                  isLight ? 'text-[#b45309]' : 'text-zinc-200'
                }`}>
                  "{v.text}"
                </p>
              </div>

              <div className="pt-3 border-t border-zinc-800/80 flex items-center justify-between">
                <span className="font-mono font-bold text-xs text-amber-400">{v.ref}</span>

                <button
                  onClick={() => handleCopy(v.id, v.text, v.ref)}
                  className="p-1.5 rounded-lg bg-zinc-950 border border-zinc-800 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer text-xs flex items-center space-x-1"
                  title="Copy verse"
                >
                  {copiedId === v.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span className="text-[10px] font-mono">COPY</span>
                </button>
              </div>
            </div>
          );
        })}

        {filteredVerses.length === 0 && (
          <div className="col-span-full py-12 text-center p-8 rounded-2xl bg-zinc-900 border border-zinc-800 text-zinc-500 font-mono text-sm">
            No verses found matching your current category or search criteria.
          </div>
        )}
      </div>
    </div>
  );
};
