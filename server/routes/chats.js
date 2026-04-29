const router = require('express').Router();
const auth = require('../middleware/auth');
const Chat = require('../models/Chat');
const { runPipeline } = require('../services/pipeline');

// GET all chats for sidebar (lean — no messages)
router.get('/', auth, async (req, res) => {
  try {
    const chats = await Chat.find({ userId: req.user.id })
      .select('title context createdAt updatedAt isPinned')
      .sort({ updatedAt: -1 });
    res.json(chats);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST create new chat
router.post('/', auth, async (req, res) => {
  try {
    const { title, context } = req.body;
    const chat = await Chat.create({
      userId: req.user.id,
      title: title || 'New chat',
      context: context || {},
      messages: [],
    });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// --- NEW EXPORT ROUTE ---
router.get('/export', auth, async (req, res) => {
  try {
    const userId = req.user?._id || req.user?.id || req.userId;
    const chats = await Chat.find({ userId: userId }).sort({ updatedAt: -1 });
    
    const exportData = {
      app: "Curalink Medical Research",
      exportedAt: new Date().toISOString(),
      user: req.user?.email || "User",
      userId: userId,
      totalChats: chats.length,
      data: chats
    };
    setTimeout(() => res.json(exportData), 1500);
  } catch (error) {
    console.error("Export Error:", error);
    res.status(500).json({ message: 'Failed to export data' });
  }
});

// GET single chat with all messages
router.get('/:id', auth, async (req, res) => {
  try {
    const chat = await Chat.findOne({ _id: req.params.id, userId: req.user.id }).lean();
    if (!chat) return res.status(404).json({ message: 'Chat not found' });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PATCH update chat title or pin status
router.patch('/:id', auth, async (req, res) => {
  try {
    const updates = {};
    if (req.body.title !== undefined) updates.title = req.body.title;
    if (req.body.isPinned !== undefined) updates.isPinned = req.body.isPinned;

    const chat = await Chat.findOneAndUpdate(
      { _id: req.params.id, userId: req.user.id },
      { $set: updates },
      { returnDocument: 'after' }
    ).select('title isPinned context createdAt updatedAt');
    res.json(chat);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// DELETE a chat
router.delete('/:id', auth, async (req, res) => {
  try {
    await Chat.deleteOne({ _id: req.params.id, userId: req.user.id });
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST send message — core AI endpoint
router.post('/:id/message', auth, async (req, res) => {
  try {
    const { query, model } = req.body;
    if (!query?.trim()) return res.status(400).json({ message: 'Query is required' });

    const chat = await Chat.findOne({ _id: req.params.id, userId: req.user.id });
    if (!chat) return res.status(404).json({ message: 'Chat not found' });

    // Auto-title from the FIRST user message (check before pushing)
    const isFirst = chat.messages.length === 0;
    if (isFirst) {
      chat.title = query.length > 60 ? query.slice(0, 57) + '…' : query;
    }

    // Push user message into DB document
    chat.messages.push({ role: 'user', content: query });

    // Run the full AI pipeline (pass history WITHOUT the just-pushed user msg to avoid echo)
    const historyForLLM = chat.messages.slice(0, -1).slice(-8);
    const result = await runPipeline(query, chat.context, historyForLLM, model);

    // Push assistant message
    const assistantMsg = {
      role: 'assistant',
      content: result.answer,
      sources: result.sources,
      trials: result.trials,
      model: model || process.env.LLM_MODEL || 'llama3',
    };
    chat.messages.push(assistantMsg);
    await chat.save();

    res.json({
      message: chat.messages[chat.messages.length - 1],
      chatTitle: chat.title,
    });
  } catch (err) {
    console.error('Pipeline error:', err.message);
    res.status(500).json({ message: 'Pipeline failed', error: err.message });
  }
});

module.exports = router;