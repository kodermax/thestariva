import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Preview,
  Section,
  Tailwind,
  Text,
} from "@react-email/components";
import { APP_CONFIG } from "@thestariva/config";
import type { ReactNode } from "react";

import { emailTailwindConfig } from "../tailwind";
import { copyForLocale, formatEmailCopy } from "../translations";
import { emailTheme } from "./components";

/** The same interwoven-cord mark as the studio site, inlined for email. */
function BrandMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 32 32"
      fill="none"
      stroke={emailTheme.pine}
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ display: "inline-block", marginTop: "7px" }}
    >
      <path d="M13.5 24.5 13.4 24.6Q12 26 10.6 24.6L3.4 17.4Q2 16 3.4 14.6l7.2-7.2q1.4-1.4 2.8 0l7.2 7.2q1.4 1.4 0 2.8l-2.1 2.1" />
      <path d="M18.5 7.5 18.6 7.4Q20 6 21.4 7.4l7.2 7.2q1.4 1.4 0 2.8l-7.2 7.2q-1.4-1.4-2.8 0l-7.2-7.2q-1.4-1.4 0-2.8l2.1-2.1" />
    </svg>
  );
}

function CordAccent() {
  return (
    <Section
      aria-hidden="true"
      style={{
        marginTop: "24px",
        fontSize: 0,
        lineHeight: 0,
      }}
    >
      <span
        style={{
          display: "inline-block",
          width: "52px",
          height: "2px",
          borderRadius: "2px",
          backgroundColor: emailTheme.lime,
          verticalAlign: "middle",
        }}
      />
      <span
        style={{
          display: "inline-block",
          width: "9px",
          height: "9px",
          margin: "0 5px",
          border: `2px solid ${emailTheme.lime}`,
          borderRadius: "50%",
          verticalAlign: "middle",
        }}
      />
      <span
        style={{
          display: "inline-block",
          width: "25px",
          height: "2px",
          borderRadius: "2px",
          backgroundColor: emailTheme.lime,
          verticalAlign: "middle",
        }}
      />
    </Section>
  );
}

export function EmailLayout({
  children,
  locale,
  preview,
  title,
}: {
  children: ReactNode;
  locale: string;
  preview: string;
  title: string;
}) {
  const resolved = copyForLocale(locale);

  return (
    <Html lang={resolved.locale} dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>{preview}</Preview>
      <Tailwind config={emailTailwindConfig}>
        <Body
          style={{
            margin: 0,
            backgroundColor: emailTheme.cream,
            fontFamily: emailTheme.sans,
          }}
        >
          <Container
            style={{
              width: "100%",
              maxWidth: "600px",
              margin: "0 auto",
              padding: "28px 12px 20px",
            }}
          >
            <Section
              style={{
                borderRadius: "28px 28px 0 0",
                backgroundColor: emailTheme.pine,
                padding: "28px 34px 30px",
              }}
            >
              <table
                role="presentation"
                width="100%"
                style={{ borderCollapse: "collapse" }}
              >
                <tbody>
                  <tr>
                    <td width="42" style={{ verticalAlign: "middle" }}>
                      <div
                        style={{
                          width: "34px",
                          height: "34px",
                          borderRadius: "10px",
                          backgroundColor: emailTheme.lime,
                          textAlign: "center",
                        }}
                      >
                        <BrandMark />
                      </div>
                    </td>
                    <td style={{ verticalAlign: "middle" }}>
                      <Text
                        style={{
                          margin: 0,
                          color: emailTheme.cream,
                          fontFamily: emailTheme.sans,
                          fontSize: "20px",
                          fontWeight: 700,
                          letterSpacing: "-0.5px",
                          lineHeight: "24px",
                        }}
                      >
                        {APP_CONFIG.shortName}
                      </Text>
                    </td>
                  </tr>
                </tbody>
              </table>
              <Heading
                style={{
                  margin: "34px 0 0",
                  color: emailTheme.cream,
                  fontFamily: emailTheme.serif,
                  fontSize: "36px",
                  fontWeight: 600,
                  letterSpacing: "-1.3px",
                  lineHeight: "40px",
                }}
              >
                {title}
              </Heading>
              <CordAccent />
            </Section>
            <Section
              style={{
                border: `1px solid ${emailTheme.border}`,
                borderTop: 0,
                borderRadius: "0 0 28px 28px",
                backgroundColor: emailTheme.paper,
                padding: "34px 34px 30px",
              }}
            >
              {children}
            </Section>
            <Section style={{ padding: "22px 24px 0", textAlign: "center" }}>
              <Text
                style={{
                  margin: "0 0 7px",
                  color: emailTheme.pineLight,
                  fontFamily: emailTheme.sans,
                  fontSize: "12px",
                  fontWeight: 700,
                  lineHeight: "18px",
                }}
              >
                {formatEmailCopy(resolved.copy.common.footerTagline)}
              </Text>
              <Text
                style={{
                  margin: 0,
                  color: emailTheme.muted,
                  fontFamily: emailTheme.sans,
                  fontSize: "12px",
                  lineHeight: "18px",
                }}
              >
                {formatEmailCopy(resolved.copy.common.automatedMessage)}
              </Text>
            </Section>
          </Container>
        </Body>
      </Tailwind>
    </Html>
  );
}
