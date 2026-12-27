import React from 'react';

interface BidiMathTextProps {
  text: string;
  className?: string;
  /** When true, splits "Hebrew label: math equation" onto two separate clean lines (RTL label + LTR math box) */
  separateEquations?: boolean;
}

/**
 * Regex building blocks for detecting isolated mathematical expressions/equations inside RTL Hebrew prose:
 * - Supports both ASCII hyphen-minus (`-`) and Unicode minus (`−`, U+2212) everywhere
 * - Handles negative units (`-5°C`), parenthesized fractions (`(3/4) × (2/1)`),
 *   parenthesized negatives (`(-4) × (-3) = 12`), and algebraic terms (`3x + 2x = 5x`, `4x + 5 = 17`)
 * - Explicitly avoids consuming Hebrew prefix hyphens (`ב-3/4`, `ל-1/2`, `ב-7×8`)
 * - Explicitly avoids consuming Hebrew label colons (`ב-3: x = 15 ÷ 3 = 5`, `שלב 1: 3 + 2 = 5`)
 */
const LEAD_SIGN = String.raw`(?:(?<![\u0590-\u05FF])-|\u2212)`;
const OPT_SIGN = String.raw`(?:(?<![\u0590-\u05FF])-|\u2212)?`;
const ANY_SIGN = String.raw`[-−]`;
const UNIT_SUFFIX = String.raw`(?:°[CF]?|[%²³⁴⁵])?`;
const FRAC_OR_TERM = String.raw`(?:\d+(?:[.,]\d+)?(?:\/[a-zA-Z0-9]+)?[a-zA-Z]?(?![a-zA-Z])|[a-zA-Z](?![a-zA-Z])(?:\/\d+)?|(?<!\S)\?)`;
const MIXED_NUM = String.raw`\d+\s+\d+\/\d+(?!\/\d)`;
const INNER_ATOM = String.raw`(?:√?${ANY_SIGN}?(?:${MIXED_NUM}|${FRAC_OR_TERM})${UNIT_SUFFIX})`;
const PAREN_FLAT = String.raw`\(\s*${INNER_ATOM}(?:\s*[+\-−×÷*/^]\s*${INNER_ATOM})*\s*\)`;
const PAREN_EXPR = String.raw`(?:\d+)?\(\s*(?:${PAREN_FLAT}|${INNER_ATOM})(?:\s*[+\-−×÷*/^]\s*(?:${PAREN_FLAT}|${INNER_ATOM}))*\s*\)${UNIT_SUFFIX}`;
const LEAD_OPERAND = String.raw`(?:${OPT_SIGN}${PAREN_EXPR}|${OPT_SIGN}√?${MIXED_NUM}|${OPT_SIGN}√?${FRAC_OR_TERM}${UNIT_SUFFIX})`;
const NEXT_OPERAND = String.raw`(?:${ANY_SIGN}?${PAREN_EXPR}|${ANY_SIGN}?√?${MIXED_NUM}|${ANY_SIGN}?√?${FRAC_OR_TERM}${UNIT_SUFFIX})`;
// Colon is a math operator ONLY for compact ratios (`2:3`) or spaced Israeli division (`54 : 9`),
// never for Hebrew prose labels like `ב-3: x = 15 ÷ 3 = 5` or `שלב 1: 3 + 2 = 5`.
const COMPOUND_OP = String.raw`(?:\s*[+\-−×÷*/=<>≤≥≈^]\s*|:(?=\d)|\s+:\s+(?=[(\d]))`;

const MATH_EXPR_RE = new RegExp(
  [
    // 1. Compound expressions / equations (with >= 1 operator)
    `${LEAD_OPERAND}(?:${COMPOUND_OP}${NEXT_OPERAND})+`,
    // 2. Coordinate pairs like `(-4, 2)` or `(3, -5)`
    String.raw`\(${ANY_SIGN}?\d+(?:\.\d+)?,\s*${ANY_SIGN}?\d+(?:\.\d+)?\)`,
    // 3. Parenthesized signed numbers or fractions like `(-8)` or `(3/4)`
    String.raw`\(\s*${ANY_SIGN}\d+(?:[.,]\d+)?(?:\/\d+)?\s*\)`,
    String.raw`\(\s*${ANY_SIGN}?\d+\/\d+(?!\/\d)\s*\)`,
    // 4. Square roots like `√49`
    String.raw`√\d[\d,.]*`,
    // 5. Standalone mixed numbers like `2 1/4` or `-2 1/4`
    `${OPT_SIGN}${MIXED_NUM}`,
    // 6. Standalone simple fractions like `3/4`, `-3/4`, `3x/4`, `x/3`
    String.raw`${OPT_SIGN}(?:\d+[a-zA-Z]?|[a-zA-Z](?![a-zA-Z]))\/\d+(?!\/\d)`,
    // 7. Standalone signed numbers (with optional units like `-5°C`, `−12`, `-3.5%`)
    String.raw`${LEAD_SIGN}\d+(?:[.,]\d+)?(?:°[CF]?|[%²³⁴⁵])?(?![\w])`,
    // 8. Standalone unsigned numbers with math units (`90°`, `25%`, `2³`, `36°C`)
    String.raw`\b\d+(?:[.,]\d+)?(?:°[CF]?|[%²³⁴⁵])`,
    // 9. Standalone algebraic term with coefficient (`3x`, `12y`)
    String.raw`\b\d+[a-zA-Z](?![a-zA-Z])`,
  ].join('|'),
  'g'
);

const PURE_EQUATION_RE =
  /^[\s()[\]0-9a-zA-Z.,+\-−×÷*/:=<>≤≥≈?°%²³⁴⁵π√✓₪]+$/;

/**
 * Matches mixed numbers (`2 1/4`) or simple fractions (`3/4`, `12/5`, `x/3`)
 * while explicitly excluding calendar dates with two slashes (`15/05/2026`).
 */
const FRACTION_RE =
  /(^|[^\d/])(?:([-−]?\d+)\s+(\d+)\/(\d+)(?![\d/])|([-−]?[a-zA-Z0-9]+)\/([a-zA-Z0-9]+)(?![\d/]))/g;

function hasHebrew(s: string): boolean {
  return /[\u0590-\u05FF]/.test(s);
}

function hasMathOperators(s: string): boolean {
  return /[+\-−×÷=<>≤≥≈/√²³⁴⁵°%]/.test(s) && /\d/.test(s);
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

/**
 * Finds a Hebrew label colon `:` that is NOT an arithmetic division/ratio colon between digits
 * (e.g. skips `2:3` and `54 : 9 = 6`, while detecting label colons like `ב-3: x = 15 ÷ 3 = 5` and `שלב 1: 3 + 2 = 5`).
 */
function findLabelColonIndex(text: string): number {
  for (let i = 1; i < text.length - 3; i++) {
    if (text[i] !== ':') continue;
    const prevChar = text[i - 1];
    const nextChar = text[i + 1];
    // Compact ratio `2:3`
    if (/\d/.test(prevChar) && /\d/.test(nextChar)) {
      continue;
    }
    // Spaced Israeli division `54 : 9`
    if (/\s/.test(prevChar) && /\s/.test(nextChar)) {
      const before = text.slice(0, i).trimEnd();
      const after = text.slice(i + 1).trimStart();
      if (/\d$/.test(before) && /^[(\d]/.test(after)) {
        continue;
      }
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
        /^([()[\]0-9a-zA-Z.,\s+\-−×÷*/:=<>≤≥≈?°%²³⁴⁵π√✓]+?)(?:\s+([\u0590-\u05FF"״׳'().\s]+))?$/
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
      /^([()[\]0-9a-zA-Z.,\s+\-−×÷*/:=<>≤≥≈?°%²³⁴⁵π√]+)(?:\s+([\u0590-\u05FF"״׳'.,!\s]+))?$/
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
