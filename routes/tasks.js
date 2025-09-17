// routes/tasks.js
const express = require('express');
const fs = require('fs').promises;
const path = require('path');

const router = express.Router();

const TASKS_FILE = path.join(__dirname, '..', 'data', 'tasks.json');
const ALLOWED_PRIORITIES = ['low', 'medium', 'high', 'urgent'];

async function ensureDataDir() {
  await fs.mkdir(path.dirname(TASKS_FILE), { recursive: true });
}

async function readTasks() {
  try {
    const raw = await fs.readFile(TASKS_FILE, 'utf8');
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('tasks.json must contain a JSON array');
      return parsed;
    } catch (parseErr) {
      // explicit error for corrupted file
      throw new Error('tasks.json is corrupted (invalid JSON)');
    }
  } catch (err) {
    if (err.code === 'ENOENT') {
      // file missing -> create empty array and return []
      await writeTasks([]);
      return [];
    }
    throw err;
  }
}

async function writeTasks(tasks) {
  await ensureDataDir();
  const tmp = TASKS_FILE + '.tmp';
  const json = JSON.stringify(tasks, null, 2);
  // atomic-ish write
  await fs.writeFile(tmp, json, 'utf8');
  await fs.rename(tmp, TASKS_FILE);
}

// GET /api/tasks  -> returns array of tasks
router.get('/', async (req, res, next) => {
  try {
    const tasks = await readTasks();
    res.json(tasks);
  } catch (err) {
    next(err);
  }
});

// POST /api/tasks -> create new task
// Accepts JSON: { title, description?, priority }
router.post('/', async (req, res, next) => {
  try {
    const { title, description = '', priority } = req.body;

    // Validation
    if (!title || typeof title !== 'string' || title.trim() === '') {
      return res.status(400).json({ error: 'title is required and cannot be blank' });
    }
    if (!priority || !ALLOWED_PRIORITIES.includes(priority)) {
      return res.status(400).json({
        error: `priority is required and must be one of: ${ALLOWED_PRIORITIES.join(', ')}`
      });
    }

    // Build task object
    const taskId = 'TASK-' + Date.now();                 // unique-ish ID per requirement
    const createdAt = new Date().toISOString();
    const newTask = {
      taskId,
      title: title.trim(),
      description: description.toString(),
      priority,
      status: 'pending',
      createdAt
    };

    // Persist
    const tasks = await readTasks();
    tasks.unshift(newTask); // newest first so it shows up immediately on top in most frontends
    await writeTasks(tasks);

    res.status(201).json(newTask);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
