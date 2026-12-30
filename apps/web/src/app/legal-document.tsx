import { FileText, ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";
import { SITE_NAME, SUPPORT_EMAIL } from "~/lib/site";
import { StudioDestination } from "./studio-destination";

export function LegalDocument({ page }: { page: "terms" | "privacy" }) {
  const terms = useTranslations("Terms");
  const privacy = useTranslations("Privacy");
  const isTerms = page === "terms";
  const documents = [
    { href: "/terms", title: terms("title"), icon: FileText, active: isTerms },
    {
      href: "/privacy",
      title: privacy("title"),
      icon: ShieldCheck,
      active: !isTerms,
    },
  ] as const;

  return (
    <StudioDestination>
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(16rem,1fr)_2fr] lg:gap-16">
        <nav
          className="grid gap-1 rounded-3xl bg-muted p-2 lg:sticky lg:top-24"
          aria-label={`${terms("title")} / ${privacy("title")}`}
        >
          {documents.map(({ href, title, icon: Icon, active }) => (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              transitionTypes={["studio-nav"]}
              className="flex min-h-12 items-center gap-3 rounded-2xl px-4 py-2 text-sm font-semibold transition-colors hover:bg-background aria-[current=page]:bg-clay"
            >
              <Icon className="size-5 shrink-0" aria-hidden="true" />
              {title}
            </Link>
          ))}
        </nav>
        <article className="@container grid w-full max-w-[65ch] gap-5 leading-relaxed">
          <h1 className="text-balance font-serif text-[clamp(1.5rem,9cqi,3.5rem)] leading-tight font-medium tracking-[-0.045em]">
            {isTerms ? terms("title") : privacy("title")}
          </h1>
          <p className="text-muted-foreground">
            {isTerms ? terms("pending") : privacy("pending")}
          </p>
          <h2 className="studio-destination-subtitle mt-4">
            {isTerms ? terms("purchasesTitle") : privacy("usingTitle")}
          </h2>
          <p>
            {isTerms
              ? terms("purchasesBody", { siteName: SITE_NAME })
              : privacy("usingBody")}
          </p>
          {!isTerms && <p>{privacy("paymentsBody")}</p>}
          <p className="mt-3 border-t pt-6">
            {isTerms ? terms("questionsBody") : privacy("questionsBody")}{" "}
            <a
              className="font-semibold underline underline-offset-4"
              href={`mailto:${SUPPORT_EMAIL}`}
            >
              {SUPPORT_EMAIL}
            </a>
            .
          </p>
        </article>
      </div>
    </StudioDestination>
  );
}
