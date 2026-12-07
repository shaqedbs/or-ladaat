import React from 'react';
import type { DiagramSpec } from '../types';

interface Props {
  diagram: DiagramSpec;
}

export const MathDiagram: React.FC<Props> = ({ diagram }) => {
  const { type, data } = diagram;

  if (type === 'fraction-pie') {
    const num = Math.max(0, Number(data.num ?? 1));
    const den = Math.max(1, Number(data.den ?? 4));
    const r = 68;
    const cx = 90;
    const cy = 85;
    const slices = [];
    if (den === 1) {
      slices.push(
        <circle
          key="whole"
          cx={cx}
          cy={cy}
          r={r}
          fill={num > 0 ? 'var(--primary)' : 'var(--surface-soft)'}
          fillOpacity={num > 0 ? 0.85 : 1}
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
            key={i}
            d={d}
            fill={i < num ? 'var(--primary)' : 'var(--surface-soft)'}
            fillOpacity={i < num ? 0.85 : 1}
            stroke="var(--surface)"
            strokeWidth={2.5}
          />
        );
      }
    }
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 180 170" width="180" height="170" role="img" aria-label={`שבר ${num} מתוך ${den}`}>
          {slices}
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--primary)" strokeWidth={2.2} />
        </svg>
      </div>
    );
  }

  if (type === 'fraction-bar') {
    const left = data.left as { num: number; den: number };
    const right = data.right as { num: number; den: number };
    const renderBar = (f: { num: number; den: number }, y: number, color: string) => {
      const safeDen = Math.max(1, Number(f?.den ?? 1));
      const safeNum = Math.max(0, Number(f?.num ?? 0));
      const totalW = 240;
      const cellW = totalW / safeDen;
      return (
        <g>
          {Array.from({ length: safeDen }).map((_, i) => (
            <rect
              key={i}
              x={20 + i * cellW}
              y={y}
              width={cellW}
              height={32}
              rx={3}
              fill={i < safeNum ? color : 'var(--surface-soft)'}
              fillOpacity={i < safeNum ? 0.86 : 1}
              stroke="var(--surface)"
              strokeWidth={2}
            />
          ))}
          <rect x={20} y={y} width={totalW} height={32} rx={4} fill="none" stroke={color} strokeWidth={1.8} />
          <text x={272} y={y + 21} fontSize="15" fontWeight="700" fill="var(--text-main)">
            {safeNum}/{safeDen}
          </text>
        </g>
      );
    };
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 320 112" width="320" height="112" role="img" aria-label="השוואת שברים">
          {renderBar(left, 16, 'var(--primary)')}
          {renderBar(right, 64, 'var(--accent)')}
        </svg>
      </div>
    );
  }

  if (type === 'angle-protractor') {
    const deg = Number(data.degrees || 60);
    const showSupplement = Boolean(data.showSupplement);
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

    // Position degree labels along angle bisectors so the ray NEVER intersects text!
    const midRad = ((Math.max(18, Math.min(162, deg)) / 2) * Math.PI) / 180;
    const labelR = deg < 35 ? arcR + 28 : arcR + 20;
    const degLx = cx + labelR * Math.cos(-midRad);
    const degLy = cy + labelR * Math.sin(-midRad) + 4;
    const supMidRad = (((180 + Math.max(18, Math.min(162, deg))) / 2) * Math.PI) / 180;
    const supR = deg > 145 ? arcR + 28 : arcR + 22;
    const supLx = cx + supR * Math.cos(-supMidRad);
    const supLy = cy + supR * Math.sin(-supMidRad) + 4;

    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 300 170" width="300" height="170" role="img" aria-label={`זווית ${deg} מעלות`}>
          {/* Protractor semi-circle */}
          <path
            d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z`}
            fill="var(--surface-soft)"
            stroke="var(--border-soft)"
            strokeWidth={1.6}
          />
          {/* Tick marks every 30 deg */}
          {[0, 30, 60, 90, 120, 150, 180].map((t) => {
            const tr = (t * Math.PI) / 180;
            const x1 = cx + (r - 10) * Math.cos(-tr);
            const y1 = cy + (r - 10) * Math.sin(-tr);
            const x2 = cx + r * Math.cos(-tr);
            const y2 = cy + r * Math.sin(-tr);
            const lx = cx + (r + 14) * Math.cos(-tr);
            const ly = cy + (r + 14) * Math.sin(-tr) + 4;
            return (
              <g key={t}>
                <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--text-muted)" strokeWidth={1.4} />
                <text x={lx} y={ly} fontSize="10" textAnchor="middle" fill="var(--text-muted)">
                  {t}°
                </text>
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
          <text x={degLx} y={degLy} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--accent)">
            {deg}°
          </text>
          {showSupplement && (
            <text x={supLx} y={supLy} textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--primary)">
              ?°
            </text>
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
    // Keep rectangle + top label + right label comfortably inside 280x185 even for 15x15 grids!
    const cell = Math.max(6, Math.min(26, Math.floor(175 / w), Math.floor(125 / h)));
    const rw = w * cell;
    const rh = h * cell;
    const ox = Math.max(14, Math.floor((222 - rw) / 2));
    const oy = Math.max(30, Math.floor((185 - rh) / 2) + 8);
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 280 185" width="280" height="185" role="img" aria-label={hideHeight ? `מלבן ברוחב ${w}` : `מלבן ${w} על ${h}`}>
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
              y={oy + rh / 2 + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="800"
              fill="var(--primary)"
            >
              {areaLabel}
            </text>
          )}
          <text x={ox + rw / 2} y={oy - 9} textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--text-main)">
            {w} {unit}
          </text>
          <text
            x={ox + rw + 10}
            y={oy + rh / 2 + 5}
            fontSize="14"
            fontWeight="700"
            fill={hideHeight ? 'var(--accent)' : 'var(--text-main)'}
          >
            {hideHeight ? `? ${unit}` : `${h} ${unit}`}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'triangle') {
    const mode = String(data.mode || 'angles');
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 260 165" width="260" height="165" role="img" aria-label="משולש">
          <polygon
            points={mode === 'isosceles' ? '45,136 215,136 130,24' : '35,138 225,138 145,28'}
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth={2.8}
            strokeLinejoin="round"
          />
          {mode === 'angles' ? (
            <>
              <text x="58" y="128" fontSize="13" fontWeight="700" fill="var(--primary)">
                {String(data.a)}°
              </text>
              <text x="180" y="128" fontSize="13" fontWeight="700" fill="var(--primary)">
                {String(data.b)}°
              </text>
              <text x="138" y="56" fontSize="15" fontWeight="800" fill="var(--accent)">
                ?°
              </text>
            </>
          ) : mode === 'isosceles' ? (
            <>
              {/* Tick marks showing two equal legs */}
              <line x1="80" y1="76" x2="92" y2="84" stroke="var(--accent)" strokeWidth={2.4} />
              <line x1="180" y1="76" x2="168" y2="84" stroke="var(--accent)" strokeWidth={2.4} />
              <text x="58" y="76" textAnchor="end" fontSize="13" fontWeight="700" fill="var(--accent)">
                {String(data.leg)} ס״מ
              </text>
              <text x="202" y="76" textAnchor="start" fontSize="13" fontWeight="700" fill="var(--accent)">
                {String(data.leg)} ס״מ
              </text>
              <text x="130" y="156" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--text-main)">
                בסיס: {String(data.base)} ס״מ
              </text>
            </>
          ) : (
            <>
              <line x1="145" y1="28" x2="145" y2="138" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="5,4" />
              <rect x="145" y="126" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.6} />
              <text x="155" y="88" fontSize="13" fontWeight="700" fill="var(--accent)">
                גובה {String(data.height)}
              </text>
              <text x="130" y="156" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--text-main)">
                בסיס: {String(data.base)} ס״מ
              </text>
            </>
          )}
        </svg>
      </div>
    );
  }

  if (type === 'quadrilateral') {
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 280 155" width="280" height="155" role="img" aria-label="מקבילית">
          <polygon
            points="65,30 235,30 195,125 25,125"
            fill="var(--primary-soft)"
            stroke="var(--primary)"
            strokeWidth={2.6}
          />
          <line x1="65" y1="30" x2="65" y2="125" stroke="var(--accent)" strokeWidth={2.2} strokeDasharray="5,4" />
          <rect x="65" y="113" width="12" height="12" fill="none" stroke="var(--accent)" strokeWidth={1.6} />
          <text x="74" y="82" fontSize="13" fontWeight="700" fill="var(--accent)">
            גובה {String(data.height)}
          </text>
          <text x="112" y="144" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--text-main)">
            בסיס {String(data.base)} ס״מ
          </text>
          <text x="224" y="84" fontSize="12" fontWeight="600" fill="var(--text-muted)">
            צלע {String(data.side)}
          </text>
        </svg>
      </div>
    );
  }

  if (type === 'circle') {
    const r = Number(data.radius || 5);
    const d = Number(data.diameter || r * 2);
    const showDiameter = Boolean(data.showDiameter);
    const shade = Boolean(data.shadeArea);
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg
          viewBox="0 0 200 170"
          width="200"
          height="170"
          role="img"
          aria-label={showDiameter ? `מעגל בקוטר ${d}` : `מעגל ברדיוס ${r}`}
        >
          <circle
            cx="100"
            cy="85"
            r="64"
            fill={shade ? 'var(--primary-soft)' : 'var(--surface-soft)'}
            stroke="var(--primary)"
            strokeWidth={3}
          />
          {showDiameter ? (
            <>
              <line x1="36" y1="85" x2="164" y2="85" stroke="var(--accent)" strokeWidth={2.8} />
              <circle cx="100" cy="85" r="4" fill="var(--primary)" />
              <text x="100" y="73" textAnchor="middle" fontSize="15" fontWeight="800" fill="var(--accent)">
                d = {d}
              </text>
            </>
          ) : (
            <>
              <line x1="100" y1="85" x2="164" y2="85" stroke="var(--accent)" strokeWidth={2.6} />
              <circle cx="100" cy="85" r="4" fill="var(--primary)" />
              <text x="132" y="76" textAnchor="middle" fontSize="14" fontWeight="700" fill="var(--accent)">
                r = {r}
              </text>
            </>
          )}
        </svg>
      </div>
    );
  }

  if (type === 'solid-prism') {
    const l = String(data.l);
    const w = String(data.w);
    const h = String(data.h);
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 296 170" width="296" height="170" role="img" aria-label="תיבה">
          {/* Top face */}
          <polygon points="36,52 156,52 196,24 76,24" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={2.2} />
          {/* Side face */}
          <polygon points="156,52 196,24 196,104 156,132" fill="var(--secondary-soft)" stroke="var(--primary)" strokeWidth={2.2} />
          {/* Front face */}
          <rect x="36" y="52" width="120" height="80" fill="var(--surface)" stroke="var(--primary)" strokeWidth={2.4} />
          <text x="96" y="152" textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text-main)">
            אורך {l}
          </text>
          <text x="206" y="68" textAnchor="start" fontSize="13" fontWeight="700" fill="var(--accent)">
            גובה {h}
          </text>
          <text x="190" y="138" textAnchor="start" fontSize="13" fontWeight="700" fill="var(--secondary)">
            רוחב {w}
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
    const ratio = (value - min) / (max - min || 1);
    const dotX = leftX + ratio * span;
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 320 82" width="320" height="82" role="img" aria-label="ציר מספרים">
          <line x1={leftX - 10} y1={44} x2={rightX + 10} y2={44} stroke="var(--text-main)" strokeWidth={2.4} />
          {Array.from({ length: steps + 1 }).map((_, i) => {
            const tx = leftX + (i / steps) * span;
            const major = i === 0 || i === steps || i === steps / 2;
            return (
              <line
                key={i}
                x1={tx}
                y1={major ? 34 : 38}
                x2={tx}
                y2={major ? 54 : 50}
                stroke="var(--text-muted)"
                strokeWidth={major ? 2.2 : 1.3}
              />
            );
          })}
          <text x={leftX} y={72} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text-main)">
            {min}
          </text>
          <text x={(leftX + rightX) / 2} y={72} textAnchor="middle" fontSize="12" fill="var(--text-muted)">
            {(min + max) / 2}
          </text>
          <text x={rightX} y={72} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text-main)">
            {max}
          </text>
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
    const maxVal = Math.max(...values, 10);
    const count = Math.max(1, values.length);
    const usableW = 224;
    const slotW = usableW / count;
    const barW = Math.min(34, Math.max(16, Math.floor(slotW * 0.62)));
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 280 165" width="280" height="165" role="img" aria-label="גרף עמודות">
          <line x1="24" y1="132" x2="260" y2="132" stroke="var(--text-muted)" strokeWidth={2} />
          {values.map((v, i) => {
            const h = Math.round((v / (maxVal + 2)) * 96);
            const cx = 30 + i * slotW + slotW / 2;
            const x = cx - barW / 2;
            return (
              <g key={i}>
                <rect x={x} y={132 - h} width={barW} height={h} rx="6" fill={i % 2 === 0 ? 'var(--primary)' : 'var(--secondary)'} />
                <text x={cx} y={126 - h} textAnchor="middle" fontSize="13" fontWeight="700" fill="var(--text-main)">
                  {v}
                </text>
                <text x={cx} y={150} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text-muted)">
                  {labels[i]}
                </text>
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
        <div className="vertical-op-box">
          <div className="vop-row">{a}</div>
          <div className="vop-row vop-op">
            <span>{op}</span>
            <span>{b}</span>
          </div>
          <div className="vop-line" />
          <div className="vop-row vop-q">?</div>
        </div>
      </div>
    );
  }

  if (type === 'symmetry') {
    const shape = String(data.shape || 'square');
    return (
      <div className="diagram-wrap" dir="ltr">
        <svg viewBox="0 0 180 150" width="180" height="150" role="img" aria-label="צורת סימטריה">
          {shape === 'square' && (
            <rect x="40" y="25" width="100" height="100" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />
          )}
          {shape === 'rectangle' && (
            <rect x="20" y="40" width="140" height="70" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />
          )}
          {shape === 'equilateral-triangle' && (
            <polygon points="90,20 150,124 30,124" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />
          )}
          {shape === 'isosceles-triangle' && (
            <polygon points="90,18 135,128 45,128" fill="var(--primary-soft)" stroke="var(--primary)" strokeWidth={3} />
          )}
          <line x1="90" y1="10" x2="90" y2="140" stroke="var(--accent)" strokeWidth={1.8} strokeDasharray="5,5" />
        </svg>
      </div>
    );
  }

  if (type === 'kinder-count') {
    const emoji = String(data.emoji || '🍎');
    const leftCount = Number(data.leftCount || 0);
    const rightCount = Number(data.rightCount || 0);
    const op = String(data.op || '');
    const crossedOut = Number(data.crossedOut || 0);
    return (
      <div className="diagram-wrap kinder-math-visual" dir="rtl">
        {op === '+' ? (
          <div className="kinder-math-groups">
            <div className="kinder-group-box">
              {Array.from({ length: leftCount }).map((_, i) => (
                <span key={`l-${i}`} className="kinder-item-emoji">
                  {emoji}
                </span>
              ))}
            </div>
            <span className="kinder-op-sign">+</span>
            <div className="kinder-group-box">
              {Array.from({ length: rightCount }).map((_, i) => (
                <span key={`r-${i}`} className="kinder-item-emoji">
                  {emoji}
                </span>
              ))}
            </div>
          </div>
        ) : op === '-' ? (
          <div className="kinder-group-box single">
            {Array.from({ length: leftCount }).map((_, i) => {
              const isCrossed = i >= leftCount - crossedOut;
              return (
                <span key={`s-${i}`} className={`kinder-item-emoji ${isCrossed ? 'crossed' : ''}`}>
                  {emoji}
                </span>
              );
            })}
          </div>
        ) : (
          <div className="kinder-group-box single">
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
            <rect x="42" y="27" width="96" height="96" rx="6" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} />
          )}
          {shape === 'rectangle' && (
            <rect x="20" y="42" width="140" height="68" rx="6" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} />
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
            <polygon points="90,18 144,75 90,132 36,75" fill={color} fillOpacity={0.85} stroke="#2C3E50" strokeWidth={3} strokeLinejoin="round" />
          )}
        </svg>
      </div>
    );
  }

  return null;
};
