import nodemailer from "nodemailer";

// Sends email through one of two providers, picked from environment variables:
//
// 1. Brevo HTTP API (BREVO_API_KEY set). Uses HTTPS on port 443, so it works on
//    hosts that block SMTP ports, such as Render's free plan.
//    Brevo can't authenticate free addresses like @gmail.com, so it rewrites the
//    sender's domain to @brevosend.com. Replies still go to MAIL_REPLY_TO.
// 2. Gmail SMTP (GMAIL_USER + GMAIL_APP_PASSWORD set). Fine locally; blocked on
//    Render's free plan.
//
// Settings are read when an email is sent rather than at import time, because
// index.js loads the .env file after its imports are evaluated.

const BREVO_ENDPOINT = "https://api.brevo.com/v3/smtp/email";
const REQUEST_TIMEOUT_MS = 15000;

let gmailTransporter = null;

const getSenderEmail = () => process.env.MAIL_FROM_EMAIL || process.env.GMAIL_USER;
const getSenderName = () => process.env.MAIL_FROM_NAME || "BookMyShow";
const getReplyTo = () => process.env.MAIL_REPLY_TO || process.env.GMAIL_USER;

const sendWithBrevo = async ({ to, subject, text, html }) => {
  const senderEmail = getSenderEmail();
  if (!senderEmail) {
    throw new Error("Set MAIL_FROM_EMAIL (or GMAIL_USER) to the sender address added in Brevo");
  }

  const replyTo = getReplyTo();
  const response = await fetch(BREVO_ENDPOINT, {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: getSenderName(), email: senderEmail },
      to: [{ email: to }],
      ...(replyTo ? { replyTo: { email: replyTo } } : {}),
      subject,
      textContent: text,
      htmlContent: html,
    }),
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });

  if (!response.ok) {
    const details = await response.text().catch(() => "");
    throw new Error(`Brevo API returned ${response.status}: ${details.slice(0, 300)}`);
  }
  return response.json().catch(() => ({}));
};

const sendWithGmail = async ({ to, subject, text, html }) => {
  if (!gmailTransporter) {
    gmailTransporter = nodemailer.createTransport({
      service: "gmail",
      // Fail fast instead of hanging if SMTP is unreachable.
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 20000,
      auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });
  }
  return gmailTransporter.sendMail({
    from: `"${getSenderName()}" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    text,
    html,
  });
};

export const getMailProvider = () => {
  if (process.env.BREVO_API_KEY) return "brevo";
  if (process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD) return "gmail";
  return null;
};

// Returns false when no provider is configured; throws if sending fails.
export const sendEmail = async (message) => {
  const provider = getMailProvider();
  if (provider === "brevo") {
    await sendWithBrevo(message);
    return true;
  }
  if (provider === "gmail") {
    await sendWithGmail(message);
    return true;
  }
  return false;
};
