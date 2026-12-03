import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Eraser,
  Grid,
  Maximize2,
  Minimize2,
  Minus,
  Pen,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { registerBackHandler } from '../utils/backNavigation';

interface ScratchpadProps {
  onClose: () => void;
  questionHint?: string;
}

type DrawTool = 'pen' | 'line' | 'eraser';

type ShapeKind =
  | 'rect'
  | 'triangle'
  | 'circle'
  | 'right-angle'
  | 'parallelogram'
  | 'fraction-circle'
  | 'number-line';

interface StrokePoint {
  x: number;
  y: number;
}

interface CanvasStroke {
  id: string;
  tool: DrawTool;
  color: string;
  width: number;
  points: StrokePoint[];
}

type CanvasOverlay =
  | {
      id: string;
      kind: 'shape';
      shape: ShapeKind;
      x: number;
      y: number;
      scale: number;
      color: string;
    }
  | {
      id: string;
      kind: 'label';
      text: string;
      dir: 'ltr' | 'rtl';
      x: number;
      y: number;
      color: string;
    };

type HistoryEntry = { type: 'stroke'; id: string } | { type: 'overlay'; id: string };

const PEN_COLORS = [
  { hex: '#145B82', label: 'כחול' },
  { hex: '#C95A2B', label: 'כתום' },
  { hex: '#2D7D5F', label: 'ירוק' },
  { hex: '#1E293B', label: 'שחור' },
];

const SHAPE_STAMPS: { kind: ShapeKind; icon: string; label: string }[] = [
  { kind: 'rect', icon: '⬜', label: 'מלבן' },
  { kind: 'triangle', icon: '🔺', label: 'משולש+גובה' },
  { kind: 'circle', icon: '⭕', label: 'מעגל+רדיוס' },
  { kind: 'right-angle', icon: '📐', label: 'זווית 90°' },
  { kind: 'parallelogram', icon: '🔷', label: 'מקבילית' },
  { kind: 'fraction-circle', icon: '🍕', label: 'עיגול שבר' },
  { kind: 'number-line', icon: '📏', label: 'ציר מספרים' },
];

const DIGIT_KEYS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'];
const OPERATOR_KEYS = ['+', '−', '×', '÷', '=', '(', ')', '/', '%', ':', '²', '√', 'π', '°', '<', '>', 'x', 'y'];

let scratchSeq = 1;
function nextId(prefix: string): string {
  scratchSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${scratchSeq}`;
}

function renderShapeSvg(shape: ShapeKind, color: string): React.ReactNode {
  switch (shape) {
    case 'rect':
      return (
        <svg viewBox="0 0 150 96" width="150" height="96" className="stamp-svg">
          <rect x="14" y="14" width="122" height="68" fill={`${color}14`} stroke={color} strokeWidth="2.8" rx="2" />
          <path d="M 14 70 L 26 70 L 26 82" fill="none" stroke={color} strokeWidth="1.8" />
          <line x1="70" y1="8" x2="80" y2="20" stroke={color} strokeWidth="1.8" />
          <line x1="70" y1="76" x2="80" y2="88" stroke={color} strokeWidth="1.8" />
        </svg>
      );
    case 'triangle':
      return (
        <svg viewBox="0 0 150 112" width="150" height="112" className="stamp-svg">
          <polygon points="75,12 16,96 134,96" fill={`${color}14`} stroke={color} strokeWidth="2.8" />
          <line x1="75" y1="12" x2="75" y2="96" stroke={color} strokeWidth="2" strokeDasharray="5 4" />
          <path d="M 75 84 L 87 84 L 87 96" fill="none" stroke={color} strokeWidth="1.8" />
          <text x="82" y="58" fontSize="14" fontWeight="700" fill={color}>
            h
          </text>
        </svg>
      );
    case 'circle':
      return (
        <svg viewBox="0 0 116 116" width="116" height="116" className="stamp-svg">
          <circle cx="58" cy="58" r="46" fill={`${color}14`} stroke={color} strokeWidth="2.8" />
          <circle cx="58" cy="58" r="3.4" fill={color} />
          <line x1="58" y1="58" x2="104" y2="58" stroke={color} strokeWidth="2.2" strokeDasharray="4 3" />
          <text x="77" y="51" fontSize="14" fontWeight="700" fill={color}>
            r
          </text>
        </svg>
      );
    case 'right-angle':
      return (
        <svg viewBox="0 0 110 100" width="110" height="100" className="stamp-svg">
          <path d="M 18 14 L 18 82 L 94 82" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
          <path d="M 18 62 L 38 62 L 38 82" fill={`${color}1c`} stroke={color} strokeWidth="2" />
          <text x="44" y="68" fontSize="14" fontWeight="800" fill={color}>
            90°
          </text>
        </svg>
      );
    case 'parallelogram':
      return (
        <svg viewBox="0 0 160 96" width="160" height="96" className="stamp-svg">
          <polygon points="40,14 146,14 120,82 14,82" fill={`${color}14`} stroke={color} strokeWidth="2.8" />
          <line x1="40" y1="14" x2="40" y2="82" stroke={color} strokeWidth="2" strokeDasharray="5 4" />
          <path d="M 40 70 L 52 70 L 52 82" fill="none" stroke={color} strokeWidth="1.8" />
        </svg>
      );
    case 'fraction-circle':
      return (
        <svg viewBox="0 0 116 116" width="116" height="116" className="stamp-svg">
          <circle cx="58" cy="58" r="46" fill={`${color}10`} stroke={color} strokeWidth="2.6" />
          <path d="M 58 58 L 58 12 A 46 46 0 0 1 104 58 Z" fill={`${color}35`} />
          <line x1="58" y1="12" x2="58" y2="104" stroke={color} strokeWidth="2" />
          <line x1="12" y1="58" x2="104" y2="58" stroke={color} strokeWidth="2" />
        </svg>
      );
    case 'number-line':
      return (
        <svg viewBox="0 0 210 52" width="210" height="52" className="stamp-svg">
          <line x1="10" y1="24" x2="200" y2="24" stroke={color} strokeWidth="2.6" />
          <polygon points="200,24 191,18 191,30" fill={color} />
          {[0, 1, 2, 3, 4, 5].map((n) => {
            const x = 22 + n * 31;
            return (
              <g key={n}>
                <line x1={x} y1="16" x2={x} y2="32" stroke={color} strokeWidth="2.2" />
                <text x={x} y="46" textAnchor="middle" fontSize="13" fontWeight="700" fill={color}>
                  {n}
                </text>
              </g>
            );
          })}
        </svg>
      );
  }
}

function drawStrokeOnCtx(ctx: CanvasRenderingContext2D, stroke: CanvasStroke) {
  if (stroke.points.length === 0) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = stroke.width;
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = stroke.width;
  }

  ctx.beginPath();
  const first = stroke.points[0];
  if (stroke.tool === 'line' && stroke.points.length >= 2) {
    const last = stroke.points[stroke.points.length - 1];
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(last.x, last.y);
  } else if (stroke.points.length === 1) {
    ctx.moveTo(first.x, first.y);
    ctx.lineTo(first.x + 0.1, first.y + 0.1);
  } else {
    ctx.moveTo(first.x, first.y);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }
  }
  ctx.stroke();
  ctx.restore();
}

export const Scratchpad: React.FC<ScratchpadProps> = ({ onClose, questionHint }) => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState(PEN_COLORS[0].hex);
  const [thick, setThick] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [mobileTab, setMobileTab] = useState<'canvas' | 'notebook'>('canvas');

  const [strokes, setStrokes] = useState<CanvasStroke[]>([]);
  const [overlays, setOverlays] = useState<CanvasOverlay[]>([]);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [selectedOverlayId, setSelectedOverlayId] = useState<string | null>(null);

  const [notes, setNotes] = useState('');
  const [notesDir, setNotesDir] = useState<'ltr' | 'rtl'>('ltr');
  const [pinNotice, setPinNotice] = useState('');

  const activeStrokeRef = useRef<CanvasStroke | null>(null);
  const strokesRef = useRef<CanvasStroke[]>(strokes);
  useEffect(() => {
    strokesRef.current = strokes;
  }, [strokes]);

  const dragStateRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const redrawCanvas = useCallback((previewStroke?: CanvasStroke | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.scale(dpr, dpr);
    for (const s of strokesRef.current) {
      drawStrokeOnCtx(ctx, s);
    }
    if (previewStroke) {
      drawStrokeOnCtx(ctx, previewStroke);
    }
    ctx.restore();
  }, []);

  const syncCanvasDimensions = useCallback(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const rect = wrap.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.floor(rect.width * dpr);
    const targetH = Math.floor(rect.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    redrawCanvas(activeStrokeRef.current);
  }, [redrawCanvas]);

  // Keep canvas crisp across window resizes, tablet rotations, mobile tab switches & fullscreen toggles
  useEffect(() => {
    syncCanvasDimensions();
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncCanvasDimensions());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [syncCanvasDimensions, expanded, mobileTab]);

  // Re-render whenever committed strokes change
  useEffect(() => {
    redrawCanvas(null);
  }, [strokes, redrawCanvas]);

  // Close fullscreen on Escape or mobile Back button
  useEffect(() => {
    if (!expanded) return;
    const unregisterBack = registerBackHandler(() => {
      setExpanded(false);
      return true;
    });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      unregisterBack();
      window.removeEventListener('keydown', onKey);
    };
  }, [expanded]);

  const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handleCanvasDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    setSelectedOverlayId(null);
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    const stroke: CanvasStroke = {
      id: nextId('st'),
      tool,
      color,
      width: tool === 'eraser' ? 24 : thick ? 6 : 3,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    redrawCanvas(stroke);
  };

  const handleCanvasMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const active = activeStrokeRef.current;
    if (!active) return;
    const pt = getPoint(e);
    if (active.tool === 'line') {
      active.points = [active.points[0], pt];
    } else {
      active.points.push(pt);
    }
    redrawCanvas(active);
  };

  const finishStroke = () => {
    const active = activeStrokeRef.current;
    if (!active) return;
    activeStrokeRef.current = null;
    setStrokes((prev) => [...prev, active]);
    setHistory((prev) => [...prev, { type: 'stroke', id: active.id }]);
  };

  const addShapeStamp = (shape: ShapeKind) => {
    const wrap = wrapRef.current;
    const w = wrap ? wrap.clientWidth : 420;
    const h = wrap ? wrap.clientHeight : 340;
    const offset = (overlays.length % 5) * 24;
    const x = Math.max(12, Math.min(w - 170, Math.round(w * 0.16) + offset));
    const y = Math.max(12, Math.min(h - 120, Math.round(h * 0.14) + offset));
    const item: CanvasOverlay = {
      id: nextId('sh'),
      kind: 'shape',
      shape,
      x,
      y,
      scale: 1,
      color,
    };
    setOverlays((prev) => [...prev, item]);
    setHistory((prev) => [...prev, { type: 'overlay', id: item.id }]);
    setSelectedOverlayId(item.id);
    setMobileTab('canvas');
  };

  const pinTextToCanvas = () => {
    const lines = notes
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    let snippet = '';
    const ta = textareaRef.current;
    if (ta && ta.selectionStart !== ta.selectionEnd) {
      snippet = notes.slice(ta.selectionStart, ta.selectionEnd).trim();
    } else if (ta && notes.length > 0) {
      const before = notes.slice(0, ta.selectionStart);
      const lineIdx = before.split('\n').length - 1;
      const allLines = notes.split('\n');
      snippet = (allLines[lineIdx] || '').trim() || lines[lines.length - 1] || '';
    } else {
      snippet = lines[lines.length - 1] || '';
    }

    if (!snippet) {
      setPinNotice('כתבו קודם מספר או תרגיל במחברת ואז לחצו להצמיד!');
      window.setTimeout(() => setPinNotice(''), 2500);
      return;
    }

    const wrap = wrapRef.current;
    const w = wrap ? wrap.clientWidth : 420;
    const h = wrap ? wrap.clientHeight : 340;
    const item: CanvasOverlay = {
      id: nextId('lb'),
      kind: 'label',
      text: snippet.slice(0, 42),
      dir: notesDir,
      x: Math.max(14, Math.min(w - 180, 18 + (overlays.length % 4) * 34)),
      y: Math.max(12, Math.min(h - 56, 16 + (overlays.length % 4) * 38)),
      color,
    };
    setOverlays((prev) => [...prev, item]);
    setHistory((prev) => [...prev, { type: 'overlay', id: item.id }]);
    setSelectedOverlayId(item.id);
    setMobileTab('canvas');
    setPinNotice('הוצמד ללוח! אפשר לגרור לכל מקום 🎯');
    window.setTimeout(() => setPinNotice(''), 2200);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    if (last.type === 'stroke') {
      setStrokes((prev) => prev.filter((s) => s.id !== last.id));
    } else {
      setOverlays((prev) => prev.filter((o) => o.id !== last.id));
      if (selectedOverlayId === last.id) setSelectedOverlayId(null);
    }
  };

  const clearCanvasOnly = () => {
    activeStrokeRef.current = null;
    setStrokes([]);
    setOverlays([]);
    setHistory([]);
    setSelectedOverlayId(null);
  };

  const removeOverlay = (id: string) => {
    setOverlays((prev) => prev.filter((o) => o.id !== id));
    setHistory((prev) => prev.filter((h) => h.id !== id));
    if (selectedOverlayId === id) setSelectedOverlayId(null);
  };

  const resizeOverlay = (id: string, delta: number) => {
    setOverlays((prev) =>
      prev.map((o) =>
        o.id === id && o.kind === 'shape'
          ? { ...o, scale: Math.max(0.65, Math.min(1.85, Number((o.scale + delta).toFixed(2)))) }
          : o
      )
    );
  };

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>, item: CanvasOverlay) => {
    e.stopPropagation();
    setSelectedOverlayId(item.id);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      id: item.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: item.x,
      origY: item.y,
    };
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    e.stopPropagation();
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    const wrap = wrapRef.current;
    const maxX = wrap ? Math.max(40, wrap.clientWidth - 60) : 600;
    const maxY = wrap ? Math.max(40, wrap.clientHeight - 40) : 400;
    const nx = Math.max(-10, Math.min(maxX, drag.origX + dx));
    const ny = Math.max(-6, Math.min(maxY, drag.origY + dy));
    setOverlays((prev) => prev.map((o) => (o.id === drag.id ? { ...o, x: nx, y: ny } : o)));
  };

  const handleOverlayPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    dragStateRef.current = null;
  };

  // Insert math symbol / digit / template at exact textarea cursor position
  const insertAtCursor = (snippet: string) => {
    const ta = textareaRef.current;
    if (!ta) {
      setNotes((prev) => prev + snippet);
      return;
    }
    const start = ta.selectionStart ?? notes.length;
    const end = ta.selectionEnd ?? notes.length;
    const nextText = notes.slice(0, start) + snippet + notes.slice(end);
    setNotes(nextText);
    const nextPos = start + snippet.length;
    window.requestAnimationFrame(() => {
      if (textareaRef.current) {
        textareaRef.current.selectionStart = nextPos;
        textareaRef.current.selectionEnd = nextPos;
      }
    });
  };

  const handleBackspaceNote = () => {
    const ta = textareaRef.current;
    if (!ta) {
      setNotes((prev) => prev.slice(0, -1));
      return;
    }
    const start = ta.selectionStart ?? notes.length;
    const end = ta.selectionEnd ?? notes.length;
    if (start !== end) {
      setNotes(notes.slice(0, start) + notes.slice(end));
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start;
          textareaRef.current.selectionEnd = start;
        }
      });
    } else if (start > 0) {
      setNotes(notes.slice(0, start - 1) + notes.slice(end));
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start - 1;
          textareaRef.current.selectionEnd = start - 1;
        }
      });
    }
  };

  const panelContent = (
    <div className={`scratchpad-panel ${expanded ? 'is-expanded' : ''}`}>
      {/* Header Toolbar */}
      <div className="scratchpad-toolbar">
        <span className="scratchpad-title">📐 שולחן טיוטה — חשבון וגאומטריה</span>
        <div className="scratchpad-tools">
          {PEN_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              className={`color-dot ${tool !== 'eraser' && color === c.hex ? 'active' : ''}`}
              style={{ background: c.hex }}
              onClick={() => {
                setColor(c.hex);
                if (tool === 'eraser') setTool('pen');
              }}
              aria-label={`צבע ${c.label}`}
              title={`צבע ${c.label}`}
            />
          ))}
          <button
            type="button"
            className={`icon-pill ${tool === 'pen' ? 'active' : ''}`}
            onClick={() => setTool('pen')}
            title="עט חופשי (ציור בעכבר או באצבע)"
          >
            <Pen size={15} />
          </button>
          <button
            type="button"
            className={`icon-pill ${tool === 'line' ? 'active' : ''}`}
            onClick={() => setTool('line')}
            title="סרגל — שרטוט קו ישר"
          >
            <Minus size={15} />
          </button>
          <button
            type="button"
            className={`icon-pill ${thick ? 'active' : ''}`}
            onClick={() => setThick((v) => !v)}
            title={thick ? 'עובי קו: עבה' : 'עובי קו: רגיל'}
          >
            <span className={`stroke-dot ${thick ? 'thick' : ''}`} />
          </button>
          <button
            type="button"
            className={`icon-pill ${tool === 'eraser' ? 'active' : ''}`}
            onClick={() => setTool('eraser')}
            title="מחק"
          >
            <Eraser size={15} />
          </button>
          <button
            type="button"
            className={`icon-pill ${showGrid ? 'active' : ''}`}
            onClick={() => setShowGrid((v) => !v)}
            title="הצג/הסתר רשת משבצות"
          >
            <Grid size={15} />
          </button>
          <button
            type="button"
            className="icon-pill"
            onClick={handleUndo}
            disabled={history.length === 0}
            title="בטל פעולה אחרונה"
          >
            <Undo2 size={15} />
          </button>
          <button type="button" className="icon-pill" onClick={clearCanvasOnly} title="נקה את הלוח">
            <RotateCcw size={15} />
          </button>
          <button
            type="button"
            className="icon-pill"
            onClick={() => setExpanded((v) => !v)}
            title={expanded ? 'הקטן חזרה' : 'הרחב למסך מלא'}
          >
            {expanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
          <button
            type="button"
            className="icon-pill"
            onClick={() => {
              setExpanded(false);
              onClose();
            }}
            title="סגור לוח טיוטה"
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Show current question reminder in fullscreen mode */}
      {expanded && questionHint && (
        <div className="scratchpad-question-banner">
          <strong>📝 התרגיל הנוכחי:</strong> <span>{questionHint}</span>
        </div>
      )}

      {/* Mobile-only compact 2-tab switch (hidden on desktop/tablet where both zones show together) */}
      <div className="scratchpad-mobile-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'canvas'}
          className={`sp-tab-btn ${mobileTab === 'canvas' ? 'active' : ''}`}
          onClick={() => setMobileTab('canvas')}
        >
          🎨 לוח ציור וצורות
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === 'notebook'}
          className={`sp-tab-btn ${mobileTab === 'notebook' ? 'active' : ''}`}
          onClick={() => setMobileTab('notebook')}
        >
          🔢 מחברת חישוב וסימנים
        </button>
      </div>

      {/* Workspace Body: Canvas Zone + Math Notebook/Keypad Zone */}
      <div className={`scratchpad-workspace ${expanded ? 'expanded-grid' : ''}`}>
        {/* ZONE A: Graph Paper Canvas + Draggable Geometry Shapes */}
        <div className={`scratchpad-canvas-section ${mobileTab !== 'canvas' ? 'mobile-hidden' : ''}`}>
          <div className="shape-stamps-bar">
            <span className="stamps-label">צורות להוספה:</span>
            {SHAPE_STAMPS.map((st) => (
              <button
                key={st.kind}
                type="button"
                className="shape-stamp-btn"
                onClick={() => addShapeStamp(st.kind)}
                title={`הוסף ${st.label} ללוח (ניתן לגרור!)`}
              >
                <span>{st.icon}</span> {st.label}
              </button>
            ))}
          </div>

          <div
            ref={wrapRef}
            className={`scratchpad-canvas-wrap ${showGrid ? 'with-grid' : ''}`}
            onClick={() => setSelectedOverlayId(null)}
          >
            <canvas
              ref={canvasRef}
              className={`scratchpad-canvas tool-${tool}`}
              onPointerDown={handleCanvasDown}
              onPointerMove={handleCanvasMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
            />

            {/* Draggable SVG Geometry Shapes & Pinned Math Labels */}
            {overlays.map((item) => {
              const isSelected = selectedOverlayId === item.id;
              return (
                <div
                  key={item.id}
                  className={`canvas-overlay-item ${item.kind} ${isSelected ? 'selected' : ''}`}
                  style={{ left: `${item.x}px`, top: `${item.y}px` }}
                  onPointerDown={(e) => handleOverlayPointerDown(e, item)}
                  onPointerMove={handleOverlayPointerMove}
                  onPointerUp={handleOverlayPointerUp}
                  onClick={(e) => e.stopPropagation()}
                >
                  {isSelected && (
                    <div className="overlay-mini-bar" onPointerDown={(e) => e.stopPropagation()}>
                      {item.kind === 'shape' && (
                        <>
                          <button
                            type="button"
                            className="overlay-mini-btn"
                            onClick={() => resizeOverlay(item.id, 0.15)}
                            title="הגדל צורה"
                          >
                            <Plus size={12} />
                          </button>
                          <button
                            type="button"
                            className="overlay-mini-btn"
                            onClick={() => resizeOverlay(item.id, -0.15)}
                            title="הקטן צורה"
                          >
                            <Minus size={12} />
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="overlay-mini-btn danger"
                        onClick={() => removeOverlay(item.id)}
                        title="מחק מהלוח"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}

                  {item.kind === 'shape' ? (
                    <div style={{ transform: `scale(${item.scale})`, transformOrigin: 'top left' }}>
                      {renderShapeSvg(item.shape, item.color)}
                    </div>
                  ) : (
                    <div
                      className="pinned-math-chip"
                      style={{ borderColor: item.color, color: item.color }}
                      dir={item.dir}
                    >
                      {item.text}
                    </div>
                  )}
                </div>
              );
            })}

            {strokes.length === 0 && overlays.length === 0 && (
              <div className="canvas-empty-hint" aria-hidden="true">
                ✏️ ציירו בחופשיות עם העכבר/האצבע, שרטטו קו ישר עם הסרגל, או לחצו על צורה למעלה וגררו אותה!
              </div>
            )}
          </div>
        </div>

        {/* ZONE B: Spacious Multi-Line Math Notebook + Clickable Digits, Symbols & Templates */}
        <div className={`scratchpad-notebook-section ${mobileTab !== 'notebook' ? 'mobile-hidden' : ''}`}>
          <div className="notebook-header-row">
            <span className="notebook-title">🔢 מחברת חישוב (הקלדה או לחיצה על כפתורים)</span>
            <div className="notebook-header-actions">
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => setNotesDir((d) => (d === 'ltr' ? 'rtl' : 'ltr'))}
                title="החלף כיוון כתיבה (מספרים משמאל לימין / עברית מימין לשמאל)"
              >
                {notesDir === 'ltr' ? '123 →' : '← עב'}
              </button>
              <button
                type="button"
                className="mini-chip-btn pin-btn"
                onClick={pinTextToCanvas}
                title="הצמד את השורה הנוכחית כתווית ניידת על לוח הציור"
              >
                <Pin size={13} /> הצמד ללוח
              </button>
              <button
                type="button"
                className="mini-chip-btn"
                onClick={() => setNotes('')}
                disabled={!notes}
                title="נקה את המחברת"
              >
                <Trash2 size={13} /> נקה
              </button>
            </div>
          </div>

          {pinNotice && <div className="scratchpad-pin-toast">{pinNotice}</div>}

          <textarea
            ref={textareaRef}
            className="scratchpad-notes-area"
            dir={notesDir}
            rows={expanded ? 7 : 5}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={
              notesDir === 'ltr'
                ? 'כתבו כאן חישובים בשלבים או לחצו על המספרים והסימנים למטה...\nלמשל: (8 × 5) ÷ 2 = 20'
                : 'כתבו כאן הסבר או שלבי פתרון בעברית ובמספרים...'
            }
          />

          {/* Clickable Math Keyboard: Digits + Operators + Geometry Units & Templates */}
          <div className="math-pad-rows" dir="ltr">
            <div className="math-pad-row digits-row">
              {DIGIT_KEYS.map((k) => (
                <button
                  key={k}
                  type="button"
                  className="math-key-btn digit"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => insertAtCursor(k)}
                >
                  {k}
                </button>
              ))}
              <button
                type="button"
                className="math-key-btn action"
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleBackspaceNote}
                title="מחק תו"
              >
                ⌫
              </button>
              <button
                type="button"
                className="math-key-btn action"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor('\n')}
                title="שורה חדשה"
              >
                ↵
              </button>
            </div>

            <div className="math-pad-row ops-row">
              {OPERATOR_KEYS.map((op) => (
                <button
                  key={op}
                  type="button"
                  className="math-key-btn op"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() =>
                    insertAtCursor(['+', '−', '×', '÷', '=', '<', '>', ':'].includes(op) ? ` ${op} ` : op)
                  }
                >
                  {op}
                </button>
              ))}
            </div>

            <div className="math-pad-row templates-row" dir="rtl">
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(' ס״מ ')}
              >
                ס״מ
              </button>
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(' סמ״ר ')}
              >
                סמ״ר
              </button>
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(' שארית ')}
              >
                שארית
              </button>
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(' / ')}
                title="הכנס קו שבר"
              >
                ½ שבר
              </button>
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor(`${notes && !notes.endsWith('\n') ? '\n' : ''}  ___\n+ ___\n-----\n  `)}
                title="תבנית חיבור/חיסור במאונך"
              >
                ☰ במאונך
              </button>
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor('S = ')}
                title="נוסחת שטח"
              >
                S= שטח
              </button>
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor('P = ')}
                title="נוסחת היקף"
              >
                P= היקף
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  if (expanded) {
    return (
      <div className="scratchpad-fullscreen-backdrop" role="dialog" aria-modal="true" aria-label="לוח טיוטה מורחב">
        {panelContent}
      </div>
    );
  }

  return panelContent;
};
