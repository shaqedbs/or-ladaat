import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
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
  Smile,
  Trophy,
  Volume2,
  VolumeX,
  Wand2,
} from 'lucide-react';
import {
  BASE_STATIONS,
  GAME_UPGRADES_CATALOG,
  getAvatarsForChild,
  getBadgeForChild,
  getBadgesCatalogForChild,
  getChildAgeTier,
  getHeroGamePerk,
  getItemSpeechForChild,
  getPetCheers,
  getPetStage,
  getScenesForChild,
  getSmileyById,
  getSmileysForChild,
  getWorldItemsForChild,
  getWorldRank,
  PET_CATALOG,
  SHOP_FRAMES,
  SHOP_THEMES,
  SMILEY_ALBUM_MILESTONES,
  WORLD_EFFECTS,
  WORLD_ITEMS,
  type BadgeActionRoute,
  type GameUpgradeKey,
} from '../data/shopItems';
import type { ChildProfile, PetCompanion, ThemeId, WorldEffectId, WorldSceneId } from '../types';
import { g, todayIso } from '../utils/hebrew';
import { playSound, speakHebrew, stopSpeaking } from '../utils/sound';
import { ChildAvatar } from './Avatars';
import { SmileyBadge } from './SmileyBadge';
import { WorldCanvasGame, type CanvasGameStats } from './WorldCanvasGame';

interface WorldAndShopProps {
  child: ChildProfile;
  soundEnabled: boolean;
  onUpdateChild: (updater: (c: ChildProfile) => ChildProfile) => void;
  onBack: () => void;
  onSwitchChild: () => void;
  onOpenWritingStudio?: () => void;
  onOpenQuickGames?: () => void;
}

type ShopTab = 'world' | 'heroes' | 'smileys' | 'themes' | 'avatars' | 'badges';

const FEED_COST = 15;
const DAILY_MINIGAME_BONUS = 20;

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
  onOpenWritingStudio,
  onOpenQuickGames,
}) => {
  const tier = getChildAgeTier(child);
  const isSenior = tier === 'senior';
  const isKinder = tier === 'kinder';
  const isGirl = child.gender === 'female';

  const [tab, setTab] = useState<ShopTab>('world');
  const [speechBubble, setSpeechBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggingSmileyId, setDraggingSmileyId] = useState<string | null>(null);
  const [dragPreview, setDragPreview] = useState<{
    kind: 'item' | 'smiley';
    id: string;
    x: number;
    y: number;
  } | null>(null);
  const [petFeedback, setPetFeedback] = useState<string>('');
  const [smileyNotice, setSmileyNotice] = useState<string>('');
  const [itemFilter, setItemFilter] = useState<'all' | 'heroes' | 'space' | 'nature' | 'israel'>('all');
  const [lockNotice, setLockNotice] = useState<string>('');
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const dragMovedRef = useRef(false);
  const dragPreviewRef = useRef<{ kind: 'item' | 'smiley'; id: string; x: number; y: number } | null>(null);
  const bounceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (bounceTimerRef.current !== null) {
        window.clearTimeout(bounceTimerRef.current);
        bounceTimerRef.current = null;
      }
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (!soundEnabled) {
      stopSpeaking();
    }
  }, [soundEnabled]);

  // Girls' collectible Smileys & Stickers state
  const childSmileys = useMemo(() => (isGirl ? getSmileysForChild(child.id) : []), [isGirl, child.id]);
  const unlockedSmileys = useMemo(() => child.unlockedSmileys || [], [child.unlockedSmileys]);
  const placedSmileys = useMemo(() => child.placedSmileys || [], [child.placedSmileys]);
  const activeSmileyDef = useMemo(() => getSmileyById(child.activeSmileyId), [child.activeSmileyId]);

  // Per-child filtered Badges catalog (NO unreachable kindergarten badges for Hodaya/Eliav!)
  const childBadgesCatalog = useMemo(() => getBadgesCatalogForChild(child.id), [child.id]);
  const earnedChildBadgesCount = useMemo(
    () => childBadgesCatalog.filter((b) => (child.badges || []).includes(b.id)).length,
    [childBadgesCatalog, child.badges]
  );

  // 60-Second Interactive 3D Canvas Game state
  const [gameActive, setGameActive] = useState(false);
  const [gameResult, setGameResult] = useState<{
    score: number;
    starsCollected: number;
    companionCatches: number;
    maxCombo: number;
    isNewRecord: boolean;
    petGrowth: number;
    bonusCoins: number;
  } | null>(null);

  const selectTab = (next: ShopTab) => {
    if (next !== 'world' && gameActive) setGameActive(false);
    stopSpeaking();
    setTab(next);
  };

  // STRICT DAILY GOAL GATE: 60-second 3D game unlocks ONLY once the daily exercise goal is reached!
  const today = todayIso();
  const todayDone = child.todayDateIso === today ? child.todayExercises || 0 : 0;
  const dailyGoal = Math.max(1, child.dailyGoalCount || (isKinder ? 6 : 10));
  const remainingToUnlock = Math.max(0, dailyGoal - todayDone);
  const isGameUnlocked = remainingToUnlock === 0;
  const dailyGoalPct = Math.min(100, Math.round((todayDone / dailyGoal) * 100));

  // Strictly gender- & age-tailored worlds for THIS child!
  const childScenes = useMemo(() => getScenesForChild(child.id), [child.id]);
  const defaultSceneForChild: WorldSceneId =
    childScenes[0]?.id || (isSenior ? 'space-station' : isKinder ? 'israel-day' : 'kinneret-sunset');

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

  const gameUpgrades = useMemo(
    () => ({
      magnet: child.gameUpgrades?.magnet || 0,
      shield: child.gameUpgrades?.shield || 0,
      speed: child.gameUpgrades?.speed || 0,
      multiplier: child.gameUpgrades?.multiplier || 0,
    }),
    [child.gameUpgrades]
  );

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
  const remainingPetGrowth = petInfo.next ? Math.max(0, petInfo.next.minXp - pet.xp) : 0;
  const petDashIntervalSec = Math.max(2.0, 4.8 - petInfo.stageIdx * 0.8).toFixed(1);

  // Rank progression based on real upgrades, heroes, stations, smileys, and companion growth
  const progressScore = useMemo(() => {
    let p =
      50 +
      Math.round((pet.xp || 0) * 0.6) +
      (child.unlockedWorldItems?.length || 0) * 18 +
      unlockedSmileys.length * 16;
    const heroCount = (child.unlockedAvatars || []).filter((id) => id.startsWith('hero-')).length;
    p += heroCount * 55;
    p += (gameUpgrades.magnet + gameUpgrades.shield + gameUpgrades.speed + gameUpgrades.multiplier) * 45;
    for (const st of tierStations) {
      const lvl = baseStations[st.id] || 0;
      if (lvl >= 1) p += st.powerPerLevel[Math.min(2, lvl - 1)];
    }
    return p;
  }, [pet.xp, child.unlockedWorldItems, unlockedSmileys.length, child.unlockedAvatars, gameUpgrades, tierStations, baseStations]);

  const rankInfo = getWorldRank(progressScore, tier);

  // Real Gameplay Stats combining Game Upgrades + Base Stations + Equipped Hero Perk + Companion + Active Smiley!
  // STRICTLY CAPPED AT 60 SECONDS MAX so the bonus game stays fun & secondary to learning!
  const equippedHeroPerk = useMemo(() => getHeroGamePerk(child.avatarId), [child.avatarId]);
  const stationLaserLvl = (baseStations['hq-shield'] || 0) + (baseStations['hq-launcher'] || 0);
  const stationShieldBonus = (baseStations['hq-shield'] || 0) >= 1 ? 1 : 0;
  const stationMagnetBonus = (baseStations['sanct-observatory'] || 0) * 20;
  const stationRareLvl =
    (baseStations['hq-radar'] || 0) +
    (baseStations['sanct-greenhouse'] || 0) +
    (baseStations['kinder-rainbow-arch'] || 0) +
    (baseStations['kinder-cottage'] || 0);
  const stationMultLvl =
    (baseStations['hq-vault'] || 0) +
    (baseStations['hq-launcher'] || 0) +
    (baseStations['sanct-studio'] || 0) +
    (baseStations['sanct-observatory'] || 0) +
    (baseStations['sanct-harp'] || 0) +
    (baseStations['kinder-cottage'] || 0) +
    (baseStations['kinder-carousel'] || 0);

  const canvasStats: CanvasGameStats = useMemo(() => {
    const magnetBase =
      gameUpgrades.magnet === 3 ? 210 : gameUpgrades.magnet === 2 ? 150 : gameUpgrades.magnet === 1 ? 95 : 0;
    const magnetRadius = magnetBase + stationMagnetBonus + (equippedHeroPerk?.bonusMagnet || 0);
    const startShields = (isKinder ? 0 : gameUpgrades.shield + stationShieldBonus) + (equippedHeroPerk?.bonusShield || 0);
    const speedBase =
      gameUpgrades.speed === 3 ? 1.52 : gameUpgrades.speed === 2 ? 1.35 : gameUpgrades.speed === 1 ? 1.18 : 1.0;
    const speedMult = speedBase + (equippedHeroPerk?.bonusSpeed || 0);
    const multBase =
      gameUpgrades.multiplier === 3 ? 1.85 : gameUpgrades.multiplier === 2 ? 1.5 : gameUpgrades.multiplier === 1 ? 1.25 : 1.0;
    const smileyTinyBonus = activeSmileyDef ? 0.05 : 0;
    const scoreMult = Number(
      (multBase + (equippedHeroPerk?.bonusMult || 0) + stationMultLvl * 0.08 + smileyTinyBonus).toFixed(2)
    );
    const goldChance = Math.min(0.68, 0.25 + stationRareLvl * 0.08 + (isKinder ? gameUpgrades.shield * 0.06 : 0));
    const laserRateBonus = (equippedHeroPerk?.bonusLaserRate || 0) + stationLaserLvl * 0.12;

    return {
      magnetRadius,
      startShields,
      speedMult,
      scoreMult,
      durationSec: 60, // Strictly 1 minute max!
      goldChance,
      laserRateBonus,
      petEmoji: petInfo.current.emoji,
      petName: pet.name,
      petStageIdx: petInfo.stageIdx,
      heroPerkLabel: equippedHeroPerk?.label,
      equippedSmileyEmoji: activeSmileyDef?.faceEmoji,
      equippedSmileyColor: activeSmileyDef?.bgFrom,
    };
  }, [
    gameUpgrades,
    equippedHeroPerk,
    isKinder,
    stationMagnetBonus,
    stationShieldBonus,
    stationMultLvl,
    stationRareLvl,
    stationLaserLvl,
    activeSmileyDef,
    petInfo.current.emoji,
    petInfo.stageIdx,
    pet.name,
  ]);

  const triggerBubble = (id: string, text: string, x: number, y: number, magical = false) => {
    setBouncingId(id);
    setSpeechBubble({ text, x: Math.max(18, Math.min(82, x)), y: Math.max(16, y - 14) });
    playSound(magical ? 'magic' : 'pop', soundEnabled);
    if (isKinder && soundEnabled) {
      speakHebrew(text, false);
    }
    if (bounceTimerRef.current !== null) {
      window.clearTimeout(bounceTimerRef.current);
    }
    bounceTimerRef.current = window.setTimeout(() => {
      bounceTimerRef.current = null;
      setBouncingId((curr) => (curr === id ? null : curr));
    }, 600);
  };

  // ---------- 60-SECOND 3D CANVAS GAME LIFECYCLE ----------
  const handleStartCanvasGame = () => {
    if (!isGameUnlocked) {
      playSound('gentle-try', soundEnabled);
      const msg = g(
        child,
        `🔒 עוד ${remainingToUnlock} תרגילים להשלמת היעד היומי (${todayDone}/${dailyGoal}) — ומיד נפתח לך משחק ה-3D של 60 שניות!`,
        `🔒 עוד ${remainingToUnlock} תרגילים להשלמת היעד היומי (${todayDone}/${dailyGoal}) — ומיד נפתח לך משחק ה-3D של 60 שניות!`
      );
      setLockNotice(msg);
      if (isKinder && soundEnabled) {
        speakHebrew(`עוד ${remainingToUnlock} תרגילים קצרים ונפתח לך את משחק הבועות הקסום!`);
      }
      return;
    }
    setLockNotice('');
    setGameResult(null);
    setSpeechBubble(null);
    setTab('world');
    setGameActive(true);
    playSound('magic', soundEnabled);
    if (isKinder && soundEnabled) {
      speakHebrew('משחק הבועות התלת ממדי מתחיל! לחצי על הבועות והכוכבים למשך דקה אחת!');
    }
  };

  const handleFinishCanvasGame = useCallback(
    (res: { score: number; starsCollected: number; companionCatches: number; maxCombo: number }) => {
      setGameActive(false);
      const prevHigh = child.worldHighScore || 0;
      const isNewRecord = res.score > prevHigh;
      const petGrowth = Math.max(12, Math.min(45, Math.round(res.score / 18) + 10));
      const todayStr = todayIso();
      const canClaimDailyBonus = child.worldMiniGameDateIso !== todayStr && res.score >= 30;
      const bonusCoins = canClaimDailyBonus ? DAILY_MINIGAME_BONUS : 0;

      playSound('celebrate', soundEnabled);
      if (isKinder && soundEnabled) {
        speakHebrew(`וואו תהילה! איזה יופי שיחקת! צברת ${res.score} נקודות!`);
      }

      setGameResult({
        ...res,
        isNewRecord,
        petGrowth,
        bonusCoins,
      });

      onUpdateChild((c) => {
        const curPet = c.pet || pet;
        const nextGrowth = (curPet.xp || 0) + petGrowth;
        const nextBadges = new Set(c.badges || []);
        if (nextGrowth >= 40) nextBadges.add('badge-pet-evolve');
        if (res.score >= 200) nextBadges.add('badge-canvas-champ');
        const claimNow = c.worldMiniGameDateIso !== todayStr && res.score >= 30;
        const awardedCoins = claimNow ? DAILY_MINIGAME_BONUS : 0;
        return {
          ...c,
          coins: c.coins + awardedCoins,
          totalCoinsEarned: c.totalCoinsEarned + awardedCoins,
          worldHighScore: Math.max(c.worldHighScore || 0, res.score),
          worldMiniGameDateIso: claimNow ? todayStr : c.worldMiniGameDateIso || null,
          pet: {
            ...curPet,
            xp: nextGrowth,
            happiness: Math.min(100, (curPet.happiness || 80) + 12),
          },
          badges: Array.from(nextBadges),
          updatedAt: Date.now(),
        };
      });
    },
    [child.worldHighScore, child.worldMiniGameDateIso, isKinder, onUpdateChild, pet, soundEnabled]
  );

  // ---------- GAME UPGRADES SHOP ----------
  const buyGameUpgrade = (key: GameUpgradeKey, nextLvl: number, cost: number, label: string) => {
    if (child.coins < cost) return;
    playSound('celebrate', soundEnabled);
    onUpdateChild((c) => {
      const curLvl = c.gameUpgrades?.[key] || 0;
      if (c.coins < cost || curLvl >= nextLvl) return c;
      return {
        ...c,
        coins: c.coins - cost,
        gameUpgrades: {
          magnet: c.gameUpgrades?.magnet || 0,
          shield: c.gameUpgrades?.shield || 0,
          speed: c.gameUpgrades?.speed || 0,
          multiplier: c.gameUpgrades?.multiplier || 0,
          [key]: nextLvl,
        },
        badges: !c.badges.includes('badge-collector') ? [...c.badges, 'badge-collector'] : c.badges,
        updatedAt: Date.now(),
      };
    });
    triggerBubble(`upg-${key}`, `⚡ שודרג: ${label} — פעיל מעכשיו במשחק ה-60 שניות!`, 50, 44, true);
  };

  // ---------- STATION UPGRADES ----------
  const upgradeStation = (stationId: string, nextLevel: number, cost: number, label: string) => {
    if (child.coins < cost) return;
    playSound('celebrate', soundEnabled);
    onUpdateChild((c) => {
      const curLvl = c.baseStations?.[stationId] || 0;
      if (c.coins < cost || curLvl >= nextLevel) return c;
      return {
        ...c,
        coins: c.coins - cost,
        baseStations: {
          ...(c.baseStations || {}),
          [stationId]: nextLevel,
        },
        badges: !c.badges.includes('badge-collector') ? [...c.badges, 'badge-collector'] : c.badges,
        updatedAt: Date.now(),
      };
    });
    triggerBubble(stationId, `⚡ נבנה ושודרג: ${label} (רמה ${nextLevel})!`, 50, 48, true);
  };

  // ---------- DRAG & TAP WORLD ITEMS & GIRLS' SMILEY STICKERS (Commit once on release!) ----------
  const commitActiveDrag = () => {
    const preview = dragPreviewRef.current;
    dragPreviewRef.current = null;
    setDragPreview(null);
    setDraggingId(null);
    setDraggingSmileyId(null);
    if (!preview || !dragMovedRef.current) return false;
    if (preview.kind === 'item') {
      onUpdateChild((c) => ({
        ...c,
        placedWorldItems: (c.placedWorldItems || []).map((p) =>
          p.itemId === preview.id ? { ...p, x: preview.x, y: preview.y } : p
        ),
        updatedAt: Date.now(),
      }));
    } else {
      onUpdateChild((c) => ({
        ...c,
        placedSmileys: (c.placedSmileys || []).map((p) =>
          p.smileyId === preview.id ? { ...p, x: preview.x, y: preview.y } : p
        ),
        updatedAt: Date.now(),
      }));
    }
    playSound('click', soundEnabled);
    return true;
  };

  const handleWorldItemPointerDown = (e: React.PointerEvent, itemId: string) => {
    if (gameActive) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingId(itemId);
    dragMovedRef.current = false;
    dragPreviewRef.current = null;
    setDragPreview(null);
  };

  const handleSmileyPointerDown = (e: React.PointerEvent, smileyId: string) => {
    if (gameActive) return;
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingSmileyId(smileyId);
    dragMovedRef.current = false;
    dragPreviewRef.current = null;
    setDragPreview(null);
  };

  const handleWorldPointerMove = (e: React.PointerEvent) => {
    if ((!draggingId && !draggingSmileyId) || !sceneRef.current || gameActive) return;
    const rect = sceneRef.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(14, Math.min(86, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    dragMovedRef.current = true;
    const nextPreview = draggingId
      ? { kind: 'item' as const, id: draggingId, x, y }
      : { kind: 'smiley' as const, id: draggingSmileyId!, x, y };
    dragPreviewRef.current = nextPreview;
    setDragPreview(nextPreview);
  };

  const handleWorldItemPointerUp = (itemId: string, x: number, y: number) => {
    const committed = commitActiveDrag();
    if (committed) return;
    const def = WORLD_ITEMS.find((w) => w.id === itemId);
    if (def && def.speechLines.length) {
      const line = getItemSpeechForChild(def, child);
      triggerBubble(itemId, `${def.name}: ${line}`, x, y, def.category === 'heroes' || def.category === 'space');
    }
  };

  const handleSmileyPointerUp = (smileyId: string, x: number, y: number) => {
    const committed = commitActiveDrag();
    if (committed) return;
    const def = getSmileyById(smileyId);
    if (def) {
      triggerBubble(`sm-${smileyId}`, `${def.name}: ${def.cheerLine}`, x, y, true);
    }
  };

  const buyOrEquipSmiley = (smileyId: string, price: number) => {
    const def = getSmileyById(smileyId);
    if (!def) return;
    const owned = unlockedSmileys.includes(smileyId);
    if (owned) {
      const isAlreadyActive = child.activeSmileyId === smileyId;
      playSound('pop', soundEnabled);
      onUpdateChild((c) => ({
        ...c,
        activeSmileyId: isAlreadyActive ? '' : smileyId,
        updatedAt: Date.now(),
      }));
      setSmileyNotice(
        isAlreadyActive
          ? `הסמיילי "${def.name}" הוסר מהפרופיל (נשאר שמור באלבום שלך!).`
          : `✨ הסמיילי "${def.name}" פעיל עכשיו ליד השם שלך ובמשחק ה-60 שניות!`
      );
      return;
    }

    if (child.coins < price) return;
    const nextCount = unlockedSmileys.length + 1;
    const milestoneHit = SMILEY_ALBUM_MILESTONES.find((m) => m.count === nextCount);

    playSound('celebrate', soundEnabled);
    onUpdateChild((c) => {
      const curUnlocked = c.unlockedSmileys || [];
      if (curUnlocked.includes(smileyId) || c.coins < price) return c;
      const nextUnlocked = Array.from(new Set([...curUnlocked, smileyId]));
      const hitNow = SMILEY_ALBUM_MILESTONES.find((m) => m.count === nextUnlocked.length);
      const bonusCoins = hitNow ? hitNow.bonusCoins : 0;
      const nextPlaced = c.placedSmileys || [];
      const autoPlace =
        nextPlaced.length < 6 && !nextPlaced.some((p) => p.smileyId === smileyId)
          ? [...nextPlaced, { smileyId, x: 18 + ((nextPlaced.length * 14) % 66), y: 22 + ((nextPlaced.length * 11) % 34) }]
          : nextPlaced;
      const nextBadges = new Set(c.badges || []);
      if (nextUnlocked.length >= 4) nextBadges.add('badge-smiley-collector');
      if (nextUnlocked.length >= 3) nextBadges.add('badge-collector');
      return {
        ...c,
        coins: c.coins - price + bonusCoins,
        totalCoinsEarned: c.totalCoinsEarned + bonusCoins,
        unlockedSmileys: nextUnlocked,
        activeSmileyId: smileyId,
        placedSmileys: autoPlace,
        badges: Array.from(nextBadges),
        updatedAt: Date.now(),
      };
    });

    const msg = milestoneHit
      ? `🎉 וואו! רכשת את "${def.name}" והשגת יעד אלבום: ${milestoneHit.label}`
      : `💖 איזה כיף! "${def.name}" נוסף לאלבום הסמיילים, לפרופיל ולעולם שלך!`;
    setSmileyNotice(msg);
    if (isKinder && soundEnabled) {
      speakHebrew(`איזה יופי תהילה! קנית את ${def.name}!`);
    }
  };

  const toggleStageSmiley = (smileyId: string) => {
    if (!unlockedSmileys.includes(smileyId)) return;
    playSound('click', soundEnabled);
    onUpdateChild((c) => {
      const cur = c.placedSmileys || [];
      const exists = cur.some((p) => p.smileyId === smileyId);
      return {
        ...c,
        placedSmileys: exists
          ? cur.filter((p) => p.smileyId !== smileyId)
          : [...cur, { smileyId, x: 22 + ((cur.length * 15) % 60), y: 24 + ((cur.length * 12) % 38) }],
        updatedAt: Date.now(),
      };
    });
  };

  const handleBadgeAction = (route?: BadgeActionRoute) => {
    if (!route) return;
    playSound('click', soundEnabled);
    stopSpeaking();
    if (route === 'writing') {
      if (onOpenWritingStudio) onOpenWritingStudio();
      else onBack();
    } else if (route === 'smileys') {
      selectTab('smileys');
    } else if (route === 'world') {
      selectTab('world');
    } else if (route === 'games') {
      if (onOpenQuickGames) onOpenQuickGames();
      else onBack();
    } else {
      onBack();
    }
  };

  const feedPet = () => {
    if (child.coins < FEED_COST) return;
    playSound('magic', soundEnabled);
    const previewGrowth = pet.xp + 25;
    const evolved = Boolean(petInfo.next && previewGrowth >= petInfo.next.minXp);
    onUpdateChild((c) => {
      if (c.coins < FEED_COST) return c;
      const curPet = c.pet || pet;
      const curStage = getPetStage(curPet);
      const nextGrowth = (curPet.xp || 0) + 25;
      const evolvedNow = Boolean(curStage.next && nextGrowth >= curStage.next.minXp);
      const badges =
        evolvedNow && !c.badges.includes('badge-pet-evolve') ? [...c.badges, 'badge-pet-evolve'] : c.badges;
      return {
        ...c,
        coins: c.coins - FEED_COST,
        pet: {
          ...curPet,
          xp: nextGrowth,
          happiness: Math.min(100, (curPet.happiness || 80) + 20),
          lastFedDateIso: todayIso(),
        },
        badges,
        updatedAt: Date.now(),
      };
    });
    const msg = evolved
      ? `🎉 וואו!! ${pet.name} התפתח לשלב חדש: ${petInfo.next!.label}!`
      : `🍎 טעים! ${pet.name} קיבל +25 נקודות צמיחה ומתחזק למשחק ה-60 שניות!`;
    setPetFeedback(msg);
    triggerBubble('pet-companion', msg, 50, 74, true);
  };

  const playWithPet = () => {
    const cheers = getPetCheers(petInfo.def, child.gender);
    const cheer = cheers[Math.floor(Math.random() * cheers.length)];
    onUpdateChild((c) => {
      const curPet = c.pet || pet;
      return {
        ...c,
        pet: {
          ...curPet,
          happiness: Math.min(100, (curPet.happiness || 80) + 8),
        },
        updatedAt: Date.now(),
      };
    });
    setPetFeedback(cheer);
    triggerBubble('pet-companion', cheer, 50, 74, false);
  };

  const switchPetKind = (petId: PetCompanion['petId']) => {
    const def = PET_CATALOG.find((p) => p.id === petId);
    if (!def) return;
    playSound('pop', soundEnabled);
    onUpdateChild((c) => {
      const curPet = c.pet || pet;
      return {
        ...c,
        pet: {
          ...curPet,
          petId,
          name: def.defaultNick,
        },
        updatedAt: Date.now(),
      };
    });
    setPetFeedback(`איזה כיף! ${def.defaultNick} הצטרף אליך כחבר המלווה בעולם ובמשחק!`);
  };

  const buyOrEquipScene = (sceneId: WorldSceneId, price: number) => {
    if (unlockedScenes.includes(sceneId)) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, worldScene: sceneId, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('magic', soundEnabled);
    onUpdateChild((c) => {
      const curUnlocked = c.unlockedScenes || [defaultSceneForChild];
      if (curUnlocked.includes(sceneId)) {
        return { ...c, worldScene: sceneId, updatedAt: Date.now() };
      }
      if (c.coins < price) return c;
      return {
        ...c,
        coins: c.coins - price,
        worldScene: sceneId,
        unlockedScenes: Array.from(new Set([...curUnlocked, sceneId])),
        updatedAt: Date.now(),
      };
    });
  };

  const buyOrEquipEffect = (effectId: WorldEffectId, price: number) => {
    if (unlockedEffects.includes(effectId)) {
      playSound(effectId === 'none' ? 'click' : 'magic', soundEnabled);
      onUpdateChild((c) => ({ ...c, worldEffect: effectId, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('magic', soundEnabled);
    onUpdateChild((c) => {
      const curUnlocked = c.unlockedEffects || ['none'];
      if (curUnlocked.includes(effectId)) {
        return { ...c, worldEffect: effectId, updatedAt: Date.now() };
      }
      if (c.coins < price) return c;
      return {
        ...c,
        coins: c.coins - price,
        worldEffect: effectId,
        unlockedEffects: Array.from(new Set([...curUnlocked, effectId])),
        updatedAt: Date.now(),
      };
    });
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
      const curUnlocked = c.unlockedThemes || [];
      if (curUnlocked.includes(id)) {
        return { ...c, themeId: id, updatedAt: Date.now() };
      }
      if (c.coins < price) return c;
      const nextUnlocked = [...curUnlocked, id];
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
      const curUnlocked = c.unlockedAvatars || [];
      if (curUnlocked.includes(id)) {
        return { ...c, avatarId: id, updatedAt: Date.now() };
      }
      if (c.coins < price) return c;
      const badges =
        isHero && !c.badges.includes('badge-taryag-hero') ? [...c.badges, 'badge-taryag-hero'] : c.badges;
      return {
        ...c,
        coins: c.coins - price,
        avatarId: id,
        unlockedAvatars: [...curUnlocked, id],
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
    onUpdateChild((c) => {
      const curUnlocked = c.unlockedFrames || [];
      if (curUnlocked.includes(id)) {
        return { ...c, frameId: id, updatedAt: Date.now() };
      }
      if (c.coins < price) return c;
      return {
        ...c,
        coins: c.coins - price,
        frameId: id,
        unlockedFrames: [...curUnlocked, id],
        updatedAt: Date.now(),
      };
    });
  };

  const buyOrToggleWorldItem = (itemId: string, price: number, defaultX: number, defaultY: number) => {
    const owned = (child.unlockedWorldItems || []).includes(itemId);
    if (!owned) {
      if (child.coins < price) return;
      playSound('coin', soundEnabled);
      onUpdateChild((c) => {
        const curUnlocked = c.unlockedWorldItems || [];
        if (curUnlocked.includes(itemId) || c.coins < price) return c;
        return {
          ...c,
          coins: c.coins - price,
          unlockedWorldItems: [...curUnlocked, itemId],
          placedWorldItems: [...(c.placedWorldItems || []), { itemId, x: defaultX, y: defaultY }],
          badges:
            curUnlocked.length + 1 >= 5 && !c.badges.includes('badge-collector')
              ? [...c.badges, 'badge-collector']
              : c.badges,
          updatedAt: Date.now(),
        };
      });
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

  const gameTitle = isSenior
    ? `🚀 מסע שביטים בגלקסיה (${canvasStats.durationSec} שניות)`
    : isKinder
      ? `🫧 מְסִבַּת בּוּעוֹת הַקֶּסֶם (${canvasStats.durationSec} שניות)`
      : `🦋 מעוף הפרפרים בשמורת האור (${canvasStats.durationSec} שניות)`;

  const dailyBonusAvailable = child.worldMiniGameDateIso !== today;

  return (
    <div className={`subpage-wrap world-tier-${tier}`}>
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
          <ShoppingBag size={22} />
          <h1>{worldHeading}</h1>
        </div>
        <div className="topbar-nav-group">
          {isKinder && (
            <button
              type="button"
              className="btn btn-soft btn-sm"
              disabled={!soundEnabled}
              title={soundEnabled ? 'הקרא הסבר' : 'השמע מושתק'}
              onClick={() => {
                if (!soundEnabled) return;
                speakHebrew(
                  isGameUnlocked
                    ? 'איזה יופי תהילה! השלמת את המשימות של היום! עכשיו משחק הבועות הקסום פתוח עבורך לדקה שלמה!'
                    : `ברוכה הבאה לגן הקסום של תהילה! נשאר עוד ${remainingToUnlock} תרגילים קצרים ונפתח לך את משחק הבועות הקסום!`
                );
              }}
            >
              {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />} שִׁמְעִי
            </button>
          )}
          <span className="stat-chip coin-chip big">🪙 {child.coins} מטבעות</span>
        </div>
      </header>

      <main className="subpage-main">
        {/* AGE-TAILORED HUD BANNER — Clear Hebrew Game Abilities & Companion Status (ZERO XP / ZERO MYSTERY POWER) */}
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
              <Trophy size={16} />
              <span>שיא משחק: <strong>{child.worldHighScore || 0}</strong></span>
            </div>
            <div className="hud-stat-pill" title="יכולות פעילות במשחק ה-60 שניות">
              <span>🎮</span>
              <span>
                יכולות למשחק: <strong>🛡️{canvasStats.startShields} · 🧲{gameUpgrades.magnet} · ✨×{canvasStats.scoreMult}</strong>
              </span>
            </div>
            <div className="hud-stat-pill">
              <span>{petInfo.current.emoji}</span>
              <span>
                {pet.name} · <strong>שלב {petInfo.stageIdx + 1}/4 ({pet.xp} נק׳ צמיחה)</strong>
              </span>
            </div>
          </div>

          <button
            type="button"
            className={`btn btn-lg hud-play-btn ${
              !isGameUnlocked ? 'btn-soft is-locked-game' : gameActive ? 'btn-soft' : 'btn-accent'
            }`}
            onClick={gameActive ? () => setGameActive(false) : handleStartCanvasGame}
          >
            {!isGameUnlocked ? (
              <>
                <Lock size={18} /> נפתח אחרי היעד היומי ({todayDone}/{dailyGoal})
              </>
            ) : gameActive ? (
              <>⏹️ סגור משחק</>
            ) : (
              <>
                <Gamepad2 size={20} /> {g(child, 'שחק 60 שניות!', 'שחקי 60 שניות!')}
              </>
            )}
          </button>
        </section>

        {lockNotice && (
          <div className="game-locked-toast">
            <span>{lockNotice}</span>
            <button type="button" className="btn btn-primary btn-xs" onClick={onBack}>
              <BookOpen size={14} /> {g(child, 'חזור להשלים תרגילים', 'חזרי להשלים תרגילים')}
            </button>
          </div>
        )}

        {/* NAVIGATION TABS */}
        <div className="section-switch-bar wrap">
          <button type="button" className={`seg-btn ${tab === 'world' ? 'active' : ''}`} onClick={() => selectTab('world')}>
            {isSenior ? '🚀 מפקדת הבסיס ומשחק 3D' : isKinder ? '🦋 הַגָּן וּמִשְׂחַק הַבּוּעוֹת 3D' : '🌿 השמורה ומשחק 3D'}
          </button>
          <button type="button" className={`seg-btn ${tab === 'heroes' ? 'active' : ''}`} onClick={() => selectTab('heroes')}>
            <Shield size={16} />{' '}
            {isSenior ? 'גיבורי שליחי המצוות' : isKinder ? 'חֲבֵרוֹת הַגָּן' : 'גיבורות שליחות האור'}
          </button>
          {isGirl && (
            <button type="button" className={`seg-btn ${tab === 'smileys' ? 'active' : ''}`} onClick={() => selectTab('smileys')}>
              <Smile size={16} /> {isKinder ? `סְמַיְלִים (${unlockedSmileys.length}/${childSmileys.length})` : `סמיילים ומדבקות (${unlockedSmileys.length}/${childSmileys.length})`}
            </button>
          )}
          <button type="button" className={`seg-btn ${tab === 'avatars' ? 'active' : ''}`} onClick={() => selectTab('avatars')}>
            <Sparkles size={16} /> אווטארים ומסגרות
          </button>
          <button type="button" className={`seg-btn ${tab === 'themes' ? 'active' : ''}`} onClick={() => selectTab('themes')}>
            <Palette size={16} /> ערכות צבעים
          </button>
          <button type="button" className={`seg-btn ${tab === 'badges' ? 'active' : ''}`} onClick={() => selectTab('badges')}>
            <Award size={16} /> מדליות ({earnedChildBadgesCount}/{childBadgesCatalog.length})
          </button>
        </div>

        {/* TAB 1: HD WORLD STAGE + 60-SECOND 3D CANVAS GAME (DAILY GOAL GATED) + GAME UPGRADES + COMPANION */}
        {tab === 'world' && (
          <div className="world-layout">
            <section className="world-canvas-card hd-world-card">
              {gameActive ? (
                <WorldCanvasGame
                  tier={tier}
                  childName={child.name}
                  soundEnabled={soundEnabled}
                  stats={canvasStats}
                  onFinish={handleFinishCanvasGame}
                />
              ) : (
                <div
                  ref={sceneRef}
                  className={`world-scene world-scene-hd tier-${tier}`}
                  onPointerMove={handleWorldPointerMove}
                  onPointerUp={() => {
                    commitActiveDrag();
                  }}
                  onPointerCancel={() => {
                    commitActiveDrag();
                  }}
                  onClick={() => setSpeechBubble(null)}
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

                  {/* POST-GAME RESULT CELEBRATION OVERLAY */}
                  {gameResult && (
                    <div className="arcade-result-overlay" onClick={(e) => e.stopPropagation()}>
                      <div className="arcade-result-card">
                        <div className="arcade-result-icon">{gameResult.isNewRecord ? '🏆' : '🌟'}</div>
                        <h3>
                          {gameResult.isNewRecord
                            ? `שיא חדש ${child.name}!! ${gameResult.score} נקודות!`
                            : `כל הכבוד ${child.name}! ${gameResult.score} נקודות!`}
                        </h3>
                        <p className="muted-note" style={{ margin: '0 0 8px' }}>
                          תפסת {gameResult.starsCollected} פרסים · רצף מקסימלי ×{gameResult.maxCombo}
                          {gameResult.companionCatches > 0 &&
                            ` · ${petInfo.current.emoji} ${pet.name} תפס עבורך ${gameResult.companionCatches}!`}
                        </p>
                        <div className="arcade-rewards-row">
                          <span className="reward-chip">
                            {petInfo.current.emoji} +{gameResult.petGrowth} נקודות צמיחה לחבר המלווה
                          </span>
                          {gameResult.bonusCoins > 0 && (
                            <span className="reward-chip gold">🪙 +{gameResult.bonusCoins} בונוס יומי!</span>
                          )}
                        </div>
                        <div className="arcade-result-actions">
                          <button type="button" className="btn btn-primary" onClick={handleStartCanvasGame}>
                            <Play size={16} /> {g(child, 'שחק שוב (60 שניות)!', 'שחקי שוב (60 שניות)!')}
                          </button>
                          <button type="button" className="btn btn-soft" onClick={() => setGameResult(null)}>
                            {isSenior ? 'חזרה לבסיס' : isKinder ? 'חֲזָרָה לַגָּן' : 'חזרה לשמורה'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* BUILT UPGRADEABLE BASE STATIONS ON STAGE */}
                  {tierStations.map((st) => {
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
                          triggerBubble(st.id, `${st.levelNames[lvl - 1]} (רמה ${lvl}) — ${st.perk}`, st.x, st.y, true);
                        }}
                      >
                        <span className="station-node-icon">{st.icon}</span>
                        <span className="station-node-lvl">רמה {lvl}</span>
                      </button>
                    );
                  })}

                  {/* DRAGGABLE & TAP-TO-TALK WORLD ITEMS & ILLUSTRATED HERO SQUAD */}
                  {placedItems.map((p) => {
                    const def = WORLD_ITEMS.find((w) => w.id === p.itemId);
                    if (!def) return null;
                    if (def.allowedChildren && !def.allowedChildren.includes(child.id)) return null;
                    const isDragging = draggingId === p.itemId;
                    const isBouncing = bouncingId === p.itemId;
                    const liveX = dragPreview?.kind === 'item' && dragPreview.id === p.itemId ? dragPreview.x : p.x;
                    const liveY = dragPreview?.kind === 'item' && dragPreview.id === p.itemId ? dragPreview.y : p.y;
                    return (
                      <div
                        key={p.itemId}
                        className={`world-placed-item ${def.imageSrc ? 'has-hero-img hero-pedestal' : 'item-badge-node'} ${isDragging ? 'dragging' : ''} ${isBouncing ? 'bouncing' : ''}`}
                        style={{ left: `${liveX}%`, top: `${liveY}%` }}
                        title={`${def.name} — ${g(child, 'לחץ או גרור!', 'לחצי או גררי!')}`}
                        onPointerDown={(e) => handleWorldItemPointerDown(e, p.itemId)}
                        onPointerUp={() => handleWorldItemPointerUp(p.itemId, liveX, liveY)}
                        onPointerCancel={() => commitActiveDrag()}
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

                  {/* GIRLS' PINNED & DRAGGABLE COLLECTIBLE SMILEY STICKERS ON STAGE! */}
                  {isGirl &&
                    placedSmileys.map((ps) => {
                      const sDef = getSmileyById(ps.smileyId);
                      if (!sDef) return null;
                      const isDragging = draggingSmileyId === ps.smileyId;
                      const isBouncing = bouncingId === `sm-${ps.smileyId}`;
                      const liveX = dragPreview?.kind === 'smiley' && dragPreview.id === ps.smileyId ? dragPreview.x : ps.x;
                      const liveY = dragPreview?.kind === 'smiley' && dragPreview.id === ps.smileyId ? dragPreview.y : ps.y;
                      return (
                        <div
                          key={`stage-sm-${ps.smileyId}`}
                          className={`world-placed-item world-placed-smiley ${isDragging ? 'dragging' : ''} ${isBouncing ? 'bouncing' : ''}`}
                          style={{ left: `${liveX}%`, top: `${liveY}%` }}
                          title={`${sDef.name} — לחצי או גררי!`}
                          onPointerDown={(e) => handleSmileyPointerDown(e, ps.smileyId)}
                          onPointerUp={() => handleSmileyPointerUp(ps.smileyId, liveX, liveY)}
                          onPointerCancel={() => commitActiveDrag()}
                          onClick={(e) => e.stopPropagation()}
                        >
                          <SmileyBadge smiley={sDef} size={52} showTitleTooltip={false} />
                        </div>
                      );
                    })}

                  {/* COMPANION PET RIGHT ON THE ILLUSTRATED FLOOR */}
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

                  {/* LIVE SPEECH BUBBLE */}
                  {speechBubble && (
                    <div
                      className="world-speech-bubble"
                      style={{ left: `${speechBubble.x}%`, top: `${speechBubble.y}%` }}
                    >
                      {speechBubble.text}
                    </div>
                  )}

                  {/* BOTTOM ACTION STRIP ON STAGE */}
                  {!gameResult && (
                    <div className="world-stage-bottom-bar" onClick={(e) => e.stopPropagation()}>
                      <span className="stage-scene-label">
                        {activeSceneDef.emoji} {activeSceneDef.name}
                      </span>
                      <span className="stage-hint-mini">
                        {isSenior
                          ? 'גרור גיבורים ופריטים על הבמה · שדרג יכולות למשחק ה-60 שניות!'
                          : isKinder
                            ? '👆 לַחֲצִי עַל הַפַּרְפָּר אוֹ קַשְּׁטִי אֶת הַגָּן!'
                            : 'גררי חברות ופריטים על הבמה · שדרגי יכולות למשחק ה-60 שניות!'}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* DAILY-GOAL-GATED 60-SECOND GAME LAUNCH STRIP */}
              {!gameActive && (
                <div className={`world-arcade-strip ${isGameUnlocked ? 'unlocked' : 'locked'}`}>
                  <div style={{ flex: 1 }}>
                    <div className="arcade-strip-title-row">
                      <strong>{gameTitle}</strong>
                      {isGameUnlocked ? (
                        <span className="done-chip">🔓 פתוח למשחק היום!</span>
                      ) : (
                        <span className="locked-goal-chip">🔒 נפתח אחרי השלמת היעד היומי</span>
                      )}
                    </div>

                    {isGameUnlocked ? (
                      <p className="muted-note" style={{ margin: '4px 0 0' }}>
                        {g(
                          child,
                          `כל הכבוד שהשלמת את היעד היומי (${todayDone}/${dailyGoal})! שדרוגי החנות, הגיבור והחבר המלווה שלך פעילים בתוך המשחק!`,
                          `כל הכבוד שהשלמת את היעד היומי (${todayDone}/${dailyGoal})! שדרוגי החנות, הגיבורה והחבר המלווה שלך פעילים בתוך המשחק!`
                        )}
                        {dailyBonusAvailable && ` · 🎁 בונוס יומי זמין: +${DAILY_MINIGAME_BONUS} 🪙!`}
                      </p>
                    ) : (
                      <div className="game-locked-panel">
                        <p style={{ margin: '4px 0 6px' }}>
                          {g(
                            child,
                            `נשאר לך להשלים עוד ${remainingToUnlock} תרגילים מתוך ${dailyGoal} היום — וברגע שתסיים, משחק ה-60 שניות ייפתח מיד!`,
                            `נשאר לך להשלים עוד ${remainingToUnlock} תרגילים מתוך ${dailyGoal} היום — וברגע שתסיימי, משחק ה-60 שניות ייפתח מיד!`
                          )}
                        </p>
                        <div className="progress-track">
                          <div className="progress-fill" style={{ width: `${dailyGoalPct}%` }} />
                        </div>
                        <small className="muted-note">
                          התקדמות היום: {todayDone} מתוך {dailyGoal} תרגילים ({dailyGoalPct}%) · אפשר בינתיים לקנות שדרוגים בחנות!
                        </small>
                      </div>
                    )}
                  </div>

                  {isGameUnlocked ? (
                    <button type="button" className="btn btn-primary btn-lg" onClick={handleStartCanvasGame}>
                      <Play size={18} /> {g(child, 'התחל משחק 60 שניות!', 'התחילי משחק 60 שניות!')}
                    </button>
                  ) : (
                    <button type="button" className="btn btn-primary" onClick={onBack}>
                      <BookOpen size={17} /> {g(child, 'חזור להשלים את היעד היומי', 'חזרי להשלים את היעד היומי')}
                    </button>
                  )}
                </div>
              )}
            </section>

            {/* REAL GAME-LINKED ABILITY UPGRADES SHOP (DIRECTLY POWERS THE 60-SECOND CANVAS GAME!) */}
            <section className="card-panel">
              <div className="section-intro-row" style={{ marginBottom: 12 }}>
                <div>
                  <h3>🎮 שדרוגי יכולות למשחק ה-60 שניות (רמות 1–3)</h3>
                  <p className="muted-note" style={{ margin: 0 }}>
                    כל שדרוג שרוכשים כאן עובד בפועל בתוך משחק ה-60 שניות ועוזר לשבור שיאים גבוהים יותר!
                  </p>
                </div>
                {equippedHeroPerk && (
                  <span className="hero-active-perk-chip">כוח דמות פעילה: {equippedHeroPerk.label}</span>
                )}
              </div>

              <div className="game-upgrades-grid">
                {GAME_UPGRADES_CATALOG.map((upg) => {
                  const curLvl = gameUpgrades[upg.key] || 0;
                  const isMax = curLvl >= 3;
                  const nextLvl = curLvl + 1;
                  const cost = !isMax ? upg.costs[curLvl] : 0;
                  const canAfford = child.coins >= cost;

                  return (
                    <div key={upg.key} className={`station-card game-upg-card ${curLvl > 0 ? 'built' : ''} ${isMax ? 'maxed' : ''}`}>
                      <div className="station-card-top">
                        <span className="station-card-icon">{upg.icon}</span>
                        <div className="station-stars">
                          {[1, 2, 3].map((n) => (
                            <span key={n} className={`lvl-pip ${n <= curLvl ? 'lit' : ''}`}>
                              ★
                            </span>
                          ))}
                        </div>
                      </div>
                      <h4>{upg.name}</h4>
                      <p className="station-desc">{upg.desc}</p>
                      <div className="station-perk">
                        {curLvl > 0 ? `✓ פעיל כעת: ${upg.levelLabels[curLvl - 1]}` : `רמה 1 תיתן: ${upg.levelLabels[0]}`}
                      </div>
                      <button
                        type="button"
                        className={`btn btn-sm ${isMax ? 'btn-soft' : canAfford ? 'btn-primary' : 'btn-outline'}`}
                        disabled={isMax || !canAfford}
                        onClick={() => buyGameUpgrade(upg.key, nextLvl, cost, `${upg.name} (${upg.levelLabels[curLvl]})`)}
                      >
                        {isMax ? (
                          <>
                            <Check size={15} /> רמה מקסימלית (3/3)
                          </>
                        ) : canAfford ? (
                          <>
                            {curLvl === 0
                              ? g(child, '⚡ הפעל שדרוג', '⚡ הפעילי שדרוג')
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
                      ? 'כל עמדה שאתה בונה מופיעה על המפה, מעלה את דרגת המפקד ומוסיפה זמן ובונוסים במשחק ה-60 שניות!'
                      : isKinder
                        ? 'כָּל פִּינָּה שֶׁבּוֹנִים מוֹסִיפָה קֶסֶם וּבוּעוֹת לַגָּן!'
                        : 'כל פינה שאת בונה מופיעה בשמורה ומוסיפה זמן, פרחים נדירים ובונוס ניקוד במשחק ה-60 שניות!'}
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
                            disabled={!soundEnabled}
                            title={soundEnabled ? `הקרא ${st.name}` : 'השמע מושתק'}
                            onClick={() => {
                              if (!soundEnabled) return;
                              speakHebrew(`${st.name}. ${st.desc}`);
                            }}
                            aria-label={soundEnabled ? `הקרא ${st.name}` : 'השמע מושתק'}
                          >
                            {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
                          </button>
                        )}
                      </div>
                      <h4>{curLvl > 0 ? st.levelNames[curLvl - 1] : st.name}</h4>
                      <p className="station-desc">{st.desc}</p>
                      <div className="station-perk">🎮 {st.perk}</div>
                      <button
                        type="button"
                        className={`btn btn-sm ${isMax ? 'btn-soft' : canAfford ? 'btn-primary' : 'btn-outline'}`}
                        disabled={isMax || !canAfford}
                        onClick={() => upgradeStation(st.id, nextLvl, cost, nextName)}
                      >
                        {isMax ? (
                          <>
                            <Check size={15} /> רמה מקסימלית (3/3)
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

            {/* PURE-HEBREW COMPANION (חבר מלווה — CLEAR STAGES & REAL IN-GAME ROLE!) + HD SCENES */}
            <section className="world-interactive-grid">
              <div className="card-panel pet-care-card">
                <div className="pet-care-head">
                  <span className="pet-care-avatar">{petInfo.current.emoji}</span>
                  <div>
                    <h3>חבר מלווה: {pet.name}</h3>
                    <div className="muted-note">
                      שלב {petInfo.stageIdx + 1} מתוך 4: <strong>{petInfo.current.label}</strong> · {pet.xp} נקודות צמיחה
                    </div>
                  </div>
                </div>

                <div className="companion-role-box">
                  🎮 <strong>התפקיד של {pet.name} במשחק ה-60 שניות:</strong> עף לצידך ותופס עבורך כוכבים אוטומטית כל{' '}
                  <strong>{petDashIntervalSec} שניות</strong>! ככל שהוא מתפתח לשלבים הבאים, הוא תופס מהר יותר!
                </div>

                {petInfo.next ? (
                  <div className="pet-xp-wrap">
                    <div className="pet-xp-label">
                      <span>
                        השדרוג הבא (שלב {petInfo.stageIdx + 2}/4): {petInfo.next.emoji} <strong>{petInfo.next.label}</strong>
                      </span>
                      <span>
                        עוד <strong>{remainingPetGrowth}</strong> נקודות צמיחה!
                      </span>
                    </div>
                    <div className="progress-track">
                      <div
                        className="progress-fill"
                        style={{ width: `${Math.min(100, Math.round((pet.xp / petInfo.next.minXp) * 100))}%` }}
                      />
                    </div>
                    <small className="muted-note">
                      {pet.xp} מתוך {petInfo.next.minXp} נקודות צמיחה (מקבלים בכל תרגול, במשחק ה-60 שניות ובהאכלה!)
                    </small>
                  </div>
                ) : (
                  <div className="done-chip">👑 {pet.name} הגיע לשלב האגדי הגבוה ביותר (4 מתוך 4)!</div>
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
                    🍎 {g(child, 'האכל וגדל', 'האכילי וגדלי')} (+25 נקודות צמיחה · 🪙 {FEED_COST})
                  </button>
                </div>

                {petFeedback && <div className="pet-feedback-note">{petFeedback}</div>}

                <div className="pet-switch-strip">
                  <span>{g(child, 'החלף חבר מלווה:', 'החליפי חבר מלווה:')}</span>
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

        {/* TAB 2: GENDER- & AGE-TAILORED ILLUSTRATED HEROES WITH REAL 60s GAME PERKS */}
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
                  ? 'כל גיבור שתבחר כדמות הפעילה שלך מעניק יכולת מיוחדת אמיתית בתוך משחק ה-60 שניות!'
                  : isKinder
                    ? 'כָּל חֲבֵרָה שֶׁתִּבְחֲרִי נוֹתֶנֶת כֹּחַ קֶסֶם מְיֻחָד בְּמִשְׂחַק הַבּוּעוֹת!'
                    : 'כל גיבורה שתבחרי כדמות הפעילה שלך מעניקה יכולת מיוחדת אמיתית בתוך משחק ה-60 שניות!'}
              </p>
              <div className="heroes-showcase-grid">
                {heroAvatars.map((av) => {
                  const owned = (child.unlockedAvatars || []).includes(av.id);
                  const active = child.avatarId === av.id;
                  const canAfford = child.coins >= av.price;
                  const rarity = rarityForPrice(av.price);
                  const perk = getHeroGamePerk(av.id);
                  const pctToBuy = Math.min(100, Math.round((child.coins / Math.max(1, av.price)) * 100));
                  return (
                    <div
                      key={av.id}
                      className={`hero-shop-card ${rarity.cls} ${active ? 'equipped' : ''} ${!owned ? 'locked' : ''}`}
                    >
                      <div className="hero-card-art-wrap">
                        <img src={av.imageSrc} alt={av.name} className="hero-card-art" />
                        <span className={`hero-price-pill ${rarity.cls}`}>
                          {owned ? '✓ נפתח!' : `${rarity.label} · 🪙 ${av.price}`}
                        </span>
                      </div>
                      <h4>{av.name}</h4>
                      {av.title && <p className="hero-card-sub">{av.title}</p>}
                      {perk && <div className="hero-game-perk-tag">🎮 {perk.label}</div>}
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

        {/* TAB: GIRLS' COLLECTIBLE SHAPED SMILEYS & STICKERS SHOP + ALBUM (HODAYA & TEHILA) */}
        {tab === 'smileys' && isGirl && (
          <div className="games-stack">
            <section className="card-panel smiley-album-banner">
              <div className="section-intro-row">
                <div>
                  <h2 style={{ margin: 0 }}>
                    {isKinder
                      ? '😊 חֲנוּת וְאַלְבּוֹם הַסְּמַיְלִים שֶׁל תְּהִילָּה!'
                      : `😊 חנות ואלבום הסמיילים המעוצבים של ${child.name}`}
                  </h2>
                  <p className="muted-note" style={{ margin: '4px 0 0' }}>
                    {isKinder
                      ? 'קְנִי סְמַיְלִים בְּצוּרוֹת שֶׁל לֵב, כּוֹכָב, פֶּרַח וְעָנָן! הֵם מוֹפִיעִים בַּגָּן, לְיַד הַשֵּׁם וּבְמִשְׂחַק הַבּוּעוֹת!'
                      : 'רכשי במטבעות סמיילים ומדבקות בצורות מיוחדות (לב, כוכב, פרח, פרפר, יהלום וכתר)! הסמיילי הפעיל מופיע ליד השם שלך, מוסיף בונוס +5% במשחק ה-3D, וניתן להדביק אותם ישירות בעולם האישי שלך!'}
                  </p>
                </div>
                {activeSmileyDef ? (
                  <div className="active-smiley-preview-pill">
                    <SmileyBadge smiley={activeSmileyDef} size={46} />
                    <div>
                      <small>הסמיילי הפעיל שלך</small>
                      <strong>{activeSmileyDef.name}</strong>
                    </div>
                  </div>
                ) : (
                  <span className="stat-chip">📖 באלבום: {unlockedSmileys.length} / {childSmileys.length}</span>
                )}
              </div>

              {/* Milestone Rewards Progress Track */}
              <div className="smiley-milestones-row">
                {SMILEY_ALBUM_MILESTONES.map((ms) => {
                  const reached = unlockedSmileys.length >= ms.count;
                  return (
                    <div key={ms.count} className={`smiley-milestone-chip ${reached ? 'reached' : ''}`}>
                      <span>{reached ? '✅' : '🎁'}</span>
                      <div>
                        <strong>{ms.count} סמיילים</strong>
                        <small>{ms.label}</small>
                      </div>
                    </div>
                  );
                })}
              </div>

              {smileyNotice && <div className="info-banner" style={{ marginTop: 10 }}>{smileyNotice}</div>}
            </section>

            {/* SHOP GRID OF 16 SHAPED SMILEYS */}
            <section className="card-panel">
              <h3>💖 קטלוג הסמיילים והמדבקות ({unlockedSmileys.length} מתוך {childSmileys.length} נאספו)</h3>
              <div className="shop-grid smileys-shop-grid">
                {childSmileys.map((sm) => {
                  const owned = unlockedSmileys.includes(sm.id);
                  const active = child.activeSmileyId === sm.id;
                  const onStage = placedSmileys.some((p) => p.smileyId === sm.id);
                  const canAfford = child.coins >= sm.price;
                  const rarity = rarityForPrice(sm.price);
                  return (
                    <div
                      key={sm.id}
                      className={`shop-card smiley-shop-card ${rarity.cls} ${active ? 'equipped' : ''} ${!owned ? 'locked-smiley' : ''}`}
                    >
                      <span className="smiley-shape-pill">{sm.shapeLabelHe}</span>
                      <div className="smiley-card-art">
                        <SmileyBadge smiley={sm} size={74} showTitleTooltip={false} />
                      </div>
                      <h4>{sm.name}</h4>
                      <div className="smiley-card-actions">
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            active ? 'btn-soft' : owned || canAfford ? 'btn-primary' : 'btn-outline'
                          }`}
                          disabled={!owned && !canAfford}
                          onClick={() => buyOrEquipSmiley(sm.id, sm.price)}
                        >
                          {active ? (
                            <>
                              <Check size={14} /> פעיל בפרופיל
                            </>
                          ) : owned ? (
                            '✨ שימי ליד השם'
                          ) : canAfford ? (
                            `קני · 🪙 ${sm.price}`
                          ) : (
                            <>
                              <Lock size={13} /> 🪙 {sm.price}
                            </>
                          )}
                        </button>
                        {owned && (
                          <button
                            type="button"
                            className={`btn btn-xs ${onStage ? 'btn-soft' : 'btn-outline'}`}
                            onClick={() => toggleStageSmiley(sm.id)}
                          >
                            {onStage ? '✓ מודבק בעולם' : '📌 הדביקי בעולם'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 5: PER-CHILD FILTERED BADGES WITH DIRECT 1-TAP JUMP BUTTONS */}
        {tab === 'badges' && (
          <section className="card-panel">
            <h3>
              ארון המדליות של {child.name} ({earnedChildBadgesCount} מתוך {childBadgesCatalog.length} הושגו!)
            </h3>
            <p className="muted-note" style={{ marginTop: 0 }}>
              {isKinder
                ? 'לַחֲצִי עַל הַכַּפְתּוֹר בְּכָל מֶדַלְיָה כְּדֵי לְהַגִּיעַ מִיָּד לַמִּשְׂחָק אוֹ לְלוּחַ הַכְּתִיבָה!'
                : 'כאן מוצגות רק המדליות המתאימות בדיוק לגיל ולמסלול שלך — כולל כפתור קפיצה ישיר לכל פעילות!'}
            </p>
            <div className="badges-grid">
              {childBadgesCatalog.map((b) => {
                const earned = (child.badges || []).includes(b.id);
                const display = getBadgeForChild(b, child);
                return (
                  <div key={b.id} className={`badge-card ${earned ? 'earned' : 'locked'}`}>
                    <div className="badge-icon">{b.icon}</div>
                    <h4>{display.name}</h4>
                    <p>{display.desc}</p>
                    <span className="badge-status">{earned ? '✓ הושג!' : 'בדרך...'}</span>
                    {!earned && b.actionRoute && display.actionLabel && (
                      <button
                        type="button"
                        className="btn btn-primary btn-xs badge-jump-btn"
                        onClick={() => handleBadgeAction(b.actionRoute)}
                      >
                        {display.actionLabel}
                      </button>
                    )}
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
