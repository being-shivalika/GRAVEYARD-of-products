const Project = require('../models/Project');

const getOwnerId = (req) => req.user?._id || req.admin?._id;

const getProjects = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const filter = { userId };
    if (req.query.status) {
      if (req.query.status !== 'all' && req.query.status !== 'ALL') {
        filter.status = new RegExp('^' + req.query.status + '$', 'i');
      }
    }
    if (req.query.type) {
      if (req.query.type !== 'all' && req.query.type !== 'ALL') {
        filter.type = new RegExp('^' + req.query.type + '$', 'i');
      }
    }
    
    let projects = await Project.find(filter).sort({ createdAt: -1 });

    if (req.query.search) {
      const search = req.query.search.toLowerCase();
      projects = projects.filter(p => 
        (p.name && p.name.toLowerCase().includes(search)) ||
        (p.shortDescription && p.shortDescription.toLowerCase().includes(search)) ||
        (p.technologies && p.technologies.some(t => t.toLowerCase().includes(search))) ||
        (p.team && p.team.some(tm => tm.name.toLowerCase().includes(search)))
      );
    }
    
    res.json(projects);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getProjectBySlug = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const project = await Project.findOne({ slug: req.params.slug, userId });
    if (project) {
      res.json(project);
    } else {
      res.status(404).json({ message: 'Project not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createProject = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const project = new Project({ ...req.body, userId });
    const createdProject = await project.save();
    res.status(201).json(createdProject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const updateProject = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const project = await Project.findOne({ _id: req.params.id, userId });
    if (project) {
      const patch = { ...req.body };
      delete patch.userId;
      delete patch.ownerId;
      Object.assign(project, patch);
      const updatedProject = await project.save();
      res.json(updatedProject);
    } else {
      res.status(404).json({ message: 'Project not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const archiveProject = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const project = await Project.findOne({ _id: req.params.id, userId });
    if (project) {
      project.status = 'archived';
      project.archivedAt = Date.now();
      const updatedProject = await project.save();
      res.json(updatedProject);
    } else {
      res.status(404).json({ message: 'Project not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const deleteProject = async (req, res) => {
  try {
    const userId = getOwnerId(req);
    if (!userId) return res.status(401).json({ message: 'Authentication required' });
    const project = await Project.findOne({ _id: req.params.id, userId });
    if (project) {
      await project.deleteOne();
      res.json({ message: 'Project removed' });
    } else {
      res.status(404).json({ message: 'Project not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProjects,
  getProjectBySlug,
  createProject,
  updateProject,
  archiveProject,
  deleteProject
};
