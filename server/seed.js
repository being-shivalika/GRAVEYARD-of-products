require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./src/config/db');
const Admin = require('./src/models/Admin');
const Project = require('./src/models/Project');
const Idea = require('./src/models/Idea');

const seedData = async () => {
  if (process.env.NODE_ENV === 'production' || !process.argv.includes('--confirm-seed')) {
    console.error('Refusing to run destructive seed script. Pass --confirm-seed in non-production environments only.');
    process.exit(1);
  }
  const { connectDB } = require('./src/config/db');
  await connectDB();

  try {
    // Clear existing data
    await Admin.deleteMany();
    await Project.deleteMany();
    await Idea.deleteMany();

    // Create Admin
    const admin = new Admin({
      email: 'admin@example.com',
      password: 'password123'
    });
    await admin.save();
    console.log('Admin user created');

    // Create Projects
    const projects = [
      {
        name: "VeriTrail",
        slug: "veritrail",
        shortDescription: "A blockchain-based document verification system.",
        type: "Product",
        status: "limbo",
        limboState: "Prototype",
        year: 2026,
        team: [{ name: "Alice", role: "Developer" }, { name: "Bob", role: "Designer" }],
        technologies: ["React", "Solidity", "Node.js"],
        problem: "Document verification is slow and prone to forgery.",
        idea: "Use smart contracts to create immutable records of academic and professional documents.",
        solution: "A web app where users can upload documents and verify their authenticity on the blockchain.",
        features: ["Upload and hash documents", "Verify against the blockchain"],
        currentState: "Prototype finished. Waiting for user validation and initial pilot with a university.",
        process: [
          { stage: "Idea", completed: true, description: "Initial brainstorming during a hackathon." },
          { stage: "Research", completed: true, description: "Analyzed existing verification systems." }
        ],
        timeline: [
          { date: new Date("2026-01-15"), title: "Idea created", description: "Hackathon project started." }
        ]
      },
      {
        name: "HealthSync",
        slug: "health-sync",
        shortDescription: "Unified dashboard for fitness trackers.",
        type: "Product",
        status: "heaven",
        year: 2025,
        team: [{ name: "Charlie", role: "Fullstack" }],
        technologies: ["React Native", "Firebase", "HealthKit"],
        problem: "People use multiple fitness trackers but there's no single unified view.",
        idea: "Aggregate data from Apple Health, Google Fit, and Garmin.",
        solution: "A mobile app that syncs data across platforms and provides unified insights.",
        features: ["Cross-platform syncing", "Unified health score"],
        currentState: "Live in production with over 1,000 active users.",
        liveUrl: "https://healthsync.example.com",
        githubUrl: "https://github.com/example/health-sync",
      },
      {
        name: "StudyBuddy AI",
        slug: "study-buddy",
        shortDescription: "AI-powered flashcard generator.",
        type: "Experiment",
        status: "archived",
        year: 2024,
        team: [{ name: "Eve", role: "AI Engineer" }],
        technologies: ["Vue.js", "OpenAI API", "Tailwind"],
        problem: "Creating flashcards from notes takes too much time.",
        idea: "Use LLMs to automatically generate flashcards from uploaded PDFs.",
        solution: "A web interface to upload PDFs and get Anki-compatible flashcard decks.",
        currentState: "Archived. The OpenAI API costs became too high to maintain for free.",
        githubUrl: "https://github.com/example/study-buddy",
      },
      {
        name: "SynthWave",
        slug: "synth-wave",
        shortDescription: "Browser-based modular synthesizer.",
        type: "Experiment",
        status: "building",
        year: 2026,
        team: [{ name: "Frank", role: "Developer" }],
        technologies: ["React", "Web Audio API", "Canvas"],
        problem: "Modular synths are expensive and inaccessible.",
        idea: "Build a virtual modular synth in the browser with visual patch cables.",
        solution: "Currently building the core audio nodes and the visual cable routing system.",
        currentState: "Active development. Working on the visual routing engine.",
        liveUrl: "https://synthwave-dev.example.com",
      }
    ];

    await Project.insertMany(projects);
    console.log('Projects created');

    // Create Ideas
    const ideas = [
      {
        title: "AI Code Reviewer",
        slug: "ai-code-reviewer",
        problem: "Manual code reviews miss subtle security flaws.",
        description: "A GitHub app that automatically reviews PRs for security vulnerabilities.",
        targetUsers: ["Software engineering teams"],
        initialSolution: "Train an LLM specifically on common CWEs.",
        potentialStack: ["Node.js", "Python", "GitHub Apps API"],
        status: "Exploring feasibility"
      }
    ];

    await Idea.insertMany(ideas);
    console.log('Ideas created');

    process.exit();
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seedData();
