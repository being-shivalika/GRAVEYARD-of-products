const mongoose = require('mongoose');

const companySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 160 },
    slug: { type: String, required: true, trim: true },
    website: { type: String, default: '', trim: true },
    careersUrl: { type: String, default: '', trim: true },
    industry: { type: String, default: '', trim: true },
    description: { type: String, default: '' },
    targetRoles: [{ type: String }],
    graduationEligibility: { type: String, default: '' },
    location: { type: String, default: '' },
    remoteIndia: { type: Boolean, default: false },
    applicationOpens: { type: String, default: '' },
    hiringCycle: { type: String, default: '' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    dreamCompany: { type: Boolean, default: false },
    watchlist2027: { type: Boolean, default: false },
    eligibleNow: { type: Boolean, default: false },
    researchNotes: { type: String, default: '' },
    technicalRequirements: { type: String, default: '' },
    cultureNotes: { type: String, default: '' },
    lastVerifiedDate: { type: String, default: '' },
  },
  { timestamps: true }
);

companySchema.index({ userId: 1, slug: 1 }, { unique: true });
companySchema.index({ userId: 1, updatedAt: -1 });
companySchema.index({ userId: 1, priority: 1 });

module.exports = mongoose.model('Company', companySchema);
