// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// The n8n Automation course (n8n 3.6, December 2026): the expression sandbox (`expr› `), the webhook/editor sandbox, the n8n CLI inside Docker
// (`ops@server:~$ `) and the AI Agent sandbox (`agent› `). Facts follow content/academy/n8n-automation/commands.js.

// what a piece of an expression does, for the line `→ result`
const EXPR = [
  [/\$\('([^']+)'\)\.item\.json/, m => `\`$('${m[1]}')\` reads the item of the node named ${m[1]}, wherever it sits upstream; \`$json\` could only reach the node directly before this one.`],
  [/\$\('([^']+)'\)\.all\(\)\.length/, m => `\`.all()\` returns every item of ${m[1]}; \`.length\` counts them.`],
  [/\$json\.body\b/, () => '`$json` is the input of the current node; a webhook\'s payload sits under `.body` of the Webhook node\'s item.'],
  [/\$json\.(?!body)\w+/, () => '`$json` is the input item of the current node: the output of the node directly before it.'],
  [/\.toTitleCase\(\)/, () => '`toTitleCase()` is an n8n string helper: it capitalizes each word.'],
  [/\.trim\(\)\.toLowerCase\(\)/, () => '`trim()` strips spaces at both ends and `toLowerCase()` lowercases: the usual clean-up for an email address.'],
  [/\.toDateTime\(\)\.toFormat\('([^']+)'\)/, m => `\`toDateTime()\` turns the text into a Luxon date and \`toFormat('${m[1]}')\` prints it: cccc is the weekday name, d the day, LLL the short month, yyyy the year, LL the month number.`],
  [/\$now\b|\$today\b/, () => '`$now` is the current time and `$today` the start of today, both Luxon dates in the workflow\'s time zone. `.minus({ days: 7 })` goes back a week; in a format, `mm` is minutes and `LL` the month.'],
  [/\?\?/, () => '`a ?? b` uses `b` only when `a` is null or undefined (unlike `||`, a `0` or an empty text stays).'],
  [/\?\./, () => '`?.` stops at an undefined part instead of throwing, so the result is undefined (and then the `??` fallback applies).'],
  [/\$execution\.id|\$workflow\.name/, () => '`$execution` and `$workflow` describe the current run and workflow: id of the execution, name of the workflow.'],
];
const exprNotes = cmd => EXPR.map(([re, f]) => { const m = re.exec(cmd); return m ? f(m) : null; }).filter(Boolean).slice(0, 2).join(' ');

function exprLine(ctx, t) {
  let m;
  if ((m = /^→ ?(.*)$/.exec(t))) {
    const v = m[1], notes = exprNotes(ctx.cmd);
    let lead = `The expression gave \`${v}\`.`;
    if (v === 'NaN') lead = '`NaN` (not a number): one side of the math was undefined, because that field does not exist in this node\'s input. n8n shows no error for it.';
    else if (v !== ctx.cmd && v === ctx.cmd.replace(/\{\{.*?\}\}/g, '')) lead = 'The part after the text is empty: the field is missing in this node\'s input, and n8n prints an undefined value as an empty string, not as an error.';
    return { title: 'Expression result', body: (lead + ' ' + notes).trim() };
  }
  if ((m = /^ERROR: Cannot read properties of undefined \(reading '(.+)'\)$/.exec(t))) return { title: 'Expression error', body: `JavaScript threw: it tried to read \`.${m[1]}\` of something that is undefined. In \`$json.a.b\`, if \`a\` does not exist the whole expression fails. Look at the input of this node: the parent object is probably on an earlier node, which needs \`$('Node name')\`.` };
  if (/^Hint: /.test(t)) return { title: 'Lab hint', body: '`$json` only holds the item that came out of the node directly before this one. Data from earlier nodes (a webhook, a trigger) is read with `$(\'Node name\').item.json…`.' };
  return null;
}

// the `data` command: what the current node can read
function dataLine(ctx, t) {
  const key = /^\s*"(\w+)":/.exec(t), s = t.trim();
  if (key) {
    const k = key[1], ind = /^(\s*)/.exec(t)[1].length; let parent = '', block = '';
    for (let j = ctx.i - 1; j >= 0; j--) {
      const x = ctx.out[j].text, mm = /^(\s*)"(\w+)": \{$/.exec(x);
      if (mm && !parent && mm[1].length < ind) parent = mm[2];
      if (/^\$/.test(x)) { block = x; break; }
    }
    const path = (/^\$json/.test(block) ? '$json' : '$(\'' + ((/'(.+)'/.exec(block) || [])[1] || '…') + '\').item.json') + (parent ? '.' + parent : '') + '.' + k;
    const W = { headers: 'The HTTP headers of the incoming request (host, content-type …).', query: 'The query string of the URL as an object: `?source=landing` becomes `{ "source": "landing" }`.', body: 'The JSON body of the request: the payload the caller POSTed. Webhook data sits under `.body`, not at the top.' };
    if (!parent && W[k] && /Webhook/.test(block)) return { title: k, body: W[k] + ` Expression: \`${path}\`.` };
    return { title: k, body: `A field of the data this node can read. Expression: \`${path}\`.` + (/^\$json/.test(block) ? ' `$json` is only the node directly before this one.' : '') };
  }
  if (/^[{}],?$/.test(s)) return { title: 'Data', body: 'The item\'s JSON: n8n passes data between nodes as a list of items, each with a `json` object.' };
  return null;
}

function opsLine(ctx, t, s) {
  const cmd = ctx.cmd; let m;
  if (/^docker (?:stop|start|restart)\b/.test(cmd) && /^[\w.-]+$/.test(s)) return { title: 'docker', body: `Docker prints the name of the container it just ${/stop/.test(cmd) ? 'stopped (its data in a named volume is untouched)' : /restart/.test(cmd) ? 'restarted' : 'started'}: ${s}.` };
  if (/^docker rm\b/.test(cmd) && /^[\w.-]+$/.test(s)) return { title: 'docker rm', body: `The container \`${s}\` was removed, and everything stored only inside it went with it. Only a named volume keeps data.` };
  if (/^docker volume create\b/.test(cmd) && /^[\w.-]+$/.test(s)) return { title: 'docker volume', body: `The volume \`${s}\` exists now. Mount it at \`/home/node/.n8n\` so workflows, credentials and the encryption key survive a rebuild.` };
  if (/--version\b/.test(cmd) && /^\d+\.\d+\.\d+$/.test(s)) return { title: 'n8n version', body: `The n8n version in the container: ${s}. Pin it in the image tag (\`:${s}\`) so a pull does not upgrade you by surprise.` };
  if (/\bcat \/home\/node\/\.n8n\/config\b/.test(cmd)) {
    if ((m = /^\s*"encryptionKey": "(.+)"$/.exec(t))) return { title: 'encryptionKey', body: 'The key that encrypts every credential in the database. Without this exact key the credentials cannot be decrypted, so a workflow backup alone is half a backup: store the key somewhere safe (and keep it out of the backup files).' };
    if (/^[{}]$/.test(s)) return { title: 'config', body: 'n8n\'s settings file in its data folder: n8n writes it on the first start. It is the only place the generated encryption key is kept, if you did not set `N8N_ENCRYPTION_KEY`.' };
  }
  if (/^ls\b/.test(cmd) && (m = /^(workflows|credentials)\/\s+\((\d+) files?(?:, (encrypted))?\)$/.exec(s))) return { title: 'Backup folder', body: `\`${m[1]}/\` holds ${m[2]} exported file(s)${m[3] ? '. They are encrypted with this instance\'s key: useless without it' : ''}.` };
  return null;
}

export default {
  id: 'n8n',
  cmd: /^(?:n8n\b|editor\b|curl\b.*:5678\b|docker\s+(?:compose\s+)?logs\b.*\bn8n\b)/,
  prompt: /^(?:expr|agent)›\s*$|^ops@server:~\$\s*$/,
  tables: [
    { head: ['NAME', 'STATUS', 'VOLUME'], cmd: /^docker ps\b/, title: 'The n8n container', cols: { NAME: 'The container\'s name (`--name n8n`).', STATUS: { what: 'Whether it runs.', values: [[/^Up\b/, '`Up`: running.'], [/^Exited/, 'It stopped: read `docker logs n8n` for why.']] }, VOLUME: { what: 'The volume mounted at `/home/node/.n8n`, which holds the workflows, credentials and encryption key.', values: [[/^\(none\)$/, 'No volume: the data lives only inside the container and is lost when it is removed.'], [/^\S+$/, 'A named volume: the data survives `docker rm`.']] } } },
  ],
  explain(ctx) {
    const t = ctx.out[ctx.i].text, s = t.trim();
    if (!s) return null;
    if (/^expr›/.test(ctx.prompt || '')) return /^data$/.test(ctx.cmd.trim()) ? dataLine(ctx, t, s) : exprLine(ctx, t);
    if (/^ops@server/.test(ctx.prompt || '')) return opsLine(ctx, t, s);
    return null;
  },
  lines: [
    // the expression sandbox: `data` (the INPUT panel)
    [/^Current node: (.+?)\. It can read:$/, 'The node $1 sees the items of the nodes before it. This is the INPUT panel of the editor: drag a field from it into a parameter and n8n writes the expression for you.'],
    [/^\$json\s+\(input from "(.+)"\)$/, '`$json` is the input item of the current node, from the node directly before it (here "$1").'],
    [/^\$\('(.+)'\)\.item\.json$/, '`$(\'$1\').item.json` reads the data of that earlier node by name, even when other nodes sit between.'],
    [/^\$now\s+= (.+)$/, '`$now` is the current time as a Luxon date, here $1; the real value uses the workflow\'s time zone.'],
    // the webhook / editor sandbox
    [/^Listening for test event… \(stops after one call, or after (\d+) s\)$/, 'The editor\'s "Listen for test event": the webhook\'s TEST URL is registered for one call, or $1 seconds, and then unregistered again.'],
    [/^Test URL: (\S+) \((\w+)\)$/, 'The test URL ($2): it works only while the editor is listening, and its data is shown on the canvas. The production URL has `/webhook/` instead of `/webhook-test/`.'],
    [/^\(The editor shows the data on the canvas\. Listening has stopped\.\)$/, 'A test call arrived: the editor shows its data and stops listening, so the test URL is dead again until you listen anew.'],
    [/^\(Production execution #(\d+) saved in Executions\.\)$/, 'A call to the production URL is a real execution (#$1), stored under Executions. A test call is not stored there.'],
    [/^Published workflow (\S+) \((.+)\)\. Picked up within ~(\d+) s, no restart\.$/, '`n8n publish:workflow` made the live version of `$1` ($2) active, like the Publish button. The running instance picks it up in about $3 seconds, with no restart.'],
    [/^Production URL: (\S+)$/, 'The production URL: the address that works while the workflow is published, whether or not the editor is open.'],
    [/^Live config: respond: (\S+)$/, 'How the live version answers the caller: `$1`. `immediately` returns at once and runs on in the background; `respond-node` waits for a Respond to Webhook node.'],
    [/^Draft: Respond = (.+)$/, 'The setting changed in the DRAFT only: the Webhook now responds with "$1". Callers keep getting the old behaviour until you publish.'],
    [/^Added node "(.+)" \((\d+), body (.+)\)\.$/, 'A `$1` node was added to the draft: it answers with status $2 and the body $3 (an expression, evaluated per call).'],
    [/^The live version is unchanged until you publish\.$/, 'Editing never touches the running workflow: the live webhook uses the last PUBLISHED version. Publish to apply your draft.'],
    [/^Published\.$/, 'The draft is now the live version.'],
    [/^Unpublished\. The production URL is no longer registered\.$/, 'The workflow\'s triggers are off: schedules stop and the production URL answers 404. The draft is kept; publish again to bring it back.'],
    [/^HTTP\/1\.1 200 OK$/, '200 OK: n8n accepted the call.'],
    [/^HTTP\/1\.1 404 Not Found$/, '404: n8n has no webhook for this URL and method: the test URL is not being listened to, the workflow is not published, or the method is wrong.'],
    [/^\{"message":"Workflow got started"\}$/, 'The default answer of "Respond: Immediately": n8n replied before running anything. To return data to the caller, use "When Last Node Finishes" or a Respond to Webhook node.'],
    [/^\{"code":404,"message":"This webhook is not registered for GET requests\. Did you mean to make a POST request\?"\}$/, 'A webhook is registered for one HTTP method only. This one is POST, so a GET (the default of `curl` without `-X POST`) gets a 404 with this hint.'],
    // the n8n CLI inside docker
    [/^Successfully exported (\d+) workflows? as separate files into (\S+)\.$/, '`n8n export:workflow --backup` wrote $1 workflow(s) as one JSON file each into `$2`, a path INSIDE the container. Compare the count with the editor, then copy the folder out with `docker cp`.'],
    [/^Successfully exported (\d+) credentials as separate files into (\S+)\.$/, '`n8n export:credentials --backup` wrote $1 credential(s) into `$2` inside the container.'],
    [/^\(Still encrypted with this instance's key\.\)$/, 'Without `--decrypted` the credential files stay encrypted with the instance\'s encryption key. That is the safe way, but they are useless without that key.'],
    [/^Successfully copied (\d+) files to (\S+)$/, '`docker cp` copied $1 files to `$2`. A `container:/path` on either side of the command means a path inside the container.'],
    [/^\(no volume: its workflows and key are gone\)$/, 'Removing a container that has no volume deletes everything stored inside it: the workflows, the credentials and the encryption key. Only the backup copied out earlier survives.'],
    [/^Started container (\S+) \(volume (\S+) → (\S+)\)$/, 'The new container `$1` runs with the volume `$2` mounted at `$3`: n8n\'s data folder. `-e N8N_ENCRYPTION_KEY=…` gives it the old key, so imported credentials can be decrypted.'],
    [/^Successfully imported (\d+) workflows?\. \(Same IDs are overwritten; imported workflows are unpublished\.\)$/, '`n8n import:workflow` loaded $1 workflow(s). A workflow with the same ID is overwritten without asking, and imported workflows start unpublished: publish them again.'],
    [/^Successfully imported (\d+) credentials\.$/, '`n8n import:credentials` loaded $1 credential(s). It succeeds even with the wrong key: the failure only shows when a node uses the credential.'],
    [/^Check: (\d+) of (\d+) credentials decrypt\. ✓$/, 'The lab\'s check: $1 of $2 imported credentials decrypt with this instance\'s key. Anything less means the key differs from the one that encrypted them.'],
    [/^VOLUME NAME$/, 'The header of `docker volume ls`: one row per named volume.'],
    [/^n8n_data$/, 'The volume `n8n_data`: where the data folder of the n8n container is kept, so it outlives the container.'],
    [/^Initializing n8n process$/, 'n8n started and is loading its settings, database and nodes.'],
    [/^n8n ready on (\S+), port (\d+)$/, 'n8n listens on port $2 (on every interface: `$1` is the IPv6 wildcard).'],
    [/^Version: (\S+)$/, 'The n8n version in this image: $1. Check it after an upgrade, and pin the tag instead of using latest.'],
    [/^Editor is now accessible via:$/, 'The URL n8n believes it is reached at. Behind a proxy set `N8N_EDITOR_BASE_URL` and `N8N_WEBHOOK_URL`, or links and webhook URLs show localhost.'],
    [/^http:\/\/localhost:5678$/, 'The editor address on this machine, from the port mapping `-p 5678:5678`.'],
    [/^\(following… new lines would appear here; Ctrl-C stops\)$/, '`docker logs -f` keeps the command open and prints new log lines as they appear. Ctrl-C ends it; the container keeps running.'],
    [/^Status: Downloaded newer image for (\S+)$/, 'Docker pulled the image `$1`.'],
    [/^\(Pulling does not touch running containers: rm and run again to switch\.\)$/, 'A pull only downloads the image. The running container still uses the old one until you remove it and run again from the new image (the data stays in the volume).'],
    [/^docker: Error response from daemon: Conflict\. The container name "\/(\S+)" is already in use\. Remove it with: (.+)$/, 'A container named `$1` already exists (running or stopped), and names are unique. Remove it with `$2` (its data stays in the volume) and run again.'],
    // the AI Agent sandbox
    [/^Tool "(\S+)" attached\.$/, 'The tool `$1` is now connected to the AI Agent. The model sees only its name and description, and decides by itself when to call it.'],
    [/^\s+Description: (.+)$/, 'The tool\'s description: the only thing the model reads to decide when to use it. Write it like documentation.'],
    [/^\s+URL: (\S+) *\{\{ \$fromAI\('(\w+)', '(.+?)', '(\w+)'\) \}\}$/, 'The URL the tool calls: `$fromAI(\'$2\', …)` is a placeholder the MODEL fills in at call time (the $4 `$2`: "$3") before n8n sends the request.'],
    [/^\s+URL: (.+)$/, 'The URL the tool calls when the model uses it; `{{ $fromAI(…) }}` parts are filled in by the model.'],
    [/^\s+↳ step (\d+): (\w+)\((.*)\) → (.+)$/, 'Step $1 of the agent\'s loop: the model chose to call the tool `$2` with $3, and the tool returned $4. The model reads that result and then either calls another tool or answers.'],
    [/^Agent: (.+)$/, 'The agent\'s final answer to the chat message, written by the model from the tool results and (if attached) the memory.'],
    [/^Simple Memory attached\. Session key: (.+) · Context window: (\d+)$/, 'Memory keeps the last $2 messages per session, so the agent remembers "it" means order 1042. The session key `$1` separates the conversations of different users. Not for queue mode: use Postgres or Redis memory there.'],
    [/^Max iterations = (\d+)$/, 'One message may take at most $1 rounds of "model decides, tool runs" (default 10). Too low breaks real questions; too high lets a confused agent burn tokens.'],
    [/^Error: Agent stopped due to max iterations\.$/, 'The agent used all its allowed rounds before it could answer, so n8n stopped it. Raise the limit for questions that need many tool calls, or make the tools do more per call.'],
    [/^Chat Model: (\w+)$/, 'The language model of the agent: $1. An agent needs one.'],
    [/^Memory: (.+)$/, 'The memory node of the agent: $1.'],
    [/^Tools: (.+)$/, 'The tools the model may call: $1. An agent needs at least one.'],
    [/^Max iterations: (\d+)$/, 'The cap on model/tool rounds per message: $1.'],
  ],
};
