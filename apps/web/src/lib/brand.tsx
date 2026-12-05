export const OLIVE = "#495736";
export const CREAM = "#f7f6ef";
export const INK = "#1e221b";
export const MUTED = "#565b50";
export const LIME = "#e5edb2";

/** The gaps alternate at each crossing to suggest two interwoven cords. */
export function BrandMark({
  size,
  color = "currentColor",
}: {
  size: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      stroke={color}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13.5 24.5 13.4 24.6Q12 26 10.6 24.6L3.4 17.4Q2 16 3.4 14.6l7.2-7.2q1.4-1.4 2.8 0l7.2 7.2q1.4 1.4 0 2.8l-2.1 2.1" />
      <path d="M18.5 7.5 18.6 7.4Q20 6 21.4 7.4l7.2 7.2q1.4 1.4 0 2.8l-7.2 7.2q-1.4 1.4-2.8 0l-7.2-7.2q-1.4-1.4 0-2.8l2.1-2.1" />
    </svg>
  );
}
