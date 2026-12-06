import type { ComponentProps } from "react";

export function SiriusLogo({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.2"
      strokeLinecap="round"
      className={className}
      {...props}
    >
      {/* Symmetrical Orbit Ring (broken at the top-right to let the companion star breathe) */}
      <path
        d="M 45 13 A 38 38 0 1 0 81.5 35"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
      />
      <path
        d="M 83.5 45 A 38 38 0 0 0 55 13"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.8"
      />

      {/* Primary Star A (Smooth 4-point sparkle) */}
      <path
        d="M50,11 C50,37 37,50 11,50 C37,50 50,63 50,89 C50,63 63,50 89,50 C63,50 50,37 50,11 Z"
        fill="currentColor"
        stroke="none"
      />

      {/* Companion Star B (Sirius B, top-right sparkle) */}
      <path
        d="M76.5,17.5 C76.5,23.5 73.5,26.5 67.5,26.5 C73.5,26.5 76.5,29.5 76.5,35.5 C76.5,29.5 79.5,26.5 85.5,26.5 C79.5,26.5 76.5,23.5 76.5,17.5 Z"
        fill="currentColor"
        stroke="none"
      />
    </svg>
  );
}