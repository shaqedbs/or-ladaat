import { describe, expect, it } from 'vitest';
import { CURRICULUM_TOPICS } from '../src/data/curriculum';
import { EXPANDED_CURRICULUM_TOPICS } from '../src/data/curriculumExpansion';
import { sanitizeHintNoSpoiler } from '../src/engine/teacherExplainer';
import { createInitialAppState } from '../src/utils/storage';

const HEBREW_LETTER_RE = /[\u05D0-\u05EA]/;
const NIKUD_MARK_RE = /[\u0591-\u05C7]/;
const ARROW_RE = /(?:->|=>|[→←↔])/;
const EMOJI_RE = /\p{Extended_Pictographic}/u;

/**
 * Checks whether Hebrew prose is vocalized with nikud marks.
 * Ignores isolated single Hebrew letters (e.g. variable names or single-letter labels like "א")
 * and ensures all multi-letter Hebrew words carry nikud marks.
 */
function findUnvocalizedHebrewWords(text: string): string[] {
  const words = text.match(/[\u0591-\u05C7\u05D0-\u05EA]+/g) || [];
  const bad: string[] = [];
  for (const w of words) {
    const bare = w.replace(/[\u0591-\u05C7]/g, '');
    if (bare.length <= 1) continue;
    if (!NIKUD_MARK_RE.test(w)) {
      bad.push(w);
    }
  }
  return bad;
}

describe('Round 1 — Curriculum Integrity, Nikud, Gender-Neutral Summaries & Hint Sanitizer', () => {
  it('contains exactly 71 curriculum topics (59 base + 12 expanded) with unique IDs and non-empty fields', () => {
    expect(EXPANDED_CURRICULUM_TOPICS).toHaveLength(12);
    expect(CURRICULUM_TOPICS).toHaveLength(71);
    expect(CURRICULUM_TOPICS.length - EXPANDED_CURRICULUM_TOPICS.length).toBe(59);

    const ids = CURRICULUM_TOPICS.map((t) => t.id);
    expect(new Set(ids).size).toBe(CURRICULUM_TOPICS.length);

    for (const topic of CURRICULUM_TOPICS) {
      expect(topic.id.trim().length, `empty id`).toBeGreaterThan(0);
      expect(topic.title.trim().length, `${topic.id}: empty title`).toBeGreaterThan(0);
      expect(topic.shortDesc.trim().length, `${topic.id}: empty shortDesc`).toBeGreaterThan(0);
      expect(topic.summary.title.trim().length, `${topic.id}: empty summary.title`).toBeGreaterThan(0);
      expect(topic.summary.tip.trim().length, `${topic.id}: empty summary.tip`).toBeGreaterThan(0);
      expect(topic.summary.rules.length, `${topic.id}: no rules`).toBeGreaterThan(0);

      for (const [idx, rule] of topic.summary.rules.entries()) {
        expect(rule.heading.trim().length, `${topic.id} rule #${idx}: empty heading`).toBeGreaterThan(0);
        expect(rule.body.trim().length, `${topic.id} rule #${idx}: empty body`).toBeGreaterThan(0);
        if (rule.example !== undefined) {
          expect(rule.example.trim().length, `${topic.id} rule #${idx}: empty example`).toBeGreaterThan(0);
        }
      }
    }
  });

  it('keeps all Kindergarten (grade 0) and Grade 1 prep topics fully vocalized, arrow-free, and emoji-free in spoken text', () => {
    const earlyTopics = CURRICULUM_TOPICS.filter((t) => t.grade === 0 || t.grade === 1);
    expect(earlyTopics.length).toBeGreaterThan(0);

    for (const topic of earlyTopics) {
      const spokenFields: [string, string][] = [
        ['title', topic.title],
        ['shortDesc', topic.shortDesc],
        ['summary.title', topic.summary.title],
        ['summary.tip', topic.summary.tip],
      ];

      for (const [idx, rule] of topic.summary.rules.entries()) {
        spokenFields.push([`rules[${idx}].heading`, rule.heading]);
        spokenFields.push([`rules[${idx}].body`, rule.body]);
        if (rule.example) {
          spokenFields.push([`rules[${idx}].example`, rule.example]);
        }
      }

      for (const [fieldName, text] of spokenFields) {
        const unvocalized = findUnvocalizedHebrewWords(text);
        expect(
          unvocalized,
          `${topic.id}.${fieldName} has unvocalized Hebrew words: ${unvocalized.join(', ')}`
        ).toEqual([]);
        expect(
          ARROW_RE.test(text),
          `${topic.id}.${fieldName} contains arrow symbol: "${text}"`
        ).toBe(false);
        expect(
          EMOJI_RE.test(text),
          `${topic.id}.${fieldName} contains emoji in spoken text: "${text}"`
        ).toBe(false);
      }
    }
  });

  it('defines explicit matching exampleDir ("ltr" without Hebrew, "rtl" with Hebrew) on every example across all 71 topics', () => {
    let exampleCount = 0;

    for (const topic of CURRICULUM_TOPICS) {
      for (const [idx, rule] of topic.summary.rules.entries()) {
        if (!rule.example) continue;
        exampleCount++;
        const expectedDir = HEBREW_LETTER_RE.test(rule.example) ? 'rtl' : 'ltr';
        expect(
          rule.exampleDir,
          `${topic.id}.rules[${idx}] example="${rule.example}" expected exampleDir="${expectedDir}"`
        ).toBe(expectedDir);
      }
    }

    expect(exampleCount).toBeGreaterThan(100);
  });

  it('has zero rigid masculine-only imperatives across all 71 topic summaries', () => {
    // Strip nikud before scanning so both vocalized and unvocalized summaries are checked uniformly
    const rigidMasculineImperatives: { label: string; re: RegExp }[] = [
      { label: 'זכור', re: /(^|[^\u05D0-\u05EA])זכור(?=[^\u05D0-\u05EA]|$)/ },
      { label: 'בדוק', re: /(^|[^\u05D0-\u05EA])בדוק(?=[^\u05D0-\u05EA]|$)/ },
      { label: 'חשב', re: /(^|[^\u05D0-\u05EA])חשב(?=[^\u05D0-\u05EA]|$)/ },
      { label: 'שים לב', re: /(^|[^\u05D0-\u05EA])שים\s+לב(?=[^\u05D0-\u05EA]|$)/ },
      { label: 'כתוב', re: /(^|[^\u05D0-\u05EA])כתוב(?=[^\u05D0-\u05EA]|$)/ },
      { label: 'בחר', re: /(^|[^\u05D0-\u05EA])בחר(?=[^\u05D0-\u05EA]|$)/ },
      { label: 'דמיין', re: /(^|[^\u05D0-\u05EA])דמיין(?=[^\u05D0-\u05EA]|$)/ },
    ];

    const violations: string[] = [];
    for (const topic of CURRICULUM_TOPICS) {
      const texts: [string, string][] = [
        ['summary.title', topic.summary.title],
        ['summary.tip', topic.summary.tip],
        ...topic.summary.rules.flatMap((r, i): [string, string][] => [
          [`rules[${i}].heading`, r.heading],
          [`rules[${i}].body`, r.body],
          ...(r.example ? [[`rules[${i}].example`, r.example] as [string, string]] : []),
        ]),
      ];

      for (const [field, raw] of texts) {
        const plain = raw.replace(/[\u0591-\u05C7]/g, '');
        for (const { label, re } of rigidMasculineImperatives) {
          if (re.test(plain)) {
            violations.push(`${topic.id}.${field} matched "${label}" in "${raw}"`);
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  describe('sanitizeHintNoSpoiler', () => {
    const state = createInitialAppState();
    const hodaya = state.profiles.hodaya;
    const eliav = state.profiles.eliav;

    it('blocks direct numeric and word answer spoilers while adapting gender', () => {
      const directNum = sanitizeHintNoSpoiler('התוצאה שווה 12 בדיוק.', '12', hodaya);
      expect(directNum).not.toContain('12');
      expect(directNum).toContain('קראי');

      const eqNum = sanitizeHintNoSpoiler('לכן 3 × 4 = 12', '12', eliav);
      expect(eqNum).not.toMatch(/=\s*12/);
      expect(eqNum).toContain('= ?');

      const wordSpoiler = sanitizeHintNoSpoiler('המילה המתאימה כאן היא library בגלל הספרים.', 'library', hodaya);
      expect(wordSpoiler.toLowerCase()).not.toContain('library');
    });

    it('blocks narrow range-sandwich spoilers ("בין n-1 ל-n+1")', () => {
      const sandwiched = sanitizeHintNoSpoiler('המספר נמצא בין 4 ל-6!', '5', hodaya);
      expect(sandwiched).not.toContain('בין 4 ל-6');

      const reversedSandwich = sanitizeHintNoSpoiler('התשובה היא בין 11 ל-9.', '10', eliav);
      expect(reversedSandwich).not.toContain('בין 11 ל-9');
    });

    it('masks transparent solved intermediate expressions and discount reveals', () => {
      const intermediate = sanitizeHintNoSpoiler('קודם מחשבים 3 × 4 = 12 ואחר כך מוסיפים 5.', '17', eliav);
      expect(intermediate).not.toContain('= 12');
      expect(intermediate).toContain('3 × 4 = ?');

      const discount = sanitizeHintNoSpoiler('ההנחה היא 20 ש״ח, עכשיו מחסירים מהמחיר המקורי.', '80', hodaya);
      expect(discount).not.toContain('ההנחה היא 20');
      expect(discount).toContain('חשבי קודם');
    });

    it('preserves analogous "למשל:" examples and legitimate structural/given descriptions', () => {
      const exampleHint = 'מחלקים מונה ומכנה באותו מספר — למשל: 4/8 = 1/2.';
      const outExample = sanitizeHintNoSpoiler(exampleHint, '3/4', hodaya);
      expect(outExample).toContain('למשל:');
      expect(outExample).toContain('4/8 = 1/2');

      const unitHint = 'המכנה הוא 4, לכן מחברים רק את המונים (ס״מ).';
      const outUnit = sanitizeHintNoSpoiler(unitHint, '4', eliav);
      expect(outUnit).toContain('המכנה הוא 4');
    });
  });
});
