import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { AppState, ExamPlan } from '../src/types';
import { UPDATE_LINKS, isSafeUpdateUrl } from '../src/utils/appUpdater';
import {
  createInitialAppState,
  exportSafeAppStateJson,
  hashParentPin,
  isDefaultParentPin,
  mergeAppStates,
  parseSafeImportedJson,
  sanitizeFeedbackReport,
  sha256Hex,
  verifyParentPin,
} from '../src/utils/storage';

describe('Round 4 — Storage Merge, Security Hardening, Updater Allowlist & Platform Static Guards', () => {
  describe('Storage Merge (mergeAppStates / mergeProfile)', () => {
    it('preserves star drops, needsReinforcement, unions masteredSubSkills, keeps v3+ fields vs older devices, and derives streakDays by lastActiveDateIso', () => {
      const local = createInitialAppState();
      const remote = createInitialAppState();

      // Topic A: local had 3 stars earlier; remote is newer with 1 star + needsReinforcement=true
      local.profiles.hodaya.mastery['math-frac-intro-4'] = {
        topicId: 'math-frac-intro-4',
        attempts: 5,
        correct: 5,
        dontKnow: 0,
        score: 95,
        stars: 3,
        masteredSubSkills: ['visual-pie', 'compare'],
        difficultyTier: 'challenge',
        needsReinforcement: false,
        cleanCorrect: 5,
        hintedCorrect: 0,
        updatedAt: 1000,
      };
      remote.profiles.hodaya.mastery['math-frac-intro-4'] = {
        topicId: 'math-frac-intro-4',
        attempts: 8,
        correct: 6,
        dontKnow: 1,
        score: 52,
        stars: 1,
        masteredSubSkills: ['equiv'],
        difficultyTier: 'basic',
        needsReinforcement: true,
        cleanCorrect: 6,
        hintedCorrect: 1,
        updatedAt: 2000,
      };

      // Topic B: newer record from older v3.2.2 device omits v3+ fields -> must preserve local v3+ fields!
      local.profiles.hodaya.mastery['math-order-ops-4'] = {
        topicId: 'math-order-ops-4',
        attempts: 4,
        correct: 4,
        dontKnow: 0,
        score: 90,
        stars: 2,
        masteredSubSkills: ['no-paren'],
        difficultyTier: 'standard',
        needsReinforcement: true,
        cleanCorrect: 4,
        hintedCorrect: 0,
        updatedAt: 1000,
      };
      remote.profiles.hodaya.mastery['math-order-ops-4'] = {
        topicId: 'math-order-ops-4',
        attempts: 6,
        correct: 5,
        dontKnow: 0,
        score: 83,
        stars: 2,
        updatedAt: 2000,
      };

      // Streak: remote has a newer lastActiveDateIso with reset streakDays=1 vs older local streakDays=7
      local.profiles.hodaya.lastActiveDateIso = '2026-05-01';
      local.profiles.hodaya.streakDays = 7;
      remote.profiles.hodaya.lastActiveDateIso = '2026-05-10';
      remote.profiles.hodaya.streakDays = 1;

      const merged = mergeAppStates(local, remote);
      const frac = merged.profiles.hodaya.mastery['math-frac-intro-4'];
      expect(frac.stars).toBe(1);
      expect(frac.score).toBe(52);
      expect(frac.needsReinforcement).toBe(true);
      expect(frac.difficultyTier).toBe('basic');
      expect(new Set(frac.masteredSubSkills)).toEqual(new Set(['visual-pie', 'compare', 'equiv']));

      const orderOps = merged.profiles.hodaya.mastery['math-order-ops-4'];
      expect(orderOps.difficultyTier).toBe('standard');
      expect(orderOps.needsReinforcement).toBe(true);
      expect(orderOps.masteredSubSkills).toEqual(['no-paren']);
      expect(orderOps.cleanCorrect).toBe(4);

      expect(merged.profiles.hodaya.lastActiveDateIso).toBe('2026-05-10');
      expect(merged.profiles.hodaya.streakDays).toBe(1);
    });

    it('deep-merges exams at studyDays (OR completed) and mockResults (union by id) levels', () => {
      const local = createInitialAppState();
      const remote = createInitialAppState();

      const makeExam = (overrides: Partial<ExamPlan>): ExamPlan => ({
        id: 'exam-42',
        childId: 'eliav',
        subject: 'english',
        title: 'מבחן אנגלית',
        examDateIso: '2026-06-15',
        syllabusText: 'Past Simple',
        topicIds: ['eng-past-simple-6'],
        createdBy: 'parent',
        studyDays: [
          { dayIndex: 0, dateIso: '2026-06-10', title: 'יום 1', topicIds: ['eng-past-simple-6'], activityType: 'summary-and-practice', completed: false },
          { dayIndex: 1, dateIso: '2026-06-11', title: 'יום 2', topicIds: ['eng-past-simple-6'], activityType: 'mock-exam', completed: false },
        ],
        mockResults: [],
        createdAt: 1000,
        updatedAt: 1000,
        ...overrides,
      });

      local.exams['exam-42'] = makeExam({
        updatedAt: 1500,
        studyDays: [
          { dayIndex: 0, dateIso: '2026-06-10', title: 'יום 1', topicIds: ['eng-past-simple-6'], activityType: 'summary-and-practice', completed: true },
          { dayIndex: 1, dateIso: '2026-06-11', title: 'יום 2', topicIds: ['eng-past-simple-6'], activityType: 'mock-exam', completed: false },
        ],
        mockResults: [
          { id: 'mock-local', takenAt: 1200, scorePercent: 80, totalQuestions: 10, correctCount: 8, missedTopicIds: [], missedQuestions: [] },
        ],
      });

      remote.exams['exam-42'] = makeExam({
        updatedAt: 2000,
        studyDays: [
          { dayIndex: 0, dateIso: '2026-06-10', title: 'יום 1', topicIds: ['eng-past-simple-6'], activityType: 'summary-and-practice', completed: false },
          { dayIndex: 1, dateIso: '2026-06-11', title: 'יום 2', topicIds: ['eng-past-simple-6'], activityType: 'mock-exam', completed: true },
        ],
        mockResults: [
          { id: 'mock-remote', takenAt: 1800, scorePercent: 90, totalQuestions: 10, correctCount: 9, missedTopicIds: [], missedQuestions: [] },
        ],
      });

      const merged = mergeAppStates(local, remote);
      const exam = merged.exams['exam-42'];
      expect(exam.studyDays[0].completed).toBe(true);
      expect(exam.studyDays[1].completed).toBe(true);
      expect(exam.mockResults.map((r) => r.id)).toEqual(['mock-local', 'mock-remote']);
    });
  });

  describe('Feedback Sanitization, SHA-256, Parent PIN & Safe Import/Export', () => {
    it('blocks SVG data URLs and oversized screenshots (>280KB) in sanitizeFeedbackReport while allowing safe PNGs', () => {
      const svgReport = sanitizeFeedbackReport({
        id: 'fb-1',
        message: 'SVG test',
        screenshotDataUrl: 'data:image/svg+xml;base64,PHN2Zy8+',
      });
      expect(svgReport).not.toBeNull();
      expect(svgReport?.screenshotDataUrl).toBeUndefined();

      const hugePng = `data:image/png;base64,${'A'.repeat(280 * 1024 + 100)}`;
      const hugeReport = sanitizeFeedbackReport({
        id: 'fb-2',
        message: 'Huge screenshot',
        screenshotDataUrl: hugePng,
      });
      expect(hugeReport?.screenshotDataUrl).toBeUndefined();

      const safePng = 'data:image/png;base64,iVBORw0KGgo=';
      const safeReport = sanitizeFeedbackReport({
        id: 'fb-3',
        message: 'Valid screenshot',
        screenshotDataUrl: safePng,
      });
      expect(safeReport?.screenshotDataUrl).toBe(safePng);
    });

    it('computes deterministic FIPS 180-4 SHA-256 hashes matching Node crypto', () => {
      for (const sample of ['', 'abc', 'or-ladaat-v3.2.2', 'שלום עולם 123']) {
        const expected = crypto.createHash('sha256').update(sample, 'utf8').digest('hex');
        expect(sha256Hex(sample)).toBe(expected);
      }
      expect(sha256Hex('deterministic')).toBe(sha256Hex('deterministic'));
    });

    it('hashes and verifies Parent PINs and accurately detects default PIN 1234', () => {
      const hashed1234 = hashParentPin('1234');
      expect(hashed1234).toMatch(/^sha256:[a-f0-9]+:[a-f0-9]{64}$/);
      expect(verifyParentPin('1234', hashed1234)).toBe(true);
      expect(verifyParentPin('9999', hashed1234)).toBe(false);
      expect(isDefaultParentPin(hashed1234)).toBe(true);
      expect(isDefaultParentPin('1234')).toBe(true);

      const hashedCustom = hashParentPin('7531');
      expect(verifyParentPin('7531', hashedCustom)).toBe(true);
      expect(verifyParentPin('1234', hashedCustom)).toBe(false);
      expect(isDefaultParentPin(hashedCustom)).toBe(false);
    });

    it('omits secrets by default in exportSafeAppStateJson and blocks prototype pollution & >5MB files in parseSafeImportedJson', () => {
      const state: AppState = createInitialAppState();
      state.settings.parentPin = hashParentPin('5678');
      state.settings.geminiApiKey = 'AIzaSySecretKey12345';
      state.settings.externalTtsApiKey = 'sk-secret-tts-999';
      state.settings.sync.familyCode = 'SECRET-FAMILY';
      state.settings.sync.supabaseAnonKey = 'eyJhbGciOiJIUzI1NiJ9.secret';

      const safeJson = exportSafeAppStateJson(state);
      const parsedSafe = JSON.parse(safeJson) as AppState;
      expect(parsedSafe.settings.parentPin).toBe('');
      expect(parsedSafe.settings.geminiApiKey).toBe('');
      expect(parsedSafe.settings.externalTtsApiKey).toBe('');
      expect(parsedSafe.settings.sync.familyCode).toBe('');
      expect(parsedSafe.settings.sync.supabaseAnonKey).toBe('');

      const withSecrets = JSON.parse(exportSafeAppStateJson(state, { includeSecrets: true })) as AppState;
      expect(withSecrets.settings.geminiApiKey).toBe('AIzaSySecretKey12345');

      // Prototype-pollution payload must be stripped cleanly
      const maliciousJson =
        '{"profiles":{},"__proto__":{"polluted":true},"constructor":{"prototype":{"evil":1}},"settings":{"prototype":{"x":1}}}';
      const imported = parseSafeImportedJson(maliciousJson);
      expect(imported.ok).toBe(true);
      if (imported.ok) {
        expect(Object.prototype.hasOwnProperty.call(imported.state, '__proto__')).toBe(false);
        expect(Object.prototype.hasOwnProperty.call(imported.state, 'constructor')).toBe(false);
        expect(Object.prototype.hasOwnProperty.call(imported.state.settings || {}, 'prototype')).toBe(false);
        expect(({} as Record<string, unknown>).polluted).toBeUndefined();
      }

      // Files larger than 5MB must be rejected
      const over5Mb = `{"profiles":{"pad":"${'x'.repeat(5 * 1024 * 1024 + 64)}"}}`;
      const bigRes = parseSafeImportedJson(over5Mb);
      expect(bigRes.ok).toBe(false);
    });
  });

  describe('App Updater URL Allowlist (appUpdater.ts)', () => {
    it('approves shaqedbs/or-ladaat releases and rejects javascript:, http://, foreign domains, and other GitHub repos', () => {
      expect(isSafeUpdateUrl(UPDATE_LINKS.githubReleasesPage)).toBe(true);
      expect(isSafeUpdateUrl('https://github.com/shaqedbs/or-ladaat/releases/download/v3.2.2/OrLaDaat-Android.apk')).toBe(true);
      expect(isSafeUpdateUrl('https://objects.githubusercontent.com/github-production-release-asset/123')).toBe(true);
      expect(isSafeUpdateUrl(UPDATE_LINKS.googleDriveApkUrl)).toBe(true);

      expect(isSafeUpdateUrl('javascript:alert(1)')).toBe(false);
      expect(isSafeUpdateUrl('http://github.com/shaqedbs/or-ladaat/releases/latest')).toBe(false);
      expect(isSafeUpdateUrl('https://evil.example.com/OrLaDaat-Android.apk')).toBe(false);
      expect(isSafeUpdateUrl('https://github.com/other-user/other-repo/releases/latest')).toBe(false);
      expect(isSafeUpdateUrl('https://github.com/shaqedbs/or-ladaat-evil/releases/latest')).toBe(false);
    });
  });

  describe('Static Platform & AI Hardening Verification', () => {
    it('verifies Electron main.cjs has no PowerShell ${lang} interpolation and enforces sandbox, webSecurity & will-navigate', () => {
      const electronMain = fs.readFileSync(path.resolve(process.cwd(), 'electron/main.cjs'), 'utf8');
      expect(electronMain).not.toContain('${lang}');
      expect(electronMain).toContain('ORLADAAT_LANG');
      expect(electronMain).toMatch(/sandbox:\s*true/);
      expect(electronMain).toMatch(/webSecurity:\s*true/);
      expect(electronMain).toMatch(/will-navigate/);
    });

    it('verifies AndroidManifest.xml disables backup and cleartext traffic', () => {
      const manifest = fs.readFileSync(
        path.resolve(process.cwd(), 'android/app/src/main/AndroidManifest.xml'),
        'utf8'
      );
      expect(manifest).toContain('android:allowBackup="false"');
      expect(manifest).toContain('android:usesCleartextTraffic="false"');
    });

    it('verifies neither gemini.ts nor sound.ts passes API keys via ?key= query string', () => {
      const geminiSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/engine/gemini.ts'), 'utf8');
      const soundSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/sound.ts'), 'utf8');

      expect(geminiSrc).not.toContain('?key=');
      expect(soundSrc).not.toContain('?key=');
    });
  });
});
