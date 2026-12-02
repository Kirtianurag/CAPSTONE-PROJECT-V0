import React from 'react';

/**
 * Official Government Landmark / Building Emblem
 * Matches SIH / MoSPI MPLADS architectural emblem specification.
 * Perfectly symmetrical 5-pillar classical architecture.
 */
export default function GovBuildingLogo({ className = "w-7 h-7 text-[#1E3A8A]" }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      {/* Triangular Roof Gable */}
      <path
        d="M15 42 L50 16 L85 42"
        stroke="currentColor"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Architrave / Top Beam */}
      <rect x="16" y="49" width="68" height="7" rx="2" fill="currentColor" />
      {/* 5 Perfectly Symmetrical Pillars */}
      <rect x="19" y="56" width="7" height="18" rx="1.5" fill="currentColor" />
      <rect x="32.75" y="56" width="7" height="18" rx="1.5" fill="currentColor" />
      <rect x="46.5" y="56" width="7" height="18" rx="1.5" fill="currentColor" />
      <rect x="60.25" y="56" width="7" height="18" rx="1.5" fill="currentColor" />
      <rect x="74" y="56" width="7" height="18" rx="1.5" fill="currentColor" />
      {/* Base Platform */}
      <rect x="16" y="74" width="68" height="7" rx="2" fill="currentColor" />
    </svg>
  );
}
