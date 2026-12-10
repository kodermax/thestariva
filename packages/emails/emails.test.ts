import { describe, expect, it } from "bun:test";
import { render } from "@react-email/components";
import { emailLocales } from "@thestariva/config";
import { createElement } from "react";

import OtpSignInEmail from "./emails/otp-sign-in";
import ResetPasswordEmail from "./emails/reset-password";
import WelcomeEmail from "./emails/welcome";
import { getEmailSubject, withEmailSubject } from "./templates";
import { emailCopy, formatEmailCopy } from "./translations";

describe("localized email templates", () => {
  for (const locale of emailLocales) {
    it(`renders the OTP email in ${locale}`, async () => {
      const html = await render(
        createElement(OtpSignInEmail, {
          otp: "123456",
          type: "sign-in",
          locale,
        }),
      );

      expect(html).toContain(`lang="${locale}"`);
      expect(html).toContain(emailCopy[locale].otp["sign-in"].title);
      expect(html).toContain("123456");
    });
  }

  it("renders a localized reset password email", async () => {
    const html = await render(
      createElement(ResetPasswordEmail, {
        resetLink: "https://thestariva.com/reset?token=test",
        locale: "fr",
      }),
    );

    expect(html).toContain(emailCopy.fr.resetPassword.title);
    expect(html).toContain(emailCopy.fr.resetPassword.button);
  });

  it("renders English when the locale is missing or unsupported", async () => {
    const html = await render(
      createElement(OtpSignInEmail, {
        otp: "123456",
        type: "sign-in",
        locale: "ja",
      }),
    );

    expect(html).toContain('lang="en"');
    expect(html).toContain(emailCopy.en.otp["sign-in"].title);
    expect(
      getEmailSubject("otp-sign-in", {
        otp: "123456",
        type: "sign-in",
      }),
    ).toBe(emailCopy.en.otp["sign-in"].subject);
  });

  it("renders a localized welcome email", async () => {
    const html = await render(
      createElement(WelcomeEmail, { username: "Ada", locale: "es" }),
    );

    expect(html).toContain("Te damos la bienvenida, Ada");
    expect(html).toContain(emailCopy.es.welcome.button);
  });

  it("does not tell an account owner to finish setting up an account", async () => {
    const html = await render(
      createElement(OtpSignInEmail, {
        otp: "123456",
        type: "change-email-current",
        locale: "en",
      }),
    );

    const copy = emailCopy.en.otp["change-email-current"];
    expect(html).toContain(copy.title);
    expect(html).toContain(copy.intro);
    expect(html).not.toContain("finish setting up your account");
    expect(
      getEmailSubject("otp-sign-in", {
        otp: "123456",
        type: "change-email-current",
        locale: "en",
      }),
    ).toBe(copy.subject);
  });

  it("derives localized subjects from template props", () => {
    expect(
      getEmailSubject("otp-sign-in", {
        otp: "123456",
        type: "sign-in",
        locale: "fr-CA",
      }),
    ).toBe(emailCopy.fr.otp["sign-in"].subject);
    expect(
      getEmailSubject("reset-password", {
        resetLink: "https://example.com",
        locale: "es",
      }),
    ).toBe(emailCopy.es.resetPassword.subject);
  });

  it("adds a localized subject before an email crosses the jobs boundary", () => {
    const message = withEmailSubject({
      template: "otp-sign-in",
      to: ["ada@example.com"],
      props: { otp: "123456", type: "sign-in", locale: "fr" },
    });

    expect(message.subject).toBe(emailCopy.fr.otp["sign-in"].subject);
  });

  it("interpolates dollar signs in dynamic copy literally", () => {
    expect(formatEmailCopy("Welcome, {username}", { username: "Ada $&" })).toBe(
      "Welcome, Ada $&",
    );
  });
});
