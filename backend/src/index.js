import express from 'express';
import cors from 'cors';
import session from 'express-session';
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import multer from 'multer';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

// Setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- MULTER CONFIGURATION FOR IMAGE UPLOADS ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Save to the public/uploads folder
    cb(null, path.join(__dirname, '../public/uploads'));
  },
  filename: (req, file, cb) => {
    // Generate a unique filename (timestamp + original extension)
    cb(null, Date.now() + path.extname(file.originalname));
  }
});
const upload = multer({ storage });

const app = express();

app.use(cors({ 
  origin: 'http://localhost:5173', 
  credentials: true 
}));
app.use(express.json());

// Serve uploaded images statically so the frontend can access them
app.use('/uploads', express.static(path.join(__dirname, '../public/uploads')));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: { 
    secure: false,
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 1 day
  }
}));

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  waitForConnections: true,
  connectionLimit: 10,
  allowPublicKeyRetrieval: true, 
});

// Middleware to protect admin routes
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
};

// --- AUTH ROUTES ---

app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' });
    
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });

    req.session.userId = user.id;
    res.json({ ok: true, user: { id: user.id, email: user.email, name: user.display_name } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/logout', (req, res) => {
  req.session.destroy();
  res.json({ ok: true });
});

app.get('/api/me', async (req, res) => {
  if (!req.session.userId) return res.status(401).json({ error: 'Not logged in' });
  res.json({ id: req.session.userId });
});

// --- PUBLIC DATA ROUTES ---

app.get('/api/health', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({ ok: true, db: rows[0].ok === 1 });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get('/api/settings', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM settings WHERE id = 1');
  res.json(rows[0]);
});

app.get('/api/skills', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM skills ORDER BY category, display_order');
  res.json(rows);
});

app.get('/api/projects', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM projects ORDER BY created_at DESC, display_order ASC, id DESC');
  res.json(rows);
});

// --- ADMIN PROJECT ROUTES ---

// Create a project (with image upload)
app.post('/api/projects', requireAuth, upload.single('image'), async (req, res) => {
  const { title, description, tags, demo_url, source_url, featured } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const isFeatured = featured === true || featured === 'true' || featured === '1' || featured === 1;
  
  // If a file was uploaded, save its path. Otherwise, keep it null.
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;

  try {
    if (isFeatured) {
      const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE');
      if (countRows[0].cnt >= 3) {
        return res.status(400).json({ error: 'You can only select up to 3 favourite projects.' });
      }
    }

    // When sending FormData, the tags array comes in as a string, so we parse it
    const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    
    await pool.query(
      'INSERT INTO projects (title, slug, description, tags, demo_url, source_url, image_url, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [title, slug, description, JSON.stringify(parsedTags), demo_url, source_url, image_url, isFeatured]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update a project (with image upload)
app.put('/api/projects/:id', requireAuth, upload.single('image'), async (req, res) => {
  const { title, description, tags, demo_url, source_url, existing_image_url, featured } = req.body;
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const isFeatured = featured === true || featured === 'true' || featured === '1' || featured === 1;
  
  // If a new file is uploaded, use it. Otherwise, keep the existing image URL.
  const image_url = req.file ? `/uploads/${req.file.filename}` : existing_image_url;

  try {
    if (isFeatured) {
      const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE AND id != ?', [req.params.id]);
      if (countRows[0].cnt >= 3) {
        return res.status(400).json({ error: 'You can only select up to 3 favourite projects.' });
      }
    }

    const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    await pool.query(
      'UPDATE projects SET title=?, slug=?, description=?, tags=?, demo_url=?, source_url=?, image_url=?, featured=? WHERE id=?',
      [title, slug, description, JSON.stringify(parsedTags), demo_url, source_url, image_url, isFeatured, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Toggle favourite (featured) status (max 3)
app.patch('/api/projects/:id/featured', requireAuth, async (req, res) => {
  const isFeatured = Boolean(req.body.featured);
  try {
    if (isFeatured) {
      const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE AND id != ?', [req.params.id]);
      if (countRows[0].cnt >= 3) {
        return res.status(400).json({ error: 'You can only select up to 3 favourite projects.' });
      }
    }
    await pool.query('UPDATE projects SET featured = ? WHERE id = ?', [isFeatured, req.params.id]);
    res.json({ ok: true, featured: isFeatured });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Delete a project
app.delete('/api/projects/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN SETTINGS ROUTES ---

app.put('/api/settings', requireAuth, async (req, res) => {
  const { 
    active_theme, owner_name, role_title, 
    hero_headline, hero_subline, cv_url 
  } = req.body;
  
  try {
    await pool.query(
      `UPDATE settings SET 
        active_theme = ?, owner_name = ?, role_title = ?, 
        hero_headline = ?, hero_subline = ?, cv_url = ? 
       WHERE id = 1`,
      [active_theme, owner_name, role_title, hero_headline, hero_subline, cv_url]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- ADMIN CERTIFICATIONS ROUTES ---
app.get('/api/certifications', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM certifications ORDER BY date_earned DESC');
  res.json(rows);
});

app.post('/api/certifications', requireAuth, async (req, res) => {
  const { title, issuer, date_earned, credential_url } = req.body;
  try {
    await pool.query(
      'INSERT INTO certifications (title, issuer, date_earned, credential_url) VALUES (?, ?, ?, ?)',
      [title, issuer, date_earned || null, credential_url]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/certifications/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM certifications WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- ADMIN ACHIEVEMENTS ROUTES ---
app.get('/api/achievements', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM achievements ORDER BY date_earned DESC');
  res.json(rows);
});

app.post('/api/achievements', requireAuth, async (req, res) => {
  const { title, description, date_earned, url } = req.body;
  try {
    await pool.query(
      'INSERT INTO achievements (title, description, date_earned, url) VALUES (?, ?, ?, ?)',
      [title, description, date_earned || null, url]
    );
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/api/achievements/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM achievements WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// --- UPLOAD AVATAR ROUTE ---
app.post('/api/settings/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  const avatar_url = `/uploads/${req.file.filename}`;
  
  try {
    await pool.query('UPDATE settings SET avatar_url = ? WHERE id = 1', [avatar_url]);
    res.json({ ok: true, avatar_url });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- START SERVER ---
const port = Number(process.env.PORT || 8000);
app.listen(port, () => console.log(`API listening on :${port}`));