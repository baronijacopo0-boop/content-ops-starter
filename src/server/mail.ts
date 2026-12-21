import nodemailer, { type Transporter } from 'nodemailer';

// Invio email via SMTP (es. casella Hostinger: SMTP_HOST=smtp.hostinger.com, SMTP_PORT=465)
export const mailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let transport: Transporter | null = null;
function getTransport() {
    if (!transport) {
        const port = Number(process.env.SMTP_PORT || 465);
        transport = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        });
    }
    return transport;
}

export async function sendMail(to: string, subject: string, html: string, text: string) {
    if (!mailConfigured()) throw new Error('SMTP non configurato');
    await getTransport().sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, html, text, replyTo: process.env.MAIL_REPLY_TO || undefined });
}

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

// Contenitore grafico comune delle email
export const layout = (title: string, body: string) => `<!doctype html><html lang="it"><body style="margin:0;background:#050a16;color:#fbf5e0;font-family:Arial,Helvetica,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#050a16"><tr><td align="center" style="padding:32px 16px">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;border:1px solid #1d2a4a;background:#0a1226">
<tr><td style="padding:28px 28px 8px"><p style="margin:0;color:#4c8dff;font-size:12px;letter-spacing:3px;text-transform:uppercase">Jacopo Sei Fuori · JSF</p>
<h1 style="margin:8px 0 0;font-size:24px;text-transform:uppercase;color:#fbf5e0">${esc(title)}</h1></td></tr>
<tr><td style="padding:12px 28px 28px;font-size:15px;line-height:1.55;color:#d9d4c3">${body}</td></tr></table>
</td></tr></table></body></html>`;
