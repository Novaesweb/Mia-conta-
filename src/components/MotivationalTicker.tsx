import React, { useState, useEffect } from 'react';
import { Sparkles, ChevronLeft, ChevronRight, Pause, Play, Flame, Award } from 'lucide-react';
import { IMPACT_AND_MOTIVATIONAL_PHRASES } from '../lib/constants';

interface MotivationalTickerProps {
  intervalSeconds?: number;
}

export const MotivationalTicker: React.FC<MotivationalTickerProps> = ({ intervalSeconds = 60 }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [progress, setProgress] = useState(0);

  const totalPhrases = IMPACT_AND_MOTIVATIONAL_PHRASES.length;
  const currentPhrase = IMPACT_AND_MOTIVATIONAL_PHRASES[currentIndex];

  useEffect(() => {
    if (isPaused) return;

    // Progress bar update every 100ms
    const stepMs = 100;
    const totalSteps = (intervalSeconds * 1000) / stepMs;
    let stepCount = 0;

    const timer = setInterval(() => {
      stepCount++;
      const currentProg = Math.min((stepCount / totalSteps) * 100, 100);
      setProgress(currentProg);

      if (stepCount >= totalSteps) {
        stepCount = 0;
        setCurrentIndex((prev) => (prev + 1) % totalPhrases);
        setProgress(0);
      }
    }, stepMs);

    return () => clearInterval(timer);
  }, [currentIndex, isPaused, intervalSeconds, totalPhrases]);

  const handleNext = () => {
    setProgress(0);
    setCurrentIndex((prev) => (prev + 1) % totalPhrases);
  };

  const handlePrev = () => {
    setProgress(0);
    setCurrentIndex((prev) => (prev - 1 + totalPhrases) % totalPhrases);
  };

  const togglePause = () => {
    setIsPaused((prev) => !prev);
  };

  return (
    <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-slate-900 via-indigo-950/70 to-slate-900 border border-indigo-500/20 shadow-md">
      {/* 60-second progress line */}
      <div
        className="absolute top-0 left-0 h-0.5 bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-100 ease-linear opacity-70"
        style={{ width: `${progress}%` }}
      />

      <div className="flex flex-col sm:flex-row items-center justify-between gap-2.5 px-3.5 py-2.5 sm:py-2">
        {/* Left: Badge & Quote */}
        <div className="flex items-center gap-2.5 w-full sm:w-auto flex-1 min-w-0">
          <div
            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold tracking-wide uppercase ${
              currentPhrase.type === 'impact'
                ? 'bg-indigo-500/20 border border-indigo-500/30 text-indigo-300'
                : 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300'
            }`}
          >
            {currentPhrase.type === 'impact' ? (
              <>
                <Award className="w-3 h-3 text-indigo-400" />
                <span>Impacto</span>
              </>
            ) : (
              <>
                <Flame className="w-3 h-3 text-emerald-400" />
                <span>Foco</span>
              </>
            )}
          </div>

          <p className="text-xs sm:text-sm font-medium text-slate-200 truncate transition-opacity duration-300 italic">
            "{currentPhrase.text}"
          </p>
        </div>

        {/* Right: Controls & Counter */}
        <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto text-xs text-slate-400">
          <span className="text-[11px] tabular-nums text-slate-500 mr-1">
            {currentIndex + 1}/{totalPhrases} • {Math.round(intervalSeconds - (progress / 100) * intervalSeconds)}s
          </span>

          <button
            type="button"
            onClick={togglePause}
            title={isPaused ? 'Continuar rotação' : 'Pausar'}
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            {isPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
          </button>

          <button
            type="button"
            onClick={handlePrev}
            title="Frase anterior"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            title="Próxima frase"
            className="p-1 rounded hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
