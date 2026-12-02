export function Book3DIcon({ variant = 'emerald', className = 'w-11 h-11' }) {
  const isEmerald = variant === 'emerald';
  const coverLight = isEmerald ? '#34D399' : '#60A5FA';
  const coverDark = isEmerald ? '#059669' : '#1D4ED8';
  const spineColor = isEmerald ? '#047857' : '#1E40AF';

  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`bookCover-${variant}`} x1="8" y1="6" x2="40" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={coverLight} />
          <stop offset="100%" stopColor={coverDark} />
        </linearGradient>
        <linearGradient id={`bookPages-${variant}`} x1="12" y1="32" x2="39" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="24" cy="43" rx="14" ry="2.5" fill="#0F172A" opacity="0.1" />

      {/* Back cover */}
      <rect x="11" y="9" width="28" height="32" rx="4" fill={spineColor} />

      {/* 3D Page stack */}
      <path d="M12 34H37.5C38.3 34 39 34.7 39 35.5V38C39 39.1 38.1 40 37 40H13C11.9 40 11 39.1 11 38V35C11 34.4 11.4 34 12 34Z" fill={`url(#bookPages-${variant})`} />

      {/* Front 3D cover */}
      <rect x="9" y="6" width="29" height="30" rx="4.5" fill={`url(#bookCover-${variant})`} />

      {/* Spine highlight */}
      <rect x="9" y="6" width="5.5" height="30" rx="2.5" fill={spineColor} opacity="0.45" />
      <rect x="14.5" y="6" width="1" height="30" fill="#FFFFFF" opacity="0.25" />

      {/* Cover badge / lines */}
      <rect x="19" y="13" width="14" height="4" rx="2" fill="#FFFFFF" opacity="0.9" />
      <rect x="19" y="20" width="10" height="2.5" rx="1.25" fill="#FFFFFF" opacity="0.6" />
    </svg>
  );
}

export function Lock3DIcon({ className = 'w-11 h-11' }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="lockBody3d" x1="12" y1="20" x2="36" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#CBD5E1" />
          <stop offset="100%" stopColor="#64748B" />
        </linearGradient>
        <linearGradient id="lockShackle3d" x1="16" y1="6" x2="32" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="24" cy="43" rx="12" ry="2.5" fill="#0F172A" opacity="0.1" />

      {/* 3D Shackle */}
      <path
        d="M16.5 21V15.5C16.5 11.36 19.86 8 24 8C28.14 8 31.5 11.36 31.5 15.5V21"
        stroke="url(#lockShackle3d)"
        strokeWidth="4.5"
        strokeLinecap="round"
      />

      {/* 3D Lock Body */}
      <rect x="11" y="19" width="26" height="22" rx="6" fill="url(#lockBody3d)" />
      {/* Top bevel highlight */}
      <rect x="12.5" y="20" width="23" height="3" rx="1.5" fill="#FFFFFF" opacity="0.45" />

      {/* Keyhole */}
      <circle cx="24" cy="28.5" r="2.6" fill="#334155" />
      <path d="M22.7 30H25.3L26 35H22L22.7 30Z" fill="#334155" />
    </svg>
  );
}
