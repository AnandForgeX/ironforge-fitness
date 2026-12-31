const nodemailer = require('nodemailer');

function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const port = Number(process.env.SMTP_PORT || 587);
  const secure = String(process.env.SMTP_SECURE || 'false').toLowerCase() === 'true';
  const from = (process.env.SMTP_FROM || '').trim() || `IRONFORGE FITNESS <${user || 'noreply@ironforge.fit'}>`;
  const configured = Boolean(host && user && pass);
  return { configured, host, port, secure, user, pass, from };
}

function getEmailStatus() {
  const cfg = getSmtpConfig();
  return {
    configured: cfg.configured,
    host: cfg.host || null,
    from: cfg.from,
    notice: cfg.configured
      ? `SMTP connected (${cfg.host}). Missed-gym alerts are delivered directly to member inboxes.`
      : 'SMTP credentials (SMTP_HOST, SMTP_USER, SMTP_PASS) are not configured in .env yet. Missed-gym days are counted and logged accurately, with email delivery recorded as LOGGED (awaiting SMTP) rather than falsely marked sent.'
  };
}

function buildMissedGymHtml({ memberName, missedDate, missedThisMonth, totalMissed, checkInsThisMonth }) {
  return `
  <div style="background:#090909;color:#F5F5F5;font-family:Inter,Arial,sans-serif;padding:40px 24px;">
    <div style="max-width:560px;margin:0 auto;background:#111111;border:1px solid #2A2A2A;padding:36px;">
      <div style="border-left:4px solid #FF5A1F;padding-left:14px;margin-bottom:28px;">
        <div style="font-size:22px;font-weight:800;letter-spacing:0.08em;color:#F5F5F5;">IRONFORGE FITNESS</div>
        <div style="font-size:11px;letter-spacing:0.22em;color:#858585;text-transform:uppercase;margin-top:4px;">Discipline Tracker</div>
      </div>

      <h1 style="font-size:28px;font-weight:800;margin:0 0 12px;color:#F5F5F5;text-transform:uppercase;">
        You Missed The Gym Today.
      </h1>
      <p style="font-size:14px;line-height:1.65;color:#C0C0C0;margin:0 0 24px;">
        Hi <strong style="color:#F5F5F5;">${memberName}</strong>,<br/>
        We didn&apos;t see a check-in recorded for <strong style="color:#FF5A1F;">${missedDate}</strong>.
        Consistency builds results — get back on the floor tomorrow and keep your momentum alive.
      </p>

      <table style="width:100%;border-collapse:collapse;border:1px solid #262626;margin-bottom:28px;">
        <tr>
          <td style="padding:14px 16px;border-right:1px solid #262626;text-align:center;">
            <div style="font-size:26px;font-weight:800;color:#FF5A1F;">${missedThisMonth}</div>
            <div style="font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#858585;margin-top:4px;">Missed This Month</div>
          </td>
          <td style="padding:14px 16px;border-right:1px solid #262626;text-align:center;">
            <div style="font-size:26px;font-weight:800;color:#F5F5F5;">${totalMissed}</div>
            <div style="font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#858585;margin-top:4px;">Total Missed Days</div>
          </td>
          <td style="padding:14px 16px;text-align:center;">
            <div style="font-size:26px;font-weight:800;color:#34D399;">${checkInsThisMonth}</div>
            <div style="font-size:10px;letter-spacing:0.16em;text-transform:uppercase;color:#858585;margin-top:4px;">Sessions This Month</div>
          </td>
        </tr>
      </table>

      <p style="font-size:12px;color:#858585;line-height:1.6;margin:0;border-top:1px solid #262626;padding-top:18px;">
        Strength isn&apos;t given. It&apos;s forged.<br/>
        IRONFORGE FITNESS &bull; Akhnoor, Jammu &bull; +91 95967 26838
      </p>
    </div>
  </div>`;
}

async function sendMissedGymEmail({ to, memberName, missedDate, missedThisMonth, totalMissed, checkInsThisMonth }) {
  const subject = `You missed the gym today (${missedDate}) — IRONFORGE FITNESS`;
  const cfg = getSmtpConfig();

  if (!cfg.configured) {
    return {
      status: 'logged',
      subject,
      error: 'SMTP not configured in .env (SMTP_HOST, SMTP_USER, SMTP_PASS).'
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: cfg.host,
      port: cfg.port,
      secure: cfg.secure,
      auth: { user: cfg.user, pass: cfg.pass }
    });

    await transporter.sendMail({
      from: cfg.from,
      to,
      subject,
      text: `Hi ${memberName}, you missed the gym on ${missedDate}. Missed this month: ${missedThisMonth}. Total missed days: ${totalMissed}. Sessions this month: ${checkInsThisMonth}. Get back on the floor tomorrow! — IRONFORGE FITNESS`,
      html: buildMissedGymHtml({ memberName, missedDate, missedThisMonth, totalMissed, checkInsThisMonth })
    });

    return { status: 'sent', subject, error: null };
  } catch (err) {
    return { status: 'failed', subject, error: err.message || 'SMTP send error.' };
  }
}

module.exports = {
  getEmailStatus,
  sendMissedGymEmail
};
