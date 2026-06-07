const express = require('express');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// GET /api/profile
router.get('/', requireAuth, (req, res) => {
  const { _id, email, firstName } = req.user;
  res.json({ id: _id, email, first_name: firstName });
});

// PUT /api/profile
router.put('/', requireAuth, async (req, res) => {
  const firstName = (req.body.firstName || '').trim();
  if (!firstName) {
    return res.status(400).json({ error: 'First name is required.' });
  }

  try {
    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { firstName },
      { new: true, runValidators: true }
    ).lean();

    res.json({ id: updated._id, email: updated.email, first_name: updated.firstName });
  } catch (err) {
    console.error('[profile] update error:', err.message);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

module.exports = router;
