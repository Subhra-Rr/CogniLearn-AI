import React, { useState, useRef, useEffect } from 'react';
import {
  Brain,
  GraduationCap,
  Sparkles,
  Database,
  Menu,
  X,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Layers,
  Flame,
  Trophy,
  Calendar,
  Zap,
  TrendingUp,
  Clock,
  Award,
  Sun,
  Moon,
} from 'lucide-react';
import { Course, UserRole } from '../types';
import { useActivity } from '../context/ActivityContext';
import { useTheme } from '../context/ThemeContext';

interface NavbarProps {
  currentRole: UserRole;
  onRoleChange: (role: UserRole) => void;
  courses: Course[];
  selectedCourseId: string;
  onCourseSelect: (courseId: string) => void;
  onOpenSchemaModal: () => void;
  activeView: 'course' | 'quiz-creator' | 'analytics' | 'leaderboard';
  setActiveView: (view: 'course' | 'quiz-creator' | 'analytics' | 'leaderboard') => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentRole,
  onRoleChange,
  courses,
  selectedCourseId,
  onCourseSelect,
  onOpenSchemaModal,
  activeView,
  setActiveView,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [courseDropdownOpen, setCourseDropdownOpen] = useState(false);
  const [streakPopoverOpen, setStreakPopoverOpen] = useState(false);
  const streakRef = useRef<HTMLDivElement>(null);

  const { theme, toggleTheme } = useTheme();

  const {
    streakDays,
    longestStreak,
    totalXp,
    level,
    activities,
    weeklyActivity,
    todayCompletedCount,
    logActivity,
  } = useActivity();

  const activeCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];

  // Close streak popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (streakRef.current && !streakRef.current.contains(event.target as Node)) {
        setStreakPopoverOpen(false);
      }
    }
    if (streakPopoverOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [streakPopoverOpen]);

  return (
    <header
      id="main-app-header"
      className="sticky top-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white select-none transition-colors duration-200"
    >
      <div className="max-w-7xl mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        {/* Brand & Logo */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            id="nav-brand-logo"
            onClick={() => setActiveView('course')}
            className="flex items-center gap-2.5 text-left group transition-transform active:scale-95 min-h-[44px]"
          >
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:shadow-indigo-500/40 transition-shadow shrink-0">
              <Brain className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-1.5 font-bold tracking-tight text-sm sm:text-base bg-gradient-to-r from-slate-900 via-indigo-950 to-indigo-800 dark:from-white dark:via-slate-100 dark:to-sky-200 bg-clip-text text-transparent">
                CogniLearn
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-semibold border border-indigo-500/20 dark:border-indigo-500/30">
                  AI
                </span>
              </div>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium hidden md:block">
                Assessment Platform
              </p>
            </div>
          </button>

          {/* Course Selector Dropdown */}
          <div className="relative hidden md:block">
            <button
              id="nav-course-selector-btn"
              onClick={() => setCourseDropdownOpen(!courseDropdownOpen)}
              className="flex items-center gap-2 text-xs bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-lg px-3 py-2 text-slate-800 dark:text-slate-200 font-medium transition min-h-[44px]"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span className="max-w-[170px] truncate">{activeCourse?.title || 'Select Course'}</span>
              <ChevronDown className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
            </button>

            {courseDropdownOpen && (
              <div
                id="nav-course-dropdown-menu"
                className="absolute left-0 mt-2 w-72 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-900 dark:text-slate-100"
              >
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2 py-1 uppercase tracking-wider">
                  Available Courses
                </div>
                {courses.map((course) => (
                  <button
                    key={course.id}
                    id={`nav-course-option-${course.id}`}
                    onClick={() => {
                      onCourseSelect(course.id);
                      setCourseDropdownOpen(false);
                    }}
                    className={`w-full text-left p-2 rounded-xl text-xs flex items-start gap-2.5 transition min-h-[44px] ${
                      course.id === selectedCourseId
                        ? 'bg-indigo-50 dark:bg-indigo-600/20 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-500/30'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400 mt-0.5 shrink-0" />
                    <div>
                      <div className="font-semibold line-clamp-1">{course.title}</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">{course.category}</div>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Center / Navigation Links */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100 dark:bg-slate-950/70 p-1 rounded-xl border border-slate-200 dark:border-slate-800/80 text-xs font-medium">
          <button
            id="nav-tab-course"
            onClick={() => setActiveView('course')}
            className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition min-h-[38px] ${
              activeView === 'course'
                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Course Player
          </button>

          <button
            id="nav-tab-leaderboard"
            onClick={() => setActiveView('leaderboard')}
            className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition min-h-[38px] ${
              activeView === 'leaderboard'
                ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
            Leaderboard
          </button>

          {(currentRole === 'INSTRUCTOR' || currentRole === 'ADMIN') && (
            <button
              id="nav-tab-quiz-creator"
              onClick={() => setActiveView('quiz-creator')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition min-h-[38px] ${
                activeView === 'quiz-creator'
                  ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-300" />
              AI Quiz Generator
            </button>
          )}

          {(currentRole === 'INSTRUCTOR' || currentRole === 'ADMIN') && (
            <button
              id="nav-tab-analytics"
              onClick={() => setActiveView('analytics')}
              className={`px-3 py-2 rounded-lg flex items-center gap-1.5 transition min-h-[38px] ${
                activeView === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-sky-500 dark:text-sky-400" />
              Analytics
            </button>
          )}
        </nav>

        {/* Right Actions, Streak Counter, Theme Toggle & Role Switcher */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* DAILY STUDY STREAK COUNTER (Interactive Popover) */}
          <div className="relative" ref={streakRef}>
            <button
              id="nav-streak-counter-btn"
              onClick={() => setStreakPopoverOpen(!streakPopoverOpen)}
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl border font-bold text-xs transition active:scale-95 min-h-[44px] ${
                streakDays > 0
                  ? 'bg-gradient-to-r from-amber-100 to-amber-50 dark:from-amber-950/60 dark:to-slate-900 border-amber-300 dark:border-amber-500/50 text-amber-900 dark:text-amber-300 shadow-sm dark:shadow-amber-950/40 hover:border-amber-400'
                  : 'bg-slate-100 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
              title="View Daily Study Streak & Activity Log"
            >
              <Flame className="w-4 h-4 fill-amber-500 text-amber-500 dark:fill-amber-400 dark:text-amber-400 animate-pulse" />
              <span className="tabular-nums font-black">{streakDays}</span>
              <span className="hidden sm:inline text-[11px] font-semibold text-amber-800 dark:text-amber-200/90">
                {streakDays === 1 ? 'Day' : 'Days'}
              </span>
            </button>

            {/* Streak Popover Menu */}
            {streakPopoverOpen && (
              <div
                id="nav-streak-popover-menu"
                className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2 duration-150 text-slate-900 dark:text-slate-100"
              >
                {/* Popover Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-500/30">
                      <Flame className="w-4 h-4 fill-amber-500 dark:fill-amber-400" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{streakDays}-Day Active Streak</span>
                        <span className="text-[10px] px-1.5 py-0.2 rounded bg-amber-500/10 dark:bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold border border-amber-500/20">
                          Lvl {level}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        Longest Record: {longestStreak} Days • {totalXp} Total XP
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => setStreakPopoverOpen(false)}
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-white p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Weekly Calendar Tracker */}
                <div className="my-3 bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800/80 rounded-2xl p-3">
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 mb-2 font-semibold">
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3 text-indigo-500 dark:text-indigo-400" /> This Week's Momentum
                    </span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                      {todayCompletedCount > 0 ? '✓ Goal Met Today' : '⏳ Study Today'}
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 text-center">
                    {weeklyActivity.map((day) => (
                      <div
                        key={day.day}
                        className={`flex flex-col items-center py-1.5 rounded-xl text-[10px] transition ${
                          day.isToday
                            ? 'ring-2 ring-indigo-500 bg-white dark:bg-slate-800/90 shadow-sm'
                            : 'bg-slate-200/60 dark:bg-slate-900/60'
                        }`}
                      >
                        <span className="text-slate-500 dark:text-slate-400 font-medium text-[9px]">{day.day}</span>
                        <div className="mt-1">
                          {day.active ? (
                            <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-500 dark:text-amber-400 flex items-center justify-center border border-amber-500/40">
                              <Flame className="w-3 h-3 fill-amber-500 dark:fill-amber-400" />
                            </div>
                          ) : (
                            <div className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-800 border border-slate-300 dark:border-slate-700/60 text-slate-400 dark:text-slate-500 flex items-center justify-center text-[9px]">
                              •
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* UserActivity Table Records (Recent Activities) */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between px-1">
                    <span>Recent Activity Log</span>
                    <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-medium">
                      UserActivity Table
                    </span>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 divide-y divide-slate-100 dark:divide-slate-800/40">
                    {activities.slice(0, 4).map((activity) => (
                      <div
                        key={activity.id}
                        className="pt-1.5 first:pt-0 flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold text-slate-800 dark:text-slate-200 line-clamp-1">
                            {activity.title}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {activity.details}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span className="text-[10px] font-bold text-amber-700 dark:text-amber-400 px-1.5 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                            +{activity.xpEarned} XP
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Quick Log Action */}
                <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      logActivity({
                        activityType: 'FLASHCARDS_REVIEWED',
                        title: 'Completed 5-min Focused Review',
                        details: 'Strengthened memory retention on system concepts.',
                        xpEarned: 40,
                      });
                    }}
                    className="w-full text-center py-2 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition active:scale-95 min-h-[40px] flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/30"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    Log Quick Study Activity
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* GLOBAL DARK / LIGHT THEME TOGGLE BUTTON */}
          <button
            id="nav-theme-toggle-btn"
            onClick={toggleTheme}
            className="flex items-center justify-center p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 transition active:scale-95 min-h-[44px] min-w-[44px]"
            title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            aria-label={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          >
            {theme === 'dark' ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-indigo-600" />
            )}
          </button>

          {/* Prisma Schema & Architecture Button */}
          <button
            id="nav-view-schema-btn"
            onClick={onOpenSchemaModal}
            className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/80 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-xl transition min-h-[44px]"
            title="Inspect Prisma Schema & DB Entities"
          >
            <Database className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="hidden sm:inline">Schema</span>
          </button>

          {/* Role Switcher Pill */}
          <div
            id="nav-role-switcher-container"
            className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs min-h-[44px]"
          >
            {(['STUDENT', 'INSTRUCTOR', 'ADMIN'] as UserRole[]).map((role) => (
              <button
                key={role}
                id={`role-switch-${role.toLowerCase()}`}
                onClick={() => onRoleChange(role)}
                className={`px-2 sm:px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition min-h-[36px] ${
                  currentRole === role
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {role === 'STUDENT' ? 'Student' : role === 'INSTRUCTOR' ? 'Instructor' : 'Admin'}
              </button>
            ))}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            id="nav-mobile-menu-toggle"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Open Navigation Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div
          id="nav-mobile-drawer"
          className="lg:hidden bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 p-4 space-y-3 animate-in slide-in-from-top-2 duration-150 text-slate-900 dark:text-slate-100 shadow-xl"
        >
          {/* Mobile Theme Toggle Button */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700">
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              {theme === 'dark' ? (
                <Moon className="w-4 h-4 text-indigo-400" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span>Appearance ({theme === 'dark' ? 'Dark' : 'Light'})</span>
            </span>
            <button
              id="nav-mobile-theme-toggle"
              onClick={toggleTheme}
              className="px-3 py-1.5 rounded-lg text-xs font-bold bg-indigo-600 text-white flex items-center gap-1.5 shadow-sm active:scale-95"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Switch to Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Switch to Dark</span>
                </>
              )}
            </button>
          </div>

          <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
            Switch Course
          </div>
          <div className="grid gap-1">
            {courses.map((course) => (
              <button
                key={course.id}
                onClick={() => {
                  onCourseSelect(course.id);
                  setMobileMenuOpen(false);
                }}
                className={`w-full text-left p-3 rounded-xl text-xs flex items-center justify-between min-h-[44px] ${
                  course.id === selectedCourseId
                    ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                    : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/50 hover:bg-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span className="truncate">{course.title}</span>
                {course.id === selectedCourseId && <CheckCircle2 className="w-4 h-4 text-white" />}
              </button>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid gap-2">
            <button
              onClick={() => {
                setActiveView('course');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-3 px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-2.5 min-h-[44px]"
            >
              <BookOpen className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Course Player &amp; Assessment
            </button>

            <button
              onClick={() => {
                setActiveView('leaderboard');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-3 px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-2.5 min-h-[44px]"
            >
              <Trophy className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              Student Leaderboard
            </button>

            {(currentRole === 'INSTRUCTOR' || currentRole === 'ADMIN') && (
              <button
                onClick={() => {
                  setActiveView('quiz-creator');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-3 px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-2.5 min-h-[44px]"
              >
                <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                AI Quiz Generator
              </button>
            )}

            {(currentRole === 'INSTRUCTOR' || currentRole === 'ADMIN') && (
              <button
                onClick={() => {
                  setActiveView('analytics');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-3 px-3 rounded-xl text-xs font-medium text-slate-800 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center gap-2.5 min-h-[44px]"
              >
                <GraduationCap className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                Instructor Analytics
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
