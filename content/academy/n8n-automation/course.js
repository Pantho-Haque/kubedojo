// Assembles the n8n course. Check with: node ~/.claude/skills/learn-studio/scripts/build.mjs glossary.js n1.js n2.js n3.js n4.js course.js out.html
const COURSE = {
  id: 'n8n-automation',
  title: 'n8n Automation',
  short: 'n8n',
  subtitle: 'Workflow automation, from first trigger to AI agents',
  tagline: 'Build workflows that run themselves: triggers, items and expressions, branching and loops, error handling, self-hosting, and AI agents you can trust.',
  level: 'For developers and ops · no n8n experience needed',
  // Brand mark: four nodes joined into a small workflow graph.
  icon: 'M2 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M10 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M18 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M5.6 10.8l4.6-3.6 M5.6 13.2l4.6 3.6 M13.8 7.2l4.6 3.6 M13.8 16.8l4.6-3.6',
  outcomes: [
    'Build, test and publish workflows, and read every execution',
    'Reshape item lists and write {{ }} expressions that reach any earlier node',
    'Receive webhooks safely, branch and merge data, and stay under API rate limits',
    'Make workflows robust with retries, error outputs and an error workflow',
    'Self-host n8n in Docker with backups, a pinned encryption key and queue-mode workers',
    'Build AI agents with tools and memory, and guard AI steps with schemas and human approval'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [N1, N2, N3, N4]
};
