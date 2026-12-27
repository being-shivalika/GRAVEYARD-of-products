const mongoose = require('mongoose');

const checklistItemSchema = new mongoose.Schema(
  {
    id: { type: String },
    label: { type: String, required: true },
    met: { type: Boolean, default: false },
  },
  { _id: false }
);

const opportunitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    organization: { type: String, default: '', trim: true },
    slug: { type: String, required: true, trim: true },
    category: { type: String, default: 'Hackathon' },
    description: { type: String, default: '' },
    url: { type: String, default: '' },
    eligibility: { type: String, default: '' },
    location: { type: String, default: '' },
    workMode: { type: String, enum: ['Remote', 'In-person', 'Hybrid'], default: 'Remote' },
    openingDate: { type: String, default: '' },
    deadline: { type: String, default: '' },
    importantDates: { type: String, default: '' },
    notes: { type: String, default: '' },
    commitment: { type: String, default: '' },
    reward: { type: String, default: '' },
    status: { type: String, default: 'Discovered' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    tags: [{ type: String }],
    prep: {
      whyWorthPursuing: { type: String, default: '' },
      eligibilityChecklist: [checklistItemSchema],
      requiredSkills: [{ type: String }],
      matchingSkills: [{ type: String }],
      missingSkills: [{ type: String }],
      roadmap: { type: String, default: '' },
      requiredDocuments: { type: String, default: '' },
      submissionRequirements: { type: String, default: '' },
      notes: { type: String, default: '' },
    },
  },
  { timestamps: true }
);

opportunitySchema.index({ userId: 1, slug: 1 }, { unique: true });
opportunitySchema.index({ userId: 1, status: 1 });
opportunitySchema.index({ userId: 1, deadline: 1 });
opportunitySchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('Opportunity', opportunitySchema);
