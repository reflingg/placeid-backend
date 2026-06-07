const express = require('express');
const PlaceId = require('../models/PlaceId');
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');

const router = express.Router();

// Validate PlaceID format: PL-XXXX-XXXX
function isValidPlaceId(code) {
  return /^PL-[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(code.toUpperCase());
}

// POST /api/places — save a place (auth required)
router.post('/', requireAuth, async (req, res) => {
  const { placeId, latitude, longitude, label = '' } = req.body;

  if (!placeId || !isValidPlaceId(placeId)) {
    return res.status(400).json({ error: 'Invalid PlaceID format.' });
  }
  if (typeof latitude !== 'number' || typeof longitude !== 'number') {
    return res.status(400).json({ error: 'latitude and longitude must be numbers.' });
  }

  try {
    await PlaceId.findOneAndUpdate(
      { userId: req.user._id, placeId: placeId.toUpperCase() },
      { label: label.trim(), latitude, longitude },
      { upsert: true, new: true }
    );
    res.json({ success: true });
  } catch (err) {
    console.error('[places] save error:', err.message);
    res.status(500).json({ error: 'Failed to save place.' });
  }
});

// GET /api/places — get user's saved places (auth required)
router.get('/', requireAuth, async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 50, 100);
  try {
    const places = await PlaceId.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();
    res.json(places);
  } catch (err) {
    console.error('[places] fetch error:', err.message);
    res.status(500).json({ error: 'Failed to fetch places.' });
  }
});

// DELETE /api/places/:placeId — delete a saved place (auth required)
router.delete('/:placeId', requireAuth, async (req, res) => {
  const code = req.params.placeId.toUpperCase();
  try {
    await PlaceId.deleteOne({ userId: req.user._id, placeId: code });
    res.json({ success: true });
  } catch (err) {
    console.error('[places] delete error:', err.message);
    res.status(500).json({ error: 'Failed to delete place.' });
  }
});

// GET /api/places/search?q= — search named places (public)
router.get('/search', async (req, res) => {
  const q = (req.query.q || '').trim();
  try {
    const filter = q
      ? { label: { $regex: q, $options: 'i' } }
      : { label: { $ne: '' } };

    const results = await PlaceId.find(filter)
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();

    // Attach owner first names
    const userIds = [...new Set(results.map((r) => r.userId.toString()))];
    const users = await User.find({ _id: { $in: userIds } }).select('_id firstName').lean();
    const userMap = Object.fromEntries(users.map((u) => [u._id.toString(), u.firstName]));

    const enriched = results.map((r) => ({
      place_id: r.placeId,
      label: r.label,
      latitude: r.latitude,
      longitude: r.longitude,
      first_name: userMap[r.userId.toString()] || '',
    }));

    res.json(enriched);
  } catch (err) {
    console.error('[places] search error:', err.message);
    res.status(500).json({ error: 'Search failed.' });
  }
});

// GET /api/places/code/:code — look up a specific place code (public)
router.get('/code/:code', async (req, res) => {
  const code = req.params.code.toUpperCase().trim();
  if (!isValidPlaceId(code)) {
    return res.status(400).json({ error: 'Invalid PlaceID format.' });
  }
  try {
    const place = await PlaceId.findOne({ placeId: code })
      .sort({ createdAt: -1 })
      .lean();
    if (!place) return res.json(null);
    res.json({ place_id: place.placeId, label: place.label });
  } catch (err) {
    console.error('[places] code lookup error:', err.message);
    res.status(500).json({ error: 'Lookup failed.' });
  }
});

module.exports = router;
