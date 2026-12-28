const mongoose = require('mongoose');

const completionHistorySchema = new mongoose.Schema(
  {
    completedAt: { type: Date, required: true },
    completedDate: { type: String, default: '' },
    reopenedAt: { type: Date, default: null },
  },
  { _id: false }
);

const taskSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, default: '', maxlength: 1000 },
    skillNames: [{ type: String, trim: true }],
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project', default: null, index: true },
    // Local YYYY-MM-DD date string representing when the task is planned
    plannedDate: { type: String, required: true, trim: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    periodEndDate: { type: String, default: '', trim: true },
    order: { type: Number, default: 0 },
    completed: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    // Local YYYY-MM-DD when completed (used for timezone-safe streaks & monthly counts)
    completedDate: { type: String, default: '' },
    // Non-destructive history of completion/reopen cycles (no duplicate Task docs)
    completionHistory: { type: [completionHistorySchema], default: [] },
  },
  { timestamps: true }
);

taskSchema.index({ userId: 1, plannedDate: 1 });
taskSchema.index({ userId: 1, completed: 1, completedDate: 1 });
taskSchema.index({ userId: 1, order: 1, createdAt: 1 });

module.exports = mongoose.model('Task', taskSchema);
