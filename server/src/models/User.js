const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 180 },
    passwordHash: { type: String, required: true, select: false },
    settings: {
      archiveTitle: { type: String, default: 'Graveyard', trim: true, maxlength: 60 },
      ownerLabel: { type: String, default: 'Engineering Career Radar', trim: true, maxlength: 60 },
      sidebarCollapsed: { type: Boolean, default: false },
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
      ownerLabel: this.settings?.ownerLabel || 'Engineering Career Radar',
      sidebarCollapsed: Boolean(this.settings?.sidebarCollapsed),
    },
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

module.exports = mongoose.model('User', userSchema);
