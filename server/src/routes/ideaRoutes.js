const express = require('express');
const router = express.Router();
const {
  getIdeas,
  getIdeaBySlug,
  createIdea,
  updateIdea,
  deleteIdea
} = require('../controllers/ideaController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(protect, getIdeas)
  .post(protect, createIdea);

router.route('/:slug')
  .get(protect, getIdeaBySlug);

router.route('/:id')
  .patch(protect, updateIdea)
  .delete(protect, deleteIdea);

module.exports = router;
