import { cn } from "@acme/ui";
import type { ReactNode } from "react";

/**
 * Decorative macramé wall hanging: a sagging cord with five wavy strands
 * finished with diamond knots, beads and fringe. Purely ornamental.
 */
export function MacrameHanging({ className }: { className?: string }) {
  const strands = [
    { x: 40, length: 44, fringe: 3, bead: false },
    { x: 70, length: 60, fringe: 3, bead: true },
    { x: 100, length: 74, fringe: 5, bead: false },
    { x: 130, length: 60, fringe: 3, bead: true },
    { x: 160, length: 44, fringe: 3, bead: false },
  ];
  return (
    <svg
      viewBox="0 0 200 120"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* driftwood stick */}
      <path
        d="M10 8 C 70 15, 130 15, 190 8"
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        opacity="0.45"
      />
      {strands.map(({ x, length, fringe, bead }) => {
        const knotY = 12 + length;
        const fringeY = knotY + (bead ? 16 : 10);
        return (
          <g key={x}>
            {/* wavy hanging cord */}
            <path
              d={`M${x} 12 C ${x - 6} ${12 + length * 0.3}, ${x + 6} ${
                12 + length * 0.6
              }, ${x} ${knotY}`}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.75"
            />
            {/* diamond knot */}
            <path
              d={`M${x} ${knotY} l 5.5 5.5 l -5.5 5.5 l -5.5 -5.5 z`}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
              opacity="0.95"
            />
            {/* wooden bead */}
            {bead ? (
              <circle
                cx={x}
                cy={knotY + 13.5}
                r="3"
                fill="currentColor"
                opacity="0.55"
              />
            ) : null}
            {/* fringe */}
            {Array.from({ length: fringe }).map((_, i) => {
              const offset = (i - (fringe - 1) / 2) * 4;
              return (
                <path
                  key={offset}
                  d={`M${x} ${fringeY} q ${offset * 0.5} 5 ${offset} 10`}
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  opacity="0.55"
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
}

/**
 * Full-screen shell for error pages (404, 500, …): woven texture, ambient
 * glow, oversized numerals, macramé divider, warm copy and action buttons.
 * Server-safe — pass client actions in as `children`.
 */
export function ErrorPageShell({
  code,
  title,
  description,
  digest,
  digestLabel,
  children,
  className,
}: {
  code: string;
  title: string;
  description: string;
  digest?: string;
  digestLabel?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex min-h-svh flex-col items-center justify-center overflow-hidden px-6 py-20 text-center",
        className,
      )}
    >
      {/* woven texture + ambient glow */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,var(--border)_0px,var(--border)_1px,transparent_1px,transparent_14px)] opacity-40 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_45%,black,transparent)]" />
        <div className="absolute inset-0 bg-[repeating-linear-gradient(-45deg,var(--border)_0px,var(--border)_1px,transparent_1px,transparent_14px)] opacity-40 [mask-image:radial-gradient(ellipse_60%_50%_at_50%_45%,black,transparent)]" />
        <div className="absolute top-1/4 left-1/2 size-[30rem] -translate-x-1/2 -translate-y-1/3 rounded-full bg-primary/8 blur-3xl" />
      </div>

      <p className="bg-gradient-to-b from-foreground via-foreground/75 to-foreground/25 bg-clip-text font-mono text-[7rem] leading-none font-bold tracking-tighter text-transparent select-none sm:text-[9rem]">
        {code}
      </p>

      <MacrameHanging className="-mt-3 h-24 w-48 text-foreground/70 sm:h-28 sm:w-56" />

      <div className="mt-8 space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
          {title}
        </h1>
        <p className="mx-auto max-w-md text-muted-foreground text-balance">
          {description}
        </p>
        {digest && digestLabel ? (
          <p className="font-mono text-muted-foreground/60 text-xs">
            {digestLabel}&nbsp;{digest}
          </p>
        ) : null}
      </div>

      {children ? (
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {children}
        </div>
      ) : null}
    </div>
  );
}
