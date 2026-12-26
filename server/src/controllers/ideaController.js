const Idea = require('../models/Idea');

const getOwnerId = (req) => req.user?._id || req.admin?._id;

const getIdeas = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const ideas = await Idea.find({ userId }).sort({ createdAt: -1 });
    res.json(ideas);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getIdeaBySlug = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const idea = await Idea.findOne({ slug: req.params.slug, userId });
    if (idea) {
      res.json(idea);
    } else {
      res.status(404).json({ message: 'Idea not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createIdea = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const idea = new Idea({ ...req.body, userId });
    const createdIdea = await idea.save();
    res.status(201).json(createdIdea);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const updateIdea = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const idea = await Idea.findOne({ _id: req.params.id, userId });
    if (idea) {
      const patch = { ...req.body };
      delete patch.userId;
      delete patch.ownerId;
      Object.assign(idea, patch);
      const updatedIdea = await idea.save();
      res.json(updatedIdea);
    } else {
      res.status(404).json({ message: 'Idea not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const deleteIdea = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const idea = await Idea.findOne({ _id: req.params.id, userId });
    if (idea) {
      await idea.deleteOne();
      res.json({ message: 'Idea removed' });
    } else {
      res.status(404).json({ message: 'Idea not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getIdeas,
  getIdeaBySlug,
  createIdea,
  updateIdea,
  deleteIdea
};
