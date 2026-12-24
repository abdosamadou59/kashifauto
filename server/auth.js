import { randomBytes } from 'node:crypto';
import { betterAuth } from 'better-auth';
import { emailOTP } from 'better-auth/plugins';
import { pool } from './db.js';
import { authAllowedHosts, authBaseURL, secureAuthCookies } from './runtime-config.js';

const authSecret = process.env.BETTER_AUTH_SECRET || randomBytes(32).toString('base64url');

export const emailOtpConfigured = Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL);
export const authConfigured = Boolean(process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_SECRET.length >= 32);

export const authOptions = {
  appName: 'كاشف العطل — لا يُضحك عليك',
  database: pool,
  secret: authSecret,
  baseURL: { allowedHosts: authAllowedHosts, protocol: 'auto', fallback: authBaseURL },
  advanced: {
    trustedProxyHeaders: true,
    defaultCookieAttributes: {
      sameSite: 'none',
      secure: secureAuthCookies,
      httpOnly: true
    }
  },
  emailAndPassword: { enabled: false },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      '/email-otp/send-verification-otp': { window: 60, max: 4 },
      '/sign-in/email-otp': { window: 60, max: 8 }
    }
  },
  plugins: [
    emailOTP({
      overrideDefaultEmailVerification: true,
      otpLength: 6,
      expiresIn: 600,
      allowedAttempts: 5,
      storeOTP: 'hashed',
      async sendVerificationOTP({ email, otp, type }) {
        const apiKey = process.env.RESEND_API_KEY;
        const from = process.env.RESEND_FROM_EMAIL;
        if (!apiKey || !from) {
          throw new Error('Email OTP delivery is not configured.');
        }
        const labels = {
          'sign-in': 'رمز تسجيل الدخول',
          'email-verification': 'رمز تأكيد البريد الإلكتروني',
          'forget-password': 'رمز استعادة الحساب'
        };
        const label = labels[type] || 'رمز التحقق';
        const response = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            from,
            to: [email],
            subject: `${label} — كاشف العطل`,
            text: `${label}: ${otp}\n\nصلاحية الرمز 10 دقائق. لا تشاركه مع أي شخص.`,
            html: `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.8"><h2>${label}</h2><p>رمزك هو:</p><p style="font-size:28px;font-weight:700;letter-spacing:8px">${otp}</p><p>تنتهي صلاحيته خلال 10 دقائق. لا تشاركه مع أي شخص.</p></div>`
          })
        });
        if (!response.ok) {
          console.error(`[email] Resend rejected an OTP request (status ${response.status}).`);
          throw new Error('Email provider rejected the delivery request.');
        }
      }
    })
  ]
};

export const auth = betterAuth(authOptions);
