const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '', maxlength: 1200 },
    category: { type: String, default: 'Project', trim: true, maxlength: 60 },
    skills: [{ type: String }],
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null },
    completedAt: { type: String, default: '' },
    evidenceUrl: { type: String, default: '' },
    reflection: { type: String, default: '' },
  },
  { timestamps: true }
);

achievementSchema.index({ userId: 1, completedAt: -1, updatedAt: -1 });

module.exports = mongoose.model('Achievement', achievementSchema);
