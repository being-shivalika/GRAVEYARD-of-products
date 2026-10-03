const mongoose = require('mongoose');

const projectSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    shortDescription: { type: String, required: true },
    type: { type: String, required: true },
    status: { type: String, required: true },
    limboState: { type: String },
    year: { type: Number, required: true },
    team: [
      {
        name: { type: String },
        role: { type: String },
      },
    ],
    technologies: [{ type: String }],
    problem: { type: String },
    idea: { type: String },
    solution: { type: String },
    impact: { type: String },
    existingAlternatives: { type: String },
    features: [{ type: String }],
    currentState: { type: String },
    outcome: { type: String },
    lessonsLearned: { type: String },
    liveUrl: { type: String },
    githubUrl: { type: String },
    figmaUrl: { type: String },
    demoUrl: { type: String },
    documentationUrl: { type: String },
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
        date: { type: Date },
        title: { type: String },
        description: { type: String },
      },
    ],
    archivedAt: { type: Date },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Project', projectSchema);
