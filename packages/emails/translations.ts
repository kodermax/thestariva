import {
  APP_CONFIG,
  type EmailLocale,
  normalizeEmailLocale,
} from "@thestariva/config";

export type OtpEmailType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email"
  /** The code sent to the current address before it is changed. */
  | "change-email-current";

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
  masterclassAccess: {
    subject: string;
    preview: string;
    title: string;
    intro: string;
    codeLabel: string;
    instructions: string;
    button: string;
    ignore: string;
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
      "change-email-current": {
        subject: "Confirm it is you: email change",
        preview: "Use this one-time code to confirm your email change",
        title: "Confirm it is you",
        intro:
          "Someone is changing the email address of your account — we sent this code to your current address to make sure it is you. The new address will get a code of its own.",
        ignore:
          "If you did not ask to change your email, ignore this email. Your address stays as it is.",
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
    masterclassAccess: {
      subject: "Your access to {masterclassTitle}",
      preview: "Your personal activation code is inside",
      title: "Your masterclass is waiting",
      intro:
        "Hello, {username}! Thank you for your purchase on Boosty — “{masterclassTitle}” is almost yours. Here is your personal activation code:",
      codeLabel: "Your activation code",
      instructions:
        "Enter this one-time code on the site to unlock all video lessons and the printable PDF pattern. Keep it to yourself — it works once.",
      button: "Activate my access",
      ignore:
        "If you did not buy this masterclass, simply ignore this email or write to us — we will sort it out.",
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
      "change-email-current": {
        subject: "Confirmez qu’il s’agit bien de vous : changement d’e-mail",
        preview:
          "Utilisez ce code à usage unique pour confirmer votre changement d’e-mail",
        title: "Confirmez qu’il s’agit bien de vous",
        intro:
          "L’adresse e-mail de votre compte est en cours de modification — nous envoyons ce code à votre adresse actuelle pour vérifier que c’est bien vous. La nouvelle adresse recevra un code distinct.",
        ignore:
          "Si vous n’avez pas demandé ce changement, vous pouvez ignorer cet e-mail. Votre adresse restera inchangée.",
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
    masterclassAccess: {
      subject: "Votre accès à {masterclassTitle}",
      preview: "Votre code d’activation personnel est à l’intérieur",
      title: "Votre masterclass vous attend",
      intro:
        "Bonjour, {username} ! Merci pour votre achat sur Boosty — « {masterclassTitle} » est presque à vous. Voici votre code d’activation personnel :",
      codeLabel: "Votre code d’activation",
      instructions:
        "Saisissez ce code à usage unique sur le site pour débloquer toutes les leçons vidéo et le patron PDF imprimable. Gardez-le pour vous — il ne fonctionne qu’une seule fois.",
      button: "Activer mon accès",
      ignore:
        "Si vous n’avez pas acheté cette masterclass, ignorez simplement cet e-mail ou écrivez-nous — nous réglerons cela ensemble.",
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
      "change-email-current": {
        subject: "Confirma que eres tú: cambio de correo",
        preview:
          "Usa este código de un solo uso para confirmar el cambio de correo",
        title: "Confirma que eres tú",
        intro:
          "Se está cambiando la dirección de correo de tu cuenta: enviamos este código a tu dirección actual para comprobar que eres tú. La nueva dirección recibirá un código aparte.",
        ignore:
          "Si no pediste este cambio, puedes ignorar este correo. Tu dirección seguirá igual.",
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
    masterclassAccess: {
      subject: "Tu acceso a {masterclassTitle}",
      preview: "Tu código de activación personal está dentro",
      title: "Tu clase magistral te espera",
      intro:
        "¡Hola, {username}! Gracias por tu compra en Boosty — «{masterclassTitle}» ya casi es tuya. Aquí tienes tu código de activación personal:",
      codeLabel: "Tu código de activación",
      instructions:
        "Introduce este código de un solo uso en el sitio para desbloquear todas las lecciones en vídeo y el patrón PDF imprimible. Guárdalo para ti — funciona una sola vez.",
      button: "Activar mi acceso",
      ignore:
        "Si no compraste esta clase magistral, simplemente ignora este correo o escríbenos — lo solucionaremos.",
    },
  },
  ru: {
    common: {
      greeting: "Здравствуйте,",
      codeLabel: "Одноразовый код",
      codeExpiry: "Код работает один раз и действует несколько минут.",
      linkFallback: "Если кнопка не работает, скопируйте эту ссылку в браузер:",
      footerTagline: "Современные уроки макраме для рукодельниц по всему миру.",
      automatedMessage:
        "Это автоматическое письмо от {siteName}. Пожалуйста, не отвечайте на него.",
    },
    otp: {
      "sign-in": {
        subject: "Ваш код для входа",
        preview: "Используйте этот одноразовый код, чтобы войти",
        title: "Ваш код для входа",
        intro:
          "Используйте этот одноразовый код, чтобы завершить вход в вашу студию.",
        ignore:
          "Если вы не запрашивали этот код, просто проигнорируйте письмо.",
      },
      "email-verification": {
        subject: "Подтвердите электронную почту",
        preview: "Используйте этот одноразовый код, чтобы подтвердить почту",
        title: "Подтвердите почту",
        intro:
          "Используйте этот одноразовый код, чтобы подтвердить адрес электронной почты и завершить создание аккаунта.",
        ignore:
          "Если вы не создавали этот аккаунт, просто проигнорируйте письмо.",
      },
      "forget-password": {
        subject: "Ваш код для сброса пароля",
        preview: "Используйте этот одноразовый код, чтобы сбросить пароль",
        title: "Ваш код для сброса пароля",
        intro: "Используйте этот одноразовый код, чтобы выбрать новый пароль.",
        ignore:
          "Если вы не запрашивали сброс пароля, просто проигнорируйте письмо.",
      },
      "change-email-current": {
        subject: "Подтвердите, что это вы: смена почты",
        preview:
          "Используйте этот одноразовый код, чтобы подтвердить смену почты",
        title: "Подтвердите, что это вы",
        intro:
          "Кто-то меняет адрес почты вашего аккаунта — мы отправили этот код на ваш текущий адрес, чтобы убедиться, что это вы. На новый адрес придёт отдельный код.",
        ignore:
          "Если вы не просили сменить почту, просто проигнорируйте это письмо. Адрес останется прежним.",
      },
      "change-email": {
        subject: "Подтвердите новую электронную почту",
        preview:
          "Используйте этот одноразовый код, чтобы подтвердить новую почту",
        title: "Подтвердите новую почту",
        intro:
          "Используйте этот одноразовый код, чтобы подтвердить новый адрес электронной почты.",
        ignore:
          "Если вы не запрашивали это изменение, просто проигнорируйте письмо.",
      },
    },
    resetPassword: {
      subject: "Сброс пароля",
      preview: "Выберите новый пароль для аккаунта",
      title: "Сброс пароля",
      intro:
        "Мы получили запрос на сброс вашего пароля. Выберите новый в течение ближайшего часа.",
      button: "Сбросить пароль",
      expiry: "В целях безопасности ссылка действует один час.",
      ignore:
        "Если вы не запрашивали сброс пароля, просто проигнорируйте письмо — ваш пароль останется прежним.",
    },
    welcome: {
      subject: "Добро пожаловать в {siteName}",
      preview: "Ваша студия макраме готова",
      title: "Добро пожаловать, {username}",
      intro:
        "Ваш аккаунт готов. Устраивайтесь поудобнее, выбирайте мастер-класс и плетите в своём темпе.",
      details:
        "Каждый урок включает пошаговое HD-видео и печатную PDF-схему в метрических и дюймовых единицах.",
      button: "Смотреть мастер-классы",
    },
    masterclassAccess: {
      subject: "Ваш доступ к «{masterclassTitle}»",
      preview: "Ваш персональный код активации внутри",
      title: "Ваш мастер-класс ждёт",
      intro:
        "Здравствуйте, {username}! Спасибо за покупку на Boosty — «{masterclassTitle}» почти ваш. Вот ваш персональный код активации:",
      codeLabel: "Ваш код активации",
      instructions:
        "Введите этот одноразовый код на сайте, чтобы открыть все видеоуроки и печатную PDF-схему. Храните его в секрете — он работает один раз.",
      button: "Активировать доступ",
      ignore:
        "Если вы не покупали этот мастер-класс, просто проигнорируйте письмо или напишите нам — мы разберёмся.",
    },
  },
  de: {
    common: {
      greeting: "Hallo,",
      codeLabel: "Einmalcode",
      codeExpiry:
        "Er funktioniert nur einmal und läuft nach wenigen Minuten ab.",
      linkFallback:
        "Wenn die Schaltfläche nicht funktioniert, kopiere diesen Link in deinen Browser:",
      footerTagline:
        "Moderne Makramee-Anleitungen für kreative Menschen weltweit.",
      automatedMessage:
        "Dies ist eine automatische Nachricht von {siteName}. Bitte antworte nicht darauf.",
    },
    otp: {
      "sign-in": {
        subject: "Dein Anmeldecode",
        preview: "Verwende diesen Einmalcode, um dich anzumelden",
        title: "Dein Anmeldecode",
        intro:
          "Verwende diesen Einmalcode, um die Anmeldung in deinem Studio abzuschließen.",
        ignore:
          "Wenn du diesen Code nicht angefordert hast, kannst du diese E-Mail ignorieren.",
      },
      "email-verification": {
        subject: "Bestätige deine E-Mail-Adresse",
        preview: "Verwende diesen Einmalcode, um deine E-Mail zu bestätigen",
        title: "Bestätige deine E-Mail",
        intro:
          "Verwende diesen Einmalcode, um deine E-Mail-Adresse zu bestätigen und die Einrichtung deines Kontos abzuschließen.",
        ignore:
          "Wenn du dieses Konto nicht erstellt hast, kannst du diese E-Mail ignorieren.",
      },
      "forget-password": {
        subject: "Dein Code zum Zurücksetzen des Passworts",
        preview: "Verwende diesen Einmalcode, um dein Passwort zurückzusetzen",
        title: "Dein Code zum Zurücksetzen",
        intro: "Verwende diesen Einmalcode, um ein neues Passwort zu wählen.",
        ignore:
          "Wenn du kein Zurücksetzen angefordert hast, kannst du diese E-Mail ignorieren.",
      },
      "change-email-current": {
        subject: "Bestätige, dass du es bist: E-Mail-Änderung",
        preview:
          "Verwende diesen Einmalcode, um die E-Mail-Änderung zu bestätigen",
        title: "Bestätige, dass du es bist",
        intro:
          "Die E-Mail-Adresse deines Kontos wird gerade geändert – wir haben diesen Code an deine aktuelle Adresse geschickt, um sicherzugehen, dass du es bist. Die neue Adresse bekommt einen eigenen Code.",
        ignore:
          "Wenn du diese Änderung nicht veranlasst hast, kannst du diese E-Mail ignorieren. Deine Adresse bleibt unverändert.",
      },
      "change-email": {
        subject: "Bestätige deine neue E-Mail-Adresse",
        preview:
          "Verwende diesen Einmalcode, um deine neue E-Mail zu bestätigen",
        title: "Bestätige deine neue E-Mail",
        intro:
          "Verwende diesen Einmalcode, um deine neue E-Mail-Adresse zu bestätigen.",
        ignore:
          "Wenn du diese Änderung nicht angefordert hast, kannst du diese E-Mail ignorieren.",
      },
    },
    resetPassword: {
      subject: "Setze dein Passwort zurück",
      preview: "Wähle ein neues Passwort für dein Konto",
      title: "Setze dein Passwort zurück",
      intro:
        "Wir haben eine Anfrage zum Zurücksetzen deines Passworts erhalten. Wähle innerhalb der nächsten Stunde ein neues.",
      button: "Passwort zurücksetzen",
      expiry: "Zu deiner Sicherheit läuft dieser Link in einer Stunde ab.",
      ignore:
        "Wenn du kein Zurücksetzen angefordert hast, kannst du diese E-Mail ignorieren — dein Passwort bleibt unverändert.",
    },
    welcome: {
      subject: "Willkommen bei {siteName}",
      preview: "Dein Makramee-Studio ist bereit",
      title: "Willkommen, {username}",
      intro:
        "Dein Konto ist bereit. Mach es dir gemütlich, wähle eine Meisterklasse und knüpfe in deinem eigenen Tempo.",
      details:
        "Jede Anleitung enthält ein Schritt-für-Schritt-HD-Video und ein druckbares PDF-Schnittmuster in metrischen und imperialen Maßeinheiten.",
      button: "Meisterklassen entdecken",
    },
    masterclassAccess: {
      subject: "Dein Zugang zu {masterclassTitle}",
      preview: "Dein persönlicher Aktivierungscode ist drin",
      title: "Deine Meisterklasse wartet",
      intro:
        "Hallo, {username}! Danke für deinen Kauf auf Boosty — „{masterclassTitle}“ ist fast deins. Hier ist dein persönlicher Aktivierungscode:",
      codeLabel: "Dein Aktivierungscode",
      instructions:
        "Gib diesen Einmalcode auf der Website ein, um alle Videolektionen und das druckbare PDF-Schnittmuster freizuschalten. Behalte ihn für dich — er funktioniert nur einmal.",
      button: "Meinen Zugang aktivieren",
      ignore:
        "Wenn du diese Meisterklasse nicht gekauft hast, ignoriere diese E-Mail einfach oder schreib uns — wir klären das.",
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
