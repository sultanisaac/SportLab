"use client";

import React from "react";
import { Court } from "@/lib/types";
import { SPORT_META } from "@/lib/sports";

export function CourtMapSvg({
  courts,
  availabilityByCourt,
  selectedCourtId,
  onSelectCourt,
}: {
  courts: Court[];
  availabilityByCourt: Record<string, "available" | "booked" | "held" | "blocked" | "past">;
  selectedCourtId: string | null;
  onSelectCourt: (court: Court) => void;
}) {
  return (
    <div className="surface-card p-4 overflow-x-auto">
      <div className="min-w-[660px]">
        <svg
          viewBox="0 0 800 490"
          className="w-full h-auto rounded-2xl bg-[#0B0B0B] border border-white/10"
          role="img"
          aria-label="SportLab Arena Interactive Court Map"
        >
          {/* Zone Labels */}
          <text x="24" y="18" fill="#9CA3AF" fontSize="11" fontWeight="700">
            PADEL ARENA (P1 to P4 INDOOR · P5 to P6 SEMI OUTDOOR)
          </text>
          <text x="24" y="166" fill="#9CA3AF" fontSize="11" fontWeight="700">
            TENNIS COURTS (T1 to T3)
          </text>
          <text x="484" y="166" fill="#9CA3AF" fontSize="11" fontWeight="700">
            BASKETBALL ARENA (B1 FULL / HALF · B2 3x3)
          </text>
          <text x="24" y="306" fill="#9CA3AF" fontSize="11" fontWeight="700">
            FOOTBALL ZONE (F1 MINI SOCCER 7v7 · F2 to F3 INDOOR FUTSAL)
          </text>

          {/* Render non-parent or split courts cleanly */}
          {courts
            .filter((c) => c.id !== "basketball_b1_full")
            .map((court) => {
              const status = availabilityByCourt[court.id] || "available";
              const isSelected = selectedCourtId === court.id;
              const sm = SPORT_META[court.sport];
              const fill = isSelected
                ? "#ED187A"
                : status === "available"
                ? "#141414"
                : status === "held"
                ? "#3A1A2B"
                : "#1B1B1B";
              const stroke = isSelected
                ? "#FFFFFF"
                : status === "available"
                ? sm.color
                : "#3A3A3A";
              const opacity = status === "available" || isSelected ? 1 : 0.45;

              return (
                <g
                  key={court.id}
                  onClick={() => status === "available" && onSelectCourt(court)}
                  className={status === "available" ? "cursor-pointer" : "cursor-not-allowed"}
                  opacity={opacity}
                >
                  <rect
                    x={court.mapCoords.x}
                    y={court.mapCoords.y}
                    width={court.mapCoords.w}
                    height={court.mapCoords.h}
                    rx="12"
                    fill={fill}
                    stroke={stroke}
                    strokeWidth={isSelected ? 3 : 2}
                  />
                  {/* Center Court Line */}
                  <line
                    x1={court.mapCoords.x + court.mapCoords.w / 2}
                    y1={court.mapCoords.y + 10}
                    x2={court.mapCoords.x + court.mapCoords.w / 2}
                    y2={court.mapCoords.y + court.mapCoords.h - 10}
                    stroke="rgba(255,255,255,0.14)"
                    strokeWidth="1.5"
                    strokeDasharray="4 4"
                  />
                  <text
                    x={court.mapCoords.x + court.mapCoords.w / 2}
                    y={court.mapCoords.y + court.mapCoords.h / 2 - 4}
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="14"
                    fontWeight="800"
                  >
                    {court.code}
                  </text>
                  <text
                    x={court.mapCoords.x + court.mapCoords.w / 2}
                    y={court.mapCoords.y + court.mapCoords.h / 2 + 14}
                    textAnchor="middle"
                    fill={isSelected ? "#FFFFFF" : status === "available" ? "#DEE355" : "#9CA3AF"}
                    fontSize="10"
                    fontWeight="700"
                  >
                    {status === "available"
                      ? "OPEN"
                      : status === "held"
                      ? "HELD"
                      : status === "blocked"
                      ? "BLOCK"
                      : "BOOKED"}
                  </text>
                </g>
              );
            })}
        </svg>
      </div>
    </div>
  );
}

