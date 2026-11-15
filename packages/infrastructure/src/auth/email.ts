import type { EmailSender, PasswordEmailSender } from '@oln/application';

interface EmailLogger {
  info(details: unknown, message: string): void;
}

export interface MagicLinkEmailSenderOptions {
  apiKey?: string;
  from: string;
  logger: EmailLogger;
}

export function createMagicLinkEmailSender({
  apiKey,
  from,
  logger,
}: MagicLinkEmailSenderOptions): EmailSender & PasswordEmailSender {
  async function sendEmail(input: { to: string; subject: string; text: string }) {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        authorization: `Bearer ${apiKey}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [input.to],
        subject: input.subject,
        text: input.text,
        html: `<p>${input.text.split('\n\n')[0]}</p><p><a href="${input.text.split('\n\n')[1] ?? ''}">Continue</a></p>`,
      }),
      signal: AbortSignal.timeout(5_000),
    });

    if (!response.ok) {
      throw new Error(`Resend rejected the email (${response.status})`);
    }
  }

  if (!apiKey) {
    return {
      async sendMagicLink({ to, url }) {
        logger.info({ to, url }, 'magic link email (delivery not configured)');
      },
      async sendPasswordVerification({ to, url }) {
        logger.info({ to, url }, 'password verification email (delivery not configured)');
      },
      async sendPasswordReset({ to, url }) {
        logger.info({ to, url }, 'password reset email (delivery not configured)');
      },
    };
  }

  return {
    async sendMagicLink({ to, url }) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          authorization: `Bearer ${apiKey}`,
          'content-type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: 'Sign in to one last note',
          text: `Open this link to sign in to one last note:\n\n${url}\n\nThis link expires in 15 minutes and can only be used once.`,
          html: `<p>Open this link to sign in to one last note:</p><p><a href="${url}">Sign in</a></p><p>This link expires in 15 minutes and can only be used once.</p>`,
        }),
        signal: AbortSignal.timeout(5_000),
      });

      if (!response.ok) {
        throw new Error(`Resend rejected the email (${response.status})`);
      }
    },
    async sendPasswordVerification({ to, url }) {
      await sendEmail({
        to,
        subject: 'Verify your email for one last note',
        text: `Verify your email to finish creating your one last note account:\n\n${url}\n\nThis link expires in 24 hours and can only be used once.`,
      });
    },
    async sendPasswordReset({ to, url }) {
      await sendEmail({
        to,
        subject: 'Reset your one last note password',
        text: `Reset your one last note password:\n\n${url}\n\nThis link expires in 30 minutes and can only be used once. If you did not request it, ignore this email.`,
      });
    },
  };
}
