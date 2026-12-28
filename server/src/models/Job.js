const mongoose = require('mongoose');

const jobActivitySchema = new mongoose.Schema(
  {
    id: { type: String },
    date: { type: String, required: true },
    type: { type: String, default: 'Communication' },
    title: { type: String, required: true },
    notes: { type: String, default: '' },
    outcome: { type: String, default: '' },
    followUpDate: { type: String, default: '' },
  },
  { _id: false }
);

const jobSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', default: null, index: true },
    opportunityId: { type: mongoose.Schema.Types.ObjectId, ref: 'Opportunity', default: null },
    company: { type: String, default: '', trim: true },
    title: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    postingUrl: { type: String, default: '' },
    companyWebsite: { type: String, default: '' },
    roleCategory: { type: String, default: '' },
    location: { type: String, default: '' },
    workMode: { type: String, enum: ['Remote', 'Hybrid', 'On-site'], default: 'Remote' },
    salaryRange: { type: String, default: '' },
    applicationOpens: { type: String, default: '' },
    deadline: { type: String, default: '' },
    dateApplied: { type: String, default: '' },
    followUpDate: { type: String, default: '' },
    source: { type: String, default: '' },
    status: { type: String, default: 'Tracking' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    resumeVersion: { type: String, default: '' },
    recruiterName: { type: String, default: '' },
    recruiterEmail: { type: String, default: '' },
    recruiterNotes: { type: String, default: '' },
    personalNotes: { type: String, default: '' },
    outcome: { type: String, default: '' },
    researchNotes: { type: String, default: '' },
    tags: [{ type: String }],
    prep: {
      whyCompany: { type: String, default: '' },
      whyRole: { type: String, default: '' },
      requiredSkills: [{ type: String }],
      matchingSkills: [{ type: String }],
      missingSkills: [{ type: String }],
      reviseTopics: { type: String, default: '' },
      resumeVersion: { type: String, default: '' },
      relevantProjectIds: [{ type: String }],
      interviewNotes: { type: String, default: '' },
      recruiterQuestions: { type: String, default: '' },
    },
    prepSections: { type: mongoose.Schema.Types.Mixed, default: {} },
    activities: [jobActivitySchema],
  },
  { timestamps: true }
);

jobSchema.index({ userId: 1, slug: 1 }, { unique: true });
jobSchema.index({ userId: 1, status: 1 });
jobSchema.index({ userId: 1, deadline: 1 });
jobSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('Job', jobSchema);
