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
}

function resolveEmailHeroImageUrl(urlOrOrigin: string): string {
  try {
    const parsed = new URL(urlOrOrigin);
    const hostname = parsed.hostname.toLowerCase();
    const isLocal =
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '0.0.0.0' ||
      hostname === '::1' ||
      hostname === '[::1]' ||
      hostname.endsWith('.local');

    if (isLocal) {
      return 'cid:leaddesk-founder-photo';
    }
    return `${parsed.origin}/email/leaddesk-founder-photo.jpg`;
  } catch {
    return 'cid:leaddesk-founder-photo';
  }
}

function getSupportEmail(): string {
  return (
    process.env.SUPPORT_EMAIL?.trim() ||
    process.env.GMAIL_USER?.trim() ||
    'support@leaddesk.in'
  );
}

function renderBrandedEmail(input: {
  title: string;
  eyebrow: string;
  headline?: string;
  heroImageUrl: string;
  introLead: string;
  recipientName: string;
  introBody: string;
  panelTitle: string;
  panelSubtitle: string;
  details: EmailDetailRow[];
  buttonLabel: string;
  buttonUrl: string;
  belowButtonNote?: string;
  footerReason: string;
}): string {
  const headlineText = input.headline || 'LEADDESK';
  const supportEmail = getSupportEmail();

  const detailRowsHtml = input.details
    .map((row, idx) => {
      const isLast = idx === input.details.length - 1;
      const paddingStyle =
        idx === 0
          ? 'padding:8px 16px 7px;'
          : isLast
            ? 'padding:7px 16px 17px;'
            : 'padding:7px 16px 7px;';

      const valueHtml = row.href
        ? `<a href="${escapeHtml(
            row.href
          )}" target="_blank" rel="noopener noreferrer" style="color:#176b49;text-decoration:underline;overflow-wrap:anywhere;">${escapeHtml(
            row.value
          )}</a>`
        : escapeHtml(row.value);

      return `<tr>
        <td style="${paddingStyle}">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
            <tr class="credential-row">
              <td width="28" valign="middle" style="font-family:Arial,Helvetica,sans-serif;color:#176044;font-size:17px;">●</td>
              <td class="credential-label" width="124" valign="middle" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#285c43;">${escapeHtml(
                row.label
              )}</td>
              <td class="credential-value" valign="middle" bgcolor="#e6efd9" style="background:#e6efd9;border-radius:8px;padding:11px 10px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:700;color:#1b3427;overflow-wrap:anywhere;">${valueHtml}</td>
            </tr>
          </table>
        </td>
      </tr>`;
    })
    .join('');

  const belowButtonNoteHtml = input.belowButtonNote
    ? `<div style="font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.5;color:#54705d;padding-top:11px;">${escapeHtml(
        input.belowButtonNote
      )}</div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="x-apple-disable-message-reformatting">
  <title>${escapeHtml(input.title)}</title>
  <style>
    body { margin:0 !important; padding:0 !important; background:#246b4b; }
    table { border-collapse:collapse; }
    img { border:0; display:block; line-height:100%; outline:none; text-decoration:none; }
    a { text-decoration:none; }
    @media screen and (max-width: 620px) {
      .email-shell { width:100% !important; }
      .main-card { width:100% !important; border-radius:24px !important; }
      .hero-photo { width:100% !important; height:auto !important; }
      .headline { font-size:38px !important; line-height:1.05 !important; }
      .credential-label { width:100% !important; display:block !important; padding:0 0 6px 0 !important; }
      .credential-value { display:block !important; width:auto !important; }
      .credential-row { display:block !important; }
      .mobile-pad { padding-left:20px !important; padding-right:20px !important; }
      .feature-col { display:block !important; width:100% !important; }
    }
  </style>
</head>
<body style="margin:0;padding:0;background-color:#246b4b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#246b4b" style="background-color:#246b4b;">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <table role="presentation" class="email-shell" width="600" cellspacing="0" cellpadding="0" border="0" style="width:600px;max-width:600px;">
          <tr>
            <td align="center" style="background:#246b4b;padding:0 24px;">
              <table role="presentation" class="main-card" width="552" cellspacing="0" cellpadding="0" border="0" bgcolor="#f7f8e9" style="width:552px;background:#f7f8e9;border-radius:30px;overflow:hidden;">
                <!-- Brand -->
                <tr>
                  <td align="center" style="padding:28px 22px 12px;font-family:Georgia,'Times New Roman',serif;color:#14583d;">
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:27px;line-height:32px;font-weight:700;letter-spacing:-1px;color:#14583d;">
                      <span style="color:#278f78;">▥</span> LeadDesk
                    </div>
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:9px;letter-spacing:2px;color:#4b8068;padding-top:4px;">AUTOMATE&nbsp; • &nbsp;MANAGE&nbsp; • &nbsp;GROW</div>
                  </td>
                </tr>
                <!-- Headline -->
                <tr>
                  <td align="center" class="mobile-pad" style="padding:14px 28px 4px;color:#155b40;">
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.3;letter-spacing:4px;text-transform:uppercase;color:#236b4c;">${escapeHtml(
                      input.eyebrow
                    )}</div>
                    <div class="headline" style="font-family:Georgia,'Times New Roman',serif;font-size:54px;line-height:1.02;font-weight:bold;text-transform:uppercase;color:#155b40;">${escapeHtml(
                      headlineText
                    )}</div>
                  </td>
                </tr>
                <!-- Hero portrait -->
                <tr>
                  <td align="center" style="padding:0;">
                    <img class="hero-photo" src="${escapeHtml(
                      input.heroImageUrl
                    )}" width="552" alt="LeadDesk team representative" style="width:100%;max-width:552px;height:auto;display:block;">
                  </td>
                </tr>
                <!-- Intro -->
                <tr>
                  <td align="center" class="mobile-pad" style="padding:20px 44px 18px;font-family:Arial,Helvetica,sans-serif;color:#174f39;">
                    <div style="font-size:20px;line-height:1.4;font-weight:400;">${escapeHtml(
                      input.introLead
                    )}</div>
                    <div style="font-size:14px;line-height:1.6;padding-top:12px;">Hello <strong>${escapeHtml(
                      input.recipientName
                    )}</strong>,<br>${escapeHtml(input.introBody)}</div>
                  </td>
                </tr>
                <!-- Credentials panel -->
                <tr>
                  <td class="mobile-pad" style="padding:0 22px 0;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f5f8e9" style="background:#f5f8e9;border:1px solid #dce8cf;border-radius:20px;">
                      <tr>
                        <td style="padding:17px 16px 7px;font-family:Arial,Helvetica,sans-serif;color:#155b40;">
                          <div style="font-size:20px;line-height:1.3;font-weight:700;">${escapeHtml(
                            input.panelTitle
                          )}</div>
                          <div style="font-size:13px;line-height:1.5;color:#54705d;padding-top:4px;">${escapeHtml(
                            input.panelSubtitle
                          )}</div>
                        </td>
                      </tr>
                      ${detailRowsHtml}
                    </table>
                  </td>
                </tr>
                <!-- Login CTA -->
                <tr>
                  <td align="center" style="padding:18px 22px 25px;">
                    <table role="presentation" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td align="center" bgcolor="#176b49" style="background:#176b49;border-radius:30px;">
                          <a href="${escapeHtml(
                            input.buttonUrl
                          )}" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:15px 34px;font-family:Arial,Helvetica,sans-serif;font-size:17px;line-height:20px;font-weight:700;color:#ffffff;">➜&nbsp; ${escapeHtml(
                            input.buttonLabel
                          )} &nbsp;→</a>
                        </td>
                      </tr>
                    </table>
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;line-height:1.4;color:#54705d;padding-top:10px;overflow-wrap:anywhere;">
                      Direct link: <a href="${escapeHtml(
                        input.buttonUrl
                      )}" target="_blank" rel="noopener noreferrer" style="color:#176b49;text-decoration:underline;">${escapeHtml(
                        input.buttonUrl
                      )}</a>
                    </div>
                    ${belowButtonNoteHtml}
                  </td>
                </tr>
                <!-- Explore options -->
                <tr>
                  <td align="center" class="mobile-pad" style="padding:7px 28px 8px;color:#155b40;">
                    <div style="font-family:'Brush Script MT','Segoe Script',cursive;font-size:38px;line-height:1;color:#8ecb7c;font-style:italic;">Explore</div>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:34px;line-height:1.05;font-weight:bold;color:#155b40;">OUR OPTIONS</div>
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.55;color:#315c45;padding:12px 0 18px;">Test the powerful features of LeadDesk<br>and experience the difference.</div>
                  </td>
                </tr>
                <!-- Feature blocks -->
                <tr>
                  <td class="mobile-pad" style="padding:0 22px 20px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                      <tr>
                        <td class="feature-col" width="50%" align="center" valign="top" style="padding:10px 8px;font-family:Arial,Helvetica,sans-serif;color:#205b40;">
                          <div style="font-size:25px;color:#25805b;">◉</div>
                          <div style="font-size:13px;line-height:1.4;font-weight:700;">Automated Lead Management</div>
                        </td>
                        <td class="feature-col" width="50%" align="center" valign="top" style="padding:10px 8px;font-family:Arial,Helvetica,sans-serif;color:#205b40;">
                          <div style="font-size:25px;color:#25805b;">↗</div>
                          <div style="font-size:13px;line-height:1.4;font-weight:700;">Track &amp; Analyze Performance</div>
                        </td>
                      </tr>
                      <tr>
                        <td class="feature-col" width="50%" align="center" valign="top" style="padding:10px 8px;font-family:Arial,Helvetica,sans-serif;color:#205b40;">
                          <div style="font-size:25px;color:#25805b;">⚙</div>
                          <div style="font-size:13px;line-height:1.4;font-weight:700;">Streamline Your Workflow</div>
                        </td>
                        <td class="feature-col" width="50%" align="center" valign="top" style="padding:10px 8px;font-family:Arial,Helvetica,sans-serif;color:#205b40;">
                          <div style="font-size:25px;color:#25805b;">✦</div>
                          <div style="font-size:13px;line-height:1.4;font-weight:700;">Grow Your Business</div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Support -->
                <tr>
                  <td class="mobile-pad" style="padding:0 22px 24px;">
                    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#edf2df" style="background:#edf2df;border-radius:16px;">
                      <tr>
                        <td style="padding:18px;font-family:Arial,Helvetica,sans-serif;color:#205b40;">
                          <div style="font-size:17px;font-weight:700;">Need Help?</div>
                          <div style="font-size:13px;line-height:1.5;padding-top:5px;">Our support team is here for you. Reach us at <a href="mailto:${escapeHtml(
                            supportEmail
                          )}" style="color:#176b49;text-decoration:underline;">${escapeHtml(
                            supportEmail
                          )}</a>.</div>
                          <div style="font-size:13px;line-height:1.5;padding-top:13px;">Best regards,<br><strong>LeadDesk Team</strong></div>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
                <!-- Footer -->
                <tr>
                  <td align="center" bgcolor="#155b40" style="background:#155b40;padding:25px 18px 28px;color:#ffffff;">
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:25px;font-weight:700;">↗ LeadDesk</div>
                    <div style="font-family:Georgia,'Times New Roman',serif;font-size:14px;font-style:italic;padding-top:7px;color:#edf5e8;">Smarter Leads. Stronger Business.</div>
                    <div style="font-family:Arial,Helvetica,sans-serif;font-size:10px;line-height:1.5;color:#d4e5d8;padding-top:14px;">${escapeHtml(
                      input.footerReason
                    )}</div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
        </table>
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
  const html = renderBrandedEmail({
    title: 'Your LeadDesk Demo Access',
    eyebrow: 'YOUR DEMO IS READY',
    heroImageUrl: resolveEmailHeroImageUrl(input.loginUrl),
    introLead: 'Your access is ready! Start exploring your LeadDesk demo portal.',
    recipientName: input.name,
    introBody: `We’re excited to give you a closer look at how LeadDesk helps ${input.businessName} manage and automate your leads.`,
    panelTitle: 'Your Demo Account Details',
    panelSubtitle: 'Use these credentials to access your private demo portal.',
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Demo User ID', value: input.email },
      { label: 'Password', value: input.password },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
      {
        label: 'One-Click Login',
        value: input.magicLinkUrl,
        href: input.magicLinkUrl,
      },
    ],
    buttonLabel: 'Login to Demo Portal',
    buttonUrl: input.magicLinkUrl,
    belowButtonNote: `Your demo access is available until ${input.expiresAtLabel}.`,
    footerReason:
      'You are receiving this email because a LeadDesk demo account was created for you.',
  });

  const text = [
    `Hello ${input.name},`,
    '',
    `Your 7-day LeadDesk demo for ${input.businessName} is ready.`,
    '',
    `One-click login: ${input.magicLinkUrl}`,
    `Live Login URL: ${input.loginUrl}`,
    `Demo User ID: ${input.email}`,
    `Password: ${input.password}`,
    `Demo access valid until: ${input.expiresAtLabel}`,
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
  plan?: string;
}) {
  const isTrial = input.plan === 'trial';
  const planLabel = input.plan
    ? `${input.plan.charAt(0).toUpperCase()}${input.plan.slice(1)} Plan`
    : 'Client Account';

  const subject = isTrial
    ? `Your LeadDesk Trial Account — ${input.businessName}`
    : `Welcome to LeadDesk — ${input.businessName}`;

  const html = renderBrandedEmail({
    title: subject,
    eyebrow: isTrial ? 'YOUR TRIAL IS READY' : 'WELCOME TO LEADDESK',
    heroImageUrl: resolveEmailHeroImageUrl(input.loginUrl),
    introLead: isTrial
      ? 'Your trial workspace is live! Start managing enquiries right away.'
      : 'Your LeadDesk account is ready! Start managing and automating your leads.',
    recipientName: input.ownerName,
    introBody: `Your workspace for ${input.businessName} (${planLabel}) has been set up by our team. Use your User ID and Password below to sign in.`,
    panelTitle: isTrial
      ? 'Your Trial Account Details'
      : 'Your Client Account Details',
    panelSubtitle:
      'Use these credentials to access your private LeadDesk dashboard.',
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'Plan', value: planLabel },
      { label: 'User ID', value: input.email },
      { label: 'Password', value: input.password },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
    ],
    buttonLabel: 'Login to LeadDesk Portal',
    buttonUrl: input.loginUrl,
    belowButtonNote: 'You can change your password anytime from Settings.',
    footerReason:
      'You are receiving this email because a LeadDesk client account was created for you.',
  });

  const text = [
    `Hello ${input.ownerName},`,
    '',
    `Your LeadDesk account for ${input.businessName} (${planLabel}) is ready.`,
    '',
    `Live Login URL: ${input.loginUrl}`,
    `User ID: ${input.email}`,
    `Password: ${input.password}`,
    '',
    'You can change your password anytime from Settings.',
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

  const html = renderBrandedEmail({
    title: subject,
    eyebrow: 'YOU ARE INVITED',
    heroImageUrl: resolveEmailHeroImageUrl(input.loginUrl),
    introLead: `Join ${input.businessName} on LeadDesk to call and track leads.`,
    recipientName: input.staffName,
    introBody: `You have been added as a team member for ${input.businessName}. Use your User ID and Password below to sign in.`,
    panelTitle: 'Your Staff Account Details',
    panelSubtitle:
      'Use these credentials to access your LeadDesk team workspace.',
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'User ID', value: input.email },
      { label: 'Password', value: input.password },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
    ],
    buttonLabel: 'Login to LeadDesk Portal',
    buttonUrl: input.loginUrl,
    belowButtonNote: 'Please update your password in Settings after logging in.',
    footerReason:
      'You are receiving this email because an account was created for your team on LeadDesk.',
  });

  const text = [
    `Hello ${input.staffName},`,
    '',
    `You have been invited to ${input.businessName} on LeadDesk.`,
    '',
    `Live Login URL: ${input.loginUrl}`,
    `User ID: ${input.email}`,
    `Password: ${input.password}`,
    '',
    'Please update your password in Settings after logging in.',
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

  const html = renderBrandedEmail({
    title: subject,
    eyebrow: 'PASSWORD UPDATED',
    heroImageUrl: resolveEmailHeroImageUrl(input.loginUrl),
    introLead: 'Your LeadDesk password has been reset by the administrator.',
    recipientName: input.ownerName,
    introBody: `Here are your updated login credentials for ${input.businessName}. Use the User ID and New Password below to sign in.`,
    panelTitle: 'Your Updated Login Details',
    panelSubtitle:
      'Sign in with this temporary password and change it in Settings anytime.',
    details: [
      { label: 'Business', value: input.businessName },
      { label: 'User ID', value: input.email },
      { label: 'New Password', value: input.password },
      { label: 'Live Login URL', value: input.loginUrl, href: input.loginUrl },
    ],
    buttonLabel: 'Login to LeadDesk Portal',
    buttonUrl: input.loginUrl,
    belowButtonNote:
      'If you expected this reset, log in and update your password from Settings.',
    footerReason:
      'You are receiving this email because your LeadDesk administrator reset your account password.',
  });

  const text = [
    `Hello ${input.ownerName},`,
    '',
    `Your LeadDesk password for ${input.businessName} was reset.`,
    '',
    `Live Login URL: ${input.loginUrl}`,
    `User ID: ${input.email}`,
    `New Password: ${input.password}`,
    '',
    'You can change your password anytime from Settings.',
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
  const passwordNote = 'User@123 (default for demo & trial accounts)';
  const subject = 'LeadDesk Email Test (Gmail SMTP)';

  const html = renderBrandedEmail({
    title: 'LeadDesk Email Delivery Test',
    eyebrow: 'EMAIL DELIVERY TEST',
    heroImageUrl: resolveEmailHeroImageUrl(baseUrl),
    introLead: 'Your branded LeadDesk email delivery is working!',
    recipientName: loginId,
    introBody:
      'This is a live test sent from the LeadDesk Super Admin panel. All client welcome, demo access, and password reset emails use this template.',
    panelTitle: 'Live Portal & Test Details',
    panelSubtitle:
      'Below is how client login ID, password, and live URL appear in real emails.',
    details: [
      { label: 'User ID', value: loginId },
      { label: 'Password', value: passwordNote },
      { label: 'Live URL', value: baseUrl, href: baseUrl },
      { label: 'Live Login URL', value: loginUrl, href: loginUrl },
      { label: 'Status', value: 'Delivery OK' },
    ],
    buttonLabel: 'Open Live Login Portal',
    buttonUrl: loginUrl,
    belowButtonNote: 'Gmail SMTP delivery verified from Super Admin.',
    footerReason:
      'You are receiving this email because a test email was triggered from LeadDesk Admin.',
  });

  const text = [
    'LeadDesk Email Test',
    '',
    'This is a live test email from your LeadDesk Super Admin panel.',
    '',
    `Live URL: ${baseUrl}`,
    `Live Login URL: ${loginUrl}`,
    `User ID: ${loginId}`,
    `Password: ${passwordNote}`,
    'Status: Delivery OK',
  ].join('\n');

  return { subject, html, text };
}

export function selfPasswordResetLinkTemplate(input: {
  email: string;
  resetUrl: string;
}) {
  const subject = 'Reset your LeadDesk password';

  const html = renderBrandedEmail({
    title: subject,
    eyebrow: 'PASSWORD RESET',
    heroImageUrl: resolveEmailHeroImageUrl(input.resetUrl),
    introLead: 'Use the secure link below to choose a new password.',
    recipientName: input.email,
    introBody:
      'We received a request to reset the password for your LeadDesk account. Click the button below to set your new password.',
    panelTitle: 'Password Reset Request',
    panelSubtitle: 'This link is single-use and works directly on LeadDesk.',
    details: [
      { label: 'User ID', value: input.email },
      { label: 'Reset URL', value: input.resetUrl, href: input.resetUrl },
    ],
    buttonLabel: 'Reset Your Password',
    buttonUrl: input.resetUrl,
    belowButtonNote:
      'If you did not request a password reset, you can safely ignore this email.',
    footerReason:
      'You are receiving this email because a password reset was requested for your LeadDesk account.',
  });

  const text = [
    'Reset your LeadDesk password',
    '',
    `User ID: ${input.email}`,
    `Reset Password URL: ${input.resetUrl}`,
    '',
    'If you did not request a password reset, you can safely ignore this email.',
    '',
    '— Team LeadDesk',
  ].join('\n');

  return { subject, html, text };
}
