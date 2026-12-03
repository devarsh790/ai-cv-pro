// ==========================================================================
// RESUME STUDIO — FRONTEND APPLICATION, SESSION AUTH, AUTO-FILL & PDF EXPORT
// ==========================================================================

const GUIDED_STARTER_TEMPLATE = `[YOUR FULL NAME]
[City, State] | [Your Email] | [Your Phone]

PROFESSIONAL SUMMARY
[2-3 sentences summarizing your role, years of experience, core tools, and measurable outcomes.]

TECHNICAL SKILLS
- Hard Skills: [Skill 1, Skill 2, Skill 3]
- Tools: [Tool 1, Tool 2, Tool 3]

PROFESSIONAL EXPERIENCE
[Job Title] — [Company Name] | [City, State] ([Start Year] – [End Year])
- Accomplished [X], as measured by [Y], by doing [Z]

EDUCATION
[Degree Name] — [University Name] ([Graduation Year])`;

const PRESETS = {
  swe: {
    role: 'Full Stack Software Engineer',
    text: `ALEX RIVERA
San Francisco, CA | alex.rivera@example.com | (555) 234-5678 | linkedin.com/in/alexrivera-dev | github.com/alexrivera

SUMMARY
Full Stack Software Engineer with 6+ years of experience building high-throughput microservices and responsive web applications using TypeScript, React, Node.js, and AWS.

TECHNICAL SKILLS
Languages & Frameworks: JavaScript, TypeScript, React, Next.js, Node.js, Express, HTML5, CSS3
Databases & Cloud: PostgreSQL, MongoDB, Redis, Docker, AWS, CI/CD, Git
Practices: REST APIs, GraphQL, Microservices, Agile, Unit Testing (Jest)

PROFESSIONAL EXPERIENCE
Software Engineer — CloudScale Technologies | San Francisco, CA (2022 – Present)
- Worked on redesigning the core customer portal using React and TypeScript
- Helped migrate monolithic backend services into Dockerized microservices on AWS
- Responsible for optimizing SQL query execution and PostgreSQL index structures
- Assisted in setting up automated unit testing pipelines with Jest

Full Stack Engineer — Apex Software Solutions | Oakland, CA (2019 – 2022)
- Built user interfaces for enterprise analytics dashboard using React and Redux
- Handled API integration with third-party payment processing gateways
- Did daily code reviews and participated in sprint planning meetings

EDUCATION
Bachelor of Science in Computer Science — University of California, Berkeley (2015 – 2019)`,
    job: 'Looking for a Full Stack Software Engineer skilled in React, TypeScript, Node.js, PostgreSQL, REST APIs, Docker, AWS, CI/CD, and automated testing.'
  },
  pm: {
    role: 'Product Manager',
    text: `JORDAN TAYLOR
New York, NY | jordan.taylor@example.com | (555) 987-6543 | linkedin.com/in/jordantaylor-pm

SUMMARY
Product Manager with 7+ years of experience leading cross-functional teams to launch B2B SaaS products, design product roadmaps, and improve activation metrics.

CORE COMPETENCIES
Product Management, Roadmap Planning, User Research, Agile, Scrum, A/B Testing, Stakeholder Management, SQL, Jira, Google Analytics

PROFESSIONAL EXPERIENCE
Lead Product Manager — Apex SaaS Platforms | New York, NY (2021 – Present)
- Managed product roadmap for flagship enterprise analytics platform
- Worked on improving user onboarding flow and reduced drop-off by 18%
- Helped launch 4 major feature releases ahead of schedule
- Was responsible for coordinating sprint backlog with engineering leads

Product Manager — GrowthMetrics Inc. | New York, NY (2018 – 2021)
- Handled user interviews and competitive market analysis across 30+ enterprise accounts
- Assisted with defining product requirements and user epics in Jira
- Did weekly feature performance reviews using SQL and Mixpanel

EDUCATION
Bachelor of Business Administration — New York University (2014 – 2018)`,
    job: 'Seeking a Product Manager to own product roadmap, run A/B testing, conduct user research, manage Agile/Scrum sprints in Jira, and analyze metrics with SQL.'
  },
  data: {
    role: 'Data Analyst',
    text: `MORGAN CHEN
Chicago, IL | morgan.chen@example.com | (555) 345-6789 | linkedin.com/in/morganchen-data

SUMMARY
Data Analyst with 4+ years of experience transforming complex datasets into executive dashboards and business intelligence using SQL, Python, and Tableau.

SKILLS & TOOLS
SQL, PostgreSQL, Snowflake, Python, Pandas, NumPy, Tableau, Power BI, Excel, Statistics, ETL

EXPERIENCE
Data Analyst — Vanguard Financial Group | Chicago, IL (2022 – Present)
- Worked on building automated financial reports using Python and SQL
- Helped marketing team analyze customer churn patterns across 120k+ records
- Handled database query optimization to speed up report generation by 40%
- Did weekly executive metrics dashboards in Tableau

EDUCATION
Bachelor of Science in Statistics — Northwestern University (2018 – 2022)`,
    job: 'Data Analyst position requiring SQL, Python, Pandas, Tableau, Power BI, ETL pipelines, and statistical analysis.'
  },
  mkt: {
    role: 'Growth Marketing Manager',
    text: `TAYLOR REID
Austin, TX | taylor.reid@example.com | (555) 876-5432 | linkedin.com/in/taylorreid-mkt

SUMMARY
Growth Marketing Manager with 5+ years of experience scaling organic and paid acquisition funnels through SEO, PPC, and conversion rate optimization.

CORE SKILLS
SEO, PPC, Content Marketing, Conversion Rate Optimization, Google Analytics, A/B Testing, CRM, HubSpot, Email Marketing

EXPERIENCE
Growth Marketing Manager — SaaSify Inc. | Austin, TX (2021 – Present)
- Managed $45k/month paid acquisition budget across Google Ads and Meta
- Worked on optimizing blog content to grow organic search traffic by 55%
- Helped design email nurture sequences for inbound leads in HubSpot
- Handled A/B testing for main landing pages

EDUCATION
Bachelor of Arts in Marketing — University of Texas at Austin (2016 – 2020)`,
    job: 'Growth Marketing Manager to scale PPC and SEO, run A/B testing, optimize conversion rates, and manage Google Analytics and CRM campaigns.'
  }
};

const els = {
  inputView: document.getElementById('input-view'),
  loadingView: document.getElementById('loading-view'),
  resultsView: document.getElementById('results-view'),
  loadingStep: document.getElementById('loading-step'),
  cvText: document.getElementById('cv-text'),
  targetRole: document.getElementById('target-role'),
  jobDesc: document.getElementById('job-desc'),
  cvFile: document.getElementById('cv-file'),
  dropZone: document.getElementById('drop-zone'),
  browseBtn: document.getElementById('browse-btn'),
  uploadStatus: document.getElementById('upload-status'),
  enhanceBtn: document.getElementById('enhance-btn'),
  errorMsg: document.getElementById('error-msg'),

  // Auto-fill fields
  afName: document.getElementById('af-name'),
  afEmail: document.getElementById('af-email'),
  afPhone: document.getElementById('af-phone'),
  afLocation: document.getElementById('af-location'),
  afLinkedin: document.getElementById('af-linkedin'),
  afGithub: document.getElementById('af-github'),
  afSkills: document.getElementById('af-skills'),
  afSummary: document.getElementById('af-summary'),
  afExpCount: document.getElementById('af-exp-count'),
  afEduCount: document.getElementById('af-edu-count'),
  afProjCount: document.getElementById('af-proj-count'),
  autoFillBtn: document.getElementById('auto-fill-btn'),
  syncFieldsBtn: document.getElementById('sync-fields-btn'),

  // Results Elements
  mncTierBadge: document.getElementById('mnc-tier-badge'),
  p1Status: document.getElementById('p1-status'),
  p2Status: document.getElementById('p2-status'),
  p3Status: document.getElementById('p3-status'),
  p4Status: document.getElementById('p4-status'),
  skillMatchPct: document.getElementById('skill-match-pct'),
  matchedSkillsList: document.getElementById('matched-skills-list'),
  missingSkillsList: document.getElementById('missing-skills-list'),
  scoreNumber: document.getElementById('score-number'),
  scoreVerdict: document.getElementById('score-verdict'),
  summaryText: document.getElementById('summary-text'),

  mFormat: document.getElementById('m-format'),
  barFormat: document.getElementById('bar-format'),
  mVerbs: document.getElementById('m-verbs'),
  barVerbs: document.getElementById('bar-verbs'),
  mImpact: document.getElementById('m-impact'),
  barImpact: document.getElementById('bar-impact'),
  mKeywords: document.getElementById('m-keywords'),
  barKeywords: document.getElementById('bar-keywords'),

  strengthsList: document.getElementById('strengths-list'),
  weaknessesList: document.getElementById('weaknesses-list'),
  sectionFeedback: document.getElementById('section-feedback'),
  bulletsList: document.getElementById('bullets-list'),
  keywordsChips: document.getElementById('keywords-chips'),
  paperDocument: document.getElementById('paper-document'),
  paperContent: document.getElementById('paper-content'),

  backBtn: document.getElementById('back-btn'),
  topBtn: document.getElementById('top-btn'),
  copyBtn: document.getElementById('copy-btn'),
  downloadMdBtn: document.getElementById('download-md-btn'),
  downloadPdfBtn: document.getElementById('download-pdf-btn'),

  createScratchBtn: document.getElementById('create-scratch-btn'),
  heroBlankBtn: document.getElementById('hero-blank-btn'),
  loadGuideTemplateBtn: document.getElementById('load-guide-template-btn'),
  newUploadNavBtn: document.getElementById('new-upload-nav-btn'),
  toolbarNewUploadBtn: document.getElementById('toolbar-new-upload-btn'),

  chatToggleBtn: document.getElementById('chat-toggle-btn'),
  chatDrawer: document.getElementById('chat-drawer'),
  chatCloseBtn: document.getElementById('chat-close-btn'),
  chatMessages: document.getElementById('chat-messages'),
  chatInput: document.getElementById('chat-input'),
  chatSendBtn: document.getElementById('chat-send-btn')
};

let currentEnhancedCvMd = '';
let lastParsedData = null;
let autoFillDirty = false;
let parseDebounceTimer = null;

function showView(view) {
  [els.inputView, els.loadingView, els.resultsView].forEach(v => v.classList.add('hidden'));
  view.classList.remove('hidden');
}

// ---- Auto-Fill Engine (Frontend <-> Backend Parser) ----
function populateAutoFillFields(parsed, detectedRole = '') {
  if (!parsed) return;
  lastParsedData = parsed;
  const c = parsed.contact || {};

  if (els.afName) els.afName.value = c.name || '';
  if (els.afEmail) els.afEmail.value = c.email || '';
  if (els.afPhone) els.afPhone.value = c.phone || '';
  if (els.afLocation) els.afLocation.value = c.location || '';
  if (els.afLinkedin) els.afLinkedin.value = c.linkedin || '';
  if (els.afGithub) els.afGithub.value = c.github || c.portfolio || '';
  if (els.afSkills) els.afSkills.value = (parsed.allSkills || []).join(', ');
  if (els.afSummary) els.afSummary.value = parsed.summary || '';

  const expTotal = (parsed.experienceEntries?.length || 0) + (parsed.internshipEntries?.length || 0);
  const eduTotal = parsed.educationEntries?.length || 0;
  const projTotal = parsed.projectEntries?.length || 0;

  if (els.afExpCount) els.afExpCount.textContent = `Experience: ${expTotal}`;
  if (els.afEduCount) els.afEduCount.textContent = `Education: ${eduTotal}`;
  if (els.afProjCount) els.afProjCount.textContent = `Projects: ${projTotal}`;

  if (els.targetRole && !els.targetRole.value.trim() && detectedRole) {
    els.targetRole.value = detectedRole;
  }

  autoFillDirty = false;
}

function clearAutoFillFields() {
  [els.afName, els.afEmail, els.afPhone, els.afLocation, els.afLinkedin, els.afGithub, els.afSkills, els.afSummary].forEach(el => {
    if (el) el.value = '';
  });
  if (els.afExpCount) els.afExpCount.textContent = 'Experience: 0';
  if (els.afEduCount) els.afEduCount.textContent = 'Education: 0';
  if (els.afProjCount) els.afProjCount.textContent = 'Projects: 0';
  lastParsedData = null;
  autoFillDirty = false;
}

async function autoFillFromText(showNotification = false) {
  const text = els.cvText ? els.cvText.value.trim() : '';
  if (!text) {
    clearAutoFillFields();
    return;
  }

  try {
    const res = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cvText: text })
    });
    if (!res.ok) return;
    const data = await res.json();
    populateAutoFillFields(data.parsed, data.detectedRole);
    if (showNotification) {
      showToast('Auto-filled details from resume text.');
    }
  } catch (err) {
    console.warn('Auto-parse error:', err);
  }
}

function syncFieldsToResumeText() {
  if (!els.cvText) return;
  const name = els.afName?.value.trim() || 'YOUR FULL NAME';
  const contactParts = [
    els.afLocation?.value.trim(),
    els.afEmail?.value.trim(),
    els.afPhone?.value.trim(),
    els.afLinkedin?.value.trim(),
    els.afGithub?.value.trim()
  ].filter(Boolean);

  const summary = els.afSummary?.value.trim();
  const skills = els.afSkills?.value.trim();

  const existing = lastParsedData || {};
  const blocks = [];
  blocks.push(name.toUpperCase());
  if (contactParts.length > 0) blocks.push(contactParts.join(' | '));
  blocks.push('');

  if (summary) {
    blocks.push('PROFESSIONAL SUMMARY');
    blocks.push(summary);
    blocks.push('');
  }

  if (skills) {
    blocks.push('TECHNICAL SKILLS');
    blocks.push(skills);
    blocks.push('');
  }

  if (existing.experience && existing.experience.length > 0) {
    blocks.push('PROFESSIONAL EXPERIENCE');
    blocks.push(...existing.experience);
    blocks.push('');
  }

  if (existing.internships && existing.internships.length > 0) {
    blocks.push('INTERNSHIPS');
    blocks.push(...existing.internships);
    blocks.push('');
  }

  if (existing.projects && existing.projects.length > 0) {
    blocks.push('PROJECTS');
    blocks.push(...existing.projects);
    blocks.push('');
  }

  if (existing.education && existing.education.length > 0) {
    blocks.push('EDUCATION');
    blocks.push(...existing.education);
    blocks.push('');
  }

  if (existing.certifications && existing.certifications.length > 0) {
    blocks.push('CERTIFICATIONS');
    blocks.push(...existing.certifications);
    blocks.push('');
  }

  els.cvText.value = blocks.join('\n').trim();
  autoFillDirty = false;
  updateEditorStats();
  showToast('Synced structured details into resume editor.');
}

[els.afName, els.afEmail, els.afPhone, els.afLocation, els.afLinkedin, els.afGithub, els.afSkills, els.afSummary].forEach(el => {
  if (el) {
    el.addEventListener('input', () => {
      autoFillDirty = true;
    });
  }
});

if (els.autoFillBtn) {
  els.autoFillBtn.addEventListener('click', () => autoFillFromText(true));
}

if (els.syncFieldsBtn) {
  els.syncFieldsBtn.addEventListener('click', syncFieldsToResumeText);
}

// ---- Blank Resume, Starter Template & File Upload ----
function createBlankResumeSheet() {
  els.cvText.value = '';
  els.targetRole.value = '';
  els.jobDesc.value = '';
  els.errorMsg.textContent = '';
  els.uploadStatus.textContent = 'Blank resume ready.';
  clearAutoFillFields();
  showView(els.inputView);
  els.cvText.focus();
  updateEditorStats();
}

function loadStarterTemplate() {
  els.cvText.value = GUIDED_STARTER_TEMPLATE;
  els.targetRole.value = '';
  els.jobDesc.value = '';
  els.errorMsg.textContent = '';
  els.uploadStatus.textContent = 'Loaded ATS starter template.';
  showView(els.inputView);
  updateEditorStats();
  autoFillFromText(false);
}

function triggerNewUpload() {
  els.uploadStatus.textContent = '';
  els.errorMsg.textContent = '';
  showView(els.inputView);
  els.cvFile.click();
}

if (els.createScratchBtn) els.createScratchBtn.addEventListener('click', createBlankResumeSheet);
if (els.heroBlankBtn) els.heroBlankBtn.addEventListener('click', createBlankResumeSheet);
if (els.loadGuideTemplateBtn) els.loadGuideTemplateBtn.addEventListener('click', loadStarterTemplate);
if (els.newUploadNavBtn) els.newUploadNavBtn.addEventListener('click', triggerNewUpload);
if (els.toolbarNewUploadBtn) els.toolbarNewUploadBtn.addEventListener('click', triggerNewUpload);

const clearCanvasBtn = document.getElementById('clear-canvas-btn');
if (clearCanvasBtn) clearCanvasBtn.addEventListener('click', createBlankResumeSheet);

// ---- Section Inserter & Formatting Toolbar ----
const SECTION_TEMPLATES = {
  contact: `[YOUR FULL NAME]\n[City, State] | [Your Email] | [Your Phone] | [LinkedIn URL]\n\n`,
  summary: `PROFESSIONAL SUMMARY\n[Role Title] with experience in [Core Domain], delivering measurable results using [Key Skills].\n\n`,
  exp: `PROFESSIONAL EXPERIENCE\n[Job Title] — [Company Name] | [City, State] ([Dates])\n- Accomplished [X], as measured by [Y], by doing [Z]\n\n`,
  xyz: `- Accomplished [X], as measured by [Y], by doing [Z]\n`,
  skills: `TECHNICAL SKILLS\n- Languages & Stack: \n- Tools & Platforms: \n\n`,
  edu: `EDUCATION\n[Degree Name] — [University Name] ([Graduation Year])\n\n`,
  projects: `PROJECTS\n[Project Name] — [Tech Stack] ([Year])\n- Built and deployed [feature], resulting in [measurable outcome]\n\n`
};

function insertTextAtCursor(textarea, textToInsert) {
  if (!textarea) return;
  textarea.focus();
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const val = textarea.value;
  const prefix = (start > 0 && val.charAt(start - 1) !== '\n' && !textToInsert.startsWith('\n')) ? '\n' : '';
  const insertContent = prefix + textToInsert;
  textarea.value = val.substring(0, start) + insertContent + val.substring(end);
  const newPos = start + insertContent.length;
  textarea.selectionStart = newPos;
  textarea.selectionEnd = newPos;
  updateEditorStats();
}

document.querySelectorAll('.editor-toolbar-suite .tool-btn[data-tool]').forEach(btn => {
  btn.addEventListener('click', () => {
    const tKey = btn.dataset.tool;
    if (SECTION_TEMPLATES[tKey]) insertTextAtCursor(els.cvText, SECTION_TEMPLATES[tKey]);
  });
});

document.querySelectorAll('.editor-toolbar-suite .fmt-btn[data-fmt]').forEach(btn => {
  btn.addEventListener('click', () => {
    const fmt = btn.dataset.fmt;
    const textarea = els.cvText;
    const selected = textarea.value.substring(textarea.selectionStart, textarea.selectionEnd);
    if (fmt === 'bold') insertTextAtCursor(textarea, `**${selected || 'bold text'}**`);
    else if (fmt === 'bullet') insertTextAtCursor(textarea, `- ${selected || 'Achievement bullet'}`);
    else if (fmt === 'h2') insertTextAtCursor(textarea, `\n## ${selected || 'SECTION TITLE'}\n`);
  });
});

function updateEditorStats() {
  const text = els.cvText ? els.cvText.value.trim() : '';
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
  const bullets = text ? text.split('\n').filter(l => /^[-•*]\s/.test(l.trim())).length : 0;
  const metrics = text ? (text.match(/\d+%|\$\d+|\d+\+|\d+x|\d+\s*(?:years?|users?|ms)/gi) || []).length : 0;

  const statWords = document.getElementById('stat-words');
  const statBullets = document.getElementById('stat-bullets');
  const statMetrics = document.getElementById('stat-metrics');
  if (statWords) statWords.textContent = `Words: ${words}`;
  if (statBullets) statBullets.textContent = `Bullets: ${bullets}`;
  if (statMetrics) statMetrics.textContent = `Metrics: ${metrics}`;
}

if (els.cvText) {
  els.cvText.addEventListener('input', () => {
    updateEditorStats();
    clearTimeout(parseDebounceTimer);
    parseDebounceTimer = setTimeout(() => autoFillFromText(false), 500);
  });
  els.cvText.addEventListener('paste', () => {
    setTimeout(() => {
      updateEditorStats();
      autoFillFromText(true);
    }, 50);
  });
}

// ---- Presets Loader ----
document.querySelectorAll('.preset-chip[data-preset]').forEach(chip => {
  chip.addEventListener('click', () => {
    const pKey = chip.dataset.preset;
    if (PRESETS[pKey]) {
      els.cvText.value = PRESETS[pKey].text;
      els.targetRole.value = PRESETS[pKey].role;
      els.jobDesc.value = PRESETS[pKey].job;
      els.errorMsg.textContent = '';
      els.uploadStatus.textContent = `Loaded sample: ${PRESETS[pKey].role}`;
      updateEditorStats();
      autoFillFromText(false);
    }
  });
});

// ---- File Upload & Drop Zone ----
if (els.browseBtn) {
  els.browseBtn.addEventListener('click', e => {
    e.stopPropagation();
    els.cvFile.click();
  });
}

if (els.dropZone) {
  els.dropZone.addEventListener('click', () => els.cvFile.click());

  ['dragenter', 'dragover'].forEach(evt => {
    els.dropZone.addEventListener(evt, e => {
      e.preventDefault();
      els.dropZone.classList.add('dragover');
    });
  });

  ['dragleave', 'drop'].forEach(evt => {
    els.dropZone.addEventListener(evt, e => {
      e.preventDefault();
      els.dropZone.classList.remove('dragover');
    });
  });

  els.dropZone.addEventListener('drop', e => {
    const dt = e.dataTransfer;
    if (dt && dt.files && dt.files.length) handleFileUpload(dt.files[0]);
  });
}

els.cvFile.addEventListener('change', () => {
  if (els.cvFile.files.length) handleFileUpload(els.cvFile.files[0]);
});

async function handleFileUpload(file) {
  els.uploadStatus.textContent = `Extracting and parsing ${file.name}...`;
  const formData = new FormData();
  formData.append('cvFile', file);

  try {
    const res = await fetch('/api/upload', { method: 'POST', body: formData });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Upload failed');

    els.cvText.value = data.text.trim();
    els.uploadStatus.textContent = `Loaded and auto-filled from ${file.name}`;
    els.errorMsg.textContent = '';
    updateEditorStats();

    if (data.parsed) {
      populateAutoFillFields(data.parsed, data.detectedRole);
    } else {
      await autoFillFromText(false);
    }
    showToast(`Extracted details from ${file.name}.`);
  } catch (err) {
    els.uploadStatus.textContent = '';
    els.errorMsg.textContent = err.message;
  }
}

// ---- Enhance Flow ----
els.enhanceBtn.addEventListener('click', async () => {
  if (autoFillDirty) {
    syncFieldsToResumeText();
  }

  const cvText = els.cvText.value.trim();
  els.errorMsg.textContent = '';

  if (cvText.length < 5) {
    els.errorMsg.textContent = 'Please upload a resume file or enter your resume details first.';
    return;
  }

  showView(els.loadingView);

  const steps = [
    'Parsing contact, experience, and education sections...',
    'Matching technical skills and job keywords...',
    'Evaluating action verbs and quantified metrics...',
    'Generating single-column ATS resume preview...'
  ];
  let stepIdx = 0;
  const interval = setInterval(() => {
    stepIdx = (stepIdx + 1) % steps.length;
    els.loadingStep.textContent = steps[stepIdx];
  }, 550);

  try {
    const res = await fetch('/api/enhance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        cvText,
        targetRole: els.targetRole.value.trim(),
        jobDescription: els.jobDesc.value.trim()
      })
    });

    clearInterval(interval);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Analysis failed.');

    renderResults(data);
    showView(els.resultsView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    clearInterval(interval);
    showView(els.inputView);
    els.errorMsg.textContent = err.message;
  }
});

// ---- Render Results ----
function renderResults(data) {
  const score = data.overall_score ?? 0;
  els.scoreNumber.textContent = score;

  if (els.mncTierBadge) {
    els.mncTierBadge.textContent = data.mnc_tier || (score >= 85 ? 'Strong ATS Match' : score >= 70 ? 'Competitive ATS Candidate' : 'Needs ATS Improvement');
  }

  if (score >= 85) els.scoreVerdict.textContent = 'STRONG ATS MATCH';
  else if (score >= 70) els.scoreVerdict.textContent = 'COMPETITIVE';
  else els.scoreVerdict.textContent = 'NEEDS OPTIMIZATION';

  const pb = data.priority_breakdown || {};
  if (els.p1Status && pb.priority_1_skills) els.p1Status.textContent = pb.priority_1_skills.status || '';
  if (els.p2Status && pb.priority_2_experience) els.p2Status.textContent = pb.priority_2_experience.status || '';
  if (els.p3Status && pb.priority_3_education) els.p3Status.textContent = pb.priority_3_education.status || '';
  if (els.p4Status && pb.priority_4_parsability) els.p4Status.textContent = pb.priority_4_parsability.status || '';

  const bd = data.ats_breakdown || { formatting: 0, impact: 0, action_verbs: 0, keywords: 0 };
  els.mFormat.textContent = `${bd.formatting}%`;
  els.barFormat.style.width = `${bd.formatting}%`;

  const eduScore = pb.priority_3_education?.score ?? bd.action_verbs;
  els.mVerbs.textContent = `${eduScore}%`;
  els.barVerbs.style.width = `${eduScore}%`;

  const expScore = pb.priority_2_experience?.score ?? bd.impact;
  els.mImpact.textContent = `${expScore}%`;
  els.barImpact.style.width = `${expScore}%`;

  const skillScore = pb.priority_1_skills?.score ?? bd.keywords;
  els.mKeywords.textContent = `${skillScore}%`;
  els.barKeywords.style.width = `${skillScore}%`;

  const sa = data.skills_analysis || {};
  if (els.skillMatchPct) els.skillMatchPct.textContent = `${sa.skill_match_percentage ?? 0}%`;

  const matched = sa.matched_skills || [];
  if (els.matchedSkillsList) {
    els.matchedSkillsList.innerHTML = matched.length > 0
      ? matched.map(s => `<span class="chip-green">${escapeHtml(s)}</span>`).join('')
      : '<span class="chip-mono">No recognized skills detected yet</span>';
  }

  const missing = sa.missing_critical_skills || [];
  if (els.missingSkillsList) {
    els.missingSkillsList.innerHTML = missing.length === 0
      ? '<span class="chip-green">All benchmark skills covered</span>'
      : missing.map(s => `<button class="chip-missing" onclick="addSkillToResume('${escapeJs(s)}')">+ ${escapeHtml(s)}</button>`).join('');
  }

  els.summaryText.textContent = data.summary || '';
  els.strengthsList.innerHTML = (data.strengths || []).map(s => `<li>${escapeHtml(s)}</li>`).join('');
  els.weaknessesList.innerHTML = (data.weaknesses || []).map(w => `<li>${escapeHtml(w)}</li>`).join('');

  els.sectionFeedback.innerHTML = (data.section_feedback || []).map(sf => `
    <div class="feedback-item">
      <strong>${escapeHtml(sf.section)}</strong>
      <p>${escapeHtml(sf.feedback)}</p>
    </div>
  `).join('');

  const rewrites = data.bullet_rewrites || [];
  els.bulletsList.innerHTML = rewrites.length > 0
    ? rewrites.map((b, i) => `
      <div class="bullet-card-mono">
        <span class="bullet-badge orig">Original #${i + 1}</span>
        <p class="bullet-text orig-text">${escapeHtml(b.original)}</p>
        <span class="bullet-badge improved">ATS Suggested Rewrite</span>
        <p class="bullet-text imp-text">
          ${escapeHtml(b.improved)}
          <button class="btn-outline" style="margin-left: 8px; padding: 2px 8px; font-size: 11px;" onclick="copySingleBullet(this, '${escapeJs(b.improved)}')">Copy</button>
        </p>
        <div class="bullet-why-box">${escapeHtml(b.why)}</div>
      </div>
    `).join('')
    : '<div class="card-mono"><p>No experience bullets found to rewrite. Add bullet points starting with "-" under Professional Experience.</p></div>';

  els.keywordsChips.innerHTML = (data.keyword_suggestions || []).map(k => `<span class="chip-mono">${escapeHtml(k)}</span>`).join('');

  currentEnhancedCvMd = data.enhanced_cv_markdown || '';
  els.paperContent.innerHTML = markdownToHtml(currentEnhancedCvMd);

  renderRoleRecommendations(data);
  renderSectionRecommendations(data);
  renderParsedSections(data);
}

function renderRoleRecommendations(data) {
  const recs = data.role_recommendations;
  const roleBanner = document.getElementById('role-recommendations-banner');
  const targetGapCard = document.getElementById('target-role-gap-card');

  if (recs && recs.best_role) {
    const best = recs.best_role;
    const bestTitleEl = document.getElementById('best-role-title');
    const bestScoreEl = document.getElementById('best-role-match-pct');
    const bestReasonEl = document.getElementById('best-role-reason');
    const bestMissingTag = document.getElementById('best-role-name-tag');
    const bestMissingChips = document.getElementById('best-role-missing-chips');
    const recCards = document.getElementById('recommended-roles-cards');

    if (bestTitleEl) bestTitleEl.textContent = best.title;
    if (bestScoreEl) bestScoreEl.textContent = `${best.match_percentage}%`;
    if (bestReasonEl) bestReasonEl.textContent = best.reason;
    if (bestMissingTag) bestMissingTag.textContent = best.title;

    if (bestMissingChips) {
      const missing = best.missing_skills_to_100_pct || [];
      bestMissingChips.innerHTML = missing.length === 0
        ? '<span class="chip-green">Full benchmark skill coverage</span>'
        : missing.map(s => `<button class="chip-missing" onclick="addSkillToResume('${escapeJs(s)}')">+ ${escapeHtml(s)}</button>`).join('');
    }

    if (recCards && recs.recommended_roles) {
      recCards.innerHTML = recs.recommended_roles.map((r, i) => `
        <div class="role-card-mini ${i === 0 ? 'top-match' : ''}">
          <div class="role-card-top">
            <span class="role-card-rank">#${i + 1} ${i === 0 ? 'Best Fit' : 'Match'}</span>
            <strong class="role-card-pct">${r.matchPercentage}%</strong>
          </div>
          <h4 class="role-card-title">${escapeHtml(r.title)}</h4>
          <p class="role-card-desc">${escapeHtml(r.description || '')}</p>
        </div>
      `).join('');
    }

    if (roleBanner) roleBanner.style.display = 'block';
  } else if (roleBanner) {
    roleBanner.style.display = 'none';
  }

  const gap = recs?.target_role_gap;
  if (gap && gap.target_role) {
    const titleTag = document.getElementById('target-role-title-tag');
    const verdictEl = document.getElementById('target-role-verdict');
    const scoreEl = document.getElementById('target-role-score');
    const matchedContainer = document.getElementById('target-matched-skills');
    const missingContainer = document.getElementById('target-missing-skills');

    if (titleTag) titleTag.textContent = gap.target_role;
    if (verdictEl) verdictEl.textContent = gap.role_gap_verdict || '';
    if (scoreEl) scoreEl.textContent = `${gap.target_role_match_score ?? 0}%`;

    if (matchedContainer) {
      const matched = gap.matched_skills_for_role || [];
      matchedContainer.innerHTML = matched.length > 0
        ? matched.map(s => `<span class="chip-green">${escapeHtml(s)}</span>`).join('')
        : '<span class="chip-mono">No matching role skills detected</span>';
    }

    if (missingContainer) {
      const missing = gap.missing_critical_skills_for_role || [];
      missingContainer.innerHTML = missing.length > 0
        ? missing.map(s => `<button class="chip-missing" onclick="addSkillToResume('${escapeJs(s)}')">+ ${escapeHtml(s)}</button>`).join('')
        : '<span class="chip-green">All target role benchmark skills covered</span>';
    }

    if (targetGapCard) targetGapCard.style.display = 'block';
  } else if (targetGapCard) {
    targetGapCard.style.display = 'none';
  }
}

function renderParsedSections(data) {
  const sec = data.parsed_sections;
  if (!sec) return;

  const cBody = document.getElementById('sec-contact-body');
  const sBody = document.getElementById('sec-summary-body');
  const eBody = document.getElementById('sec-education-body');
  const iBody = document.getElementById('sec-internships-body');
  const wBody = document.getElementById('sec-experience-body');
  const kBody = document.getElementById('sec-skills-body');
  const pBody = document.getElementById('sec-projects-body');

  if (cBody) {
    const c = sec.contact || {};
    cBody.innerHTML = `
      <div class="sec-contact-grid">
        <div><strong>Full Name:</strong> ${escapeHtml(c.name || 'Not specified')}</div>
        <div><strong>Email:</strong> ${escapeHtml(c.email || 'Not specified')}</div>
        <div><strong>Phone:</strong> ${escapeHtml(c.phone || 'Not specified')}</div>
        <div><strong>Location:</strong> ${escapeHtml(c.location || 'Not specified')}</div>
        <div><strong>LinkedIn:</strong> ${escapeHtml(c.linkedin || 'Not specified')}</div>
        <div><strong>GitHub / Portfolio:</strong> ${escapeHtml(c.github || c.portfolio || 'Not specified')}</div>
      </div>
    `;
  }

  if (sBody) {
    sBody.innerHTML = sec.summary
      ? `<p class="sec-text-content">${escapeHtml(sec.summary)}</p>`
      : '<p class="sec-empty-text">No summary section found.</p>';
  }

  if (eBody) {
    const list = sec.education || [];
    eBody.innerHTML = list.length > 0
      ? `<ul class="sec-list-items">${list.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '<p class="sec-empty-text">No education details found.</p>';
  }

  if (iBody) {
    const list = sec.internships || [];
    iBody.innerHTML = list.length > 0
      ? `<ul class="sec-list-items">${list.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '<p class="sec-empty-text">No internship entries found.</p>';
  }

  if (wBody) {
    const list = sec.experience || [];
    wBody.innerHTML = list.length > 0
      ? `<ul class="sec-list-items">${list.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>`
      : '<p class="sec-empty-text">No work experience entries found.</p>';
  }

  if (kBody) {
    const list = sec.skills || [];
    const matched = sec.allSkills || data.skills_analysis?.matched_skills || [];
    kBody.innerHTML = `
      <div class="sec-skills-wrapper">
        <div class="chip-container" style="margin-bottom: 10px;">
          ${matched.map(s => `<span class="chip-green">${escapeHtml(s)}</span>`).join('')}
        </div>
        ${list.length > 0 ? `<ul class="sec-list-items">${list.map(item => `<li>${escapeHtml(item)}</li>`).join('')}</ul>` : ''}
      </div>
    `;
  }

  if (pBody) {
    const proj = sec.projects || [];
    const cert = sec.certifications || [];
    if (proj.length === 0 && cert.length === 0) {
      pBody.innerHTML = '<p class="sec-empty-text">No projects or certifications found.</p>';
    } else {
      pBody.innerHTML = `
        <div class="sec-dual-column">
          ${proj.length > 0 ? `<div><strong>Projects:</strong><ul class="sec-list-items">${proj.map(p => `<li>${escapeHtml(p)}</li>`).join('')}</ul></div>` : ''}
          ${cert.length > 0 ? `<div style="margin-top: 10px;"><strong>Certifications:</strong><ul class="sec-list-items">${cert.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul></div>` : ''}
        </div>
      `;
    }
  }
}

let currentSectionRecommendations = [];

function renderSectionRecommendations(data) {
  const container = document.getElementById('recommended-sections-container');
  if (!container) return;

  const list = data.section_recommendations || [];
  currentSectionRecommendations = list;

  if (list.length === 0) {
    container.innerHTML = '<p class="sec-empty-text">No section suggestions generated.</p>';
    return;
  }

  container.innerHTML = list.map(rec => `
    <div class="rec-section-card">
      <div class="rec-card-header">
        <div class="rec-card-title-group">
          <h3>${escapeHtml(rec.section_title)}</h3>
          <span class="rec-status-badge">${escapeHtml(rec.status)}</span>
        </div>
        <button class="apply-rec-btn" onclick="applySectionRecommendation('${escapeJs(rec.section_id)}', '${escapeJs(rec.recommendation)}')">
          Apply to Resume
        </button>
      </div>

      <div class="rec-card-split">
        <div class="rec-col current">
          <span class="col-tag">Current Resume Content</span>
          <pre class="rec-pre">${escapeHtml(rec.current)}</pre>
        </div>
        <div class="rec-col recommended">
          <span class="col-tag highlight">ATS-Friendly Suggestion</span>
          <div class="rec-recommendation-body">${markdownToHtml(rec.recommendation)}</div>
        </div>
      </div>

      <div class="rec-tip-box">
        <strong>ATS Note:</strong> ${escapeHtml(rec.tip)}
      </div>
    </div>
  `).join('');

  const applyAllBtn = document.getElementById('apply-all-recs-btn');
  if (applyAllBtn && !applyAllBtn.dataset.bound) {
    applyAllBtn.dataset.bound = 'true';
    applyAllBtn.addEventListener('click', applyAllSectionRecommendations);
  }
}

function applySectionRecommendation(sectionId, recContent) {
  if (!els.cvText) return;
  const val = els.cvText.value.trim();

  if (val.includes(recContent.trim())) {
    showToast(`${sectionId} suggestion is already in your resume text.`);
    return;
  }

  els.cvText.value += `\n\n${recContent}`;
  updateEditorStats();
  autoFillFromText(false);
  showToast(`Applied ${sectionId} suggestion. Click "Analyze & Generate ATS Resume" to update preview.`);
}

function applyAllSectionRecommendations() {
  if (!currentEnhancedCvMd || !els.cvText) return;
  // Convert currentEnhancedCvMd to clean plain-markdown resume in editor
  els.cvText.value = currentEnhancedCvMd;
  updateEditorStats();
  autoFillFromText(false);
  showToast('Applied ATS-optimized resume structure to editor.');
}

function showToast(msg) {
  let toast = document.getElementById('ats-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'ats-toast';
    toast.className = 'ats-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3200);
}

function addSkillToResume(skill) {
  if (!els.cvText) return;
  const current = els.cvText.value;
  if (current.toLowerCase().includes(skill.toLowerCase())) {
    showToast(`"${skill}" is already in your resume.`);
    return;
  }

  if (els.afSkills) {
    const existingSkills = els.afSkills.value.trim();
    els.afSkills.value = existingSkills ? `${existingSkills}, ${skill}` : skill;
  }
  els.cvText.value = current.trim() + `\n- ${skill}`;
  updateEditorStats();
  showToast(`Added "${skill}" to resume. Re-run analysis to update score.`);
}

function copySingleBullet(btn, text) {
  navigator.clipboard.writeText(text);
  const origText = btn.textContent;
  btn.textContent = 'Copied';
  setTimeout(() => (btn.textContent = origText), 1500);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str ?? '';
  return div.innerHTML;
}

function escapeJs(str) {
  return (str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '\\"').replace(/\r?\n/g, '\\n');
}

function formatInlineMarkdown(text) {
  let safe = escapeHtml(text);
  safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/\*(.*?)\*/g, '<em>$1</em>');
  return safe;
}

function markdownToHtml(md) {
  if (!md) return '';
  const lines = md.split(/\r?\n/);
  const out = [];
  let inList = false;

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      closeList();
      continue;
    }
    if (/^---+$/.test(line)) {
      closeList();
      out.push('<hr/>');
    } else if (/^###\s+/.test(line)) {
      closeList();
      out.push(`<h3>${formatInlineMarkdown(line.replace(/^###\s+/, ''))}</h3>`);
    } else if (/^##\s+/.test(line)) {
      closeList();
      out.push(`<h2>${formatInlineMarkdown(line.replace(/^##\s+/, ''))}</h2>`);
    } else if (/^#\s+/.test(line)) {
      closeList();
      out.push(`<h1>${formatInlineMarkdown(line.replace(/^#\s+/, ''))}</h1>`);
    } else if (/^[-•*]\s+/.test(line)) {
      if (!inList) {
        out.push('<ul>');
        inList = true;
      }
      out.push(`<li>${formatInlineMarkdown(line.replace(/^[-•*]\s+/, ''))}</li>`);
    } else {
      closeList();
      out.push(`<p>${formatInlineMarkdown(line)}</p>`);
    }
  }

  closeList();
  return out.join('\n');
}

// ---- Templates & Tabs ----
document.querySelectorAll('.template-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.template-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    els.paperDocument.className = `paper-sheet tpl-${btn.dataset.tpl}`;
  });
});

function activateTab(tabId) {
  document.querySelectorAll('.tab-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.tab === tabId);
  });
  document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
  const targetTab = document.getElementById(`tab-${tabId}`);
  if (targetTab) {
    targetTab.classList.add('active');
    targetTab.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

const bannerJumpBtn = document.getElementById('banner-view-rec-sections-btn');
if (bannerJumpBtn) bannerJumpBtn.addEventListener('click', () => activateTab('rec-sections'));

const bannerPaperBtn = document.getElementById('banner-view-paper-btn');
if (bannerPaperBtn) bannerPaperBtn.addEventListener('click', () => activateTab('paper'));

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => activateTab(btn.dataset.tab));
});

els.backBtn.addEventListener('click', () => showView(els.inputView));
els.topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ---- Export Actions ----
els.copyBtn.addEventListener('click', async () => {
  await navigator.clipboard.writeText(currentEnhancedCvMd);
  els.copyBtn.textContent = 'Copied';
  setTimeout(() => (els.copyBtn.textContent = 'Copy Markdown'), 1500);
});

function getSafeResumeFilename(ext) {
  const rawName = (els.afName && els.afName.value.trim()) || (lastParsedData?.contact?.name) || 'Resume';
  const safe = rawName.replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '');
  return `${safe || 'Resume'}.${ext}`;
}

function printPaperResume() {
  const prevTitle = document.title;
  document.title = '';
  const restore = () => {
    document.title = prevTitle;
    window.removeEventListener('afterprint', restore);
  };
  window.addEventListener('afterprint', restore);
  window.print();
  setTimeout(restore, 1000);
}

els.downloadMdBtn.addEventListener('click', () => {
  const blob = new Blob([currentEnhancedCvMd], { type: 'text/markdown' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = getSafeResumeFilename('md');
  a.click();
  URL.revokeObjectURL(url);
});

function triggerPdfExport(btn) {
  const targetBtn = btn || els.downloadPdfBtn;
  const origText = targetBtn.textContent;
  targetBtn.textContent = 'Exporting...';

  const originalEl = els.paperDocument;
  const clone = originalEl.cloneNode(true);
  clone.id = 'pdf-export-temp-node';
  clone.style.position = 'fixed';
  clone.style.top = '0';
  clone.style.left = '-9999px';
  clone.style.width = '780px';
  clone.style.padding = '40px 50px';
  clone.style.backgroundColor = '#ffffff';
  clone.style.color = '#000000';
  clone.style.zIndex = '99999';
  clone.style.boxShadow = 'none';
  clone.style.border = 'none';
  document.body.appendChild(clone);

  const opt = {
    margin: [10, 10, 10, 10],
    filename: getSafeResumeFilename('pdf'),
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, logging: false, backgroundColor: '#ffffff', scrollX: 0, scrollY: 0 },
    jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
  };

  const cleanup = () => {
    const tempNode = document.getElementById('pdf-export-temp-node');
    if (tempNode && tempNode.parentNode) tempNode.parentNode.removeChild(tempNode);
  };

  if (typeof html2pdf !== 'undefined') {
    html2pdf().set(opt).from(clone).save().then(() => {
      cleanup();
      targetBtn.textContent = 'Downloaded';
      setTimeout(() => (targetBtn.textContent = origText), 1800);
    }).catch(() => {
      cleanup();
      printPaperResume();
      targetBtn.textContent = origText;
    });
  } else {
    cleanup();
    printPaperResume();
    targetBtn.textContent = origText;
  }
}

if (els.downloadPdfBtn) els.downloadPdfBtn.addEventListener('click', () => triggerPdfExport(els.downloadPdfBtn));
const directPaperPdfBtn = document.getElementById('direct-paper-pdf-btn');
if (directPaperPdfBtn) directPaperPdfBtn.addEventListener('click', () => triggerPdfExport(directPaperPdfBtn));

const printPdfBtn = document.getElementById('print-pdf-btn');
const directPrintPdfBtn = document.getElementById('direct-print-pdf-btn');
if (printPdfBtn) printPdfBtn.addEventListener('click', printPaperResume);
if (directPrintPdfBtn) directPrintPdfBtn.addEventListener('click', printPaperResume);

// ---- Pepper AI Assistant ----
els.chatToggleBtn.addEventListener('click', () => els.chatDrawer.classList.toggle('hidden'));
els.chatCloseBtn.addEventListener('click', () => els.chatDrawer.classList.add('hidden'));

document.querySelectorAll('.chat-chip').forEach(chip => {
  chip.addEventListener('click', () => sendChatMessage(chip.dataset.prompt));
});

els.chatSendBtn.addEventListener('click', () => {
  const msg = els.chatInput.value.trim();
  if (msg) {
    sendChatMessage(msg);
    els.chatInput.value = '';
  }
});

els.chatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') {
    const msg = els.chatInput.value.trim();
    if (msg) {
      sendChatMessage(msg);
      els.chatInput.value = '';
    }
  }
});

async function sendChatMessage(userText) {
  const userDiv = document.createElement('div');
  userDiv.className = 'chat-msg user';
  userDiv.textContent = userText;
  els.chatMessages.appendChild(userDiv);

  const botDiv = document.createElement('div');
  botDiv.className = 'chat-msg bot';
  botDiv.innerHTML = '<p><em>Pepper is thinking...</em></p>';
  els.chatMessages.appendChild(botDiv);
  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: userText,
        cvText: els.cvText.value.trim(),
        targetRole: els.targetRole.value.trim()
      })
    });
    const data = await res.json();
    botDiv.innerHTML = markdownToHtml(data.reply || 'Let me know if you need help refining a specific section.');
  } catch (err) {
    botDiv.innerHTML = '<p>Unable to reach Pepper. Check that the server is running.</p>';
  }

  els.chatMessages.scrollTop = els.chatMessages.scrollHeight;
}

// ---- Session Auth, Excel DB Export & Cookie Consent ----
function getCookieValue(name) {
  const match = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
  return match ? decodeURIComponent(match[1]) : null;
}

function initMainCookieBanner() {
  const banner = document.getElementById('cookie-banner');
  if (!banner) return;
  if (!getCookieValue('cookie_consent')) {
    banner.classList.remove('hidden');
  }
  const acceptBtn = document.getElementById('cookie-accept-btn');
  const essentialBtn = document.getElementById('cookie-essential-btn');
  const saveChoice = choice => {
    const maxAge = 180 * 24 * 60 * 60;
    document.cookie = `cookie_consent=${encodeURIComponent(choice)}; path=/; max-age=${maxAge}; SameSite=Lax`;
    banner.classList.add('hidden');
  };
  if (acceptBtn) acceptBtn.addEventListener('click', () => saveChoice('all'));
  if (essentialBtn) essentialBtn.addEventListener('click', () => saveChoice('essential'));
}

async function initAuthSession() {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'same-origin' });
    if (res.status === 401) {
      window.location.href = '/login';
      return;
    }
    const data = await res.json();
    const badge = document.getElementById('user-name-badge');
    if (badge && data.user?.name) {
      badge.textContent = data.user.name;
      badge.classList.remove('hidden');
    }
    const appEl = document.querySelector('.app');
    if (appEl) appEl.style.visibility = 'visible';
  } catch (err) {
    console.warn('Auth check failed:', err);
  }
}

const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' });
    window.location.href = '/login';
  });
}

initMainCookieBanner();
initAuthSession();
