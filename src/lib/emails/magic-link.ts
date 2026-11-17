/**
 * Sign-in email in the site's style. Light is the base (what most clients render);
 * clients that support prefers-color-scheme (Apple Mail, iOS, Outlook.com, …) get the dark
 * palette. Table layout + inline styles for Gmail/Outlook compatibility. No images, no
 * remote fonts, no tracking pixels.
 */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const FONT = `-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, Helvetica, Arial, sans-serif`; // single quotes: used inside style="…"
const MONO = `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;

export function magicLinkEmail({ url, host, email }: { url: string; host: string; email: string }) {
  const u = esc(url);
  const subject = `Sign in to my.tld`;

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${subject}</title>
<style>
  :root { color-scheme: light dark; supported-color-schemes: light dark; }
  @media (prefers-color-scheme: dark) {
    .bg    { background: #0b0b0c !important; }
    .card  { background: #111113 !important; border-color: #26262b !important; }
    .fg    { color: #e8e8e8 !important; }
    .muted { color: #a1a1aa !important; }
    .faint { color: #71717a !important; }
    .line  { border-color: #26262b !important; }
    .code  { background: #17171a !important; color: #a1a1aa !important; border-color: #26262b !important; }
  }
  a { text-decoration: none; }
</style>
</head>
<body class="bg" style="margin:0;padding:0;background:#f4f4f5;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your sign-in link for my.tld. It works once and expires in 24 hours.</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="bg" style="background:#f4f4f5;">
    <tr><td align="center" style="padding:40px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:480px;">
        <tr><td style="padding:0 4px 20px;font-family:${FONT};font-size:17px;font-weight:700;letter-spacing:-0.5px;" class="fg">
          <img src="https://mytld.dev/apple-icon.png" width="22" height="22" alt="" style="display:inline-block;vertical-align:-5px;margin-right:8px;border-radius:5px;border:0;"><span class="fg" style="color:#0b0b0c;">my</span><span style="color:#10b981;">.</span><span class="fg" style="color:#0b0b0c;">tld</span>
        </td></tr>
        <tr><td class="card" style="background:#ffffff;border:1px solid #e4e4e7;border-radius:8px;padding:36px 32px;">
          <p class="faint" style="margin:0 0 14px;font-family:${MONO};font-size:11px;letter-spacing:1.3px;text-transform:uppercase;color:#71717a;">Sign in</p>
          <h1 class="fg" style="margin:0 0 14px;font-family:${FONT};font-size:28px;line-height:1.15;font-weight:700;letter-spacing:-1px;color:#0b0b0c;">Your sign-in link.</h1>
          <p class="muted" style="margin:0 0 28px;font-family:${FONT};font-size:15px;line-height:24px;color:#52525b;">
            Use the button below to sign in to <span class="fg" style="color:#0b0b0c;">${esc(host)}</span> as
            <span class="fg" style="font-family:${MONO};font-size:14px;color:#0b0b0c;">${esc(email)}</span>.
          </p>
          <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
            <td style="border-radius:6px;background:#34d399;">
              <a href="${u}" target="_blank" style="display:inline-block;padding:13px 22px;font-family:${FONT};font-size:15px;font-weight:600;color:#052e1a;border-radius:6px;">Sign in to my.tld &rarr;</a>
            </td>
          </tr></table>
          <p class="muted" style="margin:28px 0 8px;font-family:${FONT};font-size:13px;line-height:20px;color:#52525b;">Or paste this link into your browser:</p>
          <p class="code" style="margin:0;padding:10px 12px;border:1px solid #e4e4e7;border-radius:6px;background:#fafafa;font-family:${MONO};font-size:12px;line-height:18px;color:#52525b;word-break:break-all;">${u}</p>
          <p class="faint line" style="margin:28px 0 0;padding-top:20px;border-top:1px solid #e4e4e7;font-family:${FONT};font-size:13px;line-height:20px;color:#71717a;">
            The link works once and expires in 24 hours. If you didn't request it, you can ignore this email. Nobody can sign in without it.
          </p>
        </td></tr>
        <tr><td style="padding:20px 4px 0;font-family:${MONO};font-size:11px;letter-spacing:1.1px;text-transform:uppercase;color:#a1a1aa;" class="faint">
          my.tld &middot; domain availability
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = `Sign in to my.tld

Use this link to sign in to ${host} as ${email}:

${url}

The link works once and expires in 24 hours.
If you didn't request it, you can ignore this email.

my.tld`;

  return { subject, html, text };
}
