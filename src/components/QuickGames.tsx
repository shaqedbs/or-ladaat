import React, { useMemo, useRef, useState } from 'react';
import { ArrowRight, Mic, MicOff, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import { ENGLISH_VOCAB_LIST } from '../data/englishBank';
import type { ChildProfile, Subject } from '../types';
import { g } from '../utils/hebrew';
import {
  compareSpokenEnglish,
  isSpeechRecognitionSupported,
  listenEnglishSpeech,
  playSound,
  speakEnglish,
} from '../utils/sound';

interface QuickGamesProps {
  child: ChildProfile;
  subject: Subject;
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  speechMicEnabled: boolean;
  onRecordMultiplication: (factKey: string, isCorrect: boolean) => void;
  onRewardCoins: (coins: number, badgeId?: string) => void;
  onBack: () => void;
}

export const QuickGames: React.FC<QuickGamesProps> = ({
  child,
  subject,
  soundEnabled,
  englishAccent,
  speechMicEnabled,
  onRecordMultiplication,
  onRewardCoins,
  onBack,
}) => {
  return (
    <div className="subpage-wrap">
      <header className="subpage-header">
        <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
          <ArrowRight size={16} /> חזרה למסך הבית
        </button>
        <div className="subpage-title">
          <Sparkles size={22} />
          <h1>{subject === 'math' ? 'אלוף/ת לוח הכפל — אימון רגוע' : 'כרטיסיות אנגלית וסטודיו דיבור'}</h1>
        </div>
        <span className="stat-chip coin-chip">🪙 {child.coins}</span>
      </header>

      <main className="subpage-main">
        {subject === 'math' ? (
          <MultiplicationGame
            child={child}
            soundEnabled={soundEnabled}
            onRecord={onRecordMultiplication}
            onReward={onRewardCoins}
          />
        ) : (
          <EnglishMiniGames
            child={child}
            soundEnabled={soundEnabled}
            englishAccent={englishAccent}
            speechMicEnabled={speechMicEnabled}
            onReward={onRewardCoins}
          />
        )}
      </main>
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
  const [sessionStreak, setSessionStreak] = useState(0);

  const pickNextPair = (table: number | 'all'): [number, number] => {
    const a = table === 'all' ? Math.floor(Math.random() * 8) + 2 : table;
    const b = Math.floor(Math.random() * 9) + 2;
    return [a, b];
  };

  const handleCheck = () => {
    if (!answer.trim()) return;
    const [a, b] = pair;
    const expected = a * b;
    const ok = Number(answer.trim()) === expected;
    const key = `${Math.min(a, b)}x${Math.max(a, b)}`;
    onRecord(key, ok);

    if (ok) {
      playSound('correct', soundEnabled);
      const nextStreak = sessionStreak + 1;
      setSessionStreak(nextStreak);
      setFeedback({ ok: true, text: `מעולה! ${a} × ${b} = ${expected} 🌟` });
      if (nextStreak % 5 === 0) {
        playSound('coin', soundEnabled);
        onReward(12, nextStreak >= 20 ? 'badge-mul-master' : undefined);
      }
      setTimeout(() => {
        setPair(pickNextPair(selectedTable));
        setAnswer('');
        setFeedback(null);
      }, 950);
    } else {
      playSound('gentle-try', soundEnabled);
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
              setPair(pickNextPair('all'));
              setAnswer('');
              setFeedback(null);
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
                setPair(pickNextPair(n));
                setAnswer('');
                setFeedback(null);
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
            <button type="button" className="btn btn-primary btn-lg" onClick={handleCheck}>
              בדוק
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => {
                setPair(pickNextPair(selectedTable));
                setAnswer('');
                setFeedback(null);
              }}
              title="תרגיל אחר"
            >
              <RotateCcw size={18} />
            </button>
          </div>

          {feedback && (
            <div className={`mul-feedback ${feedback.ok ? 'ok' : 'learn'}`}>
              {feedback.text}
            </div>
          )}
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
                    const cls = !st
                      ? 'unseen'
                      : st.correct / st.attempts >= 0.8
                        ? 'mastered'
                        : 'learning';
                    return (
                      <td key={c}>
                        <button
                          type="button"
                          className={`mul-cell ${cls}`}
                          onClick={() => {
                            setPair([r, c]);
                            setAnswer('');
                            setFeedback(null);
                          }}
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
   ENGLISH: WORD MATCH CARDS + SPEAKING STUDIO
   ========================================================================= */
const EnglishMiniGames: React.FC<{
  child: ChildProfile;
  soundEnabled: boolean;
  englishAccent: 'en-US' | 'en-GB';
  speechMicEnabled: boolean;
  onReward: (coins: number, badgeId?: string) => void;
}> = ({ child, soundEnabled, englishAccent, speechMicEnabled, onReward }) => {
  const [tab, setTab] = useState<'match' | 'speak'>('match');

  // Word Match State
  const pool = useMemo(() => {
    const filtered = ENGLISH_VOCAB_LIST.filter((w) => w.grade <= child.grade + 1);
    return filtered.length >= 6 ? filtered : ENGLISH_VOCAB_LIST;
  }, [child.grade]);

  const [roundSeed, setRoundSeed] = useState(0);
  const roundWords = useMemo(() => {
    const copy = [...pool].sort(() => Math.random() - 0.5);
    return copy.slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool, roundSeed]);

  const shuffledHe = useMemo(
    () => [...roundWords].sort(() => Math.random() - 0.5),
    [roundWords]
  );

  const [pickedEn, setPickedEn] = useState<string | null>(null);
  const [matchedEn, setMatchedEn] = useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);

  // Speaking Studio State
  const [speakIdx, setSpeakIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [speakFeedback, setSpeakFeedback] = useState('');
  const stopRef = useRef<(() => void) | null>(null);

  const speakList = useMemo(
    () => pool.slice(0, 14),
    [pool]
  );
  const currentSpeak = speakList[speakIdx % speakList.length];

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
      setTimeout(() => setWrongFlash(null), 500);
    }
  };

  const handleStartSpeak = () => {
    if (listening) {
      stopRef.current?.();
      setListening(false);
      return;
    }
    setSpeakFeedback('');
    setListening(true);
    stopRef.current = listenEnglishSpeech(
      englishAccent,
      (res) => {
        const cmp = compareSpokenEnglish(res.transcript, currentSpeak.en);
        if (cmp.match) {
          playSound('correct', soundEnabled);
          setSpeakFeedback(`🌟 נהדר! שמעתי "${res.transcript}" — הגייה ברורה ומצוינת!`);
          onReward(8, 'badge-speaker');
        } else {
          playSound('gentle-try', soundEnabled);
          setSpeakFeedback(`שמעתי "${res.transcript}" — נסו להקשיב שוב למילה "${currentSpeak.en}" ולהגיד לאט!`);
        }
      },
      (err) => setSpeakFeedback(err),
      () => setListening(false)
    );
  };

  return (
    <div className="games-stack">
      <div className="section-switch-bar">
        <button
          type="button"
          className={`seg-btn ${tab === 'match' ? 'active' : ''}`}
          onClick={() => setTab('match')}
        >
          🃏 משחק התאמת מילים
        </button>
        <button
          type="button"
          className={`seg-btn ${tab === 'speak' ? 'active' : ''}`}
          onClick={() => setTab('speak')}
        >
          🎙️ סטודיו דיבור והגייה
        </button>
      </div>

      {tab === 'match' && (
        <section className="card-panel">
          <div className="match-header">
            <div>
              <h2>התאימו כל מילה באנגלית לפירוש שלה בעברית</h2>
              <p className="muted-note">לחצו על מילה באנגלית (היא גם תישמע בקול!) ואז על הפירוש המתאים.</p>
            </div>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => {
                setRoundSeed((s) => s + 1);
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
                      speakEnglish(w.en, englishAccent, false);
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
              🏆 {g(child, `כל הכבוד ${child.name}! התאמת את כל 6 המילים (+15 מטבעות!)`, `כל הכבוד ${child.name}! התאמת את כל 6 המילים (+15 מטבעות!)`)}
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  setRoundSeed((s) => s + 1);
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
          <div className="speak-word-en" dir="ltr">
            {currentSpeak.en}
          </div>
          <div className="speak-word-he">{currentSpeak.he}</div>
          <p className="speak-sentence" dir="ltr">
            &ldquo;{currentSpeak.sentence}&rdquo;
          </p>

          <div className="audio-controls-bar">
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => speakEnglish(currentSpeak.en, englishAccent, false)}
            >
              <Volume2 size={18} /> השמע מילה
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => speakEnglish(currentSpeak.en, englishAccent, true)}
            >
              🐢 לאט
            </button>
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => speakEnglish(currentSpeak.sentence, englishAccent, false)}
            >
              <Volume2 size={18} /> השמע משפט
            </button>
          </div>

          <div className="speak-mic-area">
            {speechMicEnabled && isSpeechRecognitionSupported() ? (
              <button
                type="button"
                className={`btn btn-lg ${listening ? 'btn-accent' : 'btn-primary'}`}
                onClick={handleStartSpeak}
              >
                {listening ? <MicOff size={20} /> : <Mic size={20} />}
                {listening ? 'מקשיב לך...' : `אמרו "${currentSpeak.en}" למיקרופון`}
              </button>
            ) : (
              <p className="muted-note">האזינו למילה וחזרו עליה בקול רם 3 פעמים!</p>
            )}
          </div>

          {speakFeedback && <div className="info-banner">{speakFeedback}</div>}

          <button
            type="button"
            className="btn btn-soft"
            onClick={() => {
              setSpeakIdx((i) => i + 1);
              setSpeakFeedback('');
            }}
          >
            למילה הבאה ←
          </button>
        </section>
      )}
    </div>
  );
};
