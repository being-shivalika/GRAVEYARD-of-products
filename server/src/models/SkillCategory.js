const mongoose = require('mongoose');

const skillCategorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    nameLower: { type: String, required: true, lowercase: true, trim: true },
  },
  { timestamps: true }
);

skillCategorySchema.pre('validate', function () {
  if (this.name) {
    this.nameLower = this.name.trim().toLowerCase();
  }
});

skillCategorySchema.index({ userId: 1, nameLower: 1 }, { unique: true });

module.exports = mongoose.model('SkillCategory', skillCategorySchema);
