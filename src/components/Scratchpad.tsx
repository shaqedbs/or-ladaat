import React, { useEffect, useRef, useState } from 'react';
import { Eraser, Pen, RotateCcw, X } from 'lucide-react';

interface ScratchpadProps {
  onClose: () => void;
}

const PEN_COLORS = ['#145B82', '#C95A2B', '#2D7D5F'];

export const Scratchpad: React.FC<ScratchpadProps> = ({ onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const [color, setColor] = useState(PEN_COLORS[0]);
  const [isEraser, setIsEraser] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(300, Math.floor(rect.width * dpr));
    canvas.height = Math.max(200, Math.floor(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.scale(dpr, dpr);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
    }
  }, []);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPosRef.current = getPoint(e);
  };

  const handleMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const next = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(next.x, next.y);
    if (isEraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = 22;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
    }
    ctx.stroke();
    lastPosRef.current = next;
  };

  const handleUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <div className="scratchpad-panel">
      <div className="scratchpad-toolbar">
        <span className="scratchpad-title">✏️ לוח טיוטה לחישוב</span>
        <div className="scratchpad-tools">
          {PEN_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`color-dot ${!isEraser && color === c ? 'active' : ''}`}
              style={{ background: c }}
              onClick={() => {
                setColor(c);
                setIsEraser(false);
              }}
              aria-label="צבע עט"
            />
          ))}
          <button
            type="button"
            className={`icon-pill ${!isEraser ? 'active' : ''}`}
            onClick={() => setIsEraser(false)}
            title="עט"
          >
            <Pen size={16} />
          </button>
          <button
            type="button"
            className={`icon-pill ${isEraser ? 'active' : ''}`}
            onClick={() => setIsEraser(true)}
            title="מחק"
          >
            <Eraser size={16} />
          </button>
          <button type="button" className="icon-pill" onClick={clearCanvas} title="נקה לוח">
            <RotateCcw size={16} />
          </button>
          <button type="button" className="icon-pill" onClick={onClose} title="סגור לוח טיוטה">
            <X size={16} />
          </button>
        </div>
      </div>
      <div className="scratchpad-canvas-wrap">
        <canvas
          ref={canvasRef}
          className="scratchpad-canvas"
          onPointerDown={handleDown}
          onPointerMove={handleMove}
          onPointerUp={handleUp}
          onPointerLeave={handleUp}
        />
      </div>
    </div>
  );
};
