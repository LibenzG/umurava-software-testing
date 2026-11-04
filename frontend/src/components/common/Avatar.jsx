import React, { useState } from 'react';

const COLOR_PALETTES = [
  'bg-emerald-700 text-white',
  'bg-amber-600 text-white',
  'bg-slate-800 text-white',
  'bg-teal-700 text-white',
  'bg-blue-700 text-white',
  'bg-purple-800 text-white',
];

const SIZE_CLASSES = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-base',
  xl: 'w-24 h-24 text-xl',
};

/**
 * Neutral Avatar Component
 * Displays user photo if valid and loaded, otherwise renders initials
 * on a dignified Rwandan-inspired circular background.
 */
export default function Avatar({ src, name = 'User', size = 'md', className = '' }) {
  const [imgError, setImgError] = useState(false);

  // Compute initials (e.g. "Jean-Luc Habimana" -> "JH", "Aline Mutesi" -> "AM")
  const getInitials = (fullName) => {
    if (!fullName || typeof fullName !== 'string') return 'U';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  };

  // Deterministic color selection based on name
  const getColorClass = (fullName) => {
    let hash = 0;
    for (let i = 0; i < fullName.length; i++) {
      hash = fullName.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash) % COLOR_PALETTES.length;
    return COLOR_PALETTES[index];
  };

  const sizeClass = SIZE_CLASSES[size] || SIZE_CLASSES.md;
  const initials = getInitials(name);
  const colorClass = getColorClass(name);

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        onError={() => setImgError(true)}
        className={`${sizeClass} rounded-2xl object-cover ring-2 ring-emerald-500/20 shadow-xs ${className}`}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-2xl ${colorClass} font-extrabold font-['Outfit'] flex items-center justify-center tracking-wider shadow-xs select-none ${className}`}
      title={name}
      aria-label={name}
    >
      <span>{initials}</span>
    </div>
  );
}
