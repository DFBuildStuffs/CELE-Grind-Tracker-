import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { Users, Volume2, VolumeX, X } from 'lucide-react';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';
import { isLightTheme } from '../themes/themeConfig';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  flipSoundEnabled: boolean;
  onToggleFlipSound: () => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  flipSoundEnabled,
  onToggleFlipSound,
}) => {
  const { userProfile, updateUserProfile, activeThemeId, setView, showToast } = useApp();
  const isLight = isLightTheme(activeThemeId);

  const [tempName, setTempName] = useState(userProfile.name);
  const [tempGoal, setTempGoal] = useState(userProfile.goal);
  const [tempTargetExam, setTempTargetExam] = useState(userProfile.examDate || '2027-04-18');

  useModalDismiss(isOpen, onClose);

  useEffect(() => {
    setTempName(userProfile.name);
    setTempGoal(userProfile.goal);
    if (userProfile.examDate) {
      setTempTargetExam(userProfile.examDate);
    }
  }, [userProfile.name, userProfile.goal, userProfile.examDate, isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    const finalDate = (tempTargetExam || userProfile.examDate || '2027-04-18').trim();
    updateUserProfile({
      name: tempName.trim() || 'Future Engineer',
      goal: tempGoal.trim() || 'TOP 1st PLACER 🥇',
      examDate: finalDate,
    });
    onClose();
    showToast('✓ Profile updated!');
  };

  return createPortal(
    <div
      style={{ zIndex: 99999 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 animate-overlay-fade overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <SwipeableModalCard
        onClose={onClose}
        isLight={isLight}
        className={`w-full max-w-md sm:max-w-xl landscape:max-w-3xl md:max-w-2xl border rounded-3xl p-5 sm:p-7 landscape:p-4 space-y-4 landscape:space-y-2.5 shadow-2xl animate-in zoom-in-95 max-h-[96vh] overflow-y-auto ${
          isLight ? 'bg-[#fdfbf7] border-[#ded7c8] text-[#28231d]' : 'bg-zinc-950 border-zinc-800 text-white'
        }`}
      >
        <div className="flex items-center justify-between border-b pb-2.5 border-zinc-800/40">
          <div>
            <h3 className={`font-extrabold text-base sm:text-lg ${isLight ? 'text-zinc-900' : 'text-white'}`}>
              Edit Engineer Profile &amp; Countdown
            </h3>
            <p className="text-[10px] font-mono text-zinc-400">
              Goals, board exam target &amp; countdown audio cue
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 sm:p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-4 landscape:space-y-2.5 text-xs font-mono">
          <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
            {/* Left Column: Identity & Goal */}
            <div className="space-y-3 landscape:space-y-2">
              <div>
                <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  YOUR NAME
                </label>
                <input
                  type="text"
                  required
                  value={tempName}
                  onChange={(e) => setTempName(e.target.value)}
                  className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                />
              </div>
              <div>
                <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  TARGET GOAL
                </label>
                <input
                  type="text"
                  required
                  value={tempGoal}
                  onChange={(e) => setTempGoal(e.target.value)}
                  placeholder="e.g. TOP 1st PLACER 🥇 or 1-Take Passer"
                  className={`w-full p-2.5 sm:p-3 rounded-xl border font-bold focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-amber-700' : 'bg-zinc-900 border-zinc-700 text-amber-400'
                  }`}
                />
              </div>

              {/* Relocated Countdown Flip Sound Toggle */}
              <div
                className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isLight ? 'bg-stone-50 border-stone-200' : 'bg-zinc-900/70 border-zinc-800'
                }`}
              >
                <div className="min-w-0">
                  <div className={`font-bold text-[11px] uppercase tracking-wider ${isLight ? 'text-zinc-800' : 'text-zinc-200'}`}>
                    Countdown Flip Sound
                  </div>
                  <p className={`text-[10px] mt-0.5 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                    Mechanical tick on each second
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onToggleFlipSound}
                  className={`px-3 py-1.5 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-all cursor-pointer ${
                    flipSoundEnabled
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-400'
                      : isLight
                      ? 'bg-white border-stone-300 text-zinc-600'
                      : 'bg-zinc-950 border-zinc-700 text-zinc-400'
                  }`}
                >
                  {flipSoundEnabled ? (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>ON</span>
                    </>
                  ) : (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>MUTED</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Right Column: Date, Hub Link & Save */}
            <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
              <div>
                <label className={`block mb-1 font-bold ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                  BOARD EXAM DATE
                </label>
                <input
                  type="date"
                  required
                  value={tempTargetExam}
                  onChange={(e) => setTempTargetExam(e.target.value)}
                  className={`w-full p-2.5 sm:p-3 rounded-xl border focus:outline-none focus:border-amber-500 ${
                    isLight ? 'bg-white border-stone-300 text-zinc-900' : 'bg-zinc-900 border-zinc-700 text-white'
                  }`}
                />
              </div>

              {/* Board Hub Info Callout */}
              <div
                className={`p-2.5 sm:p-3 rounded-xl border flex items-center justify-between gap-2 ${
                  isLight ? 'bg-amber-50 border-amber-200' : 'bg-amber-500/10 border-amber-500/30'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center space-x-1.5 text-amber-600 dark:text-amber-400 font-bold text-[11px] uppercase tracking-wider">
                    <Users className="w-3.5 h-3.5" />
                    <span>Board Hub</span>
                  </div>
                  <p className={`text-[10px] mt-0.5 ${isLight ? 'text-zinc-600' : 'text-zinc-400'}`}>
                    Public nickname &amp; avatar managed in Hub.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setView('board-hub');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-amber-500 text-black font-extrabold text-[10px] hover:bg-amber-400 transition-colors shrink-0 cursor-pointer shadow-sm"
                >
                  Edit in Hub &rarr;
                </button>
              </div>

              <div className="flex justify-end space-x-2.5 pt-1">
                <button
                  type="button"
                  onClick={onClose}
                  className={`px-4 py-2 rounded-xl cursor-pointer ${
                    isLight ? 'bg-stone-200 text-zinc-800 hover:bg-stone-300' : 'bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-extrabold cursor-pointer transition-all shadow-md shadow-amber-500/20 active:scale-95"
                >
                  Save Profile
                </button>
              </div>
            </div>
          </div>
        </form>
      </SwipeableModalCard>
    </div>,
    document.body
  );
};
