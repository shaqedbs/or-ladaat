import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Square } from 'lucide-react';
import type { AgeTier } from '../data/shopItems';
import { playSound } from '../utils/sound';

export interface CanvasGameStats {
  magnetRadius: number;
  startShields: number;
  speedMult: number;
  scoreMult: number;
  durationSec: number;
  goldChance: number;
  petEmoji: string;
  petName: string;
  petStageIdx: number; // 0..3
  heroPerkLabel?: string;
}

interface WorldCanvasGameProps {
  tier: AgeTier;
  childName: string;
  soundEnabled: boolean;
  stats: CanvasGameStats;
  onFinish: (result: {
    score: number;
    starsCollected: number;
    companionCatches: number;
    maxCombo: number;
  }) => void;
}

interface Entity {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  emoji: string;
  points: number;
  isHazard: boolean;
  isRare: boolean;
  wobblePhase: number;
  hue: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  color: string;
}

interface BgStar {
  x: number;
  y: number;
  r: number;
  speed: number;
  alpha: number;
}

export const WorldCanvasGame: React.FC<WorldCanvasGameProps> = ({
  tier,
  childName,
  soundEnabled,
  stats,
  onFinish,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const finishedRef = useRef(false);
  const scoreRef = useRef(0);
  const starsRef = useRef(0);
  const compCatchesRef = useRef(0);
  const maxComboRef = useRef(0);
  const onFinishRef = useRef(onFinish);
  useEffect(() => {
    onFinishRef.current = onFinish;
  }, [onFinish]);

  const [hud, setHud] = useState({
    score: 0,
    timeLeft: stats.durationSec,
    combo: 0,
    shields: stats.startShields,
    companionToast: '',
  });

  const finishNow = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onFinishRef.current({
      score: scoreRef.current,
      starsCollected: starsRef.current,
      companionCatches: compCatchesRef.current,
      maxCombo: maxComboRef.current,
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    finishedRef.current = false;
    scoreRef.current = 0;
    starsRef.current = 0;
    compCatchesRef.current = 0;
    maxComboRef.current = 0;

    let width = Math.max(300, canvas.parentElement?.clientWidth || 640);
    let height = Math.max(300, Math.min(460, Math.round(width * 0.58)));
    if (width < 480) height = 340;

    const setupSize = () => {
      const parentW = canvas.parentElement?.clientWidth || 640;
      width = Math.max(280, parentW);
      height = width < 480 ? 340 : Math.min(440, Math.round(width * 0.56));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setupSize();
    window.addEventListener('resize', setupSize);

    // Background stars / fireflies / clouds
    const bgStars: BgStar[] = Array.from({ length: 42 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1 + Math.random() * 2.4,
      speed: 22 + Math.random() * 58,
      alpha: 0.35 + Math.random() * 0.65,
    }));

    const player = {
      x: width * 0.5,
      y: height * (tier === 'kinder' ? 0.72 : 0.78),
      tx: width * 0.5,
      ty: height * (tier === 'kinder' ? 0.72 : 0.78),
      r: tier === 'kinder' ? 30 : 25,
      invuln: 0,
    };

    const companion = {
      x: player.x - 56,
      y: player.y - 26,
      dashCooldown: Math.max(2.2, 5.2 - stats.petStageIdx * 0.85),
      dashTimer: 2.0,
      targetX: player.x - 56,
      targetY: player.y - 26,
      dashing: false,
    };

    const keys = { left: false, right: false, up: false, down: false };
    let pointerActive = false;
    let entities: Entity[] = [];
    let particles: Particle[] = [];
    let floats: FloatText[] = [];
    let seq = 1;
    let timeLeft = stats.durationSec;
    let combo = 0;
    let shields = stats.startShields;
    let spawnTimer = 0.2;
    let hudSyncTimer = 0;
    let toastTimer = 0;
    let activeToast = '';
    let elapsed = 0;

    const spawnBurst = (x: number, y: number, color: string, count = 12) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 65 + Math.random() * 145;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75,
          size: 3 + Math.random() * 4,
          color,
        });
      }
    };

    const collectEntity = (ent: Entity, byCompanion = false) => {
      if (ent.isHazard) {
        if (player.invuln > 0) return;
        if (shields > 0) {
          shields -= 1;
          player.invuln = 1.1;
          spawnBurst(ent.x, ent.y, '#60A5FA', 16);
          floats.push({ x: player.x, y: player.y - 28, text: '🛡️ המגן חסם!', life: 1.0, color: '#93C5FD' });
          playSound('pop', soundEnabled);
        } else {
          combo = 0;
          player.invuln = 1.0;
          scoreRef.current = Math.max(0, scoreRef.current - 15);
          spawnBurst(ent.x, ent.y, '#F87171', 14);
          floats.push({ x: player.x, y: player.y - 28, text: '-15 💥', life: 0.9, color: '#FCA5A5' });
          playSound('gentle-try', soundEnabled);
        }
        return;
      }

      combo += 1;
      if (combo > maxComboRef.current) maxComboRef.current = combo;
      starsRef.current += 1;
      if (byCompanion) compCatchesRef.current += 1;

      const comboMult = combo >= 12 ? 2.2 : combo >= 6 ? 1.6 : combo >= 3 ? 1.25 : 1;
      const gained = Math.round(ent.points * stats.scoreMult * comboMult);
      scoreRef.current += gained;

      spawnBurst(
        ent.x,
        ent.y,
        ent.isRare ? '#FBBF24' : tier === 'kinder' ? `hsl(${ent.hue}, 90%, 70%)` : '#34D399',
        ent.isRare ? 18 : 11
      );
      floats.push({
        x: ent.x,
        y: ent.y - 12,
        text: byCompanion ? `${stats.petEmoji} +${gained}` : `+${gained}`,
        life: 0.9,
        color: ent.isRare ? '#FDE047' : '#FFFFFF',
      });
      if (byCompanion) {
        activeToast = `${stats.petEmoji} ${stats.petName} תפס כוכב! (+${gained})`;
        toastTimer = 1.8;
      }
      playSound(ent.isRare ? 'magic' : 'pop', soundEnabled);
    };

    const spawnOne = () => {
      const roll = Math.random();
      const difficultyBoost = 1 + (1 - timeLeft / Math.max(1, stats.durationSec)) * 0.45;
      const margin = 34;
      const x = margin + Math.random() * Math.max(20, width - margin * 2);

      if (tier === 'kinder') {
        // Tehila: joyful bubbles & butterflies rising from bottom — ZERO hazards!
        const pool = [
          { emoji: '🫧', pts: 12, rare: false },
          { emoji: '⭐', pts: 22, rare: true },
          { emoji: '🦋', pts: 28, rare: true },
          { emoji: '🌸', pts: 16, rare: false },
          { emoji: '💖', pts: 20, rare: false },
        ];
        const pick = roll < stats.goldChance ? pool[1 + (Math.random() < 0.5 ? 1 : 0)] : pool[Math.floor(Math.random() * pool.length)];
        entities.push({
          id: seq++,
          x,
          y: height + 26,
          vx: (Math.random() - 0.5) * 28,
          vy: -(62 + Math.random() * 48),
          r: 30,
          emoji: pick.emoji,
          points: pick.pts,
          isHazard: false,
          isRare: pick.rare,
          wobblePhase: Math.random() * Math.PI * 2,
          hue: Math.floor(Math.random() * 360),
        });
        return;
      }

      const hazardChance = tier === 'senior' ? 0.2 : 0.14;
      if (roll < hazardChance) {
        entities.push({
          id: seq++,
          x,
          y: -28,
          vx: (Math.random() - 0.5) * 45,
          vy: (125 + Math.random() * 75) * difficultyBoost,
          r: 22,
          emoji: tier === 'senior' ? '🪨' : '🌩️',
          points: -15,
          isHazard: true,
          isRare: false,
          wobblePhase: Math.random() * Math.PI * 2,
          hue: 0,
        });
      } else if (roll < hazardChance + stats.goldChance * 0.48) {
        entities.push({
          id: seq++,
          x,
          y: -28,
          vx: (Math.random() - 0.5) * 55,
          vy: (135 + Math.random() * 65) * difficultyBoost,
          r: 25,
          emoji: tier === 'senior' ? '☄️' : '🦋',
          points: 40,
          isHazard: false,
          isRare: true,
          wobblePhase: Math.random() * Math.PI * 2,
          hue: 48,
        });
      } else if (roll < hazardChance + stats.goldChance) {
        entities.push({
          id: seq++,
          x,
          y: -28,
          vx: (Math.random() - 0.5) * 35,
          vy: (108 + Math.random() * 58) * difficultyBoost,
          r: 23,
          emoji: tier === 'senior' ? '⭐' : '🌸',
          points: 25,
          isHazard: false,
          isRare: true,
          wobblePhase: Math.random() * Math.PI * 2,
          hue: 52,
        });
      } else {
        entities.push({
          id: seq++,
          x,
          y: -26,
          vx: (Math.random() - 0.5) * 28,
          vy: (92 + Math.random() * 52) * difficultyBoost,
          r: 21,
          emoji: tier === 'senior' ? '💎' : '✨',
          points: 14,
          isHazard: false,
          isRare: false,
          wobblePhase: Math.random() * Math.PI * 2,
          hue: 190,
        });
      }
    };

    const getCanvasPos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: Math.max(20, Math.min(width - 20, clientX - rect.left)),
        y: Math.max(40, Math.min(height - 24, clientY - rect.top)),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerActive = true;
      const pos = getCanvasPos(e.clientX, e.clientY);
      player.tx = pos.x;
      player.ty = pos.y;
      // Direct tap-to-pop support (super intuitive for Tehila and touch screens!)
      const remaining: Entity[] = [];
      let popped = false;
      for (const ent of entities) {
        const dist = Math.hypot(ent.x - pos.x, ent.y - pos.y);
        if (!popped && !ent.isHazard && dist <= ent.r + (tier === 'kinder' ? 28 : 16)) {
          collectEntity(ent, false);
          popped = true;
        } else {
          remaining.push(ent);
        }
      }
      if (popped) entities = remaining;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive && e.pointerType === 'touch') return;
      const pos = getCanvasPos(e.clientX, e.clientY);
      player.tx = pos.x;
      player.ty = pos.y;
    };

    const onPointerUp = () => {
      pointerActive = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTs = performance.now();
    let rafId = 0;

    const frame = (ts: number) => {
      if (finishedRef.current) return;
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) activeToast = '';
      }

      if (timeLeft <= 0) {
        finishNow();
        return;
      }

      // Keyboard movement
      const keySpeed = 320 * stats.speedMult;
      if (keys.left) player.tx = Math.max(24, player.tx - keySpeed * dt);
      if (keys.right) player.tx = Math.min(width - 24, player.tx + keySpeed * dt);
      if (keys.up) player.ty = Math.max(46, player.ty - keySpeed * dt);
      if (keys.down) player.ty = Math.min(height - 24, player.ty + keySpeed * dt);

      // Smooth player lerp
      const lerp = Math.min(1, dt * (9.5 * stats.speedMult));
      player.x += (player.tx - player.x) * lerp;
      player.y += (player.ty - player.y) * lerp;

      // Companion sidekick AI — periodically dashes out to catch a star for the child!
      companion.dashTimer -= dt;
      if (companion.dashTimer <= 0 && !companion.dashing) {
        const goodTarget = entities.find(
          (e) => !e.isHazard && e.y > 40 && e.y < height - 30
        );
        if (goodTarget) {
          companion.dashing = true;
          companion.targetX = goodTarget.x;
          companion.targetY = goodTarget.y;
          companion.dashTimer = companion.dashCooldown;
        } else {
          companion.dashTimer = 0.6;
        }
      }
      if (companion.dashing) {
        companion.x += (companion.targetX - companion.x) * Math.min(1, dt * 11);
        companion.y += (companion.targetY - companion.y) * Math.min(1, dt * 11);
        if (Math.hypot(companion.x - companion.targetX, companion.y - companion.targetY) < 18) {
          const hitIdx = entities.findIndex(
            (e) => !e.isHazard && Math.hypot(e.x - companion.x, e.y - companion.y) < 38
          );
          if (hitIdx >= 0) {
            const [caught] = entities.splice(hitIdx, 1);
            collectEntity(caught, true);
          }
          companion.dashing = false;
        }
      } else {
        const orbitX = player.x + Math.cos(elapsed * 2.2) * 52;
        const orbitY = player.y - 26 + Math.sin(elapsed * 3.1) * 14;
        companion.x += (orbitX - companion.x) * Math.min(1, dt * 6);
        companion.y += (orbitY - companion.y) * Math.min(1, dt * 6);
      }

      // Spawner
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnOne();
        spawnTimer = tier === 'kinder' ? 0.68 : tier === 'senior' ? 0.44 : 0.54;
      }

      // Update entities + magnet pull + collisions
      const kept: Entity[] = [];
      for (const ent of entities) {
        ent.wobblePhase += dt * 3;
        ent.x += (ent.vx + Math.sin(ent.wobblePhase) * (tier === 'kinder' ? 22 : 12)) * dt;
        ent.y += ent.vy * dt;

        // Keep gently inside horizontal bounds
        if (ent.x < 22) {
          ent.x = 22;
          ent.vx = Math.abs(ent.vx);
        } else if (ent.x > width - 22) {
          ent.x = width - 22;
          ent.vx = -Math.abs(ent.vx);
        }

        // Magnet pull on non-hazard stars!
        const dx = player.x - ent.x;
        const dy = player.y - ent.y;
        const dist = Math.hypot(dx, dy);
        if (!ent.isHazard && stats.magnetRadius > 0 && dist < stats.magnetRadius && dist > 1) {
          const pull = (1 - dist / stats.magnetRadius) * 420 * dt;
          ent.x += (dx / dist) * pull;
          ent.y += (dy / dist) * pull;
        }

        if (dist <= player.r + ent.r) {
          collectEntity(ent, false);
          continue;
        }

        if (tier === 'kinder' ? ent.y > -45 : ent.y < height + 45) {
          kept.push(ent);
        }
      }
      entities = kept;

      // Update particles & floaters
      particles = particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      floats = floats.filter((f) => {
        f.y -= 42 * dt;
        f.life -= dt;
        return f.life > 0;
      });

      // ---------- RENDER ----------
      // Rich themed gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      if (tier === 'senior') {
        grad.addColorStop(0, '#07132A');
        grad.addColorStop(0.55, '#10284D');
        grad.addColorStop(1, '#1B3A63');
      } else if (tier === 'kinder') {
        grad.addColorStop(0, '#7DD3FC');
        grad.addColorStop(0.65, '#BAE6FD');
        grad.addColorStop(1, '#BBF7D0');
      } else {
        grad.addColorStop(0, '#1E1B4B');
        grad.addColorStop(0.55, '#4C1D95');
        grad.addColorStop(1, '#9D174D');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Animated background stars / fireflies / pastel clouds
      for (const s of bgStars) {
        s.y += (tier === 'kinder' ? -s.speed * 0.25 : s.speed) * dt;
        if (s.y > height + 6) {
          s.y = -4;
          s.x = Math.random() * width;
        } else if (s.y < -6) {
          s.y = height + 4;
          s.x = Math.random() * width;
        }
        ctx.fillStyle =
          tier === 'kinder'
            ? `rgba(255, 255, 255, ${s.alpha * 0.75})`
            : tier === 'middle'
              ? `rgba(253, 224, 71, ${s.alpha * 0.55})`
              : `rgba(224, 242, 254, ${s.alpha})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Magnet aura ring around player
      if (stats.magnetRadius > 0) {
        ctx.save();
        ctx.strokeStyle =
          tier === 'kinder' ? 'rgba(236, 72, 153, 0.34)' : 'rgba(56, 189, 248, 0.32)';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(player.x, player.y, stats.magnetRadius * 0.65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Entities
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      for (const ent of entities) {
        if (tier === 'kinder' && ent.emoji === '🫧') {
          ctx.save();
          ctx.fillStyle = `hsla(${ent.hue}, 85%, 78%, 0.35)`;
          ctx.strokeStyle = `hsla(${ent.hue}, 90%, 60%, 0.85)`;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(ent.x, ent.y, ent.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        } else if (ent.isRare) {
          ctx.save();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
          ctx.beginPath();
          ctx.arc(ent.x, ent.y, ent.r + 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
        ctx.font = `${Math.round(ent.r * 1.45)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
        ctx.fillText(ent.emoji, ent.x, ent.y);
      }

      // Companion sidekick with soft golden aura
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.25)';
      ctx.beginPath();
      ctx.arc(companion.x, companion.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '24px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
      ctx.fillText(stats.petEmoji, companion.x, companion.y);
      ctx.restore();

      // Player craft / butterfly / fairy catcher
      ctx.save();
      if (player.invuln > 0 && Math.floor(elapsed * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      // Shield halo
      if (shields > 0) {
        ctx.strokeStyle = '#60A5FA';
        ctx.lineWidth = 3.5;
        ctx.fillStyle = 'rgba(96, 165, 250, 0.18)';
        ctx.beginPath();
        ctx.arc(player.x, player.y, player.r + 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      // Core glow
      ctx.fillStyle =
        tier === 'senior'
          ? 'rgba(56, 189, 248, 0.35)'
          : tier === 'kinder'
            ? 'rgba(244, 114, 182, 0.35)'
            : 'rgba(251, 191, 36, 0.35)';
      ctx.beginPath();
      ctx.arc(player.x, player.y, player.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.font = `${tier === 'kinder' ? 38 : 34}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      const playerGlyph = tier === 'senior' ? '🚀' : tier === 'kinder' ? '🧚‍♀️' : '🦋';
      ctx.fillText(playerGlyph, player.x, player.y);
      ctx.restore();

      // Particles
      for (const p of particles) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Floating score text
      ctx.font = 'bold 17px Heebo, system-ui, sans-serif';
      for (const f of floats) {
        ctx.globalAlpha = Math.min(1, f.life * 1.4);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.x, f.y);
      }
      ctx.globalAlpha = 1;

      // Sync React HUD at ~8Hz
      hudSyncTimer += dt;
      if (hudSyncTimer >= 0.12) {
        hudSyncTimer = 0;
        setHud({
          score: scoreRef.current,
          timeLeft: Math.ceil(timeLeft),
          combo,
          shields,
          companionToast: activeToast,
        });
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', setupSize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [tier, soundEnabled, stats, finishNow]);

  return (
    <div className="world-canvas-game-wrap">
      <div className="canvas-game-hud">
        <div className="canvas-hud-pills">
          <span className="arcade-pill score">⭐ {hud.score}</span>
          <span className="arcade-pill timer">⏱️ {hud.timeLeft} שנ׳</span>
          {hud.combo >= 3 && <span className="arcade-pill combo">🔥 רצף ×{hud.combo}</span>}
          {hud.shields > 0 && <span className="arcade-pill shield">🛡️ ×{hud.shields}</span>}
          {stats.scoreMult > 1.01 && (
            <span className="arcade-pill mult">✨ ×{stats.scoreMult.toFixed(2)}</span>
          )}
        </div>
        <button type="button" className="btn btn-soft btn-xs" onClick={finishNow}>
          <Square size={14} /> סיים משחק
        </button>
      </div>

      {hud.companionToast && <div className="canvas-companion-toast">{hud.companionToast}</div>}

      <canvas
        ref={canvasRef}
        className="world-arcade-canvas"
        aria-label={`משחק ה-60 שניות של ${childName}`}
      />

      <div className="canvas-controls-hint">
        {tier === 'kinder'
          ? '👆 לַחֲצִי עַל הַבּוּעוֹת אוֹ הָזִיזִי אֶת הַפֵּיָה בָּאֶצְבַּע!'
          : tier === 'senior'
            ? '🕹️ גרור באצבע / עכבר או בחצי המקלדת · תפוס כוכבים ושביטים והתחמק מאסטרואידים 🪨!'
            : '🕹️ גררי באצבע / עכבר או בחצי המקלדת · תפסי פרפרים ופרחים זוהרים והיזהרי מענני סערה 🌩️!'}
        {stats.heroPerkLabel && <span className="canvas-perk-pill"> · {stats.heroPerkLabel}</span>}
      </div>
    </div>
  );
};
