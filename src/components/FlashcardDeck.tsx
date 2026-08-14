import React, { useState } from 'react';
import {
  Sparkles,
  RotateCw,
  CheckCircle2,
  XCircle,
  HelpCircle,
  Brain,
  ChevronRight,
  ChevronLeft,
  Loader2,
  Lightbulb,
  Award,
} from 'lucide-react';
import { Flashcard, Lesson } from '../types';
import { generateFlashcardsFromLesson } from '../lib/gemini';

const triggerHaptic = (pattern: number | number[] = 15) => {
  if (typeof window !== 'undefined' && 'navigator' in window && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore
    }
  }
};

interface FlashcardDeckProps {
  initialFlashcards: Flashcard[];
  lesson?: Lesson;
  onUpdateFlashcards?: (cards: Flashcard[]) => void;
}

export const FlashcardDeck: React.FC<FlashcardDeckProps> = ({
  initialFlashcards,
  lesson,
  onUpdateFlashcards,
}) => {
  const [cards, setCards] = useState<Flashcard[]>(initialFlashcards || []);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);

  const currentCard: Flashcard | undefined = cards[currentIndex];
  const total = cards.length;

  const handleFlip = () => {
    triggerHaptic(12);
    setIsFlipped(!isFlipped);
  };

  const handleNext = () => {
    triggerHaptic(12);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % total);
  };

  const handlePrev = () => {
    triggerHaptic(12);
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev - 1 + total) % total);
  };

  const handleMarkMastered = (mastered: boolean) => {
    if (!currentCard) return;
    triggerHaptic(mastered ? [20, 50, 20] : [30, 30]);
    const updated = [...cards];
    updated[currentIndex] = {
      ...currentCard,
      isMastered: mastered,
      reviewCount: (currentCard.reviewCount || 0) + 1,
    };
    setCards(updated);
    if (onUpdateFlashcards) onUpdateFlashcards(updated);
    handleNext();
  };

  const handleGenerateMoreCards = async () => {
    if (!lesson) return;
    setIsGenerating(true);
    try {
      const res = await generateFlashcardsFromLesson(
        lesson.contentMarkdown,
        lesson.title,
        4
      );
      const newItems: Flashcard[] = res.flashcards.map((c, i) => ({
        id: `fc-gen-${Date.now()}-${i}`,
        lessonId: lesson.id,
        front: c.front,
        back: c.back,
        mnemonic: c.mnemonic,
        tag: c.tag || 'AI Generated',
        isMastered: false,
        reviewCount: 0,
      }));
      const merged = [...cards, ...newItems];
      setCards(merged);
      if (onUpdateFlashcards) onUpdateFlashcards(merged);
    } catch (err) {
      console.error('Failed to generate flashcards:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  const masteredCount = cards.filter((c) => c.isMastered).length;
  const progressPct = total > 0 ? Math.round((masteredCount / total) * 100) : 0;

  if (total === 0) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-white space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 mx-auto flex items-center justify-center">
          <Brain className="w-6 h-6" />
        </div>
        <h3 className="font-bold text-lg">No Flashcards Available Yet</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Generate an interactive spaced-repetition deck from this lesson with Gemini AI.
        </p>
        <button
          onClick={handleGenerateMoreCards}
          disabled={isGenerating}
          className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl flex items-center gap-2 mx-auto min-h-[44px]"
        >
          {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-300" />}
          <span>Generate Deck with Gemini</span>
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-5 text-white animate-in fade-in duration-200">
      {/* Header & Stats */}
      <div className="flex items-center justify-between bg-slate-900 border border-slate-800 p-4 rounded-2xl">
        <div>
          <div className="text-xs font-bold text-slate-400">Mastery Progress</div>
          <div className="text-base font-black text-slate-100">
            {masteredCount} / {total} Cards ({progressPct}%)
          </div>
        </div>

        <button
          onClick={handleGenerateMoreCards}
          disabled={isGenerating}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 text-xs font-bold rounded-xl border border-indigo-500/30 transition min-h-[38px]"
        >
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          )}
          <span>Add More with AI</span>
        </button>
      </div>

      {/* 3D Flashcard Container */}
      <div className="perspective-1000 min-h-[320px] flex items-center justify-center">
        <div
          id="flashcard-active-card"
          onClick={handleFlip}
          className={`w-full min-h-[280px] sm:min-h-[300px] rounded-3xl p-6 sm:p-8 cursor-pointer transition-all duration-500 transform-style-3d border shadow-2xl flex flex-col justify-between ${
            isFlipped
              ? 'bg-slate-950 border-indigo-500/50 text-indigo-100 ring-1 ring-indigo-500/30'
              : 'bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 border-slate-800 text-white'
          }`}
        >
          {/* Card Top Pill */}
          <div className="flex items-center justify-between text-xs">
            <span className="px-2.5 py-0.5 rounded-full bg-slate-800 border border-slate-700 text-slate-300 text-[10px] font-bold">
              {currentCard?.tag || 'Concept'}
            </span>
            <span className="text-slate-400 font-mono text-[11px]">
              Card {currentIndex + 1} of {total}
            </span>
          </div>

          {/* Card Body Text */}
          <div className="my-auto py-4 text-center">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-indigo-400 mb-2">
              {isFlipped ? 'Answer & Explanation' : 'Prompt / Concept'}
            </div>
            <p className="text-base sm:text-lg font-bold leading-relaxed">
              {isFlipped ? currentCard?.back : currentCard?.front}
            </p>

            {/* Mnemonic hint on flipped side */}
            {isFlipped && currentCard?.mnemonic && (
              <div className="mt-4 p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-xl text-xs text-indigo-200 flex items-center justify-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0" />
                <span>
                  <strong className="text-amber-300">Mnemonic:</strong> {currentCard.mnemonic}
                </span>
              </div>
            )}
          </div>

          {/* Card Bottom Hint */}
          <div className="flex items-center justify-center gap-1 text-[11px] text-slate-400">
            <RotateCw className="w-3.5 h-3.5" />
            <span>Click to flip card</span>
          </div>
        </div>
      </div>

      {/* Review Actions */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          onClick={handlePrev}
          className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition min-h-[48px] min-w-[48px] flex items-center justify-center"
          title="Previous Card"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2 flex-1 justify-center">
          <button
            id="flashcard-study-again-btn"
            onClick={() => handleMarkMastered(false)}
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-rose-950/40 hover:bg-rose-900/60 border border-rose-500/40 text-rose-300 text-xs font-bold transition min-h-[48px]"
          >
            <XCircle className="w-4 h-4" />
            <span>Study Again</span>
          </button>

          <button
            id="flashcard-got-it-btn"
            onClick={() => handleMarkMastered(true)}
            className="flex-1 flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-emerald-950/40 hover:bg-emerald-900/60 border border-emerald-500/40 text-emerald-300 text-xs font-bold transition min-h-[48px]"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>Mastered</span>
          </button>
        </div>

        <button
          onClick={handleNext}
          className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition min-h-[48px] min-w-[48px] flex items-center justify-center"
          title="Next Card"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
