// A PromQL engine over the synthetic series in obsdata.js: lexer, parser with type checking, evaluator (instant, range, subqueries).
// Pure: no DOM, no clock (the lab's "now" is OBS_NOW), deterministic. It follows Prometheus 3.17 (December 2026): left-open range
// selectors and lookback, 5 minute lookback delta, rate() extrapolation, counter resets, Kahan sums, vector matching rules and the
// error texts of the HTTP API. scripts/observability-vs-real.mjs checks it against a real Prometheus. KNOWN simplifications:
//   - no native histograms (histogram_count() and friends return nothing), no experimental functions, no anchored/smoothed modifiers
//   - no stale markers (the loaded data has none, so a dead target's series fade out after the lookback delta instead of at once)
//   - regular expressions use the JavaScript engine (RE2 differs on exotic patterns); regexp error texts cover the common cases
const OBS_LOOKBACK_MS = 300000, OBS_SUBQ_STEP_MS = 60000; // --query.lookback-delta (5m); default subquery step = global evaluation_interval (1m)

function OBS_Err(type, msg) { this.type = type; this.msg = msg; }
const OBS_KEYWORDS = new Set(['and', 'or', 'unless', 'by', 'without', 'on', 'ignoring', 'group_left', 'group_right', 'offset', 'bool', 'atan2']);
const OBS_AGGS = new Set(['sum', 'min', 'max', 'avg', 'group', 'stddev', 'stdvar', 'count', 'count_values', 'bottomk', 'topk', 'quantile']);
const OBS_EXP_AGGS = new Set(['limitk', 'limit_ratio']);
const OBS_EXP_FUNCS = new Set(['mad_over_time', 'ts_of_min_over_time', 'ts_of_max_over_time', 'ts_of_last_over_time', 'ts_of_first_over_time', 'sort_by_label', 'sort_by_label_desc', 'info', 'double_exponential_smoothing', 'integral', 'histogram_quantiles', 'max_of', 'min_of']);
const OBS_NATIVE = new Set(['histogram_count', 'histogram_sum', 'histogram_avg', 'histogram_fraction', 'histogram_stddev', 'histogram_stdvar']);
const OBS_UNIT_MS = { ms: 1, s: 1000, m: 60000, h: 3600000, d: 86400000, w: 604800000, y: 31536000000 };
const OBS_TYPE_NAME = { scalar: 'scalar', string: 'string', vector: 'instant vector', matrix: 'range vector' };

// name -> [argument types, result type, extra]. 'vector?' marks an optional trailing argument.
const OBS_FN = (() => {
  const F = {}, def = (names, args, ret, o = {}) => names.split(' ').forEach(n => { F[n] = { args, ret, ...o }; });
  def('abs ceil floor exp sqrt ln log2 log10 sgn sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh deg rad', ['vector'], 'vector');
  def('round', ['vector', 'scalar?'], 'vector'); def('clamp', ['vector', 'scalar', 'scalar'], 'vector'); def('clamp_min clamp_max', ['vector', 'scalar'], 'vector');
  def('rate irate increase delta idelta deriv resets changes', ['matrix'], 'vector'); def('predict_linear', ['matrix', 'scalar'], 'vector');
  def('avg_over_time min_over_time max_over_time sum_over_time count_over_time stddev_over_time stdvar_over_time last_over_time first_over_time present_over_time', ['matrix'], 'vector');
  def('quantile_over_time', ['scalar', 'matrix'], 'vector'); def('histogram_quantile', ['scalar', 'vector'], 'vector');
  def('absent', ['vector'], 'vector'); def('absent_over_time', ['matrix'], 'vector'); def('scalar', ['vector'], 'scalar'); def('vector', ['scalar'], 'vector');
  def('time', [], 'scalar'); def('pi', [], 'scalar'); def('timestamp', ['vector'], 'vector');
  def('label_replace', ['vector', 'string', 'string', 'string', 'string'], 'vector'); def('label_join', ['vector', 'string', 'string', 'string...'], 'vector');
  def('sort sort_desc', ['vector'], 'vector'); def('day_of_month day_of_week day_of_year days_in_month hour minute month year', ['vector?'], 'vector');
  def('histogram_count histogram_sum histogram_avg histogram_stddev histogram_stdvar', ['vector'], 'vector'); def('histogram_fraction', ['scalar', 'scalar', 'vector'], 'vector');
  return F;
})();

/* ---------- lexer ---------- */
function OBS_lex(src) {
  const T = []; let i = 0, depth = 0, brace = 0, bracket = 0; const n = src.length;
  const err = (pos, msg) => { throw new OBS_Err('parse', { pos, msg }); };
  const push = (t, v, pos, end) => T.push({ t, v, pos, end });
  while (i < n) {
    const c = src[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '#') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== c) {
        if (src[j] === '\\' && c !== '`') { const e = src[j + 1]; const map = { n: '\n', t: '\t', r: '\r', '\\': '\\', '"': '"', "'": "'", a: '\x07', b: '\b', f: '\f', v: '\v' }; if (e in map) { s += map[e]; j += 2; continue; } err(j, 'unknown escape sequence ' + (e === undefined ? 'U+FFFFFFFFFFFFFFFF' : JSON.stringify(e).replace(/"/g, "'"))); }
        s += src[j++];
      }
      if (j >= n) err(n, 'unterminated quoted string');
      push('str', s, i, j + 1); i = j + 1; continue;
    }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
      const m = /^(0[xX][0-9a-fA-F]+|[0-9_]*\.?[0-9_]*(?:[eE][+-]?[0-9]+)?)/.exec(src.slice(i))[0];
      let j = i + m.length;
      if (/[a-zA-Z]/.test(src[j] || '') && !/^0[xX]/.test(m)) { // a duration such as 5m or 1h30m
        const d = /^(?:[0-9]+(?:ms|s|m|h|d|w|y))+/.exec(src.slice(i));
        if (d && !/[a-zA-Z0-9_]/.test(src[i + d[0].length] || '')) { push('dur', d[0], i, i + d[0].length); i += d[0].length; continue; }
        if (m.includes('.')) err(i, 'unknown unit "." in duration ' + JSON.stringify(/^[0-9.]+[a-zA-Z]+/.exec(src.slice(i))[0]));
        err(i, 'bad number or duration syntax: ' + JSON.stringify(m));
      }
      push('num', Number(m.replace(/_/g, '')), i, j); i = j; continue;
    }
    if (c === ':' && bracket > 0) { push(':', c, i, i + 1); i++; continue; }
    if (/[A-Za-z_:]/.test(c)) {
      const m = /^[A-Za-z_:][A-Za-z0-9_:]*/.exec(src.slice(i))[0], low = m.toLowerCase();
      if (low === 'inf' || low === 'nan') push('num', low === 'inf' ? Infinity : NaN, i, i + m.length);
      else if (OBS_KEYWORDS.has(low)) push('kw', low, i, i + m.length);
      else push('id', m, i, i + m.length);
      i += m.length; continue;
    }
    const two = src.slice(i, i + 2);
    if (['==', '!=', '<=', '>=', '=~', '!~'].includes(two)) { push('op', two, i, i + 2); i += 2; continue; }
    if ('+-*/%^=<>'.includes(c)) { push('op', c, i, i + 1); i++; continue; }
    if (c === '(') { depth++; push('(', c, i, i + 1); i++; continue; }
    if (c === ')') { if (depth === 0) err(i + 1, "unexpected right parenthesis ')'"); depth--; push(')', c, i, i + 1); i++; continue; }
    if (c === '{') { brace++; push('{', c, i, i + 1); i++; continue; }
    if (c === '}') { if (brace === 0) err(i, "unexpected right brace '}'"); brace--; push('}', c, i, i + 1); i++; continue; }
    if (c === '[') bracket++; if (c === ']') bracket = Math.max(0, bracket - 1);
    if (c === '[' || c === ']' || c === ',' || c === '@' || c === ':') { push(c, c, i, i + 1); i++; continue; }
    err(i, "unexpected character: " + JSON.stringify(c).replace(/^"|"$/g, "'"));
  }
  T.eofDepth = depth; T.eofBrace = brace;
  push('eof', '', n, n);
  return T;
}
const OBS_dur = s => { let ms = 0; for (const m of s.matchAll(/([0-9]+)(ms|s|m|h|d|w|y)/g)) ms += Number(m[1]) * OBS_UNIT_MS[m[2]]; return ms; };

/* ---------- parser ---------- */
function OBS_parse(src) {
  if (!src.trim()) throw new OBS_Err('parse', { pos: -1, msg: 'no expression found in input' });
  const T = OBS_lex(src); let p = 0;
  const E = (pos, msg) => { throw new OBS_Err('parse', { pos, msg }); };
  const peek = () => T[p], next = () => T[p++];
  const desc = t => t.t === 'eof' ? 'end of input' : t.t === 'id' ? 'identifier ' + JSON.stringify(t.v) : t.t === 'kw' ? (t.v === 'atan2' ? '<op:atan2>' : '<' + t.v + '>') : t.t === 'op' ? '<op:' + t.v + '>' : t.t === 'num' ? 'number ' + JSON.stringify(src.slice(t.pos, t.end)) : t.t === 'dur' ? 'duration ' + JSON.stringify(t.v) : t.t === 'str' ? 'string ' + JSON.stringify(t.v) : { '(': "left parenthesis '('", ')': "right parenthesis ')'", '[': "left bracket '['", ']': "right bracket ']'", '{': "left brace '{'", '}': "right brace '}'", ',': "comma ','", '@': '<op:@>', ':': "colon ':'" }[t.t];
  const unexpected = (t, ctx) => { if (t.t === 'eof') { if (T.eofDepth > 0 && !ctx) E(src.length, 'unclosed left parenthesis'); } E(t.pos, 'unexpected ' + desc(t) + (ctx ? ' ' + ctx : '')); };
  const eofCheck = () => { if (peek().t === 'eof') { if (T.eofDepth > 0) E(src.length, 'unclosed left parenthesis'); } };
  const expect = (t, ctx) => { eofCheck(); const k = peek(); if (k.t !== t) unexpected(k, ctx); return next(); };
  const PREC = { or: 1, and: 2, unless: 2, '==': 3, '!=': 3, '<': 3, '>': 3, '<=': 3, '>=': 3, '+': 4, '-': 4, '*': 5, '/': 5, '%': 5, atan2: 5, '^': 6 };
  const binOp = t => (t.t === 'op' || t.t === 'kw') && PREC[t.v] ? t.v : null;
  const isCmp = o => ['==', '!=', '<', '>', '<=', '>='].includes(o), isSet = o => ['and', 'or', 'unless'].includes(o);

  function parseExpr(minPrec) {
    let lhs = parseUnary();
    for (;;) {
      const t = peek(), op = binOp(t); if (!op || PREC[op] < minPrec) break;
      next();
      let bool = false, matching = { card: 'one-to-one', on: false, labels: [], include: [] };
      if (peek().t === 'kw' && peek().v === 'bool') { next(); bool = true; }
      if (peek().t === 'kw' && (peek().v === 'on' || peek().v === 'ignoring')) { matching.on = next().v === 'on'; matching.labels = parseLabelList(); matching.hasMatch = true;
        if (peek().t === 'kw' && (peek().v === 'group_left' || peek().v === 'group_right')) { matching.card = next().v === 'group_left' ? 'many-to-one' : 'one-to-many'; matching.include = peek().t === '(' ? parseLabelList() : []; } }
      else if (peek().t === 'kw' && (peek().v === 'group_left' || peek().v === 'group_right')) { matching.card = next().v === 'group_left' ? 'many-to-one' : 'one-to-many'; matching.include = peek().t === '(' ? parseLabelList() : []; }
      eofCheck(); if (peek().t === 'eof') unexpected(peek());
      const rhs = parseExpr(op === '^' ? PREC[op] : PREC[op] + 1);
      lhs = checkBinary({ k: 'bin', op, bool, matching, lhs, rhs, pos: lhs.pos, opPos: t.pos, end: rhs.end });
    }
    return lhs;
  }
  function checkBinary(n) {
    const lt = n.lhs.type, rt = n.rhs.type;
    if (lt !== 'scalar' && lt !== 'vector') E(n.lhs.pos, 'binary expression must contain only scalar and instant vector types');
    if (rt !== 'scalar' && rt !== 'vector') E(n.rhs.pos, 'binary expression must contain only scalar and instant vector types');
    if ((lt !== 'vector' || rt !== 'vector') && n.matching.hasMatch) E(n.pos, 'vector matching only allowed between instant vectors');
    if (lt === 'vector' && rt === 'vector') {
      if (isSet(n.op)) { if (n.matching.card !== 'one-to-one') E(n.pos, 'no grouping allowed for "' + n.op + '" operation'); }
      if (n.matching.card !== 'one-to-one') for (const l of n.matching.include) if (n.matching.on && n.matching.labels.includes(l)) E(n.pos, 'label "' + l + '" must not occur in ON and GROUP clause at once');
    }
    if ((lt === 'scalar' || rt === 'scalar') && isSet(n.op)) E(n.pos, 'set operator "' + n.op + '" not allowed in binary scalar expression');
    if (lt === 'scalar' && rt === 'scalar' && isCmp(n.op) && !n.bool) E(n.opPos, 'comparisons between scalars must use BOOL modifier');
    if (n.bool && !isCmp(n.op)) E(n.pos, 'bool modifier can only be used on comparison operators');
    n.type = lt === 'scalar' && rt === 'scalar' ? 'scalar' : 'vector';
    return n;
  }
  function parseLabelList() {
    expect('(', 'in grouping opts, expected "("'); const out = [];
    for (;;) {
      eofCheck(); const t = peek();
      if (t.t === ')') { next(); break; }
      if (t.t === 'id' || t.t === 'str') { next(); out.push(t.v); } else unexpected(t, 'in grouping opts, expected label');
      eofCheck(); if (peek().t === ',') next(); else if (peek().t !== ')') unexpected(peek(), 'in grouping opts, expected "," or ")"');
    }
    return out;
  }
  function parseUnary() {
    const t = peek();
    if (t.t === 'op' && (t.v === '-' || t.v === '+')) {
      next(); const e = parseExpr(PREC['^']);
      if (e.type !== 'scalar' && e.type !== 'vector') E(t.pos, 'unary expression only allowed on expressions of type scalar or instant vector, got "' + OBS_TYPE_NAME[e.type] + '"');
      return { k: 'unary', op: t.v, e, type: e.type, pos: t.pos, end: e.end };
    }
    return parsePostfix(parsePrimary());
  }
  function parseMatchers() {
    const ms = []; expect('{');
    for (;;) {
      if (peek().t === 'eof') E(src.length, 'unexpected end of input inside braces');
      if (peek().t === '}') { next(); break; }
      const l = next(); if (l.t !== 'id' && l.t !== 'str') E(l.pos, 'unexpected ' + (l.t === '}' ? '"}"' : desc(l)) + ' in label matching, expected identifier or "}"');
      const o = peek(); if (!(o.t === 'op' && ['=', '!=', '=~', '!~'].includes(o.v))) { if (o.t === 'eof') E(src.length, 'unexpected end of input inside braces'); E(o.pos, 'unexpected ' + (o.t === '}' ? '"}"' : desc(o)) + ' in label matching, expected label matching operator'); } next();
      const v = peek(); if (v.t !== 'str') { if (v.t === 'eof') E(src.length, 'unexpected end of input inside braces'); E(v.pos, 'unexpected ' + (v.t === '}' ? '"}"' : desc(v)) + ' in label matching, expected string'); } next();
      if (o.v === '=~' || o.v === '!~') OBS_checkRegex(v.v, l.pos, E);
      ms.push({ name: l.v, op: o.v, value: v.v });
      if (peek().t === ',') next(); else if (peek().t !== '}') { if (peek().t === 'eof') E(src.length, 'unexpected end of input inside braces'); unexpected(peek(), 'in label matching, expected "," or "}"'); }
    }
    return ms;
  }
  function parsePrimary() {
    const t = peek();
    if (t.t === 'eof') unexpected(t);
    if (t.t === 'num') { next(); return { k: 'num', v: t.v, type: 'scalar', pos: t.pos, end: t.end }; }
    if (t.t === 'dur') { next(); return { k: 'num', v: OBS_dur(t.v) / 1000, type: 'scalar', pos: t.pos, end: t.end }; }
    if (t.t === 'str') { next(); return { k: 'str', v: t.v, type: 'string', pos: t.pos, end: t.end }; }
    if (t.t === '(') { next(); const e = parseExpr(1); const c = expect(')'); return { k: 'paren', e, type: e.type, pos: t.pos, end: c.end }; }
    if (t.t === '{') { const ms = parseMatchers(); return vecSel(null, ms, t.pos, T[p - 1].end); }
    if (t.t === 'id') {
      const low = t.v.toLowerCase();
      if (OBS_AGGS.has(low)) return parseAgg(low);
      if (OBS_EXP_AGGS.has(low)) E(t.pos, low + '() is experimental and must be enabled with --enable-feature=promql-experimental-functions');
      if (T[p + 1].t === '(') return parseCall();
      next(); let ms = []; let end = t.end;
      if (peek().t === '{') { ms = parseMatchers(); end = T[p - 1].end; }
      return vecSel(t.v, ms, t.pos, end);
    }
    unexpected(t);
  }
  function vecSel(name, ms, pos, end) {
    if (name !== null && ms.some(m => m.name === '__name__')) E(pos, 'metric name must not be set twice: ' + JSON.stringify(name) + ' or ' + JSON.stringify(ms.find(m => m.name === '__name__').value));
    if (!ms.some(m => !OBS_matchEmpty(m)) && !name) E(pos, 'vector selector must contain at least one non-empty matcher');
    const all = name === null ? ms : [{ name: '__name__', op: '=', value: name }, ...ms];
    return { k: 'sel', name, matchers: all, offset: 0, at: null, type: 'vector', pos, end };
  }
  function parseCall() {
    const t = next(), name = t.v, f = OBS_FN[name]; next(); // name, '('
    if (!f) { if (OBS_EXP_FUNCS.has(name)) E(t.pos, 'function ' + JSON.stringify(name) + ' is not enabled'); E(t.pos, 'unknown function with name ' + JSON.stringify(name)); }
    const args = [];
    eofCheck();
    if (peek().t !== ')') for (;;) { args.push(parseExpr(1)); eofCheck(); if (peek().t === ',') { next(); eofCheck(); continue; } break; }
    const close = expect(')');
    const spec = f.args, last = spec[spec.length - 1] || '', variadic = last.endsWith('...'), optional = last.endsWith('?'), min = spec.length - (variadic || optional ? 1 : 0), max = variadic ? Infinity : spec.length;
    if (args.length < min || args.length > max) E(t.pos, (variadic ? 'expected at least ' + (min + (variadic ? 0 : 0)) : 'expected ' + (optional ? 'at most ' + max : min)) + ' argument(s) in call to ' + JSON.stringify(name) + ', got ' + args.length);
    args.forEach((a, i) => { const want = (spec[Math.min(i, spec.length - 1)] || '').replace(/[?]|\.\.\./g, ''); if (a.type !== want) E(a.pos, 'expected type ' + OBS_TYPE_NAME[want] + ' in call to function ' + JSON.stringify(name) + ', got ' + OBS_TYPE_NAME[a.type]); });
    return { k: 'call', name, args, type: f.ret, pos: t.pos, end: close.end };
  }
  function parseAgg(op) {
    const t = next(); let by = null, without = false;
    const group = () => { const w = next(); without = w.v === 'without'; by = parseLabelList(); };
    if (peek().t === 'kw' && (peek().v === 'by' || peek().v === 'without')) group();
    if (peek().t !== '(') { if (peek().t === 'eof') E(src.length, 'unexpected end of input in grouping opts, expected "("'); unexpected(peek(), 'in aggregation, expected "("'); }
    next(); const args = [];
    eofCheck();
    for (;;) { args.push(parseExpr(1)); eofCheck(); if (peek().t === ',') { next(); continue; } break; }
    const close = expect(')');
    if (by === null && peek().t === 'kw' && (peek().v === 'by' || peek().v === 'without')) group();
    const needs = ['topk', 'bottomk', 'quantile', 'count_values'].includes(op) ? 2 : 1;
    if (args.length !== needs) E(t.pos, 'wrong number of arguments for aggregate expression provided, expected ' + needs + ', got ' + args.length);
    const expr = args[needs - 1], param = needs === 2 ? args[0] : null;
    if (expr.type !== 'vector') E(expr.pos, 'expected type instant vector in aggregation expression, got ' + OBS_TYPE_NAME[expr.type]);
    if (param) { const want = op === 'count_values' ? 'string' : 'scalar'; if (param.type !== want) E(param.pos, 'expected type ' + want + ' in aggregation parameter, got ' + OBS_TYPE_NAME[param.type]); }
    return { k: 'agg', op, param, e: expr, by: by || [], hasBy: by !== null, without, type: 'vector', pos: t.pos, end: close.end };
  }
  function parsePostfix(n) {
    let sawOffset = false;
    for (;;) {
      const t = peek();
      if (t.t === '[') {
        if (sawOffset && n.k === 'sel') E(t.pos, 'no offset modifiers allowed before range');
        if (n.type === 'matrix') E(t.pos, 'ranges only allowed for vector selectors');
        next(); eofCheck();
        const d = peek(); if (d.t === 'eof') E(src.length, 'unexpected end of input in duration expression');
        if (d.t !== 'dur' && d.t !== 'num') unexpected(d, 'in duration expression');
        next(); const range = d.t === 'dur' ? OBS_dur(d.v) : d.v * 1000; if (range <= 0) E(d.pos, 'duration must be greater than 0');
        if (peek().t === ':') {
          next(); let step = 0; if (peek().t === 'dur' || peek().t === 'num') { const s = next(); step = s.t === 'dur' ? OBS_dur(s.v) : s.v * 1000; if (step <= 0) E(s.pos, 'duration must be greater than 0'); }
          if (peek().t === 'eof') E(src.length, 'unclosed left bracket'); if (peek().t !== ']') unexpected(peek());
          const c = next(); if (n.type !== 'vector' && n.type !== 'scalar') E(n.pos, 'subquery is only allowed on instant vector, got ' + OBS_TYPE_NAME[n.type] + ' instead');
          n = { k: 'sub', e: n, range, step, offset: 0, at: null, type: 'matrix', pos: n.pos, end: c.end }; continue;
        }
        if (peek().t === 'eof') E(src.length, 'unclosed left bracket'); if (peek().t !== ']') unexpected(peek(), 'in duration expression');
        const c = next(); if (n.k !== 'sel') E(n.pos, 'ranges only allowed for vector selectors');
        n = { k: 'msel', sel: n, range, type: 'matrix', pos: n.pos, end: c.end }; continue;
      }
      if (t.t === 'kw' && t.v === 'offset') {
        const target = n.k === 'msel' ? n.sel : n; if (target.k !== 'sel' && target.k !== 'sub') E(t.pos, 'offset modifier must be preceded by an instant vector selector or range vector selector or a subquery');
        if (target.offsetSet) E(t.pos, 'offset may not be set multiple times'); next(); eofCheck();
        let neg = false; if (peek().t === 'op' && peek().v === '-') { next(); neg = true; }
        const d = peek(); if (d.t === 'eof') E(src.length, 'unexpected end of input in offset, expected number, duration, step(), or range()');
        if (d.t !== 'dur' && d.t !== 'num') E(d.pos, 'unexpected ' + desc(d) + ' in offset, expected number, duration, step(), or range()');
        next(); target.offset = (d.t === 'dur' ? OBS_dur(d.v) : d.v * 1000) * (neg ? -1 : 1); target.offsetSet = true; if (n.k === 'sel') sawOffset = true; n.end = d.end; continue;
      }
      if (t.t === '@') {
        const target = n.k === 'msel' ? n.sel : n; if (target.k !== 'sel' && target.k !== 'sub') E(t.pos, '@ modifier must be preceded by an instant vector selector or range vector selector or a subquery');
        if (target.at !== null) E(t.pos, '@ <timestamp> may not be set multiple times'); next(); eofCheck();
        let neg = false; if (peek().t === 'op' && peek().v === '-') { next(); neg = true; }
        const a = peek();
        if (a.t === 'num') { next(); target.at = { ts: a.v * (neg ? -1 : 1) }; }
        else if (a.t === 'id' && (a.v === 'start' || a.v === 'end') && T[p + 1].t === '(' && T[p + 2].t === ')') { next(); next(); next(); target.at = { fn: a.v }; }
        else if (a.t === 'eof') E(src.length, 'unexpected end of input in @, expected timestamp');
        else E(a.pos, 'unexpected ' + desc(a) + ' in @, expected timestamp');
        if (n.k === 'sel') sawOffset = sawOffset || false; continue;
      }
      break;
    }
    return n;
  }
  const root = parseExpr(1);
  if (peek().t !== 'eof') unexpected(peek());
  return root;
}
function OBS_matchEmpty(m) { try { return OBS_matcherTest(m, ''); } catch (e) { return false; } }
function OBS_re(v) { return new RegExp('^(?:' + v + ')$', 's'); }
function OBS_matcherTest(m, val) {
  switch (m.op) { case '=': return val === m.value; case '!=': return val !== m.value; case '=~': return (m.re || (m.re = OBS_re(m.value))).test(val); default: return !(m.re || (m.re = OBS_re(m.value))).test(val); }
}
// RE2-style texts for the mistakes people make; anything else gets a generic message.
function OBS_checkRegex(v, pos, E) {
  let depth = 0, cls = false;
  for (let i = 0; i < v.length; i++) { const c = v[i]; if (c === '\\') { i++; continue; } if (cls) { if (c === ']') cls = false; continue; } if (c === '[') cls = true; else if (c === '(') depth++; else if (c === ')') { if (--depth < 0) E(pos, 'error parsing regexp: unexpected ): `' + v + '`'); } }
  if (cls) E(pos, 'error parsing regexp: missing closing ]: `' + v.slice(v.lastIndexOf('[')) + '`');
  if (depth > 0) E(pos, 'error parsing regexp: missing closing ): `' + v + '`');
  if (/^[*+?]|\(\s*[*+?]|\|[*+?]/.test(v)) E(pos, 'error parsing regexp: missing argument to repetition operator: `' + (/[*+?]/.exec(v) || ['*'])[0] + '`');
  try { OBS_re(v); } catch (e) { E(pos, 'error parsing regexp: invalid or unsupported Perl syntax: `' + v + '`'); }
}

/* ---------- label helpers ---------- */
const OBS_q = s => JSON.stringify(s);
const OBS_lstr = l => '{' + Object.keys(l).sort().map(k => k + '=' + OBS_q(l[k])).join(', ') + '}'; // as Prometheus prints a label set in errors
const OBS_mstr = l => { const n = l.__name__ || '', r = Object.keys(l).filter(k => k !== '__name__').sort().map(k => k + '=' + OBS_q(l[k])).join(', '); return n + (r || !n ? '{' + r + '}' : ''); }; // promtool style
const OBS_nameless = l => { const o = Object.assign({}, l); delete o.__name__; return o; };
const OBS_lkey = l => Object.keys(l).sort().map(k => k + '\u0000' + l[k]).join('\u0001');
const OBS_pick = (l, names) => { const o = {}; for (const k of names) if (l[k] !== undefined && l[k] !== '') o[k] = l[k]; return o; };

/* ---------- evaluator ---------- */
function OBS_kahan(inc, sum, c) { const t = sum + inc; if (!Number.isFinite(t) && Math.abs(t) === Infinity) c = 0; else if (Math.abs(sum) >= Math.abs(inc)) c += (sum - t) + inc; else c += (inc - t) + sum; return [t, c]; }
function OBS_quantile(q, vals) {
  if (!vals.length || Number.isNaN(q)) return NaN; if (q < 0) return -Infinity; if (q > 1) return Infinity;
  const v = vals.slice().sort((a, b) => (Number.isNaN(a) ? -1 : Number.isNaN(b) ? 1 : a - b)), n = v.length, rank = q * (n - 1), lo = Math.max(0, Math.floor(rank)), hi = Math.min(n - 1, lo + 1), w = rank - Math.floor(rank);
  return v[lo] * (1 - w) + v[hi] * w;
}
// histogram_quantile over classic buckets: [{ub, count}] (port of bucketQuantile)
function OBS_bucketQuantile(q, buckets) {
  if (Number.isNaN(q)) return NaN; if (q < 0) return -Infinity; if (q > 1) return Infinity;
  buckets = buckets.slice().sort((a, b) => a.ub - b.ub);
  if (!buckets.length || buckets[buckets.length - 1].ub !== Infinity) return NaN;
  const co = []; for (const b of buckets) { if (co.length && co[co.length - 1].ub === b.ub) co[co.length - 1].count += b.count; else co.push({ ub: b.ub, count: b.count }); }
  buckets = co;
  let prev = 0; for (let i = 0; i < buckets.length; i++) { const c = buckets[i].count; if (c < prev) { if (Math.abs(c - prev) <= 1e-12 * (c + prev)) buckets[i].count = prev; else buckets[i].count = prev; } prev = buckets[i].count; }
  if (buckets.length < 2) return NaN;
  const obs = buckets[buckets.length - 1].count; if (obs === 0) return NaN;
  let rank = q * obs, b = 0; while (b < buckets.length - 1 && !(buckets[b].count >= rank)) b++;
  if (b === buckets.length - 1) return buckets[buckets.length - 2].ub;
  if (b === 0 && buckets[0].ub <= 0) return buckets[0].ub;
  let start = 0, end = buckets[b].ub, count = buckets[b].count;
  if (b > 0) { start = buckets[b - 1].ub; count -= buckets[b - 1].count; rank -= buckets[b - 1].count; }
  return start + (end - start) * (rank / count);
}
// rate(), increase() and delta(): the extrapolation of Prometheus' extrapolatedRate. pts: [[ms, value]], range in ms.
function OBS_extrapolatedRate(pts, rangeStart, rangeEnd, rangeMs, isCounter, isRate) {
  if (pts.length < 2) return null;
  let result = pts[pts.length - 1][1] - pts[0][1];
  if (isCounter) { let prev = pts[0][1]; for (let i = 1; i < pts.length; i++) { if (pts[i][1] < prev) result += prev; prev = pts[i][1]; } }
  let toStart = (pts[0][0] - rangeStart) / 1000; const toEnd0 = (rangeEnd - pts[pts.length - 1][0]) / 1000;
  const sampled = (pts[pts.length - 1][0] - pts[0][0]) / 1000, avg = sampled / (pts.length - 1), thr = avg * 1.1;
  let toEnd = toEnd0, ext = sampled;
  if (toStart >= thr) toStart = avg / 2;
  if (isCounter && result > 0 && pts[0][1] >= 0) { const toZero = sampled * (pts[0][1] / result); if (toZero < toStart) toStart = toZero; }
  ext += toStart;
  if (toEnd >= thr) toEnd = avg / 2;
  ext += toEnd;
  let factor = ext / sampled; if (isRate) factor /= rangeMs / 1000;
  return result * factor;
}
function OBS_linreg(pts, at) {
  let n = 0, sx = 0, cx = 0, sy = 0, cy = 0, sxy = 0, cxy = 0, sx2 = 0, cx2 = 0, constY = true; const y0 = pts[0][1];
  pts.forEach(([t, y], i) => { if (constY && i > 0 && y !== y0) constY = false; n++; const x = (t - at) / 1e3; [sx, cx] = OBS_kahan(x, sx, cx); [sy, cy] = OBS_kahan(y, sy, cy); [sxy, cxy] = OBS_kahan(x * y, sxy, cxy); [sx2, cx2] = OBS_kahan(x * x, sx2, cx2); });
  if (constY) return Math.abs(y0) === Infinity ? [NaN, NaN] : [0, y0];
  sx += cx; sy += cy; sxy += cxy; sx2 += cx2;
  const cov = sxy - sx * sy / n, vx = sx2 - sx * sx / n, slope = cov / vx;
  return [slope, sy / n - slope * sx / n];
}

function OBS_seriesFor(ev, matchers) {
  const key = JSON.stringify(matchers.map(m => [m.name, m.op, m.value])); ev.cache = ev.cache || {};
  return ev.cache[key] || (ev.cache[key] = ev.db.filter(s => matchers.every(m => OBS_matcherTest(m, s.labels[m.name] === undefined ? '' : s.labels[m.name]))));
}
function OBS_evalTime(ev, node, ts) { // the timestamp a selector reads at: @ replaces the query time, offset moves it back
  let t = ts;
  if (node.at) t = node.at.fn ? (node.at.fn === 'start' ? ev.start : ev.end) : Math.round(node.at.ts * 1000);
  return t - node.offset;
}
// index of the last sample with time <= t (or -1)
function OBS_upto(arr, t) { let lo = 0, hi = arr.length; while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] <= t) lo = m + 1; else hi = m; } return lo - 1; }

function OBS_eval(ev, n, ts) {
  switch (n.k) {
    case 'num': return { k: 'scalar', v: n.v };
    case 'str': return { k: 'string', v: n.v };
    case 'paren': return OBS_eval(ev, n.e, ts);
    case 'unary': { const v = OBS_eval(ev, n.e, ts); if (n.op === '+') return v; return v.k === 'scalar' ? { k: 'scalar', v: -v.v } : { k: 'vector', s: v.s.map(x => ({ l: OBS_nameless(x.l), v: -x.v })) }; }
    case 'sel': {
      const t = OBS_evalTime(ev, n, ts), out = [];
      for (const s of OBS_seriesFor(ev, n.matchers)) { const i = OBS_upto(s.t, t); if (i >= 0 && s.t[i] > t - OBS_LOOKBACK_MS) out.push({ l: s.labels, v: s.v[i] }); }
      return { k: 'vector', s: out };
    }
    case 'msel': case 'sub': return { k: 'matrix', s: OBS_window(ev, n, ts).map(w => ({ l: w.l, p: w.p })) };
    case 'agg': return OBS_agg(ev, n, ts);
    case 'bin': return OBS_bin(ev, n, ts);
    case 'call': return OBS_call(ev, n, ts);
  }
  throw new OBS_Err('execution', 'unsupported expression');
}
// the points a range vector holds at ts: [{l, p: [[ms, v]], rs, re, range}]
function OBS_window(ev, n, ts) {
  const inner = n.k === 'msel' ? n.sel : n, re = OBS_evalTime(ev, inner, ts), rs = re - (n.range), out = [];
  if (n.k === 'msel') {
    for (const s of OBS_seriesFor(ev, n.sel.matchers)) { const hi = OBS_upto(s.t, re), p = []; for (let i = hi; i >= 0 && s.t[i] > rs; i--) p.unshift([s.t[i], s.v[i]]); if (p.length) out.push({ l: s.labels, p, rs, re, range: n.range }); }
    return out;
  }
  const step = n.step || OBS_SUBQ_STEP_MS; let first = Math.floor(rs / step) * step; if (first <= rs) first += step;
  const by = new Map();
  for (let t = first; t <= re; t += step) {
    const v = OBS_eval(ev, n.e, t), items = v.k === 'scalar' ? [{ l: {}, v: v.v }] : v.s;
    for (const x of items) { const k = OBS_lkey(x.l); if (!by.has(k)) by.set(k, { l: x.l, p: [] }); by.get(k).p.push([t, x.v]); }
  }
  for (const w of by.values()) out.push({ ...w, rs, re, range: n.range });
  return out;
}
function OBS_warn(ev, n, msg, kind) { const p = OBS_posStr(ev.src, n.pos), m = (kind === 'info' ? 'PromQL info: ' : 'PromQL warning: ') + msg + ' (' + p + ')', list = kind === 'info' ? ev.infos : ev.warnings; if (!list.includes(m)) list.push(m); }
function OBS_posStr(src, pos) { const before = src.slice(0, pos), line = before.split('\n').length, col = pos - (before.lastIndexOf('\n') + 1) + 1; return line + ':' + col; }

function OBS_groupKey(l, n) { return OBS_lkey(n.without ? Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !n.by.includes(k))) : OBS_pick(l, n.by)); }
function OBS_groupLabels(l, n) { return n.without ? Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !n.by.includes(k))) : OBS_pick(l, n.by); }
function OBS_agg(ev, n, ts) {
  const v = OBS_eval(ev, n.e, ts), groups = new Map();
  let param = null; if (n.param) { const pv = OBS_eval(ev, n.param, ts); param = pv.v; }
  for (const x of v.s) { const k = OBS_groupKey(x.l, n); if (!groups.has(k)) groups.set(k, { l: OBS_groupLabels(x.l, n), items: [] }); groups.get(k).items.push(x); }
  const out = [];
  if (n.op === 'topk' || n.op === 'bottomk') {
    if (Number.isNaN(param)) throw new OBS_Err('execution', 'Parameter value is NaN');
    const k = Math.trunc(param), top = n.op === 'topk';
    // a port of Prometheus' heap: it decides the order of equal values, so ties come out as they do in the real thing
    const less = top ? (a, b) => (Number.isNaN(a.v) ? true : a.v < b.v) : (a, b) => (Number.isNaN(a.v) ? true : a.v > b.v);
    const up = (h, j) => { for (;;) { const i = Math.trunc((j - 1) / 2); if (i === j || !less(h[j], h[i])) break; [h[i], h[j]] = [h[j], h[i]]; j = i; } };
    const down = (h, i0) => { let i = i0; const n = h.length; for (;;) { const j1 = 2 * i + 1; if (j1 >= n) break; let j = j1; if (j1 + 1 < n && less(h[j1 + 1], h[j1])) j = j1 + 1; if (!less(h[j], h[i])) break; [h[i], h[j]] = [h[j], h[i]]; i = j; } return i > i0; };
    for (const g of groups.values()) {
      if (k < 1) continue;
      const heap = [];
      for (const x of g.items) {
        if (heap.length < k) { heap.push(x); up(heap, heap.length - 1); }
        else if (top ? (heap[0].v < x.v || (Number.isNaN(heap[0].v) && !Number.isNaN(x.v))) : (heap[0].v > x.v || (Number.isNaN(heap[0].v) && !Number.isNaN(x.v)))) { heap[0] = x; if (k > 1) down(heap, 0); }
      }
      for (let a = 1; a < heap.length; a++) for (let b = a; b > 0 && less(heap[b - 1], heap[b]); b--) [heap[b], heap[b - 1]] = [heap[b - 1], heap[b]]; // sort.Sort(sort.Reverse(heap)): insertion sort
      out.push(...heap.map(h => ({ l: h.l, v: h.v })));
    }
    return { k: 'vector', s: out, ordered: true };
  }
  if (n.op === 'count_values') {
    const by = new Map();
    for (const g of groups.values()) for (const x of g.items) { const s = OBS_fmt(x.v), l = Object.assign({}, g.l, { [param]: s }), key = OBS_lkey(l); if (!by.has(key)) by.set(key, { l, v: 0 }); by.get(key).v++; }
    return { k: 'vector', s: [...by.values()] };
  }
  for (const g of groups.values()) {
    const vals = g.items.map(x => x.v); let r;
    switch (n.op) {
      case 'sum': { let s = 0, c = 0; for (const x of vals) [s, c] = OBS_kahan(x, s, c); r = Number.isFinite(s) ? s + c : s; break; }
      case 'avg': { let mean = 0, c = 0, cnt = 0, inf = false; for (const x of vals) { cnt++; if (!Number.isFinite(mean) && !Number.isNaN(mean)) { if (Number.isFinite(x) || Number.isNaN(x) || Math.sign(x) !== Math.sign(mean)) { /* keep */ } continue; } const q = (cnt - 1) / cnt; [mean, c] = OBS_kahan(x / cnt, q * mean, q * c); } r = Number.isFinite(mean) ? mean + c : mean; break; }
      case 'count': r = vals.length; break;
      case 'group': r = 1; break;
      case 'min': r = vals.reduce((a, b) => (Number.isNaN(a) || b < a ? b : a)); break;
      case 'max': r = vals.reduce((a, b) => (Number.isNaN(a) || b > a ? b : a)); break;
      case 'stddev': case 'stdvar': { let cnt = 0, mean = 0, c = 0, m2 = 0, cm = 0; for (const x of vals) { cnt++; const d = x - (mean + c); [mean, c] = OBS_kahan(d / cnt, mean, c); [m2, cm] = OBS_kahan(d * (x - (mean + c)), m2, cm); } const sv = (m2 + cm) / cnt; r = n.op === 'stdvar' ? sv : Math.sqrt(sv); break; }
      case 'quantile': r = OBS_quantile(param, vals); if (g === [...groups.values()][0] && (param < 0 || param > 1)) OBS_warn(ev, n.param, 'quantile value should be between 0 and 1, got ' + OBS_fmt(param)); break;
    }
    out.push({ l: g.l, v: r });
  }
  return { k: 'vector', s: out };
}

const OBS_ARITH = { '+': (a, b) => a + b, '-': (a, b) => a - b, '*': (a, b) => a * b, '/': (a, b) => a / b, '%': (a, b) => (b === 0 || Math.abs(a) === Infinity ? NaN : a % b), '^': (a, b) => Math.pow(a, b), atan2: (a, b) => Math.atan2(a, b) };
const OBS_CMP = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '>': (a, b) => a > b, '<=': (a, b) => a <= b, '>=': (a, b) => a >= b };
function OBS_bin(ev, n, ts) {
  const L = OBS_eval(ev, n.lhs, ts), R = OBS_eval(ev, n.rhs, ts), op = n.op, cmp = !!OBS_CMP[op];
  const apply = (a, b) => { if (cmp) { const t = OBS_CMP[op](a, b); return n.bool ? [true, t ? 1 : 0] : [t, a]; } return [true, OBS_ARITH[op](a, b)]; };
  if (L.k === 'scalar' && R.k === 'scalar') return { k: 'scalar', v: apply(L.v, R.v)[1] };
  if (L.k === 'scalar' || R.k === 'scalar') {
    const sc = L.k === 'scalar' ? L.v : R.v, vec = L.k === 'scalar' ? R : L, out = [];
    for (const x of vec.s) { const [keep, val] = L.k === 'scalar' ? (cmp && !n.bool ? [OBS_CMP[op](sc, x.v), x.v] : apply(sc, x.v)) : apply(x.v, sc); if (!keep) continue; out.push({ l: !cmp || n.bool ? OBS_nameless(x.l) : x.l, v: val }); }
    return { k: 'vector', s: out };
  }
  const m = n.matching, sig = l => (m.on ? OBS_lkey(OBS_pick(l, m.labels)) : OBS_lkey(Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !m.labels.includes(k)))));
  if (op === 'and' || op === 'unless') { const set = new Set(R.s.map(x => sig(x.l))); return { k: 'vector', s: L.s.filter(x => set.has(sig(x.l)) === (op === 'and')) }; }
  if (op === 'or') { const set = new Set(L.s.map(x => sig(x.l))); return { k: 'vector', s: [...L.s, ...R.s.filter(x => !set.has(sig(x.l)))] }; }
  let lhs = L.s, rhs = R.s, card = m.card; if (card === 'one-to-many') { lhs = R.s; rhs = L.s; card = 'many-to-one'; }
  const right = new Map(), matched = new Map(), out = [], matchedLabels = l => (m.on ? OBS_pick(l, m.labels) : Object.fromEntries(Object.entries(l).filter(([k]) => k !== '__name__' && !m.labels.includes(k))));
  for (const rs of rhs) { const s = sig(rs.l); if (right.has(s)) throw new OBS_Err('execution', 'found duplicate series for the match group ' + OBS_lstr(matchedLabels(rs.l)) + ' on the ' + (m.card === 'one-to-many' ? 'left' : 'right') + ' hand-side of the operation: [' + OBS_lstr(right.get(s).l) + ', ' + OBS_lstr(rs.l) + '];many-to-many matching not allowed: matching labels must be unique on one side'); right.set(s, rs); }
  for (const ls of lhs) {
    const s = sig(ls.l), rs = right.get(s); if (!rs) continue;
    let fl = ls.v, fr = rs.v; if (m.card === 'one-to-many') [fl, fr] = [fr, fl];
    const [keep, val] = apply(fl, fr); if (!keep) continue;
    let l = Object.assign({}, ls.l);
    if (!cmp || n.bool) delete l.__name__;
    if (card === 'one-to-one') l = m.on ? OBS_pick(l, m.labels.concat(m.on && m.labels.includes('__name__') ? ['__name__'] : [])) : Object.fromEntries(Object.entries(l).filter(([k]) => !m.labels.includes(k)));
    for (const k of m.include) { if (rs.l[k] !== undefined && rs.l[k] !== '') l[k] = rs.l[k]; else delete l[k]; }
    const lk = OBS_lkey(l);
    if (card === 'one-to-one') { if (matched.has(s)) throw new OBS_Err('execution', 'multiple matches for labels: many-to-one matching must be explicit (group_left/group_right)'); matched.set(s, null); }
    else { if (!matched.has(s)) matched.set(s, new Set()); if (matched.get(s).has(lk)) throw new OBS_Err('execution', 'multiple matches for labels: grouping labels must ensure unique matches'); matched.get(s).add(lk); }
    out.push({ l, v: val });
  }
  return { k: 'vector', s: out };
}

function OBS_call(ev, n, ts) {
  const f = n.name, A = n.args;
  const vec = i => OBS_eval(ev, A[i], ts), num = i => OBS_eval(ev, A[i], ts).v;
  const map1 = fn => ({ k: 'vector', s: vec(0).s.map(x => ({ l: OBS_nameless(x.l), v: fn(x.v) })) });
  const math = { abs: Math.abs, ceil: Math.ceil, floor: Math.floor, exp: Math.exp, sqrt: Math.sqrt, ln: Math.log, log2: Math.log2, log10: Math.log10, sgn: v => (Number.isNaN(v) ? v : v > 0 ? 1 : v < 0 ? -1 : 0), sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh, asinh: Math.asinh, acosh: Math.acosh, atanh: Math.atanh, deg: v => v * 180 / Math.PI, rad: v => v * Math.PI / 180 };
  if (math[f]) return map1(math[f]);
  switch (f) {
    case 'time': return { k: 'scalar', v: ts / 1000 };
    case 'pi': return { k: 'scalar', v: Math.PI };
    case 'vector': return { k: 'vector', s: [{ l: {}, v: num(0) }] };
    case 'scalar': { const s = vec(0).s; return { k: 'scalar', v: s.length === 1 ? s[0].v : NaN }; }
    case 'round': { const to = A[1] ? num(1) : 1, inv = 1 / to; return map1(v => Math.floor(v * inv + 0.5) / inv); }
    case 'clamp': { const lo = num(1), hi = num(2); if (lo > hi) return { k: 'vector', s: [] }; return map1(v => Math.max(lo, Math.min(hi, v))); }
    case 'clamp_min': { const lo = num(1); return map1(v => (v < lo ? lo : v)); }
    case 'clamp_max': { const hi = num(1); return map1(v => (v > hi ? hi : v)); }
    case 'timestamp': { const sel = A[0].k === 'sel' ? A[0] : null; if (sel) { const t = OBS_evalTime(ev, sel, ts), out = []; for (const s of OBS_seriesFor(ev, sel.matchers)) { const i = OBS_upto(s.t, t); if (i >= 0 && s.t[i] > t - OBS_LOOKBACK_MS) out.push({ l: OBS_nameless(s.labels), v: s.t[i] / 1000 }); } return { k: 'vector', s: out }; } return map1(() => ts / 1000); }
    case 'sort': case 'sort_desc': { const s = vec(0).s.slice().sort((a, b) => (f === 'sort' ? a.v - b.v : b.v - a.v)); return { k: 'vector', s, ordered: true }; }
    case 'absent': { const v = vec(0); if (v.s.length) return { k: 'vector', s: [] }; return { k: 'vector', s: [{ l: OBS_absentLabels(A[0]), v: 1 }] }; }
    case 'label_replace': { const dst = OBS_eval(ev, A[1], ts).v, rep = OBS_eval(ev, A[2], ts).v, src = OBS_eval(ev, A[3], ts).v, re = OBS_eval(ev, A[4], ts).v; let rx; try { rx = new RegExp('^(?:' + re + ')$', 's'); } catch (e) { throw new OBS_Err('execution', 'invalid regular expression in label_replace(): ' + re); }
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(dst)) throw new OBS_Err('execution', 'invalid destination label name in label_replace(): ' + dst);
      return { k: 'vector', s: vec(0).s.map(x => { const m = rx.exec(x.l[src] === undefined ? '' : x.l[src]); if (!m) return x; const val = rep.replace(/\$(?:\{(\w+)\}|(\w+))/g, (_, a, b) => { const g = a || b; return /^\d+$/.test(g) ? (m[Number(g)] === undefined ? '' : m[Number(g)]) : (m.groups && m.groups[g]) || ''; }); const l = Object.assign({}, x.l); if (val === '') delete l[dst]; else l[dst] = val; return { l, v: x.v }; }) }; }
    case 'label_join': { const dst = OBS_eval(ev, A[1], ts).v, sep = OBS_eval(ev, A[2], ts).v, srcs = A.slice(3).map((_, i) => OBS_eval(ev, A[3 + i], ts).v);
      if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(dst)) throw new OBS_Err('execution', 'invalid destination label name in label_join(): ' + dst);
      return { k: 'vector', s: vec(0).s.map(x => { const val = srcs.map(s => (x.l[s] === undefined ? '' : x.l[s])).join(sep), l = Object.assign({}, x.l); if (val === '') delete l[dst]; else l[dst] = val; return { l, v: x.v }; }) }; }
    case 'day_of_month': case 'day_of_week': case 'day_of_year': case 'days_in_month': case 'hour': case 'minute': case 'month': case 'year': {
      const src = A[0] ? vec(0).s : [{ l: {}, v: ts / 1000 }];
      const fn = v => { const d = new Date(v * 1000); if (Number.isNaN(d.getTime())) return NaN; switch (f) { case 'day_of_month': return d.getUTCDate(); case 'day_of_week': return d.getUTCDay(); case 'day_of_year': return Math.round((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000); case 'days_in_month': return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(); case 'hour': return d.getUTCHours(); case 'minute': return d.getUTCMinutes(); case 'month': return d.getUTCMonth() + 1; default: return d.getUTCFullYear(); } };
      return { k: 'vector', s: src.map(x => ({ l: OBS_nameless(x.l), v: fn(x.v) })) }; }
    case 'histogram_quantile': {
      const q = num(0), groups = new Map(); if (q < 0 || q > 1) OBS_warn(ev, A[0], 'quantile value should be between 0 and 1, got ' + OBS_fmt(q));
      for (const x of vec(1).s) {
        const le = x.l.le, ub = le === undefined ? NaN : /^[+-]?inf$/i.test(le) ? (le[0] === '-' ? -Infinity : Infinity) : (le.trim() === '' ? NaN : Number(le));
        if (Number.isNaN(ub)) { OBS_warn(ev, A[1], 'bucket label "le" is missing or has a malformed value of ' + OBS_q(le === undefined ? '' : le)); continue; }
        const l = OBS_nameless(x.l); delete l.le; const k = OBS_lkey(l); if (!groups.has(k)) groups.set(k, { l, b: [] }); groups.get(k).b.push({ ub, count: x.v });
      }
      return { k: 'vector', s: [...groups.values()].map(g => ({ l: g.l, v: OBS_bucketQuantile(q, g.b) })) };
    }
    case 'absent_over_time': { const w = OBS_window(ev, A[0].k === 'paren' ? A[0].e : A[0], ts); if (w.length) return { k: 'vector', s: [] }; return { k: 'vector', s: [{ l: OBS_absentLabels(A[0].k === 'msel' ? A[0].sel : A[0]), v: 1 }] }; }
    case 'histogram_count': case 'histogram_sum': case 'histogram_avg': case 'histogram_stddev': case 'histogram_stdvar': case 'histogram_fraction': return { k: 'vector', s: [] };
  }
  // functions over a range vector
  const arg = A.find(a => a.type === 'matrix'), win = OBS_window(ev, arg.k === 'paren' ? arg.e : arg, ts), out = [];
  const keepName = f === 'last_over_time' || f === 'first_over_time';
  if ((f === 'rate' || f === 'increase') && win !== null) { const a = arg.k === 'paren' ? arg.e : arg, sel = a.k === 'msel' ? a.sel : a.k === 'sub' && a.e.k === 'sel' ? a.e : null; if (sel && sel.name && !/(_total|_sum|_count|_bucket)$/.test(sel.name)) OBS_warn(ev, a.k === 'sub' ? { pos: 0 } : sel, 'metric might not be a counter, name does not end in _total/_sum/_count/_bucket: ' + OBS_q(sel.name), 'info'); }
  for (const w of win) {
    const p = w.p, v = p.map(x => x[1]); let r = null;
    switch (f) {
      case 'rate': r = OBS_extrapolatedRate(p, w.rs, w.re, w.range, true, true); break;
      case 'increase': r = OBS_extrapolatedRate(p, w.rs, w.re, w.range, true, false); break;
      case 'delta': r = OBS_extrapolatedRate(p, w.rs, w.re, w.range, false, false); break;
      case 'irate': case 'idelta': { if (p.length < 2) break; const a = p[p.length - 2], b = p[p.length - 1], dt = b[0] - a[0]; if (dt === 0) break; r = f === 'irate' && b[1] < a[1] ? b[1] : b[1] - a[1]; if (f === 'irate') r /= dt / 1000; break; }
      case 'deriv': if (p.length >= 2) r = OBS_linreg(p, p[0][0])[0]; break;
      case 'predict_linear': if (p.length >= 2) { const [sl, ic] = OBS_linreg(p, w.re); r = sl * OBS_eval(ev, A[1], ts).v + ic; } break;
      case 'resets': { r = 0; for (let i = 1; i < v.length; i++) if (v[i] < v[i - 1]) r++; break; }
      case 'changes': { r = 0; for (let i = 1; i < v.length; i++) if (v[i] !== v[i - 1] && !(Number.isNaN(v[i]) && Number.isNaN(v[i - 1]))) r++; break; }
      case 'avg_over_time': { let s = 0, c = 0; for (const x of v) [s, c] = OBS_kahan(x, s, c); r = (Number.isFinite(s) ? s + c : s) / v.length; break; }
      case 'sum_over_time': { let s = 0, c = 0; for (const x of v) [s, c] = OBS_kahan(x, s, c); r = Number.isFinite(s) ? s + c : s; break; }
      case 'count_over_time': r = v.length; break;
      case 'present_over_time': r = 1; break;
      case 'min_over_time': r = v.reduce((a, b) => (Number.isNaN(a) || b < a ? b : a)); break;
      case 'max_over_time': r = v.reduce((a, b) => (Number.isNaN(a) || b > a ? b : a)); break;
      case 'last_over_time': r = v[v.length - 1]; break;
      case 'first_over_time': r = v[0]; break;
      case 'stddev_over_time': case 'stdvar_over_time': { let cnt = 0, mean = 0, c = 0, m2 = 0, cm = 0; for (const x of v) { cnt++; const d = x - (mean + c); [mean, c] = OBS_kahan(d / cnt, mean, c); [m2, cm] = OBS_kahan(d * (x - (mean + c)), m2, cm); } const sv = (m2 + cm) / cnt; r = f === 'stdvar_over_time' ? sv : Math.sqrt(sv); break; }
      case 'quantile_over_time': r = OBS_quantile(OBS_eval(ev, A[0], ts).v, v); break;
    }
    if (r !== null && r !== undefined) out.push({ l: keepName ? w.l : OBS_nameless(w.l), v: r });
  }
  return { k: 'vector', s: out };
}
function OBS_absentLabels(node) {
  while (node.k === 'paren') node = node.e; if (node.k === 'msel') node = node.sel;
  const l = {}; if (node.k !== 'sel') return l; const seen = {};
  for (const m of node.matchers) { if (m.name === '__name__') continue; seen[m.name] = (seen[m.name] || 0) + 1; }
  for (const m of node.matchers) if (m.op === '=' && m.name !== '__name__' && seen[m.name] === 1) l[m.name] = m.value;
  return l;
}

/* ---------- entry points ---------- */
function OBS_cmpOut(a, b) { return OBS_cmpLabels(a.l, b.l); }
const OBS_finish = v => v; // Prometheus does not re-sort an instant result: it keeps the order the operators produced
// Instant query at tSec (a number, seconds). Returns { value, warnings } or throws OBS_Err.
function OBS_query(expr, tSec, db) {
  let ast; try { ast = OBS_parse(expr); } catch (e) { throw OBS_wrap(e, expr); }
  const ev = { db: db || OBS_db(), start: Math.round(tSec * 1000), end: Math.round(tSec * 1000), warnings: [], infos: [], src: expr };
  let v; try { v = OBS_eval(ev, ast, ev.start); } catch (e) { throw OBS_wrap(e, expr); }
  return { value: OBS_finish(v, ast), warnings: ev.warnings, infos: ev.infos, ts: ev.start };
}
function OBS_wrap(e, src) {
  if (!(e instanceof OBS_Err)) throw e;
  if (e.type === 'parse' && typeof e.msg === 'object') return new OBS_Err('parse', e.msg.pos < 0 ? 'unknown position: parse error: ' + e.msg.msg : OBS_posStr(src, e.msg.pos) + ': parse error: ' + e.msg.msg);
  return e;
}
// Range query: evaluates the expression at every step and joins the points into series.
function OBS_queryRange(expr, startSec, endSec, stepSec, db) {
  let ast; try { ast = OBS_parse(expr); } catch (e) { throw OBS_wrap(e, expr); }
  if (ast.type === 'matrix' || ast.type === 'string') throw new OBS_Err('range-type', OBS_TYPE_NAME[ast.type]);
  const ev = { db: db || OBS_db(), start: Math.round(startSec * 1000), end: Math.round(endSec * 1000), warnings: [], infos: [], src: expr }, by = new Map(), step = Math.round(stepSec * 1000);
  const walk = n => { if (!n || typeof n !== 'object') return; if (n.k === 'call' && /^sort(_desc)?$/.test(n.name)) OBS_warn(ev, n, 'sort is ineffective for range queries since results are always ordered by labels'); for (const v of Object.values(n)) if (v && typeof v === 'object') (Array.isArray(v) ? v : [v]).forEach(walk); };
  walk(ast); // sort() and sort_desc() do nothing in a range query: Prometheus says so
  try {
    for (let t = ev.start; t <= ev.end; t += step) {
      const v = OBS_eval(ev, ast, t), items = v.k === 'scalar' ? [{ l: {}, v: v.v }] : v.s;
      for (const x of items) { const k = OBS_lkey(x.l); if (!by.has(k)) by.set(k, { l: x.l, p: [] }); by.get(k).p.push([t, x.v]); }
    }
  } catch (e) { throw OBS_wrap(e, expr); }
  return { value: { k: 'matrix', s: [...by.values()].sort(OBS_cmpOut) }, warnings: ev.warnings, infos: ev.infos };
}
