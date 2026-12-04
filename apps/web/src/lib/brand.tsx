/**
 * Brand mark for generated images (icons, Open Graph cards). It mirrors the
 * sparkle next to the wordmark and is drawn inline because satori, which
 * rasterizes those images, takes plain SVG rather than icon components.
 */
export const CLAY = "#a64e35";
export const CREAM = "#faf8f5";
export const INK = "#232524";
export const MUTED = "#6e6a63";

export function BrandMark({
  size,
  color = CREAM,
}: {
  size: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={color}
      role="img"
      aria-label="TheStariva mark"
    >
      <path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z" />
      <path
        d="M20 2v4M22 4h-4"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="4" cy="20" r="2" />
    </svg>
  );
}
