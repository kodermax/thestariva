"use client";

import { type ErrorProps, StudioError } from "../../studio-error";

export default function DashboardError(props: ErrorProps) {
  return <StudioError {...props} dashboard />;
}
