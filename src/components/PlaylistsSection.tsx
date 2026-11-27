import React, { useState, useEffect, useMemo } from 'react';
import {
  Music,
  Plus,
  Play,
  Pause,
  ExternalLink,
  Trash2,
  Sparkles,
  Volume2,
  ListMusic,
  Radio,
  Check,
  X,
  AlertCircle,
  HelpCircle,
  Disc,
  CassetteTape,
  Search,
  Shuffle,
  Repeat,
  Repeat1,
  Eye,
  EyeOff,
  Loader2,
  Youtube,
} from 'lucide-react';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { useApp } from '../context/AppContext';
import { VinylPlayer } from './VinylPlayer';
import { CassettePlayer } from './CassettePlayer';
import { SwipeableModalCard } from './SwipeableModalCard';

export interface StudyPlaylist {
  id: string;
  title: string;
  description: string;
  platform: 'youtube' | 'custom';
  url: string;
  embedUrl: string;
  category: string;
  isCustom?: boolean;
}

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

export const CURATED_CATALOG: StudyPlaylist[] = [
  {
    id: 'beethoven-moonlight',
    title: 'Beethoven — Moonlight Sonata & Masterpieces',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=4Tr0otuiQuU',
    embedUrl: 'https://www.youtube.com/embed/4Tr0otuiQuU?autoplay=1&enablejsapi=1',
    category: 'Classical',
  },
  {
    id: 'chopin-nocturnes',
    title: 'Chopin Nocturnes for High Mathematics',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=wygy721nzRc',
    embedUrl: 'https://www.youtube.com/embed/wygy721nzRc?autoplay=1&enablejsapi=1',
    category: 'Classical',
  },
  {
    id: 'synthwave-night-shift',
    title: 'Synthwave / Chillwave Night Shift',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=4xDzrJKXOOY',
    embedUrl: 'https://www.youtube.com/embed/4xDzrJKXOOY?autoplay=1&enablejsapi=1',
    category: 'Synthwave',
  },
  {
    id: 'coffee-rain-jazz',
    title: 'Rainy Cafe Cozy Jazz Beats',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=2OEL4P1Rz04',
    embedUrl: 'https://www.youtube.com/embed/2OEL4P1Rz04?autoplay=1&enablejsapi=1',
    category: 'Jazz & Cafe',
  },
  {
    id: 'ghibli-piano',
    title: 'Studio Ghibli Peaceful Piano Collection',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=q6O92zP_z_0',
    embedUrl: 'https://www.youtube.com/embed/q6O92zP_z_0?autoplay=1&enablejsapi=1',
    category: 'Piano',
  },
  {
    id: 'binaural-alpha-deep',
    title: 'Binaural Alpha Waves (10.5 Hz) Study State',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=WPni755-Krg',
    embedUrl: 'https://www.youtube.com/embed/WPni755-Krg?autoplay=1&enablejsapi=1',
    category: 'Brainwaves',
  },
  {
    id: 'mozart-concentration',
    title: 'Mozart Effect — Symphony for Focus & Memory',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=Rb0UmrCXxVA',
    embedUrl: 'https://www.youtube.com/embed/Rb0UmrCXxVA?autoplay=1&enablejsapi=1',
    category: 'Classical',
  },
  {
    id: 'hans-zimmer-epic',
    title: 'Interstellar & Cinematic Focus Suite',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=UDVtMYqUAyw',
    embedUrl: 'https://www.youtube.com/embed/UDVtMYqUAyw?autoplay=1&enablejsapi=1',
    category: 'Cinematic',
  },
  {
    id: 'tokyo-night-chill',
    title: 'Tokyo Midnight Rain Instrumental Chill',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=lTRiuFIWV54',
    embedUrl: 'https://www.youtube.com/embed/lTRiuFIWV54?autoplay=1&enablejsapi=1',
    category: 'Instrumental',
  },
  {
    id: 'structural-steel-focus',
    title: 'Civil Engineering Problem-Solving Beats',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=5qap5aO4i9A',
    embedUrl: 'https://www.youtube.com/embed/5qap5aO4i9A?autoplay=1&enablejsapi=1',
    category: 'Study Beats',
  },
  {
    id: 'vivaldi-seasons',
    title: 'Vivaldi: Four Seasons Concerto for Focus',
    description: '',
    platform: 'youtube',
    url: 'https://www.youtube.com/watch?v=GRxofEmo3HA',
    embedUrl: 'https://www.youtube.com/embed/GRxofEmo3HA?autoplay=1&enablejsapi=1',
    category: 'Classical',
  },
];

const DEFAULT_PLAYLISTS: StudyPlaylist[] = CURATED_CATALOG.slice(0, 5);

const LOCAL_STORAGE_KEY = 'cele_study_playlists_v2';
const PLAYER_MODE_KEY = 'cele_player_mode_v1';

export function parsePlaylistUrl(rawUrl: string): { embedUrl: string; platform: 'youtube' | 'custom' } {
  const url = rawUrl.trim();

  // YouTube Link
  if (url.includes('youtube.com') || url.includes('youtu.be')) {
    if (url.includes('/embed/')) {
      if (url.includes('autoplay=')) {
        return { embedUrl: url, platform: 'youtube' };
      }
      const sep = url.includes('?') ? '&' : '?';
      return { embedUrl: `${url}${sep}autoplay=1&enablejsapi=1`, platform: 'youtube' };
    }
    const listMatch = url.match(/[?&]list=([a-zA-Z0-9_-]+)/);
    if (listMatch) {
      return {
        embedUrl: `https://www.youtube.com/embed/videoseries?list=${listMatch[1]}&autoplay=1&enablejsapi=1`,
        platform: 'youtube',
      };
    }
    const vMatch = url.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    if (vMatch) {
      return {
        embedUrl: `https://www.youtube.com/embed/${vMatch[1]}?autoplay=1&enablejsapi=1`,
        platform: 'youtube',
      };
    }
    const shortMatch = url.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) {
      return {
        embedUrl: `https://www.youtube.com/embed/${shortMatch[1]}?autoplay=1&enablejsapi=1`,
        platform: 'youtube',
      };
    }
    return { embedUrl: url, platform: 'youtube' };
  }

  return { embedUrl: url, platform: 'custom' };
}

interface PlaylistsSectionProps {
  isLight?: boolean;
}

export const PlaylistsSection: React.FC<PlaylistsSectionProps> = ({ isLight = false }) => {
  const [playlists, setPlaylists] = useState<StudyPlaylist[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Strictly filter out any Spotify playlists and Lofi Girl
          const cleaned = parsed.filter(
            (p) =>
              p.id !== 'lofi-girl' &&
              (p as any).platform !== 'spotify' &&
              !p.url?.includes('spotify.com') &&
              !p.title?.toLowerCase().includes('lofi girl')
          );
          if (cleaned.length > 0) return cleaned;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_PLAYLISTS;
  });

  const [activePlaylistId, setActivePlaylistId] = useState<string>(() => {
    return playlists[0]?.id || 'beethoven-moonlight';
  });

  // Player Visual Mode: Vinyl vs Cassette
  const [playerMode, setPlayerMode] = useState<'vinyl' | 'cassette'>(() => {
    try {
      const saved = localStorage.getItem(PLAYER_MODE_KEY);
      if (saved === 'vinyl' || saved === 'cassette') return saved;
    } catch {
      // ignore
    }
    return 'vinyl';
  });

  const {
    activeRadioStream,
    isRadioPlaying,
    playRadioStream,
    pauseRadioStream,
    resumeRadioStream,
    showRadioVideoPeek,
    setShowRadioVideoPeek,
    showToast,
  } = useApp();

  const [isShuffle, setIsShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<'off' | 'all' | 'one'>('off');

  // Search in existing playlist
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Add Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [modalTab, setModalTab] = useState<'youtube-search' | 'link'>('youtube-search');

  // Direct YouTube Search State
  const [ytSearchTerm, setYtSearchTerm] = useState('');
  const [ytSearchResults, setYtSearchResults] = useState<YouTubeSearchResult[]>([]);
  const [isYtSearching, setIsYtSearching] = useState(false);
  const [ytSearchError, setYtSearchError] = useState('');

  // Manual Link Form State
  const [formTitle, setFormTitle] = useState('');
  const [formUrl, setFormUrl] = useState('');
  const [formCategory, setFormCategory] = useState('Classical');
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState(false);

  useModalDismiss(isAddModalOpen, () => setIsAddModalOpen(false));

  // Save custom playlists to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(playlists));
    } catch {
      // ignore
    }
  }, [playlists]);

  // Save player mode preference
  useEffect(() => {
    try {
      localStorage.setItem(PLAYER_MODE_KEY, playerMode);
    } catch {
      // ignore
    }
  }, [playerMode]);

  const activePlaylist = playlists.find((p) => p.id === activePlaylistId) || playlists[0];
  const currentIndex = playlists.findIndex((p) => p.id === activePlaylistId);

  // Is music currently playing on this player?
  const isPlaybackActive =
    isRadioPlaying &&
    (activeRadioStream?.id === activePlaylist.id || activeRadioStream?.source === 'playlist');

  const handlePlayTrack = (track: StudyPlaylist) => {
    setActivePlaylistId(track.id);
    playRadioStream({
      id: track.id,
      title: track.title,
      embedUrl: track.embedUrl,
      source: 'playlist',
      category: track.category,
    });
  };

  const handleTogglePlay = () => {
    if (isPlaybackActive) {
      pauseRadioStream();
    } else {
      if (activeRadioStream && activeRadioStream.id === activePlaylist.id) {
        resumeRadioStream();
      } else {
        handlePlayTrack(activePlaylist);
      }
    }
  };

  // Next Track with Shuffle & Repeat support
  const handleNextTrack = () => {
    if (playlists.length === 0) return;

    if (repeatMode === 'one') {
      handlePlayTrack(activePlaylist);
      return;
    }

    let targetPlaylist = playlists[0];
    if (isShuffle && playlists.length > 1) {
      let randIdx = Math.floor(Math.random() * playlists.length);
      if (randIdx === currentIndex) {
        randIdx = (randIdx + 1) % playlists.length;
      }
      targetPlaylist = playlists[randIdx];
    } else {
      const nextIdx = (currentIndex + 1) % playlists.length;
      targetPlaylist = playlists[nextIdx];
    }

    setActivePlaylistId(targetPlaylist.id);
    handlePlayTrack(targetPlaylist);
  };

  // Previous Track
  const handlePrevTrack = () => {
    if (playlists.length === 0) return;
    const prevIdx = (currentIndex - 1 + playlists.length) % playlists.length;
    const targetPlaylist = playlists[prevIdx];
    setActivePlaylistId(targetPlaylist.id);
    handlePlayTrack(targetPlaylist);
  };

  // Shuffle Toggle
  const handleToggleShuffle = () => {
    setIsShuffle(!isShuffle);
  };

  // Repeat Toggle: off -> all -> one -> off
  const handleToggleRepeat = () => {
    if (repeatMode === 'off') setRepeatMode('all');
    else if (repeatMode === 'all') setRepeatMode('one');
    else setRepeatMode('off');
  };

  // Direct YouTube Search query handler
  const handleSearchYouTube = async (termToSearch?: string) => {
    const query = (termToSearch !== undefined ? termToSearch : ytSearchTerm).trim();
    if (!query) return;

    setIsYtSearching(true);
    setYtSearchError('');
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.videos)) {
        setYtSearchResults(data.videos);
        if (data.videos.length === 0) {
          setYtSearchError('No videos found for this search. Try different keywords.');
        }
      } else {
        setYtSearchError('Could not retrieve search results from YouTube.');
      }
    } catch {
      setYtSearchError('Network error while searching YouTube.');
    } finally {
      setIsYtSearching(false);
    }
  };

  // Add song directly from YouTube search results
  const handleAddFromYouTubeSearch = (video: YouTubeSearchResult) => {
    const newTrack: StudyPlaylist = {
      id: `yt-${video.videoId}`,
      title: video.title,
      description: '',
      platform: 'youtube',
      url: `https://www.youtube.com/watch?v=${video.videoId}`,
      embedUrl: `https://www.youtube.com/embed/${video.videoId}?autoplay=1&enablejsapi=1`,
      category: video.channel || 'YouTube Focus',
      isCustom: true,
    };

    // Check if already in playlist; if not, prepend
    const exists = playlists.some((p) => p.id === newTrack.id);
    if (!exists) {
      setPlaylists((prev) => [newTrack, ...prev]);
    }
    setActivePlaylistId(newTrack.id);
    handlePlayTrack(newTrack);
    setIsAddModalOpen(false);
  };

  // Add custom URL
  const handleAddCustomPlaylist = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formTitle.trim()) {
      setFormError('Please enter a title for your song.');
      return;
    }

    if (!formUrl.trim()) {
      setFormError('Please enter a YouTube URL.');
      return;
    }

    try {
      const { embedUrl, platform } = parsePlaylistUrl(formUrl);

      const newPlaylist: StudyPlaylist = {
        id: `custom-${Date.now()}`,
        title: formTitle.trim(),
        description: '',
        platform,
        url: formUrl.trim(),
        embedUrl,
        category: formCategory,
        isCustom: true,
      };

      setPlaylists((prev) => [newPlaylist, ...prev]);
      setActivePlaylistId(newPlaylist.id);
      handlePlayTrack(newPlaylist);
      setFormSuccess(true);

      setTimeout(() => {
        setFormSuccess(false);
        setIsAddModalOpen(false);
        setFormTitle('');
        setFormUrl('');
      }, 700);
    } catch {
      setFormError('Could not process this URL. Please verify the YouTube link format.');
    }
  };

  const handleDeletePlaylist = (id: string) => {
    setPlaylists((prev) => {
      const remaining = prev.filter((p) => p.id !== id);
      if (activePlaylistId === id && remaining.length > 0) {
        setActivePlaylistId(remaining[0].id);
      }
      return remaining;
    });
    showToast('Removed track from your playlist.');
  };

  // Filtered playlists by search query
  const filteredPlaylists = useMemo(() => {
    if (!searchQuery.trim()) return playlists;
    const q = searchQuery.toLowerCase().trim();
    return playlists.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [playlists, searchQuery]);

  return (
    <div className="space-y-4 min-w-0 max-w-full overflow-hidden">
      {/* Top Bar: Player Chooser (Vinyl vs Cassette) + Search & Add Actions */}
      <div
        className={`p-3.5 sm:p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm overflow-hidden max-w-full min-w-0 ${
          isLight
            ? 'bg-gradient-to-r from-amber-50/80 via-white to-amber-50/60 border-amber-200'
            : 'bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border-zinc-800'
        }`}
      >
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center shrink-0">
            <Radio className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h2 className={`text-sm font-extrabold tracking-tight truncate ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Retro Audio Player
            </h2>
            <span className="text-[10px] font-mono text-zinc-500 block truncate">
              Select player aesthetic: Vinyl Turntable or Cassette Deck
            </span>
          </div>
        </div>

        {/* Player Type Selector + Search on YouTube Button */}
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          {/* Segmented Switcher: Vinyl vs Cassette */}
          <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-zinc-800">
            <button
              type="button"
              onClick={() => setPlayerMode('vinyl')}
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-all cursor-pointer ${
                playerMode === 'vinyl'
                  ? 'bg-amber-500 text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Disc className="w-3.5 h-3.5" />
              <span>Vinyl</span>
            </button>
            <button
              type="button"
              onClick={() => setPlayerMode('cassette')}
              className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-md text-[11px] font-mono font-bold transition-all cursor-pointer ${
                playerMode === 'cassette'
                  ? 'bg-emerald-500 text-black shadow-sm'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <CassetteTape className="w-3.5 h-3.5" />
              <span>Cassette</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setFormError('');
              setIsAddModalOpen(true);
            }}
            className="inline-flex items-center justify-center space-x-1.5 px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-mono font-bold text-xs shadow-sm transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <Search className="w-3.5 h-3.5" />
            <span>SEARCH SONGS</span>
          </button>
        </div>
      </div>

      {/* Primary Custom Music Player: Vinyl Turntable OR Cassette Deck (NO VIDEO DISPLAYED) */}
      {playerMode === 'vinyl' ? (
        <VinylPlayer
          currentTrack={activePlaylist}
          isPlaying={isPlaybackActive}
          onTogglePlay={handleTogglePlay}
          onNext={handleNextTrack}
          onPrev={handlePrevTrack}
          isShuffle={isShuffle}
          onToggleShuffle={handleToggleShuffle}
          repeatMode={repeatMode}
          onToggleRepeat={handleToggleRepeat}
          isLight={isLight}
        />
      ) : (
        <CassettePlayer
          currentTrack={activePlaylist}
          isPlaying={isPlaybackActive}
          onTogglePlay={handleTogglePlay}
          onNext={handleNextTrack}
          onPrev={handlePrevTrack}
          isShuffle={isShuffle}
          onToggleShuffle={handleToggleShuffle}
          repeatMode={repeatMode}
          onToggleRepeat={handleToggleRepeat}
          isLight={isLight}
        />
      )}

      {/* Persistent Audio Stream runs globally across all pages in App.tsx */}
      {activePlaylist && (
        <div className="flex items-center justify-end pt-1">
          <button
            type="button"
            onClick={() => setShowRadioVideoPeek(!showRadioVideoPeek)}
            className="text-[10px] font-mono text-zinc-500 hover:text-amber-500 flex items-center space-x-1 cursor-pointer transition-colors"
          >
            {showRadioVideoPeek ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
            <span>{showRadioVideoPeek ? 'Hide Floating Video' : 'Peek Video Source'}</span>
          </button>
        </div>
      )}

      {/* Search in Playlist */}
      <div className="space-y-2 pt-1">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-zinc-400">
            PLAYLIST TRACKS ({filteredPlaylists.length})
          </span>
          {isShuffle && (
            <span className="text-[10px] font-mono text-amber-500 uppercase font-bold flex items-center space-x-1">
              <Shuffle className="w-3 h-3" />
              <span>Shuffle On</span>
            </span>
          )}
        </div>

        {/* Real-time Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tracks in playlist (e.g. Beethoven, Chopin, piano, jazz)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={`w-full pl-9 pr-8 py-2 rounded-xl border text-xs outline-none transition-all ${
              isLight
                ? 'bg-white border-zinc-200 focus:border-amber-500 text-zinc-900 placeholder:text-zinc-400'
                : 'bg-zinc-900/80 border-zinc-800 focus:border-amber-500 text-white placeholder:text-zinc-500'
            }`}
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Reduced-Size Compact Playlist Tiles (No Unnecessary Text) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 sm:gap-2.5 min-w-0 max-w-full">
        {filteredPlaylists.map((pl) => {
          const isCurrentActive = pl.id === activePlaylistId;
          const isThisTrackPlaying =
            isPlaybackActive &&
            (activeRadioStream?.id === pl.id || (activePlaylistId === pl.id && isRadioPlaying));

          return (
            <div
              key={pl.id}
              onClick={() => {
                handlePlayTrack(pl);
              }}
              className={`p-2.5 rounded-xl border transition-all flex flex-col justify-between space-y-1.5 cursor-pointer relative group min-w-0 max-w-full overflow-hidden ${
                isCurrentActive
                  ? isLight
                    ? 'bg-amber-50/90 border-amber-400 shadow-sm ring-1 ring-amber-400'
                    : 'bg-amber-500/10 border-amber-500/60 shadow-md shadow-amber-500/10 ring-1 ring-amber-500/50'
                  : isLight
                  ? 'bg-white border-zinc-200 hover:border-amber-300'
                  : 'bg-zinc-900/80 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-1.5">
                    <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-red-500/15 text-red-500 border border-red-500/30 flex items-center space-x-1">
                      <Youtube className="w-2.5 h-2.5" />
                      <span>YT</span>
                    </span>
                    <span className="text-[9px] font-mono text-zinc-500 truncate">
                      {pl.category}
                    </span>
                  </div>

                  {pl.isCustom && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeletePlaylist(pl.id);
                      }}
                      className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                      title="Remove song"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <h4 className={`font-bold text-xs leading-snug line-clamp-1 ${isLight ? 'text-zinc-900' : 'text-white'}`}>
                  {pl.title}
                </h4>
              </div>

              <div className="pt-1 flex items-center justify-between">
                <span
                  className={`text-[10px] font-mono font-bold flex items-center space-x-1 ${
                    isCurrentActive
                      ? isThisTrackPlaying
                        ? 'text-amber-500'
                        : 'text-zinc-400'
                      : 'text-zinc-500 group-hover:text-zinc-300'
                  }`}
                >
                  {isCurrentActive ? (
                    isThisTrackPlaying ? (
                      <>
                        <Disc className="w-3 h-3 animate-spin text-amber-500" />
                        <span>PLAYING</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>PAUSED</span>
                      </>
                    )
                  ) : (
                    <>
                      <Play className="w-3 h-3" />
                      <span>TAP TO PLAY</span>
                    </>
                  )}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Songs Modal with Direct YouTube Search & Quick Suggestions */}
      {isAddModalOpen && (
        <div
          style={{ zIndex: 100004 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
        >
          <SwipeableModalCard
            onClose={() => setIsAddModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-lg rounded-2xl border shadow-2xl p-5 sm:p-6 space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col ${
              isLight ? 'bg-white border-amber-300 text-zinc-900' : 'bg-zinc-950 border-zinc-800 text-white'
            }`}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center">
                  <Youtube className="w-4 h-4 text-red-500" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base">Search & Add Songs</h3>
                  <span className="text-[10px] text-zinc-500">Search YouTube directly from the app</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Tabs: Direct YouTube Search vs Paste Link */}
            <div className="flex rounded-lg bg-black/40 p-1 border border-zinc-800">
              <button
                type="button"
                onClick={() => setModalTab('youtube-search')}
                className={`flex-1 py-1.5 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                  modalTab === 'youtube-search'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Search YouTube
              </button>
              <button
                type="button"
                onClick={() => setModalTab('link')}
                className={`flex-1 py-1.5 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                  modalTab === 'link'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Paste YouTube Link
              </button>
            </div>

            {/* Tab 1: Direct YouTube Search */}
            {modalTab === 'youtube-search' ? (
              <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
                {/* Search Bar with Submit Button */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSearchYouTube();
                  }}
                  className="flex items-center space-x-2"
                >
                  <div className="relative flex-1">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search songs on YouTube (e.g. Chopin, Interstellar, Jazz)..."
                      value={ytSearchTerm}
                      onChange={(e) => setYtSearchTerm(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${
                        isLight
                          ? 'bg-zinc-50 border-zinc-200 focus:border-amber-500 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isYtSearching || !ytSearchTerm.trim()}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs shrink-0 transition-all cursor-pointer disabled:opacity-40"
                  >
                    {isYtSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                  </button>
                </form>

                {/* Quick Keyword Suggestions Chips */}
                <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none text-[10px] font-mono">
                  <span className="text-zinc-500 shrink-0">Try:</span>
                  {[
                    'Beethoven Moonlight',
                    'Chopin Nocturnes',
                    'Studio Ghibli Piano',
                    'Rainy Cafe Jazz',
                    'Interstellar Suite',
                    'Synthwave Chill',
                    'Binaural 10.5Hz',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => {
                        setYtSearchTerm(chip);
                        handleSearchYouTube(chip);
                      }}
                      className="px-2 py-0.5 rounded-full bg-zinc-800/80 hover:bg-zinc-700 text-zinc-300 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      {chip}
                    </button>
                  ))}
                </div>

                {ytSearchError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{ytSearchError}</span>
                  </div>
                )}

                {/* YouTube Search Results List */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[300px]">
                  {isYtSearching ? (
                    <div className="py-12 flex flex-col items-center justify-center space-y-2 text-zinc-400">
                      <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                      <span className="text-xs font-mono">Searching YouTube directly...</span>
                    </div>
                  ) : ytSearchResults.length > 0 ? (
                    ytSearchResults.map((video) => {
                      const alreadyAdded = playlists.some((p) => p.id === `yt-${video.videoId}`);
                      return (
                        <div
                          key={video.videoId}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                            isLight
                              ? 'bg-zinc-50 border-zinc-200 hover:border-amber-300'
                              : 'bg-zinc-900/60 border-zinc-800/80 hover:border-zinc-700'
                          }`}
                        >
                          {/* Video Thumbnail */}
                          <div className="w-14 h-10 rounded-lg overflow-hidden bg-black shrink-0 relative">
                            <img
                              src={video.thumbnail}
                              alt={video.title}
                              className="w-full h-full object-cover"
                              loading="lazy"
                            />
                            {video.duration && (
                              <span className="absolute bottom-0.5 right-0.5 bg-black/80 text-[8px] font-mono text-white px-1 rounded">
                                {video.duration}
                              </span>
                            )}
                          </div>

                          {/* Video Title & Channel */}
                          <div className="min-w-0 flex-1">
                            <h4 className="font-bold text-xs truncate leading-snug">
                              {video.title}
                            </h4>
                            <span className="text-[10px] font-mono text-zinc-400 block truncate">
                              {video.channel}
                            </span>
                          </div>

                          {/* Add to Player Button */}
                          <button
                            type="button"
                            onClick={() => handleAddFromYouTubeSearch(video)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-[11px] shrink-0 transition-all cursor-pointer"
                          >
                            {alreadyAdded ? 'Play Now' : '+ Add'}
                          </button>
                        </div>
                      );
                    })
                  ) : (
                    /* Default Popular Curated Suggestions when no search has been executed yet */
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">
                        POPULAR STUDY TRACKS:
                      </span>
                      {CURATED_CATALOG.slice(0, 6).map((item) => {
                        const alreadyAdded = playlists.some((p) => p.id === item.id);
                        return (
                          <div
                            key={item.id}
                            className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                              isLight ? 'bg-zinc-50 border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'
                            }`}
                          >
                            <div className="min-w-0">
                              <span className="text-[9px] font-mono text-amber-500 uppercase font-bold">
                                {item.category}
                              </span>
                              <h4 className="font-bold text-xs truncate">{item.title}</h4>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const exists = playlists.some((p) => p.id === item.id);
                                if (!exists) setPlaylists((prev) => [item, ...prev]);
                                setActivePlaylistId(item.id);
                                playRadioStream({
                                  id: item.id,
                                  title: item.title,
                                  embedUrl: item.embedUrl,
                                  source: 'playlist',
                                  category: item.category,
                                });
                                setIsAddModalOpen(false);
                              }}
                              className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-amber-500 hover:text-black font-mono text-[10px] font-bold text-zinc-200 shrink-0 transition-colors"
                            >
                              {alreadyAdded ? 'Play' : '+ Add'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ) : (
              /* Tab 2: Paste YouTube Link */
              <form onSubmit={handleAddCustomPlaylist} className="space-y-3">
                {formError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {formSuccess && (
                  <div className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs flex items-center space-x-2">
                    <Check className="w-3.5 h-3.5 shrink-0" />
                    <span>Added successfully!</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-zinc-400">
                    SONG TITLE *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Midnight Math Study Beats"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200 focus:border-amber-500 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-zinc-400">
                    YOUTUBE VIDEO OR PLAYLIST LINK *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    value={formUrl}
                    onChange={(e) => setFormUrl(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-mono outline-none ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200 focus:border-amber-500 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-zinc-400">
                    CATEGORY
                  </label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none cursor-pointer ${
                      isLight
                        ? 'bg-zinc-50 border-zinc-200 focus:border-amber-500 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                    }`}
                  >
                    <option value="Classical">Classical</option>
                    <option value="Piano">Piano</option>
                    <option value="Synthwave">Synthwave</option>
                    <option value="Jazz & Cafe">Jazz & Cafe</option>
                    <option value="Instrumental">Instrumental</option>
                    <option value="Brainwaves">Brainwaves</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg font-mono text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs"
                  >
                    Save & Play
                  </button>
                </div>
              </form>
            )}
          </SwipeableModalCard>
        </div>
      )}
    </div>
  );
};
