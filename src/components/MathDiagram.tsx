import React from 'react';
import type { DiagramSpec } from '../types';

interface Props {
  diagram: DiagramSpec;
  hideDegreeLabel?: boolean;
  highlightCircumference?: boolean;
  hideAxis?: boolean;
}

/** Isolates numeric/Latin segments in LTR <tspan> inside an RTL Hebrew SVG <text>. */
function renderRtlSvgContent(text: string): React.ReactNode {
  const re = /(-?\d+(?:[.,]\d+)?(?:\s*[a-zA-Z%°²³]+)?|\?|[a-zA-Z]+(?:\s*=\s*-?\d+(?:[.,]\d+)?)?)/g;
  const nodes: React.ReactNode[] = [];
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;
  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIdx) {
      nodes.push(text.slice(lastIdx, match.index));
    }
    nodes.push(
      <tspan key={keyIdx++} direction="ltr" unicodeBidi="isolate">
        {match[0]}
      </tspan>
    );
    lastIdx = match.index + match[0].length;
  }
  if (lastIdx < text.length) {
    nodes.push(text.slice(lastIdx));
  }
  return nodes.length > 0 ? nodes : text;
}

function formatAxisNumber(n: number): string {
  if (Math.abs(n) < 1e-9) return '0';
  return String(Number(n.toFixed(2)));
}

export const MathDiagram: React.FC<Props> = ({
  diagram,
  hideDegreeLabel,
  highlightCircumference,
  hideAxis,
}) => {
  const { type, data } = diagram;

  if (type === 'fraction-pie') {
    const num = Math.max(0, Number(data.num ?? 1));
    const den = Math.max(1, Number(data.den ?? 4));
    const wholes = Math.max(1, Math.min(5, Math.ceil(num / den)));
    const r = wholes === 1 ? 68 : wholes === 2 ? 56 : wholes === 3 ? 44 : 36;
    const gap = wholes === 1 ? 0 : 16;
    const padX = wholes === 1 ? 22 : 14;
    const padY = wholes === 1 ? 17 : 14;
    const svgW = wholes === 1 ? 180 : padX * 2 + wholes * (r * 2) + (wholes - 1) * gap;
    const svgH = wholes === 1 ? 170 : r * 2 + padY * 2;
    const cy = wholes === 1 ? 85 : padY + r;

    const renderPie = (pieIdx: number) => {
      const cx = wholes === 1 ? 90 : padX + r + pieIdx * (r * 2 + gap);
      const filled = Math.max(0, Math.min(den, num - pieIdx * den));
      const slices: React.ReactNode[] = [];
      if (den === 1) {
        slices.push(
          <circle
            key={`whole-${pieIdx}`}
            cx={cx}
            cy={cy}
            r={r}
            fill={filled > 0 ? 'var(--primary)' : 'var(--surface-soft)'}
            fillOpacity={filled > 0 ? 0.85 : 1}
          />
        );
      } else {
        for (let i = 0; i < den; i++) {
          const a1 = (i / den) * 2 * Math.PI - Math.PI / 2;
          const a2 = ((i + 1) / den) * 2 * Math.PI - Math.PI / 2;
          const x1 = cx + r * Math.cos(a1);
          const y1 = cy + r * Math.sin(a1);
          const x2 = cx + r * Math.cos(a2);
          const y2 = cy + r * Math.sin(a2);
          const largeArc = a2 - a1 > Math.PI ? 1 : 0;
          const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
          slices.push(
            <path
              key={`${pieIdx}-${i}`}
              d={d}
              fill={i < filled ? 'var(--primary)' : 'var(--surface-soft)'}
              fillOpacity={i < filled ? 0.85 : 1}
              stroke="var(--surface)"
              strokeWidth={wholes > 2 ? 1.8 : 2.5}
            />
          );
        }
      }
      return (
        <g key={`pie-${pieIdx}`}>
          {slices}
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--primary)" strokeWidth={2.2} />
        </g>
      );
    };

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          width={svgW}
          height={svgH}
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label={`שבר ${num} מתוך ${den}`}
        >
          {Array.from({ length: wholes }).map((_, p) => renderPie(p))}
        </svg>
      </div>
    );
  }

  if (type === 'fraction-bar') {
    const left = data.left as { num: number; den: number };
    const right = data.right as { num: number; den: number };
    const leftDen = Math.max(1, Number(left?.den ?? 1));
    const leftNum = Math.max(0, Number(left?.num ?? 0));
    const rightDen = Math.max(1, Number(right?.den ?? 1));
    const rightNum = Math.max(0, Number(right?.num ?? 0));
    const maxWholes = Math.max(
      1,
      Math.min(4, Math.max(Math.ceil(leftNum / leftDen), Math.ceil(rightNum / rightDen)))
    );
    const totalW = 240;
    const wholeGap = maxWholes > 1 ? 8 : 0;
    const wholeW = (totalW - (maxWholes - 1) * wholeGap) / maxWholes;

    const renderBar = (safeNum: number, safeDen: number, y: number, color: string) => {
      const barWholes = Math.max(1, Math.min(maxWholes, Math.ceil(safeNum / safeDen)));
      const cellW = wholeW / safeDen;
      return (
        <g>
          {Array.from({ length: barWholes }).map((_, wIdx) => {
            const wx = 18 + wIdx * (wholeW + wholeGap);
            return (
              <g key={`w-${wIdx}`}>
                {Array.from({ length: safeDen }).map((__, i) => {
                  const globalIdx = wIdx * safeDen + i;
                  return (
                    <rect
                      key={`${wIdx}-${i}`}
                      x={wx + i * cellW}
                      y={y}
                      width={cellW}
                      height={32}
                      rx={3}
                      fill={globalIdx < safeNum ? color : 'var(--surface-soft)'}
                      fillOpacity={globalIdx < safeNum ? 0.86 : 1}
                      stroke="var(--surface)"
                      strokeWidth={maxWholes > 2 ? 1.3 : 2}
                    />
                  );
                })}
                <rect
                  x={wx}
                  y={y}
                  width={wholeW}
                  height={32}
                  rx={4}
                  fill="none"
                  stroke={color}
                  strokeWidth={1.8}
                />
              </g>
            );
          })}
          <text x={270} y={y + 21} fontSize="15" fontWeight="700" fill="var(--text-main)">
            {safeNum}/{safeDen}
          </text>
        </g>
      );
    };
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 326 112"
          width="326"
          height="112"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label="השוואת שברים"
        >
          {renderBar(leftNum, leftDen, 16, 'var(--primary)')}
          {renderBar(rightNum, rightDen, 64, 'var(--accent)')}
        </svg>
      </div>
    );
  }

  if (type === 'angle-protractor') {
    const deg = Number(data.degrees ?? 60);
    const showSupplement = Boolean(data.showSupplement);
    const shouldHideDegreeLabel = Boolean(hideDegreeLabel ?? data.hideDegreeLabel);
    const cx = 150;
    const cy = 140;
    const r = 100;
    const rad = (deg * Math.PI) / 180;
    const rx = cx + r * Math.cos(-rad);
    const ry = cy + r * Math.sin(-rad);
    const arcR = 40;
    const ax = cx + arcR * Math.cos(-rad);
    const ay = cy + arcR * Math.sin(-rad);
    const largeArc = deg > 180 ? 1 : 0;

    // Position labels cleanly without colliding with the base line (y=140) or the angle ray
    const isStraight = deg >= 175;
    const isNarrowDeg = deg < 25;
    const isNarrowSup = showSupplement && deg > 155;

    let degLx: number;
    let degLy: number;
    if (isStraight) {
      // Center 180° directly above 90°
      degLx = cx;
      degLy = cy - arcR - 14;
    } else if (isNarrowDeg) {
      degLx = cx + 52;
      degLy = cy + 20;
    } else {
      const midRad = ((deg / 2) * Math.PI) / 180;
      const labelR = deg < 40 ? arcR + 28 : arcR + 20;
      degLx = cx + labelR * Math.cos(-midRad);
      degLy = Math.min(cy - 14, cy + labelR * Math.sin(-midRad) + 4);
    }

    let supLx: number;
    let supLy: number;
    if (isNarrowSup) {
      supLx = cx - 52;
      supLy = cy + 20;
    } else {
      const supMidRad = (((180 + deg) / 2) * Math.PI) / 180;
      const supR = deg > 140 ? arcR + 28 : arcR + 22;
      supLx = cx + supR * Math.cos(-supMidRad);
      supLy = Math.min(cy - 14, cy + supR * Math.sin(-supMidRad) + 4);
    }

    const minorArcMidRad = (Math.max(4, deg / 2) * Math.PI) / 180;
    const minorSupMidRad = (((180 + Math.min(176, deg)) / 2) * Math.PI) / 180;

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 300 176"
          width="300"
          height="176"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label={shouldHideDegreeLabel ? 'מד-זווית עם זווית למדידה' : `זווית ${deg} מעלות`}
        >
          {/* Protractor semi-circle */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`}
            fill="var(--surface-soft)"
            stroke="var(--border-soft)"
            strokeWidth={1.6}
          />
          {/* Tick marks every 10 deg (thin) and every 30 deg (major + labeled) */}
          {Array.from({ length: 19 }, (_, idx) => idx * 10).map((t) => {
            const tr = (t * Math.PI) / 180;
            const isMajor = t % 30 === 0;
            const innerR = isMajor ? r - 10 : r - 5.5;
            const x1 = cx + innerR * Math.cos(-tr);
            const y1 = cy + innerR * Math.sin(-tr);
            const x2 = cx + r * Math.cos(-tr);
            const y2 = cy + r * Math.sin(-tr);
            const lx = cx + (r + 14) * Math.cos(-tr);
            const ly = cy + (r + 14) * Math.sin(-tr) + 4;
            return (
              <g key={t}>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="var(--text-muted)"
                  strokeWidth={isMajor ? 1.4 : 0.9}
                  strokeOpacity={isMajor ? 1 : 0.65}
                />
                {isMajor && (
                  <text x={lx} y={ly} fontSize="10" textAnchor="middle" fill="var(--text-muted)">
                    {t}°
                  </text>
                )}
              </g>
            );
          })}
          {/* Base ray */}
          <line
            x1={showSupplement ? cx - r : cx}
            y1={cy}
            x2={cx + r}
            y2={cy}
            stroke="var(--primary)"
            strokeWidth={3.2}
            strokeLinecap="round"
          />
          {/* Angle ray */}
          <line x1={cx} y1={cy} x2={rx} y2={ry} stroke="var(--accent)" strokeWidth={3.2} strokeLinecap="round" />
          {/* Angle arc */}
          {deg === 90 ? (
            <rect x={cx} y={cy - 22} width={22} height={22} fill="none" stroke="var(--accent)" strokeWidth={2.2} />
          ) : (
            <path
              d={`M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 ${largeArc} 0 ${ax} ${ay}`}
              fill="none"
              stroke="var(--accent)"
              strokeWidth={2.6}
            />
          )}
          <circle cx={cx} cy={cy} r={4.5} fill="var(--primary)" />
          {!shouldHideDegreeLabel && (
            <>
              {isNarrowDeg && (
                <line
                  x1={cx + (arcR + 4) * Math.cos(-minorArcMidRad)}
                  y1={cy + (arcR + 4) * Math.sin(-minorArcMidRad)}
                  x2={degLx}
                  y2={degLy - 12}
                  stroke="var(--accent)"
                  strokeWidth={1.1}
                  strokeDasharray="2,2"
                  strokeOpacity={0.75}
                />
              )}
              <text x={degLx} y={degLy} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--accent)">
                {deg}°
              </text>
            </>
          )}
          {showSupplement && (
            <>
              {isNarrowSup && (
                <line
                  x1={cx + (arcR + 4) * Math.cos(-minorSupMidRad)}
                  y1={cy + (arcR + 4) * Math.sin(-minorSupMidRad)}
                  x2={supLx}
                  y2={supLy - 12}
                  stroke="var(--primary)"
                  strokeWidth={1.1}
                  strokeDasharray="2,2"
                  strokeOpacity={0.75}
                />
              )}
              <text x={supLx} y={supLy} textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--primary)">
                ?°
              </text>
            </>
          )}
        </svg>
      </div>
    );
  }

  if (type === 'rect-grid') {
    const w = Math.max(1, Number(data.width || 6));
    const h = Math.max(1, Number(data.height || 4));
    const unit = String(data.unit || 'ס״מ');
    const highlightP = Boolean(data.highlightPerimeter);
    const hideHeight = Boolean(data.hideHeight);
    const areaLabel = data.areaLabel ? String(data.areaLabel) : '';
    // Keep rectangle + top label + right label comfortably inside 320x198 even for large or narrow rects
    const cell = Math.max(6, Math.min(26, Math.floor(180 / w), Math.floor(126 / h)));
    const rw = w * cell;
    const rh = h * cell;
    const ox = Math.max(18, Math.floor((232 - rw) / 2));
    const oy = Math.max(30, Math.floor((176 - rh) / 2) + 8);
    const areaFitsInside = rw >= 50 && rh >= 26;
    const areaFontSize = areaFitsInside
      ? Math.max(9.5, Math.min(14, Math.floor((rw - 10) / Math.max(1, areaLabel.length * 0.62)), Math.floor(rh * 0.45)))
      : 13;

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 320 198"
          width="320"
          height="198"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label={hideHeight ? `מלבן ברוחב ${w}` : `מלבן ${w} על ${h}`}
        >
          <rect
            x={ox}
            y={oy}
            width={rw}
            height={rh}
            fill={highlightP ? 'var(--surface-soft)' : 'var(--primary-soft)'}
            stroke={highlightP ? 'var(--accent)' : 'var(--primary)'}
            strokeWidth={highlightP ? 4 : 2.5}
          />
          {!hideHeight &&
            Array.from({ length: w - 1 }).map((_, i) => (
              <line
                key={`v${i}`}
                x1={ox + (i + 1) * cell}
                y1={oy}
                x2={ox + (i + 1) * cell}
                y2={oy + rh}
                stroke="var(--primary)"
                strokeOpacity={0.28}
                strokeWidth={1}
              />
            ))}
          {!hideHeight &&
            Array.from({ length: h - 1 }).map((_, i) => (
              <line
                key={`h${i}`}
                x1={ox}
                y1={oy + (i + 1) * cell}
                x2={ox + rw}
                y2={oy + (i + 1) * cell}
                stroke="var(--primary)"
                strokeOpacity={0.28}
                strokeWidth={1}
              />
            ))}
          {areaLabel && (
            <text
              x={ox + rw / 2}
              y={areaFitsInside ? oy + rh / 2 + areaFontSize * 0.36 : oy + rh + 20}
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize={areaFontSize}
              fontWeight="800"
              fill="var(--primary)"
            >
              {renderRtlSvgContent(areaLabel)}
            </text>
          )}
          <text
            x={ox + rw / 2}
            y={oy - 10}
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="14"
            fontWeight="700"
            fill="var(--text-main)"
          >
            <tspan direction="ltr" unicodeBidi="isolate">
              {w}
            </tspan>{' '}
            {unit}
          </text>
          <text
            x={ox + rw + 42}
            y={oy + rh / 2 + 5}
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="14"
            fontWeight="700"
            fill={hideHeight ? 'var(--accent)' : 'var(--text-main)'}
          >
            <tspan direction="ltr" unicodeBidi="isolate">
              {hideHeight ? '?' : h}
            </tspan>{' '}
            {unit}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'triangle') {
    const mode = String(data.mode || 'angles');
    const explicitType = String(data.triangleType || data.kind || '');

    if (mode === 'angles') {
      const a = Math.max(15, Math.min(140, Number(data.a ?? 55)));
      const b = Math.max(15, Math.min(140, Number(data.b ?? 60)));
      const c = Math.max(15, 180 - a - b);

      // Compute true triangle shape matching acute / right / obtuse angles
      const baseY = 138;
      let ax = 42;
      let bx = 238;
      let cx: number;
      let cy: number;

      if (a === 90 || explicitType === 'right') {
        ax = 58;
        bx = 226;
        const hRaw = (bx - ax) * Math.tan((b * Math.PI) / 180);
        const hClamped = Math.max(54, Math.min(108, hRaw));
        cx = ax;
        cy = baseY - hClamped;
      } else if (b === 90) {
        ax = 54;
        bx = 222;
        const hRaw = (bx - ax) * Math.tan((a * Math.PI) / 180);
        const hClamped = Math.max(54, Math.min(108, hRaw));
        cx = bx;
        cy = baseY - hClamped;
      } else if (a > 90 || explicitType === 'obtuse') {
        ax = 104;
        bx = 242;
        const obtuseRad = ((180 - Math.max(105, a)) * Math.PI) / 180;
        const bRad = (b * Math.PI) / 180;
        const dx = Math.min(68, Math.max(34, (bx - ax) * 0.42));
        cx = ax - dx;
        cy = Math.max(30, baseY - Math.min(98, Math.max(58, (bx - cx) * Math.tan(bRad) * 0.85 + dx * Math.tan(obtuseRad) * 0.15)));
      } else if (b > 90) {
        ax = 38;
        bx = 176;
        const dx = Math.min(68, Math.max(34, (bx - ax) * 0.42));
        cx = bx + dx;
        cy = Math.max(30, baseY - Math.min(98, Math.max(58, (cx - ax) * Math.tan((a * Math.PI) / 180) * 0.85)));
      } else {
        const ta = Math.tan((a * Math.PI) / 180);
        const tb = Math.tan((b * Math.PI) / 180);
        const ratioX = tb / (ta + tb);
        const rawHPerW = (ta * tb) / (ta + tb);
        // Scale base width so height stays comfortably inside [48..108]
        const targetW = rawHPerW > 108 / 196 ? Math.max(114, Math.min(196, 108 / rawHPerW)) : 196;
        ax = 140 - targetW / 2;
        bx = 140 + targetW / 2;
        cx = ax + targetW * ratioX;
        const hClamped = Math.max(46, Math.min(108, targetW * rawHPerW));
        cy = baseY - hClamped;
      }

      const gx = (ax + bx + cx) / 3;
      const gy = (baseY + baseY + cy) / 3;
      const pullIn = (vx: number, vy: number, dist: number) => {
        const dx = gx - vx;
        const dy = gy - vy;
        const len = Math.hypot(dx, dy) || 1;
        return { x: vx + (dx / len) * dist, y: vy + (dy / len) * dist + 4 };
      };
      const posA = pullIn(ax, baseY, a < 45 ? 34 : 26);
      const posB = pullIn(bx, baseY, b < 45 ? 34 : 26);
      const posC = pullIn(cx, cy, c < 45 ? 32 : 24);

      const triKindLabel =
        a === 90 || b === 90 || c === 90
          ? 'משולש ישר-זווית'
          : a > 90 || b > 90 || c > 90
            ? 'משולש קהה-זווית'
            : 'משולש חד-זווית';

      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 280 165"
            width="280"
            height="165"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label={triKindLabel}
          >
            <polygon
              points={`${ax.toFixed(1)},${baseY} ${bx.toFixed(1)},${baseY} ${cx.toFixed(1)},${cy.toFixed(1)}`}
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
            {a === 90 && (
              <rect x={ax} y={baseY - 14} width={14} height={14} fill="none" stroke="var(--primary)" strokeWidth={1.8} />
            )}
            {b === 90 && (
              <rect x={bx - 14} y={baseY - 14} width={14} height={14} fill="none" stroke="var(--primary)" strokeWidth={1.8} />
            )}
            <text x={posA.x} y={posA.y} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--primary)">
              {a}°
            </text>
            <text x={posB.x} y={posB.y} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--primary)">
              {b}°
            </text>
            <text x={posC.x} y={posC.y} textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--accent)">
              ?°
            </text>
          </svg>
        </div>
      );
    }

    if (mode === 'isosceles') {
      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 280 168"
            width="280"
            height="168"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="משולש שווה-שוקיים"
          >
            <polygon
              points="58,136 222,136 140,24"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
            {/* Tick marks showing two equal legs */}
            <line x1="92" y1="76" x2="104" y2="84" stroke="var(--accent)" strokeWidth={2.4} />
            <line x1="188" y1="76" x2="176" y2="84" stroke="var(--accent)" strokeWidth={2.4} />
            <text
              x="46"
              y="78"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="13"
              fontWeight="700"
              fill="var(--accent)"
            >
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.leg)}
              </tspan>{' '}
              ס״מ
            </text>
            <text
              x="234"
              y="78"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="13"
              fontWeight="700"
              fill="var(--accent)"
            >
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.leg)}
              </tspan>{' '}
              ס״מ
            </text>
            <text
              x="140"
              y="158"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="14"
              fontWeight="700"
              fill="var(--text-main)"
            >
              בסיס:{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.base)}
              </tspan>{' '}
              ס״מ
            </text>
          </svg>
        </div>
      );
    }

    // Area mode (supports acute default, right, and obtuse)
    if (explicitType === 'right') {
      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 280 168"
            width="280"
            height="168"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="משולש ישר-זווית"
          >
            <polygon
              points="76,136 244,136 76,26"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
            <rect x="76" y="124" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.8} />
            <text
              x="38"
              y="86"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="13"
              fontWeight="700"
              fill="var(--accent)"
            >
              גובה{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.height)}
              </tspan>
            </text>
            <text
              x="160"
              y="158"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="14"
              fontWeight="700"
              fill="var(--text-main)"
            >
              בסיס:{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.base)}
              </tspan>{' '}
              ס״מ
            </text>
          </svg>
        </div>
      );
    }

    if (explicitType === 'obtuse') {
      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 280 168"
            width="280"
            height="168"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="משולש קהה-זווית"
          >
            <line x1="68" y1="136" x2="112" y2="136" stroke="var(--text-muted)" strokeWidth={1.6} strokeDasharray="4,4" />
            <polygon
              points="112,136 248,136 68,26"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.8}
              strokeLinejoin="round"
            />
            <line x1="68" y1="26" x2="68" y2="136" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="5,4" />
            <rect x="68" y="124" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.6} />
            <text
              x="34"
              y="86"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="13"
              fontWeight="700"
              fill="var(--accent)"
            >
              גובה{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.height)}
              </tspan>
            </text>
            <text
              x="180"
              y="158"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="14"
              fontWeight="700"
              fill="var(--text-main)"
            >
              בסיס:{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.base)}
              </tspan>{' '}
              ס״מ
            </text>
          </svg>
        </div>
      );
    }

    // Default acute area triangle: height label sits cleanly in the wide left interior (never crosses right edge!)
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 280 168"
          width="280"
          height="168"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label="משולש"
        >
          <polygon
            points="30,136 248,136 168,26"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          <line x1="168" y1="26" x2="168" y2="136" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="5,4" />
          <rect x="168" y="124" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.6} />
          <text
            x="124"
            y="108"
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="13"
            fontWeight="700"
            fill="var(--accent)"
          >
            גובה{' '}
            <tspan direction="ltr" unicodeBidi="isolate">
              {String(data.height)}
            </tspan>
          </text>
          <text
            x="139"
            y="158"
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="14"
            fontWeight="700"
            fill="var(--text-main)"
          >
            בסיס:{' '}
            <tspan direction="ltr" unicodeBidi="isolate">
              {String(data.base)}
            </tspan>{' '}
            ס״מ
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'quadrilateral') {
    const shape = String(data.shape || 'parallelogram');

    if (shape === 'trapezoid') {
      const topBase = data.topBase ?? data.a;
      const bottomBase = data.base ?? data.bottomBase ?? data.b;
      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 300 168"
            width="300"
            height="168"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="טרפז"
          >
            <polygon
              points="86,34 214,34 256,128 44,128"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <line x1="86" y1="34" x2="86" y2="128" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="5,4" />
            <rect x="86" y="116" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.6} />
            {topBase !== undefined && (
              <text
                x="150"
                y="22"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="13"
                fontWeight="700"
                fill="var(--text-main)"
              >
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(topBase)}
                </tspan>{' '}
                ס״מ
              </text>
            )}
            {data.height !== undefined && (
              <text
                x="130"
                y="86"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="13"
                fontWeight="700"
                fill="var(--accent)"
              >
                גובה{' '}
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(data.height)}
                </tspan>
              </text>
            )}
            {bottomBase !== undefined && (
              <text
                x="150"
                y="150"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="14"
                fontWeight="700"
                fill="var(--text-main)"
              >
                בסיס{' '}
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(bottomBase)}
                </tspan>{' '}
                ס״מ
              </text>
            )}
            {data.side !== undefined && (
              <text
                x="268"
                y="84"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="12"
                fontWeight="600"
                fill="var(--text-muted)"
              >
                צלע{' '}
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(data.side)}
                </tspan>
              </text>
            )}
          </svg>
        </div>
      );
    }

    if (shape === 'rhombus') {
      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 300 168"
            width="300"
            height="168"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="מעוין"
          >
            <polygon
              points="150,20 244,82 150,144 56,82"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            {/* Equal-side tick marks */}
            <line x1="98" y1="45" x2="106" y2="56" stroke="var(--accent)" strokeWidth={2.2} />
            <line x1="202" y1="45" x2="194" y2="56" stroke="var(--accent)" strokeWidth={2.2} />
            <line x1="98" y1="119" x2="106" y2="108" stroke="var(--accent)" strokeWidth={2.2} />
            <line x1="202" y1="119" x2="194" y2="108" stroke="var(--accent)" strokeWidth={2.2} />
            {(data.d1 !== undefined || data.d2 !== undefined) && (
              <>
                <line x1="150" y1="20" x2="150" y2="144" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="5,4" />
                <line x1="56" y1="82" x2="244" y2="82" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="5,4" />
                <rect x="150" y="70" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.5} />
              </>
            )}
            {data.side !== undefined && (
              <text
                x="236"
                y="42"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="13"
                fontWeight="700"
                fill="var(--text-main)"
              >
                צלע{' '}
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(data.side)}
                </tspan>{' '}
                ס״מ
              </text>
            )}
            {data.d1 !== undefined && (
              <text
                x="150"
                y="162"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="13"
                fontWeight="700"
                fill="var(--accent)"
              >
                אלכסון{' '}
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(data.d1)}
                </tspan>
                {data.d2 !== undefined && (
                  <>
                    {' · '}
                    <tspan direction="ltr" unicodeBidi="isolate">
                      {String(data.d2)}
                    </tspan>
                  </>
                )}
              </text>
            )}
          </svg>
        </div>
      );
    }

    if (shape === 'kite') {
      return (
        <div className="diagram-wrap" dir="ltr">
          <svg
            viewBox="0 0 300 168"
            width="300"
            height="168"
            style={{ maxWidth: '100%', height: 'auto' }}
            role="img"
            aria-label="דלתון"
          >
            <polygon
              points="150,18 228,64 150,148 72,64"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={2.6}
              strokeLinejoin="round"
            />
            <line x1="150" y1="18" x2="150" y2="148" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="5,4" />
            <line x1="72" y1="64" x2="228" y2="64" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="5,4" />
            <rect x="150" y="52" width="11" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.5} />
            {/* Single ticks on top equal sides */}
            <line x1="107" y1="36" x2="115" y2="46" stroke="var(--accent)" strokeWidth={2.1} />
            <line x1="193" y1="36" x2="185" y2="46" stroke="var(--accent)" strokeWidth={2.1} />
            {/* Double ticks on bottom equal sides */}
            <line x1="104" y1="104" x2="114" y2="96" stroke="var(--primary)" strokeWidth={2} />
            <line x1="110" y1="110" x2="120" y2="102" stroke="var(--primary)" strokeWidth={2} />
            <line x1="196" y1="104" x2="186" y2="96" stroke="var(--primary)" strokeWidth={2} />
            <line x1="190" y1="110" x2="180" y2="102" stroke="var(--primary)" strokeWidth={2} />
            {(data.side !== undefined || data.side1 !== undefined) && (
              <text
                x="244"
                y="38"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="12.5"
                fontWeight="700"
                fill="var(--text-main)"
              >
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(data.side1 ?? data.side)}
                </tspan>{' '}
                ס״מ
              </text>
            )}
            {data.side2 !== undefined && (
              <text
                x="236"
                y="120"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="12.5"
                fontWeight="700"
                fill="var(--text-main)"
              >
                <tspan direction="ltr" unicodeBidi="isolate">
                  {String(data.side2)}
                </tspan>{' '}
                ס״מ
              </text>
            )}
          </svg>
        </div>
      );
    }

    // Default: parallelogram
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 300 162"
          width="300"
          height="162"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label="מקבילית"
        >
          <polygon
            points="66,30 236,30 196,125 26,125"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth={2.6}
            strokeLinejoin="round"
          />
          <line x1="66" y1="30" x2="66" y2="125" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="5,4" />
          <rect x="66" y="113" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.6} />
          {data.height !== undefined && (
            <text
              x="116"
              y="84"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="13"
              fontWeight="700"
              fill="var(--accent)"
            >
              גובה{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.height)}
              </tspan>
            </text>
          )}
          {data.base !== undefined && (
            <text
              x="112"
              y="148"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="14"
              fontWeight="700"
              fill="var(--text-main)"
            >
              בסיס{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.base)}
              </tspan>{' '}
              ס״מ
            </text>
          )}
          {data.side !== undefined && (
            <text
              x="252"
              y="84"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="12.5"
              fontWeight="600"
              fill="var(--text-muted)"
            >
              צלע{' '}
              <tspan direction="ltr" unicodeBidi="isolate">
                {String(data.side)}
              </tspan>
            </text>
          )}
        </svg>
      </div>
    );
  }

  if (type === 'circle') {
    const r = Number(data.radius || 5);
    const d = Number(data.diameter || r * 2);
    const unit = data.unit !== undefined ? String(data.unit) : 'ס״מ';
    const showDiameter = Boolean(data.showDiameter);
    const shade = Boolean(data.shadeArea);
    const shouldHighlightCircumference = Boolean(highlightCircumference ?? data.highlightCircumference);
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 220 176"
          width="220"
          height="176"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label={
            showDiameter
              ? `מעגל בקוטר ${d}${unit ? ` ${unit}` : ''}`
              : `מעגל ברדיוס ${r}${unit ? ` ${unit}` : ''}`
          }
        >
          <circle
            cx="110"
            cy="88"
            r="68"
            fill={shade ? 'var(--primary-soft)' : 'var(--surface-soft)'}
            stroke={shouldHighlightCircumference ? 'var(--accent)' : 'var(--primary)'}
            strokeWidth={shouldHighlightCircumference ? 4.8 : 3}
          />
          {showDiameter ? (
            <>
              <line x1="42" y1="88" x2="178" y2="88" stroke="var(--accent)" strokeWidth={2.8} />
              <circle cx="110" cy="88" r="4" fill="var(--primary)" />
              <text
                x="110"
                y="74"
                textAnchor="middle"
                direction="rtl"
                unicodeBidi="isolate"
                fontSize="14"
                fontWeight="800"
                fill="var(--accent)"
              >
                <tspan direction="ltr" unicodeBidi="isolate">
                  d = {d}
                </tspan>
                {unit ? ` ${unit}` : ''}
              </text>
            </>
          ) : (
            <>
              <line x1="110" y1="88" x2="178" y2="88" stroke="var(--accent)" strokeWidth={2.6} />
              <circle cx="110" cy="88" r="4" fill="var(--primary)" />
              <text x="144" y="76" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--accent)">
                r = {r}
              </text>
              {unit && (
                <text
                  x="144"
                  y="106"
                  textAnchor="middle"
                  direction="rtl"
                  unicodeBidi="isolate"
                  fontSize="12"
                  fontWeight="700"
                  fill="var(--text-muted)"
                >
                  {unit}
                </text>
              )}
            </>
          )}
        </svg>
      </div>
    );
  }

  if (type === 'solid-prism') {
    const lNum = Number(data.l);
    const wNum = Number(data.w);
    const hNum = Number(data.h);
    const l = String(data.l);
    const w = String(data.w);
    const h = String(data.h);
    const isCube =
      Number.isFinite(lNum) && Number.isFinite(wNum) && Number.isFinite(hNum) && lNum === wNum && wNum === hNum;

    const fx = isCube ? 54 : 34;
    const fy = isCube ? 46 : 52;
    const fw = isCube ? 86 : 120;
    const fh = isCube ? 86 : 78;
    const dx = isCube ? 34 : 40;
    const dy = isCube ? -24 : -26;

    const bx = fx + dx;
    const by = fy + fh + dy; // Hidden back-bottom-left corner

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 300 172"
          width="300"
          height="172"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label={isCube ? 'קובייה' : 'תיבה'}
        >
          {/* Top face */}
          <polygon
            points={`${fx},${fy} ${fx + fw},${fy} ${fx + fw + dx},${fy + dy} ${fx + dx},${fy + dy}`}
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          {/* Side face */}
          <polygon
            points={`${fx + fw},${fy} ${fx + fw + dx},${fy + dy} ${fx + fw + dx},${fy + fh + dy} ${fx + fw},${fy + fh}`}
            fill="var(--secondary-soft)"
            stroke="var(--primary)"
            strokeWidth={2.2}
            strokeLinejoin="round"
          />
          {/* Front face */}
          <rect
            x={fx}
            y={fy}
            width={fw}
            height={fh}
            fill="var(--surface)"
            fillOpacity={0.82}
            stroke="var(--primary)"
            strokeWidth={2.4}
          />
          {/* Dashed hidden back edges */}
          <line
            x1={fx}
            y1={fy + fh}
            x2={bx}
            y2={by}
            stroke="var(--primary)"
            strokeOpacity={0.42}
            strokeWidth={1.5}
            strokeDasharray="4,4"
          />
          <line
            x1={bx}
            y1={by}
            x2={bx}
            y2={fy + dy}
            stroke="var(--primary)"
            strokeOpacity={0.42}
            strokeWidth={1.5}
            strokeDasharray="4,4"
          />
          <line
            x1={bx}
            y1={by}
            x2={fx + fw + dx}
            y2={by}
            stroke="var(--primary)"
            strokeOpacity={0.42}
            strokeWidth={1.5}
            strokeDasharray="4,4"
          />
          {/* Length label */}
          <text
            x={fx + fw / 2}
            y={fy + fh + 20}
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="13"
            fontWeight="700"
            fill="var(--text-main)"
          >
            אורך{' '}
            <tspan direction="ltr" unicodeBidi="isolate">
              {l}
            </tspan>
          </text>
          {/* Height label */}
          <text
            x={fx + fw + dx + 38}
            y={fy + dy + fh / 2 + 5}
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="13"
            fontWeight="700"
            fill="var(--accent)"
          >
            גובה{' '}
            <tspan direction="ltr" unicodeBidi="isolate">
              {h}
            </tspan>
          </text>
          {/* Width label positioned close to the bottom-right depth edge */}
          <text
            x={fx + fw + dx / 2 + 24}
            y={fy + fh + dy / 2 + 20}
            textAnchor="middle"
            direction="rtl"
            unicodeBidi="isolate"
            fontSize="13"
            fontWeight="700"
            fill="var(--secondary)"
          >
            רוחב{' '}
            <tspan direction="ltr" unicodeBidi="isolate">
              {w}
            </tspan>
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'number-line') {
    const min = Number(data.min ?? 0);
    const max = Number(data.max ?? 10);
    const value = Number(data.value ?? 5);
    const steps = Math.max(1, Number(data.steps ?? 10));
    const leftX = 28;
    const rightX = 292;
    const span = rightX - leftX;
    const rawRatio = (value - min) / (max - min || 1);
    const ratio = Math.max(0, Math.min(1, rawRatio));
    const dotX = leftX + ratio * span;

    // Choose clean labeled ticks: endpoints, exact midpoint, plus quartiles on wide axes (e.g. -10..10 -> -10, -5, 0, 5, 10)
    const labeledIndices = new Set<number>([0, steps]);
    if (steps % 2 === 0) labeledIndices.add(steps / 2);
    if (steps >= 16 && steps % 4 === 0) {
      labeledIndices.add(steps / 4);
      labeledIndices.add((steps * 3) / 4);
    } else if (steps >= 12 && steps % 3 === 0) {
      labeledIndices.add(steps / 3);
      labeledIndices.add((steps * 2) / 3);
    }
    const showExplicitMidTick = steps % 2 !== 0;

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 320 84"
          width="320"
          height="84"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label="ציר מספרים"
        >
          <line x1={leftX - 10} y1={44} x2={rightX + 10} y2={44} stroke="var(--text-main)" strokeWidth={2.4} />
          {Array.from({ length: steps + 1 }).map((_, i) => {
            const tx = leftX + (i / steps) * span;
            const major = labeledIndices.has(i);
            const tickVal = min + (i / steps) * (max - min);
            return (
              <g key={i}>
                <line
                  x1={tx}
                  y1={major ? 34 : 38}
                  x2={tx}
                  y2={major ? 54 : 50}
                  stroke="var(--text-muted)"
                  strokeWidth={major ? 2.2 : 1.2}
                />
                {major && (
                  <text
                    x={tx}
                    y={72}
                    textAnchor="middle"
                    fontSize={i === 0 || i === steps ? '13' : '12'}
                    fontWeight={i === 0 || i === steps ? '700' : '600'}
                    fill={i === 0 || i === steps ? 'var(--text-main)' : 'var(--text-muted)'}
                  >
                    {formatAxisNumber(tickVal)}
                  </text>
                )}
              </g>
            );
          })}
          {showExplicitMidTick && (
            <g>
              <line
                x1={(leftX + rightX) / 2}
                y1={35}
                x2={(leftX + rightX) / 2}
                y2={53}
                stroke="var(--text-muted)"
                strokeWidth={1.8}
                strokeDasharray="3,2"
              />
              <text x={(leftX + rightX) / 2} y={72} textAnchor="middle" fontSize="12" fill="var(--text-muted)">
                {formatAxisNumber((min + max) / 2)}
              </text>
            </g>
          )}
          <circle cx={dotX} cy={44} r={7.5} fill="var(--accent)" stroke="var(--surface)" strokeWidth={2.5} />
          <text x={dotX} y={24} textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--accent)">
            ▼
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'bar-chart') {
    const labels = (data.labels as string[]) || [];
    const values = (data.values as number[]) || [];
    const title = data.title ? String(data.title) : '';
    const maxVal = Math.max(...values, 4);
    const rawStep = maxVal / 4;
    const niceStep = rawStep <= 1 ? 1 : rawStep <= 2 ? 2 : rawStep <= 5 ? 5 : Math.ceil(rawStep / 5) * 5;
    const yMax = Math.max(niceStep * 4, Math.ceil(maxVal / niceStep) * niceStep);
    const yTicks: number[] = [];
    for (let v = 0; v <= yMax; v += niceStep) {
      yTicks.push(v);
    }

    const count = Math.max(1, values.length);
    const chartLeft = 40;
    const chartRight = 288;
    const chartTop = title ? 36 : 20;
    const chartBottom = 140;
    const chartH = chartBottom - chartTop;
    const usableW = chartRight - chartLeft - 12;
    const slotW = usableW / count;
    const barW = Math.min(34, Math.max(16, Math.floor(slotW * 0.58)));

    // Detect long Hebrew labels to split onto two lines or slightly tilt without overlapping
    const hasLongLabel = labels.some((lbl) => (lbl || '').length * 6.5 > slotW - 4);
    const svgH = hasLongLabel ? 194 : 172;

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox={`0 0 300 ${svgH}`}
          width="300"
          height={svgH}
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label={title ? `גרף עמודות: ${title}` : 'גרף עמודות'}
        >
          {title && (
            <text
              x="164"
              y="19"
              textAnchor="middle"
              direction="rtl"
              unicodeBidi="isolate"
              fontSize="13"
              fontWeight="800"
              fill="var(--text-main)"
            >
              {renderRtlSvgContent(title)}
            </text>
          )}
          {/* Numbered Y-axis + light horizontal grid lines */}
          <line x1={chartLeft} y1={chartTop} x2={chartLeft} y2={chartBottom} stroke="var(--text-muted)" strokeWidth={1.8} />
          {yTicks.map((tVal) => {
            const ty = chartBottom - (tVal / yMax) * chartH;
            return (
              <g key={`yt-${tVal}`}>
                {tVal > 0 && (
                  <line
                    x1={chartLeft}
                    y1={ty}
                    x2={chartRight}
                    y2={ty}
                    stroke="var(--border-soft)"
                    strokeWidth={1}
                    strokeDasharray="3,3"
                  />
                )}
                <line x1={chartLeft - 4} y1={ty} x2={chartLeft} y2={ty} stroke="var(--text-muted)" strokeWidth={1.4} />
                <text x={chartLeft - 7} y={ty + 4} textAnchor="end" fontSize="10.5" fill="var(--text-muted)">
                  {tVal}
                </text>
              </g>
            );
          })}
          {/* X-axis */}
          <line x1={chartLeft} y1={chartBottom} x2={chartRight} y2={chartBottom} stroke="var(--text-muted)" strokeWidth={2} />
          {values.map((v, i) => {
            const h = Math.round((v / yMax) * chartH);
            const cx = chartLeft + 6 + i * slotW + slotW / 2;
            const x = cx - barW / 2;
            const rawLabel = labels[i] || '';
            const needsWrap = rawLabel.length * 6.5 > slotW - 4;
            const words = rawLabel.trim().split(/\s+/);
            const canSplitTwoLines = needsWrap && words.length >= 2;
            const midWord = Math.ceil(words.length / 2);
            const line1 = canSplitTwoLines ? words.slice(0, midWord).join(' ') : rawLabel;
            const line2 = canSplitTwoLines ? words.slice(midWord).join(' ') : '';
            const tilt = needsWrap && !canSplitTwoLines;

            return (
              <g key={i}>
                <rect
                  x={x}
                  y={chartBottom - h}
                  width={barW}
                  height={h}
                  rx="6"
                  fill={i % 2 === 0 ? 'var(--primary)' : 'var(--secondary)'}
                />
                <text x={cx} y={chartBottom - h - 5} textAnchor="middle" fontSize="12.5" fontWeight="700" fill="var(--text-main)">
                  {v}
                </text>
                {canSplitTwoLines ? (
                  <text
                    x={cx}
                    y={chartBottom + 16}
                    textAnchor="middle"
                    direction="rtl"
                    unicodeBidi="isolate"
                    fontSize="11"
                    fontWeight="600"
                    fill="var(--text-muted)"
                  >
                    <tspan x={cx} dy="0">
                      {renderRtlSvgContent(line1)}
                    </tspan>
                    <tspan x={cx} dy="13">
                      {renderRtlSvgContent(line2)}
                    </tspan>
                  </text>
                ) : (
                  <text
                    x={cx}
                    y={chartBottom + 17}
                    textAnchor="middle"
                    direction="rtl"
                    unicodeBidi="isolate"
                    fontSize={tilt ? '10.5' : '12'}
                    fontWeight="600"
                    fill="var(--text-muted)"
                    transform={tilt ? `rotate(-20, ${cx}, ${chartBottom + 17})` : undefined}
                  >
                    {renderRtlSvgContent(rawLabel)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    );
  }

  if (type === 'vertical-op') {
    const a = String(data.a);
    const b = String(data.b);
    const op = String(data.op);
    return (
      <div className="diagram-wrap" dir="ltr">
        <div className="vertical-op-box" aria-label={`${a} ${op} ${b}`}>
          <span className="vop-sign" aria-hidden="true" />
          <span className="vop-num">{a}</span>
          <span className="vop-sign">{op}</span>
          <span className="vop-num">{b}</span>
          <div className="vop-line" />
          <span className="vop-sign" aria-hidden="true" />
          <span className="vop-num vop-q">?</span>
        </div>
      </div>
    );
  }

  if (type === 'symmetry') {
    const shape = String(data.shape || 'square');
    const shouldHideAxis =
      hideAxis !== undefined
        ? hideAxis
        : data.hideAxis !== undefined
          ? Boolean(data.hideAxis)
          : data.showAxis !== true;

    const renderSymmetryShape = () => {
      switch (shape) {
        case 'square':
          return <rect x="40" y="25" width="100" height="100" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />;
        case 'rectangle':
          return <rect x="20" y="40" width="140" height="70" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />;
        case 'equilateral-triangle':
          return <polygon points="90,20 150,124 30,124" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'isosceles-triangle':
          return <polygon points="90,18 135,128 45,128" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'circle':
          return <circle cx="90" cy="75" r="52" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />;
        case 'rhombus':
        case 'diamond':
          return <polygon points="90,16 134,75 90,134 46,75" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'hexagon':
        case 'regular-hexagon':
          return <polygon points="90,20 138,48 138,102 90,130 42,102 42,48" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'pentagon':
        case 'regular-pentagon':
          return <polygon points="90,18 144,58 123,122 57,122 36,58" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'parallelogram':
          return <polygon points="50,36 156,36 130,114 24,114" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'trapezoid':
          return <polygon points="58,36 122,36 150,114 30,114" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} strokeLinejoin="round" />;
        case 'star':
          return (
            <polygon
              points="90,16 108,58 154,62 118,92 129,136 90,112 51,136 62,92 26,62 72,58"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={3}
              strokeLinejoin="round"
            />
          );
        case 'heart':
          return (
            <path
              d="M 90 128 C 40 94 26 60 44 40 C 58 24 80 30 90 48 C 100 30 122 24 136 40 C 154 60 140 94 90 128 Z"
              fill="var(--primary-soft)"
              stroke="var(--primary)"
              strokeWidth={3}
              strokeLinejoin="round"
            />
          );
        default:
          return <rect x="40" y="25" width="100" height="100" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />;
      }
    };

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 180 150"
          width="180"
          height="150"
          style={{ maxWidth: '100%', height: 'auto' }}
          role="img"
          aria-label="צורת סימטריה"
        >
          {renderSymmetryShape()}
          {!shouldHideAxis && (
            <line x1="90" y1="10" x2="90" y2="140" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="5,5" />
          )}
        </svg>
      </div>
    );
  }

  if (type === 'kinder-count') {
    const emoji = String(data.emoji || '🍎');
    const rightEmoji = String(data.rightEmoji || data.emoji2 || emoji);
    const leftCount = Number(data.leftCount || 0);
    const rightCount = Number(data.rightCount || 0);
    const op = String(data.op || '');
    const crossedOut = Number(data.crossedOut || 0);
    const isTenFrame = (count: number) => count >= 6 && count <= 10;

    return (
      <div className="diagram-wrap kinder-math-visual" dir="rtl">
        {op === '+' ? (
          <div className="kinder-math-groups" dir="ltr">
            <div className={`kinder-group-box ${isTenFrame(leftCount) ? 'ten-frame' : ''}`}>
              {Array.from({ length: leftCount }).map((_, i) => (
                <span key={`l-${i}`} className="kinder-item-emoji">
                  {emoji}
                </span>
              ))}
            </div>
            <span className="kinder-op-sign">+</span>
            <div className={`kinder-group-box ${isTenFrame(rightCount) ? 'ten-frame' : ''}`}>
              {Array.from({ length: rightCount }).map((_, i) => (
                <span key={`r-${i}`} className="kinder-item-emoji">
                  {rightEmoji}
                </span>
              ))}
            </div>
          </div>
        ) : op === 'compare' ? (
          <div className="kinder-math-groups kinder-compare-groups" dir="ltr">
            <div className={`kinder-group-box ${isTenFrame(leftCount) ? 'ten-frame' : ''}`}>
              {Array.from({ length: leftCount }).map((_, i) => (
                <span key={`cl-${i}`} className="kinder-item-emoji">
                  {emoji}
                </span>
              ))}
            </div>
            <span className="kinder-compare-badge" aria-hidden="true">
              ⚖️
            </span>
            <div className={`kinder-group-box ${isTenFrame(rightCount) ? 'ten-frame' : ''}`}>
              {Array.from({ length: rightCount }).map((_, i) => (
                <span key={`cr-${i}`} className="kinder-item-emoji">
                  {rightEmoji}
                </span>
              ))}
            </div>
          </div>
        ) : op === '-' ? (
          <div className={`kinder-group-box single ${isTenFrame(leftCount) ? 'ten-frame' : ''}`}>
            {Array.from({ length: leftCount }).map((_, i) => {
              const isCrossed = i >= leftCount - crossedOut;
              return (
                <span key={`s-${i}`} className={`kinder-item-emoji ${isCrossed ? 'crossed' : ''}`}>
                  <span className="kinder-emoji-glyph">{emoji}</span>
                  {isCrossed && (
                    <svg
                      className="kinder-cross-overlay"
                      viewBox="0 0 36 36"
                      aria-hidden="true"
                    >
                      <line x1="6" y1="6" x2="30" y2="30" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
                      <line x1="30" y1="6" x2="6" y2="30" stroke="#dc2626" strokeWidth="4.5" strokeLinecap="round" />
                    </svg>
                  )}
                </span>
              );
            })}
          </div>
        ) : (
          <div className={`kinder-group-box single ${isTenFrame(leftCount) ? 'ten-frame' : ''}`}>
            {Array.from({ length: leftCount }).map((_, i) => (
              <span key={`c-${i}`} className="kinder-item-emoji">
                {emoji}
              </span>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (type === 'kinder-shapes') {
    const shape = String(data.shape || 'circle');
    const color = String(data.color || '#E8735A');
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 180 150" width="180" height="150" role="img" aria-label="צורה הנדסית">
          {shape === 'circle' && <circle cx="90" cy="75" r="52" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} />}
          {shape === 'triangle' && (
            <polygon points="90,20 148,128 32,128" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} strokeLinejoin="round" />
          )}
          {shape === 'square' && (
            <rect x="42" y="27" width="96" height="96" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} />
          )}
          {shape === 'rectangle' && (
            <rect x="20" y="42" width="140" height="68" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} />
          )}
          {shape === 'star' && (
            <polygon
              points="90,16 108,58 154,62 118,92 129,136 90,112 51,136 62,92 26,62 72,58"
              fill={color}
              fillOpacity={0.9}
              stroke="#2C3E50"
              strokeWidth={3}
              strokeLinejoin="round"
            />
          )}
          {shape === 'diamond' && (
            <polygon points="90,14 132,75 90,136 48,75" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} strokeLinejoin="round" />
          )}
        </svg>
      </div>
    );
  }

  return null;
};
