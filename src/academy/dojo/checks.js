// When does a dojo task tick? Tasks tick in order: each command (e = { line, ok, out }) can tick only the first task not yet done.
// A task's check holds ran (regex on the command line), ok (true: printed no error, false: must have failed) and out (regex on the output), AND-ed.
// In order, so a repeated command (a second `terraform apply`) cannot tick a later task early.
// The lesson page and tests/tdojo.js both use this, so what the content promises is what the page does.
export const matches = (check, e) => (check.ran == null || new RegExp(check.ran).test(e.line)) && (check.ok == null || e.ok === check.ok) && (check.out == null || new RegExp(check.out).test(e.out));
export const tickNext = (tasks, done, e) => { const j = tasks.findIndex((_, k) => !done(k)); return j >= 0 && matches(tasks[j].check, e) ? j : -1; };
