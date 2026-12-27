import type { GradeLevel, Question, QuestionDifficulty } from '../types';
import { generateExpandedTopicQuestion } from './curriculumExpansion';

let qSeq = 1;
const uid = (prefix: string) => `${prefix}_${Date.now().toString(36)}_${qSeq++}`;

const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    [x, y] = [y, x % y];
  }
  return x || 1;
}

function simplifyFrac(n: number, d: number): [number, number] {
  const g = gcd(n, d);
  return [n / g, d / g];
}

function formatFrac(n: number, d: number): string {
  const [sn, sd] = simplifyFrac(n, d);
  return sd === 1 ? String(sn) : `${sn}/${sd}`;
}

function makeNumericOptions(correct: number, deltas: number[], suffix = '', minVal = 0): string[] {
  const set = new Set<string>([`${correct}${suffix}`]);
  for (const delta of deltas) {
    const cand = correct + delta;
    if (cand >= minVal && !set.has(`${cand}${suffix}`)) {
      set.add(`${cand}${suffix}`);
    }
    if (set.size >= 4) break;
  }
  let bump = 1;
  while (set.size < 4) {
    const cand = correct + bump++;
    if (cand >= minVal) {
      set.add(`${cand}${suffix}`);
    }
  }
  return shuffle(Array.from(set));
}

function makeSignedOptionsFromValues(correct: number, candidateValues: number[]): string[] {
  const set = new Set<string>([String(correct)]);
  for (const val of candidateValues) {
    if (!Number.isFinite(val)) continue;
    set.add(String(val));
    if (set.size >= 4) break;
  }
  let k = 1;
  while (set.size < 4) {
    set.add(String(correct + k));
    if (set.size >= 4) break;
    set.add(String(correct - k));
    k++;
  }
  return shuffle(Array.from(set));
}

export function generateMathQuestion(
  topicId: string,
  subSkillHint?: string,
  difficulty: QuestionDifficulty = 'standard'
): Question {
  const withDiff = (q: Question): Question => ({ ...q, difficulty: q.difficulty ?? difficulty });
  switch (topicId) {
    case 'math-count-0':
      return withDiff(genKinderCount0(difficulty));
    case 'math-compare-0':
      return withDiff(genKinderCompare0(subSkillHint, difficulty));
    case 'math-add-0':
      return withDiff(genKinderAdd0(difficulty));
    case 'math-sub-0':
      return withDiff(genKinderSub0(difficulty));
    case 'math-shapes-0':
      return withDiff(genKinderShapes0(difficulty));
    case 'math-add-sub-2':
      return withDiff(genAddSub2(subSkillHint, difficulty));
    case 'math-mul-div-3':
      return withDiff(genMulDiv3(subSkillHint, difficulty));
    case 'math-place-value-4':
      return withDiff(genPlaceValue4(subSkillHint, difficulty));
    case 'math-vertical-ops-4':
      return withDiff(genVerticalOps4(subSkillHint, difficulty));
    case 'math-order-ops-4':
      return withDiff(genOrderOps4(subSkillHint, difficulty));
    case 'math-divisibility-5':
      return withDiff(genDivisibility5(subSkillHint, difficulty));
    case 'math-powers-6':
      return withDiff(genPowers6(subSkillHint, difficulty));
    case 'math-frac-intro-4':
      return withDiff(genFracIntro4(subSkillHint, difficulty));
    case 'math-frac-addsub-5':
      return withDiff(genFracAddSub5(subSkillHint, difficulty));
    case 'math-decimals-5':
      return withDiff(genDecimals5(subSkillHint, difficulty));
    case 'math-frac-muldiv-6':
      return withDiff(genFracMulDiv6(subSkillHint, difficulty));
    case 'math-dec-muldiv-6':
      return withDiff(genDecMulDiv6(subSkillHint, difficulty));
    case 'math-percent-6':
      return withDiff(genPercent6(subSkillHint, difficulty));
    case 'math-ratio-6':
      return withDiff(genRatio6(subSkillHint, difficulty));
    case 'geo-shapes-3':
      return withDiff(genGeoShapes3(subSkillHint, difficulty));
    case 'geo-angles-4':
      return withDiff(genGeoAngles4(subSkillHint, difficulty));
    case 'geo-rect-area-4':
      return withDiff(genGeoRectArea4(subSkillHint, difficulty));
    case 'geo-triangles-5':
      return withDiff(genGeoTriangles5(subSkillHint, difficulty));
    case 'geo-quads-5':
      return withDiff(genGeoQuads5(subSkillHint, difficulty));
    case 'geo-units-5':
      return withDiff(genGeoUnits5(subSkillHint, difficulty));
    case 'geo-circle-6':
      return withDiff(genGeoCircle6(subSkillHint, difficulty));
    case 'geo-solids-6':
      return withDiff(genGeoSolids6(subSkillHint, difficulty));
    case 'math-word-4':
      return withDiff(genWord4(subSkillHint, difficulty));
    case 'math-stats-5':
      return withDiff(genStats5(subSkillHint, difficulty));
    case 'math-word-6':
      return withDiff(genWord6(subSkillHint, difficulty));
    case 'math-enrich-7':
      return withDiff(genEnrich7(subSkillHint, difficulty));
    default: {
      const m = topicId.match(/-(\d)$/);
      const inferredGrade = (m ? Math.max(0, Math.min(7, Number(m[1]))) : 5) as GradeLevel;
      const expanded = generateExpandedTopicQuestion(topicId, inferredGrade, subSkillHint, difficulty);
      if (expanded) return withDiff(expanded);
      return withDiff(genOrderOps4(undefined, difficulty));
    }
  }
}

// ---------------------------------------------------------------------------
// STRAND 1: NUMBERS & OPERATIONS
// ---------------------------------------------------------------------------

function genAddSub2(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['add', 'sub']);
  if (mode === 'add') {
    const a = difficulty === 'basic' ? randInt(32, 185) : difficulty === 'challenge' ? randInt(268, 689) : randInt(125, 489);
    const b = difficulty === 'basic' ? randInt(24, 145) : difficulty === 'challenge' ? randInt(247, 598) : randInt(117, 398);
    const ans = a + b;
    return {
      id: uid('m2'),
      topicId: 'math-add-sub-2',
      subject: 'math',
      grade: 2,
      strand: 'numbers',
      kind: 'numeric-input',
      subSkill: 'add',
      promptHe: 'חשבו את סכום שני המספרים (אפשר להיעזר במבנה המאונך או בלוח הטיוטה):',
      stimulus: `${a} + ${b} = ?`,
      stimulusDir: 'ltr',
      diagram: { type: 'vertical-op', data: { a, b, op: '+' } },
      correctAnswer: String(ans),
      hints: [
        'מתחילים תמיד מעמודת האחדות מימין — אם הסכום הוא 10 או יותר, ממירים עשרת אחת לעמודת העשרות!',
        'אפשר לפרק למאות, עשרות ואחדות בנפרד (למשל: 248 + 135 = (200 + 100) + (40 + 30) + (8 + 5)).',
      ],
      explanationSteps: [
        `נפרק למאות, עשרות ואחדות ונחבר:`,
        `אחדות: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}`,
        `עשרות: ${Math.floor((a % 100) / 10) * 10} + ${Math.floor((b % 100) / 10) * 10} = ${(Math.floor((a % 100) / 10) + Math.floor((b % 100) / 10)) * 10}`,
        `מאות: ${Math.floor(a / 100) * 100} + ${Math.floor(b / 100) * 100} = ${(Math.floor(a / 100) + Math.floor(b / 100)) * 100}`,
        `ובסך הכול: ${a} + ${b} = ${ans}.`,
      ],
    };
  }
  const b = difficulty === 'basic' ? randInt(25, 140) : difficulty === 'challenge' ? randInt(238, 489) : randInt(118, 365);
  const ans = difficulty === 'basic' ? randInt(30, 180) : difficulty === 'challenge' ? randInt(215, 485) : randInt(115, 420);
  const a = b + ans;
  return {
    id: uid('m2s'),
    topicId: 'math-add-sub-2',
    subject: 'math',
    grade: 2,
    strand: 'numbers',
    kind: 'numeric-input',
    subSkill: 'sub',
    promptHe: 'חשבו את ההפרש (שימו לב לפריטה במידת הצורך):',
    stimulus: `${a} - ${b} = ?`,
    stimulusDir: 'ltr',
    diagram: { type: 'vertical-op', data: { a, b, op: '-' } },
    correctAnswer: String(ans),
    hints: [
      'מתחילים מעמודת האחדות מימין: אם הספרה למעלה קטנה מהספרה למטה, פורטים עשרת אחת לעשר אחדות.',
      `בדיקה הפוכה: מה צריך להוסיף ל-${b} כדי להגיע בדיוק ל-${a}?`,
    ],
    explanationSteps: [
      `מחסירים מאות, עשרות ואחדות עם פריטה היכן שנדרש.`,
      `${a} - ${Math.floor(b / 100) * 100} = ${a - Math.floor(b / 100) * 100}`,
      `נמשיך לחסר את העשרות והאחדות (${b % 100}): התוצאה היא ${ans}.`,
      `בדיקה בחיבור: ${ans} + ${b} = ${a} ✓`,
    ],
  };
}

function genMulDiv3(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['mul', 'div', 'mul10']);
  if (mode === 'mul') {
    const a = difficulty === 'basic' ? randInt(2, 6) : difficulty === 'challenge' ? randInt(6, 12) : randInt(3, 9);
    const b = difficulty === 'basic' ? randInt(2, 7) : difficulty === 'challenge' ? randInt(6, 12) : randInt(4, 9);
    const ans = a * b;
    return {
      id: uid('m3m'),
      topicId: 'math-mul-div-3',
      subject: 'math',
      grade: 3,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'mul',
      promptHe: 'כמה הם:',
      stimulus: `${a} × ${b} = ?`,
      stimulusDir: 'ltr',
      options: makeNumericOptions(ans, [a, -a, b, -b, 2, -2], '', 1),
      correctAnswer: String(ans),
      hints: [
        `חשבו על ${a} קבוצות שוות שבכל אחת יש ${b}.`,
        'אפשר להיעזר בפירוק נוח למכפלה מוכרת — למשל: 7 × 6 = (7 × 5) + 7 = 35 + 7.',
      ],
      explanationSteps: [
        `כפל הוא חיבור חוזר: ${a} פעמים ${b}.`,
        `${a} × ${b} = ${ans}.`,
      ],
    };
  }
  if (mode === 'div') {
    const b = difficulty === 'basic' ? randInt(2, 5) : difficulty === 'challenge' ? randInt(6, 12) : randInt(3, 9);
    const ans = difficulty === 'basic' ? randInt(2, 7) : difficulty === 'challenge' ? randInt(6, 12) : randInt(3, 9);
    const a = b * ans;
    return {
      id: uid('m3d'),
      topicId: 'math-mul-div-3',
      subject: 'math',
      grade: 3,
      strand: 'numbers',
      kind: 'numeric-input',
      subSkill: 'div',
      promptHe: 'פתרו את תרגיל החילוק:',
      stimulus: `${a} ÷ ${b} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: String(ans),
      hints: [
        `שאלו את עצמכם: איזה מספר כפול ${b} שווה ל-${a}?`,
        'השתמשו בכפולה עגולה ומוכרת של המחלק (כמו פי 5 או פי 10) כדי להתקרב למספר ולמצוא את המנה!',
      ],
      explanationSteps: [
        `חילוק הוא ההפך מכפל.`,
        `מכיוון ש-${ans} × ${b} = ${a}, אז ${a} ÷ ${b} = ${ans}.`,
      ],
    };
  }
  const n = difficulty === 'basic' ? randInt(4, 29) : difficulty === 'challenge' ? randInt(35, 149) : randInt(12, 89);
  const factor = pick(difficulty === 'challenge' ? [100, 1000] : [10, 100]);
  const ans = n * factor;
  const optSet = new Set<string>([String(ans)]);
  for (const cand of [
    n * (factor === 10 ? 100 : factor === 100 ? 10 : 100),
    n * (factor === 1000 ? 10 : 1000),
    ans + factor,
    n + factor,
  ]) {
    if (optSet.size < 4 && cand > 0) optSet.add(String(cand));
  }
  return {
    id: uid('m3t'),
    topicId: 'math-mul-div-3',
    subject: 'math',
    grade: 3,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'mul10',
    promptHe: 'פתרו בעל פה:',
    stimulus: `${n} × ${factor} = ?`,
    stimulusDir: 'ltr',
    options: shuffle(Array.from(optSet)),
    correctAnswer: String(ans),
    hints: [
      `בכפל ב-${factor} מצרפים את האפסים של ${factor} לסוף המספר!`,
      'למשל: 24 × 10 = 240 (אפס אחד), 24 × 100 = 2,400 (שני אפסים).',
    ],
    explanationSteps: [
      `כופלים ${n} ב-1 ומצרפים ${factor === 10 ? '0 אחד' : factor === 100 ? 'שני אפסים (00)' : 'שלושה אפסים (000)'}.`,
      `לכן ${n} × ${factor} = ${ans}.`,
    ],
  };
}

function genPlaceValue4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['digit-val', 'round'])
      : difficulty === 'challenge'
        ? pick(['millions-zero', 'round', 'digit-val'])
        : pick(['digit-val', 'round', 'millions-zero']));

  if (mode === 'millions-zero') {
    const subVariant = pick(['compose-zero', 'digit-val-million']);
    const pool = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const hTh = pool[0];
    const tTh = 0;
    const th = pool[1];
    const hu = difficulty === 'challenge' ? 0 : pool[2];
    const te = difficulty === 'challenge' ? pool[2] : 0;
    const on = difficulty === 'challenge' ? 0 : pool[3];
    const num = hTh * 100000 + tTh * 10000 + th * 1000 + hu * 100 + te * 10 + on;

    if (subVariant === 'compose-zero') {
      const parts = [hTh * 100000, tTh * 10000, th * 1000, hu * 100, te * 10, on].filter((v) => v > 0);
      const expanded = parts.map((v) => v.toLocaleString('en-US')).join(' + ');
      return {
        id: uid('m4mz'),
        topicId: 'math-place-value-4',
        subject: 'math',
        grade: 4,
        strand: 'numbers',
        kind: 'numeric-input',
        subSkill: 'millions-zero',
        promptHe: 'כתבו במספר אחד את המספר המתקבל מהפירוק (שימו לב לאפסים שומרי-המקום!):',
        stimulus: `${expanded} = ?`,
        stimulusDir: 'ltr',
        correctAnswer: String(num),
        acceptedAnswers: [num.toLocaleString('en-US')],
        hints: [
          'הכינו 6 מקומות למספר עד מיליון: מאות אלפים, עשרות אלפים, אלפים, מאות, עשרות, אחדות.',
          'בכל מקום שאינו מופיע בפירוק חייבים לכתוב 0 שומר-מקום (למשל: 300,000 + 4,000 + 20 = 304,020)!',
        ],
        explanationSteps: [
          `נציב כל ספרה בעמודה שלה ונמלא 0 בכל עמודה ריקה:`,
          `${expanded} = ${num.toLocaleString('en-US')}.`,
        ],
      };
    }

    const askChoices = [
      { digit: hTh, place: 100000, name: 'מאות אלפים' },
      { digit: th, place: 1000, name: 'אלפים' },
    ];
    const picked = pick(askChoices);
    const ans = picked.digit * picked.place;
    const optSet = new Set<string>([ans.toLocaleString('en-US')]);
    const placeMags =
      picked.place === 100000 ? [10000, 1000, 1000000, 100] : [100, 10000, 100000, 10];
    for (const m of placeMags) {
      if (optSet.size < 4) optSet.add((picked.digit * m).toLocaleString('en-US'));
    }
    return {
      id: uid('m4mzv'),
      topicId: 'math-place-value-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'millions-zero',
      promptHe: `מהו הערך של הספרה ${picked.digit} במספר הבא?`,
      stimulus: num.toLocaleString('en-US'),
      stimulusDir: 'ltr',
      options: shuffle(Array.from(optSet)),
      correctAnswer: ans.toLocaleString('en-US'),
      hints: [
        'ספרו את המקומות מימין לשמאל, ואל תדלגו על ספרות ה-0 שומרות-המקום!',
        'למשל: במספר 502,040 הספרה 5 נמצאת במקום מאות האלפים ולכן ערכה 500,000.',
      ],
      explanationSteps: [
        `במספר ${num.toLocaleString('en-US')}, הספרה ${picked.digit} נמצאת בעמודת ה${picked.name}.`,
        `לכן ערכה הוא ${picked.digit} × ${picked.place.toLocaleString('en-US')} = ${ans.toLocaleString('en-US')}.`,
      ],
    };
  }

  if (mode === 'digit-val') {
    const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 5);
    const num = digits[0] * 10000 + digits[1] * 1000 + digits[2] * 100 + digits[3] * 10 + digits[4];
    const slot = pick([0, 1, 2]);
    const places = [10000, 1000, 100];
    const placeNames = ['עשרות אלפים', 'אלפים', 'מאות'];
    const targetDigit = digits[slot];
    const place = places[slot];
    const ans = targetDigit * place;
    const neighborPlaces =
      place === 10000 ? [1000, 100000, 100] : place === 1000 ? [100, 10000, 10] : [10, 1000, 10000];
    const optSet = new Set<string>([ans.toLocaleString('en-US')]);
    for (const p of neighborPlaces) {
      if (optSet.size < 4) optSet.add((targetDigit * p).toLocaleString('en-US'));
    }
    return {
      id: uid('m4pv'),
      topicId: 'math-place-value-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'digit-val',
      promptHe: `מהו הערך של הספרה ${targetDigit} במספר הבא?`,
      stimulus: num.toLocaleString('en-US'),
      stimulusDir: 'ltr',
      options: shuffle(Array.from(optSet)),
      correctAnswer: ans.toLocaleString('en-US'),
      hints: [
        'ספרו את המיקום של הספרה מימין לשמאל: אחדות, עשרות, מאות, אלפים, עשרות אלפים.',
        'למשל: במספר 34,512 הספרה 4 נמצאת במקום האלפים ולכן ערכה 4,000.',
      ],
      explanationSteps: [
        `במספר ${num.toLocaleString('en-US')}, הספרה ${targetDigit} נמצאת בעמודת ה${placeNames[slot]}.`,
        `לכן ערכה הוא ${targetDigit} × ${place.toLocaleString('en-US')} = ${ans.toLocaleString('en-US')}.`,
      ],
    };
  }

  if (difficulty === 'challenge') {
    const baseTh = randInt(12, 88) * 1000;
    const rem = pick([140, 280, 390, 460, 520, 640, 780, 890]);
    const num = baseTh + rem;
    const rounded = rem >= 500 ? baseTh + 1000 : baseTh;
    const optSet = new Set<string>([rounded.toLocaleString('en-US')]);
    for (const cand of [
      rem >= 500 ? baseTh : baseTh + 1000,
      Math.round(num / 100) * 100,
      baseTh + 2000,
      Math.max(1000, baseTh - 1000),
    ]) {
      if (optSet.size < 4 && cand > 0) optSet.add(cand.toLocaleString('en-US'));
    }
    return {
      id: uid('m4rdth'),
      topicId: 'math-place-value-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'round',
      promptHe: 'עגלו את המספר לאלפים הקרובים:',
      stimulus: num.toLocaleString('en-US'),
      stimulusDir: 'ltr',
      options: shuffle(Array.from(optSet)),
      correctAnswer: rounded.toLocaleString('en-US'),
      hints: [
        'כדי לעגל לאלפים, מסתכלים על ספרת המאות (הספרה שמימין לאלפים).',
        'אם ספרת המאות היא 5 ומעלה — עולים לאלף הבא; אם 0–4 — נשארים באותו אלף ומאפסים את השאר.',
      ],
      explanationSteps: [
        `המספר ${num.toLocaleString('en-US')} נמצא בין ${baseTh.toLocaleString('en-US')} ל-${(baseTh + 1000).toLocaleString('en-US')}.`,
        `ספרת המאות היא ${Math.floor(rem / 100)}, ולכן בעיגול לאלפים מתקבל ${rounded.toLocaleString('en-US')}.`,
      ],
    };
  }

  const base = randInt(12, 88) * 100;
  const rem = randInt(12, 89);
  const num = base + rem;
  const rounded = rem >= 50 ? base + 100 : base;
  const optSet = new Set<string>([rounded.toLocaleString('en-US')]);
  for (const cand of [
    rem >= 50 ? base : base + 100,
    Math.round(num / 10) * 10,
    base + 200,
    Math.max(100, base - 100),
  ]) {
    if (optSet.size < 4 && cand > 0) optSet.add(cand.toLocaleString('en-US'));
  }
  return {
    id: uid('m4rd'),
    topicId: 'math-place-value-4',
    subject: 'math',
    grade: 4,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'round',
    promptHe: 'עגלו את המספר למאות הקרובות:',
    stimulus: num.toLocaleString('en-US'),
    stimulusDir: 'ltr',
    options: shuffle(Array.from(optSet)),
    correctAnswer: rounded.toLocaleString('en-US'),
    hints: [
      'כדי לעגל למאות, מסתכלים על ספרת העשרות (הספרה שמימין למאות).',
      'אם ספרת העשרות היא 5 ומעלה — מעגלים כלפי מעלה; אם 0–4 — מעגלים כלפי מטה.',
    ],
    explanationSteps: [
      `המספר ${num.toLocaleString('en-US')} נמצא בין ${base.toLocaleString('en-US')} ל-${(base + 100).toLocaleString('en-US')}.`,
      `ספרת העשרות היא ${Math.floor(rem / 10)}, שהיא ${Math.floor(rem / 10) >= 5 ? '5 או יותר, ולכן מעגלים למעלה' : 'קטנה מ-5, ולכן מעגלים למטה'}.`,
      `התוצאה: ${rounded.toLocaleString('en-US')}.`,
    ],
  };
}

function genVerticalOps4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['mul2', 'long-div-exact'])
      : pick(['mul2', 'div-rem', 'long-div-exact']));

  if (mode === 'long-div-exact') {
    let divisor: number;
    let quotient: number;
    if (difficulty === 'challenge') {
      // 3-digit exact division with 0 in the tens place of the quotient (e.g., 618 ÷ 6 = 103)
      const zeroCases: [number, number][] = [
        [4, 106],
        [4, 206],
        [5, 108],
        [6, 103],
        [6, 109],
        [7, 105],
        [8, 104],
        [9, 103],
        [9, 107],
      ];
      [divisor, quotient] = pick(zeroCases);
    } else if (difficulty === 'basic') {
      divisor = pick([2, 3, 4, 5]);
      quotient = randInt(21, 48);
    } else {
      divisor = pick([3, 4, 5, 6, 7, 8, 9]);
      quotient = randInt(24, 96);
    }
    const dividend = divisor * quotient;
    const hundredsPart = Math.floor(dividend / 100) * 100;
    return {
      id: uid('m4ld'),
      topicId: 'math-vertical-ops-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'numeric-input',
      subSkill: 'long-div-exact',
      promptHe: 'פתרו את תרגיל החילוק הארוך (אפשר להיעזר בלוח הטיוטה):',
      stimulus: `${dividend} ÷ ${divisor} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: String(quotient),
      hints: [
        'בחילוק ארוך מתחילים משמאל (מהספרה הגדולה ביותר) ומחלקים שלב-שלב, או מפרקים למספרים עגולים שמתחלקים בקלות!',
        difficulty === 'challenge'
          ? 'זהירות: אם ספרה שהורדנו קטנה מהמחלק, כותבים 0 במנה לפני שמורידים את הספרה הבאה!'
          : 'למשל: 186 ÷ 6 = (180 ÷ 6) + (6 ÷ 6) = 30 + 1 = 31.',
      ],
      explanationSteps: [
        `נפתור בחילוק ארוך (או בפירוק): ${dividend} ÷ ${divisor}.`,
        `אפשר לבדוק בעזרת כפל הפוך: ${quotient} × ${divisor} = ${dividend} (ומאות סביב ${hundredsPart}).`,
        `לכן המנה המדויקת היא ${quotient}.`,
      ],
    };
  }

  if (mode === 'mul2') {
    const a = difficulty === 'basic' ? randInt(12, 23) : difficulty === 'challenge' ? randInt(26, 48) : randInt(14, 38);
    const b = difficulty === 'basic' ? randInt(11, 15) : difficulty === 'challenge' ? randInt(16, 29) : randInt(12, 24);
    const ans = a * b;
    return {
      id: uid('m4vo'),
      topicId: 'math-vertical-ops-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'numeric-input',
      subSkill: 'mul2',
      promptHe: 'פתרו בעזרת כפל במאונך או חוק הפילוג (מומלץ להיעזר בלוח הטיוטה!):',
      stimulus: `${a} × ${b} = ?`,
      stimulusDir: 'ltr',
      diagram: { type: 'vertical-op', data: { a, b, op: '×' } },
      correctAnswer: String(ans),
      hints: [
        'פרקו את המספר השני לעשרות ולאחדות, וכפלו כל חלק בנפרד!',
        'למשל: 23 × 14 = (23 × 10) + (23 × 4) = 230 + 92.',
      ],
      explanationSteps: [
        `נשתמש בחוק הפילוג (או כפל במאונך):`,
        `${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}`,
        `${a} × ${b % 10} = ${a * (b % 10)}`,
        `נחבר את שתי המכפלות: ${a * Math.floor(b / 10) * 10} + ${a * (b % 10)} = ${ans}.`,
      ],
    };
  }

  const divisor = difficulty === 'challenge' ? randInt(6, 9) : randInt(4, 8);
  const quotient = difficulty === 'challenge' ? randInt(14, 29) : randInt(6, 15);
  const rem = randInt(1, divisor - 1);
  const dividend = divisor * quotient + rem;
  // R2-14: Never include two options with the same correct quotient!
  const remAlt1 = rem < divisor - 1 ? rem + 1 : Math.max(1, rem - 1);
  const remAlt2 = rem > 1 ? rem - 1 : Math.min(divisor - 1, rem + 1);
  const thirdQ = quotient > 3 ? quotient - 2 : quotient + 2;
  return {
    id: uid('m4dr'),
    topicId: 'math-vertical-ops-4',
    subject: 'math',
    grade: 4,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'div-rem',
    promptHe: `מחלקים ${dividend} עוגיות שבת שווה בשווה ל-${divisor} צלחות. כמה עוגיות יהיו בכל צלחת וכמה יישארו בשארית?`,
    stimulus: `${dividend} ÷ ${divisor} = ?`,
    stimulusDir: 'ltr',
    options: shuffle([
      `${quotient} (שארית ${rem})`,
      `${quotient - 1} (שארית ${remAlt1})`,
      `${quotient + 1} (שארית ${remAlt2})`,
      `${thirdQ} (שארית ${rem})`,
    ]),
    correctAnswer: `${quotient} (שארית ${rem})`,
    hints: [
      `חפשו את הכפולה הגדולה ביותר של ${divisor} שאינה עוברת את ${dividend}.`,
      'השארית היא ההפרש שנותר — ותמיד קטנה מהמחלק (ובבדיקה: מנה × מחלק + שארית = מחולק)!',
    ],
    explanationSteps: [
      `נחפש כמה פעמים ${divisor} נכנס ב-${dividend}: ${divisor} × ${quotient} = ${divisor * quotient}.`,
      `השארית היא ${dividend} - ${divisor * quotient} = ${rem} (קטנה מ-${divisor} ✓).`,
      `לכן המנה היא ${quotient} ושארית ${rem}.`,
    ],
  };
}

function genOrderOps4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['no-paren', 'div-ops'])
      : difficulty === 'challenge'
        ? pick(['with-paren', 'div-ops', 'left-to-right'])
        : pick(['no-paren', 'with-paren', 'div-ops', 'left-to-right']));

  if (mode === 'left-to-right') {
    // Classic Grade 4 trap: `a - b + c` must be evaluated left-to-right, NOT `a - (b + c)`!
    const a = difficulty === 'challenge' ? randInt(32, 65) : randInt(16, 35);
    const b = randInt(5, Math.min(16, a - 6));
    const c = randInt(3, Math.min(14, a - b - 1));
    const ans = a - b + c;
    const trap = a - (b + c);
    return {
      id: uid('m4lr'),
      topicId: 'math-order-ops-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'left-to-right',
      promptHe: 'חשבו בזהירות לפי סדר פעולות חשבון (שימו לב לסדר בין חיסור לחיבור!):',
      stimulus: `${a} - ${b} + ${c} = ?`,
      stimulusDir: 'ltr',
      options: makeNumericOptions(ans, [trap - ans, -2, 2, c, -c], '', 1),
      correctAnswer: String(ans),
      hints: [
        'לחיבור ולחיסור יש אותה קדימות — לכן פותרים אותם בדיוק לפי הסדר משמאל לימין!',
        'זהירות מהמלכודת: לא מחברים את שני המספרים האחרונים לפני החיסור! (למשל: 20 - 6 + 4 = 14 + 4 = 18).',
      ],
      explanationSteps: [
        `חיסור וחיבור הם באותה רמת קדימות, ולכן פותרים משמאל לימין:`,
        `שלב 1: ${a} - ${b} = ${a - b}.`,
        `שלב 2: ${a - b} + ${c} = ${ans}.`,
      ],
    };
  }

  if (mode === 'div-ops') {
    const c = randInt(2, difficulty === 'basic' ? 5 : 8);
    const q = randInt(2, difficulty === 'basic' ? 6 : 9);
    const b = c * q;
    const isSub = difficulty !== 'basic' && Math.random() > 0.5;
    if (isSub) {
      const a = randInt(q + 4, q + 25);
      const ans = a - q;
      const trap = Math.max(1, Math.round((a - b) / c));
      const deltas = [trap !== ans ? trap - ans : 3, q, -2, 2, c];
      return {
        id: uid('m4dv'),
        topicId: 'math-order-ops-4',
        subject: 'math',
        grade: 4,
        strand: 'numbers',
        kind: 'multiple-choice',
        subSkill: 'div-ops',
        promptHe: 'חשבו לפי סדר פעולות חשבון:',
        stimulus: `${a} - ${b} ÷ ${c} = ?`,
        stimulusDir: 'ltr',
        options: makeNumericOptions(ans, deltas, '', 1),
        correctAnswer: String(ans),
        hints: [
          'חילוק וכפל קודמים תמיד לחיבור ולחיסור!',
          'שלב 1: פתרו קודם את פעולת החילוק. שלב 2: חסרו את התוצאה מהמספר הראשון.',
        ],
        explanationSteps: [
          `שלב 1 (חילוק קודם לחיסור): ${b} ÷ ${c} = ${q}.`,
          `שלב 2 (חיסור): ${a} - ${q} = ${ans}.`,
        ],
      };
    }
    const a = randInt(3, 18);
    const ans = a + q;
    const trap = Math.floor((a + b) / c);
    return {
      id: uid('m4dva'),
      topicId: 'math-order-ops-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'div-ops',
      promptHe: 'חשבו לפי סדר פעולות חשבון:',
      stimulus: `${a} + ${b} ÷ ${c} = ?`,
      stimulusDir: 'ltr',
      options: makeNumericOptions(ans, [trap !== ans ? trap - ans : -2, c, 2, -3, q], '', 1),
      correctAnswer: String(ans),
      hints: [
        'חילוק קודם תמיד לחיבור ולחיסור!',
        'למשל: ב-10 + 12 ÷ 3 מחשבים קודם 12 ÷ 3 = 4, ורק אחר כך מוסיפים 10.',
      ],
      explanationSteps: [
        `שלב 1 (חילוק קודם): ${b} ÷ ${c} = ${q}.`,
        `שלב 2 (חיבור): ${a} + ${q} = ${ans}.`,
      ],
    };
  }

  if (mode === 'no-paren') {
    const a = randInt(4, difficulty === 'basic' ? 12 : 18);
    const b = randInt(2, difficulty === 'basic' ? 6 : 8);
    const c = randInt(3, difficulty === 'basic' ? 7 : 9);
    const ans = a + b * c;
    const trap = (a + b) * c;
    return {
      id: uid('m4oo'),
      topicId: 'math-order-ops-4',
      subject: 'math',
      grade: 4,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'no-paren',
      promptHe: 'חשבו לפי סדר פעולות חשבון:',
      stimulus: `${a} + ${b} × ${c} = ?`,
      stimulusDir: 'ltr',
      options: makeNumericOptions(ans, [trap - ans, b, -c, a, 2], '', 1),
      correctAnswer: String(ans),
      hints: [
        'זוכרים את כלל הזהב? כפל וחילוק קודמים לחיבור וחיסור!',
        'למשל: ב-5 + 2 × 4 פותרים קודם את הכפל (2 × 4 = 8) ורק אחר כך מוסיפים 5.',
      ],
      explanationSteps: [
        `שלב 1 (כפל קודם): ${b} × ${c} = ${b * c}.`,
        `שלב 2 (חיבור): ${a} + ${b * c} = ${ans}.`,
      ],
    };
  }

  const a = randInt(3, difficulty === 'challenge' ? 14 : 10);
  const b = randInt(2, 9);
  const c = randInt(2, 6);
  const prod = (a + b) * c;
  const d = randInt(2, Math.min(18, prod - 2));
  const ans = prod - d;
  return {
    id: uid('m4op'),
    topicId: 'math-order-ops-4',
    subject: 'math',
    grade: 4,
    strand: 'numbers',
    kind: 'numeric-input',
    subSkill: 'with-paren',
    promptHe: 'חשבו לפי סדר פעולות חשבון (שימו לב לסוגריים!):',
    stimulus: `(${a} + ${b}) × ${c} - ${d} = ?`,
    stimulusDir: 'ltr',
    correctAnswer: String(ans),
    hints: [
      'תמיד מתחילים במה שבתוך הסוגריים, גם אם יש בהם חיבור!',
      'סדר השלבים: שלב 1 סוגריים → שלב 2 כפל → שלב 3 חיסור בסוף.',
    ],
    explanationSteps: [
      `שלב 1 (סוגריים): ${a} + ${b} = ${a + b}.`,
      `שלב 2 (כפל): ${a + b} × ${c} = ${(a + b) * c}.`,
      `שלב 3 (חיסור): ${(a + b) * c} - ${d} = ${ans}.`,
    ],
  };
}

function genDivisibility5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['div3', 'prime']);
  if (mode === 'div3') {
    const goodPool =
      difficulty === 'basic'
        ? [102, 114, 126, 213, 243, 312]
        : difficulty === 'challenge'
          ? [1245, 2358, 4173, 5286, 6129, 7356]
          : [126, 243, 351, 417, 528, 612, 735, 846];
    const badPool =
      difficulty === 'challenge'
        ? [1244, 2357, 4174, 5288, 6128, 7355, 8462]
        : [124, 245, 352, 418, 529, 614, 737, 848];
    const good = pick(goodPool);
    const distractors = shuffle(badPool).slice(0, 3);
    const digits = String(good).split('').map(Number);
    const sum = digits.reduce((s, d) => s + d, 0);
    return {
      id: uid('m5dv'),
      topicId: 'math-divisibility-5',
      subject: 'math',
      grade: 5,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'div3',
      promptHe: 'איזה מהמספרים הבאים מתחלק ב-3 ללא שארית?',
      options: shuffle([String(good), ...distractors.map(String)]),
      correctAnswer: String(good),
      hints: [
        'סימן ההתחלקות ב-3: מחברים את כל הספרות של המספר!',
        'אם סכום הספרות נמצא בלוח הכפל של 3 (כמו 9, 12, 15, 18) — המספר מתחלק ב-3.',
      ],
      explanationSteps: [
        `נבדוק את סכום הספרות של ${good}: ${digits.join(' + ')} = ${sum}.`,
        `מכיוון ש-${sum} מתחלק ב-3 (${sum} ÷ 3 = ${sum / 3}), המספר ${good} מתחלק ב-3 ללא שארית!`,
      ],
    };
  }
  const primePool =
    difficulty === 'basic'
      ? [7, 11, 13, 17, 19]
      : difficulty === 'challenge'
        ? [29, 31, 37, 41, 43, 47, 53]
        : [11, 13, 17, 19, 23, 29, 31, 37];
  const compPool =
    difficulty === 'challenge'
      ? [27, 33, 39, 49, 51, 57, 63, 69]
      : [15, 21, 27, 33, 35, 39, 45, 49];
  const prime = pick(primePool);
  const composites = shuffle(compPool).slice(0, 3);
  return {
    id: uid('m5pr'),
    topicId: 'math-divisibility-5',
    subject: 'math',
    grade: 5,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'prime',
    promptHe: 'איזה מהמספרים הבאים הוא מספר ראשוני?',
    options: shuffle([String(prime), ...composites.map(String)]),
    correctAnswer: String(prime),
    hints: [
      'מספר ראשוני מתחלק רק ב-1 ובעצמו.',
      'בדקו אם המספרים האחרים מתחלקים ב-3, ב-5 או ב-7!',
    ],
    explanationSteps: [
      `המספרים ${composites.join(', ')} הם פריקים (יש להם מחלקים נוספים כמו 3, 5 או 7).`,
      `למספר ${prime} יש בדיוק שני מחלקים: 1 ו-${prime}, ולכן הוא ראשוני!`,
    ],
  };
}

function genPowers6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['pow', 'sqrt', 'pow-ops']);
  if (mode === 'pow') {
    const pairs: [number, number][] =
      difficulty === 'basic'
        ? [
            [2, 3],
            [3, 2],
            [5, 2],
            [10, 2],
            [10, 3],
          ]
        : difficulty === 'challenge'
          ? [
              [2, 5],
              [3, 4],
              [4, 3],
              [5, 3],
              [10, 4],
              [10, 3],
            ]
          : [
              [2, 4],
              [2, 5],
              [3, 3],
              [4, 3],
              [5, 3],
              [10, 3],
              [6, 2],
            ];
    const [base, exp] = pick(pairs);
    const ans = Math.pow(base, exp);
    const sup = exp === 2 ? '²' : exp === 3 ? '³' : exp === 4 ? '⁴' : '⁵';
    // R2-14: Real student-mistake distractors (especially for powers of 10: 10³ vs 30, 100, 10000)
    const optSet = new Set<string>([String(ans)]);
    const candidates =
      base === 10
        ? [base * exp, Math.pow(10, exp - 1), Math.pow(10, exp + 1), Math.pow(10, exp) * 2]
        : [
            base * exp,
            Math.pow(base, Math.max(1, exp - 1)),
            Math.pow(exp, base),
            Math.pow(base, exp + 1),
            ans + base,
            Math.max(1, ans - base),
          ];
    for (const c of candidates) {
      if (optSet.size < 4 && c > 0 && Number.isFinite(c)) optSet.add(String(c));
    }
    let bump = 1;
    while (optSet.size < 4) optSet.add(String(ans + bump++ * base));

    return {
      id: uid('m6pw'),
      topicId: 'math-powers-6',
      subject: 'math',
      grade: 6,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'pow',
      promptHe: 'מהו הערך של החזקה הבאה?',
      stimulus: `${base}${sup} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(Array.from(optSet)),
      correctAnswer: String(ans),
      hints: [
        `זהירות: ${base}${sup} אינו ${base} × ${exp}, אלא כפל של ${base} בעצמו ${exp} פעמים!`,
        `כתבו את התרגיל המלא: ${Array(exp).fill(base).join(' × ')}.`,
      ],
      explanationSteps: [
        `הבסיס הוא ${base} והמעריך הוא ${exp}.`,
        `לכן: ${Array(exp).fill(base).join(' × ')} = ${ans}.`,
      ],
    };
  }
  if (mode === 'sqrt') {
    const r = difficulty === 'basic' ? randInt(3, 9) : difficulty === 'challenge' ? randInt(8, 15) : randInt(4, 12);
    const sq = r * r;
    return {
      id: uid('m6sq'),
      topicId: 'math-powers-6',
      subject: 'math',
      grade: 6,
      strand: 'numbers',
      kind: 'numeric-input',
      subSkill: 'sqrt',
      promptHe: 'חשבו את השורש הריבועי:',
      stimulus: `√${sq} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: String(r),
      hints: [
        `איזה מספר כפול עצמו שווה ל-${sq}?`,
        'למשל: √25 = 5 כי 5 × 5 = 25, ו-√100 = 10 כי 10 × 10 = 100. העריכו בין אילו ריבועים מוכרים המספר נמצא!',
      ],
      explanationSteps: [`מכיוון ש-${r} × ${r} = ${sq}, השורש הריבועי √${sq} שווה ל-${r}.`],
    };
  }
  const a = randInt(2, difficulty === 'challenge' ? 7 : 5);
  const b = randInt(2, 5);
  const c = randInt(3, difficulty === 'challenge' ? 14 : 10);
  const ans = a * a + b * c;
  return {
    id: uid('m6po'),
    topicId: 'math-powers-6',
    subject: 'math',
    grade: 6,
    strand: 'numbers',
    kind: 'numeric-input',
    subSkill: 'pow-ops',
    promptHe: 'פתרו לפי סדר פעולות (חזקה קודמת לכפל וחיבור!):',
    stimulus: `${a}² + ${b} × ${c} = ?`,
    stimulusDir: 'ltr',
    correctAnswer: String(ans),
    hints: [
      'סדר הפעולות: קודם פותרים את החזקה, אחר כך את הכפל, ורק בסוף את החיבור!',
      'למשל: ב-3² + 2 × 5 מחשבים קודם 3² = 9, אחר כך 2 × 5 = 10, ובסוף מחברים.',
    ],
    explanationSteps: [
      `שלב 1 (חזקה): ${a}² = ${a * a}.`,
      `שלב 2 (כפל): ${b} × ${c} = ${b * c}.`,
      `שלב 3 (חיבור): ${a * a} + ${b * c} = ${ans}.`,
    ],
  };
}

// ---------------------------------------------------------------------------
// STRAND 2: FRACTIONS, DECIMALS & PERCENTAGES
// ---------------------------------------------------------------------------

function genFracIntro4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['visual-pie', 'compare', 'equiv'])
      : difficulty === 'challenge'
        ? pick(['compare', 'mixed-improper', 'simplify'])
        : pick(['visual-pie', 'compare', 'equiv', 'mixed-improper', 'simplify']));

  if (mode === 'mixed-improper') {
    const toMixed = Math.random() > 0.4;
    const cases: { whole: number; num: number; den: number }[] =
      difficulty === 'basic'
        ? [
            { whole: 1, num: 1, den: 2 },
            { whole: 1, num: 1, den: 4 },
            { whole: 1, num: 3, den: 4 },
            { whole: 2, num: 1, den: 3 },
          ]
        : [
            { whole: 1, num: 3, den: 4 },
            { whole: 2, num: 1, den: 3 },
            { whole: 2, num: 3, den: 5 },
            { whole: 3, num: 1, den: 4 },
            { whole: 2, num: 2, den: 5 },
            { whole: 3, num: 2, den: 3 },
            { whole: 2, num: 5, den: 6 },
          ];
    const c = pick(cases);
    const impNum = c.whole * c.den + c.num;
    const mixedStr = `${c.whole} ${c.num}/${c.den}`;
    const impStr = `${impNum}/${c.den}`;

    if (toMixed) {
      const optList: string[] = [mixedStr];
      const usedVals = new Set<string>([(impNum / c.den).toFixed(6)]);
      const cands: [number, number, number][] = [
        [c.whole + 1, c.num, c.den],
        [c.whole > 1 ? c.whole - 1 : c.whole + 2, c.num, c.den],
        [c.whole, Math.max(1, c.den - c.num), c.den],
        [c.whole, (c.num % Math.max(1, c.den - 1)) + 1, c.den],
        [c.whole, 1, c.den === 2 ? 4 : 2],
        [c.whole, 3, 4],
        [c.whole + 1, 1, c.den === 2 ? 4 : 2],
      ];
      for (const [w, n, d] of cands) {
        if (optList.length >= 4) break;
        if (n >= d) continue;
        const valKey = ((w * d + n) / d).toFixed(6);
        const label = `${w} ${n}/${d}`;
        if (usedVals.has(valKey) || optList.includes(label)) continue;
        usedVals.add(valKey);
        optList.push(label);
      }
      return {
        id: uid('m4mi'),
        topicId: 'math-frac-intro-4',
        subject: 'math',
        grade: 4,
        strand: 'fractions',
        kind: 'multiple-choice',
        subSkill: 'mixed-improper',
        promptHe: `הפכו את השבר המדומה ${impStr} למספר מעורב:`,
        stimulus: `${impStr} = ?`,
        stimulusDir: 'ltr',
        options: shuffle(optList),
        correctAnswer: mixedStr,
        hints: [
          'שואלים: כמה שלמים מלאים (כפולות של המכנה) נכנסים בתוך המונה, וכמה נשאר בשארית?',
          'למשל: ב-7/4 נכנס 4 אחד שלם ונשאר 3 — לכן 7/4 = 1 3/4.',
        ],
        explanationSteps: [
          `מחלקים את המונה במכנה: ${impNum} ÷ ${c.den} = ${c.whole} ושארית ${c.num}.`,
          `לכן ${impStr} = ${mixedStr}.`,
        ],
      };
    }

    const optList: string[] = [impStr];
    const usedVals = new Set<string>([(impNum / c.den).toFixed(6)]);
    const cands: [number, number][] = [
      [c.whole + c.num, c.den],
      [c.whole * c.num + c.den, c.den],
      [impNum + 1, c.den],
      [Math.max(1, impNum - 1), c.den],
      [impNum + 2, c.den],
    ];
    for (const [n, d] of cands) {
      if (optList.length >= 4) break;
      const valKey = (n / d).toFixed(6);
      const label = `${n}/${d}`;
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m4im'),
      topicId: 'math-frac-intro-4',
      subject: 'math',
      grade: 4,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'mixed-improper',
      promptHe: `הפכו את המספר המעורב ${mixedStr} לשבר מדומה:`,
      stimulus: `${mixedStr} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: impStr,
      hints: [
        'כופלים את המספר השלם במכנה, מוסיפים את המונה — והמכנה נשאר אותו דבר!',
        'למשל: 2 1/4 = (2 × 4 + 1)/4 = 9/4.',
      ],
      explanationSteps: [
        `מונה השבר המדומה: ${c.whole} × ${c.den} + ${c.num} = ${impNum}.`,
        `המכנה נשאר ${c.den}, ולכן ${mixedStr} = ${impStr}.`,
      ],
    };
  }

  if (mode === 'simplify') {
    const pairs: [number, number, number][] =
      difficulty === 'challenge'
        ? [
            [2, 3, 4],
            [3, 4, 4],
            [2, 5, 3],
            [3, 5, 3],
            [4, 5, 3],
            [3, 8, 2],
            [5, 6, 3],
          ]
        : [
            [1, 2, 3],
            [1, 3, 3],
            [2, 3, 2],
            [3, 4, 2],
            [2, 5, 2],
            [3, 4, 3],
            [2, 3, 3],
          ];
    const [sn, sd, k] = pick(pairs);
    const num = sn * k;
    const den = sd * k;
    const ans = `${sn}/${sd}`;
    const optList: string[] = [ans];
    const usedVals = new Set<string>([(sn / sd).toFixed(6)]);
    const cands: [number, number][] = [
      [Math.max(1, num - k), Math.max(2, den - k)],
      [sn, sd + 1],
      [sn + 1, sd + 1],
      [Math.max(1, sn - 1), sd],
      [sn + 1, sd],
      [sn, sd + 2],
    ];
    for (const [cn, cd] of cands) {
      if (optList.length >= 4) break;
      if (cn <= 0 || cd <= cn) continue;
      const valKey = (cn / cd).toFixed(6);
      const label = `${cn}/${cd}`;
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m4sm'),
      topicId: 'math-frac-intro-4',
      subject: 'math',
      grade: 4,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'simplify',
      promptHe: `צמצמו את השבר ${num}/${den} לצורתו הפשוטה ביותר:`,
      stimulus: `${num}/${den} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ans,
      hints: [
        'בצמצום שבר מחלקים גם את המונה וגם את המכנה באותו מספר משותף (גדול מ-1)!',
        'למשל: 6/8 מצטמצם בחילוק ב-2 ל-3/4 (כי 6 ÷ 2 = 3 ו-8 ÷ 2 = 4).',
      ],
      explanationSteps: [
        `נחלק גם את המונה וגם את המכנה ב-${k}:`,
        `${num} ÷ ${k} = ${sn} | ${den} ÷ ${k} = ${sd}.`,
        `לכן השבר המצומצם הוא ${ans}.`,
      ],
    };
  }

  if (mode === 'visual-pie') {
    const den = pick(difficulty === 'basic' ? [4, 5, 6] : [4, 5, 6, 8]);
    const num = randInt(1, den - 1);
    const ans = `${num}/${den}`;
    const optList: string[] = [ans];
    const usedVals = new Set<string>([(num / den).toFixed(6)]);
    const cands: [number, number][] = [
      [den - num, den],
      [num, den + 2],
      [Math.min(den - 1, num + 1), den],
      [Math.max(1, num - 1), den],
      [num, den + 1],
      [num + 1, den + 2],
    ];
    for (const [cn, cd] of cands) {
      if (optList.length >= 4) break;
      if (cn <= 0 || cd <= cn) continue;
      const valKey = (cn / cd).toFixed(6);
      const label = `${cn}/${cd}`;
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m4fp'),
      topicId: 'math-frac-intro-4',
      subject: 'math',
      grade: 4,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'visual-pie',
      promptHe: 'איזה שבר מייצג את החלק הצבוע בעיגול?',
      diagram: { type: 'fraction-pie', data: { num, den } },
      options: shuffle(optList),
      correctAnswer: ans,
      hints: [
        'ספרו לכמה חלקים שווים מחולק העיגול (זה המכנה — למטה).',
        'ספרו כמה חלקים צבועים (זה המונה — למעלה).',
      ],
      explanationSteps: [
        `העיגול מחולק ל-${den} חלקים שווים → המכנה הוא ${den}.`,
        `צבועים ${num} חלקים → המונה הוא ${num}.`,
        `לכן השבר הצבוע הוא ${num}/${den}.`,
      ],
    };
  }

  if (mode === 'compare') {
    if (difficulty === 'challenge') {
      // Cross-denominator / benchmark to 1/2 comparison without spoiling bar!
      const pairPool: { l: [number, number]; r: [number, number]; ans: '>' | '<' | '=' }[] = [
        { l: [3, 4], r: [2, 3], ans: '>' },
        { l: [2, 5], r: [3, 4], ans: '<' },
        { l: [3, 5], r: [1, 2], ans: '>' },
        { l: [3, 8], r: [1, 2], ans: '<' },
        { l: [2, 3], r: [4, 6], ans: '=' },
        { l: [3, 4], r: [5, 8], ans: '>' },
        { l: [5, 12], r: [1, 2], ans: '<' },
      ];
      const p = pick(pairPool);
      const fLeft = `${p.l[0]}/${p.l[1]}`;
      const fRight = `${p.r[0]}/${p.r[1]}`;
      return {
        id: uid('m4fcc'),
        topicId: 'math-frac-intro-4',
        subject: 'math',
        grade: 4,
        strand: 'fractions',
        kind: 'multiple-choice',
        subSkill: 'compare',
        promptHe: 'איזה סימן מתאים בין שני השברים? (קוראים משמאל לימין)',
        stimulus: `${fLeft}   ☐   ${fRight}`,
        stimulusDir: 'ltr',
        options: ['>', '<', '='],
        correctAnswer: p.ans,
        hints: [
          'אפשר להשוות כל שבר לחצי (1/2) או להרחיב את שני השברים למכנה משותף!',
          'למשל: 3/4 גדול מחצי, ואילו 2/5 קטן מחצי — לכן 3/4 > 2/5.',
        ],
        explanationSteps: [
          `נשווה בין ${fLeft} ל-${fRight} בעזרת מכנה משותף או השוואה לחצי:`,
          `לכן ${fLeft} ${p.ans} ${fRight}.`,
        ],
      };
    }

    const num = randInt(1, 3);
    const d1 = pick([4, 5, 6]);
    const d2 = d1 + pick([2, 3]);
    const leftBigger = Math.random() > 0.5;
    const fLeft = leftBigger ? `${num}/${d1}` : `${num}/${d2}`;
    const fRight = leftBigger ? `${num}/${d2}` : `${num}/${d1}`;
    const ans = leftBigger ? '>' : '<';
    // R2-25: Only show fraction-bar diagram on 'basic' difficulty so standard/challenge students reason mathematically!
    return {
      id: uid('m4fc'),
      topicId: 'math-frac-intro-4',
      subject: 'math',
      grade: 4,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'compare',
      promptHe: 'איזה סימן מתאים בין שני השברים? (קוראים משמאל לימין)',
      stimulus: `${fLeft}   ☐   ${fRight}`,
      stimulusDir: 'ltr',
      ...(difficulty === 'basic'
        ? {
            diagram: {
              type: 'fraction-bar' as const,
              data: {
                left: { num, den: leftBigger ? d1 : d2 },
                right: { num, den: leftBigger ? d2 : d1 },
              },
            },
          }
        : {}),
      options: ['>', '<', '='],
      correctAnswer: ans,
      hints: [
        'לשני השברים יש אותו מונה! השוו את גודל החלקים (המכנים).',
        'ככל שמחלקים שלם ליותר חלקים (מכנה גדול יותר), כל פרוסה נהיית קטנה יותר!',
      ],
      explanationSteps: [
        `לשני השברים אותו מונה (${num}).`,
        `חלוקה ל-${d1} חלקים נותנת חלקים גדולים יותר מחלוקה ל-${d2} חלקים.`,
        `לכן ${fLeft} ${ans} ${fRight}.`,
      ],
    };
  }

  const basePairs: [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [2, 5],
  ];
  const [n, d] = pick(basePairs);
  const k = randInt(2, 4);
  const ans = `${n * k}/${d * k}`;
  return {
    id: uid('m4fe'),
    topicId: 'math-frac-intro-4',
    subject: 'math',
    grade: 4,
    strand: 'fractions',
    kind: 'multiple-choice',
    subSkill: 'equiv',
    promptHe: `איזה מהשברים הבאים שווה בערכו לשבר ${n}/${d}?`,
    stimulus: `${n}/${d} = ?`,
    stimulusDir: 'ltr',
    options: shuffle([ans, `${n * k}/${d}`, `${n + k}/${d + k}`, `${n}/${d * k}`]),
    correctAnswer: ans,
    hints: [
      'כדי לקבל שבר שווה (הרחבה), כופלים גם את המונה וגם את המכנה באותו מספר!',
      'זהירות: חיבור של אותו מספר למונה ולמכנה אינו שומר על ערך השבר (למשל: 1/2 = 2/4 = 3/6).',
    ],
    explanationSteps: [
      `נרחיב את השבר ${n}/${d} פי ${k}:`,
      `מונה: ${n} × ${k} = ${n * k} | מכנה: ${d} × ${k} = ${d * k}.`,
      `לכן ${n}/${d} = ${ans}.`,
    ],
  };
}

function genFracAddSub5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['same-den', 'diff-den'])
      : difficulty === 'challenge'
        ? pick(['sub-diff-den', 'mixed-addsub'])
        : pick(['same-den', 'diff-den', 'sub-diff-den', 'mixed-addsub']));

  if (mode === 'mixed-addsub') {
    const cases: {
      w1: number;
      n1: number;
      d1: number;
      op: '+' | '-';
      w2: number;
      n2: number;
      d2: number;
      ansW: number;
      ansN: number;
      ansD: number;
      note: string;
    }[] =
      difficulty === 'challenge'
        ? [
            // Subtraction with borrowing (פריטת שלם!)
            { w1: 3, n1: 1, d1: 4, op: '-', w2: 1, n2: 3, d2: 4, ansW: 1, ansN: 1, ansD: 2, note: 'פורטים שלם אחד: 3 1/4 = 2 5/4, ואז 2 5/4 - 1 3/4 = 1 2/4 = 1 1/2' },
            { w1: 4, n1: 1, d1: 3, op: '-', w2: 1, n2: 2, d2: 3, ansW: 2, ansN: 2, ansD: 3, note: 'פורטים שלם אחד: 4 1/3 = 3 4/3, ואז 3 4/3 - 1 2/3 = 2 2/3' },
            { w1: 5, n1: 1, d1: 6, op: '-', w2: 2, n2: 5, d2: 6, ansW: 2, ansN: 1, ansD: 3, note: 'פורטים שלם אחד: 5 1/6 = 4 7/6, ואז 4 7/6 - 2 5/6 = 2 2/6 = 2 1/3' },
            { w1: 2, n1: 3, d1: 4, op: '+', w2: 1, n2: 1, d2: 2, ansW: 4, ansN: 1, ansD: 4, note: 'מכנה משותף 4: 2 3/4 + 1 2/4 = 3 5/4 = 4 1/4' },
          ]
        : [
            { w1: 2, n1: 1, d1: 4, op: '+', w2: 1, n2: 2, d2: 4, ansW: 3, ansN: 3, ansD: 4, note: 'מחברים שלמים (2 + 1 = 3) ושברים (1/4 + 2/4 = 3/4)' },
            { w1: 3, n1: 4, d1: 5, op: '-', w2: 1, n2: 2, d2: 5, ansW: 2, ansN: 2, ansD: 5, note: 'מחסרים שלמים (3 - 1 = 2) ושברים (4/5 - 2/5 = 2/5)' },
            { w1: 2, n1: 1, d1: 2, op: '+', w2: 1, n2: 1, d2: 4, ansW: 3, ansN: 3, ansD: 4, note: 'מכנה משותף 4: 2 2/4 + 1 1/4 = 3 3/4' },
            { w1: 3, n1: 1, d1: 2, op: '-', w2: 1, n2: 1, d2: 4, ansW: 2, ansN: 1, ansD: 4, note: 'מכנה משותף 4: 3 2/4 - 1 1/4 = 2 1/4' },
            { w1: 4, n1: 5, d1: 6, op: '-', w2: 2, n2: 1, d2: 3, ansW: 2, ansN: 1, ansD: 2, note: 'מכנה משותף 6: 4 5/6 - 2 2/6 = 2 3/6 = 2 1/2' },
          ];
    const c = pick(cases);
    const ans = `${c.ansW} ${c.ansN}/${c.ansD}`;
    const ansVal = c.ansW + c.ansN / c.ansD;
    const optList: string[] = [ans];
    const usedVals = new Set<string>([ansVal.toFixed(6)]);
    const cands: [number, number, number][] = [
      [c.ansW + 1, c.ansN, c.ansD],
      [c.ansW > 1 ? c.ansW - 1 : c.ansW + 2, c.ansN, c.ansD],
      [c.ansW, Math.max(1, c.ansD - c.ansN), c.ansD],
      [c.ansW, (c.ansN % Math.max(1, c.ansD - 1)) + 1, c.ansD],
      [c.ansW, 1, c.ansD === 2 ? 4 : 2],
      [c.ansW, 3, 4],
      [c.ansW + 1, 1, c.ansD === 2 ? 4 : 2],
      [c.ansW + 2, 1, 4],
    ];
    for (const [w, n, d] of cands) {
      if (optList.length >= 4) break;
      if (n >= d) continue;
      const [sn, sd] = simplifyFrac(n, d);
      if (sd === 1) continue;
      const valKey = (w + sn / sd).toFixed(6);
      const label = `${w} ${sn}/${sd}`;
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m5fm'),
      topicId: 'math-frac-addsub-5',
      subject: 'math',
      grade: 5,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'mixed-addsub',
      promptHe: `חשבו את תרגיל המספרים המעורבים (${c.op === '+' ? 'חיבור' : 'חיסור'}):`,
      stimulus: `${c.w1} ${c.n1}/${c.d1} ${c.op} ${c.w2} ${c.n2}/${c.d2} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ans,
      hints: [
        'מתאימים קודם למכנה משותף אם המכנים שונים, ואז מטפלים בשלמים ובשברים!',
        c.op === '-'
          ? 'אם השבר הראשון קטן מהשבר השני, פורטים שלם אחד לשבר (למשל: 3 1/4 = 2 5/4) ורק אז מחסרים!'
          : 'אם סכום השברים גדול משלם, ממירים שלם נוסף ומוסיפים לשלמים (וצמצמו בסוף אם אפשר)!',
      ],
      explanationSteps: [c.note, `לכן התוצאה היא ${ans}.`],
    };
  }

  if (mode === 'sub-diff-den') {
    const cases: { n1: number; d1: number; n2: number; d2: number; lcm: number }[] = [
      { n1: 5, d1: 6, n2: 1, d2: 3, lcm: 6 },
      { n1: 3, d1: 4, n2: 1, d2: 8, lcm: 8 },
      { n1: 7, d1: 10, n2: 2, d2: 5, lcm: 10 },
      { n1: 2, d1: 3, n2: 1, d2: 6, lcm: 6 },
      { n1: 5, d1: 8, n2: 1, d2: 4, lcm: 8 },
      { n1: 7, d1: 12, n2: 1, d2: 4, lcm: 12 },
      { n1: 3, d1: 4, n2: 1, d2: 3, lcm: 12 },
    ];
    const c = pick(cases);
    const e1 = c.n1 * (c.lcm / c.d1);
    const e2 = c.n2 * (c.lcm / c.d2);
    const diffN = e1 - e2;
    const [sn, sd] = simplifyFrac(diffN, c.lcm);
    const ans = `${sn}/${sd}`;
    const raw = `${diffN}/${c.lcm}`;
    const optList: string[] = [ans];
    const usedVals = new Set<string>([(sn / sd).toFixed(6)]);
    const cands: [number, number][] = [
      [Math.max(1, Math.abs(c.n1 - c.n2)), Math.max(2, Math.abs(c.d1 - c.d2))],
      [diffN + 1, c.lcm],
      [Math.max(1, diffN - 1), c.lcm],
      [e1 + e2, c.lcm],
      [sn + 1, sd + 1],
      [sn, sd + 1],
    ];
    for (const [cn, cd] of cands) {
      if (optList.length >= 4) break;
      if (cn <= 0 || cd <= 0) continue;
      const [rn, rd] = simplifyFrac(cn, cd);
      const valKey = (rn / rd).toFixed(6);
      const label = rd === 1 ? String(rn) : `${rn}/${rd}`;
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m5fs'),
      topicId: 'math-frac-addsub-5',
      subject: 'math',
      grade: 5,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'sub-diff-den',
      promptHe: 'מצאו מכנה משותף וחסרו את השברים (צמצמו במידת האפשר):',
      stimulus: `${c.n1}/${c.d1} - ${c.n2}/${c.d2} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ans,
      acceptedAnswers: [ans, raw],
      hints: [
        'אי אפשר לחסר שברים עם מכנים שונים לפני שמוצאים מכנה משותף!',
        'למשל: 3/4 - 1/2 = 3/4 - 2/4 = 1/4. הרחיבו למכנה משותף וחסרו רק את המונים!',
      ],
      explanationSteps: [
        `מכנה משותף ל-${c.d1} ול-${c.d2} הוא ${c.lcm}.`,
        `נרחיב: ${c.n1}/${c.d1} = ${e1}/${c.lcm}, ו-${c.n2}/${c.d2} = ${e2}/${c.lcm}.`,
        `נחסר מונים: ${e1}/${c.lcm} - ${e2}/${c.lcm} = ${raw}${raw !== ans ? ` (= ${ans})` : ''}.`,
      ],
    };
  }

  if (mode === 'same-den') {
    const den = pick([6, 8, 9, 10, 12]);
    const n1 = randInt(1, Math.floor(den / 2));
    const n2 = randInt(1, den - n1 - 1);
    const sumN = n1 + n2;
    const [sn, sd] = simplifyFrac(sumN, den);
    const ans = sd === 1 ? String(sn) : `${sumN}/${den}`;
    const accepted = [ans, `${sn}/${sd}`];
    const optList: string[] = [ans];
    const usedVals = new Set<string>([(sumN / den).toFixed(6)]);
    for (const [cn, cd] of [
      [sumN, den * 2],
      [Math.max(1, sumN - 1), den],
      [sumN + 1, den],
      [sumN + 2, den],
    ] as [number, number][]) {
      if (optList.length >= 4) break;
      const valKey = (cn / cd).toFixed(6);
      const label = `${cn}/${cd}`;
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m5fa'),
      topicId: 'math-frac-addsub-5',
      subject: 'math',
      grade: 5,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'same-den',
      promptHe: 'חשבו את סכום השברים:',
      stimulus: `${n1}/${den} + ${n2}/${den} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ans,
      acceptedAnswers: accepted,
      hints: [
        'המכנים כבר שווים! מחברים רק את המונים והמכנה נשאר זהה.',
        'למשל: 2/7 + 3/7 = 5/7 (לא מחברים את המכנים!).',
      ],
      explanationSteps: [
        `מכיוון שהמכנה המשותף הוא ${den}, מחברים את המונים בלבד: ${n1} + ${n2} = ${sumN}.`,
        `מתקבל ${sumN}/${den}${sn !== sumN ? ` (ואחרי צמצום: ${sn}/${sd})` : ''}.`,
      ],
    };
  }

  const cases: { n1: number; d1: number; n2: number; d2: number; lcm: number }[] = [
    { n1: 1, d1: 2, n2: 1, d2: 4, lcm: 4 },
    { n1: 1, d1: 2, n2: 1, d2: 6, lcm: 6 },
    { n1: 1, d1: 3, n2: 1, d2: 6, lcm: 6 },
    { n1: 2, d1: 3, n2: 1, d2: 6, lcm: 6 },
    { n1: 1, d1: 4, n2: 3, d2: 8, lcm: 8 },
    { n1: 2, d1: 5, n2: 3, d2: 10, lcm: 10 },
    { n1: 1, d1: 2, n2: 1, d2: 3, lcm: 6 },
  ];
  const c = pick(cases);
  const e1 = c.n1 * (c.lcm / c.d1);
  const e2 = c.n2 * (c.lcm / c.d2);
  const sumN = e1 + e2;
  const [sn, sd] = simplifyFrac(sumN, c.lcm);
  const ans = `${sn}/${sd}`;
  const raw = `${sumN}/${c.lcm}`;
  const optList: string[] = [raw];
  const usedVals = new Set<string>([(sumN / c.lcm).toFixed(6)]);
  for (const [cn, cd] of [
    [c.n1 + c.n2, c.d1 + c.d2],
    [sumN + 1, c.lcm],
    [Math.max(1, sumN - 1), c.lcm],
    [sumN + 2, c.lcm],
  ] as [number, number][]) {
    if (optList.length >= 4) break;
    const valKey = (cn / cd).toFixed(6);
    const label = `${cn}/${cd}`;
    if (usedVals.has(valKey) || optList.includes(label)) continue;
    usedVals.add(valKey);
    optList.push(label);
  }
  return {
    id: uid('m5fd'),
    topicId: 'math-frac-addsub-5',
    subject: 'math',
    grade: 5,
    strand: 'fractions',
    kind: 'multiple-choice',
    subSkill: 'diff-den',
    promptHe: 'מצאו מכנה משותף וחברו את השברים:',
    stimulus: `${c.n1}/${c.d1} + ${c.n2}/${c.d2} = ?`,
    stimulusDir: 'ltr',
    options: shuffle(optList),
    correctAnswer: raw,
    acceptedAnswers: [raw, ans],
    hints: [
      `המכנים שונים (${c.d1} ו-${c.d2}). מצאו כפולה משותפת לשניהם בתור מכנה משותף!`,
      'למשל: כדי לחבר 1/2 + 1/4 מרחיבים את 1/2 ל-2/4 ואז מחברים רק את המונים.',
    ],
    explanationSteps: [
      `מכנה משותף ל-${c.d1} ול-${c.d2} הוא ${c.lcm}.`,
      `נרחיב: ${c.n1}/${c.d1} = ${e1}/${c.lcm}, ו-${c.n2}/${c.d2} = ${e2}/${c.lcm}.`,
      `נחבר: ${e1}/${c.lcm} + ${e2}/${c.lcm} = ${sumN}/${c.lcm}${sn !== sumN ? ` (= ${ans})` : ''}.`,
    ],
  };
}

function genDecimals5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['add', 'numberline'])
      : difficulty === 'challenge'
        ? pick(['compare', 'sub'])
        : pick(['add', 'sub', 'compare', 'numberline']));

  if (mode === 'compare') {
    const pairs: { a: string; b: string; ans: '>' | '<' | '='; note: string }[] = [
      { a: '0.4', b: '0.35', ans: '>', note: '0.4 = 0.40, ו-40 מאיות גדולות מ-35 מאיות' },
      { a: '0.35', b: '0.4', ans: '<', note: '0.4 = 0.40, ולכן 0.35 קטן מ-0.40' },
      { a: '1.2', b: '1.19', ans: '>', note: '1.2 = 1.20, ו-20 מאיות גדולות מ-19 מאיות' },
      { a: '0.5', b: '0.48', ans: '>', note: '0.5 = 0.50, ולכן 0.50 > 0.48' },
      { a: '2.3', b: '2.30', ans: '=', note: 'אפס בסוף מספר עשרוני אינו משנה את ערכו: 2.3 = 2.30' },
      { a: '0.68', b: '0.7', ans: '<', note: '0.7 = 0.70, ולכן 0.68 < 0.70' },
      { a: '3.09', b: '3.1', ans: '<', note: '3.1 = 3.10, ולכן 3.09 < 3.10' },
    ];
    const p = pick(pairs);
    return {
      id: uid('m5dcm'),
      topicId: 'math-decimals-5',
      subject: 'math',
      grade: 5,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'compare',
      promptHe: 'איזה סימן מתאים בין שני המספרים העשרוניים? (קוראים משמאל לימין)',
      stimulus: `${p.a}   ☐   ${p.b}`,
      stimulusDir: 'ltr',
      options: ['>', '<', '='],
      correctAnswer: p.ans,
      hints: [
        'זהירות מהמלכודת: יותר ספרות אחרי הנקודה לא אומר שהמספר גדול יותר!',
        'השוו את מספר הספרות אחרי הנקודה בעזרת 0 בסוף (למשל: 0.5 = 0.50) והשוו עשיריות ואז מאיות!',
      ],
      explanationSteps: [p.note, `לכן ${p.a} ${p.ans} ${p.b}.`],
    };
  }

  if (mode === 'sub') {
    const aTenths = difficulty === 'challenge' ? randInt(41, 89) : randInt(25, 68);
    const a = aTenths / 10;
    const bHundredths = randInt(115, Math.min(aTenths * 10 - 35, 385));
    const b = bHundredths / 100;
    const ans = Number((a - b).toFixed(2));
    return {
      id: uid('m5dcs'),
      topicId: 'math-decimals-5',
      subject: 'math',
      grade: 5,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'sub',
      promptHe: 'חשבו את ההפרש (יישרו נקודה מתחת לנקודה והוסיפו 0 בסוף במידת הצורך!):',
      stimulus: `${a.toFixed(1)} - ${b.toFixed(2)} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: String(ans),
      acceptedAnswers: [ans.toFixed(2), String(ans)],
      hints: [
        'הוסיפו 0 בסוף המספר הראשון כדי שלשני המספרים יהיו שתי ספרות אחרי הנקודה!',
        'למשל: 4.2 - 1.35 כותבים בתור 4.20 - 1.35 ומחסרים עמודה-עמודה עם פריטה.',
      ],
      explanationSteps: [
        `נכתוב ${a.toFixed(1)} כ-${a.toFixed(2)} וניישר נקודה מתחת לנקודה.`,
        `${a.toFixed(2)} - ${b.toFixed(2)} = ${ans.toFixed(2)}.`,
      ],
    };
  }

  if (mode === 'add') {
    const a = randInt(12, 68) / 10;
    const b = randInt(15, 45) / 100 + randInt(1, 3);
    const ans = Number((a + b).toFixed(2));
    return {
      id: uid('m5dc'),
      topicId: 'math-decimals-5',
      subject: 'math',
      grade: 5,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'add',
      promptHe: 'חשבו את הסכום (זכרו ליישר נקודה מתחת לנקודה!):',
      stimulus: `${a.toFixed(1)} + ${b.toFixed(2)} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: String(ans),
      acceptedAnswers: [ans.toFixed(2), String(ans)],
      hints: [
        'הוסיפו 0 בסוף המספר עם ספרה אחת אחרי הנקודה — אפס בסוף אינו משנה את הערך!',
        'למשל: 2.4 + 1.35 = 2.40 + 1.35 = 3.75 (מחברים שלמים לחוד ועשיריות/מאיות לחוד).',
      ],
      explanationSteps: [
        `נכתוב ${a.toFixed(1)} כ-${a.toFixed(2)} ונחבר נקודה מתחת לנקודה.`,
        `${a.toFixed(2)} + ${b.toFixed(2)} = ${ans.toFixed(2)}.`,
      ],
    };
  }

  const start = randInt(1, 5);
  const tenths = randInt(2, 8);
  const val = Number((start + tenths / 10).toFixed(1));
  const optSet = new Set<string>([val.toFixed(1)]);
  for (const cand of [
    `${start}.0${tenths}`,
    (start + (tenths + 1) / 10).toFixed(1),
    (start + (tenths - 1) / 10).toFixed(1),
    (start + (10 - tenths) / 10).toFixed(1),
    (start + 1 + tenths / 10).toFixed(1),
  ]) {
    if (optSet.size < 4) optSet.add(cand);
  }
  return {
    id: uid('m5nl'),
    topicId: 'math-decimals-5',
    subject: 'math',
    grade: 5,
    strand: 'fractions',
    kind: 'multiple-choice',
    subSkill: 'numberline',
    promptHe: 'איזה מספר עשרוני מסומן בנקודה המודגשת על ציר המספרים?',
    diagram: { type: 'number-line', data: { min: start, max: start + 1, value: val, steps: 10 } },
    options: shuffle(Array.from(optSet)),
    correctAnswer: val.toFixed(1),
    hints: [
      `הקטע שבין ${start} ל-${start + 1} מחולק ל-10 קפיצות שוות — כל קפיצה היא עשירית (0.1).`,
      `ספרו כמה קפיצות יש מ-${start} עד לנקודה המודגשת.`,
    ],
    explanationSteps: [
      `כל שנתה קטנה על הציר היא 0.1.`,
      `הנקודה נמצאת ${tenths} קפיצות מימין ל-${start}, ולכן הערך שלה הוא ${val.toFixed(1)}.`,
    ],
  };
}

function genFracMulDiv6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['mul', 'div'])
      : difficulty === 'challenge'
        ? pick(['div', 'mixed-mul'])
        : pick(['mul', 'div', 'mixed-mul']));

  if (mode === 'mixed-mul') {
    const cases: { w: number; n1: number; d1: number; n2: number; d2: number }[] = [
      { w: 1, n1: 1, d1: 2, n2: 4, d2: 5 },
      { w: 2, n1: 1, d1: 4, n2: 2, d2: 3 },
      { w: 1, n1: 2, d1: 3, n2: 3, d2: 4 },
      { w: 1, n1: 1, d1: 4, n2: 2, d2: 5 },
      { w: 2, n1: 1, d1: 2, n2: 3, d2: 5 },
      { w: 1, n1: 1, d1: 3, n2: 3, d2: 5 },
    ];
    const c = pick(cases);
    const impN = c.w * c.d1 + c.n1;
    const prodN = impN * c.n2;
    const prodD = c.d1 * c.d2;
    const [sn, sd] = simplifyFrac(prodN, prodD);
    const ans = formatFrac(sn, sd);
    const optList: string[] = [ans];
    const usedVals = new Set<string>([(sn / sd).toFixed(6)]);
    // Real student mistakes: multiplying only fraction part and keeping whole, or adding instead of multiplying
    const cands: [number, number][] = [
      [c.w * c.d1 * c.d2 + c.n1 * c.n2, c.d1 * c.d2],
      [impN * c.d2, c.d1 * c.n2],
      [sn + 1, sd],
      [Math.max(1, sn - 1), sd],
      [sn, sd + 1],
      [sn + 2, sd + 1],
    ];
    for (const [cn, cd] of cands) {
      if (optList.length >= 4) break;
      if (cn <= 0 || cd <= 0) continue;
      const [rn, rd] = simplifyFrac(cn, cd);
      const valKey = (rn / rd).toFixed(6);
      const label = formatFrac(rn, rd);
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m6fmx'),
      topicId: 'math-frac-muldiv-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'mixed-mul',
      promptHe: 'חשבו את המכפלה (הפכו קודם את המספר המעורב לשבר מדומה וצמצמו):',
      stimulus: `${c.w} ${c.n1}/${c.d1} × ${c.n2}/${c.d2} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ans,
      hints: [
        'שלב 1: הפכו את המספר המעורב לשבר מדומה (שלם × מכנה + מונה).',
        'שלב 2: כפלו מונה במונה ומכנה במכנה, וצמצמו לצורה הפשוטה ביותר!',
      ],
      explanationSteps: [
        `נהפוך לשבר מדומה: ${c.w} ${c.n1}/${c.d1} = ${impN}/${c.d1}.`,
        `נכפול: (${impN}/${c.d1}) × (${c.n2}/${c.d2}) = ${prodN}/${prodD} = ${ans}.`,
      ],
    };
  }

  if (mode === 'mul') {
    const n1 = randInt(1, 4);
    const d1 = randInt(n1 + 1, 6);
    const n2 = randInt(1, 4);
    const d2 = randInt(n2 + 1, 7);
    const [sn, sd] = simplifyFrac(n1 * n2, d1 * d2);
    const ans = formatFrac(sn, sd);
    const raw = `${n1 * n2}/${d1 * d2}`;
    const optList: string[] = [ans];
    const usedVals = new Set<string>([(sn / sd).toFixed(6)]);
    const candidates: [number, number][] = [
      [n1 + n2, d1 + d2],
      [n1 * d2, d1 * n2],
      [sn + 1, sd + 1],
      [sn + 1, sd],
      [Math.max(1, sn - 1), sd],
      [sn, sd + 1],
      [sn + 2, sd + 2],
      [sn + 1, sd + 2],
    ];
    for (const [cn, cd] of candidates) {
      if (optList.length >= 4) break;
      if (cn <= 0 || cd <= 0) continue;
      const [rn, rd] = simplifyFrac(cn, cd);
      const valKey = (rn / rd).toFixed(6);
      const label = formatFrac(rn, rd);
      if (usedVals.has(valKey) || optList.includes(label)) continue;
      usedVals.add(valKey);
      optList.push(label);
    }
    return {
      id: uid('m6fm'),
      topicId: 'math-frac-muldiv-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'mul',
      promptHe: 'חשבו את מכפלת השברים (וצמצמו במידת האפשר):',
      stimulus: `(${n1}/${d1}) × (${n2}/${d2}) = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ans,
      acceptedAnswers: [ans, raw],
      hints: [
        'בכפל שברים: מונה × מונה ומכנה × מכנה!',
        'למשל: (2/3) × (3/5) = 6/15 = 2/5 (זכרו לצמצם אם אפשר!).',
      ],
      explanationSteps: [
        `מונה × מונה: ${n1} × ${n2} = ${n1 * n2}.`,
        `מכנה × מכנה: ${d1} × ${d2} = ${d1 * d2}.`,
        `מתקבל ${raw}${raw !== ans ? `, ולאחר צמצום: ${ans}` : ''}.`,
      ],
    };
  }

  // R2-14: Uniform fraction/integer format, diversified answers (not mostly '2'), real student-mistake distractors!
  const cases: { n1: number; d1: number; n2: number; d2: number }[] = [
    { n1: 3, d1: 4, n2: 1, d2: 2 }, // 3/2
    { n1: 2, d1: 3, n2: 1, d2: 2 }, // 4/3
    { n1: 5, d1: 6, n2: 1, d2: 2 }, // 5/3
    { n1: 5, d1: 8, n2: 1, d2: 4 }, // 5/2
    { n1: 3, d1: 4, n2: 1, d2: 4 }, // 3
    { n1: 2, d1: 5, n2: 3, d2: 5 }, // 2/3
    { n1: 3, d1: 8, n2: 1, d2: 2 }, // 3/4
    { n1: 5, d1: 6, n2: 2, d2: 3 }, // 5/4
    { n1: 3, d1: 4, n2: 1, d2: 3 }, // 9/4
    { n1: 2, d1: 3, n2: 1, d2: 6 }, // 4
    { n1: 3, d1: 5, n2: 1, d2: 2 }, // 6/5
    { n1: 4, d1: 5, n2: 2, d2: 5 }, // 2
  ];
  const c = pick(cases);
  const [ansN, ansD] = simplifyFrac(c.n1 * c.d2, c.d1 * c.n2);
  const ans = formatFrac(ansN, ansD);
  const optList: string[] = [ans];
  const usedVals = new Set<string>([(ansN / ansD).toFixed(6)]);
  // Student mistakes: (1) multiply without flipping, (2) flip FIRST fraction instead of second,
  // (3) flip both fractions, (4) nearby fractions
  const mistakeCandidates: [number, number][] = [
    [c.n1 * c.n2, c.d1 * c.d2],
    [c.d1 * c.n2, c.n1 * c.d2],
    [c.d1 * c.d2, c.n1 * c.n2],
    [ansN + 1, ansD],
    [Math.max(1, ansN - 1), ansD],
    [ansN, ansD + 1],
    [ansN + 2, ansD + 1],
  ];
  for (const [cn, cd] of mistakeCandidates) {
    if (optList.length >= 4) break;
    if (cn <= 0 || cd <= 0) continue;
    const [rn, rd] = simplifyFrac(cn, cd);
    const valKey = (rn / rd).toFixed(6);
    const label = formatFrac(rn, rd);
    if (usedVals.has(valKey) || optList.includes(label)) continue;
    usedVals.add(valKey);
    optList.push(label);
  }
  return {
    id: uid('m6fd'),
    topicId: 'math-frac-muldiv-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    kind: 'multiple-choice',
    subSkill: 'div',
    promptHe: 'חשבו את תרגיל חילוק השברים (צמצמו במידת האפשר):',
    stimulus: `(${c.n1}/${c.d1}) ÷ (${c.n2}/${c.d2}) = ?`,
    stimulusDir: 'ltr',
    options: shuffle(optList),
    correctAnswer: ans,
    hints: [
      'זכרו: חילוק בשבר שווה לכפל בהופכי שלו — השבר הראשון נשאר כמו שהוא!',
      'הופכים את ÷ ל-× ואת השבר השני (מונה למטה ומכנה למעלה), כופלים ומצמצמים!',
    ],
    explanationSteps: [
      `נהפוך את החילוק לכפל בהופכי: (${c.n1}/${c.d1}) × (${c.d2}/${c.n2}).`,
      `נכפול מונים ומכנים ונצמצם: ${c.n1 * c.d2}/${c.d1 * c.n2} = ${ans}.`,
    ],
  };
}

function genDecMulDiv6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['mul10', 'frac2dec'])
      : difficulty === 'challenge'
        ? pick(['mul-dec', 'div-dec', 'frac2dec'])
        : pick(['mul10', 'mul-dec', 'div-dec', 'frac2dec']));

  if (mode === 'div-dec') {
    const byDecimal = difficulty === 'challenge' || (difficulty === 'standard' && Math.random() > 0.45);
    if (byDecimal) {
      const divCases: { a: string; b: string; ans: number; a10: number; b10: number }[] = [
        { a: '4.5', b: '0.5', ans: 9, a10: 45, b10: 5 },
        { a: '2.4', b: '0.6', ans: 4, a10: 24, b10: 6 },
        { a: '3.6', b: '0.4', ans: 9, a10: 36, b10: 4 },
        { a: '1.8', b: '0.3', ans: 6, a10: 18, b10: 3 },
        { a: '5.6', b: '0.8', ans: 7, a10: 56, b10: 8 },
        { a: '4.2', b: '0.7', ans: 6, a10: 42, b10: 7 },
        { a: '3.5', b: '0.5', ans: 7, a10: 35, b10: 5 },
        { a: '6.3', b: '0.9', ans: 7, a10: 63, b10: 9 },
      ];
      const c = pick(divCases);
      return {
        id: uid('m6dvd'),
        topicId: 'math-dec-muldiv-6',
        subject: 'math',
        grade: 6,
        strand: 'fractions',
        kind: 'numeric-input',
        subSkill: 'div-dec',
        promptHe: 'חשבו את תרגיל חילוק העשרוניים:',
        stimulus: `${c.a} ÷ ${c.b} = ?`,
        stimulusDir: 'ltr',
        correctAnswer: String(c.ans),
        hints: [
          'הרחיבו את שני המספרים פי 10 (הזיזו את הנקודה העשרונית מקום אחד ימינה בשניהם) כדי לקבל מספרים שלמים!',
          'למשל: 2.8 ÷ 0.4 = 28 ÷ 4 = 7.',
        ],
        explanationSteps: [
          `נכפול את שני המספרים ב-10 (המנה לא משתנה): ${c.a} ÷ ${c.b} = ${c.a10} ÷ ${c.b10}.`,
          `${c.a10} ÷ ${c.b10} = ${c.ans}.`,
        ],
      };
    }

    const wholeDivCases: { a: string; b: number; ans: string }[] = [
      { a: '3.6', b: 4, ans: '0.9' },
      { a: '4.8', b: 6, ans: '0.8' },
      { a: '7.5', b: 5, ans: '1.5' },
      { a: '6.4', b: 8, ans: '0.8' },
      { a: '8.4', b: 7, ans: '1.2' },
      { a: '9.6', b: 4, ans: '2.4' },
      { a: '5.4', b: 6, ans: '0.9' },
    ];
    const c = pick(wholeDivCases);
    return {
      id: uid('m6dvw'),
      topicId: 'math-dec-muldiv-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'div-dec',
      promptHe: 'חשבו את תרגיל החילוק של מספר עשרוני בשלם:',
      stimulus: `${c.a} ÷ ${c.b} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: c.ans,
      hints: [
        'חלקו קודם בלי להתייחס לנקודה העשרונית, ואז החזירו את הנקודה למקומה!',
        'למשל: 4.2 ÷ 6 → 42 ÷ 6 = 7 → ועם ספרה אחת אחרי הנקודה מתקבל 0.7.',
      ],
      explanationSteps: [
        `נחלק תחילה כמספרים שלמים ואז נמקם ספרה אחת אחרי הנקודה:`,
        `${c.a} ÷ ${c.b} = ${c.ans}.`,
      ],
    };
  }

  if (mode === 'mul10') {
    const base = randInt(12, 95) / 10;
    const isMul = Math.random() > 0.5;
    const fac = pick([10, 100]);
    const ans = isMul ? Number((base * fac).toFixed(2)) : Number((base / fac).toFixed(4));
    const optList: string[] = [String(ans)];
    const seenVals = new Set<number>([ans]);
    const cands = [
      Number((isMul ? base / fac : base * fac).toFixed(4)),
      Number((isMul ? base * (fac === 10 ? 100 : 10) : base / (fac === 10 ? 100 : 10)).toFixed(4)),
      Number((isMul ? base * 1000 : base / 1000).toFixed(5)),
      Number((ans * 10).toFixed(3)),
      Number((ans / 10).toFixed(4)),
    ];
    for (const v of cands) {
      if (optList.length >= 4) break;
      if (seenVals.has(v) || v <= 0) continue;
      seenVals.add(v);
      optList.push(String(v));
    }
    return {
      id: uid('m6dm'),
      topicId: 'math-dec-muldiv-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'mul10',
      promptHe: 'חשבו באמצעות הזזת הנקודה העשרונית:',
      stimulus: `${base} ${isMul ? '×' : '÷'} ${fac} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: String(ans),
      hints: [
        isMul ? 'בכפל המספר גדל — הנקודה זזה ימינה.' : 'בחילוק המספר קטן — הנקודה זזה שמאלה.',
        `הזיזו את הנקודה ${fac === 10 ? 'מקום אחד' : 'שני מקומות'} (למשל: 3.4 × 10 = 34).`,
      ],
      explanationSteps: [
        `${isMul ? 'בכפל' : 'בחילוק'} ב-${fac} מזיזים את הנקודה ${fac === 10 ? 'צעד אחד' : 'שני צעדים'} ${isMul ? 'ימינה' : 'שמאלה'}.`,
        `לכן התוצאה היא ${ans}.`,
      ],
    };
  }

  if (mode === 'mul-dec') {
    const a = randInt(2, 9);
    const b = randInt(2, 8);
    const ans = Number(((a / 10) * (b / 10)).toFixed(2));
    const ansLabel = ans.toFixed(2);
    const optList: string[] = [ansLabel];
    const seenVals = new Set<number>([ans]);
    // R2-14: Consistent decimal format student-mistake distractors
    const cands: [number, string][] = [
      [Number(((a * b) / 10).toFixed(2)), ((a * b) / 10).toFixed(1)],
      [Number(((a * b) / 1000).toFixed(3)), ((a * b) / 1000).toFixed(3)],
      [Number(((a + b) / 10).toFixed(2)), ((a + b) / 10).toFixed(1)],
      [Number(((a * b + 10) / 100).toFixed(2)), ((a * b + 10) / 100).toFixed(2)],
      [Number(((a * b + 1) / 100).toFixed(2)), ((a * b + 1) / 100).toFixed(2)],
    ];
    for (const [numVal, label] of cands) {
      if (optList.length >= 4) break;
      if (seenVals.has(numVal)) continue;
      seenVals.add(numVal);
      optList.push(label);
    }
    return {
      id: uid('m6dd'),
      topicId: 'math-dec-muldiv-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'multiple-choice',
      subSkill: 'mul-dec',
      promptHe: 'חשבו את המכפלה:',
      stimulus: `0.${a} × 0.${b} = ?`,
      stimulusDir: 'ltr',
      options: shuffle(optList),
      correctAnswer: ansLabel,
      hints: [
        'כפלו קודם בלי נקודות עשרוניות, ואז ספרו כמה ספרות יש בסך הכול אחרי הנקודה בשני הגורמים!',
        'למשל: 0.2 × 0.3 → 2 × 3 = 6, ועם 2 ספרות אחרי הנקודה מקבלים 0.06.',
      ],
      explanationSteps: [
        `${a} × ${b} = ${a * b}.`,
        `ממקמים 2 ספרות מימין לנקודה העשרונית ומקבלים ${ansLabel}.`,
      ],
    };
  }

  const map: { f: string; d: string; distractors: string[]; hint: string }[] = [
    { f: '3/4', d: '0.75', distractors: ['0.34', '0.43', '0.25'], hint: 'רבע הוא 0.25, ושלושה רבעים הם 3 פעמים רבע.' },
    { f: '1/4', d: '0.25', distractors: ['0.14', '0.4', '0.5'], hint: 'מחלקים 100 מאיות ל-4 חלקים שווים.' },
    { f: '2/5', d: '0.4', distractors: ['0.25', '0.2', '0.52'], hint: 'הרחיבו את המכנה 5 למכנה 10 (כפול 2).' },
    { f: '3/5', d: '0.6', distractors: ['0.35', '0.53', '0.3'], hint: 'הרחיבו את המכנה 5 למכנה 10 (כפול 2).' },
    { f: '1/8', d: '0.125', distractors: ['0.18', '0.25', '0.8'], hint: 'שמינית היא בדיוק חצי מרבע (חצי מ-0.25)!' },
    ...(difficulty === 'challenge'
      ? [{ f: '3/8', d: '0.375', distractors: ['0.38', '0.75', '0.35'], hint: 'שמינית היא 0.125 — כפלו ב-3 כדי למצוא שלוש שמיניות!' }]
      : []),
  ];
  const item = pick(map);
  return {
    id: uid('m6f2d'),
    topicId: 'math-dec-muldiv-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    kind: 'multiple-choice',
    subSkill: 'frac2dec',
    promptHe: `איזה מספר עשרוני שווה לשבר ${item.f}?`,
    stimulus: `${item.f} = ?`,
    stimulusDir: 'ltr',
    options: shuffle([item.d, ...item.distractors]),
    correctAnswer: item.d,
    hints: ['נסו להרחיב את המכנה ל-10, 100 או 1,000.', item.hint],
    explanationSteps: [item.hint, `לכן ${item.f} = ${item.d}.`],
  };
}

function genPercent6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['of-amount', 'discount'])
      : difficulty === 'challenge'
        ? pick(['find-pct', 'find-whole', 'increase'])
        : pick(['of-amount', 'discount', 'find-pct', 'find-whole', 'increase']));

  if (mode === 'find-pct') {
    const cases: { part: number; whole: number; pct: number; story: string }[] = [
      { part: 10, whole: 25, pct: 40, story: 'בכיתה יש 25 תלמידים, ו-10 מהם משתתפים במקהלה. איזה אחוז מהכיתה במקהלה?' },
      { part: 12, whole: 40, pct: 30, story: 'על מדף יש 40 ספרים, ו-12 מהם ספרי מדע. איזה אחוז מהספרים הם ספרי מדע?' },
      { part: 15, whole: 60, pct: 25, story: 'במבחן פתרו 15 מתוך 60 שאלות בונוס. איזה אחוז מהשאלות נפתר?' },
      { part: 9, whole: 20, pct: 45, story: 'מתוך 20 עצי פרי בבוסתן, 9 הם עצי הדר. איזה אחוז מהעצים הם עצי הדר?' },
      { part: 18, whole: 30, pct: 60, story: 'מתוך 30 תלמידים שיצאו לטיול, 18 בחרו במסלול המים. איזה אחוז בחר במסלול המים?' },
    ];
    const c = pick(cases);
    return {
      id: uid('m6fpct'),
      topicId: 'math-percent-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'find-pct',
      promptHe: `${c.story} (כתבו את המספר באחוזים)`,
      correctAnswer: String(c.pct),
      acceptedAnswers: [`${c.pct}%`],
      hints: [
        'כתבו קודם את החלק מתוך השלם כשבר, ואז הרחיבו (או צמצמו והרחיבו) למכנה 100!',
        'למשל: 5 מתוך 20 = 5/20 = 25/100 = 25%.',
      ],
      explanationSteps: [
        `נכתוב כשבר: ${c.part}/${c.whole}.`,
        `נמיר לאחוזים: (${c.part} ÷ ${c.whole}) × 100 = ${c.pct}%.`,
      ],
    };
  }

  if (mode === 'find-whole') {
    const cases: { pct: number; part: number; whole: number }[] = [
      { pct: 25, part: 30, whole: 120 },
      { pct: 20, part: 24, whole: 120 },
      { pct: 10, part: 18, whole: 180 },
      { pct: 50, part: 45, whole: 90 },
      { pct: 25, part: 35, whole: 140 },
      { pct: 20, part: 15, whole: 75 },
    ];
    const c = pick(cases);
    const mult = 100 / c.pct;
    return {
      id: uid('m6fw'),
      topicId: 'math-percent-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'find-whole',
      promptHe: `${c.pct}% ממחיר משחק קופסה הם ${c.part} ₪. מהו המחיר המלא (100%) של המשחק בש״ח?`,
      correctAnswer: String(c.whole),
      hints: [
        `שאלו: כמה פעמים ${c.pct}% נכנסים בתוך 100% שלמים?`,
        'למשל: אם 25% (רבע) הם 20 ₪, אז השלם (100%) גדול פי 4 — כלומר 80 ₪!',
      ],
      explanationSteps: [
        `100% גדול פי ${mult} מ-${c.pct}% (100 ÷ ${c.pct} = ${mult}).`,
        `לכן המחיר המלא הוא: ${c.part} × ${mult} = ${c.whole} ₪.`,
      ],
    };
  }

  if (mode === 'increase') {
    const price = pick([80, 100, 120, 160, 200, 240]);
    const pct = pick([10, 20, 25]);
    const inc = (price * pct) / 100;
    const newPrice = price + inc;
    return {
      id: uid('m6inc'),
      topicId: 'math-percent-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'increase',
      promptHe: `מחיר אופניים בחנות היה ${price} ₪, ולאחר התייקרות של ${pct}% מחירם עלה. מהו המחיר החדש בש״ח?`,
      correctAnswer: String(newPrice),
      hints: [
        'שלב 1: חשבו כמה שקלים שווה תוספת ההתייקרות.',
        'שלב 2: בהתייקרות המחיר עולה — לכן מוסיפים את התוספת למחיר המקורי!',
      ],
      explanationSteps: [
        `סכום ההתייקרות: ${pct}% מתוך ${price} = ${inc} ₪.`,
        `המחיר החדש: ${price} + ${inc} = ${newPrice} ₪.`,
      ],
    };
  }

  if (mode === 'of-amount') {
    const pct = pick([10, 20, 25, 50, 75]);
    const base = pick([40, 60, 80, 120, 200, 400]);
    const ans = (base * pct) / 100;
    return {
      id: uid('m6pc'),
      topicId: 'math-percent-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'of-amount',
      promptHe: `כמה הם ${pct}% מתוך ${base}?`,
      stimulus: `${pct}% × ${base} = ?`,
      stimulusDir: 'ltr',
      correctAnswer: String(ans),
      hints: [
        `${pct}% פירושו ${pct} חלקי 100 (כלומר ${pct === 50 ? 'חצי' : pct === 25 ? 'רבע' : pct === 10 ? 'עשירית' : pct === 20 ? 'חמישית' : 'שלושה רבעים'}).`,
        'למשל: 10% מוצאים בחלוקה ב-10, 25% בחלוקה ב-4, ו-50% בחלוקה ב-2!',
      ],
      explanationSteps: [
        `נחשב (${pct} ÷ 100) × ${base}.`,
        `${base} ÷ 100 = ${base / 100}, כפול ${pct} שווה ${ans}.`,
      ],
    };
  }

  const price = pick([80, 100, 120, 160, 200]);
  const pct = pick([10, 20, 25]);
  const disc = (price * pct) / 100;
  const finalPrice = price - disc;
  return {
    id: uid('m6ds'),
    topicId: 'math-percent-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    kind: 'numeric-input',
    subSkill: 'discount',
    promptHe: `ספר קודש יפה עולה ${price} ₪. לכבוד שבוע הספר יש עליו ${pct}% הנחה. כמה שקלים נשלם אחרי ההנחה?`,
    correctAnswer: String(finalPrice),
    hints: [
      'שלב 1: חשבו כמה שקלים שווה ההנחה מתוך המחיר המקורי.',
      'שלב 2: אל תשכחו לחסר את סכום ההנחה מהמחיר המקורי כדי לקבל את המחיר לתשלום!',
    ],
    explanationSteps: [
      `סכום ההנחה: ${pct}% מתוך ${price} = ${disc} ₪.`,
      `המחיר הסופי לתשלום: ${price} - ${disc} = ${finalPrice} ₪.`,
    ],
  };
}

function genRatio6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['share', 'scale'])
      : difficulty === 'challenge'
        ? pick(['proportion', 'scale', 'share'])
        : pick(['share', 'scale', 'proportion']));

  if (mode === 'scale') {
    const kmPerCm = pick([2, 4, 5, 10, 15, 20]);
    const mapCm = randInt(3, 9);
    const realKm = kmPerCm * mapCm;
    if (difficulty === 'challenge') {
      return {
        id: uid('m6scr'),
        topicId: 'math-ratio-6',
        subject: 'math',
        grade: 6,
        strand: 'fractions',
        kind: 'numeric-input',
        subSkill: 'scale',
        promptHe: `במפת טיולים, כל 1 ס״מ במפה מייצג ${kmPerCm} ק״מ במציאות. המרחק במציאות בין שני יישובים הוא ${realKm} ק״מ. מהו המרחק ביניהם במפה בס״מ?`,
        correctAnswer: String(mapCm),
        hints: [
          'כשעוברים ממרחק במציאות למרחק במפה — מחלקים בכמות הקילומטרים שכל סנטימטר מייצג!',
          'למשל: אם כל 1 ס״מ מייצג 5 ק״מ, אז 30 ק״מ במציאות הם 30 ÷ 5 = 6 ס״מ במפה.',
        ],
        explanationSteps: [
          `כל 1 ס״מ במפה מייצג ${kmPerCm} ק״מ במציאות.`,
          `לכן המרחק במפה: ${realKm} ÷ ${kmPerCm} = ${mapCm} ס״מ.`,
        ],
      };
    }
    return {
      id: uid('m6sc'),
      topicId: 'math-ratio-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'scale',
      promptHe: `בקנה מידה של מפה, כל 1 ס״מ במפה מייצג ${kmPerCm} ק״מ במציאות. המרחק בין שתי ערים במפה הוא ${mapCm} ס״מ. מהו המרחק האמיתי ביניהן בק״מ?`,
      correctAnswer: String(realKm),
      hints: [
        'אם כל סנטימטר אחד במפה שווה מספר קבוע של קילומטרים, כופלים את מספר הסנטימטרים!',
        'למשל: אם 1 ס״מ = 5 ק״מ, אז 4 ס״מ הם 4 × 5 = 20 ק״מ.',
      ],
      explanationSteps: [
        `כל 1 ס״מ מייצג ${kmPerCm} ק״מ.`,
        `לכן ${mapCm} ס״מ מייצגים ${mapCm} × ${kmPerCm} = ${realKm} ק״מ.`,
      ],
    };
  }

  if (mode === 'proportion') {
    const cases: { a: number; b: number; targetA: number; ans: number; unitA: string; unitB: string }[] = [
      { a: 4, b: 6, targetA: 10, ans: 15, unitA: 'עוגות', unitB: 'כוסות קמח' },
      { a: 3, b: 12, targetA: 5, ans: 20, unitA: 'מגשים', unitB: 'לחמניות' },
      { a: 2, b: 9, targetA: 6, ans: 27, unitA: 'סלים', unitB: 'תפוזים' },
      { a: 4, b: 14, targetA: 6, ans: 21, unitA: 'שולחנות', unitB: 'כיסאות' },
      { a: 5, b: 15, targetA: 8, ans: 24, unitA: 'קופסאות', unitB: 'עפרונות' },
      { a: 6, b: 9, targetA: 10, ans: 15, unitA: 'קנקנים', unitB: 'כוסות מיץ' },
    ];
    const c = pick(cases);
    return {
      id: uid('m6prp'),
      topicId: 'math-ratio-6',
      subject: 'math',
      grade: 6,
      strand: 'fractions',
      kind: 'numeric-input',
      subSkill: 'proportion',
      promptHe: `להכנת ${c.a} ${c.unitA} דרושים ${c.b} ${c.unitB}. כמה ${c.unitB} דרושים עבור ${c.targetA} ${c.unitA} באותו יחס?`,
      correctAnswer: String(c.ans),
      hints: [
        'מצאו כמה דרוש ליחידה אחת (או לחצי הכמות), ואז הכפילו בכמות המבוקשת!',
        'למשל: אם ל-2 עוגות דרושות 3 כוסות קמח, אז ל-6 עוגות (פי 3) דרושות 9 כוסות.',
      ],
      explanationSteps: [
        `נשמור על יחס שווה (פרופורציה): (${c.b} ÷ ${c.a}) × ${c.targetA} = ${c.ans}.`,
        `לכן דרושים ${c.ans} ${c.unitB}.`,
      ],
    };
  }

  // R2-24: Strictly enforce gcd(r1, r2) === 1 (coprime pairs only!)
  // R2-12: Explicit non-ambiguous RTL wording ("על כל r1 ... יש r2 ...")
  const coprimePairs: [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [3, 4],
    [2, 5],
    [3, 5],
    [4, 5],
    [3, 7],
  ];
  const [r1, r2] = pick(coprimePairs);
  const unit = randInt(difficulty === 'basic' ? 2 : 3, difficulty === 'challenge' ? 12 : 8);
  const total = (r1 + r2) * unit;
  const part1 = r1 * unit;
  return {
    id: uid('m6rt'),
    topicId: 'math-ratio-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    kind: 'numeric-input',
    subSkill: 'share',
    promptHe: `לקראת שבת הכינו ${total} לחמניות שומשום ופרג כך שעל כל ${r1} לחמניות שומשום יש ${r2} לחמניות פרג. כמה לחמניות שומשום הכינו?`,
    correctAnswer: String(part1),
    hints: [
      'שלב 1: חברו את שני מספרי היחס כדי לדעת כמה לחמניות יש בקבוצה אחת שלמה.',
      'שלב 2: חלקו את סך הלחמניות בגודל קבוצה אחת כדי למצוא כמה קבוצות יש, ואז כפלו במספר לחמניות השומשום בכל קבוצה!',
    ],
    explanationSteps: [
      `סך כל חלקי היחס בכל קבוצה: ${r1} + ${r2} = ${r1 + r2}.`,
      `מספר הקבוצות (ערך של חלק אחד): ${total} ÷ ${r1 + r2} = ${unit}.`,
      `מספר לחמניות השומשום (${r1} חלקים): ${r1} × ${unit} = ${part1}.`,
    ],
  };
}

// ---------------------------------------------------------------------------
// STRAND 3: GEOMETRY & MEASUREMENT (with SVG Diagrams!)
// ---------------------------------------------------------------------------

const STORY_NAMES: { name: string; m: boolean }[] = [
  { name: 'איתי', m: true },
  { name: 'תמר', m: false },
  { name: 'נועם', m: true },
  { name: 'יעל', m: false },
  { name: 'אורי', m: true },
  { name: 'שירה', m: false },
  { name: 'יואב', m: true },
  { name: 'מעיין', m: false },
  { name: 'נדב', m: true },
  { name: 'איילה', m: false },
  { name: 'דביר', m: true },
  { name: 'הילה', m: false },
];

function genGeoShapes3(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['symmetry', 'polygon', 'lines']);
  if (mode === 'symmetry') {
    const shapes: { shape: string; label: string; axes: number; opts: string[] }[] = [
      { shape: 'square', label: 'ריבוע', axes: 4, opts: ['1', '2', '3', '4'] },
      { shape: 'rectangle', label: 'מלבן (שאינו ריבוע)', axes: 2, opts: ['1', '2', '3', '4'] },
      { shape: 'equilateral-triangle', label: 'משולש שווה-צלעות', axes: 3, opts: ['1', '2', '3', '4'] },
      { shape: 'isosceles-triangle', label: 'משולש שווה-שוקיים (שאינו שווה-צלעות)', axes: 1, opts: ['1', '2', '3', '4'] },
      ...(difficulty === 'challenge'
        ? [
            { shape: 'rhombus', label: 'מעוין (שאינו ריבוע)', axes: 2, opts: ['0', '1', '2', '4'] },
            { shape: 'parallelogram', label: 'מקבילית כללית (שאינה מלבן או מעוין)', axes: 0, opts: ['0', '1', '2', '4'] },
            { shape: 'regular-hexagon', label: 'משושה משוכלל', axes: 6, opts: ['2', '3', '4', '6'] },
          ]
        : []),
    ];
    const item = pick(shapes);
    const intros = [
      `כמה צירי סימטריה שיקופית יש לצורה: ${item.label}?`,
      `אם נקפל דף בצורת ${item.label} לשני חצאים זהים לגמרי, בכמה דרכים שונות אפשר לקפל אותו?`,
    ];
    return {
      id: uid('g3sy'),
      topicId: 'geo-shapes-3',
      subject: 'geometry',
      grade: 3,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'symmetry',
      promptHe: pick(intros),
      // R2-17: Hide symmetry axis in practice questions so the diagram doesn't spoil the answer!
      diagram: { type: 'symmetry', data: { shape: item.shape, hideAxis: true, showAxis: false } },
      options: item.opts,
      correctAnswer: String(item.axes),
      hints: [
        'דמיינו שאנחנו מקפלים את הצורה לשני חצאים שמתלכדים בדיוק כמו מראה!',
        'בדקו בראש קיפול לאורך, לרוחב וגם לאורך האלכסונים — רק קיפול שבו הפינות נופלות בדיוק זו על זו נספר!',
      ],
      explanationSteps: [`ל${item.label} יש בדיוק ${item.axes} צירי סימטריה שיקופית.`],
    };
  }
  if (mode === 'lines') {
    // R2-14: Strictly same-category distractors (all line relationships, no angle/diagonal options!)
    const lineQs = [
      {
        q: 'שני פסי רכבת ישרים ממשיכים קדימה ולא נפגשים לעולם. איך קוראים לישרים כאלה בגאומטריה?',
        ans: 'ישרים מקבילים',
        opts: ['ישרים מקבילים', 'ישרים מאונכים', 'ישרים נחתכים (לא מאונכים)', 'ישרים מתלכדים'],
        h1: 'המרחק בין הפסים נשאר תמיד שווה והם לעולם לא מתנגשים.',
        h2: 'חפשו מילה שמתארת שני קווים שהולכים "במקביל" זה לזה.',
        exp: 'ישרים שאינם נפגשים לעולם ושומרים על מרחק קבוע נקראים ישרים מקבילים.',
      },
      {
        q: 'פינה של דף מחברת נוצרת משני ישרים שנפגשים בזווית של 90°. איך קוראים לישרים כאלה?',
        ans: 'ישרים מאונכים',
        opts: ['ישרים מאונכים', 'ישרים מקבילים', 'ישרים נחתכים בזווית חדה', 'ישרים מתלכדים'],
        h1: 'הם נפגשים ויוצרים בדיוק זווית ישרה (90°).',
        h2: 'שני קווים שנפגשים כמו האות + או פינת מלבן נקראים ישרים...',
        exp: 'שני ישרים שנפגשים ויוצרים זווית ישרה של 90° נקראים ישרים מאונכים.',
      },
    ];
    const lq = pick(lineQs);
    return {
      id: uid('g3ln'),
      topicId: 'geo-shapes-3',
      subject: 'geometry',
      grade: 3,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'lines',
      promptHe: lq.q,
      options: shuffle(lq.opts),
      correctAnswer: lq.ans,
      hints: [lq.h1, lq.h2],
      explanationSteps: [lq.exp],
    };
  }
  const polys = [
    { name: 'מחומש', sides: 5, otherExample: 'למשל: במרובע יש 4 צלעות כי המילה "ארבע" מסתתרת בשם!' },
    { name: 'משושה', sides: 6, otherExample: 'למשל: במשולש יש 3 צלעות כי המילה "שלוש" מסתתרת בשם!' },
    { name: 'משובע', sides: 7, otherExample: 'למשל: במחומש יש 5 צלעות כי המילה "חמש" מסתתרת בשם!' },
    { name: 'מתומן', sides: 8, otherExample: 'למשל: במשושה יש 6 צלעות (והתמרור "עצור" הוא מתומן!).' },
  ];
  const p = pick(polys);
  const child = pick(STORY_NAMES);
  const prompts = [
    `כמה צלעות יש למצולע שנקרא "${p.name}"?`,
    `${child.name} ${child.m ? 'צייר' : 'ציירה'} במחברת הגאומטריה "${p.name}". כמה צלעות יש לצורה הזו?`,
  ];
  return {
    id: uid('g3pl'),
    topicId: 'geo-shapes-3',
    subject: 'geometry',
    grade: 3,
    strand: 'geometry',
    kind: 'multiple-choice',
    subSkill: 'polygon',
    promptHe: pick(prompts),
    options: shuffle(['5', '6', '7', '8']),
    correctAnswer: String(p.sides),
    hints: [
      'הקשיבו לשם של המצולע בעברית — שם המספר מסתתר בתוך המילה!',
      p.otherExample,
    ],
    explanationSteps: [`ל${p.name} יש ${p.sides} צלעות ו-${p.sides} קודקודים.`],
  };
}

function genGeoAngles4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['classify', 'measure', 'right-split'])
      : pick(['classify', 'measure', 'supplement', 'right-split']));

  // R2-16: New protractor angle-measurement mode using hideDegreeLabel: true!
  if (mode === 'measure') {
    const degPool =
      difficulty === 'basic'
        ? [30, 60, 90, 120, 150]
        : [20, 30, 40, 50, 60, 70, 80, 100, 110, 120, 130, 140, 150, 160];
    const deg = pick(degPool);
    const supplement = 180 - deg;
    const optSet = new Set<string>([`${deg}°`]);
    for (const cand of [supplement, deg + 10, deg - 10, deg + 20, deg - 20, deg + 30]) {
      if (optSet.size < 4 && cand > 0 && cand < 180) {
        optSet.add(`${cand}°`);
      }
    }
    return {
      id: uid('g4ms'),
      topicId: 'geo-angles-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'measure',
      promptHe: 'קראו את גודל הזווית המסומנת על מד-הזווית שלפניכם:',
      diagram: { type: 'angle-protractor', data: { degrees: deg, hideDegreeLabel: true } },
      options: shuffle(Array.from(optSet)),
      correctAnswer: `${deg}°`,
      hints: [
        'התחילו לספור מ-0° בצד ימין (על הקרן התחתונה) ועקבו אחרי השנתות עד לקרן השנייה — כל שנתה קטנה היא 10°!',
        'בדקו קודם אם הזווית קטנה מ-90° (חדה) או גדולה מ-90° (קהה) כדי לא לטעות בסקלה!',
      ],
      explanationSteps: [
        `סופרים על מד-הזווית מ-0° ימינה עד לקרן העליונה ומגיעים בדיוק ל-${deg}°.`,
        `לכן גודל הזווית הוא ${deg}°.`,
      ],
    };
  }

  if (mode === 'classify') {
    const cases = [
      { deg: pick([25, 35, 45, 55, 65, 75, 80]), kind: 'זווית חדה' },
      { deg: 90, kind: 'זווית ישרה' },
      { deg: pick([100, 110, 120, 135, 145, 160]), kind: 'זווית קהה' },
      { deg: 180, kind: 'זווית שטוחה' },
    ];
    const c = pick(cases);
    // R2-16: Hide degree label on challenge and half of standard classify questions so students judge visually!
    const hideLabel = difficulty === 'challenge' || (difficulty === 'standard' && Math.random() > 0.4);
    return {
      id: uid('g4an'),
      topicId: 'geo-angles-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'classify',
      promptHe: hideLabel
        ? 'הסתכלו על הזווית במד-הזווית שלפניכם. איזה סוג זווית זו?'
        : `הסתכלו על הזווית שגודלה ${c.deg}° במד-הזווית. איזה סוג זווית זו?`,
      diagram: { type: 'angle-protractor', data: { degrees: c.deg, hideDegreeLabel: hideLabel } },
      options: ['זווית חדה', 'זווית ישרה', 'זווית קהה', 'זווית שטוחה'],
      correctAnswer: c.kind,
      hints: [
        'השוו את הזווית לפינה ישרה של מחברת (90°): האם היא קטנה ממנה, שווה לה, או גדולה ממנה?',
        'פחות מ-90° = חדה | בדיוק 90° = ישרה | בין 90° ל-180° = קהה | בדיוק 180° = שטוחה.',
      ],
      explanationSteps: [
        `גודל הזווית הוא ${c.deg}°.`,
        `לכן היא ${c.kind}!`,
      ],
    };
  }

  if (mode === 'right-split') {
    const a = pick([20, 25, 30, 35, 40, 50, 55, 65]);
    const ans = 90 - a;
    return {
      id: uid('g4rs'),
      topicId: 'geo-angles-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'right-split',
      promptHe: `זווית ישרה (90°) חולקה לשתי זוויות קטנות. אם זווית אחת היא ${a}°, מהו גודל הזווית השנייה במעלות?`,
      diagram: { type: 'angle-protractor', data: { degrees: a } },
      correctAnswer: String(ans),
      hints: [
        'זווית ישרה שלמה שווה תמיד ל-90°.',
        'כדי למצוא את הזווית המשלימה ל-90°, מחסרים את הזווית הנתונה מ-90°.',
      ],
      explanationSteps: [
        `סכום שתי הזוויות שמרכיבות זווית ישרה הוא 90°.`,
        `90° - ${a}° = ${ans}°.`,
      ],
    };
  }

  const a = pick([35, 40, 50, 55, 65, 70, 75, 110, 125, 135, 145]);
  const ans = 180 - a;
  return {
    id: uid('g4sp'),
    topicId: 'geo-angles-4',
    subject: 'geometry',
    grade: 4,
    strand: 'geometry',
    kind: 'numeric-input',
    subSkill: 'supplement',
    promptHe: `שתי זוויות צמודות מונחות יחד על קו ישר (180°). אם אחת מהן היא ${a}°, מהו גודל הזווית השנייה במעלות?`,
    diagram: { type: 'angle-protractor', data: { degrees: a, showSupplement: true } },
    correctAnswer: String(ans),
    hints: [
      'זווית שטוחה (קו ישר) שווה תמיד ל-180°.',
      'כדי למצוא את הזווית הצמודה, מחסרים את הזווית הנתונה מ-180°!',
    ],
    explanationSteps: [
      `סכום זוויות צמודות על קו ישר הוא 180°.`,
      `180° - ${a}° = ${ans}°.`,
    ],
  };
}

function genGeoRectArea4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['area', 'perimeter', 'square-area-perim'])
      : difficulty === 'challenge'
        ? pick(['missing-side', 'missing-side-perim', 'square-area-perim'])
        : pick(['area', 'perimeter', 'missing-side', 'missing-side-perim', 'square-area-perim']));

  const w = randInt(difficulty === 'basic' ? 4 : 5, difficulty === 'challenge' ? 14 : 11);
  const h = randInt(3, Math.min(9, w - 1));
  const person = pick(STORY_NAMES);

  // Grade 4 new sub-skill: Missing side from perimeter!
  if (mode === 'missing-side-perim') {
    const perim = 2 * (w + h);
    return {
      id: uid('g4msp'),
      topicId: 'geo-rect-area-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'missing-side-perim',
      promptHe: `היקף של מלבן הוא ${perim} מטרים, ואורך אחת הצלעות שלו הוא ${w} מטרים. מהו אורך הצלע השנייה במטרים?`,
      diagram: {
        type: 'rect-grid',
        data: { width: w, height: h, unit: 'מ׳', hideHeight: true, highlightPerimeter: true, areaLabel: `היקף ${perim} מ׳` },
      },
      correctAnswer: String(h),
      hints: [
        'חצי מההיקף של מלבן שווה לסכום שתי צלעות סמוכות (אורך + רוחב)!',
        'שלב 1: חלקו את ההיקף ב-2 (או הורידו פעמיים את הצלע הידועה). שלב 2: מצאו את הצלע החסרה!',
      ],
      explanationSteps: [
        `חצי מההיקף (אורך + רוחב): ${perim} ÷ 2 = ${w + h} מ׳.`,
        `הצלע השנייה: ${w + h} - ${w} = ${h} מטרים.`,
      ],
    };
  }

  // Grade 4 new sub-skill: Square area & perimeter (2-step on challenge!)
  if (mode === 'square-area-perim') {
    const side = randInt(difficulty === 'basic' ? 3 : 4, difficulty === 'challenge' ? 11 : 9);
    if (difficulty === 'challenge') {
      const perim = side * 4;
      const area = side * side;
      return {
        id: uid('g4sqc'),
        topicId: 'geo-rect-area-4',
        subject: 'geometry',
        grade: 4,
        strand: 'geometry',
        kind: 'numeric-input',
        subSkill: 'square-area-perim',
        promptHe: `היקף של ריבוע הוא ${perim} ס״מ. מהו שטח הריבוע בסמ״ר?`,
        diagram: { type: 'rect-grid', data: { width: side, height: side, unit: 'ס״מ', hideHeight: true, highlightPerimeter: true, areaLabel: `היקף ${perim} ס״מ` } },
        correctAnswer: String(area),
        hints: [
          'שלב 1: בריבוע כל 4 הצלעות שוות — חלקו את ההיקף ב-4 כדי למצוא אורך צלע אחת!',
          'שלב 2: שטח ריבוע = צלע × צלע.',
        ],
        explanationSteps: [
          `אורך צלע הריבוע: ${perim} ÷ 4 = ${side} ס״מ.`,
          `שטח הריבוע: ${side} × ${side} = ${area} סמ״ר.`,
        ],
      };
    }
    const askArea = Math.random() > 0.45;
    const ans = askArea ? side * side : side * 4;
    return {
      id: uid('g4sq'),
      topicId: 'geo-rect-area-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'square-area-perim',
      promptHe: askArea
        ? `אורך צלע של גינה ריבועית הוא ${side} מטרים. מהו שטח הריבוע במ״ר?`
        : `אורך צלע של מרצפת ריבועית הוא ${side} ס״מ. מהו היקף הריבוע בס״מ?`,
      diagram: {
        type: 'rect-grid',
        data: { width: side, height: side, unit: askArea ? 'מ׳' : 'ס״מ', highlightPerimeter: !askArea },
      },
      correctAnswer: String(ans),
      hints: [
        'בריבוע כל 4 הצלעות שוות באורכן!',
        askArea ? 'שטח ריבוע = צלע × צלע.' : 'היקף ריבוע = 4 × צלע (סכום כל 4 הצלעות).',
      ],
      explanationSteps: askArea
        ? [`שטח ריבוע = צלע × צלע: ${side} × ${side} = ${ans} מ״ר.`]
        : [`היקף ריבוע = 4 × צלע: 4 × ${side} = ${ans} ס״מ.`],
    };
  }

  const areaContexts = [
    `${person.m ? 'משפחתו' : 'משפחתה'} של ${person.name} בונה סוכה מלבנית שאורכה ${w} מטרים ורוחבה ${h} מטרים. מהו שטח רצפת הסוכה במ״ר?`,
    `${person.name} ${person.m ? 'מתכנן' : 'מתכננת'} גינת פרחים מלבנית באורך ${w} מטרים וברוחב ${h} מטרים. מהו שטח הגינה במ״ר?`,
    `שטיח מלבני בחדר של ${person.name} הוא באורך ${w} מטרים וברוחב ${h} מטרים. מהו שטח השטיח במ״ר?`,
    `לוח המודעות המלבני בכיתה של ${person.name} הוא באורך ${w} מטרים וברוחב ${h} מטרים. מהו שטחו במ״ר?`,
  ];
  const perimContexts = [
    `רוצים לתלות שרשרת קישוטים סביב כל דפנות הסוכה המלבנית (${w} מ׳ על ${h} מ׳). מהו היקף הסוכה במטרים?`,
    `${person.name} רוצה לשים גדר עץ מסביב לגינה המלבנית (${w} מ׳ אורך ו-${h} מ׳ רוחב). מהו אורך הגדר (ההיקף) במטרים?`,
    `מגרש משחקים מלבני הוא באורך ${w} מטרים וברוחב ${h} מטרים. כמה מטרים ${person.m ? 'עובר' : 'עוברת'} ${person.name} ${person.m ? 'כשהוא מקיף' : 'כשהיא מקיפה'} אותו סיבוב אחד שלם?`,
  ];

  if (mode === 'area') {
    const ans = w * h;
    return {
      id: uid('g4ar'),
      topicId: 'geo-rect-area-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'area',
      promptHe: pick(areaContexts),
      diagram: { type: 'rect-grid', data: { width: w, height: h, unit: 'מ׳' } },
      correctAnswer: String(ans),
      hints: [
        'שטח מלבן = אורך × רוחב (כמה משבצות ריבועיות ממלאות את הבפנים).',
        'הכפילו את אורך המלבן ברוחב שלו!',
      ],
      explanationSteps: [
        `נוסחת שטח מלבן: אורך × רוחב.`,
        `${w} × ${h} = ${ans} מ"ר.`,
      ],
    };
  }
  if (mode === 'missing-side') {
    const area = w * h;
    return {
      id: uid('g4ms'),
      topicId: 'geo-rect-area-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'missing-side',
      promptHe: `שטח של מלבן הוא ${area} מ״ר, ואורך אחת הצלעות שלו הוא ${w} מטרים. מהו אורך הצלע השנייה במטרים?`,
      diagram: { type: 'rect-grid', data: { width: w, height: h, unit: 'מ׳', hideHeight: true, areaLabel: `${area} מ״ר` } },
      correctAnswer: String(h),
      hints: [
        'אנחנו יודעים ש-אורך × רוחב = שטח.',
        'כדי למצוא את הצלע החסרה, מחלקים את השטח באורך הצלע הידועה!',
      ],
      explanationSteps: [
        `שטח מלבן = אורך × רוחב, לכן הצלע החסרה = שטח ÷ הצלע הידועה.`,
        `${area} ÷ ${w} = ${h} מטרים.`,
      ],
    };
  }
  const ans = 2 * (w + h);
  return {
    id: uid('g4pr'),
    topicId: 'geo-rect-area-4',
    subject: 'geometry',
    grade: 4,
    strand: 'geometry',
    kind: 'numeric-input',
    subSkill: 'perimeter',
    promptHe: pick(perimContexts),
    diagram: { type: 'rect-grid', data: { width: w, height: h, unit: 'מ׳', highlightPerimeter: true } },
    correctAnswer: String(ans),
    hints: [
      'היקף הוא סכום כל 4 הצלעות מסביב (לא רק 2 צלעות!).',
      'אפשר לחבר אורך + רוחב ואז לכפול ב-2!',
    ],
    explanationSteps: [
      `במלבן יש זוג צלעות באורך ${w} וזוג צלעות באורך ${h}.`,
      `ההיקף: 2 × (${w} + ${h}) = 2 × ${w + h} = ${ans} מטרים.`,
    ],
  };
}

function genGeoTriangles5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['angles', 'area', 'classify-sides-angles'])
      : pick(['angles', 'area', 'isosceles-perim', 'classify-sides-angles']));

  // Grade 6 new sub-skill: Classifying triangles by sides and by angles!
  if (mode === 'classify-sides-angles') {
    const variant = difficulty === 'challenge' ? pick(['by-angles-2', 'combined', 'by-sides']) : pick(['by-sides', 'by-angles']);
    if (variant === 'by-sides') {
      const items = [
        { s: [6, 6, 6], ans: 'משולש שווה-צלעות', exp: 'כל 3 הצלעות שוות (6 ס״מ), ולכן זהו משולש שווה-צלעות.' },
        { s: [7, 7, 5], ans: 'משולש שווה-שוקיים', exp: 'שתי צלעות שוות (7 ס״מ) והשלישית שונה, ולכן זהו משולש שווה-שוקיים.' },
        { s: [5, 7, 9], ans: 'משולש שונה-צלעות', exp: 'כל 3 הצלעות שונות באורכן, ולכן זהו משולש שונה-צלעות.' },
        { s: [8, 5, 8], ans: 'משולש שווה-שוקיים', exp: 'שתי צלעות באורך 8 ס״מ שוות זו לזו, ולכן זהו משולש שווה-שוקיים.' },
      ];
      const it = pick(items);
      return {
        id: uid('g5cs'),
        topicId: 'geo-triangles-5',
        subject: 'geometry',
        grade: 5,
        strand: 'geometry',
        kind: 'multiple-choice',
        subSkill: 'classify-sides-angles',
        promptHe: `אורכי הצלעות של משולש הם ${it.s[0]} ס״מ, ${it.s[1]} ס״מ ו-${it.s[2]} ס״מ. כיצד ממיינים אותו לפי צלעותיו?`,
        options: shuffle(['משולש שווה-צלעות', 'משולש שווה-שוקיים', 'משולש שונה-צלעות']),
        correctAnswer: it.ans,
        hints: [
          'בדקו כמה צלעות במשולש שוות זו לזו באורכן!',
          '3 צלעות שוות = שווה-צלעות | 2 צלעות שוות = שווה-שוקיים | כולן שונות = שונה-צלעות.',
        ],
        explanationSteps: [it.exp],
      };
    }
    if (variant === 'combined') {
      const items = [
        {
          prompt: 'במשולש הזוויות הן 90°, 45° ו-45°. איזה משולש זה לפי זוויותיו ולפי צלעותיו?',
          ans: 'ישר-זווית ושווה-שוקיים',
          opts: ['ישר-זווית ושווה-שוקיים', 'ישר-זווית ושונה-צלעות', 'חד-זווית ושווה-צלעות', 'קהה-זווית ושווה-שוקיים'],
          exp: 'יש זווית ישרה של 90° (ישר-זווית) ושתי זוויות בסיס שוות של 45° (שווה-שוקיים)!',
        },
        {
          prompt: 'במשולש הזוויות הן 120°, 30° ו-30°. איזה משולש זה לפי זוויותיו ולפי צלעותיו?',
          ans: 'קהה-זווית ושווה-שוקיים',
          opts: ['קהה-זווית ושווה-שוקיים', 'קהה-זווית ושונה-צלעות', 'חד-זווית ושווה-שוקיים', 'ישר-זווית ושווה-שוקיים'],
          exp: 'יש זווית קהה של 120° (גדולה מ-90°) ושתי זוויות שוות של 30° (שווה-שוקיים)!',
        },
        {
          prompt: 'במשולש כל שלוש הזוויות שוות ל-60°. איזה משולש זה לפי זוויותיו ולפי צלעותיו?',
          ans: 'חד-זווית ושווה-צלעות',
          opts: ['חד-זווית ושווה-צלעות', 'ישר-זווית ושווה-צלעות', 'חד-זווית ושונה-צלעות', 'קהה-זווית ושווה-שוקיים'],
          exp: 'כל 3 הזוויות קטנות מ-90° (חד-זווית) וכל 3 הזוויות שוות ל-60° (שווה-צלעות)!',
        },
      ];
      const it = pick(items);
      return {
        id: uid('g5cc'),
        topicId: 'geo-triangles-5',
        subject: 'geometry',
        grade: 5,
        strand: 'geometry',
        kind: 'multiple-choice',
        subSkill: 'classify-sides-angles',
        promptHe: it.prompt,
        options: shuffle(it.opts),
        correctAnswer: it.ans,
        hints: [
          'מיינו קודם לפי הזווית הגדולה ביותר (חדה < 90°, ישרה = 90°, קהה > 90°).',
          'אחר כך בדקו כמה זוויות שוות יש: 2 שוות = שווה-שוקיים, 3 שוות = שווה-צלעות!',
        ],
        explanationSteps: [it.exp],
      };
    }
    const items =
      variant === 'by-angles-2'
        ? [
            { text: 'שתיים מזוויות המשולש הן 40° ו-50°.', third: 90, ans: 'משולש ישר-זווית', exp: 'הזווית השלישית היא 180° - 90° = 90°, ולכן זהו משולש ישר-זווית.' },
            { text: 'שתיים מזוויות המשולש הן 35° ו-40°.', third: 105, ans: 'משולש קהה-זווית', exp: 'הזווית השלישית היא 180° - 75° = 105° (> 90°), ולכן זהו משולש קהה-זווית.' },
            { text: 'שתיים מזוויות המשולש הן 55° ו-65°.', third: 60, ans: 'משולש חד-זווית', exp: 'הזווית השלישית היא 180° - 120° = 60° (כל הזוויות חדות), ולכן זהו משולש חד-זווית.' },
          ]
        : [
            { text: 'זוויות המשולש הן 90°, 35° ו-55°.', third: 90, ans: 'משולש ישר-זווית', exp: 'למשולש יש זווית אחת של 90°, ולכן הוא משולש ישר-זווית.' },
            { text: 'זוויות המשולש הן 110°, 35° ו-35°.', third: 110, ans: 'משולש קהה-זווית', exp: 'למשולש יש זווית קהה (110° > 90°), ולכן הוא משולש קהה-זווית.' },
            { text: 'זוויות המשולש הן 60°, 50° ו-70°.', third: 70, ans: 'משולש חד-זווית', exp: 'כל שלוש הזוויות קטנות מ-90°, ולכן הוא משולש חד-זווית.' },
          ];
    const it = pick(items);
    return {
      id: uid('g5ca'),
      topicId: 'geo-triangles-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'classify-sides-angles',
      promptHe: `${it.text} איזה סוג משולש זה לפי זוויותיו?`,
      options: shuffle(['משולש חד-זווית', 'משולש ישר-זווית', 'משולש קהה-זווית']),
      correctAnswer: it.ans,
      hints: [
        'סכום הזוויות במשולש הוא 180° — בדקו את כל שלוש הזוויות לפני שמחליטים!',
        'אם יש זווית 90° = ישר-זווית | אם יש זווית גדולה מ-90° = קהה-זווית | אם כולן קטנות מ-90° = חד-זווית.',
      ],
      explanationSteps: [it.exp],
    };
  }

  if (mode === 'angles') {
    const a = pick([35, 40, 45, 50, 55, 60, 65, 70]);
    const b = pick([35, 45, 50, 55, 60, 65, 75]);
    const ans = 180 - a - b;
    return {
      id: uid('g5ta'),
      topicId: 'geo-triangles-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'angles',
      promptHe: `במשולש שלפניכם שתי זוויות הן ${a}° ו-${b}°. מהו גודל הזווית השלישית במעלות?`,
      diagram: { type: 'triangle', data: { mode: 'angles', a, b } },
      correctAnswer: String(ans),
      hints: [
        'סכום שלוש הזוויות בכל משולש הוא תמיד 180°!',
        'שלב 1: חברו את שתי הזוויות הידועות. שלב 2: חסרו את הסכום מ-180°.',
      ],
      explanationSteps: [
        `סכום הזוויות במשולש = 180°.`,
        `${a}° + ${b}° = ${a + b}°.`,
        `הזווית השלישית: 180° - ${a + b}° = ${ans}°.`,
      ],
    };
  }
  if (mode === 'isosceles-perim') {
    const leg = randInt(5, 13);
    const base = randInt(4, Math.min(12, leg * 2 - 2));
    const ans = leg * 2 + base;
    return {
      id: uid('g5tp'),
      topicId: 'geo-triangles-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'isosceles-perim',
      promptHe: `למשולש שווה-שוקיים יש שתי שוקיים שוות שאורך כל אחת מהן ${leg} ס״מ, ובסיס שאורכו ${base} ס״מ. מהו היקף המשולש בס״מ?`,
      diagram: { type: 'triangle', data: { mode: 'isosceles', base, leg } },
      correctAnswer: String(ans),
      hints: [
        'במשולש שווה-שוקיים יש שתי צלעות באורך זהה ועוד צלע בסיס אחת.',
        'היקף הוא סכום כל שלוש הצלעות מסביב — אל תשכחו לחבר את שתי השוקיים!',
      ],
      explanationSteps: [
        `היקף משולש הוא סכום שלוש צלעותיו.`,
        `${leg} + ${leg} + ${base} = ${ans} ס"מ.`,
      ],
    };
  }
  const base = pick([6, 8, 10, 12, 14, 16]);
  const height = randInt(3, 10);
  const ans = (base * height) / 2;
  const triType = difficulty === 'challenge' ? pick(['right', 'obtuse', 'acute']) : 'acute';
  return {
    id: uid('g5tr'),
    topicId: 'geo-triangles-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    kind: 'numeric-input',
    subSkill: 'area',
    promptHe: `חשבו את שטח המשולש (בסיס ${base} ס״מ וגובה ${height} ס״מ):`,
    diagram: { type: 'triangle', data: { mode: 'area', base, height, ...(triType !== 'acute' ? { triangleType: triType } : {}) } },
    correctAnswer: String(ans),
    hints: [
      'נוסחת שטח משולש: (בסיס × גובה) חלקי 2 — כי משולש הוא בדיוק חצי ממלבן/מקבילית!',
      'למשל: בסיס 6 ס״מ וגובה 4 ס״מ → (6 × 4) ÷ 2 = 12 סמ״ר. אל תשכחו לחלק ב-2!',
    ],
    explanationSteps: [
      `שטח משולש = (בסיס × גובה) ÷ 2.`,
      `(${base} × ${height}) ÷ 2 = ${base * height} ÷ 2 = ${ans} סמ"ר.`,
    ],
  };
}

function genGeoQuads5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['parallelogram-area', 'properties', 'rhombus-perim'])
      : pick(['parallelogram-area', 'properties', 'quad-angle', 'rhombus-perim', 'kite-perim']));

  if (mode === 'parallelogram-area') {
    const base = randInt(5, 14);
    const height = randInt(3, 9);
    const side = height + randInt(1, 3);
    const ans = base * height;
    return {
      id: uid('g5qa'),
      topicId: 'geo-quads-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'parallelogram-area',
      promptHe: 'מהו שטח המקבילית שלפניכם בסמ״ר? (שימו לב: כופלים צלע בגובה המאונך לה!)',
      diagram: { type: 'quadrilateral', data: { shape: 'parallelogram', base, height, side } },
      correctAnswer: String(ans),
      hints: [
        'בשטח מקבילית משתמשים תמיד בגובה המאונך (הקו המקווקו), ולא בצלע האלכסונית!',
        'נוסחת שטח מקבילית: בסיס × גובה (בלי לחלק ב-2!).',
      ],
      explanationSteps: [
        `שטח מקבילית = בסיס × גובה (ללא חלוקה ב-2).`,
        `${base} × ${height} = ${ans} סמ"ר.`,
      ],
    };
  }
  if (mode === 'quad-angle') {
    const a1 = pick([70, 80, 85, 90, 95, 100]);
    const a2 = pick([75, 85, 90, 105, 110]);
    const a3 = pick([65, 70, 80, 90, 95]);
    const ans = 360 - a1 - a2 - a3;
    return {
      id: uid('g5qan'),
      topicId: 'geo-quads-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'quad-angle',
      promptHe: `במרובע שלוש מהזוויות הן ${a1}°, ${a2}° ו-${a3}°. מהו גודל הזווית הרביעית במעלות?`,
      correctAnswer: String(ans),
      hints: [
        'סכום 4 הזוויות בכל מרובע הוא תמיד 360° (כמו שני משולשים)!',
        'שלב 1: חברו את שלוש הזוויות הידועות. שלב 2: חסרו את הסכום מ-360°.',
      ],
      explanationSteps: [
        `סכום הזוויות במרובע = 360°.`,
        `סכום שלוש הזוויות הנתונות: ${a1} + ${a2} + ${a3} = ${a1 + a2 + a3}°.`,
        `הזווית הרביעית: 360° - ${a1 + a2 + a3}° = ${ans}°.`,
      ],
    };
  }
  if (mode === 'rhombus-perim') {
    const side = randInt(4, 15);
    const ans = side * 4;
    return {
      id: uid('g5qr'),
      topicId: 'geo-quads-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'rhombus-perim',
      promptHe: `אורך צלע אחת של מעוין הוא ${side} ס״מ. מהו היקף המעוין בס״מ?`,
      // R2-23: Connect quadrilateral rhombus diagram!
      diagram: { type: 'quadrilateral', data: { shape: 'rhombus', side } },
      correctAnswer: String(ans),
      hints: [
        'זוכרים את התכונה המיוחדת של המעוין? כל 4 צלעותיו שוות זו לזו!',
        'כפלו את אורך צלע אחת ב-4 כדי למצוא את ההיקף.',
      ],
      explanationSteps: [
        `במעוין כל 4 הצלעות שוות באורכן (${side} ס"מ כל אחת).`,
        `ההיקף: 4 × ${side} = ${ans} ס"מ.`,
      ],
    };
  }
  if (mode === 'kite-perim') {
    const s1 = randInt(4, 9);
    const s2 = s1 + randInt(2, 6);
    const ans = 2 * (s1 + s2);
    return {
      id: uid('g5qk'),
      topicId: 'geo-quads-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'kite-perim',
      promptHe: `לדלתון יש שני זוגות של צלעות סמוכות שוות: צלע קצרה באורך ${s1} ס״מ וצלע ארוכה באורך ${s2} ס״מ. מהו היקף הדלתון בס״מ?`,
      // R2-23: Connect quadrilateral kite diagram!
      diagram: { type: 'quadrilateral', data: { shape: 'kite', side1: s1, side2: s2 } },
      correctAnswer: String(ans),
      hints: [
        'בדלתון יש שתי צלעות קצרות שוות ושתי צלעות ארוכות שוות!',
        'חברו את כל ארבע הצלעות: פעמיים הצלע הקצרה ועוד פעמיים הצלע הארוכה.',
      ],
      explanationSteps: [
        `ארבע הצלעות של הדלתון הן: ${s1}, ${s1}, ${s2}, ${s2} ס״מ.`,
        `ההיקף: 2 × (${s1} + ${s2}) = ${ans} ס״מ.`,
      ],
    };
  }
  const items = [
    {
      q: 'איזה מרובע מאופיין בכך שכל 4 צלעותיו שוות באורכן, אך זוויותיו אינן חייבות להיות ישרות?',
      ans: 'מעוין',
      opts: ['מעוין', 'טרפז', 'מלבן', 'מקבילית כללית'],
      exp: 'במעוין כל 4 הצלעות שוות באורכן (ריבוע הוא מקרה פרטי של מעוין עם זוויות ישרות).',
    },
    {
      q: 'מהו סכום כל 4 הזוויות הפנימיות בכל מרובע (מלבן, טרפז, דלתון או מקבילית)?',
      ans: '360°',
      opts: ['180°', '270°', '360°', '400°'],
      exp: 'כל מרובע מתחלק על ידי אלכסון ל-2 משולשים: 180° + 180° = 360°.',
    },
    {
      q: 'איזה מרובע הוא בעל זוג אחד בלבד של צלעות נגדיות מקבילות?',
      ans: 'טרפז',
      opts: ['טרפז', 'מקבילית', 'מלבן', 'מעוין'],
      exp: 'בטרפז יש בדיוק זוג אחד של צלעות מקבילות (הבסיסים).',
    },
    {
      q: 'איזה מרובע הוא גם מלבן וגם מעוין (כל הזוויות ישרות וכל הצלעות שוות)?',
      ans: 'ריבוע',
      opts: ['ריבוע', 'דלתון', 'טרפז', 'מקבילית כללית'],
      exp: 'הריבוע מקיים גם את כל תכונות המלבן (4 זוויות ישרות) וגם את כל תכונות המעוין (4 צלעות שוות)!',
    },
    {
      // R2-14: Replace 'משולש' with 'מקבילית' so all 4 options are quadrilaterals!
      q: 'באיזה מרובע יש שני זוגות של צלעות סמוכות שוות (כמו עפיפון)?',
      ans: 'דלתון',
      opts: ['דלתון', 'טרפז', 'מלבן', 'מקבילית'],
      exp: 'בדלתון שני זוגות של צלעות סמוכות שוות והאלכסונים מאונכים זה לזה.',
    },
  ];
  const item = pick(items);
  return {
    id: uid('g5qp'),
    topicId: 'geo-quads-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    kind: 'multiple-choice',
    subSkill: 'properties',
    promptHe: item.q,
    options: shuffle(item.opts),
    correctAnswer: item.ans,
    hints: ['היזכרו בתכונות הצלעות והזוויות של משפחת המרובעים.', 'אפשר ללחוץ על "📖 מדריך לנושא" למעלה כדי להיזכר!'],
    explanationSteps: [item.exp],
  };
}

function genGeoUnits5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['m-to-cm', 'kg-to-g', 'hours-to-min', 'ml-to-l', 'km-to-m']);
  const person = pick(STORY_NAMES);

  if (mode === 'm-to-cm') {
    const tenths = pick(difficulty === 'basic' ? [10, 20, 30, 15, 25] : [15, 25, 35, 45, 55, 65, 22, 38, 42, 75]);
    const meters = tenths / 10;
    const cm = tenths * 10;
    return {
      id: uid('g5um'),
      topicId: 'geo-units-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'm-to-cm',
      promptHe: `${person.name} ${person.m ? 'מדד' : 'מדדה'} חבל באורך ${meters} מטרים. כמה סנטימטרים אורך החבל?`,
      correctAnswer: String(cm),
      hints: ['בכל 1 מטר יש 100 ס"מ.', 'כשעוברים מיחידה גדולה (מטר) לקטנה (ס״מ) — כופלים ב-100!'],
      explanationSteps: [`1 מטר = 100 ס"מ.`, `${meters} × 100 = ${cm} ס"מ.`],
    };
  }
  if (mode === 'kg-to-g') {
    const tenths = pick(difficulty === 'basic' ? [10, 20, 15, 25, 30] : [12, 15, 18, 24, 25, 32, 35, 46, 55]);
    const kg = tenths / 10;
    const gVal = tenths * 100;
    const fruit = pick(['תפוחים', 'ענבים', 'תפוזים', 'אגסים', 'בננות']);
    return {
      id: uid('g5uk'),
      topicId: 'geo-units-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'kg-to-g',
      promptHe: `לטיול המשפחתי של ${person.name} לקחו ${kg} קילוגרם ${fruit}. כמה גרמים זה?`,
      correctAnswer: String(gVal),
      hints: ['בכל 1 ק"ג יש 1,000 גרם.', 'כשעוברים מק״ג לגרם — כופלים ב-1,000!'],
      explanationSteps: [`1 ק"ג = 1,000 גרם.`, `${kg} × 1,000 = ${gVal} גרם.`],
    };
  }
  if (mode === 'hours-to-min') {
    const hrs = pick(difficulty === 'basic' ? [1, 2] : [1, 2, 3]);
    const mins = pick([15, 20, 25, 30, 35, 40, 45]);
    const ans = hrs * 60 + mins;
    const hrsWord = hrs === 1 ? 'שעה' : hrs === 2 ? 'שעתיים' : '3 שעות';
    return {
      id: uid('g5ut'),
      topicId: 'geo-units-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'hours-to-min',
      promptHe: `פעילות בכיתה של ${person.name} נמשכה ${hrsWord} ו-${mins} דקות. כמה דקות זה בסך הכול?`,
      correctAnswer: String(ans),
      hints: [
        'בשעה אחת יש 60 דקות (לא 100!).',
        'המירו קודם את השעות לדקות (כפול 60), ואז הוסיפו את הדקות הנוספות (למשל: שעה ו-10 דקות = 60 + 10 = 70 דקות).',
      ],
      explanationSteps: [`${hrsWord} = ${hrs} × 60 = ${hrs * 60} דקות.`, `${hrs * 60} + ${mins} = ${ans} דקות.`],
    };
  }
  if (mode === 'km-to-m') {
    const tenths = pick([15, 25, 35, 42, 58, 65, 75]);
    const km = tenths / 10;
    const mVal = tenths * 100;
    return {
      id: uid('g5ukm'),
      topicId: 'geo-units-5',
      subject: 'geometry',
      grade: 5,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'km-to-m',
      promptHe: `מסלול ההליכה בטיול השנתי של ${person.name} הוא באורך ${km} קילומטרים. כמה מטרים זה?`,
      correctAnswer: String(mVal),
      hints: ['בכל 1 קילומטר יש 1,000 מטרים.', 'כשעוברים מק״מ למטרים — כופלים ב-1,000!'],
      explanationSteps: [`1 ק"מ = 1,000 מטר.`, `${km} × 1,000 = ${mVal} מטרים.`],
    };
  }
  const ml = pick([1200, 1500, 1800, 2200, 2500, 3500, 4200]);
  const liters = ml / 1000;
  return {
    id: uid('g5ul'),
    topicId: 'geo-units-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    kind: 'numeric-input',
    subSkill: 'ml-to-l',
    promptHe: `בכד מיץ ענבים לכבוד שבת יש ${ml.toLocaleString('en-US')} מ״ל. כמה ליטרים יש בכד?`,
    correctAnswer: String(liters),
    hints: ['בכל 1 ליטר יש 1,000 מ"ל.', 'כשעוברים ממ״ל לליטרים — מחלקים ב-1,000 (מזיזים את הנקודה 3 מקומות שמאלה).'],
    explanationSteps: [`1,000 מ"ל = 1 ליטר.`, `${ml} ÷ 1,000 = ${liters} ליטר.`],
  };
}

function genGeoCircle6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['diameter', 'circumference', 'area'])
      : difficulty === 'challenge'
        ? pick(['area-from-diameter', 'radius-from-circumference', 'area'])
        : pick(['circumference', 'area', 'diameter', 'area-from-diameter', 'radius-from-circumference']));

  const r = pick(difficulty === 'basic' ? [3, 4, 5, 6, 10] : [3, 4, 5, 6, 7, 8, 9, 10, 12]);

  // Grade 6 new sub-skill: Circle area given diameter!
  if (mode === 'area-from-diameter') {
    const rad = pick([3, 4, 5, 6, 7, 10]);
    const d = rad * 2;
    const ans = Number((rad * rad * 3.14).toFixed(2));
    const optSet = new Set<string>([`${ans} סמ"ר`]);
    // Classic trap: using d² × 3.14 instead of r² × 3.14, or computing circumference d × 3.14!
    for (const cand of [
      `${Number((d * d * 3.14).toFixed(2))} סמ"ר`,
      `${Number((d * 3.14).toFixed(2))} סמ"ר`,
      `${Number((rad * 3.14).toFixed(2))} סמ"ר`,
      `${rad * rad} סמ"ר`,
    ]) {
      if (optSet.size < 4) optSet.add(cand);
    }
    return {
      id: uid('g6cad'),
      topicId: 'geo-circle-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'area-from-diameter',
      promptHe: `קוטרו של עיגול הוא d = ${d} ס״מ. מהו שטח העיגול בסמ״ר (π ≈ 3.14)?`,
      diagram: { type: 'circle', data: { diameter: d, showDiameter: true, shadeArea: true, unit: 'ס״מ' } },
      options: shuffle(Array.from(optSet)),
      correctAnswer: `${ans} סמ"ר`,
      hints: [
        'זהירות מהמלכודת: בנוסחת השטח (r × r × π) מציבים את הרדיוס, לא את הקוטר!',
        'שלב 1: חלקו את הקוטר ב-2 כדי למצוא את הרדיוס. שלב 2: חשבו r × r × 3.14!',
      ],
      explanationSteps: [
        `נמצא קודם את הרדיוס: r = ${d} ÷ 2 = ${rad} ס״מ.`,
        `נחשב את שטח העיגול: ${rad} × ${rad} × 3.14 = ${rad * rad} × 3.14 = ${ans} סמ״ר.`,
      ],
    };
  }

  // Grade 6 new sub-skill: Radius from circumference!
  if (mode === 'radius-from-circumference') {
    const rad = pick([3, 4, 5, 6, 8, 10]);
    const d = rad * 2;
    const circ = Number((d * 3.14).toFixed(2));
    return {
      id: uid('g6crc'),
      topicId: 'geo-circle-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'radius-from-circumference',
      promptHe: `היקף של מעגל הוא ${circ} ס״מ (π ≈ 3.14). מהו אורך הרדיוס של המעגל (r) בס״מ?`,
      correctAnswer: String(rad),
      hints: [
        'היקף המעגל = קוטר × 3.14 — לכן חלוקת ההיקף ב-3.14 נותנת את הקוטר!',
        'אל תשכחו את השלב האחרון: הרדיוס הוא בדיוק חצי מהקוטר (קוטר ÷ 2)!',
      ],
      explanationSteps: [
        `נמצא קודם את הקוטר: d = ${circ} ÷ 3.14 = ${d} ס״מ.`,
        `נחלק ב-2 כדי למצוא את הרדיוס: r = ${d} ÷ 2 = ${rad} ס״מ.`,
      ],
    };
  }

  if (mode === 'diameter') {
    const d = r * 2;
    return {
      id: uid('g6cd'),
      topicId: 'geo-circle-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'diameter',
      promptHe: `למעגל יש קוטר של ${d} ס״מ. מהו אורך הרדיוס שלו (r) בס״מ?`,
      diagram: { type: 'circle', data: { diameter: d, showDiameter: true, unit: 'ס״מ' } },
      correctAnswer: String(r),
      hints: [
        'הקוטר עובר מקצה לקצה דרך המרכז — והרדיוס הוא בדיוק חצי מהקוטר!',
        'חלקו את אורך הקוטר ב-2.',
      ],
      explanationSteps: [`רדיוס = קוטר ÷ 2.`, `${d} ÷ 2 = ${r} ס"מ.`],
    };
  }
  if (mode === 'circumference') {
    const d = r * 2;
    const ans = Number((d * 3.14).toFixed(2));
    const optSet = new Set<string>([`${ans} ס"מ`]);
    for (const cand of [
      `${Number((r * 3.14).toFixed(2))} ס"מ`,
      `${Number((r * r * 3.14).toFixed(2))} ס"מ`,
      `${d * 3} ס"מ`,
      `${Number(((d + 2) * 3.14).toFixed(2))} ס"מ`,
    ]) {
      if (optSet.size < 4) optSet.add(cand);
    }
    return {
      id: uid('g6cc'),
      topicId: 'geo-circle-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'circumference',
      promptHe: `חשבו את היקף המעגל שרדיוסו r = ${r} ס״מ (השתמשו ב-π ≈ 3.14):`,
      // R2-21: Pass highlightCircumference: true and unit: 'ס״מ'!
      diagram: { type: 'circle', data: { radius: r, highlightCircumference: true, unit: 'ס״מ' } },
      options: shuffle(Array.from(optSet)),
      correctAnswer: `${ans} ס"מ`,
      hints: [
        'שלב 1: הכפילו את הרדיוס ב-2 כדי לקבל את הקוטר (d = 2 × r).',
        'שלב 2: היקף המעגל = קוטר × 3.14 (למשל: לרדיוס 5 → קוטר 10 → היקף 31.4 ס״מ).',
      ],
      explanationSteps: [
        `קוטר המעגל: d = 2 × ${r} = ${d} ס"מ.`,
        `היקף המעגל: ${d} × 3.14 = ${ans} ס"מ.`,
      ],
    };
  }
  const ans = Number((r * r * 3.14).toFixed(2));
  const areaOptSet = new Set<string>([`${ans} סמ"ר`]);
  for (const cand of [
    `${Number((2 * r * 3.14).toFixed(2))} סמ"ר`,
    `${Number((r * 3.14).toFixed(2))} סמ"ר`,
    `${r * r} סמ"ר`,
    `${Number(((r + 1) * (r + 1) * 3.14).toFixed(2))} סמ"ר`,
  ]) {
    if (areaOptSet.size < 4) areaOptSet.add(cand);
  }
  return {
    id: uid('g6ca'),
    topicId: 'geo-circle-6',
    subject: 'geometry',
    grade: 6,
    strand: 'geometry',
    kind: 'multiple-choice',
    subSkill: 'area',
    promptHe: `חשבו את שטח העיגול שרדיוסו r = ${r} ס״מ (π ≈ 3.14):`,
    diagram: { type: 'circle', data: { radius: r, shadeArea: true, unit: 'ס״מ' } },
    options: shuffle(Array.from(areaOptSet)),
    correctAnswer: `${ans} סמ"ר`,
    hints: [
      'נוסחת שטח עיגול: r × r × π (רדיוס בריבוע כפול 3.14).',
      'למשל: לרדיוס 2 ס״מ, השטח הוא 2 × 2 × 3.14 = 12.56 סמ״ר.',
    ],
    explanationSteps: [
      `שטח עיגול = r² × π.`,
      `${r} × ${r} × 3.14 = ${r * r} × 3.14 = ${ans} סמ"ר.`,
    ],
  };
}

function genGeoSolids6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['volume', 'cube-volume'])
      : difficulty === 'challenge'
        ? pick(['surface-area', 'missing-height'])
        : pick(['volume', 'cube-volume', 'surface-area', 'missing-height']));

  const person = pick(STORY_NAMES);

  // Grade 6 new sub-skill: Surface area of rectangular prism or cube!
  if (mode === 'surface-area') {
    if (difficulty === 'basic') {
      const edge = randInt(3, 7);
      const sa = 6 * edge * edge;
      return {
        id: uid('g6sac'),
        topicId: 'geo-solids-6',
        subject: 'geometry',
        grade: 6,
        strand: 'geometry',
        kind: 'numeric-input',
        subSkill: 'surface-area',
        promptHe: `לקובייה 6 פאות ריבועיות זהות, ואורך כל מקצוע שלה הוא ${edge} ס״מ. מהו שטח הפנים של הקובייה בסמ״ר?`,
        diagram: { type: 'solid-prism', data: { l: edge, w: edge, h: edge } },
        correctAnswer: String(sa),
        hints: [
          'שטח פנים הוא סכום שטחי כל 6 הפאות שעוטפות את הקובייה מבחוץ!',
          'שלב 1: חשבו את שטח פאה אחת (צלע × צלע). שלב 2: כפלו ב-6 פאות!',
        ],
        explanationSteps: [
          `שטח פאה ריבועית אחת: ${edge} × ${edge} = ${edge * edge} סמ״ר.`,
          `שטח פנים של 6 פאות: 6 × ${edge * edge} = ${sa} סמ״ר.`,
        ],
      };
    }
    const l = randInt(4, 9);
    const w = randInt(3, l - 1);
    const h = randInt(2, 6);
    const sa = 2 * (l * w + l * h + w * h);
    return {
      id: uid('g6sa'),
      topicId: 'geo-solids-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'surface-area',
      promptHe: `${person.name} ${person.m ? 'עוטף' : 'עוטפת'} קופסת מתנה בצורת תיבה שאורכה ${l} ס״מ, רוחבה ${w} ס״מ וגובהה ${h} ס״מ. מהו שטח הפנים של התיבה בסמ״ר?`,
      diagram: { type: 'solid-prism', data: { l, w, h } },
      correctAnswer: String(sa),
      hints: [
        'לתיבה יש 3 זוגות של פאות מלבניות זהות: עליונה+תחתונה, קדמית+אחורית, ימנית+שמאלית!',
        'נוסחת שטח פנים: 2 × (אורך × רוחב + אורך × גובה + רוחב × גובה).',
      ],
      explanationSteps: [
        `שטחי 3 הפאות השונות: ${l} × ${w} = ${l * w}, ${l} × ${h} = ${l * h}, ${w} × ${h} = ${w * h}.`,
        `סכום שלושתן: ${l * w} + ${l * h} + ${w * h} = ${l * w + l * h + w * h}.`,
        `נכפול ב-2 (לכל זוג פאות): 2 × ${l * w + l * h + w * h} = ${sa} סמ״ר.`,
      ],
    };
  }

  // Grade 6 new sub-skill: Missing height of rectangular prism given volume!
  if (mode === 'missing-height') {
    const l = randInt(4, 10);
    const w = randInt(3, Math.max(3, l - 1));
    const h = randInt(2, 8);
    const vol = l * w * h;
    return {
      id: uid('g6mh'),
      topicId: 'geo-solids-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'missing-height',
      promptHe: `נפח של תיבה הוא ${vol} סמ״ק. אורכה ${l} ס״מ ורוחבה ${w} ס״מ. מהו גובה התיבה בס״מ?`,
      diagram: { type: 'solid-prism', data: { l, w, h: '?' } },
      correctAnswer: String(h),
      hints: [
        'נפח תיבה = שטח הבסיס × גובה — לכן גובה = נפח ÷ שטח הבסיס!',
        'שלב 1: חשבו את שטח הבסיס (אורך × רוחב). שלב 2: חלקו את הנפח בשטח הבסיס.',
      ],
      explanationSteps: [
        `שטח הבסיס: ${l} × ${w} = ${l * w} סמ״ר.`,
        `גובה התיבה: ${vol} ÷ ${l * w} = ${h} ס״מ.`,
      ],
    };
  }

  if (mode === 'cube-volume') {
    const edge = randInt(3, difficulty === 'challenge' ? 10 : 8);
    const vol = edge * edge * edge;
    return {
      id: uid('g6cb'),
      topicId: 'geo-solids-6',
      subject: 'geometry',
      grade: 6,
      strand: 'geometry',
      kind: 'numeric-input',
      subSkill: 'cube-volume',
      promptHe: `${person.name} ${person.m ? 'בנה' : 'בנתה'} קובייה שכל צלע (מקצוע) שלה באורך ${edge} ס״מ. מהו נפח הקובייה בסמ״ק?`,
      // R2-24: Ensure l === w && w === h so MathDiagram renders a true cube with aria-label="קובייה"!
      diagram: { type: 'solid-prism', data: { l: edge, w: edge, h: edge } },
      correctAnswer: String(vol),
      hints: [
        'בקובייה האורך, הרוחב והגובה שווים כולם לאותו מספר!',
        'נפח קובייה = מקצוע × מקצוע × מקצוע (למשל: לקובייה במקצוע 2 ס״מ, הנפח הוא 2 × 2 × 2 = 8 סמ״ק).',
      ],
      explanationSteps: [
        `נפח קובייה = צלע × צלע × צלע.`,
        `${edge} × ${edge} × ${edge} = ${edge * edge} × ${edge} = ${vol} סמ"ק.`,
      ],
    };
  }

  const l = randInt(5, 10);
  const w = randInt(3, l - 1);
  const h = randInt(2, 6);
  const vol = l * w * h;
  const boxes = [
    `חשבו את נפח התיבה שלפניכם בסמ״ק (אורך ${l}, רוחב ${w}, גובה ${h} ס״מ):`,
    `${person.name} ${person.m ? 'ממלא' : 'ממלאת'} אקווריום מלבני באורך ${l} ס״מ, רוחב ${w} ס״מ וגובה ${h} ס״מ. מהו הנפח שלו בסמ״ק?`,
    `קופסת מתנה בצורת תיבה היא באורך ${l} ס״מ, רוחב ${w} ס״מ וגובה ${h} ס״מ. מהו נפחה בסמ״ק?`,
  ];
  return {
    id: uid('g6sl'),
    topicId: 'geo-solids-6',
    subject: 'geometry',
    grade: 6,
    strand: 'geometry',
    kind: 'numeric-input',
    subSkill: 'volume',
    promptHe: pick(boxes),
    diagram: { type: 'solid-prism', data: { l, w, h } },
    correctAnswer: String(vol),
    hints: [
      'נפח תיבה = אורך × רוחב × גובה.',
      'חשבו קודם את שטח הבסיס (אורך × רוחב) ואז הכפילו בתוצאה את הגובה!',
    ],
    explanationSteps: [
      `שטח הבסיס: ${l} × ${w} = ${l * w} סמ"ר.`,
      `נפח התיבה: ${l * w} × ${h} = ${vol} סמ"ק.`,
    ],
  };
}

// ---------------------------------------------------------------------------
// STRAND 4: WORD PROBLEMS, STATS & GRADE 7 ENRICHMENT
// ---------------------------------------------------------------------------

function genWord4(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['mishloach', 'library'])
      : difficulty === 'challenge'
        ? pick(['trip', 'two-step-div', 'two-step-compare'])
        : pick(['mishloach', 'trip', 'two-step-div', 'two-step-compare']));
  const person = pick(STORY_NAMES);

  // Grade 4 new two-step word problem: subtract/add then divide equally
  if (mode === 'two-step-div') {
    const groups = randInt(3, difficulty === 'challenge' ? 8 : 6);
    const perGroup = randInt(4, difficulty === 'challenge' ? 14 : 9);
    const kept = randInt(4, 15);
    const total = groups * perGroup + kept;
    const stories = [
      `לכבוד מסיבת הכיתה הביאו ${total} סופגניות. שמו ${kept} סופגניות בצד למורים, ואת שאר הסופגניות חילקו שווה בשווה ל-${groups} שולחנות. כמה סופגניות הונחו על כל שולחן?`,
      `${person.name} ${person.m ? 'אסף' : 'אספה'} ${total} אגוזים לטיול. ${person.m ? 'הוא שמר' : 'היא שמרה'} ${kept} אגוזים בכיס, ואת השאר חילק${person.m ? '' : 'ה'} באופן שווה ל-${groups} שקיות. כמה אגוזים בכל שקית?`,
    ];
    return {
      id: uid('m4w4'),
      topicId: 'math-word-4',
      subject: 'math',
      grade: 4,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'two-step-div',
      promptHe: pick(stories),
      correctAnswer: String(perGroup),
      hints: [
        'זו בעיה דו-שלבית! שלב 1: מצאו כמה פריטים נשארו לחלוקה (חיסור).',
        'שלב 2: חלקו את הכמות שנשארה שווה בשווה בין כל הקבוצות (חילוק)!',
      ],
      explanationSteps: [
        `שלב 1 — כמות שנשארה לחלוקה: ${total} - ${kept} = ${total - kept}.`,
        `שלב 2 — חלוקה שווה ל-${groups}: ${total - kept} ÷ ${groups} = ${perGroup}.`,
      ],
    };
  }

  // Grade 4 new two-step word problem: multiplicative comparison + total
  if (mode === 'two-step-compare') {
    const other = pick(STORY_NAMES.filter((n) => n.name !== person.name));
    const base = randInt(difficulty === 'challenge' ? 14 : 7, difficulty === 'challenge' ? 28 : 18);
    const mult = randInt(2, 4);
    const otherAmt = base * mult;
    const total = base + otherAmt;
    return {
      id: uid('m4w5'),
      topicId: 'math-word-4',
      subject: 'math',
      grade: 4,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'two-step-compare',
      promptHe: `ל${person.name} יש ${base} מדבקות כוכב, ול${other.name} יש פי ${mult} יותר מדבקות. כמה מדבקות יש לשניהם ביחד?`,
      correctAnswer: String(total),
      hints: [
        `שלב 1: מצאו כמה מדבקות יש ל${other.name} ("פי ${mult} יותר" פירושו כפל ב-${mult}!).`,
        `שלב 2: חברו את המדבקות של ${person.name} ושל ${other.name} יחד!`,
      ],
      explanationSteps: [
        `שלב 1 — מדבקות של ${other.name}: ${base} × ${mult} = ${otherAmt}.`,
        `שלב 2 — לשניהם יחד: ${base} + ${otherAmt} = ${total} מדבקות.`,
      ],
    };
  }

  if (mode === 'mishloach') {
    const boxes = randInt(3, 9);
    const perBox = randInt(4, 9);
    const extra = randInt(3, 14);
    const ans = boxes * perBox + extra;
    const stories = [
      `לכבוד פורים הכינו בכיתה של ${person.name} ${boxes} סלסילות למשלוח מנות. בכל סלסילה שמו ${perBox} אוזני המן, ועוד ${extra} אוזני המן נשארו על המגש לכיבוד. כמה אוזני המן היו בסך הכול?`,
      `${person.name} ${person.m ? 'סידר' : 'סידרה'} ${boxes} ארגזי ספרים לגמ״ח השכונתי. בכל ארגז נכנסו ${perBox} ספרים, ועוד ${extra} ספרים הונחו על המדף. כמה ספרים היו בסך הכול?`,
    ];
    return {
      id: uid('m4w1'),
      topicId: 'math-word-4',
      subject: 'math',
      grade: 4,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'mishloach',
      promptHe: pick(stories),
      correctAnswer: String(ans),
      hints: [
        'שלב 1: מצאו כמה פריטים יש בתוך כל הקבוצות יחד בעזרת כפל.',
        'שלב 2: הוסיפו לתוצאה את הפריטים הנוספים שנשארו בצד!',
      ],
      explanationSteps: [
        `כמות בקבוצות: ${boxes} × ${perBox} = ${boxes * perBox}.`,
        `נוסיף את השאר: ${boxes * perBox} + ${extra} = ${ans} בסך הכול.`,
      ],
    };
  }
  if (mode === 'library') {
    const teams = randInt(3, 7);
    const total = teams * randInt(4, 9);
    const perTeam = total / teams;
    return {
      id: uid('m4w3'),
      topicId: 'math-word-4',
      subject: 'math',
      grade: 4,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'library',
      promptHe: `בפעילות של ${person.name} חילקו ${total} מדבקות כוכב באופן שווה בין ${teams} קבוצות. כמה מדבקות קיבלה כל קבוצה?`,
      correctAnswer: String(perTeam),
      hints: [
        'כשמחלקים כמות באופן שווה בין קבוצות — משתמשים בפעולת חילוק!',
        'חלקו את המספר הכולל של המדבקות במספר הקבוצות.',
      ],
      explanationSteps: [
        `נחלק את סך המדבקות במספר הקבוצות:`,
        `${total} ÷ ${teams} = ${perTeam} מדבקות לכל קבוצה.`,
      ],
    };
  }
  const price = randInt(11, 24);
  const qty = randInt(2, 5);
  const spent = price * qty;
  const start = spent + randInt(12, 48);
  const ans = start - spent;
  const item = pick(['מחברות', 'טושים', 'חוברות קריאה', 'משחקי קלפים']);
  return {
    id: uid('m4w2'),
    topicId: 'math-word-4',
    subject: 'math',
    grade: 4,
    strand: 'reasoning',
    kind: 'numeric-input',
    subSkill: 'trip',
    promptHe: `ל${person.name} היו ${start} ₪ לקניית ציוד. קנו ${qty} ${item} במחיר ${price} ₪ לכל יחידה. כמה שקלים עודף נשארו?`,
    correctAnswer: String(ans),
    hints: [
      `שלב 1: חשבו כמה עלו כל ה${item} יחד בעזרת כפל.`,
      'שלב 2: חסרו את סכום הקנייה מהכסף שהיה בהתחלה!',
    ],
    explanationSteps: [
      `מחיר ${qty} ${item}: ${qty} × ${price} = ${spent} ₪.`,
      `העודף שנשאר: ${start} - ${spent} = ${ans} ₪.`,
    ],
  };
}

function genStats5(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['average', 'read-chart'])
      : difficulty === 'challenge'
        ? pick(['missing-val', 'average'])
        : pick(['average', 'read-chart', 'missing-val']));
  const person = pick(STORY_NAMES);
  const labels = ['א׳', 'ב׳', 'ג׳', 'ד׳'];

  // R2-11: Generate 4 shuffled bars whose average is avg WITHOUT forcing any bar to equal avg!
  const avg = randInt(difficulty === 'basic' ? 5 : 6, difficulty === 'challenge' ? 18 : 14);
  const d1 = randInt(1, Math.min(4, avg - 2));
  const d2 = randInt(1, Math.min(4, avg - 2));
  const d3 = randInt(1, Math.min(3, avg - 2));
  // Ensure sum of offsets = 0 and none equals 0:
  // [-d1, +d2, -d3, +(d1 - d2 + d3)] — if 4th offset === 0, bump d1 by 1
  const safeD1 = d1 - d2 + d3 === 0 ? d1 + 1 : d1;
  const rawVals = [avg - safeD1, avg + d2, avg - d3, avg + safeD1 - d2 + d3];
  const vals = shuffle(rawVals);
  const sum = vals.reduce((a, b) => a + b, 0);

  if (mode === 'read-chart') {
    const askDiff = Math.random() > 0.4;
    const maxV = Math.max(...vals);
    const minV = Math.min(...vals);
    const ans = askDiff ? maxV - minV : sum;
    return {
      id: uid('m5str'),
      topicId: 'math-stats-5',
      subject: 'math',
      grade: 5,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'read-chart',
      promptHe: askDiff
        ? `הגרף מציג כמה עמודי ספר ${person.m ? 'קרא' : 'קראה'} ${person.name} בארבעה ימים. מהו ההפרש בין היום שבו ${person.m ? 'קרא' : 'קראה'} הכי הרבה ליום שבו ${person.m ? 'קרא' : 'קראה'} הכי מעט?`
        : `הגרף מציג כמה תרגילים ${person.m ? 'פתר' : 'פתרה'} ${person.name} בארבעה ימים. כמה תרגילים ${person.m ? 'פתר' : 'פתרה'} בסך הכול בכל ארבעת הימים?`,
      diagram: { type: 'bar-chart', data: { labels, values: vals, title: askDiff ? 'עמודים ביום' : 'תרגילים ביום' } },
      correctAnswer: String(ans),
      hints: askDiff
        ? [
            'מצאו בגרף את העמודה הגבוהה ביותר ואת העמודה הנמוכה ביותר.',
            'הפרש פירושו חיסור: הערך הגבוה פחות הערך הנמוך!',
          ]
        : [
            'קראו את המספר בראש כל אחת מארבע העמודות.',
            'חברו את כל ארבעת המספרים יחד כדי לקבל את הסך הכול!',
          ],
      explanationSteps: askDiff
        ? [`העמודה הגבוהה ביותר היא ${maxV}, והנמוכה ביותר היא ${minV}.`, `ההפרש: ${maxV} - ${minV} = ${ans}.`]
        : [`מחברים את כל 4 העמודות: ${vals.join(' + ')} = ${sum}.`],
    };
  }

  if (mode === 'missing-val') {
    const known = vals.slice(0, 3);
    const missing = vals[3];
    const knownSum = known.reduce((a, b) => a + b, 0);
    return {
      id: uid('m5stm'),
      topicId: 'math-stats-5',
      subject: 'math',
      grade: 5,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'missing-val',
      promptHe: `הממוצע היומי של ${person.name} בארבעה ימים הוא ${avg} עמודים. בשלושת הימים הראשונים ${person.m ? 'קרא' : 'קראה'} ${known[0]}, ${known[1]} ו-${known[2]} עמודים. כמה עמודים ${person.m ? 'קרא' : 'קראה'} ביום הרביעי?`,
      correctAnswer: String(missing),
      hints: [
        'שלב 1: אם הממוצע ב-4 ימים ידוע, הסכום הכולל של כל 4 הימים הוא ממוצע × 4!',
        'שלב 2: חסרו מהסכום הכולל את סכום שלושת הימים הידועים כדי לגלות את היום הרביעי!',
      ],
      explanationSteps: [
        `סכום כל 4 הימים: ${avg} × 4 = ${sum}.`,
        `סכום 3 הימים הראשונים: ${known.join(' + ')} = ${knownSum}.`,
        `ביום הרביעי: ${sum} - ${knownSum} = ${missing} עמודים.`,
      ],
    };
  }

  const titles = [
    { prompt: `הגרף מציג כמה עמודי ספר ${person.m ? 'קרא' : 'קראה'} ${person.name} בארבעה ימים. מהו הממוצע היומי?`, chart: 'עמודים ביום' },
    { prompt: `הגרף מציג כמה תרגילים ${person.m ? 'פתר' : 'פתרה'} ${person.name} בארבעה ימים. מהו הממוצע היומי?`, chart: 'תרגילים ביום' },
  ];
  const chosen = pick(titles);
  return {
    id: uid('m5st'),
    topicId: 'math-stats-5',
    subject: 'math',
    grade: 5,
    strand: 'reasoning',
    kind: 'numeric-input',
    subSkill: 'average',
    promptHe: chosen.prompt,
    diagram: { type: 'bar-chart', data: { labels, values: vals, title: chosen.chart } },
    correctAnswer: String(avg),
    hints: [
      'ממוצע = סכום כל הנתונים חלקי מספר הנתונים (4 ימים).',
      'שלב 1: חברו את כל ארבע העמודות. שלב 2: חלקו את הסכום ב-4!',
    ],
    explanationSteps: [
      `סכום הנתונים: ${vals.join(' + ')} = ${sum}.`,
      `מחלקים במספר הימים (4): ${sum} ÷ 4 = ${avg}.`,
    ],
  };
}

function genWord6(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['frac-of', 'speed', 'discount'])
      : difficulty === 'challenge'
        ? pick(['find-speed', 'find-time', 'frac-of', 'discount'])
        : pick(['frac-of', 'speed', 'find-speed', 'find-time', 'discount']));
  const person = pick(STORY_NAMES);

  // Grade 6 new sub-skill: Find speed = distance ÷ time!
  if (mode === 'find-speed') {
    const speed = pick([40, 50, 60, 65, 70, 75, 80, 90]);
    const hours = pick([2, 3, 4, 5]);
    const dist = speed * hours;
    return {
      id: uid('m6ws'),
      topicId: 'math-word-6',
      subject: 'math',
      grade: 6,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'find-speed',
      promptHe: `אוטובוס נסע מרחק של ${dist} ק״מ במשך ${hours} שעות במהירות קבועה. מהי מהירות האוטובוס בקמ״ש?`,
      correctAnswer: String(speed),
      hints: [
        'נוסחת תנועה: מהירות = דרך ÷ זמן (כמה קילומטרים עוברים בשעה אחת!).',
        'חלקו את המרחק הכולל במספר השעות.',
      ],
      explanationSteps: [
        `מהירות = דרך ÷ זמן.`,
        `${dist} ÷ ${hours} = ${speed} קמ״ש.`,
      ],
    };
  }

  // Grade 6 new sub-skill: Find time = distance ÷ speed!
  if (mode === 'find-time') {
    const speed = pick([50, 60, 70, 80, 90, 100]);
    const hours = pick([2, 3, 4, 5, 6]);
    const dist = speed * hours;
    return {
      id: uid('m6wt'),
      topicId: 'math-word-6',
      subject: 'math',
      grade: 6,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'find-time',
      promptHe: `רכבת ישראל נסעה מרחק של ${dist} ק״מ במהירות קבועה של ${speed} קמ״ש. כמה שעות ארכה הנסיעה?`,
      correctAnswer: String(hours),
      hints: [
        'נוסחת תנועה: זמן = דרך ÷ מהירות!',
        'בדקו כמה פעמים המרחק של שעה אחת (המהירות) נכנס במרחק הכולל.',
      ],
      explanationSteps: [
        `זמן = דרך ÷ מהירות.`,
        `${dist} ÷ ${speed} = ${hours} שעות.`,
      ],
    };
  }

  if (mode === 'frac-of') {
    const den = pick([4, 5, 6, 8, 9]);
    const num = randInt(2, den - 1);
    const mult = randInt(4, 14);
    const total = den * mult;
    const ans = num * mult;
    const trips = [
      `לטיול השנתי לירושלים יצאו ${total} תלמידים. ${num}/${den} מהתלמידים בחרו במסלול עיר דוד. כמה תלמידים בחרו במסלול עיר דוד?`,
      `בספריית בית הספר של ${person.name} יש ${total} ספרי הרפתקאות. ${num}/${den} מהם הושאלו השבוע. כמה ספרים הושאלו השבוע?`,
      `במבצע חסד אספו ${total} חבילות מזון. ${num}/${den} מהחבילות כבר חולקו בבוקר. כמה חבילות חולקו בבוקר?`,
    ];
    return {
      id: uid('m6w1'),
      topicId: 'math-word-6',
      subject: 'math',
      grade: 6,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'frac-of',
      promptHe: pick(trips),
      correctAnswer: String(ans),
      hints: [
        'שלב 1: כדי למצוא חלק משלם, חלקו קודם את הכמות הכוללת במכנה כדי למצוא חלק אחד!',
        'שלב 2: כפלו את התוצאה במונה (למשל: 3/4 מתוך 20 → 20 ÷ 4 = 5, ואז 5 × 3 = 15)!',
      ],
      explanationSteps: [
        `חלק אחד (1/${den}) מתוך ${total}: ${total} ÷ ${den} = ${mult}.`,
        `${num} חלקים (${num}/${den}): ${mult} × ${num} = ${ans}.`,
      ],
    };
  }
  if (mode === 'discount') {
    const base = pick([80, 120, 160, 200, 240, 300]);
    const pct = pick([10, 20, 25, 50]);
    const off = (base * pct) / 100;
    const finalPrice = base - off;
    const item = pick(['תיק בית ספר', 'משחק קופסה', 'קורקינט לילדים', 'זוג נעלי ספורט', 'שעון יד']);
    return {
      id: uid('m6w3'),
      topicId: 'math-word-6',
      subject: 'math',
      grade: 6,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'discount',
      promptHe: `${item} בחנות עולה ${base} ₪. ${person.name} ${person.m ? 'קנה' : 'קנתה'} אותו במבצע של ${pct}% הנחה. כמה שקלים ${person.m ? 'שילם' : 'שילמה'} ${person.name} לאחר ההנחה?`,
      correctAnswer: String(finalPrice),
      hints: [
        'שלב 1: חשבו כמה שקלים שווה ההנחה מתוך המחיר המקורי.',
        'שלב 2: חסרו את סכום ההנחה מהמחיר המקורי כדי לקבל את המחיר לתשלום!',
      ],
      explanationSteps: [
        `סכום ההנחה (${pct}% מ-${base}): ${base} × ${pct} ÷ 100 = ${off} ₪.`,
        `המחיר אחרי ההנחה: ${base} - ${off} = ${finalPrice} ₪.`,
      ],
    };
  }
  const speed = pick([45, 50, 60, 65, 70, 75, 80, 90]);
  const hours = pick([2, 3, 4, 5]);
  const dist = speed * hours;
  const vehicles = [
    `אוטובוס נסע ממרכז הארץ לצפון במהירות קבועה של ${speed} קמ״ש במשך ${hours} שעות. מהו המרחק שעבר האוטובוס בקילומטרים?`,
    `רכבת ישראל נסעה במהירות קבועה של ${speed} קמ״ש במשך ${hours} שעות. כמה קילומטרים עברה הרכבת?`,
    `${person.m ? 'משפחתו' : 'משפחתה'} של ${person.name} נסעה לטיול בגולן במהירות ממוצעת של ${speed} קמ״ש במשך ${hours} שעות. מהו המרחק שנסעו בק״מ?`,
  ];
  return {
    id: uid('m6w2'),
    topicId: 'math-word-6',
    subject: 'math',
    grade: 6,
    strand: 'reasoning',
    kind: 'numeric-input',
    subSkill: 'speed',
    promptHe: pick(vehicles),
    correctAnswer: String(dist),
    hints: [
      'נוסחת תנועה: דרך = מהירות × זמן.',
      `בכל שעה עוברים ${speed} ק"מ, והנסיעה נמשכה ${hours} שעות.`,
    ],
    explanationSteps: [`דרך = מהירות × זמן = ${speed} × ${hours} = ${dist} ק"מ.`],
  };
}

function genEnrich7(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode = subSkill || pick(['equation', 'negatives']);
  if (mode === 'equation') {
    const coef = randInt(2, difficulty === 'basic' ? 4 : 6);
    const x = randInt(3, difficulty === 'challenge' ? 15 : 10);
    const add = randInt(4, 15);
    const rhs = coef * x + add;
    return {
      id: uid('m7eq'),
      topicId: 'math-enrich-7',
      subject: 'math',
      grade: 7,
      strand: 'reasoning',
      kind: 'numeric-input',
      subSkill: 'equation',
      promptHe: 'אתגר כיתה ז׳ — מצאו את ערך הנעלם x במשוואה:',
      stimulus: `${coef}x + ${add} = ${rhs}`,
      stimulusDir: 'ltr',
      correctAnswer: String(x),
      hints: [
        'שלב 1 (שיטת המאזניים): הפחיתו את המספר החופשי משני אגפי המשוואה כדי לבודד את האיבר עם x.',
        'שלב 2: חלקו את התוצאה במקדם של x כדי למצוא את x!',
      ],
      explanationSteps: [
        `נחסר ${add} משני הצדדים: ${coef}x = ${rhs - add}.`,
        `נחלק ב-${coef}: x = ${rhs - add} ÷ ${coef} = ${x}.`,
        `בדיקה: ${coef} × ${x} + ${add} = ${rhs} ✓`,
      ],
    };
  }
  const a = randInt(-8, -2);
  const b = randInt(5, 13);
  const ans = a + b;
  const secondHint =
    ans > 0
      ? 'ספרו כמה צעדים צריך לעלות עד שמגיעים ל-0, ובדקו כמה צעדים נשארו מעל 0!'
      : ans === 0
        ? 'בדקו כמה צעדים צריך לעלות כדי להגיע בדיוק לנקודת האפס!'
        : 'המרחק מ-0 גדול מהעלייה — לכן עדיין נשארים מתחת לאפס (מספר שלילי)!';
  const secondStep =
    ans > 0
      ? `נשארו עוד ${b} - ${Math.abs(a)} = ${ans} מעלות מעל האפס, ולכן התוצאה היא ${ans}°C.`
      : ans === 0
        ? `עלינו בדיוק ${b} מעלות והגענו בדיוק ל-0°C.`
        : `התקדמנו ${b} צעדים לכיוון 0 ועדיין נשארנו ${Math.abs(ans)} מעלות מתחת לאפס, ולכן התוצאה היא ${ans}°C.`;
  return {
    id: uid('m7ng'),
    topicId: 'math-enrich-7',
    subject: 'math',
    grade: 7,
    strand: 'reasoning',
    kind: 'multiple-choice',
    subSkill: 'negatives',
    promptHe: `בחרמון הייתה הטמפרטורה בלילה ${a}°C, ובבוקר עלתה ב-${b} מעלות. מהי הטמפרטורה בבוקר?`,
    stimulus: `(${a}) + ${b} = ?`,
    stimulusDir: 'ltr',
    diagram: { type: 'number-line', data: { min: -10, max: 10, value: a, steps: 20 } },
    // R2-02: Pass ACTUAL signed-mistake candidate values (not deltas!) — no more constant -2 bug!
    options: makeSignedOptionsFromValues(ans, [-ans, a - b, ans - 2, ans + 2, ans - 1, ans + 1]),
    correctAnswer: String(ans),
    hints: [
      `התחילו מ-(${a}) על ציר המספרים והתקדמו ${b} צעדים ימינה (למעלה).`,
      secondHint,
    ],
    explanationSteps: [
      `מ-(${a}) עד 0 צריך לעלות ${Math.abs(a)} מעלות.`,
      secondStep,
    ],
  };
}

// =========================================================================
// KINDERGARTEN / GRADE 1 VISUAL MATH GENERATORS (תהילה!)
// =========================================================================

const KINDER_OBJECTS = [
  { emoji: '🍎', plural: 'תַּפּוּחִים', spokenPlural: 'תפוחים' },
  { emoji: '🌸', plural: 'פְּרָחִים', spokenPlural: 'פרחים' },
  { emoji: '⭐', plural: 'כּוֹכָבִים', spokenPlural: 'כוכבים' },
  { emoji: '🍓', plural: 'תּוּתִים', spokenPlural: 'תותים' },
  { emoji: '🦋', plural: 'פַּרְפָּרִים', spokenPlural: 'פרפרים' },
  { emoji: '🎈', plural: 'בָּלוֹנִים', spokenPlural: 'בלונים' },
  { emoji: '🐟', plural: 'דָּגִים', spokenPlural: 'דגים' },
  { emoji: '🍪', plural: 'עוּגִיּוֹת', spokenPlural: 'עוגיות' },
];

function genKinderCount0(difficulty: QuestionDifficulty = 'standard'): Question {
  const obj = pick(KINDER_OBJECTS);
  const count = difficulty === 'basic' ? randInt(2, 6) : difficulty === 'challenge' ? randInt(5, 10) : randInt(2, 10);
  // R2-28: minVal = 1 so 0 never appears when counting items!
  const options = makeNumericOptions(count, [-2, -1, 1, 2, 3], '', 1);
  return {
    id: uid('mkc'),
    topicId: 'math-count-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'count',
    promptHe: `כַּמָּה ${obj.plural} יֵשׁ בַּתְּמוּנָה? סִפְרִי בְּנַחַת!`,
    audioHe: `כמה ${obj.spokenPlural} יש בתמונה? ספרי אחד אחד ובחרי את המספר הנכון!`,
    diagram: { type: 'kinder-count', data: { emoji: obj.emoji, leftCount: count } },
    options,
    correctAnswer: String(count),
    hints: [
      `הַצְבִּיעִי עַל כָּל ${obj.emoji} בְּתוֹרוֹ וְסִפְרִי בְּקוֹל מֵ-1 עַד הַסּוֹף!`,
      'סִפְרִי לְאַט מֵהַהַתְחָלָה עַד הָאַחֲרוֹן בְּלִי לְדַלֵּג עַל אַף תְּמוּנָה — הַמִּסְפָּר הָאַחֲרוֹן הוּא הַכַּמּוּת!',
    ],
    explanationSteps: [`כָּל הַכָּבוֹד! סָפַרְנוּ בְּיַחַד וְיֵשׁ בְּדִיּוּק ${count} ${obj.plural} ${obj.emoji}!`],
  };
}

function genKinderCompare0(subSkill?: string, difficulty: QuestionDifficulty = 'standard'): Question {
  const mode =
    subSkill ||
    (difficulty === 'basic'
      ? pick(['visual-compare', 'after', 'bigger'])
      : pick(['visual-compare', 'bigger', 'after', 'before']));

  // R2-22: Visual comparison mode using kinder-count op: 'compare' in full accurate nikud!
  if (mode === 'visual-compare') {
    const pair = shuffle(KINDER_OBJECTS).slice(0, 2);
    const obj1 = pair[0];
    const obj2 = pair[1];
    const maxC = difficulty === 'basic' ? 6 : 9;
    const isEqual = Math.random() < 0.22;
    const leftC = randInt(2, maxC);
    let rightC = isEqual ? leftC : randInt(2, maxC);
    if (!isEqual && rightC === leftC) {
      rightC = leftC < maxC ? leftC + 1 : leftC - 1;
    }
    const askLess = !isEqual && difficulty === 'challenge' && Math.random() > 0.5;
    const opt1 = `${obj1.emoji} ${obj1.plural}`;
    const opt2 = `${obj2.emoji} ${obj2.plural}`;
    const optEq = 'שָׁווֹת בְּדִיּוּק';
    const ans = isEqual
      ? optEq
      : askLess
        ? leftC < rightC
          ? opt1
          : opt2
        : leftC > rightC
          ? opt1
          : opt2;

    return {
      id: uid('mkvc'),
      topicId: 'math-compare-0',
      subject: 'math',
      grade: 0,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'visual-compare',
      promptHe: askLess
        ? `בְּאֵיזוֹ קְבוּצָה יֵשׁ פָּחוֹת?`
        : `בְּאֵיזוֹ קְבוּצָה יֵשׁ יוֹתֵר?`,
      audioHe: askLess
        ? `ספרי את שתי הקבוצות! באיזו קבוצה יש פחות — ${obj1.spokenPlural}, ${obj2.spokenPlural}, או שהן שוות בדיוק?`
        : `ספרי את שתי הקבוצות! באיזו קבוצה יש יותר — ${obj1.spokenPlural}, ${obj2.spokenPlural}, או שהן שוות בדיוק?`,
      diagram: {
        type: 'kinder-count',
        data: { emoji: obj1.emoji, rightEmoji: obj2.emoji, leftCount: leftC, rightCount: rightC, op: 'compare' },
      },
      options: [opt1, opt2, optEq],
      correctAnswer: ans,
      hints: [
        `סִפְרִי כַּמָּה ${obj1.plural} יֵשׁ בַּצַּד הָאֶחָד, וְאַחַר כָּךְ כַּמָּה ${obj2.plural} יֵשׁ בַּצַּד הַשֵּׁנִי!`,
        askLess
          ? 'הַקְּבוּצָה עִם הַמִּסְפָּר הַקָּטָן יוֹתֵר הִיא הַקְּבוּצָה שֶׁיֵּשׁ בָּהּ פָּחוֹת!'
          : 'הַקְּבוּצָה עִם הַמִּסְפָּר הַגָּדוֹל יוֹתֵר הִיא הַקְּבוּצָה שֶׁיֵּשׁ בָּהּ יוֹתֵר — וְאִם הַמִּסְפָּרִים זֵהִים הֵן שָׁווֹת!',
      ],
      explanationSteps: [
        `יֵשׁ ${leftC} ${obj1.plural} וְ-${rightC} ${obj2.plural}.`,
        isEqual
          ? `שְׁתֵּי הַקְּבוּצוֹת שָׁווֹת בְּדִיּוּק (${leftC} = ${rightC})!`
          : `לָכֵן הַתְּשׁוּבָה הַנְּכוֹנָה הִיא: ${ans}!`,
      ],
    };
  }

  if (mode === 'after') {
    const n = randInt(1, 9);
    const ans = n + 1;
    // R2-28: Handle n === 1 (and n === 2) cleanly without "..., 1, 1, ..."!
    const countHint =
      n === 1
        ? 'נִסְפֹּר בְּקוֹל מֵהַהַתְחָלָה: 1, ... מָה אוֹמְרִים מִיָּד אַחֲרֵי 1?'
        : n === 2
          ? 'נִסְפֹּר בְּקוֹל מֵהַהַתְחָלָה: 1, 2, ... מָה בָּא אַחֲרֵי?'
          : `נִסְפֹּר בְּקוֹל: ..., ${n - 1}, ${n}, ... מָה בָּא אַחֲרֵי?`;
    return {
      id: uid('mka'),
      topicId: 'math-compare-0',
      subject: 'math',
      grade: 0,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'after',
      visualEmoji: '🔢',
      promptHe: `אֵיזֶה מִסְפָּר בָּא מִיָּד אַחֲרֵי ${n}?`,
      audioHe: `איזה מספר בא מיד אחרי ${n}?`,
      // R2-04: Correct LTR arrow direction!
      stimulus: `${n} → ?`,
      stimulusDir: 'ltr',
      options: makeNumericOptions(ans, [-2, -1, 1, 2], '', 1),
      correctAnswer: String(ans),
      hints: [
        countHint,
        `הוֹסִיפִי עוֹד אֶצְבַּע אַחַת אַחֲרֵי ${n} וְסִפְרִי כַּמָּה יֵשׁ!`,
      ],
      explanationSteps: [`מְצֻיָּן! בַּסְּפִירָה אַחֲרֵי ${n} מַגִּיעַ הַמִּסְפָּר ${ans}!`],
    };
  }
  if (mode === 'before') {
    const n = randInt(2, 10);
    const ans = n - 1;
    return {
      id: uid('mkb'),
      topicId: 'math-compare-0',
      subject: 'math',
      grade: 0,
      strand: 'numbers',
      kind: 'multiple-choice',
      subSkill: 'before',
      visualEmoji: '🔢',
      promptHe: `אֵיזֶה מִסְפָּר בָּא לִפְנֵי ${n}?`,
      audioHe: `איזה מספר בא לפני ${n}?`,
      // R2-04: Correct LTR arrow direction!
      stimulus: `? → ${n}`,
      stimulusDir: 'ltr',
      options: makeNumericOptions(ans, [-1, 1, 2, 3], '', 1),
      correctAnswer: String(ans),
      hints: [
        `נִסְפֹּר מֵ-1 וְנִשְׁמַע מָה אוֹמְרִים לִפְנֵי ${n}!`,
        `הָרִימִי ${n} אֶצְבָּעוֹת וְהוֹרִידִי אֶצְבַּע אַחַת — כַּמָּה נִשְׁאֲרוּ?`,
      ],
      explanationSteps: [`יֹופִי! לִפְנֵי ${n} בָּא הַמִּסְפָּר ${ans}!`],
    };
  }
  const nums = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]).slice(0, 4);
  const maxVal = Math.max(...nums);
  return {
    id: uid('mkg'),
    topicId: 'math-compare-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'bigger',
    visualEmoji: '⚖️',
    promptHe: 'אֵיזֶה מִסְפָּר הוּא הֲכִי גָּדוֹל?',
    audioHe: 'איזה מספר הוא הכי גדול מבין המספרים שלפנייך?',
    options: nums.map(String),
    correctAnswer: String(maxVal),
    hints: [
      'הַמִּסְפָּר שֶׁמַּגִּיעַ הֲכִי מְאֻחָר בַּסְּפִירָה הוּא הֲכִי גָּדוֹל!',
      'סִפְרִי מֵ-1 עַד 10 וּבִדְקִי אֵיזֶה מֵהַמִּסְפָּרִים בַּכַּפְתּוֹרִים מַגִּיעַ אַחֲרוֹן!',
    ],
    explanationSteps: [`כָּל הַכָּבוֹד! ${maxVal} הוּא הַמִּסְפָּר הֲכִי גָּדוֹל!`],
  };
}

function genKinderAdd0(difficulty: QuestionDifficulty = 'standard'): Question {
  const obj = pick(KINDER_OBJECTS);
  const maxSum = difficulty === 'basic' ? 6 : 10;
  const a = difficulty === 'challenge' ? randInt(3, 6) : randInt(1, Math.min(5, maxSum - 1));
  const b = difficulty === 'challenge' ? randInt(Math.max(2, 6 - a), maxSum - a) : randInt(1, maxSum - a);
  const ans = a + b;
  return {
    id: uid('mkadd'),
    topicId: 'math-add-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'add',
    promptHe: `כַּמָּה ${obj.plural} יֵשׁ בְּיַחַד? (${a} + ${b})`,
    audioHe: `כמה ${obj.spokenPlural} יש ביחד? ${a} ועוד ${b}. ספרי את כולם ביחד!`,
    diagram: { type: 'kinder-count', data: { emoji: obj.emoji, leftCount: a, rightCount: b, op: '+' } },
    // R2-28: minVal = 1 so 0 never appears as an addition answer option!
    options: makeNumericOptions(ans, [-2, -1, 1, 2], '', 1),
    correctAnswer: String(ans),
    hints: [
      `בַּקְּבוּצָה הָרִאשׁוֹנָה יֵשׁ ${a}, וּבַשְּׁנִיָּה יֵשׁ ${b} — סִפְרִי אֶת כֻּלָּם יַחַד!`,
      `הַתְחִילִי מֵ-${a} וְהַמְשִׁיכִי לִסְפֹּר עוֹד ${b} קָדִימָה עַל הָאֶצְבָּעוֹת!`,
    ],
    explanationSteps: [`מְצֻיָּן! ${a} + ${b} = ${ans} ${obj.plural} ${obj.emoji}!`],
  };
}

function genKinderSub0(difficulty: QuestionDifficulty = 'standard'): Question {
  const obj = pick(KINDER_OBJECTS);
  const total = difficulty === 'basic' ? randInt(3, 6) : difficulty === 'challenge' ? randInt(6, 10) : randInt(4, 10);
  const take = randInt(1, total - 1);
  const ans = total - take;
  return {
    id: uid('mksub'),
    topicId: 'math-sub-0',
    subject: 'math',
    grade: 1,
    strand: 'numbers',
    kind: 'multiple-choice',
    subSkill: 'sub',
    promptHe: `הָיוּ ${total} ${obj.plural}, נָתַנּוּ ${take}. כַּמָּה נִשְׁאֲרוּ? (${total} − ${take})`,
    audioHe: `היו ${total} ${obj.spokenPlural}, ונתנו ${take}. כמה ${obj.spokenPlural} נשארו? ספרי רק את מה שנשאר צבעוני!`,
    diagram: { type: 'kinder-count', data: { emoji: obj.emoji, leftCount: total, crossedOut: take, op: '-' } },
    options: makeNumericOptions(ans, [-2, -1, 1, 2], '', 1),
    correctAnswer: String(ans),
    hints: [
      `סִפְרִי רַק אֶת הַ-${obj.plural} הַצִּבְעוֹנִיִּים שֶׁלֹּא מְחֻקִּים!`,
      `הָרִימִי ${total} אֶצְבָּעוֹת וְהוֹרִידִי ${take} — כַּמָּה אֶצְבָּעוֹת נִשְׁאֲרוּ?`,
    ],
    explanationSteps: [`כָּל הַכָּבוֹד! ${total} − ${take} = ${ans} ${obj.plural} נִשְׁאֲרוּ!`],
  };
}

function genKinderShapes0(difficulty: QuestionDifficulty = 'standard'): Question {
  const shapes = [
    { id: 'circle', name: 'עִגּוּל', spoken: 'עיגול', color: '#E8735A', hint: 'לַצּוּרָה הַזּוֹ אֵין אַף פִּנָּה — הִיא עֲגֻלָּה כְּמוֹ שֶׁמֶשׁ!', hint2: 'הִיא מִתְגַּלְגֶּלֶת כְּמוֹ כַּדּוּר אוֹ גַּלְגַּל!' },
    { id: 'triangle', name: 'מְשֻׁלָּשׁ', spoken: 'משולש', color: '#2F9B82', hint: 'סִפְרִי אֶת הַפִּנּוֹת: 1, 2, 3 — שָׁלוֹשׁ פִּנּוֹת!', hint2: 'הַשֵּׁם שֶׁל הַצּוּרָה מַזְכִּיר אֶת הַמִּסְפָּר שָׁלוֹשׁ!' },
    { id: 'square', name: 'רִבּוּעַ', spoken: 'ריבוע', color: '#2B78A8', hint: 'יֵשׁ לוֹ 4 צְלָעוֹת שָׁווֹת בְּדִיּוּק!', hint2: 'הַשֵּׁם שֶׁל הַצּוּרָה מַזְכִּיר אֶת הַמִּסְפָּר אַרְבַּע!' },
    { id: 'rectangle', name: 'מַלְבֵּן', spoken: 'מלבן', color: '#E09B18', hint: 'הוּא אָרֹךְ כְּמוֹ דֶּלֶת אוֹ סֵפֶר עִם 4 פִּנּוֹת!', hint2: 'יֵשׁ לוֹ שְׁתֵּי צְלָעוֹת אֲרֻכּוֹת וּשְׁתֵּי צְלָעוֹת קְצָרוֹת!' },
    { id: 'star', name: 'כּוֹכָב', spoken: 'כוכב', color: '#D4A024', hint: 'הוּא נוֹצֵץ בַּשָּׁמַיִם בַּלַּיְלָה!', hint2: 'יֵשׁ לוֹ 5 שְׁפִּיצִים יָפִים שֶׁמְּאִירִים בַּחֹשֶׁךְ!' },
    // R2-05: Accurate geometric description of rhombus in full nikud (no "4 פינות חדות", no "עפיפון")!
    { id: 'diamond', name: 'מְעֻיָּן', spoken: 'מעוין', color: '#A34E9B', hint: 'יֵשׁ לוֹ 4 צְלָעוֹת שָׁווֹת כְּמוֹ יַהֲלוֹם!', hint2: 'הוּא דּוֹמֶה לְיַהֲלוֹם וְהַשֵּׁם שֶׁלּוֹ מַתְחִיל בָּאוֹת מֵם!' },
  ];
  const pool = difficulty === 'basic' ? shapes.slice(0, 4) : shapes;
  const target = pick(pool);
  const others = shuffle(shapes.filter((s) => s.id !== target.id)).slice(0, 3);
  return {
    id: uid('mksh'),
    topicId: 'math-shapes-0',
    subject: 'math',
    grade: 0,
    strand: 'geometry',
    kind: 'multiple-choice',
    subSkill: 'shapes',
    promptHe: 'אֵיזוֹ צוּרָה מוֹפִיעָה בַּתְּמוּנָה?',
    audioHe: 'הסתכלי על הצורה הצבעונית שלפנייך! איך קוראים לצורה הזאת?',
    diagram: { type: 'kinder-shapes', data: { shape: target.id, color: target.color } },
    options: shuffle([target.name, ...others.map((o) => o.name)]),
    correctAnswer: target.name,
    hints: [target.hint, target.hint2],
    explanationSteps: [`כָּל הַכָּבוֹד! זוֹ צוּרַת ${target.name}!`],
  };
}

/** Generate a math question for a given grade & strand (used by Adaptive Diagnostic) */
export function generateMathByGradeStrand(
  grade: GradeLevel,
  strand: string,
  difficulty: QuestionDifficulty = 'standard'
): Question {
  const map: Record<string, Partial<Record<GradeLevel, string>>> = {
    numbers: {
      0: 'math-count-0',
      1: 'math-add-0',
      2: 'math-add-sub-2',
      3: 'math-mul-div-3',
      4: 'math-order-ops-4',
      5: 'math-divisibility-5',
      6: 'math-powers-6',
      7: 'math-enrich-7',
    },
    fractions: {
      0: 'math-compare-0',
      1: 'math-sub-0',
      2: 'math-add-sub-2',
      3: 'math-frac-basic-3',
      4: 'math-frac-intro-4',
      5: 'math-frac-addsub-5',
      6: 'math-percent-6',
      7: 'math-ratio-6',
    },
    geometry: {
      0: 'math-shapes-0',
      1: 'math-shapes-0',
      2: 'geo-shapes-3',
      3: 'geo-shapes-3',
      4: 'geo-rect-area-4',
      5: 'geo-triangles-5',
      6: 'geo-circle-6',
      // R2-01: Fixed from non-existent 'geo-angles-7' to real 'geo-angles-parallel-7'!
      7: 'geo-angles-parallel-7',
    },
    algebra: {
      5: 'math-order-ops-4',
      6: 'math-integers-7',
      7: 'math-equations-7',
    },
    reasoning: {
      0: 'math-add-0',
      1: 'math-sub-0',
      2: 'math-add-sub-2',
      3: 'math-mul-div-3',
      4: 'math-word-4',
      5: 'math-stats-5',
      6: 'math-word-6',
      7: 'math-enrich-7',
    },
  };
  const topicId = map[strand]?.[grade] || 'math-order-ops-4';
  const q = generateMathQuestion(topicId, undefined, difficulty);
  return { ...q, grade, strand };
}
