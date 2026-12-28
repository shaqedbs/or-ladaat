export type ChildId = 'eliav' | 'hodaya' | 'tehila';
export type Gender = 'male' | 'female';
export type Subject = 'math' | 'geometry' | 'english' | 'hebrew';
export type GradeLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type ThemeId =
  | 'space-explorer'
  | 'botanical-nature'
  | 'sunshine-garden'
  | 'jerusalem-gold'
  | 'ocean-breeze'
  | 'desert-sunset'
  | 'starry-calm';

export type QuestionKind =
  | 'multiple-choice'
  | 'numeric-input'
  | 'text-input'
  | 'word-tiles'
  | 'listening-mc'
  | 'speaking'
  | 'letter-trace';

export type QuestionDifficulty = 'basic' | 'standard' | 'challenge';

export interface DiagramSpec {
  type:
    | 'fraction-pie'
    | 'fraction-bar'
    | 'angle-protractor'
    | 'rect-grid'
    | 'triangle'
    | 'quadrilateral'
    | 'circle'
    | 'solid-prism'
    | 'number-line'
    | 'bar-chart'
    | 'vertical-op'
    | 'symmetry'
    | 'kinder-count'
    | 'kinder-shapes';
  data: Record<string, unknown>;
}

export interface TraceTargetSpec {
  text: string;
  letterName: string;
  emoji: string;
  wordExample?: string;
}

export interface Question {
  id: string;
  topicId: string;
  subject: Subject;
  grade: GradeLevel;
  strand: string;
  kind: QuestionKind;
  promptHe: string;
  /** Optional Hebrew voice narration (spoken automatically for Kindergarten / Hebrew reading!) */
  audioHe?: string;
  /** Big friendly visual emoji/illustration for Kindergarten questions */
  visualEmoji?: string;
  /** Optional English passage, sentence, Hebrew nikud word, or big math expression */
  stimulus?: string;
  stimulusDir?: 'ltr' | 'rtl';
  /** Optional audio text for English TTS */
  audioText?: string;
  /** Explicitly allow playing audioText during answering phase (e.g., phonics listening prompts) */
  allowAudioAnswer?: boolean;
  /** Optional reading passage for reading comprehension */
  passage?: {
    title: string;
    paragraphs: string[];
  };
  /** Visual diagram for Math & Geometry */
  diagram?: DiagramSpec;
  /** Guided Hebrew letter/word tracing target */
  traceTarget?: TraceTargetSpec;
  options?: string[];
  /** Word or syllable tiles (shuffled) */
  tiles?: string[];
  /** How to join selected tiles: ' ' for English sentences, '' for Hebrew words */
  tileJoin?: '' | ' ';
  /** Accepted canonical answer (and optional alternate spellings/formats) */
  correctAnswer: string;
  acceptedAnswers?: string[];
  hints: [string, string];
  explanationSteps: string[];
  /** Used to regenerate an isomorphic reinforcement question */
  subSkill?: string;
  /** Optional difficulty tier (basic / standard / challenge) */
  difficulty?: QuestionDifficulty;
  isAiGenerated?: boolean;
}

export interface TopicSummarySheet {
  title: string;
  rules: { heading: string; body: string; example?: string; exampleDir?: 'ltr' | 'rtl' }[];
  tip: string;
}

export interface CurriculumTopic {
  id: string;
  subject: Subject;
  grade: GradeLevel;
  strand: string;
  strandLabel: string;
  title: string;
  shortDesc: string;
  keywords: string[];
  icon: string;
  summary: TopicSummarySheet;
}

export interface TopicMastery {
  topicId: string;
  attempts: number;
  correct: number;
  dontKnow: number;
  /** 0..100 mastery score */
  score: number;
  stars: 0 | 1 | 2 | 3;
  /** Distinct sub-skills solved cleanly without hints */
  masteredSubSkills?: string[];
  /** Adaptive difficulty tier progressed by real mastery */
  difficultyTier?: QuestionDifficulty;
  /** Flagged when recent performance drops below prior mastery */
  needsReinforcement?: boolean;
  /** Cumulative correct answers solved without hints */
  cleanCorrect?: number;
  /** Cumulative correct answers solved with hints */
  hintedCorrect?: number;
  updatedAt: number;
}

export interface TopicSessionResult {
  correct: number;
  total: number;
  dontKnow: number;
  /** Hint-weighted correct sum (1.0 clean, 0.5 hint 1, 0.25 hint 2) */
  weightedCorrect?: number;
  /** Unassisted correct count in this session */
  cleanCorrect?: number;
  /** Assisted (hinted) correct count in this session */
  hintedCorrect?: number;
  /** Distinct sub-skills solved cleanly without hints in this session */
  cleanSubSkills?: string[];
}

export interface DiagnosticAnswerRecord {
  questionId: string;
  topicId: string;
  strand: string;
  grade: GradeLevel;
  outcome: 'correct' | 'wrong' | 'dont-know';
}

export interface DiagnosticState {
  subject: Subject;
  status: 'not-started' | 'in-progress' | 'completed';
  /** Version 2 = comprehensive multi-topic diagnostic (v2.3.0+) */
  diagnosticVersion?: number;
  currentEstGrade: number;
  strandEstimates: Record<string, number>;
  answers: DiagnosticAnswerRecord[];
  recommendedTopicIds: string[];
  strengths: string[];
  areasToGrow: string[];
  /** Topic-level breakdown map: topicId -> { title, correct, total } */
  topicBreakdown?: Record<string, { title: string; correct: number; total: number }>;
  completedAt?: number;
  updatedAt: number;
}

export interface ExamStudyDay {
  dayIndex: number;
  dateIso: string;
  title: string;
  topicIds: string[];
  activityType: 'summary-and-practice' | 'focused-drill' | 'mock-exam';
  completed: boolean;
}

export interface ExamQuestionReviewItem {
  question: Question;
  userAnswer: string;
  outcome: 'correct' | 'wrong' | 'dont-know';
  /** Original 1-based question number within the exam/session */
  questionNumber?: number;
  usedHint?: boolean;
  hintLevel?: number;
  subSkill?: string;
  difficulty?: QuestionDifficulty;
  gaveUp?: boolean;
}

export type QuestionResult = ExamQuestionReviewItem;

export interface MockExamResult {
  id: string;
  takenAt: number;
  scorePercent: number;
  totalQuestions: number;
  correctCount: number;
  missedTopicIds: string[];
  missedQuestions: Question[];
  /** Full per-question breakdown (user answer vs correct answer & explanation steps!) */
  detailedAnswers?: ExamQuestionReviewItem[];
}

export interface CustomVocabWord {
  en: string;
  he: string;
}

export interface ExamPlan {
  id: string;
  childId: ChildId;
  subject: Subject;
  title: string;
  examDateIso: string;
  examDateHebrew?: string;
  /** 'school' = restricted to school year (Sep 1 – Jun 30, no Shabbat/holidays); 'independent-summer' = allowed anytime incl. summer! */
  examKind?: 'school' | 'independent-summer';
  /** Number of auto-generated questions for the graded exam (default 12) */
  questionCount?: number;
  /** Auto-grading level adjustment: adaptive (child's diagnosed level), grade, or challenge */
  difficultyMode?: 'adaptive' | 'grade' | 'challenge';
  syllabusText: string;
  topicIds: string[];
  /** Custom teacher word list for English exams (exact words pasted by parent/child!) */
  customVocabWords?: CustomVocabWord[];
  createdBy: 'child' | 'parent';
  studyDays: ExamStudyDay[];
  mockResults: MockExamResult[];
  customAiQuestions?: Question[];
  createdAt: number;
  updatedAt: number;
}

export interface PracticeSessionLog {
  id: string;
  subject: Subject;
  mode: 'journey' | 'topic' | 'diagnostic' | 'exam-practice' | 'mock-exam' | 'quick-game' | 'daily-challenge';
  topicId?: string;
  examId?: string;
  correct: number;
  total: number;
  dontKnow: number;
  coinsEarned: number;
  durationSec: number;
  timestamp: number;
}

export type WorldSceneId =
  | 'israel-day'
  | 'jerusalem-night'
  | 'space-station'
  | 'kinneret-sunset'
  | 'inventor-lab'
  | 'starlight-conservatory'
  | 'kinder-palace';
export type WorldEffectId = 'none' | 'fireworks' | 'rainbow' | 'snow' | 'stars';

export interface PetCompanion {
  petId: 'lion-cub' | 'wise-owl' | 'israel-deer' | 'golden-butterfly';
  name: string;
  xp: number;
  happiness: number;
  lastFedDateIso: string | null;
}

export interface ParentNoteGift {
  id: string;
  message: string;
  bonusCoins: number;
  fromLabel: string;
  createdAt: number;
  seen: boolean;
}

export interface ChildProfile {
  id: ChildId;
  name: string;
  grade: GradeLevel;
  gender: Gender;
  themeId: ThemeId;
  avatarId: string;
  frameId: string;
  /** Personal narrator voice chosen by/for this child (3 female + 3 male styles) */
  voiceProfile?: VoiceProfileId;
  /** Girls' collectible shaped Smileys & Stickers shop inventory, equipped profile smiley & world stage stickers */
  unlockedSmileys?: string[];
  activeSmileyId?: string;
  placedSmileys?: { smileyId: string; x: number; y: number }[];
  coins: number;
  totalCoinsEarned: number;
  xp: number;
  streakDays: number;
  lastActiveDateIso: string | null;
  dailyGoalCount: number;
  dailyGoalMinutes: number;
  todayExercises: number;
  todayMinutes: number;
  todayDateIso: string;
  unlockedThemes: ThemeId[];
  unlockedAvatars: string[];
  unlockedFrames: string[];
  unlockedWorldItems: string[];
  placedWorldItems: { itemId: string; x: number; y: number }[];
  worldScene?: WorldSceneId;
  unlockedScenes?: WorldSceneId[];
  worldEffect?: WorldEffectId;
  unlockedEffects?: WorldEffectId[];
  /** Upgradeable base/garden station levels (1..3) inside Personal World */
  baseStations?: Record<string, number>;
  /** Real gameplay upgrades (levels 0..3) directly powering the 60-second Canvas mini-game! */
  gameUpgrades?: {
    magnet: number;
    shield: number;
    speed: number;
    multiplier: number;
  };
  /** Best score achieved in the Personal World arcade mini-game */
  worldHighScore?: number;
  /** Last date (YYYY-MM-DD) the child claimed the daily mini-game coin bonus */
  worldMiniGameDateIso?: string | null;
  /** Saved mid-practice session so child can pause ("שמור וצא") and resume exact spot! */
  savedPractice?: {
    subject: Subject;
    modeType: 'topic' | 'exam-practice' | 'mock-exam' | 'daily-challenge';
    topicId?: string;
    examId?: string;
    examDayIndex?: number;
    title: string;
    isJourney?: boolean;
    questions: Question[];
    stepIndex: number;
    correctCount: number;
    dontKnowCount: number;
    missedQuestions: Question[];
    detailedAnswers: ExamQuestionReviewItem[];
    topicResults: Record<string, TopicSessionResult>;
    savedAt: number;
  } | null;
  /** Saved guided lesson progress so child can pause ("שמור וצא") and resume exact step! */
  savedLesson?: {
    subject: Subject;
    topicId: string;
    step: 'intro' | 'rules' | 'example' | 'warmup';
    ruleIdx: number;
    savedAt: number;
  } | null;
  /** Dismissed version of the optional upgraded diagnostic prompt per subject */
  reassessmentDismissedVer?: Partial<Record<Subject, number>>;
  pet?: PetCompanion;
  parentNotes?: ParentNoteGift[];
  dailyRiddleDoneDate?: string | null;
  dailyChallengeDoneDate?: string | null;
  badges: string[];
  diagnostics: Record<Subject, DiagnosticState>;
  mastery: Record<string, TopicMastery>;
  journeyStageIndex: Record<Subject, number>;
  /** Multiplication facts mastery map e.g. "7x8": { correct, attempts } */
  multiplicationStats: Record<string, { correct: number; attempts: number }>;
  /** Hebrew letters & words mastered in Letter Tracing Studio */
  tracedLetters?: string[];
  sessions: PracticeSessionLog[];
  updatedAt: number;
}

export type CloudProvider = 'none' | 'firebase-rtdb' | 'supabase';

export type VoiceProfileId =
  | 'female-warm'
  | 'female-cheerful'
  | 'female-calm'
  | 'male-teacher'
  | 'male-energetic'
  | 'male-storyteller';

export type ExternalTtsProvider = 'builtin' | 'google-cloud' | 'openai';

export interface CloudSyncConfig {
  provider: CloudProvider;
  firebaseUrl: string;
  familyCode: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  lastSyncedAt: number | null;
}

export interface AppSettings {
  parentPin: string;
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  englishSpeechRate?: number;
  hebrewSpeechRate?: number;
  englishVoiceName?: string;
  hebrewVoiceName?: string;
  /** 6 curated narrator voice styles: 3 female + 3 male */
  voiceProfile?: VoiceProfileId;
  /** Optional external high-precision Hebrew neural TTS engine (default: 'builtin' offline + auto-niqqud!) */
  externalTtsProvider?: ExternalTtsProvider;
  externalTtsApiKey?: string;
  speechMicEnabled: boolean;
  /** Start Gregorian year of active Israeli school year (e.g. 2026 => Sep 1, 2026 – Jun 30, 2027) */
  schoolYearStartYear?: number;
  geminiApiKey: string;
  /** Whether sensitive API keys / PIN are synced to cloud (encrypted with AES-GCM when available). */
  syncSecretsToCloud?: boolean;
  sync: CloudSyncConfig;
  updatedAt: number;
}

export type FeedbackCategory = 'bug' | 'question-unclear' | 'audio-mic' | 'idea';
export type FeedbackStatus = 'new' | 'reviewed' | 'resolved';

export interface QuestionReportSnapshot {
  questionId: string;
  topicId: string;
  subject?: Subject;
  grade?: GradeLevel;
  promptHe: string;
  stimulus?: string;
  options?: string[];
  correctAnswer: string;
  kind?: QuestionKind;
}

export interface ScreenReportContext {
  screenId: string;
  screenLabel: string;
  childId?: ChildId | null;
  childName?: string;
  childGrade?: GradeLevel;
  subject?: Subject;
  topicId?: string;
  topicTitle?: string;
  questionSnapshot?: QuestionReportSnapshot;
}

export interface UserFeedbackReport {
  id: string;
  childId: ChildId | 'parent' | 'guest';
  childName: string;
  childGrade?: GradeLevel;
  screenId: string;
  screenLabel: string;
  subject?: Subject;
  topicId?: string;
  topicTitle?: string;
  questionSnapshot?: QuestionReportSnapshot;
  /** Auto-captured compressed JPEG screenshot of what the child saw when tapping Report! */
  screenshotDataUrl?: string;
  category: FeedbackCategory;
  message: string;
  appVersion: string;
  platform: string;
  viewport: string;
  createdAt: number;
  updatedAt: number;
  status: FeedbackStatus;
}

export interface AppState {
  version: number;
  profiles: Record<ChildId, ChildProfile>;
  exams: Record<string, ExamPlan>;
  feedbackReports?: UserFeedbackReport[];
  /** Tombstone timestamps (id -> deletedAt ms) so cloud sync never resurrects deleted items */
  deletedExamIds?: Record<string, number>;
  deletedFeedbackIds?: Record<string, number>;
  settings: AppSettings;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error' | 'unconfigured';
