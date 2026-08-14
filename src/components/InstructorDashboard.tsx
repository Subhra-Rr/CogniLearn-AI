import React from 'react';
import {
  GraduationCap,
  Users,
  Award,
  Sparkles,
  TrendingUp,
  Brain,
  Layers,
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
} from 'lucide-react';
import { Course } from '../types';

interface InstructorDashboardProps {
  courses: Course[];
  onOpenQuizCreator: () => void;
  onSelectCourse: (courseId: string) => void;
}

export const InstructorDashboard: React.FC<InstructorDashboardProps> = ({
  courses,
  onOpenQuizCreator,
  onSelectCourse,
}) => {
  const totalStudents = courses.reduce((acc, c) => acc + (c.enrolledStudentsCount || 0), 0);
  const totalQuizzes = courses.flatMap((c) => c.modules.flatMap((m) => m.lessons.flatMap((l) => l.quizzes || []))).length;
  const totalLessons = courses.flatMap((c) => c.modules.flatMap((m) => m.lessons)).length;

  return (
    <div
      id="instructor-dashboard-container"
      className="max-w-7xl mx-auto p-4 sm:p-6 text-white space-y-8 animate-in fade-in duration-200"
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-indigo-950/60 to-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider border border-indigo-500/30">
              Instructor Intelligence Suite
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-100">
            Assessment & Pedagogical Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl leading-relaxed">
            Monitor real-time student mastery, generate adaptive question banks with Gemini, and evaluate semantic scoring distributions.
          </p>
        </div>

        <button
          id="dashboard-new-ai-quiz-btn"
          onClick={onOpenQuizCreator}
          className="flex items-center gap-2 px-6 py-3.5 bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 hover:to-sky-400 active:scale-95 text-white font-bold text-xs sm:text-sm rounded-2xl shadow-xl shadow-indigo-500/30 transition min-h-[48px]"
        >
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Launch AI Quiz Studio</span>
        </button>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Total Students</span>
            <Users className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">{totalStudents.toLocaleString()}</div>
          <div className="text-[11px] text-emerald-400 font-medium flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> +14% active this week
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Active Quizzes</span>
            <Award className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">{totalQuizzes} Assessments</div>
          <div className="text-[11px] text-slate-400 font-medium">Auto-graded with Gemini</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Curriculum Lessons</span>
            <BookOpen className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">{totalLessons} Modules</div>
          <div className="text-[11px] text-slate-400 font-medium">Structured Markdown</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-xs font-semibold">Avg Mastery Rate</span>
            <Brain className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl sm:text-3xl font-black text-emerald-400">82.4%</div>
          <div className="text-[11px] text-slate-400 font-medium">&gt; 70% threshold pass</div>
        </div>
      </div>

      {/* Courses Performance Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-base text-slate-200">Active Course Catalog & Performance</h3>
          <span className="text-xs text-slate-400">{courses.length} Published Courses</span>
        </div>

        <div className="grid gap-3">
          {courses.map((course) => (
            <div
              key={course.id}
              className="bg-slate-950 border border-slate-800/80 hover:border-indigo-500/40 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                    {course.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {course.modules.length} Modules • {course.difficulty}
                  </span>
                </div>
                <h4 className="font-bold text-base text-white">{course.title}</h4>
                <p className="text-xs text-slate-400 line-clamp-1">{course.description}</p>
              </div>

              <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-end">
                <div className="text-right">
                  <div className="text-xs font-bold text-slate-200">
                    {course.enrolledStudentsCount?.toLocaleString() || 0} Students
                  </div>
                  <div className="text-[10px] text-emerald-400 font-medium">85% Mastery</div>
                </div>

                <button
                  onClick={() => onSelectCourse(course.id)}
                  className="px-4 py-2 bg-slate-800 hover:bg-indigo-600 text-xs font-bold text-slate-200 hover:text-white rounded-xl transition flex items-center gap-1.5 min-h-[40px]"
                >
                  <span>Open Course</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
