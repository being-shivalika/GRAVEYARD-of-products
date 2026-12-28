const mongoose = require('mongoose');

const checklistSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, required: true, trim: true },
    done: { type: Boolean, default: false },
  },
  { _id: false }
);

const dreamJobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null, index: true },
    companyName: { type: String, default: '', trim: true, maxlength: 160 },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    description: { type: String, default: '' },
    responsibilities: { type: String, default: '' },
    requiredSkills: [{ type: String }],
    preferredSkills: [{ type: String }],
    eligibility: { type: String, default: '' },
    graduationYear: { type: String, default: '' },
    location: { type: String, default: '' },
    careersUrl: { type: String, default: '' },
    checklist: [checklistSchema],
    notes: { type: String, default: '' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
  },
  { timestamps: true }
);

dreamJobSchema.index({ userId: 1, companyId: 1 });
dreamJobSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('DreamJob', dreamJobSchema);
