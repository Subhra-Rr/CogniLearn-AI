import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { UserActivity, ActivityType } from '../types';
import { useToast } from './ToastContext';

interface ActivityContextType {
  streakDays: number;
  longestStreak: number;
  totalXp: number;
  level: number;
  activities: UserActivity[];
  weeklyActivity: { day: string; date: string; active: boolean; isToday: boolean }[];
  todayCompletedCount: number;
  logActivity: (params: {
    activityType: ActivityType;
    title: string;
    details?: string;
    xpEarned?: number;
  }) => void;
  resetDailyStreakMock: () => void;
}

const STORAGE_KEY_ACTIVITIES = 'cognilearn_user_activities_v1';
const STORAGE_KEY_STREAK = 'cognilearn_streak_v1';
const STORAGE_KEY_XP = 'cognilearn_xp_v1';

// Seed initial realistic activity data for engaging immediate experience
const INITIAL_MOCK_ACTIVITIES: UserActivity[] = [
  {
    id: 'act-1',
    userId: 'user-curr-1',
    date: new Date().toISOString().split('T')[0],
    activityType: 'LESSON_VIEWED',
    title: 'Studied Structured JSON Schemas with Type Enums',
    details: 'Completed reading Lesson 1.1 and reviewed code specifications.',
    streakCount: 5,
    xpEarned: 30,
    createdAt: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
  },
  {
    id: 'act-2',
    userId: 'user-curr-1',
    date: new Date(Date.now() - 86400000 * 1).toISOString().split('T')[0],
    activityType: 'QUIZ_COMPLETED',
    title: 'Passed Schema Validation Assessment',
    details: 'Achieved 100% on Check Your Knowledge Quiz.',
    streakCount: 4,
    xpEarned: 100,
    createdAt: new Date(Date.now() - 86400000 * 1 - 1000 * 60 * 60 * 3).toISOString(),
  },
  {
    id: 'act-3',
    userId: 'user-curr-1',
    date: new Date(Date.now() - 86400000 * 2).toISOString().split('T')[0],
    activityType: 'FLASHCARDS_REVIEWED',
    title: 'Mastered 3 Architecture Flashcards',
    details: 'Reviewed mnemonics on SDK Type specifications.',
    streakCount: 3,
    xpEarned: 45,
    createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
  },
  {
    id: 'act-4',
    userId: 'user-curr-1',
    date: new Date(Date.now() - 86400000 * 3).toISOString().split('T')[0],
    activityType: 'LESSON_SUMMARIZED',
    title: 'Generated AI Summary on Grounded Tutoring',
    details: 'Saved structured takeaways to study notes.',
    streakCount: 2,
    xpEarned: 35,
    createdAt: new Date(Date.now() - 86400000 * 3).toISOString(),
  },
  {
    id: 'act-5',
    userId: 'user-curr-1',
    date: new Date(Date.now() - 86400000 * 4).toISOString().split('T')[0],
    activityType: 'NOTES_TAKEN',
    title: 'Wrote takeaways for Scaled Dot-Product Attention',
    details: 'Documented Query, Key, Value matrix relationships.',
    streakCount: 1,
    xpEarned: 25,
    createdAt: new Date(Date.now() - 86400000 * 4).toISOString(),
  },
];

const ActivityContext = createContext<ActivityContextType | undefined>(undefined);

export const ActivityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { streak: notifyStreak, success: notifySuccess } = useToast();

  const [activities, setActivities] = useState<UserActivity[]>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_ACTIVITIES);
      return stored ? JSON.parse(stored) : INITIAL_MOCK_ACTIVITIES;
    } catch {
      return INITIAL_MOCK_ACTIVITIES;
    }
  });

  const [streakDays, setStreakDays] = useState<number>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_STREAK);
      return stored ? Number(stored) : 5;
    } catch {
      return 5;
    }
  });

  const [totalXp, setTotalXp] = useState<number>(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY_XP);
      return stored ? Number(stored) : 840;
    } catch {
      return 840;
    }
  });

  const level = Math.floor(totalXp / 250) + 1;
  const longestStreak = Math.max(streakDays, 7);

  // Save to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_ACTIVITIES, JSON.stringify(activities));
      localStorage.setItem(STORAGE_KEY_STREAK, String(streakDays));
      localStorage.setItem(STORAGE_KEY_XP, String(totalXp));
    } catch {
      // Ignore
    }
  }, [activities, streakDays, totalXp]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayActivities = activities.filter((a) => a.date === todayStr);
  const todayCompletedCount = todayActivities.length;

  // Compute 7-day weekly schedule (Mon - Sun)
  const getWeeklyActivity = useCallback(() => {
    const today = new Date();
    const currentDayOfWeek = today.getDay(); // 0 is Sunday
    const distanceToMonday = currentDayOfWeek === 0 ? -6 : 1 - currentDayOfWeek;
    const monday = new Date(today);
    monday.setDate(today.getDate() + distanceToMonday);

    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    return days.map((dayName, idx) => {
      const dateObj = new Date(monday);
      dateObj.setDate(monday.getDate() + idx);
      const dateString = dateObj.toISOString().split('T')[0];
      const isToday = dateString === todayStr;
      const hasActivity = activities.some((a) => a.date === dateString);

      return {
        day: dayName,
        date: dateString,
        active: hasActivity || (idx < 5 && dateObj <= today),
        isToday,
      };
    });
  }, [activities, todayStr]);

  const logActivity = useCallback(
    ({
      activityType,
      title,
      details,
      xpEarned = 35,
    }: {
      activityType: ActivityType;
      title: string;
      details?: string;
      xpEarned?: number;
    }) => {
      const now = new Date();
      const today = now.toISOString().split('T')[0];
      const hadActivityToday = activities.some((a) => a.date === today);

      let newStreak = streakDays;
      if (!hadActivityToday) {
        newStreak = streakDays + 1;
        setStreakDays(newStreak);
        notifyStreak(newStreak, `Activity logged: ${title}`);
      } else {
        notifySuccess(`Activity Logged (+${xpEarned} XP)`, title);
      }

      setTotalXp((prev) => prev + xpEarned);

      const newActivity: UserActivity = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        userId: 'user-curr-1',
        date: today,
        activityType,
        title,
        details,
        streakCount: newStreak,
        xpEarned,
        createdAt: now.toISOString(),
      };

      setActivities((prev) => [newActivity, ...prev]);
    },
    [activities, streakDays, notifyStreak, notifySuccess]
  );

  const resetDailyStreakMock = useCallback(() => {
    setStreakDays(1);
    setActivities((prev) => prev.slice(0, 3));
  }, []);

  return (
    <ActivityContext.Provider
      value={{
        streakDays,
        longestStreak,
        totalXp,
        level,
        activities,
        weeklyActivity: getWeeklyActivity(),
        todayCompletedCount,
        logActivity,
        resetDailyStreakMock,
      }}
    >
      {children}
    </ActivityContext.Provider>
  );
};

export const useActivity = (): ActivityContextType => {
  const context = useContext(ActivityContext);
  if (!context) {
    throw new Error('useActivity must be used within an ActivityProvider');
  }
  return context;
};
