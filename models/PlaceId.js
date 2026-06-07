const mongoose = require('mongoose');

const placeIdSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    placeId: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },
    label: {
      type: String,
      default: '',
      trim: true,
    },
    latitude: { type: Number, required: true },
    longitude: { type: Number, required: true },
  },
  { timestamps: true }
);

// One place per user per code
placeIdSchema.index({ userId: 1, placeId: 1 }, { unique: true });

module.exports = mongoose.model('PlaceId', placeIdSchema);
