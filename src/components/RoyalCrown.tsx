import React, { useId } from 'react';

interface RoyalCrownProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: { width: 32, height: 26 },
  md: { width: 58, height: 48 },
  lg: { width: 88, height: 72 },
};

export const RoyalCrown: React.FC<RoyalCrownProps> = ({
  size = 'lg',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const { width, height } = SIZE_MAP[size];

  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 120 96"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`goldMain-${uid}`} x1="18" y1="16" x2="102" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="35%" stopColor="#FACC15" />
          <stop offset="72%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
        <linearGradient id={`goldBand-${uid}`} x1="20" y1="68" x2="100" y2="86" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="50%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <linearGradient id={`goldBack-${uid}`} x1="60" y1="22" x2="60" y2="72" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
        <radialGradient id={`ruby-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="45%" stopColor="#F43F5E" />
          <stop offset="100%" stopColor="#9F1239" />
        </radialGradient>
        <radialGradient id={`sapphire-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#BAE6FD" />
          <stop offset="50%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#0369A1" />
        </radialGradient>
        <radialGradient id={`emerald-${uid}`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#A7F3D0" />
          <stop offset="50%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#047857" />
        </radialGradient>
        <radialGradient id={`pearl-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#D97706" />
        </radialGradient>
      </defs>

      {/* Subtle sparkles */}
      <path
        d="M14 16L16 21L21 23L16 25L14 30L12 25L7 23L12 21L14 16Z"
        fill="#FEF08A"
      />
      <path
        d="M107 14L109 19L114 21L109 23L107 28L105 23L100 21L105 19L107 14Z"
        fill="#FDE047"
      />
      <circle cx="60" cy="7" r="2.2" fill="#FEF9C3" />

      {/* Back inner velvet/gold depth */}
      <path
        d="M27 68L38 35L60 47L82 35L93 68H27Z"
        fill={`url(#goldBack-${uid})`}
        stroke="#78350F"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />

      {/* Main 3-peak royal crown body */}
      <path
        d="M20 71L13 33L39 50L60 22L81 50L107 33L100 71H20Z"
        fill={`url(#goldMain-${uid})`}
        stroke="#78350F"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* Inner golden highlight along peaks */}
      <path
        d="M24 64L19 39L39 53L60 28L81 53L101 39L96 64"
        stroke="#FEF9C3"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />

      {/* Crown base band */}
      <rect
        x="18"
        y="69"
        width="84"
        height="15"
        rx="7.5"
        fill={`url(#goldBand-${uid})`}
        stroke="#78350F"
        strokeWidth="3.2"
      />
      {/* Band sheen */}
      <path
        d="M26 73.5H94"
        stroke="#FEF08A"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.65"
      />

      {/* Top crown pearls */}
      <circle cx="13" cy="30" r="6" fill={`url(#pearl-${uid})`} stroke="#78350F" strokeWidth="2.5" />
      <circle cx="60" cy="19" r="7.5" fill={`url(#pearl-${uid})`} stroke="#78350F" strokeWidth="2.6" />
      <circle cx="107" cy="30" r="6" fill={`url(#pearl-${uid})`} stroke="#78350F" strokeWidth="2.5" />
      <circle cx="38" cy="33" r="4.2" fill={`url(#pearl-${uid})`} stroke="#78350F" strokeWidth="2" />
      <circle cx="82" cy="33" r="4.2" fill={`url(#pearl-${uid})`} stroke="#78350F" strokeWidth="2" />

      {/* Center diamond ruby jewel */}
      <path
        d="M60 44L68 54L60 64L52 54L60 44Z"
        fill={`url(#ruby-${uid})`}
        stroke="#78350F"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path d="M58 49L62 52L59 55" stroke="#FFE4E6" strokeWidth="1.6" strokeLinecap="round" />

      {/* Side jewels */}
      <circle cx="37" cy="59" r="4.5" fill={`url(#sapphire-${uid})`} stroke="#78350F" strokeWidth="2" />
      <circle cx="83" cy="59" r="4.5" fill={`url(#emerald-${uid})`} stroke="#78350F" strokeWidth="2" />

      {/* Base band studs */}
      <circle cx="34" cy="76.5" r="2.6" fill="#FEF08A" />
      <circle cx="47" cy="76.5" r="2.6" fill="#FDA4AF" />
      <circle cx="60" cy="76.5" r="3.2" fill="#FEF08A" />
      <circle cx="73" cy="76.5" r="2.6" fill="#7DD3FC" />
      <circle cx="86" cy="76.5" r="2.6" fill="#FEF08A" />
    </svg>
  );
};
