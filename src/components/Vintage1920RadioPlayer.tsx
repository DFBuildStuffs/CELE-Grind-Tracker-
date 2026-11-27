import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { AmbientSoundType } from '../types';
import { useModalDismiss } from '../hooks/useModalDismiss';
import {
  Power,
  Volume2,
  VolumeX,
  Radio as RadioIcon,
  Sparkles,
  CloudRain,
  Coffee,
  Clock,
  Headphones,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Search,
  Plus,
  Trash2,
  X,
  Check,
  AlertCircle,
  Loader2,
  Youtube,
  Mic,
  Disc,
  Flame,
  Zap,
  Film,
  Music,
  Eye,
  EyeOff,
  Star,
} from 'lucide-react';
import { SwipeableModalCard } from './SwipeableModalCard';

export interface RadioStation {
  id: string;
  type: 'ambient' | 'youtube';
  ambientId?: AmbientSoundType;
  videoId?: string;
  embedUrl?: string;
  khz: number;
  freqLabel: string;
  name: string;
  category: string;
  channel?: string;
  duration?: string;
  isCustom?: boolean;
  isFavorite?: boolean;
}

export interface YouTubeSearchResult {
  videoId: string;
  title: string;
  channel: string;
  duration: string;
  thumbnail: string;
}

export const DEFAULT_RADIO_STATIONS: RadioStation[] = [
  {
    id: 'st-brown-noise',
    type: 'ambient',
    ambientId: 'brown-noise',
    khz: 550,
    freqLabel: '550 KC',
    name: 'Brown Noise',
    category: 'Deep Flow & Alpha Resonance',
  },
  {
    id: 'st-speakeasy-1920',
    type: 'youtube',
    videoId: 'DWXLsTRXlvA',
    embedUrl: 'https://www.youtube.com/embed/DWXLsTRXlvA?autoplay=1&enablejsapi=1',
    khz: 680,
    freqLabel: '680 KC',
    name: '1920s Radio Days & Speakeasy Jazz',
    category: 'Vintage Gramophone 78 RPM',
    channel: 'Classical Tunes',
    duration: '1:41:34',
  },
  {
    id: 'st-binaural-alpha',
    type: 'ambient',
    ambientId: 'binaural-alpha',
    khz: 770,
    freqLabel: '770 KC',
    name: 'Binaural Alpha (10.5 Hz)',
    category: 'Brainwave Synchronization',
  },
  {
    id: 'st-shadow-otr',
    type: 'youtube',
    videoId: 'UeR_91v38L0',
    embedUrl: 'https://www.youtube.com/embed/UeR_91v38L0?autoplay=1&enablejsapi=1',
    khz: 880,
    freqLabel: '880 KC',
    name: 'The Shadow (1937) — Old Time Radio',
    category: 'Vintage Radio Drama & Mystery',
    channel: 'Old Time Radio Vault',
    duration: '29:45',
  },
  {
    id: 'st-soft-rain',
    type: 'ambient',
    ambientId: 'soft-rain',
    khz: 980,
    freqLabel: '980 KC',
    name: 'Gentle Rain & Distant Thunder',
    category: 'Atmospheric Masking',
  },
  {
    id: 'st-sherlock-1939',
    type: 'youtube',
    videoId: '3U52sP25m44',
    embedUrl: 'https://www.youtube.com/embed/3U52sP25m44?autoplay=1&enablejsapi=1',
    khz: 1100,
    freqLabel: '1100 KC',
    name: 'Sherlock Holmes (1939) Broadcast',
    category: 'Classic Detective Radio Theatre',
    channel: 'Vintage Radio Vault',
    duration: '28:15',
  },
  {
    id: 'st-bigband-1940',
    type: 'youtube',
    videoId: 'x6QvPjHhE7E',
    embedUrl: 'https://www.youtube.com/embed/x6QvPjHhE7E?autoplay=1&enablejsapi=1',
    khz: 1240,
    freqLabel: '1240 KC',
    name: '1930s-1940s Big Band Swing & Jazz',
    category: 'Golden Age Radio Orchestra',
    channel: 'Gramophone Archives',
    duration: '1:12:00',
  },
  {
    id: 'st-white-noise',
    type: 'ambient',
    ambientId: 'white-noise',
    khz: 1360,
    freqLabel: '1360 KC',
    name: 'White Noise',
    category: 'Broadband Acoustic Masking',
  },
  {
    id: 'st-library-cafe',
    type: 'ambient',
    ambientId: 'library-cafe',
    khz: 1480,
    freqLabel: '1480 KC',
    name: 'Library Cafe Ambience',
    category: 'Acoustic Study Atmosphere',
  },
  {
    id: 'st-clock-tick',
    type: 'ambient',
    ambientId: 'clock-tick',
    khz: 1600,
    freqLabel: '1600 KC',
    name: 'Metronome (60 BPM)',
    category: 'Exam Pacing Drill',
  },
];

const LOCAL_STORAGE_STATIONS_KEY = 'cele_vintage_radio_stations_v2';

interface Vintage1920RadioPlayerProps {
  isLight?: boolean;
}

export const Vintage1920RadioPlayer: React.FC<Vintage1920RadioPlayerProps> = ({
  isLight = false,
}) => {
  const {
    playingSounds,
    masterVolume,
    toggleSound,
    setMasterVolume,
    stopAllSounds,
    showToast,
    playSoundEvent,
    activeRadioStream,
    isRadioPlaying,
    playRadioStream,
    pauseRadioStream,
    resumeRadioStream,
    tubeWarmthEnabled,
    setTubeWarmthEnabled,
    showRadioVideoPeek,
    setShowRadioVideoPeek,
  } = useApp();

  // Load custom stations with default presets
  const [stations, setStations] = useState<RadioStation[]>(() => {
    try {
      const stored = localStorage.getItem(LOCAL_STORAGE_STATIONS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore
    }
    return DEFAULT_RADIO_STATIONS;
  });

  const [activeStationId, setActiveStationId] = useState<string>(() => {
    return stations[0]?.id || 'st-brown-noise';
  });

  const [band, setBand] = useState<'AM' | 'OTR' | 'AMBIENT'>('AM');

  // Search Modal state
  const [isSearchModalOpen, setIsSearchModalOpen] = useState<boolean>(false);
  const [modalTab, setModalTab] = useState<'search' | 'link' | 'presets'>('search');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchResults, setSearchResults] = useState<YouTubeSearchResult[]>([]);
  const [isSearching, setIsSearching] = useState<boolean>(false);
  const [searchError, setSearchError] = useState<string>('');

  // Manual Link form
  const [linkTitle, setLinkTitle] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [linkCategory, setLinkCategory] = useState('Old Time Radio');
  const [linkError, setLinkError] = useState('');

  useModalDismiss(isSearchModalOpen, () => setIsSearchModalOpen(false));

  // Save custom stations
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_STATIONS_KEY, JSON.stringify(stations));
    } catch {
      // ignore
    }
  }, [stations]);

  // Filter stations based on selected band
  const visibleStations = useMemo(() => {
    if (band === 'OTR') {
      return stations.filter((s) => s.type === 'youtube');
    }
    if (band === 'AMBIENT') {
      return stations.filter((s) => s.type === 'ambient');
    }
    return stations;
  }, [stations, band]);

  const activeStation = useMemo(() => {
    return stations.find((s) => s.id === activeStationId) || stations[0];
  }, [stations, activeStationId]);

  const activeStationIdxInVisible = useMemo(() => {
    return visibleStations.findIndex((s) => s.id === activeStation.id);
  }, [visibleStations, activeStation]);

  // Needle position calculation across 550 KC to 1600 KC
  const minKhz = 550;
  const maxKhz = 1600;
  const needlePercent = useMemo(() => {
    return Math.max(
      4,
      Math.min(
        96,
        ((activeStation.khz - minKhz) / (maxKhz - minKhz)) * 92 + 4
      )
    );
  }, [activeStation.khz]);

  // Is current station actively generating/streaming sound?
  const isBroadcasting = useMemo(() => {
    if (activeStation.type === 'youtube') {
      return (
        isRadioPlaying &&
        (activeRadioStream?.id === activeStation.id || activeRadioStream?.source === 'vintage-radio')
      );
    }
    if (activeStation.ambientId) {
      return Boolean(playingSounds[activeStation.ambientId]);
    }
    return false;
  }, [activeStation, isRadioPlaying, activeRadioStream, playingSounds]);

  // Tune to station
  const tuneToStation = (station: RadioStation) => {
    setActiveStationId(station.id);
    playSoundEvent('button_click');

    if (station.type === 'youtube') {
      stopAllSounds();
      playRadioStream({
        id: station.id,
        title: station.name,
        embedUrl: station.embedUrl!,
        source: 'vintage-radio',
        category: station.category,
        freqLabel: station.freqLabel,
        channel: station.channel,
      });
    } else if (station.ambientId) {
      pauseRadioStream();
      stopAllSounds();
      setTimeout(() => {
        toggleSound(station.ambientId!);
      }, 50);
    }
  };

  // Tune Up / Down
  const handleStepStation = (direction: 'prev' | 'next') => {
    if (visibleStations.length === 0) return;
    let nextIdx = activeStationIdxInVisible;
    if (direction === 'prev') {
      nextIdx = Math.max(0, activeStationIdxInVisible - 1);
    } else {
      nextIdx = Math.min(visibleStations.length - 1, activeStationIdxInVisible + 1);
    }
    const target = visibleStations[nextIdx];
    if (target) {
      tuneToStation(target);
    }
  };

  // Power On / Off Toggle
  const handleTogglePower = () => {
    playSoundEvent('button_click');
    if (isBroadcasting) {
      if (activeStation.type === 'youtube') {
        pauseRadioStream();
      } else if (activeStation.ambientId) {
        toggleSound(activeStation.ambientId);
      }
    } else {
      if (activeStation.type === 'youtube') {
        if (activeRadioStream && activeRadioStream.id === activeStation.id) {
          resumeRadioStream();
        } else {
          tuneToStation(activeStation);
        }
      } else if (activeStation.ambientId) {
        toggleSound(activeStation.ambientId);
      }
    }
  };

  // Search YouTube for Old Radio songs / shows
  const handleSearchYouTube = async (queryTerm?: string) => {
    const q = (queryTerm !== undefined ? queryTerm : searchTerm).trim();
    if (!q) return;

    setIsSearching(true);
    setSearchError('');
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.videos)) {
        setSearchResults(data.videos);
        if (data.videos.length === 0) {
          setSearchError('No broadcast recordings found for this search.');
        }
      } else {
        setSearchError('Could not connect to radio broadcast search.');
      }
    } catch {
      setSearchError('Network error while searching vintage broadcasts.');
    } finally {
      setIsSearching(false);
    }
  };

  // Helper: Find open frequency between 550 and 1600
  const findOpenFrequency = (): number => {
    const existingKhz = new Set(stations.map((s) => s.khz));
    for (let f = 620; f <= 1580; f += 40) {
      if (!existingKhz.has(f)) return f;
    }
    return Math.floor(Math.random() * (1500 - 600 + 1)) + 600;
  };

  // Add Searched YouTube Video as a Radio Station Preset
  const handleAddSearchedVideo = (video: YouTubeSearchResult, immediateTune = false) => {
    const newKhz = findOpenFrequency();
    const newStation: RadioStation = {
      id: `otr-${video.videoId}-${Date.now()}`,
      type: 'youtube',
      videoId: video.videoId,
      embedUrl: `https://www.youtube.com/embed/${video.videoId}?autoplay=1&enablejsapi=1`,
      khz: newKhz,
      freqLabel: `${newKhz} KC`,
      name: video.title,
      category: video.channel || 'Old Time Radio',
      channel: video.channel,
      duration: video.duration,
      isCustom: true,
    };

    setStations((prev) => {
      // Put in frequency-sorted order
      const updated = [...prev, newStation].sort((a, b) => a.khz - b.khz);
      return updated;
    });

    if (immediateTune) {
      setActiveStationId(newStation.id);
      stopAllSounds();
      playRadioStream({
        id: newStation.id,
        title: newStation.name,
        embedUrl: newStation.embedUrl!,
        source: 'vintage-radio',
        category: newStation.category,
        freqLabel: newStation.freqLabel,
        channel: newStation.channel,
      });
      setIsSearchModalOpen(false);
      showToast(`📻 Tuned in to ${newStation.name} on ${newStation.freqLabel}!`);
    } else {
      showToast(`✓ Added to 1920s Radio dial at ${newStation.freqLabel}!`);
    }
  };

  // Add custom URL
  const handleAddCustomLink = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkError('');

    if (!linkTitle.trim()) {
      setLinkError('Please provide a title for the vintage show or song.');
      return;
    }
    if (!linkUrl.trim()) {
      setLinkError('Please provide a YouTube video URL.');
      return;
    }

    let videoId = '';
    const vMatch = linkUrl.match(/[?&]v=([a-zA-Z0-9_-]{11})/);
    const shortMatch = linkUrl.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/);
    if (vMatch) videoId = vMatch[1];
    else if (shortMatch) videoId = shortMatch[1];

    if (!videoId) {
      setLinkError('Could not find YouTube video ID. Check the URL format.');
      return;
    }

    const newKhz = findOpenFrequency();
    const newStation: RadioStation = {
      id: `custom-otr-${videoId}-${Date.now()}`,
      type: 'youtube',
      videoId,
      embedUrl: `https://www.youtube.com/embed/${videoId}?autoplay=1&enablejsapi=1`,
      khz: newKhz,
      freqLabel: `${newKhz} KC`,
      name: linkTitle.trim(),
      category: linkCategory,
      isCustom: true,
    };

    setStations((prev) => [...prev, newStation].sort((a, b) => a.khz - b.khz));
    setActiveStationId(newStation.id);
    stopAllSounds();
    playRadioStream({
      id: newStation.id,
      title: newStation.name,
      embedUrl: newStation.embedUrl!,
      source: 'vintage-radio',
      category: newStation.category,
      freqLabel: newStation.freqLabel,
      channel: newStation.channel,
    });
    setIsSearchModalOpen(false);
    showToast(`📻 Tuned in to ${newStation.name} at ${newStation.freqLabel}!`);
    setLinkTitle('');
    setLinkUrl('');
  };

  // Toggle Favorite / Starred station
  const toggleFavoriteStation = (id: string) => {
    setStations((prev) =>
      prev.map((s) => (s.id === id ? { ...s, isFavorite: !s.isFavorite } : s))
    );
  };

  // Remove custom station
  const handleDeleteStation = (id: string) => {
    setStations((prev) => prev.filter((s) => s.id !== id));
    if (activeStationId === id) {
      const remaining = stations.filter((s) => s.id !== id);
      if (remaining.length > 0) {
        tuneToStation(remaining[0]);
      }
    }
    showToast('Station removed from radio dial.');
  };

  return (
    <div className="w-full min-w-0 max-w-2xl mx-auto my-2 select-none overflow-hidden">
      {/* 1920s Cathedral Tombstone Radio Cabinet */}
      <div
        className={`rounded-t-[60px] sm:rounded-t-[100px] rounded-b-3xl border-4 p-3.5 sm:p-7 shadow-2xl relative overflow-hidden max-w-full transition-all ${
          isLight
            ? 'bg-gradient-to-b from-[#7a4825] via-[#5c3417] to-[#3f220d] border-[#9b6339] text-[#fbf6ed]'
            : 'bg-gradient-to-b from-[#4a2612] via-[#2f170a] to-[#1a0c05] border-[#6b3a1d] text-amber-100'
        }`}
        style={{
          boxShadow: isBroadcasting
            ? '0 25px 60px -15px rgba(0, 0, 0, 0.95), 0 0 45px rgba(245, 158, 11, 0.25)'
            : '0 25px 50px -12px rgba(0, 0, 0, 0.8)',
        }}
      >
        {/* Realistic Vertical Wood Grain Lines */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'repeating-linear-gradient(90deg, transparent, transparent 18px, rgba(0,0,0,0.3) 19px, transparent 20px)',
          }}
        />

        {/* Polished Brass Bevel Trim around Cathedral Arch */}
        <div className="absolute inset-x-8 top-3 h-2 rounded-full bg-gradient-to-r from-amber-700 via-yellow-400 to-amber-700 opacity-60 shadow-sm" />

        {/* Top Radio Brand Plate & Search Button Header */}
        <div className="relative flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 pb-3 z-10 border-b border-amber-600/30">
          <div className="text-center sm:text-left">
            <span className="text-[10px] sm:text-[11px] font-serif font-black tracking-[0.25em] uppercase text-amber-300 drop-shadow-md">
              &bull; CELE RADIOPHONE CO. &bull;
            </span>
            <div className="text-[8px] font-mono tracking-widest text-amber-400/80 uppercase">
              MODEL 1926 SUPER-HETERODYNE &bull; 550–1600 KC
            </div>
          </div>

          {/* Search Songs & Old Radio Shows Button */}
          <button
            type="button"
            onClick={() => {
              setSearchError('');
              setIsSearchModalOpen(true);
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-400 hover:to-yellow-400 text-black font-mono font-black text-[11px] shadow-lg shadow-amber-500/20 transition-all cursor-pointer active:scale-95 border border-amber-300"
          >
            <Search className="w-3.5 h-3.5" />
            <span>SEARCH OLD RADIO SHOWS & SONGS</span>
          </button>
        </div>

        {/* Art Deco Speaker Grille Cloth Section */}
        <div className="relative my-2 mx-auto w-36 sm:w-52 max-w-full h-20 sm:h-24 rounded-t-full bg-gradient-to-b from-[#2a160b] to-[#190c05] border-2 border-amber-600/50 p-2 overflow-hidden shadow-inner flex items-center justify-center">
          {/* Fretwork Speaker Mesh Pattern */}
          <div
            className="w-full h-full rounded-t-full opacity-60 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle, #eab308 1.5px, transparent 1.5px), radial-gradient(circle, #ca8a04 1.5px, transparent 1.5px)',
              backgroundSize: '10px 10px',
              backgroundPosition: '0 0, 5px 5px',
            }}
          />

          {/* Center Speaker Emblem */}
          <div className="absolute w-12 h-12 rounded-full bg-gradient-to-br from-amber-500 to-yellow-600 border border-amber-300 flex items-center justify-center shadow-md">
            <RadioIcon
              className={`w-5 h-5 text-black ${isBroadcasting ? 'animate-pulse' : ''}`}
            />
          </div>
        </div>

        {/* Illuminated Warm Amber Radio Tuning Dial */}
        <div className="relative mt-4 mb-3 p-3.5 rounded-2xl bg-gradient-to-b from-black via-[#160c04] to-black border-2 border-amber-600/70 shadow-2xl overflow-hidden">
          {/* Backlit Glow when Radio is On */}
          <div
            className={`absolute inset-0 bg-gradient-to-r from-amber-500/10 via-amber-400/30 to-amber-500/10 pointer-events-none transition-opacity duration-700 ${
              isBroadcasting ? 'opacity-100 blur-sm' : 'opacity-20'
            }`}
          />

          {/* Dial Header: Kilocycles & Frequencies */}
          <div className="relative flex items-center justify-between gap-2 text-[9px] font-mono text-amber-400 tracking-wider font-bold mb-1.5 z-10 px-1 min-w-0">
            <span className="shrink-0">550 KC</span>
            <span className="text-[9px] sm:text-[10px] text-amber-300 tracking-[0.12em] sm:tracking-[0.2em] font-serif uppercase truncate text-center">
              BROADCAST FREQUENCY ({visibleStations.length})
            </span>
            <span className="shrink-0">1600 KC</span>
          </div>

          {/* Analog Tuning Glass with Scale Calibration Ticks */}
          <div className="relative h-14 rounded-lg bg-[#0e0702] border border-amber-600/40 p-1.5 sm:p-2 flex flex-col justify-between overflow-hidden shadow-inner max-w-full">
            {/* Calibration Frequency Tick Marks */}
            <div className="grid grid-cols-8 items-end h-4 px-1 opacity-80 min-w-0">
              {[550, 700, 850, 1000, 1150, 1300, 1450, 1600].map((freq) => (
                <div key={freq} className="flex flex-col items-center space-y-0.5 min-w-0">
                  <div className="w-0.5 h-2.5 bg-amber-400" />
                  <span className="text-[6.5px] sm:text-[7.5px] font-mono text-amber-300 truncate">{freq}</span>
                </div>
              ))}
            </div>

            {/* Station Position Markers */}
            <div className="flex justify-between gap-1 px-1 text-[8px] sm:text-[8.5px] font-mono text-amber-200/90 font-bold overflow-hidden min-w-0">
              {visibleStations.slice(0, 8).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => tuneToStation(st)}
                  className={`transition-colors cursor-pointer truncate min-w-0 flex-1 hover:text-amber-400 ${
                    st.id === activeStation.id
                      ? 'text-amber-400 font-extrabold underline'
                      : 'text-zinc-500'
                  }`}
                  title={`Tune to ${st.name} (${st.freqLabel})`}
                >
                  {st.khz}
                </button>
              ))}
            </div>

            {/* Sliding Brass Tuning Needle */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-amber-400 shadow-[0_0_8px_#f59e0b] transition-all duration-300 pointer-events-none z-20"
              style={{ left: `${needlePercent}%` }}
            >
              <div className="w-2.5 h-2 -ml-1 bg-amber-300 rounded-b border border-amber-600" />
            </div>
          </div>
        </div>

        {/* Vacuum Tube Filament Chamber & Analog Tube Warmth Switch */}
        <div className="my-3 py-2 px-3 sm:px-4 rounded-xl bg-black/60 border border-amber-600/30 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center space-x-2">
            <span className="text-[8px] font-mono text-amber-500/80 uppercase tracking-widest font-bold">
              TRIODE TUBES
            </span>
            <div className="flex space-x-2.5">
              {[1, 2, 3].map((tube) => (
                <div key={tube} className="flex flex-col items-center">
                  <div className="w-4 h-7 rounded-t-full border border-zinc-600/60 bg-gradient-to-b from-transparent to-amber-950/40 relative flex items-center justify-center overflow-hidden">
                    <div
                      className={`w-1 h-3 rounded-full transition-all duration-500 ${
                        isBroadcasting
                          ? 'bg-amber-400 shadow-[0_0_12px_#f59e0b] animate-pulse'
                          : 'bg-zinc-700 opacity-30'
                      }`}
                    />
                  </div>
                  <span className="text-[6px] font-mono text-zinc-500">UX-201</span>
                </div>
              ))}
            </div>
          </div>

          {/* Tube Crackle / Static Warmth Toggle */}
          <button
            type="button"
            onClick={() => setTubeWarmthEnabled(!tubeWarmthEnabled)}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold transition-all cursor-pointer border ${
              tubeWarmthEnabled
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/50 shadow-sm'
                : 'bg-black/50 text-zinc-500 border-zinc-800 hover:text-zinc-300'
            }`}
            title="Toggle authentic 1920s analog vacuum tube atmospheric crackle and warmth"
          >
            <Zap className={`w-3 h-3 ${tubeWarmthEnabled ? 'text-amber-400' : ''}`} />
            <span>TUBE STATIC: {tubeWarmthEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        {/* Currently Tuned Broadcast Station Display */}
        <div className="my-2 p-3 rounded-xl bg-black/50 border border-amber-600/40 flex flex-wrap items-center justify-between text-left gap-2.5 min-w-0 max-w-full">
          <div className="flex items-center space-x-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center shrink-0">
              {activeStation.type === 'youtube' ? (
                <Mic className="w-4 h-4 text-amber-400" />
              ) : (
                <RadioIcon className="w-4 h-4 text-amber-400" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center space-x-1.5">
                <span className="text-[8.5px] font-mono uppercase px-1 py-0.5 rounded bg-amber-500/20 text-amber-400 font-bold">
                  {activeStation.freqLabel}
                </span>
                <span className="text-[8.5px] font-mono text-zinc-400 truncate">
                  {activeStation.category}
                </span>
                {activeStation.isCustom && (
                  <span className="text-[8px] font-mono px-1 py-0.5 rounded bg-amber-500/20 text-amber-400">
                    SAVED
                  </span>
                )}
              </div>
              <h3 className="font-extrabold text-xs sm:text-sm text-amber-200 truncate leading-snug">
                {activeStation.name}
              </h3>
              {activeStation.channel && (
                <span className="text-[9px] font-mono text-zinc-500 block truncate">
                  Broadcaster: {activeStation.channel} {activeStation.duration ? `(${activeStation.duration})` : ''}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-1.5 shrink-0">
            <button
              type="button"
              onClick={() => toggleFavoriteStation(activeStation.id)}
              className={`p-1 rounded transition-colors cursor-pointer ${
                activeStation.isFavorite
                  ? 'text-amber-400 hover:text-amber-300'
                  : 'text-zinc-500 hover:text-amber-400'
              }`}
              title={activeStation.isFavorite ? 'Remove station from favorites' : 'Pin station as favorite'}
            >
              <Star className={`w-3.5 h-3.5 ${activeStation.isFavorite ? 'fill-amber-400' : ''}`} />
            </button>

            {activeStation.isCustom && (
              <button
                type="button"
                onClick={() => handleDeleteStation(activeStation.id)}
                className="p-1 rounded text-zinc-500 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                title="Remove station from presets"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            <span
              className={`text-[9px] font-mono font-black uppercase px-2 py-0.5 rounded-full border ${
                isBroadcasting
                  ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse'
                  : 'bg-zinc-800 text-zinc-400 border-zinc-700'
              }`}
            >
              {isBroadcasting ? 'ON AIR' : 'MUTED'}
            </span>
          </div>
        </div>

        {/* Vintage Bakelite & Brass Rotary Controls Panel */}
        <div className="mt-4 pt-3 border-t border-amber-600/30 flex flex-wrap items-center justify-between gap-3">
          {/* Master Volume / Power Knob */}
          <div className="flex items-center space-x-2.5">
            <button
              type="button"
              onClick={handleTogglePower}
              className={`w-11 h-11 rounded-full border-2 flex items-center justify-center shadow-lg transition-all cursor-pointer active:scale-95 ${
                isBroadcasting
                  ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-black border-amber-200 shadow-amber-500/40 ring-2 ring-amber-400/50'
                  : 'bg-gradient-to-br from-zinc-800 to-zinc-950 text-amber-300 border-amber-700 hover:border-amber-500'
              }`}
              title={isBroadcasting ? 'Turn Radio Off' : 'Turn Radio On'}
            >
              <Power className="w-5 h-5" />
            </button>

            <div className="space-y-0.5">
              <div className="flex justify-between text-[9px] font-mono text-amber-300">
                <span>VOL</span>
                <span className="font-bold">{Math.round(masterVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={masterVolume}
                onChange={(e) => setMasterVolume(Number(e.target.value))}
                className="w-20 sm:w-24 accent-amber-500 h-1 bg-zinc-800 rounded cursor-pointer"
              />
            </div>
          </div>

          {/* Tuning Knob (Prev / Next Station) */}
          <div className="flex items-center space-x-1.5">
            <button
              type="button"
              onClick={() => handleStepStation('prev')}
              disabled={activeStationIdxInVisible <= 0}
              className="p-2 rounded-lg bg-black/40 border border-amber-700 text-amber-300 hover:text-white disabled:opacity-30 cursor-pointer"
              title="Tune Down Dial"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="text-center px-1">
              <span className="text-[7.5px] font-mono text-amber-400 block uppercase">
                TUNING
              </span>
              <span className="text-[10px] font-mono font-bold text-amber-200">
                {activeStation.khz} KC
              </span>
            </div>

            <button
              type="button"
              onClick={() => handleStepStation('next')}
              disabled={activeStationIdxInVisible >= visibleStations.length - 1}
              className="p-2 rounded-lg bg-black/40 border border-amber-700 text-amber-300 hover:text-white disabled:opacity-30 cursor-pointer"
              title="Tune Up Dial"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Band Selector Switch: AM / OTR / AMBIENT */}
          <div className="flex items-center space-x-1 p-0.5 rounded-lg bg-black/50 border border-amber-700/60">
            {(
              [
                { id: 'AM', label: 'ALL' },
                { id: 'OTR', label: 'OTR RADIO' },
                { id: 'AMBIENT', label: 'AMBIENT' },
              ] as const
            ).map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => setBand(b.id)}
                className={`px-2 py-0.5 rounded text-[8.5px] font-mono font-bold transition-all cursor-pointer ${
                  band === b.id
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-amber-300/60 hover:text-amber-200'
                }`}
                title={`Filter radio dial to ${b.label}`}
              >
                {b.label}
              </button>
            ))}
          </div>
        </div>

        {/* Background Broadcast Status & Peek Control */}
        {isBroadcasting && activeStation.type === 'youtube' && (
          <div className="mt-3 pt-2 border-t border-amber-600/30 flex items-center justify-between text-[10px] font-mono text-amber-400/70">
            <span className="flex items-center space-x-1.5 truncate pr-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shrink-0" />
              <span className="truncate">Continuous Background Broadcast Active (persists across all pages)</span>
            </span>
            <button
              type="button"
              onClick={() => setShowRadioVideoPeek(!showRadioVideoPeek)}
              className="shrink-0 flex items-center space-x-1 px-2 py-1 rounded bg-amber-950/60 hover:bg-amber-900/80 border border-amber-600/40 text-amber-300 transition-colors cursor-pointer"
              title="Toggle broadcast video peek"
            >
              {showRadioVideoPeek ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
              <span>{showRadioVideoPeek ? 'Hide Video' : 'Peek Video'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Search Old Radio Shows, Songs & Broadcasts Modal */}
      {isSearchModalOpen && (
        <div
          style={{ zIndex: 100005 }}
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-overlay-fade"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSearchModalOpen(false);
          }}
        >
          <SwipeableModalCard
            onClose={() => setIsSearchModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-xl rounded-2xl border shadow-2xl p-5 sm:p-6 space-y-4 animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col ${
              isLight
                ? 'bg-[#fbf7f0] border-amber-300 text-zinc-900'
                : 'bg-zinc-950 border-amber-700/60 text-white'
            }`}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-amber-600/30 pb-3">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-500 flex items-center justify-center">
                  <Mic className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base flex items-center space-x-2">
                    <span>Search Vintage Songs & Old Radio Shows</span>
                  </h3>
                  <span className="text-[10px] text-zinc-400 font-mono">
                    Search and tune 1920s-1950s OTR broadcasts directly from YouTube
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsSearchModalOpen(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Tabs */}
            <div className="grid grid-cols-3 gap-1 rounded-lg bg-black/40 p-1 border border-amber-600/30">
              <button
                type="button"
                onClick={() => setModalTab('search')}
                className={`flex-1 py-1.5 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                  modalTab === 'search'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Search Vintage Broadcasts
              </button>
              <button
                type="button"
                onClick={() => setModalTab('presets')}
                className={`flex-1 py-1.5 rounded-md font-mono text-xs font-bold transition-all cursor-pointer ${
                  modalTab === 'presets'
                    ? 'bg-amber-500 text-black shadow-sm'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Radio Dial Presets ({stations.length})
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
                Paste Link
              </button>
            </div>

            {/* Tab 1: Live Search */}
            {modalTab === 'search' && (
              <div className="space-y-3 flex-1 overflow-hidden flex flex-col">
                {/* Search Bar */}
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
                      placeholder="Search old radio shows, 1920s songs, or mysteries..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`w-full pl-9 pr-3 py-2 rounded-xl border text-xs outline-none ${
                        isLight
                          ? 'bg-white border-zinc-300 focus:border-amber-500 text-zinc-900'
                          : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                      }`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSearching || !searchTerm.trim()}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs shrink-0 transition-all cursor-pointer disabled:opacity-40"
                  >
                    {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Search'}
                  </button>
                </form>

                {/* Curated Old Radio & Vintage Quick Chips */}
                <div className="space-y-1">
                  <span className="text-[10px] font-mono text-amber-500 font-bold uppercase tracking-wider block">
                    POPULAR OLD RADIO SHOWS & SONGS:
                  </span>
                  <div className="flex items-center space-x-1.5 overflow-x-auto pb-1 scrollbar-none text-[10px] font-mono">
                    {[
                      { label: '📻 1920s Radio Music', query: '1920s old radio songs music' },
                      { label: '🕵️ The Shadow (1937)', query: 'The Shadow 1937 old time radio' },
                      { label: '🔍 Sherlock Holmes 1939', query: 'Sherlock Holmes 1939 old time radio' },
                      { label: '🛸 War of the Worlds', query: 'War of the Worlds 1938 Orson Welles radio' },
                      { label: '🎷 1940s Big Band Swing', query: '1940s big band swing jazz radio' },
                      { label: '☕ 1930s Paris Cafe', query: '1930s paris cafe accordion vintage radio' },
                      { label: '🎭 Suspense Radio Drama', query: 'Suspense old time radio episodes' },
                      { label: '🎙️ 1920s Speakeasy', query: '1920s speakeasy hot dance orchestra 78rpm' },
                      { label: '📰 1940s News Broadcasts', query: '1940s news radio broadcast vintage' },
                    ].map((chip) => (
                      <button
                        key={chip.label}
                        type="button"
                        onClick={() => {
                          setSearchTerm(chip.query);
                          handleSearchYouTube(chip.query);
                        }}
                        className="px-2.5 py-1 rounded-full bg-zinc-800 hover:bg-amber-500 hover:text-black text-zinc-300 whitespace-nowrap cursor-pointer transition-colors"
                      >
                        {chip.label}
                      </button>
                    ))}
                  </div>
                </div>

                {searchError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{searchError}</span>
                  </div>
                )}

                {/* Results List */}
                <div className="flex-1 overflow-y-auto space-y-2 pr-1 max-h-[300px]">
                  {isSearching ? (
                    <div className="py-12 flex flex-col items-center justify-center space-y-2 text-zinc-400">
                      <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
                      <span className="text-xs font-mono">Scanning radio broadcast archives...</span>
                    </div>
                  ) : searchResults.length > 0 ? (
                    searchResults.map((video) => (
                      <div
                        key={video.videoId}
                        className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                          isLight
                            ? 'bg-white border-zinc-200 hover:border-amber-400'
                            : 'bg-zinc-900/70 border-zinc-800/80 hover:border-amber-500/50'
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

                        {/* Video Info */}
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-xs truncate leading-snug">
                            {video.title}
                          </h4>
                          <span className="text-[10px] font-mono text-zinc-400 block truncate">
                            {video.channel}
                          </span>
                        </div>

                        {/* Actions: Tune In or Add to Presets */}
                        <div className="flex items-center space-x-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleAddSearchedVideo(video, true)}
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-[11px] transition-all cursor-pointer"
                            title="Tune 1920s Radio in directly"
                          >
                            ▶ Tune In
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAddSearchedVideo(video, false)}
                            className="px-2 py-1 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono font-medium text-[10px] transition-colors cursor-pointer"
                            title="Save to radio presets"
                          >
                            + Preset
                          </button>
                        </div>
                      </div>
                    ))
                  ) : (
                    /* Initial suggestions */
                    <div className="space-y-2">
                      <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">
                        FEATURED HISTORIC RADIO BROADCASTS:
                      </span>
                      {[
                        {
                          videoId: 'DWXLsTRXlvA',
                          title: 'Radio Days | 1920s GENUINE Radio Music For Relaxing Moments',
                          channel: 'Classical Tunes',
                          duration: '1:41:34',
                          category: '1920s Speakeasy',
                        },
                        {
                          videoId: 'UeR_91v38L0',
                          title: 'The Shadow (1937) — Classic Old Time Radio Mystery Thriller',
                          channel: 'Old Time Radio Vault',
                          duration: '29:45',
                          category: 'Radio Drama',
                        },
                        {
                          videoId: '3U52sP25m44',
                          title: 'Sherlock Holmes: The Adventure of the Blue Carbuncle (1939 OTR)',
                          channel: 'Vintage Radio Vault',
                          duration: '28:15',
                          category: 'Detective Mystery',
                        },
                        {
                          videoId: 'x6QvPjHhE7E',
                          title: '1920s Speakeasy Jazz & Hot Dance Orchestra (Gramophone 78rpm)',
                          channel: 'Gramophone Archives',
                          duration: '1:12:00',
                          category: 'Gramophone',
                        },
                      ].map((item) => (
                        <div
                          key={item.videoId}
                          className={`p-2 rounded-xl border flex items-center justify-between gap-2 ${
                            isLight ? 'bg-white border-zinc-200' : 'bg-zinc-900/50 border-zinc-800'
                          }`}
                        >
                          <div className="min-w-0">
                            <span className="text-[9px] font-mono text-amber-500 font-bold uppercase">
                              {item.category}
                            </span>
                            <h4 className="font-bold text-xs truncate">{item.title}</h4>
                            <span className="text-[9px] font-mono text-zinc-400">
                              {item.channel} &bull; {item.duration}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              handleAddSearchedVideo(
                                {
                                  videoId: item.videoId,
                                  title: item.title,
                                  channel: item.channel,
                                  duration: item.duration,
                                  thumbnail: `https://i.ytimg.com/vi/${item.videoId}/hqdefault.jpg`,
                                },
                                true
                              )
                            }
                            className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono text-[10px] font-bold shrink-0 transition-colors cursor-pointer"
                          >
                            ▶ Tune In
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Tab 2: Manage Dial Presets */}
            {modalTab === 'presets' && (
              <div className="space-y-3 flex-1 overflow-y-auto max-h-[340px] pr-1">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-wider block">
                  ALL PRESETS CURRENTLY ON THE 1920s DIAL (STARRED FIRST):
                </span>
                {[...stations]
                  .sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)) || a.khz - b.khz)
                  .map((st) => (
                  <div
                    key={st.id}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-3 ${
                      st.id === activeStation.id
                        ? 'bg-amber-500/15 border-amber-500/50'
                        : isLight
                        ? 'bg-white border-zinc-200'
                        : 'bg-zinc-900/60 border-zinc-800'
                    }`}
                  >
                    <div className="min-w-0 flex items-center space-x-2">
                      <button
                        type="button"
                        onClick={() => toggleFavoriteStation(st.id)}
                        className={`p-1 rounded transition-colors cursor-pointer shrink-0 ${
                          st.isFavorite ? 'text-amber-400' : 'text-zinc-500 hover:text-amber-400'
                        }`}
                        title={st.isFavorite ? 'Unpin favorite' : 'Pin favorite station'}
                      >
                        <Star className={`w-3.5 h-3.5 ${st.isFavorite ? 'fill-amber-400' : ''}`} />
                      </button>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 font-mono text-[10px] font-bold shrink-0">
                        {st.freqLabel}
                      </span>
                      <div className="min-w-0">
                        <h4 className="font-bold text-xs truncate">{st.name}</h4>
                        <span className="text-[9px] font-mono text-zinc-400 block truncate">
                          {st.category}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center space-x-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          tuneToStation(st);
                          setIsSearchModalOpen(false);
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[10px] font-mono font-bold transition-all cursor-pointer ${
                          st.id === activeStation.id
                            ? 'bg-emerald-500 text-black'
                            : 'bg-amber-500 text-black hover:bg-amber-400'
                        }`}
                      >
                        {st.id === activeStation.id ? 'TUNED' : 'Tune'}
                      </button>

                      {st.isCustom && (
                        <button
                          type="button"
                          onClick={() => handleDeleteStation(st.id)}
                          className="p-1 rounded text-zinc-400 hover:text-rose-400 hover:bg-zinc-800 transition-colors"
                          title="Remove from dial"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tab 3: Paste Direct YouTube Link */}
            {modalTab === 'link' && (
              <form onSubmit={handleAddCustomLink} className="space-y-3">
                {linkError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-center space-x-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{linkError}</span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-zinc-400">
                    RADIO SHOW OR SONG TITLE *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Jack Benny 1941 Holiday Special"
                    value={linkTitle}
                    onChange={(e) => setLinkTitle(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${
                      isLight
                        ? 'bg-white border-zinc-300 focus:border-amber-500 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-zinc-400">
                    YOUTUBE VIDEO URL *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                    value={linkUrl}
                    onChange={(e) => setLinkUrl(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs font-mono outline-none ${
                      isLight
                        ? 'bg-white border-zinc-300 focus:border-amber-500 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                    }`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="block text-[11px] font-mono font-bold text-zinc-400">
                    CATEGORY
                  </label>
                  <select
                    value={linkCategory}
                    onChange={(e) => setLinkCategory(e.target.value)}
                    className={`w-full px-3 py-2 rounded-xl border text-xs outline-none cursor-pointer ${
                      isLight
                        ? 'bg-white border-zinc-300 focus:border-amber-500 text-zinc-900'
                        : 'bg-zinc-900 border-zinc-800 focus:border-amber-500 text-white'
                    }`}
                  >
                    <option value="Old Time Radio">Old Time Radio (OTR)</option>
                    <option value="1920s Jazz & Swing">1920s Jazz & Swing</option>
                    <option value="Detective Mystery">Detective Mystery</option>
                    <option value="Gramophone 78rpm">Gramophone 78rpm</option>
                    <option value="Radio Drama">Radio Drama</option>
                    <option value="Classical Broadcast">Classical Broadcast</option>
                  </select>
                </div>

                <div className="pt-2 flex items-center justify-end space-x-2">
                  <button
                    type="button"
                    onClick={() => setIsSearchModalOpen(false)}
                    className="px-3 py-1.5 rounded-lg font-mono text-xs text-zinc-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-mono font-bold text-xs"
                  >
                    Save & Tune Dial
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
