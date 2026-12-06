import MasterclassAccessEmail from "./emails/masterclass-access";
import OtpSignInEmail from "./emails/otp-sign-in";
import ResetPasswordEmail from "./emails/reset-password";
import WelcomeEmail from "./emails/welcome";

export { sendEmail, sendEmailHtml } from "./send";
export {
  type EmailTemplate,
  getEmailSubject,
  sendTemplateEmail,
  type TemplateEmail,
  withEmailSubject,
} from "./templates";
export {
  MasterclassAccessEmail,
  OtpSignInEmail,
  ResetPasswordEmail,
  WelcomeEmail,
};
