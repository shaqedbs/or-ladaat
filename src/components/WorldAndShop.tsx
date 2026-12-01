import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Gamepad2,
  Heart,
  Home,
  Lock,
  Palette,
  Play,
  Shield,
  ShoppingBag,
  Sparkles,
  Trophy,
  Volume2,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  BADGE_DEFS,
  BASE_STATIONS,
  getAvatarsForChild,
  getBadgeForChild,
  getChildAgeTier,
  getItemSpeechForChild,
  getPetCheers,
  getPetStage,
  getScenesForChild,
  getWorldItemsForChild,
  getWorldRank,
  PET_CATALOG,
  SHOP_FRAMES,
  SHOP_THEMES,
  WORLD_EFFECTS,
  WORLD_ITEMS,
} from '../data/shopItems';
import type { ChildProfile, PetCompanion, ThemeId, WorldEffectId, WorldSceneId } from '../types';
import { g, todayIso } from '../utils/hebrew';
import { playSound, speakHebrew } from '../utils/sound';
import { ChildAvatar } from './Avatars';

interface WorldAndShopProps {
  child: ChildProfile;
  soundEnabled: boolean;
  onUpdateChild: (updater: (c: ChildProfile) => ChildProfile) => void;
  onBack: () => void;
  onSwitchChild: () => void;
}

type ShopTab = 'world' | 'heroes' | 'themes' | 'avatars' | 'badges';

interface ArcadeTarget {
  id: number;
  x: number;
  y: number;
  emoji: string;
  points: number;
  isHazard?: boolean;
  size: number;
  createdAt: number;
  lifeMs: number;
}

interface PopFloat {
  id: number;
  x: number;
  y: number;
  text: string;
  negative?: boolean;
}

const FEED_COST = 15;
const DAILY_MINIGAME_BONUS = 15;

function rarityForPrice(price: number): { label: string; cls: string } {
  if (price >= 400) return { label: 'אגדי 👑', cls: 'rarity-legendary' };
  if (price >= 220) return { label: 'אפי ⚡', cls: 'rarity-epic' };
  if (price >= 120) return { label: 'נדיר ✨', cls: 'rarity-rare' };
  return { label: 'רגיל', cls: 'rarity-common' };
}

export const WorldAndShop: React.FC<WorldAndShopProps> = ({
  child,
  soundEnabled,
  onUpdateChild,
  onBack,
  onSwitchChild,
}) => {
  const tier = getChildAgeTier(child);
  const isSenior = tier === 'senior';
  const isKinder = tier === 'kinder';

  const [tab, setTab] = useState<ShopTab>('world');
  const [speechBubble, setSpeechBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [petFeedback, setPetFeedback] = useState<string>('');
  const [itemFilter, setItemFilter] = useState<'all' | 'heroes' | 'space' | 'nature' | 'israel'>('all');
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const dragMovedRef = useRef(false);

  // Playable 25-second World Arcade Mini-Game state
  const [gameActive, setGameActive] = useState(false);
  const [gameScore, setGameScore] = useState(0);
  const [gameCombo, setGameCombo] = useState(0);
  const [gameTimeLeft, setGameTimeLeft] = useState(25);
  const [targets, setTargets] = useState<ArcadeTarget[]>([]);
  const [pops, setPops] = useState<PopFloat[]>([]);
  const [gameResult, setGameResult] = useState<{
    score: number;
    isNewRecord: boolean;
    petXp: number;
    bonusCoins: number;
  } | null>(null);
  const targetSeqRef = useRef(1);
  const scoreRef = useRef(0);

  // Strictly gender- & age-tailored worlds for THIS child!
  const childScenes = useMemo(() => getScenesForChild(child.id), [child.id]);
  const defaultSceneForChild: WorldSceneId = childScenes[0]?.id || (isSenior ? 'space-station' : isKinder ? 'israel-day' : 'kinneret-sunset');

  const unlockedScenes: WorldSceneId[] = useMemo(() => {
    const allowedIds = new Set(childScenes.map((s) => s.id));
    const base: WorldSceneId[] = Array.isArray(child.unlockedScenes)
      ? child.unlockedScenes.filter((id) => allowedIds.has(id))
      : [];
    return Array.from(new Set([defaultSceneForChild, ...base]));
  }, [child.unlockedScenes, childScenes, defaultSceneForChild]);

  const activeScene: WorldSceneId = useMemo(() => {
    if (child.worldScene && unlockedScenes.includes(child.worldScene)) {
      return child.worldScene;
    }
    return defaultSceneForChild;
  }, [child.worldScene, unlockedScenes, defaultSceneForChild]);

  const activeSceneDef = childScenes.find((s) => s.id === activeScene) || childScenes[0];
  const activeEffect: WorldEffectId = child.worldEffect || 'none';
  const unlockedEffects: WorldEffectId[] = Array.isArray(child.unlockedEffects) ? child.unlockedEffects : ['none'];
  const baseStations = useMemo(() => child.baseStations || {}, [child.baseStations]);
  const tierStations = useMemo(() => BASE_STATIONS.filter((st) => st.tier === tier), [tier]);
  const placedItems = Array.isArray(child.placedWorldItems) ? child.placedWorldItems : [];

  const pet: PetCompanion = useMemo(
    () =>
      child.pet || {
        petId: isSenior ? 'lion-cub' : isKinder ? 'golden-butterfly' : 'israel-deer',
        name: isSenior ? 'אריאל הגור' : isKinder ? 'פַּרְפָּרוֹן' : 'צְבִי הַגָּן',
        xp: 0,
        happiness: 80,
        lastFedDateIso: null,
      },
    [child.pet, isSenior, isKinder]
  );
  const petInfo = getPetStage(pet);

  // Compute Base Power from upgraded stations + unlocked heroes/items + pet XP
  const basePower = useMemo(() => {
    let p = 50 + Math.round((pet.xp || 0) * 0.6) + (child.unlockedWorldItems?.length || 0) * 18;
    const heroCount = (child.unlockedAvatars || []).filter((id) => id.startsWith('hero-')).length;
    p += heroCount * 55;
    for (const st of tierStations) {
      const lvl = baseStations[st.id] || 0;
      if (lvl >= 1) p += st.powerPerLevel[Math.min(2, lvl - 1)];
    }
    return p;
  }, [pet.xp, child.unlockedWorldItems, child.unlockedAvatars, tierStations, baseStations]);

  const rankInfo = getWorldRank(basePower, tier);

  // Station perks for mini-game!
  const shieldLevel = baseStations['hq-shield'] || baseStations['sanct-observatory'] || 0;
  const radarLevel = baseStations['hq-radar'] || baseStations['sanct-greenhouse'] || baseStations['kinder-rainbow-arch'] || 0;
  const launcherLevel = baseStations['hq-launcher'] || baseStations['sanct-harp'] || baseStations['kinder-carousel'] || 0;

  const triggerBubble = (id: string, text: string, x: number, y: number, magical = false) => {
    setBouncingId(id);
    setSpeechBubble({ text, x: Math.max(18, Math.min(82, x)), y: Math.max(16, y - 14) });
    playSound(magical ? 'magic' : 'pop', soundEnabled);
    if (isKinder && soundEnabled) {
      speakHebrew(text, false);
    }
    window.setTimeout(() => {
      setBouncingId((curr) => (curr === id ? null : curr));
    }, 600);
  };

  // ---------- MINI-GAME ENGINE ----------
  const finishMiniGame = useCallback(
    (finalScore: number) => {
      setGameActive(false);
      setTargets([]);
      const prevHigh = child.worldHighScore || 0;
      const isNewRecord = finalScore > prevHigh;
      const petXp = Math.max(10, Math.min(35, Math.round(finalScore / 8) + 8));
      const today = todayIso();
      const canClaimDailyBonus = child.worldMiniGameDateIso !== today && finalScore >= 20;
      const bonusCoins = canClaimDailyBonus ? DAILY_MINIGAME_BONUS : 0;

      playSound('celebrate', soundEnabled);
      if (isKinder && soundEnabled) {
        speakHebrew(`וואו תהילה! תפסת כל כך הרבה בועות קסם! זכית ב-${finalScore} נקודות!`);
      }

      setGameResult({ score: finalScore, isNewRecord, petXp, bonusCoins });

      onUpdateChild((c) => {
        const curPet = c.pet || pet;
        const nextXp = (curPet.xp || 0) + petXp;
        return {
          ...c,
          coins: c.coins + bonusCoins,
          totalCoinsEarned: c.totalCoinsEarned + bonusCoins,
          worldHighScore: Math.max(c.worldHighScore || 0, finalScore),
          worldMiniGameDateIso: canClaimDailyBonus ? today : c.worldMiniGameDateIso || null,
          pet: {
            ...curPet,
            xp: nextXp,
            happiness: Math.min(100, (curPet.happiness || 80) + 12),
          },
          updatedAt: Date.now(),
        };
      });
    },
    [child.worldHighScore, child.worldMiniGameDateIso, isKinder, onUpdateChild, pet, soundEnabled]
  );

  const startMiniGame = () => {
    const duration = 25 + shieldLevel * 3;
    scoreRef.current = 0;
    setGameScore(0);
    setGameCombo(0);
    setGameTimeLeft(duration);
    setTargets([]);
    setPops([]);
    setGameResult(null);
    setSpeechBubble(null);
    setGameActive(true);
    playSound('magic', soundEnabled);
    if (isKinder && soundEnabled) {
      speakHebrew('בועות הקסם מתחילות! לחצי מהר על הבועות והכוכבים!');
    }
  };

  useEffect(() => {
    if (!gameActive) return;

    const timerInterval = window.setInterval(() => {
      setGameTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timerInterval);
          window.setTimeout(() => finishMiniGame(scoreRef.current), 40);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    const spawnMs = isKinder ? 880 : isSenior ? 620 : 720;
    const spawnInterval = window.setInterval(() => {
      const now = Date.now();
      const roll = Math.random();
      const goldChance = 0.22 + radarLevel * 0.08;
      let emoji = '💎';
      let points = 10;
      let isHazard = false;
      let size = isKinder ? 68 : 54;
      let lifeMs = isKinder ? 3400 : isSenior ? 2050 : 2500;

      if (isSenior) {
        if (roll < 0.16) {
          emoji = '🪨';
          points = -15;
          isHazard = true;
          size = 52;
          lifeMs = 2100;
        } else if (roll < 0.16 + goldChance * 0.45) {
          emoji = '☄️';
          points = 40;
          size = 58;
          lifeMs = 1750;
        } else if (roll < 0.16 + goldChance) {
          emoji = '⭐';
          points = 25;
          size = 56;
        } else {
          emoji = '💎';
          points = 12;
        }
      } else if (isKinder) {
        const pool = ['🫧', '🦋', '⭐', '🌸', '🎈'];
        emoji = pool[Math.floor(Math.random() * pool.length)];
        points = emoji === '⭐' ? 20 : 10;
        size = 72;
      } else {
        if (roll < goldChance * 0.5) {
          emoji = '🦋';
          points = 35;
          size = 58;
        } else if (roll < goldChance) {
          emoji = '🌸';
          points = 25;
          size = 56;
        } else {
          emoji = '✨';
          points = 12;
          size = 54;
        }
      }

      const id = ++targetSeqRef.current;
      const nextTarget: ArcadeTarget = {
        id,
        x: 10 + Math.random() * 80,
        y: 16 + Math.random() * 68,
        emoji,
        points,
        isHazard,
        size,
        createdAt: now,
        lifeMs,
      };

      setTargets((prev) => [...prev.filter((t) => now - t.createdAt < t.lifeMs).slice(-7), nextTarget]);
    }, spawnMs);

    return () => {
      window.clearInterval(timerInterval);
      window.clearInterval(spawnInterval);
    };
  }, [gameActive, finishMiniGame, isKinder, isSenior, radarLevel]);

  const hitArcadeTarget = (e: React.PointerEvent, t: ArcadeTarget) => {
    e.stopPropagation();
    setTargets((prev) => prev.filter((item) => item.id !== t.id));

    let delta = t.points;
    if (t.isHazard) {
      setGameCombo(0);
      playSound('gentle-try', soundEnabled);
    } else {
      const nextCombo = gameCombo + 1;
      setGameCombo(nextCombo);
      const mult = nextCombo >= 8 ? 3 : nextCombo >= 4 ? 2 : 1;
      delta = t.points * mult + launcherLevel * 3;
      playSound(t.points >= 25 ? 'magic' : 'pop', soundEnabled);
    }

    scoreRef.current = Math.max(0, scoreRef.current + delta);
    setGameScore(scoreRef.current);

    const popId = ++targetSeqRef.current;
    setPops((prev) => [
      ...prev.slice(-6),
      {
        id: popId,
        x: t.x,
        y: t.y,
        text: delta >= 0 ? `+${delta}` : `${delta}`,
        negative: delta < 0,
      },
    ]);
    window.setTimeout(() => {
      setPops((prev) => prev.filter((p) => p.id !== popId));
    }, 650);
  };

  // ---------- STATION UPGRADES ----------
  const upgradeStation = (stationId: string, nextLevel: number, cost: number, label: string) => {
    if (child.coins < cost) return;
    playSound('celebrate', soundEnabled);
    onUpdateChild((c) => ({
      ...c,
      coins: c.coins - cost,
      baseStations: {
        ...(c.baseStations || {}),
        [stationId]: nextLevel,
      },
      badges:
        !c.badges.includes('badge-collector') ? [...c.badges, 'badge-collector'] : c.badges,
      updatedAt: Date.now(),
    }));
    const msg = `⚡ שודרג ל-${label} (רמה ${nextLevel})!`;
    triggerBubble(stationId, msg, 50, 48, true);
  };

  // ---------- DRAG & TAP WORLD ITEMS ----------
  const handleWorldItemPointerDown = (e: React.PointerEvent, itemId: string) => {
    if (gameActive) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingId(itemId);
    dragMovedRef.current = false;
  };

  const handleWorldPointerMove = (e: React.PointerEvent) => {
    if (!draggingId || !sceneRef.current || gameActive) return;
    const rect = sceneRef.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(14, Math.min(86, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    dragMovedRef.current = true;
    onUpdateChild((c) => ({
      ...c,
      placedWorldItems: (c.placedWorldItems || []).map((p) => (p.itemId === draggingId ? { ...p, x, y } : p)),
    }));
  };

  const handleWorldItemPointerUp = (itemId: string, x: number, y: number) => {
    const moved = dragMovedRef.current;
    setDraggingId(null);
    if (moved) {
      onUpdateChild((c) => ({ ...c, updatedAt: Date.now() }));
      playSound('click', soundEnabled);
      return;
    }
    const def = WORLD_ITEMS.find((w) => w.id === itemId);
    if (def && def.speechLines.length) {
      const line = getItemSpeechForChild(def, child);
      triggerBubble(itemId, `${def.name}: ${line}`, x, y, def.category === 'heroes' || def.category === 'space');
    }
  };

  const feedPet = () => {
    if (child.coins < FEED_COST) return;
    playSound('magic', soundEnabled);
    const nextXp = pet.xp + 25;
    const evolved = petInfo.next && nextXp >= petInfo.next.minXp;
    onUpdateChild((c) => {
      const badges =
        evolved && !c.badges.includes('badge-pet-evolve') ? [...c.badges, 'badge-pet-evolve'] : c.badges;
      return {
        ...c,
        coins: c.coins - FEED_COST,
        pet: {
          ...pet,
          xp: nextXp,
          happiness: Math.min(100, pet.happiness + 20),
          lastFedDateIso: todayIso(),
        },
        badges,
        updatedAt: Date.now(),
      };
    });
    const msg = evolved
      ? `🎉 וואו!! ${pet.name} התפתח לשלב חדש: ${petInfo.next!.label}!`
      : `🍎 טעים! ${pet.name} קיבל +25 נק׳ צמיחה ושמח מאוד!`;
    setPetFeedback(msg);
    triggerBubble('pet-companion', msg, 50, 74, true);
  };

  const playWithPet = () => {
    const cheers = getPetCheers(petInfo.def, child.gender);
    const cheer = cheers[Math.floor(Math.random() * cheers.length)];
    onUpdateChild((c) => ({
      ...c,
      pet: {
        ...pet,
        happiness: Math.min(100, pet.happiness + 8),
      },
      updatedAt: Date.now(),
    }));
    setPetFeedback(cheer);
    triggerBubble('pet-companion', cheer, 50, 74, false);
  };

  const switchPetKind = (petId: PetCompanion['petId']) => {
    const def = PET_CATALOG.find((p) => p.id === petId);
    if (!def) return;
    playSound('pop', soundEnabled);
    onUpdateChild((c) => ({
      ...c,
      pet: {
        ...pet,
        petId,
        name: def.defaultNick,
      },
      updatedAt: Date.now(),
    }));
    setPetFeedback(`איזה כיף! ${def.defaultNick} הצטרף אליך למסע!`);
  };

  const buyOrEquipScene = (sceneId: WorldSceneId, price: number) => {
    if (unlockedScenes.includes(sceneId)) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, worldScene: sceneId, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('magic', soundEnabled);
    onUpdateChild((c) => ({
      ...c,
      coins: c.coins - price,
      worldScene: sceneId,
      unlockedScenes: Array.from(new Set([...(c.unlockedScenes || [defaultSceneForChild]), sceneId])),
      updatedAt: Date.now(),
    }));
  };

  const buyOrEquipEffect = (effectId: WorldEffectId, price: number) => {
    if (unlockedEffects.includes(effectId)) {
      playSound(effectId === 'none' ? 'click' : 'magic', soundEnabled);
      onUpdateChild((c) => ({ ...c, worldEffect: effectId, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('magic', soundEnabled);
    onUpdateChild((c) => ({
      ...c,
      coins: c.coins - price,
      worldEffect: effectId,
      unlockedEffects: Array.from(new Set([...(c.unlockedEffects || ['none']), effectId])),
      updatedAt: Date.now(),
    }));
  };

  const buyOrEquipTheme = (id: ThemeId, price: number) => {
    const owned = (child.unlockedThemes || []).includes(id);
    if (owned) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, themeId: id, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('coin', soundEnabled);
    onUpdateChild((c) => {
      const nextUnlocked = [...(c.unlockedThemes || []), id];
      const badges = !c.badges.includes('badge-collector') ? [...c.badges, 'badge-collector'] : c.badges;
      return {
        ...c,
        coins: c.coins - price,
        themeId: id,
        unlockedThemes: nextUnlocked,
        badges,
        updatedAt: Date.now(),
      };
    });
  };

  const buyOrEquipAvatar = (id: string, price: number, isHero = false) => {
    const owned = (child.unlockedAvatars || []).includes(id);
    if (owned) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, avatarId: id, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('celebrate', soundEnabled);
    onUpdateChild((c) => {
      const badges =
        isHero && !c.badges.includes('badge-taryag-hero') ? [...c.badges, 'badge-taryag-hero'] : c.badges;
      return {
        ...c,
        coins: c.coins - price,
        avatarId: id,
        unlockedAvatars: [...(c.unlockedAvatars || []), id],
        badges,
        updatedAt: Date.now(),
      };
    });
  };

  const buyOrEquipFrame = (id: string, price: number) => {
    const owned = (child.unlockedFrames || []).includes(id);
    if (owned) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, frameId: id, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('coin', soundEnabled);
    onUpdateChild((c) => ({
      ...c,
      coins: c.coins - price,
      frameId: id,
      unlockedFrames: [...(c.unlockedFrames || []), id],
      updatedAt: Date.now(),
    }));
  };

  const buyOrToggleWorldItem = (itemId: string, price: number, defaultX: number, defaultY: number) => {
    const owned = (child.unlockedWorldItems || []).includes(itemId);
    if (!owned) {
      if (child.coins < price) return;
      playSound('coin', soundEnabled);
      onUpdateChild((c) => ({
        ...c,
        coins: c.coins - price,
        unlockedWorldItems: [...(c.unlockedWorldItems || []), itemId],
        placedWorldItems: [...(c.placedWorldItems || []), { itemId, x: defaultX, y: defaultY }],
        badges:
          (c.unlockedWorldItems || []).length + 1 >= 5 && !c.badges.includes('badge-collector')
            ? [...c.badges, 'badge-collector']
            : c.badges,
        updatedAt: Date.now(),
      }));
      return;
    }

    playSound('click', soundEnabled);
    onUpdateChild((c) => {
      const curPlaced = c.placedWorldItems || [];
      const placed = curPlaced.some((p) => p.itemId === itemId);
      return {
        ...c,
        placedWorldItems: placed
          ? curPlaced.filter((p) => p.itemId !== itemId)
          : [...curPlaced, { itemId, x: defaultX, y: defaultY }],
        updatedAt: Date.now(),
      };
    });
  };

  // STRICT PER-CHILD FILTERING — Each child ONLY sees their own gender & age heroes, avatars, and items!
  const childAvatars = useMemo(() => getAvatarsForChild(child.id), [child.id]);
  const heroAvatars = useMemo(() => childAvatars.filter((a) => a.category === 'heroes'), [childAvatars]);
  const regularAvatars = useMemo(() => childAvatars.filter((a) => a.category !== 'heroes'), [childAvatars]);
  const childWorldItems = useMemo(() => getWorldItemsForChild(child.id), [child.id]);
  const filteredWorldItems =
    itemFilter === 'all' ? childWorldItems : childWorldItems.filter((it) => it.category === itemFilter);

  const worldHeading = isSenior
    ? `🚀 מפקדת שליחי האור של ${child.name}`
    : isKinder
      ? `🦋 הַגָּן הַקָּסוּם שֶׁל ${child.name}`
      : `🌿 שמורת החכמה והקסם של ${child.name}`;

  const miniGameBtnLabel = isSenior
    ? '⚡ הפעל משימת הגנת הבסיס!'
    : isKinder
      ? '🫧 שַׂחֲקִי בּוּעוֹת קֶסֶם!'
      : '✨ שחקי ציד גחליליות בשמורה!';

  const miniGameDesc = isSenior
    ? 'תפוס כוכבי אנרגיה ושביטים (והיזהר מאסטרואידים 🪨!) כדי לשבור שיא ולחזק את הגור!'
    : isKinder
      ? 'לַחֲצִי עַל הַבּוּעוֹת וְהַכּוֹכָבִים הַשְּׂמֵחִים!'
      : 'תפסי גחליליות, פרפרים ושקדיות זוהרות כדי לשבור שיא ולפתח את החבר למסע!';

  const dailyBonusAvailable = child.worldMiniGameDateIso !== todayIso();

  return (
    <div className={`subpage-wrap world-tier-${tier}`}>
      <header className="subpage-header">
        <div className="topbar-nav-group">
          <button type="button" className="btn btn-outline btn-sm btn-home-switch" onClick={onSwitchChild}>
            <Home size={16} /> החלף ילד
          </button>
          <button type="button" className="btn btn-soft btn-sm" onClick={onBack}>
            <ArrowRight size={16} /> חזרה למסך הבית
          </button>
        </div>
        <div className="subpage-title">
          <ShoppingBag size={22} />
          <h1>{worldHeading}</h1>
        </div>
        <div className="topbar-nav-group">
          {isKinder && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() =>
                speakHebrew(
                  'ברוכה הבאה לגן הקסום של תהילה! לחצי על הכפתור הגדול כדי לשחק בבועות קסם, או לחצי על הפרפר כדי להאכיל ולשחק איתו!'
                )
              }
            >
              <Volume2 size={16} /> שִׁמְעִי
            </button>
          )}
          <span className="stat-chip coin-chip big">🪙 {child.coins} מטבעות</span>
        </div>
      </header>

      <main className="subpage-main">
        {/* AGE-TAILORED COMMANDER / EXPLORER / GARDENER HUD BANNER */}
        <section className={`world-hud-banner tier-${tier}`}>
          <div className="hud-rank-block">
            <span className="hud-rank-badge">{rankInfo.badge}</span>
            <div>
              <div className="hud-rank-eyebrow">
                {isSenior ? 'דרגת מפקד בסיס' : isKinder ? 'הַגָּן שֶׁלִּי' : 'דרגת חוקרת השמורה'}
              </div>
              <strong className="hud-rank-title">{rankInfo.title}</strong>
            </div>
          </div>

          <div className="hud-stats-strip">
            <div className="hud-stat-pill">
              <Zap size={16} />
              <span>עוצמה: <strong>{basePower}</strong></span>
            </div>
            <div className="hud-stat-pill">
              <Trophy size={16} />
              <span>שיא משחק: <strong>{child.worldHighScore || 0}</strong></span>
            </div>
            <div className="hud-stat-pill">
              <span>{petInfo.current.emoji}</span>
              <span>{pet.name} · <strong>{pet.xp} XP</strong></span>
            </div>
          </div>

          <button
            type="button"
            className={`btn btn-lg hud-play-btn ${gameActive ? 'btn-soft' : 'btn-accent'}`}
            onClick={gameActive ? () => finishMiniGame(scoreRef.current) : startMiniGame}
          >
            <Gamepad2 size={20} /> {gameActive ? g(child, '⏹️ סיים משימה', '⏹️ סיימי משחק') : miniGameBtnLabel}
          </button>
        </section>

        {/* NAVIGATION TABS */}
        <div className="section-switch-bar wrap">
          <button type="button" className={`seg-btn ${tab === 'world' ? 'active' : ''}`} onClick={() => setTab('world')}>
            {isSenior ? '🚀 מפקדת הבסיס ומשימה' : isKinder ? '🦋 הַגָּן וּבוּעוֹת' : '🌿 השמורה והמשחק'}
          </button>
          <button type="button" className={`seg-btn ${tab === 'heroes' ? 'active' : ''}`} onClick={() => setTab('heroes')}>
            <Shield size={16} />{' '}
            {isSenior ? 'גיבורי שליחי המצוות' : isKinder ? 'חֲבֵרוֹת הַגָּן' : 'גיבורות שליחות האור'}
          </button>
          <button type="button" className={`seg-btn ${tab === 'avatars' ? 'active' : ''}`} onClick={() => setTab('avatars')}>
            <Sparkles size={16} /> אווטארים ומסגרות
          </button>
          <button type="button" className={`seg-btn ${tab === 'themes' ? 'active' : ''}`} onClick={() => setTab('themes')}>
            <Palette size={16} /> ערכות צבעים
          </button>
          <button type="button" className={`seg-btn ${tab === 'badges' ? 'active' : ''}`} onClick={() => setTab('badges')}>
            <Award size={16} /> מדליות ({(child.badges || []).length}/{BADGE_DEFS.length})
          </button>
        </div>

        {/* TAB 1: HD ILLUSTRATED INTERACTIVE WORLD + MINI-GAME + UPGRADEABLE STATIONS */}
        {tab === 'world' && (
          <div className="world-layout">
            <section className="world-canvas-card hd-world-card">
              <div
                ref={sceneRef}
                className={`world-scene world-scene-hd tier-${tier} ${gameActive ? 'is-playing' : ''}`}
                onPointerMove={handleWorldPointerMove}
                onPointerUp={() => setDraggingId(null)}
                onClick={() => !gameActive && setSpeechBubble(null)}
                role="region"
                aria-label={worldHeading}
              >
                {/* FULL-BLEED CUSTOM HD ILLUSTRATED ARTWORK */}
                <img
                  src={activeSceneDef.imageSrc}
                  alt={activeSceneDef.name}
                  className="world-bg-artwork"
                  draggable={false}
                />
                <div className={`world-bg-vignette tier-${tier}`} aria-hidden="true" />

                {/* LIVE ATMOSPHERIC EFFECTS */}
                {activeEffect === 'rainbow' && <div className="world-fx-rainbow" aria-hidden="true" />}
                {activeEffect === 'stars' && (
                  <div className="world-fx-stars" aria-hidden="true">
                    {['✦', '★', '✧', '⭐', '✦', '★', '✧', '✦'].map((s, i) => (
                      <span key={i} style={{ left: `${10 + i * 11}%`, animationDelay: `${i * 0.4}s` }}>
                        {s}
                      </span>
                    ))}
                  </div>
                )}
                {activeEffect === 'snow' && (
                  <div className="world-fx-snow" aria-hidden="true">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <span key={i} style={{ left: `${5 + i * 7}%`, animationDelay: `${(i % 5) * 0.55}s` }}>
                        ❄
                      </span>
                    ))}
                  </div>
                )}
                {activeEffect === 'fireworks' && (
                  <div className="world-fx-fireworks" aria-hidden="true">
                    <span className="fw fw-1">🎆</span>
                    <span className="fw fw-2">🎇</span>
                    <span className="fw fw-3">✨</span>
                  </div>
                )}

                {/* LIVE MINI-GAME OVERLAY HUD + CLICKABLE TARGETS */}
                {gameActive && (
                  <>
                    <div className="arcade-hud-bar" onClick={(e) => e.stopPropagation()}>
                      <span className="arcade-pill score">⚡ {gameScore}</span>
                      {gameCombo >= 2 && <span className="arcade-pill combo">🔥 קומבו ×{gameCombo >= 8 ? 3 : gameCombo >= 4 ? 2 : 1}!</span>}
                      <span className="arcade-pill timer">⏱️ {gameTimeLeft}s</span>
                    </div>

                    {targets.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={`arcade-target ${t.isHazard ? 'is-hazard' : ''} ${t.points >= 25 ? 'is-rare' : ''}`}
                        style={{
                          left: `${t.x}%`,
                          top: `${t.y}%`,
                          width: `${t.size}px`,
                          height: `${t.size}px`,
                        }}
                        onPointerDown={(e) => hitArcadeTarget(e, t)}
                      >
                        <span>{t.emoji}</span>
                      </button>
                    ))}

                    {pops.map((p) => (
                      <div
                        key={p.id}
                        className={`arcade-pop-float ${p.negative ? 'neg' : ''}`}
                        style={{ left: `${p.x}%`, top: `${p.y}%` }}
                      >
                        {p.text}
                      </div>
                    ))}
                  </>
                )}

                {/* POST-GAME RESULT CELEBRATION OVERLAY */}
                {!gameActive && gameResult && (
                  <div className="arcade-result-overlay" onClick={(e) => e.stopPropagation()}>
                    <div className="arcade-result-card">
                      <div className="arcade-result-icon">{gameResult.isNewRecord ? '🏆' : '🌟'}</div>
                      <h3>
                        {gameResult.isNewRecord
                          ? `שיא חדש ${child.name}!! ${gameResult.score} נקודות!`
                          : `כל הכבוד ${child.name}! ${gameResult.score} נקודות!`}
                      </h3>
                      <div className="arcade-rewards-row">
                        <span className="reward-chip">
                          {petInfo.current.emoji} +{gameResult.petXp} XP לחבר למסע
                        </span>
                        {gameResult.bonusCoins > 0 && (
                          <span className="reward-chip gold">🪙 +{gameResult.bonusCoins} בונוס יומי!</span>
                        )}
                      </div>
                      <div className="arcade-result-actions">
                        <button type="button" className="btn btn-primary" onClick={startMiniGame}>
                          <Play size={16} /> {g(child, 'שחק שוב!', 'שחקי שוב!')}
                        </button>
                        <button type="button" className="btn btn-soft" onClick={() => setGameResult(null)}>
                          {isSenior ? 'חזרה לבסיס' : isKinder ? 'חֲזָרָה לַגָּן' : 'חזרה לשמורה'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* BUILT UPGRADEABLE BASE STATIONS ON STAGE (when not playing mini-game) */}
                {!gameActive &&
                  tierStations.map((st) => {
                    const lvl = baseStations[st.id] || 0;
                    if (lvl <= 0) return null;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        className={`stage-station-node lvl-${lvl} ${bouncingId === st.id ? 'bouncing' : ''}`}
                        style={{ left: `${st.x}%`, top: `${st.y}%` }}
                        onClick={(e) => {
                          e.stopPropagation();
                          triggerBubble(
                            st.id,
                            `${st.levelNames[lvl - 1]} (רמה ${lvl}) — ${st.perk}`,
                            st.x,
                            st.y,
                            true
                          );
                        }}
                      >
                        <span className="station-node-icon">{st.icon}</span>
                        <span className="station-node-lvl">Lv.{lvl}</span>
                      </button>
                    );
                  })}

                {/* DRAGGABLE & TAP-TO-TALK WORLD ITEMS & ILLUSTRATED HERO SQUAD */}
                {!gameActive &&
                  placedItems.map((p) => {
                    const def = WORLD_ITEMS.find((w) => w.id === p.itemId);
                    if (!def) return null;
                    if (def.allowedChildren && !def.allowedChildren.includes(child.id)) return null;
                    const isDragging = draggingId === p.itemId;
                    const isBouncing = bouncingId === p.itemId;
                    return (
                      <div
                        key={p.itemId}
                        className={`world-placed-item ${def.imageSrc ? 'has-hero-img hero-pedestal' : 'item-badge-node'} ${isDragging ? 'dragging' : ''} ${isBouncing ? 'bouncing' : ''}`}
                        style={{ left: `${p.x}%`, top: `${p.y}%` }}
                        title={`${def.name} — ${g(child, 'לחץ או גרור!', 'לחצי או גררי!')}`}
                        onPointerDown={(e) => handleWorldItemPointerDown(e, p.itemId)}
                        onPointerUp={() => handleWorldItemPointerUp(p.itemId, p.x, p.y)}
                        onClick={(e) => e.stopPropagation()}
                      >
                        {def.imageSrc ? (
                          <div className="hero-pedestal-inner">
                            <img src={def.imageSrc} alt={def.name} className="world-hero-token" draggable={false} />
                            <span className="hero-pedestal-tag">{def.name.replace(' בעולם', '').replace('!', '')}</span>
                          </div>
                        ) : (
                          <span className="world-item-glyph">{def.emoji}</span>
                        )}
                      </div>
                    );
                  })}

                {/* COMPANION PET RIGHT ON THE ILLUSTRATED FLOOR */}
                {!gameActive && (
                  <button
                    type="button"
                    className={`world-pet-actor hd-pet ${bouncingId === 'pet-companion' ? 'bouncing' : ''}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      playWithPet();
                    }}
                    title={g(child, `שחק עם ${pet.name}!`, `שחקי עם ${pet.name}!`)}
                  >
                    <span className="pet-actor-emoji">{petInfo.current.emoji}</span>
                    <span className="pet-actor-tag">{pet.name}</span>
                  </button>
                )}

                {/* LIVE SPEECH BUBBLE */}
                {!gameActive && speechBubble && (
                  <div
                    className="world-speech-bubble"
                    style={{ left: `${speechBubble.x}%`, top: `${speechBubble.y}%` }}
                  >
                    {speechBubble.text}
                  </div>
                )}

                {/* BOTTOM ACTION STRIP ON STAGE */}
                {!gameActive && !gameResult && (
                  <div className="world-stage-bottom-bar" onClick={(e) => e.stopPropagation()}>
                    <span className="stage-scene-label">
                      {activeSceneDef.emoji} {activeSceneDef.name}
                    </span>
                    <span className="stage-hint-mini">
                      {isSenior
                        ? 'גרור גיבורים ופריטים · לחץ על עמדה או הפעל משימת הגנה!'
                        : isKinder
                          ? '👆 לַחֲצִי עַל הַפַּרְפָּר אוֹ שַׂחֲקִי בּוּעוֹת!'
                          : 'גררי חברות ופריטים · לחצי על עמדה או שחקי בציד גחליליות!'}
                    </span>
                  </div>
                )}
              </div>

              {/* QUICK MINI-GAME CALLOUT STRIP BELOW STAGE */}
              <div className="world-arcade-strip">
                <div>
                  <strong>🎮 {isSenior ? 'משימת הגנת הבסיס (25 שניות)' : isKinder ? '🫧 מִשְׂחַק בּוּעוֹת הַקֶּסֶם!' : '✨ ציד הגחליליות בשמורה (25 שניות)'}</strong>
                  <p className="muted-note" style={{ margin: '2px 0 0' }}>
                    {miniGameDesc}
                    {dailyBonusAvailable && ' · 🎁 בונוס יומי זמין: +15 🪙!'}
                  </p>
                </div>
                <button type="button" className="btn btn-primary" onClick={startMiniGame} disabled={gameActive}>
                  <Play size={16} /> {isKinder ? 'שַׂחֲקִי!' : g(child, 'התחל משחק!', 'התחילי משחק!')}
                </button>
              </div>
            </section>

            {/* UPGRADEABLE BASE / SANCTUARY / GARDEN STATIONS */}
            <section className="card-panel">
              <div className="section-intro-row" style={{ marginBottom: 12 }}>
                <div>
                  <h3>
                    {isSenior
                      ? '🛠️ בנייה ושדרוג עמדות המפקדה (רמות 1–3)'
                      : isKinder
                        ? '🌈 הַפִּינּוֹת הַקְּסוּמוֹת בַּגָּן שֶׁלִּי'
                        : '🏗️ בנייה ושדרוג פינות השמורה (רמות 1–3)'}
                  </h3>
                  <p className="muted-note" style={{ margin: 0 }}>
                    {isSenior
                      ? 'כל עמדה שאתה בונה ומשדרג מופיעה על המפה, מעלה את דרגת המפקד ומחזקת אותך במשימת ההגנה!'
                      : isKinder
                        ? 'כָּל פִּינָּה שֶׁבּוֹנִים מוֹסִיפָה קֶסֶם וּבוּעוֹת לַגָּן!'
                        : 'כל פינה שאת בונה ומשדרגת מופיעה בשמורה, מעלה את העוצמה ונותנת בונוסים במשחק הגחליליות!'}
                  </p>
                </div>
              </div>

              <div className="stations-upgrade-grid">
                {tierStations.map((st) => {
                  const curLvl = baseStations[st.id] || 0;
                  const isMax = curLvl >= 3;
                  const nextLvl = curLvl + 1;
                  const cost = !isMax ? st.costs[curLvl] : 0;
                  const canAfford = child.coins >= cost;
                  const nextName = !isMax ? st.levelNames[curLvl] : st.levelNames[2];
                  const nextPower = !isMax ? st.powerPerLevel[curLvl] : st.powerPerLevel[2];

                  return (
                    <div key={st.id} className={`station-card ${curLvl > 0 ? 'built' : ''} ${isMax ? 'maxed' : ''}`}>
                      <div className="station-card-top">
                        <span className="station-card-icon">{st.icon}</span>
                        <div className="station-stars">
                          {[1, 2, 3].map((n) => (
                            <span key={n} className={`lvl-pip ${n <= curLvl ? 'lit' : ''}`}>
                              ★
                            </span>
                          ))}
                        </div>
                        {isKinder && (
                          <button
                            type="button"
                            className="icon-pill"
                            onClick={() => speakHebrew(`${st.name}. ${st.desc}`)}
                            aria-label={`הקרא ${st.name}`}
                          >
                            <Volume2 size={16} />
                          </button>
                        )}
                      </div>
                      <h4>{curLvl > 0 ? st.levelNames[curLvl - 1] : st.name}</h4>
                      <p className="station-desc">{st.desc}</p>
                      <div className="station-perk">⚡ {st.perk}</div>
                      <button
                        type="button"
                        className={`btn btn-sm ${isMax ? 'btn-soft' : canAfford ? 'btn-primary' : 'btn-outline'}`}
                        disabled={isMax || !canAfford}
                        onClick={() => upgradeStation(st.id, nextLvl, cost, nextName)}
                      >
                        {isMax ? (
                          <>
                            <Check size={15} /> רמה מקסימלית (⚡{nextPower})
                          </>
                        ) : canAfford ? (
                          <>
                            {curLvl === 0
                              ? g(child, '🔨 בנה', '🔨 בני')
                              : g(child, `⬆️ שדרג לרמה ${nextLvl}`, `⬆️ שדרגי לרמה ${nextLvl}`)}{' '}
                            · 🪙 {cost}
                          </>
                        ) : (
                          <>
                            <Lock size={14} /> 🪙 {cost} (חסרים {cost - child.coins})
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* COMPANION PET + HD SCENES + EFFECTS */}
            <section className="world-interactive-grid">
              <div className="card-panel pet-care-card">
                <div className="pet-care-head">
                  <span className="pet-care-avatar">{petInfo.current.emoji}</span>
                  <div>
                    <h3>
                      {isSenior ? 'שותף המשימה: ' : 'החבר למסע: '}
                      {pet.name}
                    </h3>
                    <div className="muted-note">
                      שלב {petInfo.stageIdx + 1}/4: <strong>{petInfo.current.label}</strong> · {pet.xp} XP
                    </div>
                  </div>
                </div>

                {petInfo.next ? (
                  <div className="pet-xp-wrap">
                    <div className="pet-xp-label">
                      <span>השלב הבא: {petInfo.next.emoji} {petInfo.next.label}</span>
                      <span>{pet.xp} / {petInfo.next.minXp} XP</span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.min(100, Math.round((pet.xp / petInfo.next.minXp) * 100))}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="done-chip">👑 החבר שלך הגיע לשלב האגדי הגבוה ביותר!</div>
                )}

                <div className="pet-actions-row">
                  <button type="button" className="btn btn-soft btn-sm" onClick={playWithPet}>
                    <Heart size={15} /> {isSenior ? 'אימון משותף' : g(child, 'שחק ודבר', 'שחקי ודברי')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={child.coins < FEED_COST}
                    onClick={feedPet}
                  >
                    🍎 {isSenior ? 'אנרגיה' : g(child, 'האכל', 'האכילי')} (+25 XP · 🪙 {FEED_COST})
                  </button>
                </div>

                {petFeedback && <div className="pet-feedback-note">{petFeedback}</div>}

                <div className="pet-switch-strip">
                  <span>{g(child, 'החלף שותף:', 'החליפי חבר למסע:')}</span>
                  {PET_CATALOG.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`mini-preset-btn ${pet.petId === p.id ? 'active' : ''}`}
                      onClick={() => switchPetKind(p.id)}
                      title={p.name}
                    >
                      {p.stages[2].emoji} {p.defaultNick}
                    </button>
                  ))}
                </div>
              </div>

              {/* HD ILLUSTRATED SCENES & MAGIC EFFECTS (STRICTLY TAILORED PER CHILD!) */}
              <div className="card-panel scene-fx-card">
                <h3>
                  {isSenior
                    ? '🖼️ מפקדות ובסיסים מאוירים (HD)'
                    : isKinder
                      ? '🌈 הַגַּנִּים הַקְּסוּמִים שֶׁל תְּהִילָּה'
                      : '🖼️ שמורות ונופים מאוירים (HD)'}
                </h3>
                <div className="hd-scene-picker-grid">
                  {childScenes.map((sc) => {
                    const owned = unlockedScenes.includes(sc.id);
                    const active = activeScene === sc.id;
                    const canAfford = child.coins >= sc.price;
                    return (
                      <button
                        key={sc.id}
                        type="button"
                        className={`hd-scene-thumb-btn ${active ? 'active' : ''} ${!owned ? 'locked' : ''}`}
                        disabled={!owned && !canAfford}
                        onClick={() => buyOrEquipScene(sc.id, sc.price)}
                      >
                        <img src={sc.imageSrc} alt={sc.name} />
                        <div className="hd-scene-thumb-meta">
                          <strong>{sc.emoji} {sc.name}</strong>
                          <span>
                            {active ? '✓ פעיל' : owned ? g(child, 'בחר', 'בחרי') : `🔒 🪙 ${sc.price}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <h3 style={{ marginTop: 14 }}>
                  <Wand2 size={17} /> אפקטים חיים ברקע
                </h3>
                <div className="scene-fx-row">
                  {WORLD_EFFECTS.map((fx) => {
                    const owned = unlockedEffects.includes(fx.id);
                    const active = activeEffect === fx.id;
                    const canAfford = child.coins >= fx.price;
                    return (
                      <button
                        key={fx.id}
                        type="button"
                        className={`fx-chip-btn ${active ? 'active' : ''}`}
                        disabled={!owned && !canAfford}
                        onClick={() => buyOrEquipEffect(fx.id, fx.price)}
                      >
                        <span>{fx.emoji}</span>
                        <span>{fx.name}</span>
                        {!owned && <small>🪙 {fx.price}</small>}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* INTERACTIVE HERO SQUAD & WORLD OBJECTS SHOP */}
            <section className="card-panel">
              <div className="section-intro-row" style={{ marginBottom: 12 }}>
                <h3>
                  {isSenior ? '🛡️ גיוס גיבורים וציוד למפקדה' : isKinder ? '🎁 חֲבֵרוֹת וְקִשּׁוּטִים לַגָּן' : '✨ גיבורות ופריטים לשמורה'}
                </h3>
                <div className="chip-row">
                  {(
                    [
                      ['all', 'הכל'],
                      ['heroes', isSenior ? '🛡️ גיבורים' : isKinder ? '👑 חֲבֵרוֹת' : '🛡️ גיבורות'],
                      ...(isKinder ? [] : ([['space', '🚀 כוכבים וחלל']] as const)),
                      ['israel', '🇮🇱 ארץ ישראל'],
                      ['nature', '🌿 טבע'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      className={`mini-preset-btn ${itemFilter === val ? 'active' : ''}`}
                      onClick={() => setItemFilter(val)}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="shop-grid">
                {filteredWorldItems.map((item) => {
                  const owned = (child.unlockedWorldItems || []).includes(item.id);
                  const placed = placedItems.some((p) => p.itemId === item.id);
                  const canAfford = child.coins >= item.price;
                  const rarity = rarityForPrice(item.price);
                  return (
                    <div key={item.id} className={`shop-card ${rarity.cls} ${placed ? 'equipped' : ''}`}>
                      {item.price >= 120 && <span className={`rarity-pill ${rarity.cls}`}>{rarity.label}</span>}
                      {item.imageSrc ? (
                        <img src={item.imageSrc} alt={item.name} className="shop-hero-thumb" />
                      ) : (
                        <div className="shop-emoji">{item.emoji}</div>
                      )}
                      <h4>{item.name}</h4>
                      <button
                        type="button"
                        className={`btn btn-sm ${
                          placed ? 'btn-soft' : owned || canAfford ? 'btn-primary' : 'btn-outline'
                        }`}
                        disabled={!owned && !canAfford}
                        onClick={() => buyOrToggleWorldItem(item.id, item.price, item.defaultX, item.defaultY)}
                      >
                        {placed ? (
                          g(child, 'הוצא מהבמה', 'הוציאי מהבמה')
                        ) : owned ? (
                          g(child, 'הצב בבמה ✨', 'הציבי בבמה ✨')
                        ) : canAfford ? (
                          `${g(child, 'קנה', 'קני')} · 🪙 ${item.price}`
                        ) : (
                          <>
                            <Lock size={14} /> 🪙 {item.price}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: GENDER- & AGE-TAILORED ILLUSTRATED HEROES */}
        {tab === 'heroes' && (
          <div className="games-stack">
            <section className="card-panel heroes-banner-card">
              <h2>
                {isSenior
                  ? '🛡️ נבחרת "שליחי המצוות" — גיבורי אליאב!'
                  : isKinder
                    ? '👑 הַחֲבֵרוֹת הַקְּסוּמוֹת שֶׁל תְּהִילָּה!'
                    : '🛡️ נבחרת "שליחות האור" — גיבורות הודיה!'}
              </h2>
              <p className="muted-note">
                {isSenior
                  ? 'צבור מטבעות מתרגול, אתגרי היום ופיצוח חידות כדי לגייס את כל 6 גיבורי שליחי המצוות — מאביר השבת ועד קפטן תרי״ג האגדי!'
                  : isKinder
                    ? 'אִסְפִי כּוֹכָבִים וּמַטְבְּעוֹת כְּדֵי לְהַזְמִין אֶת כָּל 5 הַחֲבֵרוֹת הַחֲמוּדוֹת שֶׁל הַגָּן הַקָּסוּם!'
                    : 'צברי מטבעות מהתמדה בתרגול, אתגרי היום ופיצוח חידות כדי לגייס את כל 6 גיבורות האור — משומרת החסד ועד מפקדת אור תרי״ג האגדית!'}
              </p>
              <div className="heroes-showcase-grid">
                {heroAvatars.map((av) => {
                  const owned = (child.unlockedAvatars || []).includes(av.id);
                  const active = child.avatarId === av.id;
                  const canAfford = child.coins >= av.price;
                  const rarity = rarityForPrice(av.price);
                  const pctToBuy = Math.min(100, Math.round((child.coins / Math.max(1, av.price)) * 100));
                  return (
                    <div key={av.id} className={`hero-shop-card ${rarity.cls} ${active ? 'equipped' : ''} ${!owned ? 'locked' : ''}`}>
                      <div className="hero-card-art-wrap">
                        <img src={av.imageSrc} alt={av.name} className="hero-card-art" />
                        <span className={`hero-price-pill ${rarity.cls}`}>
                          {owned ? '✓ נפתח!' : `${rarity.label} · 🪙 ${av.price}`}
                        </span>
                      </div>
                      <h4>{av.name}</h4>
                      {av.title && <p className="hero-card-sub">{av.title}</p>}
                      {!owned && !canAfford && (
                        <div className="progress-track" style={{ width: '100%' }}>
                          <div className="progress-fill" style={{ width: `${pctToBuy}%` }} />
                        </div>
                      )}
                      <button
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-soft' : owned || canAfford ? 'btn-primary' : 'btn-outline'}`}
                        disabled={!owned && !canAfford}
                        onClick={() => buyOrEquipAvatar(av.id, av.price, true)}
                      >
                        {active ? (
                          <>
                            <Check size={15} /> הדמות הפעילה שלך!
                          </>
                        ) : owned ? (
                          g(child, 'בחר כדמות שלי 🛡️', 'בחרי כדמות שלי ✨')
                        ) : canAfford ? (
                          isSenior
                            ? `גייס את הגיבור! · 🪙 ${av.price}`
                            : isKinder
                              ? `הַזְמִינִי חֲבֵרָה! · 🪙 ${av.price}`
                              : `גייסי את הגיבורה! · 🪙 ${av.price}`
                        ) : (
                          <>
                            <Lock size={14} /> חסרים {av.price - child.coins} 🪙
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 3: EXCLUSIVE PER-CHILD AVATARS & FRAMES */}
        {tab === 'avatars' && (
          <div className="games-stack">
            <section className="card-panel">
              <h3>
                {isSenior
                  ? `האווטארים של ${child.name} (ממתחילים ועד אגדיים!)`
                  : isKinder
                    ? `הַדְּמוּיוֹת הַחֲמוּדוֹת שֶׁל ${child.name}`
                    : `האווטארים של ${child.name} (ממתחילות ועד אגדיות!)`}
              </h3>
              <div className="shop-grid">
                {regularAvatars.map((av) => {
                  const owned = (child.unlockedAvatars || []).includes(av.id);
                  const active = child.avatarId === av.id;
                  const canAfford = child.coins >= av.price;
                  const rarity = rarityForPrice(av.price);
                  return (
                    <div key={av.id} className={`shop-card ${rarity.cls} ${active ? 'equipped' : ''}`}>
                      {av.price >= 120 && <span className={`rarity-pill ${rarity.cls}`}>{rarity.label}</span>}
                      <ChildAvatar avatarId={av.id} frameId={child.frameId} size={74} />
                      <h4>{av.name}</h4>
                      <button
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-soft' : owned || canAfford ? 'btn-primary' : 'btn-outline'}`}
                        disabled={!owned && !canAfford}
                        onClick={() => buyOrEquipAvatar(av.id, av.price, false)}
                      >
                        {active ? (
                          <>
                            <Check size={15} /> נבחר
                          </>
                        ) : owned ? (
                          g(child, 'בחר', 'בחרי')
                        ) : canAfford ? (
                          `${g(child, 'קנה', 'קני')} · 🪙 ${av.price}`
                        ) : (
                          <>
                            <Lock size={14} /> 🪙 {av.price}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="card-panel">
              <h3>מסגרות פרופיל</h3>
              <div className="shop-grid">
                {SHOP_FRAMES.map((fr) => {
                  const owned = (child.unlockedFrames || []).includes(fr.id);
                  const active = child.frameId === fr.id;
                  const canAfford = child.coins >= fr.price;
                  const rarity = rarityForPrice(fr.price);
                  return (
                    <div key={fr.id} className={`shop-card ${rarity.cls} ${active ? 'equipped' : ''}`}>
                      <ChildAvatar avatarId={child.avatarId} frameId={fr.id} size={72} />
                      <h4>{fr.name}</h4>
                      <button
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-soft' : owned || canAfford ? 'btn-primary' : 'btn-outline'}`}
                        disabled={!owned && !canAfford}
                        onClick={() => buyOrEquipFrame(fr.id, fr.price)}
                      >
                        {active ? (
                          <>
                            <Check size={15} /> פעיל
                          </>
                        ) : owned ? (
                          g(child, 'הפעל', 'הפעילי')
                        ) : canAfford ? (
                          `${g(child, 'קנה', 'קני')} · 🪙 ${fr.price}`
                        ) : (
                          <>
                            <Lock size={14} /> 🪙 {fr.price}
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: THEMES WITH 3 VISIBLE COLOR SWATCH CIRCLES */}
        {tab === 'themes' && (
          <section className="card-panel">
            <h3>ערכות צבעים ועיצוב לאפליקציה</h3>
            <div className="shop-grid wide">
              {SHOP_THEMES.map((th) => {
                const owned = (child.unlockedThemes || []).includes(th.id);
                const active = child.themeId === th.id;
                const canAfford = child.coins >= th.price;
                return (
                  <div key={th.id} className={`shop-card theme-shop-card ${active ? 'equipped' : ''}`}>
                    <div className="theme-swatches" aria-label={`גווני הערכה ${th.name}`}>
                      {th.previewColors.map((c, idx) => (
                        <span key={idx} className="swatch-dot" style={{ backgroundColor: c }} title={c} />
                      ))}
                    </div>
                    <h4>{th.name}</h4>
                    <p className="shop-desc">{th.desc}</p>
                    <button
                      type="button"
                      className={`btn btn-sm ${active ? 'btn-soft' : owned || canAfford ? 'btn-primary' : 'btn-outline'}`}
                      disabled={!owned && !canAfford}
                      onClick={() => buyOrEquipTheme(th.id, th.price)}
                    >
                      {active ? (
                        <>
                          <Check size={15} /> ערכה פעילה
                        </>
                      ) : owned ? (
                        g(child, 'הפעל ערכה', 'הפעילי ערכה')
                      ) : canAfford ? (
                        `${g(child, 'קנה', 'קני')} · 🪙 ${th.price}`
                      ) : (
                        <>
                          <Lock size={14} /> 🪙 {th.price}
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 5: GENDER-SPECIFIC BADGES */}
        {tab === 'badges' && (
          <section className="card-panel">
            <h3>ארון המדליות של {child.name} (הישגי התמדה וסקרנות)</h3>
            <div className="badges-grid">
              {BADGE_DEFS.map((b) => {
                const earned = (child.badges || []).includes(b.id);
                const display = getBadgeForChild(b, child);
                return (
                  <div key={b.id} className={`badge-card ${earned ? 'earned' : 'locked'}`}>
                    <div className="badge-icon">{b.icon}</div>
                    <h4>{display.name}</h4>
                    <p>{display.desc}</p>
                    <span className="badge-status">{earned ? '✓ הושג!' : 'בדרך...'}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
};
