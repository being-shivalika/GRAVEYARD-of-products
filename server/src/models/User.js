const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    passwordHash: { type: String, required: true, select: false },
    settings: {
      archiveTitle: { type: String, default: 'Graveyard', trim: true, maxlength: 60 },
      ownerLabel: { type: String, default: 'Personal Notebook & Career Journal', trim: true, maxlength: 60 },
      sidebarCollapsed: { type: Boolean, default: false },
      theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
      accentColor: {
        type: String,
        default: '#242424',
        trim: true,
        match: /^#[0-9a-fA-F]{6}$/,
      },
      contrast: { type: String, enum: ['standard', 'high'], default: 'standard' },
      planningCycle: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'weekly' },
      goals: { type: mongoose.Schema.Types.Mixed, default: [] },
    },
    // Minimal security-only state (never exposed in API responses)
    security: {
      failedLoginAttempts: { type: Number, default: 0, select: false },
      verificationRequired: { type: Boolean, default: false, select: false },
      verificationCodeHash: { type: String, default: null, select: false },
      verificationCodeExpiresAt: { type: Date, default: null, select: false },
      verificationAttempts: { type: Number, default: 0, select: false },
      lastCodeSentAt: { type: Date, default: null, select: false },
      secureActionTokenHash: { type: String, default: null, select: false },
      secureActionExpiresAt: { type: Date, default: null, select: false },
    },
  },
  { timestamps: true }
);

userSchema.methods.matchPassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash);
};

userSchema.methods.toSafeObject = function () {
  return {
    _id: this._id.toString(),
    name: this.name,
    email: this.email,
    settings: {
      archiveTitle: this.settings?.archiveTitle || 'Graveyard',
      ownerLabel: this.settings?.ownerLabel || 'Personal Notebook & Career Journal',
      sidebarCollapsed: Boolean(this.settings?.sidebarCollapsed),
      theme: ['light', 'dark', 'system'].includes(this.settings?.theme) ? this.settings.theme : 'light',
      accentColor: /^#[0-9a-fA-F]{6}$/.test(this.settings?.accentColor || '') ? this.settings.accentColor.toLowerCase() : '#242424',
      contrast: ['standard', 'high'].includes(this.settings?.contrast) ? this.settings.contrast : 'standard',
      planningCycle: ['daily', 'weekly', 'monthly'].includes(this.settings?.planningCycle) ? this.settings.planningCycle : 'weekly',
      goals: Array.isArray(this.settings?.goals) ? this.settings.goals : [],
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
