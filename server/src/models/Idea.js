const mongoose = require('mongoose');

const ideaSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    slug: { type: String, required: true, unique: true },
    problem: { type: String },
    description: { type: String, required: true },
    targetUsers: [{ type: String }],
    initialSolution: { type: String },
    potentialStack: [{ type: String }],
    status: { type: String, required: true },
    notes: { type: String },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Idea', ideaSchema);
