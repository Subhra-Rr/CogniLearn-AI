import React, { useState } from 'react';
import {
  Trophy,
  Medal,
  Flame,
  Award,
  Search,
  Filter,
  CheckCircle2,
  TrendingUp,
  Sparkles,
  UserCheck,
  ChevronRight,
  Zap,
  GraduationCap,
} from 'lucide-react';
import { Course, LeaderboardEntry } from '../types';
import { useActivity } from '../context/ActivityContext';

interface StudentLeaderboardProps {
  courses: Course[];
  onSelectCourse?: (courseId: string) => void;
  onClose?: () => void;
}

const MOCK_LEADERBOARD: LeaderboardEntry[] = [
  {
    rank: 1,
    userId: 'user-top-1',
    name: 'Maya Lin',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80',
    totalScore: 980,
    quizzesPassed: 14,
    quizzesAttempted: 14,
    averageScorePct: 98.5,
    streakDays: 12,
    xp: 2450,
    topBadge: 'Schema Master',
    level: 'Lvl 10 Grandmaster',
    recentCourseTitle: 'Full-Stack AI Architecture & Assessment',
  },
  {
    rank: 2,
    userId: 'user-curr-1', // Active logged in user
    name: 'You (Alex Vance)',
    avatarUrl: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
    totalScore: 910,
    quizzesPassed: 11,
    quizzesAttempted: 12,
    averageScorePct: 94.2,
    streakDays: 5,
    xp: 1890,
    topBadge: 'Semantic Prodigy',
    level: 'Lvl 8 Architect',
    recentCourseTitle: 'Full-Stack AI Architecture & Assessment',
  },
  {
    rank: 3,
    userId: 'user-top-3',
    name: 'Marcus Thorne',
    avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    totalScore: 865,
    quizzesPassed: 10,
    quizzesAttempted: 11,
    averageScorePct: 91.8,
    streakDays: 8,
    xp: 1620,
    topBadge: 'Attention Guru',
    level: 'Lvl 7 Scholar',
    recentCourseTitle: 'Deep Learning Foundations',
  },
  {
    rank: 4,
    userId: 'user-top-4',
    name: 'Elena Rostova',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=200&q=80',
    totalScore: 820,
    quizzesPassed: 9,
    quizzesAttempted: 10,
    averageScorePct: 89.0,
    streakDays: 4,
    xp: 1480,
    topBadge: 'Flashcard Ace',
    level: 'Lvl 6 Specialist',
    recentCourseTitle: 'Full-Stack AI Architecture & Assessment',
  },
  {
    rank: 5,
    userId: 'user-top-5',
    name: 'David Kim',
    avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    totalScore: 780,
    quizzesPassed: 8,
    quizzesAttempted: 9,
    averageScorePct: 87.5,
    streakDays: 6,
    xp: 1350,
    topBadge: 'Rubric Specialist',
    level: 'Lvl 6 Specialist',
    recentCourseTitle: 'Deep Learning Foundations',
  },
  {
    rank: 6,
    userId: 'user-top-6',
    name: 'Sarah Jenkins',
    avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
    totalScore: 740,
    quizzesPassed: 8,
    quizzesAttempted: 10,
    averageScorePct: 85.0,
    streakDays: 3,
    xp: 1210,
    topBadge: 'Socratic Thinker',
    level: 'Lvl 5 Practitioner',
    recentCourseTitle: 'Full-Stack AI Architecture & Assessment',
  },
  {
    rank: 7,
    userId: 'user-top-7',
    name: 'Liam O’Connor',
    avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=200&q=80',
    totalScore: 690,
    quizzesPassed: 7,
    quizzesAttempted: 8,
    averageScorePct: 83.2,
    streakDays: 5,
    xp: 1100,
    topBadge: 'Speed Solver',
    level: 'Lvl 5 Practitioner',
    recentCourseTitle: 'Deep Learning Foundations',
  },
];

export const StudentLeaderboard: React.FC<StudentLeaderboardProps> = ({
  courses,
  onSelectCourse,
}) => {
  const { streakDays, totalXp } = useActivity();
  const [selectedTimeframe, setSelectedTimeframe] = useState<'all' | 'weekly' | 'daily'>('all');
  const [selectedCourseFilter, setSelectedCourseFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Dynamically reflect current user's active streak & XP in leaderboard
  const enrichedLeaderboard = MOCK_LEADERBOARD.map((item) => {
    if (item.userId === 'user-curr-1') {
      return {
        ...item,
        streakDays,
        xp: Math.max(item.xp, totalXp),
      };
    }
    return item;
  });

  const filteredEntries = enrichedLeaderboard.filter((entry) => {
    const matchesSearch =
      entry.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.topBadge.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.level.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesCourse =
      selectedCourseFilter === 'all' ||
      (selectedCourseFilter === 'ai-arch' && entry.recentCourseTitle?.includes('Architecture')) ||
      (selectedCourseFilter === 'dl' && entry.recentCourseTitle?.includes('Deep Learning'));

    return matchesSearch && matchesCourse;
  });

  const currentUserEntry = enrichedLeaderboard.find((e) => e.userId === 'user-curr-1');
  const topThree = enrichedLeaderboard.slice(0, 3);

  return (
    <div
      id="student-leaderboard-container"
      className="p-3 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full text-slate-900 dark:text-white space-y-6 animate-in fade-in duration-150 pb-16"
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-100 via-indigo-50/50 to-slate-100 dark:from-slate-900 dark:via-indigo-950/60 dark:to-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-5 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-sm">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/30">
              <Trophy className="w-5 h-5" />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              Gamified Assessment Rankings
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-slate-900 dark:text-slate-100">
            Student Leaderboard &amp; Mastery Arena
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed">
            Compete with fellow engineers on quiz completion, rubric accuracy, and daily study streaks.
            Rankings update dynamically from verified assessment attempts.
          </p>
        </div>

        {/* User Current Standing Card */}
        {currentUserEntry && (
          <div className="w-full md:w-auto bg-white dark:bg-slate-900/90 border border-indigo-200 dark:border-indigo-500/40 rounded-2xl p-4 sm:p-5 flex items-center gap-4 shrink-0 shadow-lg shadow-indigo-500/5 dark:shadow-indigo-950/40">
            <div className="relative">
              <img
                src={currentUserEntry.avatarUrl}
                alt={currentUserEntry.name}
                className="w-14 h-14 rounded-2xl object-cover border-2 border-indigo-500"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-indigo-600 text-white text-[11px] font-black flex items-center justify-center border-2 border-white dark:border-slate-900 shadow">
                #{currentUserEntry.rank}
              </span>
            </div>
            <div>
              <div className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                Your Current Standing
              </div>
              <div className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <span>Rank #{currentUserEntry.rank}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold border border-emerald-500/30">
                  Top 5%
                </span>
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-3 font-medium">
                <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 dark:fill-amber-400" /> {currentUserEntry.streakDays}d Streak
                </span>
                <span>•</span>
                <span className="text-indigo-600 dark:text-indigo-300 font-bold">{currentUserEntry.xp} XP</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
        {/* Rank 2 (Silver) */}
        {topThree[1] && (
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 flex flex-col items-center text-center relative overflow-hidden order-2 md:order-1 shadow-sm hover:border-slate-400 dark:hover:border-slate-600 transition">
            <div className="absolute top-3 right-3 text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border border-slate-200 dark:border-slate-700">
              🥈 2nd Place
            </div>
            <img
              src={topThree[1].avatarUrl}
              alt={topThree[1].name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-400 shadow-md mb-3"
              referrerPolicy="no-referrer"
            />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{topThree[1].name}</h3>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">{topThree[1].level}</span>
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 w-full grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Avg Score</div>
                <div className="font-bold text-slate-800 dark:text-slate-200">{topThree[1].averageScorePct}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Streak</div>
                <div className="font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-0.5">
                  <Flame className="w-3 h-3 fill-amber-500 dark:fill-amber-400" /> {topThree[1].streakDays}d
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Total XP</div>
                <div className="font-bold text-indigo-600 dark:text-indigo-300">{topThree[1].xp}</div>
              </div>
            </div>
          </div>
        )}

        {/* Rank 1 (Gold) */}
        {topThree[0] && (
          <div className="bg-gradient-to-b from-amber-50 via-white to-amber-50/20 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900 border-2 border-amber-400 dark:border-amber-500/60 rounded-3xl p-6 flex flex-col items-center text-center relative overflow-hidden order-1 md:order-2 shadow-xl shadow-amber-500/10 dark:shadow-amber-950/30 transform md:-translate-y-2">
            <div className="absolute top-3 right-3 text-xs px-2.5 py-1 rounded-full bg-amber-500/20 dark:bg-amber-500/30 text-amber-800 dark:text-amber-300 font-black border border-amber-400 dark:border-amber-500/50 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5 fill-amber-500 dark:fill-amber-300" /> 1st Champion
            </div>
            <div className="relative mb-3">
              <img
                src={topThree[0].avatarUrl}
                alt={topThree[0].name}
                className="w-20 h-20 rounded-3xl object-cover border-2 border-amber-400 shadow-xl"
                referrerPolicy="no-referrer"
              />
              <span className="absolute -bottom-2 inset-x-0 mx-auto w-fit px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-black uppercase tracking-wider shadow">
                Leader
              </span>
            </div>
            <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 mt-1">{topThree[0].name}</h3>
            <span className="text-xs text-amber-600 dark:text-amber-400 font-semibold mt-0.5">{topThree[0].topBadge}</span>
            <div className="mt-4 pt-3 border-t border-amber-200 dark:border-slate-800 w-full grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Accuracy</div>
                <div className="font-bold text-emerald-600 dark:text-emerald-400">{topThree[0].averageScorePct}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Streak</div>
                <div className="font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-0.5">
                  <Flame className="w-3.5 h-3.5 fill-amber-500 dark:fill-amber-400" /> {topThree[0].streakDays}d
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Total XP</div>
                <div className="font-bold text-amber-700 dark:text-amber-300">{topThree[0].xp}</div>
              </div>
            </div>
          </div>
        )}

        {/* Rank 3 (Bronze) */}
        {topThree[2] && (
          <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-5 flex flex-col items-center text-center relative overflow-hidden order-3 md:order-3 shadow-sm hover:border-slate-400 dark:hover:border-slate-600 transition">
            <div className="absolute top-3 right-3 text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-amber-700 dark:text-amber-500 font-bold border border-amber-300 dark:border-amber-700/40">
              🥉 3rd Place
            </div>
            <img
              src={topThree[2].avatarUrl}
              alt={topThree[2].name}
              className="w-16 h-16 rounded-2xl object-cover border-2 border-amber-600/70 shadow-md mb-3"
              referrerPolicy="no-referrer"
            />
            <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100">{topThree[2].name}</h3>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold mt-0.5">{topThree[2].level}</span>
            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 w-full grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Avg Score</div>
                <div className="font-bold text-slate-800 dark:text-slate-200">{topThree[2].averageScorePct}%</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Streak</div>
                <div className="font-bold text-amber-600 dark:text-amber-400 flex items-center justify-center gap-0.5">
                  <Flame className="w-3 h-3 fill-amber-500 dark:fill-amber-400" /> {topThree[2].streakDays}d
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400">Total XP</div>
                <div className="font-bold text-indigo-600 dark:text-indigo-300">{topThree[2].xp}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 p-3 rounded-2xl shadow-xs">
        {/* Search */}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search student or badge..."
            className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition min-h-[40px]"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          <div className="flex items-center bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs shrink-0">
            <button
              onClick={() => setSelectedTimeframe('all')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                selectedTimeframe === 'all'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              All Time
            </button>
            <button
              onClick={() => setSelectedTimeframe('weekly')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                selectedTimeframe === 'weekly'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              This Week
            </button>
          </div>

          <select
            value={selectedCourseFilter}
            onChange={(e) => setSelectedCourseFilter(e.target.value)}
            className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-indigo-500 transition min-h-[40px] shrink-0"
          >
            <option value="all">All Courses</option>
            <option value="ai-arch">AI Architecture</option>
            <option value="dl">Deep Learning</option>
          </select>
        </div>
      </div>

      {/* Rankings Table / List */}
      <div className="bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 dark:bg-slate-950/80 text-slate-500 dark:text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-bold">Rank</th>
                <th className="py-3.5 px-4 font-bold">Student</th>
                <th className="py-3.5 px-4 font-bold hidden sm:table-cell">Top Badge</th>
                <th className="py-3.5 px-4 font-bold text-center">Quizzes</th>
                <th className="py-3.5 px-4 font-bold text-center">Avg Accuracy</th>
                <th className="py-3.5 px-4 font-bold text-center">Daily Streak</th>
                <th className="py-3.5 px-4 font-bold text-right">Total XP</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-medium">
              {filteredEntries.map((entry) => {
                const isCurrent = entry.userId === 'user-curr-1';
                return (
                  <tr
                    key={entry.userId}
                    className={`transition-colors ${
                      isCurrent
                        ? 'bg-indigo-50 dark:bg-indigo-600/15 text-slate-900 dark:text-white font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {/* Rank */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {entry.rank === 1 && (
                          <span className="w-6 h-6 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-bold flex items-center justify-center border border-amber-500/40">
                            1
                          </span>
                        )}
                        {entry.rank === 2 && (
                          <span className="w-6 h-6 rounded-full bg-slate-200 dark:bg-slate-500/20 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-center border border-slate-300 dark:border-slate-400/40">
                            2
                          </span>
                        )}
                        {entry.rank === 3 && (
                          <span className="w-6 h-6 rounded-full bg-amber-100 dark:bg-amber-800/30 text-amber-800 dark:text-amber-500 font-bold flex items-center justify-center border border-amber-300 dark:border-amber-700/40">
                            3
                          </span>
                        )}
                        {entry.rank > 3 && (
                          <span className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold flex items-center justify-center">
                            {entry.rank}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Student Info */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={entry.avatarUrl}
                          alt={entry.name}
                          className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <div className="font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                            <span>{entry.name}</span>
                            {isCurrent && (
                              <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-600 text-white font-bold">
                                YOU
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">{entry.level}</div>
                        </div>
                      </div>
                    </td>

                    {/* Top Badge */}
                    <td className="py-3.5 px-4 hidden sm:table-cell">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-300 font-semibold">
                        <Award className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                        {entry.topBadge}
                      </span>
                    </td>

                    {/* Quizzes */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-slate-800 dark:text-slate-200 font-bold">{entry.quizzesPassed}</span>
                      <span className="text-slate-400 dark:text-slate-500 text-[10px]"> / {entry.quizzesAttempted}</span>
                    </td>

                    {/* Accuracy */}
                    <td className="py-3.5 px-4 text-center">
                      <span
                        className={`font-bold px-2 py-0.5 rounded ${
                          entry.averageScorePct >= 90
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                            : 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                        }`}
                      >
                        {entry.averageScorePct}%
                      </span>
                    </td>

                    {/* Streak */}
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-600 dark:text-amber-400">
                        <Flame className="w-3.5 h-3.5 fill-amber-500 dark:fill-amber-400" />
                        {entry.streakDays}d
                      </span>
                    </td>

                    {/* Total XP */}
                    <td className="py-3.5 px-4 text-right">
                      <span className="font-black text-indigo-600 dark:text-indigo-400 text-sm">{entry.xp}</span>
                      <span className="text-[10px] text-slate-400 dark:text-slate-500 block">XP</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
