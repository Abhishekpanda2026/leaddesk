import 'server-only';

import { existsSync } from 'node:fs';
import { join } from 'node:path';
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
      const needsInlinePhoto = input.html.includes('cid:leaddesk-founder-photo');
      const photoPath = join(
        process.cwd(),
        'public',
        'email',
        'leaddesk-founder-photo.jpg'
      );
      const attachments =
        needsInlinePhoto && existsSync(photoPath)
          ? [
              {
                filename: 'leaddesk-founder-photo.jpg',
                path: photoPath,
                cid: 'leaddesk-founder-photo',
              },
            ]
          : undefined;

      await transporter.sendMail({
        from: `"${this.fromName}" <${this.user}>`,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        attachments,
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
