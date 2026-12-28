import { MOCK_EXAM_PASS_SCORE } from './examPrep';
import type { QuestionDifficulty, TopicMastery } from '../types';

export type SessionModeType =
  | 'diagnostic'
  | 'topic'
  | 'exam-practice'
  | 'mock-exam'
  | 'daily-challenge';

export interface SessionRewardsResult {
  meetsEffortThreshold: boolean;
  coinsEarned: number;
  xpEarned: number;
  petXpGain: number;
  dailyGoalCredit: number;
  markDailyChallengeDone: boolean;
  passedMockExam: boolean;
}

/** Choose adaptive practice difficulty tier based on real topic mastery (R2-18). */
export function getAdaptiveDifficultyForTopic(mastery?: TopicMastery): QuestionDifficulty {
  if (!mastery || mastery.needsReinforcement || mastery.attempts < 3 || mastery.score < 60) {
    return 'basic';
  }
  if (mastery.difficultyTier) {
    return mastery.difficultyTier;
  }
  if (mastery.stars >= 2 && mastery.score >= 82 && mastery.attempts >= 5) {
    return 'challenge';
  }
  return 'standard';
}

/**
 * Honest session reward calculator blocking coins/XP/daily-goal credit on 0%
 * or all "I don't know" runs, and enforcing MOCK_EXAM_PASS_SCORE (R2-08, R2-20, R4-14).
 */
export function calculateSessionRewards(params: {
  modeType: SessionModeType;
  correct: number;
  total: number;
  dontKnow: number;
}): SessionRewardsResult {
  const safeTotal = Math.max(1, params.total);
  const pct = Math.round((params.correct / safeTotal) * 100);
  const attemptedCount = Math.max(0, params.total - params.dontKnow);
  const passedMockExam = params.modeType === 'mock-exam' && pct >= MOCK_EXAM_PASS_SCORE;

  if (params.modeType === 'diagnostic') {
    const diagParticipated =
      attemptedCount > 0 && (params.correct >= 1 || attemptedCount >= Math.ceil(safeTotal * 0.4));
    if (!diagParticipated) {
      return {
        meetsEffortThreshold: false,
        coinsEarned: 0,
        xpEarned: 0,
        petXpGain: 0,
        dailyGoalCredit: 0,
        markDailyChallengeDone: false,
        passedMockExam: false,
      };
    }
    return {
      meetsEffortThreshold: true,
      coinsEarned: Math.max(10, params.correct * 5 + 10),
      xpEarned: Math.max(15, params.correct * 10 + params.total * 3),
      petXpGain: Math.max(8, params.correct * 3 + 5),
      dailyGoalCredit: attemptedCount,
      markDailyChallengeDone: false,
      passedMockExam: false,
    };
  }

  const meetsEffortThreshold =
    attemptedCount > 0 &&
    (safeTotal <= 7
      ? params.correct >= 2 || (params.correct >= 1 && pct >= 30)
      : params.correct >= 2 && pct >= 30);

  if (!meetsEffortThreshold) {
    return {
      meetsEffortThreshold: false,
      coinsEarned: 0,
      xpEarned: params.correct > 0 ? params.correct * 3 : 0,
      petXpGain: 0,
      dailyGoalCredit: 0,
      markDailyChallengeDone: false,
      passedMockExam: false,
    };
  }

  const baseCoins =
    params.modeType === 'mock-exam' && !passedMockExam
      ? Math.max(5, params.correct * 3)
      : Math.max(10, params.correct * 5 + 10);
  const coinsEarned = params.modeType === 'daily-challenge' ? baseCoins * 2 : baseCoins;
  const xpEarned = Math.max(15, params.correct * 10 + params.total * 3);
  const petXpGain = Math.max(8, params.correct * 3 + 5);
  const dailyGoalCredit = Math.max(params.correct, attemptedCount);

  return {
    meetsEffortThreshold: true,
    coinsEarned,
    xpEarned,
    petXpGain,
    dailyGoalCredit,
    markDailyChallengeDone: params.modeType === 'daily-challenge',
    passedMockExam,
  };
}
