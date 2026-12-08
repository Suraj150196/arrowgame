import React from 'react';
import { getAvatarById } from '../data/avatars';

interface AvatarBadgeProps {
  avatarId?: string;
  size?: number;
  highlightBorder?: boolean;
}

export const AvatarBadge: React.FC<AvatarBadgeProps> = ({
  avatarId,
  size = 54,
  highlightBorder = true,
}) => {
  const avatar = getAvatarById(avatarId);

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        background: `linear-gradient(145deg, ${avatar.bgStart}, ${avatar.bgEnd})`,
        border: highlightBorder ? `2px solid ${avatar.accent}` : '1px solid rgba(255,255,255,0.18)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        flexShrink: 0,
        boxShadow: highlightBorder ? `0 4px 14px ${avatar.accent}28` : undefined,
      }}
    >
      {avatar.kind === 'emblem' ? (
        <svg width={size * 0.68} height={size * 0.68} viewBox="0 0 36 36" fill="none" aria-hidden="true">
          {avatar.id === 'arrow_scout' ? (
            <>
              <circle cx="18" cy="13" r="5.5" fill={avatar.accent} fillOpacity="0.25" stroke={avatar.accent} strokeWidth="2" />
              <path d="M8 29c1.8-4.5 5.4-6.5 10-6.5s8.2 2 10 6.5" stroke={avatar.accent} strokeWidth="2.2" strokeLinecap="round" />
              <path d="M18 4l2.5 3.5h-5L18 4z" fill="#FFFFFF" />
            </>
          ) : (
            <>
              <polygon points="18,5 30,27 18,22 6,27" fill={avatar.accent} fillOpacity="0.3" stroke={avatar.accent} strokeWidth="2" strokeLinejoin="round" />
              <circle cx="18" cy="17" r="2.6" fill="#FFFFFF" />
            </>
          )}
        </svg>
      ) : (
        <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
          {avatar.id === 'marcus_pro' && (
            <>
              {/* Suit & Red Tie */}
              <path d="M10 64c2-13 11-18 22-18s20 5 22 18H10z" fill="#1E293B" />
              <path d="M26 46l6 14 6-14H26z" fill="#F8FAFC" />
              <path d="M30.5 49l1.5 11 1.5-11-1.5-2.5-1.5 2.5z" fill="#EF4444" />
              {/* Neck & Face */}
              <rect x="27" y="38" width="10" height="10" rx="4" fill="#F3C6A5" />
              <circle cx="20" cy="29" r="3" fill="#E8B28E" />
              <circle cx="44" cy="29" r="3" fill="#E8B28E" />
              <path d="M21 24c0-7 5-12 11-12s11 5 11 12v8c0 6.5-5 11-11 11s-11-4.5-11-11v-8z" fill="#F6D0B4" />
              {/* Hair & Beard */}
              <path d="M20 25c0-9 5-14 12-14 7.5 0 12 4.5 12 14-2.5-4-6-6-12-6s-9.5 2-12 6z" fill="#0F172A" />
              <path d="M21 31c0 7 4.5 12 11 12s11-5 11-12c-1.5 3-4.5 4.5-11 4.5S22.5 34 21 31z" fill="#1E293B" />
              {/* Glasses & Eyes */}
              <rect x="23" y="25" width="7.5" height="5.5" rx="1.5" stroke="#0F172A" strokeWidth="1.4" fill="#FFFFFF" fillOpacity="0.25" />
              <rect x="33.5" y="25" width="7.5" height="5.5" rx="1.5" stroke="#0F172A" strokeWidth="1.4" fill="#FFFFFF" fillOpacity="0.25" />
              <line x1="30.5" y1="27.5" x2="33.5" y2="27.5" stroke="#0F172A" strokeWidth="1.4" />
              <circle cx="26.8" cy="27.8" r="1.2" fill="#0F172A" />
              <circle cx="37.2" cy="27.8" r="1.2" fill="#0F172A" />
              <path d="M29.5 37.5c1.5 1 3.5 1 5 0" stroke="#F6D0B4" strokeWidth="1.4" strokeLinecap="round" />
            </>
          )}

          {avatar.id === 'elena_ace' && (
            <>
              {/* Long Dark Hair Back */}
              <path d="M18 24c0-9 6-14 14-14s14 5 14 14l2 22H16l2-22z" fill="#0F172A" />
              {/* Sleeveless Collared Top */}
              <path d="M11 64c2-12 10-17 21-17s19 5 21 17H11z" fill="#F8FAFC" />
              <path d="M25 47l7 8 7-8" stroke="#047857" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
              <rect x="27" y="38" width="10" height="10" rx="4" fill="#F5C9AA" />
              <path d="M21 24c0-6.5 4.8-11 11-11s11 4.5 11 11v7c0 6-4.8 10.5-11 10.5S21 37 21 31v-7z" fill="#F8D5BC" />
              <path d="M20 23c2-6 7-9 12-9 6 0 10 3.5 12 9-3-3-7-4.5-12-4.5s-8.5 1.5-12 4.5z" fill="#0F172A" />
              <circle cx="27" cy="27.5" r="1.3" fill="#0F172A" />
              <circle cx="37" cy="27.5" r="1.3" fill="#0F172A" />
              <path d="M29.5 35.5c1.5 1.1 3.5 1.1 5 0" stroke="#D97757" strokeWidth="1.5" strokeLinecap="round" />
            </>
          )}

          {avatar.id === 'devon_sage' && (
            <>
              {/* Tan Collared Shirt */}
              <path d="M10 64c2-13 11-18 22-18s20 5 22 18H10z" fill="#D4A373" />
              <path d="M25 46l7 7 7-7" stroke="#78350F" strokeWidth="1.8" fill="none" />
              <rect x="27" y="38" width="10" height="10" rx="4" fill="#6F4E37" />
              <circle cx="20" cy="29" r="3" fill="#5C3D28" />
              <circle cx="44" cy="29" r="3" fill="#5C3D28" />
              <path d="M21 24c0-7 5-11.5 11-11.5s11 4.5 11 11.5v7.5c0 6.5-5 11-11 11s-11-4.5-11-11V24z" fill="#7C543A" />
              <path d="M19.5 23c0-7 5-12.5 12.5-12.5S44.5 16 44.5 23c-2.5-3.5-6-5-12.5-5S22 19.5 19.5 23z" fill="#0F172A" />
              <path d="M21 31c0 7 4.5 11.5 11 11.5s11-4.5 11-11.5c-2 3-5 4.5-11 4.5S23 34 21 31z" fill="#1E293B" />
              <circle cx="27" cy="27" r="1.3" fill="#0F172A" />
              <circle cx="37" cy="27" r="1.3" fill="#0F172A" />
              <path d="M29.5 37.2c1.5 0.9 3.5 0.9 5 0" stroke="#A47152" strokeWidth="1.4" strokeLinecap="round" />
            </>
          )}

          {avatar.id === 'aria_blaze' && (
            <>
              <path d="M17 24c0-9 6.5-14 15-14s15 5 15 14l1 20H16l1-20z" fill="#0F172A" />
              {/* Coral Top + Navy Blazer */}
              <path d="M10 64c2-12 10-17 22-17s20 5 22 17H10z" fill="#1E293B" />
              <path d="M25 47l7 17 7-17H25z" fill="#FB7185" />
              <rect x="27" y="38" width="10" height="10" rx="4" fill="#F3C6A5" />
              <path d="M21 24c0-6.5 4.8-11 11-11s11 4.5 11 11v7c0 6-4.8 10.5-11 10.5S21 37 21 31v-7z" fill="#F7D1B5" />
              <path d="M20 22.5c2.5-5.5 7-8.5 12-8.5s9.5 3 12 8.5c-3.5-2.5-7.5-4-12-4s-8.5 1.5-12 4z" fill="#0F172A" />
              <circle cx="27" cy="27.5" r="1.3" fill="#0F172A" />
              <circle cx="37" cy="27.5" r="1.3" fill="#0F172A" />
              <path d="M29.5 35.5c1.5 1.1 3.5 1.1 5 0" stroke="#E11D48" strokeWidth="1.5" strokeLinecap="round" />
            </>
          )}

          {avatar.id === 'kenji_zen' && (
            <>
              {/* Slate Suit & Tie */}
              <path d="M10 64c2-13 11-18 22-18s20 5 22 18H10z" fill="#334155" />
              <path d="M26 46l6 14 6-14H26z" fill="#FFFFFF" />
              <path d="M30.5 49l1.5 11 1.5-11-1.5-2.5-1.5 2.5z" fill="#0F172A" />
              <rect x="27" y="38" width="10" height="10" rx="4" fill="#F1C29B" />
              <path d="M21 24c0-6.5 4.8-11 11-11s11 4.5 11 11v7.5c0 6-4.8 10.5-11 10.5S21 37.5 21 31.5V24z" fill="#F6CEAB" />
              <path d="M20 23c1-7 5.5-11.5 12-11.5S43 16 44 23c-3-3.5-7-5-12-5s-9 1.5-12 5z" fill="#0F172A" />
              <rect x="23" y="25" width="7.5" height="5" rx="1.4" stroke="#0F172A" strokeWidth="1.4" fill="#FFFFFF" fillOpacity="0.2" />
              <rect x="33.5" y="25" width="7.5" height="5" rx="1.4" stroke="#0F172A" strokeWidth="1.4" fill="#FFFFFF" fillOpacity="0.2" />
              <line x1="30.5" y1="27.5" x2="33.5" y2="27.5" stroke="#0F172A" strokeWidth="1.4" />
              <circle cx="26.8" cy="27.6" r="1.2" fill="#0F172A" />
              <circle cx="37.2" cy="27.6" r="1.2" fill="#0F172A" />
              <path d="M29.5 36c1.5 0.9 3.5 0.9 5 0" stroke="#B47B56" strokeWidth="1.4" strokeLinecap="round" />
            </>
          )}

          {avatar.id === 'zoe_nova' && (
            <>
              {/* Textured Afro */}
              <circle cx="32" cy="24" r="15" fill="#0F172A" />
              {/* Cyan Sweater + White Collar */}
              <path d="M10 64c2-12 10-17 22-17s20 5 22 17H10z" fill="#0284C7" />
              <path d="M25 47l7 7 7-7" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinejoin="round" />
              <rect x="27" y="38" width="10" height="10" rx="4" fill="#A66E4E" />
              <path d="M22 24c0-6 4.5-10 10-10s10 4 10 10v7c0 5.5-4.5 9.5-10 9.5s-10-4-10-9.5v-7z" fill="#B87B58" />
              <circle cx="27.5" cy="27.5" r="1.3" fill="#0F172A" />
              <circle cx="36.5" cy="27.5" r="1.3" fill="#0F172A" />
              <path d="M29.5 35c1.5 1.1 3.5 1.1 5 0" stroke="#DC2626" strokeWidth="1.6" strokeLinecap="round" />
            </>
          )}
        </svg>
      )}
    </div>
  );
};
