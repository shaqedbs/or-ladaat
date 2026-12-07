import React from 'react';

interface BidiMathTextProps {
  text: string;
  className?: string;
  /** When true, splits "Hebrew label: math equation" onto two separate clean lines (RTL label + LTR math box) */
  separateEquations?: boolean;
}

/**
 * Regex detecting an isolated mathematical expression or equation:
 * - Equations/expressions with operators (+, -, ×, ÷, *, /, :, =, <, >, ≤, ≥, ≈, ?)
 * - Square roots (`√49`, `√49 = 7`), powers (`2³`), degrees (`90°`), percentages (`25%`)
 * - Mixed numbers (`2 1/4`), fractions (`3/4`, `x/3`), ratios (`2:3`), coordinates `(-2, 5)`, negative numbers (`-5`)
 * - Explicitly avoids consuming Hebrew prefix hyphens (`ב-3/4`, `ל-1/2`, `ב-7×8`) as minus signs!
 */
const MATH_EXPR_RE =
  /((?:√?\(?-?(?<![\u0590-\u05FF]-)\d+\s+\d+\/\d+|\(?√?(?<![\u0590-\u05FF])-\d[\d,.]*\)?|\(?√?\d[\d,.]*\)?[²³⁴⁵°%]?)(?:\s*(?:[+\-×÷*/=<>≤≥≈:]|\^)\s*(?:√?\d+\s+\d+\/\d+|\(?√?-?[a-zA-Z0-9?][\d,.a-zA-Z°%²³⁴⁵]*\)?(?:\/[a-zA-Z0-9]+)?))+|√\d[\d,.]*|(?<![\u0590-\u05FF])-\d+\s+\d+\/\d+(?!\/\d)|\b\d+\s+\d+\/\d+(?!\/\d)|(?<![\u0590-\u05FF])-\d+\/\d+(?!\/\d)|\b\d+\/\d+(?!\/\d)|\b\d+[a-zA-Z]\/\d+(?!\/\d)|\b[a-zA-Z]\/\d+(?!\/\d)|\b\d+(?:\.\d+)?[°%²³⁴⁵]|\b[a-zA-Z]\s*=\s*-?\d[\d,.]*(?:\s*[+\-×÷*/:]\s*\d[\d,.]*)*|\b\d*[a-zA-Z]\s*[+-]\s*\d+\s*=\s*-?\d+|\(-?\d+,\s*-?\d+\)|(?<![\u0590-\u05FF\w])-\d+(?:\.\d+)?(?![\w]))/g;

const PURE_EQUATION_RE =
  /^[\s()[\]0-9a-zA-Z.,+\-×÷*/:=<>≤≥≈?°%²³⁴⁵π√✓₪]+$/;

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
  return /[+\-×÷=<>≤≥≈/√²³⁴⁵°%]/.test(s) && /\d/.test(s);
}

function isPureMathExpression(s: string): boolean {
  if (!PURE_EQUATION_RE.test(s)) return false;
  // Reject English prose sentences with digits like "The 10-year-old boy ran fast." (multiple 2+ letter English words)
  const words = s.match(/[a-zA-Z]{2,}/g) || [];
  if (words.length >= 2) return false;
  return hasMathOperators(s) || /\d\s*:\s*\d/.test(s);
}

function isLikelyDateFraction(num: string, den: string): boolean {
  if (/^\d{4}$/.test(den)) return true; // e.g., 05/2026
  if (/^\d{4}$/.test(num)) return true;
  if (/^0\d+/.test(den) || /^0\d+/.test(num)) return true; // e.g., 15/05 or 03/09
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
    let raw = match[0];
    // Keep trailing sentence punctuation (e.g. `.` or `,`) outside the LTR math span
    let trailingPunct = '';
    const punctMatch = raw.match(/([.,;!?:]+)$/);
    if (punctMatch && !raw.endsWith('?')) {
      trailingPunct = punctMatch[1];
      raw = raw.slice(0, -trailingPunct.length);
    }
    if (!raw) continue;
    if (start > lastIndex) {
      parts.push(segment.slice(lastIndex, start));
    }
    parts.push(
      <span key={`${start}-${raw}`} className="math-ltr-inline" dir="ltr">
        {renderMathWithStackedFractions(raw)}
      </span>
    );
    if (trailingPunct) {
      parts.push(trailingPunct);
    }
    lastIndex = start + match[0].length;
  }

  if (lastIndex < segment.length) {
    parts.push(segment.slice(lastIndex));
  }
  return parts.length > 0 ? parts : segment;
}

/** Finds a Hebrew label colon `:` that is NOT an arithmetic division/ratio colon between digits (e.g. `54 : 9 = 6`). */
function findLabelColonIndex(text: string): number {
  for (let i = 1; i < text.length - 3; i++) {
    if (text[i] !== ':') continue;
    const before = text.slice(0, i).trimEnd();
    const after = text.slice(i + 1).trimStart();
    if (/\d$/.test(before) && /^\d/.test(after)) {
      continue;
    }
    return i;
  }
  return -1;
}

/**
 * Guarantees crystal-clear Bidirectional rendering for Hebrew (RTL) + Math (LTR)
 * WITH true textbook vertical stacked fractions (numerator / horizontal bar / denominator):
 * - Hebrew explanations stay cleanly aligned right-to-left.
 * - Pure English prose sentences stay cleanly aligned left-to-right (`dir="ltr"`).
 * - Math equations (e.g. `640 - 200 = 440`, `(8 × 6) ÷ 2 = 24`, `3/4 + 1/4 = 1`, `√49 = 7`, `2:3`) are ALWAYS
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
  if (!hasHebrew(trimmed)) {
    if (isPureMathExpression(trimmed)) {
      if (separateEquations) {
        return (
          <span className={`bidi-math-block ${className}`} dir="ltr">
            {renderMathWithStackedFractions(trimmed)}
          </span>
        );
      }
      return (
        <span className={`math-ltr-inline ${className}`} dir="ltr">
          {renderMathWithStackedFractions(trimmed)}
        </span>
      );
    }
    // Pure non-Hebrew text (e.g., English explanation sentences like "Does he play football?") -> clean LTR!
    return (
      <span className={`bidi-mixed-inline ${className}`} dir="ltr">
        {renderInlineBidi(trimmed)}
      </span>
    );
  }

  // Case 2: "Hebrew prefix: equation [optional short unit]" -> separate lines (RTL label + LTR equation)
  if (separateEquations && hasHebrew(trimmed)) {
    const colonIdx = findLabelColonIndex(trimmed);
    if (colonIdx > 1 && colonIdx < trimmed.length - 3) {
      const label = trimmed.slice(0, colonIdx + 1).trim();
      const rest = trimmed.slice(colonIdx + 1).trim();
      const unitMatch = rest.match(
        /^([()[\]0-9a-zA-Z.,\s+\-×÷*/:=<>≤≥≈?°%²³⁴⁵π√✓]+?)(?:\s+([\u0590-\u05FF"״׳'().\s]+))?$/
      );
      if (unitMatch && isPureMathExpression(unitMatch[1].trim())) {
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
      /^([()[\]0-9a-zA-Z.,\s+\-×÷*/:=<>≤≥≈?°%²³⁴⁵π√]+)(?:\s+([\u0590-\u05FF"״׳'.,!\s]+))?$/
    );
    if (leadingEq && isPureMathExpression(leadingEq[1].trim()) && leadingEq[1].includes('=')) {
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
