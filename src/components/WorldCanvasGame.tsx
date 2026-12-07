import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Square } from 'lucide-react';
import type { AgeTier } from '../data/shopItems';
import { playSound } from '../utils/sound';

export interface CanvasGameStats {
  magnetRadius: number;
  startShields: number;
  speedMult: number;
  scoreMult: number;
  durationSec: number; // Strictly capped at 60s!
  goldChance: number;
  laserRateBonus?: number;
  petEmoji: string;
  petName: string;
  petStageIdx: number; // 0..3
  heroPerkLabel?: string;
  equippedSmileyEmoji?: string;
  equippedSmileyColor?: string;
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

type Entity3DKind = 'gem' | 'star' | 'comet' | 'ring' | 'bubble' | 'hazard';

interface Entity3D {
  id: number;
  x: number; // world X in [-1.2, 1.2]
  y: number; // world Y in [-0.75, 0.75]
  z: number; // depth in [0.25 .. 12.5] (1.0 = player plane)
  vx: number;
  vy: number;
  vz: number;
  radius: number; // world-space radius
  kind: Entity3DKind;
  emoji: string;
  points: number;
  isHazard: boolean;
  isRare: boolean;
  spin: number;
  spinSpeed: number;
  hue: number;
  hp: number;
}

interface LaserBolt3D {
  x: number;
  y: number;
  z: number;
  vz: number;
}

interface Particle3D {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Star3D {
  x: number;
  y: number;
  z: number;
  hue: number;
}

interface FloatText {
  sx: number;
  sy: number;
  text: string;
  life: number;
  color: string;
}

export const WorldCanvasGame: React.FC<WorldCanvasGameProps> = ({
  tier,
  childName,
  soundEnabled,
  stats,
  onFinish,
}) => {
  // Strictly enforce max 60 seconds so the bonus game stays fun & secondary to learning!
  const cappedDurationSec = Math.min(60, Math.max(15, stats.durationSec || 60));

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

  const statsRef = useRef(stats);
  useEffect(() => {
    statsRef.current = stats;
  }, [stats]);

  const soundEnabledRef = useRef(soundEnabled);
  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const [hud, setHud] = useState({
    score: 0,
    timeLeft: cappedDurationSec,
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
    let height = width < 480 ? 350 : Math.min(450, Math.round(width * 0.57));

    const setupSize = () => {
      const parentW = canvas.parentElement?.clientWidth || 640;
      width = Math.max(280, parentW);
      height = width < 480 ? 350 : Math.min(450, Math.round(width * 0.57));
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    setupSize();
    window.addEventListener('resize', setupSize);

    // 3D camera projection helper (vanishing point slightly above center for dramatic forward flight!)
    const project = (wx: number, wy: number, wz: number) => {
      const focal = Math.min(width, height) * 0.72;
      const vpX = width * 0.5;
      const vpY = height * (tier === 'kinder' ? 0.36 : 0.38);
      const safeZ = Math.max(0.22, wz);
      const scale = focal / safeZ;
      return {
        sx: vpX + wx * scale * 0.52,
        sy: vpY + wy * scale * 0.52,
        scale: scale / focal, // 1.0 at z=1.0
      };
    };

    const unprojectToPlayerPlane = (sx: number, sy: number) => {
      const focal = Math.min(width, height) * 0.72;
      const vpX = width * 0.5;
      const vpY = height * (tier === 'kinder' ? 0.36 : 0.38);
      // Player sits at z = 1.0
      const wx = ((sx - vpX) / (focal * 0.52));
      const wy = ((sy - vpY) / (focal * 0.52));
      return {
        x: Math.max(-1.08, Math.min(1.08, wx)),
        y: Math.max(-0.52, Math.min(0.86, wy)),
      };
    };

    // 3D Starfield / Fireflies / Meadow Sparkles
    const bgStars: Star3D[] = Array.from({ length: 75 }, () => ({
      x: (Math.random() - 0.5) * 4.4,
      y: (Math.random() - 0.5) * 3.0,
      z: 0.6 + Math.random() * 11.4,
      hue: Math.floor(Math.random() * 360),
    }));

    const player = {
      x: 0,
      y: tier === 'kinder' ? 0.38 : 0.44,
      tx: 0,
      ty: tier === 'kinder' ? 0.38 : 0.44,
      vx: 0,
      bank: 0,
      z: 1.0,
      invuln: 0,
    };

    const initStats = statsRef.current;
    const companion = {
      x: -0.38,
      y: 0.28,
      z: 1.15,
      dashCooldown: Math.max(2.0, 4.8 - initStats.petStageIdx * 0.8),
      dashTimer: 1.8,
      targetX: -0.38,
      targetY: 0.28,
      targetZ: 1.15,
      dashing: false,
    };

    const keys = { left: false, right: false, up: false, down: false, fire: false };
    let pointerActive = false;
    let entities: Entity3D[] = [];
    let lasers: LaserBolt3D[] = [];
    let particles: Particle3D[] = [];
    let floats: FloatText[] = [];
    let seq = 1;
    let timeLeft = cappedDurationSec;
    let combo = 0;
    let shields = initStats.startShields;
    let spawnTimer = 0.22;
    let laserCooldown = 0;
    let hudSyncTimer = 0;
    let toastTimer = 0;
    let activeToast = '';
    let elapsed = 0;
    let screenShake = 0;

    const getMagnetWorldRadius = () => {
      const m = statsRef.current.magnetRadius;
      return m > 0 ? Math.min(0.95, 0.26 + m / 320) : 0;
    };

    const spawnBurst3D = (x: number, y: number, z: number, color: string, count = 14) => {
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = (Math.random() - 0.5) * Math.PI;
        const spd = 0.6 + Math.random() * 1.4;
        particles.push({
          x,
          y,
          z,
          vx: Math.cos(theta) * Math.cos(phi) * spd,
          vy: Math.sin(phi) * spd,
          vz: (Math.random() - 0.5) * 1.8,
          life: 0.42 + Math.random() * 0.32,
          maxLife: 0.74,
          size: 3 + Math.random() * 4.5,
          color,
        });
      }
    };

    const fireTwinLasers = () => {
      if (tier !== 'senior' || laserCooldown > 0) return;
      const fireRateMult = 1 + (statsRef.current.laserRateBonus || 0);
      laserCooldown = Math.max(0.16, 0.34 / fireRateMult);
      lasers.push(
        { x: player.x - 0.08, y: player.y - 0.02, z: 1.05, vz: 13.5 },
        { x: player.x + 0.08, y: player.y - 0.02, z: 1.05, vz: 13.5 }
      );
    };

    const collectEntity = (ent: Entity3D, byCompanion = false, byLaser = false) => {
      const curStats = statsRef.current;
      const snd = soundEnabledRef.current;
      const p = project(ent.x, ent.y, ent.z);

      if (ent.isHazard && !byLaser) {
        if (player.invuln > 0) return;
        if (shields > 0) {
          shields -= 1;
          player.invuln = 1.1;
          screenShake = 0.16;
          spawnBurst3D(ent.x, ent.y, ent.z, '#60A5FA', 18);
          floats.push({ sx: p.sx, sy: p.sy - 20, text: '🛡️ מגן 3D חסם!', life: 1.0, color: '#93C5FD' });
          playSound('pop', snd);
        } else {
          combo = 0;
          player.invuln = 1.0;
          screenShake = 0.25;
          scoreRef.current = Math.max(0, scoreRef.current - 15);
          spawnBurst3D(ent.x, ent.y, ent.z, '#F87171', 16);
          floats.push({ sx: p.sx, sy: p.sy - 20, text: '-15 💥', life: 0.9, color: '#FCA5A5' });
          playSound('gentle-try', snd);
        }
        return;
      }

      combo += 1;
      if (combo > maxComboRef.current) maxComboRef.current = combo;
      starsRef.current += 1;
      if (byCompanion) compCatchesRef.current += 1;

      const comboMult = combo >= 12 ? 2.2 : combo >= 6 ? 1.6 : combo >= 3 ? 1.25 : 1;
      const basePts = byLaser ? 22 : ent.points;
      const gained = Math.round(basePts * curStats.scoreMult * comboMult);
      scoreRef.current += gained;

      const burstColor = byLaser
        ? '#38BDF8'
        : ent.kind === 'ring'
          ? '#F472B6'
          : ent.isRare
            ? '#FBBF24'
            : tier === 'kinder'
              ? `hsl(${ent.hue}, 92%, 70%)`
              : '#34D399';
      spawnBurst3D(ent.x, ent.y, ent.z, burstColor, ent.isRare || byLaser ? 20 : 12);

      floats.push({
        sx: p.sx,
        sy: p.sy - 14,
        text: byLaser
          ? `💥 +${gained}`
          : ent.kind === 'ring'
            ? `🌈 +${gained}!`
            : byCompanion
              ? `${curStats.petEmoji} +${gained}`
              : `+${gained}`,
        life: 0.95,
        color: ent.isRare || ent.kind === 'ring' ? '#FDE047' : '#FFFFFF',
      });

      if (byCompanion) {
        activeToast = `${curStats.petEmoji} ${curStats.petName} תפס כוכב ב-3D! (+${gained})`;
        toastTimer = 1.7;
      }
      playSound(ent.isRare || ent.kind === 'ring' ? 'magic' : 'pop', snd);
    };

    const spawnOne = () => {
      const curStats = statsRef.current;
      const roll = Math.random();
      const speedBoost = 1 + (1 - timeLeft / cappedDurationSec) * 0.38;
      const startZ = 11.2 + Math.random() * 1.4;
      const wx = (Math.random() - 0.5) * 1.75;
      const wy = -0.32 + Math.random() * 1.05;

      if (tier === 'kinder') {
        // Tehila: 3D Rainbow Meadow with glossy bubbles & butterflies floating toward her — ZERO hazards!
        const pool = [
          { emoji: '🫧', pts: 14, rare: false, kind: 'bubble' as Entity3DKind },
          { emoji: '⭐', pts: 24, rare: true, kind: 'bubble' as Entity3DKind },
          { emoji: '🦋', pts: 28, rare: true, kind: 'star' as Entity3DKind },
          { emoji: '🌸', pts: 18, rare: false, kind: 'bubble' as Entity3DKind },
          { emoji: '💖', pts: 22, rare: false, kind: 'bubble' as Entity3DKind },
        ];
        const pick =
          roll < curStats.goldChance
            ? pool[1 + (Math.random() < 0.5 ? 1 : 0)]
            : pool[Math.floor(Math.random() * pool.length)];
        entities.push({
          id: seq++,
          x: wx * 0.92,
          y: 0.55 - Math.random() * 0.72,
          z: startZ,
          vx: (Math.random() - 0.5) * 0.14,
          vy: -0.05 + (Math.random() - 0.5) * 0.08,
          vz: -(2.5 + Math.random() * 1.2),
          radius: 0.24,
          kind: pick.kind,
          emoji: pick.emoji,
          points: pick.pts,
          isHazard: false,
          isRare: pick.rare,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() - 0.5) * 1.5,
          hue: Math.floor(Math.random() * 360),
          hp: 1,
        });
        return;
      }

      if (tier === 'middle') {
        // Hodaya: 3D Enchanted Sky-Glider Canyon with fly-through rainbow light-rings!
        if (roll < 0.14) {
          entities.push({
            id: seq++,
            x: wx * 0.9,
            y: wy,
            z: startZ,
            vx: (Math.random() - 0.5) * 0.14,
            vy: 0,
            vz: -(3.8 + Math.random() * 1.6) * speedBoost,
            radius: 0.18,
            kind: 'hazard',
            emoji: '🌩️',
            points: -15,
            isHazard: true,
            isRare: false,
            spin: 0,
            spinSpeed: 0,
            hue: 220,
            hp: 1,
          });
        } else if (roll < 0.34) {
          // 3D Rainbow Sky-Ring to fly through!
          entities.push({
            id: seq++,
            x: wx * 0.72,
            y: -0.1 + Math.random() * 0.65,
            z: startZ,
            vx: 0,
            vy: 0,
            vz: -(3.4 + Math.random() * 1.1) * speedBoost,
            radius: 0.28,
            kind: 'ring',
            emoji: '🌈',
            points: 36,
            isHazard: false,
            isRare: true,
            spin: Math.random() * Math.PI * 2,
            spinSpeed: 1.8,
            hue: Math.floor(Math.random() * 360),
            hp: 1,
          });
        } else if (roll < 0.34 + curStats.goldChance * 0.55) {
          entities.push({
            id: seq++,
            x: wx * 0.9,
            y: wy,
            z: startZ,
            vx: (Math.random() - 0.5) * 0.16,
            vy: (Math.random() - 0.5) * 0.08,
            vz: -(3.7 + Math.random() * 1.4) * speedBoost,
            radius: 0.19,
            kind: 'star',
            emoji: Math.random() < 0.5 ? '🦋' : '🌸',
            points: 28,
            isHazard: false,
            isRare: true,
            spin: 0,
            spinSpeed: 2.0,
            hue: 320,
            hp: 1,
          });
        } else {
          entities.push({
            id: seq++,
            x: wx * 0.9,
            y: wy,
            z: startZ,
            vx: (Math.random() - 0.5) * 0.12,
            vy: 0,
            vz: -(3.3 + Math.random() * 1.2) * speedBoost,
            radius: 0.17,
            kind: 'gem',
            emoji: '✨',
            points: 16,
            isHazard: false,
            isRare: false,
            spin: 0,
            spinSpeed: 1.5,
            hue: 48,
            hp: 1,
          });
        }
        return;
      }

      // Eliav (senior): 3D Starfighter Galaxy Trench with shootable 3D asteroids, crystals & comets!
      if (roll < 0.24) {
        entities.push({
          id: seq++,
          x: wx,
          y: wy,
          z: startZ,
          vx: (Math.random() - 0.5) * 0.16,
          vy: (Math.random() - 0.5) * 0.08,
          vz: -(4.2 + Math.random() * 1.8) * speedBoost,
          radius: 0.19,
          kind: 'hazard',
          emoji: '🪨',
          points: -15,
          isHazard: true,
          isRare: false,
          spin: Math.random() * Math.PI * 2,
          spinSpeed: (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 2.4),
          hue: 25,
          hp: 1,
        });
      } else if (roll < 0.24 + curStats.goldChance * 0.45) {
        entities.push({
          id: seq++,
          x: wx * 0.9,
          y: wy,
          z: startZ,
          vx: (Math.random() - 0.5) * 0.2,
          vy: 0,
          vz: -(4.4 + Math.random() * 1.5) * speedBoost,
          radius: 0.2,
          kind: 'comet',
          emoji: '☄️',
          points: 42,
          isHazard: false,
          isRare: true,
          spin: 0,
          spinSpeed: 2.5,
          hue: 45,
          hp: 1,
        });
      } else if (roll < 0.24 + curStats.goldChance) {
        entities.push({
          id: seq++,
          x: wx * 0.9,
          y: wy,
          z: startZ,
          vx: (Math.random() - 0.5) * 0.14,
          vy: 0,
          vz: -(3.9 + Math.random() * 1.4) * speedBoost,
          radius: 0.18,
          kind: 'star',
          emoji: '⭐',
          points: 26,
          isHazard: false,
          isRare: true,
          spin: 0,
          spinSpeed: 2.2,
          hue: 52,
          hp: 1,
        });
      } else {
        entities.push({
          id: seq++,
          x: wx * 0.95,
          y: wy,
          z: startZ,
          vx: (Math.random() - 0.5) * 0.1,
          vy: 0,
          vz: -(3.5 + Math.random() * 1.3) * speedBoost,
          radius: 0.17,
          kind: 'gem',
          emoji: '💎',
          points: 16,
          isHazard: false,
          isRare: false,
          spin: 0,
          spinSpeed: 1.8,
          hue: 195,
          hp: 1,
        });
      }
    };

    const getCanvasPos = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      return {
        sx: Math.max(12, Math.min(width - 12, clientX - rect.left)),
        sy: Math.max(20, Math.min(height - 12, clientY - rect.top)),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerActive = true;
      const pos = getCanvasPos(e.clientX, e.clientY);
      const worldTarget = unprojectToPlayerPlane(pos.sx, pos.sy);
      player.tx = worldTarget.x;
      player.ty = worldTarget.y;

      if (tier === 'senior') {
        fireTwinLasers();
      }

      // Direct 3D screen-space tap-to-pop (super joyful on touch screens & for Tehila!)
      let poppedId = -1;
      let bestZ = Infinity;
      for (const ent of entities) {
        if (ent.isHazard || ent.z > 8.5) continue;
        const proj = project(ent.x, ent.y, ent.z);
        const screenR = Math.max(22, ent.radius * proj.scale * Math.min(width, height) * 0.45);
        const hitPad = tier === 'kinder' ? 30 : 14;
        if (Math.hypot(proj.sx - pos.sx, proj.sy - pos.sy) <= screenR + hitPad && ent.z < bestZ) {
          bestZ = ent.z;
          poppedId = ent.id;
        }
      }
      if (poppedId >= 0) {
        const idx = entities.findIndex((ent) => ent.id === poppedId);
        if (idx >= 0) {
          const [caught] = entities.splice(idx, 1);
          collectEntity(caught, false, false);
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!pointerActive && e.pointerType === 'touch') return;
      const pos = getCanvasPos(e.clientX, e.clientY);
      const worldTarget = unprojectToPlayerPlane(pos.sx, pos.sy);
      player.tx = worldTarget.x;
      player.ty = worldTarget.y;
    };

    const onPointerUp = () => {
      pointerActive = false;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === ' ') {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = true;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = true;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = true;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = true;
      if (e.key === ' ') {
        keys.fire = true;
        fireTwinLasers();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.right = false;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys.up = false;
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys.down = false;
      if (e.key === ' ') keys.fire = false;
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let lastTs = performance.now();
    let rafId = 0;

    // Custom 3D-shaded Starfighter renderer for Eliav
    const drawStarfighter3D = (sx: number, sy: number, bank: number) => {
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(bank * 0.42);

      // Twin engine plasma glow
      const pulse = 0.8 + Math.sin(elapsed * 26) * 0.22;
      for (const offset of [-13, 13]) {
        const gEngine = ctx.createRadialGradient(offset, 20, 1, offset, 26, 15 * pulse);
        gEngine.addColorStop(0, '#FFFBEB');
        gEngine.addColorStop(0.4, '#38BDF8');
        gEngine.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = gEngine;
        ctx.beginPath();
        ctx.arc(offset, 22, 15 * pulse, 0, Math.PI * 2);
        ctx.fill();
      }

      // Main swept wings (3D shaded gradient)
      const wingGrad = ctx.createLinearGradient(-34, 0, 34, 0);
      wingGrad.addColorStop(0, '#0284C7');
      wingGrad.addColorStop(0.5, '#E0F2FE');
      wingGrad.addColorStop(1, '#0369A1');
      ctx.fillStyle = wingGrad;
      ctx.strokeStyle = '#BAE6FD';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(34, 14);
      ctx.lineTo(20, 20);
      ctx.lineTo(0, 11);
      ctx.lineTo(-20, 20);
      ctx.lineTo(-34, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Center fuselage ridge
      const bodyGrad = ctx.createLinearGradient(0, -28, 0, 22);
      bodyGrad.addColorStop(0, '#FFFFFF');
      bodyGrad.addColorStop(0.55, '#38BDF8');
      bodyGrad.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = bodyGrad;
      ctx.beginPath();
      ctx.moveTo(0, -29);
      ctx.lineTo(10, 14);
      ctx.lineTo(0, 21);
      ctx.lineTo(-10, 14);
      ctx.closePath();
      ctx.fill();

      // Glowing gold cockpit glass
      const canopy = ctx.createRadialGradient(0, -6, 1, 0, -4, 9);
      canopy.addColorStop(0, '#FEF08A');
      canopy.addColorStop(1, '#D97706');
      ctx.fillStyle = canopy;
      ctx.beginPath();
      ctx.ellipse(0, -5, 5.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();

      // 3D Wireframe Shield Dome
      if (shields > 0) {
        ctx.strokeStyle = 'rgba(96, 165, 250, 0.85)';
        ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.45)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, 38, 14, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    };

    // Custom 3D Butterfly Sky-Glider for Hodaya
    const drawButterflyGlider3D = (sx: number, sy: number, bank: number) => {
      const curStats = statsRef.current;
      const flap = 0.68 + Math.sin(elapsed * 14) * 0.32;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(bank * 0.35);

      if (shields > 0) {
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
        ctx.fillStyle = 'rgba(244, 114, 182, 0.15)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Upper & lower iridescent wings
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.scale(dir * flap, 1);
        const wGrad = ctx.createLinearGradient(0, -24, 34, 18);
        wGrad.addColorStop(0, '#FDE047');
        wGrad.addColorStop(0.5, '#F472B6');
        wGrad.addColorStop(1, '#A855F7');
        ctx.fillStyle = wGrad;
        ctx.strokeStyle = '#FDF2F8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.bezierCurveTo(18, -32, 42, -16, 32, 4);
        ctx.bezierCurveTo(22, 10, 10, 6, 0, 4);
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(0, 2);
        ctx.bezierCurveTo(26, 6, 28, 28, 10, 24);
        ctx.bezierCurveTo(4, 22, 2, 12, 0, 6);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Golden body
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.ellipse(0, 2, 4.5, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Equipped Smiley charm glowing beside Hodaya!
      if (curStats.equippedSmileyEmoji) {
        ctx.fillStyle = curStats.equippedSmileyColor || '#F472B6';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(28, -18, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '15px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText(curStats.equippedSmileyEmoji, 28, -17);
      }
      ctx.restore();
    };

    const frame = (ts: number) => {
      if (finishedRef.current) return;
      const curStats = statsRef.current;
      const magnetWorldRadius = getMagnetWorldRadius();
      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      elapsed += dt;
      timeLeft = Math.max(0, timeLeft - dt);
      if (player.invuln > 0) player.invuln = Math.max(0, player.invuln - dt);
      if (laserCooldown > 0) laserCooldown = Math.max(0, laserCooldown - dt);
      if (screenShake > 0) screenShake = Math.max(0, screenShake - dt);
      if (toastTimer > 0) {
        toastTimer -= dt;
        if (toastTimer <= 0) activeToast = '';
      }

      if (timeLeft <= 0) {
        finishNow();
        return;
      }

      // Keyboard movement in 3D plane
      const keySpd = 1.65 * curStats.speedMult;
      if (keys.left) player.tx = Math.max(-1.05, player.tx - keySpd * dt);
      if (keys.right) player.tx = Math.min(1.05, player.tx + keySpd * dt);
      if (keys.up) player.ty = Math.max(-0.48, player.ty - keySpd * dt);
      if (keys.down) player.ty = Math.min(0.84, player.ty + keySpd * dt);

      const prevX = player.x;
      const lerp = Math.min(1, dt * (9.5 * curStats.speedMult));
      player.x += (player.tx - player.x) * lerp;
      player.y += (player.ty - player.y) * lerp;
      player.vx = (player.x - prevX) / dt;
      const targetBank = Math.max(-1, Math.min(1, player.vx * 0.45));
      player.bank += (targetBank - player.bank) * Math.min(1, dt * 10);

      // Eliav's Starfighter auto-fires gentle laser pulses when asteroid is lined up or Space/Touch active!
      if (tier === 'senior') {
        const alignedAsteroid = entities.some(
          (e) =>
            e.isHazard &&
            e.z > 1.6 &&
            e.z < 9.5 &&
            Math.abs(e.x - player.x) < 0.28 &&
            Math.abs(e.y - player.y) < 0.34
        );
        if ((alignedAsteroid || keys.fire || pointerActive) && laserCooldown <= 0) {
          fireTwinLasers();
        }
      }

      // Update 3D laser bolts & check asteroid hits
      const activeLasers: LaserBolt3D[] = [];
      for (const l of lasers) {
        l.z += l.vz * dt;
        if (l.z > 11.8) continue;
        let hit = false;
        for (let i = 0; i < entities.length; i++) {
          const ent = entities[i];
          if (!ent.isHazard) continue;
          if (
            Math.abs(ent.z - l.z) < 0.72 &&
            Math.hypot(ent.x - l.x, ent.y - l.y) < ent.radius + 0.14
          ) {
            entities.splice(i, 1);
            collectEntity(ent, false, true);
            hit = true;
            break;
          }
        }
        if (!hit) activeLasers.push(l);
      }
      lasers = activeLasers;

      // Companion 3D sidekick AI
      companion.dashTimer -= dt;
      if (companion.dashTimer <= 0 && !companion.dashing) {
        const goodTarget = entities.find((e) => !e.isHazard && e.z > 1.4 && e.z < 5.5);
        if (goodTarget) {
          companion.dashing = true;
          companion.targetX = goodTarget.x;
          companion.targetY = goodTarget.y;
          companion.targetZ = goodTarget.z;
          companion.dashTimer = companion.dashCooldown;
        } else {
          companion.dashTimer = 0.55;
        }
      }
      if (companion.dashing) {
        companion.x += (companion.targetX - companion.x) * Math.min(1, dt * 10);
        companion.y += (companion.targetY - companion.y) * Math.min(1, dt * 10);
        companion.z += (companion.targetZ - companion.z) * Math.min(1, dt * 10);
        if (Math.hypot(companion.x - companion.targetX, companion.y - companion.targetY) < 0.14) {
          const hitIdx = entities.findIndex(
            (e) =>
              !e.isHazard &&
              Math.abs(e.z - companion.z) < 1.3 &&
              Math.hypot(e.x - companion.x, e.y - companion.y) < 0.35
          );
          if (hitIdx >= 0) {
            const [caught] = entities.splice(hitIdx, 1);
            collectEntity(caught, true, false);
          }
          companion.dashing = false;
        }
      } else {
        const orbitX = player.x + Math.cos(elapsed * 2.4) * 0.32;
        const orbitY = player.y - 0.14 + Math.sin(elapsed * 3.1) * 0.08;
        const orbitZ = 1.16 + Math.sin(elapsed * 2.0) * 0.08;
        companion.x += (orbitX - companion.x) * Math.min(1, dt * 6);
        companion.y += (orbitY - companion.y) * Math.min(1, dt * 6);
        companion.z += (orbitZ - companion.z) * Math.min(1, dt * 6);
      }

      // Spawner
      spawnTimer -= dt;
      if (spawnTimer <= 0) {
        spawnOne();
        spawnTimer = tier === 'kinder' ? 0.62 : tier === 'senior' ? 0.42 : 0.5;
      }

      // Update 3D entities + magnet pull + z-plane collisions
      const kept: Entity3D[] = [];
      for (const ent of entities) {
        ent.spin += ent.spinSpeed * dt;
        ent.x += ent.vx * dt;
        ent.y += ent.vy * dt;
        ent.z += ent.vz * dt;

        // Gentle bounds
        if (ent.x < -1.15) {
          ent.x = -1.15;
          ent.vx = Math.abs(ent.vx);
        } else if (ent.x > 1.15) {
          ent.x = 1.15;
          ent.vx = -Math.abs(ent.vx);
        }

        // 3D Magnet pull on collectibles approaching player plane!
        if (!ent.isHazard && magnetWorldRadius > 0 && ent.z > 0.7 && ent.z < 4.2) {
          const dx = player.x - ent.x;
          const dy = player.y - ent.y;
          const d = Math.hypot(dx, dy);
          if (d < magnetWorldRadius && d > 0.01) {
            const pull = (1 - d / magnetWorldRadius) * 2.4 * dt;
            ent.x += (dx / d) * pull;
            ent.y += (dy / d) * pull;
          }
        }

        // Collision when crossing player depth slice z ∈ [0.65, 1.38]
        if (ent.z >= 0.62 && ent.z <= 1.38) {
          const dxy = Math.hypot(ent.x - player.x, ent.y - player.y);
          const catchR = ent.radius + (tier === 'kinder' ? 0.24 : ent.kind === 'ring' ? 0.24 : 0.16);
          if (dxy <= catchR) {
            collectEntity(ent, false, false);
            continue;
          }
        }

        if (ent.z > 0.32) {
          kept.push(ent);
        }
      }
      entities = kept;

      // Update 3D particles & floaters
      particles = particles.filter((p) => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z = Math.max(0.35, p.z + p.vz * dt);
        p.life -= dt;
        return p.life > 0;
      });
      floats = floats.filter((f) => {
        f.sy -= 44 * dt;
        f.life -= dt;
        return f.life > 0;
      });

      // ==================== RENDER 3D SCENE ====================
      ctx.save();
      if (screenShake > 0) {
        ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
      }

      const vpX = width * 0.5;
      const vpY = height * (tier === 'kinder' ? 0.36 : 0.38);

      // 1. Rich 3D Sky & Horizon Backdrop
      const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
      if (tier === 'senior') {
        bgGrad.addColorStop(0, '#030817');
        bgGrad.addColorStop(0.42, '#0B1D3D');
        bgGrad.addColorStop(1, '#102F5C');
      } else if (tier === 'kinder') {
        bgGrad.addColorStop(0, '#60A5FA');
        bgGrad.addColorStop(0.4, '#BAE6FD');
        bgGrad.addColorStop(0.46, '#86EFAC');
        bgGrad.addColorStop(1, '#22C55E');
      } else {
        bgGrad.addColorStop(0, '#140E3A');
        bgGrad.addColorStop(0.4, '#4C1D95');
        bgGrad.addColorStop(0.62, '#9D174D');
        bgGrad.addColorStop(1, '#1E1B4B');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. 3D Perspective Floor Grid / Warp Tunnel / Rolling Meadow!
      if (tier === 'senior') {
        // 3D Warp Rings rushing forward toward camera!
        for (let i = 0; i < 6; i++) {
          const ringZ = 12 - ((elapsed * 3.8 + i * 2) % 11.4);
          const p = project(0, 0.02, ringZ);
          const rx = p.scale * width * 0.56;
          const ry = p.scale * height * 0.44;
          ctx.strokeStyle = `rgba(56, 189, 248, ${Math.min(0.32, (12 - ringZ) / 28)})`;
          ctx.lineWidth = Math.max(1, p.scale * 2.2);
          ctx.beginPath();
          ctx.ellipse(vpX, vpY, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Perspective cyber-grid floor
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
        ctx.lineWidth = 1;
        for (let gx = -5; gx <= 5; gx++) {
          const far = project(gx * 0.55, 0.98, 12);
          const near = project(gx * 0.55, 0.98, 0.85);
          ctx.beginPath();
          ctx.moveTo(far.sx, far.sy);
          ctx.lineTo(near.sx, near.sy);
          ctx.stroke();
        }
        for (let gz = 0; gz < 8; gz++) {
          const z = 12 - ((elapsed * 4.5 + gz * 1.45) % 11.1);
          const l = project(-2.8, 0.98, z);
          const r = project(2.8, 0.98, z);
          ctx.beginPath();
          ctx.moveTo(l.sx, l.sy);
          ctx.lineTo(r.sx, r.sy);
          ctx.stroke();
        }
      } else if (tier === 'middle') {
        // Glowing sunset sun at vanishing point + 3D canyon floor rays
        const sun = ctx.createRadialGradient(vpX, vpY, 6, vpX, vpY, 96);
        sun.addColorStop(0, 'rgba(254, 240, 138, 0.9)');
        sun.addColorStop(0.5, 'rgba(244, 114, 182, 0.35)');
        sun.addColorStop(1, 'rgba(168, 85, 247, 0)');
        ctx.fillStyle = sun;
        ctx.beginPath();
        ctx.arc(vpX, vpY, 96, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(249, 168, 212, 0.2)';
        ctx.lineWidth = 1.1;
        for (let gx = -4; gx <= 4; gx++) {
          const far = project(gx * 0.65, 1.0, 12);
          const near = project(gx * 0.65, 1.0, 0.85);
          ctx.beginPath();
          ctx.moveTo(far.sx, far.sy);
          ctx.lineTo(near.sx, near.sy);
          ctx.stroke();
        }
        for (let gz = 0; gz < 7; gz++) {
          const z = 12 - ((elapsed * 3.4 + gz * 1.65) % 11.1);
          const l = project(-2.8, 1.0, z);
          const r = project(2.8, 1.0, z);
          ctx.beginPath();
          ctx.moveTo(l.sx, l.sy);
          ctx.lineTo(r.sx, r.sy);
          ctx.stroke();
        }
      } else {
        // Kinder: Soft 3D Rainbow Arch + Rolling Meadow Depth Stripes
        const rainbowColors = ['#F87171', '#FB923C', '#FACC15', '#4ADE80', '#60A5FA', '#C084FC'];
        rainbowColors.forEach((c, idx) => {
          ctx.strokeStyle = c;
          ctx.globalAlpha = 0.38;
          ctx.lineWidth = 7;
          ctx.beginPath();
          ctx.arc(vpX, vpY + 24, 138 - idx * 8, Math.PI, 0);
          ctx.stroke();
        });
        ctx.globalAlpha = 1;
        // Perspective meadow path lines
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
        ctx.lineWidth = 1.5;
        for (let gz = 0; gz < 6; gz++) {
          const z = 11 - ((elapsed * 2.1 + gz * 1.75) % 10.2);
          const l = project(-2.6, 0.92, z);
          const r = project(2.6, 0.92, z);
          ctx.beginPath();
          ctx.moveTo(l.sx, l.sy);
          ctx.lineTo(r.sx, r.sy);
          ctx.stroke();
        }
      }

      // 3. 3D Starfield / Fireflies streaming forward!
      for (const st of bgStars) {
        const prevProj = project(st.x, st.y, st.z);
        st.z -= (tier === 'senior' ? 5.2 : tier === 'middle' ? 3.2 : 1.8) * dt;
        if (st.z <= 0.45) {
          st.z = 11.8;
          st.x = (Math.random() - 0.5) * 4.4;
          st.y = (Math.random() - 0.5) * 3.0;
          continue;
        }
        const curProj = project(st.x, st.y, st.z);
        const alpha = Math.min(0.95, (12 - st.z) / 9);
        if (tier === 'senior') {
          ctx.strokeStyle = `rgba(224, 242, 254, ${alpha})`;
          ctx.lineWidth = Math.max(1, curProj.scale * 2.1);
          ctx.beginPath();
          ctx.moveTo(prevProj.sx, prevProj.sy);
          ctx.lineTo(curProj.sx, curProj.sy);
          ctx.stroke();
        } else {
          ctx.fillStyle =
            tier === 'kinder'
              ? `rgba(255, 255, 255, ${alpha * 0.85})`
              : `rgba(253, 224, 71, ${alpha * 0.78})`;
          ctx.beginPath();
          ctx.arc(curProj.sx, curProj.sy, Math.max(1.2, curProj.scale * 3.2), 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 4. 3D Laser Bolts (Eliav)
      for (const l of lasers) {
        const head = project(l.x, l.y, l.z + 0.55);
        const tail = project(l.x, l.y, l.z);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = Math.max(2, tail.scale * 4.5);
        ctx.beginPath();
        ctx.moveTo(tail.sx, tail.sy);
        ctx.lineTo(head.sx, head.sy);
        ctx.stroke();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = Math.max(1, tail.scale * 1.8);
        ctx.stroke();
      }

      // 5. Depth-Sorted 3D Entities (painter's algorithm: farthest first!)
      const sortedEntities = [...entities].sort((a, b) => b.z - a.z);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      for (const ent of sortedEntities) {
        const proj = project(ent.x, ent.y, ent.z);
        const screenR = Math.max(8, ent.radius * proj.scale * Math.min(width, height) * 0.44);
        const depthAlpha = Math.min(1, (12.4 - ent.z) / 3.2);

        ctx.save();
        ctx.globalAlpha = depthAlpha;

        // Ground shadow cue on floor for true 3D spatial perception!
        const shadowProj = project(ent.x, 0.96, ent.z);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
        ctx.beginPath();
        ctx.ellipse(shadowProj.sx, shadowProj.sy, screenR * 0.75, screenR * 0.22, 0, 0, Math.PI * 2);
        ctx.fill();

        if (ent.kind === 'ring') {
          // 3D Glowing Rainbow Ring to fly through!
          ctx.strokeStyle = `hsl(${(ent.hue + elapsed * 90) % 360}, 95%, 68%)`;
          ctx.lineWidth = Math.max(3, screenR * 0.22);
          ctx.beginPath();
          ctx.arc(proj.sx, proj.sy, screenR * 1.15, 0, Math.PI * 2);
          ctx.stroke();
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
          ctx.lineWidth = Math.max(1.5, screenR * 0.08);
          ctx.beginPath();
          ctx.arc(proj.sx, proj.sy, screenR * 0.92, 0, Math.PI * 2);
          ctx.stroke();
        } else if (ent.kind === 'bubble') {
          // Glossy 3D Specular Bubble sphere for Tehila!
          const bGrad = ctx.createRadialGradient(
            proj.sx - screenR * 0.32,
            proj.sy - screenR * 0.32,
            screenR * 0.1,
            proj.sx,
            proj.sy,
            screenR
          );
          bGrad.addColorStop(0, 'rgba(255,255,255,0.92)');
          bGrad.addColorStop(0.45, `hsla(${ent.hue}, 92%, 78%, 0.48)`);
          bGrad.addColorStop(1, `hsla(${ent.hue}, 95%, 60%, 0.78)`);
          ctx.fillStyle = bGrad;
          ctx.strokeStyle = 'rgba(255,255,255,0.9)';
          ctx.lineWidth = Math.max(1.5, screenR * 0.08);
          ctx.beginPath();
          ctx.arc(proj.sx, proj.sy, screenR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (ent.emoji !== '🫧') {
            ctx.font = `${Math.round(screenR * 1.1)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
            ctx.fillText(ent.emoji, proj.sx, proj.sy + 1);
          }
        } else if (ent.isHazard && tier === 'senior') {
          // Spinning 3D faceted Asteroid with glowing red danger halo!
          ctx.translate(proj.sx, proj.sy);
          ctx.rotate(ent.spin);
          const rockGrad = ctx.createRadialGradient(-screenR * 0.28, -screenR * 0.28, 2, 0, 0, screenR);
          rockGrad.addColorStop(0, '#94A3B8');
          rockGrad.addColorStop(0.55, '#475569');
          rockGrad.addColorStop(1, '#1E293B');
          ctx.fillStyle = rockGrad;
          ctx.strokeStyle = '#FB7185';
          ctx.lineWidth = Math.max(1.5, screenR * 0.09);
          ctx.beginPath();
          for (let k = 0; k < 7; k++) {
            const ang = (Math.PI * 2 * k) / 7;
            const rr = screenR * (k % 2 === 0 ? 1.02 : 0.8);
            if (k === 0) ctx.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
            else ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Glowing 3D collectible orb + crisp emoji
          if (ent.isRare) {
            const glow = ctx.createRadialGradient(proj.sx, proj.sy, 2, proj.sx, proj.sy, screenR * 1.45);
            glow.addColorStop(0, 'rgba(253, 224, 71, 0.55)');
            glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(proj.sx, proj.sy, screenR * 1.45, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.font = `${Math.round(screenR * 1.45)}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
          ctx.fillText(ent.emoji, proj.sx, proj.sy);
        }

        // Draw subtle magnet energy tether beam when pulling!
        if (!ent.isHazard && magnetWorldRadius > 0 && ent.z > 0.7 && ent.z < 3.6) {
          const d = Math.hypot(player.x - ent.x, player.y - ent.y);
          if (d < magnetWorldRadius) {
            const pPos = project(player.x, player.y, player.z);
            ctx.strokeStyle = tier === 'kinder' ? 'rgba(244,114,182,0.45)' : 'rgba(56,189,248,0.42)';
            ctx.lineWidth = 2;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.moveTo(pPos.sx, pPos.sy);
            ctx.lineTo(proj.sx, proj.sy);
            ctx.stroke();
            ctx.setLineDash([]);
          }
        }

        ctx.restore();
      }

      // 6. Companion 3D Wingman
      const compProj = project(companion.x, companion.y, companion.z);
      ctx.save();
      ctx.fillStyle = 'rgba(253, 224, 71, 0.28)';
      ctx.beginPath();
      ctx.arc(compProj.sx, compProj.sy, Math.max(14, 21 * compProj.scale), 0, Math.PI * 2);
      ctx.fill();
      ctx.font = `${Math.max(18, Math.round(25 * compProj.scale))}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      ctx.fillText(curStats.petEmoji, compProj.sx, compProj.sy);
      ctx.restore();

      // 7. Player Craft / 3D Butterfly Glider / 3D Fairy
      const playerProj = project(player.x, player.y, player.z);
      ctx.save();
      if (player.invuln > 0 && Math.floor(elapsed * 16) % 2 === 0) {
        ctx.globalAlpha = 0.45;
      }
      if (tier === 'senior') {
        drawStarfighter3D(playerProj.sx, playerProj.sy, player.bank);
      } else if (tier === 'middle') {
        drawButterflyGlider3D(playerProj.sx, playerProj.sy, player.bank);
      } else {
        // Kinder: Fairy with rainbow aura & equipped Smiley charm!
        const aura = ctx.createRadialGradient(playerProj.sx, playerProj.sy, 4, playerProj.sx, playerProj.sy, 38);
        aura.addColorStop(0, 'rgba(255, 255, 255, 0.8)');
        aura.addColorStop(0.55, 'rgba(244, 114, 182, 0.4)');
        aura.addColorStop(1, 'rgba(244, 114, 182, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(playerProj.sx, playerProj.sy, 38, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '40px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
        ctx.fillText('🧚‍♀️', playerProj.sx, playerProj.sy);
        if (curStats.equippedSmileyEmoji) {
          ctx.fillStyle = curStats.equippedSmileyColor || 'rgba(253, 224, 71, 0.7)';
          ctx.beginPath();
          ctx.arc(playerProj.sx + 28, playerProj.sy - 20, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '17px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif';
          ctx.fillText(curStats.equippedSmileyEmoji, playerProj.sx + 28, playerProj.sy - 19);
        }
      }
      ctx.restore();

      // 8. 3D Particles
      for (const p of particles) {
        const pp = project(p.x, p.y, p.z);
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(pp.sx, pp.sy, Math.max(1.5, p.size * pp.scale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 9. Floating Score Popups
      ctx.font = 'bold 17px Heebo, system-ui, sans-serif';
      for (const f of floats) {
        ctx.globalAlpha = Math.min(1, f.life * 1.4);
        ctx.fillStyle = f.color;
        ctx.fillText(f.text, f.sx, f.sy);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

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
      window.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [tier, cappedDurationSec, finishNow]);

  return (
    <div className="world-canvas-game-wrap is-3d-engine">
      <div className="canvas-game-hud">
        <div className="canvas-hud-pills">
          <span className="arcade-pill engine-3d">🧊 3D</span>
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
        aria-label={`משחק ה-3D ל-60 שניות של ${childName}`}
      />

      <div className="canvas-controls-hint">
        {tier === 'kinder'
          ? '🧊 גַּן תְּלַת-מְמַדִּי (60 שְׁנִיּוֹת): לַחֲצִי עַל הַבּוּעוֹת הַזּוֹהֲרוֹת אוֹ הָזִיזִי אֶת הַפֵּיָה!'
          : tier === 'senior'
            ? '🧊 מנוע 3D (דקה אחת): גרור/חצים להטסת החללית · לייזר אוטומטי (או רווח/לחיצה) לפיצוץ אסטרואידים!'
            : '🧊 מנוע 3D (דקה אחת): גררי/חצים כדי לטוס דרך טבעות הקשת הזוהרות 🌈 ולהיזהר מענני סערה 🌩️!'}
        {stats.heroPerkLabel && <span className="canvas-perk-pill"> · {stats.heroPerkLabel}</span>}
      </div>
    </div>
  );
};
