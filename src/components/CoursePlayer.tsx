import React, { useState, useId } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Sparkles,
  Layers,
  Award,
  PlayCircle,
  FileText,
  Clock,
  ArrowRight,
  Brain,
  Edit3,
  Bookmark,
  Share2,
  PanelLeftClose,
  PanelLeft,
  Copy,
  Check,
  X,
  Loader2,
  Save,
  MessageSquare,
} from 'lucide-react';
import Markdown from 'react-markdown';
import { Course, Lesson, Module, Quiz, QuizAttempt, Flashcard, LessonSummaryResponse } from '../types';
import { QuizPlayer } from './QuizPlayer';
import { FlashcardDeck } from './FlashcardDeck';
import { summarizeLesson } from '../lib/gemini';
import { useToast } from '../context/ToastContext';
import { useActivity } from '../context/ActivityContext';

interface CoursePlayerProps {
  course: Course;
  onOpenTutor: () => void;
  activeLessonId?: string;
  onSelectLesson: (lessonId: string) => void;
}

export const CoursePlayer: React.FC<CoursePlayerProps> = ({
  course,
  onOpenTutor,
  activeLessonId,
  onSelectLesson,
}) => {
  const compId = useId();
  const { ai: notifyAi, success: notifySuccess, error: notifyError } = useToast();
  const { logActivity } = useActivity();

  const [activeTab, setActiveTab] = useState<'content' | 'quiz' | 'flashcards' | 'notes'>('content');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
  const [studentNotes, setStudentNotes] = useState<Record<string, string>>({});
  const [activeQuiz, setActiveQuiz] = useState<Quiz | null>(null);

  // Lesson Summary State
  const [summaries, setSummaries] = useState<Record<string, LessonSummaryResponse>>({});
  const [isSummarizing, setIsSummarizing] = useState<boolean>(false);
  const [copiedSummary, setCopiedSummary] = useState<boolean>(false);

  // Find active lesson
  const allLessons = course.modules.flatMap((m) => m.lessons);
  const currentLesson: Lesson =
    allLessons.find((l) => l.id === activeLessonId) || allLessons[0] || ({} as Lesson);

  // Expanded Modules state
  const [expandedModules, setExpandedModules] = useState<Record<string, boolean>>({
    [course.modules[0]?.id || '']: true,
  });

  const toggleModule = (modId: string) => {
    setExpandedModules((prev) => ({
      ...prev,
      [modId]: !prev[modId],
    }));
  };

  const handleLaunchQuiz = (quiz: Quiz) => {
    setActiveQuiz(quiz);
    setActiveTab('quiz');
  };

  // Trigger Gemini Lesson Summarization
  const handleSummarizeLesson = async () => {
    if (isSummarizing) return;
    setIsSummarizing(true);

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(25);
      } catch {
        // Ignore
      }
    }

    try {
      const summaryData = await summarizeLesson(
        currentLesson.title,
        currentLesson.contentMarkdown
      );

      setSummaries((prev) => ({
        ...prev,
        [currentLesson.id]: summaryData,
      }));

      notifyAi(
        'Lesson Summarized with Gemini AI',
        `Extracted key takeaways and structured executive bullet points.`
      );

      logActivity({
        activityType: 'LESSON_SUMMARIZED',
        title: `Summarized: ${currentLesson.title}`,
        details: 'Extracted key takeaways and mental models via Gemini AI.',
        xpEarned: 35,
      });

      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate([30, 40, 30]);
        } catch {
          // Ignore
        }
      }
    } catch (err: any) {
      notifyError('Failed to Summarize', err?.message || 'Could not connect to Gemini API.');
    } finally {
      setIsSummarizing(false);
    }
  };

  // Save summary directly into personal study notes
  const handleSaveSummaryToNotes = () => {
    const summary = summaries[currentLesson.id];
    if (!summary) return;

    const summaryBlock = `\n\n### 🤖 AI Summary Takeaways (${new Date().toLocaleDateString()}):\n${summary.summaryMarkdown}\n\n**Key Takeaways:**\n${summary.keyTakeaways.map((t) => `- ${t}`).join('\n')}\n`;

    setStudentNotes((prev) => ({
      ...prev,
      [currentLesson.id]: (prev[currentLesson.id] || '') + summaryBlock,
    }));

    notifySuccess('Saved to Notes', 'Summary has been appended to your personal study notes.');
    setActiveTab('notes');

    logActivity({
      activityType: 'NOTES_TAKEN',
      title: `Saved AI Notes: ${currentLesson.title}`,
      details: 'Organized core takeaways in personal study notebook.',
      xpEarned: 25,
    });
  };

  const handleCopySummary = () => {
    const summary = summaries[currentLesson.id];
    if (!summary) return;

    const textToCopy = `${summary.summaryMarkdown}\n\nKey Takeaways:\n${summary.keyTakeaways.join('\n')}`;
    navigator.clipboard.writeText(textToCopy);
    setCopiedSummary(true);
    notifySuccess('Copied to Clipboard', 'Summary markdown copied.');
    setTimeout(() => setCopiedSummary(false), 2000);
  };

  const currentSummary = summaries[currentLesson.id];

  return (
    <div
      id="course-player-layout"
      className="flex-1 flex flex-col lg:flex-row min-h-[calc(100dvh-4rem)] max-w-7xl mx-auto w-full text-slate-900 dark:text-white"
    >
      {/* Sidebar Lesson Navigation */}
      <aside
        id="course-navigation-sidebar"
        className={`${
          sidebarOpen ? 'w-full lg:w-80' : 'hidden'
        } bg-white dark:bg-slate-900/90 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 transition-all duration-200`}
      >
        {/* Course Header Info */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
              {course.category}
            </span>
            <span className="text-[10px] px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold">
              {course.difficulty}
            </span>
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-1 line-clamp-2">{course.title}</h2>
          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 font-medium flex items-center gap-1.5">
            <span>By {course.instructorName}</span>
          </div>
        </div>

        {/* Modules & Lessons Accordion List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-3">
          {course.modules.map((module, modIdx) => {
            const isExpanded = expandedModules[module.id] !== false;
            return (
              <div key={module.id} className="rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800/80 overflow-hidden">
                <button
                  id={`module-header-${module.id}`}
                  onClick={() => toggleModule(module.id)}
                  className="w-full text-left p-3 flex items-center justify-between gap-2 hover:bg-slate-100 dark:hover:bg-slate-800/50 transition min-h-[44px]"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-indigo-500/10 dark:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 font-bold text-[10px] flex items-center justify-center">
                      {modIdx + 1}
                    </span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 line-clamp-1">{module.title}</span>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                  )}
                </button>

                {isExpanded && (
                  <div className="p-1 space-y-0.5 border-t border-slate-200 dark:border-slate-800/60">
                    {module.lessons.map((lesson) => {
                      const isActive = lesson.id === currentLesson.id;
                      const hasQuiz = lesson.quizzes && lesson.quizzes.length > 0;
                      return (
                        <button
                          key={lesson.id}
                          id={`lesson-nav-item-${lesson.id}`}
                          onClick={() => {
                            onSelectLesson(lesson.id);
                            setActiveTab('content');
                            setActiveQuiz(null);
                          }}
                          className={`w-full text-left p-2.5 rounded-lg text-xs flex items-center justify-between gap-2 transition min-h-[44px] ${
                            isActive
                              ? 'bg-indigo-600 text-white font-semibold shadow-sm'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <BookOpen className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-white' : 'text-indigo-600 dark:text-indigo-400'}`} />
                            <span className="truncate">{lesson.title}</span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            {hasQuiz && (
                              <span
                                className={`text-[9px] px-1.5 py-0.2 rounded font-bold ${
                                  isActive
                                    ? 'bg-indigo-700 text-indigo-100'
                                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30'
                                }`}
                              >
                                Quiz
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>

      {/* Main Learning Canvas */}
      <main className="flex-1 flex flex-col bg-slate-50 dark:bg-slate-950 overflow-y-auto pb-16">
        {/* Top Control Bar & Breadcrumbs */}
        <div className="p-3 sm:p-4 bg-white/95 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-20 backdrop-blur">
          <div className="flex items-center gap-2 truncate">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition min-h-[44px] min-w-[44px] flex items-center justify-center"
              title="Toggle Curriculum Sidebar"
            >
              {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeft className="w-4 h-4" />}
            </button>
            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
              <span>{course.title}</span>
              <span className="mx-1.5 text-slate-400 dark:text-slate-600">/</span>
              <span className="text-slate-800 dark:text-slate-200 font-semibold">{currentLesson.title}</span>
            </div>
          </div>

          {/* Action Tools & Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Summarize Lesson Button */}
            <button
              id="btn-summarize-lesson"
              onClick={handleSummarizeLesson}
              disabled={isSummarizing}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white text-xs font-bold shadow-md shadow-indigo-600/30 transition active:scale-95 disabled:opacity-50 min-h-[40px]"
              title="Generate AI Markdown Summary with Gemini"
            >
              {isSummarizing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Summarizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Summarize Lesson</span>
                </>
              )}
            </button>

            {/* AI Socratic Tutor Drawer Trigger */}
            <button
              id="btn-open-socratic-tutor"
              onClick={onOpenTutor}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition active:scale-95 min-h-[40px]"
              title="Ask Grounded Socratic AI Tutor"
            >
              <MessageSquare className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">AI Tutor</span>
            </button>

            {/* Tab Navigation Controls */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold">
              <button
                id="tab-lesson-content"
                onClick={() => setActiveTab('content')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 min-h-[36px] ${
                  activeTab === 'content'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Lesson</span>
              </button>

              <button
                id="tab-lesson-quiz"
                onClick={() => {
                  setActiveTab('quiz');
                  if (!activeQuiz && currentLesson.quizzes?.[0]) {
                    setActiveQuiz(currentLesson.quizzes[0]);
                  }
                }}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 min-h-[36px] ${
                  activeTab === 'quiz'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Award className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
                <span>Quiz ({currentLesson.quizzes?.length || 0})</span>
              </button>

              <button
                id="tab-lesson-flashcards"
                onClick={() => setActiveTab('flashcards')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 min-h-[36px] ${
                  activeTab === 'flashcards'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Flashcards</span>
              </button>

              <button
                id="tab-lesson-notes"
                onClick={() => setActiveTab('notes')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 min-h-[36px] ${
                  activeTab === 'notes'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Notes</span>
              </button>
            </div>
          </div>
        </div>

        {/* Tab 1: LESSON CONTENT */}
        {activeTab === 'content' && (
          <div className="p-4 sm:p-8 max-w-4xl mx-auto w-full space-y-6 animate-in fade-in duration-150">
            {/* AI Generated Lesson Summary Card (If available) */}
            {currentSummary && (
              <div
                id="ai-lesson-summary-card"
                className="bg-gradient-to-br from-indigo-50 via-white to-sky-50 dark:from-indigo-950/70 dark:via-slate-900 dark:to-slate-900 border-2 border-indigo-300 dark:border-indigo-500/50 rounded-3xl p-5 sm:p-6 space-y-4 shadow-xl shadow-indigo-500/10 dark:shadow-indigo-950/40 animate-in fade-in slide-in-from-top-3 duration-200"
              >
                <div className="flex items-center justify-between gap-3 border-b border-indigo-200 dark:border-indigo-500/20 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 flex items-center justify-center border border-indigo-500/30">
                      <Sparkles className="w-4 h-4 text-amber-500 dark:text-amber-300" />
                    </div>
                    <div>
                      <div className="text-xs font-black uppercase tracking-wider text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                        <span>Gemini AI Lesson Summary</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-800 dark:text-indigo-200 font-semibold border border-indigo-500/20">
                          {currentSummary.estimatedReadSeconds}s read
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400">
                        Synthesized pedagogical mental model &amp; key review takeaways
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={handleSaveSummaryToNotes}
                      className="px-2.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 transition active:scale-95 shadow min-h-[36px]"
                      title="Append summary to personal notes"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Save to Notes</span>
                    </button>

                    <button
                      onClick={handleCopySummary}
                      className="p-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition min-h-[36px] min-w-[36px] flex items-center justify-center"
                      title="Copy summary"
                    >
                      {copiedSummary ? <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4" />}
                    </button>

                    <button
                      onClick={() =>
                        setSummaries((prev) => {
                          const next = { ...prev };
                          delete next[currentLesson.id];
                          return next;
                        })
                      }
                      className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition min-h-[36px] min-w-[36px] flex items-center justify-center"
                      title="Dismiss summary card"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Markdown Executive Summary */}
                <div className="prose dark:prose-invert prose-indigo text-xs sm:text-sm text-slate-800 dark:text-slate-200 leading-relaxed max-w-none">
                  <Markdown>{currentSummary.summaryMarkdown}</Markdown>
                </div>

                {/* Key Takeaways Chips */}
                {currentSummary.keyTakeaways && currentSummary.keyTakeaways.length > 0 && (
                  <div className="pt-3 border-t border-indigo-200 dark:border-indigo-500/20 space-y-2">
                    <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                      🎯 Core Takeaways for Immediate Recall:
                    </div>
                    <div className="grid gap-2">
                      {currentSummary.keyTakeaways.map((takeaway, idx) => (
                        <div
                          key={idx}
                          className="flex items-start gap-2.5 text-xs text-slate-800 dark:text-slate-200 bg-white/80 dark:bg-slate-950/60 p-2.5 rounded-xl border border-indigo-200 dark:border-indigo-500/20 shadow-xs"
                        >
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{takeaway}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Lesson Title & Summary Hero */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{currentLesson.estimatedMinutes || 15} min read</span>
                  <span className="text-slate-400 dark:text-slate-600">•</span>
                  <span>Pedagogical Standard</span>
                </div>

                {!currentSummary && (
                  <button
                    onClick={handleSummarizeLesson}
                    disabled={isSummarizing}
                    className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 transition"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-500 dark:text-amber-300" />
                    <span>Quick Summary</span>
                  </button>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                {currentLesson.title}
              </h1>
              {currentLesson.summary && (
                <p className="text-sm text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900/80 p-4 rounded-xl border border-slate-200 dark:border-slate-800 leading-relaxed shadow-xs">
                  {currentLesson.summary}
                </p>
              )}
            </div>

            {/* Markdown Body */}
            <article className="prose dark:prose-invert prose-indigo max-w-none text-slate-800 dark:text-slate-200 leading-relaxed text-sm sm:text-base space-y-4">
              <Markdown>{currentLesson.contentMarkdown}</Markdown>
            </article>

            {/* Assessment Quick Launcher Card */}
            {currentLesson.quizzes && currentLesson.quizzes.length > 0 && (
              <div className="bg-gradient-to-r from-indigo-50 via-white to-sky-50 dark:from-slate-900 dark:to-indigo-950/60 border border-indigo-200 dark:border-indigo-500/40 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Award className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="font-bold text-base text-slate-900 dark:text-white">
                      Lesson Assessment: {currentLesson.quizzes[0].title}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {currentLesson.quizzes[0].questions.length} Questions • {currentLesson.quizzes[0].passingScorePct}% Passing Threshold
                    </p>
                  </div>
                </div>

                <button
                  id="lesson-launch-quiz-btn"
                  onClick={() => handleLaunchQuiz(currentLesson.quizzes![0])}
                  className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white font-bold text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition flex items-center gap-2 min-h-[44px]"
                >
                  <span>Launch Assessment</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: INTERACTIVE QUIZ ENGINE */}
        {activeTab === 'quiz' && (
          <div className="p-4 sm:p-6 max-w-5xl mx-auto w-full">
            {activeQuiz ? (
              <QuizPlayer
                quiz={activeQuiz}
                lessonContext={currentLesson.contentMarkdown}
                onClose={() => setActiveTab('content')}
              />
            ) : currentLesson.quizzes && currentLesson.quizzes.length > 0 ? (
              <QuizPlayer
                quiz={currentLesson.quizzes[0]}
                lessonContext={currentLesson.contentMarkdown}
                onClose={() => setActiveTab('content')}
              />
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center text-slate-900 dark:text-white space-y-4 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-600 dark:text-amber-300 mx-auto flex items-center justify-center">
                  <Award className="w-6 h-6" />
                </div>
                <h3 className="font-bold text-lg">No Quizzes for this Lesson</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  Instructors can generate quizzes instantly using the AI Quiz Generator.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: FLASHCARDS DECK */}
        {activeTab === 'flashcards' && (
          <div className="p-4 sm:p-6 max-w-4xl mx-auto w-full">
            <FlashcardDeck
              initialFlashcards={currentLesson.flashcards || []}
              lesson={currentLesson}
            />
          </div>
        )}

        {/* Tab 4: PERSONAL NOTES */}
        {activeTab === 'notes' && (
          <div className="p-4 sm:p-6 max-w-4xl mx-auto w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span>Student Study Notes</span>
              </h3>
              <span className="text-[11px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5" /> Auto-saved
              </span>
            </div>

            <label htmlFor={`${compId}-student-notes-textarea`} className="sr-only">
              Student Study Notes
            </label>
            <textarea
              id={`${compId}-student-notes-textarea`}
              rows={14}
              value={studentNotes[currentLesson.id] || ''}
              onChange={(e) =>
                setStudentNotes((prev) => ({
                  ...prev,
                  [currentLesson.id]: e.target.value,
                }))
              }
              placeholder="Write personal takeaways, insights, code snippets, or mnemonics for this lesson..."
              className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 text-base sm:text-sm text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition leading-relaxed font-mono shadow-xs"
            />
          </div>
        )}
      </main>
    </div>
  );
};
