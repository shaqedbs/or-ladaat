import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { speakHebrew } from '../utils/sound';

interface LetterTracingPadProps {
  text: string;
  spokenText: string;
  emoji?: string;
  subtitle?: string;
  soundEnabled: boolean;
  onComplete: () => void;
}

const TRACE_COLORS = [
  { hex: '#D95F4C', label: 'אדום תות' },
  { hex: '#1E78B4', label: 'כחול שמיים' },
  { hex: '#2F9B82', label: 'ירוק טבע' },
  { hex: '#E09B18', label: 'זהב שמש' },
  { hex: '#B8529E', label: 'ורוד פרח' },
];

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
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const totalMaskPixelsRef = useRef<number>(1);
  const strokedLengthRef = useRef<number>(0);

  const [color, setColor] = useState(TRACE_COLORS[0].hex);
  const [coveragePct, setCoveragePct] = useState(0);
  const [hasEnoughStroke, setHasEnoughStroke] = useState(false);
  const [hasStartedDrawing, setHasStartedDrawing] = useState(false);
  const [done, setDone] = useState(false);

  const initCanvases = useCallback(() => {
    const drawCanvas = drawCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!drawCanvas || !maskCanvas) return;

    const width = 560;
    const height = 270;
    drawCanvas.width = width;
    drawCanvas.height = height;
    maskCanvas.width = width;
    maskCanvas.height = height;

    const dctx = drawCanvas.getContext('2d');
    const mctx = maskCanvas.getContext('2d');
    if (!dctx || !mctx) return;

    dctx.clearRect(0, 0, width, height);
    mctx.clearRect(0, 0, width, height);

    const traceText = text.replace(/[\u0591-\u05C7]/g, '');
    const plainLen = traceText.length;
    const fontSize = plainLen <= 1 ? 186 : plainLen <= 3 ? 132 : plainLen <= 5 ? 102 : 84;
    const fontSpec = `800 ${fontSize}px "Rubik", "Heebo", sans-serif`;

    mctx.font = fontSpec;
    mctx.textAlign = 'center';
    mctx.textBaseline = 'middle';
    mctx.fillStyle = '#000000';
    mctx.direction = 'rtl';
    mctx.fillText(traceText, width / 2, height / 2 + 6);

    const img = mctx.getImageData(0, 0, width, height).data;
    let count = 0;
    for (let i = 3; i < img.length; i += 16) {
      if (img[i] > 80) count++;
    }
    totalMaskPixelsRef.current = Math.max(1, count);
    strokedLengthRef.current = 0;
    setCoveragePct(0);
    setHasEnoughStroke(false);
    setHasStartedDrawing(false);
    setDone(false);
  }, [text]);

  useEffect(() => {
    initCanvases();
  }, [initCanvases]);

  const computeCoverage = () => {
    const drawCanvas = drawCanvasRef.current;
    const maskCanvas = maskCanvasRef.current;
    if (!drawCanvas || !maskCanvas) return 0;
    const dctx = drawCanvas.getContext('2d');
    const mctx = maskCanvas.getContext('2d');
    if (!dctx || !mctx) return 0;

    const dImg = dctx.getImageData(0, 0, drawCanvas.width, drawCanvas.height).data;
    const mImg = mctx.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
    let hit = 0;
    for (let i = 3; i < mImg.length; i += 16) {
      if (mImg[i] > 80 && dImg[i] > 40) hit++;
    }
    const rawPct = Math.round((hit / totalMaskPixelsRef.current) * 100);
    const friendlyPct = Math.min(100, Math.round((rawPct / 36) * 100));
    return friendlyPct;
  };

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = drawCanvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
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
    if (!drawingRef.current || !lastPosRef.current) return;
    const ctx = drawCanvasRef.current?.getContext('2d');
    if (!ctx) return;
    const next = getPoint(e);
    const dx = next.x - lastPosRef.current.x;
    const dy = next.y - lastPosRef.current.y;
    strokedLengthRef.current += Math.hypot(dx, dy);

    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(next.x, next.y);
    ctx.strokeStyle = color;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
    lastPosRef.current = next;
  };

  const handleUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPosRef.current = null;
    const pct = computeCoverage();
    setCoveragePct(pct);
    if (strokedLengthRef.current >= 140) {
      setHasEnoughStroke(true);
    }
    if (pct >= 100 && !done) {
      setDone(true);
      onComplete();
    }
  };

  const traceText = text.replace(/[\u0591-\u05C7]/g, '');
  const plainLen = traceText.length;
  const svgFontSize = plainLen <= 1 ? 186 : plainLen <= 3 ? 132 : plainLen <= 5 ? 102 : 84;
  void soundEnabled;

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
            className="btn btn-primary btn-sm"
            onClick={() => speakHebrew(spokenText, false)}
          >
            <Volume2 size={18} /> שִׁמְעִי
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
          <button type="button" className="btn btn-soft btn-sm" onClick={initCanvases} title="נקה והתחל שוב">
            <RotateCcw size={16} /> נקה
          </button>
        </div>
      </div>

      {/* Guided Notebook Canvas with Animated Finger Gesture Demo */}
      <div className="tracing-stage">
        <div className="tracing-notebook-lines" aria-hidden="true" />
        <svg
          viewBox="0 0 560 270"
          preserveAspectRatio="none"
          className="tracing-ghost-text"
          style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        >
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
          onPointerLeave={handleUp}
          onPointerCancel={handleUp}
        />
        <canvas ref={maskCanvasRef} style={{ display: 'none' }} />
      </div>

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
            className={`btn btn-primary btn-lg ${coveragePct >= 20 || hasEnoughStroke ? 'kinder-pulse-go' : ''}`}
            disabled={coveragePct < 20 && !hasEnoughStroke}
            onClick={() => {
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
