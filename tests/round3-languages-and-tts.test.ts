import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CURRICULUM_TOPICS } from '../src/data/curriculum';
import { DAILY_RIDDLES_KINDER } from '../src/data/dailyRiddles';
import {
  BASE_ENGLISH_VOCAB_LIST,
  ENGLISH_VOCAB_LIST,
  areEnglishAnswersEquivalent,
  generateEnglishQuestion,
  getSafeEnglishAudio,
} from '../src/data/englishBank';
import { EXTRA_ENGLISH_VOCAB } from '../src/data/englishExpansion';
import { HEBREW_WORD_BANK, generateHebrewQuestion } from '../src/data/hebrewBank';
import { TOPIC_DIAGNOSTIC_SUBSKILLS, generateQuestionForTopic } from '../src/engine/diagnostic';
import type { Question, QuestionDifficulty } from '../src/types';
import { prepareAccurateHebrewForTTS } from '../src/utils/hebrewSpeechDict';
import {
  computeEffectiveSpeechRate,
  isSoundEnabled,
  prepareEnglishForTTS,
  setSoundEnabled,
  speakEnglish,
  speakHebrew,
} from '../src/utils/sound';

const DIFFICULTIES: QuestionDifficulty[] = ['basic', 'standard', 'challenge'];
const SILENT_MATRES_LECTIONIS = new Set(['א', 'ה', 'ו', 'י', 'ע']);

describe('Round 3 — Hebrew Bank, Daily Riddles, English Bank, Normalization & TTS Engine', () => {
  describe('Hebrew Bank & Kindergarten Riddles', () => {
    it('generates valid questions across all 9 heb-* topics × 3 difficulties with subSkill, difficulty, and 0 duplicate distractors', () => {
      const hebTopics = CURRICULUM_TOPICS.filter((t) => t.id.startsWith('heb-'));
      expect(hebTopics).toHaveLength(9);

      for (const topic of hebTopics) {
        for (const diff of DIFFICULTIES) {
          for (let i = 0; i < 6; i++) {
            const q = generateHebrewQuestion(topic.id, undefined, diff);
            expect(q.subSkill, `${topic.id} (${diff}) missing subSkill`).toBeTruthy();
            expect(q.difficulty, `${topic.id} (${diff}) missing difficulty`).toBe(diff);

            if (q.options && q.options.length > 0) {
              expect(q.options, `${topic.id} (${diff}) missing correctAnswer in options`).toContain(q.correctAnswer);
              expect(new Set(q.options).size, `${topic.id} (${diff}) duplicate options`).toBe(q.options.length);
            }
          }
        }
      }
    });

    it('never produces pre-solved word-tiles, silent end-sound letters, or target.nikud leaked in pic-to-word promptHe', () => {
      // 1. word-tiles (heb-syllables-0) must never start in solved order
      for (const diff of DIFFICULTIES) {
        for (let i = 0; i < 20; i++) {
          const q = generateHebrewQuestion('heb-syllables-0', undefined, diff);
          expect(q.kind).toBe('word-tiles');
          expect(q.tiles && q.tiles.length).toBeGreaterThanOrEqual(2);
          expect(q.tiles!.join('')).not.toBe(q.correctAnswer);
        }
      }

      // 2. end-sound (heb-phonemic-0) must never ask for a silent mater lectionis (א/ה/ו/י/ע)
      for (const diff of DIFFICULTIES) {
        for (let i = 0; i < 25; i++) {
          const q = generateHebrewQuestion('heb-phonemic-0', 'end-sound', diff);
          expect(q.subSkill).toBe('end-sound');
          expect(
            SILENT_MATRES_LECTIONIS.has(q.correctAnswer),
            `end-sound chose silent ending letter "${q.correctAnswer}"`
          ).toBe(false);
        }
      }

      // 3. pic-to-word (heb-words-0) must never print target.nikud in promptHe
      const allNikudWords = new Set(HEBREW_WORD_BANK.map((w) => w.nikud));
      for (const diff of DIFFICULTIES) {
        for (let i = 0; i < 20; i++) {
          const q = generateHebrewQuestion('heb-words-0', 'pic-to-word', diff);
          expect(q.subSkill).toBe('pic-to-word');
          expect(allNikudWords.has(q.correctAnswer)).toBe(true);
          expect(q.promptHe).not.toContain(q.correctAnswer);
          expect(q.stimulus).toBeUndefined();
        }
      }
    });

    it('contains zero legacy nikud typos in hebrewBank.ts and zero spoiler emojis in DAILY_RIDDLES_KINDER', () => {
      const hebrewBankSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/data/hebrewBank.ts'), 'utf8');
      const legacyTypos = ['בַּחֲרִי', 'אַמְרִי', 'אָרְנָב', 'בְּתַחִלַּת', 'וְגִּימֶל'];
      for (const typo of legacyTypos) {
        expect(hebrewBankSrc, `Legacy nikud typo "${typo}" found in hebrewBank.ts`).not.toContain(typo);
      }

      expect(DAILY_RIDDLES_KINDER.length).toBeGreaterThanOrEqual(10);
      for (const riddle of DAILY_RIDDLES_KINDER) {
        const correctOpt = riddle.options[riddle.correctIndex] || '';
        // The riddle header emoji must never match the correct answer's emoji
        const answerEmojis = correctOpt.match(/\p{Extended_Pictographic}/gu) || [];
        for (const ansEmoji of answerEmojis) {
          expect(
            riddle.emoji,
            `Riddle ${riddle.id} leaks correct answer emoji "${ansEmoji}" as header icon`
          ).not.toBe(ansEmoji);
        }
      }
    });
  });

  describe('English Bank, Expansion & Diagnostic Sub-skill Coverage', () => {
    it('covers all 22 eng-* topics × 3 difficulties with populated subSkill and valid options', () => {
      const engTopics = CURRICULUM_TOPICS.filter((t) => t.id.startsWith('eng-'));
      expect(engTopics).toHaveLength(22);

      for (const topic of engTopics) {
        for (const diff of DIFFICULTIES) {
          for (let i = 0; i < 4; i++) {
            const q = generateQuestionForTopic(topic.id, topic.grade, undefined, undefined, diff);
            expect(q.subSkill, `${topic.id} (${diff}) missing subSkill`).toBeTruthy();
            expect(q.difficulty, `${topic.id} (${diff}) missing difficulty`).toBe(diff);
            if (q.options && q.options.length > 0) {
              expect(q.options, `${topic.id} (${diff}) missing correctAnswer`).toContain(q.correctAnswer);
              expect(new Set(q.options).size, `${topic.id} (${diff}) duplicate options`).toBe(q.options.length);
            }
          }
        }
      }
    });

    it('has 0 duplicates between base & extra vocab, >= 60 unique words in eng-vocab-6, and days/numbers/colors in eng-vocab-4', () => {
      const baseKeys = new Set(BASE_ENGLISH_VOCAB_LIST.map((w) => w.en.toLowerCase()));
      const extraKeys = EXTRA_ENGLISH_VOCAB.map((w) => w.en.toLowerCase());
      const overlap = extraKeys.filter((k) => baseKeys.has(k));
      expect(overlap, `Duplicate words between BASE_ENGLISH_VOCAB_LIST and EXTRA_ENGLISH_VOCAB: ${overlap.join(', ')}`).toEqual([]);
      expect(new Set(extraKeys).size, 'Duplicate words inside EXTRA_ENGLISH_VOCAB').toBe(extraKeys.length);

      const grade6Unique = new Set(ENGLISH_VOCAB_LIST.filter((w) => w.grade === 6).map((w) => w.en.toLowerCase()));
      expect(grade6Unique.size).toBeGreaterThanOrEqual(60);

      const grade4Words = new Set(ENGLISH_VOCAB_LIST.filter((w) => w.grade === 4).map((w) => w.en.toLowerCase()));
      // Days of the week
      expect(grade4Words.has('sunday') || grade4Words.has('monday')).toBe(true);
      expect(grade4Words.has('friday') || grade4Words.has('saturday')).toBe(true);
      // Numbers
      expect(grade4Words.has('twenty') || grade4Words.has('twelve') || grade4Words.has('eleven')).toBe(true);
      // Colors
      expect(grade4Words.has('yellow') || grade4Words.has('purple') || grade4Words.has('orange')).toBe(true);
    });

    it('has 0 curly apostrophes in English bank files, 0 (${en}) leaks in eng-listening-4, and full TOPIC_DIAGNOSTIC_SUBSKILLS coverage', () => {
      for (const relPath of ['src/data/englishBank.ts', 'src/data/englishExpansion.ts', 'src/data/curriculumExpansion.ts']) {
        const src = fs.readFileSync(path.resolve(process.cwd(), relPath), 'utf8');
        // Strip comments and regex literals (normalizeEnglishAnswer legitimately mentions curly quotes in comments/regex)
        const noComments = src.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
        expect(noComments, `Curly apostrophe found in ${relPath}`).not.toMatch(/[’‘]/);
      }

      // eng-listening-4 must never print `(${en})` inside promptHe or stimulus
      for (let i = 0; i < 20; i++) {
        const q = generateEnglishQuestion('eng-listening-4', 4, undefined, 'standard');
        expect(q.promptHe).not.toMatch(/\([A-Za-z][A-Za-z\s'-]*\)/);
        if (q.stimulus) {
          expect(q.stimulus).not.toMatch(/\([A-Za-z][A-Za-z\s'-]*\)/);
        }
      }

      // TOPIC_DIAGNOSTIC_SUBSKILLS covers every eng-* (22) and heb-* (9) topic
      const langTopics = CURRICULUM_TOPICS.filter((t) => t.id.startsWith('eng-') || t.id.startsWith('heb-'));
      expect(langTopics).toHaveLength(31);
      for (const t of langTopics) {
        const skills = TOPIC_DIAGNOSTIC_SUBSKILLS[t.id];
        expect(skills && skills.length > 0, `Missing TOPIC_DIAGNOSTIC_SUBSKILLS entry for ${t.id}`).toBe(true);
      }
    });
  });

  describe('English Answer Normalization & Safe Audio', () => {
    it('equates contractions, UK/US spelling variants, curly apostrophes and trailing punctuation while rejecting wrong answers', () => {
      expect(areEnglishAnswersEquivalent('don’t', 'do not')).toBe(true);
      expect(areEnglishAnswersEquivalent("can't", 'cannot')).toBe(true);
      expect(areEnglishAnswersEquivalent("I'm", 'I am')).toBe(true);
      expect(areEnglishAnswersEquivalent('colour', 'color')).toBe(true);
      expect(areEnglishAnswersEquivalent('favourite', 'favorite')).toBe(true);
      expect(areEnglishAnswersEquivalent('Hello!!!', 'hello')).toBe(true);

      // Must reject wrong or empty answers
      expect(areEnglishAnswersEquivalent('do not', 'does not')).toBe(false);
      expect(areEnglishAnswersEquivalent('cat', 'dog')).toBe(false);
      expect(areEnglishAnswersEquivalent('', 'hello')).toBe(false);
      expect(areEnglishAnswersEquivalent('   ', 'hello')).toBe(false);
    });

    it('enforces zero-spoiler English audio via getSafeEnglishAudio', () => {
      const baseQ: Question = {
        id: 'q-audio',
        topicId: 'eng-phonics-3',
        subject: 'english',
        grade: 3,
        strand: 'vocabulary',
        kind: 'multiple-choice',
        promptHe: 'הקשיבו למילה',
        audioText: 'ship',
        correctAnswer: 'ship',
        options: ['ship', 'chip', 'shop', 'sheep'],
        hints: ['r1', 'r2'],
        explanationSteps: ['s1'],
      };

      // Blocks spoiler when allowAudioAnswer is not set and stimulus doesn't show answer
      expect(getSafeEnglishAudio(baseQ, 'answering')).toBeNull();

      // Allows audio when allowAudioAnswer === true
      const allowed = getSafeEnglishAudio({ ...baseQ, allowAudioAnswer: true }, 'answering');
      expect(allowed).toEqual({ text: 'ship', isBlanked: false });

      // Blocks pre-answer audio for he-to-en and word-tiles
      expect(getSafeEnglishAudio({ ...baseQ, subSkill: 'he-to-en', stimulus: '' }, 'answering')).toBeNull();
      expect(getSafeEnglishAudio({ ...baseQ, kind: 'word-tiles', audioText: 'I like apples' }, 'answering')).toBeNull();

      // Speaks blanked stimulus for fill-in-the-blank sentences
      const blanked = getSafeEnglishAudio(
        {
          ...baseQ,
          stimulus: 'She _____ to school every day.',
          audioText: 'She goes to school every day.',
          correctAnswer: 'goes',
        },
        'answering'
      );
      expect(blanked).toEqual({ text: 'She _____ to school every day.', isBlanked: true });

      // Allows full audio during feedback phase
      expect(getSafeEnglishAudio(baseQ, 'feedback')).toEqual({ text: 'ship', isBlanked: false });
    });
  });

  describe('Hebrew Speech Dictionary & Sound Engine', () => {
    it('preserves collision-prone Hebrew words without mis-vocalization', () => {
      // Words that are homographs/ambiguous must not be corrupted by blind niqqud replacement
      const collisionWords = ['מספר', 'כתיבה', 'לחבר', 'לספר', 'שמונה', 'שמים', 'ממנה', 'משמש'];
      for (const word of collisionWords) {
        const out = prepareAccurateHebrewForTTS(word);
        // Must remain intact (unvocalized exact match, never mis-vocalized into wrong homograph)
        expect(out, `Collision word "${word}" was unexpectedly altered to "${out}"`).toBe(word);
      }
    });

    it('verbalizes Unicode minus ("8 − 3 = 5" -> "פָּחוֹת") and contextual "ה׳" -> "הַשֵּׁם"', () => {
      const mathSpoken = prepareAccurateHebrewForTTS('8 − 3 = 5');
      expect(mathSpoken).toContain('פָּחוֹת');
      expect(mathSpoken).toContain('שָׁוֶה');

      const hashemSpoken = prepareAccurateHebrewForTTS('אנחנו מודים ל- ה׳ בכל בוקר.');
      expect(hashemSpoken).toContain('הַשֵּׁם');

      // In grade context ("כיתה ה׳"), ה׳ must remain the letter הֵא, not הַשֵּׁם
      const gradeSpoken = prepareAccurateHebrewForTTS('תרגיל לתלמידי כיתה ה׳');
      expect(gradeSpoken).not.toContain('הַשֵּׁם');
      expect(gradeSpoken).toContain('הֵא');
    });

    it('maintains age-balanced speech rates (Tehila < Hodaya < Eliav)', () => {
      const tehilaHe = computeEffectiveSpeechRate('he', false, { grade: 0, voiceProfile: 'female-cheerful' });
      const hodayaHe = computeEffectiveSpeechRate('he', false, { grade: 4, voiceProfile: 'female-warm' });
      const eliavHe = computeEffectiveSpeechRate('he', false, { grade: 6, voiceProfile: 'male-energetic' });

      expect(tehilaHe).toBeLessThan(hodayaHe);
      expect(hodayaHe).toBeLessThan(eliavHe);

      const tehilaEn = computeEffectiveSpeechRate('en', false, { grade: 0, voiceProfile: 'female-cheerful' });
      const hodayaEn = computeEffectiveSpeechRate('en', false, { grade: 4, voiceProfile: 'female-warm' });
      const eliavEn = computeEffectiveSpeechRate('en', false, { grade: 6, voiceProfile: 'male-energetic' });

      expect(tehilaEn).toBeLessThan(hodayaEn);
      expect(hodayaEn).toBeLessThan(eliavEn);
    });

    it('cleans English TTS strings in prepareEnglishForTTS and enforces setSoundEnabled(false)', () => {
      const cleaned = prepareEnglishForTTS('🌟 She doesn’t _____ (הולכת) → home / school!');
      expect(cleaned).not.toMatch(/[\u0590-\u05FF]/);
      expect(cleaned).not.toMatch(/\p{Extended_Pictographic}/u);
      expect(cleaned).not.toContain('’');
      expect(cleaned).toContain("doesn't");
      expect(cleaned).toContain('...');

      const prev = isSoundEnabled();
      try {
        setSoundEnabled(false);
        expect(isSoundEnabled()).toBe(false);
        expect(speakHebrew('שָׁלוֹם')).toBe(false);
        expect(speakEnglish('Hello world')).toBe(false);
      } finally {
        setSoundEnabled(prev);
      }
    });
  });
});
