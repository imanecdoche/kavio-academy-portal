export function IconModulInteraktif({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qmBlue" x1="5" y1="22" x2="21" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id="qmGreen" x1="23" y1="22" x2="39" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="qmAmber" x1="14" y1="8" x2="30" y2="24" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="40" rx="15" ry="2.2" fill="#0F172A" opacity="0.1" />
      {/* Bottom Left Block */}
      <path d="M7.5 21H18.5L21 24H5L7.5 21Z" fill="#93C5FD" />
      <rect x="9.5" y="18.5" width="7" height="2.5" rx="1.2" fill="#3B82F6" />
      <rect x="5" y="24" width="16" height="13" rx="3" fill="url(#qmBlue)" />
      <rect x="6.5" y="25.2" width="13" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.35" />
      {/* Bottom Right Block */}
      <path d="M25.5 21H36.5L39 24H23L25.5 21Z" fill="#6EE7B7" />
      <rect x="27.5" y="18.5" width="7" height="2.5" rx="1.2" fill="#10B981" />
      <rect x="23" y="24" width="16" height="13" rx="3" fill="url(#qmGreen)" />
      <rect x="24.5" y="25.2" width="13" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.35" />
      {/* Top Block */}
      <path d="M16.5 7H27.5L30 10H14L16.5 7Z" fill="#FDE68A" />
      <rect x="18.5" y="4.5" width="7" height="2.5" rx="1.2" fill="#F59E0B" />
      <rect x="14" y="10" width="16" height="13" rx="3" fill="url(#qmAmber)" />
      <rect x="15.5" y="11.2" width="13" height="1.5" rx="0.75" fill="#FFFFFF" opacity="0.45" />
    </svg>
  );
}

export function IconLatihanSoal({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qmBoard" x1="10" y1="8" x2="34" y2="39" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6EE7B7" />
          <stop offset="100%" stopColor="#059669" />
        </linearGradient>
        <linearGradient id="qmClip" x1="16" y1="4" x2="28" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="40.5" rx="12" ry="2.2" fill="#0F172A" opacity="0.1" />
      {/* Board base 3D thickness */}
      <rect x="10" y="9" width="25" height="30" rx="5" fill="#047857" />
      {/* Board front */}
      <rect x="9" y="7" width="25" height="30" rx="5" fill="url(#qmBoard)" />
      {/* Inner sheet */}
      <rect x="12.5" y="11.5" width="18" height="22" rx="3" fill="#FFFFFF" opacity="0.92" />
      {/* Top 3D clip */}
      <rect x="16" y="4.5" width="11" height="5.5" rx="2.5" fill="url(#qmClip)" />
      <rect x="17.5" y="5.5" width="8" height="1.4" rx="0.7" fill="#FFFFFF" opacity="0.35" />
      {/* Question mark */}
      <path
        d="M19 18.2C19 16.5 20.3 15.3 22 15.3C23.7 15.3 24.9 16.4 24.9 17.9C24.9 19.1 23.9 19.8 22.8 20.5C22.2 20.9 22 21.4 22 22.2"
        stroke="#059669"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <circle cx="22" cy="25.8" r="1.4" fill="#059669" />
      <rect x="16" y="29" width="11" height="2" rx="1" fill="#A7F3D0" />
    </svg>
  );
}

export function IconKirimTugas({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qmPlaneTop" x1="8" y1="8" x2="37" y2="25" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="qmPlaneShadow" x1="16" y1="20" x2="36" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="39.5" rx="13" ry="2.2" fill="#0F172A" opacity="0.1" />
      {/* Lower shaded wing */}
      <path d="M37 8L18 24.5L23.5 36L37 8Z" fill="url(#qmPlaneShadow)" />
      {/* Upper bright wing */}
      <path d="M37 8L6 19.5L18 24.5L37 8Z" fill="url(#qmPlaneTop)" />
      {/* Inner crease highlight */}
      <path d="M37 8L18 24.5L20 31.5L23.5 26.5L37 8Z" fill="#FEF3C7" opacity="0.65" />
    </svg>
  );
}

export function IconVideoBelajar({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qmScreen" x1="6" y1="9" x2="38" y2="35" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#4338CA" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="39" rx="15" ry="2.2" fill="#0F172A" opacity="0.1" />
      {/* 3D backing depth */}
      <rect x="6.5" y="10.5" width="32" height="24" rx="6.5" fill="#312E81" />
      {/* Main 3D display */}
      <rect x="5.5" y="8.5" width="32" height="24" rx="6.5" fill="url(#qmScreen)" />
      {/* Top gloss */}
      <rect x="8.5" y="10" width="26" height="2.2" rx="1.1" fill="#FFFFFF" opacity="0.35" />
      {/* Play disc */}
      <circle cx="21.5" cy="20.5" r="7.5" fill="#FFFFFF" opacity="0.95" />
      <path d="M19.3 16.9L25.6 20.5L19.3 24.1V16.9Z" fill="#4F46E5" />
    </svg>
  );
}

export function IconDokumenPDF({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qmPdfPage" x1="10" y1="6" x2="34" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#FFE4E6" />
        </linearGradient>
        <linearGradient id="qmPdfRibbon" x1="12" y1="18" x2="30" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="40.5" rx="12" ry="2.2" fill="#0F172A" opacity="0.1" />
      {/* Back sheet depth */}
      <rect x="11.5" y="8" width="22.5" height="29.5" rx="4.5" fill="#FDA4AF" />
      {/* Front 3D sheet */}
      <path
        d="M12.5 6H25.5L32.5 13V34C32.5 35.65 31.15 37 29.5 37H12.5C10.85 37 9.5 35.65 9.5 34V9C9.5 7.35 10.85 6 12.5 6Z"
        fill="url(#qmPdfPage)"
      />
      {/* Folded corner */}
      <path d="M25.5 6V11.5C25.5 12.3 26.2 13 27 13H32.5L25.5 6Z" fill="#FB7185" opacity="0.55" />
      {/* 3D PDF pill */}
      <rect x="13" y="18" width="16" height="8" rx="2.5" fill="url(#qmPdfRibbon)" />
      <rect x="14.5" y="19.2" width="13" height="1.2" rx="0.6" fill="#FFFFFF" opacity="0.35" />
      <rect x="14" y="29.5" width="14" height="2.4" rx="1.2" fill="#FDA4AF" />
    </svg>
  );
}

export function IconRaportProgres({ className = 'w-10 h-10' }) {
  return (
    <svg viewBox="0 0 44 44" fill="none" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="qmMedal" x1="12" y1="6" x2="32" y2="27" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="100%" stopColor="#0F766E" />
        </linearGradient>
        <linearGradient id="qmStar" x1="17" y1="11" x2="27" y2="22" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <ellipse cx="22" cy="40.5" rx="12" ry="2.2" fill="#0F172A" opacity="0.1" />
      {/* Ribbons */}
      <path d="M16 23L12.5 37.5L19.5 34L22 25" fill="#0D9488" />
      <path d="M28 23L31.5 37.5L24.5 34L22 25" fill="#14B8A6" />
      {/* Medal 3D backing */}
      <circle cx="22.5" cy="17.5" r="11" fill="#115E59" />
      {/* Medal face */}
      <circle cx="22" cy="16.5" r="11" fill="url(#qmMedal)" />
      <circle cx="22" cy="16.5" r="8.2" fill="#CCFBF1" opacity="0.22" />
      {/* 3D Star */}
      <path
        d="M22 10.2L23.9 14L28.1 14.6L25 17.6L25.8 21.8L22 19.8L18.2 21.8L19 17.6L15.9 14.6L20.1 14L22 10.2Z"
        fill="url(#qmStar)"
      />
    </svg>
  );
}
