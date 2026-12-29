import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BidiMathText } from '../src/components/BidiMathText';
import { CURRICULUM_TOPICS } from '../src/data/curriculum';
import { generateMathByGradeStrand } from '../src/data/mathGenerator';
import {
  computeAdaptiveDelta,
  generateQuestionForTopic,
  getDiagnosticTotalForSubject,
  getNextDiagnosticQuestion,
  recordDiagnosticAnswer,
} from '../src/engine/diagnostic';
import {
  MOCK_EXAM_PASS_SCORE,
  buildMockExamQuestions,
  resolveMockExamDifficulty,
  shuffleExamQuestionsPreservingPassages,
} from '../src/engine/examPrep';
import { calculateSessionRewards, getAdaptiveDifficultyForTopic } from '../src/engine/sessionRewards';
import type { ExamPlan, GradeLevel, Question, QuestionDifficulty } from '../src/types';
import { createInitialAppState, createInitialDiagnostic } from '../src/utils/storage';

const DIFFICULTIES: QuestionDifficulty[] = ['basic', 'standard', 'challenge'];

describe('Round 2 — Math/Geometry Generators, BidiMathText, Adaptive Diagnostic, Mock Exam & Rewards', () => {
  it('generates valid questions across all 40 math & geometry topics × 3 difficulties with 0 crashes, NaN, or duplicate distractors', () => {
    const mathGeoTopics = CURRICULUM_TOPICS.filter((t) => t.subject === 'math' || t.subject === 'geometry');
    expect(mathGeoTopics).toHaveLength(40);

    for (const topic of mathGeoTopics) {
      for (const diff of DIFFICULTIES) {
        // Generate 4 samples per topic × difficulty to exercise randomized branches
        for (let sample = 0; sample < 4; sample++) {
          const q = generateQuestionForTopic(topic.id, topic.grade, undefined, undefined, diff);

          expect(q.id, `${topic.id} (${diff}) missing id`).toBeTruthy();
          expect(q.promptHe, `${topic.id} (${diff}) missing promptHe`).toBeTruthy();
          expect(q.correctAnswer, `${topic.id} (${diff}) missing correctAnswer`).toBeTruthy();
          expect(q.subSkill, `${topic.id} (${diff}) missing subSkill`).toBeTruthy();

          const allStrings = [
            q.promptHe,
            q.stimulus || '',
            q.correctAnswer,
            ...(q.options || []),
            ...q.hints,
            ...q.explanationSteps,
          ];
          for (const str of allStrings) {
            expect(str, `${topic.id} (${diff}) contains NaN in "${str}"`).not.toMatch(/\bNaN\b/);
            expect(str, `${topic.id} (${diff}) contains undefined in "${str}"`).not.toMatch(/\bundefined\b/);
          }

          if (q.options && q.options.length > 0) {
            expect(
              q.options,
              `${topic.id} (${diff}) correctAnswer "${q.correctAnswer}" not in options [${q.options.join(', ')}]`
            ).toContain(q.correctAnswer);
            expect(
              new Set(q.options).size,
              `${topic.id} (${diff}) duplicate options [${q.options.join(', ')}]`
            ).toBe(q.options.length);
          }
        }
      }
    }
  });

  it('ensures all generateMathByGradeStrand topicIds exist in CURRICULUM_TOPICS (including geo-angles-parallel-7 and 0 geo-angles-7 refs)', () => {
    const validIds = new Set(CURRICULUM_TOPICS.map((t) => t.id));
    expect(validIds.has('geo-angles-parallel-7')).toBe(true);
    expect(validIds.has('geo-angles-7')).toBe(false);

    const strands = ['numbers', 'fractions', 'geometry', 'algebra', 'reasoning'];
    const grades: GradeLevel[] = [0, 1, 2, 3, 4, 5, 6, 7];

    for (const strand of strands) {
      for (const grade of grades) {
        const q = generateMathByGradeStrand(grade, strand, 'standard');
        expect(validIds.has(q.topicId), `Unknown topicId "${q.topicId}" for grade=${grade} strand=${strand}`).toBe(
          true
        );
      }
    }

    const qGeo7 = generateMathByGradeStrand(7, 'geometry', 'standard');
    expect(qGeo7.topicId).toBe('geo-angles-parallel-7');

    // Static check: 0 references to legacy non-existent 'geo-angles-7' in src/
    const srcRoot = path.resolve(process.cwd(), 'src');
    const walk = (dir: string): string[] =>
      fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : full.endsWith('.ts') || full.endsWith('.tsx') ? [full] : [];
      });

    for (const file of walk(srcRoot)) {
      const content = fs.readFileSync(file, 'utf8');
      // Strip comments so explanatory comments referencing the fixed typo do not false-positive
      const codeOnly = content.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(codeOnly, `Legacy "geo-angles-7" reference found in ${file}`).not.toContain('geo-angles-7');
    }
  });

  describe('BidiMathText edge cases', () => {
    const renderHtml = (text: string, separateEquations = true) =>
      renderToStaticMarkup(React.createElement(BidiMathText, { text, separateEquations }));

    it('isolates negative temperature units (-5°C) cleanly in LTR inside Hebrew prose', () => {
      const html = renderHtml('הטמפרטורה בחרמון ירדה ל-5°C בלילה? לא, היא -5°C.');
      expect(html).toContain('dir="rtl"');
      expect(html).toContain('<span class="math-ltr-inline" dir="ltr">-5°C</span>');
    });

    it('renders parenthesized fraction multiplication (3/4) × (2/1) in LTR with stacked fractions', () => {
      const html = renderHtml('(3/4) × (2/1)');
      expect(html).toContain('dir="ltr"');
      expect(html).toContain('math-frac-num">3</span>');
      expect(html).toContain('math-frac-den">4</span>');
      expect(html).toContain('math-frac-num">2</span>');
      expect(html).toContain('math-frac-den">1</span>');
    });

    it('renders algebraic expressions (3x + 2x = 5x) as LTR math blocks', () => {
      const html = renderHtml('3x + 2x = 5x');
      expect(html).toContain('class="bidi-math-block " dir="ltr"');
      expect(html).toContain('3x + 2x = 5x');
    });

    it('separates Hebrew label colon from equation cleanly in "ב-3: x = 15 ÷ 3 = 5"', () => {
      const splitHtml = renderHtml('נחלק ב-3: x = 15 ÷ 3 = 5', true);
      expect(splitHtml).toContain('<span class="bidi-he-line" dir="rtl">נחלק ב-3:</span>');
      expect(splitHtml).toContain('<span class="bidi-math-pill" dir="ltr">x = 15 ÷ 3 = 5</span>');

      const inlineHtml = renderHtml('נחלק ב-3: x = 15 ÷ 3 = 5', false);
      expect(inlineHtml).toContain('נחלק ב-3: ');
      expect(inlineHtml).toContain('<span class="math-ltr-inline" dir="ltr">x = 15 ÷ 3 = 5</span>');
    });

    it('supports Unicode minus (8 − 3 = 5) and parenthesized negative multiplication ((-4) × (-3) = 12)', () => {
      const htmlUnicodeMinus = renderHtml('8 − 3 = 5');
      expect(htmlUnicodeMinus).toContain('class="bidi-math-block " dir="ltr"');
      expect(htmlUnicodeMinus).toContain('8 − 3 = 5');

      const htmlNegMul = renderHtml('מכפלת שני שליליים: (-4) × (-3) = 12');
      expect(htmlNegMul).toContain('dir="ltr"');
      expect(htmlNegMul).toContain('(-4) × (-3) = 12');
    });
  });

  describe('Adaptive Diagnostic (diagnostic.ts)', () => {
    const baseState = createInitialAppState();
    const hodaya = baseState.profiles.hodaya; // Grade 4
    const eliav = baseState.profiles.eliav; // Grade 6
    const tehila = baseState.profiles.tehila; // Grade 0 (Kindergarten)

    it('enforces grade gap <= 1 for Grade 4 (Hodaya) in both geometry and math diagnostics', () => {
      for (const subject of ['geometry', 'math'] as const) {
        let diag = createInitialDiagnostic(subject, hodaya.grade);
        const total = getDiagnosticTotalForSubject(subject, hodaya.grade);
        const seen = new Set<string>();

        for (let i = 0; i < total; i++) {
          const q = getNextDiagnosticQuestion(diag, hodaya, seen);
          const topic = CURRICULUM_TOPICS.find((t) => t.id === q.topicId);
          expect(topic, `Missing topic ${q.topicId}`).toBeDefined();
          expect(
            Math.abs((topic?.grade ?? q.grade) - hodaya.grade),
            `Grade 4 ${subject} diagnostic asked out-of-range topic ${q.topicId} (grade ${topic?.grade})`
          ).toBeLessThanOrEqual(1);
          diag = recordDiagnosticAnswer(diag, hodaya, q, i % 3 === 0 ? 'wrong' : 'correct');
        }
        expect(diag.status).toBe('completed');
      }
    });

    it('excludes Grade 7 algebra from mandatory Grade 6 (Eliav) math diagnostic strands', () => {
      let diag = createInitialDiagnostic('math', eliav.grade);
      const total = getDiagnosticTotalForSubject('math', eliav.grade);
      const seen = new Set<string>();

      for (let i = 0; i < total; i++) {
        const q = getNextDiagnosticQuestion(diag, eliav, seen);
        // Simulate mixed accuracy (~70%) so optional >=88% stretch is NOT triggered
        const outcome = i % 3 === 0 ? 'wrong' : 'correct';
        expect(q.strand, `Grade 6 mandatory diagnostic should not force algebra strand`).not.toBe('algebra');
        diag = recordDiagnosticAnswer(diag, eliav, q, outcome);
      }
      expect(diag.status).toBe('completed');
    });

    it('keeps Kindergarten math diagnostic (Tehila) free of mandatory math-add-sub-2 and varies recommendedTopicIds by answers', () => {
      const runKinderDiag = (outcomesByTopic: (topicId: string) => 'correct' | 'wrong') => {
        let diag = createInitialDiagnostic('math', tehila.grade);
        const total = getDiagnosticTotalForSubject('math', tehila.grade);
        const seen = new Set<string>();
        const askedIds: string[] = [];

        for (let i = 0; i < total; i++) {
          const q = getNextDiagnosticQuestion(diag, tehila, seen);
          askedIds.push(q.topicId);
          diag = recordDiagnosticAnswer(diag, tehila, q, outcomesByTopic(q.topicId));
        }
        return { diag, askedIds };
      };

      // Run 1: misses counting & shapes, aces comparison & addition
      const runA = runKinderDiag((tid) => (tid === 'math-count-0' || tid === 'math-shapes-0' ? 'wrong' : 'correct'));
      expect(runA.askedIds).not.toContain('math-add-sub-2');
      expect(runA.diag.recommendedTopicIds).not.toContain('math-add-sub-2');

      // Run 2: misses comparison & addition, aces counting & shapes
      const runB = runKinderDiag((tid) => (tid === 'math-compare-0' || tid === 'math-add-0' ? 'wrong' : 'correct'));
      expect(runB.askedIds).not.toContain('math-add-sub-2');
      expect(runB.diag.recommendedTopicIds).not.toContain('math-add-sub-2');

      // Recommendations must genuinely change based on Tehila's answers (missed topics prioritized first)
      expect(runA.diag.recommendedTopicIds).not.toEqual(runB.diag.recommendedTopicIds);
      expect(runA.diag.recommendedTopicIds.slice(0, 2).sort()).toEqual(['math-count-0', 'math-shapes-0']);
      expect(runB.diag.recommendedTopicIds.slice(0, 2).sort()).toEqual(['math-add-0', 'math-compare-0']);
    });

    it('satisfies IRT monotonicity properties in computeAdaptiveDelta', () => {
      // Correct above estimate rewards strictly more than correct at/below estimate
      const correctAbove = computeAdaptiveDelta('correct', 6, 4, 0.85);
      const correctAt = computeAdaptiveDelta('correct', 4, 4, 0.85);
      const correctBelow = computeAdaptiveDelta('correct', 2, 4, 0.85);
      expect(correctAbove).toBeGreaterThan(correctAt);
      expect(correctAt).toBeGreaterThan(correctBelow);
      expect(correctBelow).toBeGreaterThan(0);

      // Mistake below estimate penalizes strictly more (more negative) than mistake above estimate
      const wrongAbove = computeAdaptiveDelta('wrong', 6, 4, 0.85);
      const wrongAt = computeAdaptiveDelta('wrong', 4, 4, 0.85);
      const wrongBelow = computeAdaptiveDelta('wrong', 2, 4, 0.85);
      expect(wrongBelow).toBeLessThan(wrongAt);
      expect(wrongAt).toBeLessThan(wrongAbove);
      expect(wrongAbove).toBeLessThan(0);

      // "dont-know" penalizes more strongly than "wrong" at the same level
      const dkAt = computeAdaptiveDelta('dont-know', 4, 4, 0.85);
      expect(dkAt).toBeLessThan(wrongAt);

      // Optional stretch miss has 0 penalty
      expect(computeAdaptiveDelta('wrong', 7, 6, 0.85, { isOptionalStretch: true })).toBe(0);
      expect(computeAdaptiveDelta('dont-know', 7, 6, 0.85, { isOptionalStretch: true })).toBe(0);
    });
  });

  describe('Mock Exam Engine (examPrep.ts)', () => {
    const baseState = createInitialAppState();
    const hodaya = {
      ...baseState.profiles.hodaya,
      mastery: {
        'math-frac-intro-4': {
          topicId: 'math-frac-intro-4',
          attempts: 6,
          correct: 1,
          dontKnow: 1,
          score: 20,
          stars: 0 as const,
          updatedAt: Date.now(),
        },
        'math-order-ops-4': {
          topicId: 'math-order-ops-4',
          attempts: 8,
          correct: 8,
          dontKnow: 0,
          score: 96,
          stars: 3 as const,
          updatedAt: Date.now(),
        },
      },
    };

    it('exports MOCK_EXAM_PASS_SCORE === 75 and resolves concrete difficulties for grade/challenge/adaptive', () => {
      expect(MOCK_EXAM_PASS_SCORE).toBe(75);
      expect(resolveMockExamDifficulty('grade', hodaya, 'math', 'math-frac-intro-4', 4)).toBe('standard');
      expect(resolveMockExamDifficulty('challenge', hodaya, 'math', 'math-frac-intro-4', 4)).toBe('challenge');
      expect(resolveMockExamDifficulty('adaptive', hodaya, 'math', 'math-frac-intro-4', 4)).toBe('basic');
      expect(resolveMockExamDifficulty('adaptive', hodaya, 'math', 'math-order-ops-4', 4)).toBe('challenge');
    });

    it('allocates more mock exam questions to weaker topics and attaches real difficulty tiers', () => {
      const exam: ExamPlan = {
        id: 'exam-test-1',
        childId: 'hodaya',
        subject: 'math',
        title: 'מבחן שברים וסדר פעולות',
        examDateIso: '2026-06-01',
        syllabusText: 'שברים וסדר פעולות',
        topicIds: ['math-frac-intro-4', 'math-order-ops-4'],
        difficultyMode: 'adaptive',
        questionCount: 12,
        createdBy: 'parent',
        studyDays: [],
        mockResults: [],
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };

      const qs = buildMockExamQuestions(exam, hodaya, 12);
      expect(qs).toHaveLength(12);

      const weakCount = qs.filter((q) => q.topicId === 'math-frac-intro-4').length;
      const strongCount = qs.filter((q) => q.topicId === 'math-order-ops-4').length;
      expect(weakCount).toBeGreaterThan(strongCount);
      expect(strongCount).toBeGreaterThanOrEqual(1);

      const weakQs = qs.filter((q) => q.topicId === 'math-frac-intro-4');
      const strongQs = qs.filter((q) => q.topicId === 'math-order-ops-4');
      expect(weakQs.every((q) => q.difficulty === 'basic')).toBe(true);
      expect(strongQs.every((q) => q.difficulty === 'challenge')).toBe(true);
    });

    it('shuffles exam questions genuinely while keeping same-passage questions strictly contiguous', () => {
      const passageA = { title: 'A Trip to Jerusalem', paragraphs: ['Line 1.', 'Line 2.'] };
      const passageB = { title: 'Shabbat Dinner', paragraphs: ['Line A.', 'Line B.'] };
      const makeQ = (id: string, passage?: { title: string; paragraphs: string[] }, isAiGenerated = false): Question => ({
        id,
        topicId: 'eng-reading-4',
        subject: 'english',
        grade: 4,
        strand: 'reading',
        kind: 'multiple-choice',
        promptHe: `שאלה ${id}`,
        passage,
        isAiGenerated,
        options: ['A', 'B', 'C', 'D'],
        correctAnswer: 'A',
        hints: ['רמז 1', 'רמז 2'],
        explanationSteps: ['הסבר'],
      });

      const input: Question[] = [
        makeQ('ai-1', undefined, true),
        makeQ('ai-2', undefined, true),
        makeQ('pA-1', passageA),
        makeQ('pA-2', passageA),
        makeQ('pA-3', passageA),
        makeQ('solo-1'),
        makeQ('pB-1', passageB),
        makeQ('pB-2', passageB),
        makeQ('solo-2'),
      ];

      const shuffled = shuffleExamQuestionsPreservingPassages(input);
      expect(shuffled).toHaveLength(input.length);
      expect(shuffled.map((q) => q.id)).not.toEqual(input.map((q) => q.id));

      // Verify AI questions are not clumped solely at indices 0..1
      expect(shuffled.slice(0, 2).every((q) => q.isAiGenerated)).toBe(false);

      // Verify passageA items and passageB items each form a single contiguous slice
      const idxA = shuffled.map((q, i) => (q.passage?.title === passageA.title ? i : -1)).filter((i) => i >= 0);
      const idxB = shuffled.map((q, i) => (q.passage?.title === passageB.title ? i : -1)).filter((i) => i >= 0);
      expect(idxA).toHaveLength(3);
      expect(idxA[idxA.length - 1] - idxA[0]).toBe(idxA.length - 1);
      expect(idxB).toHaveLength(2);
      expect(idxB[idxB.length - 1] - idxB[0]).toBe(idxB.length - 1);
    });
  });

  describe('Session Rewards & Adaptive Difficulty (sessionRewards.ts)', () => {
    it('awards 0 coins and 0 dailyGoalCredit on 0% or all-"dont-know" sessions', () => {
      const zeroPct = calculateSessionRewards({ modeType: 'topic', correct: 0, total: 8, dontKnow: 0 });
      expect(zeroPct.meetsEffortThreshold).toBe(false);
      expect(zeroPct.coinsEarned).toBe(0);
      expect(zeroPct.dailyGoalCredit).toBe(0);

      const allDontKnow = calculateSessionRewards({ modeType: 'topic', correct: 0, total: 8, dontKnow: 8 });
      expect(allDontKnow.meetsEffortThreshold).toBe(false);
      expect(allDontKnow.coinsEarned).toBe(0);
      expect(allDontKnow.dailyGoalCredit).toBe(0);

      const diagDontKnow = calculateSessionRewards({ modeType: 'diagnostic', correct: 0, total: 12, dontKnow: 12 });
      expect(diagDontKnow.meetsEffortThreshold).toBe(false);
      expect(diagDontKnow.coinsEarned).toBe(0);
      expect(diagDontKnow.dailyGoalCredit).toBe(0);
    });

    it('passes mock exam only at >= 75%', () => {
      const fail74 = calculateSessionRewards({ modeType: 'mock-exam', correct: 74, total: 100, dontKnow: 0 });
      expect(fail74.passedMockExam).toBe(false);

      const pass75 = calculateSessionRewards({ modeType: 'mock-exam', correct: 75, total: 100, dontKnow: 0 });
      expect(pass75.passedMockExam).toBe(true);
      expect(pass75.coinsEarned).toBeGreaterThan(fail74.coinsEarned);
    });

    it('maps topic mastery to basic / standard / challenge via getAdaptiveDifficultyForTopic', () => {
      expect(getAdaptiveDifficultyForTopic(undefined)).toBe('basic');
      expect(
        getAdaptiveDifficultyForTopic({
          topicId: 'math-order-ops-4',
          attempts: 2,
          correct: 2,
          dontKnow: 0,
          score: 100,
          stars: 1,
          updatedAt: Date.now(),
        })
      ).toBe('basic');
      expect(
        getAdaptiveDifficultyForTopic({
          topicId: 'math-order-ops-4',
          attempts: 6,
          correct: 5,
          dontKnow: 0,
          score: 85,
          stars: 2,
          needsReinforcement: true,
          updatedAt: Date.now(),
        })
      ).toBe('basic');
      expect(
        getAdaptiveDifficultyForTopic({
          topicId: 'math-order-ops-4',
          attempts: 4,
          correct: 3,
          dontKnow: 0,
          score: 75,
          stars: 1,
          updatedAt: Date.now(),
        })
      ).toBe('standard');
      expect(
        getAdaptiveDifficultyForTopic({
          topicId: 'math-order-ops-4',
          attempts: 6,
          correct: 5,
          dontKnow: 0,
          score: 88,
          stars: 2,
          updatedAt: Date.now(),
        })
      ).toBe('challenge');
    });
  });
});
