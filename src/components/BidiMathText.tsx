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
 * - Mixed numbers like `2 1/4` and fractions like `3/4`, `x/3`
 * - Powers like `2³`, degrees like `90°`, percentages like `25%`, negative numbers like `-5`
 */
const MATH_EXPR_RE =
  /((?:-?\d+\s+\d+\/\d+|\(?-?\d[\d,.]*\)?)(?:\s*(?:[+\-×÷*/=<>≤≥≈]|\^|²|³|°|%)\s*(?:-?\d+\s+\d+\/\d+|\(?-?[a-zA-Z0-9?][\d,.a-zA-Z°%²³]*\)?(?:\/[a-zA-Z0-9]+)?))+|-?\d+\s+\d+\/\d+(?!\/\d)|-?\d+\/\d+(?!\/\d)|\b\d+[a-zA-Z]\/\d+(?!\/\d)|\b[a-zA-Z]\/\d+(?!\/\d)|\b\d+(?:\.\d+)?[°%]|\b[a-zA-Z]\s*=\s*-?\d[\d,.]*(?:\s*[+\-×÷*/]\s*\d[\d,.]*)*|\b\d*[a-zA-Z]\s*[+-]\s*\d+\s*=\s*-?\d+|\(-?\d+,\s*-?\d+\)|\b-\d+(?:\.\d+)?\b)/g;

const PURE_EQUATION_RE =
  /^[\s()[\]0-9a-zA-Z.,+\-×÷*/=<>≤≥≈?°%²³π✓₪]+$/;

/**
 * Matches mixed numbers (`2 1/4`) or simple fractions (`3/4`, `12/5`, `x/3`)
 * while explicitly excluding calendar dates with two slashes (`15/05/2026`).
 */
const FRACTION_RE =
  /(^|[^\d/])(?:(-?\d+)\s+(\d+)\/(\d+)(?![\d/])|(-?[a-zA-Z0-9]+)\/([a-zA-Z0-9]+)(?![\d/]))/g;

function hasHebrew(s: string): boolean {
  return /[\u0590-\u05FF]/.test(s);
}

function hasMathOperators(s: string): boolean {
  return /[+\-×÷=<>≤≥≈/]/.test(s) && /\d/.test(s);
}

function isLikelyDateFraction(num: string, den: string): boolean {
  if (/^\d{4}$/.test(den)) return true; // e.g., 05/2026
  if (/^\d{4}$/.test(num)) return true;
  return false;
}

/**
 * Renders any mathematical segment with true school-textbook vertical stacked fractions:
 * numerator on top, crisp spacing + horizontal fraction bar, denominator underneath!
 */
function renderMathWithStackedFractions(segment: string): React.ReactNode {
  if (!segment || !segment.includes('/')) return segment;
  // Skip strings that look like full calendar dates DD/MM/YYYY
  if (/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/.test(segment)) return segment;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(FRACTION_RE.source, 'g');
  let keyIdx = 0;

  while ((match = re.exec(segment)) !== null) {
    const prefix = match[1] || '';
    const start = match.index + prefix.length;
    const mixedWhole = match[2];
    const mixedNum = match[3];
    const mixedDen = match[4];
    const simpleNum = match[5];
    const simpleDen = match[6];

    const num = mixedNum || simpleNum || '';
    const den = mixedDen || simpleDen || '';

    // Never stack non-math English alternatives like "is/are" or "am/is" or "he/she"
    const hasDigit = /\d/.test(num) || /\d/.test(den);
    if (!hasDigit || isLikelyDateFraction(num, den)) {
      continue;
    }

    if (start > lastIndex) {
      nodes.push(segment.slice(lastIndex, start));
    }

    if (mixedWhole) {
      nodes.push(
        <span key={`mf-${keyIdx++}`} className="math-mixed-frac" dir="ltr">
          <span className="math-mixed-whole">{mixedWhole}</span>
          <span className="math-frac" aria-label={`${mixedNum} חלקי ${mixedDen}`}>
            <span className="math-frac-num">{mixedNum}</span>
            <span className="math-frac-bar" aria-hidden="true" />
            <span className="math-frac-den">{mixedDen}</span>
          </span>
        </span>
      );
    } else {
      nodes.push(
        <span key={`f-${keyIdx++}`} className="math-frac" dir="ltr" aria-label={`${num} חלקי ${den}`}>
          <span className="math-frac-num">{num}</span>
          <span className="math-frac-bar" aria-hidden="true" />
          <span className="math-frac-den">{den}</span>
        </span>
      );
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex === 0) return segment;
  if (lastIndex < segment.length) {
    nodes.push(segment.slice(lastIndex));
  }
  return nodes;
}

/** Render inline mixed Hebrew + LTR-isolated math spans (with textbook stacked fractions!) */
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
        {renderMathWithStackedFractions(raw)}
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
 * Guarantees crystal-clear Bidirectional rendering for Hebrew (RTL) + Math (LTR)
 * WITH true textbook vertical stacked fractions (numerator / horizontal bar / denominator):
 * - Hebrew explanations stay cleanly aligned right-to-left.
 * - Math equations (e.g. `640 - 200 = 440`, `(8 × 6) ÷ 2 = 24`, `3/4 + 1/4 = 1`) are ALWAYS
 *   rendered left-to-right (`dir="ltr"`, `unicode-bidi: isolate`), with vertical stacked fractions!
 */
export const BidiMathText: React.FC<BidiMathTextProps> = ({
  text,
  className = '',
  separateEquations = true,
}) => {
  if (!text) return null;

  const trimmed = text.trim();

  // Case 1: Pure math equation or fraction line (zero Hebrew letters) -> full clean LTR math block
  if (separateEquations && !hasHebrew(trimmed) && hasMathOperators(trimmed)) {
    return (
      <span className={`bidi-math-block ${className}`} dir="ltr">
        {renderMathWithStackedFractions(trimmed)}
      </span>
    );
  }

  // Case 1b: Pure standalone math expression even when inline (e.g. multiple-choice option "3/4" or "2 1/5")
  if (!hasHebrew(trimmed) && hasMathOperators(trimmed)) {
    return (
      <span className={`math-ltr-inline ${className}`} dir="ltr">
        {renderMathWithStackedFractions(trimmed)}
      </span>
    );
  }

  // Case 2: "Hebrew prefix: equation [optional short unit]" -> separate lines (RTL label + LTR equation)
  if (separateEquations && hasHebrew(trimmed)) {
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx > 1 && colonIdx < trimmed.length - 3) {
      const label = trimmed.slice(0, colonIdx + 1).trim();
      const rest = trimmed.slice(colonIdx + 1).trim();
      const unitMatch = rest.match(
        /^([()[\]0-9a-zA-Z.,\s+\-×÷*/=<>≤≥≈?°%²³π✓]+?)(?:\s+([\u0590-\u05FF"״׳'().\s]+))?$/
      );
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
                {renderMathWithStackedFractions(eq)}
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
    const leadingEq = trimmed.match(
      /^([()[\]0-9a-zA-Z.,\s+\-×÷*/=<>≤≥≈?°%²³π]+)(?:\s+([\u0590-\u05FF"״׳'.,!\s]+))?$/
    );
    if (leadingEq && hasMathOperators(leadingEq[1]) && leadingEq[1].includes('=')) {
      const eq = leadingEq[1].trim();
      const tail = leadingEq[2]?.trim();
      return (
        <span className={`bidi-math-split ${className}`}>
          <span className="bidi-eq-row">
            <span className="bidi-math-pill" dir="ltr">
              {renderMathWithStackedFractions(eq)}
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

  // Default: RTL Hebrew prose with every inline math expression cleanly LTR-isolated & fractions stacked!
  return (
    <span className={`bidi-mixed-inline ${className}`} dir="rtl">
      {renderInlineBidi(trimmed)}
    </span>
  );
};
