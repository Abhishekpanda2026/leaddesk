import 'server-only';

import nodemailer, { type Transporter } from 'nodemailer';
import type {
  EmailProvider,
  EmailSendInput,
  EmailSendResult,
} from '@/lib/email/types';

let cachedTransporter: Transporter | null = null;
let cachedCredentialKey: string | null = null;

function getGmailTransporter(user: string, pass: string): Transporter {
  const credentialKey = `${user}:${pass}`;
  if (cachedTransporter && cachedCredentialKey === credentialKey) {
    return cachedTransporter;
  }

  cachedTransporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: { user, pass },
  });
  cachedCredentialKey = credentialKey;

  return cachedTransporter;
}

export class GmailProvider implements EmailProvider {
  readonly name = 'gmail' as const;
  private readonly user: string;
  private readonly pass: string;
  private readonly fromName: string;

  constructor(options: { user: string; pass: string; fromName?: string }) {
    this.user = options.user;
    this.pass = options.pass;
    this.fromName = (options.fromName?.trim() || 'LeadDesk').replace(/"/g, '');
  }

  async send(input: EmailSendInput): Promise<EmailSendResult> {
    try {
      const transporter = getGmailTransporter(this.user, this.pass);
      await transporter.sendMail({
        from: `"${this.fromName}" <${this.user}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
      });

      return {
        ok: true,
        provider: this.name,
      };
    } catch (err) {
      const errorMsg =
        err instanceof Error ? err.message : 'Gmail SMTP delivery failed.';
      console.error('[GmailProvider] sendMail failed:', err);
      return {
        ok: false,
        error: errorMsg,
        provider: this.name,
      };
    }
  }
}
