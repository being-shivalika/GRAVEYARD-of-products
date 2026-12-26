const mongoose = require('mongoose');

const resourceSchema = new mongoose.Schema(
  {
    id: { type: String },
    title: { type: String, required: true },
    url: { type: String, default: '' },
    type: { type: String, default: 'Docs' },
  },
  { _id: false }
);

const skillSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    nameLower: { type: String, required: true, lowercase: true, trim: true },
    category: { type: String, default: 'General', trim: true },
    proficiency: {
      type: String,
      enum: ['Learning', 'Practicing', 'Intermediate', 'Strong'],
      default: 'Learning',
    },
    priority: { type: String, enum: ['Low', 'Medium', 'High', 'Critical'], default: 'Medium' },
    notes: { type: String, default: '' },
    resources: [resourceSchema],
  },
  { timestamps: true }
);

skillSchema.pre('validate', function () {
  if (this.name) {
    this.nameLower = this.name.trim().toLowerCase();
  }
});

skillSchema.index({ userId: 1, nameLower: 1 }, { unique: true });
skillSchema.index({ userId: 1, category: 1 });

module.exports = mongoose.model('Skill', skillSchema);
