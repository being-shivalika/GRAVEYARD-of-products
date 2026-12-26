const mongoose = require('mongoose');

const ideaSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true },
    problem: { type: String, default: '' },
    description: { type: String, default: '' },
    targetUsers: [{ type: String }],
    initialSolution: { type: String, default: '' },
    potentialStack: [{ type: String }],
    status: { type: String, default: 'Exploring' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

ideaSchema.index({ userId: 1, slug: 1 }, { unique: true });
ideaSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('Idea', ideaSchema);
