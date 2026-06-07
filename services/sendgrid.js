const sgMail = require('@sendgrid/mail');

sgMail.setApiKey(process.env.SENDGRID_API_KEY);

const FROM = process.env.SENDGRID_FROM_EMAIL || 'noreply@placeid.africa';

async function sendOtpEmail(email, otp) {
  await sgMail.send({
    to: email,
    from: { email: FROM, name: 'PlaceID' },
    subject: `${otp} — Your PlaceID sign-in code`,
    text: `Your PlaceID sign-in code is: ${otp}\n\nThis code expires in 10 minutes.\n\nIf you didn't request this, you can safely ignore this email.`,
    html: buildOtpHtml(otp),
  });
}

function buildOtpHtml(otp) {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
    <tr><td align="center">
      <table width="480" cellpadding="0" cellspacing="0" style="max-width:480px;width:100%;background:#ffffff;border-radius:16px;border:1px solid #e2e8f0;overflow:hidden;">

        <!-- Header -->
        <tr>
          <td style="background:linear-gradient(135deg,#1d4ed8 0%,#2563eb 100%);padding:28px 40px;text-align:center;">
            <p style="margin:0;color:#ffffff;font-size:22px;font-weight:800;letter-spacing:-0.5px;">📍 PlaceID</p>
            <p style="margin:6px 0 0;color:rgba(255,255,255,0.75);font-size:13px;">Every place has a code</p>
          </td>
        </tr>

        <!-- Body -->
        <tr>
          <td style="padding:36px 40px;">
            <p style="margin:0 0 8px;font-size:20px;font-weight:700;color:#0f172a;">Your sign-in code</p>
            <p style="margin:0 0 28px;font-size:14px;color:#64748b;line-height:1.6;">
              Enter this code in the PlaceID app to sign in. It expires in <strong>10 minutes</strong>.
            </p>

            <!-- OTP -->
            <div style="background:#eff6ff;border:2px solid #bfdbfe;border-radius:14px;padding:24px;text-align:center;margin-bottom:28px;">
              <span style="font-family:monospace;font-size:44px;font-weight:800;letter-spacing:14px;color:#1d4ed8;">${otp}</span>
            </div>

            <p style="margin:0;font-size:12px;color:#94a3b8;text-align:center;">
              If you didn't request this code, you can safely ignore this email.<br>Your account is secure.
            </p>
          </td>
        </tr>

        <!-- Footer -->
        <tr>
          <td style="padding:16px 40px 24px;border-top:1px solid #f1f5f9;text-align:center;">
            <p style="margin:0;font-size:11px;color:#cbd5e1;">
              © ${new Date().getFullYear()} PlaceID · Precise location codes for Africa
            </p>
          </td>
        </tr>

      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

module.exports = { sendOtpEmail };
