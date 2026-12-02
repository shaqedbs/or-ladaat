import React from 'react';

interface BidiMathTextProps {
  text: string;
  className?: string;
  /** When true, splits "Hebrew label: math equation" onto two separate clean lines (RTL label + LTR math box) */
  separateEquations?: boolean;
}

/**
 * Regex detecting an isolated mathematical expression or equation:
 * - Equations/expressions with operators (+, -, ×, ÷, *, /, =, <, >, ≤, ≥, ≈, ?)
 * - Fractions like 3/4, powers like 2³, degrees like 90°, percentages like 25%, negative numbers like -5
 */
const MATH_EXPR_RE =
  /(\(?-?\d[\d,.]*\)?(?:\s*(?:[+\-×÷*/=<>≤≥≈]|\^|²|³|°|%)\s*\(?-?[a-zA-Z0-9?][\d,.a-zA-Z°%²³]*\)?)+|-?\d+\/\d+|\b\d+(?:\.\d+)?[°%]|\b[a-zA-Z]\s*=\s*-?\d[\d,.]*(?:\s*[+\-×÷*/]\s*\d[\d,.]*)*|\b\d+[a-zA-Z]\s*[+-]\s*\d+\s*=\s*\d+|\b-\d+(?:\.\d+)?\b)/g;

const PURE_EQUATION_RE =
  /^[\s()[\]0-9a-zA-Z.,+\-×÷*/=<>≤≥≈?°%²³π✓₪]+$/;

function hasHebrew(s: string): boolean {
  return /[\u0590-\u05FF]/.test(s);
}

function hasMathOperators(s: string): boolean {
  return /[+\-×÷=<>≤≥≈/]/.test(s) && /\d/.test(s);
}

/** Render inline mixed Hebrew + LTR-isolated math spans without BiDi reversal */
function renderInlineBidi(segment: string): React.ReactNode {
  if (!segment) return null;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(MATH_EXPR_RE.source, 'g');

  while ((match = re.exec(segment)) !== null) {
    const start = match.index;
    const raw = match[0];
    if (start > lastIndex) {
      parts.push(segment.slice(lastIndex, start));
    }
    parts.push(
      <span key={`${start}-${raw}`} className="math-ltr-inline" dir="ltr">
        {raw}
      </span>
    );
    lastIndex = start + raw.length;
  }

  if (lastIndex < segment.length) {
    parts.push(segment.slice(lastIndex));
  }
  return parts.length > 0 ? parts : segment;
}

/**
 * Guarantees crystal-clear Bidirectional rendering for Hebrew (RTL) + Math (LTR):
 * - Hebrew explanations stay cleanly aligned right-to-left.
 * - Math equations (e.g. `640 - 200 = 440`, `(8 × 6) ÷ 2 = 24`, `3/4 + 1/4 = 1`) are ALWAYS
 *   rendered left-to-right (`dir="ltr"`, `unicode-bidi: isolate`) — and when paired with a
 *   Hebrew label (`בדיקה בחיבור: 344 + 296 = 640`), cleanly separated onto a dedicated LTR line!
 */
export const BidiMathText: React.FC<BidiMathTextProps> = ({
  text,
  className = '',
  separateEquations = true,
}) => {
  if (!text) return null;

  const trimmed = text.trim();

  // Case 1: Pure math equation line (zero Hebrew letters) -> full clean LTR math block
  if (separateEquations && !hasHebrew(trimmed) && hasMathOperators(trimmed)) {
    return (
      <span className={`bidi-math-block ${className}`} dir="ltr">
        {trimmed}
      </span>
    );
  }

  // Case 2: "Hebrew prefix: equation [optional short unit]" -> separate lines (RTL label + LTR equation)
  if (separateEquations && hasHebrew(trimmed)) {
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 1 && colonIdx < trimmed.length - 3) {
      const label = trimmed.slice(0, colonIdx + 1).trim();
      const rest = trimmed.slice(colonIdx + 1).trim();
      // Extract trailing Hebrew unit if present (e.g., `ס"מ`, `מ"ר`, `שקלים`, `תלמידים`)
      const unitMatch = rest.match(/^([()[\]0-9a-zA-Z.,\s+\-×÷*/=<>≤≥≈?°%²³π✓]+?)(?:\s+([\u0590-\u05FF"״׳'().\s]+))?$/);
      if (unitMatch && hasMathOperators(unitMatch[1]) && PURE_EQUATION_RE.test(unitMatch[1].trim())) {
        const eq = unitMatch[1].trim();
        const trailingHe = unitMatch[2]?.trim();
        return (
          <span className={`bidi-math-split ${className}`}>
            <span className="bidi-he-line" dir="rtl">
              {renderInlineBidi(label)}
            </span>
            <span className="bidi-eq-row">
              <span className="bidi-math-pill" dir="ltr">
                {eq}
              </span>
              {trailingHe && (
                <span className="bidi-unit-tail" dir="rtl">
                  {trailingHe}
                </span>
              )}
            </span>
          </span>
        );
      }
    }

    // Case 3: Starts directly with a full equation followed by Hebrew unit (e.g. `180° - 65° = 115°.`)
    const leadingEq = trimmed.match(/^([()[\]0-9a-zA-Z.,\s+\-×÷*/=<>≤≥≈?°%²³π]+)(?:\s+([\u0590-\u05FF"״׳'.,!\s]+))?$/);
    if (leadingEq && hasMathOperators(leadingEq[1]) && leadingEq[1].includes('=')) {
      const eq = leadingEq[1].trim();
      const tail = leadingEq[2]?.trim();
      return (
        <span className={`bidi-math-split ${className}`}>
          <span className="bidi-eq-row">
            <span className="bidi-math-pill" dir="ltr">
              {eq}
            </span>
            {tail && (
              <span className="bidi-unit-tail" dir="rtl">
                {tail}
              </span>
            )}
          </span>
        </span>
      );
    }
  }

  // Default: RTL Hebrew prose with every inline math expression cleanly LTR-isolated
  return (
    <span className={`bidi-mixed-inline ${className}`} dir="rtl">
      {renderInlineBidi(trimmed)}
    </span>
  );
};
