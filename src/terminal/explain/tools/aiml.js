// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// The ai-engineering course (an LLM API, MCP and traces, a FastAPI + Next.js + pgvector app, evals) and the ml-foundations course
// (ollama, vLLM, a NumPy XOR network, Unsloth LoRA fine-tuning on Colab, GGUF export). psql lines of these labs are the postgres tool's.

const FILES = {
  'README.md': 'The model card Unsloth/PEFT generated for the adapter: base model and training settings.',
  'adapter_config.json': 'The LoRA settings: base model name, rank r, alpha and the target modules that got adapters.',
  'adapter_model.safetensors': 'The trained LoRA weights, and only those: a few tens of MB instead of the whole model. It needs the base model to run.',
  'chat_template.jinja': 'The template that turns a list of chat messages into the exact token text the model was trained on.',
  'merges.txt': 'The byte-pair merge rules of the tokenizer (BPE).', 'vocab.json': 'The tokenizer\'s vocabulary: every token and its id.', 'tokenizer.json': 'The whole tokenizer in one file (vocabulary, merges and rules).',
  'special_tokens_map.json': 'Which tokens act as begin, end and padding markers.', 'tokenizer_config.json': 'Tokenizer settings, including the chat template and the special tokens.',
};
const PKG = { bitsandbytes: 'loads and trains the base model in 4-bit', peft: 'LoRA: trains small adapter matrices instead of every weight', trl: 'the SFT trainer that runs the supervised fine-tuning loop', unsloth: 'faster, lower-memory fine-tuning kernels and helpers', unsloth_zoo: 'Unsloth\'s support library', xformers: 'memory-efficient attention kernels' };
const SHOW = { architecture: 'The model family: `qwen2` is Qwen 2/2.5\'s transformer design. Tools such as ollama pick the code path from it.', parameters: 'How many learned weights the model has: 7.6B = 7.6 billion. It drives memory and speed.', 'context length': 'The most tokens (prompt plus answer) the model can attend to at once: 32,768 here.', 'embedding length': 'The width of the vectors the model uses inside: each token becomes a list of this many numbers (3584).', quantization: 'How the weights are stored: Q4_K_M is a 4-bit GGUF format ("K" = k-quant, "M" = medium quality). About a quarter of the size of 16-bit, with a small quality loss.' };
const STOP = { end_turn: 'The model finished its answer naturally.', max_tokens: 'The answer was CUT OFF: it hit the `max_tokens` limit before it was done. Raise `max_tokens` (and expect more output tokens to pay for), or ask for a shorter answer.', tool_use: 'The model wants to call a tool, and waits for its result.', stop_sequence: 'It stopped at one of your stop sequences.' };

function xor(ctx, m) {
  const lr = (/\bLR=([\d.]+)/.exec(ctx.cmd) || [])[1];
  const step = Number(m[1]), loss = Number(m[2]);
  const first = Number((/^step\s+0\s+loss ([\d.]+)/.exec(ctx.out.find(l => /^step\s+0\s/.test(l.text))?.text || '') || [])[1]);
  let body = `The training loss at step ${step}: ${m[2]}. Loss is how wrong the network is on the XOR table, lower is better. A step is one pass of "predict, measure the loss, nudge the weights downhill".`;
  if (step === 0) body = `The first step: loss ${m[2]}. A value near 0.69 (ln 2) is what a model that answers 50/50 for everything scores, so the network starts out knowing nothing.`;
  else if (first && loss > first * 1.5) body = `Step ${step}: the loss ${m[2]} is HIGHER than at the start (${first}). The steps are so big that each update overshoots the valley: the learning rate${lr ? ' (LR=' + lr + ')' : ''} is too high.`;
  else if (first && step >= 800 && loss > first * 0.5) body = `Step ${step}: the loss is only ${m[2]}, barely below the start (${first}). It is going down but far too slowly: the learning rate${lr ? ' (LR=' + lr + ')' : ''} is too small for this many steps.`;
  else if (step >= 900) body = `The last step: loss ${m[2]}. It has settled near zero, so the network has learned XOR.`;
  return { title: 'Training log', body };
}

function explainTable(ctx, t, s) {
  const cmd = ctx.cmd.replace(/^!/, '').trim();
  let m;
  if (/^http\b/.test(cmd)) {
    if (/^\{$/.test(s)) return { title: 'Response body', body: 'The JSON body of the API response: the model\'s answer and its accounting.' };
    if (/^\}$/.test(s)) return { title: 'Response body', body: 'End of the JSON body.' };
    if ((m = /^"content": \[\{"type": "text", "text": "(.*)"\}\],?$/.exec(s))) return { title: 'content', body: `The model's answer as a list of content blocks; this one is a \`text\` block: "${m[1]}". Read \`content[0].text\` in code.` };
    if ((m = /^"usage": \{"input_tokens": (\d+), "output_tokens": (\d+)\},?$/.exec(s))) return { title: 'usage', body: `What you are billed for: ${m[1]} tokens in (your prompt) and ${m[2]} tokens out (the answer). Output tokens cost more than input tokens, so log both.` };
    if ((m = /^"stop_reason": "(\w+)"$/.exec(s))) return { title: 'stop_reason', body: STOP[m[1]] || `Why the model stopped: ${m[1]}.` };
  }
  if (/^mcp tools\b/.test(cmd) && (m = /^(\w+)\s{2,}(.+)$/.exec(s))) return { title: 'An MCP tool', body: `The tool \`${m[1]}\`, with the description the model reads to decide when to call it: "${m[2]}".` };
  if (/^span inspect\b/.test(cmd)) {
    if ((m = /^(\S+) \((tr_\w+)\)$/.exec(s))) return { title: 'Span', body: `The span \`${m[1]}\` of trace \`${m[2]}\`: one step (an LLM call or a tool call) of that request.` };
    if ((m = /^duration\s+(\d+) ms$/.exec(s))) return { title: 'duration', body: `The step took ${m[1]} ms. ${Number(m[1]) > 2000 ? 'It is the slow one: look at what it ran.' : ''}`.trim() };
    if ((m = /^tokens\s+([\d,]+)$/.exec(s))) return { title: 'tokens', body: m[1] === '0' ? 'No tokens: this step is not an LLM call (a database or API tool), so it costs time but no model money.' : `${m[1]} tokens went through the model in this step: input plus output. This is what you pay for.` };
    if ((m = /^cost\s+(\$[\d.]+)$/.exec(s))) return { title: 'cost', body: `The money this step cost: ${m[1]}, from its tokens and the model's price.` };
    if (/^(?:SELECT|INSERT|UPDATE|DELETE) /.test(s)) return { title: 'The query', body: 'The SQL this tool call ran. `$1` is a bound parameter: the value is sent separately from the text, which also prevents SQL injection.' };
    if ((m = /^input ([\d,]+) tokens: (.+)$/.exec(s))) return { title: 'The input', body: `The model was sent ${m[1]} tokens: ${m[2]}. Input size is the cost driver here.` };
  }
  if (/\bxor\.py\b/.test(cmd) && (m = /^step\s+(\d+)\s+loss ([\d.]+)$/.exec(s))) return xor(ctx, m);
  if (/\bxor\.py\b/.test(cmd) && (m = /^predictions: \[(.+)\]$/.exec(s))) {
    const p = m[1].trim().split(/\s+/).map(Number), good = p[0] < .1 && p[1] > .9 && p[2] > .9 && p[3] < .1;
    return { title: 'predictions', body: `The network's outputs for the four XOR inputs (0,0), (0,1), (1,0), (1,1): ${m[1]}. The right answers are 0, 1, 1, 0, so ${good ? 'it learned XOR: each is close to its target.' : 'it did not learn XOR: the numbers are not near 0, 1, 1, 0.'}` };
  }
  if (/\bllama-quantize\b/.test(cmd) && (m = /^llama_model_quantize_impl: (model|quant) size\s+=\s+([\d.]+) MB$/.exec(s))) return { title: 'llama-quantize', body: m[1] === 'model' ? `The input model: ${m[2]} MB in 16-bit floats.` : `The quantized model: ${m[2]} MB. Q4_K_M keeps about 4.5 bits per weight, so it is roughly a third of the size and runs on smaller machines, with a small quality loss.` };
  if (/\bnvidia-smi\b/.test(cmd)) {
    if ((m = /NVIDIA-SMI (\S+)\s+Driver Version: (\S+)\s+CUDA Version: (\S+)/.exec(s))) return { title: 'nvidia-smi', body: `The tool and driver versions (${m[1]}, driver ${m[2]}), and the highest CUDA version that driver supports (${m[3]}). Libraries such as PyTorch must be built for a CUDA version the driver supports.` };
    if ((m = /^\|\s+(\d+)\s+(.+?)\s+Off \|\s+(\d+)MiB \/ (\d+)MiB \|\s+(\d+)%\s+(\w+)\s+\|$/.exec(s))) return { title: 'nvidia-smi', body: `GPU ${m[1]}, a ${m[2]}. ${m[3]} MiB of its ${m[4]} MiB memory is in use (${Number(m[4]) > 15000 ? 'about 15 GB, enough for 4-bit fine-tuning of a 1.5B model' : 'check this against what the model needs'}), the GPU is ${m[5]}% busy, and the mode is ${m[6]}.` };
  }
  if (/\bpip install\b/.test(cmd) && (m = /^Successfully installed (.+)$/.exec(s))) return { title: 'pip', body: 'The packages that were installed (with their dependencies): ' + m[1].split(/\s+/).map(p => PKG[p] ? `${p} ${PKG[p]}` : p).join('; ') + '.' };
  if (/\bollama show\b/.test(cmd) && (m = /^\s+([a-z ]+?)\s{2,}(\S+)$/.exec(t)) && SHOW[m[1]]) return { title: m[1], body: `${m[2]}. ${SHOW[m[1]]}` };
  if (/\bollama show\b/.test(cmd) && /^Model$/.test(s)) return { title: 'ollama show', body: 'The section of the model\'s metadata read from its GGUF file.' };
  if (/\bls\b.*ticket-lora/.test(cmd)) { const ns = s.split(/\s{2,}/); if (ns.every(n => FILES[n])) return { title: 'The adapter folder', body: 'The files of the saved LoRA adapter.', rows: ns.map(n => [n, '', FILES[n]]) }; }
  if (/\bhead\b.*\.jsonl/.test(cmd) && /^\{"ticket"/.test(s)) return { title: 'One training example', body: 'One line of a JSONL file: a ticket (the input) and the JSON the model should answer with (`category`, `priority`, `summary`). Fine-tuning shows the model hundreds of such pairs until it always answers in that shape.' };
  if (/\bls -lh\b.*gguf/.test(cmd) && (m = /^-\S+\s+\d+\s+\S+\s+\S+\s+(\S+)\s+(\S+\.gguf)$/.exec(s))) return { title: 'A GGUF file', body: `\`${m[2]}\` is ${m[1]}: ${/f16/.test(m[2]) ? '16-bit floats, the full-size merged model' : /q4_k_m/i.test(m[2]) ? 'the 4-bit Q4_K_M quantization, about a third of the f16 file' : 'a GGUF model file (the format llama.cpp and ollama load)'}.` };
  if (/\btrain\.py\b/.test(cmd) && /^\{"category"/.test(s)) return { title: 'A sample answer', body: 'After training, the script asks the fine-tuned model to classify a test ticket: it answers in the JSON shape of the training examples (`category`, `priority`, `summary`).' };
  if (/\bollama (?:run|create)\b/.test(cmd) && /^\{.*\}$/.test(s)) { try { const o = JSON.parse(s); return { title: 'The model\'s answer', body: `The fine-tuned model answered with JSON of the shape it was trained on: ${Object.keys(o).join(', ')}. A model that always answers like this can be parsed by code without retries.` }; } catch { return null; } }
  if (/\bollama run\b/.test(cmd) && !/^(?:pulling|verifying|success)/.test(s)) return { title: 'The model\'s answer', body: 'What the model generated for your prompt, printed after the model was loaded.' };
  return null;
}

export default {
  id: 'aiml',
  cmd: /^(?:python3?|ollama|llm|vllm|llama-quantize|uvicorn|http|mcp|trace|span|uv|npm|open|nvidia-smi|!)\b|\buv run\b|^(?:cat|echo)\b.*\.env\b|^ls\b.*\.gguf\b/,
  prompt: /^(?:agent|api|docsbot\/api|colab) ?[$>]\s*$/,
  tables: [
    { head: ['SPAN', 'MS', 'TOKENS', 'COST'], title: 'A span of a trace', cols: { SPAN: 'One step of the request: `llm.…` is a model call, `postgres.query` or `github.…` is a tool call. The last row is the total.', MS: 'How long the step took, in milliseconds. The slowest span is where to look first.', TOKENS: 'Tokens the step sent through the model (input plus output). A tool call that is not an LLM call shows 0.', COST: 'What those tokens cost in dollars at the model\'s price.' } },
    { head: ['ID', 'REQUEST', 'MS', 'TOKENS', 'COST'], title: 'A trace', cols: { ID: 'The trace id: `trace show <id>` opens it.', REQUEST: 'The user request this trace recorded.', MS: 'Total time of the whole request in milliseconds.', TOKENS: 'All tokens used by its model calls.', COST: 'The total cost of the request in dollars.' } },
    { head: ['SERVER', 'TRANSPORT', 'STATUS'], title: 'An MCP server', cols: { SERVER: 'The name of a configured MCP server.', TRANSPORT: { what: 'How the host talks to it.', values: [[/^stdio$/, '`stdio`: a local process the host starts, talking over stdin and stdout.'], [/^HTTP$/, '`HTTP`: a remote server reached over Streamable HTTP.']] }, STATUS: { what: 'Whether there is a live connection.', values: [[/^connected$/, '`connected`: the session is open and its tools are in the model\'s context.'], [/^available$/, '`available`: configured, but not connected yet.']] } } },
    { head: ['NAME', 'IMAGE', 'SERVICE', 'STATUS'], cmd: /^docker compose ps\b/, title: 'A compose service', cols: { NAME: 'The container\'s name: project, service and instance number.', IMAGE: 'The image it runs; `pgvector/pgvector:pg16` is Postgres 16 with the pgvector extension built in.', SERVICE: 'The service name in compose.yaml.', STATUS: { what: 'The container\'s state.', values: [[/healthy/, 'Up, and its health check passes.']] } } },
  ],
  explain(ctx) {
    const t = ctx.out[ctx.i].text, s = t.trim();
    if (!s) return null;
    return explainTable(ctx, t, s);
  },
  lines: [
    // ai-engineering: the LLM API (HTTPie)
    [/^HTTP\/1\.1 200 OK$/, '200 OK: the API accepted the request and the body below is the model\'s reply.'],
    [/^next: (.+)$/, 'The lab suggests the next command: `$1`.'],
    [/^connected to (\S+) over (\w+) · protocol handshake ok$/, 'The host started or reached the MCP server `$1` over $2 and finished the handshake (it learned the server\'s capabilities). Its tools can now be listed and called.'],
    [/^tr_\w+ · "(.+)"$/, 'A trace: the record of everything done to answer the request "$1". Each row below is one span (an LLM or tool call).'],
    [/^(?:total)\s+\d+\s+[\d,]+\s+\$[\d.]+$/, 'The totals of the trace: time, tokens and cost of the whole request.'],
    // ai-engineering: the app
    [/^INFO: {5}Will watch for changes in these directories: (.+)$/, '`--reload`: uvicorn restarts the server when a `.py` file in $1 changes. It does NOT watch `.env`, so a changed environment variable needs a manual restart.'],
    [/^INFO: {5}Uvicorn running on (\S+) \(Press CTRL\+C to quit\)$/, 'The ASGI server (uvicorn) listens on $1: `127.0.0.1` is only reachable from this machine, port 8000.'],
    [/^INFO: {5}Application startup complete\.$/, 'The FastAPI app finished its startup code and is ready for requests.'],
    [/^\[uvicorn\] INFO: {5}(\S+) - "(\w+) (\S+) HTTP\/1\.1" (\d+) (.+)$/, 'The access log: a request from $1, `$2 $3`, answered with $4 $5. A 200 here was sent before the streaming body failed, so the status looks fine even though the answer broke.'],
    [/^\[uvicorn\] ERROR: {4}Exception in ASGI application$/, 'An exception escaped the FastAPI code while handling the request. The lines after it are the traceback.'],
    [/^\[uvicorn\] openai\.AuthenticationError: Error code: 401 - (.+)$/, 'The LLM provider rejected the call with 401: no API key was sent. The server read `LLM_API_KEY` at startup; put the key in `.env` and restart it.'],
    [/^curl: \(18\) transfer closed with outstanding read data remaining$/, 'The server ended the streamed response early, after the headers had gone out with 200. curl reports the broken stream (exit 18); the real error is in the server log.'],
    [/^# \.env has the key now, but uvicorn read settings at startup\. --reload only watches \.py files: restart it\.$/, 'The lab\'s note: settings are read once at startup, and `--reload` only watches Python files. Stop uvicorn and start it again.'],
    [/^\{"status":"ok"\}$/, 'The health endpoint\'s answer: the API process is up and serving. It says nothing about the database or the LLM key.'],
    [/^> web@(\S+) dev$/, 'npm prints the script it runs: the package `web` version $1, script `dev`.'],
    [/^> next dev$/, 'The command of the `dev` script: the Next.js development server with hot reload.'],
    [/^\s+▲ Next\.js$/, 'The Next.js banner.'],
    [/^\s+- Local:\s+(\S+)$/, 'The address of the dev server: $1.'],
    [/^\s+- Environments: (\S+)$/, 'The env files Next.js loaded: `$1`. Only variables starting with `NEXT_PUBLIC_` are inlined into the browser bundle.'],
    [/^ ✓ Ready in (\S+)$/, 'The dev server is ready after $1.'],
    [/^\[browser\] (.+)$/, 'What the page shows in the browser: $1.'],
    [/^\[console\] GET (\S+) net::ERR_CONNECTION_REFUSED$/, 'The browser\'s console: the request to $1 was refused because nothing listens on that port. The page points at the wrong API address (here 8080, while the API runs on 8000).'],
    [/^NEXT_PUBLIC_API_URL=(\S+)$/, 'The address of the API baked into the frontend. `NEXT_PUBLIC_` variables are copied into the browser code at build/start, so they are public and a change needs a reload.'],
    [/^\(next dev\) Reload env: (\S+)$/, 'Next.js noticed the change to `$1` and reloaded the variables.'],
    [/^LLM_BASE_URL=(\S+)$/, 'The base URL of the LLM API ($1). Any OpenAI-compatible server works here.'],
    [/^LLM_API_KEY=(.+)$/, 'The secret key for the LLM provider. The lab hides it; real keys never go into git (`.env` is git-ignored).'],
    [/^LLM_MODEL=(\S+)$/, 'The chat model the app asks for ($1).'],
    [/^EMBED_MODEL=(\S+)$/, 'The embedding model used for chunks and queries ($1). They must be the same model.'],
    [/^EMBED_DIM=(\d+)$/, 'The number of dimensions the embedding model returns ($1). The `vector($1)` column must have exactly this size.'],
    [/^Resolved (\d+) packages in (\S+)$/, 'uv worked out a consistent set of $1 packages in $2.'],
    [/^Installed (\d+) packages? in (\S+)$/, 'uv installed $1 new package(s) into the project\'s environment in $2.'],
    [/^ \+ (\S+?)(?:==(\S+))?$/, 'A package that was added to the environment: `$1`, version $2 (pinned in `uv.lock`).'],
    [/^\[\+\] Running (\d+)\/(\d+)$/, 'Compose finished $1 of $2 resources: the network, the volume and the container.'],
    [/^ ✔ (Network|Volume|Container) (\S+)\s+(\w+)$/, '$1 $2: $3 (compose creates the network and volume first, then the container).'],
    [/^(\S+\.md): (\d+) chunks$/, '`ingest.py` split `$1` into $2 chunks and stored an embedding for each: the pieces retrieval will search.'],
    [/^(\S+) returns (\d+) dims, but EMBED_DIM=(\d+)$/, 'The model `$1` returns vectors of $2 numbers, but the config and the `vector($3)` column expect $3. Ingestion stops: change the column and `EMBED_DIM` together, and re-embed everything.'],
    [/^faithfulness\s+([\d.]+)\s+\(gate ([\d.]+)\)$/, 'Faithfulness: the share of answers supported by the retrieved sources: $1. The gate is $2: below it the eval run fails, and so should the deploy.'],
    [/^citation_rate\s+([\d.]+)$/, 'The share of answers that cite a source: $1.'],
    [/^pass_rate\s+([\d.]+)$/, 'The share of eval cases that passed every check: $1.'],
    [/^FAIL (.+?) (\{.+\})$/, 'The eval case "$1" failed. The checks: $2. Here the answer cited a source but stated something the sources do not support (`faithful: False`).'],
    [/^Seq Scan on (\S+) \(([\d.]+\w?) rows\)\. Add an index on (.+)\.$/, 'The lab\'s diagnosis of the slow span: the query reads every row of `$1` ($2 rows) because nothing indexes the column it filters on. An index on `$3` turns the scan into a lookup.'],
    [/^Fix: (.+)$/, 'The lab\'s suggested fix for the expensive span: $1'],
    [/^-SYSTEM = \(.*Answer only from the sources\./, 'The removed line of the diff: the old system prompt told the model to answer ONLY from the retrieved sources. That rule is what keeps answers grounded.'],
    [/^\+SYSTEM = \(.*use what you know/, 'The added line: the new system prompt lets the model "use what you know" when the sources are thin. It sounds friendlier but invites answers the docs do not support: this is the change that lowered faithfulness, so the revert restores the old rule.'],
    [/^last commit: (.+)$/, 'The lab shows the latest commit of the branch: "$1".'],
    // ml-foundations
    [/^pulling manifest$/, 'ollama asks the registry which layers (weights, template, settings) the model consists of.'],
    [/^pulling model\s+(\d+)% ▕.+▏ (\S+ \S+)$/, 'Downloading the model weights: $1% done, $2 in total. A 7B model at 4-bit is about 4.7 GB.'],
    [/^verifying sha256 digest$/, 'ollama checks the download against its hash, so a corrupt or tampered file is rejected.'],
    [/^success$/, 'The step finished without error.'],
    [/^ {2}Model$/, 'The section of the model\'s metadata that `ollama show` prints.'],
    [/^INFO {2}quantization: (\w+)$/, 'vLLM loads the model with $1 quantization (AWQ: 4-bit weights chosen with the activations in mind). Smaller weights leave more GPU memory for the KV cache.'],
    [/^INFO {2}model weights: (\S+ \S+)$/, 'The weights take $1 of GPU memory.'],
    [/^INFO {2}rest of the GPU memory goes to the KV cache$/, 'vLLM gives what is left to the KV cache: the stored attention keys and values of running requests. More cache means more requests served at once.'],
    [/^INFO {2}serving on (\S+)$/, 'The OpenAI-compatible HTTP server is up on $1: any OpenAI client can use it by changing its base URL.'],
    [/^saved loss\.png$/, 'The script plotted the loss against the step and saved it as `loss.png`: look at the curve, not only at the numbers.'],
    [/^Loading (\S+) \((\w+)\)$/, 'Loading the base model `$1` in $2 precision to merge the adapter into it.'],
    [/^Merged (\S+) into the base weights$/, 'The LoRA adapter `$1` was added into the base model\'s weights, so one ordinary model remains and no adapter is needed at inference.'],
    [/^Saved (\S+) \((\S+), (\S+ \S+)\)$/, 'The merged model was written to `$1` as `$2` ($3, 16-bit).'],
    [/^INFO:hf-to-gguf:Loading model: (\S+)$/, 'llama.cpp\'s converter reads the Hugging Face model in `$1`.'],
    [/^INFO:hf-to-gguf:Model architecture: (\w+)$/, 'The converter recognised the architecture `$1`; it must be one that llama.cpp supports.'],
    [/^INFO:hf-to-gguf:Model successfully exported to (\S+)$/, 'The model is now a single GGUF file, `$1`, the format llama.cpp and ollama load.'],
    [/^main: quantizing '(\S+)' to '(\S+)' as (\w+)$/, 'llama-quantize rewrites `$1` as `$2` using the $3 scheme (4-bit weights, mixed precision for the sensitive layers).'],
    [/^main: quantize time = ([\d.]+) ms$/, 'The quantization took $1 ms.'],
    [/^gathering model components$/, '`ollama create` collects the pieces named in the Modelfile.'],
    [/^copying file sha256:(\S+) 100%$/, 'The GGUF file is copied into ollama\'s store under its hash.'],
    [/^parsing GGUF$/, 'ollama reads the GGUF header: architecture, sizes and tokenizer.'],
    [/^writing manifest$/, 'ollama writes the manifest that makes it a named model you can `ollama run`.'],
    [/^Unsloth: (.+?), ([\d.]+) GB\. Loading (\S+) in 4-bit\.$/, 'Unsloth found the GPU: $1 with $2 GB. It loads `$3` with its weights quantized to 4-bit (QLoRA), so the base model fits in little memory.'],
    [/^Trainable parameters = ([\d,]+) of ([\d,]+) \(([\d.]+)% trained\)$/, 'LoRA trains only $1 of the model\'s $2 weights ($3%): the small adapter matrices. The base weights stay frozen, which is why it fits on a free GPU.'],
    [/^Map: 100% (\d+)\/(\d+)$/, 'The dataset\'s $2 examples were formatted and tokenized.'],
    [/^Step\s+Training Loss$/, 'The training log: the step number and the loss at that step. It should fall quickly and then flatten.'],
    [/^\s+(\d+)\s+([\d.]+)$/, 'Step $1: training loss $2. A loss that keeps falling means the model is learning the training examples; check on held-out data that it is not only memorizing.'],
    [/^\{'train_runtime': ([\d.]+), 'epoch': ([\d.]+)\}$/, 'The training summary: it ran for $1 seconds and went through the dataset $2 times (epochs).'],
    [/^INVALID: (.+)$/, 'The evaluation found an answer that is not valid JSON (it was cut off or malformed): $1. These are the cases that would break a parser.'],
    [/^valid JSON\s+(\d+)\/(\d+) = (\d+)%$/, '$1 of $2 answers parsed as JSON ($3%). This is the first check: no use scoring the fields of an answer that cannot be read.'],
    [/^right keys\s+(\d+)\/(\d+)\s+right category\s+(\d+)\/(\d+)$/, 'Of the answers, $1/$2 had exactly the expected keys, and $3/$4 chose the correct category: the real accuracy metric, once the JSON is valid.'],
  ],
};
