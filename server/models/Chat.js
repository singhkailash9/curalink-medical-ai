const mongoose = require('mongoose');

const sourceSchema = new mongoose.Schema({
  title: String,
  url: String,
  authors: [String],
  year: Number,
  platform: String,
  snippet: String,
});

const trialSchema = new mongoose.Schema({
  title: String,
  status: String,
  location: String,
  contact: String,
  eligibility: String,
});

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['user', 'assistant'], required: true },
    content: { type: String, required: true },
    sources: [sourceSchema],
    trials: [trialSchema],
    model: { type: String },
  },
  { timestamps: true }
);

const chatSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, default: 'New chat' },
    isPinned: { type: Boolean, default: false },
    context: {
      disease: { type: String, default: '' },
      patientName: { type: String, default: '' },
      location: { type: String, default: '' },
    },
    messages: [messageSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Chat', chatSchema);