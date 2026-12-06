import React from 'react';
import { getSmileyById, type ShopSmiley } from '../data/shopItems';

interface SmileyBadgeProps {
  smiley?: ShopSmiley | null;
  smileyId?: string;
  size?: number;
  className?: string;
  showTitleTooltip?: boolean;
}

function renderShapePath(shape: ShopSmiley['shape']): React.ReactNode {
  switch (shape) {
    case 'heart':
      return (
        <path d="M50 88 C22 70 10 52 10 34 C10 19 22 10 35 10 C43 10 47 15 50 21 C53 15 57 10 65 10 C78 10 90 19 90 34 C90 52 78 70 50 88 Z" />
      );
    case 'star':
      return (
        <polygon points="50,6 62,34 93,37 69,57 76,88 50,72 24,88 31,57 7,37 38,34" />
      );
    case 'flower':
      return (
        <path d="M50 8 C62 8 68 18 64 28 C76 23 89 31 88 43 C87 54 78 59 69 57 C79 65 78 81 67 86 C57 90 48 84 46 76 C44 84 35 90 25 86 C14 81 13 65 23 57 C14 59 5 54 4 43 C3 31 16 23 28 28 C24 18 30 8 50 8 Z" />
      );
    case 'cloud':
      return (
        <path d="M26 78 H75 C85 78 92 71 92 61 C92 52 86 45 78 44 C76 30 65 20 51 20 C39 20 29 28 26 39 C16 40 9 48 9 59 C9 70 16 78 26 78 Z" />
      );
    case 'diamond':
      return <polygon points="50,7 91,42 50,92 9,42" />;
    case 'crown':
      return (
        <path d="M12 78 L10 30 L32 48 L50 18 L68 48 L90 30 L88 78 Z" />
      );
    case 'butterfly':
      return (
        <path d="M50 38 C38 14 10 14 10 36 C10 50 24 54 34 54 C20 58 14 72 24 82 C34 90 46 78 50 64 C54 78 66 90 76 82 C86 72 80 58 66 54 C76 54 90 50 90 36 C90 14 62 14 50 38 Z" />
      );
    case 'sun':
      return (
        <polygon points="50,4 58,20 74,11 72,28 90,28 80,43 96,50 80,57 90,72 72,72 74,89 58,80 50,96 42,80 26,89 28,72 10,72 20,57 4,50 20,43 10,28 28,28 26,11 42,20" />
      );
    case 'ribbon':
      return (
        <path d="M50 10 C70 10 86 24 86 44 C86 58 77 70 64 75 L74 93 L50 83 L26 93 L36 75 C23 70 14 58 14 44 C14 24 30 10 50 10 Z" />
      );
    case 'sparkle':
    default:
      return (
        <path d="M50 6 Q57 42 94 50 Q57 58 50 94 Q43 58 6 50 Q43 42 50 6 Z" />
      );
  }
}

export const SmileyBadge: React.FC<SmileyBadgeProps> = ({
  smiley,
  smileyId,
  size = 56,
  className = '',
  showTitleTooltip = true,
}) => {
  const def = smiley || (smileyId ? getSmileyById(smileyId) : null);
  if (!def) return null;

  const gradId = `smg_${def.id}_${size}`;
  const emojiSize = Math.round(size * 0.44);

  return (
    <span
      className={`smiley-badge-frame shape-${def.shape} ${className}`}
      style={{ width: size, height: size }}
      title={showTitleTooltip ? `${def.name} (${def.shapeLabelHe})` : undefined}
      aria-label={def.name}
    >
      <svg viewBox="0 0 100 100" className="smiley-badge-svg" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={def.bgFrom} />
            <stop offset="100%" stopColor={def.bgTo} />
          </linearGradient>
        </defs>
        <g
          fill={`url(#${gradId})`}
          stroke={def.borderColor}
          strokeWidth="4.5"
          strokeLinejoin="round"
        >
          {renderShapePath(def.shape)}
        </g>
        {/* Subtle top glossy highlight */}
        <ellipse cx="42" cy="30" rx="16" ry="7" fill="rgba(255,255,255,0.34)" transform="rotate(-18 42 30)" />
      </svg>
      <span className="smiley-badge-emoji" style={{ fontSize: `${emojiSize}px` }}>
        {def.faceEmoji}
      </span>
    </span>
  );
};
