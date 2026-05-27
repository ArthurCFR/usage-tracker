const express = require('express');
const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const STORAGE_DIR = process.env.STORAGE_DIR || path.join(__dirname, '.storage');

fs.mkdirSync(STORAGE_DIR, { recursive: true });

const db = new Database(path.join(STORAGE_DIR, 'usages.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS usages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    category TEXT NOT NULL CHECK(category IN ('prometteur', 'moonshot')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.get('/api/usages', (req, res) => {
  const usages = db.prepare('SELECT * FROM usages ORDER BY created_at DESC').all();
  res.json(usages);
});

app.post('/api/usages', (req, res) => {
  const { text, category } = req.body;
  if (!text || !category) return res.status(400).json({ error: 'text et category requis' });
  if (!['prometteur', 'moonshot'].includes(category)) return res.status(400).json({ error: 'category invalide' });

  const result = db.prepare('INSERT INTO usages (text, category) VALUES (?, ?)').run(text.trim(), category);
  const usage = db.prepare('SELECT * FROM usages WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(usage);
});

app.delete('/api/usages/:id', (req, res) => {
  db.prepare('DELETE FROM usages WHERE id = ?').run(req.params.id);
  res.status(204).end();
});

app.listen(PORT, () => console.log(`Serveur démarré sur le port ${PORT}`));
