const express = require('express');
const crypto = require('crypto');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const OtpCode = require('../models/OtpCode');
const User = require('../models/User');
const { sendOtpEmail } = require('../services/sendgrid');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

const DEMO_EMAIL = 'demo@placeid.app';
const DEMO_CODE = '123456';

const sendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => req.body?.email?.toLowerCase() || req.ip,
  message: { error: 'Too many requests. Please wait 15 minutes before trying again.' },
  standardHeaders: true,
  legacyHeaders: false,
});

const verifyLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => req.body?.email?.toLowerCase() || req.ip,
  message: { error: 'Too many attempts. Please request a new code.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/send-otp
router.post('/send-otp', sendLimiter, async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'A valid email address is required.' });
  }

  // Demo bypass — no email sent
  if (email === DEMO_EMAIL) {
    return res.json({ success: true });
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  try {
    // Invalidate previous unused codes for this email
    await OtpCode.updateMany({ email, used: false }, { used: true });

    await OtpCode.create({ email, code, expiresAt });
    await sendOtpEmail(email, code);

    console.log(`[send-otp] Code sent to ${email}`);
    res.json({ success: true });
  } catch (err) {
    console.error('[send-otp] Error:', err.message);
    res.status(500).json({ error: 'Failed to send code. Please try again.' });
  }
});

// POST /api/auth/verify-otp
router.post('/verify-otp', verifyLimiter, async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const code = String(req.body.code || '').trim();

  if (!email || !code) {
    return res.status(400).json({ error: 'Email and code are required.' });
  }

  try {
    let valid = false;

    if (email === DEMO_EMAIL) {
      valid = code === DEMO_CODE;
    } else {
      const record = await OtpCode.findOne({
        email,
        used: false,
        expiresAt: { $gt: new Date() },
      }).sort({ createdAt: -1 });

      if (!record) {
        return res.status(400).json({ error: 'No valid code found. Please request a new one.' });
      }

      if (record.code !== code) {
        return res.status(400).json({ error: 'Incorrect code. Please try again.' });
      }

      record.used = true;
      await record.save();
      valid = true;
    }

    if (!valid) {
      return res.status(400).json({ error: 'Incorrect code. Please try again.' });
    }

    // Find or create user
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ email });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '30d' }
    );

    const isNewUser = !user.firstName;

    console.log(`[verify-otp] Signed in: ${email}`);
    res.json({ token, isNewUser, user: { id: user._id, email: user.email, firstName: user.firstName } });
  } catch (err) {
    console.error('[verify-otp] Error:', err.message);
    res.status(500).json({ error: 'Verification failed. Please try again.' });
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  const { _id, email, firstName } = req.user;
  res.json({ id: _id, email, firstName });
});

module.exports = router;
