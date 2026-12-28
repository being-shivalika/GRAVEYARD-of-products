const mongoose = require('mongoose');

const skillLinkSchema = new mongoose.Schema(
  {
    skillId: { type: String, default: '' },
    name: { type: String, required: true, trim: true },
    beforeLevel: {
      type: String,
      enum: ['Learning', 'Practicing', 'Intermediate', 'Strong'],
      default: 'Learning',
    },
    afterLevel: {
      type: String,
      enum: ['Learning', 'Practicing', 'Intermediate', 'Strong'],
      default: 'Practicing',
    },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, trim: true },
    shortDescription: { type: String, default: '' },
    category: { type: String, default: 'Product' },
    type: { type: String, default: 'Product' },
    status: { type: String, default: 'In Development' },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    limboState: { type: String, default: '' },
    year: { type: Number },
    startDate: { type: String, default: '' },
    deadline: { type: String, default: '' },
    endDate: { type: String, default: '' },
    progress: { type: Number, min: 0, max: 100, default: 0 },
    goals: { type: String, default: '' },
    notes: { type: String, default: '' },
    abandonmentReason: { type: String, default: '' },
    discontinuedAt: { type: String, default: '' },
    previousStatus: { type: String, default: '' },
    whatWorked: { type: String, default: '' },
    whatFailed: { type: String, default: '' },
    shouldRevisit: { type: String, enum: ['', 'Yes', 'Maybe', 'No'], default: '' },
    achievements: { type: String, default: '' },
    coverImage: { type: String, default: '' },
    team: [
      {
        name: { type: String },
        role: { type: String },
      },
    ],
    technologies: [{ type: String }],
    skillLinks: [skillLinkSchema],
    tags: [{ type: String }],
    docs: {
      originalIdea: { type: String, default: '' },
      whyBuilt: { type: String, default: '' },
      architecture: { type: String, default: '' },
      challenges: { type: String, default: '' },
      solutions: { type: String, default: '' },
      learned: { type: String, default: '' },
      skillsDeveloped: { type: String, default: '' },
      finalOutcome: { type: String, default: '' },
      futureResurrection: { type: String, default: '' },
    },
    // Legacy fields preserved for compatibility
    problem: { type: String, default: '' },
    idea: { type: String, default: '' },
    solution: { type: String, default: '' },
    impact: { type: String, default: '' },
    existingAlternatives: { type: String, default: '' },
    features: [{ type: String }],
    currentState: { type: String, default: '' },
    outcome: { type: String, default: '' },
    lessonsLearned: { type: String, default: '' },
    liveUrl: { type: String, default: '' },
    githubUrl: { type: String, default: '' },
    figmaUrl: { type: String, default: '' },
    demoUrl: { type: String, default: '' },
    documentationUrl: { type: String, default: '' },
    process: [
      {
        stage: { type: String },
        completed: { type: Boolean, default: false },
        date: { type: Date },
        description: { type: String },
      },
    ],
    timeline: [
      {
        id: { type: String },
        date: { type: String },
        title: { type: String },
        description: { type: String },
      },
    ],
    archivedAt: { type: Date },
  },
  { timestamps: true }
);

projectSchema.index({ userId: 1, slug: 1 }, { unique: true });
projectSchema.index({ userId: 1, status: 1 });
projectSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('Project', projectSchema);
