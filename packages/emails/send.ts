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
};

async function send(email: OutgoingEmail): Promise<void> {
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
    return;
  }

  if (!resend) {
    logger.warn("email.provider_not_configured", {
      hint: "Set RESEND_API_KEY in .env for emails to work",
    });
    return;
  }

  const { error } = await resend.emails.send({
    from: email.from,
    to: email.to,
    subject: email.subject,
    html: email.html,
    ...(email.text ? { text: email.text } : {}),
  });
  // Resend reports failures in the result instead of rejecting.
  if (error) throw new Error(`${error.name}: ${error.message}`);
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
  });
};

export const sendEmailHtml = async (email: EmailHtml) =>
  send({
    from: email.from ?? env.EMAIL_FROM,
    to: email.to,
    subject: email.subject,
    html: email.html,
  });
