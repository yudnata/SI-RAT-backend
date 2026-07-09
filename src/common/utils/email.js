import nodemailer from 'nodemailer';

/**
 * Send email notification to citizen
 * @param {Object} options
 * @param {string} options.to - Recipient email
 * @param {string} options.subject - Email subject
 * @param {string} options.text - Raw text email content
 * @param {string} options.html - HTML email content
 */
export const sendEmail = async ({ to, subject, text, html }) => {
  const host = process.env.SMTP_HOST;
  const port = process.env.SMTP_PORT || 587;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  const isConfigured = host && user && pass;

  if (!isConfigured) {
    console.log('\n==================================================');
    console.log('WARNING: SMTP EMAIL IS NOT CONFIGURED IN .ENV');
    console.log('--------------------------------------------------');
    console.log(`To      : ${to}`);
    console.log(`Subject : ${subject}`);
    console.log('--------------------------------------------------');
    console.log(text);
    console.log('==================================================\n');
    return true;
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port: parseInt(port, 10),
      secure: parseInt(port, 10) === 465, // true for 465, false for other ports
      auth: {
        user,
        pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"SI-RAT Kelurahan" <${user}>`,
      to,
      subject,
      text,
      html,
    });

    console.log(`Email successfully sent to ${to}: ${info.messageId}`);
    return true;
  } catch (error) {
    console.error(`Failed to send email to ${to}:`, error.message);
    // Do not throw the error to prevent blocking the entire verification workflow in local development
    return false;
  }
};
