import 'server-only';

import { getIstTodayStartIso } from '@/lib/date';
import { ConsoleEmailProvider } from '@/lib/email/console';
import { GmailProvider } from '@/lib/email/gmail';
import type {
  EmailProvider,
  EmailSendResult,
  SendEmailOptions,
} from '@/lib/email/types';
import { createAdminClient } from '@/lib/supabase/admin';

export const DAILY_EMAIL_LIMIT = 400;
export const DAILY_EMAIL_WARNING_THRESHOLD = 320;

export function getEmailProviderStatus(): {
  configured: boolean;
  provider: 'gmail' | 'console';
  user: string | null;
} {
  const user = process.env.GMAIL_USER?.trim() || null;
  const pass = process.env.GMAIL_APP_PASSWORD?.trim() || null;
  const configured = Boolean(user && pass);
  return {
    configured,
    provider: configured ? 'gmail' : 'console',
    user,
  };
}

function getEmailProvider(): EmailProvider {
  const user = process.env.GMAIL_USER?.trim();
  const pass = process.env.GMAIL_APP_PASSWORD?.trim();
  const fromName = process.env.EMAIL_FROM_NAME?.trim() || 'LeadDesk';

  if (user && pass) {
    return new GmailProvider({ user, pass, fromName });
  }

  return new ConsoleEmailProvider();
}

export async function getTodayEmailsSentCount(): Promise<number> {
  try {
    const admin = createAdminClient();
    const todayStartIso = getIstTodayStartIso(Date.now());
    const { count, error } = await admin
      .from('email_logs')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'sent')
      .gte('created_at', todayStartIso);

    if (error) {
      return 0;
    }
    return count ?? 0;
  } catch {
    return 0;
  }
}

async function writeEmailLog(input: {
  tenantId?: string | null;
  to: string;
  subject: string;
  status: 'sent' | 'failed' | 'logged';
  error?: string | null;
}) {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from('email_logs').insert({
      tenant_id: input.tenantId ?? null,
      to_email: input.to,
      subject: input.subject,
      status: input.status,
      error: input.error ?? null,
    });
    if (error) {
      console.error('[email_logs] insert failed:', error);
    }
  } catch (err) {
    console.error('[email_logs] unexpected insert error:', err);
  }
}

export async function sendEmail(
  options: SendEmailOptions
): Promise<EmailSendResult> {
  const sentToday = await getTodayEmailsSentCount();
  if (sentToday >= DAILY_EMAIL_LIMIT) {
    const errorMsg = 'Daily Gmail limit protection';
    await writeEmailLog({
      tenantId: options.tenantId,
      to: options.to,
      subject: options.subject,
      status: 'failed',
      error: errorMsg,
    });
    return { ok: false, error: errorMsg };
  }

  const provider = getEmailProvider();
  let result: EmailSendResult;

  try {
    result = await provider.send({
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
    });
  } catch (err) {
    result = {
      ok: false,
      error: err instanceof Error ? err.message : 'Email sending failed.',
      provider: provider.name,
    };
  }

  const logStatus: 'sent' | 'failed' | 'logged' = result.ok
    ? provider.name === 'console'
      ? 'logged'
      : 'sent'
    : 'failed';

  await writeEmailLog({
    tenantId: options.tenantId,
    to: options.to,
    subject: options.subject,
    status: logStatus,
    error: result.error ?? null,
  });

  return result;
}
