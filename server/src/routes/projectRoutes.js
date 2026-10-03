const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProjectBySlug,
  createProject,
  updateProject,
  archiveProject,
  deleteProject
} = require('../controllers/projectController');
const { protect } = require('../middleware/authMiddleware');

router.route('/')
  .get(getProjects)
  .post(protect, createProject);

router.route('/:slug')
  .get(getProjectBySlug);

router.route('/:id')
  .patch(protect, updateProject)
  .delete(protect, deleteProject);

router.route('/:id/archive')
  .patch(protect, archiveProject);

module.exports = router;
