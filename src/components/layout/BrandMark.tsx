"use client";

import React from "react";

export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={compact ? 32 : 36}
        height={compact ? 32 : 36}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="10" fill="#ED187A" />
        <rect
          x="4.5"
          y="4.5"
          width="27"
          height="27"
          rx="6.5"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="1.5"
        />
        <path
          d="M25 11.5H14.5C12.2909 11.5 10.5 13.067 10.5 15C10.5 16.933 12.2909 18.5 14.5 18.5H21.5C23.7091 18.5 25.5 20.067 25.5 22C25.5 23.933 23.7091 25.5 21.5 25.5H11"
          stroke="#FFFFFF"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="25.5" cy="11.5" r="2.2" fill="#DEE355" />
      </svg>
      <span
        className={`font-display font-extrabold tracking-tight text-white ${
          compact ? "text-base" : "text-lg"
        }`}
      >
        SportLab
      </span>
    </span>
  );
}

