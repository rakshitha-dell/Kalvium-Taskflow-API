// server.js
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const tasksRouter = require('./routes/tasks');
app.use('/api/tasks', tasksRouter);

// 👇 Add this route to fix "Cannot GET /"
app.get('/', (req, res) => {
  res.send(`
    <h1>✅ TaskFlow API is running</h1>
    <p>Use the following endpoints:</p>
    <ul>
      <li>GET /api/tasks → fetch all tasks</li>
      <li>POST /api/tasks → create a new task</li>
    </ul>
  `);
});

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

// Error handler
app.use((err, req, res, next) => {
  console.error(err);
  if (!res.headersSent) {
    res.status(err.status || 500).json({ error: err.message || 'Internal Server Error' });
  }
});

app.listen(PORT, () => {
  console.log(`TaskFlow API listening on port ${PORT} (http://localhost:${PORT})`);
});
