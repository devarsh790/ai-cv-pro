// Curated ATS training dataset: normalized skills taxonomy, aliases, role benchmarks,
// power action verbs, weak phrase rewrites, and ATS structural rules.

const SKILL_TAXONOMY = [
  // Frontend
  { name: 'JavaScript', category: 'Languages', aliases: ['javascript', 'js', 'es6', 'es6+', 'ecmascript'] },
  { name: 'TypeScript', category: 'Languages', aliases: ['typescript', 'ts'] },
  { name: 'HTML5', category: 'Frontend', aliases: ['html', 'html5'] },
  { name: 'CSS3', category: 'Frontend', aliases: ['css', 'css3', 'scss', 'sass'] },
  { name: 'React', category: 'Frontend', aliases: ['react', 'reactjs', 'react.js'] },
  { name: 'Next.js', category: 'Frontend', aliases: ['next.js', 'nextjs'] },
  { name: 'Vue.js', category: 'Frontend', aliases: ['vue', 'vuejs', 'vue.js'] },
  { name: 'Angular', category: 'Frontend', aliases: ['angular', 'angularjs'] },
  { name: 'Redux', category: 'Frontend', aliases: ['redux', 'redux toolkit'] },
  { name: 'Tailwind CSS', category: 'Frontend', aliases: ['tailwind', 'tailwindcss', 'tailwind css'] },
  { name: 'Webpack', category: 'Frontend', aliases: ['webpack', 'vite'] },

  // Backend & Languages
  { name: 'Node.js', category: 'Backend', aliases: ['node.js', 'nodejs', 'node'] },
  { name: 'Express', category: 'Backend', aliases: ['express', 'expressjs', 'express.js'] },
  { name: 'Python', category: 'Languages', aliases: ['python', 'python3'] },
  { name: 'Django', category: 'Backend', aliases: ['django'] },
  { name: 'Flask', category: 'Backend', aliases: ['flask'] },
  { name: 'FastAPI', category: 'Backend', aliases: ['fastapi'] },
  { name: 'Java', category: 'Languages', aliases: ['java'] },
  { name: 'Spring Boot', category: 'Backend', aliases: ['spring boot', 'springboot', 'spring'] },
  { name: 'C++', category: 'Languages', aliases: ['c++', 'cpp'] },
  { name: 'C#', category: 'Languages', aliases: ['c#', 'csharp'] },
  { name: '.NET', category: 'Backend', aliases: ['.net', 'dotnet', 'asp.net'] },
  { name: 'Go', category: 'Languages', aliases: ['golang'] },
  { name: 'Rust', category: 'Languages', aliases: ['rust'] },
  { name: 'PHP', category: 'Languages', aliases: ['php'] },
  { name: 'Laravel', category: 'Backend', aliases: ['laravel'] },
  { name: 'Ruby on Rails', category: 'Backend', aliases: ['ruby on rails', 'rails'] },
  { name: 'REST APIs', category: 'Architecture', aliases: ['rest api', 'rest apis', 'restful', 'restful apis'] },
  { name: 'GraphQL', category: 'Architecture', aliases: ['graphql'] },
  { name: 'Microservices', category: 'Architecture', aliases: ['microservices', 'microservice'] },
  { name: 'System Design', category: 'Architecture', aliases: ['system design', 'distributed systems', 'scalable architecture'] },

  // Databases
  { name: 'SQL', category: 'Databases', aliases: ['sql', 't-sql', 'pl/sql'] },
  { name: 'PostgreSQL', category: 'Databases', aliases: ['postgresql', 'postgres'] },
  { name: 'MySQL', category: 'Databases', aliases: ['mysql'] },
  { name: 'MongoDB', category: 'Databases', aliases: ['mongodb', 'mongo'] },
  { name: 'Redis', category: 'Databases', aliases: ['redis'] },
  { name: 'Elasticsearch', category: 'Databases', aliases: ['elasticsearch', 'elastic search'] },
  { name: 'DynamoDB', category: 'Databases', aliases: ['dynamodb'] },
  { name: 'Snowflake', category: 'Databases', aliases: ['snowflake'] },
  { name: 'Firebase', category: 'Databases', aliases: ['firebase', 'firestore'] },

  // Cloud & DevOps
  { name: 'AWS', category: 'Cloud & DevOps', aliases: ['aws', 'amazon web services', 'ec2', 's3', 'lambda'] },
  { name: 'Azure', category: 'Cloud & DevOps', aliases: ['azure', 'microsoft azure'] },
  { name: 'GCP', category: 'Cloud & DevOps', aliases: ['gcp', 'google cloud', 'google cloud platform'] },
  { name: 'Docker', category: 'Cloud & DevOps', aliases: ['docker', 'containerization'] },
  { name: 'Kubernetes', category: 'Cloud & DevOps', aliases: ['kubernetes', 'k8s'] },
  { name: 'Terraform', category: 'Cloud & DevOps', aliases: ['terraform', 'iac', 'infrastructure as code'] },
  { name: 'CI/CD', category: 'Cloud & DevOps', aliases: ['ci/cd', 'cicd', 'github actions', 'jenkins', 'gitlab ci'] },
  { name: 'Linux', category: 'Cloud & DevOps', aliases: ['linux', 'ubuntu', 'bash', 'shell scripting'] },
  { name: 'Git', category: 'Tools', aliases: ['git', 'github', 'gitlab', 'bitbucket'] },

  // Data, ML & AI
  { name: 'Data Analysis', category: 'Data & Analytics', aliases: ['data analysis', 'data analytics', 'analytics'] },
  { name: 'Pandas', category: 'Data & Analytics', aliases: ['pandas'] },
  { name: 'NumPy', category: 'Data & Analytics', aliases: ['numpy'] },
  { name: 'Scikit-learn', category: 'ML & AI', aliases: ['scikit-learn', 'sklearn'] },
  { name: 'Machine Learning', category: 'ML & AI', aliases: ['machine learning', 'ml'] },
  { name: 'Deep Learning', category: 'ML & AI', aliases: ['deep learning', 'neural networks'] },
  { name: 'TensorFlow', category: 'ML & AI', aliases: ['tensorflow'] },
  { name: 'PyTorch', category: 'ML & AI', aliases: ['pytorch'] },
  { name: 'NLP', category: 'ML & AI', aliases: ['nlp', 'natural language processing', 'llm', 'llms'] },
  { name: 'Tableau', category: 'Data & Analytics', aliases: ['tableau'] },
  { name: 'Power BI', category: 'Data & Analytics', aliases: ['power bi', 'powerbi'] },
  { name: 'Excel', category: 'Data & Analytics', aliases: ['excel', 'microsoft excel', 'pivot tables', 'vba'] },
  { name: 'ETL', category: 'Data & Analytics', aliases: ['etl', 'elt', 'data pipeline', 'data pipelines', 'airflow'] },
  { name: 'Statistics', category: 'Data & Analytics', aliases: ['statistics', 'statistical modeling', 'hypothesis testing'] },
  { name: 'Apache Spark', category: 'Data & Analytics', aliases: ['spark', 'apache spark', 'pyspark'] },

  // Testing & Security
  { name: 'Unit Testing', category: 'Testing & QA', aliases: ['unit testing', 'tdd', 'test-driven development'] },
  { name: 'Jest', category: 'Testing & QA', aliases: ['jest', 'vitest', 'mocha'] },
  { name: 'Cypress', category: 'Testing & QA', aliases: ['cypress', 'playwright', 'selenium'] },
  { name: 'Cybersecurity', category: 'Security', aliases: ['cybersecurity', 'owasp', 'penetration testing', 'oauth'] },

  // Product, Design & Management
  { name: 'Product Management', category: 'Product', aliases: ['product management', 'product strategy', 'prd'] },
  { name: 'Roadmap Planning', category: 'Product', aliases: ['roadmap', 'roadmap planning', 'product roadmap'] },
  { name: 'Agile', category: 'Methodologies', aliases: ['agile', 'agile methodology'] },
  { name: 'Scrum', category: 'Methodologies', aliases: ['scrum', 'sprint planning', 'scrum master'] },
  { name: 'Jira', category: 'Tools', aliases: ['jira', 'confluence', 'linear'] },
  { name: 'A/B Testing', category: 'Product', aliases: ['a/b testing', 'ab testing', 'experimentation'] },
  { name: 'User Research', category: 'Product', aliases: ['user research', 'usability testing', 'customer discovery'] },
  { name: 'Figma', category: 'Design', aliases: ['figma', 'sketch', 'adobe xd'] },
  { name: 'UI/UX Design', category: 'Design', aliases: ['ui/ux', 'ux design', 'ui design', 'wireframing', 'prototyping'] },
  { name: 'Project Management', category: 'Management', aliases: ['project management', 'pmp', 'program management'] },
  { name: 'Stakeholder Management', category: 'Management', aliases: ['stakeholder management', 'executive communication'] },
  { name: 'Strategic Planning', category: 'Management', aliases: ['strategic planning', 'strategy', 'okrs'] },
  { name: 'Process Optimization', category: 'Management', aliases: ['process optimization', 'workflow automation', 'lean', 'six sigma'] },
  { name: 'Risk Management', category: 'Management', aliases: ['risk management', 'compliance'] },
  { name: 'Financial Modeling', category: 'Finance', aliases: ['financial modeling', 'forecasting', 'budgeting'] },

  // Marketing & Growth
  { name: 'SEO', category: 'Marketing', aliases: ['seo', 'search engine optimization'] },
  { name: 'PPC', category: 'Marketing', aliases: ['ppc', 'paid search', 'google ads', 'meta ads'] },
  { name: 'Google Analytics', category: 'Marketing', aliases: ['google analytics', 'ga4', 'mixpanel', 'amplitude'] },
  { name: 'Content Marketing', category: 'Marketing', aliases: ['content marketing', 'content strategy', 'copywriting'] },
  { name: 'Conversion Rate Optimization', category: 'Marketing', aliases: ['conversion rate optimization', 'cro', 'funnel optimization'] },
  { name: 'CRM', category: 'Marketing', aliases: ['crm', 'hubspot', 'salesforce'] },
  { name: 'Email Marketing', category: 'Marketing', aliases: ['email marketing', 'lifecycle marketing'] },

  // Leadership & Soft Skills
  { name: 'Cross-functional Leadership', category: 'Leadership', aliases: ['cross-functional', 'team leadership', 'mentoring', 'leadership'] },
  { name: 'Communication', category: 'Soft Skills', aliases: ['communication', 'technical writing', 'presentations'] },
  { name: 'Problem Solving', category: 'Soft Skills', aliases: ['problem solving', 'troubleshooting', 'root cause analysis'] }
];

const ROLE_PROFILES = [
  {
    title: 'Full Stack Software Engineer',
    category: 'Software Engineering',
    coreSkills: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'SQL', 'REST APIs', 'Git'],
    preferredSkills: ['Next.js', 'Express', 'PostgreSQL', 'Docker', 'AWS', 'CI/CD', 'Unit Testing'],
    summaryFocus: 'end-to-end web application architecture, scalable REST/GraphQL services, and production cloud deployments',
    description: 'Builds frontend interfaces, backend APIs, and cloud-deployed web applications.'
  },
  {
    title: 'Frontend Engineer',
    category: 'Software Engineering',
    coreSkills: ['JavaScript', 'TypeScript', 'React', 'HTML5', 'CSS3', 'Git'],
    preferredSkills: ['Next.js', 'Redux', 'Tailwind CSS', 'Jest', 'Webpack', 'REST APIs', 'Figma'],
    summaryFocus: 'accessible, high-performance user interfaces, component architecture, and core web vitals optimization',
    description: 'Specializes in responsive UI engineering, state management, and frontend performance.'
  },
  {
    title: 'Backend Engineer',
    category: 'Software Engineering',
    coreSkills: ['Node.js', 'Python', 'SQL', 'PostgreSQL', 'REST APIs', 'Docker', 'Git'],
    preferredSkills: ['Java', 'Spring Boot', 'Go', 'Redis', 'Microservices', 'System Design', 'AWS', 'Kubernetes'],
    summaryFocus: 'high-throughput API services, relational/NoSQL data modeling, and fault-tolerant distributed systems',
    description: 'Designs APIs, databases, caching layers, and scalable backend services.'
  },
  {
    title: 'DevOps & Cloud Engineer',
    category: 'Infrastructure & Cloud',
    coreSkills: ['AWS', 'Docker', 'Kubernetes', 'CI/CD', 'Linux', 'Terraform', 'Git'],
    preferredSkills: ['Python', 'Azure', 'GCP', 'Microservices', 'System Design', 'Cybersecurity'],
    summaryFocus: 'infrastructure as code, automated CI/CD delivery pipelines, and high-availability cloud operations',
    description: 'Automates deployments, cloud infrastructure, observability, and reliability.'
  },
  {
    title: 'Data Analyst',
    category: 'Data & Analytics',
    coreSkills: ['SQL', 'Python', 'Excel', 'Data Analysis', 'Tableau'],
    preferredSkills: ['Power BI', 'Pandas', 'NumPy', 'ETL', 'Statistics', 'Snowflake', 'Google Analytics'],
    summaryFocus: 'business intelligence dashboards, SQL data modeling, and actionable quantitative reporting',
    description: 'Transforms raw datasets into executive dashboards, KPI reporting, and insights.'
  },
  {
    title: 'Data Scientist / ML Engineer',
    category: 'Data & AI',
    coreSkills: ['Python', 'Machine Learning', 'SQL', 'Pandas', 'NumPy', 'Statistics'],
    preferredSkills: ['PyTorch', 'TensorFlow', 'Scikit-learn', 'NLP', 'Deep Learning', 'Docker', 'AWS', 'Apache Spark'],
    summaryFocus: 'predictive modeling, production machine learning pipelines, and statistical experimentation',
    description: 'Develops, evaluates, and deploys machine learning and statistical models.'
  },
  {
    title: 'Data Engineer',
    category: 'Data & Analytics',
    coreSkills: ['Python', 'SQL', 'ETL', 'PostgreSQL', 'AWS'],
    preferredSkills: ['Apache Spark', 'Snowflake', 'Docker', 'CI/CD', 'Kafka', 'Linux'],
    summaryFocus: 'reliable batch/streaming ETL pipelines, data warehousing, and query performance tuning',
    description: 'Builds scalable data pipelines, warehouses, and transformation workflows.'
  },
  {
    title: 'QA & Test Automation Engineer',
    category: 'Quality Engineering',
    coreSkills: ['Unit Testing', 'Cypress', 'Git', 'CI/CD', 'REST APIs'],
    preferredSkills: ['JavaScript', 'TypeScript', 'Python', 'Jest', 'Agile', 'Jira', 'SQL'],
    summaryFocus: 'end-to-end test automation frameworks, regression coverage, and CI/CD quality gates',
    description: 'Ensures software quality through automated UI, API, and regression testing.'
  },
  {
    title: 'Product Manager',
    category: 'Product & Strategy',
    coreSkills: ['Product Management', 'Roadmap Planning', 'Agile', 'Scrum', 'User Research', 'Stakeholder Management'],
    preferredSkills: ['A/B Testing', 'SQL', 'Jira', 'Google Analytics', 'Data Analysis', 'Strategic Planning'],
    summaryFocus: 'product strategy, customer discovery, cross-functional roadmap execution, and KPI growth',
    description: 'Owns product vision, prioritization, discovery, and cross-functional delivery.'
  },
  {
    title: 'UI/UX Product Designer',
    category: 'Design',
    coreSkills: ['Figma', 'UI/UX Design', 'User Research'],
    preferredSkills: ['HTML5', 'CSS3', 'A/B Testing', 'Agile', 'Jira', 'Communication'],
    summaryFocus: 'user-centered design systems, interactive prototyping, and usability-tested workflows',
    description: 'Designs intuitive interfaces, design systems, and validated user journeys.'
  },
  {
    title: 'Growth Marketing Manager',
    category: 'Marketing & Growth',
    coreSkills: ['SEO', 'PPC', 'Google Analytics', 'Conversion Rate Optimization', 'Content Marketing'],
    preferredSkills: ['A/B Testing', 'CRM', 'Email Marketing', 'Data Analysis', 'Strategic Planning'],
    summaryFocus: 'full-funnel acquisition, ROI-positive paid/organic growth, and conversion optimization',
    description: 'Drives customer acquisition, retention funnels, SEO, and campaign analytics.'
  },
  {
    title: 'Project & Operations Manager',
    category: 'Operations & Leadership',
    coreSkills: ['Project Management', 'Process Optimization', 'Stakeholder Management', 'Strategic Planning', 'Risk Management'],
    preferredSkills: ['Agile', 'Scrum', 'Jira', 'Excel', 'Cross-functional Leadership', 'Data Analysis'],
    summaryFocus: 'operational efficiency, on-time program delivery, and cross-team process standardization',
    description: 'Coordinates programs, mitigates delivery risk, and streamlines business workflows.'
  }
];

const POWER_VERBS = [
  'Architected', 'Engineered', 'Spearheaded', 'Optimized', 'Accelerated',
  'Automated', 'Delivered', 'Designed', 'Implemented', 'Scaled',
  'Streamlined', 'Reduced', 'Increased', 'Launched', 'Led', 'Established',
  'Built', 'Drove', 'Developed', 'Managed', 'Executed', 'Directed',
  'Migrated', 'Redesigned', 'Resolved', 'Authored', 'Integrated', 'Analyzed'
];

const GERUND_TO_PAST = {
  reducing: 'Reduced',
  redesigning: 'Redesigned',
  optimizing: 'Optimized',
  building: 'Built',
  migrating: 'Migrated',
  improving: 'Improved',
  creating: 'Created',
  developing: 'Developed',
  testing: 'Tested',
  automating: 'Automated',
  integrating: 'Integrated',
  analyzing: 'Analyzed',
  managing: 'Managed',
  scaling: 'Scaled',
  designing: 'Designed',
  launching: 'Launched',
  streamlining: 'Streamlined',
  setting: 'Established'
};

const WEAK_PHRASE_REWRITES = [
  { pattern: /^worked on\b/i, replacement: 'Engineered', reason: 'Replaced passive "worked on" with "Engineered".' },
  { pattern: /^helped (?:with|to)?\b/i, replacement: 'Collaborated to deliver', reason: 'Replaced weak "helped" phrasing with active delivery wording.' },
  { pattern: /^was responsible for\b/i, replacement: 'Directed', reason: 'Replaced "was responsible for" with ownership verb "Directed".' },
  { pattern: /^responsible for\b/i, replacement: 'Owned and executed', reason: 'Replaced passive "responsible for" with ownership phrasing.' },
  { pattern: /^was in charge of\b/i, replacement: 'Led', reason: 'Replaced "was in charge of" with concise leadership verb "Led".' },
  { pattern: /^in charge of\b/i, replacement: 'Led', reason: 'Replaced "in charge of" with "Led".' },
  { pattern: /^handled\b/i, replacement: 'Managed and resolved', reason: 'Replaced generic "handled" with "Managed and resolved".' },
  { pattern: /^did\b/i, replacement: 'Executed', reason: 'Replaced vague "did" with action verb "Executed".' },
  { pattern: /^made\b/i, replacement: 'Built', reason: 'Replaced basic "made" with "Built".' },
  { pattern: /^used\b/i, replacement: 'Leveraged', reason: 'Replaced "used" with "Leveraged".' },
  { pattern: /^assisted(?: with| in)?\b/i, replacement: 'Supported', reason: 'Replaced passive "assisted" with "Supported".' },
  { pattern: /^participated in\b/i, replacement: 'Contributed to', reason: 'Replaced "participated in" with "Contributed to".' },
  { pattern: /^tasked with\b/i, replacement: 'Executed', reason: 'Replaced "tasked with" with "Executed".' },
  { pattern: /^fixed\b/i, replacement: 'Resolved', reason: 'Replaced informal "fixed" with "Resolved".' },
  { pattern: /^wrote\b/i, replacement: 'Authored', reason: 'Replaced basic "wrote" with "Authored".' }
];

const SECTION_HEADING_PATTERNS = {
  summary: /^(?:#{1,3}\s*)?(?:professional\s+summary|executive\s+summary|summary|career\s+summary|profile|objective|career\s+objective|about\s+me)\s*:?$/i,
  skills: /^(?:#{1,3}\s*)?(?:technical\s+skills|core\s+skills|core\s+competencies|skills\s*(?:&|and)?\s*(?:tools|technologies|competencies)?|skills|technologies|tech\s+stack|competencies)\s*:?$/i,
  experience: /^(?:#{1,3}\s*)?(?:professional\s+experience|work\s+experience|experience|employment\s+history|work\s+history|career\s+history)\s*:?$/i,
  internships: /^(?:#{1,3}\s*)?(?:internships?|traineeships?|industrial\s+training|apprenticeships?)\s*:?$/i,
  education: /^(?:#{1,3}\s*)?(?:education|academic\s+background|academic\s+qualifications|qualifications|degrees?)\s*:?$/i,
  projects: /^(?:#{1,3}\s*)?(?:projects?|key\s+projects?|personal\s+projects?|academic\s+projects?|notable\s+projects?)\s*:?$/i,
  certifications: /^(?:#{1,3}\s*)?(?:certifications?|licenses?(?:\s*(?:&|and)\s*certifications?)?|credentials?|awards?(?:\s*(?:&|and)\s*honors?)?|courses?)\s*:?$/i
};

module.exports = {
  SKILL_TAXONOMY,
  ROLE_PROFILES,
  POWER_VERBS,
  GERUND_TO_PAST,
  WEAK_PHRASE_REWRITES,
  SECTION_HEADING_PATTERNS
};
