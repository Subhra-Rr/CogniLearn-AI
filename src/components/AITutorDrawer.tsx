import React, { useState, useRef, useEffect, useId } from 'react';
import {
  Brain,
  Sparkles,
  Send,
  X,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Loader2,
  BookOpen,
  Bot,
  User as UserIcon,
  Copy,
  Check,
} from 'lucide-react';
import Markdown from 'react-markdown';
import { ChatMessage, Lesson } from '../types';
import { askTutor } from '../lib/gemini';

interface AITutorDrawerProps {
  currentLesson?: Lesson;
  isOpen: boolean;
  onToggle: () => void;
  isDocked?: boolean;
}

export const AITutorDrawer: React.FC<AITutorDrawerProps> = ({
  currentLesson,
  isOpen,
  onToggle,
  isDocked = false,
}) => {
  const compId = useId();
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'model',
      message: `Hello! I am your **Contextual AI Lesson Tutor**.\n\nI am grounded strictly in the curriculum of **${
        currentLesson?.title || 'this lesson'
      }**.\n\nAsk me for real-world analogies, code clarifications, or edge-case explanations!`,
      timestamp: new Date().toISOString(),
      groundedLessonTitle: currentLesson?.title,
    },
  ]);
  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [suggestedChips, setSuggestedChips] = useState<string[]>([
    'Summarize the core takeaways in 3 bullets',
    'Explain this concept using a real-world analogy',
    'What are common edge cases or student mistakes?',
    'Give me a rapid-fire check question',
  ]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Handle Send Message
  const handleSendMessage = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      message: textToSend.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsLoading(true);

    try {
      const historyForApi = messages.map((m) => ({
        role: m.role,
        message: m.message,
      }));

      const res = await askTutor(
        currentLesson?.title || 'Lesson Overview',
        currentLesson?.contentMarkdown || '',
        historyForApi,
        textToSend.trim()
      );

      const aiMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        message: res.reply,
        timestamp: new Date().toISOString(),
        groundedLessonTitle: currentLesson?.title,
      };

      setMessages((prev) => [...prev, aiMsg]);
      if (res.suggestedFollowUps?.length) {
        setSuggestedChips(res.suggestedFollowUps);
      }
    } catch (err: any) {
      console.error('Tutor error:', err);
      const fallbackMsg: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        message: `**Core Lesson Clarification**:\n\nBased on *${
          currentLesson?.title || 'the current lesson'
        }*, this topic reinforces key architectural standards. Check the lesson diagram and test your understanding with the practice quiz!`,
        timestamp: new Date().toISOString(),
        groundedLessonTitle: currentLesson?.title,
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyMessage = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearHistory = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'model',
        message: `Chat history cleared. Grounded in **${currentLesson?.title || 'current lesson'}**. How can I help?`,
        timestamp: new Date().toISOString(),
        groundedLessonTitle: currentLesson?.title,
      },
    ]);
  };

  if (!isOpen) {
    return (
      <button
        id="ai-tutor-floating-trigger-btn"
        onClick={onToggle}
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-3 bg-gradient-to-r from-indigo-600 to-sky-500 hover:from-indigo-500 hover:to-sky-400 text-white font-bold text-xs sm:text-sm rounded-full shadow-2xl shadow-indigo-500/40 hover:scale-105 active:scale-95 transition-all min-h-[48px]"
        title="Open AI Contextual Tutor"
      >
        <Sparkles className="w-4 h-4 text-amber-300 animate-pulse" />
        <span className="font-bold">Ask AI Tutor</span>
        <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
      </button>
    );
  }

  return (
    <div
      id="ai-tutor-drawer-container"
      className={`${
        isDocked
          ? 'w-full h-full border-l border-slate-800'
          : 'fixed bottom-4 right-4 z-50 w-[94vw] sm:w-[420px] h-[85vh] sm:h-[600px] rounded-2xl shadow-2xl border border-indigo-500/40 animate-in slide-in-from-bottom-6 duration-200'
      } bg-slate-900 flex flex-col overflow-hidden text-white`}
    >
      {/* Top Header */}
      <div className="bg-slate-950/90 p-3.5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-sky-400 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            <Brain className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 font-bold text-xs sm:text-sm text-slate-100">
              CogniLearn AI Tutor
              <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Grounded
              </span>
            </div>
            <div className="text-[10px] text-slate-400 flex items-center gap-1 line-clamp-1">
              <BookOpen className="w-3 h-3 text-indigo-400 shrink-0" />
              <span className="truncate">{currentLesson?.title || 'Active Lesson'}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            id="ai-tutor-clear-btn"
            onClick={handleClearHistory}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            title="Clear Chat History"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
          <button
            id="ai-tutor-close-btn"
            onClick={onToggle}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            title="Close Tutor"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Grounding Context Banner */}
      <div className="bg-indigo-950/40 px-3 py-1.5 border-b border-indigo-900/40 text-[11px] text-indigo-300 flex items-center justify-between shrink-0">
        <span className="flex items-center gap-1 truncate">
          <Sparkles className="w-3 h-3 text-amber-300 shrink-0" />
          <span>Restricted to current lesson context</span>
        </span>
        <span className="text-[10px] text-indigo-400 font-mono">gemini-3.7-flash</span>
      </div>

      {/* Messages Scroll Thread */}
      <div
        id="ai-tutor-messages-thread"
        className="flex-1 overflow-y-auto p-4 space-y-4 text-xs select-text scroll-smooth"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  isUser ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-indigo-400 border border-slate-700'
                }`}
              >
                {isUser ? <UserIcon className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
              </div>

              <div
                className={`max-w-[85%] rounded-2xl p-3.5 leading-relaxed relative group ${
                  isUser
                    ? 'bg-indigo-600 text-white rounded-tr-none'
                    : 'bg-slate-950 border border-slate-800 text-slate-200 rounded-tl-none'
                }`}
              >
                <div className="markdown-body prose prose-invert prose-xs max-w-none">
                  <Markdown>{msg.message}</Markdown>
                </div>

                {/* Copy button on hover */}
                {!isUser && (
                  <button
                    onClick={() => handleCopyMessage(msg.message, msg.id)}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded bg-slate-900 text-slate-400 hover:text-white transition"
                    title="Copy Answer"
                  >
                    {copiedId === msg.id ? (
                      <Check className="w-3 h-3 text-emerald-400" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs text-indigo-300 bg-slate-950 p-3 rounded-2xl border border-slate-800 w-fit">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>Consulting lesson curriculum with Gemini...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Prompt Chips */}
      {suggestedChips.length > 0 && (
        <div className="px-3 py-2 bg-slate-950/60 border-t border-slate-800/80 flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          {suggestedChips.map((chip, idx) => (
            <button
              key={idx}
              id={`tutor-prompt-chip-${idx}`}
              onClick={() => handleSendMessage(chip)}
              className="px-2.5 py-1 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-medium whitespace-nowrap border border-slate-700/60 transition active:scale-95"
            >
              {chip}
            </button>
          ))}
        </div>
      )}

      {/* Input Form Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className="p-3 bg-slate-950 border-t border-slate-800 flex items-center gap-2 shrink-0 pb-[calc(0.75rem+env(safe-area-inset-bottom))]"
      >
        <label htmlFor={`${compId}-tutor-input`} className="sr-only">
          Ask a question about this lesson
        </label>
        <input
          id={`${compId}-tutor-input`}
          type="text"
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          placeholder="Ask a question about this lesson..."
          disabled={isLoading}
          className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3.5 py-2 text-base sm:text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 transition"
        />
        <button
          id="ai-tutor-send-btn"
          type="submit"
          disabled={isLoading || !inputQuery.trim()}
          className="p-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white transition shrink-0 min-h-[40px] min-w-[40px] flex items-center justify-center"
          title="Send Question"
        >
          <Send className="w-3.5 h-3.5" />
        </button>
      </form>
    </div>
  );
};
