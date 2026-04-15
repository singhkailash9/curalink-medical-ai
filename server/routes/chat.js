const router = require('express').Router();
const auth = require('../middleware/auth');
const Chat = require('../models/Chat');
const { runPipeline } = require('../services/pipeline');

// list all chats for sidebar
router.get('/', auth, async (req, res) => {
  const chats = await Chat.find({ userId: req.user.id })
    .select('title context createdAt updatedAt')
    .sort({ updatedAt: -1 });
  res.json(chats);
});

// create new chat
router.post('/', auth, async (req, res) => {
  const chat = await Chat.create({ userId: req.user.id, ...req.body });
  res.json(chat);
});

// get single chat with messages
router.get('/:id', auth, async (req, res) => {
  const chat = await Chat.findOne({ _id: req.params.id, userId: req.user.id });
  res.json(chat);
});

// delete chat
router.delete('/:id', auth, async (req, res) => {
  await Chat.deleteOne({ _id: req.params.id, userId: req.user.id });
  res.json({ success: true });
});

// send message — this is the core AI endpoint
router.post('/:id/message', auth, async (req, res) => {
  const chat = await Chat.findOne({ _id: req.params.id, userId: req.user.id });
  const { query } = req.body;
  chat.messages.push({ role: 'user', content: query });
  
  // auto-title from first message
  if (chat.messages.length === 1) {
    chat.title = query.slice(0, 50);
  }

  const result = await runPipeline(query, chat.context, chat.messages.slice(-6));
  chat.messages.push({ role: 'assistant', content: result.answer, sources: result.sources, trials: result.trials });
  await chat.save();

  res.json({ message: chat.messages[chat.messages.length - 1] });
});

module.exports = router;