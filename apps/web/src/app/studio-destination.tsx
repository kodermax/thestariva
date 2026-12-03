import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

export function StudioDestination({
  children,
  backToTutorials = false,
}: {
  children: ReactNode;
  backToTutorials?: boolean;
}) {
  return (
    <main className="studio">
      <div className="studio-shell studio-section">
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
  );
}
