import React from 'react';
import { useApp, AppView } from '../context/AppContext';
import { Menu } from 'lucide-react';
import { isLightTheme, isNightTheme } from '../themes/themeConfig';
import { ThemeIcon } from './ThemeIconPack';

interface MobileBottomNavProps {
  onOpenMenu: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({ onOpenMenu }) => {
  const {
    view,
    setView,
    currentSession,
    activeThemeId,
    activeGateExam,
    playSoundEvent,
    triggerHaptic,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);
  const isNight = isNightTheme(activeThemeId);

  const navItems: Array<{
    id: AppView;
    label: string;
    icon: React.ReactNode;
    badge?: boolean;
  }> = [
    {
      id: 'home',
      label: 'Home',
      icon: <ThemeIcon slot="home" themeId={activeThemeId} className="w-5 h-5" />,
    },
    {
      id: 'timer',
      label: 'Timer',
      icon: <ThemeIcon slot="timer" themeId={activeThemeId} className="w-5 h-5" />,
      badge: currentSession.isActive,
    },
    {
      id: 'calendar',
      label: 'Calendar',
      icon: <ThemeIcon slot="calendar" themeId={activeThemeId} className="w-5 h-5" />,
    },
    {
      id: 'ascension',
      label: 'Ascension',
      icon: <ThemeIcon slot="ascension" themeId={activeThemeId} className="w-5 h-5" />,
    },
    {
      id: 'dashboard',
      label: 'Stats',
      icon: <ThemeIcon slot="dashboard" themeId={activeThemeId} className="w-5 h-5" />,
    },
  ];

  return (
    <nav
      aria-label="Mobile Bottom Navigation"
      className={`fixed bottom-0 left-0 right-0 z-40 lg:hidden border-t backdrop-blur-lg transition-colors px-2 py-1.5 overflow-x-hidden ${
        isLight
          ? 'bg-[#f7f4ed]/95 border-[#ded7c8] text-[#28231d] shadow-[0_-4px_20px_rgba(40,35,29,0.06)]'
          : isNight
          ? 'bg-black/95 border-zinc-900 text-white shadow-[0_-4px_20px_rgba(0,0,0,0.8)]'
          : 'bg-[#0e0e12]/95 border-zinc-800/90 text-zinc-100 shadow-[0_-4px_20px_rgba(0,0,0,0.6)]'
      }`}
    >
      <div className="flex items-center justify-around max-w-md mx-auto min-w-0">
        {navItems.map((item) => {
          const isActive = view === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                playSoundEvent('button_click');
                setView(item.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 cursor-pointer relative ${
                isActive
                  ? isLight
                    ? 'text-amber-800 font-bold'
                    : 'text-amber-400 font-bold'
                  : isLight
                  ? 'text-[#8c8273] hover:text-[#28231d]'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              <div className="relative">
                {item.icon}
                {item.badge && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-orange-500 animate-ping" />
                )}
              </div>
              <span className="text-[10px] font-mono mt-0.5 tracking-tight">
                {item.label}
              </span>
              {isActive && (
                <span className="w-4 h-0.5 rounded-full bg-amber-500 mt-0.5" />
              )}
            </button>
          );
        })}

        {/* More Drawer Button */}
        <button
          onClick={() => {
            triggerHaptic('tap');
            onOpenMenu();
          }}
          className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all duration-200 cursor-pointer ${
            isLight
              ? 'text-[#8c8273] hover:text-[#28231d]'
              : 'text-zinc-500 hover:text-zinc-300'
          }`}
          title="All Apps and Review Tools"
        >
          <div className="relative">
            <Menu className="w-5 h-5" />
            {activeGateExam && view !== 'ascension-gate' && (
              <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
            )}
          </div>
          <span className="text-[10px] font-mono mt-0.5 tracking-tight">More</span>
        </button>
      </div>
    </nav>
  );
};
