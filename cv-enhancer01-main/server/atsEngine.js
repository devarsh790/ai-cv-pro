const {
  SKILL_TAXONOMY,
  ROLE_PROFILES,
  POWER_VERBS,
  GERUND_TO_PAST,
  WEAK_PHRASE_REWRITES,
  SECTION_HEADING_PATTERNS
} = require('./atsData');

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textHasSkillAlias(textLower, alias) {
  const escaped = escapeRegex(alias.toLowerCase());
  const pattern = new RegExp(`(?:^|[^a-z0-9+#.])${escaped}(?:$|[^a-z0-9+#.])`, 'i');
  return pattern.test(textLower);
}

/**
 * Detects normalized skills from the curated taxonomy using boundary-safe matching.
 */
function detectTaxonomySkills(text) {
  if (!text) return [];
  const lower = text.toLowerCase();
  const matched = [];
  const seen = new Set();

  for (const item of SKILL_TAXONOMY) {
    if (seen.has(item.name)) continue;
    const hit = item.aliases.some(alias => textHasSkillAlias(lower, alias));
    if (hit) {
      seen.add(item.name);
      matched.push(item.name);
    }
  }
  return matched;
}

/**
 * Extracts explicit skill tokens listed in a Skills section (preserving user's custom tools/skills).
 */
function extractExplicitSkillTokens(skillLines) {
  const tokens = [];
  const seen = new Set();

  for (const rawLine of skillLines) {
    let line = rawLine.replace(/^[-•*]\s*/, '').trim();
    // Strip category prefix like "Languages & Frameworks:"
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 35) {
      line = line.slice(colonIdx + 1).trim();
    }
    const parts = line.split(/[,|•;/]+/).map(s => s.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.length >= 2 && part.length <= 45 && !seen.has(part.toLowerCase())) {
        seen.add(part.toLowerCase());
        tokens.push(part);
      }
    }
  }
  return tokens;
}

const DATE_RANGE_REGEX = /(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b)\s*(?:[-–—to]+\s*(?:present|current|now|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b))?/i;

function isBulletLine(line) {
  return /^[-•*▪◦‣]\s+/.test(line);
}

function stripBulletPrefix(line) {
  return line.replace(/^[-•*▪◦‣]\s+/, '').trim();
}

function isContactMetadataLine(line) {
  return (
    /@/.test(line) ||
    /linkedin\.com|github\.com|https?:\/\//i.test(line) ||
    /(\+?\d[\d\s().-]{7,}\d)/.test(line) ||
    /\|/.test(line) && line.length < 110
  );
}

function detectHeading(line) {
  const clean = line.replace(/^#+\s*/, '').trim();
  for (const [section, regex] of Object.entries(SECTION_HEADING_PATTERNS)) {
    if (regex.test(clean)) {
      return { section, inlineContent: '' };
    }
  }
  // Handle inline headings like "Summary: Experienced engineer..." or "Skills: React, Node"
  const inlineMatch = clean.match(/^([A-Za-z\s&/]+):\s+(.+)$/);
  if (inlineMatch && inlineMatch[1].length <= 32) {
    const headingPart = inlineMatch[1].trim();
    for (const [section, regex] of Object.entries(SECTION_HEADING_PATTERNS)) {
      if (regex.test(headingPart)) {
        return { section, inlineContent: inlineMatch[2].trim() };
      }
    }
  }
  return null;
}

/**
 * Parses entry blocks (Experience, Internships, Projects, Education) into structured items.
 */
function parseStructuredEntries(lines) {
  const entries = [];
  let current = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line === '---') continue;

    if (isBulletLine(line)) {
      const bulletText = stripBulletPrefix(line);
      if (!current) {
        current = { header: '', dates: '', bullets: [bulletText] };
      } else {
        current.bullets.push(bulletText);
      }
    } else {
      const hasDate = DATE_RANGE_REGEX.test(line);
      const hasSeparator = /[—–|@-]/.test(line);
      // Treat as new entry header if we have no current entry, or current already has bullets,
      // or this line looks like a distinct role/degree header with dates or separators.
      if (!current || current.bullets.length > 0 || (current.header && (hasDate || hasSeparator))) {
        if (current) entries.push(current);
        const dateMatch = line.match(DATE_RANGE_REGEX);
        current = {
          header: line,
          dates: dateMatch ? dateMatch[0] : '',
          bullets: []
        };
      } else {
        // Continuation of header (e.g., company/date on the second line after title)
        current.header = current.header ? `${current.header} | ${line}` : line;
        if (!current.dates) {
          const dateMatch = line.match(DATE_RANGE_REGEX);
          if (dateMatch) current.dates = dateMatch[0];
        }
      }
    }
  }
  if (current) entries.push(current);
  return entries;
}

/**
 * Full Resume Auto-Parser: accurately extracts all candidate details from raw CV text.
 */
function parseCvDetails(cvText) {
  const rawLines = (cvText || '').split(/\r?\n/).map(l => l.trim());
  const lines = rawLines.filter(l => l.length > 0 && l !== '---');

  const contact = {
    name: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    portfolio: ''
  };

  // Extract contact metadata across top lines (first 8 lines) and full text fallback
  const topBlock = lines.slice(0, 8).join('\n');

  const emailMatch = cvText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) contact.email = emailMatch[0];

  const phoneMatch = cvText.match(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,4}\)?[\s.-]?)\d{3,4}[\s.-]?\d{3,4}/);
  if (phoneMatch && phoneMatch[0].replace(/\D/g, '').length >= 7) {
    contact.phone = phoneMatch[0].trim();
  }

  const linkedinMatch = cvText.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[a-zA-Z0-9_-]+/i);
  if (linkedinMatch) contact.linkedin = linkedinMatch[0].replace(/^https?:\/\//i, '');

  const githubMatch = cvText.match(/(?:https?:\/\/)?(?:www\.)?github\.com\/[a-zA-Z0-9_-]+/i);
  if (githubMatch) contact.github = githubMatch[0].replace(/^https?:\/\//i, '');

  const urlMatches = cvText.match(/https?:\/\/[^\s|,)]+/gi) || [];
  const otherUrl = urlMatches.find(u => !/linkedin\.com|github\.com/i.test(u));
  if (otherUrl) contact.portfolio = otherUrl;

  // Location extraction from top block
  const locPatterns = [
    /\b([A-Z][a-zA-Z.\s-]{1,25},\s*[A-Z]{2})\b/,
    /\b([A-Z][a-zA-Z.\s-]{1,25},\s*(?:India|USA|United States|UK|United Kingdom|Canada|Germany|Australia|Singapore|UAE|Remote))\b/i,
    /\bRemote\b/i
  ];
  for (const pat of locPatterns) {
    const m = topBlock.match(pat);
    if (m) {
      contact.location = m[1] ? m[1].trim() : m[0].trim();
      break;
    }
  }

  // Name extraction: first non-empty line that is not a generic heading or contact metadata
  for (let i = 0; i < Math.min(4, lines.length); i++) {
    const candidate = lines[i].replace(/^#+\s*/, '').trim();
    if (
      candidate.length >= 2 &&
      candidate.length <= 55 &&
      !/^(resume|curriculum vitae|cv)$/i.test(candidate) &&
      !detectHeading(candidate) &&
      !candidate.includes('@') &&
      !/https?:\/\/|linkedin\.com|github\.com/i.test(candidate) &&
      !/^\+?\d[\d\s().-]{6,}$/.test(candidate)
    ) {
      // Handle "Name | Role" or "Name - City" on first line
      const firstSegment = candidate.split(/\s+[|•]\s+/)[0].trim();
      if (firstSegment.split(/\s+/).length <= 5) {
        contact.name = firstSegment;
        break;
      }
    }
  }

  // Section splitting
  const sections = {
    header: [],
    summary: [],
    skills: [],
    experience: [],
    internships: [],
    education: [],
    projects: [],
    certifications: []
  };

  let currentSection = 'header';
  for (const line of lines) {
    const heading = detectHeading(line);
    if (heading) {
      currentSection = heading.section;
      if (heading.inlineContent) {
        sections[currentSection].push(heading.inlineContent);
      }
      continue;
    }

    if (currentSection === 'header') {
      const cleanLine = line.replace(/^#+\s*/, '').trim();
      if (cleanLine === contact.name || isContactMetadataLine(cleanLine)) {
        sections.header.push(cleanLine);
      } else if (!contact.headline && cleanLine.length < 70 && !isBulletLine(cleanLine) && lines.indexOf(line) <= 2) {
        contact.headline = cleanLine;
      } else {
        // Treat pre-heading descriptive text as summary
        sections.summary.push(cleanLine);
      }
    } else {
      sections[currentSection].push(line);
    }
  }

  const experienceEntries = parseStructuredEntries(sections.experience);
  const internshipEntries = parseStructuredEntries(sections.internships);
  const educationEntries = parseStructuredEntries(sections.education);
  const projectEntries = parseStructuredEntries(sections.projects);

  const detectedSkills = detectTaxonomySkills(cvText);
  const explicitSkills = extractExplicitSkillTokens(sections.skills);
  const allSkills = Array.from(new Set([...detectedSkills, ...explicitSkills]));

  const summaryText = sections.summary.join(' ').replace(/\s+/g, ' ').trim();

  return {
    contact,
    summary: summaryText,
    education: sections.education,
    educationEntries,
    internships: sections.internships,
    internshipEntries,
    experience: sections.experience,
    experienceEntries,
    skills: sections.skills,
    explicitSkills,
    detectedSkills,
    allSkills,
    projects: sections.projects,
    projectEntries,
    certifications: sections.certifications
  };
}

/**
 * Evaluates candidate skills and text against trained role profiles.
 */
function evaluateRoles(cvText, detectedSkills, targetRole = '') {
  const cvLower = (cvText || '').toLowerCase();
  const skillSet = new Set(detectedSkills.map(s => s.toLowerCase()));

  const scored = ROLE_PROFILES.map(profile => {
    const matchedCore = profile.coreSkills.filter(s => skillSet.has(s.toLowerCase()) || textHasSkillAlias(cvLower, s));
    const matchedPref = profile.preferredSkills.filter(s => skillSet.has(s.toLowerCase()) || textHasSkillAlias(cvLower, s));
    const missingCore = profile.coreSkills.filter(s => !matchedCore.includes(s));
    const missingPref = profile.preferredSkills.filter(s => !matchedPref.includes(s));

    const maxWeight = profile.coreSkills.length * 2 + profile.preferredSkills.length;
    const earnedWeight = matchedCore.length * 2 + matchedPref.length;
    let matchPercentage = Math.round((earnedWeight / Math.max(1, maxWeight)) * 100);

    // Bonus if title keywords appear directly in CV text
    const titleWords = profile.title.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const titleHitCount = titleWords.filter(w => cvLower.includes(w)).length;
    if (titleHitCount >= 2) matchPercentage = Math.min(99, matchPercentage + 8);

    return {
      title: profile.title,
      category: profile.category,
      matchPercentage,
      matchedSkills: [...matchedCore, ...matchedPref],
      missingSkills: [...missingCore, ...missingPref],
      missingCore,
      summaryFocus: profile.summaryFocus,
      description: profile.description
    };
  });

  scored.sort((a, b) => b.matchPercentage - a.matchPercentage);
  const bestRole = scored[0];
  const recommendedRoles = scored.slice(0, 3);

  let targetRoleGap = null;
  if (targetRole && targetRole.trim()) {
    const trLower = targetRole.trim().toLowerCase();
    const matchedProfile =
      ROLE_PROFILES.find(p => p.title.toLowerCase() === trLower) ||
      ROLE_PROFILES.find(p => p.title.toLowerCase().includes(trLower) || trLower.includes(p.title.toLowerCase().split(' ')[0])) ||
      {
        title: targetRole.trim(),
        coreSkills: ['Project Management', 'Communication', 'Problem Solving', 'Data Analysis'],
        preferredSkills: ['Agile', 'Strategic Planning', 'Stakeholder Management']
      };

    const allTargetSkills = [...matchedProfile.coreSkills, ...matchedProfile.preferredSkills];
    const targetMatched = allTargetSkills.filter(s => skillSet.has(s.toLowerCase()) || textHasSkillAlias(cvLower, s));
    const targetMissing = allTargetSkills.filter(s => !targetMatched.includes(s));
    const coreHits = matchedProfile.coreSkills.filter(s => targetMatched.includes(s)).length;
    const prefHits = matchedProfile.preferredSkills.filter(s => targetMatched.includes(s)).length;
    const score = Math.round(
      ((coreHits * 2 + prefHits) / Math.max(1, matchedProfile.coreSkills.length * 2 + matchedProfile.preferredSkills.length)) * 100
    );

    targetRoleGap = {
      target_role: targetRole.trim(),
      target_role_match_score: score,
      matched_skills_for_role: targetMatched,
      missing_critical_skills_for_role: targetMissing.slice(0, 8),
      role_gap_verdict: targetMissing.length > 0
        ? `Matched ${targetMatched.length} of ${allTargetSkills.length} benchmark skills for ${targetRole.trim()}. Adding missing competencies you possess will improve ATS ranking.`
        : `Strong skill coverage across all benchmark competencies for ${targetRole.trim()}.`
    };
  }

  return {
    best_role: {
      title: bestRole.title,
      match_percentage: bestRole.matchPercentage,
      reason: bestRole.matchedSkills.length > 0
        ? `Strongest alignment with ${bestRole.title} based on ${bestRole.matchedSkills.length} detected skills (${bestRole.matchedSkills.slice(0, 6).join(', ')}).`
        : `Closest profile match based on document structure. Add specific technical skills to improve accuracy.`,
      matched_skills: bestRole.matchedSkills,
      missing_skills_to_100_pct: bestRole.missingSkills.slice(0, 6),
      summaryFocus: bestRole.summaryFocus
    },
    recommended_roles: recommendedRoles,
    target_role_gap: targetRoleGap
  };
}

const METRIC_REGEX = /\b\d+(?:\.\d+)?%|\$\d[\d,.]*[kmb]?|\b\d+(?:\.\d+)?x\b|\b\d{1,3}(?:,\d{3})+\+?|\b\d+\+\s*(?:years?|users?|clients?|customers?|projects?|engineers?|team|ms|requests?|apis?|microservices?)\b/i;

function rewriteBulletGoogleXyz(rawBullet, idx) {
  const cleanB = stripBulletPrefix(rawBullet);
  if (!cleanB) return null;

  let improved = cleanB;
  const reasons = [];

  // 1. Replace weak leading phrase if matched
  let replacedWeak = false;
  const gerundLeadMatch = improved.match(/^(?:worked on|helped (?:with|in)|responsible for|assisted (?:with|in))\s+([a-z]+ing)\b/i);
  if (gerundLeadMatch && GERUND_TO_PAST[gerundLeadMatch[1].toLowerCase()]) {
    const pastVerb = GERUND_TO_PAST[gerundLeadMatch[1].toLowerCase()];
    improved = improved.replace(gerundLeadMatch[0], pastVerb).replace(/\s{2,}/g, ' ').trim();
    reasons.push(`Converted passive "${gerundLeadMatch[0]}" phrasing to direct action verb "${pastVerb}".`);
    replacedWeak = true;
  }

  if (!replacedWeak) {
    for (const rule of WEAK_PHRASE_REWRITES) {
      if (rule.pattern.test(improved)) {
        improved = improved.replace(rule.pattern, rule.replacement).replace(/\s{2,}/g, ' ').trim();
        reasons.push(rule.reason);
        replacedWeak = true;
        break;
      }
    }
  }

  // 2. Ensure strong leading action verb
  if (!replacedWeak) {
    const firstWord = improved.split(/\s+/)[0].replace(/[^a-zA-Z]/g, '');
    const startsWithStrongVerb =
      POWER_VERBS.some(v => v.toLowerCase() === firstWord.toLowerCase()) ||
      /ed$/i.test(firstWord);
    if (!startsWithStrongVerb) {
      const chosenVerb = POWER_VERBS[idx % POWER_VERBS.length];
      improved = `${chosenVerb} ${improved.charAt(0).toLowerCase() + improved.slice(1)}`;
      reasons.push(`Prefixed bullet with action verb "${chosenVerb}".`);
    } else {
      reasons.push(`Retained strong opening verb "${firstWord}".`);
    }
  }

  // Capitalize first char & clean trailing period
  improved = improved.charAt(0).toUpperCase() + improved.slice(1);
  improved = improved.replace(/\.+$/, '');

  // 3. Check for quantified metric (Google XYZ [Y])
  const hasMetric = METRIC_REGEX.test(improved);
  if (!hasMetric) {
    improved = `${improved}, achieving measurable improvement [add metric, e.g., +20% efficiency or -30% latency]`;
    reasons.push('Added measurable result prompt for Google XYZ [Y] impact.');
  } else {
    reasons.push('Preserved existing quantified metric.');
  }

  return {
    original: cleanB,
    improved,
    hasMetric,
    why: reasons.join(' ')
  };
}

/**
 * Builds an authentic, 100% ATS-friendly single-column Markdown resume from the user's parsed details.
 */
function buildAtsResumeMarkdown(parsed, targetRole, roleRecs, bulletRewrites) {
  const name = (parsed.contact.name || 'CANDIDATE NAME').toUpperCase();
  const roleHeader = targetRole || parsed.contact.headline || roleRecs.best_role?.title || '';

  const contactParts = [
    parsed.contact.location,
    parsed.contact.email,
    parsed.contact.phone,
    parsed.contact.linkedin,
    parsed.contact.github,
    parsed.contact.portfolio
  ].filter(Boolean);

  const lines = [];
  lines.push(`# ${name}`);
  if (roleHeader) lines.push(`**${roleHeader}**`);
  if (contactParts.length > 0) lines.push(contactParts.join(' | '));
  lines.push('');
  lines.push('---');
  lines.push('');

  // Professional Summary
  lines.push('## PROFESSIONAL SUMMARY');
  if (parsed.summary) {
    lines.push(parsed.summary);
  } else {
    const topSkills = parsed.allSkills.slice(0, 5).join(', ');
    const focus = roleRecs.best_role?.summaryFocus || 'delivering reliable solutions and measurable outcomes';
    lines.push(
      `Detail-oriented ${roleHeader || 'Professional'} specializing in ${focus}${topSkills ? `, with hands-on expertise in ${topSkills}` : ''}.`
    );
  }
  lines.push('');

  // Skills grouped cleanly by taxonomy category
  lines.push('## TECHNICAL SKILLS');
  if (parsed.allSkills.length > 0) {
    const byCategory = {};
    for (const skill of parsed.allSkills) {
      const found = SKILL_TAXONOMY.find(t => t.name.toLowerCase() === skill.toLowerCase());
      const cat = found ? found.category : 'Additional Tools';
      if (!byCategory[cat]) byCategory[cat] = [];
      if (!byCategory[cat].includes(skill)) byCategory[cat].push(skill);
    }
    for (const [cat, items] of Object.entries(byCategory)) {
      lines.push(`- **${cat}:** ${items.join(', ')}`);
    }
  } else if (parsed.skills.length > 0) {
    parsed.skills.forEach(s => lines.push(`- ${stripBulletPrefix(s)}`));
  } else {
    lines.push('- Add core technical and domain skills aligned with the target role.');
  }
  lines.push('');

  // Professional Experience (preserving all user companies, titles, dates, and upgrading bullets)
  if (parsed.experienceEntries.length > 0) {
    lines.push('## PROFESSIONAL EXPERIENCE');
    const rewriteMap = new Map(bulletRewrites.map(b => [b.original, b.improved]));

    for (const entry of parsed.experienceEntries) {
      if (entry.header) lines.push(`**${entry.header}**`);
      for (const b of entry.bullets) {
        const upgraded = rewriteMap.get(b);
        lines.push(`- ${upgraded || b}`);
      }
      lines.push('');
    }
  }

  // Internships (only if present in user's resume)
  if (parsed.internshipEntries.length > 0) {
    lines.push('## INTERNSHIPS');
    for (const entry of parsed.internshipEntries) {
      if (entry.header) lines.push(`**${entry.header}**`);
      for (const b of entry.bullets) {
        const rw = rewriteBulletGoogleXyz(b, 0);
        lines.push(`- ${rw ? rw.improved : b}`);
      }
      lines.push('');
    }
  }

  // Projects (only if present in user's resume)
  if (parsed.projectEntries.length > 0) {
    lines.push('## PROJECTS');
    for (const entry of parsed.projectEntries) {
      if (entry.header) lines.push(`**${entry.header}**`);
      for (const b of entry.bullets) {
        lines.push(`- ${b}`);
      }
      lines.push('');
    }
  }

  // Education (preserving exact user entries)
  if (parsed.educationEntries.length > 0) {
    lines.push('## EDUCATION');
    for (const entry of parsed.educationEntries) {
      if (entry.header) lines.push(`**${entry.header}**`);
      for (const b of entry.bullets) {
        lines.push(`- ${b}`);
      }
    }
    lines.push('');
  }

  // Certifications (only if present in user's resume)
  if (parsed.certifications.length > 0) {
    lines.push('## CERTIFICATIONS');
    for (const cert of parsed.certifications) {
      lines.push(`- ${stripBulletPrefix(cert)}`);
    }
    lines.push('');
  }

  return lines.join('\n').trim();
}

function generateSectionRecommendations(parsed, roleRecs, bulletRewrites, missingSkills) {
  const bestRoleTitle = roleRecs.best_role?.title || 'Target Role';
  const topSkills = parsed.allSkills.slice(0, 6).join(', ');
  const recs = [];

  // 1. Contact
  const missingContact = [];
  if (!parsed.contact.name) missingContact.push('Full Name');
  if (!parsed.contact.email) missingContact.push('Email');
  if (!parsed.contact.phone) missingContact.push('Phone');
  if (!parsed.contact.location) missingContact.push('City/Location');

  recs.push({
    section_id: 'contact',
    section_title: 'Contact & Header',
    status: missingContact.length === 0 ? 'Verified' : `Missing: ${missingContact.join(', ')}`,
    current: [
      parsed.contact.name || 'Not detected',
      [parsed.contact.email, parsed.contact.phone, parsed.contact.location].filter(Boolean).join(' | ') || 'No contact line detected',
      [parsed.contact.linkedin, parsed.contact.github].filter(Boolean).join(' | ')
    ].filter(Boolean).join('\n'),
    recommendation: [
      parsed.contact.name ? `**${parsed.contact.name.toUpperCase()}**` : '**[Your Full Name]**',
      [
        parsed.contact.location,
        parsed.contact.email,
        parsed.contact.phone,
        parsed.contact.linkedin,
        parsed.contact.github
      ].filter(Boolean).join(' | ') || '[Add City, Email, Phone, and LinkedIn]'
    ].join('\n'),
    tip: 'Keep contact details in plain single-column body text rather than document headers/footers so ATS parsers extract every field reliably.'
  });

  // 2. Summary
  const suggestedSummary = parsed.summary
    ? (parsed.summary.length < 120
        ? `${parsed.summary} Experienced in ${topSkills || bestRoleTitle} with a focus on measurable execution and reliability.`
        : parsed.summary)
    : `${bestRoleTitle} experienced in ${roleRecs.best_role?.summaryFocus || 'delivering scalable solutions'}${topSkills ? `, specializing in ${topSkills}` : ''}.`;

  recs.push({
    section_id: 'summary',
    section_title: 'Professional Summary',
    status: parsed.summary ? 'Present (Refined)' : 'Missing Summary',
    current: parsed.summary || 'No summary section found in uploaded resume.',
    recommendation: suggestedSummary,
    tip: 'Keep your summary to 2-3 crisp sentences: role identity + core technical stack + measurable impact.'
  });

  // 3. Experience
  const expText = parsed.experience.length > 0
    ? parsed.experience.join('\n')
    : 'No work experience bullets detected.';
  const expRec = bulletRewrites.length > 0
    ? bulletRewrites.map(b => `- ${b.improved}`).join('\n')
    : '- Add 3-5 achievement bullets per role starting with strong action verbs and quantified results.';

  recs.push({
    section_id: 'experience',
    section_title: 'Work Experience & Impact Bullets',
    status: bulletRewrites.some(b => !b.hasMetric) ? 'Add Metrics' : 'Quantified',
    current: expText,
    recommendation: expRec,
    tip: 'Follow Google XYZ: "Accomplished [X], as measured by [Y], by doing [Z]". Replace passive phrases ("worked on", "helped") with ownership verbs.'
  });

  // 4. Skills
  recs.push({
    section_id: 'skills',
    section_title: 'Technical & Core Skills',
    status: missingSkills.length > 0 ? `${missingSkills.length} Recommended Additions` : 'Well Covered',
    current: parsed.skills.length > 0 ? parsed.skills.join('\n') : (parsed.detectedSkills.join(', ') || 'No dedicated skills section found.'),
    recommendation: [
      parsed.allSkills.length > 0 ? `- **Detected Skills:** ${parsed.allSkills.join(', ')}` : null,
      missingSkills.length > 0 ? `- **Suggested Keywords (add only those you have experience with):** ${missingSkills.join(', ')}` : null
    ].filter(Boolean).join('\n') || '- List your core languages, frameworks, tools, and domain competencies separated by commas.',
    tip: 'Group skills by category (Languages, Frameworks, Cloud/DevOps, Tools) and mirror exact terms from the target job description.'
  });

  // 5. Education
  recs.push({
    section_id: 'education',
    section_title: 'Education & Credentials',
    status: parsed.education.length > 0 ? 'Verified' : 'Missing Education',
    current: parsed.education.length > 0 ? parsed.education.join('\n') : 'No education section found.',
    recommendation: parsed.education.length > 0
      ? parsed.education.map(e => (isBulletLine(e) ? e : `**${e}**`)).join('\n')
      : '**Degree Name (e.g., B.S. in Computer Science)** — University Name (Graduation Year)',
    tip: 'Include full degree name, institution, and graduation year (or expected year) in plain text.'
  });

  // 6. Projects & Certifications (if any or helpful to add)
  if (parsed.projects.length > 0 || parsed.certifications.length > 0) {
    recs.push({
      section_id: 'projects',
      section_title: 'Projects & Certifications',
      status: 'Present',
      current: [...parsed.projects, ...parsed.certifications].join('\n'),
      recommendation: [
        ...parsed.projects.map(p => (isBulletLine(p) ? p : `**${p}**`)),
        ...parsed.certifications.map(c => `- ${stripBulletPrefix(c)}`)
      ].join('\n'),
      tip: 'Highlight technical stack and measurable outcomes (users, latency, accuracy) for each project.'
    });
  }

  return recs;
}

/**
 * Full ATS Analysis & Enhancement Pipeline (Trained Local NLP/ML Engine).
 */
function analyzeCvLocally({ cvText, targetRole = '', jobDescription = '' }) {
  const text = (cvText || '').trim();
  const parsed = parseCvDetails(text);
  const words = text ? text.split(/\s+/).filter(Boolean).length : 0;

  // Priority 1: Skills & JD Alignment (35%)
  const matchedSkills = parsed.allSkills;
  const jdSkills = jobDescription.trim() ? detectTaxonomySkills(jobDescription) : [];
  const roleRecs = evaluateRoles(text, parsed.detectedSkills, targetRole);

  let requiredBenchmark = [];
  if (jdSkills.length > 0) {
    requiredBenchmark = jdSkills;
  } else if (roleRecs.target_role_gap) {
    requiredBenchmark = [
      ...roleRecs.target_role_gap.matched_skills_for_role,
      ...roleRecs.target_role_gap.missing_critical_skills_for_role
    ];
  } else {
    requiredBenchmark = [
      ...(roleRecs.best_role.matched_skills || []),
      ...(roleRecs.best_role.missing_skills_to_100_pct || [])
    ];
  }

  const matchedLower = new Set(matchedSkills.map(s => s.toLowerCase()));
  const missingCriticalSkills = requiredBenchmark
    .filter(s => !matchedLower.has(s.toLowerCase()))
    .slice(0, 10);

  let skillMatchPct = 0;
  if (requiredBenchmark.length > 0) {
    const hits = requiredBenchmark.filter(s => matchedLower.has(s.toLowerCase())).length;
    skillMatchPct = Math.round((hits / requiredBenchmark.length) * 100);
  } else {
    skillMatchPct = Math.min(100, matchedSkills.length * 10);
  }
  const skillScore = Math.max(20, Math.min(100, skillMatchPct + (matchedSkills.length >= 5 ? 10 : 0)));

  // Priority 2: Work Experience, Verbs & Quantified Metrics (30%)
  const expBulletsRaw = [
    ...parsed.experienceEntries.flatMap(e => e.bullets),
    ...parsed.internshipEntries.flatMap(e => e.bullets),
    ...parsed.projectEntries.flatMap(e => e.bullets)
  ];
  const fallbackBullets = text
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(l => isBulletLine(l))
    .map(stripBulletPrefix);

  const allBullets = expBulletsRaw.length > 0 ? expBulletsRaw : fallbackBullets;
  const bulletsToRewrite = allBullets.slice(0, 8);
  const bulletRewrites = bulletsToRewrite
    .map((b, i) => rewriteBulletGoogleXyz(b, i))
    .filter(Boolean);

  const metricHits = allBullets.filter(b => METRIC_REGEX.test(b)).length;
  const strongVerbHits = allBullets.filter(b => {
    const first = b.split(/\s+/)[0].replace(/[^a-zA-Z]/g, '');
    return POWER_VERBS.some(v => v.toLowerCase() === first.toLowerCase()) || /ed$/i.test(first);
  }).length;

  const impactScore = allBullets.length > 0
    ? Math.min(100, Math.round((metricHits / allBullets.length) * 75 + 25))
    : 25;
  const verbScore = allBullets.length > 0
    ? Math.min(100, Math.round((strongVerbHits / allBullets.length) * 75 + 25))
    : 25;
  const experienceScore = Math.round(impactScore * 0.55 + verbScore * 0.45);

  // Priority 3: Education & Credentials (15%)
  const hasEduSection = parsed.education.length > 0;
  const hasDegreeKeywords = /bachelor|master|ph\.?d|b\.?tech|m\.?tech|b\.?s|b\.?a|m\.?s|m\.?b\.?a|diploma|university|college|institute/i.test(text);
  const hasCerts = parsed.certifications.length > 0 || /certified|certification|aws certified|pmp|scrum master/i.test(text);
  let educationScore = 40;
  if (hasEduSection && hasDegreeKeywords) educationScore = 92;
  else if (hasEduSection || hasDegreeKeywords) educationScore = 78;
  if (hasCerts) educationScore = Math.min(100, educationScore + 8);

  // Priority 4: ATS Structure & Parsability (20%)
  let parsabilityScore = 30;
  if (parsed.contact.name) parsabilityScore += 15;
  if (parsed.contact.email) parsabilityScore += 15;
  if (parsed.contact.phone) parsabilityScore += 10;
  if (parsed.experienceEntries.length > 0 || parsed.internshipEntries.length > 0) parsabilityScore += 12;
  if (parsed.skills.length > 0 || matchedSkills.length > 0) parsabilityScore += 10;
  if (words >= 200 && words <= 950) parsabilityScore += 8;
  parsabilityScore = Math.min(100, parsabilityScore);

  const overallScore = Math.round(
    skillScore * 0.35 +
    experienceScore * 0.30 +
    educationScore * 0.15 +
    parsabilityScore * 0.20
  );

  let mncTier = 'Needs Optimization';
  if (overallScore >= 85) mncTier = 'Strong ATS Match';
  else if (overallScore >= 70) mncTier = 'Competitive ATS Candidate';
  else mncTier = 'Needs ATS Improvement';

  // Strengths & Weaknesses (accurate, grounded in actual resume findings)
  const strengths = [];
  const weaknesses = [];

  if (matchedSkills.length >= 5) {
    strengths.push(`Detected ${matchedSkills.length} recognized skills (${matchedSkills.slice(0, 6).join(', ')}).`);
  } else {
    weaknesses.push(`Only ${matchedSkills.length} recognized skills detected. Add a clear Technical Skills section.`);
  }

  if (parsed.contact.email && parsed.contact.phone && parsed.contact.name) {
    strengths.push('Complete contact header detected (name, email, and phone).');
  } else {
    const missingFields = [
      !parsed.contact.name && 'Name',
      !parsed.contact.email && 'Email',
      !parsed.contact.phone && 'Phone'
    ].filter(Boolean);
    weaknesses.push(`Missing essential contact fields: ${missingFields.join(', ')}.`);
  }

  if (allBullets.length >= 3 && metricHits >= Math.ceil(allBullets.length * 0.4)) {
    strengths.push(`${metricHits} of ${allBullets.length} bullets include quantified impact metrics.`);
  } else if (allBullets.length > 0) {
    weaknesses.push(`Only ${metricHits} of ${allBullets.length} bullets contain measurable metrics (%, $, time, scale).`);
  } else {
    weaknesses.push('No structured bullet points detected under Experience. Use concise "-" bullets.');
  }

  if (missingCriticalSkills.length > 0) {
    weaknesses.push(`Missing benchmark keywords for ${targetRole || roleRecs.best_role.title}: ${missingCriticalSkills.slice(0, 6).join(', ')}.`);
  }

  if (hasEduSection) {
    strengths.push('Education section parsed cleanly.');
  } else {
    weaknesses.push('No dedicated Education section detected.');
  }

  if (words < 200) {
    weaknesses.push(`Resume is short (${words} words). Aim for 350-750 words with specific project and role details.`);
  } else if (words > 1000) {
    weaknesses.push(`Resume is long (${words} words). Consider tightening bullets for 1-2 page ATS readability.`);
  } else {
    strengths.push(`Word count (${words} words) is within ideal 1-2 page ATS range.`);
  }

  const enhancedCvMarkdown = buildAtsResumeMarkdown(parsed, targetRole, roleRecs, bulletRewrites);
  const sectionRecommendations = generateSectionRecommendations(parsed, roleRecs, bulletRewrites, missingCriticalSkills);

  return {
    overall_score: overallScore,
    mnc_tier: mncTier,
    role_recommendations: roleRecs,
    parsed_sections: parsed,
    section_recommendations: sectionRecommendations,
    summary: `ATS score: ${overallScore}/100 (${mncTier}). Detected ${matchedSkills.length} technical/domain skills, ${allBullets.length} experience bullets (${metricHits} quantified), and ${words} total words.`,
    priority_breakdown: {
      priority_1_skills: {
        score: skillScore,
        weight: '35%',
        label: 'Skills & Keyword Alignment',
        status: skillScore >= 80 ? 'Strong Match' : 'Gaps Detected'
      },
      priority_2_experience: {
        score: experienceScore,
        weight: '30%',
        label: 'Experience & Impact Metrics',
        status: experienceScore >= 80 ? 'Quantified' : 'Needs Metrics'
      },
      priority_3_education: {
        score: educationScore,
        weight: '15%',
        label: 'Education & Credentials',
        status: educationScore >= 80 ? 'Verified' : 'Incomplete'
      },
      priority_4_parsability: {
        score: parsabilityScore,
        weight: '20%',
        label: 'ATS Structure & Parsability',
        status: parsabilityScore >= 85 ? 'Clean Single-Column' : 'Needs Structure'
      }
    },
    skills_analysis: {
      matched_skills: matchedSkills,
      missing_critical_skills: missingCriticalSkills,
      soft_skills_detected: matchedSkills.filter(s => ['Cross-functional Leadership', 'Communication', 'Problem Solving', 'Stakeholder Management'].includes(s)),
      skill_match_percentage: skillMatchPct
    },
    strengths,
    weaknesses,
    ats_breakdown: {
      formatting: parsabilityScore,
      impact: impactScore,
      action_verbs: verbScore,
      keywords: skillScore
    },
    section_feedback: [
      { section: 'Skills & Keywords', feedback: `Detected ${matchedSkills.length} skills. ${missingCriticalSkills.length > 0 ? `Consider adding relevant missing skills: ${missingCriticalSkills.join(', ')}.` : 'Good keyword alignment.'}` },
      { section: 'Work Experience', feedback: allBullets.length > 0 ? `${metricHits}/${allBullets.length} bullets quantified; ${strongVerbHits}/${allBullets.length} start with strong action verbs.` : 'Add structured experience entries with bulleted achievements.' },
      { section: 'Education', feedback: hasEduSection ? 'Education details recognized cleanly.' : 'Add an Education heading with degree, institution, and dates.' },
      { section: 'Header & Layout', feedback: parsed.contact.email && parsed.contact.phone ? 'Single-column contact details verified.' : 'Add email and phone in plain text at the top.' }
    ],
    bullet_rewrites: bulletRewrites,
    keyword_suggestions: Array.from(new Set([...missingCriticalSkills, ...matchedSkills])).slice(0, 12),
    ats_tips: [
      'Use standard headings: Professional Summary, Technical Skills, Professional Experience, Education.',
      'Follow Google XYZ: "Accomplished [X], as measured by [Y], by doing [Z]".',
      'Avoid multi-column tables, text boxes, and images that break ATS text extraction.',
      'Include both acronyms and full names (e.g., Search Engine Optimization (SEO)).'
    ],
    enhanced_cv_markdown: enhancedCvMarkdown
  };
}

module.exports = {
  parseCvDetails,
  analyzeCvLocally,
  detectTaxonomySkills,
  evaluateRoles
};
