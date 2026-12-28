import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { speakHebrew, stopSpeaking } from '../utils/sound';

interface LetterTracingPadProps {
  text: string;
  spokenText: string;
  emoji?: string;
  subtitle?: string;
  soundEnabled: boolean;
  onComplete: () => void;
}

interface StrokeSegment {
  start: { x: number; y: number };
  /** SVG path in 560×270 viewBox showing standard Hebrew writing direction */
  path: string;
}

interface LetterStrokeGuide {
  strokes: StrokeSegment[];
}

/**
 * Guided start-points & writing-direction arrows for ALL 27 Hebrew letters
 * (22 regular א–ת + 5 final letters ך ם ן ף ץ) aligned to Rubik 800 @ 186px centered at (280, 141).
 */
const HEBREW_LETTER_STROKE_GUIDES: Record<string, LetterStrokeGuide> = {
  א: {
    strokes: [
      { start: { x: 242, y: 86 }, path: 'M 242 86 L 318 194' },
      { start: { x: 316, y: 86 }, path: 'M 316 86 L 292 128' },
    ],
  },
  ב: {
    strokes: [
      { start: { x: 238, y: 88 }, path: 'M 238 88 L 312 88 L 312 192' },
      { start: { x: 326, y: 192 }, path: 'M 326 192 L 234 192' },
    ],
  },
  ג: {
    strokes: [
      { start: { x: 246, y: 88 }, path: 'M 246 88 L 306 88 L 306 194' },
      { start: { x: 288, y: 152 }, path: 'M 288 152 L 244 194' },
    ],
  },
  ד: {
    strokes: [
      { start: { x: 238, y: 88 }, path: 'M 238 88 L 324 88' },
      { start: { x: 306, y: 92 }, path: 'M 306 92 L 306 194' },
    ],
  },
  ה: {
    strokes: [
      { start: { x: 238, y: 88 }, path: 'M 238 88 L 318 88 L 318 194' },
      { start: { x: 246, y: 126 }, path: 'M 246 126 L 246 194' },
    ],
  },
  ו: {
    strokes: [{ start: { x: 274, y: 86 }, path: 'M 274 86 L 284 86 L 284 194' }],
  },
  ז: {
    strokes: [
      { start: { x: 254, y: 88 }, path: 'M 254 88 L 304 88' },
      { start: { x: 282, y: 92 }, path: 'M 282 92 L 278 194' },
    ],
  },
  ח: {
    strokes: [
      { start: { x: 240, y: 88 }, path: 'M 240 88 L 318 88 L 318 194' },
      { start: { x: 244, y: 92 }, path: 'M 244 92 L 244 194' },
    ],
  },
  ט: {
    strokes: [
      { start: { x: 242, y: 88 }, path: 'M 242 88 L 242 184 Q 242 196 282 196 Q 318 196 318 144 Q 318 92 288 92' },
    ],
  },
  י: {
    strokes: [{ start: { x: 274, y: 88 }, path: 'M 274 88 L 286 88 L 286 138' }],
  },
  כ: {
    strokes: [
      { start: { x: 240, y: 88 }, path: 'M 240 88 L 304 88 Q 318 88 318 140 Q 318 192 304 192 L 240 192' },
    ],
  },
  ל: {
    strokes: [
      { start: { x: 256, y: 58 }, path: 'M 256 58 L 256 106 L 314 106 L 284 194' },
    ],
  },
  מ: {
    strokes: [
      { start: { x: 248, y: 88 }, path: 'M 248 88 Q 314 86 316 142 L 316 194' },
      { start: { x: 254, y: 112 }, path: 'M 254 112 L 244 194' },
    ],
  },
  נ: {
    strokes: [
      { start: { x: 266, y: 88 }, path: 'M 266 88 L 298 88 L 298 192 L 252 192' },
    ],
  },
  ס: {
    strokes: [
      { start: { x: 242, y: 88 }, path: 'M 242 88 L 312 88 Q 322 142 296 188 Q 252 198 242 144 L 242 94' },
    ],
  },
  ע: {
    strokes: [
      { start: { x: 244, y: 88 }, path: 'M 244 88 L 260 176 L 316 192' },
      { start: { x: 314, y: 88 }, path: 'M 314 88 L 296 176' },
    ],
  },
  פ: {
    strokes: [
      { start: { x: 244, y: 120 }, path: 'M 244 120 Q 244 88 286 88 Q 318 88 318 142 Q 318 192 246 192' },
    ],
  },
  צ: {
    strokes: [
      { start: { x: 244, y: 88 }, path: 'M 244 88 L 312 190 L 246 192' },
      { start: { x: 314, y: 88 }, path: 'M 314 88 L 290 144' },
    ],
  },
  ק: {
    strokes: [
      { start: { x: 238, y: 88 }, path: 'M 238 88 L 318 88 L 318 164' },
      { start: { x: 252, y: 122 }, path: 'M 252 122 L 252 224' },
    ],
  },
  ר: {
    strokes: [
      { start: { x: 240, y: 88 }, path: 'M 240 88 L 308 88 Q 316 90 316 194' },
    ],
  },
  ש: {
    strokes: [
      { start: { x: 236, y: 88 }, path: 'M 236 88 L 244 188 Q 280 198 318 184 L 324 88' },
      { start: { x: 280, y: 90 }, path: 'M 280 90 L 278 178' },
    ],
  },
  ת: {
    strokes: [
      { start: { x: 240, y: 88 }, path: 'M 240 88 L 316 88 L 316 194' },
      { start: { x: 248, y: 92 }, path: 'M 248 92 L 248 192 L 228 192' },
    ],
  },
  // 5 Final Letters (אותיות מנצפ״ך)
  ך: {
    strokes: [
      { start: { x: 244, y: 88 }, path: 'M 244 88 L 312 88 L 312 224' },
    ],
  },
  ם: {
    strokes: [
      { start: { x: 240, y: 88 }, path: 'M 240 88 L 318 88 L 318 192 L 242 192 L 242 94' },
    ],
  },
  ן: {
    strokes: [
      { start: { x: 274, y: 88 }, path: 'M 274 88 L 284 88 L 284 224' },
    ],
  },
  ף: {
    strokes: [
      { start: { x: 248, y: 120 }, path: 'M 248 120 Q 248 88 312 88 L 312 224' },
    ],
  },
  ץ: {
    strokes: [
      { start: { x: 248, y: 88 }, path: 'M 248 88 L 288 148 L 288 224' },
      { start: { x: 314, y: 88 }, path: 'M 314 88 L 290 144' },
    ],
  },
};

const TRACE_COLORS = [
  { hex: '#D95F4C', label: 'אָדֹם תּוּת' },
  { hex: '#1E78B4', label: 'כָּחֹל שָׁמַיִם' },
  { hex: '#2F9B82', label: 'יָרֹק טֶבַע' },
  { hex: '#E09B18', label: 'זָהָב שֶׁמֶשׁ' },
  { hex: '#B8529E', label: 'וָרֹד פֶּרַח' },
];

const CANVAS_W = 560;
const CANVAS_H = 270;
/** Raw mask coverage (0..1) required to unlock the "סִיַּמְתִּי!" button */
const RAW_UNLOCK_THRESHOLD = 0.45;
/** Raw mask coverage (0..1) required for automatic completion */
const RAW_AUTOCOMPLETE_THRESHOLD = 0.72;
/** Minimum fraction of drawn pixels that must fall inside the expanded corridor around the letter */
const MIN_PRECISION_RATIO = 0.45;
/** Corridor halo width around glyph strokes (allows natural kindergarten hand wobble, blocks wild scribbling) */
const CORRIDOR_LINE_WIDTH = 44;

export const LetterTracingPad: React.FC<LetterTracingPadProps> = ({
  text,
  spokenText,
  emoji,
  subtitle,
  soundEnabled,
  onComplete,
}) => {
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const corridorCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const totalMaskPixelsRef = useRef<number>(1);
  const hasDrawnRef = useRef<boolean>(false);
  const doneRef = useRef<boolean>(false);
  const lastCoverageCalcRef = useRef<number>(0);

  const [prevText, setPrevText] = useState(text);
  const [color, setColor] = useState(TRACE_COLORS[0].hex);
  const [coveragePct, setCoveragePct] = useState(0);
  const [canFinish, setCanFinish] = useState(false);
  const [offTrackHint, setOffTrackHint] = useState(false);
  const [hasStartedDrawing, setHasStartedDrawing] = useState(false);
  const [done, setDone] = useState(false);

  if (prevText !== text) {
    setPrevText(text);
    setCoveragePct(0);
    setCanFinish(false);
    setOffTrackHint(false);
    setHasStartedDrawing(false);
    setDone(false);
  }

  // Stop any in-progress TTS when unmounting
  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const drawCanvasMasks = useCallback(
    (clearDrawing: boolean) => {
      const drawCanvas = drawCanvasRef.current;
      const maskCanvas = maskCanvasRef.current;
      const corridorCanvas = corridorCanvasRef.current;
      if (!drawCanvas || !maskCanvas || !corridorCanvas) return;

      if (clearDrawing) {
        drawCanvas.width = CANVAS_W;
        drawCanvas.height = CANVAS_H;
        const dctx = drawCanvas.getContext('2d');
        dctx?.clearRect(0, 0, CANVAS_W, CANVAS_H);
        hasDrawnRef.current = false;
        doneRef.current = false;
        activePointerIdRef.current = null;
        drawingRef.current = false;
        lastPosRef.current = null;
      }

      maskCanvas.width = CANVAS_W;
      maskCanvas.height = CANVAS_H;
      corridorCanvas.width = CANVAS_W;
      corridorCanvas.height = CANVAS_H;

      const mctx = maskCanvas.getContext('2d');
      const cctx = corridorCanvas.getContext('2d');
      if (!mctx || !cctx) return;

      mctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
      cctx.clearRect(0, 0, CANVAS_W, CANVAS_H);

      const traceText = text.replace(/[\u0591-\u05C7]/g, '');
      const plainLen = traceText.length;
      const fontSize = plainLen <= 1 ? 186 : plainLen <= 3 ? 132 : plainLen <= 5 ? 102 : 84;
      const fontSpec = `800 ${fontSize}px "Rubik", "Heebo", sans-serif`;

      // 1. Exact letter glyph mask
      mctx.font = fontSpec;
      mctx.textAlign = 'center';
      mctx.textBaseline = 'middle';
      mctx.fillStyle = '#000000';
      mctx.direction = 'rtl';
      mctx.fillText(traceText, CANVAS_W / 2, CANVAS_H / 2 + 6);

      // 2. Expanded corridor tolerance band around the letter
      cctx.font = fontSpec;
      cctx.textAlign = 'center';
      cctx.textBaseline = 'middle';
      cctx.fillStyle = '#000000';
      cctx.strokeStyle = '#000000';
      cctx.lineWidth = CORRIDOR_LINE_WIDTH;
      cctx.lineJoin = 'round';
      cctx.lineCap = 'round';
      cctx.direction = 'rtl';
      cctx.strokeText(traceText, CANVAS_W / 2, CANVAS_H / 2 + 6);
      cctx.fillText(traceText, CANVAS_W / 2, CANVAS_H / 2 + 6);

      const img = mctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
      let count = 0;
      for (let i = 3; i < img.length; i += 16) {
        if (img[i] > 80) count++;
      }
      totalMaskPixelsRef.current = Math.max(1, count);
    },
    [text]
  );

  const initCanvases = useCallback(() => {
    drawCanvasMasks(true);
    setCoveragePct(0);
    setCanFinish(false);
    setOffTrackHint(false);
    setHasStartedDrawing(false);
    setDone(false);
  }, [drawCanvasMasks]);

  useEffect(() => {
    let cancelled = false;
    drawCanvasMasks(true);
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          // Rebuild masks after "Rubik" font loads without wiping user drawing if they already started
          drawCanvasMasks(!hasDrawnRef.current);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [drawCanvasMasks]);

  const evaluateTracing = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    const corridorCanvas = corridorCanvasRef.current;
    if (!drawCanvas || !maskCanvas || !corridorCanvas) {
      return { displayPct: 0, meetsUnlock: false, meetsAuto: false, isOffTrack: false };
    }
    const dctx = drawCanvas.getContext('2d');
    const mctx = maskCanvas.getContext('2d');
    const cctx = corridorCanvas.getContext('2d');
    if (!dctx || !mctx || !cctx) {
      return { displayPct: 0, meetsUnlock: false, meetsAuto: false, isOffTrack: false };
    }

    const dImg = dctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
    const mImg = mctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;
    const cImg = cctx.getImageData(0, 0, CANVAS_W, CANVAS_H).data;

    let maskHit = 0;
    let totalDrawn = 0;
    let inCorridorDrawn = 0;

    for (let i = 3; i < mImg.length; i += 16) {
      const drawn = dImg[i] > 40;
      if (drawn) {
        totalDrawn++;
        if (cImg[i] > 40) inCorridorDrawn++;
        if (mImg[i] > 80) maskHit++;
      }
    }

    const rawCoverage = maskHit / totalMaskPixelsRef.current;
    const precision = totalDrawn > 0 ? inCorridorDrawn / totalDrawn : 1;
    const isOffTrack = totalDrawn >= 60 && precision < MIN_PRECISION_RATIO;

    // Scale rawCoverage transparently so 72% raw coverage reaches 100% display,
    // and penalize wild off-letter scribbling so 0% on-letter coverage never progresses.
    const precisionFactor = isOffTrack ? precision / MIN_PRECISION_RATIO : 1;
    const displayPct = Math.min(
      100,
      Math.round((rawCoverage / RAW_AUTOCOMPLETE_THRESHOLD) * 100 * precisionFactor)
    );

    const meetsUnlock = !isOffTrack && rawCoverage >= RAW_UNLOCK_THRESHOLD;
    const meetsAuto = !isOffTrack && rawCoverage >= RAW_AUTOCOMPLETE_THRESHOLD;

    return { displayPct, meetsUnlock, meetsAuto, isOffTrack };
  }, []);

  const updateProgress = useCallback(() => {
    const { displayPct, meetsUnlock, meetsAuto, isOffTrack } = evaluateTracing();
    setCoveragePct(displayPct);
    setCanFinish(meetsUnlock);
    setOffTrackHint(isOffTrack);
    if (meetsAuto && !doneRef.current) {
      doneRef.current = true;
      setDone(true);
      onComplete();
    }
  }, [evaluateTracing, onComplete]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    // Lock to a single active pointer so multi-touch on tablets never draws lines across the pad
    if (activePointerIdRef.current !== null) return;
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without active pointer capture
    }
    drawingRef.current = true;
    hasDrawnRef.current = true;
    setHasStartedDrawing(true);
    const pt = getPoint(e);
    lastPosRef.current = pt;
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.fillStyle = color;
      ctx.arc(pt.x, pt.y, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || activePointerIdRef.current !== e.pointerId || !lastPosRef.current) {
      return;
    }
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const next = getPoint(e);

    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(next.x, next.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPosRef.current = next;

    // Live throttled coverage update while drawing
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastCoverageCalcRef.current >= 120) {
      lastCoverageCalcRef.current = now;
      updateProgress();
    }
  };

  const handleUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
      return;
    }
    if (!drawingRef.current) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore if already released
    }
    drawingRef.current = false;
    activePointerIdRef.current = null;
    lastPosRef.current = null;
    updateProgress();
  };

  const traceText = text.replace(/[\u0591-\u05C7]/g, '');
  const plainLen = traceText.length;
  const svgFontSize = plainLen <= 1 ? 186 : plainLen <= 3 ? 132 : plainLen <= 5 ? 102 : 84;
  const singleLetterGuide = plainLen === 1 ? HEBREW_LETTER_STROKE_GUIDES[traceText] : null;
  const wordGuideRightX = plainLen <= 3 ? 390 : plainLen <= 5 ? 435 : 465;
  const wordGuideLeftX = plainLen <= 3 ? 170 : plainLen <= 5 ? 125 : 95;

  return (
    <div className="tracing-pad-wrap">
      <div className="tracing-top-bar">
        <div className="tracing-target-chip">
          {emoji && <span className="tracing-emoji">{emoji}</span>}
          <div>
            <strong>{subtitle || text}</strong>
          </div>
        </div>

        <div className="tracing-controls">
          <button
            type="button"
            className={`btn btn-sm ${soundEnabled ? 'btn-primary' : 'btn-soft'}`}
            disabled={!soundEnabled}
            title={soundEnabled ? 'הַשְׁמָעַת הָאוֹת אוֹ הַמִּלָּה' : 'הַצְּלִילִים מֻשְׁתָּקִים'}
            onClick={() => {
              if (soundEnabled) speakHebrew(spokenText, false);
            }}
          >
            {soundEnabled ? (
              <>
                <Volume2 size={18} /> לִשְׁמֹעַ
              </>
            ) : (
              <>
                <VolumeX size={18} /> מֻשְׁתָּק
              </>
            )}
          </button>
          <div className="trace-colors-row">
            {TRACE_COLORS.map((c) => (
              <button
                key={c.hex}
                type="button"
                className={`trace-color-dot ${color === c.hex ? 'active' : ''}`}
                style={{ background: c.hex }}
                onClick={() => setColor(c.hex)}
                aria-label={c.label}
                title={c.label}
              />
            ))}
          </div>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={initCanvases}
            title="נִקּוּי וְהַתְחָלָה מֵחָדָשׁ"
          >
            <RotateCcw size={16} /> נִקּוּי
          </button>
        </div>
      </div>

      {/* Guided Notebook Canvas with Start Points, Direction Arrows & Animated Hand Demo */}
      <div className="tracing-stage">
        <div className="tracing-notebook-lines" aria-hidden="true" />
        <svg
          viewBox="0 0 560 270"
          preserveAspectRatio="xMidYMid meet"
          className="tracing-ghost-text"
          style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <defs>
            <marker
              id="traceArrowPrimary"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5.5"
              markerHeight="5.5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#16a34a" />
            </marker>
            <marker
              id="traceArrowSecondary"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563eb" />
            </marker>
          </defs>

          <text
            x="280"
            y="141"
            textAnchor="middle"
            dominantBaseline="central"
            direction="rtl"
            fontFamily='"Rubik", "Heebo", sans-serif'
            fontWeight="800"
            fontSize={svgFontSize}
            fill="rgba(42, 74, 114, 0.14)"
            stroke="rgba(42, 74, 114, 0.28)"
            strokeWidth="2"
            strokeDasharray="6 6"
          >
            {traceText}
          </text>

          {/* Single-letter numbered start points & directional stroke arrows */}
          {singleLetterGuide &&
            !done &&
            singleLetterGuide.strokes.map((st, idx) => {
              const isPrimary = idx === 0;
              return (
                <g key={idx} className={isPrimary ? 'tracing-guide-primary' : 'tracing-guide-secondary'}>
                  <path
                    d={st.path}
                    fill="none"
                    stroke={isPrimary ? 'rgba(22, 163, 74, 0.78)' : 'rgba(37, 99, 235, 0.65)'}
                    strokeWidth={isPrimary ? 3.5 : 2.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="7 6"
                    markerEnd={isPrimary ? 'url(#traceArrowPrimary)' : 'url(#traceArrowSecondary)'}
                  />
                  <circle
                    cx={st.start.x}
                    cy={st.start.y}
                    r={isPrimary ? 12 : 10}
                    fill={isPrimary ? '#16a34a' : '#2563eb'}
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    className={isPrimary && !hasStartedDrawing ? 'tracing-start-dot-pulse' : undefined}
                  />
                  <text
                    x={st.start.x}
                    y={st.start.y + 0.5}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontFamily='"Rubik", sans-serif'
                    fontWeight="800"
                    fontSize={isPrimary ? 12 : 10}
                    fill="#ffffff"
                    stroke="none"
                  >
                    {idx + 1}
                  </text>
                </g>
              );
            })}

          {/* Multi-letter word RTL start indicator & directional guide */}
          {!singleLetterGuide && !done && (
            <g className="tracing-guide-primary">
              <path
                d={`M ${wordGuideRightX} 44 L ${wordGuideLeftX} 44`}
                fill="none"
                stroke="rgba(22, 163, 74, 0.72)"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeDasharray="7 6"
                markerEnd="url(#traceArrowPrimary)"
              />
              <circle
                cx={wordGuideRightX}
                cy={44}
                r="11"
                fill="#16a34a"
                stroke="#ffffff"
                strokeWidth="2.5"
                className={!hasStartedDrawing ? 'tracing-start-dot-pulse' : undefined}
              />
              <text
                x={wordGuideRightX}
                y={44.5}
                textAnchor="middle"
                dominantBaseline="central"
                fontFamily='"Rubik", sans-serif'
                fontWeight="800"
                fontSize="11"
                fill="#ffffff"
                stroke="none"
              >
                1
              </text>
            </g>
          )}
        </svg>

        {!hasStartedDrawing && !done && (
          <div className="tracing-finger-guide" aria-hidden="true">
            <span className="finger-glide-icon">✍️👆</span>
          </div>
        )}
        <canvas
          ref={drawCanvasRef}
          className="tracing-canvas"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerCancel={handleUp}
          onLostPointerCapture={handleUp}
        />
        <canvas ref={maskCanvasRef} style={{ display: 'none' }} />
        <canvas ref={corridorCanvasRef} style={{ display: 'none' }} />
      </div>

      {offTrackHint && !done && (
        <div className="tracing-offtrack-hint" role="status" aria-live="polite">
          ✏️ נַעֲבֹר קָרוֹב לַקַּוִּים הַמְּקֻוְקָוִים שֶׁל הָאוֹת — אֶפְשָׁר גַּם לִלְחֹץ עַל <strong>נִקּוּי</strong>!
        </div>
      )}

      <div className="tracing-footer">
        <div className="tracing-progress-wrap">
          <span>
            <Sparkles size={16} /> ⭐ <strong>{coveragePct}%</strong>
          </span>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${coveragePct}%` }} />
          </div>
        </div>

        {!done && (
          <button
            type="button"
            className={`btn btn-primary btn-lg ${canFinish ? 'kinder-pulse-go' : ''}`}
            disabled={!canFinish}
            onClick={() => {
              if (!canFinish || doneRef.current) return;
              doneRef.current = true;
              setDone(true);
              onComplete();
            }}
          >
            <Check size={22} /> סִיַּמְתִּי! ✨
          </button>
        )}
      </div>
    </div>
  );
};
