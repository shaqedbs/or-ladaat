import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Home, Mic, MicOff, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { ENGLISH_VOCAB_LIST } from '../data/englishBank';
import {
  buildShuffledSpeakingDeck,
  SPEAKING_CATEGORIES,
  type SpeakingCategoryId,
  type SpeakingPracticeItem,
} from '../data/englishSpeakingBank';
import { HEBREW_LETTERS, HEBREW_WORD_BANK, TRACING_SPECIAL_WORDS } from '../data/hebrewBank';
import { generateQuestionForTopic } from '../engine/diagnostic';
import { generateAiEnglishSpeakingWords } from '../engine/gemini';
import type { ChildProfile, Question, Subject } from '../types';
import { getQuestionFingerprint, pickNonRepeating } from '../utils/antiRepeat';
import { g, resolveGenderedHebrew } from '../utils/hebrew';
import {
  compareSpokenEnglish,
  isSpeechRecognitionSupported,
  listenEnglishSpeech,
  playSound,
  playTrackedAudioUrl,
  speakEnglish,
  speakHebrew,
  stopSpeaking,
} from '../utils/sound';
import { BidiMathText } from './BidiMathText';
import { LetterTracingPad } from './LetterTracingPad';
import { MathDiagram } from './MathDiagram';
import { StopSpeechButton } from './StopSpeechControl';

interface QuickGamesProps {
  child: ChildProfile;
  subject: Subject;
  initialTab?: 'writing' | 'match';
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  speechMicEnabled: boolean;
  geminiApiKey?: string;
  onRecordMultiplication: (factKey: string, isCorrect: boolean) => void;
  onRecordTracedLetter: (text: string) => void;
  onRewardCoins: (coins: number, badgeId?: string) => void;
  onBack: () => void;
  onSwitchChild: () => void;
}

export const QuickGames: React.FC<QuickGamesProps> = ({
  child,
  subject,
  initialTab,
  soundEnabled,
  englishAccent,
  speechMicEnabled,
  geminiApiKey,
  onRecordMultiplication,
  onRecordTracedLetter,
  onRewardCoins,
  onBack,
  onSwitchChild,
}) => {
  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  return (
    <div className="subpage-wrap">
      <header className="subpage-header">
        <div className="topbar-nav-group">
          <button
            type="button"
            className="btn btn-outline btn-sm btn-home-switch"
            onClick={() => {
              stopSpeaking();
              onSwitchChild();
            }}
          >
            <Home size={16} /> החלף ילד
          </button>
          <button
            type="button"
            className="btn btn-soft btn-sm"
            onClick={() => {
              stopSpeaking();
              onBack();
            }}
          >
            <ArrowRight size={16} /> חזרה למסך הבית
          </button>
        </div>
        <div className="subpage-title">
          <Sparkles size={22} />
          <h1>
            {subject === 'hebrew'
              ? 'לוּחַ כְּתִיבָה וּמִשְׂחֲקֵי קְרִיאָה שֶׁל תְּהִילָּה'
              : subject === 'math'
                ? g(child, 'אלוף לוח הכפל — אימון רגוע', 'אלופת לוח הכפל — אימון רגוע')
                : subject === 'geometry'
                  ? 'מעבדת גאומטריה מהירה 📐'
                  : 'כרטיסיות אנגלית וסטודיו דיבור'}
          </h1>
        </div>
        <span className="stat-chip coin-chip">🪙 {child.coins}</span>
      </header>

      <main className="subpage-main">
        {subject === 'hebrew' ? (
          <HebrewKinderGames
            child={child}
            initialTab={initialTab || 'writing'}
            soundEnabled={soundEnabled}
            onRecordTraced={onRecordTracedLetter}
            onReward={onRewardCoins}
          />
        ) : subject === 'math' ? (
          <MultiplicationGame
            child={child}
            soundEnabled={soundEnabled}
            onRecord={onRecordMultiplication}
            onReward={onRewardCoins}
          />
        ) : subject === 'geometry' ? (
          <GeometryLabGame
            child={child}
            soundEnabled={soundEnabled}
            onReward={onRewardCoins}
          />
        ) : (
          <EnglishMiniGames
            child={child}
            soundEnabled={soundEnabled}
            englishAccent={englishAccent}
            speechMicEnabled={speechMicEnabled}
            geminiApiKey={geminiApiKey}
            onReward={onRewardCoins}
          />
        )}
      </main>
    </div>
  );
};

function fisherYates<T>(items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* =========================================================================
   HEBREW KINDERGARTEN: LETTER & WORD TRACING STUDIO + PICTURE-WORD MATCH
   ========================================================================= */
const HebrewKinderGames: React.FC<{
  child: ChildProfile;
  initialTab: 'writing' | 'match';
  soundEnabled: boolean;
  onRecordTraced: (text: string) => void;
  onReward: (coins: number, badgeId?: string) => void;
}> = ({ child, initialTab, soundEnabled, onRecordTraced, onReward }) => {
  const [tab, setTab] = useState<'writing' | 'match'>(initialTab);
  const [writeMode, setWriteMode] = useState<'words' | 'letters'>('words');
  const [selectedWordIdx, setSelectedWordIdx] = useState(0);
  const [selectedLetterIdx, setSelectedLetterIdx] = useState(0);
  const [tracePraise, setTracePraise] = useState('');

  const traced = child.tracedLetters || [];
  const activeWord = TRACING_SPECIAL_WORDS[selectedWordIdx % TRACING_SPECIAL_WORDS.length];
  const activeLetter = HEBREW_LETTERS[selectedLetterIdx % HEBREW_LETTERS.length];

  // Picture-Word Match state (pure lazy state initialization, unique emojis per round, unbiased non-repeating selection)
  const makeHebrewRound = () => {
    const picked: typeof HEBREW_WORD_BANK = [];
    const usedEmojis = new Set<string>();
    const usedPlains = new Set<string>();
    while (picked.length < 5) {
      const candidates = HEBREW_WORD_BANK.filter(
        (item) => !usedPlains.has(item.plain) && !usedEmojis.has(item.emoji)
      );
      if (candidates.length === 0) break;
      const item = pickNonRepeating('quick:hebrew-match', candidates, (w) => w.plain);
      usedPlains.add(item.plain);
      usedEmojis.add(item.emoji);
      picked.push(item);
    }
    const pics = fisherYates(picked);
    return { words: picked, pics };
  };
  const [hebrewRound, setHebrewRound] = useState(makeHebrewRound);
  const roundWords = hebrewRound.words;
  const shuffledPics = hebrewRound.pics;
  const [pickedWord, setPickedWord] = useState<string | null>(null);
  const [matchedWords, setMatchedWords] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const wrongFlashTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (wrongFlashTimerRef.current !== null) {
        window.clearTimeout(wrongFlashTimerRef.current);
        wrongFlashTimerRef.current = null;
      }
      stopSpeaking();
    };
  }, []);

  const handleTraceSuccess = (text: string, spoken: string) => {
    playSound('celebrate', soundEnabled);
    onRecordTraced(text);
    const nextCount = traced.includes(text) ? traced.length : traced.length + 1;
    onReward(10, nextCount >= 5 ? 'badge-heb-writer' : undefined);
    setTracePraise(`🌟 כָּל הַכָּבוֹד ${child.name}! כָּתַבְתְּ מְעֻלֶּה אֶת "${text}" (+10 מטבעות!)`);
    if (soundEnabled) speakHebrew(`כל הכבוד ${child.name}! כתבת מעולה את ${spoken}!`);
  };

  const handlePickPic = (plain: string) => {
    if (!pickedWord || matchedWords.includes(plain)) return;
    if (pickedWord === plain) {
      playSound('correct', soundEnabled);
      const next = [...matchedWords, plain];
      setMatchedWords(next);
      setPickedWord(null);
      if (next.length === roundWords.length) {
        playSound('celebrate', soundEnabled);
        onReward(15);
        if (soundEnabled) speakHebrew(`איזו אלופה ${child.name}! התאמת את כל התמונות והמילים!`);
      }
    } else {
      playSound('gentle-try', soundEnabled);
      setWrongFlash(plain);
      if (wrongFlashTimerRef.current !== null) {
        window.clearTimeout(wrongFlashTimerRef.current);
      }
      wrongFlashTimerRef.current = window.setTimeout(() => {
        wrongFlashTimerRef.current = null;
        setWrongFlash(null);
      }, 480);
    }
  };

  return (
    <div className="games-stack">
      <div className="section-switch-bar">
        <button
          type="button"
          className={`seg-btn ${tab === 'writing' ? 'active' : ''}`}
          onClick={() => {
            stopSpeaking();
            setTab('writing');
          }}
        >
          ✏️ לוּחַ כְּתִיבָה וְאוֹתִיּוֹת
        </button>
        <button
          type="button"
          className={`seg-btn ${tab === 'match' ? 'active' : ''}`}
          onClick={() => {
            stopSpeaking();
            setTab('match');
          }}
        >
          🎵 מִשְׂחַק תְּמוּנוֹת וּמִלִּים
        </button>
      </div>

      {tab === 'writing' && (
        <section className="card-panel">
          <div className="match-header">
            <div className="table-filter-row" style={{ marginBottom: 0 }}>
              <button
                type="button"
                className={`filter-pill ${writeMode === 'words' ? 'active' : ''}`}
                onClick={() => {
                  setWriteMode('words');
                  setTracePraise('');
                }}
              >
                🌟 מִלִּים מְיֻחָדוֹת (תְּהִילָּה, אַבָּא, אִמָּא...)
              </button>
              <button
                type="button"
                className={`filter-pill ${writeMode === 'letters' ? 'active' : ''}`}
                onClick={() => {
                  setWriteMode('letters');
                  setTracePraise('');
                }}
              >
                🅰️ כָּל הָאוֹתִיּוֹת (א׳–ת׳)
              </button>
            </div>
            <span className="meta-chip">✏️ נכתבו: {traced.length}</span>
          </div>

          {writeMode === 'words' ? (
            <div className="kinder-picker-strip">
              {TRACING_SPECIAL_WORDS.map((w, idx) => {
                const isDone = traced.includes(w.text);
                return (
                  <button
                    key={w.text}
                    type="button"
                    className={`kinder-pick-pill ${selectedWordIdx === idx ? 'active' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => {
                      setSelectedWordIdx(idx);
                      setTracePraise('');
                      if (soundEnabled) speakHebrew(w.spoken);
                    }}
                  >
                    <span>{w.emoji}</span> <strong>{w.text}</strong> {isDone && <Check size={14} />}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="kinder-letters-strip">
              {HEBREW_LETTERS.map((l, idx) => {
                const isDone = traced.includes(l.letter);
                return (
                  <button
                    key={l.letter}
                    type="button"
                    className={`kinder-letter-btn ${selectedLetterIdx === idx ? 'active' : ''} ${isDone ? 'done' : ''}`}
                    onClick={() => {
                      setSelectedLetterIdx(idx);
                      setTracePraise('');
                      if (soundEnabled) speakHebrew(`${l.nameSpoken}, כמו ${l.wordPlain}`);
                    }}
                  >
                    {l.letter}
                  </button>
                );
              })}
            </div>
          )}

          <LetterTracingPad
            key={writeMode === 'words' ? activeWord.text : activeLetter.letter}
            text={writeMode === 'words' ? activeWord.text : activeLetter.letter}
            spokenText={
              writeMode === 'words'
                ? activeWord.spoken
                : `${activeLetter.nameSpoken}, כמו ${activeLetter.wordPlain}`
            }
            emoji={writeMode === 'words' ? activeWord.emoji : activeLetter.emoji}
            subtitle={
              writeMode === 'words'
                ? activeWord.label
                : `${activeLetter.name} — כְּמוֹ ${activeLetter.wordNikud}`
            }
            soundEnabled={soundEnabled}
            onComplete={() =>
              handleTraceSuccess(
                writeMode === 'words' ? activeWord.text : activeLetter.letter,
                writeMode === 'words' ? activeWord.spoken : activeLetter.nameSpoken
              )
            }
          />

          {tracePraise && (
            <div className="match-win-banner">
              <span>{tracePraise}</span>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setTracePraise('');
                  if (writeMode === 'words') setSelectedWordIdx((i) => (i + 1) % TRACING_SPECIAL_WORDS.length);
                  else setSelectedLetterIdx((i) => (i + 1) % HEBREW_LETTERS.length);
                }}
              >
                לַבָּא בַּתּוֹר ←
              </button>
            </div>
          )}
        </section>
      )}

      {tab === 'match' && (
        <section className="card-panel">
          <div
            className="kinder-gesture-guide"
            role="button"
            tabIndex={0}
            onClick={() => {
              if (soundEnabled) speakHebrew('לַחֲצִי עַל מִלָּה וְאַחַר כָּךְ לַחֲצִי עַל הַתְּמוּנָה שֶׁלָּהּ!');
            }}
          >
            <div className="gesture-steps-icons">
              <span>👆 🔊</span>
              <span className="gesture-arrow">←</span>
              <span>👆 🖼️</span>
              <span className="gesture-arrow">←</span>
              <span>⭐</span>
            </div>
            <small className="kinder-adult-caption">לחצי על מילה (היא מדברת!) ואז על התמונה המתאימה</small>
          </div>
          <div className="match-header">
            <div>
              <h2>לַחֲצִי עַל מִלָּה וְהַתְאִימִי לַתְּמוּנָה הַנְּכוֹנָה!</h2>
              <p className="muted-note">כְּשֶׁלּוֹחֲצִים עַל מִלָּה הִיא גַּם מַקְרִיאָה אֶת עַצְמָהּ בְּקוֹל 🔊</p>
            </div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => {
                setHebrewRound(makeHebrewRound());
                setMatchedWords([]);
                setPickedWord(null);
              }}
            >
              <RotateCcw size={15} /> מִלִּים חֲדָשׁוֹת
            </button>
          </div>

          <div className="match-columns">
            <div className="match-col">
              {roundWords.map((w) => {
                const isDone = matchedWords.includes(w.plain);
                const isPicked = pickedWord === w.plain;
                return (
                  <button
                    key={w.plain}
                    type="button"
                    disabled={isDone}
                    className={`match-card kinder-match-word ${isPicked ? 'picked' : ''} ${isDone ? 'matched' : ''}`}
                    onClick={() => {
                      setPickedWord(w.plain);
                      if (soundEnabled) speakHebrew(w.nikud);
                    }}
                  >
                    <Volume2 size={18} /> <span>{w.nikud}</span>
                  </button>
                );
              })}
            </div>

            <div className="match-col">
              {shuffledPics.map((w) => {
                const isDone = matchedWords.includes(w.plain);
                const isWrong = wrongFlash === w.plain;
                return (
                  <button
                    key={w.plain}
                    type="button"
                    disabled={isDone}
                    className={`match-card kinder-match-pic ${isDone ? 'matched' : ''} ${isWrong ? 'shake' : ''}`}
                    onClick={() => handlePickPic(w.plain)}
                  >
                    <span className="kinder-match-emoji">{w.emoji}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {matchedWords.length === roundWords.length && (
            <div className="match-win-banner">
              🏆 כָּל הַכָּבוֹד {child.name}! הִתְאַמְתְּ אֶת כָּל הַתְּמוּנוֹת (+15 מַטְבְּעוֹת!)
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setHebrewRound(makeHebrewRound());
                  setMatchedWords([]);
                  setPickedWord(null);
                }}
              >
                לְסִבּוּב חָדָשׁ ←
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};

/* =========================================================================
   MATH: MULTIPLICATION TABLE MASTER (Calm, Adaptive, Visual Grid!)
   ========================================================================= */
const MultiplicationGame: React.FC<{
  child: ChildProfile;
  soundEnabled: boolean;
  onRecord: (factKey: string, isCorrect: boolean) => void;
  onReward: (coins: number, badgeId?: string) => void;
}> = ({ child, soundEnabled, onRecord, onReward }) => {
  const [selectedTable, setSelectedTable] = useState<number | 'all'>('all');
  const [pair, setPair] = useState<[number, number]>(() => [3, 7]);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [hadMistake, setHadMistake] = useState(false);
  const [sessionStreak, setSessionStreak] = useState(0);
  const nextTimerRef = useRef<number | null>(null);

  const clearNextTimer = () => {
    if (nextTimerRef.current !== null) {
      window.clearTimeout(nextTimerRef.current);
      nextTimerRef.current = null;
    }
  };

  useEffect(() => () => clearNextTimer(), []);

  const pickNextPair = (table: number | 'all'): [number, number] => {
    const factors = [2, 3, 4, 5, 6, 7, 8, 9];
    const candidates: [number, number][] =
      table === 'all'
        ? factors.flatMap((a) => factors.map((b): [number, number] => [a, b]))
        : factors.map((b): [number, number] => [table, b]);
    return pickNonRepeating(`quick:mul:${table}`, candidates, ([a, b]) => `${a}x${b}`);
  };

  const resetForPair = (nextPair: [number, number]) => {
    clearNextTimer();
    setPair(nextPair);
    setAnswer('');
    setFeedback(null);
    setHadMistake(false);
  };

  const handleCheck = () => {
    if (!answer.trim() || feedback?.ok) return;
    const [a, b] = pair;
    const expected = a * b;
    const ok = Number(answer.trim()) === expected;
    const key = `${Math.min(a, b)}x${Math.max(a, b)}`;
    onRecord(key, ok);

    if (ok) {
      playSound('correct', soundEnabled);
      if (!hadMistake) {
        const nextStreak = sessionStreak + 1;
        setSessionStreak(nextStreak);
        if (nextStreak % 5 === 0) {
          playSound('coin', soundEnabled);
          onReward(12, nextStreak >= 20 ? 'badge-mul-master' : undefined);
        }
      }
      setFeedback({ ok: true, text: `מעולה! ${a} × ${b} = ${expected} 🌟` });
      clearNextTimer();
      const activeTable = selectedTable;
      nextTimerRef.current = window.setTimeout(() => {
        nextTimerRef.current = null;
        setPair(pickNextPair(activeTable));
        setAnswer('');
        setFeedback(null);
        setHadMistake(false);
      }, 950);
    } else {
      playSound('gentle-try', soundEnabled);
      setSessionStreak(0);
      setHadMistake(true);
      setFeedback({
        ok: false,
        text: `כמעט! ${a} × ${b} = ${expected} (חשבו על ${a} קבוצות של ${b}). נסו את הבא!`,
      });
    }
  };

  return (
    <div className="games-stack">
      <section className="card-panel mul-arena">
        <div className="table-filter-row">
          <button
            type="button"
            className={`filter-pill ${selectedTable === 'all' ? 'active' : ''}`}
            onClick={() => {
              setSelectedTable('all');
              resetForPair(pickNextPair('all'));
            }}
          >
            כל לוח הכפל (2–9)
          </button>
          {[2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              className={`filter-pill ${selectedTable === n ? 'active' : ''}`}
              onClick={() => {
                setSelectedTable(n);
                resetForPair(pickNextPair(n));
              }}
            >
              כפולות {n}
            </button>
          ))}
        </div>

        <div className="mul-question-box">
          <div className="mul-streak-tag">רצף נוכחי: {sessionStreak} ⭐ (כל 5 תשובות = +12 מטבעות!)</div>
          <div className="mul-big-expr" dir="ltr">
            {pair[0]} × {pair[1]} = ?
          </div>

          <div className="mul-input-row">
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              className="big-answer-input mul-input"
              placeholder="?"
              value={answer}
              onChange={(e) => setAnswer(e.target.value.replace(/[^0-9]/g, ''))}
              onKeyDown={(e) => e.key === 'Enter' && handleCheck()}
              autoFocus
            />
            <button
              type="button"
              className="btn btn-primary btn-lg"
              disabled={Boolean(feedback?.ok)}
              onClick={handleCheck}
            >
              בדוק
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => resetForPair(pickNextPair(selectedTable))}
              title="תרגיל אחר"
            >
              <RotateCcw size={18} />
            </button>
          </div>

          {feedback && <div className={`mul-feedback ${feedback.ok ? 'ok' : 'learn'}`}>{feedback.text}</div>}
        </div>
      </section>

      <section className="card-panel">
        <h3>🗺️ מפת השליטה שלך בלוח הכפל</h3>
        <p className="muted-note">תא ירוק = שליטה מלאה! לחצו על כל משבצת כדי לתרגל דווקא אותה.</p>
        <div className="mul-grid-wrap" dir="ltr">
          <table className="mul-grid">
            <thead>
              <tr>
                <th>×</th>
                {[2, 3, 4, 5, 6, 7, 8, 9].map((c) => (
                  <th key={c}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[2, 3, 4, 5, 6, 7, 8, 9].map((r) => (
                <tr key={r}>
                  <th>{r}</th>
                  {[2, 3, 4, 5, 6, 7, 8, 9].map((c) => {
                    const key = `${Math.min(r, c)}x${Math.max(r, c)}`;
                    const st = child.multiplicationStats[key];
                    const cls = !st ? 'unseen' : st.correct / st.attempts >= 0.8 ? 'mastered' : 'learning';
                    return (
                      <td key={c}>
                        <button
                          type="button"
                          className={`mul-cell ${cls}`}
                          onClick={() => resetForPair([r, c])}
                          title={`${r} × ${c}`}
                        >
                          {cls === 'mastered' ? r * c : `${r}×${c}`}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};

/* =========================================================================
   ENGLISH: WORD MATCH CARDS + EXPANDED 126+ NON-REPEATING SPEAKING STUDIO
   ========================================================================= */
const EnglishMiniGames: React.FC<{
  child: ChildProfile;
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  speechMicEnabled: boolean;
  geminiApiKey?: string;
  onReward: (coins: number, badgeId?: string) => void;
}> = ({ child, soundEnabled, englishAccent, speechMicEnabled, geminiApiKey, onReward }) => {
  const [tab, setTab] = useState<'match' | 'speak'>('match');

  const pool = useMemo(() => {
    const filtered = ENGLISH_VOCAB_LIST.filter((w) => w.grade <= child.grade + 1);
    return filtered.length >= 6 ? filtered : ENGLISH_VOCAB_LIST;
  }, [child.grade]);

  const makeEnglishRound = (source: typeof ENGLISH_VOCAB_LIST) => {
    const words: typeof ENGLISH_VOCAB_LIST = [];
    const seenEn = new Set<string>();
    const seenHe = new Set<string>();
    while (words.length < 6) {
      const candidates = source.filter(
        (w) => !seenEn.has(w.en.trim().toLowerCase()) && !seenHe.has(w.he.trim())
      );
      if (candidates.length === 0) break;
      const picked = pickNonRepeating(
        `quick:eng-match:${child.grade}`,
        candidates,
        (w) => w.en.trim().toLowerCase()
      );
      seenEn.add(picked.en.trim().toLowerCase());
      seenHe.add(picked.he.trim());
      words.push(picked);
    }
    const he = fisherYates(words);
    return { words, he };
  };
  const [engRound, setEngRound] = useState(() => makeEnglishRound(pool));
  const roundWords = engRound.words;
  const shuffledHe = engRound.he;

  const [pickedEn, setPickedEn] = useState<string | null>(null);
  const [matchedEn, setMatchedEn] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);

  // Expanded 126+ non-repeating Speaking Studio state!
  const [speakCategory, setSpeakCategory] = useState<SpeakingCategoryId>('all');
  const [extraAiWords, setExtraAiWords] = useState<SpeakingPracticeItem[]>([]);
  const [speakDeck, setSpeakDeck] = useState<SpeakingPracticeItem[]>(() =>
    buildShuffledSpeakingDeck('all', child.grade)
  );
  const [speakIdx, setSpeakIdx] = useState(0);
  const [aiWordsBusy, setAiWordsBusy] = useState(false);
  const [aiWordsMsg, setAiWordsMsg] = useState('');

  const [listening, setListening] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micStatus, setMicStatus] = useState('');
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [speakFeedback, setSpeakFeedback] = useState('');
  const stopRef = useRef<((abort?: boolean) => void) | null>(null);
  const aiAbortRef = useRef<AbortController | null>(null);
  const recordedUrlRef = useRef<string | null>(null);
  const speakSessionRef = useRef(0);

  const replaceRecordedUrl = (nextUrl: string | null) => {
    const prev = recordedUrlRef.current;
    if (prev && prev !== nextUrl && prev.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(prev);
      } catch {
        // ignore
      }
    }
    recordedUrlRef.current = nextUrl;
    setRecordedUrl(nextUrl);
  };

  const abortMicAndAudio = () => {
    speakSessionRef.current += 1;
    stopRef.current?.(true);
    stopRef.current = null;
    stopSpeaking();
    setListening(false);
    setMicLevel(0);
    setMicStatus('');
  };

  const wrongFlashTimerRef = useRef<number | null>(null);

  // Clean up mic, AI request, timers, audio & blob URLs on unmount!
  useEffect(() => {
    return () => {
      if (wrongFlashTimerRef.current !== null) {
        window.clearTimeout(wrongFlashTimerRef.current);
        wrongFlashTimerRef.current = null;
      }
      speakSessionRef.current += 1;
      stopRef.current?.(true);
      stopRef.current = null;
      aiAbortRef.current?.abort();
      aiAbortRef.current = null;
      stopSpeaking();
      const prev = recordedUrlRef.current;
      if (prev && prev.startsWith('blob:')) {
        try {
          URL.revokeObjectURL(prev);
        } catch {
          // ignore
        }
      }
    };
  }, []);

  const switchSpeakingCategory = (cat: SpeakingCategoryId) => {
    abortMicAndAudio();
    aiAbortRef.current?.abort();
    aiAbortRef.current = null;
    setAiWordsBusy(false);
    setSpeakCategory(cat);
    setSpeakDeck(buildShuffledSpeakingDeck(cat, child.grade, extraAiWords));
    setSpeakIdx(0);
    setSpeakFeedback('');
    replaceRecordedUrl(null);
    setAiWordsMsg('');
  };

  const handleNextSpeakingWord = () => {
    abortMicAndAudio();
    setSpeakFeedback('');
    replaceRecordedUrl(null);
    if (speakIdx + 1 >= speakDeck.length) {
      // Finished the ENTIRE category without a single repeat -> reshuffle fresh cycle!
      setSpeakDeck(buildShuffledSpeakingDeck(speakCategory, child.grade, extraAiWords));
      setSpeakIdx(0);
    } else {
      setSpeakIdx((i) => i + 1);
    }
  };

  const handleGenerateAiWords = async () => {
    const key = geminiApiKey?.trim() || '';
    if (!key || aiWordsBusy) return;
    aiAbortRef.current?.abort();
    const ctrl = new AbortController();
    aiAbortRef.current = ctrl;
    setAiWordsBusy(true);
    setAiWordsMsg('');
    try {
      const catInfo = SPEAKING_CATEGORIES.find((c) => c.id === speakCategory);
      const fresh = await generateAiEnglishSpeakingWords({
        apiKey: key,
        grade: child.grade,
        categoryLabel: catInfo?.label || 'מילים ושיחה יום-יומית',
        existingWords: speakDeck.map((w) => w.en),
        count: 8,
        signal: ctrl.signal,
      });
      if (ctrl.signal.aborted) return;
      if (fresh.length === 0) {
        setAiWordsMsg('לא התקבלו מילים חדשות הפעם — נסו שוב בעוד רגע.');
      } else {
        const mapped: SpeakingPracticeItem[] = fresh.map((f) => ({
          en: f.en,
          he: f.he,
          sentence: f.en.includes(' ') ? f.en : `I can say "${f.en}" clearly in English!`,
          category: 'ai-fresh',
          minGrade: f.minGrade,
          phoneticHintHe: f.phoneticHintHe,
        }));
        setExtraAiWords((prev) => [...mapped, ...prev]);
        setSpeakDeck((prev) => [...mapped, ...prev]);
        setSpeakIdx(0);
        setSpeakFeedback('');
        replaceRecordedUrl(null);
        setAiWordsMsg(`✨ נוספו ${mapped.length} מילים ומשפטים חדשים במיוחד לרמה שלך!`);
        playSound('celebrate', soundEnabled);
      }
    } catch (err) {
      if (ctrl.signal.aborted || (err instanceof DOMException && err.name === 'AbortError')) return;
      setAiWordsMsg(err instanceof Error ? err.message : 'שגיאה ביצירת מילים עם AI.');
    } finally {
      if (aiAbortRef.current === ctrl) {
        aiAbortRef.current = null;
        setAiWordsBusy(false);
      }
    }
  };

  const currentSpeak = speakDeck[speakIdx] || speakDeck[0];

  const handlePickHe = (enOfHe: string) => {
    if (!pickedEn || matchedEn.includes(enOfHe)) return;
    if (pickedEn === enOfHe) {
      playSound('correct', soundEnabled);
      const nextMatched = [...matchedEn, pickedEn];
      setMatchedEn(nextMatched);
      setPickedEn(null);
      if (nextMatched.length === roundWords.length) {
        playSound('celebrate', soundEnabled);
        onReward(15);
      }
    } else {
      playSound('gentle-try', soundEnabled);
      setWrongFlash(enOfHe);
      if (wrongFlashTimerRef.current !== null) {
        window.clearTimeout(wrongFlashTimerRef.current);
      }
      wrongFlashTimerRef.current = window.setTimeout(() => {
        wrongFlashTimerRef.current = null;
        setWrongFlash(null);
      }, 500);
    }
  };

  const handleStartSpeak = () => {
    if (!currentSpeak) return;
    if (listening) {
      stopRef.current?.(false);
      return;
    }
    const sessionToken = ++speakSessionRef.current;
    const expectedEn = currentSpeak.en;
    stopSpeaking();
    setSpeakFeedback('');
    setMicStatus('');
    replaceRecordedUrl(null);
    setListening(true);
    stopRef.current = listenEnglishSpeech(
      {
        accent: englishAccent,
        expectedText: expectedEn,
        onLevel: (lvl) => {
          if (speakSessionRef.current === sessionToken) setMicLevel(lvl);
        },
        onPartial: (txt) => {
          if (speakSessionRef.current === sessionToken) setMicStatus(`🎙️ שומע: "${txt}"...`);
        },
        onStatus: (msg) => {
          if (speakSessionRef.current === sessionToken) setMicStatus(msg);
        },
        onRecordedAudioUrl: (url) => {
          if (speakSessionRef.current === sessionToken) {
            replaceRecordedUrl(url);
          } else if (url.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(url);
            } catch {
              // ignore
            }
          }
        },
      },
      (res) => {
        if (speakSessionRef.current !== sessionToken) {
          if (res.recordedAudioUrl?.startsWith('blob:')) {
            try {
              URL.revokeObjectURL(res.recordedAudioUrl);
            } catch {
              // ignore
            }
          }
          return;
        }
        const cmp = compareSpokenEnglish(res.alternatives || res.transcript, expectedEn);
        if (res.recordedAudioUrl) replaceRecordedUrl(res.recordedAudioUrl);
        if (cmp.match) {
          playSound('correct', soundEnabled);
          setSpeakFeedback(
            g(
              child,
              `🌟 אלוף ${child.name}! שמעתי "${cmp.bestSpoken}" — הגייה ברורה ומצוינת! (+8 🪙)`,
              `🌟 אלופה ${child.name}! שמעתי "${cmp.bestSpoken}" — הגייה ברורה ומצוינת! (+8 🪙)`
            )
          );
          onReward(8, 'badge-speaker');
        } else {
          playSound('gentle-try', soundEnabled);
          setSpeakFeedback(
            g(
              child,
              `שמעתי "${res.transcript}" — הקשב שוב ל-"${expectedEn}" ונסה לומר לאט וברור!`,
              `שמעתי "${res.transcript}" — הקשיבי שוב ל-"${expectedEn}" ונסי לומר לאט וברור!`
            )
          );
        }
      },
      (err) => {
        if (speakSessionRef.current === sessionToken) setSpeakFeedback(err);
      },
      () => {
        if (speakSessionRef.current === sessionToken) {
          setListening(false);
          setMicLevel(0);
          setMicStatus('');
        }
      }
    );
  };

  return (
    <div className="games-stack">
      <div className="section-switch-bar">
        <button
          type="button"
          className={`seg-btn ${tab === 'match' ? 'active' : ''}`}
          onClick={() => {
            abortMicAndAudio();
            setTab('match');
          }}
        >
          🃏 משחק התאמת מילים
        </button>
        <button
          type="button"
          className={`seg-btn ${tab === 'speak' ? 'active' : ''}`}
          onClick={() => {
            abortMicAndAudio();
            setTab('speak');
          }}
        >
          🎙️ סטודיו דיבור והגייה (126+ מילים!)
        </button>
      </div>

      {tab === 'match' && (
        <section className="card-panel">
          <div className="match-header">
            <div>
              <h2>{g(child, 'התאם כל מילה באנגלית לפירוש שלה בעברית', 'התאימי כל מילה באנגלית לפירוש שלה בעברית')}</h2>
              <p className="muted-note">
                {g(
                  child,
                  'לחץ על מילה באנגלית (היא גם תישמע בקול!) ואז על הפירוש המתאים.',
                  'לחצי על מילה באנגלית (היא גם תישמע בקול!) ואז על הפירוש המתאים.'
                )}
              </p>
            </div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => {
                setEngRound(makeEnglishRound(pool));
                setMatchedEn([]);
                setPickedEn(null);
              }}
            >
              <RotateCcw size={15} /> מילים חדשות
            </button>
          </div>

          <div className="match-columns">
            <div className="match-col" dir="ltr">
              {roundWords.map((w) => {
                const isDone = matchedEn.includes(w.en);
                const isPicked = pickedEn === w.en;
                return (
                  <button
                    key={w.en}
                    type="button"
                    disabled={isDone}
                    className={`match-card ${isPicked ? 'picked' : ''} ${isDone ? 'matched' : ''}`}
                    onClick={() => {
                      setPickedEn(w.en);
                      if (soundEnabled) speakEnglish(w.en, englishAccent, false);
                    }}
                  >
                    <Volume2 size={15} /> <span>{w.en}</span>
                  </button>
                );
              })}
            </div>

            <div className="match-col">
              {shuffledHe.map((w) => {
                const isDone = matchedEn.includes(w.en);
                const isWrong = wrongFlash === w.en;
                return (
                  <button
                    key={w.en}
                    type="button"
                    disabled={isDone}
                    className={`match-card ${isDone ? 'matched' : ''} ${isWrong ? 'shake' : ''}`}
                    onClick={() => handlePickHe(w.en)}
                  >
                    {w.he}
                  </button>
                );
              })}
            </div>
          </div>

          {matchedEn.length === roundWords.length && (
            <div className="match-win-banner">
              🏆 {`כל הכבוד ${child.name}! התאמת את כל ${roundWords.length} המילים (+15 מטבעות!)`}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setEngRound(makeEnglishRound(pool));
                  setMatchedEn([]);
                  setPickedEn(null);
                }}
              >
                לסיבוב הבא ←
              </button>
            </div>
          )}
        </section>
      )}

      {tab === 'speak' && currentSpeak && (
        <section className="card-panel speak-studio-card">
          {/* Category Picker + Non-Repeating Progress Strip */}
          <div className="speak-category-bar">
            {SPEAKING_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`filter-pill ${speakCategory === cat.id ? 'active' : ''}`}
                onClick={() => switchSpeakingCategory(cat.id)}
              >
                {cat.emoji} {cat.label}
              </button>
            ))}
          </div>

          <div className="speak-deck-meta">
            <span className="stat-chip">
              🎯 כרטיס <strong>{speakIdx + 1}</strong> מתוך <strong>{speakDeck.length}</strong> (ללא חזרות!)
            </span>
            {currentSpeak.category === 'ai-fresh' && <span className="done-chip">✨ נוצר במיוחד ע״י AI</span>}
            {geminiApiKey?.trim() && (
              <button
                type="button"
                className="btn btn-soft btn-xs"
                disabled={aiWordsBusy}
                onClick={() => void handleGenerateAiWords()}
              >
                <Sparkles size={14} /> {aiWordsBusy ? 'יוצר מילים חדשות...' : '✨ הוסף עוד מילים חדשות עם AI'}
              </button>
            )}
          </div>

          {aiWordsMsg && <div className="info-banner" style={{ marginBottom: 8 }}>{aiWordsMsg}</div>}

          <div className="speak-word-en" dir="ltr">
            {currentSpeak.en}
          </div>
          <div className="speak-word-he">{resolveGenderedHebrew(currentSpeak.he, child)}</div>
          {currentSpeak.phoneticHintHe && (
            <div className="speak-phonetic-chip">💡 טיפ הגייה: {currentSpeak.phoneticHintHe}</div>
          )}
          {currentSpeak.sentence !== currentSpeak.en && (
            <p className="speak-sentence" dir="ltr">
              &ldquo;{currentSpeak.sentence}&rdquo;
            </p>
          )}

          <div className="audio-controls-bar">
            <button
              type="button"
              className="btn btn-soft"
              disabled={!soundEnabled}
              onClick={() => {
                if (soundEnabled) speakEnglish(currentSpeak.en, englishAccent, false);
              }}
            >
              <Volume2 size={18} /> השמע
            </button>
            <button
              type="button"
              className="btn btn-soft"
              disabled={!soundEnabled}
              onClick={() => {
                if (soundEnabled) speakEnglish(currentSpeak.en, englishAccent, true);
              }}
            >
              🐢 לאט
            </button>
            {currentSpeak.sentence !== currentSpeak.en && (
              <button
                type="button"
                className="btn btn-soft"
                disabled={!soundEnabled}
                onClick={() => {
                  if (soundEnabled) speakEnglish(currentSpeak.sentence, englishAccent, false);
                }}
              >
                <Volume2 size={18} /> השמע במשפט
              </button>
            )}
            <StopSpeechButton size="md" label="עצור הקראה" />
          </div>

          <div className="speak-mic-area">
            {speechMicEnabled && isSpeechRecognitionSupported() ? (
              <>
                <button
                  type="button"
                  className={`btn btn-lg ${listening ? 'btn-accent' : 'btn-primary'}`}
                  onClick={handleStartSpeak}
                >
                  {listening ? <MicOff size={20} /> : <Mic size={20} />}
                  {listening
                    ? g(child, 'מקשיב לך... (לחץ לסיום מיד)', 'מקשיב לך... (לחצי לסיום מיד)')
                    : g(child, `אמור "${currentSpeak.en}" למיקרופון`, `אמרי "${currentSpeak.en}" למיקרופון`)}
                </button>
                {listening && (
                  <div className="mic-vu-wrap" aria-label="מד עוצמת קול המיקרופון">
                    <div className="mic-vu-bars">
                      {[0.25, 0.5, 0.85, 1, 0.75, 0.45, 0.25].map((w, idx) => (
                        <span
                          key={idx}
                          className="mic-vu-bar"
                          style={{ height: `${Math.max(8, Math.round(micLevel * w * 38) + 6)}px` }}
                        />
                      ))}
                    </div>
                  </div>
                )}
                {micStatus && <div className="mic-status-note">{micStatus}</div>}
                {recordedUrl && !listening && (
                  <button
                    type="button"
                    className="btn btn-soft btn-sm"
                    disabled={!soundEnabled}
                    onClick={() => {
                      if (soundEnabled) playTrackedAudioUrl(recordedUrl);
                    }}
                  >
                    <Volume2 size={16} /> {g(child, 'שמע את ההקלטה שלי', 'שמעי את ההקלטה שלי')}
                  </button>
                )}
              </>
            ) : (
              <p className="muted-note">
                {g(child, 'האזן וחזור בקול רם 3 פעמים!', 'האזיני וחזרי בקול רם 3 פעמים!')}
              </p>
            )}
          </div>

          {speakFeedback && <div className="info-banner">{speakFeedback}</div>}

          <div className="speak-nav-row">
            <button type="button" className="btn btn-primary" onClick={handleNextSpeakingWord}>
              למילה הבאה ←
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => switchSpeakingCategory(speakCategory)}
            >
              <RotateCcw size={15} /> ערבב מחדש
            </button>
          </div>
        </section>
      )}
    </div>
  );
};

/* =========================================================================
   GEOMETRY LAB QUICK GAME: RAPID-FIRE ANGLES, POLYGONS, AREAS & VOLUMES
   ========================================================================= */
const GeometryLabGame: React.FC<{
  child: ChildProfile;
  soundEnabled: boolean;
  onReward: (coins: number, badgeId?: string) => void;
}> = ({ child, soundEnabled, onReward }) => {
  const topicPool = useMemo(() => {
    if (child.grade <= 4) {
      return ['geo-shapes-3', 'geo-angles-4', 'geo-rect-area-4'];
    }
    if (child.grade === 5) {
      return ['geo-angles-4', 'geo-rect-area-4', 'geo-triangles-5', 'geo-quads-5', 'geo-units-5'];
    }
    if (child.grade >= 7) {
      return [
        'geo-triangles-5',
        'geo-quads-5',
        'geo-units-5',
        'geo-circle-6',
        'geo-solids-6',
        'geo-angles-parallel-7',
      ];
    }
    return ['geo-triangles-5', 'geo-quads-5', 'geo-units-5', 'geo-circle-6', 'geo-solids-6'];
  }, [child.grade]);

  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const seenRef = useRef<Set<string>>(new Set());

  const makeQuestion = (topicFilter: string, seen?: Set<string>): Question => {
    const tid =
      topicFilter === 'all'
        ? pickNonRepeating(`quick:geo-topic:${child.grade}`, topicPool, (t) => t)
        : topicFilter;
    return generateQuestionForTopic(tid, child.grade, undefined, seen);
  };

  const [question, setQuestion] = useState<Question>(() => makeQuestion('all'));
  const [typed, setTyped] = useState('');
  const [streak, setStreak] = useState(0);
  const [solved, setSolved] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    seenRef.current.add(getQuestionFingerprint(question));
  }, [question]);

  const loadNext = (filterOverride?: string) => {
    const f = filterOverride ?? selectedTopic;
    const nextQ = makeQuestion(f, seenRef.current);
    seenRef.current.add(getQuestionFingerprint(nextQ));
    setQuestion(nextQ);
    setTyped('');
    setFeedback(null);
  };

  const submitAnswer = (raw: string) => {
    if (feedback) return;
    const norm = (s: string) => s.trim().toLowerCase().replace(/,/g, '');
    const valid = [question.correctAnswer, ...(question.acceptedAnswers || [])].map(norm);
    const numU = Number(norm(raw));
    const numC = Number(norm(question.correctAnswer));
    const isOk =
      valid.includes(norm(raw)) ||
      (norm(raw) !== '' && !Number.isNaN(numU) && !Number.isNaN(numC) && Math.abs(numU - numC) < 1e-6);

    if (isOk) {
      playSound('correct', soundEnabled);
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setSolved((s) => s + 1);
      if (nextStreak % 3 === 0) {
        onReward(15);
        setFeedback({
          ok: true,
          msg: `🏆 רצף של ${nextStreak} בגאומטריה! זכית ב-+15 🪙 מטבעות בונוס!`,
        });
      } else {
        setFeedback({
          ok: true,
          msg: g(child, 'בול פגיעה! תשובה מדויקת! ⭐', 'בול פגיעה! תשובה מדויקת! ⭐'),
        });
      }
    } else {
      playSound('gentle-try', soundEnabled);
      setStreak(0);
      setFeedback({
        ok: false,
        msg: `כמעט! התשובה הנכונה היא ${question.correctAnswer}. ${question.explanationSteps[0] || ''}`,
      });
    }
  };

  const TOPIC_LABELS: Record<string, string> = {
    all: '🎲 מיקס כל הגאומטריה',
    'geo-shapes-3': '🔷 מצולעים וסימטריה',
    'geo-angles-4': '📐 זוויות',
    'geo-rect-area-4': '📏 מלבן וריבוע',
    'geo-triangles-5': '🔺 משולשים',
    'geo-quads-5': '🔶 מרובעים',
    'geo-units-5': '⚖️ יחידות מידה',
    'geo-circle-6': '⭕ מעגל ועיגול',
    'geo-solids-6': '📦 נפח תיבה וקובייה',
    'geo-angles-parallel-7': '📐 זוויות קודקודיות וצמודות',
  };

  return (
    <div className="games-stack">
      <section className="card-panel">
        <div className="section-intro-row">
          <div>
            <h2>📐 מעבדת הגאומטריה המהירה</h2>
            <p className="muted-note">כל 3 תשובות נכונות ברצף מעניקות 15 מטבעות בונוס!</p>
          </div>
          <div className="chip-row">
            <span className="stat-chip">🔥 רצף: <strong>{streak}</strong></span>
            <span className="stat-chip">✅ נפתרו: <strong>{solved}</strong></span>
          </div>
        </div>

        <div className="chip-row" style={{ marginTop: 12 }}>
          {['all', ...topicPool].map((tid) => (
            <button
              key={tid}
              type="button"
              className={`filter-pill ${selectedTopic === tid ? 'active' : ''}`}
              onClick={() => {
                setSelectedTopic(tid);
                loadNext(tid);
              }}
            >
              {TOPIC_LABELS[tid] || tid}
            </button>
          ))}
        </div>
      </section>

      <section className="card-panel">
        <h3 style={{ marginTop: 0 }}>
          <BidiMathText text={resolveGenderedHebrew(question.promptHe, child)} separateEquations={false} />
        </h3>
        {question.stimulus && (
          <div className="question-stimulus" dir={question.stimulusDir || 'ltr'}>
            {question.stimulusDir === 'rtl' ? (
              <BidiMathText text={resolveGenderedHebrew(question.stimulus, child)} />
            ) : (
              question.stimulus
            )}
          </div>
        )}
        {question.diagram && <MathDiagram diagram={question.diagram} />}

        {!feedback ? (
          question.options && question.options.length > 0 ? (
            <div className="options-grid" style={{ marginTop: 14 }}>
              {question.options.map((opt, idx) => (
                <button
                  key={`${opt}-${idx}`}
                  type="button"
                  className="option-btn"
                  onClick={() => submitAnswer(opt)}
                >
                  <span className="opt-letter">{['א', 'ב', 'ג', 'ד'][idx] || idx + 1}</span>
                  <span className="opt-text" dir="auto">
                    <BidiMathText text={opt} separateEquations={false} />
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="typed-answer-box" style={{ marginTop: 14 }}>
              <input
                type="text"
                inputMode="decimal"
                dir="ltr"
                className="big-answer-input"
                placeholder="הקלידו את התשובה..."
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && typed.trim() && submitAnswer(typed)}
              />
              <button
                type="button"
                className="btn btn-primary"
                disabled={!typed.trim()}
                onClick={() => submitAnswer(typed)}
              >
                <Check size={17} /> {g(child, 'בדוק תשובה', 'בדקי תשובה')}
              </button>
            </div>
          )
        ) : (
          <div className={`feedback-panel ${feedback.ok ? 'is-ok' : 'is-learn'}`} style={{ marginTop: 14 }}>
            <p style={{ margin: '0 0 10px', fontWeight: 700 }}>
              <BidiMathText text={feedback.msg} />
            </p>
            <button type="button" className="btn btn-primary" onClick={() => loadNext()}>
              לשאלת הגאומטריה הבאה ←
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
