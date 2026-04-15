const mongoose = require('mongoose');
const messageSchema = new mongoose.Schema({
  role: { type: String, enum: ['user', 'assistant'] },
  content: String,
  sources: [{ title: String, url: String, authors: [String], year: Number, platform: String, snippet: String }],
  trials: [{ title: String, status: String, location: String, contact: String, eligibility: String }],
}, { timestamps: true });

const chatSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  title: { type: String, default: 'New chat' },
  context: { disease: String, patientName: String, location: String },
  messages: [messageSchema],
}, { timestamps: true });

module.exports = mongoose.model('Chat', chatSchema);