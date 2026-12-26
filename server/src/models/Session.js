const mongoose = require('mongoose');

const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    refreshTokenHash: { type: String, required: true, unique: true, index: true },
    // Short grace window so an interrupted/concurrent refresh doesn't cause a false logout
    previousRefreshTokenHash: { type: String, default: null, index: true },
    previousTokenGraceUntil: { type: Date, default: null },
    rememberMe: { type: Boolean, default: true },
    userAgent: { type: String, default: 'Unknown device', maxlength: 240 },
    lastActiveAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, required: true },
    revokedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Automatically purge expired sessions from MongoDB
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
sessionSchema.index({ userId: 1, revokedAt: 1 });

module.exports = mongoose.model('Session', sessionSchema);
