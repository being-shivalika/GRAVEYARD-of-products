const mongoose = require('mongoose');

const dailyNoteSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true, trim: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    content: { type: String, default: '', maxlength: 8000 },
  },
  { timestamps: true }
);

// One note per user per calendar date
dailyNoteSchema.index({ userId: 1, date: 1 }, { unique: true });

module.exports = mongoose.model('DailyNote', dailyNoteSchema);
