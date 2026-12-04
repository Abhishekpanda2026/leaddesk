export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderEmailShell(input: {
  heading: string;
  intro: string;
  buttonLabel: string;
  buttonUrl: string;
  details: { label: string; value: string }[];
  footerNote?: string;
}): string {
  const detailsHtml = input.details
    .map(
      (row) =>
        `<tr>
          <td style="padding:4px 0;color:#52525b;font-size:13px;width:110px;vertical-align:top;"><strong>${escapeHtml(
            row.label
          )}:</strong></td>
          <td style="padding:4px 0;color:#18181b;font-size:14px;word-break:break-word;">${escapeHtml(
            row.value
          )}</td>
        </tr>`
    )
    .join('');

  const footerHtml = input.footerNote
    ? `<p style="margin:18px 0 0;font-size:13px;line-height:1.5;color:#52525b;">${escapeHtml(
        input.footerNote
      )}</p>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:16px;background-color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#18181b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:480px;margin:0 auto;background-color:#ffffff;border-radius:12px;border:1px solid #e4e4e7;">
    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 8px;font-size:12px;font-weight:600;letter-spacing:0.04em;text-transform:uppercase;color:#71717a;">LeadDesk</p>
        <h1 style="margin:0 0 12px;font-size:20px;line-height:1.3;color:#18181b;">${escapeHtml(
          input.heading
        )}</h1>
        <p style="margin:0 0 20px;font-size:15px;line-height:1.5;color:#3f3f46;">${escapeHtml(
          input.intro
        )}</p>
        <p style="margin:0 0 22px;">
          <a href="${escapeHtml(
            input.buttonUrl
          )}" style="display:inline-block;background-color:#18181b;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600;">${escapeHtml(
    input.buttonLabel
  )}</a>
        </p>
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#f4f4f5;border-radius:8px;padding:12px 14px;">
          ${detailsHtml}
        </table>
        ${footerHtml}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function demoCredentialsTemplate(input: {
  name: string;
  businessName: string;
  loginUrl: string;
  magicLinkUrl: string;
  email: string;
  password: string;
  expiresAtLabel: string;
}) {
  const subject = `Your LeadDesk 7-Day Demo for ${input.businessName}`;
  const intro = `Hi ${input.name}, your 7-day LeadDesk demo for ${input.businessName} is ready. Tap the button below to sign in right away, or use the ID and password anytime.`;

  const html = renderEmailShell({
    heading: 'Your demo workspace is ready',
    intro,
    buttonLabel: 'Open Demo Dashboard',
    buttonUrl: input.magicLinkUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Login URL', value: input.loginUrl },
      { label: 'ID (Email)', value: input.email },
      { label: 'Password', value: input.password },
      { label: 'Demo ends', value: input.expiresAtLabel },
    ],
  });

  const text = [
    `Hi ${input.name},`,
    '',
    `Your 7-day LeadDesk demo for ${input.businessName} is ready.`,
    '',
    `One-click login: ${input.magicLinkUrl}`,
    '',
    'Manual sign-in details:',
    `Login URL: ${input.loginUrl}`,
    `ID (Email): ${input.email}`,
    `Password: ${input.password}`,
    `Demo ends: ${input.expiresAtLabel}`,
    '',
    '— Team LeadDesk',
  ].join('\n');

  return { subject, html, text };
}

export function clientWelcomeTemplate(input: {
  ownerName: string;
  businessName: string;
  loginUrl: string;
  email: string;
  password: string;
}) {
  const subject = `Welcome to LeadDesk — ${input.businessName}`;
  const intro = `Hi ${input.ownerName}, your LeadDesk account for ${input.businessName} is ready. Sign in below to view leads and manage your settings.`;
  const footerNote = 'Please change your password after first login.';

  const html = renderEmailShell({
    heading: `Welcome to LeadDesk`,
    intro,
    buttonLabel: 'Sign in to LeadDesk',
    buttonUrl: input.loginUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Login URL', value: input.loginUrl },
      { label: 'ID (Email)', value: input.email },
      { label: 'Password', value: input.password },
    ],
    footerNote,
  });

  const text = [
    `Hi ${input.ownerName},`,
    '',
    `Your LeadDesk account for ${input.businessName} is ready.`,
    '',
    `Login URL: ${input.loginUrl}`,
    `ID (Email): ${input.email}`,
    `Password: ${input.password}`,
    '',
    footerNote,
    '',
    '— Team LeadDesk',
  ].join('\n');

  return { subject, html, text };
}

export function staffInviteTemplate(input: {
  staffName: string;
  businessName: string;
  loginUrl: string;
  email: string;
  password: string;
}) {
  const subject = `You are invited to ${input.businessName} on LeadDesk`;
  const intro = `Hi ${input.staffName}, you have been added as a team member for ${input.businessName} on LeadDesk. Sign in below to call and track leads.`;
  const footerNote = 'Please change your password after first login.';

  const html = renderEmailShell({
    heading: `Join ${input.businessName} on LeadDesk`,
    intro,
    buttonLabel: 'Sign in to LeadDesk',
    buttonUrl: input.loginUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Login URL', value: input.loginUrl },
      { label: 'ID (Email)', value: input.email },
      { label: 'Password', value: input.password },
    ],
    footerNote,
  });

  const text = [
    `Hi ${input.staffName},`,
    '',
    `You have been added as a team member for ${input.businessName} on LeadDesk.`,
    '',
    `Login URL: ${input.loginUrl}`,
    `ID (Email): ${input.email}`,
    `Password: ${input.password}`,
    '',
    footerNote,
    '',
    '— Team LeadDesk',
  ].join('\n');

  return { subject, html, text };
}

export function passwordResetTemplate(input: {
  ownerName: string;
  businessName: string;
  loginUrl: string;
  email: string;
  password: string;
}) {
  const subject = `Your LeadDesk password was reset — ${input.businessName}`;
  const intro = `Hi ${input.ownerName}, an administrator reset your LeadDesk password for ${input.businessName}. Use your new password below to sign in.`;
  const footerNote = 'Please change your password after first login.';

  const html = renderEmailShell({
    heading: 'Your password was reset',
    intro,
    buttonLabel: 'Sign in to LeadDesk',
    buttonUrl: input.loginUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Login URL', value: input.loginUrl },
      { label: 'ID (Email)', value: input.email },
      { label: 'New Password', value: input.password },
    ],
    footerNote,
  });

  const text = [
    `Hi ${input.ownerName},`,
    '',
    `Your LeadDesk password for ${input.businessName} was reset.`,
    '',
    `Login URL: ${input.loginUrl}`,
    `ID (Email): ${input.email}`,
    `New Password: ${input.password}`,
    '',
    footerNote,
    '',
    '— Team LeadDesk',
  ].join('\n');

  return { subject, html, text };
}

export function testEmailTemplate(input: { appUrl: string }) {
  const subject = 'LeadDesk Email Test (Gmail SMTP)';
  const html = renderEmailShell({
    heading: 'Email delivery is working',
    intro:
      'This is a test email from your LeadDesk Super Admin panel. Transactional emails are configured and sending properly.',
    buttonLabel: 'Open LeadDesk Admin',
    buttonUrl: `${input.appUrl.replace(/\/+$/, '')}/admin`,
    details: [
      { label: 'App URL', value: input.appUrl },
      { label: 'Status', value: 'Delivery OK' },
    ],
  });

  const text = [
    'LeadDesk Email Test',
    '',
    'This is a test email from your LeadDesk Super Admin panel. Transactional emails are configured and sending properly.',
    `Admin URL: ${input.appUrl.replace(/\/+$/, '')}/admin`,
  ].join('\n');

  return { subject, html, text };
}
