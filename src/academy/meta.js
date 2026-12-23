// Per-route metadata for the Academy: used by the prerenderer (via entry-server.jsx) and by Academy pages on navigation.
// The Academy holds every Tinkerlab course (Kubernetes & DevOps, Go, AI & ML), so its pages carry the Tinkerlab name.
import { categories, courseBySlug, lessonCount, courses, loadedCourse, paths } from './data.js';

const NAME = 'Tinkerlab';
const TOOLS = { glossary: ['Glossary', 'Every term in the course with a short definition, and deep dives for the big ideas.'], review: ['Review', 'Spaced review of the questions you answered, due today.'], cheatsheet: ['Cheat sheet', 'The commands and formulas from every lesson on one page.'], certificate: ['Certificate', 'Your certificate for finishing the course.'], project: ['Project board', 'The capstone project, one milestone at a time, with the board growing as you finish each step.'] };

export function academyMeta(path) {
  const p = path.replace(/\/+$/, '');
  const base = { path: p, type: 'website' };
  if (p === '/academy') return { ...base, title: `Academy · ${NAME}`, description: `Learn ${categories.map(c => c.title).join(', ').replace(/, ([^,]+)$/, ' and $1')} step by step: ${courses.length} courses, ${lessonCount()} short lessons, quizzes, and simulators that run in your browser.` };
  if (p === '/academy/quiz') return { ...base, title: `Quiz arena · ${NAME} Academy`, description: `Pick any of the ${courses.length} courses and take a 20-question quiz on what you finished or the full syllabus, with the lessons' own simulators beside each question to check your answer.` };
  if (p === '/academy/paths') return { ...base, title: `Learning paths · ${NAME} Academy`, description: `${paths.length} ordered routes through the courses: ${paths.map(x => x.title).join(', ')}. Your progress in each course counts toward the path.` };
  const lp = /^\/academy\/paths\/([\w-]+)$/.exec(p); const pa = lp && paths.find(x => x.id === lp[1]);
  const pc = /^\/academy\/paths\/([\w-]+)\/certificate$/.exec(p), pac = pc && paths.find(x => x.id === pc[1]);
  if (pac) return { ...base, title: `Certificate · ${pac.title} learning path · ${NAME} Academy`, description: `A certificate of completion for the ${pac.title} learning path.`, noindex: true };
  if (pa) return { ...base, title: `${pa.title} learning path · ${NAME} Academy`, description: `${pa.blurb} ${pa.courses.length} courses, in order.` };
  if (p === '/academy/search') return { ...base, title: `Search · ${NAME} Academy`, description: `Search every lesson, command, glossary term and learning path across the ${courses.length} courses.`, noindex: true };
  if (p === '/academy/progress') return { ...base, title: `Your profile · ${NAME}`, description: 'Moved to your profile page.', noindex: true };
  const [, slug, rest] = /^\/academy\/([\w-]+)(?:\/([\w-]+))?$/.exec(p) || [];
  const c = slug && courseBySlug(slug);
  if (c && !rest) return { ...base, title: `${c.title} · Academy · ${NAME}`, description: `${c.subtitle}. ${c.description}` };
  if (c && rest === 'certificate') return { ...base, title: `Certificate · ${c.title} · ${NAME} Academy`, description: `Your certificate of completion for ${c.title}, once every lesson is done.`, noindex: true };
  if (c?.simulate && rest === 'simulate') return { ...base, title: `Simulate ${c.title} · Academy · ${NAME}`, description: `Click-through ${c.title} experiments with a live picture and a practice terminal. Nothing runs on your computer.` };
  if (c?.engine === 'studio' && TOOLS[rest]) return { ...base, title: `${TOOLS[rest][0]} · ${c.title} · ${NAME} Academy`, description: TOOLS[rest][1], noindex: ['review', 'certificate', 'project'].includes(rest) };
  const l = c && c.lessons.find(x => x.slug === rest);
  // the description lives with the course's lessons (loaded for any lesson page, and on the server for every page)
  if (l) return { ...base, type: 'article', title: `${l.title} · ${c.title} · ${NAME} Academy`, description: loadedCourse(c.slug)?.lessons[l.slug]?.description || c.subtitle };
  return { path: p, title: `Page not found · ${NAME}`, description: 'This page does not exist.', type: 'website', noindex: true };
}
