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
  try {
    const [rows] = await pool.query('SELECT id, email, display_name FROM users WHERE id = ?', [req.session.userId]);
    if (rows.length === 0) return res.status(401).json({ error: 'Not logged in' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/account', requireAuth, async (req, res) => {
  const currentPassword = typeof req.body.current_password === 'string' ? req.body.current_password : '';
  const newEmail = typeof req.body.new_email === 'string' ? req.body.new_email.trim() : '';
  const newPassword = typeof req.body.new_password === 'string' ? req.body.new_password : '';

  if (!currentPassword) {
    return res.status(400).json({ error: 'Current password is required.' });
  }
  if (!newEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }
  if (newPassword && newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }

  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [req.session.userId]);
    if (rows.length === 0) return res.status(404).json({ error: 'User not found.' });

    const user = rows[0];
    const match = await bcrypt.compare(currentPassword, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Current password is incorrect.' });

    if (newPassword) {
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await pool.query('UPDATE users SET email = ?, password_hash = ? WHERE id = ?', [
        newEmail,
        passwordHash,
        req.session.userId
      ]);
    } else {
      await pool.query('UPDATE users SET email = ? WHERE id = ?', [newEmail, req.session.userId]);
    }

    res.json({ ok: true, email: newEmail });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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
  const [rows] = await pool.query('SELECT * FROM skills ORDER BY category, display_order, id');
  res.json(rows);
});

const TIMELINE_CATEGORIES = new Set(['skill', 'certification', 'achievement', 'project', 'milestone']);

const parseBoolFlag = (val) => val === true || val === 'true' || val === '1' || val === 1;

const parseTagsInput = (tags) => {
  if (Array.isArray(tags)) return tags.map((t) => String(t).trim()).filter(Boolean);
  if (typeof tags === 'string') {
    const trimmed = tags.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map((t) => String(t).trim()).filter(Boolean);
    } catch {
      return trimmed.split(',').map((t) => t.trim()).filter(Boolean);
    }
  }
  return [];
};

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

const insertTimelinePost = async ({
  title,
  content,
  category = 'milestone',
  eventDate,
  tags = [],
  imageUrl = null,
  linkUrl = null
}) => {
  const safeCategory = TIMELINE_CATEGORIES.has(category) ? category : 'milestone';
  const safeDate = eventDate || todayIsoDate();
  await pool.query(
    'INSERT INTO timeline_posts (title, content, category, event_date, tags, image_url, link_url) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [title, content, safeCategory, safeDate, JSON.stringify(tags), imageUrl || null, linkUrl || null]
  );
};

app.post('/api/skills', requireAuth, async (req, res) => {
  const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const displayOrder = Number.isFinite(Number(req.body.display_order)) ? Number(req.body.display_order) : 0;

  if (!category || !name) {
    return res.status(400).json({ error: 'Category and skill name are required.' });
  }

  try {
    await pool.query(
      'INSERT INTO skills (category, name, display_order) VALUES (?, ?, ?)',
      [category, name, displayOrder]
    );

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title: `Learned ${name}`,
        content: `Added ${name} under ${category} to my technical stack.`,
        category: 'skill',
        eventDate: todayIsoDate(),
        tags: [category, name]
      });
    }

    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/skills/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM skills WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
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

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title: `Built ${title}`,
        content: description,
        category: 'project',
        eventDate: todayIsoDate(),
        tags: Array.isArray(parsedTags) ? parsedTags : [],
        imageUrl: image_url,
        linkUrl: demo_url || source_url || null
      });
    }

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
  
  // If a new file is uploaded, use it. Otherwise, keep the existing image URL (or null if cleared).
  const image_url = req.file ? `/uploads/${req.file.filename}` : (existing_image_url || null);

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

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title: `Updated ${title}`,
        content: description,
        category: 'project',
        eventDate: todayIsoDate(),
        tags: Array.isArray(parsedTags) ? parsedTags : [],
        imageUrl: image_url,
        linkUrl: demo_url || source_url || null
      });
    }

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
    active_theme,
    site_title,
    meta_description,
    owner_name,
    role_title,
    hero_headline,
    hero_subline,
    bio,
    university,
    degree,
    location,
    email,
    github_url,
    linkedin_url,
    cv_url
  } = req.body;

  const theme = active_theme === 'brutalist' ? 'brutalist' : 'terminal';

  try {
    await pool.query(
      `UPDATE settings SET
        active_theme = ?, site_title = ?, meta_description = ?,
        owner_name = ?, role_title = ?, hero_headline = ?, hero_subline = ?,
        bio = ?, university = ?, degree = ?, location = ?,
        email = ?, github_url = ?, linkedin_url = ?, cv_url = ?
       WHERE id = 1`,
      [
        theme,
        site_title || 'Portfolio',
        meta_description || null,
        owner_name || 'Lahiru Gajaweera',
        role_title || '',
        hero_headline || '',
        hero_subline || '',
        bio || null,
        university || null,
        degree || null,
        location || null,
        email || '',
        github_url || null,
        linkedin_url || null,
        cv_url || null
      ]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/settings/cv', requireAuth, upload.single('cv'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No CV file uploaded' });

  const cv_url = `/uploads/${req.file.filename}`;

  try {
    await pool.query('UPDATE settings SET cv_url = ? WHERE id = 1', [cv_url]);
    res.json({ ok: true, cv_url });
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

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title: `Earned ${title}`,
        content: `Completed certification from ${issuer}.`,
        category: 'certification',
        eventDate: date_earned || todayIsoDate(),
        tags: [issuer],
        linkUrl: credential_url || null
      });
    }

    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/certifications/:id', requireAuth, async (req, res) => {
  const { title, issuer, date_earned, credential_url } = req.body;
  try {
    await pool.query(
      'UPDATE certifications SET title = ?, issuer = ?, date_earned = ?, credential_url = ? WHERE id = ?',
      [title, issuer, date_earned || null, credential_url || null, req.params.id]
    );

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title: `Earned ${title}`,
        content: `Completed certification from ${issuer}.`,
        category: 'certification',
        eventDate: date_earned || todayIsoDate(),
        tags: [issuer],
        linkUrl: credential_url || null
      });
    }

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

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title,
        content: description || title,
        category: 'achievement',
        eventDate: date_earned || todayIsoDate(),
        tags: ['Achievement'],
        linkUrl: url || null
      });
    }

    res.json({ ok: true });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/api/achievements/:id', requireAuth, async (req, res) => {
  const { title, description, date_earned, url } = req.body;
  try {
    await pool.query(
      'UPDATE achievements SET title = ?, description = ?, date_earned = ?, url = ? WHERE id = ?',
      [title, description, date_earned || null, url || null, req.params.id]
    );

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title,
        content: description || title,
        category: 'achievement',
        eventDate: date_earned || todayIsoDate(),
        tags: ['Achievement'],
        linkUrl: url || null
      });
    }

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

app.delete('/api/settings/avatar', requireAuth, async (_req, res) => {
  try {
    await pool.query('UPDATE settings SET avatar_url = NULL WHERE id = 1');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/settings/theme', requireAuth, async (req, res) => {
  const theme = req.body.active_theme === 'brutalist' ? 'brutalist' : 'terminal';
  try {
    await pool.query('UPDATE settings SET active_theme = ? WHERE id = 1', [theme]);
    res.json({ ok: true, active_theme: theme });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- CONTACT MESSAGES ROUTES ---
app.post('/api/messages', async (req, res) => {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim() : '';
  const message = typeof req.body.message === 'string' ? req.body.message.trim() : '';

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required.' });
  }
  if (name.length > 100 || email.length > 255) {
    return res.status(400).json({ error: 'Name or email exceeds maximum length.' });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  try {
    await pool.query(
      'INSERT INTO messages (name, email, message) VALUES (?, ?, ?)',
      [name, email, message]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/messages', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM messages ORDER BY created_at DESC, id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.patch('/api/messages/:id/read', requireAuth, async (req, res) => {
  const isRead = req.body.is_read !== undefined ? Boolean(req.body.is_read) : true;
  try {
    await pool.query('UPDATE messages SET is_read = ? WHERE id = ?', [isRead, req.params.id]);
    res.json({ ok: true, is_read: isRead });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/messages/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM messages WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- TIMELINE / DEV LOG ROUTES ---
app.get('/api/timeline', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM timeline_posts ORDER BY event_date DESC, id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/timeline', requireAuth, upload.single('image'), async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  const category = typeof req.body.category === 'string' ? req.body.category.trim() : 'milestone';
  const eventDate = typeof req.body.event_date === 'string' && req.body.event_date ? req.body.event_date : todayIsoDate();
  const linkUrl = typeof req.body.link_url === 'string' && req.body.link_url.trim() ? req.body.link_url.trim() : null;
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
  const parsedTags = parseTagsInput(req.body.tags);

  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required.' });
  }

  try {
    await insertTimelinePost({
      title,
      content,
      category,
      eventDate,
      tags: parsedTags,
      imageUrl,
      linkUrl
    });
    res.status(201).json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/timeline/:id', requireAuth, upload.single('image'), async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  const category = TIMELINE_CATEGORIES.has(req.body.category) ? req.body.category : 'milestone';
  const eventDate = typeof req.body.event_date === 'string' && req.body.event_date ? req.body.event_date : todayIsoDate();
  const linkUrl = typeof req.body.link_url === 'string' && req.body.link_url.trim() ? req.body.link_url.trim() : null;
  const existingImageUrl = typeof req.body.existing_image_url === 'string' ? req.body.existing_image_url.trim() : '';
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : (existingImageUrl || null);
  const parsedTags = parseTagsInput(req.body.tags);

  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required.' });
  }

  try {
    await pool.query(
      'UPDATE timeline_posts SET title = ?, content = ?, category = ?, event_date = ?, tags = ?, image_url = ?, link_url = ? WHERE id = ?',
      [title, content, category, eventDate, JSON.stringify(parsedTags), imageUrl, linkUrl, req.params.id]
    );
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/timeline/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM timeline_posts WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- START SERVER ---
const port = Number(process.env.PORT || 8000);
app.listen(port, () => console.log(`API listening on :${port}`));