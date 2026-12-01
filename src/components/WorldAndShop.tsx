import React, { useRef, useState } from 'react';
import { ArrowRight, Award, Check, Heart, Home, Lock, Palette, Shield, ShoppingBag, Sparkles, Wand2 } from 'lucide-react';
import {
  BADGE_DEFS,
  getPetStage,
  PET_CATALOG,
  SHOP_AVATARS,
  SHOP_FRAMES,
  SHOP_THEMES,
  WORLD_EFFECTS,
  WORLD_ITEMS,
  WORLD_SCENES,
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

const FEED_COST = 15;

export const WorldAndShop: React.FC<WorldAndShopProps> = ({
  child,
  soundEnabled,
  onUpdateChild,
  onBack,
  onSwitchChild,
}) => {
  const [tab, setTab] = useState<ShopTab>('world');
  const [speechBubble, setSpeechBubble] = useState<{ text: string; x: number; y: number } | null>(null);
  const [bouncingId, setBouncingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [petFeedback, setPetFeedback] = useState<string>('');
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const dragMovedRef = useRef(false);

  const isKinder = child.id === 'tehila' || child.grade === 0;
  const activeScene: WorldSceneId = child.worldScene || 'israel-day';
  const unlockedScenes: WorldSceneId[] = child.unlockedScenes || ['israel-day'];
  const activeEffect: WorldEffectId = child.worldEffect || 'none';
  const unlockedEffects: WorldEffectId[] = child.unlockedEffects || ['none'];
  const pet: PetCompanion = child.pet || {
    petId: child.id === 'eliav' ? 'lion-cub' : isKinder ? 'golden-butterfly' : 'israel-deer',
    name: child.id === 'eliav' ? 'אריאל הגור' : isKinder ? 'פַּרְפָּרוֹן' : 'צְבִי הַגָּן',
    xp: 0,
    happiness: 80,
    lastFedDateIso: null,
  };
  const petInfo = getPetStage(pet);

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

  const handleWorldItemPointerDown = (e: React.PointerEvent, itemId: string) => {
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    setDraggingId(itemId);
    dragMovedRef.current = false;
  };

  const handleWorldPointerMove = (e: React.PointerEvent) => {
    if (!draggingId || !sceneRef.current) return;
    const rect = sceneRef.current.getBoundingClientRect();
    const x = Math.max(8, Math.min(92, Math.round(((e.clientX - rect.left) / rect.width) * 100)));
    const y = Math.max(14, Math.min(86, Math.round(((e.clientY - rect.top) / rect.height) * 100)));
    dragMovedRef.current = true;
    onUpdateChild((c) => ({
      ...c,
      placedWorldItems: c.placedWorldItems.map((p) => (p.itemId === draggingId ? { ...p, x, y } : p)),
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
      const line = def.speechLines[Math.floor(Math.random() * def.speechLines.length)];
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
    const cheer = petInfo.def.cheers[Math.floor(Math.random() * petInfo.def.cheers.length)];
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
      unlockedScenes: Array.from(new Set([...(c.unlockedScenes || ['israel-day']), sceneId])),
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
    const owned = child.unlockedThemes.includes(id);
    if (owned) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, themeId: id, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('coin', soundEnabled);
    onUpdateChild((c) => {
      const nextUnlocked = [...c.unlockedThemes, id];
      const totalBought = nextUnlocked.length + c.unlockedAvatars.length + c.unlockedWorldItems.length - 10;
      const badges =
        totalBought >= 3 && !c.badges.includes('badge-collector') ? [...c.badges, 'badge-collector'] : c.badges;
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
    const owned = child.unlockedAvatars.includes(id);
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
        unlockedAvatars: [...c.unlockedAvatars, id],
        badges,
        updatedAt: Date.now(),
      };
    });
  };

  const buyOrEquipFrame = (id: string, price: number) => {
    const owned = child.unlockedFrames.includes(id);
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
      unlockedFrames: [...c.unlockedFrames, id],
      updatedAt: Date.now(),
    }));
  };

  const buyOrToggleWorldItem = (itemId: string, price: number, defaultX: number, defaultY: number) => {
    const owned = child.unlockedWorldItems.includes(itemId);
    if (!owned) {
      if (child.coins < price) return;
      playSound('coin', soundEnabled);
      onUpdateChild((c) => ({
        ...c,
        coins: c.coins - price,
        unlockedWorldItems: [...c.unlockedWorldItems, itemId],
        placedWorldItems: [...c.placedWorldItems, { itemId, x: defaultX, y: defaultY }],
        badges:
          c.unlockedWorldItems.length + 1 >= 5 && !c.badges.includes('badge-collector')
            ? [...c.badges, 'badge-collector']
            : c.badges,
        updatedAt: Date.now(),
      }));
      return;
    }

    playSound('click', soundEnabled);
    onUpdateChild((c) => {
      const placed = c.placedWorldItems.some((p) => p.itemId === itemId);
      return {
        ...c,
        placedWorldItems: placed
          ? c.placedWorldItems.filter((p) => p.itemId !== itemId)
          : [...c.placedWorldItems, { itemId, x: defaultX, y: defaultY }],
        updatedAt: Date.now(),
      };
    });
  };

  const heroAvatars = SHOP_AVATARS.filter((a) => a.category === 'heroes');
  const regularAvatars = SHOP_AVATARS.filter((a) => a.category !== 'heroes');

  return (
    <div className="subpage-wrap">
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
          <h1>העולם והחנות של {child.name}</h1>
        </div>
        <span className="stat-chip coin-chip big">🪙 {child.coins} מטבעות</span>
      </header>

      <main className="subpage-main">
        <div className="section-switch-bar wrap">
          <button type="button" className={`seg-btn ${tab === 'world' ? 'active' : ''}`} onClick={() => setTab('world')}>
            🌍 העולם האינטראקטיבי
          </button>
          <button type="button" className={`seg-btn ${tab === 'heroes' ? 'active' : ''}`} onClick={() => setTab('heroes')}>
            <Shield size={16} /> גיבורי שליחי המצוות
          </button>
          <button type="button" className={`seg-btn ${tab === 'avatars' ? 'active' : ''}`} onClick={() => setTab('avatars')}>
            <Sparkles size={16} /> אווטארים ומסגרות
          </button>
          <button type="button" className={`seg-btn ${tab === 'themes' ? 'active' : ''}`} onClick={() => setTab('themes')}>
            <Palette size={16} /> ערכות צבעים
          </button>
          <button type="button" className={`seg-btn ${tab === 'badges' ? 'active' : ''}`} onClick={() => setTab('badges')}>
            <Award size={16} /> מדליות ({child.badges.length}/{BADGE_DEFS.length})
          </button>
        </div>

        {/* TAB 1: INTERACTIVE PERSONAL WORLD + COMPANION PET */}
        {tab === 'world' && (
          <div className="world-layout">
            <section className="world-canvas-card">
              <div
                ref={sceneRef}
                className={`world-scene scene-${activeScene}`}
                onPointerMove={handleWorldPointerMove}
                onPointerUp={() => setDraggingId(null)}
                onClick={() => setSpeechBubble(null)}
                role="region"
                aria-label={`העולם האינטראקטיבי של ${child.name}`}
              >
                <div className="world-sky" />
                <div className="world-hills" />
                <div className="world-ground" />

                {/* Interactive Magic Effects Layer */}
                {activeEffect === 'rainbow' && <div className="world-fx-rainbow" aria-hidden="true" />}
                {activeEffect === 'snow' && (
                  <div className="world-fx-particles snow" aria-hidden="true">
                    {Array.from({ length: 18 }).map((_, i) => (
                      <span key={i} style={{ left: `${(i * 19 + 4) % 96}%`, animationDelay: `${(i % 6) * 0.55}s` }}>
                        ❄️
                      </span>
                    ))}
                  </div>
                )}
                {activeEffect === 'stars' && (
                  <div className="world-fx-particles stars" aria-hidden="true">
                    {Array.from({ length: 14 }).map((_, i) => (
                      <span key={i} style={{ left: `${(i * 23 + 6) % 92}%`, top: `${(i * 13 + 8) % 45}%`, animationDelay: `${(i % 5) * 0.45}s` }}>
                        ✨
                      </span>
                    ))}
                  </div>
                )}
                {activeEffect === 'fireworks' && (
                  <div className="world-fx-particles fireworks" aria-hidden="true">
                    <span style={{ left: '22%', top: '22%' }}>🎆</span>
                    <span style={{ left: '52%', top: '16%', animationDelay: '0.5s' }}>🎇</span>
                    <span style={{ left: '78%', top: '26%', animationDelay: '1.0s' }}>🎆</span>
                  </div>
                )}

                {/* Draggable & Tappable Placed Items */}
                {child.placedWorldItems.map((p) => {
                  const def = WORLD_ITEMS.find((w) => w.id === p.itemId);
                  if (!def) return null;
                  const isBouncing = bouncingId === p.itemId;
                  const isDrag = draggingId === p.itemId;
                  return (
                    <div
                      key={p.itemId}
                      className={`world-placed-item interactive ${isBouncing ? 'bouncing' : ''} ${isDrag ? 'dragging' : ''}`}
                      style={{ left: `${p.x}%`, top: `${p.y}%` }}
                      title={`${def.name} — לחצו לדיבור או גררו להזיז!`}
                      onPointerDown={(e) => handleWorldItemPointerDown(e, p.itemId)}
                      onPointerUp={() => handleWorldItemPointerUp(p.itemId, p.x, p.y)}
                      onClick={(e) => e.stopPropagation()}
                    >
                      {def.imageSrc ? (
                        <img src={def.imageSrc} alt={def.name} className="world-hero-token" draggable={false} />
                      ) : (
                        <span>{def.emoji}</span>
                      )}
                    </div>
                  );
                })}

                {/* Companion Pet right inside the World! */}
                <button
                  type="button"
                  className={`world-pet-actor ${bouncingId === 'pet-companion' ? 'bouncing' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    playWithPet();
                  }}
                  title={`לחצו לשחק עם ${pet.name}!`}
                >
                  <span className="pet-actor-emoji">{petInfo.current.emoji}</span>
                  <span className="pet-actor-tag">{pet.name}</span>
                </button>

                {/* Speech Bubble on Tap */}
                {speechBubble && (
                  <div
                    className="world-speech-bubble"
                    style={{ left: `${speechBubble.x}%`, top: `${speechBubble.y}%` }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {speechBubble.text}
                  </div>
                )}

                <div className="world-caption">
                  ✨ לחצו על כל פריט או חבר בעולם כדי שיגיב — וגררו אותו לכל מקום שתרצו!
                </div>
              </div>

              {/* Scene & Magic Effects Quick Switchers */}
              <div className="world-controls-strip">
                <div className="world-ctrl-group">
                  <strong>🌅 רקע העולם:</strong>
                  <div className="chip-row">
                    {WORLD_SCENES.map((sc) => {
                      const owned = unlockedScenes.includes(sc.id);
                      const active = activeScene === sc.id;
                      const canAfford = child.coins >= sc.price;
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          disabled={!owned && !canAfford}
                          className={`filter-pill ${active ? 'active' : ''}`}
                          onClick={() => buyOrEquipScene(sc.id, sc.price)}
                        >
                          {sc.emoji} {sc.name} {!owned && `(🪙${sc.price})`}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="world-ctrl-group">
                  <strong>
                    <Wand2 size={15} /> אפקט קסם:
                  </strong>
                  <div className="chip-row">
                    {WORLD_EFFECTS.map((fx) => {
                      const owned = unlockedEffects.includes(fx.id);
                      const active = activeEffect === fx.id;
                      const canAfford = child.coins >= fx.price;
                      return (
                        <button
                          key={fx.id}
                          type="button"
                          disabled={!owned && !canAfford}
                          className={`filter-pill ${active ? 'active' : ''}`}
                          onClick={() => buyOrEquipEffect(fx.id, fx.price)}
                        >
                          {fx.emoji} {fx.name} {!owned && `(🪙${fx.price})`}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Companion Pet Care Card */}
            <section className="card-panel pet-care-card">
              <div className="pet-care-top">
                <div className="pet-care-avatar">{petInfo.current.emoji}</div>
                <div className="pet-care-info">
                  <h3>
                    🐾 החבר שלי למסע: {pet.name} <span className="rank-pill">{petInfo.current.label}</span>
                  </h3>
                  <p className="muted-note">
                    {petInfo.next
                      ? `צמיחה לשלב הבא (${petInfo.next.label}): ${pet.xp} / ${petInfo.next.minXp} נק׳`
                      : '👑 החבר שלך הגיע לשלב האגדי הגבוה ביותר!'}
                  </p>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${petInfo.next ? Math.min(100, Math.round((pet.xp / petInfo.next.minXp) * 100)) : 100}%`,
                      }}
                    />
                  </div>
                </div>
                <div className="pet-care-actions">
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={child.coins < FEED_COST}
                    onClick={feedPet}
                  >
                    🍎 האכל (+25 XP · 🪙{FEED_COST})
                  </button>
                  <button type="button" className="btn btn-soft btn-sm" onClick={playWithPet}>
                    <Heart size={15} /> שחק ולטף!
                  </button>
                </div>
              </div>

              {petFeedback && <div className="info-banner">{petFeedback}</div>}

              <div className="pet-switcher-row">
                <span className="muted-note">החלף חבר למסע (שומר את כל נק׳ הצמיחה!):</span>
                <div className="chip-row">
                  {PET_CATALOG.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      className={`filter-pill ${pet.petId === p.id ? 'active' : ''}`}
                      onClick={() => switchPetKind(p.id)}
                    >
                      {p.stages[2].emoji} {p.name}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* World Items Shop */}
            <section className="card-panel">
              <h3>🛍️ פריטים ודמויות לבניית העולם האינטראקטיבי</h3>
              <p className="muted-note">
                {g(
                  child,
                  'אסוף מטבעות מהתרגולים וקנה פריטים ודמויות! כל פריט בעולם מגיב בלחיצה ואפשר לגרור אותו למקום חדש.',
                  'אספי מטבעות מהתרגולים וקני פריטים ודמויות! כל פריט בעולם מגיב בלחיצה ואפשר לגרור אותו למקום חדש.'
                )}
              </p>
              <div className="shop-grid">
                {WORLD_ITEMS.map((item) => {
                  const owned = child.unlockedWorldItems.includes(item.id);
                  const placed = child.placedWorldItems.some((p) => p.itemId === item.id);
                  const canAfford = child.coins >= item.price;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      disabled={!owned && !canAfford}
                      className={`shop-card ${placed ? 'equipped' : ''}`}
                      onClick={() => buyOrToggleWorldItem(item.id, item.price, item.defaultX, item.defaultY)}
                    >
                      {item.imageSrc ? (
                        <img src={item.imageSrc} alt={item.name} className="shop-hero-thumb" />
                      ) : (
                        <div className="shop-emoji">{item.emoji}</div>
                      )}
                      <div className="shop-name">{item.name}</div>
                      <div className="shop-price">
                        {owned ? (
                          placed ? (
                            <span className="tag-ok">✓ מוצג בעולם</span>
                          ) : (
                            <span className="tag-soft">הצג בעולם</span>
                          )
                        ) : item.price === 0 ? (
                          <span className="tag-soft">🎁 חינם — הוסף!</span>
                        ) : (
                          <span>
                            {!canAfford && <Lock size={13} />} 🪙 {item.price}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 2: TARYAG-SPIRIT ILLUSTRATED HEROES */}
        {tab === 'heroes' && (
          <section className="card-panel">
            <div className="heroes-banner">
              <h2>🛡️ נבחרת שליחי המצוות (ברוח תרי״ג)</h2>
              <p className="muted-note">
                דמויות גיבורים מאוירות ונדירות להשגה בהתמדה! בחרו את הגיבור האהוב עליכם כאווטאר הפרופיל (אפשר גם לצרף אותם לעולם האישי!).
              </p>
            </div>
            <div className="heroes-shop-grid">
              {heroAvatars.map((av) => {
                const owned = child.unlockedAvatars.includes(av.id);
                const equipped = child.avatarId === av.id;
                const canAfford = child.coins >= av.price;
                return (
                  <button
                    key={av.id}
                    type="button"
                    disabled={!owned && !canAfford}
                    className={`hero-shop-card ${equipped ? 'equipped' : ''}`}
                    onClick={() => buyOrEquipAvatar(av.id, av.price, true)}
                  >
                    <ChildAvatar avatarId={av.id} frameId={equipped ? child.frameId : 'frame-gold'} size={98} alt={av.name} />
                    <div className="hero-card-name">{av.name}</div>
                    {av.title && <div className="hero-card-title">{av.title}</div>}
                    <div className="shop-price">
                      {equipped ? (
                        <span className="tag-ok">
                          <Check size={14} /> פעיל בפרופיל
                        </span>
                      ) : owned ? (
                        <span className="tag-soft">בחר כאווטאר</span>
                      ) : (
                        <span className="price-badge">
                          {!canAfford && <Lock size={13} />} 🪙 {av.price} מטבעות
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: AVATARS & FRAMES */}
        {tab === 'avatars' && (
          <div className="games-stack">
            <section className="card-panel">
              <h3>🌟 אווטארים, חיות ודמויות נדירות</h3>
              <div className="shop-grid">
                {regularAvatars.map((av) => {
                  const owned = child.unlockedAvatars.includes(av.id);
                  const equipped = child.avatarId === av.id;
                  const canAfford = child.coins >= av.price;
                  return (
                    <button
                      key={av.id}
                      type="button"
                      disabled={!owned && !canAfford}
                      className={`shop-card ${equipped ? 'equipped' : ''}`}
                      onClick={() => buyOrEquipAvatar(av.id, av.price)}
                    >
                      <ChildAvatar avatarId={av.id} frameId={child.frameId} size={66} alt={av.name} />
                      <div className="shop-name">{av.name}</div>
                      <div className="shop-price">
                        {equipped ? (
                          <span className="tag-ok">✓ נבחר</span>
                        ) : owned ? (
                          <span className="tag-soft">הפעל</span>
                        ) : (
                          <span>
                            {!canAfford && <Lock size={13} />} 🪙 {av.price}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="card-panel">
              <h3>🖼️ מסגרות והילות לאווטאר</h3>
              <div className="shop-grid">
                {SHOP_FRAMES.map((fr) => {
                  const owned = child.unlockedFrames.includes(fr.id);
                  const equipped = child.frameId === fr.id;
                  const canAfford = child.coins >= fr.price;
                  return (
                    <button
                      key={fr.id}
                      type="button"
                      disabled={!owned && !canAfford}
                      className={`shop-card ${equipped ? 'equipped' : ''}`}
                      onClick={() => buyOrEquipFrame(fr.id, fr.price)}
                    >
                      <ChildAvatar avatarId={child.avatarId} frameId={fr.id} size={62} />
                      <div className="shop-name">{fr.name}</div>
                      <div className="shop-price">
                        {equipped ? (
                          <span className="tag-ok">✓ פעיל</span>
                        ) : owned ? (
                          <span className="tag-soft">בחר</span>
                        ) : (
                          <span>
                            {!canAfford && <Lock size={13} />} 🪙 {fr.price}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: THEMES */}
        {tab === 'themes' && (
          <section className="card-panel">
            <h3>🎨 בחירת ערכת עיצוב אישית</h3>
            <div className="themes-grid">
              {SHOP_THEMES.map((th) => {
                const owned = child.unlockedThemes.includes(th.id);
                const equipped = child.themeId === th.id;
                const canAfford = child.coins >= th.price;
                return (
                  <button
                    key={th.id}
                    type="button"
                    disabled={!owned && !canAfford}
                    className={`theme-card ${equipped ? 'equipped' : ''}`}
                    onClick={() => buyOrEquipTheme(th.id, th.price)}
                  >
                    <div className="theme-swatches">
                      {th.previewColors.map((c) => (
                        <span key={c} style={{ background: c }} />
                      ))}
                    </div>
                    <h4>{th.name}</h4>
                    <p>{th.desc}</p>
                    <div className="shop-price">
                      {equipped ? (
                        <span className="tag-ok">
                          <Check size={14} /> פעיל עכשיו
                        </span>
                      ) : owned ? (
                        <span className="tag-soft">החל ערכה</span>
                      ) : (
                        <span>
                          {!canAfford && <Lock size={13} />} 🪙 {th.price} מטבעות
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 5: BADGES */}
        {tab === 'badges' && (
          <section className="card-panel">
            <h3>🏅 אוסף המדליות של {child.name}</h3>
            <div className="badges-grid">
              {BADGE_DEFS.map((b) => {
                const earned = child.badges.includes(b.id);
                return (
                  <div key={b.id} className={`badge-card ${earned ? 'earned' : 'locked'}`}>
                    <div className="badge-icon">{b.icon}</div>
                    <h4>{b.name}</h4>
                    <p>{b.desc}</p>
                    <span className="badge-status">{earned ? '✓ הושג!' : 'מחכה לך במסע'}</span>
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
