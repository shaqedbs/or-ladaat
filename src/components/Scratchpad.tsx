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
  SlidersHorizontal,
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
  | 'fraction-circle'
  | 'fraction-bar'
  | 'number-line'
  | 'protractor'
  | 'area-grid'
  | 'rect'
  | 'triangle'
  | 'parallelogram'
  | 'circle'
  | 'solid-box'
  | 'coord-plane'
  | 'percent-grid'
  | 'place-value';

export interface ShapeParams {
  // Fractions
  num?: number;
  den?: number;
  compare?: boolean;
  num2?: number;
  den2?: number;
  // Number line
  min?: number;
  step?: number;
  ticks?: number;
  markerIdx?: number; // -1 = hidden
  // Protractor / Angle
  deg?: number;
  // Area Grid
  cols?: number;
  rows?: number;
  // Polygons & 3D box editable dimension labels
  labelA?: string;
  labelB?: string;
  labelC?: string;
  showDiameter?: boolean;
  // Coordinate Plane
  fourQuadrants?: boolean;
  px?: number;
  py?: number;
  // Percent 10x10 Grid
  pct?: number;
  // Place-value column table
  decimalMode?: boolean;
}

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

type ShapeOverlay = {
  id: string;
  kind: 'shape';
  shape: ShapeKind;
  x: number;
  y: number;
  scale: number;
  color: string;
  params: ShapeParams;
};

type LabelOverlay = {
  id: string;
  kind: 'label';
  text: string;
  dir: 'ltr' | 'rtl';
  x: number;
  y: number;
  color: string;
};

type CanvasOverlay = ShapeOverlay | LabelOverlay;

type HistoryEntry = { type: 'stroke'; id: string } | { type: 'overlay'; id: string };

const PEN_COLORS = [
  { hex: '#145B82', label: 'כחול' },
  { hex: '#C95A2B', label: 'כתום' },
  { hex: '#2D7D5F', label: 'ירוק' },
  { hex: '#1E293B', label: 'שחור' },
];

const SHAPE_STAMPS: { kind: ShapeKind; icon: string; label: string; group: 'math' | 'geo' }[] = [
  { kind: 'fraction-circle', icon: '🍕', label: 'עוגת שבר', group: 'math' },
  { kind: 'fraction-bar', icon: '🍫', label: 'פס שברים', group: 'math' },
  { kind: 'number-line', icon: '📏', label: 'ציר מספרים', group: 'math' },
  { kind: 'percent-grid', icon: '💯', label: 'רשת אחוזים', group: 'math' },
  { kind: 'place-value', icon: '🔢', label: 'טבלת מאונך', group: 'math' },
  { kind: 'coord-plane', icon: '📊', label: 'מערכת צירים', group: 'math' },
  { kind: 'protractor', icon: '📐', label: 'מד זווית', group: 'geo' },
  { kind: 'area-grid', icon: '▦', label: 'רשת שטח', group: 'geo' },
  { kind: 'rect', icon: '▭', label: 'מלבן', group: 'geo' },
  { kind: 'triangle', icon: '🔺', label: 'משולש+גובה', group: 'geo' },
  { kind: 'parallelogram', icon: '🔷', label: 'מקבילית', group: 'geo' },
  { kind: 'circle', icon: '⭕', label: 'מעגל', group: 'geo' },
  { kind: 'solid-box', icon: '📦', label: 'תיבה 3D', group: 'geo' },
];

function getDefaultParams(shape: ShapeKind): ShapeParams {
  switch (shape) {
    case 'fraction-circle':
      return { num: 3, den: 4 };
    case 'fraction-bar':
      return { num: 2, den: 4, compare: false, num2: 1, den2: 2 };
    case 'number-line':
      return { min: 0, step: 1, ticks: 6, markerIdx: 3 };
    case 'protractor':
      return { deg: 90 };
    case 'area-grid':
      return { cols: 5, rows: 3 };
    case 'rect':
      return { labelA: '8 ס״מ', labelB: '5 ס״מ' };
    case 'triangle':
      return { labelA: '10 ס״מ', labelB: '6 ס״מ' };
    case 'parallelogram':
      return { labelA: '9 ס״מ', labelB: '4 ס״מ', labelC: '5 ס״מ' };
    case 'circle':
      return { labelA: 'r = 5', showDiameter: false };
    case 'solid-box':
      return { labelA: '6', labelB: '4', labelC: '3' };
    case 'coord-plane':
      return { fourQuadrants: false, px: 3, py: 2 };
    case 'percent-grid':
      return { pct: 25 };
    case 'place-value':
      return { decimalMode: false };
  }
}

function getAngleNameHe(deg: number): string {
  if (deg === 90) return 'זווית ישרה';
  if (deg === 180) return 'זווית שטוחה';
  if (deg === 360) return 'זווית שלמה';
  if (deg < 90) return 'זווית חדה';
  if (deg < 180) return 'זווית קהה';
  return 'זווית קעורה';
}

function fmtTick(val: number): string {
  return Number.isInteger(val) ? String(val) : String(Number(val.toFixed(2)));
}

const DIGIT_KEYS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.'];
const OPERATOR_KEYS = ['+', '−', '×', '÷', '=', '(', ')', '/', '%', ':', '²', '√', 'π', '°', '<', '>', 'x', 'y'];

let scratchSeq = 1;
function nextId(prefix: string): string {
  scratchSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${scratchSeq}`;
}

function renderDynamicShapeSvg(shape: ShapeKind, color: string, params: ShapeParams): React.ReactNode {
  switch (shape) {
    case 'fraction-circle': {
      const den = Math.max(2, Math.min(12, params.den ?? 4));
      const num = Math.max(0, Math.min(den, params.num ?? 3));
      const cx = 56;
      const cy = 58;
      const r = 44;
      const slices: React.ReactNode[] = [];
      for (let i = 0; i < den; i++) {
        const a0 = -Math.PI / 2 + (i * Math.PI * 2) / den;
        const a1 = -Math.PI / 2 + ((i + 1) * Math.PI * 2) / den;
        const x0 = cx + r * Math.cos(a0);
        const y0 = cy + r * Math.sin(a0);
        const x1 = cx + r * Math.cos(a1);
        const y1 = cy + r * Math.sin(a1);
        const largeArc = a1 - a0 > Math.PI ? 1 : 0;
        const d = `M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`;
        slices.push(
          <path
            key={i}
            d={d}
            fill={i < num ? `${color}48` : `${color}08`}
            stroke={color}
            strokeWidth="2"
          />
        );
      }
      return (
        <svg viewBox="0 0 154 116" width="154" height="116" className="stamp-svg">
          {slices}
          <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth="2.8" />
          {/* Crisp stacked fraction badge beside pie */}
          <g transform="translate(128, 58)">
            <text x="0" y="-8" textAnchor="middle" fontSize="18" fontWeight="800" fill={color}>
              {num}
            </text>
            <line x1="-14" y1="0" x2="14" y2="0" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
            <text x="0" y="19" textAnchor="middle" fontSize="18" fontWeight="800" fill={color}>
              {den}
            </text>
          </g>
        </svg>
      );
    }

    case 'fraction-bar': {
      const den = Math.max(2, Math.min(12, params.den ?? 4));
      const num = Math.max(0, Math.min(den, params.num ?? 2));
      const compare = Boolean(params.compare);
      const den2 = Math.max(2, Math.min(12, params.den2 ?? 2));
      const num2 = Math.max(0, Math.min(den2, params.num2 ?? 1));
      const barW = 180;
      const h = compare ? 104 : 58;
      const drawBar = (y: number, n: number, d: number, fillHex: string) => {
        const cellW = barW / d;
        return (
          <g>
            {Array.from({ length: d }).map((_, idx) => (
              <rect
                key={idx}
                x={10 + idx * cellW}
                y={y}
                width={cellW}
                height="32"
                fill={idx < n ? `${fillHex}44` : `${fillHex}08`}
                stroke={fillHex}
                strokeWidth="2"
              />
            ))}
            <g transform={`translate(212, ${y + 16})`}>
              <text x="0" y="-4" textAnchor="middle" fontSize="14" fontWeight="800" fill={fillHex}>
                {n}
              </text>
              <line x1="-11" y1="2" x2="11" y2="2" stroke={fillHex} strokeWidth="2" />
              <text x="0" y="16" textAnchor="middle" fontSize="14" fontWeight="800" fill={fillHex}>
                {d}
              </text>
            </g>
          </g>
        );
      };
      return (
        <svg viewBox={`0 0 236 ${h}`} width="236" height={h} className="stamp-svg">
          {drawBar(12, num, den, color)}
          {compare && drawBar(58, num2, den2, '#C95A2B')}
        </svg>
      );
    }

    case 'number-line': {
      const minVal = params.min ?? 0;
      const step = params.step ?? 1;
      const ticks = Math.max(4, Math.min(10, params.ticks ?? 6));
      const markerIdx = params.markerIdx ?? 3;
      const svgW = 248;
      const padL = 22;
      const padR = 26;
      const span = svgW - padL - padR;
      return (
        <svg viewBox={`0 0 ${svgW} 64`} width={svgW} height="64" className="stamp-svg">
          <line x1="10" y1="30" x2={svgW - 10} y2="30" stroke={color} strokeWidth="2.6" />
          <polygon points={`${svgW - 8},30 ${svgW - 17},24 ${svgW - 17},36`} fill={color} />
          <polygon points="8,30 17,24 17,36" fill={color} />
          {Array.from({ length: ticks }).map((_, i) => {
            const x = padL + (i * span) / Math.max(1, ticks - 1);
            const val = minVal + i * step;
            const isMark = markerIdx === i;
            return (
              <g key={i}>
                <line x1={x} y1="22" x2={x} y2="38" stroke={color} strokeWidth={isMark ? '3' : '2'} />
                {isMark && (
                  <>
                    <circle cx={x} cy="30" r="6.5" fill="#E0921B" stroke="#FFFFFF" strokeWidth="2" />
                    <text x={x} y="14" textAnchor="middle" fontSize="11" fontWeight="800" fill="#B45309">
                      {fmtTick(val)}
                    </text>
                  </>
                )}
                <text x={x} y="54" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={color}>
                  {fmtTick(val)}
                </text>
              </g>
            );
          })}
        </svg>
      );
    }

    case 'protractor': {
      const deg = Math.max(5, Math.min(360, params.deg ?? 90));
      const cx = 87;
      const cy = 82;
      const r = 64;
      const rad = (deg * Math.PI) / 180;
      const ex = cx + r * Math.cos(-rad);
      const ey = cy + r * Math.sin(-rad);
      const arcR = 28;
      const ax = cx + arcR * Math.cos(-rad);
      const ay = cy + arcR * Math.sin(-rad);
      const largeArc = deg > 180 ? 1 : 0;
      const labelAngle = -rad / 2;
      const lx = cx + 44 * Math.cos(labelAngle);
      const ly = cy + 44 * Math.sin(labelAngle);
      return (
        <svg viewBox="0 0 174 174" width="174" height="174" className="stamp-svg">
          {/* Subtle protractor semi-arc guide */}
          <path
            d={`M ${cx - 56} ${cy} A 56 56 0 0 1 ${cx + 56} ${cy}`}
            fill="none"
            stroke={`${color}30`}
            strokeWidth="1.5"
            strokeDasharray="4 3"
          />
          {deg === 90 ? (
            <path d={`M ${cx + 18} ${cy} L ${cx + 18} ${cy - 18} L ${cx} ${cy - 18}`} fill={`${color}24`} stroke={color} strokeWidth="2" />
          ) : deg === 360 ? (
            <circle cx={cx} cy={cy} r={arcR} fill={`${color}22`} stroke={color} strokeWidth="2" />
          ) : (
            <path
              d={`M ${cx} ${cy} L ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax.toFixed(1)} ${ay.toFixed(1)} Z`}
              fill={`${color}26`}
              stroke={color}
              strokeWidth="2"
            />
          )}
          {/* Base ray & rotated ray */}
          <line x1={cx} y1={cy} x2={cx + r} y2={cy} stroke={color} strokeWidth="3" strokeLinecap="round" />
          <line x1={cx} y1={cy} x2={ex} y2={ey} stroke={color} strokeWidth="3" strokeLinecap="round" />
          <circle cx={cx} cy={cy} r="3.5" fill={color} />
          <text x={Math.max(24, Math.min(150, lx))} y={Math.max(18, Math.min(148, ly))} textAnchor="middle" fontSize="14" fontWeight="800" fill={color}>
            {deg}°
          </text>
          <text x="87" y="166" textAnchor="middle" fontSize="11.5" fontWeight="700" fill={color}>
            {getAngleNameHe(deg)}
          </text>
        </svg>
      );
    }

    case 'area-grid': {
      const cols = Math.max(1, Math.min(12, params.cols ?? 5));
      const rows = Math.max(1, Math.min(10, params.rows ?? 3));
      const cell = Math.min(24, Math.floor(176 / Math.max(cols, rows)));
      const gridW = cols * cell;
      const gridH = rows * cell;
      const padL = 26;
      const padT = 22;
      const svgW = gridW + padL + 18;
      const svgH = gridH + padT + 22;
      return (
        <svg viewBox={`0 0 ${svgW} ${svgH}`} width={svgW} height={svgH} className="stamp-svg">
          {Array.from({ length: rows }).map((_, rIdx) =>
            Array.from({ length: cols }).map((__, cIdx) => (
              <rect
                key={`${rIdx}_${cIdx}`}
                x={padL + cIdx * cell}
                y={padT + rIdx * cell}
                width={cell}
                height={cell}
                fill={`${color}18`}
                stroke={color}
                strokeWidth="1.4"
              />
            ))
          )}
          <rect x={padL} y={padT} width={gridW} height={gridH} fill="none" stroke={color} strokeWidth="2.6" />
          <text x={padL + gridW / 2} y="15" textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {cols}
          </text>
          <text x="13" y={padT + gridH / 2 + 4} textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {rows}
          </text>
          <text x={padL + gridW / 2} y={svgH - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill={color}>
            {cols} × {rows} = {cols * rows} משבצות
          </text>
        </svg>
      );
    }

    case 'rect': {
      const a = params.labelA || 'a';
      const b = params.labelB || 'b';
      return (
        <svg viewBox="0 0 184 116" width="184" height="116" className="stamp-svg">
          <rect x="34" y="24" width="132" height="72" fill={`${color}14`} stroke={color} strokeWidth="2.8" rx="2" />
          <path d="M 34 84 L 46 84 L 46 96" fill="none" stroke={color} strokeWidth="1.8" />
          <text x="100" y="17" textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {a}
          </text>
          <text x="18" y="64" textAnchor="middle" fontSize="12.5" fontWeight="800" fill={color}>
            {b}
          </text>
        </svg>
      );
    }

    case 'triangle': {
      const base = params.labelA || 'b';
      const h = params.labelB || 'h';
      return (
        <svg viewBox="0 0 176 126" width="176" height="126" className="stamp-svg">
          <polygon points="88,14 20,100 156,100" fill={`${color}14`} stroke={color} strokeWidth="2.8" />
          <line x1="88" y1="14" x2="88" y2="100" stroke={color} strokeWidth="2" strokeDasharray="5 4" />
          <path d="M 88 88 L 100 88 L 100 100" fill="none" stroke={color} strokeWidth="1.8" />
          <text x="102" y="62" fontSize="13" fontWeight="800" fill={color}>
            {h}
          </text>
          <text x="88" y="118" textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {base}
          </text>
        </svg>
      );
    }

    case 'parallelogram': {
      const base = params.labelA || 'a';
      const h = params.labelB || 'h';
      const side = params.labelC || '';
      return (
        <svg viewBox="0 0 186 116" width="186" height="116" className="stamp-svg">
          <polygon points="48,18 164,18 136,90 20,90" fill={`${color}14`} stroke={color} strokeWidth="2.8" />
          <line x1="48" y1="18" x2="48" y2="90" stroke={color} strokeWidth="2" strokeDasharray="5 4" />
          <path d="M 48 78 L 60 78 L 60 90" fill="none" stroke={color} strokeWidth="1.8" />
          <text x="58" y="58" fontSize="12.5" fontWeight="800" fill={color}>
            {h}
          </text>
          <text x="90" y="108" textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {base}
          </text>
          {side && (
            <text x="160" y="60" fontSize="12" fontWeight="700" fill={color}>
              {side}
            </text>
          )}
        </svg>
      );
    }

    case 'circle': {
      const label = params.labelA || 'r';
      const showDiam = Boolean(params.showDiameter);
      return (
        <svg viewBox="0 0 132 132" width="132" height="132" className="stamp-svg">
          <circle cx="66" cy="66" r="50" fill={`${color}14`} stroke={color} strokeWidth="2.8" />
          <circle cx="66" cy="66" r="3.6" fill={color} />
          {showDiam ? (
            <line x1="16" y1="66" x2="116" y2="66" stroke={color} strokeWidth="2.3" strokeDasharray="5 3" />
          ) : (
            <line x1="66" y1="66" x2="116" y2="66" stroke={color} strokeWidth="2.3" strokeDasharray="5 3" />
          )}
          <text x={showDiam ? '66' : '88'} y="56" textAnchor="middle" fontSize="13.5" fontWeight="800" fill={color}>
            {label}
          </text>
        </svg>
      );
    }

    case 'solid-box': {
      const l = params.labelA || 'a';
      const w = params.labelB || 'b';
      const h = params.labelC || 'c';
      return (
        <svg viewBox="0 0 184 132" width="184" height="132" className="stamp-svg">
          {/* Top face */}
          <polygon points="28,42 64,18 158,18 122,42" fill={`${color}26`} stroke={color} strokeWidth="2.2" />
          {/* Front face */}
          <rect x="28" y="42" width="94" height="62" fill={`${color}14`} stroke={color} strokeWidth="2.5" />
          {/* Right side face */}
          <polygon points="122,42 158,18 158,80 122,104" fill={`${color}34`} stroke={color} strokeWidth="2.2" />
          {/* Hidden inner depth guides */}
          <line x1="64" y1="18" x2="64" y2="80" stroke={`${color}55`} strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="28" y1="104" x2="64" y2="80" stroke={`${color}55`} strokeWidth="1.5" strokeDasharray="4 4" />
          <line x1="64" y1="80" x2="158" y2="80" stroke={`${color}55`} strokeWidth="1.5" strokeDasharray="4 4" />
          {/* Dimension labels */}
          <text x="75" y="122" textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {l}
          </text>
          <text x="152" y="102" fontSize="12.5" fontWeight="800" fill={color}>
            {w}
          </text>
          <text x="16" y="76" textAnchor="middle" fontSize="13" fontWeight="800" fill={color}>
            {h}
          </text>
        </svg>
      );
    }

    case 'coord-plane': {
      const fourQ = Boolean(params.fourQuadrants);
      const px = params.px ?? 3;
      const py = params.py ?? 2;
      const size = 186;
      const pad = 22;
      const inner = size - pad * 2;
      const minC = fourQ ? -4 : 0;
      const maxC = fourQ ? 4 : 6;
      const span = maxC - minC;
      const toX = (v: number) => pad + ((v - minC) / span) * inner;
      const toY = (v: number) => pad + ((maxC - v) / span) * inner;
      const ox = toX(0);
      const oy = toY(0);
      const clampedPx = Math.max(minC, Math.min(maxC, px));
      const clampedPy = Math.max(minC, Math.min(maxC, py));
      return (
        <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="stamp-svg">
          {/* Grid lines */}
          {Array.from({ length: span + 1 }).map((_, idx) => {
            const val = minC + idx;
            const gx = toX(val);
            const gy = toY(val);
            return (
              <g key={val}>
                <line x1={gx} y1={pad} x2={gx} y2={size - pad} stroke={`${color}22`} strokeWidth="1" />
                <line x1={pad} y1={gy} x2={size - pad} y2={gy} stroke={`${color}22`} strokeWidth="1" />
                {val !== 0 && idx % (fourQ ? 2 : 1) === 0 && (
                  <>
                    <text x={gx} y={oy + 13} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={color}>
                      {val}
                    </text>
                    <text x={ox - 10} y={gy + 3} textAnchor="middle" fontSize="9.5" fontWeight="700" fill={color}>
                      {val}
                    </text>
                  </>
                )}
              </g>
            );
          })}
          {/* X & Y Axes */}
          <line x1={pad - 6} y1={oy} x2={size - pad + 8} y2={oy} stroke={color} strokeWidth="2.4" />
          <line x1={ox} y1={size - pad + 6} x2={ox} y2={pad - 8} stroke={color} strokeWidth="2.4" />
          <text x={size - pad + 11} y={oy + 4} fontSize="11" fontWeight="800" fill={color}>
            x
          </text>
          <text x={ox - 4} y={pad - 11} fontSize="11" fontWeight="800" fill={color}>
            y
          </text>
          {/* Plotted coordinate point */}
          <line
            x1={toX(clampedPx)}
            y1={oy}
            x2={toX(clampedPx)}
            y2={toY(clampedPy)}
            stroke="#E0921B"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <line
            x1={ox}
            y1={toY(clampedPy)}
            x2={toX(clampedPx)}
            y2={toY(clampedPy)}
            stroke="#E0921B"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
          <circle cx={toX(clampedPx)} cy={toY(clampedPy)} r="5.5" fill="#E0921B" stroke="#FFFFFF" strokeWidth="1.8" />
          <text
            x={Math.min(size - 26, toX(clampedPx) + 18)}
            y={Math.max(18, toY(clampedPy) - 8)}
            textAnchor="middle"
            fontSize="11"
            fontWeight="800"
            fill="#B45309"
          >
            ({clampedPx},{clampedPy})
          </text>
        </svg>
      );
    }

    case 'percent-grid': {
      const pct = Math.max(0, Math.min(100, params.pct ?? 25));
      const cell = 13;
      const pad = 12;
      const gridW = cell * 10;
      return (
        <svg viewBox="0 0 154 176" width="154" height="176" className="stamp-svg">
          {Array.from({ length: 100 }).map((_, idx) => {
            const r = Math.floor(idx / 10);
            const c = idx % 10;
            const lit = idx < pct;
            return (
              <rect
                key={idx}
                x={pad + c * cell}
                y={pad + r * cell}
                width={cell}
                height={cell}
                fill={lit ? `${color}55` : `${color}08`}
                stroke={`${color}60`}
                strokeWidth="0.9"
              />
            );
          })}
          <rect x={pad} y={pad} width={gridW} height={gridW} fill="none" stroke={color} strokeWidth="2.4" />
          <text x="77" y="162" textAnchor="middle" fontSize="14" fontWeight="800" fill={color}>
            {pct}% = {pct}/100
          </text>
        </svg>
      );
    }

    case 'place-value': {
      const dec = Boolean(params.decimalMode);
      const headers = dec ? ['עשרות', 'אחדות', '.', 'עשיריות', 'מאיות'] : ['אלפים', 'מאות', 'עשרות', 'אחדות'];
      const colW = dec ? 42 : 52;
      const totalW = headers.length * colW + 16;
      return (
        <svg viewBox={`0 0 ${totalW} 126`} width={totalW} height="126" className="stamp-svg">
          <rect x="8" y="8" width={totalW - 16} height="110" rx="6" fill={`${color}0A`} stroke={color} strokeWidth="2.2" />
          <rect x="8" y="8" width={totalW - 16} height="26" rx="4" fill={`${color}22`} />
          {headers.map((h, i) => {
            const x = 8 + i * colW;
            return (
              <g key={h}>
                {i > 0 && <line x1={x} y1="8" x2={x} y2="118" stroke={`${color}55`} strokeWidth="1.4" />}
                <text x={x + colW / 2} y="25" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={color}>
                  {h}
                </text>
                {dec && h === '.' && (
                  <>
                    <circle cx={x + colW / 2} cy="54" r="3" fill={color} />
                    <circle cx={x + colW / 2} cy="80" r="3" fill={color} />
                    <circle cx={x + colW / 2} cy="105" r="3" fill={color} />
                  </>
                )}
              </g>
            );
          })}
          <line x1="8" y1="64" x2={totalW - 8} y2="64" stroke={`${color}40`} strokeWidth="1.2" strokeDasharray="3 3" />
          <line x1="8" y1="90" x2={totalW - 8} y2="90" stroke={color} strokeWidth="2.2" />
        </svg>
      );
    }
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
  const pinNoticeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pinNoticeTimerRef.current !== null) {
        window.clearTimeout(pinNoticeTimerRef.current);
        pinNoticeTimerRef.current = null;
      }
    };
  }, []);

  const [tool, setTool] = useState<DrawTool>('pen');
  const [color, setColor] = useState(PEN_COLORS[0].hex);
  const [thick, setThick] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [mobileTab, setMobileTab] = useState<'canvas' | 'notebook'>('canvas');
  const [stampGroup, setStampGroup] = useState<'all' | 'math' | 'geo'>('all');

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

  useEffect(() => {
    syncCanvasDimensions();
    const wrap = wrapRef.current;
    if (!wrap || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncCanvasDimensions());
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [syncCanvasDimensions, expanded, mobileTab]);

  useEffect(() => {
    redrawCanvas(null);
  }, [strokes, redrawCanvas]);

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
    const offset = (overlays.length % 5) * 20;
    const x = Math.max(8, Math.min(w - 200, Math.round(w * 0.12) + offset));
    const y = Math.max(8, Math.min(h - 140, Math.round(h * 0.12) + offset));
    const item: ShapeOverlay = {
      id: nextId('sh'),
      kind: 'shape',
      shape,
      x,
      y,
      scale: 1,
      color,
      params: getDefaultParams(shape),
    };
    setOverlays((prev) => [...prev, item]);
    setHistory((prev) => [...prev, { type: 'overlay', id: item.id }]);
    setSelectedOverlayId(item.id);
    setMobileTab('canvas');
  };

  const updateSelectedShapeParams = (patch: Partial<ShapeParams>) => {
    if (!selectedOverlayId) return;
    setOverlays((prev) =>
      prev.map((o) =>
        o.id === selectedOverlayId && o.kind === 'shape'
          ? { ...o, params: { ...o.params, ...patch } }
          : o
      )
    );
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
      if (pinNoticeTimerRef.current !== null) window.clearTimeout(pinNoticeTimerRef.current);
      pinNoticeTimerRef.current = window.setTimeout(() => {
        pinNoticeTimerRef.current = null;
        setPinNotice('');
      }, 2500);
      return;
    }

    const wrap = wrapRef.current;
    const w = wrap ? wrap.clientWidth : 420;
    const h = wrap ? wrap.clientHeight : 340;
    const item: LabelOverlay = {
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
    if (pinNoticeTimerRef.current !== null) window.clearTimeout(pinNoticeTimerRef.current);
    pinNoticeTimerRef.current = window.setTimeout(() => {
      pinNoticeTimerRef.current = null;
      setPinNotice('');
    }, 2200);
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

  const selectedShape = overlays.find(
    (o): o is ShapeOverlay => o.id === selectedOverlayId && o.kind === 'shape'
  );
  const visibleStamps =
    stampGroup === 'all' ? SHAPE_STAMPS : SHAPE_STAMPS.filter((s) => s.group === stampGroup);

  // Live Object Customizer Bar for ANY selected manipulative on the canvas!
  const renderShapeInspector = (item: ShapeOverlay) => {
    const p = item.params;
    const stampMeta = SHAPE_STAMPS.find((s) => s.kind === item.shape);
    return (
      <div className="scratchpad-inspector-bar" role="region" aria-label="התאמת האובייקט הנבחר">
        <span className="inspector-badge">
          <SlidersHorizontal size={13} /> {stampMeta?.icon} התאמה חיה — {stampMeta?.label}:
        </span>

        {item.shape === 'fraction-circle' && (() => {
          const den = p.den ?? 4;
          const num = p.num ?? 3;
          return (
            <div className="inspector-controls">
              <div className="insp-group">
                <span>מונה:</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ num: Math.max(0, num - 1) })}>−</button>
                <strong>{num}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ num: Math.min(den, num + 1) })}>+</button>
              </div>
              <div className="insp-group">
                <span>מכנה (חלקים):</span>
                <button
                  type="button"
                  className="insp-btn"
                  onClick={() => {
                    const nd = Math.max(2, den - 1);
                    updateSelectedShapeParams({ den: nd, num: Math.min(num, nd) });
                  }}
                >
                  −
                </button>
                <strong>{den}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ den: Math.min(12, den + 1) })}>+</button>
              </div>
              <div className="insp-presets" dir="ltr">
                {[
                  [1, 2],
                  [1, 3],
                  [3, 4],
                  [2, 5],
                  [5, 8],
                ].map(([pn, pd]) => (
                  <button
                    key={`${pn}/${pd}`}
                    type="button"
                    className={`insp-preset ${num === pn && den === pd ? 'active' : ''}`}
                    onClick={() => updateSelectedShapeParams({ num: pn, den: pd })}
                  >
                    {pn}/{pd}
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {item.shape === 'fraction-bar' && (() => {
          const den = p.den ?? 4;
          const num = p.num ?? 2;
          const compare = Boolean(p.compare);
          const den2 = p.den2 ?? 2;
          const num2 = p.num2 ?? 1;
          return (
            <div className="inspector-controls">
              <div className="insp-group">
                <span>שבר 1:</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ num: Math.max(0, num - 1) })}>−</button>
                <strong dir="ltr">{num}/{den}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ num: Math.min(den, num + 1) })}>+</button>
                <span>מכנה:</span>
                <button
                  type="button"
                  className="insp-btn"
                  onClick={() => {
                    const nd = Math.max(2, den - 1);
                    updateSelectedShapeParams({ den: nd, num: Math.min(num, nd) });
                  }}
                >
                  −
                </button>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ den: Math.min(12, den + 1) })}>+</button>
              </div>
              <button
                type="button"
                className={`insp-preset ${compare ? 'active' : ''}`}
                onClick={() => updateSelectedShapeParams({ compare: !compare })}
              >
                {compare ? '✓ פס השוואה שני פעיל' : '+ הוסף פס השוואה שני'}
              </button>
              {compare && (
                <div className="insp-group">
                  <span>שבר 2:</span>
                  <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ num2: Math.max(0, num2 - 1) })}>−</button>
                  <strong dir="ltr">{num2}/{den2}</strong>
                  <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ num2: Math.min(den2, num2 + 1) })}>+</button>
                  <span>מכנה:</span>
                  <button
                    type="button"
                    className="insp-btn"
                    onClick={() => {
                      const nd = Math.max(2, den2 - 1);
                      updateSelectedShapeParams({ den2: nd, num2: Math.min(num2, nd) });
                    }}
                  >
                    −
                  </button>
                  <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ den2: Math.min(12, den2 + 1) })}>+</button>
                </div>
              )}
            </div>
          );
        })()}

        {item.shape === 'number-line' && (() => {
          const minV = p.min ?? 0;
          const step = p.step ?? 1;
          const ticks = p.ticks ?? 6;
          const mIdx = p.markerIdx ?? 3;
          return (
            <div className="inspector-controls">
              <div className="insp-group">
                <span>התחלה:</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ min: minV - step })}>−</button>
                <strong dir="ltr">{fmtTick(minV)}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ min: minV + step })}>+</button>
              </div>
              <div className="insp-group">
                <span>קפיצה:</span>
                {[0.25, 0.5, 1, 2, 5, 10].map((st) => (
                  <button
                    key={st}
                    type="button"
                    className={`insp-preset ${step === st ? 'active' : ''}`}
                    onClick={() => updateSelectedShapeParams({ step: st })}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <div className="insp-group">
                <span>סמן כתום:</span>
                <span dir="ltr" style={{ display: 'inline-flex', gap: 4 }}>
                  <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ markerIdx: Math.max(-1, mIdx - 1) })}>◀</button>
                  <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ markerIdx: Math.min(ticks - 1, mIdx + 1) })}>▶</button>
                </span>
              </div>
              <button
                type="button"
                className="insp-preset"
                onClick={() => updateSelectedShapeParams({ min: -5, step: 1, ticks: 10, markerIdx: 5 })}
              >
                שליליים (−5..4)
              </button>
            </div>
          );
        })()}

        {item.shape === 'protractor' && (() => {
          const deg = p.deg ?? 90;
          return (
            <div className="inspector-controls">
              <div className="insp-group">
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ deg: Math.max(5, deg - 15) })}>−15°</button>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ deg: Math.max(5, deg - 5) })}>−5°</button>
                <strong dir="ltr">{deg}°</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ deg: Math.min(360, deg + 5) })}>+5°</button>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ deg: Math.min(360, deg + 15) })}>+15°</button>
              </div>
              <div className="insp-presets" dir="ltr">
                {[30, 45, 60, 90, 120, 180].map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={`insp-preset ${deg === d ? 'active' : ''}`}
                    onClick={() => updateSelectedShapeParams({ deg: d })}
                  >
                    {d}°
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {item.shape === 'area-grid' && (() => {
          const cols = p.cols ?? 5;
          const rows = p.rows ?? 3;
          return (
            <div className="inspector-controls">
              <div className="insp-group">
                <span>רוחב (עמודות):</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ cols: Math.max(1, cols - 1) })}>−</button>
                <strong>{cols}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ cols: Math.min(12, cols + 1) })}>+</button>
              </div>
              <div className="insp-group">
                <span>גובה (שורות):</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ rows: Math.max(1, rows - 1) })}>−</button>
                <strong>{rows}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ rows: Math.min(10, rows + 1) })}>+</button>
              </div>
            </div>
          );
        })()}

        {(item.shape === 'rect' || item.shape === 'triangle' || item.shape === 'parallelogram' || item.shape === 'solid-box') && (
          <div className="inspector-controls">
            <label className="insp-input-lbl">
              {item.shape === 'rect' ? 'אורך:' : item.shape === 'solid-box' ? 'אורך:' : 'בסיס:'}
              <input
                type="text"
                className="insp-text-input"
                value={p.labelA ?? ''}
                onChange={(e) => updateSelectedShapeParams({ labelA: e.target.value.slice(0, 12) })}
              />
            </label>
            <label className="insp-input-lbl">
              {item.shape === 'rect' ? 'רוחב:' : item.shape === 'solid-box' ? 'רוחב:' : 'גובה:'}
              <input
                type="text"
                className="insp-text-input"
                value={p.labelB ?? ''}
                onChange={(e) => updateSelectedShapeParams({ labelB: e.target.value.slice(0, 12) })}
              />
            </label>
            {(item.shape === 'parallelogram' || item.shape === 'solid-box') && (
              <label className="insp-input-lbl">
                {item.shape === 'solid-box' ? 'גובה:' : 'צלע:'}
                <input
                  type="text"
                  className="insp-text-input"
                  value={p.labelC ?? ''}
                  onChange={(e) => updateSelectedShapeParams({ labelC: e.target.value.slice(0, 12) })}
                />
              </label>
            )}
          </div>
        )}

        {item.shape === 'circle' && (
          <div className="inspector-controls">
            <label className="insp-input-lbl">
              תווית מידה:
              <input
                type="text"
                className="insp-text-input"
                dir="ltr"
                value={p.labelA ?? ''}
                onChange={(e) => updateSelectedShapeParams({ labelA: e.target.value.slice(0, 12) })}
              />
            </label>
            <button
              type="button"
              className={`insp-preset ${!p.showDiameter ? 'active' : ''}`}
              onClick={() => updateSelectedShapeParams({ showDiameter: false, labelA: 'r = 5' })}
            >
              רדיוס (r)
            </button>
            <button
              type="button"
              className={`insp-preset ${p.showDiameter ? 'active' : ''}`}
              onClick={() => updateSelectedShapeParams({ showDiameter: true, labelA: 'd = 10' })}
            >
              קוטר (d)
            </button>
          </div>
        )}

        {item.shape === 'coord-plane' && (() => {
          const fourQ = Boolean(p.fourQuadrants);
          const minC = fourQ ? -4 : 0;
          const maxC = fourQ ? 4 : 6;
          const px = p.px ?? 3;
          const py = p.py ?? 2;
          return (
            <div className="inspector-controls">
              <button
                type="button"
                className={`insp-preset ${!fourQ ? 'active' : ''}`}
                onClick={() => updateSelectedShapeParams({ fourQuadrants: false, px: Math.max(0, px), py: Math.max(0, py) })}
              >
                רביע 1 (0..6)
              </button>
              <button
                type="button"
                className={`insp-preset ${fourQ ? 'active' : ''}`}
                onClick={() => updateSelectedShapeParams({ fourQuadrants: true, px: Math.max(-4, Math.min(4, px)), py: Math.max(-4, Math.min(4, py)) })}
              >
                4 רביעים (−4..4)
              </button>
              <div className="insp-group" dir="ltr">
                <span>X:</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ px: Math.max(minC, px - 1) })}>−</button>
                <strong>{px}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ px: Math.min(maxC, px + 1) })}>+</button>
                <span>Y:</span>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ py: Math.max(minC, py - 1) })}>−</button>
                <strong>{py}</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ py: Math.min(maxC, py + 1) })}>+</button>
              </div>
            </div>
          );
        })()}

        {item.shape === 'percent-grid' && (() => {
          const pct = p.pct ?? 25;
          return (
            <div className="inspector-controls">
              <div className="insp-group">
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ pct: Math.max(0, pct - 10) })}>−10%</button>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ pct: Math.max(0, pct - 1) })}>−1%</button>
                <strong dir="ltr">{pct}%</strong>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ pct: Math.min(100, pct + 1) })}>+1%</button>
                <button type="button" className="insp-btn" onClick={() => updateSelectedShapeParams({ pct: Math.min(100, pct + 10) })}>+10%</button>
              </div>
              <div className="insp-presets" dir="ltr">
                {[10, 25, 50, 75].map((v) => (
                  <button
                    key={v}
                    type="button"
                    className={`insp-preset ${pct === v ? 'active' : ''}`}
                    onClick={() => updateSelectedShapeParams({ pct: v })}
                  >
                    {v}%
                  </button>
                ))}
              </div>
            </div>
          );
        })()}

        {item.shape === 'place-value' && (
          <div className="inspector-controls">
            <button
              type="button"
              className={`insp-preset ${!p.decimalMode ? 'active' : ''}`}
              onClick={() => updateSelectedShapeParams({ decimalMode: false })}
            >
              מספרים שלמים (אלפים–אחדות)
            </button>
            <button
              type="button"
              className={`insp-preset ${p.decimalMode ? 'active' : ''}`}
              onClick={() => updateSelectedShapeParams({ decimalMode: true })}
            >
              מספרים עשרוניים (עשרות–מאיות)
            </button>
          </div>
        )}
      </div>
    );
  };

  const panelContent = (
    <div className={`scratchpad-panel ${expanded ? 'is-expanded' : ''}`}>
      {/* Header Toolbar */}
      <div className="scratchpad-toolbar">
        <span className="scratchpad-title">📐 מעבדת טיוטה אינטראקטיבית — חשבון וגאומטריה</span>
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
          🎨 לוח ציור ועזרים מתכווננים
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
        {/* ZONE A: Graph Paper Canvas + 13 Customizable Interactive Math & Geometry Tools */}
        <div className={`scratchpad-canvas-section ${mobileTab !== 'canvas' ? 'mobile-hidden' : ''}`}>
          <div className="shape-stamps-bar">
            <div className="stamp-group-pills">
              <button
                type="button"
                className={`stamp-grp-btn ${stampGroup === 'all' ? 'active' : ''}`}
                onClick={() => setStampGroup('all')}
              >
                הכל (13)
              </button>
              <button
                type="button"
                className={`stamp-grp-btn ${stampGroup === 'math' ? 'active' : ''}`}
                onClick={() => setStampGroup('math')}
              >
                🔢 שברים ומספרים
              </button>
              <button
                type="button"
                className={`stamp-grp-btn ${stampGroup === 'geo' ? 'active' : ''}`}
                onClick={() => setStampGroup('geo')}
              >
                📐 גאומטריה וצורות
              </button>
            </div>
            <div className="shape-stamps-scroll">
              {visibleStamps.map((st) => (
                <button
                  key={st.kind}
                  type="button"
                  className="shape-stamp-btn"
                  onClick={() => addShapeStamp(st.kind)}
                  title={`הוסף ${st.label} (ניתן להתאים במדויק לתרגיל!)`}
                >
                  <span>{st.icon}</span> {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* LIVE CUSTOMIZATION BAR FOR SELECTED OBJECT! */}
          {selectedShape && renderShapeInspector(selectedShape)}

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

            {/* Draggable & Live-Customizable SVG Math/Geometry Objects & Pinned Math Labels */}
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
                  onPointerCancel={handleOverlayPointerUp}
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
                            title="הגדל אובייקט"
                          >
                            <Plus size={12} />
                          </button>
                          <button
                            type="button"
                            className="overlay-mini-btn"
                            onClick={() => resizeOverlay(item.id, -0.15)}
                            title="הקטן אובייקט"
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
                      {renderDynamicShapeSvg(item.shape, item.color, item.params)}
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
                ✏️ ציירו בחופשיות, או בחרו עזר מתכוונן למעלה (עוגת שבר, פס שברים, מד זווית, ציר מספרים, רשת שטח, תיבה 3D ועוד) — והתאימו את המספרים בדיוק לתרגיל!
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
              <button
                type="button"
                className="math-template-btn"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insertAtCursor('V = ')}
                title="נוסחת נפח"
              >
                V= נפח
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
