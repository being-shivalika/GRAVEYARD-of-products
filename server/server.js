require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');
const Admin = require('./src/models/Admin');
const Project = require('./src/models/Project');
const Idea = require('./src/models/Idea');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', require('./src/routes/authRoutes'));
app.use('/api/projects', require('./src/routes/projectRoutes'));
app.use('/api/ideas', require('./src/routes/ideaRoutes'));

// Error handler for not found routes
app.use((req, res, next) => {
  res.status(404).json({ message: 'Route not found' });
});

// General Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ message: 'Server Error' });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  // Mini-seed logic for in-memory server
  const adminCount = await Admin.countDocuments();
  if (adminCount === 0) {
    console.log('Seeding initial data...');
    const admin = new Admin({ email: 'admin@example.com', password: 'password123' });
    await admin.save();
    
    await Project.insertMany([
      { name: "VeriTrail", slug: "veritrail", shortDescription: "A blockchain-based document verification system.", type: "Product", status: "limbo", limboState: "Prototype", year: 2026, team: [{ name: "Alice" }, { name: "Bob" }], technologies: ["React", "Solidity", "Node.js"], currentState: "Prototype finished.", impact: "Could completely eliminate academic credential fraud worldwide.", existingAlternatives: "Traditional notary services, centralized databases like Parchment." },
      { name: "HealthSync", slug: "health-sync", shortDescription: "Unified dashboard for fitness trackers.", type: "Product", status: "heaven", year: 2025, team: [{ name: "Charlie" }], technologies: ["React Native", "Firebase", "HealthKit"], currentState: "Live in production." },
      { name: "StudyBuddy AI", slug: "study-buddy", shortDescription: "AI-powered flashcard generator.", type: "Experiment", status: "archived", year: 2024, team: [{ name: "Eve" }], technologies: ["Vue.js", "OpenAI API"], currentState: "Archived." },
      { name: "SynthWave", slug: "synth-wave", shortDescription: "Browser-based modular synthesizer.", type: "Experiment", status: "building", year: 2026, team: [{ name: "Frank" }], technologies: ["React", "Web Audio API"], currentState: "Active development." }
    ]);

    await Idea.insertMany([
      { title: "AI Code Reviewer", slug: "ai-code-reviewer", description: "A GitHub app that automatically reviews PRs.", status: "Exploring feasibility" }
    ]);
    console.log('Database seeded with demo data!');
  }

  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

startServer();
