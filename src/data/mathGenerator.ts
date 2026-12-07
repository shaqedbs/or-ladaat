import type { GradeLevel, Question } from '../types';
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

function makeNumericOptions(correct: number, deltas: number[], suffix = ''): string[] {
  const set = new Set<string>([`${correct}${suffix}`]);
  for (const delta of deltas) {
    const cand = correct + delta;
    if (cand >= 0 && !set.has(`${cand}${suffix}`)) {
      set.add(`${cand}${suffix}`);
    }
    if (set.size >= 4) break;
  }
  let bump = 1;
  while (set.size < 4) {
    const cand = correct + bump++;
    set.add(`${cand}${suffix}`);
  }
  return shuffle(Array.from(set));
}

function makeSignedOptions(correct: number, deltas: number[]): string[] {
  const set = new Set<string>([String(correct)]);
  for (const d of deltas) {
    set.add(String(correct + d));
    if (set.size >= 4) break;
  }
  let k = 1;
  while (set.size < 4) set.add(String(correct + k++));
  return shuffle(Array.from(set));
}

export function generateMathQuestion(topicId: string, subSkillHint?: string): Question {
  switch (topicId) {
    case 'math-count-0':
      return genKinderCount0();
    case 'math-compare-0':
      return genKinderCompare0();
    case 'math-add-0':
      return genKinderAdd0();
    case 'math-sub-0':
      return genKinderSub0();
    case 'math-shapes-0':
      return genKinderShapes0();
    case 'math-add-sub-2':
      return genAddSub2(subSkillHint);
    case 'math-mul-div-3':
      return genMulDiv3(subSkillHint);
    case 'math-place-value-4':
      return genPlaceValue4(subSkillHint);
    case 'math-vertical-ops-4':
      return genVerticalOps4(subSkillHint);
    case 'math-order-ops-4':
      return genOrderOps4(subSkillHint);
    case 'math-divisibility-5':
      return genDivisibility5(subSkillHint);
    case 'math-powers-6':
      return genPowers6(subSkillHint);
    case 'math-frac-intro-4':
      return genFracIntro4(subSkillHint);
    case 'math-frac-addsub-5':
      return genFracAddSub5(subSkillHint);
    case 'math-decimals-5':
      return genDecimals5(subSkillHint);
    case 'math-frac-muldiv-6':
      return genFracMulDiv6(subSkillHint);
    case 'math-dec-muldiv-6':
      return genDecMulDiv6(subSkillHint);
    case 'math-percent-6':
      return genPercent6(subSkillHint);
    case 'math-ratio-6':
      return genRatio6(subSkillHint);
    case 'geo-shapes-3':
      return genGeoShapes3(subSkillHint);
    case 'geo-angles-4':
      return genGeoAngles4(subSkillHint);
    case 'geo-rect-area-4':
      return genGeoRectArea4(subSkillHint);
    case 'geo-triangles-5':
      return genGeoTriangles5(subSkillHint);
    case 'geo-quads-5':
      return genGeoQuads5(subSkillHint);
    case 'geo-units-5':
      return genGeoUnits5(subSkillHint);
    case 'geo-circle-6':
      return genGeoCircle6(subSkillHint);
    case 'geo-solids-6':
      return genGeoSolids6(subSkillHint);
    case 'math-word-4':
      return genWord4(subSkillHint);
    case 'math-stats-5':
      return genStats5(subSkillHint);
    case 'math-word-6':
      return genWord6(subSkillHint);
    case 'math-enrich-7':
      return genEnrich7(subSkillHint);
    default: {
      const m = topicId.match(/-(\d)$/);
      const inferredGrade = (m ? Math.max(0, Math.min(7, Number(m[1]))) : 5) as GradeLevel;
      const expanded = generateExpandedTopicQuestion(topicId, inferredGrade);
      if (expanded) return expanded;
      return genOrderOps4();
    }
  }
}

// ---------------------------------------------------------------------------
// STRAND 1: NUMBERS & OPERATIONS
// ---------------------------------------------------------------------------

function genAddSub2(subSkill?: string): Question {
  const mode = subSkill || pick(['add', 'sub']);
  if (mode === 'add') {
    const a = randInt(125, 489);
    const b = randInt(117, 398);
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
        `חברו קודם את ספרות האחדות: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}. אל תשכחו המרה אם יש 10 או יותר!`,
        `אפשר גם לפרק: (${Math.floor(a / 100) * 100} + ${Math.floor(b / 100) * 100}) + (${a % 100} + ${b % 100}).`,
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
  const b = randInt(118, 365);
  const ans = randInt(115, 420);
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
      `אם ספרת האחדות למעלה (${a % 10}) קטנה מספרת האחדות למטה (${b % 10}), פורטים עשרת אחת לעשר אחדות.`,
      `אפשר לבדוק: מה צריך להוסיף ל-${b} כדי להגיע ל-${a}?`,
    ],
    explanationSteps: [
      `מחסירים מאות, עשרות ואחדות עם פריטה היכן שנדרש.`,
      `${a} - ${Math.floor(b / 100) * 100} = ${a - Math.floor(b / 100) * 100}`,
      `נמשיך לחסר את העשרות והאחדות (${b % 100}): התוצאה היא ${ans}.`,
      `בדיקה בחיבור: ${ans} + ${b} = ${a} ✓`,
    ],
  };
}

function genMulDiv3(subSkill?: string): Question {
  const mode = subSkill || pick(['mul', 'div', 'mul10']);
  if (mode === 'mul') {
    const a = randInt(3, 9);
    const b = randInt(4, 9);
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
      options: makeNumericOptions(ans, [a, -a, b, -b, 2, -2]),
      correctAnswer: String(ans),
      hints: [
        `חשבו על ${a} קבוצות שבכל אחת יש ${b}.`,
        `אפשר לפרק: ${a} × ${b} = (${a} × ${b - 1}) + ${a} = ${a * (b - 1)} + ${a}.`,
      ],
      explanationSteps: [
        `כפל הוא חיבור חוזר: ${a} פעמים ${b}.`,
        `${a} × ${b} = ${ans}.`,
      ],
    };
  }
  if (mode === 'div') {
    const b = randInt(3, 9);
    const ans = randInt(3, 9);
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
        `${b} × ${ans - 1} = ${b * (ans - 1)}, עוד ${b} אחד ומגיעים ל-${a}!`,
      ],
      explanationSteps: [
        `חילוק הוא ההפך מכפל.`,
        `מכיוון ש-${ans} × ${b} = ${a}, אז ${a} ÷ ${b} = ${ans}.`,
      ],
    };
  }
  const n = randInt(12, 89);
  const factor = pick([10, 100]);
  const ans = n * factor;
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
    options: shuffle([String(ans), String(n * (factor === 10 ? 100 : 10)), String(ans + factor), String(n + factor)]),
    correctAnswer: String(ans),
    hints: [
      `בכפל ב-${factor} פשוט מצרפים את האפסים של ${factor} לסוף המספר!`,
      `למספר ${factor} יש ${factor === 10 ? 'אפס אחד' : 'שני אפסים'}.`,
    ],
    explanationSteps: [
      `כופלים ${n} ב-1 ומצרפים ${factor === 10 ? '0 אחד' : 'שני אפסים (00)'}.`,
      `לכן ${n} × ${factor} = ${ans}.`,
    ],
  };
}

function genPlaceValue4(subSkill?: string): Question {
  const mode = subSkill || pick(['digit-val', 'round']);
  if (mode === 'digit-val') {
    const tenTh = randInt(1, 8);
    const th = randInt(1, 9);
    const hun = randInt(1, 9);
    const ten = randInt(1, 9);
    const one = randInt(1, 9);
    const digits = [tenTh, th, hun, ten, one];
    // ensure unique digit for picked slot
    const used = new Set<number>();
    for (let i = 0; i < digits.length; i++) {
      while (used.has(digits[i])) digits[i] = (digits[i] % 9) + 1;
      used.add(digits[i]);
    }
    const num = digits[0] * 10000 + digits[1] * 1000 + digits[2] * 100 + digits[3] * 10 + digits[4];
    const slot = pick([0, 1, 2]);
    const places = [10000, 1000, 100];
    const placeNames = ['עשרות אלפים', 'אלפים', 'מאות'];
    const targetDigit = digits[slot];
    const ans = targetDigit * places[slot];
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
      options: shuffle([
        ans.toLocaleString('en-US'),
        String(targetDigit),
        (targetDigit * (places[slot] / 10)).toLocaleString('en-US'),
        (targetDigit * (places[slot] * 10)).toLocaleString('en-US'),
      ]),
      correctAnswer: ans.toLocaleString('en-US'),
      hints: [
        `ספרו את המיקום של הספרה ${targetDigit} מימין לשמאל: אחדות, עשרות, מאות, אלפים, עשרות אלפים.`,
        `הספרה ${targetDigit} נמצאת במקום ה${placeNames[slot]}.`,
      ],
      explanationSteps: [
        `במספר ${num.toLocaleString('en-US')}, הספרה ${targetDigit} נמצאת בעמודת ה${placeNames[slot]}.`,
        `לכן ערכה הוא ${targetDigit} × ${places[slot].toLocaleString('en-US')} = ${ans.toLocaleString('en-US')}.`,
      ],
    };
  }
  const base = randInt(12, 88) * 100;
  const rem = randInt(12, 89);
  const num = base + rem;
  const rounded = rem >= 50 ? base + 100 : base;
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
    options: shuffle([
      rounded.toLocaleString('en-US'),
      (rem >= 50 ? base : base + 100).toLocaleString('en-US'),
      (base + 200).toLocaleString('en-US'),
      (Math.max(100, base - 100)).toLocaleString('en-US'),
    ]),
    correctAnswer: rounded.toLocaleString('en-US'),
    hints: [
      `כדי לעגל למאות, מסתכלים על ספרת העשרות (${Math.floor(rem / 10)}).`,
      `אם ספרת העשרות היא 5 ומעלה — מעגלים כלפי מעלה; אם 0–4 — מעגלים כלפי מטה.`,
    ],
    explanationSteps: [
      `המספר ${num.toLocaleString('en-US')} נמצא בין ${base.toLocaleString('en-US')} ל-${(base + 100).toLocaleString('en-US')}.`,
      `ספרת העשרות היא ${Math.floor(rem / 10)}, שהיא ${Math.floor(rem / 10) >= 5 ? '5 או יותר, ולכן מעגלים למעלה' : 'קטנה מ-5, ולכן מעגלים למטה'}.`,
      `התוצאה: ${rounded.toLocaleString('en-US')}.`,
    ],
  };
}

function genVerticalOps4(subSkill?: string): Question {
  const mode = subSkill || pick(['mul2', 'div-rem']);
  if (mode === 'mul2') {
    const a = randInt(14, 38);
    const b = randInt(12, 24);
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
        `פרקו את ${b} ל-${Math.floor(b / 10) * 10} + ${b % 10}.`,
        `${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}, וכעת הוסיפו את ${a} × ${b % 10} = ${a * (b % 10)}.`,
      ],
      explanationSteps: [
        `נשתמש בחוק הפילוג (או כפל במאונך):`,
        `${a} × ${Math.floor(b / 10) * 10} = ${a * Math.floor(b / 10) * 10}`,
        `${a} × ${b % 10} = ${a * (b % 10)}`,
        `נחבר את שתי המכפלות: ${a * Math.floor(b / 10) * 10} + ${a * (b % 10)} = ${ans}.`,
      ],
    };
  }
  const divisor = randInt(4, 8);
  const quotient = randInt(6, 15);
  const rem = randInt(1, divisor - 1);
  const dividend = divisor * quotient + rem;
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
      `${quotient - 1} (שארית ${rem + 1})`,
      `${quotient + 1} (שארית ${Math.max(1, rem - 1)})`,
      `${quotient} (שארית ${rem === 1 ? 2 : 1})`,
    ]),
    correctAnswer: `${quotient} (שארית ${rem})`,
    hints: [
      `מהי הכפולה הגדולה ביותר של ${divisor} שקטנה או שווה ל-${dividend}?`,
      `${divisor} × ${quotient} = ${divisor * quotient}. כמה נשאר עד ${dividend}?`,
    ],
    explanationSteps: [
      `נחפש כמה פעמים ${divisor} נכנס ב-${dividend}: ${divisor} × ${quotient} = ${divisor * quotient}.`,
      `השארית היא ${dividend} - ${divisor * quotient} = ${rem} (קטנה מ-${divisor} ✓).`,
      `לכן המנה היא ${quotient} ושארית ${rem}.`,
    ],
  };
}

function genOrderOps4(subSkill?: string): Question {
  const mode = subSkill || pick(['no-paren', 'with-paren']);
  if (mode === 'no-paren') {
    const a = randInt(4, 18);
    const b = randInt(2, 8);
    const c = randInt(3, 9);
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
      options: makeNumericOptions(ans, [trap - ans, b, -c, a, 2]),
      correctAnswer: String(ans),
      hints: [
        'זוכרים את כלל הזהב? כפל וחילוק קודמים לחיבור וחיסור!',
        `פתרו קודם את ${b} × ${c} = ${b * c}, ורק אחר כך הוסיפו ${a}.`,
      ],
      explanationSteps: [
        `שלב 1 (כפל קודם): ${b} × ${c} = ${b * c}.`,
        `שלב 2 (חיבור): ${a} + ${b * c} = ${ans}.`,
      ],
    };
  }
  const a = randInt(3, 12);
  const b = randInt(2, 9);
  const c = randInt(2, 6);
  const prod = (a + b) * c;
  const d = randInt(2, Math.min(15, prod - 2));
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
      `תמיד מתחילים במה שבתוך הסוגריים: ${a} + ${b} = ${a + b}.`,
      `אחרי הסוגריים כופלים ב-${c} (${(a + b) * c}), ובסוף מחסירים ${d}.`,
    ],
    explanationSteps: [
      `שלב 1 (סוגריים): ${a} + ${b} = ${a + b}.`,
      `שלב 2 (כפל): ${a + b} × ${c} = ${(a + b) * c}.`,
      `שלב 3 (חיסור): ${(a + b) * c} - ${d} = ${ans}.`,
    ],
  };
}

function genDivisibility5(subSkill?: string): Question {
  const mode = subSkill || pick(['div3', 'prime']);
  if (mode === 'div3') {
    const good = pick([126, 243, 351, 417, 528, 612, 735, 846]);
    const bads = [124, 245, 352, 418, 529, 614, 737, 848];
    const distractors = shuffle(bads).slice(0, 3);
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
  const prime = pick([11, 13, 17, 19, 23, 29, 31, 37]);
  const composites = shuffle([15, 21, 27, 33, 35, 39, 45, 49]).slice(0, 3);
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

function genPowers6(subSkill?: string): Question {
  const mode = subSkill || pick(['pow', 'sqrt', 'pow-ops']);
  if (mode === 'pow') {
    const pairs: [number, number][] = [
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
      options: shuffle(Array.from(new Set([String(ans), String(base * exp), String(ans + base), String(Math.max(1, ans - base))]))),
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
    const r = randInt(4, 12);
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
        `בדקו: ${r - 1} × ${r - 1} = ${(r - 1) * (r - 1)} — קרוב מאוד!`,
      ],
      explanationSteps: [`מכיוון ש-${r} × ${r} = ${sq}, השורש הריבועי √${sq} שווה ל-${r}.`],
    };
  }
  const a = randInt(2, 5);
  const b = randInt(2, 4);
  const c = randInt(3, 12);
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
      `שלב ראשון — חשבו את החזקה: ${a}² = ${a} × ${a} = ${a * a}.`,
      `שלב שני — חשבו את הכפל: ${b} × ${c} = ${b * c}, ובסוף חברו.`,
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

function genFracIntro4(subSkill?: string): Question {
  const mode = subSkill || pick(['visual-pie', 'compare', 'equiv']);
  if (mode === 'visual-pie') {
    const den = pick([4, 5, 6, 8]);
    const num = randInt(1, den - 1);
    const ans = `${num}/${den}`;
    const opts = new Set<string>([ans]);
    opts.add(`${den - num}/${den}`);
    opts.add(`${num}/${den + 2}`);
    opts.add(`${Math.min(den, num + 1)}/${den}`);
    while (opts.size < 4) opts.add(`${randInt(1, den - 1)}/${den + 1}`);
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
      options: shuffle(Array.from(opts)),
      correctAnswer: ans,
      hints: [
        `ספרו לכמה חלקים שווים מחולק העיגול (זה המכנה — למטה).`,
        `ספרו כמה חלקים צבועים (זה המונה — למעלה).`,
      ],
      explanationSteps: [
        `העיגול מחולק ל-${den} חלקים שווים → המכנה הוא ${den}.`,
        `צבועים ${num} חלקים → המונה הוא ${num}.`,
        `לכן השבר הצבוע הוא ${num}/${den}.`,
      ],
    };
  }
  if (mode === 'compare') {
    const num = randInt(1, 3);
    const d1 = pick([4, 5, 6]);
    const d2 = d1 + pick([2, 3]);
    const leftBigger = Math.random() > 0.5;
    const fLeft = leftBigger ? `${num}/${d1}` : `${num}/${d2}`;
    const fRight = leftBigger ? `${num}/${d2}` : `${num}/${d1}`;
    const ans = leftBigger ? '>' : '<';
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
      diagram: {
        type: 'fraction-bar',
        data: {
          left: { num, den: leftBigger ? d1 : d2 },
          right: { num, den: leftBigger ? d2 : d1 },
        },
      },
      options: ['>', '<', '='],
      correctAnswer: ans,
      hints: [
        'לשני השברים יש אותו מונה! השוו את גודל החלקים (המכנים).',
        'ככל שהמכנה קטן יותר, כל פרוסה גדולה יותר!',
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
      `נסו לכפול את המונה (${n}) ואת המכנה (${d}) ב-${k}.`,
    ],
    explanationSteps: [
      `נרחיב את השבר ${n}/${d} פי ${k}:`,
      `מונה: ${n} × ${k} = ${n * k} | מכנה: ${d} × ${k} = ${d * k}.`,
      `לכן ${n}/${d} = ${ans}.`,
    ],
  };
}

function genFracAddSub5(subSkill?: string): Question {
  const mode = subSkill || pick(['same-den', 'diff-den']);
  if (mode === 'same-den') {
    const den = pick([6, 8, 9, 10, 12]);
    const n1 = randInt(1, Math.floor(den / 2));
    const n2 = randInt(1, den - n1 - 1);
    const sumN = n1 + n2;
    const [sn, sd] = simplifyFrac(sumN, den);
    const ans = sd === 1 ? String(sn) : `${sumN}/${den}`;
    const accepted = [ans, `${sn}/${sd}`];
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
      options: shuffle([ans, `${sumN}/${den * 2}`, `${Math.max(1, sumN - 1)}/${den}`, `${sumN + 1}/${den}`]),
      correctAnswer: ans,
      acceptedAnswers: accepted,
      hints: [
        'המכנים כבר שווים! מחברים רק את המונים והמכנה נשאר זהה.',
        `חברו ${n1} + ${n2} מעל המכנה ${den}.`,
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
  const displayAns = raw;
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
    options: shuffle(
      Array.from(
        new Set([
          displayAns,
          `${c.n1 + c.n2}/${c.d1 + c.d2}`,
          `${sumN + 1}/${c.lcm}`,
          `${Math.max(1, sumN - 1)}/${c.lcm}`,
        ])
      )
    ),
    correctAnswer: displayAns,
    acceptedAnswers: [displayAns, ans],
    hints: [
      `המכנים שונים (${c.d1} ו-${c.d2}). מצאו מכנה משותף — למשל ${c.lcm}!`,
      `הרחיבו: ${c.n1}/${c.d1} = ${e1}/${c.lcm} ו-${c.n2}/${c.d2} = ${e2}/${c.lcm}.`,
    ],
    explanationSteps: [
      `מכנה משותף ל-${c.d1} ול-${c.d2} הוא ${c.lcm}.`,
      `נרחיב: ${c.n1}/${c.d1} = ${e1}/${c.lcm}, ו-${c.n2}/${c.d2} = ${e2}/${c.lcm}.`,
      `נחבר: ${e1}/${c.lcm} + ${e2}/${c.lcm} = ${sumN}/${c.lcm}${sn !== sumN ? ` (= ${ans})` : ''}.`,
    ],
  };
}

function genDecimals5(subSkill?: string): Question {
  const mode = subSkill || pick(['add', 'numberline']);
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
        `אפשר לכתוב את ${a.toFixed(1)} בתור ${a.toFixed(2)} (אפס בסוף לא משנה את הערך).`,
        `חברו קודם שלמים (${Math.floor(a)} + ${Math.floor(b)}) ואחר כך את החלק שאחרי הנקודה.`,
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
    options: shuffle([
      val.toFixed(1),
      (start + ((tenths + 1) % 9 || 1) / 10).toFixed(1),
      (start + Math.max(1, tenths - 1) / 10).toFixed(1),
      `${start}.0${tenths}`,
    ]),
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

function genFracMulDiv6(subSkill?: string): Question {
  const mode = subSkill || pick(['mul', 'div']);
  if (mode === 'mul') {
    const n1 = randInt(1, 4);
    const d1 = randInt(n1 + 1, 6);
    const n2 = randInt(1, 4);
    const d2 = randInt(n2 + 1, 7);
    const [sn, sd] = simplifyFrac(n1 * n2, d1 * d2);
    const ans = `${sn}/${sd}`;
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
      const label = rd === 1 ? String(rn) : `${rn}/${rd}`;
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
        `קבלו ${n1 * n2}/${d1 * d2} ובדקו אם אפשר לצמצם.`,
      ],
      explanationSteps: [
        `מונה × מונה: ${n1} × ${n2} = ${n1 * n2}.`,
        `מכנה × מכנה: ${d1} × ${d2} = ${d1 * d2}.`,
        `מתקבל ${raw}${raw !== ans ? `, ולאחר צמצום: ${ans}` : ''}.`,
      ],
    };
  }
  const cases = [
    { n1: 3, d1: 4, n2: 1, d2: 2, ans: '3/2', he: '1.5 (או 3/2)' },
    { n1: 2, d1: 3, n2: 1, d2: 3, ans: '2', he: '2' },
    { n1: 4, d1: 5, n2: 2, d2: 5, ans: '2', he: '2' },
    { n1: 3, d1: 5, n2: 3, d2: 10, ans: '2', he: '2' },
    { n1: 1, d1: 2, n2: 1, d2: 4, ans: '2', he: '2' },
    { n1: 3, d1: 4, n2: 1, d2: 4, ans: '3', he: '3' },
  ];
  const c = pick(cases);
  const divOpts = Array.from(new Set([c.he, '1/2', '3/4', '4', '1/4', '3'])).slice(0, 4);
  return {
    id: uid('m6fd'),
    topicId: 'math-frac-muldiv-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    kind: 'multiple-choice',
    subSkill: 'div',
    promptHe: 'חשבו את תרגיל חילוק השברים:',
    stimulus: `(${c.n1}/${c.d1}) ÷ (${c.n2}/${c.d2}) = ?`,
    stimulusDir: 'ltr',
    options: shuffle(divOpts),
    correctAnswer: c.he,
    hints: [
      'זכרו: חילוק בשבר שווה לכפל בהופכי שלו!',
      `הפכו את (${c.n2}/${c.d2}) ל-(${c.d2}/${c.n2}) וכפלו ב-(${c.n1}/${c.d1}).`,
    ],
    explanationSteps: [
      `נהפוך את החילוק לכפל בהופכי: (${c.n1}/${c.d1}) × (${c.d2}/${c.n2}).`,
      `נכפול מונים ומכנים: ${c.n1 * c.d2}/${c.d1 * c.n2} = ${c.he}.`,
    ],
  };
}

function genDecMulDiv6(subSkill?: string): Question {
  const mode = subSkill || pick(['mul10', 'mul-dec', 'frac2dec']);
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
      Number((base + fac).toFixed(2)),
      Number((ans * 10).toFixed(3)),
      Number((ans + 1).toFixed(3)),
    ];
    for (const v of cands) {
      if (optList.length >= 4) break;
      if (seenVals.has(v)) continue;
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
        `הזיזו את הנקודה ${fac === 10 ? 'מקום אחד' : 'שני מקומות'}.`,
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
    const cands: [number, string][] = [
      [Number(((a * b) / 10).toFixed(2)), ((a * b) / 10).toFixed(1)],
      [a * b, String(a * b)],
      [Number(((a + b) / 10).toFixed(2)), ((a + b) / 10).toFixed(1)],
      [Number(((a * b + 1) / 100).toFixed(2)), ((a * b + 1) / 100).toFixed(2)],
      [Number(((a * b + 10) / 100).toFixed(2)), ((a * b + 10) / 100).toFixed(2)],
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
        `כפלו קודם בלי נקודות: ${a} × ${b} = ${a * b}.`,
        'יש ספרה אחת אחרי הנקודה בכל מספר → סך הכול 2 ספרות אחרי הנקודה בתוצאה!',
      ],
      explanationSteps: [
        `${a} × ${b} = ${a * b}.`,
        `ממקמים 2 ספרות מימין לנקודה העשרונית ומקבלים ${ansLabel}.`,
      ],
    };
  }
  const map: { f: string; d: string; hint: string }[] = [
    { f: '3/4', d: '0.75', hint: 'רבע הוא 0.25, ולכן שלושה רבעים הם 3 × 0.25.' },
    { f: '1/4', d: '0.25', hint: 'מחלקים 100 ב-4 ומקבלים 25 מאיות.' },
    { f: '2/5', d: '0.4', hint: 'מרחיבים את 2/5 פי 2 ומקבלים 4/10!' },
    { f: '3/5', d: '0.6', hint: 'מרחיבים את 3/5 פי 2 ומקבלים 6/10!' },
    { f: '1/8', d: '0.125', hint: 'שמינית היא חצי מרבע (חצי מ-0.25)!' },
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
    options: shuffle(Array.from(new Set([item.d, '0.5', '0.34', '0.2', '0.8'])).slice(0, 4)),
    correctAnswer: item.d,
    hints: ['נסו להרחיב את המכנה ל-10, 100 או 1,000.', item.hint],
    explanationSteps: [item.hint, `לכן ${item.f} = ${item.d}.`],
  };
}

function genPercent6(subSkill?: string): Question {
  const mode = subSkill || pick(['of-amount', 'discount']);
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
        pct === 10
          ? `כדי למצוא 10% מתוך ${base}, חלקו את ${base} ב-10!`
          : `10% מתוך ${base} הם ${base / 10}. השתמשו בזה כדי למצוא ${pct}%!`,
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
      `שלב ראשון: מצאו כמה שקלים היא ההנחה (${pct}% מתוך ${price}).`,
      `ההנחה היא ${disc} ₪. אל תשכחו לחסר אותה מהמחיר המקורי!`,
    ],
    explanationSteps: [
      `סכום ההנחה: ${pct}% מתוך ${price} = ${disc} ₪.`,
      `המחיר הסופי לתשלום: ${price} - ${disc} = ${finalPrice} ₪.`,
    ],
  };
}

function genRatio6(subSkill?: string): Question {
  const r1 = randInt(2, 4);
  const r2 = randInt(3, 5);
  const unit = randInt(3, 8);
  const total = (r1 + r2) * unit;
  const part1 = r1 * unit;
  return {
    id: uid('m6rt'),
    topicId: 'math-ratio-6',
    subject: 'math',
    grade: 6,
    strand: 'fractions',
    kind: 'numeric-input',
    subSkill: subSkill || 'share',
    promptHe: `לקראת שבת הכינו ${total} לחמניות שומשום ופרג ביחס של ${r1}:${r2} (שומשום לפרג). כמה לחמניות שומשום הכינו?`,
    correctAnswer: String(part1),
    hints: [
      `חברו את חלקי היחס: ${r1} + ${r2} = ${r1 + r2} חלקים שווים.`,
      `חלקו את ${total} ב-${r1 + r2} כדי למצוא כמה יש בכל חלק אחד (${unit}), ואז כפלו ב-${r1}!`,
    ],
    explanationSteps: [
      `סך כל חלקי היחס: ${r1} + ${r2} = ${r1 + r2}.`,
      `ערך של חלק אחד: ${total} ÷ ${r1 + r2} = ${unit}.`,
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

function genGeoShapes3(subSkill?: string): Question {
  const mode = subSkill || pick(['symmetry', 'polygon', 'lines']);
  if (mode === 'symmetry') {
    const shapes: { shape: string; label: string; axes: number }[] = [
      { shape: 'square', label: 'ריבוע', axes: 4 },
      { shape: 'rectangle', label: 'מלבן (שאינו ריבוע)', axes: 2 },
      { shape: 'equilateral-triangle', label: 'משולש שווה-צלעות', axes: 3 },
      { shape: 'isosceles-triangle', label: 'משולש שווה-שוקיים (שאינו שווה-צלעות)', axes: 1 },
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
      diagram: { type: 'symmetry', data: { shape: item.shape } },
      options: ['1', '2', '3', '4'],
      correctAnswer: String(item.axes),
      hints: [
        'דמיינו שאנחנו מקפלים את הצורה לשני חצאים שמתלכדים בדיוק כמו מראה!',
        'בדקו בראש קיפול לאורך, לרוחב וגם לאורך האלכסונים — רק קיפול שבו הפינות נופלות בדיוק זו על זו נספר!',
      ],
      explanationSteps: [`ל${item.label} יש בדיוק ${item.axes} צירי סימטריה שיקופית.`],
    };
  }
  if (mode === 'lines') {
    const lineQs = [
      {
        q: 'שני פסי רכבת ישרים ממשיכים קדימה ולא נפגשים לעולם. איך קוראים לישרים כאלה בגאומטריה?',
        ans: 'ישרים מקבילים',
        opts: ['ישרים מקבילים', 'ישרים מאונכים', 'ישרים נחתכים', 'זווית חדה'],
        h1: 'המרחק בין הפסים נשאר תמיד שווה והם לעולם לא מתנגשים.',
        h2: 'חפשו מילה שמתארת שני קווים שהולכים "במקביל" זה לזה.',
        exp: 'ישרים שאינם נפגשים לעולם ושומרים על מרחק קבוע נקראים ישרים מקבילים.',
      },
      {
        q: 'פינה של דף מחברת נוצרת משני ישרים שנפגשים בזווית של 90°. איך קוראים לישרים כאלה?',
        ans: 'ישרים מאונכים',
        opts: ['ישרים מאונכים', 'ישרים מקבילים', 'זווית שטוחה', 'אלכסונים'],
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

function genGeoAngles4(subSkill?: string): Question {
  const mode = subSkill || pick(['classify', 'supplement', 'right-split']);
  if (mode === 'classify') {
    const cases = [
      { deg: pick([25, 35, 45, 55, 65, 75, 80]), kind: 'זווית חדה' },
      { deg: 90, kind: 'זווית ישרה' },
      { deg: pick([100, 110, 120, 135, 145, 160]), kind: 'זווית קהה' },
      { deg: 180, kind: 'זווית שטוחה' },
    ];
    const c = pick(cases);
    return {
      id: uid('g4an'),
      topicId: 'geo-angles-4',
      subject: 'geometry',
      grade: 4,
      strand: 'geometry',
      kind: 'multiple-choice',
      subSkill: 'classify',
      promptHe: `הסתכלו על הזווית שגודלה ${c.deg}° במד-הזווית. איזה סוג זווית זו?`,
      diagram: { type: 'angle-protractor', data: { degrees: c.deg } },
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
        `כדי למצוא את החלק שמשלים ל-90°, חשבו: 90 - ${a}.`,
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
      `חסרו ${a} מתוך 180!`,
    ],
    explanationSteps: [
      `סכום זוויות צמודות על קו ישר הוא 180°.`,
      `180° - ${a}° = ${ans}°.`,
    ],
  };
}

function genGeoRectArea4(subSkill?: string): Question {
  const mode = subSkill || pick(['area', 'perimeter', 'missing-side']);
  const w = randInt(4, 11);
  const h = randInt(3, 8);
  const person = pick(STORY_NAMES);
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
        `חשבו את המכפלה: ${w} × ${h}.`,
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
        `אנחנו יודעים ש-אורך × רוחב = שטח (${area}).`,
        `כדי למצוא את הצלע החסרה, חלקו את השטח בצלע הידועה: ${area} ÷ ${w}.`,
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
      `חברו את ארבע הצלעות: ${w} + ${h} + ${w} + ${h}.`,
    ],
    explanationSteps: [
      `במלבן יש זוג צלעות באורך ${w} וזוג צלעות באורך ${h}.`,
      `ההיקף: 2 × (${w} + ${h}) = 2 × ${w + h} = ${ans} מטרים.`,
    ],
  };
}

function genGeoTriangles5(subSkill?: string): Question {
  const mode = subSkill || pick(['angles', 'area', 'isosceles-perim']);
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
        `חברו קודם את שתי הזוויות הידועות (${a} + ${b} = ${a + b}), ואז חסרו מ-180.`,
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
        `חברו את שלוש הצלעות: ${leg} + ${leg} + ${base}.`,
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
  return {
    id: uid('g5tr'),
    topicId: 'geo-triangles-5',
    subject: 'geometry',
    grade: 5,
    strand: 'geometry',
    kind: 'numeric-input',
    subSkill: 'area',
    promptHe: `חשבו את שטח המשולש (בסיס ${base} ס״מ וגובה ${height} ס״מ):`,
    diagram: { type: 'triangle', data: { mode: 'area', base, height } },
    correctAnswer: String(ans),
    hints: [
      'נוסחת שטח משולש: (בסיס × גובה) חלקי 2 — כי משולש הוא בדיוק חצי ממלבן/מקבילית!',
      `חשבו קודם ${base} × ${height} = ${base * height}, ואל תשכחו לחלק ב-2!`,
    ],
    explanationSteps: [
      `שטח משולש = (בסיס × גובה) ÷ 2.`,
      `(${base} × ${height}) ÷ 2 = ${base * height} ÷ 2 = ${ans} סמ"ר.`,
    ],
  };
}

function genGeoQuads5(subSkill?: string): Question {
  const mode = subSkill || pick(['parallelogram-area', 'properties', 'quad-angle', 'rhombus-perim']);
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
      promptHe: `מהו שטח המקבילית שלפניכם בסמ״ר? (שימו לב: כופלים צלע בגובה המאונך לה!)`,
      diagram: { type: 'quadrilateral', data: { shape: 'parallelogram', base, height, side } },
      correctAnswer: String(ans),
      hints: [
        `בשטח מקבילית משתמשים בגובה המאונך (${height} ס"מ), ולא בצלע האלכסונית (${side} ס"מ)!`,
        `חשבו: ${base} × ${height}.`,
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
        `חברו קודם ${a1} + ${a2} + ${a3} = ${a1 + a2 + a3}, ואז חסרו מ-360.`,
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
      correctAnswer: String(ans),
      hints: [
        'זוכרים את התכונה המיוחדת של המעוין? כל 4 צלעותיו שוות זו לזו!',
        `כפלו את אורך הצלע (${side}) ב-4.`,
      ],
      explanationSteps: [
        `במעוין כל 4 הצלעות שוות באורכן (${side} ס"מ כל אחת).`,
        `ההיקף: 4 × ${side} = ${ans} ס"מ.`,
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
      q: 'באיזה מרובע יש שני זוגות של צלעות סמוכות שוות (כמו עפיפון)?',
      ans: 'דלתון',
      opts: ['דלתון', 'טרפז', 'מלבן', 'משולש'],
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

function genGeoUnits5(subSkill?: string): Question {
  const mode = subSkill || pick(['m-to-cm', 'kg-to-g', 'hours-to-min', 'ml-to-l', 'km-to-m']);
  const person = pick(STORY_NAMES);

  if (mode === 'm-to-cm') {
    const tenths = pick([15, 25, 35, 45, 55, 65, 22, 38, 42, 75]);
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
      hints: ['בכל 1 מטר יש 100 ס"מ.', `כפלו ${meters} × 100!`],
      explanationSteps: [`1 מטר = 100 ס"מ.`, `${meters} × 100 = ${cm} ס"מ.`],
    };
  }
  if (mode === 'kg-to-g') {
    const tenths = pick([12, 15, 18, 24, 25, 32, 35, 46, 55]);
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
      hints: ['בכל 1 ק"ג יש 1,000 גרם.', `כפלו ${kg} × 1,000!`],
      explanationSteps: [`1 ק"ג = 1,000 גרם.`, `${kg} × 1,000 = ${gVal} גרם.`],
    };
  }
  if (mode === 'hours-to-min') {
    const hrs = pick([1, 2, 3]);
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
      hints: ['בשעה אחת יש 60 דקות (לא 100!).', `חשבו קודם ${hrs} × 60 = ${hrs * 60}, ואז הוסיפו ${mins}.`],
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
      hints: ['בכל 1 קילומטר יש 1,000 מטרים.', `כפלו ${km} × 1,000.`],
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
    hints: ['בכל 1 ליטר יש 1,000 מ"ל.', `חלקו ${ml} ב-1,000 (מזיזים את הנקודה העשרונית 3 מקומות שמאלה).`],
    explanationSteps: [`1,000 מ"ל = 1 ליטר.`, `${ml} ÷ 1,000 = ${liters} ליטר.`],
  };
}

function genGeoCircle6(subSkill?: string): Question {
  const mode = subSkill || pick(['circumference', 'area', 'diameter']);
  const r = pick([3, 4, 5, 6, 7, 8, 9, 10, 12]);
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
      diagram: { type: 'circle', data: { diameter: d, showDiameter: true } },
      correctAnswer: String(r),
      hints: [
        'הקוטר עובר מקצה לקצה דרך המרכז — והרדיוס הוא בדיוק חצי מהקוטר!',
        `חלקו את הקוטר (${d}) ב-2.`,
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
      diagram: { type: 'circle', data: { radius: r } },
      options: shuffle(Array.from(optSet)),
      correctAnswer: `${ans} ס"מ`,
      hints: [
        `קודם מצאו את הקוטר: d = 2 × ${r} = ${d} ס"מ.`,
        `היקף המעגל = קוטר × 3.14 → חשבו ${d} × 3.14.`,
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
    diagram: { type: 'circle', data: { radius: r, shadeArea: true } },
    options: shuffle(Array.from(areaOptSet)),
    correctAnswer: `${ans} סמ"ר`,
    hints: [
      'נוסחת שטח עיגול: r × r × π (רדיוס בריבוע כפול 3.14).',
      `חשבו קודם ${r} × ${r} = ${r * r}, ואז כפלו ב-3.14.`,
    ],
    explanationSteps: [
      `שטח עיגול = r² × π.`,
      `${r} × ${r} × 3.14 = ${r * r} × 3.14 = ${ans} סמ"ר.`,
    ],
  };
}

function genGeoSolids6(subSkill?: string): Question {
  const mode = subSkill || pick(['volume', 'cube-volume']);
  const person = pick(STORY_NAMES);
  if (mode === 'cube-volume') {
    const edge = randInt(3, 8);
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
      diagram: { type: 'solid-prism', data: { l: edge, w: edge, h: edge } },
      correctAnswer: String(vol),
      hints: [
        'בקובייה האורך, הרוחב והגובה שווים כולם לאותו מספר!',
        `חשבו קודם ${edge} × ${edge} = ${edge * edge}, ואז כפלו שוב ב-${edge}.`,
      ],
      explanationSteps: [
        `נפח קובייה = צלע × צלע × צלע.`,
        `${edge} × ${edge} × ${edge} = ${edge * edge} × ${edge} = ${vol} סמ"ק.`,
      ],
    };
  }
  const l = randInt(4, 10);
  const w = randInt(3, 7);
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
      `חשבו קודם את שטח הבסיס (${l} × ${w} = ${l * w}) וכפלו בגובה (${h}).`,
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

function genWord4(subSkill?: string): Question {
  const mode = subSkill || pick(['mishloach', 'trip', 'library']);
  const person = pick(STORY_NAMES);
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
        `שלב 1: מצאו כמה יש בתוך כל הקבוצות יחד (${boxes} × ${perBox}).`,
        `שלב 2: הוסיפו את ${extra} הפריטים הנוספים.`,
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
        `חשבו: ${total} ÷ ${teams}.`,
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
      `שלב 1: חשבו כמה עלו כל ה${item} יחד (${qty} × ${price}).`,
      `שלב 2: חסרו את סכום הקנייה (${spent} ₪) מתוך ${start} ₪.`,
    ],
    explanationSteps: [
      `מחיר ${qty} ${item}: ${qty} × ${price} = ${spent} ₪.`,
      `העודף שנשאר: ${start} - ${spent} = ${ans} ₪.`,
    ],
  };
}

function genStats5(subSkill?: string): Question {
  const avg = randInt(5, 15);
  const d1 = randInt(1, 3);
  const d2 = randInt(1, 3);
  const vals = [avg - d1, avg + d2, avg + d1 - d2, avg];
  const labels = ['א׳', 'ב׳', 'ג׳', 'ד׳'];
  const sum = vals.reduce((a, b) => a + b, 0);
  const person = pick(STORY_NAMES);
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
    subSkill: subSkill || 'average',
    promptHe: chosen.prompt,
    diagram: { type: 'bar-chart', data: { labels, values: vals, title: chosen.chart } },
    correctAnswer: String(avg),
    hints: [
      'ממוצע = סכום כל הנתונים חלקי מספר הנתונים (4 ימים).',
      `חברו את ארבע העמודות: ${vals.join(' + ')} = ${sum}, ואז חלקו ב-4.`,
    ],
    explanationSteps: [
      `סכום הנתונים: ${vals.join(' + ')} = ${sum}.`,
      `מחלקים במספר הימים (4): ${sum} ÷ 4 = ${avg}.`,
    ],
  };
}

function genWord6(subSkill?: string): Question {
  const mode = subSkill || pick(['frac-of', 'speed', 'discount']);
  const person = pick(STORY_NAMES);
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
        `כדי למצוא ${num}/${den} מתוך ${total}, חלקו קודם במכנה (${total} ÷ ${den} = ${mult}).`,
        `עכשיו כפלו במונה: ${mult} × ${num}!`,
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
        `שלב 1: חשבו כמה שקלים שווה ההנחה (${pct}% מתוך ${base}).`,
        `שלב 2: חסרו את סכום ההנחה מהמחיר המקורי (${base} ₪).`,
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

function genEnrich7(subSkill?: string): Question {
  const mode = subSkill || pick(['equation', 'negatives']);
  if (mode === 'equation') {
    const coef = randInt(2, 6);
    const x = randInt(3, 12);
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
        `הפחיתו ${add} משני צדי המשוואה: ${coef}x = ${rhs} - ${add} = ${rhs - add}.`,
        `עכשיו חלקו את ${rhs - add} ב-${coef} כדי למצוא את x!`,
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
      ? `עד 0 צריך ${Math.abs(a)} צעדים — כמה צעדים נשארו מעל 0?`
      : ans === 0
        ? `בדיוק ${Math.abs(a)} צעדים ימינה מביאים אותנו לנקודת האפס!`
        : `עולים ${b} צעדים מתוך ${Math.abs(a)} שצריך כדי להגיע לאפס — עדיין נשארים מתחת לאפס!`;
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
    options: makeSignedOptions(ans, [-2, 2, -(a + b) - 2, a - b]),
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

function genKinderCount0(): Question {
  const obj = pick(KINDER_OBJECTS);
  const count = randInt(2, 10);
  const options = makeNumericOptions(count, [-2, -1, 1, 2, 3]);
  return {
    id: uid('mkc'),
    topicId: 'math-count-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    kind: 'multiple-choice',
    promptHe: `כַּמָּה ${obj.plural} יֵשׁ בַּתְּמוּנָה? סִפְרִי בְּנַחַת!`,
    audioHe: `כמה ${obj.spokenPlural} יש בתמונה? ספרי אחד אחד ובחרי את המספר הנכון!`,
    diagram: { type: 'kinder-count', data: { emoji: obj.emoji, leftCount: count } },
    options,
    correctAnswer: String(count),
    hints: [
      `הַצְבִּיעִי עַל כָּל ${obj.emoji} וְסִפְרִי מֵ-1 עַד הַסּוֹף!`,
      `הַמִּסְפָּר שֶׁלָּנוּ נִמְצָא בֵּין ${Math.max(1, count - 1)} לְ-${count + 1}.`,
    ],
    explanationSteps: [`כָּל הַכָּבוֹד! סָפַרְנוּ בְּיַחַד וְיֵשׁ בְּדִיּוּק ${count} ${obj.plural} ${obj.emoji}!`],
  };
}

function genKinderCompare0(): Question {
  const mode = pick(['bigger', 'after', 'before']);
  if (mode === 'after') {
    const n = randInt(1, 9);
    const ans = n + 1;
    return {
      id: uid('mka'),
      topicId: 'math-compare-0',
      subject: 'math',
      grade: 0,
      strand: 'numbers',
      kind: 'multiple-choice',
      visualEmoji: '🔢',
      promptHe: `אֵיזֶה מִסְפָּר בָּא מִיָּד אַחֲרֵי ${n}?`,
      audioHe: `איזה מספר בא מיד אחרי ${n}?`,
      stimulus: `${n}  ←  ?`,
      options: makeNumericOptions(ans, [-2, -1, 1, 2]),
      correctAnswer: String(ans),
      hints: [
        `נִסְפֹּר בְּקוֹל: ..., ${Math.max(1, n - 1)}, ${n}, ... מָה בָּא אַחֲרֵי?`,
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
      visualEmoji: '🔢',
      promptHe: `אֵיזֶה מִסְפָּר בָּא לִפְנֵי ${n}?`,
      audioHe: `איזה מספר בא לפני ${n}?`,
      stimulus: `?  ←  ${n}`,
      options: makeNumericOptions(ans, [-1, 1, 2, 3]),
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

function genKinderAdd0(): Question {
  const obj = pick(KINDER_OBJECTS);
  const a = randInt(1, 5);
  const b = randInt(1, 10 - a);
  const ans = a + b;
  return {
    id: uid('mkadd'),
    topicId: 'math-add-0',
    subject: 'math',
    grade: 0,
    strand: 'numbers',
    kind: 'multiple-choice',
    promptHe: `כַּמָּה ${obj.plural} יֵשׁ בְּיַחַד? (${a} + ${b})`,
    audioHe: `כמה ${obj.spokenPlural} יש ביחד? ${a} ועוד ${b}. ספרי את כולם ביחד!`,
    diagram: { type: 'kinder-count', data: { emoji: obj.emoji, leftCount: a, rightCount: b, op: '+' } },
    options: makeNumericOptions(ans, [-2, -1, 1, 2]),
    correctAnswer: String(ans),
    hints: [
      `בַּקְּבוּצָה הָרִאשׁוֹנָה יֵשׁ ${a}, וּבַשְּׁנִיָּה יֵשׁ ${b} — סִפְרִי אֶת כֻּלָּם יַחַד!`,
      `הַתְחִילִי מֵ-${a} וְהַמְשִׁיכִי לִסְפֹּר עוֹד ${b} קָדִימָה עַל הָאֶצְבָּעוֹת!`,
    ],
    explanationSteps: [`מְצֻיָּן! ${a} + ${b} = ${ans} ${obj.plural} ${obj.emoji}!`],
  };
}

function genKinderSub0(): Question {
  const obj = pick(KINDER_OBJECTS);
  const total = randInt(4, 10);
  const take = randInt(1, total - 1);
  const ans = total - take;
  return {
    id: uid('mksub'),
    topicId: 'math-sub-0',
    subject: 'math',
    grade: 1,
    strand: 'numbers',
    kind: 'multiple-choice',
    promptHe: `הָיוּ ${total} ${obj.plural}, נָתַנּוּ ${take}. כַּמָּה נִשְׁאֲרוּ? (${total} − ${take})`,
    audioHe: `היו ${total} ${obj.spokenPlural}, ונתנו ${take}. כמה ${obj.spokenPlural} נשארו? ספרי רק את מה שנשאר צבעוני!`,
    diagram: { type: 'kinder-count', data: { emoji: obj.emoji, leftCount: total, crossedOut: take, op: '-' } },
    options: makeNumericOptions(ans, [-2, -1, 1, 2]),
    correctAnswer: String(ans),
    hints: [
      `סִפְרִי רַק אֶת הַ-${obj.plural} הַצִּבְעוֹנִיִּים שֶׁלֹּא מְחֻקִּים!`,
      `הָרִימִי ${total} אֶצְבָּעוֹת וְהוֹרִידִי ${take} — כַּמָּה אֶצְבָּעוֹת נִשְׁאֲרוּ?`,
    ],
    explanationSteps: [`כָּל הַכָּבוֹד! ${total} − ${take} = ${ans} ${obj.plural} נִשְׁאֲרוּ!`],
  };
}

function genKinderShapes0(): Question {
  const shapes = [
    { id: 'circle', name: 'עִגּוּל', spoken: 'עיגול', color: '#E8735A', hint: 'לַצּוּרָה הַזּוֹ אֵין אַף פִּנָּה — הִיא עֲגֻלָּה כְּמוֹ שֶׁמֶשׁ!', hint2: 'הִיא מִתְגַּלְגֶּלֶת כְּמוֹ כַּדּוּר אוֹ גַּלְגַּל!' },
    { id: 'triangle', name: 'מְשֻׁלָּשׁ', spoken: 'משולש', color: '#2F9B82', hint: 'סִפְרִי אֶת הַפִּנּוֹת: 1, 2, 3 — שָׁלוֹשׁ פִּנּוֹת!', hint2: 'הַשֵּׁם שֶׁל הַצּוּרָה מַזְכִּיר אֶת הַמִּסְפָּר שָׁלוֹשׁ!' },
    { id: 'square', name: 'רִבּוּעַ', spoken: 'ריבוע', color: '#2B78A8', hint: 'יֵשׁ לוֹ 4 צְלָעוֹת שָׁווֹת בְּדִיּוּק!', hint2: 'הַשֵּׁם שֶׁל הַצּוּרָה מַזְכִּיר אֶת הַמִּסְפָּר אַרְבַּע!' },
    { id: 'rectangle', name: 'מַלְבֵּן', spoken: 'מלבן', color: '#E09B18', hint: 'הוּא אָרֹךְ כְּמוֹ דֶּלֶת אוֹ סֵפֶר עִם 4 פִּנּוֹת!', hint2: 'יֵשׁ לוֹ שְׁתֵּי צְלָעוֹת אֲרֻכּוֹת וּשְׁתֵּי צְלָעוֹת קְצָרוֹת!' },
    { id: 'star', name: 'כּוֹכָב', spoken: 'כוכב', color: '#D4A024', hint: 'הוּא נוֹצֵץ בַּשָּׁמַיִם בַּלַּיְלָה!', hint2: 'יֵשׁ לוֹ 5 שְׁפִּיצִים יָפִים שֶׁמְּאִירִים בַּחֹשֶׁךְ!' },
    { id: 'diamond', name: 'מְעֻיָּן', spoken: 'מעוין', color: '#A34E9B', hint: 'הוּא נִרְאֶה כְּמוֹ עֲפִיפוֹן אוֹ יַהֲלוֹם!', hint2: 'הַשֵּׁם שֶׁלּוֹ מַתְחִיל בָּאוֹת מֵם וְיֵשׁ לוֹ 4 פִּנּוֹת חַדּוֹת!' },
  ];
  const target = pick(shapes);
  const others = shuffle(shapes.filter((s) => s.id !== target.id)).slice(0, 3);
  return {
    id: uid('mksh'),
    topicId: 'math-shapes-0',
    subject: 'math',
    grade: 0,
    strand: 'geometry',
    kind: 'multiple-choice',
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
export function generateMathByGradeStrand(grade: GradeLevel, strand: string): Question {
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
      7: 'geo-angles-7',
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
  const q = generateMathQuestion(topicId);
  return { ...q, grade, strand };
}
