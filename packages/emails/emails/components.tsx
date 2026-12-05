import { Button, Link, Section, Text } from "@react-email/components";
import type { ReactNode } from "react";

export const emailTheme = {
  cream: "#f7f6ef",
  paper: "#fffdf7",
  ink: "#1e221b",
  pine: "#292e27",
  pineLight: "#465343",
  sage: "#58744e",
  lime: "#e5edb2",
  limeHover: "#d7e48e",
  muted: "#575e53",
  border: "#d7d9ca",
  serif: 'Georgia, "Times New Roman", serif',
  sans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Arial, Helvetica, sans-serif',
  mono: '"Courier New", Courier, monospace',
} as const;

export function EmailParagraph({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        margin: "0 0 16px",
        color: emailTheme.ink,
        fontFamily: emailTheme.sans,
        fontSize: "16px",
        lineHeight: "26px",
      }}
    >
      {children}
    </Text>
  );
}

export function EmailFinePrint({ children }: { children: ReactNode }) {
  return (
    <Text
      style={{
        margin: "22px 0 0",
        color: emailTheme.muted,
        fontFamily: emailTheme.sans,
        fontSize: "13px",
        lineHeight: "21px",
      }}
    >
      {children}
    </Text>
  );
}

export function EmailButton({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Section style={{ margin: "28px 0 24px" }}>
      <Button
        href={href}
        style={{
          display: "inline-block",
          borderRadius: "999px",
          backgroundColor: emailTheme.lime,
          color: emailTheme.ink,
          fontFamily: emailTheme.sans,
          fontSize: "15px",
          fontWeight: 700,
          lineHeight: "20px",
          padding: "14px 24px",
          textDecoration: "none",
        }}
      >
        {children}
      </Button>
    </Section>
  );
}

export function EmailLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      style={{
        color: emailTheme.sage,
        fontFamily: emailTheme.sans,
        fontSize: "13px",
        lineHeight: "20px",
        overflowWrap: "anywhere",
        textDecoration: "underline",
        textUnderlineOffset: "3px",
      }}
    >
      {href}
    </Link>
  );
}

export function EmailCodeCard({
  label,
  code,
}: {
  label: string;
  code: string;
}) {
  return (
    <Section
      style={{
        margin: "26px 0 22px",
        border: `1px solid ${emailTheme.border}`,
        borderRadius: "18px",
        backgroundColor: emailTheme.lime,
        padding: "20px 22px",
      }}
    >
      <Text
        style={{
          margin: "0 0 7px",
          color: emailTheme.pineLight,
          fontFamily: emailTheme.sans,
          fontSize: "13px",
          fontWeight: 700,
          lineHeight: "18px",
        }}
      >
        {label}
      </Text>
      <Text
        style={{
          margin: 0,
          color: emailTheme.ink,
          fontFamily: emailTheme.mono,
          fontSize: "32px",
          fontWeight: 700,
          letterSpacing: "8px",
          lineHeight: "38px",
        }}
      >
        {code}
      </Text>
    </Section>
  );
}
