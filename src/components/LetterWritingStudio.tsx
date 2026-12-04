import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Eraser, PenTool, Play, Sparkles, Volume2 } from 'lucide-react';
import type { ArabicLetterItem } from '../utils/arabicAlphabet';
import { playGentleRetry, playSuccessChime, playTapChime, speakArabic } from '../utils/soundFx';

interface LetterWritingStudioProps {
  item: ArabicLetterItem;
  isWritten: boolean;
  onCompleteWriting: (letter: string) => Promise<void>;
}

const CRAYON_COLORS = [
  { id: 'sky', hex: '#2563EB', label: 'أزرق' },
  { id: 'emerald', hex: '#059669', label: 'أخضر' },
  { id: 'amber', hex: '#D97706', label: 'ذهبي' },
  { id: 'purple', hex: '#7C3AED', label: 'بنفسجي' },
];

export function LetterWritingStudio({
  item,
  isWritten,
  onCompleteWriting,
}: LetterWritingStudioProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const strokeDistanceRef = useRef(0);

  const [crayonColor, setCrayonColor] = useState(CRAYON_COLORS[0].hex);
  const [animatingDemo, setAnimatingDemo] = useState(false);
  const [demoStepIdx, setDemoStepIdx] = useState(0);
  const [hasDrawn, setHasDrawn] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    strokeDistanceRef.current = 0;
    setHasDrawn(false);
    setFeedback(null);
  };

  useEffect(() => {
    clearCanvas();
    setAnimatingDemo(true);
    setDemoStepIdx(0);
    const timer = setTimeout(() => setAnimatingDemo(false), 2600);
    return () => clearTimeout(timer);
  }, [item.letter]);

  useEffect(() => {
    if (!animatingDemo) return;
    const count = Math.max(1, item.strokeGuidePaths.length);
    const interval = setInterval(() => {
      setDemoStepIdx((prev) => (prev + 1) % count);
    }, 900);
    return () => clearInterval(interval);
  }, [animatingDemo, item.strokeGuidePaths.length]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const pt = getCoords(e);
    lastPointRef.current = pt;
    setHasDrawn(true);
    setFeedback(null);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = crayonColor;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pt = getCoords(e);
    const prev = lastPointRef.current ?? pt;
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    strokeDistanceRef.current += Math.hypot(dx, dy);

    ctx.strokeStyle = crayonColor;
    ctx.lineWidth = 20;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();

    lastPointRef.current = pt;
  };

  const handlePointerUp = () => {
    isDrawingRef.current = false;
    lastPointRef.current = null;
  };

  const handleCheckWriting = async () => {
    if (!hasDrawn || strokeDistanceRef.current < 45) {
      playGentleRetry();
      setFeedback('تتبّع شكل الحرف بإصبعك أو الفأرة أولاً على السطر المنقط!');
      return;
    }

    setSaving(true);
    try {
      await onCompleteWriting(item.letter);
      playSuccessChime();
      speakArabic(`أحسنت! كتابة رائعة لحرف ${item.name}`);
      setFeedback('ممتاز يا مبدع! تم حفظ إتقان كتابة الحرف بنجاح.');
    } finally {
      setSaving(false);
    }
  };

  const handleReplayDemo = () => {
    playTapChime();
    setDemoStepIdx(0);
    setAnimatingDemo(true);
    setTimeout(() => setAnimatingDemo(false), 2600);
  };

  return (
    <div className="bg-white rounded-[28px] border border-indigo-100 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
            <PenTool className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-extrabold text-slate-900">
              تعلّم كتابة حرف {item.name}
            </h3>
            <p className="text-xs text-slate-500">
              شاهد خطوات الكتابة ثم تتبّع الحرف على السطر
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playTapChime();
              speakArabic(`${item.name}، ${item.word}`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>نطق الحرف</span>
          </button>
          <button
            type="button"
            onClick={handleReplayDemo}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" />
            <span>شاهد الطريقة</span>
          </button>
        </div>
      </div>

      {/* Interactive Handwriting Canvas + Animated Guide */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
        <div className="md:col-span-7 relative rounded-3xl border-2 border-dashed border-indigo-200 bg-[#FAFCFF] overflow-hidden select-none">
          {/* Lined Paper Guides */}
          <div className="absolute inset-0 pointer-events-none flex flex-col justify-between py-8 px-4">
            <div className="border-b border-sky-200/70" />
            <div className="border-b border-dashed border-indigo-300/80" />
            <div className="border-b-2 border-emerald-400/70" />
            <div className="border-b border-sky-200/70" />
          </div>

          {/* Faint Guide Glyph */}
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none flex items-center justify-center font-display text-[150px] sm:text-[175px] font-extrabold text-indigo-200/55 leading-none"
          >
            {item.letter}
          </div>

          {/* Animated Stroke Guide SVG */}
          <svg
            viewBox="0 0 240 240"
            className={`absolute inset-0 w-full h-full pointer-events-none transition-opacity duration-300 ${
              animatingDemo ? 'opacity-100' : 'opacity-25'
            }`}
            aria-hidden="true"
          >
            {item.strokeGuidePaths.map((d, idx) => {
              const activeStroke = animatingDemo && idx === demoStepIdx;
              return (
                <path
                  key={`${item.letter}-stroke-${idx}`}
                  d={d}
                  fill="none"
                  stroke={activeStroke ? '#F59E0B' : '#818CF8'}
                  strokeWidth={activeStroke ? 9 : 4}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray={activeStroke ? '10 6' : '6 6'}
                />
              );
            })}
          </svg>

          {/* Drawing Canvas */}
          <canvas
            ref={canvasRef}
            width={420}
            height={320}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative z-10 w-full h-[250px] sm:h-[280px] touch-none cursor-crosshair"
          />
        </div>

        {/* Step-by-Step Writing Instructions & Crayon Picker */}
        <div className="md:col-span-5 flex flex-col justify-between gap-4 bg-[#F6F8FF] rounded-3xl p-4 sm:p-5 border border-indigo-100/80">
          <div className="space-y-3">
            <p className="font-display text-sm font-extrabold text-indigo-950">
              خطوات كتابة حرف ({item.letter}):
            </p>
            <ol className="space-y-2 text-xs sm:text-sm text-slate-700 leading-relaxed">
              {item.writingSteps.map((step, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="w-5 h-5 rounded-full bg-indigo-600 text-white text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>

          <div className="space-y-3 pt-3 border-t border-indigo-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">لون القلم:</span>
              <div className="flex items-center gap-2">
                {CRAYON_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    onClick={() => {
                      playTapChime();
                      setCrayonColor(c.hex);
                    }}
                    className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                      crayonColor === c.hex
                        ? 'border-slate-900 scale-110'
                        : 'border-white'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playTapChime();
                  clearCanvas();
                }}
                className="px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Eraser className="w-4 h-4" />
                <span>مسح</span>
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={handleCheckWriting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white font-display text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 shadow-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-200" />
                <span>{saving ? 'جاري الحفظ...' : 'أتممت الكتابة!'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {(feedback || isWritten) && (
        <div
          className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            feedback && feedback.includes('تتبّع')
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {feedback || `أحسنت! تم إتقان كتابة حرف (${item.letter}) وحصد نجمته.`}
          </span>
        </div>
      )}
    </div>
  );
}
