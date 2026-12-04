export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

interface EmailDetailRow {
  label: string;
  value: string;
  href?: string;
  monospace?: boolean;
}

function renderEmailShell(input: {
  heading: string;
  intro: string;
  buttonLabel: string;
  buttonUrl: string;
  details: EmailDetailRow[];
  footerNote?: string;
}): string {
  const detailsHtml = input.details
    .map((row) => {
      let valueHtml: string;
      if (row.href) {
        valueHtml = `<a href="${escapeHtml(
          row.href
        )}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;word-break:break-all;">${escapeHtml(
          row.value
        )}</a>`;
      } else if (row.monospace) {
        valueHtml = `<span style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;background-color:#ffffff;padding:2px 6px;border-radius:4px;border:1px solid #d4d4d8;font-weight:600;">${escapeHtml(
          row.value
        )}</span>`;
      } else {
        valueHtml = escapeHtml(row.value);
      }

      return `<tr>
          <td style="padding:5px 0;color:#52525b;font-size:13px;width:120px;vertical-align:top;"><strong>${escapeHtml(
            row.label
          )}:</strong></td>
          <td style="padding:5px 0;color:#18181b;font-size:14px;word-break:break-word;">${valueHtml}</td>
        </tr>`;
    })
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
        <p style="margin:0 0 10px;">
          <a href="${escapeHtml(
            input.buttonUrl
          )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#18181b;color:#ffffff;padding:12px 22px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:600;">${escapeHtml(
    input.buttonLabel
  )}</a>
        </p>
        <p style="margin:0 0 20px;font-size:12px;line-height:1.4;color:#52525b;word-break:break-all;">
          Direct link: <a href="${escapeHtml(
            input.buttonUrl
          )}" target="_blank" rel="noopener noreferrer" style="color:#2563eb;text-decoration:underline;">${escapeHtml(
    input.buttonUrl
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
  const intro = `Hi ${input.name}, your 7-day LeadDesk demo for ${input.businessName} is ready. Tap the button below to sign in right away, or open the live URL and enter your Login ID and Password anytime.`;

  const html = renderEmailShell({
    heading: 'Your demo workspace is ready',
    intro,
    buttonLabel: 'Open Live Demo',
    buttonUrl: input.magicLinkUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
      {
        label: 'One-Click Login',
        value: input.magicLinkUrl,
        href: input.magicLinkUrl,
      },
      { label: 'Login ID', value: input.email },
      { label: 'Password', value: input.password, monospace: true },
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
    `Live Login URL: ${input.loginUrl}`,
    `Login ID: ${input.email}`,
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
  const intro = `Hi ${input.ownerName}, your LeadDesk account for ${input.businessName} is ready. Open the live login link below and sign in with your Login ID and Password.`;
  const footerNote = 'Please change your password after first login.';

  const html = renderEmailShell({
    heading: 'Welcome to LeadDesk',
    intro,
    buttonLabel: 'Open LeadDesk & Sign In',
    buttonUrl: input.loginUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
      { label: 'Login ID', value: input.email },
      { label: 'Password', value: input.password, monospace: true },
    ],
    footerNote,
  });

  const text = [
    `Hi ${input.ownerName},`,
    '',
    `Your LeadDesk account for ${input.businessName} is ready.`,
    '',
    `Live Login URL: ${input.loginUrl}`,
    `Login ID: ${input.email}`,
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
  const intro = `Hi ${input.staffName}, you have been added as a team member for ${input.businessName} on LeadDesk. Open the live login link below and sign in with your Login ID and Password.`;
  const footerNote = 'Please change your password after first login.';

  const html = renderEmailShell({
    heading: `Join ${input.businessName} on LeadDesk`,
    intro,
    buttonLabel: 'Open LeadDesk & Sign In',
    buttonUrl: input.loginUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
      { label: 'Login ID', value: input.email },
      { label: 'Password', value: input.password, monospace: true },
    ],
    footerNote,
  });

  const text = [
    `Hi ${input.staffName},`,
    '',
    `You have been added as a team member for ${input.businessName} on LeadDesk.`,
    '',
    `Live Login URL: ${input.loginUrl}`,
    `Login ID: ${input.email}`,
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
  const intro = `Hi ${input.ownerName}, an administrator reset your LeadDesk password for ${input.businessName}. Open the live login link below and sign in with your new password.`;
  const footerNote = 'Please change your password after first login.';

  const html = renderEmailShell({
    heading: 'Your password was reset',
    intro,
    buttonLabel: 'Open LeadDesk & Sign In',
    buttonUrl: input.loginUrl,
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
      { label: 'Login ID', value: input.email },
      { label: 'New Password', value: input.password, monospace: true },
    ],
    footerNote,
  });

  const text = [
    `Hi ${input.ownerName},`,
    '',
    `Your LeadDesk password for ${input.businessName} was reset.`,
    '',
    `Live Login URL: ${input.loginUrl}`,
    `Login ID: ${input.email}`,
    `New Password: ${input.password}`,
    '',
    footerNote,
    '',
    '— Team LeadDesk',
  ].join('\n');

  return { subject, html, text };
}

export function testEmailTemplate(input: {
  appUrl: string;
  loginId?: string;
}) {
  const baseUrl = input.appUrl.replace(/\/+$/, '');
  const loginUrl = `${baseUrl}/login`;
  const loginId = input.loginId || 'your-email@example.com';
  const passwordNote = 'Generated automatically for each user account';
  const subject = 'LeadDesk Email Test (Gmail SMTP)';

  const html = renderEmailShell({
    heading: 'Email delivery is working',
    intro:
      'This is a test email from your LeadDesk Super Admin panel. Every credential email includes your live opening URL, Login ID, and Password.',
    buttonLabel: 'Open Live Login Page',
    buttonUrl: loginUrl,
    details: [
      { label: 'Live URL', value: baseUrl, href: baseUrl },
      { label: 'Login URL', value: loginUrl, href: loginUrl },
      { label: 'Login ID', value: loginId },
      { label: 'Password', value: passwordNote },
      { label: 'Status', value: 'Delivery OK' },
    ],
  });

  const text = [
    'LeadDesk Email Test',
    '',
    'This is a test email from your LeadDesk Super Admin panel. Transactional emails are configured and sending properly.',
    '',
    `Live URL: ${baseUrl}`,
    `Login URL: ${loginUrl}`,
    `Login ID: ${loginId}`,
    `Password: ${passwordNote}`,
    'Status: Delivery OK',
  ].join('\n');

  return { subject, html, text };
}
