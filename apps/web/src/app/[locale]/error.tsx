"use client";

import { type ErrorProps, StudioError } from "../studio-error";

export default function PageError(props: ErrorProps) {
  return <StudioError {...props} />;
}
