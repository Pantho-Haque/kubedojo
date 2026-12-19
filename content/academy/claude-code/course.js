// Assembles the Claude Code course. Facts follow Claude Code 2.1.348 and code.claude.com/docs, December 2026.
const COURSE = {
  id: 'claude-code',
  title: 'Claude Code and agentic coding',
  short: 'Claude Code',
  subtitle: 'Work with a coding agent you can steer, trust and automate',
  tagline: 'Understand the agent loop, keep its context clean, give it memory, control what it may do with permissions, modes and hooks, extend it with skills, subagents and plugins, and run it headless in scripts, worktrees and CI.',
  level: 'For developers · comfortable in a terminal and git · no agent experience needed',
  // Brand mark: a terminal prompt with a spark.
  icon: 'M4 17l5-5-5-5 M11 19h9 M17 3v4 M15 5h4',
  outcomes: [
    'Explain the agent loop and give every task a check Claude can run',
    'Read and manage the context window with /context, /compact, /clear and @ mentions',
    'Write CLAUDE.md, local notes, imports and path-scoped rules that load at the right time',
    'Write allow, ask and deny rules, pick permission modes, plan first and undo with checkpoints',
    'Enforce rules with hooks, and extend Claude Code with skills, subagents and plugins',
    'Run claude -p in scripts with JSON and schemas, and run agents in parallel with worktrees, background sessions and GitHub Actions'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [CC1, CC2, CC3, CC4]
};
