// ...existing code...
const express = require('express');
const cors = require('cors');

const fs = require('fs').promises;
const path = require('path');
const app = express();
const DB_FILE = path.join(__dirname, 'db.json');


app.use(cors());
app.use(express.json());

// Helper: load/save JSON DB
async function readDB(){
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    let db = JSON.parse(raw);
    // Ensure arrays exist
    if (!Array.isArray(db.users)) db.users = [];
    if (!Array.isArray(db.diary)) db.diary = [];
    if (!Array.isArray(db.clubs)) db.clubs = [];
    return db;
  } catch {
    const starter = { users: [], diary: [], clubs: [] };
    await fs.writeFile(DB_FILE, JSON.stringify(starter, null, 2));
    return starter;
  }
}
async function writeDB(db){ await fs.writeFile(DB_FILE, JSON.stringify(db, null, 2)); }

// Auth (simulado)
app.post('/api/auth/register', async (req, res) => {
  const { ra, dob, name, password } = req.body;
  if ((!ra || ra === '') && (!dob || dob === '')) {
    return res.status(400).json({ error: 'Informe RA ou data de nascimento.' });
  }
  if (!name || name.trim() === '') {
    return res.status(400).json({ error: 'Nome é obrigatório.' });
  }
  const db = await readDB();
  // Verifica se usuário já existe
  const existing = db.users.find(u => (ra && u.ra === ra) || (dob && u.dob === dob));
  if (existing) {
    return res.status(409).json({ error: 'Usuário já cadastrado com essas credenciais.' });
  }
  // Cria novo usuário
  const newUser = {
    id: 'u_' + Date.now() + '_' + Math.random().toString(36).slice(2,7),
    ra: ra || null,
    dob: dob || null,
    name: name.trim(),
    password: password || '', // opcional, simulado
    createdAt: new Date().toISOString()
  };
  db.users.push(newUser);
  await writeDB(db);
  // Token simulado
  const token = 'kk_' + Math.random().toString(36).slice(2);
  return res.json({ user: newUser, token });
});

app.post('/api/auth/login', async (req, res) => {
  const { ra, dob, password } = req.body;
  if ((!ra || ra === '') && (!dob || dob === '')) {
    return res.status(400).json({ error: 'Informe RA ou data de nascimento.' });
  }
  const db = await readDB();
  // Busca usuário por RA ou dob; se não existir, erro
  let user = db.users.find(u => (ra && u.ra === ra) || (dob && u.dob === dob));
  if (!user) {
    return res.status(401).json({ error: 'Usuário não encontrado. Verifique RA ou data de nascimento.' });
  }
  // Token simulado
  const token = 'kk_' + Math.random().toString(36).slice(2);
  return res.json({ user, token });
});

// Logout endpoint
app.post('/api/auth/logout', async (req, res) => {
  // Since token is simulated, just return ok
  res.json({ message: 'Logout successful' });
});

// Diary endpoints
// GET /api/diary?userId=xxx
app.get('/api/diary', async (req, res) => {
  const db = await readDB();
  const userId = req.query.userId;
  let result = db.diary || [];
  if (userId) result = result.filter(e => e.userId === userId);
  res.json(result);
});
// POST /api/diary (precisa userId)
app.post('/api/diary', async (req, res) => {
  const db = await readDB();
  if (!req.body.userId) return res.status(400).json({ error: 'userId obrigatório' });
  const entry = Object.assign({ id: 'e_' + Date.now() }, req.body);
  db.diary.unshift(entry);
  await writeDB(db);
  res.json(entry);
});
app.put('/api/diary/:id', async (req, res) => {
  const db = await readDB();
  const idx = (db.diary || []).findIndex(d => d.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Não encontrado' });
  db.diary[idx] = Object.assign(db.diary[idx], req.body);
  await writeDB(db);
  res.json(db.diary[idx]);
});
app.delete('/api/diary/:id', async (req, res) => {
  const db = await readDB();
  db.diary = (db.diary || []).filter(d => d.id !== req.params.id);
  await writeDB(db);
  res.json({ ok: true });
});

// Clubs endpoints
// GET /api/clubs?userId=xxx
app.get('/api/clubs', async (req, res) => {
  const db = await readDB();
  const userId = req.query.userId;
  let result = db.clubs || [];
  if (!userId) {
    // Se não informar userId, não retorna nenhum clube
    return res.json([]);
  }
  result = result.filter(c => {
    // Só vê se for criador OU membro
    if (c.userId === userId) return true;
    if (Array.isArray(c.members) && c.members.some(m => m.id === userId)) return true;
    return false;
  });
  res.json(result);
});
// POST /api/clubs (pode receber userId)
app.post('/api/clubs', async (req, res) => {
  const db = await readDB();
  // Garante que o criador é salvo como userId
  const club = Object.assign({ id: 'c_' + Date.now() }, req.body);
  if (!club.userId) return res.status(400).json({ error: 'userId obrigatório para criar clube' });
  db.clubs.push(club);
  await writeDB(db);
  res.json(club);
});
// PUT /api/user/:id/nome
// POST /api/user/nome - body: {id, ra, dob, name}
app.all(['/api/user/:id/nome', '/api/user/:id/nome/'], async (req, res) => {
  const db = await readDB();
  const id = req.params.id || req.body.id;
  const ra = req.body.ra;
  const dob = req.body.dob;
  const name = req.body.name;
  let idx = db.users.findIndex(u => String(u.id) === String(id));
  if (idx === -1 && ra) idx = db.users.findIndex(u => String(u.ra) === String(ra));
  if (idx === -1 && dob) idx = db.users.findIndex(u => String(u.dob) === String(dob));
  if (idx === -1) return res.status(404).json({ error: 'Usuário não encontrado' });
  if (typeof name === 'string' && name.trim() !== '') {
    db.users[idx].name = name.trim();
    await writeDB(db);
    return res.json(db.users[idx]);
  } else {
    return res.status(400).json({ error: 'Nome inválido' });
  }
});

// GET /api/users/search?q=query - search users by name or RA
app.get('/api/users/search', async (req, res) => {
  const db = await readDB();
  const q = (req.query.q || '').trim().toLowerCase();
  if (!q) return res.json([]);
  const results = db.users.filter(u =>
    u.name.toLowerCase().includes(q) || (u.ra && u.ra.toLowerCase().includes(q))
  ).map(u => ({ id: u.id, name: u.name, ra: u.ra })); // return only necessary fields
  res.json(results);
});
app.put('/api/clubs/:id', async (req, res) => {
  const db = await readDB();
  const idx = (db.clubs || []).findIndex(c => c.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Não encontrado' });
  db.clubs[idx] = Object.assign(db.clubs[idx], req.body);
  await writeDB(db);
  res.json(db.clubs[idx]);
});
app.delete('/api/clubs/:id', async (req, res) => {
  const db = await readDB();
  db.clubs = (db.clubs || []).filter(c => c.id !== req.params.id);
  await writeDB(db);
  res.json({ ok: true });
});

// Backup endpoints
app.get('/api/backup', async (req, res) => {
  const db = await readDB();
  res.json({ meta: { exportedAt: new Date().toISOString() }, diary: db.diary, clubs: db.clubs, users: db.users });
});
app.post('/api/backup/import', async (req, res) => {
  const payload = req.body;
  if (!payload || typeof payload !== 'object') return res.status(400).json({ error: 'Payload inválido' });
  const db = await readDB();
  db.diary = payload.diary || db.diary;
  db.clubs = payload.clubs || db.clubs;
  db.users = payload.users || db.users;
  await writeDB(db);
  res.json({ ok: true });
});

// Serve static (opcional): se quiser servir frontend via servidor
app.use(express.static(path.join(__dirname)));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));