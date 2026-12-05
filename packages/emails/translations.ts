import {
  APP_CONFIG,
  type EmailLocale,
  normalizeEmailLocale,
} from "@thestariva/config";

export type OtpEmailType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email";

type OtpCopy = {
  subject: string;
  preview: string;
  title: string;
  intro: string;
  ignore: string;
};

type EmailCopy = {
  common: {
    greeting: string;
    codeLabel: string;
    codeExpiry: string;
    linkFallback: string;
    footerTagline: string;
    automatedMessage: string;
  };
  otp: Record<OtpEmailType, OtpCopy>;
  resetPassword: {
    subject: string;
    preview: string;
    title: string;
    intro: string;
    button: string;
    expiry: string;
    ignore: string;
  };
  welcome: {
    subject: string;
    preview: string;
    title: string;
    intro: string;
    details: string;
    button: string;
  };
};

export const emailCopy = {
  en: {
    common: {
      greeting: "Hello,",
      codeLabel: "One-time code",
      codeExpiry: "This code can be used once and expires in a few minutes.",
      linkFallback:
        "If the button does not work, copy this link into your browser:",
      footerTagline: "Modern macramé tutorials for makers worldwide.",
      automatedMessage:
        "This is an automated message from {siteName}. Please do not reply to it.",
    },
    otp: {
      "sign-in": {
        subject: "Your sign-in code",
        preview: "Use this one-time code to sign in",
        title: "Your sign-in code",
        intro: "Use this one-time code to finish signing in to your studio.",
        ignore: "If you did not request this code, you can ignore this email.",
      },
      "email-verification": {
        subject: "Confirm your email address",
        preview: "Use this one-time code to confirm your email",
        title: "Confirm your email",
        intro:
          "Use this one-time code to confirm your email address and finish setting up your account.",
        ignore:
          "If you did not create this account, you can ignore this email.",
      },
      "forget-password": {
        subject: "Your password reset code",
        preview: "Use this one-time code to reset your password",
        title: "Your password reset code",
        intro: "Use this one-time code to choose a new password.",
        ignore:
          "If you did not request a password reset, you can ignore this email.",
      },
      "change-email": {
        subject: "Confirm your new email address",
        preview: "Use this one-time code to confirm your new email",
        title: "Confirm your new email",
        intro: "Use this one-time code to confirm your new email address.",
        ignore:
          "If you did not request this change, you can ignore this email.",
      },
    },
    resetPassword: {
      subject: "Reset your password",
      preview: "Choose a new password for your account",
      title: "Reset your password",
      intro:
        "We received a request to reset your password. Choose a new one within the next hour.",
      button: "Reset password",
      expiry: "For your security, this link expires in one hour.",
      ignore:
        "If you did not request a password reset, you can ignore this email — your password will stay unchanged.",
    },
    welcome: {
      subject: "Welcome to {siteName}",
      preview: "Your macramé studio is ready",
      title: "Welcome, {username}",
      intro:
        "Your account is ready. Settle in, choose a masterclass, and start knotting at your own pace.",
      details:
        "Every tutorial includes step-by-step HD video and a printable PDF pattern in metric and imperial measurements.",
      button: "Explore masterclasses",
    },
  },
  fr: {
    common: {
      greeting: "Bonjour,",
      codeLabel: "Code à usage unique",
      codeExpiry:
        "Il fonctionne une seule fois et expire au bout de quelques minutes.",
      linkFallback:
        "Si le bouton ne fonctionne pas, copiez ce lien dans votre navigateur :",
      footerTagline:
        "Tutoriels de macramé moderne pour les créatrices et créateurs du monde entier.",
      automatedMessage:
        "Ceci est un message automatique de {siteName}. Merci de ne pas y répondre.",
    },
    otp: {
      "sign-in": {
        subject: "Votre code de connexion",
        preview: "Utilisez ce code à usage unique pour vous connecter",
        title: "Votre code de connexion",
        intro:
          "Utilisez ce code à usage unique pour terminer la connexion à votre studio.",
        ignore:
          "Si vous n’avez pas demandé ce code, vous pouvez ignorer cet e-mail.",
      },
      "email-verification": {
        subject: "Confirmation de votre adresse e-mail",
        preview: "Utilisez ce code à usage unique pour confirmer votre e-mail",
        title: "Confirmez votre e-mail",
        intro:
          "Utilisez ce code à usage unique pour confirmer votre adresse e-mail et terminer la création de votre compte.",
        ignore:
          "Si vous n’avez pas créé ce compte, vous pouvez ignorer cet e-mail.",
      },
      "forget-password": {
        subject: "Votre code de réinitialisation",
        preview:
          "Utilisez ce code à usage unique pour réinitialiser votre mot de passe",
        title: "Votre code de réinitialisation",
        intro:
          "Utilisez ce code à usage unique pour choisir un nouveau mot de passe.",
        ignore:
          "Si vous n’avez pas demandé de réinitialisation, vous pouvez ignorer cet e-mail.",
      },
      "change-email": {
        subject: "Confirmation de votre nouvelle adresse e-mail",
        preview:
          "Utilisez ce code à usage unique pour confirmer votre nouvel e-mail",
        title: "Confirmez votre nouvel e-mail",
        intro:
          "Utilisez ce code à usage unique pour confirmer votre nouvelle adresse e-mail.",
        ignore:
          "Si vous n’avez pas demandé ce changement, vous pouvez ignorer cet e-mail.",
      },
    },
    resetPassword: {
      subject: "Réinitialiser votre mot de passe",
      preview: "Choisissez un nouveau mot de passe pour votre compte",
      title: "Réinitialiser votre mot de passe",
      intro:
        "Nous avons reçu une demande de réinitialisation de votre mot de passe. Choisissez-en un nouveau dans l’heure qui suit.",
      button: "Réinitialiser le mot de passe",
      expiry: "Pour votre sécurité, ce lien expire dans une heure.",
      ignore:
        "Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer cet e-mail — votre mot de passe restera inchangé.",
    },
    welcome: {
      subject: "Bienvenue chez {siteName}",
      preview: "Votre studio de macramé est prêt",
      title: "Bienvenue, {username}",
      intro:
        "Votre compte est prêt. Installez-vous, choisissez une masterclass et nouez à votre rythme.",
      details:
        "Chaque tutoriel comprend une vidéo HD pas à pas et un patron PDF imprimable en unités métriques et impériales.",
      button: "Découvrir les masterclass",
    },
  },
  es: {
    common: {
      greeting: "Hola,",
      codeLabel: "Código de un solo uso",
      codeExpiry: "Funciona una sola vez y caduca en unos minutos.",
      linkFallback:
        "Si el botón no funciona, copia este enlace en tu navegador:",
      footerTagline:
        "Tutoriales de macramé moderno para personas creativas de todo el mundo.",
      automatedMessage:
        "Este es un mensaje automático de {siteName}. Por favor, no respondas a este correo.",
    },
    otp: {
      "sign-in": {
        subject: "Tu código de acceso",
        preview: "Usa este código de un solo uso para acceder",
        title: "Tu código de acceso",
        intro:
          "Usa este código de un solo uso para terminar de acceder a tu estudio.",
        ignore: "Si no solicitaste este código, puedes ignorar este correo.",
      },
      "email-verification": {
        subject: "Confirma tu correo electrónico",
        preview: "Usa este código de un solo uso para confirmar tu correo",
        title: "Confirma tu correo",
        intro:
          "Usa este código de un solo uso para confirmar tu correo electrónico y terminar de crear tu cuenta.",
        ignore: "Si no creaste esta cuenta, puedes ignorar este correo.",
      },
      "forget-password": {
        subject: "Tu código para restablecer la contraseña",
        preview:
          "Usa este código de un solo uso para restablecer tu contraseña",
        title: "Código de restablecimiento",
        intro:
          "Usa este código de un solo uso para elegir una nueva contraseña.",
        ignore:
          "Si no solicitaste restablecer la contraseña, puedes ignorar este correo.",
      },
      "change-email": {
        subject: "Confirma tu nuevo correo electrónico",
        preview:
          "Usa este código de un solo uso para confirmar tu nuevo correo",
        title: "Confirma tu nuevo correo",
        intro:
          "Usa este código de un solo uso para confirmar tu nueva dirección de correo electrónico.",
        ignore: "Si no solicitaste este cambio, puedes ignorar este correo.",
      },
    },
    resetPassword: {
      subject: "Restablece tu contraseña",
      preview: "Elige una nueva contraseña para tu cuenta",
      title: "Restablece tu contraseña",
      intro:
        "Hemos recibido una solicitud para restablecer tu contraseña. Elige una nueva dentro de la próxima hora.",
      button: "Restablecer contraseña",
      expiry: "Por tu seguridad, este enlace caduca en una hora.",
      ignore:
        "Si no solicitaste restablecer la contraseña, puedes ignorar este correo — tu contraseña no cambiará.",
    },
    welcome: {
      subject: "Te damos la bienvenida a {siteName}",
      preview: "Tu estudio de macramé está listo",
      title: "Te damos la bienvenida, {username}",
      intro:
        "Tu cuenta está lista. Acomódate, elige una clase magistral y empieza a anudar a tu ritmo.",
      details:
        "Cada tutorial incluye vídeo HD paso a paso y un patrón PDF imprimible en unidades métricas e imperiales.",
      button: "Explorar clases magistrales",
    },
  },
} as const satisfies Record<EmailLocale, EmailCopy>;

export function copyForLocale(locale: string | null | undefined) {
  const resolvedLocale = normalizeEmailLocale(locale) ?? "en";
  return {
    locale: resolvedLocale,
    copy: emailCopy[resolvedLocale],
  };
}

/** Small interpolation helper for the few dynamic strings in email copy. */
export function formatEmailCopy(
  template: string,
  values: Record<string, string> = {},
) {
  let result = template.replaceAll("{siteName}", () => APP_CONFIG.shortName);
  for (const [key, value] of Object.entries(values)) {
    result = result.replaceAll(`{${key}}`, () => value);
  }
  return result;
}
