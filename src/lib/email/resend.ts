import 'server-only';

import { Resend } from 'resend';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface DemoEmailInput {
  to: string;
  name: string;
  loginUrl: string;
  magicLinkUrl: string;
  password: string;
  expiresAtLabel: string;
}

export async function sendDemoCredentialsEmail(
  input: DemoEmailInput
): Promise<{ sent: boolean; provider: 'resend' | 'console' }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const isConfigured = Boolean(apiKey && !apiKey.startsWith('re_xxx'));

  const textBody = [
    `Hi ${input.name},`,
    '',
    'Your 7-day LeadDesk demo workspace is ready!',
    '',
    `One-click instant login: ${input.magicLinkUrl}`,
    '',
    'Or sign in manually anytime:',
    `Login URL: ${input.loginUrl}`,
    `Email (ID): ${input.to}`,
    `Password: ${input.password}`,
    '',
    `Demo expires on: ${input.expiresAtLabel}`,
    '',
    '— Team LeadDesk',
  ].join('\n');

  if (!isConfigured) {
    console.info('[LeadDesk Demo Email (Resend not configured)]', {
      to: input.to,
      loginUrl: input.loginUrl,
      magicLinkUrl: input.magicLinkUrl,
      password: input.password,
      expiresAtLabel: input.expiresAtLabel,
    });
    return { sent: false, provider: 'console' };
  }

  try {
    const resend = new Resend(apiKey);
    const from =
      process.env.EMAIL_FROM?.trim() || 'LeadDesk <onboarding@resend.dev>';

    const html = `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111">
        <h2 style="margin:0 0 8px">Your LeadDesk demo is ready</h2>
        <p style="margin:0 0 16px;color:#555">Hi ${escapeHtml(input.name)}, click the button below to enter your 7-day demo workspace immediately:</p>
        <p style="margin:20px 0">
          <a href="${escapeHtml(input.magicLinkUrl)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Open Demo Dashboard</a>
        </p>
        <div style="background:#f5f5f5;padding:14px;border-radius:8px;font-size:14px;line-height:1.6">
          <div><strong>Login URL:</strong> ${escapeHtml(input.loginUrl)}</div>
          <div><strong>Email (ID):</strong> ${escapeHtml(input.to)}</div>
          <div><strong>Password:</strong> ${escapeHtml(input.password)}</div>
          <div><strong>Expires on:</strong> ${escapeHtml(input.expiresAtLabel)}</div>
        </div>
      </div>
    `;

    const { error } = await resend.emails.send({
      from,
      to: input.to,
      subject: 'Your LeadDesk 7-Day Demo Login Details',
      text: textBody,
      html,
    });

    if (error) {
      console.error('[Resend] failed to send demo email:', error);
      return { sent: false, provider: 'console' };
    }

    return { sent: true, provider: 'resend' };
  } catch (err) {
    console.error('[Resend] unexpected error:', err);
    return { sent: false, provider: 'console' };
  }
}

interface ClientWelcomeEmailInput {
  to: string;
  ownerName: string;
  businessName: string;
  loginUrl: string;
  password: string;
}

export async function sendClientWelcomeEmail(
  input: ClientWelcomeEmailInput
): Promise<{ sent: boolean; provider: 'resend' | 'console' }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const isConfigured = Boolean(apiKey && !apiKey.startsWith('re_xxx'));

  const textBody = [
    `Hi ${input.ownerName},`,
    '',
    `Your LeadDesk account for ${input.businessName} is ready!`,
    '',
    `Login URL: ${input.loginUrl}`,
    `Email (ID): ${input.to}`,
    `Password: ${input.password}`,
    '',
    'Please sign in and update your password or WhatsApp settings anytime.',
    '',
    '— Team LeadDesk',
  ].join('\n');

  if (!isConfigured) {
    console.info('[LeadDesk Client Welcome Email (Resend not configured)]', {
      to: input.to,
      businessName: input.businessName,
      loginUrl: input.loginUrl,
      password: input.password,
    });
    return { sent: false, provider: 'console' };
  }

  try {
    const resend = new Resend(apiKey);
    const from =
      process.env.EMAIL_FROM?.trim() || 'LeadDesk <onboarding@resend.dev>';

    const html = `
      <div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;color:#111">
        <h2 style="margin:0 0 8px">Welcome to LeadDesk</h2>
        <p style="margin:0 0 16px;color:#555">Hi ${escapeHtml(input.ownerName)}, your account for <strong>${escapeHtml(input.businessName)}</strong> is ready.</p>
        <p style="margin:20px 0">
          <a href="${escapeHtml(input.loginUrl)}" style="display:inline-block;background:#111;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600">Sign in to LeadDesk</a>
        </p>
        <div style="background:#f5f5f5;padding:14px;border-radius:8px;font-size:14px;line-height:1.6">
          <div><strong>Login URL:</strong> ${escapeHtml(input.loginUrl)}</div>
          <div><strong>Email (ID):</strong> ${escapeHtml(input.to)}</div>
          <div><strong>Password:</strong> ${escapeHtml(input.password)}</div>
        </div>
      </div>
    `;

    const { error } = await resend.emails.send({
      from,
      to: input.to,
      subject: `Welcome to LeadDesk — ${input.businessName}`,
      text: textBody,
      html,
    });

    if (error) {
      console.error('[Resend] failed to send client welcome email:', error);
      return { sent: false, provider: 'console' };
    }

    return { sent: true, provider: 'resend' };
  } catch (err) {
    console.error('[Resend] unexpected error:', err);
    return { sent: false, provider: 'console' };
  }
}
