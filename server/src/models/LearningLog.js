const mongoose = require('mongoose');

const learningLogSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    type: { type: String, default: 'Note', trim: true },
    status: { type: String, default: 'In Progress', trim: true },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    date: { type: String, default: '' },
    url: { type: String, default: '' },
    skills: [{ type: String }],
    summary: { type: String, default: '' },
    takeaways: { type: String, default: '' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

learningLogSchema.index({ userId: 1, updatedAt: -1 });
learningLogSchema.index({ userId: 1, status: 1 });

module.exports = mongoose.model('LearningLog', learningLogSchema);
