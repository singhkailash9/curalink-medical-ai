const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true },
    isPro: { type: Boolean, default: false },
    selectedModel: { type: String, default: 'mistral' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);