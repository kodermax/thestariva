import { render } from "@react-email/components";
import { logger } from "@thestariva/config";
import nodemailer from "nodemailer";
import type Mail from "nodemailer/lib/mailer";
import type { ReactNode } from "react";
import { Resend } from "resend";

import { env } from "./env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

export interface Emails {
  react: ReactNode;
  subject: string;
  to: string[];
  from?: string;
  /**
   * Resend idempotency key (24 h dedupe window) — pass a stable key derived
   * from the domain entity when a retry must never re-send the email.
   */
  idempotencyKey?: string;
}

export type EmailHtml = {
  html: string;
  subject: string;
  to: string[];
  from?: string;
};

type OutgoingEmail = {
  from: string;
  to: string[];
  subject: string;
  html: string;
  text?: string;
  idempotencyKey?: string;
};

/**
 * Delivery outcome. `delivered: false` means the email was NOT handed to any
 * provider (nothing configured) — callers that record a "sent" marker must
 * treat it as a failure. Provider/render errors are still thrown.
 */
export type EmailDelivery = { delivered: boolean };

async function send(email: OutgoingEmail): Promise<EmailDelivery> {
  if (env.EMAIL_SANDBOX_ENABLED) {
    const mailOptions: Mail.Options = {
      from: email.from,
      to: email.to,
      html: email.html,
      text: email.text,
      subject: email.subject,
    };
    // inbucket from docker-compose
    const transporter = nodemailer.createTransport({
      host: env.EMAIL_SANDBOX_HOST,
      secure: false,
      port: 2500,
    });
    await transporter.sendMail(mailOptions);
    return { delivered: true };
  }

  if (!resend) {
    logger.warn("email.provider_not_configured", {
      hint: "Set RESEND_API_KEY in .env for emails to work",
    });
    return { delivered: false };
  }

  const { error } = await resend.emails.send(
    {
      from: email.from,
      to: email.to,
      subject: email.subject,
      html: email.html,
      ...(email.text ? { text: email.text } : {}),
    },
    email.idempotencyKey ? { idempotencyKey: email.idempotencyKey } : undefined,
  );
  // Resend reports failures in the result instead of rejecting.
  if (error) throw new Error(`${error.name}: ${error.message}`);
  return { delivered: true };
}

export const sendEmail = async (email: Emails) => {
  const [html, text] = await Promise.all([
    render(email.react),
    render(email.react, { plainText: true }),
  ]);

  return send({
    from: email.from ?? env.EMAIL_FROM,
    to: email.to,
    subject: email.subject,
    html,
    text,
    ...(email.idempotencyKey ? { idempotencyKey: email.idempotencyKey } : {}),
  });
};

export const sendEmailHtml = async (email: EmailHtml) =>
  send({
    from: email.from ?? env.EMAIL_FROM,
    to: email.to,
    subject: email.subject,
    html: email.html,
  });
