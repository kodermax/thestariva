import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { StudioHeader } from "./studio-header";

export function StudioDestination({
  children,
  backToTutorials = false,
}: {
  children: ReactNode;
  backToTutorials?: boolean;
}) {
  return (
    <div className="studio">
      <StudioHeader />
      <main>
        <div className="studio-shell py-[clamp(3.75rem,7vw,7rem)]">
          <a
            className="studio-text-link mb-8"
            href={backToTutorials ? "/#tutorials" : "/"}
          >
            <ArrowLeft aria-hidden="true" />
            {backToTutorials ? "Back to tutorials" : "Back to TheStariva"}
          </a>
          {children}
        </div>
      </main>
    </div>
  );
}
