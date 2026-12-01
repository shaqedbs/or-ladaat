import React from 'react';
import { SHOP_AVATARS, SHOP_FRAMES } from '../data/shopItems';

interface AvatarProps {
  avatarId: string;
  frameId?: string;
  size?: number;
  alt?: string;
}

const SVG_AVATARS: Record<string, { bg: string; emoji: string; accent: string }> = {
  owl: { bg: 'linear-gradient(135deg, #255C7A, #3C8AA6)', emoji: '🦉', accent: '#F4C860' },
  lion: { bg: 'linear-gradient(135deg, #C77A28, #E8A644)', emoji: '🦁', accent: '#FFF2CC' },
  deer: { bg: 'linear-gradient(135deg, #3D7A5A, #62A67C)', emoji: '🦌', accent: '#E8F7EE' },
  rocket: { bg: 'linear-gradient(135deg, #1B3E68, #286B9E)', emoji: '🚀', accent: '#FFD166' },
  butterfly: { bg: 'linear-gradient(135deg, #2F8A7B, #59B59F)', emoji: '🦋', accent: '#FFE6B5' },
  dolphin: { bg: 'linear-gradient(135deg, #12718C, #3CA5BE)', emoji: '🐬', accent: '#DFF7FF' },
  eagle: { bg: 'linear-gradient(135deg, #546A7B, #7B95A8)', emoji: '🦅', accent: '#FDE8B0' },
  compass: { bg: 'linear-gradient(135deg, #1F5178, #B88628)', emoji: '🧭', accent: '#FFF3D0' },
  'olive-dove': { bg: 'linear-gradient(135deg, #3C7C5C, #7AB38A)', emoji: '🕊️', accent: '#F4FAEE' },
  planet: { bg: 'linear-gradient(135deg, #1A3A5C, #2F7D8C)', emoji: '🪐', accent: '#F4C96B' },
  fox: { bg: 'linear-gradient(135deg, #B85A34, #DE844A)', emoji: '🦊', accent: '#FFF0DF' },
  lantern: { bg: 'linear-gradient(135deg, #164C6E, #D99226)', emoji: '🏮', accent: '#FFF2C2' },
  'phoenix-gold': { bg: 'linear-gradient(135deg, #C95B1E, #F0B642)', emoji: '🕊️', accent: '#FFF6D6' },
  'astro-whale': { bg: 'linear-gradient(135deg, #14284B, #3B7CA5)', emoji: '🐋', accent: '#DCEFFF' },
  'jerusalem-crown': { bg: 'linear-gradient(135deg, #A37212, #F2C94C)', emoji: '👑', accent: '#FFFBE0' },
  // Exclusive Boy avatars (Eliav)
  'boy-robot': { bg: 'linear-gradient(135deg, #1D4ED8, #0284C7)', emoji: '🤖', accent: '#BAE6FD' },
  'boy-shield': { bg: 'linear-gradient(135deg, #1E3A8A, #D97706)', emoji: '🛡️', accent: '#FEF3C7' },
  // Exclusive Older-Girl avatars (Hodaya)
  'girl-palette': { bg: 'linear-gradient(135deg, #7C3AED, #EC4899)', emoji: '🎨', accent: '#FCE7F3' },
  'girl-harp': { bg: 'linear-gradient(135deg, #0F766E, #F59E0B)', emoji: '🎵', accent: '#FEF3C7' },
  'girl-starlight': { bg: 'linear-gradient(135deg, #4338CA, #38BDF8)', emoji: '🌙', accent: '#E0F2FE' },
  'girl-crown': { bg: 'linear-gradient(135deg, #B45309, #FBBF24)', emoji: '👑', accent: '#FFFBEB' },
  // Exclusive Little-Girl Kindergarten avatars (Tehila)
  'kinder-bunny': { bg: 'linear-gradient(135deg, #F472B6, #FB923C)', emoji: '🐰', accent: '#FFF1F2' },
  'kinder-kitten': { bg: 'linear-gradient(135deg, #FBBF24, #FB7185)', emoji: '🐱', accent: '#FFFBEB' },
  'kinder-flower': { bg: 'linear-gradient(135deg, #34D399, #F472B6)', emoji: '🌸', accent: '#FDF2F8' },
  'kinder-rainbow': { bg: 'linear-gradient(135deg, #38BDF8, #F472B6)', emoji: '🌈', accent: '#EFF6FF' },
  'kinder-cupcake': { bg: 'linear-gradient(135deg, #FB7185, #FDE047)', emoji: '🧁', accent: '#FFF1F2' },
  'kinder-star': { bg: 'linear-gradient(135deg, #F59E0B, #FDE047)', emoji: '🌟', accent: '#FFFBEB' },
  'kinder-crown': { bg: 'linear-gradient(135deg, #EC4899, #FACC15)', emoji: '👑', accent: '#FEF9C3' },
};

export const ChildAvatar: React.FC<AvatarProps> = ({ avatarId, frameId = 'frame-classic', size = 72, alt = '' }) => {
  const frame = SHOP_FRAMES.find((f) => f.id === frameId) || SHOP_FRAMES[0];
  const avatarDef = SHOP_AVATARS.find((a) => a.id === avatarId);

  const baseStyle: React.CSSProperties = {
    width: size,
    height: size,
    borderRadius: '50%',
    border: frame.borderStyle,
    overflow: 'hidden',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    boxShadow: '0 6px 18px rgba(15, 35, 55, 0.14)',
    background: '#EEF4F9',
  };

  if (avatarDef?.imageSrc) {
    return (
      <div style={baseStyle} className="avatar-ring">
        <img
          src={avatarDef.imageSrc}
          alt={alt || avatarDef.name}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
      </div>
    );
  }

  const iconDef = SVG_AVATARS[avatarId] || SVG_AVATARS.owl;
  return (
    <div style={{ ...baseStyle, background: iconDef.bg }} className="avatar-ring" aria-label={alt || avatarId}>
      <span style={{ fontSize: Math.round(size * 0.54), lineHeight: 1, filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.18))' }}>
        {iconDef.emoji}
      </span>
    </div>
  );
};
