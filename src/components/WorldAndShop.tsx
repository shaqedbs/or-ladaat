import React, { useState } from 'react';
import { ArrowRight, Award, Check, Home, Lock, Palette, ShoppingBag, Sparkles } from 'lucide-react';
import { BADGE_DEFS, SHOP_AVATARS, SHOP_FRAMES, SHOP_THEMES, WORLD_ITEMS } from '../data/shopItems';
import type { ChildProfile, ThemeId } from '../types';
import { g } from '../utils/hebrew';
import { playSound } from '../utils/sound';
import { ChildAvatar } from './Avatars';

interface WorldAndShopProps {
  child: ChildProfile;
  soundEnabled: boolean;
  onUpdateChild: (updater: (c: ChildProfile) => ChildProfile) => void;
  onBack: () => void;
  onSwitchChild: () => void;
}

type ShopTab = 'world' | 'themes' | 'avatars' | 'badges';

export const WorldAndShop: React.FC<WorldAndShopProps> = ({
  child,
  soundEnabled,
  onUpdateChild,
  onBack,
  onSwitchChild,
}) => {
  const [tab, setTab] = useState<ShopTab>('world');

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
      const totalBought =
        nextUnlocked.length + c.unlockedAvatars.length + c.unlockedWorldItems.length - 10;
      const badges =
        totalBought >= 3 && !c.badges.includes('badge-collector')
          ? [...c.badges, 'badge-collector']
          : c.badges;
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

  const buyOrEquipAvatar = (id: string, price: number) => {
    const owned = child.unlockedAvatars.includes(id);
    if (owned) {
      playSound('click', soundEnabled);
      onUpdateChild((c) => ({ ...c, avatarId: id, updatedAt: Date.now() }));
      return;
    }
    if (child.coins < price) return;
    playSound('coin', soundEnabled);
    onUpdateChild((c) => ({
      ...c,
      coins: c.coins - price,
      avatarId: id,
      unlockedAvatars: [...c.unlockedAvatars, id],
      updatedAt: Date.now(),
    }));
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
          <button
            type="button"
            className={`seg-btn ${tab === 'world' ? 'active' : ''}`}
            onClick={() => setTab('world')}
          >
            🌍 העולם האישי שלי
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'themes' ? 'active' : ''}`}
            onClick={() => setTab('themes')}
          >
            <Palette size={16} /> ערכות צבעים
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'avatars' ? 'active' : ''}`}
            onClick={() => setTab('avatars')}
          >
            <Sparkles size={16} /> אווטאר ומסגרת
          </button>
          <button
            type="button"
            className={`seg-btn ${tab === 'badges' ? 'active' : ''}`}
            onClick={() => setTab('badges')}
          >
            <Award size={16} /> מדליות ({child.badges.length}/{BADGE_DEFS.length})
          </button>
        </div>

        {/* TAB 1: BUILDABLE PERSONAL WORLD */}
        {tab === 'world' && (
          <div className="world-layout">
            <section className="world-canvas-card">
              <div className="world-scene" role="img" aria-label={`העולם של ${child.name}`}>
                <div className="world-sky" />
                <div className="world-hills" />
                <div className="world-ground" />
                {child.placedWorldItems.map((p) => {
                  const def = WORLD_ITEMS.find((w) => w.id === p.itemId);
                  if (!def) return null;
                  return (
                    <div
                      key={p.itemId}
                      className="world-placed-item"
                      style={{ left: `${p.x}%`, top: `${p.y}%` }}
                      title={def.name}
                    >
                      <span>{def.emoji}</span>
                    </div>
                  );
                })}
                <div className="world-caption">
                  העולם של {child.name} · {child.placedWorldItems.length} פריטים מוצגים
                </div>
              </div>
            </section>

            <section className="card-panel">
              <h3>🛍️ פריטים לבניית העולם שלך</h3>
              <p className="muted-note">
                {g(
                  child,
                  'אסוף מטבעות מהתרגולים וקנה פריטים שיצמחו בעולם האישי שלך! לחץ על פריט קנוי כדי להציג או להסתיר אותו.',
                  'אספי מטבעות מהתרגולים וקני פריטים שיצמחו בעולם האישי שלך! לחצי על פריט קנוי כדי להציג או להסתיר אותו.'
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
                      <div className="shop-emoji">{item.emoji}</div>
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

        {/* TAB 2: THEMES */}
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
                    className={`theme-shop-card ${equipped ? 'equipped' : ''}`}
                    onClick={() => buyOrEquipTheme(th.id, th.price)}
                  >
                    <div className="theme-swatches">
                      {th.previewColors.map((col, idx) => (
                        <span key={idx} className="swatch-dot" style={{ background: col }} />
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
                        <span className="tag-soft">בחר ערכה</span>
                      ) : (
                        <span>
                          {!canAfford && <Lock size={13} />} 🪙 {th.price}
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
              <h3>🌟 בחירת אווטאר</h3>
              <div className="shop-grid">
                {SHOP_AVATARS.map((av) => {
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
                      <ChildAvatar avatarId={av.id} frameId={child.frameId} size={64} alt={av.name} />
                      <div className="shop-name">{av.name}</div>
                      <div className="shop-price">
                        {equipped ? (
                          <span className="tag-ok">✓ נבחר</span>
                        ) : owned ? (
                          <span className="tag-soft">השתמש</span>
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
              <h3>🖼️ מסגרות לאווטאר</h3>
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
                      <ChildAvatar avatarId={child.avatarId} frameId={fr.id} size={58} />
                      <div className="shop-name">{fr.name}</div>
                      <div className="shop-price">
                        {equipped ? (
                          <span className="tag-ok">✓ פעיל</span>
                        ) : owned ? (
                          <span className="tag-soft">הפעל</span>
                        ) : (
                          <span>🪙 {fr.price}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* TAB 4: BADGES */}
        {tab === 'badges' && (
          <section className="card-panel">
            <h3>🏆 אוסף המדליות של {child.name}</h3>
            <div className="badges-grid">
              {BADGE_DEFS.map((b) => {
                const earned = child.badges.includes(b.id);
                return (
                  <div key={b.id} className={`badge-card ${earned ? 'earned' : 'locked'}`}>
                    <div className="badge-icon">{b.icon}</div>
                    <strong>{b.name}</strong>
                    <p>{b.desc}</p>
                    <span className="badge-state">{earned ? 'הושג! ✓' : 'מחכה לך בהמשך'}</span>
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
