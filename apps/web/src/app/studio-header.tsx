import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

export function Wordmark() {
  return (
    <Link
      className="inline-flex w-fit items-center gap-2 font-serif text-[1.63rem] leading-none font-bold tracking-[0.075em] whitespace-nowrap max-sm:gap-1.5 max-sm:text-[1.28rem]"
      href="/"
      aria-label="TheStariva home"
    >
      <Sparkles
        aria-hidden="true"
        className="size-[1.15rem] text-primary max-sm:size-3.5"
      />
      THESTARIVA
    </Link>
  );
}

const navigation = [
  ["Tutorials", "/#tutorials"],
  ["Cord Calculator", "/#calculator"],
  ["How It Works", "/#how-it-works"],
  ["About", "/#about"],
] as const;

export function StudioHeader() {
  return (
    <header className="sticky top-0 z-10 border-b bg-background">
      <div className="studio-shell flex min-h-[4.65rem] items-center justify-between gap-x-4 gap-y-2 max-[1000px]:grid max-[1000px]:grid-cols-[1fr_auto] max-[1000px]:py-2.5 max-[350px]:grid-cols-1 max-[350px]:justify-items-center">
        <Wordmark />
        <nav
          aria-label="Main navigation"
          className="flex flex-wrap items-center justify-center gap-x-[clamp(0.8rem,2.1vw,1.8rem)] gap-y-1 max-[1000px]:col-span-2 max-[1000px]:row-start-2 max-[350px]:row-start-3"
        >
          {navigation.map(([label, href]) => (
            <Link
              key={href}
              href={href}
              className="text-[0.83rem] font-medium underline-offset-[0.3em] hover:text-primary hover:underline max-sm:text-[0.74rem]"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            className="studio-button studio-button-sm studio-outline max-sm:px-2 max-sm:text-[0.68rem] max-sm:[&_svg]:hidden"
            href="/dashboard"
          >
            Redeem Code
          </Link>
          {/* Hands off to the account app, so it stays a plain link. */}
          <a
            className="studio-button studio-button-sm studio-dark max-sm:px-2 max-sm:text-[0.68rem] max-sm:[&_svg]:hidden"
            href="/login"
          >
            Studio Login <ArrowRight aria-hidden="true" />
          </a>
        </div>
      </div>
    </header>
  );
}
