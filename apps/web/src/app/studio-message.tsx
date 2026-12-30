import type { ReactNode } from "react";
import { BrandMark } from "~/lib/brand";

export function StudioMessage({
  title,
  description,
  notFound,
  children,
}: {
  title: string;
  description: string;
  notFound?: boolean;
  children: ReactNode;
}) {
  return (
    <main className="studio-shell grid min-h-[75svh] place-items-center py-8">
      <div className="grid w-full max-w-3xl justify-items-center gap-5 rounded-[2rem] bg-clay px-5 py-[clamp(2.5rem,6vw,5rem)] text-center [overflow-wrap:anywhere]">
        <div
          aria-hidden="true"
          className="flex items-center font-serif text-[clamp(4rem,10vw,8rem)] leading-none text-primary"
        >
          {notFound && "4"}
          <span
            className={
              notFound ? "translate-y-[0.1em] [&_svg]:size-[0.86em]" : undefined
            }
          >
            <BrandMark size={notFound ? 80 : 52} />
          </span>
          {notFound && "4"}
        </div>
        <h1 className="max-w-[20ch] text-balance font-serif text-[clamp(2rem,4vw,3.5rem)] font-medium leading-[1.08] tracking-tight">
          {title}
        </h1>
        <p className="max-w-md text-pretty leading-relaxed text-foreground/80">
          {description}
        </p>
        <div className="mt-2 flex flex-wrap justify-center gap-3">
          {children}
        </div>
      </div>
    </main>
  );
}
