import React, { useState } from "react";
import { Flashcard } from "../types";
import { HelpCircle, RefreshCw, ChevronLeft, ChevronRight, ArrowUpRight, Check, AlertCircle } from "lucide-react";

interface FlashcardDeckProps {
  flashcards: Flashcard[];
  onExportSlides: () => void;
  isExportingSlides: boolean;
  exportedSlidesUrl: string | null;
}

export default function FlashcardDeck({
  flashcards,
  onExportSlides,
  isExportingSlides,
  exportedSlidesUrl,
}: FlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [score, setScore] = useState<Record<number, boolean>>({});

  if (flashcards.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-8 text-center flex flex-col items-center justify-center h-[670px]">
        <HelpCircle className="w-12 h-12 text-slate-350 mb-2" />
        <p className="text-slate-500 font-medium font-sans">No flashcards available in study set.</p>
      </div>
    );
  }

  const currentCard = flashcards[currentIndex];

  const handleFlip = () => {
    setIsFlipped(!isFlipped);
  };

  const handleNext = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev + 1) % flashcards.length);
    }, 150);
  };

  const handlePrev = () => {
    setIsFlipped(false);
    setTimeout(() => {
      setCurrentIndex((prev) => (prev - 1 + flashcards.length) % flashcards.length);
    }, 150);
  };

  const handleKnowledge = (known: boolean) => {
    if (currentCard) {
      setScore((prev) => ({ ...prev, [currentCard.id]: known }));
    }
    handleNext();
  };

  const restartDeck = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
    setScore({});
  };

  const knownCount = Object.values(score).filter(Boolean).length;
  const attemptedCount = Object.keys(score).length;
  const progressPercent = Math.round(((currentIndex + 1) / flashcards.length) * 100);
  const deckMasteryPercent = flashcards.length > 0 ? Math.round((knownCount / flashcards.length) * 100) : 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Primary Card Frame */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col h-[520px] overflow-hidden">
        {/* Header toolbar */}
        <div className="px-5 py-3 border-b border-gray-100 bg-slate-50 flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">Active Recall: Flashcards</span>
          </div>

          <div className="flex items-center space-x-3">
            <span className="text-[10px] font-bold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded font-mono">
              CARD {String(currentIndex + 1).padStart(2, "0")} OF {String(flashcards.length).padStart(2, "0")}
            </span>

            {exportedSlidesUrl ? (
              <a
                href={exportedSlidesUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center space-x-1 text-xs font-semibold py-1.5 px-3 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100 transition-all duration-150 shadow-sm"
              >
                <img src="https://upload.wikimedia.org/wikipedia/commons/1/12/Google_Slides_logo_%282014-2020%29.svg" className="w-3.5 h-3.5" alt="Google Slides" />
                <span>Open Slides</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            ) : (
              <button
                onClick={onExportSlides}
                disabled={isExportingSlides}
                className="inline-flex items-center space-x-1.5 text-xs font-semibold py-1.5 px-3 bg-white hover:bg-slate-50 border border-gray-300 rounded-md text-gray-700 disabled:opacity-55 cursor-pointer disabled:cursor-not-allowed transition-all duration-150 shadow-sm font-sans"
              >
                <img src="https://upload.wikimedia.org/wikipedia/commons/1/12/Google_Slides_logo_%282014-2020%29.svg" className="w-3.5 h-3.5" alt="Google Slides" />
                <span>{isExportingSlides ? "Exporting..." : "Export Deck"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Main interactive area */}
        <div className="flex-1 flex flex-col items-center justify-center p-6 bg-[#FDFDFD] select-none h-full relative">
          
          {/* Flip card canvas container */}
          <div
            onClick={handleFlip}
            className="w-full max-w-sm h-56 perspective-1000 cursor-pointer group"
          >
            <div
              className={`w-full h-full duration-500 transform-style-3d relative ${
                isFlipped ? "rotate-y-180" : ""
              }`}
            >
              {/* FRONT (QUESTION) */}
              <div className="absolute inset-0 w-full h-full bg-white border-2 border-indigo-100 rounded-2xl p-6 flex flex-col justify-between backface-hidden shadow-md hover:shadow-lg transition-all duration-200">
                <span className="text-[10px] font-bold text-gray-300 font-mono tracking-widest uppercase">
                  Front
                </span>
                <div className="text-center text-gray-900 font-display font-semibold text-base py-2 max-h-[110px] overflow-y-auto">
                  {currentCard?.question}
                </div>
                <div className="text-[10px] flex items-center justify-center space-x-1 text-indigo-500/70 font-semibold uppercase tracking-widest font-mono">
                  <RefreshCw className="w-3 h-3 text-indigo-400 mr-1" />
                  <span>Click to Flip</span>
                </div>
              </div>

              {/* BACK (ANSWER) */}
              <div className="absolute inset-0 w-full h-full bg-indigo-600 rounded-2xl p-6 flex flex-col justify-between backface-hidden rotate-y-180 text-white shadow-lg shadow-indigo-600/10 border-2 border-indigo-700/50">
                <span className="text-[10px] font-bold text-indigo-200 font-mono tracking-widest uppercase">
                  Recall Answer
                </span>
                <div className="text-center text-indigo-50 font-sans font-medium text-sm py-2 max-h-[110px] overflow-y-auto">
                  {currentCard?.answer}
                </div>
                <div className="text-[10px] flex items-center justify-center space-x-1 text-indigo-200/80 font-semibold uppercase tracking-widest font-mono">
                  <RefreshCw className="w-3 h-3 text-indigo-300 mr-1" />
                  <span>Click to Flip</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Row */}
          <div className="w-full max-w-sm mt-6 flex items-center justify-between">
            <button
              onClick={handlePrev}
              className="p-2 rounded-full border border-gray-200 text-gray-400 hover:text-indigo-600 hover:bg-slate-50 transition-all cursor-pointer"
              title="Previous Card"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="flex gap-2">
              <button
                onClick={() => handleKnowledge(false)}
                className="px-5 py-2 bg-red-50 text-red-600 text-xs font-bold rounded-full border border-red-100 hover:bg-red-100 transition-all cursor-pointer shadow-sm"
              >
                AGAIN
              </button>
              <button
                onClick={() => handleKnowledge(true)}
                className="px-5 py-2 bg-green-50 text-green-600 text-xs font-bold rounded-full border border-green-100 hover:bg-green-100 transition-all cursor-pointer shadow-sm"
              >
                GOT IT
              </button>
            </div>

            <button
              onClick={handleNext}
              className="p-2 rounded-full border border-indigo-200 text-indigo-600 bg-indigo-50 hover:bg-indigo-100 transition-all cursor-pointer"
              title="Next Card"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>

      {/* Mastery and Progress Card (Indigo Theme) */}
      <div className="h-32 bg-indigo-900 rounded-xl p-4 flex flex-col justify-between text-white overflow-hidden relative shadow-sm">
        <div className="z-10">
          <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-widest font-mono">Study Progress</h3>
          <p className="text-2xl font-light mt-1">
            {deckMasteryPercent}% <span className="text-sm text-indigo-300 opacity-85">of deck completed</span>
          </p>
        </div>
        
        <div className="h-1.5 w-full bg-indigo-800 rounded-full overflow-hidden z-10">
          <div
            className="h-full bg-green-400 transition-all duration-300"
            style={{ width: `${deckMasteryPercent}%` }}
          />
        </div>

        {attemptedCount > 0 && (
          <div className="absolute top-4 right-4 z-10 text-[9px] font-mono text-indigo-200 tracking-wider">
            ACCURACY: {knownCount}/{attemptedCount}
            <button
              onClick={restartDeck}
              className="ml-2 underline text-red-300 hover:text-red-100 font-sans tracking-tight cursor-pointer"
            >
              Reset
            </button>
          </div>
        )}

        <div className="absolute -right-4 -bottom-4 opacity-10 pointer-events-none">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-32 w-32" fill="currentColor" viewBox="0 0 24 24">
            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9l-7-7z" />
          </svg>
        </div>
      </div>
    </div>
  );
}
