const Project = require('../models/Project');

const getProjects = async (req, res) => {
  try {
    const filter = {};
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
    const project = await Project.findOne({ slug: req.params.slug });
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
    const project = new Project(req.body);
    const createdProject = await project.save();
    res.status(201).json(createdProject);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
};

const updateProject = async (req, res) => {
  try {
    const project = await Project.findById(req.params.id);
    if (project) {
      Object.assign(project, req.body);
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
    const project = await Project.findById(req.params.id);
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
    const project = await Project.findById(req.params.id);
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
