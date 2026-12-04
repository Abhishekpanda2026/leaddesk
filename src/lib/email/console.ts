import 'server-only';

import type {
  EmailProvider,
  EmailSendInput,
  EmailSendResult,
} from '@/lib/email/types';

export class ConsoleEmailProvider implements EmailProvider {
  readonly name = 'console' as const;

  async send(input: EmailSendInput): Promise<EmailSendResult> {
    if (process.env.NODE_ENV === 'production') {
      console.warn(
        '[Email] GMAIL_USER or GMAIL_APP_PASSWORD is missing in production; email not sent.'
      );
      return {
        ok: false,
        error: 'Email not configured',
        provider: this.name,
      };
    }

    console.warn(
      '[Email] GMAIL_USER or GMAIL_APP_PASSWORD is not set. Logging email to console (development only):'
    );
    console.info('--- LeadDesk Console Email ---');
    console.info(`To: ${input.to}`);
    console.info(`Subject: ${input.subject}`);
    console.info(input.text);
    console.info('------------------------------');

    return {
      ok: true,
      provider: this.name,
    };
  }
}
