/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Course, Quiz, UserRole } from './types';
import { INITIAL_COURSES } from './data/mockCourseData';
import { Navbar } from './components/Navbar';
import { CoursePlayer } from './components/CoursePlayer';
import { QuizCreator } from './components/QuizCreator';
import { InstructorDashboard } from './components/InstructorDashboard';
import { StudentLeaderboard } from './components/StudentLeaderboard';
import { AITutorDrawer } from './components/AITutorDrawer';
import { SchemaViewerModal } from './components/SchemaViewerModal';
import { ToastProvider, useToast } from './context/ToastContext';
import { ActivityProvider, useActivity } from './context/ActivityContext';
import { ThemeProvider } from './context/ThemeContext';

function MainAppContent() {
  const { success: notifySuccess, streak: notifyStreak } = useToast();
  const { logActivity } = useActivity();

  const [currentRole, setCurrentRole] = useState<UserRole>('STUDENT');
  const [courses, setCourses] = useState<Course[]>(INITIAL_COURSES);
  const [selectedCourseId, setSelectedCourseId] = useState<string>(INITIAL_COURSES[0]?.id || '');
  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    INITIAL_COURSES[0]?.modules[0]?.lessons[0]?.id || ''
  );

  const [activeView, setActiveView] = useState<'course' | 'quiz-creator' | 'analytics' | 'leaderboard'>('course');
  const [isTutorOpen, setIsTutorOpen] = useState<boolean>(false);
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState<boolean>(false);

  // Active selected course
  const activeCourse = courses.find((c) => c.id === selectedCourseId) || courses[0];
  const allLessons = activeCourse?.modules.flatMap((m) => m.lessons) || [];
  const activeLesson = allLessons.find((l) => l.id === selectedLessonId) || allLessons[0];

  // Callback when instructor creates/generates a quiz
  const handleQuizCreated = (newQuiz: Quiz, targetCourseId?: string, targetLessonId?: string) => {
    const cId = targetCourseId || selectedCourseId;
    const lId = targetLessonId || selectedLessonId;

    const updatedCourses = courses.map((course) => {
      if (course.id !== cId) return course;

      return {
        ...course,
        modules: course.modules.map((mod) => ({
          ...mod,
          lessons: mod.lessons.map((les) => {
            if (les.id === lId || (!targetLessonId && les.id === mod.lessons[0]?.id)) {
              return {
                ...les,
                quizzes: [newQuiz, ...(les.quizzes || [])],
              };
            }
            return les;
          }),
        })),
      };
    });

    setCourses(updatedCourses);
    setSelectedCourseId(cId);
    if (lId) setSelectedLessonId(lId);
    setActiveView('course');

    notifySuccess(
      'Quiz Published & Attached!',
      `"${newQuiz.title}" is now live for students to take.`
    );

    logActivity({
      activityType: 'QUIZ_CREATED',
      title: `Created Quiz: ${newQuiz.title}`,
      details: `Added ${newQuiz.questions.length} questions to curriculum.`,
      xpEarned: 50,
    });
  };

  const handleRoleChange = (newRole: UserRole) => {
    setCurrentRole(newRole);
    if (newRole === 'STUDENT' && (activeView === 'quiz-creator' || activeView === 'analytics')) {
      setActiveView('course');
    }
  };

  return (
    <div
      id="cognilearn-root-app"
      className="min-h-dvh bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col antialiased selection:bg-indigo-500 selection:text-white transition-colors duration-200"
    >
      {/* Top Navigation Bar with Study Streak Counter & Theme Toggle */}
      <Navbar
        currentRole={currentRole}
        onRoleChange={handleRoleChange}
        courses={courses}
        selectedCourseId={selectedCourseId}
        onCourseSelect={(cId) => {
          setSelectedCourseId(cId);
          const c = courses.find((item) => item.id === cId);
          const firstL = c?.modules[0]?.lessons[0];
          if (firstL) setSelectedLessonId(firstL.id);
        }}
        onOpenSchemaModal={() => setIsSchemaModalOpen(true)}
        activeView={activeView}
        setActiveView={setActiveView}
      />

      {/* Main View Router */}
      <div className="flex-1 flex flex-col">
        {activeView === 'course' && (
          <CoursePlayer
            course={activeCourse}
            activeLessonId={selectedLessonId}
            onSelectLesson={(lId) => setSelectedLessonId(lId)}
            onOpenTutor={() => setIsTutorOpen(true)}
          />
        )}

        {activeView === 'leaderboard' && (
          <StudentLeaderboard
            courses={courses}
            onSelectCourse={(cId) => {
              setSelectedCourseId(cId);
              setActiveView('course');
            }}
          />
        )}

        {activeView === 'quiz-creator' && (
          <QuizCreator
            courses={courses}
            onQuizCreated={handleQuizCreated}
            onCancel={() => setActiveView('course')}
          />
        )}

        {activeView === 'analytics' && (
          <InstructorDashboard
            courses={courses}
            onOpenQuizCreator={() => setActiveView('quiz-creator')}
            onSelectCourse={(cId) => {
              setSelectedCourseId(cId);
              const c = courses.find((item) => item.id === cId);
              const firstL = c?.modules[0]?.lessons[0];
              if (firstL) setSelectedLessonId(firstL.id);
              setActiveView('course');
            }}
          />
        )}
      </div>

      {/* Floating Grounded AI Tutor Drawer */}
      <AITutorDrawer
        currentLesson={activeLesson}
        isOpen={isTutorOpen}
        onToggle={() => setIsTutorOpen(!isTutorOpen)}
      />

      {/* Database Schema Architecture Modal (includes UserActivity) */}
      <SchemaViewerModal
        isOpen={isSchemaModalOpen}
        onClose={() => setIsSchemaModalOpen(false)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ActivityProvider>
          <MainAppContent />
        </ActivityProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
