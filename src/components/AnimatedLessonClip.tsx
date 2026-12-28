import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from 'lucide-react';
import type { CurriculumTopic } from '../types';
import { speakHebrew, stopSpeaking, subscribeSpeaking } from '../utils/sound';
import { BidiMathText } from './BidiMathText';

interface AnimatedLessonClipProps {
  topic: CurriculumTopic;
  soundEnabled: boolean;
}

type ClipScene =
  | 'fractions'
  | 'order-ops'
  | 'percent'
  | 'integers'
  | 'equations'
  | 'coords'
  | 'area-perimeter'
  | 'angles'
  | 'circle'
  | 'english'
  | 'numbers';

interface ClipFrame {
  captionHe: string;
  formula?: string;
}

/**
 * Explicit map of all 71 curriculum topicIds to verified matching SVG clip scenes.
 * Only topics whose content directly matches the existing SVG frames get a scene;
 * all others explicitly map to null so misleading visuals are never shown.
 */
const TOPIC_CLIP_SCENE_MAP: Record<string, ClipScene | null> = {
  // ---- Elementary & Grade 7 Math ----
  'math-add-sub-2': null,
  'math-mul-div-3': null,
  'math-place-value-3': 'numbers',
  'math-place-value-4': 'numbers',
  'math-vertical-ops-4': null,
  'math-order-ops-4': 'order-ops',
  'math-divisibility-5': null,
  'math-powers-6': null,
  'math-frac-basic-3': 'fractions',
  'math-frac-intro-4': 'fractions',
  'math-frac-addsub-5': null,
  'math-decimals-5': null,
  'math-frac-muldiv-6': null,
  'math-dec-muldiv-6': null,
  'math-percent-6': 'percent',
  'math-ratio-6': null,
  'math-word-4': null,
  'math-stats-5': null,
  'math-word-6': null,
  'math-enrich-7': null,
  'math-integers-7': 'integers',
  'math-algebra-expr-7': null,
  'math-equations-7': 'equations',
  'math-coords-7': 'coords',

  // ---- Kindergarten & Grade 1 Math ----
  'math-count-0': null,
  'math-compare-0': null,
  'math-add-0': null,
  'math-sub-0': null,
  'math-shapes-0': null,

  // ---- Geometry ----
  'geo-shapes-3': null,
  'geo-perimeter-3': null,
  'geo-angles-4': 'angles',
  'geo-rect-area-4': 'area-perimeter',
  'geo-triangles-5': null,
  'geo-quads-5': null,
  'geo-units-5': null,
  'geo-circle-6': 'circle',
  'geo-solids-6': null,
  'geo-angles-parallel-7': null,
  'geo-polygons-area-7': null,

  // ---- English ----
  'eng-phonics-3': null,
  'eng-basics-3': null,
  'eng-vocab-4': null,
  'eng-vocab-5': null,
  'eng-vocab-6': null,
  'eng-vocab-7': null,
  'eng-be-pronouns-4': null,
  'eng-have-can-4': null,
  'eng-pres-simple-5': null,
  'eng-pres-prog-5': 'english',
  'eng-past-simple-6': null,
  'eng-future-comp-6': null,
  'eng-tenses-7': null,
  'eng-past-prog-7': null,
  'eng-modals-cond-7': null,
  'eng-reading-4': null,
  'eng-reading-5': null,
  'eng-reading-6': null,
  'eng-reading-7': null,
  'eng-listening-4': null,
  'eng-spelling-4': null,
  'eng-speaking-4': null,

  // ---- Hebrew (Kindergarten & Grade 1) ----
  'heb-letters-0': null,
  'heb-phonemic-0': null,
  'heb-nikud-a-0': null,
  'heb-nikud-i-e-0': null,
  'heb-nikud-o-u-0': null,
  'heb-syllables-0': null,
  'heb-words-0': null,
  'heb-writing-0': null,
  'heb-sentences-1': null,
};

function pickSceneForTopic(topic: CurriculumTopic): ClipScene | null {
  return TOPIC_CLIP_SCENE_MAP[topic.id] ?? null;
}

// oxlint-disable-next-line react/only-export-components
export function hasMatchingLessonClip(topic: CurriculumTopic): boolean {
  return pickSceneForTopic(topic) !== null;
}

const SCENE_FRAMES: Record<ClipScene, ClipFrame[]> = {
  fractions: [
    { captionHe: 'שלב 1: לוקחים שלם אחד (כמו פס שוקולד) ומחלקים אותו ל-4 חלקים שווים — זה המכנה (למטה)!', formula: '4 חלקים שווים' },
    { captionHe: 'שלב 2: צובעים 3 חלקים מתוך ה-4 — זה המונה (למעלה), וקיבלנו את השבר 3/4!', formula: '3/4' },
    { captionHe: 'שלב 3: אם נחלק כל חלק לשניים (הרחבה ב-2), הכמות הצבועה לא משתנה! 3/4 = 6/8!', formula: '3/4 = 6/8' },
  ],
  'order-ops': [
    { captionHe: 'שלב 1: קודם כל פותרים מה שבתוך הסוגריים (תור VIP)!', formula: '2 + (3 + 1) × 5  →  3 + 1 = 4' },
    { captionHe: 'שלב 2: כעת כפל וחילוק קודמים תמיד לחיבור וחיסור!', formula: '2 + 4 × 5  →  4 × 5 = 20' },
    { captionHe: 'שלב 3: רק בסוף מבצעים את החיבור ומגיעים לתשובה המדויקת!', formula: '2 + 20 = 22 ✓' },
  ],
  percent: [
    { captionHe: 'שלב 1: אחוז פירושו חלק מתוך 100 משבצות שוות — כל הלוח הוא 100%!', formula: '100/100 = 100%' },
    { captionHe: 'שלב 2: כשצובעים רבע מהלוח (25 משבצות) מקבלים 25% = 1/4 = 0.25!', formula: '25% = 1/4 = 0.25' },
    { captionHe: 'שלב 3: כשצובעים חצי מהלוח (50 משבצות) מקבלים 50% = 1/2 = 0.50!', formula: '50% = 1/2 = 0.50' },
  ],
  integers: [
    { captionHe: 'שלב 1: על ציר המספרים, 0 באמצע — מימין מספרים חיוביים (+) ומשמאל שליליים (-)!', formula: '-4 < -3 < 0 < 2' },
    { captionHe: 'שלב 2: עומדים על -3 (קומה שלוש מתחת לקרקע) ורוצים להוסיף 5 (+5)!', formula: '-3 + 5 = ?' },
    { captionHe: 'שלב 3: קופצים 5 צעדים ימינה — עוברים דרך 0 ונוחתים בדיוק על +2!', formula: '-3 + 5 = 2 ✓' },
  ],
  equations: [
    { captionHe: 'שלב 1: משוואה היא כמו מאזניים! בצד שמאל 2x + 4, ובצד ימין 10 — שניהם שווים!', formula: '2x + 4 = 10' },
    { captionHe: 'שלב 2: מורידים 4 משני הצדדים כדי שהמאזניים יישארו מאוזנים!', formula: '2x = 6' },
    { captionHe: 'שלב 3: מחלקים את שני הצדדים ב-2 — ומוצאים כמה שווה קופסה אחת של x!', formula: 'x = 3 ✓' },
  ],
  coords: [
    { captionHe: 'שלב 1: מתחילים תמיד בראשית הצירים (0, 0) במפגש הצירים!', formula: '(0, 0)' },
    { captionHe: 'שלב 2: המספר הראשון (x = 3) אומר ללכת 3 צעדים ימינה על הציר האופקי!', formula: 'x = 3 →' },
    { captionHe: 'שלב 3: המספר השני (y = 2) אומר לעלות 2 צעדים למעלה — הגענו לנקודה (3, 2)!', formula: '(3, 2) ✓' },
  ],
  'area-perimeter': [
    { captionHe: 'שלב 1: מלבן ברוחב 5 ס״מ וגובה 3 ס״מ — בואו נבדיל לתמיד בין היקף לשטח!', formula: '5 × 3' },
    { captionHe: 'שלב 2: היקף = הגדר שמסביב! מחברים את כל 4 הצלעות מסביב לצורה.', formula: 'היקף: 5 + 3 + 5 + 3 = 16 ס״מ' },
    { captionHe: 'שלב 3: שטח = המשבצות שבפנים! כופלים רוחב בגובה.', formula: 'שטח: 5 × 3 = 15 סמ״ר' },
  ],
  angles: [
    { captionHe: 'שלב 1: זווית חדה (כמו 45°) — פתיחה קטנה יותר מפינת מחברת (< 90°)!', formula: '45° < 90° (זווית חדה)' },
    { captionHe: 'שלב 2: זווית ישרה (90°) — בדיוק כמו פינת מחברת או קיר ורצפה!', formula: '90° (זווית ישרה)' },
    { captionHe: 'שלב 3: זווית קהה (כמו 135°) — פתוחה יותר מ-90° אך קטנה מקו ישר (180°)!', formula: '90° < 135° < 180° (קהה)' },
  ],
  circle: [
    { captionHe: 'שלב 1: הרדיוס (r) יוצא ממרכז המעגל עד לשפה — כאן r = 4 ס״מ.', formula: 'r = 4' },
    { captionHe: 'שלב 2: הקוטר (d) חוצה את כל המעגל דרך המרכז — תמיד פי 2 מהרדיוס!', formula: 'd = 2 × 4 = 8' },
    { captionHe: 'שלב 3: היקף המעגל שווה תמיד לקוטר כפול פאי (π ≈ 3.14)!', formula: 'היקף: 8 × 3.14 = 25.12' },
  ],
  english: [
    { captionHe: 'שלב 1: בוחרים את הזמן על ציר הזמן — עבר (Past), הווה (Present) או עתיד (Future)!', formula: 'Past  ←  Now  →  Future' },
    { captionHe: 'שלב 2: במשפט אנגלי תמיד שומרים על הסדר: גוף (Subject) + פועל עזר + פועל (Verb)!', formula: 'She  +  is  +  reading' },
    { captionHe: 'שלב 3: מחברים למשפט שלם וברור וקוראים אותו בקול בביטחון!', formula: 'She is reading a book! ✓' },
  ],
  numbers: [
    { captionHe: 'שלב 1: כל ספרה במספר מקבלת ערך לפי הבית שלה: אלפים, מאות, עשרות ואחדות!', formula: '1,245' },
    { captionHe: 'שלב 2: מפרקים את המספר לחלקים נוחים כדי לחשב בקלות בראש!', formula: '1,000 + 200 + 40 + 5' },
    { captionHe: 'שלב 3: כשמחברים או כופלים לפי בתים — החישוב הופך לפשוט ומהיר!', formula: '1,000 + 200 + 40 + 5 = 1,245 ✓' },
  ],
};

export const AnimatedLessonClip: React.FC<AnimatedLessonClipProps> = ({ topic, soundEnabled }) => {
  const scene = pickSceneForTopic(topic);
  const frames = scene ? SCENE_FRAMES[scene] : [];
  const [prevTopicId, setPrevTopicId] = useState(topic.id);
  const [frameIdx, setFrameIdx] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [isNarrating, setIsNarrating] = useState(false);

  if (prevTopicId !== topic.id) {
    setPrevTopicId(topic.id);
    setFrameIdx(0);
    setPlaying(true);
    setIsNarrating(false);
  }

  const activeNarration = soundEnabled && isNarrating;

  useEffect(() => () => stopSpeaking(), [topic.id]);

  useEffect(() => {
    return subscribeSpeaking((speaking) => {
      if (!speaking) setIsNarrating(false);
    });
  }, []);

  useEffect(() => {
    if (!soundEnabled && isNarrating) {
      stopSpeaking();
    }
  }, [soundEnabled, isNarrating]);

  useEffect(() => {
    if (!scene || !playing || activeNarration || frames.length <= 1) return;
    const t = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % frames.length);
    }, 3400);
    return () => window.clearInterval(t);
  }, [scene, playing, activeNarration, frames.length]);

  if (!scene || frames.length === 0) return null;

  const current = frames[frameIdx] || frames[0];

  const handleNarrate = () => {
    if (!soundEnabled) return;
    if (isNarrating) {
      stopSpeaking();
      setIsNarrating(false);
      return;
    }
    const started = speakHebrew(current.captionHe, false);
    if (started) {
      setIsNarrating(true);
    }
  };

  return (
    <div className="lesson-clip-box">
      <div className="lesson-clip-header">
        <span className="lesson-clip-badge">🎬 הדגמה מונפשת · שלב {frameIdx + 1} מתוך {frames.length}</span>
        <div className="lesson-clip-controls">
          <button
            type="button"
            className="btn btn-soft btn-xs"
            onClick={() => setPlaying((v) => !v)}
            title={playing ? 'השהה הנפשה' : 'הפעל הנפשה'}
          >
            {playing ? <Pause size={14} /> : <Play size={14} />}
            <span>{playing ? 'השהה' : 'הפעל'}</span>
          </button>
          <button
            type="button"
            className="btn btn-soft btn-xs"
            onClick={() => {
              stopSpeaking();
              setIsNarrating(false);
              setPlaying(false);
              setFrameIdx((prev) => (prev + 1) % frames.length);
            }}
            title="שלב הבא בהדגמה"
          >
            <SkipForward size={14} />
          </button>
          <button
            type="button"
            className="btn btn-soft btn-xs"
            onClick={() => {
              stopSpeaking();
              setIsNarrating(false);
              setFrameIdx(0);
              setPlaying(true);
            }}
            title="הפעל מההתחלה"
          >
            <RotateCcw size={14} />
          </button>
          <button
            type="button"
            className="btn btn-soft btn-xs"
            onClick={handleNarrate}
            disabled={!soundEnabled}
            title={soundEnabled ? (isNarrating ? 'עצור הקראה' : 'הקרא שלב זה') : 'השמע מושתק'}
            aria-label={soundEnabled ? (isNarrating ? 'עצור הקראה' : 'הקרא שלב זה') : 'השמע מושתק'}
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </div>

      {/* Animated Interactive SVG Stage */}
      <div className="lesson-clip-stage" aria-live="polite">
        <svg viewBox="0 0 360 155" className="lesson-clip-svg" role="img" aria-label={current.captionHe}>
          <defs>
            <linearGradient id="clipBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F0F8FF" />
              <stop offset="100%" stopColor="#FFF9EC" />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="360" height="155" rx="14" fill="url(#clipBg)" />

          {scene === 'fractions' && (
            <g>
              {/* Fraction Bar splitting from 4 to 8 on frame 2 */}
              {Array.from({ length: frameIdx === 2 ? 8 : 4 }).map((_, i) => {
                const count = frameIdx === 2 ? 8 : 4;
                const filledCount = frameIdx === 0 ? 0 : frameIdx === 1 ? 3 : 6;
                const w = 260 / count;
                const filled = i < filledCount;
                return (
                  <rect
                    key={i}
                    x={50 + i * w}
                    y={44}
                    width={w - 3}
                    height={54}
                    rx="7"
                    fill={filled ? '#1976A5' : '#E2EDF5'}
                    stroke="#145374"
                    strokeWidth="2"
                    className="clip-anim-pop"
                  />
                );
              })}
              <text x="180" y="128" textAnchor="middle" fill="#145374" fontSize="15" fontWeight="800">
                {frameIdx === 0 ? '4 חלקים שווים (המכנה = 4)' : frameIdx === 1 ? '3 צבועים מתוך 4 = 3/4' : 'הרחבה פי 2: 6 מתוך 8 = 3/4!'}
              </text>
            </g>
          )}

          {scene === 'order-ops' && (
            <g>
              {[
                { label: '1. סוגריים ( )', active: frameIdx === 0, x: 24, bg: '#F59E0B' },
                { label: '2. כפל/חילוק × ÷', active: frameIdx === 1, x: 136, bg: '#1976A5' },
                { label: '3. חיבור/חיסור + -', active: frameIdx === 2, x: 248, bg: '#2E8B6E' },
              ].map((stepBox) => (
                <g key={stepBox.label} transform={stepBox.active ? 'translate(0,-6)' : ''}>
                  <rect
                    x={stepBox.x}
                    y={36}
                    width="96"
                    height="56"
                    rx="12"
                    fill={stepBox.active ? stepBox.bg : '#E6EFF5'}
                    stroke={stepBox.active ? '#0F3D57' : '#C5D8E5'}
                    strokeWidth="2"
                  />
                  <text
                    x={stepBox.x + 48}
                    y={69}
                    textAnchor="middle"
                    fill={stepBox.active ? '#FFFFFF' : '#4C6475'}
                    fontSize="11.5"
                    fontWeight="800"
                  >
                    {stepBox.label}
                  </text>
                </g>
              ))}
              <text x="180" y="130" textAnchor="middle" fill="#145374" fontSize="17" fontWeight="800" direction="ltr">
                {frameIdx === 0 ? '2 + (3 + 1) × 5' : frameIdx === 1 ? '2 + 4 × 5 = 2 + 20' : '2 + 20 = 22 ✓'}
              </text>
            </g>
          )}

          {scene === 'percent' && (
            <g>
              {/* True 10x10 = 100 square grid so 25% = exactly 25 squares and 50% = exactly 50 squares! */}
              {Array.from({ length: 100 }).map((_, i) => {
                const col = i % 10;
                const row = Math.floor(i / 10);
                const lit = frameIdx === 0 ? true : frameIdx === 1 ? i < 25 : i < 50;
                return (
                  <rect
                    key={i}
                    x={116 + col * 13}
                    y={10 + row * 11}
                    width="10.5"
                    height="8.8"
                    rx="2"
                    fill={lit ? (frameIdx === 0 ? '#2E8B6E' : frameIdx === 1 ? '#E0921B' : '#1976A5') : '#E4EEF4'}
                  />
                );
              })}
              <text x="180" y="140" textAnchor="middle" fill="#145374" fontSize="15" fontWeight="800">
                {frameIdx === 0 ? '100% = השלם המלא (100/100)' : frameIdx === 1 ? '25% = 25 מתוך 100 (רבע!)' : '50% = 50 מתוך 100 (חצי!)'}
              </text>
            </g>
          )}

          {scene === 'integers' && (
            <g>
              <line x1="28" y1="84" x2="332" y2="84" stroke="#145374" strokeWidth="3" />
              {[-4, -3, -2, -1, 0, 1, 2, 3, 4].map((n, idx) => {
                const x = 44 + idx * 34;
                return (
                  <g key={n}>
                    <line x1={x} y1="76" x2={x} y2="92" stroke={n === 0 ? '#D97706' : '#145374'} strokeWidth={n === 0 ? 3.5 : 2} />
                    <text x={x} y="112" textAnchor="middle" fill={n < 0 ? '#B91C1C' : n === 0 ? '#D97706' : '#166534'} fontSize="13" fontWeight="800" direction="ltr" unicodeBidi="isolate">
                      {n}
                    </text>
                  </g>
                );
              })}
              {/* Hopping marker from -3 (x=78) to +2 (x=248) */}
              <circle
                cx={frameIdx === 0 ? 180 : frameIdx === 1 ? 78 : 248}
                cy="58"
                r="14"
                fill="#E0921B"
                stroke="#FFFFFF"
                strokeWidth="3"
                className="clip-smooth-move"
              />
              <text
                x={frameIdx === 0 ? 180 : frameIdx === 1 ? 78 : 248}
                y="63"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="12"
                fontWeight="800"
                direction="ltr"
                unicodeBidi="isolate"
              >
                {frameIdx === 0 ? '0' : frameIdx === 1 ? '-3' : '+2'}
              </text>
              {frameIdx === 2 && (
                <path d="M 78 44 Q 163 6 244 44" fill="none" stroke="#1976A5" strokeWidth="2.5" strokeDasharray="5 4" />
              )}
              {frameIdx === 0 ? (
                <g>
                  <text x="92" y="140" textAnchor="middle" fill="#B91C1C" fontSize="13" fontWeight="800" direction="rtl">
                    שליליים (−)
                  </text>
                  <text x="148" y="140" textAnchor="middle" fill="#145374" fontSize="13.5" fontWeight="800">
                    ←
                  </text>
                  <text x="180" y="140" textAnchor="middle" fill="#D97706" fontSize="13.5" fontWeight="800">
                    0
                  </text>
                  <text x="212" y="140" textAnchor="middle" fill="#145374" fontSize="13.5" fontWeight="800">
                    →
                  </text>
                  <text x="268" y="140" textAnchor="middle" fill="#166534" fontSize="13" fontWeight="800" direction="rtl">
                    חיוביים (+)
                  </text>
                </g>
              ) : frameIdx === 1 ? (
                <text x="180" y="140" textAnchor="middle" fill="#145374" fontSize="13.5" fontWeight="800" direction="rtl">
                  מתחילים בנקודה{' '}
                  <tspan direction="ltr" unicodeBidi="isolate">
                    -3
                  </tspan>
                </text>
              ) : (
                <text x="180" y="140" textAnchor="middle" fill="#145374" fontSize="13.5" fontWeight="800" direction="ltr" unicodeBidi="isolate">
                  -3 + 5 = +2 ✓
                </text>
              )}
            </g>
          )}

          {scene === 'equations' && (
            <g>
              {/* Balance scale */}
              <polygon points="180,104 164,132 196,132" fill="#145374" />
              <line x1="66" y1="98" x2="294" y2="98" stroke="#145374" strokeWidth="4" strokeLinecap="round" />
              {/* Left pan */}
              <rect x="64" y="54" width="94" height="38" rx="9" fill="#1976A5" />
              <text x="111" y="78" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" direction="ltr">
                {frameIdx === 0 ? '2x + 4' : frameIdx === 1 ? '2x' : 'x'}
              </text>
              {/* Right pan */}
              <rect x="202" y="54" width="94" height="38" rx="9" fill="#2E8B6E" />
              <text x="249" y="78" textAnchor="middle" fill="#FFFFFF" fontSize="15" fontWeight="800" direction="ltr">
                {frameIdx === 0 ? '10' : frameIdx === 1 ? '6' : '3'}
              </text>
              <text x="180" y="34" textAnchor="middle" fill="#D97706" fontSize="13.5" fontWeight="800">
                {frameIdx === 0 ? 'מאזניים שווים!' : frameIdx === 1 ? 'מפחיתים 4 משני הצדדים!' : 'מחלקים ב-2 → x = 3!'}
              </text>
            </g>
          )}

          {scene === 'coords' && (
            <g>
              {/* Axes */}
              <line x1="60" y1="115" x2="300" y2="115" stroke="#145374" strokeWidth="2.5" />
              <line x1="120" y1="20" x2="120" y2="138" stroke="#145374" strokeWidth="2.5" />
              <text x="292" y="132" fill="#145374" fontSize="12" fontWeight="800">X</text>
              <text x="106" y="30" fill="#145374" fontSize="12" fontWeight="800">Y</text>
              {/* Path steps */}
              {frameIdx >= 1 && <line x1="120" y1="115" x2="216" y2="115" stroke="#E0921B" strokeWidth="4" />}
              {frameIdx >= 2 && <line x1="216" y1="115" x2="216" y2="55" stroke="#2E8B6E" strokeWidth="4" />}
              <circle
                cx={frameIdx === 0 ? 120 : 216}
                cy={frameIdx < 2 ? 115 : 55}
                r="8"
                fill="#D9534F"
                stroke="#FFFFFF"
                strokeWidth="2.5"
              />
              <text x="242" y="54" fill="#145374" fontSize="13.5" fontWeight="800" direction="ltr">
                {frameIdx === 0 ? '(0, 0)' : frameIdx === 1 ? 'x = 3 →' : '(3, 2) ★'}
              </text>
            </g>
          )}

          {scene === 'area-perimeter' && (
            <g>
              <rect
                x="105"
                y="28"
                width="150"
                height="90"
                rx="6"
                fill={frameIdx === 2 ? '#C8F0DF' : '#EAF4FB'}
                stroke={frameIdx === 1 ? '#E0921B' : '#145374'}
                strokeWidth={frameIdx === 1 ? 5 : 2.5}
              />
              {frameIdx === 2 &&
                Array.from({ length: 15 }).map((_, i) => (
                  <rect
                    key={i}
                    x={105 + (i % 5) * 30 + 2}
                    y={28 + Math.floor(i / 5) * 30 + 2}
                    width="26"
                    height="26"
                    rx="3"
                    fill="#2E8B6E"
                    opacity="0.72"
                  />
                ))}
              <text x="180" y="20" textAnchor="middle" fill="#145374" fontSize="13" fontWeight="800">5 ס״מ</text>
              <text x="82" y="78" textAnchor="middle" fill="#145374" fontSize="13" fontWeight="800">3 ס״מ</text>
              <text x="180" y="142" textAnchor="middle" fill="#145374" fontSize="13.5" fontWeight="800">
                {frameIdx === 0 ? 'מלבן 5 × 3' : frameIdx === 1 ? 'הגדר מסביב (היקף) = 16 ס״מ' : '15 משבצות בפנים (שטח) = 15 סמ״ר'}
              </text>
            </g>
          )}

          {scene === 'angles' && (
            <g>
              <line x1="120" y1="116" x2="265" y2="116" stroke="#145374" strokeWidth="3.5" strokeLinecap="round" />
              <line
                x1="120"
                y1="116"
                x2={frameIdx === 0 ? 215 : frameIdx === 1 ? 120 : 52}
                y2={frameIdx === 0 ? 40 : frameIdx === 1 ? 22 : 44}
                stroke="#E0921B"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <circle cx="120" cy="116" r="5" fill="#145374" />
              <text x="235" y="66" textAnchor="middle" fill="#145374" fontSize="22" fontWeight="800">
                {frameIdx === 0 ? '45°' : frameIdx === 1 ? '90°' : '135°'}
              </text>
              <text x="235" y="88" textAnchor="middle" fill="#E0921B" fontSize="14" fontWeight="800">
                {frameIdx === 0 ? 'זווית חדה' : frameIdx === 1 ? 'זווית ישרה' : 'זווית קהה'}
              </text>
            </g>
          )}

          {scene === 'circle' && (
            <g>
              <circle
                cx="180"
                cy="74"
                r="48"
                fill="#E8F4FA"
                stroke={frameIdx === 2 ? '#E0921B' : '#145374'}
                strokeWidth={frameIdx === 2 ? 5 : 2.5}
              />
              <circle cx="180" cy="74" r="4" fill="#145374" />
              {frameIdx === 0 && <line x1="180" y1="74" x2="228" y2="74" stroke="#2E8B6E" strokeWidth="4" />}
              {frameIdx >= 1 && <line x1="132" y1="74" x2="228" y2="74" stroke="#1976A5" strokeWidth="4" />}
              <text x="180" y="144" textAnchor="middle" fill="#145374" fontSize="14" fontWeight="800">
                {frameIdx === 0 ? 'רדיוס r = 4 ס״מ' : frameIdx === 1 ? 'קוטר d = 8 ס״מ (פי 2!)' : 'היקף = קוטר × π ≈ 25.12'}
              </text>
            </g>
          )}

          {scene === 'english' && (
            <g>
              {[
                { label: 'Subject (גוף)', val: 'She', x: 26, bg: '#1976A5', show: frameIdx >= 0 },
                { label: 'Helper (עזר)', val: 'is', x: 138, bg: '#E0921B', show: frameIdx >= 1 },
                { label: 'Verb (פועל)', val: 'reading', x: 250, bg: '#2E8B6E', show: frameIdx >= 2 },
              ].map((blk) => (
                <g key={blk.label} opacity={blk.show ? 1 : 0.28}>
                  <rect x={blk.x} y="34" width="90" height="62" rx="12" fill={blk.bg} />
                  <text x={blk.x + 45} y="58" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
                    {blk.label}
                  </text>
                  <text x={blk.x + 45} y="82" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="800">
                    {blk.val}
                  </text>
                </g>
              ))}
              <text x="180" y="132" textAnchor="middle" fill="#145374" fontSize="15" fontWeight="800" direction="ltr">
                {frameIdx === 0 ? 'Past  ←  Present  →  Future' : frameIdx === 1 ? 'Subject + Helper + Verb' : 'She is reading a book! ✓'}
              </text>
            </g>
          )}

          {scene === 'numbers' && (
            <g>
              {[
                { label: 'אלפים', val: '1,000', h: 74, x: 40, bg: '#145374' },
                { label: 'מאות', val: '200', h: 58, x: 120, bg: '#1976A5' },
                { label: 'עשרות', val: '40', h: 44, x: 200, bg: '#2E8B6E' },
                { label: 'אחדות', val: '5', h: 32, x: 280, bg: '#E0921B' },
              ].map((col, idx) => (
                <g key={col.label} opacity={frameIdx === 0 ? (idx <= 1 ? 1 : 0.7) : 1}>
                  <rect x={col.x} y={114 - col.h} width="54" height={col.h} rx="8" fill={col.bg} />
                  <text x={col.x + 27} y={114 - col.h - 6} textAnchor="middle" fill="#145374" fontSize="11.5" fontWeight="800">
                    {col.val}
                  </text>
                  <text x={col.x + 27} y="132" textAnchor="middle" fill="#475569" fontSize="11.5" fontWeight="700">
                    {col.label}
                  </text>
                </g>
              ))}
            </g>
          )}
        </svg>
      </div>

      {/* Caption + Formula Synced with Animation Frame */}
      <div className="lesson-clip-caption">
        <p>
          <BidiMathText text={current.captionHe} separateEquations={false} />
        </p>
        {current.formula && (
          <div className="lesson-clip-formula">
            <BidiMathText text={current.formula} separateEquations />
          </div>
        )}
      </div>

      {/* Frame progress dots */}
      <div className="lesson-clip-dots" role="tablist" aria-label="שלבי ההדגמה">
        {frames.map((_, i) => (
          <button
            key={i}
            type="button"
            className={`clip-dot ${i === frameIdx ? 'active' : ''}`}
            onClick={() => {
              stopSpeaking();
              setIsNarrating(false);
              setPlaying(false);
              setFrameIdx(i);
            }}
            aria-label={`שלב ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
};
