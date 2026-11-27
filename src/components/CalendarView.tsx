import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { isLightTheme } from '../themes/themeConfig';
import { CalendarEvent } from '../types';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Clock,
  CheckCircle2,
  Circle,
  Trash2,
  Flame,
  X,
  Sparkles,
  Search,
  LayoutGrid,
  List,
} from 'lucide-react';
import { useModalDismiss } from '../hooks/useModalDismiss';
import { SwipeableModalCard } from './SwipeableModalCard';

export const CalendarView: React.FC = () => {
  const {
    calendarEvents,
    addCalendarEvent,
    deleteCalendarEvent,
    toggleCompleteCalendarEvent,
    studyLogs,
    showToast,
    activeThemeId,
  } = useApp();

  const isLight = isLightTheme(activeThemeId);

  // Default to today's date
  const now = new Date();
  const defaultScheduleDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(defaultScheduleDate);

  // Tab view: 'grid' (Interactive Month Calendar) or 'feed' (Chronological Day-by-Day Syllabus Feed)
  const [viewMode, setViewMode] = useState<'grid' | 'feed'>('grid');

  // Filter & Search states
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Add event modal
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDate, setNewEventDate] = useState(defaultScheduleDate);
  const [newEventTime, setNewEventTime] = useState('08:00');
  const [newEventCategory, setNewEventCategory] = useState<CalendarEvent['category']>('Mock Board');
  const [newEventPriority, setNewEventPriority] = useState<CalendarEvent['priority']>('high');
  const [newEventNotes, setNewEventNotes] = useState('');

  useModalDismiss(isAddModalOpen, () => setIsAddModalOpen(false));

  // Days in current view month
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const startingDayIndex = firstDayOfMonth.getDay(); // 0 is Sunday
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];

  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateStr(
      `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
    );
  };

  // Build grid calendar cells
  const calendarCells = useMemo(() => {
    const cells: Array<{
      dateStr: string;
      dayNumber: number;
      isCurrentMonth: boolean;
      isToday: boolean;
    }> = [];

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    // Previous month padding
    const daysInPrevMonth = new Date(year, month, 0).getDate();
    for (let i = startingDayIndex - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: true,
        isToday: dStr === todayStr,
      });
    }

    // Next month padding to fill 6 full rows = 42 cells
    const remainingCells = 42 - cells.length;
    for (let d = 1; d <= remainingCells; d++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dateStr: dStr,
        dayNumber: d,
        isCurrentMonth: false,
        isToday: dStr === todayStr,
      });
    }

    return cells;
  }, [year, month, startingDayIndex, daysInMonth]);

  // Events map by dateStr
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    calendarEvents.forEach((ev) => {
      if (!map[ev.date]) map[ev.date] = [];
      map[ev.date].push(ev);
    });
    return map;
  }, [calendarEvents]);

  // Study hours map by dateStr
  const studyHoursByDate = useMemo(() => {
    const map: Record<string, number> = {};
    studyLogs.forEach((log) => {
      if (log.isDeleted) return;
      map[log.date] = (map[log.date] || 0) + log.hours;
    });
    return map;
  }, [studyLogs]);

  // Events for selected date
  const selectedDateEvents = useMemo(() => {
    return (eventsByDate[selectedDateStr] || []).sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [eventsByDate, selectedDateStr]);

  const getCategoryColor = (cat: CalendarEvent['category']) => {
    switch (cat) {
      case 'CELE Exam':
        return 'bg-red-500/20 text-red-400 border-red-500/40';
      case 'Mock Board':
        return 'bg-amber-500/20 text-amber-400 border-amber-500/40';
      case 'PSAD':
        return 'bg-orange-500/20 text-orange-400 border-orange-500/40';
      case 'HPGE':
        return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/40';
      case 'MSTE':
        return 'bg-amber-400/20 text-amber-300 border-amber-400/40';
      case 'Review Center':
        return 'bg-blue-500/20 text-blue-400 border-blue-500/40';
      default:
        return 'bg-zinc-800 text-zinc-300 border-zinc-700';
    }
  };

  const handleSaveNewEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) {
      showToast('Please enter an event title.');
      return;
    }

    addCalendarEvent({
      title: newEventTitle.trim(),
      date: newEventDate,
      time: newEventTime,
      category: newEventCategory,
      priority: newEventPriority,
      notes: newEventNotes.trim(),
      completed: false,
    });

    setNewEventTitle('');
    setNewEventNotes('');
    setIsAddModalOpen(false);
  };

  // Chronological Schedule Feed grouping
  const chronologicalFeedDays = useMemo(() => {
    const daysMap: Record<string, CalendarEvent[]> = {};
    const q = searchQuery.toLowerCase().trim();

    calendarEvents
      .filter((ev) => {
        if (selectedCategory !== 'ALL' && ev.category !== selectedCategory) return false;
        if (!q) return true;
        const matchTitle = ev.title.toLowerCase().includes(q);
        const matchNotes = (ev.notes || '').toLowerCase().includes(q);
        const matchCode = (ev.topicCode || '').toLowerCase().includes(q);
        const matchDate = ev.date.includes(q);
        return matchTitle || matchNotes || matchCode || matchDate;
      })
      .forEach((ev) => {
        if (!daysMap[ev.date]) daysMap[ev.date] = [];
        daysMap[ev.date].push(ev);
      });

    return Object.keys(daysMap)
      .sort((a, b) => a.localeCompare(b))
      .map((dateStr) => ({
        dateStr,
        events: daysMap[dateStr].sort((a, b) => (a.time || '').localeCompare(b.time || '')),
      }));
  }, [calendarEvents, selectedCategory, searchQuery]);

  return (
    <div className="space-y-6 animate-fadeIn pb-12 min-w-0 max-w-full overflow-x-clip">
      {/* Top Banner & Header */}
      <div className={`p-6 sm:p-8 rounded-3xl border shadow-2xl relative overflow-hidden transition-colors ${
        isLight
          ? 'bg-gradient-to-br from-[#fdfbf7] via-[#f7f2e7] to-[#eee8dc] border-[#ded7c8]'
          : 'bg-gradient-to-br from-zinc-900 via-zinc-900/90 to-zinc-950 border-zinc-800'
      }`}>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className={`text-2xl sm:text-3xl font-black tracking-tight ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
              Study Calendar
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => {
                setNewEventDate(selectedDateStr);
                setIsAddModalOpen(true);
              }}
              className="p-2.5 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold text-xs sm:text-sm flex items-center space-x-1.5 shadow-lg shadow-amber-500/20 cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Add Event</span>
            </button>
          </div>
        </div>
      </div>

      {/* View Mode Toggle Bar & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-2 bg-zinc-950/70 p-1 rounded-2xl border border-zinc-800 self-start">
          <button
            onClick={() => setViewMode('grid')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-2 transition-all cursor-pointer ${
              viewMode === 'grid'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Month</span>
          </button>
          <button
            onClick={() => setViewMode('feed')}
            className={`px-4 py-2 rounded-xl text-xs font-mono font-bold flex items-center space-x-2 transition-all cursor-pointer ${
              viewMode === 'feed'
                ? 'bg-amber-500 text-black shadow-md'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>Feed</span>
          </button>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center space-x-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0 text-xs font-mono">
          {['ALL', 'MSTE', 'PSAD', 'HPGE', 'Mock Board'].map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-xl border transition-all cursor-pointer whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-black border-amber-500 font-bold'
                  : isLight
                  ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] hover:border-amber-600/50'
                  : 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-white hover:border-zinc-700'
              }`}
            >
              {cat === 'ALL' ? 'All Subjects' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* =========================================================================
          VIEW MODE 1: INTERACTIVE MONTH GRID
         ========================================================================= */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 min-w-0 max-w-full">
          {/* Calendar View Container */}
          <div className={`lg:col-span-2 p-3.5 sm:p-6 rounded-3xl border shadow-xl space-y-5 min-w-0 max-w-full overflow-hidden transition-colors ${
            isLight
              ? 'bg-[#fdfbf7] border-[#ded7c8]'
              : 'bg-zinc-900/90 border-zinc-800'
          }`}>
            {/* Calendar Header Nav */}
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4 ${
              isLight ? 'border-[#ded7c8]' : 'border-zinc-800/80'
            }`}>
              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                <h2 className={`text-xl font-extrabold tracking-tight ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                  {monthNames[month]} {year}
                </h2>
                <button
                  onClick={handleToday}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer ${
                    isLight
                      ? 'bg-[#eee8dc] hover:bg-[#e4ded2] text-[#28231d]'
                      : 'bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                >
                  Today
                </button>
              </div>

              {/* Month Quick Jump Tabs & Prev/Next */}
              <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto max-w-full">
                <div className="flex items-center space-x-1 bg-zinc-950/70 p-1 rounded-xl border border-zinc-800 text-[11px] font-mono">
                  <button
                    onClick={() => {
                      setCurrentDate(new Date(2026, 10, 1));
                      setSelectedDateStr('2026-11-01');
                    }}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      month === 10 && year === 2026
                        ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Nov
                  </button>
                  <button
                    onClick={() => {
                      setCurrentDate(new Date(2026, 11, 1));
                      setSelectedDateStr('2026-12-01');
                    }}
                    className={`px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
                      month === 11 && year === 2026
                        ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                        : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    Dec
                  </button>
                </div>

                <button
                  onClick={handlePrevMonth}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] hover:bg-[#eee8dc] text-[#28231d]'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNextMonth}
                  className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                    isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] hover:bg-[#eee8dc] text-[#28231d]'
                      : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-white'
                  }`}
                  title="Next Month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Weekday Headers */}
            <div className={`grid grid-cols-7 gap-1 text-center font-mono text-[10px] sm:text-xs font-bold py-1 min-w-0 max-w-full ${
              isLight ? 'text-[#8c8273]' : 'text-zinc-500'
            }`}>
              {['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'].map((day) => (
                <div key={day} className="py-1 min-w-0 truncate">
                  {day}
                </div>
              ))}
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-1 sm:gap-2 min-w-0 max-w-full">
              {calendarCells.map((cell) => {
                const dayEvents = (eventsByDate[cell.dateStr] || []).filter(
                  (ev) => selectedCategory === 'ALL' || ev.category === selectedCategory
                );
                const dayHours = studyHoursByDate[cell.dateStr] || 0;
                const isSelected = cell.dateStr === selectedDateStr;

                return (
                  <button
                    key={cell.dateStr}
                    onClick={() => setSelectedDateStr(cell.dateStr)}
                    className={`min-h-[64px] sm:min-h-[90px] min-w-0 w-full overflow-hidden p-1 sm:p-2 rounded-xl sm:rounded-2xl border text-left flex flex-col justify-between transition-all duration-200 relative group cursor-pointer hover:-translate-y-0.5 active:scale-[0.98] ${
                      isSelected
                        ? isLight
                          ? 'bg-amber-500/20 border-amber-600 shadow-md ring-2 ring-amber-600'
                          : 'bg-amber-500/15 border-amber-500 shadow-lg ring-2 ring-amber-500'
                        : cell.isCurrentMonth
                        ? isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8] hover:border-amber-600/60 hover:shadow-sm'
                          : 'bg-zinc-950/80 border-zinc-800/80 hover:border-zinc-700 hover:shadow-md'
                        : isLight
                        ? 'bg-[#eee8dc]/30 border-transparent opacity-40 hover:opacity-70'
                        : 'bg-zinc-950/30 border-transparent opacity-40 hover:opacity-70'
                    }`}
                  >
                    {/* Header: Day number + today badge */}
                    <div className="flex items-center justify-between w-full">
                      <span
                        className={`text-xs sm:text-sm font-mono font-bold rounded-lg px-1.5 py-0.5 ${
                          cell.isToday
                            ? 'bg-amber-500 text-black font-extrabold shadow-sm'
                            : isSelected
                            ? isLight
                              ? 'text-amber-800 font-extrabold'
                              : 'text-amber-400 font-extrabold'
                            : isLight
                            ? 'text-[#28231d]'
                            : 'text-zinc-300'
                        }`}
                      >
                        {cell.dayNumber}
                      </span>

                      {/* Study Hours indicator */}
                      {dayHours > 0 && (
                        <span
                          className={`inline-flex items-center text-[10px] font-mono font-bold ${
                            isLight ? 'text-amber-700' : 'text-amber-400'
                          }`}
                          title={`${dayHours} hrs grinded`}
                        >
                          <Flame className="w-2.5 h-2.5 fill-amber-500 mr-0.5" />
                          <span className="hidden sm:inline">{dayHours}h</span>
                        </span>
                      )}
                    </div>

                    {/* Event Badges */}
                    <div className="space-y-1 mt-1 w-full overflow-hidden">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <div
                          key={ev.id}
                          className={`text-[9px] sm:text-[10px] font-mono font-bold truncate px-1 py-0.5 rounded border ${getCategoryColor(
                            ev.category
                          )} ${ev.completed ? 'line-through opacity-50' : ''}`}
                          title={ev.title}
                        >
                          {ev.shortTitle || ev.title}
                        </div>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="text-[9px] font-mono text-zinc-400 text-center font-bold">
                          +{dayEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Quick Legend Bar */}
            <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-zinc-800/60 text-[11px] font-mono text-zinc-400">
              <span className="text-zinc-500 font-bold">Legend:</span>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 rounded-full bg-amber-400" />
                <span>MSTE</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 rounded-full bg-orange-500" />
                <span>PSAD</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 rounded-full bg-yellow-400" />
                <span>HPGE</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span>PRC Weekend Drill</span>
              </div>
              <div className="flex items-center space-x-1">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span>CELE Exam</span>
              </div>
            </div>
          </div>

          {/* Selected Day Agenda & Upcoming Milestones (Right Column) */}
          <div className="space-y-6 min-w-0 max-w-full lg:sticky lg:top-20 lg:self-start lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto overscroll-contain lg:pr-1">
            {/* Selected Date Agenda Card */}
            <div className={`p-4 sm:p-6 rounded-3xl border shadow-xl space-y-4 overflow-hidden max-w-full transition-colors ${
              isLight
                ? 'bg-[#fdfbf7] border-[#ded7c8]'
                : 'bg-zinc-900/90 border-zinc-800'
            }`}>
              <div className={`flex items-center justify-between border-b pb-3 ${
                isLight ? 'border-[#ded7c8]' : 'border-zinc-800/80'
              }`}>
                <div>
                  <span className={`text-[10px] font-mono uppercase font-bold block ${
                    isLight ? 'text-amber-700' : 'text-amber-500'
                  }`}>
                    AGENDA FOR
                  </span>
                  <h3 className={`font-extrabold text-base ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                    {new Date(selectedDateStr + 'T00:00:00').toLocaleDateString('en-US', {
                      weekday: 'short',
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </h3>
                </div>
                <button
                  onClick={() => {
                    setNewEventDate(selectedDateStr);
                    setIsAddModalOpen(true);
                  }}
                  className={`p-1.5 rounded-xl border transition-colors cursor-pointer ${
                    isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] text-amber-700 hover:bg-[#eee8dc]'
                      : 'bg-zinc-950 border-zinc-800 text-amber-400 hover:bg-zinc-800'
                  }`}
                  title="Add event for this date"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {selectedDateEvents.length === 0 ? (
                <div className="py-8 text-center space-y-2">
                  <CalendarIcon className={`w-8 h-8 mx-auto ${isLight ? 'text-[#a89f91]' : 'text-zinc-600'}`} />
                  <p className={`text-xs ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>No events scheduled</p>
                  <button
                    onClick={() => {
                      setNewEventDate(selectedDateStr);
                      setIsAddModalOpen(true);
                    }}
                    className={`text-xs font-mono font-bold hover:underline cursor-pointer ${
                      isLight ? 'text-amber-700' : 'text-amber-400'
                    }`}
                  >
                    + Add Event
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDateEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className={`p-3.5 rounded-2xl border transition-all space-y-2 ${
                        isLight
                          ? ev.completed
                            ? 'bg-[#f5f0e6] border-[#ded7c8]/60 opacity-60'
                            : 'bg-[#f5f0e6] border-[#ded7c8] hover:border-amber-600/40'
                          : ev.completed
                          ? 'bg-zinc-950 border-zinc-800/60 opacity-60'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          onClick={() => toggleCompleteCalendarEvent(ev.id)}
                          className={`mt-0.5 transition-colors cursor-pointer ${
                            isLight
                              ? 'text-[#8c8273] hover:text-amber-700'
                              : 'text-zinc-400 hover:text-amber-400'
                          }`}
                        >
                          {ev.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                          ) : (
                            <Circle className="w-4 h-4" />
                          )}
                        </button>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${getCategoryColor(ev.category)}`}>
                              {ev.category}
                            </span>
                            {ev.time && (
                              <span className="text-[10px] font-mono text-zinc-400 flex items-center space-x-1">
                                <Clock className="w-3 h-3" />
                                <span>{ev.time}</span>
                              </span>
                            )}
                          </div>
                          <h4
                            className={`font-bold text-xs sm:text-sm mt-1 leading-snug ${
                              ev.completed
                                ? 'line-through text-zinc-500'
                                : isLight
                                ? 'text-[#28231d]'
                                : 'text-white'
                            }`}
                          >
                            {ev.title}
                          </h4>
                          {ev.notes && (
                            <p className={`text-[11px] mt-1 line-clamp-3 ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                              {ev.notes}
                            </p>
                          )}
                        </div>
                        <button
                          onClick={() => deleteCalendarEvent(ev.id)}
                          className="text-zinc-600 hover:text-red-400 transition-colors p-1 cursor-pointer"
                          title="Delete event"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Next Milestones Card */}
            <div className={`p-4 sm:p-5 rounded-3xl border shadow-xl space-y-3 overflow-hidden max-w-full transition-colors ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
            }`}>
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h4 className={`font-extrabold text-sm ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                  Upcoming Key Milestones
                </h4>
              </div>
              <div className="space-y-2">
                {calendarEvents
                  .filter((e) => (e.category === 'Mock Board' || e.category === 'CELE Exam') && e.date >= selectedDateStr)
                  .slice(0, 4)
                  .map((ev) => (
                    <div
                      key={ev.id}
                      onClick={() => {
                        setSelectedDateStr(ev.date);
                        const parts = ev.date.split('-');
                        setCurrentDate(new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1));
                      }}
                      className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                        isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8] hover:border-amber-600/40'
                          : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                      }`}
                    >
                      <div className="min-w-0">
                        <span className={`text-[10px] font-mono font-bold block ${
                          isLight ? 'text-amber-800' : 'text-amber-400'
                        }`}>
                          {ev.date}
                        </span>
                        <p className={`text-xs font-bold truncate ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                          {ev.title}
                        </p>
                      </div>
                      <span className={`text-[10px] font-mono px-2 py-0.5 rounded border shrink-0 font-bold ${getCategoryColor(ev.category)}`}>
                        {ev.category}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW MODE 2: CHRONOLOGICAL SYLLABUS FEED
         ========================================================================= */}
      {viewMode === 'feed' && (
        <div className="space-y-6 min-w-0 max-w-full">
          {/* Feed Search Bar & Month Jump Controls */}
          <div className={`p-4 rounded-3xl border shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden max-w-full ${
            isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900/90 border-zinc-800'
          }`}>
            <div className="relative flex-1 min-w-0">
              <Search className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                isLight ? 'text-[#8c8273]' : 'text-zinc-500'
              }`} />
              <input
                type="text"
                placeholder="Search syllabus topics..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-10 pr-4 py-2 rounded-xl text-xs sm:text-sm font-mono border transition-colors ${
                  isLight
                    ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] placeholder-[#8c8273]'
                    : 'bg-zinc-950 border-zinc-800 text-white placeholder-zinc-500 focus:border-amber-500'
                }`}
              />
            </div>

            {/* Quick Month Jump Chips */}
            <div className="flex items-center space-x-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0 text-xs font-mono shrink-0">
              <span className={`text-[11px] font-bold ${isLight ? 'text-[#8c8273]' : 'text-zinc-500'}`}>Jump:</span>
              {[
                { label: "Oct '26", prefix: '2026-10' },
                { label: "Nov '26", prefix: '2026-11' },
                { label: "Dec '26", prefix: '2026-12' },
                { label: "Jan '27", prefix: '2027-01' },
              ].map((m) => (
                <button
                  key={m.prefix}
                  onClick={() => {
                    const el = document.querySelector(`[data-feed-date^="${m.prefix}"]`);
                    if (el) {
                      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  className={`px-2.5 py-1 rounded-xl border text-xs font-mono font-bold transition-all cursor-pointer whitespace-nowrap ${
                    isLight
                      ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] hover:border-amber-600'
                      : 'bg-zinc-950 border-zinc-800 text-zinc-300 hover:text-amber-400 hover:border-amber-500/50'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Feed List of Days */}
          <div className="space-y-5">
            {chronologicalFeedDays.length === 0 ? (
              <div className={`p-12 text-center rounded-3xl border space-y-3 ${
                isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
              }`}>
                <CalendarIcon className="w-8 h-8 mx-auto text-zinc-500" />
                <h3 className="font-extrabold text-sm text-white">No topics found</h3>
                <button
                  onClick={() => {
                    setSearchQuery('');
                    setSelectedCategory('ALL');
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 text-black font-mono font-bold text-xs cursor-pointer"
                >
                  Reset Filter
                </button>
              </div>
            ) : (
              chronologicalFeedDays.map((dayGroup, dayIndex) => {
                const dateObj = new Date(dayGroup.dateStr + 'T00:00:00');
                const isSaturday = dateObj.getDay() === 6;
                const isSunday = dateObj.getDay() === 0;
                const isWeekend = isSaturday || isSunday;

                return (
                  <div
                    key={dayGroup.dateStr}
                    data-feed-date={dayGroup.dateStr}
                    className={`p-4 sm:p-6 rounded-3xl border shadow-xl transition-all space-y-4 scroll-mt-20 overflow-hidden max-w-full ${
                      isWeekend
                        ? isLight
                          ? 'bg-[#fbf7ee] border-amber-500/40'
                          : 'bg-gradient-to-r from-zinc-900 to-zinc-900/90 border-amber-500/30'
                        : isLight
                        ? 'bg-[#fdfbf7] border-[#ded7c8]'
                        : 'bg-zinc-900/90 border-zinc-800'
                    }`}
                  >
                    {/* Day Group Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 border-zinc-800/80">
                      <div className="flex items-center space-x-3">
                        <span className={`px-2.5 py-1 rounded-xl text-xs font-mono font-extrabold ${
                          isWeekend
                            ? 'bg-amber-500 text-black shadow-sm'
                            : isLight
                            ? 'bg-[#eee8dc] text-[#28231d]'
                            : 'bg-zinc-800 text-zinc-300'
                        }`}>
                          Day #{dayIndex + 1}
                        </span>
                        <div>
                          <h3 className={`font-black text-sm sm:text-base ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                            {dateObj.toLocaleDateString('en-US', {
                              weekday: 'long',
                              month: 'long',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </h3>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 text-[11px] font-mono">
                        {isWeekend && (
                          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold">
                            PRC Drill
                          </span>
                        )}
                        <button
                          onClick={() => {
                            setSelectedDateStr(dayGroup.dateStr);
                            const parts = dayGroup.dateStr.split('-');
                            setCurrentDate(new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, 1));
                            setViewMode('grid');
                          }}
                          className="px-2 py-1 rounded-lg text-amber-400 hover:underline cursor-pointer"
                        >
                          View in Calendar →
                        </button>
                      </div>
                    </div>

                    {/* Shifts Grid for this day */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {dayGroup.events.map((ev) => (
                        <div
                          key={ev.id}
                          className={`p-3.5 rounded-2xl border flex flex-col justify-between transition-all ${
                            isLight
                              ? ev.completed
                                ? 'bg-[#f5f0e6] border-[#ded7c8]/60 opacity-60'
                                : 'bg-[#f5f0e6] border-[#ded7c8] hover:border-amber-600/40'
                              : ev.completed
                              ? 'bg-zinc-950 border-zinc-800/60 opacity-60'
                              : 'bg-zinc-950 border-zinc-800 hover:border-zinc-700'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between">
                              <span className={`text-[10px] font-mono px-2 py-0.5 rounded border font-bold ${getCategoryColor(ev.category)}`}>
                                {ev.category}
                              </span>
                              <button
                                onClick={() => toggleCompleteCalendarEvent(ev.id)}
                                className="cursor-pointer"
                              >
                                {ev.completed ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                                ) : (
                                  <Circle className="w-4 h-4 text-zinc-500 hover:text-amber-400" />
                                )}
                              </button>
                            </div>

                            {ev.time && (
                              <div className="text-[11px] font-mono text-zinc-400 flex items-center space-x-1">
                                <Clock className="w-3 h-3 text-amber-400" />
                                <span className="font-bold">{ev.time}</span>
                              </div>
                            )}

                            <h4 className={`font-bold text-xs leading-snug ${
                              ev.completed ? 'line-through text-zinc-500' : isLight ? 'text-[#28231d]' : 'text-white'
                            }`}>
                              {ev.title}
                            </h4>

                            {ev.notes && (
                              <p className={`text-[11px] leading-relaxed ${isLight ? 'text-[#6e6558]' : 'text-zinc-400'}`}>
                                {ev.notes}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* Add Event Modal */}
      {isAddModalOpen && (
        <div
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsAddModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 landscape:p-2 overflow-y-auto"
        >
          <SwipeableModalCard
            onClose={() => setIsAddModalOpen(false)}
            isLight={isLight}
            className={`w-full max-w-lg landscape:max-w-4xl md:max-w-3xl rounded-3xl border shadow-2xl overflow-hidden animate-scaleIn transition-colors max-h-[96vh] overflow-y-auto ${
              isLight ? 'bg-[#fdfbf7] border-[#ded7c8]' : 'bg-zinc-900 border-zinc-800'
            }`}
          >
            <div className={`p-4 sm:p-5 landscape:p-3.5 border-b flex items-center justify-between ${
              isLight ? 'border-[#ded7c8]' : 'border-zinc-800'
            }`}>
              <div className="flex items-center space-x-2.5">
                <div className="p-1.5 sm:p-2 rounded-xl bg-amber-500/10 text-amber-500 border border-amber-500/30">
                  <CalendarIcon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                  <h3 className={`font-extrabold text-base sm:text-lg ${isLight ? 'text-[#28231d]' : 'text-white'}`}>
                    Add Review Event
                  </h3>
                  <p className="text-[10px] font-mono text-zinc-400">Exam schedule &bull; Instant view without scrolling in landscape</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="p-1.5 sm:p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveNewEvent} className="p-4 sm:p-6 landscape:p-4 space-y-4 landscape:space-y-2.5">
              <div className="grid grid-cols-1 landscape:grid-cols-2 md:grid-cols-2 gap-3.5 landscape:gap-4">
                {/* Left Column: Title & Timing */}
                <div className="space-y-3 landscape:space-y-2">
                  <div>
                    <label className="text-xs font-mono text-zinc-400 block mb-1 font-bold">Event Title</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Preboards Exam #1"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      className={`w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-sm font-mono transition-colors ${
                        isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] focus:border-amber-600'
                          : 'bg-zinc-950 border-zinc-800 text-white focus:border-amber-500'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-mono text-zinc-400 block mb-1 font-bold">Date</label>
                      <input
                        type="date"
                        required
                        value={newEventDate}
                        onChange={(e) => setNewEventDate(e.target.value)}
                        className={`w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-mono transition-colors ${
                          isLight
                            ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] focus:border-amber-600'
                            : 'bg-zinc-950 border-zinc-800 text-white focus:border-amber-500'
                        }`}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-mono text-zinc-400 block mb-1 font-bold">Time (Optional)</label>
                      <input
                        type="time"
                        value={newEventTime}
                        onChange={(e) => setNewEventTime(e.target.value)}
                        className={`w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-mono transition-colors ${
                          isLight
                            ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] focus:border-amber-600'
                            : 'bg-zinc-950 border-zinc-800 text-white focus:border-amber-500'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="text-xs font-mono text-zinc-400 block mb-1 font-bold">Category</label>
                      <select
                        value={newEventCategory}
                        onChange={(e) => setNewEventCategory(e.target.value as CalendarEvent['category'])}
                        className={`w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-mono transition-colors ${
                          isLight
                            ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] focus:border-amber-600'
                            : 'bg-zinc-950 border-zinc-800 text-white focus:border-amber-500'
                        }`}
                      >
                        <option value="Mock Board">Mock Board</option>
                        <option value="PSAD">PSAD</option>
                        <option value="HPGE">HPGE</option>
                        <option value="MSTE">MSTE</option>
                        <option value="CELE Exam">CELE Exam</option>
                        <option value="Review Center">Review Center</option>
                        <option value="General">General</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-mono text-zinc-400 block mb-1 font-bold">Priority</label>
                      <select
                        value={newEventPriority}
                        onChange={(e) => setNewEventPriority(e.target.value as CalendarEvent['priority'])}
                        className={`w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-mono transition-colors ${
                          isLight
                            ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] focus:border-amber-600'
                            : 'bg-zinc-950 border-zinc-800 text-white focus:border-amber-500'
                        }`}
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Right Column: Notes & Save */}
                <div className="space-y-3 landscape:space-y-2 flex flex-col justify-between">
                  <div>
                    <label className="text-xs font-mono text-zinc-400 block mb-1 font-bold">Notes</label>
                    <textarea
                      rows={3}
                      placeholder="Notes (optional, e.g. bring calculator & scale)"
                      value={newEventNotes}
                      onChange={(e) => setNewEventNotes(e.target.value)}
                      className={`w-full px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border text-xs sm:text-sm font-mono transition-colors resize-none ${
                        isLight
                          ? 'bg-[#f5f0e6] border-[#ded7c8] text-[#28231d] focus:border-amber-600'
                          : 'bg-zinc-950 border-zinc-800 text-white focus:border-amber-500'
                      }`}
                    />
                  </div>

                  <div className="flex items-center justify-end space-x-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setIsAddModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl text-xs font-mono text-zinc-400 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black font-extrabold text-xs font-mono shadow-lg shadow-amber-500/20 cursor-pointer transition-transform hover:scale-[1.02] active:scale-[0.98]"
                    >
                      Save Event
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
