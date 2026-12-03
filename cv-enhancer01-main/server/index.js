require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const { parseCvDetails, analyzeCvLocally, evaluateRoles } = require('./atsEngine');
const {
  DB_PATH,
  initDatabase,
  getStorageMode,
  findUserByIdentifier,
  createUser,
  updateLastLogin,
  logResumeAnalysis,
  getSafeDatabaseSummary,
  buildSafeExportBuffer
} = require('./excelDb');
const {
  hashPassword,
  verifyPassword,
  getAuthenticatedUser,
  setSessionCookie,
  clearSessionCookie,
  requireAuth,
  getAdminKey,
  requireAdmin
} = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

initDatabase().catch(err => console.warn('Database init warning:', err.message));

let anthropic = null;
if (process.env.ANTHROPIC_API_KEY) {
  try {
    anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  } catch (e) {
    console.warn('Could not initialize Anthropic client:', e.message);
  }
} else {
  console.warn('ANTHROPIC_API_KEY is not set. Using trained local ATS engine.');
}

app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: '10mb' }));

// Gate root HTML behind cookie session; keep login/signup and owner /admin page separate
app.get('/', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.redirect('/login');
  }
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.get('/login', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (user) return res.redirect('/');
  res.sendFile(path.join(__dirname, '..', 'public', 'login.html'));
});

app.get(['/signup', '/register'], (req, res) => {
  const user = getAuthenticatedUser(req);
  if (user) return res.redirect('/');
  res.sendFile(path.join(__dirname, '..', 'public', 'signup.html'));
});

// Owner-only database console (not linked on user dashboard)
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
});

app.use(express.static(path.join(__dirname, '..', 'public'), { index: false }));

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

async function extractTextFromFile(file) {
  const { mimetype, buffer, originalname } = file;
  const fileNameLower = (originalname || '').toLowerCase();

  if (mimetype === 'application/pdf' || fileNameLower.endsWith('.pdf')) {
    try {
      const data = await pdfParse(buffer);
      if (data && data.text && data.text.trim().length > 0) {
        return data.text.trim();
      }
    } catch (pdfErr) {
      console.warn('pdf-parse failed, attempting raw text fallback:', pdfErr.message);
    }
    const rawStr = buffer.toString('utf-8');
    const cleanedText = rawStr.replace(/[^\x20-\x7E\n\r\t]/g, ' ').replace(/\s+/g, ' ');
    if (cleanedText.length > 50) return cleanedText;
    throw new Error('Could not extract readable text from PDF. The PDF may be scanned/image-based or protected.');
  }

  if (
    mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
    fileNameLower.endsWith('.docx') || fileNameLower.endsWith('.doc')
  ) {
    try {
      const result = await mammoth.extractRawText({ buffer });
      if (result && result.value && result.value.trim().length > 0) {
        return result.value.trim();
      }
    } catch (docxErr) {
      console.warn('mammoth failed:', docxErr.message);
    }
  }

  const textContent = buffer.toString('utf-8');
  if (textContent.trim().length > 0) {
    return textContent.trim();
  }

  throw new Error('Unsupported or empty file format. Please upload a valid PDF, DOCX, or TXT file.');
}

async function enhanceCv({ cvText, targetRole, jobDescription }) {
  const localAnalysis = analyzeCvLocally({ cvText, targetRole, jobDescription });

  if (anthropic) {
    try {
      const systemPrompt = `You are an ATS resume optimization engine.
Rules:
- Evaluate strictly across 4 criteria: Skills & Keyword Match (35%), Experience & Impact Metrics (30%), Education & Credentials (15%), ATS Structure & Parsability (20%).
- Keep all candidate facts, companies, titles, dates, projects, and education authentic—never invent companies, fake emails, fake phone numbers, or fake roles.
- Rewrite experience bullets using Google's XYZ formula ("Accomplished [X], as measured by [Y], by doing [Z]"). If a metric is missing, use a clear bracketed placeholder like [add metric, e.g. +20%] instead of inventing numbers.
- Do not include emojis anywhere in your response.
- Respond with ONLY valid JSON matching the exact schema below:
{
  "overall_score": <integer 0-100>,
  "mnc_tier": "<Strong ATS Match | Competitive ATS Candidate | Needs ATS Improvement>",
  "summary": "<2-3 sentence ATS evaluation summary>",
  "priority_breakdown": {
    "priority_1_skills": { "score": <0-100>, "weight": "35%", "label": "Skills & Keyword Alignment", "status": "<status>" },
    "priority_2_experience": { "score": <0-100>, "weight": "30%", "label": "Experience & Impact Metrics", "status": "<status>" },
    "priority_3_education": { "score": <0-100>, "weight": "15%", "label": "Education & Credentials", "status": "<status>" },
    "priority_4_parsability": { "score": <0-100>, "weight": "20%", "label": "ATS Structure & Parsability", "status": "<status>" }
  },
  "skills_analysis": {
    "matched_skills": ["<skill1>"],
    "missing_critical_skills": ["<skill1>"],
    "soft_skills_detected": ["<skill1>"],
    "skill_match_percentage": <integer 0-100>
  },
  "strengths": ["<strength 1>"],
  "weaknesses": ["<weakness 1>"],
  "ats_breakdown": { "formatting": <0-100>, "impact": <0-100>, "action_verbs": <0-100>, "keywords": <0-100> },
  "section_feedback": [{ "section": "<Section Name>", "feedback": "<feedback>" }],
  "bullet_rewrites": [{ "original": "<orig>", "improved": "<improved>", "why": "<why>" }],
  "keyword_suggestions": ["<keyword1>"],
  "ats_tips": ["<tip 1>"],
  "enhanced_cv_markdown": "<Full rewritten authentic CV in clean single-column ATS markdown>"
}`;

      let userPrompt = `CV TEXT:\n${cvText}`;
      if (targetRole) userPrompt += `\nTarget Role: ${targetRole}`;
      if (jobDescription) userPrompt += `\nJob Description:\n${jobDescription}`;

      const response = await anthropic.messages.create({
        model: 'claude-3-7-sonnet-20250219',
        max_tokens: 4000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }]
      });

      const textBlock = response.content.find(b => b.type === 'text');
      if (textBlock) {
        const cleaned = textBlock.text.replace(/```json|```/g, '').trim();
        const aiResult = JSON.parse(cleaned);
        return {
          ...localAnalysis,
          ...aiResult,
          parsed_sections: localAnalysis.parsed_sections,
          role_recommendations: aiResult.role_recommendations || localAnalysis.role_recommendations,
          section_recommendations: aiResult.section_recommendations || localAnalysis.section_recommendations
        };
      }
    } catch (err) {
      console.warn('Anthropic API call failed, using local ATS engine:', err.message);
    }
  }

  return localAnalysis;
}

async function handleAiChat({ message, cvText = '', targetRole = '' }) {
  if (anthropic) {
    try {
      const response = await anthropic.messages.create({
        model: 'claude-3-7-sonnet-20250219',
        max_tokens: 1500,
        system: 'You are Pepper, an AI resume assistant. Give concise, practical advice on ATS formatting, keyword optimization, and Google XYZ bullet rewrites. Do not use emojis.',
        messages: [
          {
            role: 'user',
            content: `Target Role: ${targetRole || 'Not specified'}\nCV Snippet:\n${(cvText || '').slice(0, 2000)}\n\nQuestion: ${message}`
          }
        ]
      });

      const textBlock = response.content.find(b => b.type === 'text');
      if (textBlock) return textBlock.text;
    } catch (e) {
      console.warn('Chat AI API error, using Pepper local engine:', e.message);
    }
  }

  const parsed = parseCvDetails(cvText || '');
  const roleRecs = evaluateRoles(cvText || '', parsed.detectedSkills, targetRole);
  const msgLower = message.toLowerCase();

  if (msgLower.includes('xyz') || msgLower.includes('formula') || msgLower.includes('bullet')) {
    return `**Pepper — Google XYZ Bullet Formula:**\n\nStructure each experience bullet as:\n> **"Accomplished [X], as measured by [Y], by doing [Z]"**\n\n**Example:**\n- *"Reduced API p95 latency by 42% [X], verified in Datadog traces [Y], by adding Redis query caching and indexing PostgreSQL tables [Z]."*`;
  }
  if (msgLower.includes('summary') || msgLower.includes('profile')) {
    const roleName = targetRole || roleRecs.best_role?.title || 'Specialist';
    const skills = parsed.allSkills.slice(0, 4).join(', ') || 'your core technical stack';
    return `**Pepper — ATS Summary Structure for ${roleName}:**\n\n1. **Identity:** "${roleName} with [X]+ years of experience building and optimizing [domain systems]."\n2. **Core Stack:** "Proficient in ${skills}."\n3. **Impact:** "Proven track record of [key quantified achievement from your experience]."`;
  }
  if (msgLower.includes('score') || msgLower.includes('ats') || msgLower.includes('improve')) {
    const missing = roleRecs.best_role?.missing_skills_to_100_pct?.slice(0, 5) || [];
    return `**Pepper — How to Improve Your ATS Score:**\n\n1. **Align Skills:** ${missing.length > 0 ? `Consider adding relevant skills if you have them: ${missing.join(', ')}.` : 'Your core skill coverage is solid—mirror exact phrases from the job description.'}\n2. **Quantify Bullets:** Include percentages, latency/cost savings, or scale numbers in every work bullet.\n3. **Single-Column Structure:** Use standard headings (Professional Summary, Technical Skills, Professional Experience, Education).`;
  }

  return `**Pepper — ATS Optimization Checklist:**\n\n1. Use standard section headings (Professional Summary, Technical Skills, Professional Experience, Education).\n2. Start every bullet with a strong action verb and include measurable outcomes.\n3. Keep contact details in plain body text at the top rather than document headers or footers.`;
}

// ---------- Authentication Routes (Cookie + Excel Database) ----------

app.post('/api/auth/register', async (req, res) => {
  try {
    const { fullName, email, phone, password } = req.body || {};

    if (!fullName || String(fullName).trim().length < 2) {
      return res.status(400).json({ error: 'Please enter your full name.' });
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return res.status(400).json({ error: 'Please enter a valid email address.' });
    }
    const cleanPhone = String(phone || '').trim();
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      return res.status(400).json({ error: 'Please enter a valid phone number.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    const passwordHash = hashPassword(password);
    const user = await createUser({
      fullName: String(fullName).trim(),
      email: cleanEmail,
      phone: cleanPhone,
      passwordHash
    });

    setSessionCookie(res, user);
    res.status(201).json({
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Registration failed.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, password } = req.body || {};
    if (!identifier || !password) {
      return res.status(400).json({ error: 'Email/phone and password are required.' });
    }

    const user = await findUserByIdentifier(identifier);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Invalid credentials. Please check your email/phone and password.' });
    }

    await updateLastLogin(user.email);
    setSessionCookie(res, user);
    res.json({
      user: {
        id: user.id,
        name: user.full_name,
        email: user.email,
        phone: user.phone
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Unable to sign in right now.' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get('/api/auth/me', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) {
    return res.status(401).json({ authenticated: false });
  }
  res.json({ authenticated: true, user });
});

// ---------- Owner-Only Excel Database Routes ----------

app.get('/api/database/summary', requireAdmin, async (req, res) => {
  try {
    const summary = await getSafeDatabaseSummary();
    res.json(summary);
  } catch (err) {
    console.error('Database summary error:', err);
    res.status(500).json({ error: 'Failed to load Excel database.' });
  }
});

app.get('/api/database/download', requireAdmin, async (req, res) => {
  try {
    const buf = await buildSafeExportBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="ats_database.xlsx"');
    res.send(buf);
  } catch (err) {
    console.error('Excel export error:', err);
    res.status(500).json({ error: 'Failed to export Excel database.' });
  }
});

// ---------- Resume & Pepper API Routes ----------

app.post('/api/parse', requireAuth, (req, res) => {
  try {
    const { cvText } = req.body || {};
    if (!cvText || !cvText.trim()) {
      return res.json({ parsed: parseCvDetails(''), detectedRole: '' });
    }
    const parsed = parseCvDetails(cvText);
    const roleEval = evaluateRoles(cvText, parsed.detectedSkills, '');
    res.json({
      parsed,
      detectedRole: parsed.contact.headline || roleEval.best_role?.title || '',
      roleMatch: roleEval.best_role
    });
  } catch (err) {
    console.error('Error parsing CV:', err);
    res.status(500).json({ error: 'Failed to parse resume text.' });
  }
});

app.post('/api/enhance', requireAuth, async (req, res) => {
  try {
    const { cvText, targetRole, jobDescription } = req.body;
    if (!cvText || cvText.trim().length < 5) {
      return res.status(400).json({ error: 'Please upload a resume or enter your resume details before running ATS analysis.' });
    }

    const result = await enhanceCv({ cvText, targetRole, jobDescription });

    try {
      await logResumeAnalysis({
        userEmail: req.user.email,
        candidateName: result.parsed_sections?.contact?.name || req.user.name,
        targetRole: targetRole || result.role_recommendations?.best_role?.title || '',
        atsScore: result.overall_score,
        bestMatchedRole: result.role_recommendations?.best_role?.title || ''
      });
    } catch (logErr) {
      console.warn('Could not log analysis to Excel:', logErr.message);
    }

    res.json(result);
  } catch (err) {
    console.error('Error enhancing CV:', err);
    res.status(500).json({ error: 'Failed to analyze CV. ' + (err.message || '') });
  }
});

app.post('/api/chat', requireAuth, async (req, res) => {
  try {
    const { message, cvText, targetRole } = req.body;
    if (!message) return res.status(400).json({ error: 'Message required' });

    const reply = await handleAiChat({ message, cvText, targetRole });
    res.json({ reply });
  } catch (err) {
    console.error('Error in Pepper chat:', err);
    res.status(500).json({ error: 'Pepper assistant unavailable.' });
  }
});

app.post('/api/upload', requireAuth, upload.single('cvFile'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded.' });
    const text = await extractTextFromFile(req.file);
    const parsed = parseCvDetails(text);
    const roleEval = evaluateRoles(text, parsed.detectedSkills, '');
    res.json({
      text,
      filename: req.file.originalname,
      parsed,
      detectedRole: parsed.contact.headline || roleEval.best_role?.title || ''
    });
  } catch (err) {
    console.error('Error extracting file text:', err);
    res.status(500).json({ error: err.message || 'Failed to read file. Try pasting the text directly.' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    engine: anthropic ? 'claude-ai' : 'trained-local-ats-engine',
    database: getStorageMode(),
    vercel: !!process.env.VERCEL
  });
});

app.get('*', (req, res) => {
  const user = getAuthenticatedUser(req);
  if (!user) return res.redirect('/login');
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

if (require.main === module && !process.env.VERCEL) {
  app.listen(PORT, () => {
    const adminKey = getAdminKey();
    console.log(`ATS Resume Studio running at http://localhost:${PORT}`);
    console.log(`Excel database stored at: ${DB_PATH}`);
    if (adminKey) {
      console.log(`Owner Admin Console: http://localhost:${PORT}/admin`);
    }
  });
}

module.exports = app;
