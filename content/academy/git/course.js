// Assembles the Git course. Facts follow git 2.56.0 and git-scm.com/docs, December 2026.
const COURSE = {
  id: 'git',
  title: 'Git, in depth',
  short: 'Git',
  subtitle: 'From the object database to rescuing lost commits',
  tagline: 'See how Git really stores your work, then merge, rebase, undo, collaborate, recover and automate with confidence, on a simulator that produces the same hashes and messages as real git.',
  level: 'For developers · you have used add, commit and push · no internals knowledge needed',
  // Brand mark: a branch that forks and joins.
  icon: 'M6 3v12 M18 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6 M18 9a9 9 0 0 1-9 9',
  outcomes: [
    'Explain blobs, trees, commits and refs, and read them with cat-file and rev-parse',
    'Move changes deliberately between the working tree, the index and HEAD',
    'Predict fast-forward vs three-way merges, and resolve conflicts',
    'Rebase a branch, and choose between amend, reset and revert',
    'Fetch, pull --rebase and push without losing a teammate\'s work; use force-with-lease safely',
    'Recover "lost" commits with the reflog, find a breaking commit with bisect, and set up aliases, ignore rules and hooks'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [G1, G2, G3, G4]
};
