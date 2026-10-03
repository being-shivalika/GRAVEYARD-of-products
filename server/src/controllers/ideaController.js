const Idea = require('../models/Idea');

const getIdeas = async (req, res) => {
  try {
    const ideas = await Idea.find({}).sort({ createdAt: -1 });
    res.json(ideas);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getIdeaBySlug = async (req, res) => {
  try {
    const idea = await Idea.findOne({ slug: req.params.slug });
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
    const idea = new Idea(req.body);
    const createdIdea = await idea.save();
    res.status(201).json(createdIdea);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const updateIdea = async (req, res) => {
  try {
    const idea = await Idea.findById(req.params.id);
    if (idea) {
      Object.assign(idea, req.body);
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
    const idea = await Idea.findById(req.params.id);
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
