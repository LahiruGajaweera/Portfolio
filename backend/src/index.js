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
       UNION ALL SELECT 1 FROM experiences WHERE image_url = ?
       UNION ALL SELECT 1 FROM educations WHERE image_url = ?
       UNION ALL SELECT 1 FROM settings WHERE avatar_url = ? OR cv_url = ?
       UNION ALL SELECT 1 FROM recycle_bin
         WHERE data->>'$.image_url' = ? OR JSON_CONTAINS(data->'$.screenshots', JSON_QUOTE(?))
       LIMIT 1`,
      Array(10).fill(url)
    );
    if (rows.length === 0) await unlink(path.join(UPLOADS_DIR, name));
  } catch (err) {
    if (err.code !== 'ENOENT') console.error('Could not remove unused upload:', err.message);
  }
};

// Runs the queries of `work` together: if one fails, none of them is kept
const inTransaction = async (work) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const result = await work(connection);
    await connection.commit();
    return result;
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

// The tables whose items go to the recycle bin
const BIN_TABLES = {
  project: 'projects',
  skill: 'skills',
  certification: 'certifications',
  achievement: 'achievements',
  experience: 'experiences',
  education: 'educations',
  timeline_post: 'timeline_posts',
  message: 'messages'
};

// Handles a delete by moving the item to the recycle bin. Its images stay until it leaves the bin.
const moveToBin = (type) => async (req, res) => {
  try {
    await inTransaction(async (connection) => {
      const [rows] = await connection.query('SELECT * FROM ?? WHERE id = ? FOR UPDATE', [BIN_TABLES[type], req.params.id]);
      if (rows.length === 0) return; // already deleted
      const [item] = rows;
      await connection.query('INSERT INTO recycle_bin (item_type, title, data) VALUES (?, ?, ?)', [
        type,
        item.title ?? item.name ?? item.company ?? item.school,
        JSON.stringify(item)
      ]);
      await connection.query('DELETE FROM ?? WHERE id = ?', [BIN_TABLES[type], item.id]);
    });
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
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

const statsLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests.' }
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

// Trimmed text, or null when there is none
const cleanText = (value) => (typeof value === 'string' && value.trim() ? value.trim() : null);

// The image of an edited item: a new upload, the current one, or none if the form removed it
const chooseImage = (req, currentUrl) => {
  if (req.file) return `/uploads/${req.file.filename}`;
  return req.body.remove_image === 'true' ? null : currentUrl;
};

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
  const insertOnce = () =>
    pool.query(
      `${insert} SELECT ?, ?, ?, ?, ?, ?, ? FROM DUAL
       WHERE NOT EXISTS (SELECT 1 FROM timeline_posts WHERE title = ? AND category = ?)`,
      [...values, title, safeCategory]
    );
  // After a double click MySQL may stop one of the two inserts; the second try then finds the finished post
  const [result] = await insertOnce().catch((err) => {
    if (err.code === 'ER_LOCK_DEADLOCK') return insertOnce();
    throw err;
  });
  return result.affectedRows > 0;
};

// --- SKILL ROUTES ---
// A skill comes from the projects, experience, education and certifications that use it.
// The skills table only keeps its category and order.

const MAX_SKILL_LENGTH = 100;

// Compares names loosely, so "Node.js" and "NodeJS" are one skill, but C, C++ and C# are not
const skillKey = (name) =>
  name.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]/gu, '') || name.toLowerCase();

// The skills of a form, each one once
const readSkills = (input) => {
  const names = parseTagsInput(input).map((name) => name.slice(0, MAX_SKILL_LENGTH).trim());
  return names.filter((name, i) => names.findIndex((other) => skillKey(other) === skillKey(name)) === i);
};

// Every skill that is used on the site: key -> { name, used_in: { project: 2, experience: 1 } }
const getUsedSkills = async () => {
  const [[projects], [experiences], [educations], [certifications]] = await Promise.all([
    pool.query('SELECT technologies AS skills FROM projects ORDER BY id'),
    pool.query('SELECT positions FROM experiences ORDER BY id'),
    pool.query('SELECT skills FROM educations ORDER BY id'),
    pool.query('SELECT skills FROM certifications ORDER BY id')
  ]);
  const used = new Map();
  const add = (type, items) => {
    for (const names of items) {
      // readSkills makes a skill count once for each item
      for (const name of readSkills(names)) {
        const key = skillKey(name);
        if (!used.has(key)) used.set(key, { name, used_in: {} });
        const { used_in } = used.get(key);
        used_in[type] = (used_in[type] || 0) + 1;
      }
    }
  };
  add('project', projects.map((row) => row.skills));
  add('experience', experiences.map((row) => row.positions.flatMap((position) => position.skills || [])));
  add('education', educations.map((row) => row.skills));
  add('certification', certifications.map((row) => row.skills));
  return used;
};

const readSkillCategories = (input) => {
  let categories = {};
  try {
    categories = JSON.parse(input);
  } catch {
    // none were sent
  }
  return new Map(
    Object.entries(categories || {}).flatMap(([name, category]) => {
      const text = cleanText(category);
      return text ? [[skillKey(name), text.slice(0, 100)]] : [];
    })
  );
};

const addMissingSkills = async (categories) => {
  const [rows] = await pool.query('SELECT name FROM skills');
  const known = new Set(rows.map((row) => skillKey(row.name)));
  const missing = [...(await getUsedSkills())].filter(([key]) => !known.has(key));
  if (missing.length === 0) return;
  await pool.query('INSERT INTO skills (category, name) VALUES ?', [
    missing.map(([key, { name }]) => [categories.get(key) || 'Other', name])
  ]);
};

// Gives new skills a row with the category chosen in the form. Runs one at a time, so two saves
// cannot add the same skill twice. A failure must not fail the save; the next one tries again.
let lastSync = Promise.resolve();
const syncSkills = (categories) => {
  lastSync = lastSync
    .then(() => addMissingSkills(readSkillCategories(categories)))
    .catch((err) => console.error('Could not update the skills:', err.message));
  return lastSync;
};

const listSkills = async () => {
  const [rows] = await pool.query('SELECT * FROM skills ORDER BY category, display_order, id');
  const used = await getUsedSkills();
  return rows.map((row) => ({ ...row, used_in: used.get(skillKey(row.name))?.used_in || {} }));
};

const isUsed = (skill) => Object.keys(skill.used_in).length > 0;

// The site shows only skills that something on it proves
app.get('/api/skills', async (_req, res) => {
  res.json((await listSkills()).filter(isUsed));
});

app.get('/api/skills/all', requireAuth, async (_req, res) => {
  res.json(await listSkills());
});

app.put('/api/skills/:id', requireAuth, async (req, res) => {
  const category = cleanText(req.body.category);
  const displayOrder = Number.isFinite(Number(req.body.display_order)) ? Number(req.body.display_order) : 0;
  if (!category) return res.status(400).json({ error: 'Category is required.' });

  try {
    const [result] = await pool.query('UPDATE skills SET category = ?, display_order = ? WHERE id = ?', [
      category,
      displayOrder,
      req.params.id
    ]);
    if (result.affectedRows === 0) return res.status(404).json({ error: 'Skill not found.' });
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

const refuseUsedSkill = async (req, res, next) => {
  const skill = (await listSkills()).find((item) => item.id === Number(req.params.id));
  if (skill && isUsed(skill)) {
    return res.status(409).json({ error: `"${skill.name}" is still used. Remove it from the items that use it first.` });
  }
  next();
};

app.delete('/api/skills/:id', requireAuth, refuseUsedSkill, moveToBin('skill'));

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
  const { title, description, demo_url, source_url, featured } = req.body;
  const technologies = readSkills(req.body.technologies);
  const tags = parseTagsInput(req.body.tags);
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

    const slug = await createUniqueSlug(title);

    await pool.query(
      'INSERT INTO projects (title, slug, description, technologies, tags, demo_url, source_url, image_url, featured, my_role, problem, challenges, result, screenshots, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP))',
      [title, slug, description, JSON.stringify(technologies), JSON.stringify(tags), demo_url, source_url, image_url, isFeatured, ...readCaseStudy(req.body), JSON.stringify(screenshots), projectDate]
    );
    await syncSkills(req.body.skill_categories);

    let timelinePosted = false;
    if (parseBoolFlag(req.body.post_to_timeline)) {
      timelinePosted = await insertTimelinePost({
        onlyOnce: true,
        title: `Built ${title}`,
        content: description,
        category: 'project',
        eventDate: projectDate ? req.body.project_date : todayIsoDate(),
        tags: [...technologies, ...tags],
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
  const { title, description, demo_url, source_url, existing_image_url, featured } = req.body;
  const technologies = readSkills(req.body.technologies);
  const tags = parseTagsInput(req.body.tags);
  if (typeof title !== 'string' || !title.trim()) return res.status(400).json({ error: 'Title is required.' });
  const isFeatured = featured === true || featured === 'true' || featured === '1' || featured === 1;
  const projectDate = parseProjectDate(req.body.project_date);
  
  // If a new file is uploaded, use it. Otherwise, keep the existing image URL (or null if cleared).
  const image_url = uploadedUrls(req.files?.image)[0] || existing_image_url || null;

  try {
    const [existing] = await pool.query('SELECT slug, image_url, screenshots FROM projects WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Project not found.' });

    // The form sends back the screenshots to keep, in order. Only images this project already has are accepted;
    // one of them can be the old cover.
    const oldImages = [existing[0].image_url, ...(existing[0].screenshots || [])].filter(Boolean);
    const keep =
      req.body.existing_screenshots === undefined
        ? existing[0].screenshots || []
        : [...new Set(parseTagsInput(req.body.existing_screenshots))];
    const screenshots = [
      ...keep.filter((url) => oldImages.includes(url) && url !== image_url),
      ...uploadedUrls(req.files?.screenshots)
    ];
    if (screenshots.length > MAX_SCREENSHOTS) {
      return res.status(400).json({ error: `A project can have up to ${MAX_SCREENSHOTS + 1} images.` });
    }

    if (isFeatured) {
      const [countRows] = await pool.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE AND id != ?', [req.params.id]);
      if (countRows[0].cnt >= 3) {
        return res.status(400).json({ error: 'You can only select up to 3 favourite projects.' });
      }
    }

    // The link stays the same when the title changes, so shared links keep working
    const slug = existing[0].slug || (await createUniqueSlug(title));
    await pool.query(
      'UPDATE projects SET title=?, slug=?, description=?, technologies=?, tags=?, demo_url=?, source_url=?, image_url=?, featured=?, my_role=?, problem=?, challenges=?, result=?, screenshots=?, created_at=COALESCE(?, created_at) WHERE id=?',
      [title, slug, description, JSON.stringify(technologies), JSON.stringify(tags), demo_url, source_url, image_url, isFeatured, ...readCaseStudy(req.body), JSON.stringify(screenshots), projectDate, req.params.id]
    );
    await syncSkills(req.body.skill_categories);
    for (const url of oldImages) {
      if (url !== image_url && !screenshots.includes(url)) await removeUnusedUpload(url);
    }

    if (parseBoolFlag(req.body.post_to_timeline)) {
      await insertTimelinePost({
        title: `Updated ${title}`,
        content: description,
        category: 'project',
        eventDate: todayIsoDate(),
        tags: [...technologies, ...tags],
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
app.delete('/api/projects/:id', requireAuth, moveToBin('project'));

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
        bio = ?, location = ?,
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

// Reads and checks the certification form; `error` is set when it cannot be saved
const readCertification = (body) => {
  const cert = {
    title: cleanText(body.title),
    issuer: cleanText(body.issuer),
    date_earned: cleanText(body.date_earned),
    expiry_date: cleanText(body.expiry_date),
    credential_id: cleanText(body.credential_id),
    credential_url: cleanText(body.credential_url),
    skills: readSkills(body.skills)
  };
  let error = null;
  if (!cert.title || !cert.issuer) error = 'Certification title and issuer are required.';
  else if (cert.date_earned && cert.expiry_date && cert.expiry_date < cert.date_earned) {
    error = 'The expiry date is before the issue date.';
  }
  return { cert, error };
};

const postCertificationToTimeline = (cert, imageUrl) =>
  insertTimelinePost({
    onlyOnce: true,
    title: `Earned ${cert.title}`,
    content: `Completed certification from ${cert.issuer}.`,
    category: 'certification',
    eventDate: cert.date_earned || todayIsoDate(),
    tags: [cert.issuer, ...cert.skills],
    imageUrl,
    linkUrl: cert.credential_url
  });

app.post('/api/certifications', requireAuth, upload.single('image'), async (req, res) => {
  const { cert, error } = readCertification(req.body);
  if (error) return res.status(400).json({ error });
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    await pool.query('INSERT INTO certifications SET ?', [{ ...cert, skills: JSON.stringify(cert.skills), image_url }]);
    await syncSkills(req.body.skill_categories);
    const timelinePosted =
      parseBoolFlag(req.body.post_to_timeline) && (await postCertificationToTimeline(cert, image_url));
    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.put('/api/certifications/:id', requireAuth, upload.single('image'), async (req, res) => {
  const { cert, error } = readCertification(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const [existing] = await pool.query('SELECT image_url FROM certifications WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Certification not found.' });
    const image_url = chooseImage(req, existing[0].image_url);
    await pool.query('UPDATE certifications SET ? WHERE id = ?', [
      { ...cert, skills: JSON.stringify(cert.skills), image_url },
      req.params.id
    ]);
    await syncSkills(req.body.skill_categories);
    if (existing[0].image_url !== image_url) await removeUnusedUpload(existing[0].image_url);
    const timelinePosted =
      parseBoolFlag(req.body.post_to_timeline) && (await postCertificationToTimeline(cert, image_url));
    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.delete('/api/certifications/:id', requireAuth, moveToBin('certification'));

// --- WORK EXPERIENCE ROUTES ---
const EMPLOYMENT_TYPES = ['Internship', 'Full-time', 'Part-time', 'Contract', 'Freelance', 'Trainee', 'Volunteer'];
const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];
const MAX_POSITIONS = 20;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

// Newest first; a position without an end is still held
const comparePositions = (a, b) =>
  (b.end ?? '9999').localeCompare(a.end ?? '9999') || b.start.localeCompare(a.start);

// Reads and checks the experience form; `error` is set when it cannot be saved
const readExperience = (body) => {
  const experience = { company: cleanText(body.company), company_url: cleanText(body.company_url), positions: [] };
  const fail = (error) => ({ experience, error });
  if (!experience.company) return fail('Company name is required.');

  let list;
  try {
    list = typeof body.positions === 'string' ? JSON.parse(body.positions) : body.positions;
  } catch {
    list = null;
  }
  if (!Array.isArray(list) || list.length === 0) return fail('Add at least one position.');
  if (list.length > MAX_POSITIONS) return fail(`A company can have up to ${MAX_POSITIONS} positions.`);

  for (const item of list) {
    const title = cleanText(item?.title);
    if (!title) return fail('Every position needs a job title.');
    if (!MONTH_PATTERN.test(item.start)) return fail(`Choose the start month and year of "${title}".`);
    const end = item.end ?? null;
    if (end !== null && !MONTH_PATTERN.test(end)) return fail(`Choose the end month and year of "${title}".`);
    if (end !== null && end < item.start) return fail(`The end date of "${title}" is before its start date.`);
    experience.positions.push({
      title,
      employment_type: EMPLOYMENT_TYPES.includes(item.employment_type) ? item.employment_type : null,
      work_mode: WORK_MODES.includes(item.work_mode) ? item.work_mode : null,
      location: cleanText(item.location),
      start: item.start,
      end,
      description: cleanText(item.description),
      skills: readSkills(item.skills)
    });
  }
  experience.positions.sort(comparePositions);
  return { experience, error: null };
};

const postExperienceToTimeline = ({ company, company_url, positions }, imageUrl) => {
  const [{ title, start, description }] = positions;
  return insertTimelinePost({
    onlyOnce: true,
    title: `${positions.length > 1 ? 'Promoted to' : 'Started as'} ${title} at ${company}`,
    content: description || `${title} at ${company}.`,
    category: 'milestone',
    eventDate: `${start}-01`,
    tags: [company, ...positions[0].skills],
    imageUrl,
    linkUrl: company_url
  });
};

// Ends the positions still held at the given companies in the month the next job starts
const leaveCompanies = async (connection, ids, month) => {
  for (const id of ids) {
    const [rows] = await connection.query('SELECT positions FROM experiences WHERE id = ? FOR UPDATE', [id]);
    if (rows.length === 0) continue;
    const positions = rows[0].positions
      .map((position) => ({ ...position, end: position.end ?? (month > position.start ? month : position.start) }))
      .sort(comparePositions);
    await connection.query('UPDATE experiences SET positions = ? WHERE id = ?', [JSON.stringify(positions), id]);
  }
};

app.get('/api/experiences', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM experiences ORDER BY id DESC');
  res.json(rows.sort((a, b) => comparePositions(a.positions[0], b.positions[0])));
});

app.post('/api/experiences', requireAuth, upload.single('image'), async (req, res) => {
  const { experience, error } = readExperience(req.body);
  if (error) return res.status(400).json({ error });
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    await inTransaction(async (connection) => {
      const firstStart = experience.positions.map((position) => position.start).sort()[0];
      await leaveCompanies(connection, parseTagsInput(req.body.leave_ids), firstStart);
      await connection.query('INSERT INTO experiences SET ?', [
        { ...experience, positions: JSON.stringify(experience.positions), image_url }
      ]);
    });
    await syncSkills(req.body.skill_categories);
    const timelinePosted =
      parseBoolFlag(req.body.post_to_timeline) && (await postExperienceToTimeline(experience, image_url));
    res.status(201).json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.put('/api/experiences/:id', requireAuth, upload.single('image'), async (req, res) => {
  const { experience, error } = readExperience(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const [existing] = await pool.query('SELECT image_url FROM experiences WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Experience not found.' });
    const image_url = chooseImage(req, existing[0].image_url);
    await pool.query('UPDATE experiences SET ? WHERE id = ?', [
      { ...experience, positions: JSON.stringify(experience.positions), image_url },
      req.params.id
    ]);
    await syncSkills(req.body.skill_categories);
    if (existing[0].image_url !== image_url) await removeUnusedUpload(existing[0].image_url);
    const timelinePosted =
      parseBoolFlag(req.body.post_to_timeline) && (await postExperienceToTimeline(experience, image_url));
    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.delete('/api/experiences/:id', requireAuth, moveToBin('experience'));

// --- EDUCATION ROUTES ---
// Reads and checks the education form; `error` is set when it cannot be saved
const readEducation = (body) => {
  const education = {
    school: cleanText(body.school),
    school_url: cleanText(body.school_url),
    degree: cleanText(body.degree),
    field_of_study: cleanText(body.field_of_study),
    grade: cleanText(body.grade),
    start_month: cleanText(body.start_month),
    end_month: cleanText(body.end_month),
    description: cleanText(body.description),
    skills: readSkills(body.skills)
  };
  const { school, start_month: start, end_month: end } = education;
  let error = null;
  if (!school) error = 'School or university is required.';
  else if (!MONTH_PATTERN.test(start)) error = 'Choose the start month and year.';
  else if (end && !MONTH_PATTERN.test(end)) error = 'Choose the end month and year.';
  else if (end && end < start) error = 'The end date is before the start date.';
  return { education, error };
};

const postEducationToTimeline = (education, imageUrl) => {
  const { school, school_url, degree, field_of_study, start_month, end_month, description, skills } = education;
  const isCompleted = Boolean(end_month) && end_month <= todayIsoDate().slice(0, 7);
  const subject = degree || field_of_study || 'studies';
  return insertTimelinePost({
    onlyOnce: true,
    title: `${isCompleted ? 'Completed' : 'Started'} ${subject} at ${school}`,
    content: description || [degree, field_of_study, school].filter(Boolean).join(', '),
    category: 'milestone',
    eventDate: `${isCompleted ? end_month : start_month}-01`,
    tags: [school, ...skills],
    imageUrl,
    linkUrl: school_url
  });
};

app.get('/api/educations', async (_req, res) => {
  const [rows] = await pool.query('SELECT * FROM educations ORDER BY id DESC');
  const period = (row) => ({ start: row.start_month, end: row.end_month });
  res.json(rows.sort((a, b) => comparePositions(period(a), period(b))));
});

app.post('/api/educations', requireAuth, upload.single('image'), async (req, res) => {
  const { education, error } = readEducation(req.body);
  if (error) return res.status(400).json({ error });
  const image_url = req.file ? `/uploads/${req.file.filename}` : null;
  try {
    await pool.query('INSERT INTO educations SET ?', [
      { ...education, skills: JSON.stringify(education.skills), image_url }
    ]);
    await syncSkills(req.body.skill_categories);
    const timelinePosted =
      parseBoolFlag(req.body.post_to_timeline) && (await postEducationToTimeline(education, image_url));
    res.status(201).json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.put('/api/educations/:id', requireAuth, upload.single('image'), async (req, res) => {
  const { education, error } = readEducation(req.body);
  if (error) return res.status(400).json({ error });
  try {
    const [existing] = await pool.query('SELECT image_url FROM educations WHERE id = ?', [req.params.id]);
    if (existing.length === 0) return res.status(404).json({ error: 'Education not found.' });
    const image_url = chooseImage(req, existing[0].image_url);
    await pool.query('UPDATE educations SET ? WHERE id = ?', [
      { ...education, skills: JSON.stringify(education.skills), image_url },
      req.params.id
    ]);
    await syncSkills(req.body.skill_categories);
    if (existing[0].image_url !== image_url) await removeUnusedUpload(existing[0].image_url);
    const timelinePosted =
      parseBoolFlag(req.body.post_to_timeline) && (await postEducationToTimeline(education, image_url));
    res.json({ ok: true, timeline_posted: timelinePosted });
  } catch (err) { sendServerError(res, err); }
});

app.delete('/api/educations/:id', requireAuth, moveToBin('education'));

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

app.delete('/api/achievements/:id', requireAuth, moveToBin('achievement'));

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

app.delete('/api/messages/:id', requireAuth, moveToBin('message'));

// --- VISITOR STATS ROUTES ---
const STAT_EVENTS = ['page_view', 'cv_download'];
const BOT_PATTERN = /bot|crawl|spider|preview/i;

app.post('/api/stats', statsLimiter, async (req, res) => {
  const { event } = req.body;
  if (!STAT_EVENTS.includes(event)) return res.status(400).json({ error: 'Unknown event.' });
  // The admin's own visits and search engine bots are not visitors
  if (req.session.userId || BOT_PATTERN.test(req.get('user-agent') || '')) return res.status(204).end();
  try {
    await pool.query(
      `INSERT INTO daily_stats (stat_date, event, total) VALUES (CURDATE(), ?, 1)
       ON DUPLICATE KEY UPDATE total = total + 1`,
      [event]
    );
    res.status(204).end();
  } catch (err) {
    sendServerError(res, err);
  }
});

app.get('/api/stats', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT event, SUM(total) AS total,
         SUM(IF(stat_date > CURDATE() - INTERVAL 7 DAY, total, 0)) AS week,
         SUM(IF(stat_date = CURDATE(), total, 0)) AS today
       FROM daily_stats GROUP BY event`
    );
    const stats = Object.fromEntries(STAT_EVENTS.map((event) => [event, { total: 0, week: 0, today: 0 }]));
    for (const { event, total, week, today } of rows) {
      stats[event] = { total: Number(total), week: Number(week), today: Number(today) }; // SUM arrives as text
    }
    res.json(stats);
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

app.delete('/api/timeline/:id', requireAuth, moveToBin('timeline_post'));

// --- RECYCLE BIN ROUTES ---
// Turns the saved JSON back into values for an INSERT
const toRow = (data) =>
  Object.fromEntries(
    Object.entries(data).map(([column, value]) => {
      if (value && /_at$/.test(column)) return [column, new Date(value)];
      if (value && typeof value === 'object') return [column, JSON.stringify(value)];
      return [column, value];
    })
  );

const removeBinImages = async (rows) => {
  for (const { data } of rows) {
    for (const url of [data.image_url, ...(data.screenshots || [])]) await removeUnusedUpload(url);
  }
};

app.get('/api/recycle-bin', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, item_type, title, deleted_at FROM recycle_bin ORDER BY deleted_at DESC, id DESC');
    res.json(rows);
  } catch (err) {
    sendServerError(res, err);
  }
});

app.post('/api/recycle-bin/:id/restore', requireAuth, async (req, res) => {
  try {
    const result = await inTransaction(async (connection) => {
      const [rows] = await connection.query('SELECT * FROM recycle_bin WHERE id = ? FOR UPDATE', [req.params.id]);
      if (rows.length === 0) return null;
      const { item_type, data } = rows[0];
      let favouriteRemoved = false;

      if (item_type === 'project') {
        // While it was in the bin, another project may have taken its link or its favourite place
        const [sameSlug] = await connection.query('SELECT 1 FROM projects WHERE slug = ?', [data.slug]);
        if (sameSlug.length > 0) data.slug = await createUniqueSlug(data.title);
        const [countRows] = await connection.query('SELECT COUNT(*) AS cnt FROM projects WHERE featured = TRUE');
        if (data.featured && countRows[0].cnt >= 3) {
          data.featured = 0;
          favouriteRemoved = true;
        }
      }

      // A removed skill may have come back through a project; it must not be there twice
      const [skills] = item_type === 'skill' ? await connection.query('SELECT name FROM skills') : [[]];
      if (!skills.some((skill) => skillKey(skill.name) === skillKey(data.name))) {
        await connection.query('INSERT INTO ?? SET ?', [BIN_TABLES[item_type], toRow(data)]);
      }
      await connection.query('DELETE FROM recycle_bin WHERE id = ?', [req.params.id]);
      return { ok: true, favourite_removed: favouriteRemoved };
    });
    if (!result) return res.status(404).json({ error: 'This item is no longer in the recycle bin.' });
    await syncSkills();
    res.json(result);
  } catch (err) {
    sendServerError(res, err);
  }
});

app.delete('/api/recycle-bin/:id', requireAuth, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT data FROM recycle_bin WHERE id = ?', [req.params.id]);
    await pool.query('DELETE FROM recycle_bin WHERE id = ?', [req.params.id]);
    await removeBinImages(rows);
    res.json({ ok: true });
  } catch (err) {
    sendServerError(res, err);
  }
});

app.delete('/api/recycle-bin', requireAuth, async (_req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, data FROM recycle_bin');
    // Only the rows read above, so an item deleted at this moment is not lost with its images left behind
    if (rows.length > 0) await pool.query('DELETE FROM recycle_bin WHERE id IN (?)', [rows.map((row) => row.id)]);
    await removeBinImages(rows);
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
      error: tooMany ? `A project can have up to ${MAX_SCREENSHOTS + 1} images.` : 'Invalid file upload.'
    });
  }
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.message });
  sendServerError(res, err);
});

// --- DATABASE UPDATES ---
// Adds the tables and columns that databases created from an older schema.sql do not have yet
const ADDED_COLUMNS = {
  projects: {
    technologies: 'JSON NULL',
    my_role: 'VARCHAR(255) NULL',
    problem: 'TEXT NULL',
    challenges: 'TEXT NULL',
    result: 'TEXT NULL',
    screenshots: 'JSON NULL'
  },
  certifications: {
    expiry_date: 'DATE NULL',
    credential_id: 'VARCHAR(255) NULL',
    skills: 'JSON NULL'
  }
};

const DAILY_STATS_TABLE = `CREATE TABLE IF NOT EXISTS daily_stats (
  stat_date DATE NOT NULL,
  event ENUM('page_view','cv_download') NOT NULL,
  total INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (stat_date, event)
) ENGINE=InnoDB`;

const RECYCLE_BIN_TABLE = `CREATE TABLE IF NOT EXISTS recycle_bin (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_type VARCHAR(30) NOT NULL,
  title VARCHAR(255) NOT NULL,
  data JSON NOT NULL,
  deleted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB`;

const EDUCATIONS_TABLE = `CREATE TABLE IF NOT EXISTS educations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school VARCHAR(255) NOT NULL,
  school_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  degree VARCHAR(255) NULL,
  field_of_study VARCHAR(255) NULL,
  grade VARCHAR(100) NULL,
  start_month CHAR(7) NOT NULL,
  end_month CHAR(7) NULL,
  description TEXT NULL,
  skills JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB`;

const EXPERIENCES_TABLE = `CREATE TABLE IF NOT EXISTS experiences (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  company VARCHAR(255) NOT NULL,
  company_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  positions JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB`;

const updateDatabase = async () => {
  await pool.query(DAILY_STATS_TABLE);
  await pool.query(RECYCLE_BIN_TABLE);
  await pool.query(EXPERIENCES_TABLE);
  await pool.query(EDUCATIONS_TABLE);

  // The first version of the bin listed its item types in an ENUM, which refuses new types
  const [[itemType]] = await pool.query("SHOW COLUMNS FROM recycle_bin LIKE 'item_type'");
  if (itemType?.Type?.startsWith('enum')) {
    await pool.query('ALTER TABLE recycle_bin MODIFY item_type VARCHAR(30) NOT NULL');
  }

  for (const [table, columns] of Object.entries(ADDED_COLUMNS)) {
    const [rows] = await pool.query(`SHOW COLUMNS FROM ${table}`);
    const present = new Set(rows.map((row) => row.Field));
    const missing = Object.keys(columns).filter((name) => !present.has(name));
    if (missing.length === 0) continue;
    await pool.query(`ALTER TABLE ${table} ${missing.map((name) => `ADD COLUMN ${name} ${columns[name]}`).join(', ')}`);
    console.log(`Added ${table} columns: ${missing.join(', ')}`);
  }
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
    await syncSkills();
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