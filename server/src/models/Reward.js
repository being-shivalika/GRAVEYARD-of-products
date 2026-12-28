const mongoose = require('mongoose');

const rewardSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    milestoneNumber: { type: Number, required: true, min: 5 }, // 5, 10, 15, ...
    itemKey: { type: String, required: true, trim: true },
    itemName: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', maxlength: 240 },
    unlockedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

// Prevent duplicate rewards for the same user & milestone threshold
rewardSchema.index({ userId: 1, milestoneNumber: 1 }, { unique: true });

module.exports = mongoose.model('Reward', rewardSchema);
