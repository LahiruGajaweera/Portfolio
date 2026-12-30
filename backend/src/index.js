import express from 'express';
import cors from 'cors';
import session from 'express-session';
import bcrypt from 'bcrypt';
import mysql from 'mysql2/promise';
import multer from 'multer';
import { rateLimit } from 'express-rate-limit';
import path from 'path';
import { randomUUID } from 'crypto';
import { unlink } from 'fs/promises';
import { fileURLToPath } from 'url';
import 'dotenv/config';

// Setup __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOADS_DIR = path.join(__dirname, '../public/uploads');

// --- MULTER CONFIGURATION FOR IMAGE UPLOADS ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // Save to the public/uploads folder
    cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    // Unique filename; the extension comes from the validated type, not from the client's filename
    cb(null, `${Date.now()}-${randomUUID().slice(0, 8)}${UPLOAD_EXTENSIONS[file.mimetype]}`);
  }
});

const UPLOAD_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'application/pdf': '.pdf'
};
const MAX_UPLOAD_MB = 5;
const MAX_SCREENSHOTS = 6;

const upload = multer({
  storage,
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1 + MAX_SCREENSHOTS },
  fileFilter: (req, file, cb) => {
    const isPdf = file.mimetype === 'application/pdf';
    const allowed = file.fieldname === 'cv' ? isPdf : !isPdf && file.mimetype in UPLOAD_EXTENSIONS;
    if (allowed) return cb(null, true);

    const err = new Error(
      file.fieldname === 'cv' ? 'CV must be a PDF file.' : 'Image must be a JPG, PNG, WebP or GIF file.'
    );
    err.status = 400;
    cb(err);
  }
});

const uploadProjectImages = upload.fields([
  { name: 'image', maxCount: 1 },
  { name: 'screenshots', maxCount: MAX_SCREENSHOTS }
]);

const app = express();

// Behind a reverse proxy, set TRUST_PROXY to the number of proxies so rate limits see the real client IP
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

app.use(cors({ 
  origin: 'http://localhost:5173', 
  credentials: true 
}));
app.use(express.json());
app.use((req, _res, next) => {
  req.body ??= {}; // Express 5 leaves body undefined when none is sent
  next();
});
// Remove uploaded files when the request they came with was not saved
app.use((req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode < 400) return;
    const files = [req.file, ...Object.values(req.files ?? {}).flat()].filter(Boolean);
    files.forEach((file) => removeUnusedUpload(`/uploads/${file.filename}`));
  });
  next();
});

// Serve uploaded images statically so the frontend can access them
app.use('/uploads', express.static(UPLOADS_DIR));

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
  dateStrings: ['DATE'] // keep DATE columns as YYYY-MM-DD; as Date objects they shift a day outside UTC
});

// Logs the real error and sends the client a message without database details
const sendServerError = (res, err) => {
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'An item with the same name already exists.' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
};

// Deletes a replaced or removed upload, unless another item still shows it
// (a timeline post shares its image with the project it came from)
const removeUnusedUpload = async (url) => {
  const name = /^\/uploads\/([\w-]+\.\w+)$/.exec(url || '')?.[1];
  if (!name) return;
  try {
    const [rows] = await pool.query(
      `SELECT 1 FROM projects WHERE image_url = ? OR JSON_CONTAINS(screenshots, JSON_QUOTE(?))
       UNION ALL SELECT 1 FROM timeline_posts WHERE image_url = ?
       UNION ALL SELECT 1 FROM certifications WHERE image_url = ?
       UNION ALL SELECT 1 FROM settings WHERE avatar_url = ? OR cv_url = ?
       LIMIT 1`,
      [url, url, url, url, url, url]
    );
    if (rows.length === 0) await unlink(path.join(UPLOADS_DIR, name));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not remove unused upload:', err.message);
  }
};

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' }
});

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  skipFailedRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many messages sent. Please try again later.' }
});

// Middleware to protect admin routes
const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
  next();
};

// --- AUTH ROUTES ---

app.post('/api/login', loginLimiter, async (req, res) => {
  const { email, password } = req.body;
  if (typeof email !== 'string' || typeof password !== 'string') {
    return res.status(400).json({ error: 'Email and password are required.' });
  }
  try {
    const [rows] = await pool.query('SELECT * FROM users WHERE email = ?', [email]);
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid email or password' });
    
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password_hash);
    if (!match) return res.status(401).json({ error: 'Invalid email or password' });

    req.session.userId = user.id;
    res.json({ ok: true, user: { id: user.id, email: user.email, name: user.display_name } });
  } catch (err) {
    sendServerError(res, err);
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
    sendServerError(res, err);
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
    if (!match) return res.status(403).json({ error: 'Current password is incorrect.' });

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
    sendServerError(res, err);
  }
});

// --- PUBLIC DATA ROUTES ---

app.get('/api/health', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 AS ok');
    res.json({ ok: true, db: rows[0].ok === 1 });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, error: 'Database unavailable' });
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

// Project dates are stored in created_at; noon keeps the same calendar day in nearby time zones
const parseProjectDate = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value)) ? `${value} 12:00:00` : null;

const todayIsoDate = () => new Date().toISOString().slice(0, 10);

// Returns false when onlyOnce is set and the same title is already posted in that category
const insertTimelinePost = async ({
  title,
  content,
  category = 'milestone',
  eventDate,
  tags = [],
  imageUrl = null,
  linkUrl = null,
  onlyOnce = false
}) => {
  const safeCategory = TIMELINE_CATEGORIES.has(category) ? category : 'milestone';
  const safeDate = eventDate || todayIsoDate();
  const values = [title, content, safeCategory, safeDate, JSON.stringify(tags), imageUrl || null, linkUrl || null];
  const insert = 'INSERT INTO timeline_posts (title, content, category, event_date, tags, image_url, link_url)';

  if (!onlyOnce) {
    await pool.query(`${insert} VALUES (?, ?, ?, ?, ?, ?, ?)`, values);
    return true;
  }
  const [result] = await pool.query(
    `${insert} SELECT ?, ?, ?, ?, ?, ?, ? FROM DUAL
     WHERE NOT EXISTS (SELECT 1 FROM timeline_posts WHERE title = ? AND category = ?)`,
    [...values, title, safeCategory]
  );
  return result.affectedRows > 0;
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
        onlyOnce: true,
        title: `Learned ${name}`,
        content: `Added ${name} under ${category} to my technical stack.`,
        category: 'skill',
        eventDate: todayIsoDate(),
        tags: [category, name]
      });
    }

    res.status(201).json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.put('/api/skills/:id', requireAuth, async (req, res) => {
  const category = typeof req.body.category === 'string' ? req.body.category.trim() : '';
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const displayOrder = Number.isFinite(Number(req.body.display_order)) ? Number(req.body.display_order) : 0;

  if (!category || !name) {
    return res.status(400).json({ error: 'Category and skill name are required.' });
  }

  try {
    const [result] = await pool.query(
      'UPDATE skills SET category = ?, name = ?, display_order = ? WHERE id = ?',
      [category, name, displayOrder, req.params.id]
    );
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Skill not found.' });
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.delete('/api/skills/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM skills WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.get('/api/projects', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM projects ORDER BY created_at DESC, display_order ASC, id DESC');
  res.json(rows);
});

// --- ADMIN PROJECT ROUTES ---

// Keeps letters of any language, so a Sinhala title gives a readable link
const slugify = (title) =>
  String(title)
    .normalize('NFC')
    .toLowerCase()
    .replace(/[\u200c\u200d]/g, '') // joiners used inside Sinhala letters
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')
    .slice(0, 140)
    .replace(/^-+|-+$/g, '') || 'project';

const createUniqueSlug = async (title) => {
  const base = slugify(title);
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const [rows] = await pool.query('SELECT 1 FROM projects WHERE slug = ?', [slug]);
    if (rows.length === 0) return slug;
  }
};

// Optional case-study fields shown on the project details page
const readCaseStudy = (body) =>
  ['my_role', 'problem', 'challenges', 'result'].map((key) =>
    typeof body[key] === 'string' && body[key].trim() ? body[key].trim() : null
  );

const uploadedUrls = (files = []) => files.map((file) => `/uploads/${file.filename}`);

// Create a project (with image upload)
app.post('/api/projects', requireAuth, uploadProjectImages, async (req, res) => {
  const { title, description, tags, demo_url, source_url, featured } = req.body;
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Title is required.' });
  const isFeatured = featured === true || featured === 'true' || featured === '1' || featured === 1;
  const projectDate = parseProjectDate(req.body.project_date);
  
  // If a file was uploaded, save its path. Otherwise, keep it null.
  const image_url = uploadedUrls(req.files?.image)[0] || null;
  const screenshots = uploadedUrls(req.files?.screenshots);

  try {
    if (isFeatured) {
      const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE');
      if (countRows[0].cnt >= 3) {
        return res.status(400).json({ error: 'You can only select up to 3 favourite projects.' });
      }
    }

    // When sending FormData, the tags array comes in as a string, so we parse it
    const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    const slug = await createUniqueSlug(title);

    await pool.query(
      'INSERT INTO projects (title, slug, description, tags, demo_url, source_url, image_url, featured, my_role, problem, challenges, result, screenshots, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))',
      [title, slug, description, JSON.stringify(parsedTags), demo_url, source_url, image_url, isFeatured, ...readCaseStudy(req.body), JSON.stringify(screenshots), projectDate]
    );

    let timelinePosted = false;
    if (parseBoolFlag(req.body.post_to_timeline)) {
      timelinePosted = await insertTimelinePost({
        onlyOnce: true,
        title: `Built ${title}`,
        content: description,
        category: 'project',
        eventDate: projectDate ? req.body.project_date : todayIsoDate(),
        tags: Array.isArray(parsedTags) ? parsedTags : [],
        imageUrl: image_url,
        linkUrl: demo_url || source_url || null
      });
    }

    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) {
    sendServerError(res, err);
  }
});

// Update a project (with image upload)
app.put('/api/projects/:id', requireAuth, uploadProjectImages, async (req, res) => {
  const { title, description, tags, demo_url, source_url, existing_image_url, featured } = req.body;
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Title is required.' });
  const isFeatured = featured === true || featured === 'true' || featured === '1' || featured === 1;
  const projectDate = parseProjectDate(req.body.project_date);
  
  // If a new file is uploaded, use it. Otherwise, keep the existing image URL (or null if cleared).
  const image_url = uploadedUrls(req.files?.image)[0] || existing_image_url || null;

  try {
    const [existing] = await pool.query('SELECT slug, image_url, screenshots FROM projects WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Project not found.' });

    // The form sends back the screenshots to keep; only ones this project already has are accepted
    const oldScreenshots = existing[0].screenshots || [];
    const keep = req.body.existing_screenshots === undefined ? oldScreenshots : parseTagsInput(req.body.existing_screenshots);
    const screenshots = [
      ...oldScreenshots.filter((url) => keep.includes(url)),
      ...uploadedUrls(req.files?.screenshots)
    ];
    if (screenshots.length > MAX_SCREENSHOTS) {
      return res.status(400).json({ error: `A project can have up to ${MAX_SCREENSHOTS} screenshots.` });
    }

    if (isFeatured) {
      const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE AND id != ?', [req.params.id]);
      if (countRows[0].cnt >= 3) {
        return res.status(400).json({ error: 'You can only select up to 3 favourite projects.' });
      }
    }

    const parsedTags = typeof tags === 'string' ? JSON.parse(tags) : tags;
    // The link stays the same when the title changes, so shared links keep working
    const slug = existing[0].slug || (await createUniqueSlug(title));
    await pool.query(
      'UPDATE projects SET title=?, slug=?, description=?, tags=?, demo_url=?, source_url=?, image_url=?, featured=?, my_role=?, problem=?, challenges=?, result=?, screenshots=?, created_at=COALESCE(?, created_at) WHERE id=?',
      [title, slug, description, JSON.stringify(parsedTags), demo_url, source_url, image_url, isFeatured, ...readCaseStudy(req.body), JSON.stringify(screenshots), projectDate, req.params.id]
    );
    if (existing[0].image_url !== image_url) await removeUnusedUpload(existing[0].image_url);
    for (const url of oldScreenshots) {
      if (!screenshots.includes(url)) await removeUnusedUpload(url);
    }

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
    sendServerError(res, err);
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
    sendServerError(res, err);
  }
});

// Delete a project
app.delete('/api/projects/:id', requireAuth, async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT image_url, screenshots FROM projects WHERE id = ?', [req.params.id]);
    await pool.query('DELETE FROM projects WHERE id = ?', [req.params.id]);
    for (const url of [existing[0]?.image_url, ...(existing[0]?.screenshots || [])]) await removeUnusedUpload(url);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

// --- ADMIN SETTINGS ROUTES ---

app.put('/api/settings', requireAuth, async (req, res) => {
  const {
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

  try {
    const [existing] = await pool.query('SELECT cv_url FROM settings WHERE id = 1');
    await pool.query(
      `UPDATE settings SET
        site_title = ?, meta_description = ?,
        owner_name = ?, role_title = ?, hero_headline = ?, hero_subline = ?,
        bio = ?, university = ?, degree = ?, location = ?,
        email = ?, github_url = ?, linkedin_url = ?, cv_url = ?
       WHERE id = 1`,
      [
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
    if (existing[0]?.cv_url !== cv_url) await removeUnusedUpload(existing[0]?.cv_url);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.post('/api/settings/cv', requireAuth, upload.single('cv'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No CV file uploaded' });

  const cv_url = `/uploads/${req.file.filename}`;

  try {
    const [existing] = await pool.query('SELECT cv_url FROM settings WHERE id = 1');
    await pool.query('UPDATE settings SET cv_url = ? WHERE id = 1', [cv_url]);
    if (existing[0]?.cv_url !== cv_url) await removeUnusedUpload(existing[0]?.cv_url);
    res.json({ ok: true, cv_url });
  } catch (err) {
    sendServerError(res, err);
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

    let timelinePosted = false;
    if (parseBoolFlag(req.body.post_to_timeline)) {
      timelinePosted = await insertTimelinePost({
        onlyOnce: true,
        title: `Earned ${title}`,
        content: `Completed certification from ${issuer}.`,
        category: 'certification',
        eventDate: date_earned || todayIsoDate(),
        tags: [issuer],
        linkUrl: credential_url || null
      });
    }

    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.put('/api/certifications/:id', requireAuth, async (req, res) => {
  const { title, issuer, date_earned, credential_url } = req.body;
  try {
    await pool.query(
      'UPDATE certifications SET title = ?, issuer = ?, date_earned = ?, credential_url = ? WHERE id = ?',
      [title, issuer, date_earned || null, credential_url || null, req.params.id]
    );

    let timelinePosted = false;
    if (parseBoolFlag(req.body.post_to_timeline)) {
      timelinePosted = await insertTimelinePost({
        onlyOnce: true,
        title: `Earned ${title}`,
        content: `Completed certification from ${issuer}.`,
        category: 'certification',
        eventDate: date_earned || todayIsoDate(),
        tags: [issuer],
        linkUrl: credential_url || null
      });
    }

    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.delete('/api/certifications/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM certifications WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { sendServerError(res, err); }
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

    let timelinePosted = false;
    if (parseBoolFlag(req.body.post_to_timeline)) {
      timelinePosted = await insertTimelinePost({
        onlyOnce: true,
        title,
        content: description || title,
        category: 'achievement',
        eventDate: date_earned || todayIsoDate(),
        tags: ['Achievement'],
        linkUrl: url || null
      });
    }

    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.put('/api/achievements/:id', requireAuth, async (req, res) => {
  const { title, description, date_earned, url } = req.body;
  try {
    await pool.query(
      'UPDATE achievements SET title = ?, description = ?, date_earned = ?, url = ? WHERE id = ?',
      [title, description, date_earned || null, url || null, req.params.id]
    );

    let timelinePosted = false;
    if (parseBoolFlag(req.body.post_to_timeline)) {
      timelinePosted = await insertTimelinePost({
        onlyOnce: true,
        title,
        content: description || title,
        category: 'achievement',
        eventDate: date_earned || todayIsoDate(),
        tags: ['Achievement'],
        linkUrl: url || null
      });
    }

    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.delete('/api/achievements/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM achievements WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) { sendServerError(res, err); }
});

// --- UPLOAD AVATAR ROUTE ---
app.post('/api/settings/avatar', requireAuth, upload.single('avatar'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  const avatar_url = `/uploads/${req.file.filename}`;
  
  try {
    const [existing] = await pool.query('SELECT avatar_url FROM settings WHERE id = 1');
    await pool.query('UPDATE settings SET avatar_url = ? WHERE id = 1', [avatar_url]);
    if (existing[0]?.avatar_url !== avatar_url) await removeUnusedUpload(existing[0]?.avatar_url);
    res.json({ ok: true, avatar_url });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.delete('/api/settings/avatar', requireAuth, async (_req, res) => {
  try {
    const [existing] = await pool.query('SELECT avatar_url FROM settings WHERE id = 1');
    await pool.query('UPDATE settings SET avatar_url = NULL WHERE id = 1');
    await removeUnusedUpload(existing[0]?.avatar_url);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

// --- CONTACT MESSAGES ROUTES ---
app.post('/api/messages', contactLimiter, async (req, res) => {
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
    sendServerError(res, err);
  }
});

app.get('/api/messages', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM messages ORDER BY created_at DESC, id DESC');
    res.json(rows);
  } catch (err) {
    sendServerError(res, err);
  }
});

app.patch('/api/messages/:id/read', requireAuth, async (req, res) => {
  const isRead = req.body.is_read !== undefined ? Boolean(req.body.is_read) : true;
  try {
    await pool.query('UPDATE messages SET is_read = ? WHERE id = ?', [isRead, req.params.id]);
    res.json({ ok: true, is_read: isRead });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.delete('/api/messages/:id', requireAuth, async (req, res) => {
  try {
    await pool.query('DELETE FROM messages WHERE id = ?', [req.params.id]);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

// --- TIMELINE / DEV LOG ROUTES ---
app.get('/api/timeline', async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM timeline_posts ORDER BY event_date DESC, id DESC');
    res.json(rows);
  } catch (err) {
    sendServerError(res, err);
  }
});

app.post('/api/timeline', requireAuth, upload.single('image'), async (req, res) => {
  const title = typeof req.body.title === 'string' ? req.body.title.trim() : '';
  const content = typeof req.body.content === 'string' ? req.body.content.trim() : '';
  const category = typeof req.body.category === 'string' ? req.body.category.trim() : 'milestone';
  const eventDate = typeof req.body.event_date === 'string' && req.body.event_date ? req.body.event_date : todayIsoDate();
  const linkUrl = typeof req.body.link_url === 'string' && req.body.link_url.trim() ? req.body.link_url.trim() : null;
  const existingImageUrl = typeof req.body.existing_image_url === 'string' ? req.body.existing_image_url.trim() : '';
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : (existingImageUrl || null);
  const parsedTags = parseTagsInput(req.body.tags);

  if (!title || !content) {
    return res.status(400).json({ error: 'Title and content are required.' });
  }

  try {
    const posted = await insertTimelinePost({
      title,
      content,
      category,
      eventDate,
      tags: parsedTags,
      imageUrl,
      linkUrl,
      onlyOnce: parseBoolFlag(req.body.only_once)
    });
    if (!posted) return res.status(409).json({ error: `"${title}" is already on the Timeline.` });
    res.status(201).json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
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
    const [existing] = await pool.query('SELECT image_url FROM timeline_posts WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Post not found.' });

    await pool.query(
      'UPDATE timeline_posts SET title = ?, content = ?, category = ?, event_date = ?, tags = ?, image_url = ?, link_url = ? WHERE id = ?',
      [title, content, category, eventDate, JSON.stringify(parsedTags), imageUrl, linkUrl, req.params.id]
    );
    if (existing[0].image_url !== imageUrl) await removeUnusedUpload(existing[0].image_url);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.delete('/api/timeline/:id', requireAuth, async (req, res) => {
  try {
    const [existing] = await pool.query('SELECT image_url FROM timeline_posts WHERE id = ?', [req.params.id]);
    await pool.query('DELETE FROM timeline_posts WHERE id = ?', [req.params.id]);
    await removeUnusedUpload(existing[0]?.image_url);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

// --- ERROR HANDLER ---
// Express 5 forwards rejected async handlers here, so a failed query no longer stops the server
app.use((err, _req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: `File is too large. Maximum size is ${MAX_UPLOAD_MB} MB.` });
  }
  if (err instanceof multer.MulterError) {
    const tooMany = err.code === 'LIMIT_UNEXPECTED_FILE' && err.field === 'screenshots';
    return res.status(400).json({
      error: tooMany ? `A project can have up to ${MAX_SCREENSHOTS} screenshots.` : 'Invalid file upload.'
    });
  }
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.message });
  sendServerError(res, err);
});

// --- DATABASE UPDATES ---
// Adds columns that databases created from an older schema.sql do not have yet
const PROJECT_COLUMNS = {
  my_role: 'VARCHAR(255) NULL',
  problem: 'TEXT NULL',
  challenges: 'TEXT NULL',
  result: 'TEXT NULL',
  screenshots: 'JSON NULL'
};

const updateDatabase = async () => {
  const [rows] = await pool.query('SHOW COLUMNS FROM projects');
  const present = new Set(rows.map((row) => row.Field));
  const missing = Object.keys(PROJECT_COLUMNS).filter((name) => !present.has(name));
  if (missing.length === 0) return;
  await pool.query(`ALTER TABLE projects ${missing.map((name) => `ADD COLUMN ${name} ${PROJECT_COLUMNS[name]}`).join(', ')}`);
  console.log(`Added project columns: ${missing.join(', ')}`);
};

// --- FIRST ADMIN ACCOUNT ---
// Created from ADMIN_EMAIL and ADMIN_PASSWORD only when the users table is empty
const createFirstAdmin = async () => {
  const [rows] = await pool.query('SELECT COUNT(*) AS cnt FROM users');
  if (rows[0].cnt > 0) return;

  const email = process.env.ADMIN_EMAIL?.trim();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    console.warn('No admin account. Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env, then restart.');
    return;
  }
  await pool.query('INSERT INTO users (email, password_hash) VALUES (?, ?)', [email, await bcrypt.hash(password, 10)]);
  console.log('Admin account created.');
};

// --- START SERVER ---
// Keeps trying, so the server can be started before MySQL
const prepareDatabase = async () => {
  try {
    await updateDatabase();
    await createFirstAdmin();
  } catch (err) {
    console.error('Database is not ready, trying again in 10 seconds:', err.message);
    setTimeout(prepareDatabase, 10_000).unref();
  }
};

const port = Number(process.env.PORT || 8000);
app.listen(port, (err) => {
  if (err) throw err;
  console.log(`API listening on :${port}`);
  prepareDatabase();
});