export default function LogicBlocksIllustration({ className = 'w-16 h-16' }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="blueFront" x1="8" y1="42" x2="36" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="greenFront" x1="42" y1="42" x2="70" y2="66" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="amberFront" x1="25" y1="14" x2="53" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="40" cy="70" rx="30" ry="4.5" fill="#0F172A" opacity="0.1" />

      {/* BOTTOM LEFT 3D BLOCK (BLUE) */}
      {/* Top 3D face */}
      <path d="M12 38H34L38 43H8L12 38Z" fill="#60A5FA" />
      {/* Stud */}
      <ellipse cx="23" cy="37.5" rx="7" ry="2.6" fill="#93C5FD" />
      <rect x="16" y="34.5" width="14" height="3" rx="1.5" fill="#3B82F6" />
      <ellipse cx="23" cy="34.5" rx="7" ry="2.4" fill="#93C5FD" />
      {/* Front 3D face */}
      <rect x="8" y="43" width="30" height="22" rx="4" fill="url(#blueFront)" />
      {/* Bevel highlight */}
      <rect x="10" y="44.5" width="26" height="2" rx="1" fill="#FFFFFF" opacity="0.3" />
      <rect x="15" y="52" width="16" height="3.5" rx="1.75" fill="#BFDBFE" opacity="0.7" />

      {/* BOTTOM RIGHT 3D BLOCK (EMERALD) */}
      {/* Top 3D face */}
      <path d="M46 38H68L72 43H42L46 38Z" fill="#6EE7B7" />
      {/* Stud */}
      <ellipse cx="57" cy="37.5" rx="7" ry="2.6" fill="#A7F3D0" />
      <rect x="50" y="34.5" width="14" height="3" rx="1.5" fill="#10B981" />
      <ellipse cx="57" cy="34.5" rx="7" ry="2.4" fill="#A7F3D0" />
      {/* Front 3D face */}
      <rect x="42" y="43" width="30" height="22" rx="4" fill="url(#greenFront)" />
      {/* Bevel highlight */}
      <rect x="44" y="44.5" width="26" height="2" rx="1" fill="#FFFFFF" opacity="0.35" />
      <rect x="49" y="52" width="16" height="3.5" rx="1.75" fill="#D1FAE5" opacity="0.75" />

      {/* TOP CENTER 3D BLOCK (AMBER) */}
      {/* Top 3D face */}
      <path d="M29 12H51L55 17H25L29 12Z" fill="#FDE68A" />
      {/* Stud */}
      <ellipse cx="40" cy="11.5" rx="7" ry="2.6" fill="#FEF3C7" />
      <rect x="33" y="8.5" width="14" height="3" rx="1.5" fill="#F59E0B" />
      <ellipse cx="40" cy="8.5" rx="7" ry="2.4" fill="#FEF3C7" />
      {/* Front 3D face */}
      <rect x="25" y="17" width="30" height="22" rx="4" fill="url(#amberFront)" />
      {/* Bevel highlight */}
      <rect x="27" y="18.5" width="26" height="2" rx="1" fill="#FFFFFF" opacity="0.4" />
      <rect x="32" y="26" width="16" height="3.5" rx="1.75" fill="#FEF3C7" opacity="0.85" />
    </svg>
  );
}
