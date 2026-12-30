import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from './logger.js';

let transporter = null;

function getTransporter() {
  if (!env.smtp.enabled) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const client = getTransporter();
  if (!client) {
    logger.info('Email skipped (SMTP not configured)', { to, subject });
    return { sent: false, reason: 'smtp_not_configured' };
  }
  try {
    const info = await client.sendMail({
      from: env.smtp.from,
      to,
      subject,
      html,
      text,
    });
    return { sent: true, messageId: info.messageId };
  } catch (err) {
    logger.error('Failed to send email', { to, subject, message: err.message });
    return { sent: false, reason: err.message };
  }
}

export function buildVerificationEmail(name, verifyUrl) {
  return {
    subject: 'Verify your PennyWise account',
    text: `Hi ${name}, verify your PennyWise email by visiting: ${verifyUrl}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #F7F9FC;">
        <div style="background: #FFFFFF; border-radius: 12px; padding: 32px; border: 1px solid #E5E7EB;">
          <h2 style="color: #14213D; margin: 0 0 12px;">Welcome to PennyWise, ${name}</h2>
          <p style="color: #202938; line-height: 1.6;">Please verify your email address to activate all account security features.</p>
          <a href="${verifyUrl}" style="display: inline-block; margin-top: 16px; background: #10B981; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600;">Verify Email</a>
          <p style="color: #8792A2; font-size: 13px; margin-top: 24px;">If you did not create this account, you can safely ignore this email.</p>
        </div>
      </div>
    `,
  };
}

export function buildResetPasswordEmail(name, resetUrl) {
  return {
    subject: 'Reset your PennyWise password',
    text: `Hi ${name}, reset your PennyWise password here (valid for 1 hour): ${resetUrl}`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; background: #F7F9FC;">
        <div style="background: #FFFFFF; border-radius: 12px; padding: 32px; border: 1px solid #E5E7EB;">
          <h2 style="color: #14213D; margin: 0 0 12px;">Reset Your Password</h2>
          <p style="color: #202938; line-height: 1.6;">Hi ${name}, we received a request to reset your PennyWise password. This link expires in 1 hour.</p>
          <a href="${resetUrl}" style="display: inline-block; margin-top: 16px; background: #14213D; color: #FFFFFF; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600;">Reset Password</a>
          <p style="color: #8792A2; font-size: 13px; margin-top: 24px;">If you did not request a password reset, please ignore this email.</p>
        </div>
      </div>
    `,
  };
}
