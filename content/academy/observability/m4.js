// Module 4: operating. Recording and alerting rules, Alertmanager, SLOs and burn rates; OpenTelemetry, the Collector, sampling and exemplars.
// Every top-level name starts with OB4_. Helpers from m1.js (OB1_) are reused.

/* ---------- Lesson 10: rules and Alertmanager ---------- */
const OB4_AM = ' --alertmanager.url=http://localhost:9093';
const OB4_SIL = "amtool silence add alertname=HighErrorRatio job=api --comment='deploy in progress' --duration=2h" + OB4_AM;
const OB4_alerts = {
  id: 'obs-alerts', title: 'Recording rules, alerts and Alertmanager', mins: 12,
  goal: 'write and check a recording rule and an alerting rule, and trace an alert through Alertmanager routing, inhibition and silences.',
  cards: [
    { t: 'read', h: 'An alert must not page you for a blip, and must not page ten people for one outage',
      body: 'Prometheus evaluates **rules** every `evaluation_interval`. A [[recording rule]] saves the result of an expression as a new series (`job:http_errors:ratio_rate5m`), so dashboards and alerts do not recompute it. An [[alerting rule]] has an `expr`: every series it returns is an active alert.\n\nWith `for: 10m` an alert is *pending* until the expression has returned that series on every evaluation for ten minutes, and only then *firing*. Prometheus sends firing alerts to [[Alertmanager]], which does not evaluate anything. It **groups** alerts, **routes** them to receivers (pager, chat, ticket), **inhibits** noise and honours **silences**.',
      points: ['Naming: `level:metric:operations`, e.g. job:http_requests:rate5m', '`for` avoids paging for a blip; `keep_firing_for` avoids flapping', 'Labels route the alert; annotations (summary, runbook) describe it', 'Alertmanager groups by `group_by`, waits `group_wait` 30 s, then repeats every `repeat_interval` 4 h'] },
    { t: 'viz', h: 'An alert\'s journey', body: 'The error ratio rule from rules.yml, from the first bad sample to a page.', size: [800, 330],
      nodes: {
        rule: { x: 100, y: 70, label: 'rule', sub: 'expr + for: 10m', w: 140, kind: 'a' },
        pend: { x: 280, y: 70, label: 'pending', sub: 'true, waiting', w: 130, kind: 'd', state: 'off' },
        fire: { x: 450, y: 70, label: 'firing', sub: 'sent every eval', w: 130, kind: 'e', state: 'off' },
        am: { x: 630, y: 70, label: 'Alertmanager', sub: 'group + route', w: 150, kind: 'b', state: 'off' },
        pager: { x: 630, y: 230, label: 'oncall-pager', sub: 'severity=page', w: 150, kind: 'c', state: 'off' },
        chat: { x: 280, y: 230, label: 'team-chat', sub: 'default route', w: 140, kind: 'n', state: 'off' },
        inh: { x: 450, y: 230, label: 'inhibited', sub: 'TargetDown firing', w: 140, kind: 'n', state: 'off' }
      },
      edges: [['rule', 'pend'], ['pend', 'fire'], ['fire', 'am'], ['am', 'pager', { dash: true }], ['am', 'chat', { dash: true }]],
      steps: [
        { cap: 'The expression `job:http_errors:ratio_rate5m > 0.05` returns api for the first time. The alert is pending.', do: [['set', 'pend', { state: 'active' }], ['var', 'for', '0 of 10 min']] },
        { cap: 'It stays pending while the expression keeps returning the series. If it stops for one evaluation, the alert resets.', do: [['var', 'for', '6 of 10 min'], ['note', 'pend', 'still true']] },
        { cap: 'After 10 minutes it fires. Prometheus now sends it to Alertmanager on every evaluation.', do: [['set', 'pend', { state: 'ok' }], ['set', 'fire', { state: 'active' }], ['send', 'pend', 'fire', '10 min', 'ok'], ['var', 'for', '10 of 10 min']] },
        { cap: 'Alertmanager groups it with other alerts that share alertname and job, and waits group_wait before the first notification.', do: [['set', 'fire', { state: 'ok' }], ['set', 'am', { state: 'active' }], ['send', 'fire', 'am', 'alert']] },
        { cap: 'The route tree picks a receiver: severity=page goes to oncall-pager. First matching child wins unless `continue: true`.', do: [['set', 'pager', { state: 'ok' }], ['send', 'am', 'pager', 'page', 'ok']] },
        { cap: 'If TargetDown is also firing for the same job, an inhibit rule mutes this alert: the dead target is the cause, not the symptom.', do: [['set', 'pager', { state: 'off' }], ['set', 'inh', { state: 'warn' }], ['note', 'inh', 'muted']] }
      ],
      predict: { at: 2, q: 'The rule has `for: 10m`. The condition is true for 4 minutes, then false for one evaluation, then true again. What state is the alert in right after it becomes true again?', options: ['Pending, with the 10 minutes starting over', 'Firing immediately', 'Pending, with 4 minutes already counted', 'Resolved'], answer: 0, why: '`for` needs the expression to be true on every evaluation for the whole duration. One false evaluation resets the pending timer to zero.' } },
    { t: 'quiz', q: 'Three alerts fire: HighErrorRatio for api, TargetDown for api, and HighLatency for api. An inhibit rule has source alertname=TargetDown, target severity=~"page|ticket", equal [job]. What reaches the receivers?',
      options: ['Only TargetDown, if the other two have severity page or ticket and the same job', 'All three alerts', 'Only the first alert that fired', 'Nothing, because inhibition silences the source too'], answer: 0,
      why: 'Inhibition mutes target alerts while a source alert is firing and the `equal` labels match. The source (TargetDown) is still delivered. Alerts without severity page or ticket would not be muted.',
      whyNot: { 1: 'The inhibit rule exists to stop this: the symptom alerts are muted while the cause is firing.', 2: 'Alertmanager does not pick by time. It uses matchers and the route tree.', 3: 'The source alert is never inhibited by its own rule. You want to hear about the cause.' } },
    { t: 'cmds', list: ['cat', 'promtool check rules', 'amtool check-config', 'amtool config routes', 'amtool silence'] },
    { t: 'play', kind: 'terminal', h: 'Try it: check rules, test a route, add a silence',
      body: 'Check the rule files, ask Alertmanager\'s config where an alert would go, and silence an alert during a deploy. The silence commands talk to Alertmanager at localhost:9093.',
      size: [800, 230], prompt: '$', welcome: OB1_WELCOME,
      init: OB1_init,
      cmds: OB1_cmds(),
      try: ['cat rules.yml', 'promtool check rules rules.yml', 'promtool check rules rules-broken.yml', 'amtool check-config alertmanager.yml', 'amtool config routes show --config.file=alertmanager.yml', 'amtool config routes test --config.file=alertmanager.yml severity=page team=payments', 'amtool config routes test --config.file=alertmanager.yml --tree severity=ticket', OB4_SIL, 'amtool silence query' + OB4_AM],
      view: s => {
        const good = OB1_ran(s, /check rules rules\.yml/), bad = OB1_saw(s, /could not parse expression/), routed = OB1_saw(s, /^payments-pager$/m), sil = OB1_ran(s, /silence add/);
        return { nodes: {
          r: { x: 110, y: 90, label: 'rules.yml', sub: bad ? 'broken file rejected' : good ? '4 rules ok' : 'unchecked', w: 170, kind: 'a', state: good ? 'ok' : bad ? 'bad' : undefined },
          a: { x: 400, y: 90, label: 'route tree', sub: routed ? 'page + payments → payments-pager' : 'untested', w: 230, kind: 'b', state: routed ? 'ok' : 'off' },
          s: { x: 690, y: 90, label: 'silence', sub: sil ? 'muted for 2 h' : 'none', w: 200, kind: 'c', state: sil ? 'ok' : 'off' }
        }, edges: [['r', 'a', { dash: !routed }], ['a', 's', { dash: !sil }]] };
      },
      goals: [
        { text: 'Check rules.yml (4 rules found), then check rules-broken.yml and read the parse error', check: s => OB1_sawLine(s, /check rules rules\.yml/, /4 rules found/) && OB1_sawLine(s, /check rules rules-broken\.yml/, /unclosed left parenthesis/), solve: ['promtool check rules rules.yml', 'promtool check rules rules-broken.yml'] },
        { text: 'Ask which receiver gets severity=page, team=payments (the most specific child route)', check: s => OB1_sawLine(s, /routes test/, /^payments-pager$/m), solve: ['amtool config routes test --config.file=alertmanager.yml severity=page team=payments'] },
        { text: 'Silence HighErrorRatio for the api job for 2 hours, then list the silences', check: s => OB1_ran(s, /silence add/) && OB1_sawLine(s, /silence query/, /alertname="HighErrorRatio" job="api"/), solve: [OB4_SIL, 'amtool silence query' + OB4_AM] }
      ],
      hints: ['promtool check rules rules.yml prints "4 rules found". The broken file has an unbalanced bracket.', 'amtool config routes test --config.file=alertmanager.yml severity=page team=payments', 'amtool silence add needs matchers, --comment and --duration; add --alertmanager.url=http://localhost:9093 at the end. Then run amtool silence query with the same url.'],
      done: 'Rules are checked offline with promtool, routes can be tested offline with amtool, and a silence is a temporary matcher you add while you work. Always give it a comment and an end.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** alerting on causes ("CPU > 80%") and paging on every one. Or `for: 0m`, so a single failed scrape pages someone at night.\n\n**Best practice:** page on symptoms users feel (error ratio, latency, saturation), and ticket the causes. Put the expression in a recording rule, add `for`, give each alert `severity` and `team` labels for routing and a `runbook_url` annotation. Test rules offline with `promtool test rules`, and routing with `amtool config routes test`.',
      points: ['Every alert needs an owner label and a runbook link', '`group_by` decides which alerts share one notification', 'Silences expire; inhibition is permanent and rule-based', 'Add a Watchdog alert that always fires to prove the pipeline works'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these are things Alertmanager does, as opposed to Prometheus? Pick all that apply.',
      options: ['Group alerts into one notification', 'Route an alert to a receiver by its labels', 'Evaluate the PromQL expression of an alerting rule', 'Silence matching alerts for a period'], answer: [0, 1, 3],
      why: 'Prometheus evaluates rules and decides whether an alert is firing. Alertmanager receives firing alerts and handles grouping, routing, inhibition, silencing and notification.',
      whyNot: { 2: 'Rules are evaluated by Prometheus (or Thanos Ruler and similar). Alertmanager has no PromQL engine.' } },
    { t: 'quiz', kind: 'fill', q: 'Complete the rule field that makes an alert wait until the condition has held for ten minutes before it fires.', pre: 'expr: job:http_errors:ratio_rate5m > 0.05\n', post: ': 10m', answer: ['for'], placeholder: 'field',
      why: '`for` holds an alert in the pending state. `keep_firing_for` is the opposite: it keeps a firing alert firing for a while after the condition stops.' },
    { t: 'recap', points: ['A [[recording rule]] stores an expression as a series; an [[alerting rule]] turns series into alerts, with `for` for patience.', 'Prometheus sends firing alerts to [[Alertmanager]], which groups, routes, inhibits and silences.', 'Route matching: first matching child wins unless `continue: true`; `matchers` replace the old `match`.', 'Check offline: `promtool check rules`, `amtool check-config`, `amtool config routes test`.'],
      cheat: [['promtool check rules rules.yml', 'validate rule files'], ['amtool check-config alertmanager.yml', 'validate Alertmanager config'], ['amtool config routes test --config.file=alertmanager.yml severity=page', 'which receiver gets it'], ['amtool silence add alertname=Foo --comment=why --duration=2h', 'silence for 2 hours']] }
  ]
};

/* ---------- Lesson 11: SLOs and burn-rate alerts ---------- */
const OB4_SLOS = ['99%', '99.5%', '99.9%', '99.99%'];
function OB4_burn(v) {
  const budget = 1 - parseFloat(v.slo) / 100, spike = v.spike / 100;
  const avg = w => { const overlap = Math.max(0, Math.min(w, v.ago + v.dur) - v.ago); return spike * overlap / w; }; // mean error ratio over the last w minutes
  const long = avg(60) / budget, short = avg(5) / budget, fires = long >= 14.4 && (!v.short || short >= 14.4);
  return { budget, long, short, fires, hours: long > 0 ? 720 / long : Infinity };
}
const OB4_slo = {
  id: 'obs-slo', title: 'SLOs, error budgets and burn-rate alerts', mins: 12,
  goal: 'turn an SLO into an error budget, compute a burn rate, and say why alerts use a long and a short window.',
  cards: [
    { t: 'read', h: 'Is 99.9% a lot of errors or a few?',
      body: 'An [[SLO]] (service level objective) says how good the service should be: "99.9% of requests succeed over 30 days". The measured value is the [[SLI]] (service level indicator): good requests divided by all requests. The gap, 0.1%, is the [[error budget]]: the unreliability you may spend.\n\nThe **burn rate** is how fast you spend it: error ratio ÷ budget. Burn rate 1 uses the whole budget in exactly 30 days. Burn rate 14.4 uses 2% of a 30-day budget in one hour, and at that pace it is gone in 50 hours (720 ÷ 14.4).\n\nSo you alert on burn rate, not on a fixed error percentage: the same 1% errors is a disaster for a 99.99% SLO and fine for a 99% one.',
      points: ['Budget = 1 − SLO', 'Burn rate = error ratio ÷ budget', 'Time to exhaust = SLO window ÷ burn rate', 'SRE workbook: 14.4× over 1 h, 6× over 6 h (page); 1× over 3 d (ticket)'] },
    { t: 'viz', h: 'Multi-window, multi-burn-rate alerts', body: 'Two windows must both be over the threshold: the long one proves it matters, the short one proves it is still happening.', size: [800, 320],
      nodes: {
        sli: { x: 110, y: 70, label: 'SLI', sub: '1 − error ratio', w: 140, kind: 'a' },
        l: { x: 330, y: 70, label: '1 h window', sub: 'burn ≥ 14.4', w: 140, kind: 'b', state: 'off' },
        sh: { x: 330, y: 200, label: '5 m window', sub: 'burn ≥ 14.4', w: 140, kind: 'b', state: 'off' },
        and: { x: 530, y: 135, label: 'AND', shape: 'circle', w: 64, kind: 'n', state: 'off' },
        page: { x: 700, y: 135, label: 'page', sub: '2% of budget/h', w: 140, kind: 'e', state: 'off' }
      },
      edges: [['sli', 'l'], ['sli', 'sh'], ['l', 'and'], ['sh', 'and'], ['and', 'page']],
      steps: [
        { cap: 'The SLO is 99.9%, so the budget is 0.1%. The alert threshold is a burn rate of 14.4: an error ratio of 1.44%.', do: [['var', 'budget', '0.1%'], ['var', 'threshold', '1.44%']] },
        { cap: 'An outage starts: 2% of requests fail. The 5-minute window crosses the threshold first, within minutes.', do: [['set', 'sh', { state: 'active' }], ['send', 'sli', 'sh', '2%', 'warn']] },
        { cap: 'The 1-hour average is still low. The AND keeps a short spike from paging anyone.', do: [['set', 'and', { state: 'off' }], ['note', 'l', 'only 8% of an hour']] },
        { cap: 'After about 45 minutes of 2% errors the hour window also passes 1.44%. Both are true, so the alert fires.', do: [['set', 'l', { state: 'active' }], ['set', 'and', { state: 'ok' }], ['set', 'page', { state: 'active' }], ['send', 'and', 'page', 'fires', 'ok']] },
        { cap: 'The fix ships. The 5-minute window drops at once. The 1-hour window stays high for ~40 more minutes.', do: [['set', 'sh', { state: 'ok' }], ['note', 'l', 'still averages high']] },
        { cap: 'Because both must be true, the page resolves within minutes of the fix instead of waiting for the hour window to cool.', do: [['set', 'and', { state: 'off' }], ['set', 'page', { state: 'ok' }]] }
      ],
      predict: { at: 4, q: 'The incident is fixed. Only the 1-hour window alert is configured (no short window). How long does the alert keep firing after the errors stop?', options: ['Until the hour average falls below the threshold, tens of minutes', 'It resolves immediately', 'Exactly 5 minutes', 'It never resolves'], answer: 0, why: 'A one-hour average includes the bad minutes for up to an hour. Adding the 5-minute window makes the alert stop when the errors stop.' } },
    { t: 'quiz', q: 'An SLO is 99.9% over 30 days. The error ratio is 1.44% and stays there. About how long until the whole error budget is spent?',
      options: ['About 50 hours', 'About 30 days', 'About 14 days', 'About 1 hour'], answer: 0,
      why: 'Budget 0.1%; error ratio 1.44% is a burn rate of 14.4. Thirty days is 720 hours, and 720 ÷ 14.4 = 50 hours.',
      whyNot: { 1: 'That is the time at burn rate 1, an error ratio of exactly 0.1%.', 2: 'That would be a burn rate of about 2. At 14.4 the budget lasts about two days.', 3: 'An hour at burn rate 14.4 spends only 2% of the budget, which is why the alert is a page rather than an emergency stop.' } },
    { t: 'play', kind: 'controls', h: 'Try it: when does the burn-rate alert fire?',
      body: 'An error spike hits for some minutes and ended `ago` minutes ago. The alert is "burn rate ≥ 14.4 over 1 hour". Switch the 5-minute window on and see how it changes. Windows are averages of the error ratio.',
      size: [800, 220],
      controls: [
        { id: 'slo', type: 'select', label: 'SLO', options: OB4_SLOS, value: '99.9%' },
        { id: 'spike', type: 'range', label: 'Error ratio during the spike', min: 0.1, max: 20, step: 0.1, value: 2, unit: '%' },
        { id: 'dur', type: 'range', label: 'Spike lasted', min: 1, max: 120, step: 1, value: 30, unit: 'min' },
        { id: 'ago', type: 'range', label: 'Spike ended', min: 0, max: 120, step: 5, value: 0, unit: 'min ago' },
        { id: 'short', type: 'toggle', label: 'Also require the 5-minute window' }
      ],
      view: s => {
        const b = OB4_burn(s.v), f = n => (n < 10 ? n.toFixed(1) : Math.round(n)) + '×';
        return { nodes: {
          l: { x: 130, y: 90, label: '1 h burn ' + f(b.long), sub: b.long >= 14.4 ? 'over 14.4' : 'under 14.4', w: 190, kind: 'b', state: b.long >= 14.4 ? 'warn' : 'ok' },
          sh: { x: 400, y: 90, label: '5 m burn ' + f(b.short), sub: s.v.short ? (b.short >= 14.4 ? 'over 14.4' : 'under 14.4') : 'not required', w: 190, kind: 'b', state: !s.v.short ? 'off' : b.short >= 14.4 ? 'warn' : 'ok' },
          p: { x: 670, y: 90, label: b.fires ? 'PAGE' : 'quiet', sub: b.long > 0 ? 'budget gone in ' + (b.hours < 100 ? b.hours.toFixed(0) + ' h' : '> 4 days') : 'no burn', w: 170, kind: 'e', state: b.fires ? 'bad' : 'ok' }
        }, edges: [['l', 'sh', { dash: true }], ['sh', 'p', { tone: b.fires ? 'bad' : undefined }]] };
      },
      readout: s => { const b = OB4_burn(s.v); return [['Error budget', (b.budget * 100).toFixed(2) + '%'], ['Burn rate, 1 h window', b.long.toFixed(1) + '×'], ['Burn rate, 5 m window', b.short.toFixed(1) + '×'], ['Alert', b.fires ? 'firing' : 'not firing']]; },
      goals: [
        { text: 'Make a 1-hour outage at 2% errors page you (SLO 99.9%, spike still going)', check: s => OB4_burn(s.v).fires && s.v.ago === 0 && s.v.dur >= 60, solve: [{ dur: 60 }] },
        { text: 'See the false alarm: the errors ended 10 minutes ago, but with the 1-hour window alone it still fires', check: s => !s.v.short && s.v.ago >= 10 && OB4_burn(s.v).fires, solve: [{ ago: 10 }] },
        { text: 'Fix it: require the 5-minute window too, and the alert stops', check: s => s.v.short && s.v.ago >= 10 && !OB4_burn(s.v).fires, solve: [{ short: true }] }
      ],
      hints: ['At 2% errors against a 0.1% budget the burn rate is 20×. A 30-minute spike only fills half the hour window, so lengthen it.', 'Set "Spike ended" to 10 or more minutes ago, with the short window switched off.', 'Turn on "Also require the 5-minute window": it sees no errors for the last 5 minutes.'],
      done: 'Multi-window alerts page fast when it is real (the short window) and resolve fast when it is over (the short window again), while the long window filters blips.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** `error_ratio > 0.01` for every service. It pages a 99% service at its normal limit, and misses a slow bleed on a 99.99% service. And a single long window that keeps paging long after the fix.\n\n**Best practice:** record the error ratio over several windows with recording rules (`job:http_errors:ratio_rate5m`, `…_rate1h`, `…_rate6h`), then alert on burn rate with two windows: 14.4× over 1 h and 5 m (page), 6× over 6 h and 30 m (page), 1× over 3 d and 6 h (ticket).',
      code: '- alert: ErrorBudgetFastBurn\n  expr: |\n    job:http_errors:ratio_rate1h  > (14.4 * 0.001)\n    and\n    job:http_errors:ratio_rate5m  > (14.4 * 0.001)\n  labels: { severity: page }\n  annotations:\n    summary: "{{ $labels.job }} burns its 30-day budget 14.4x too fast"', lang: 'YAML' },
    { t: 'quiz', q: 'A service has a 99.5% SLO over 30 days. Its error ratio is 0.5% all month. What is true?',
      options: ['The burn rate is 1, so the budget is used up exactly at the end of the 30 days', 'The service is far outside its SLO', 'The burn rate is 5', 'The error budget is 5%'], answer: 0,
      why: 'The budget is 1 − 0.995 = 0.5%. An error ratio of 0.5% divided by a budget of 0.5% is a burn rate of 1.',
      whyNot: { 1: 'It is exactly at the limit, not far over it. Any more errors would break the SLO.', 2: 'You may have divided by 0.1%, which is the budget of a 99.9% SLO. This SLO has a budget of 0.5%.', 3: 'The budget is the allowed error fraction, 0.5%, not 5%.' } },
    { t: 'recap', points: ['An [[SLO]] defines the [[error budget]]: 1 − target. Burn rate = error ratio ÷ budget.', 'Time to exhaust the budget = SLO window ÷ burn rate (14.4× over 30 days lasts 50 hours).', 'Page on fast burns (14.4× over 1 h, 6× over 6 h) and ticket slow ones (1× over 3 d).', 'Require a long and a short window together, so alerts are quick to fire and quick to resolve.'],
      cheat: [['budget = 1 − SLO', '0.1% for 99.9%'], ['burn = error_ratio / budget', 'how fast you spend it'], ['hours = 720 / burn', 'budget life over 30 days'], ['ratio_rate1h > 14.4 * 0.001 and ratio_rate5m > 14.4 * 0.001', 'fast-burn page']] }
  ]
};

/* ---------- Lesson 12: OpenTelemetry, traces and traceparent (code) ---------- */
// The reference: a W3C traceparent, version 00: 00-<32 hex trace id>-<16 hex parent id>-<2 hex flags>, lowercase, ids not all zero.
function OB4_tp(h) {
  if (typeof h !== 'string') return null;
  const m = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(h);
  if (!m || m[1] !== '00' || /^0+$/.test(m[2]) || /^0+$/.test(m[3])) return null;
  return { traceId: m[2], parentId: m[3], sampled: (parseInt(m[4], 16) & 1) === 1, flags: m[4] };
}
const OB4_TP_CASES = {
  ok1: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'],
  ok0: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-00'],
  ok3: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-03'],
  ok2: ['00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-02'],
  upper: ['00-4BF92F3577B34DA6A3CE929D0E0E4736-00f067aa0ba902b7-01'],
  zeroT: ['00-00000000000000000000000000000000-00f067aa0ba902b7-01'],
  zeroP: ['00-4bf92f3577b34da6a3ce929d0e0e4736-0000000000000000-01'],
  short: ['00-4bf92f3577b34da6a3ce929d0e0e47-00f067aa0ba902b7-01'],
  ver: ['ff-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01'],
  parts: ['00-4bf92f3577b34da6a3ce929d0e0e4736-01'],
  junk: ['hello']
};
function OB4_tpGot(s, name) { try { return s.api && s.api.parseTraceparent ? s.api.parseTraceparent(OB4_TP_CASES[name][0]) : undefined; } catch (e) { return 'throws'; } }
const OB4_tpValid = (s, name) => { const w = OB4_tp(OB4_TP_CASES[name][0]), g = OB4_tpGot(s, name); return !!g && typeof g === 'object' && g.traceId === w.traceId && g.parentId === w.parentId && g.sampled === w.sampled; };
const OB4_tpReject = (s, name) => OB4_tpGot(s, name) === null;
function OB4_childGot(s, h, span) { try { return s.api && s.api.childTraceparent ? s.api.childTraceparent(h, span) : undefined; } catch (e) { return 'throws'; } }
const OB4_childOk = s => {
  const p = OB4_TP_CASES.ok1[0], a = OB4_childGot(s, p, 'b7ad6b7169203331'), b = OB4_childGot(s, OB4_TP_CASES.ok3[0], '1111111111111111');
  return a === '00-4bf92f3577b34da6a3ce929d0e0e4736-b7ad6b7169203331-01' && b === '00-4bf92f3577b34da6a3ce929d0e0e4736-1111111111111111-03' && OB4_childGot(s, 'hello', 'b7ad6b7169203331') === null && OB4_childGot(s, p, 'XYZ') === null && OB4_childGot(s, p, '0000000000000000') === null;
};
const OB4_TP_SOLVED = `function parseTraceparent(header) {
  const m = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/.exec(header);
  if (!m || m[1] !== "00") return null;
  if (/^0+$/.test(m[2]) || /^0+$/.test(m[3])) return null;
  return { traceId: m[2], parentId: m[3], sampled: (parseInt(m[4], 16) & 1) === 1, flags: m[4] };
}
function childTraceparent(header, spanId) {
  const p = parseTraceparent(header);
  if (!p || !/^[0-9a-f]{16}$/.test(spanId) || /^0+$/.test(spanId)) return null;
  return "00-" + p.traceId + "-" + spanId + "-" + p.flags;
}`;
const OB4_otel = {
  id: 'obs-otel', title: 'OpenTelemetry: API, SDK, spans and traceparent', mins: 12,
  goal: 'explain the API/SDK split, a span and its context, resource attributes, and how traceparent carries a trace between services.',
  cards: [
    { t: 'read', h: 'Your request crossed four services. How does one trace stay one trace?',
      body: '[[OpenTelemetry]] (OTel) is the vendor-neutral standard for producing telemetry. Its **API** is what your code calls (`tracer.startSpan`, `counter.add`); with no SDK installed it does nothing, so libraries can use it safely. The **SDK** is the implementation you install in the app: it samples, batches and exports. Swapping backends never touches code that uses the API.\n\nA [[trace]] is a tree of [[span|spans]]. Each span has a name, start, duration, a parent, and attributes. Every span carries the same 16-byte `trace_id` and its own 8-byte `span_id`. To join services, the caller sends its ids in an HTTP header: the W3C [[traceparent]].',
      points: ['API = what you call; SDK = what runs; Collector = a separate process', 'A [[resource]] describes the producer: service.name, service.version, host', 'Semantic conventions fix attribute names, e.g. http.request.method, http.response.status_code', 'Spec 1.64 and semantic conventions 1.46 are current (December 2026)'] },
    { t: 'viz', h: 'A trace across services', body: 'The checkout request calls payments, which calls its database. The header travels with each call.', size: [800, 330],
      nodes: {
        web: { x: 100, y: 70, label: 'web', sub: 'span a1', w: 130, kind: 'a' },
        api: { x: 300, y: 70, label: 'checkout', sub: 'span b2', w: 130, kind: 'b', state: 'off' },
        pay: { x: 500, y: 70, label: 'payments', sub: 'span c3', w: 130, kind: 'c', state: 'off' },
        db: { x: 700, y: 70, label: 'payments-db', sub: 'span d4', w: 130, kind: 'd', state: 'off' },
        hdr: { x: 400, y: 230, label: 'traceparent', sub: '00-4bf9…-a1-01', w: 280, kind: 'e', state: 'off' }
      },
      edges: [['web', 'api'], ['api', 'pay'], ['pay', 'db']],
      steps: [
        { cap: 'The web tier starts the trace: a new trace_id and a root span. No parent exists, so it makes the ids.', do: [['set', 'web', { state: 'active' }], ['var', 'trace_id', '4bf92f35…']] },
        { cap: 'It calls checkout and injects a traceparent header: version, trace_id, its own span id as parent-id, and flags (01 = sampled).', do: [['set', 'hdr', { state: 'ok' }], ['send', 'web', 'api', 'traceparent', 'ok']] },
        { cap: 'Checkout extracts the header, starts a child span with the same trace_id, a new span id, and the caller as parent.', do: [['set', 'api', { state: 'active' }], ['set', 'hdr', { sub: '00-4bf9…-b2-01' }]] },
        { cap: 'The same happens at payments, then at the database. Every span shares one trace_id, so a backend can assemble the tree.', do: [['set', 'pay', { state: 'active' }], ['send', 'api', 'pay', 'traceparent', 'ok'], ['set', 'db', { state: 'active' }], ['send', 'pay', 'db', 'traceparent', 'ok']] },
        { cap: 'The sampled flag decides for the whole trace: if web said 01, everyone records; if 00, they record nothing (ParentBased sampler).', do: [['note', 'hdr', 'flags 01 = keep']] },
        { cap: 'If a service drops the header, the trace breaks into two. That is the most common reason a trace looks incomplete.', do: [['unlink', 'pay', 'db'], ['set', 'db', { state: 'bad' }], ['note', 'db', 'new trace_id']] }
      ],
      predict: { at: 2, q: 'checkout receives `traceparent: 00-4bf9…-a1-01` and starts its own span. Which ids does that span get?', options: ['The same trace_id, a new span_id, and parent a1', 'A new trace_id and a new span_id', 'The same trace_id and the same span_id a1', 'A new trace_id, with a1 as parent'], answer: 0, why: 'The trace_id stays constant for the whole trace. Every span gets its own span_id, and records the caller\'s span as its parent.' } },
    { t: 'quiz', q: 'A library you ship uses the OpenTelemetry API to create spans. A user runs it in an app with no OpenTelemetry SDK installed. What happens?',
      options: ['The calls are no-ops: nothing is recorded or exported, and nothing breaks', 'It crashes because no exporter is configured', 'It exports spans to the default OTLP endpoint on port 4317', 'It records spans in memory until the app runs out of memory'], answer: 0,
      why: 'The API ships a no-op implementation. That is why libraries can instrument themselves: the application decides whether and where telemetry goes by installing an SDK.',
      whyNot: { 1: 'The API must never throw when there is no SDK. That is a design rule of the specification.', 2: 'Exporting is the SDK\'s job. Without the SDK nothing is sent, even to the default port.', 3: 'No-op spans are not stored, so there is nothing to accumulate.' } },
    { t: 'play', kind: 'code', h: 'Write the traceparent parser',
      body: 'Write `parseTraceparent(header)` and `childTraceparent(header, spanId)`. Format: `version-traceid-parentid-flags`, lowercase hex, 2-32-16-2 characters, version `00`, ids not all zeros. `sampled` is the lowest bit of the flags. Invalid input returns `null`.',
      size: [800, 260],
      starter: '// 00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01\n//  ^version  ^trace-id (32 hex)            ^parent-id (16 hex) ^flags (2 hex)\nfunction parseTraceparent(header) {\n  // return { traceId, parentId, sampled, flags } or null if the header is invalid\n  return null;\n}\n\nfunction childTraceparent(header, spanId) {\n  // same trace id and flags, with spanId as the new parent-id; null if header or spanId is invalid\n  return null;\n}\n\nconsole.log(parseTraceparent("00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"));',
      expose: ['parseTraceparent', 'childTraceparent'],
      view: s => {
        const a = ['ok1', 'ok0', 'ok3', 'ok2'].every(n => OB4_tpValid(s, n)) && OB4_tpGot(s, 'ok3').sampled === true && OB4_tpGot(s, 'ok2').sampled === false;
        const b = ['upper', 'zeroT', 'zeroP', 'short', 'ver', 'parts', 'junk'].every(n => OB4_tpReject(s, n)), c = OB4_childOk(s);
        const t = (ok, label, x, sub) => ({ x, y: 80, label, w: 160, sub: ok ? 'passes' : sub, kind: ok ? 'c' : 'n', state: ok ? 'ok' : 'off' });
        return { nodes: { a: t(a, 'parse valid', 120, 'fails'), b: t(b, 'reject invalid', 400, 'fails'), c: t(c, 'child header', 680, 'fails'), fn: { x: 400, y: 200, label: 'traceparent', w: 220, shape: 'pill', kind: 'b' } }, edges: [['fn', 'a', { dash: !a }], ['fn', 'b', { dash: !b }], ['fn', 'c', { dash: !c }]] };
      },
      goals: [
        { text: 'Parse valid headers, and read the sampled flag from the lowest bit (03 is sampled, 02 is not)', check: s => !s.err && ['ok1', 'ok0', 'ok3', 'ok2'].every(n => OB4_tpValid(s, n)) && OB4_tpGot(s, 'ok3').sampled === true && OB4_tpGot(s, 'ok2').sampled === false, solve: [OB4_TP_SOLVED] },
        { text: 'Reject invalid headers: wrong lengths, uppercase hex, all-zero ids, version ff, missing parts', check: s => !s.err && ['ok1', 'ok3'].every(n => OB4_tpValid(s, n)) && ['upper', 'zeroT', 'zeroP', 'short', 'ver', 'parts', 'junk'].every(n => OB4_tpReject(s, n)), solve: [OB4_TP_SOLVED] },
        { text: 'Build the child header: same trace id and flags, new span id, and null for bad input', check: s => !s.err && OB4_childOk(s) && OB4_tpValid(s, 'ok1'), solve: [OB4_TP_SOLVED] }
      ],
      hints: ['One regex does most of it: /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/. Lowercase only.', 'Reject version other than "00", and trace or parent ids made only of zeros. sampled = (parseInt(flags, 16) & 1) === 1.', 'childTraceparent: parse first, check spanId with /^[0-9a-f]{16}$/ and not all zeros, then join "00", traceId, spanId and the original flags.'],
      done: 'Every OpenTelemetry SDK does exactly this in its propagator: extract on the way in, inject on the way out. Test flags with a bitmask, because bits other than the lowest are reserved.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** forgetting propagation on one hop (a queue, a thread pool, a custom HTTP client), or naming attributes by hand (`http.status`, `statusCode`). The trace splits, and dashboards cannot group by the attribute.\n\n**Best practice:** use the instrumentation libraries for your framework, which inject and extract context for you. Set a resource with `service.name` (the one attribute you must set), and use the semantic-convention names: `http.request.method`, `http.response.status_code`, `url.full`, `db.system.name`.',
      points: ['Set OTEL_SERVICE_NAME, or the service shows up as unknown_service', 'tracestate carries vendor data next to traceparent', 'Prefer the OTLP exporter (4317 gRPC, 4318 HTTP)', 'Context also propagates logs: put trace_id into every log line'] },
    { t: 'quiz', kind: 'multi', q: 'Which of these are valid reasons a trace could be split into two separate traces? Pick all that apply.',
      options: ['A service calls the next one through a queue and does not put the context in the message', 'A proxy strips the traceparent header from the request', 'The sampled flag in traceparent is 00', 'The trace_id is all zeros, so the receiver starts a new trace'], answer: [0, 1, 3],
      why: 'Without the ids on a hop (dropped header, a message without context, or an invalid all-zero id that must be ignored) the next service has nothing to continue. A flag of 00 still continues the trace; it only tells everyone not to record it.',
      whyNot: { 2: 'The flag 00 means "not sampled". The trace id still propagates, and downstream services keep the same trace_id.' } },
    { t: 'recap', points: ['The OTel [[OpenTelemetry|API]] is what you call; the SDK samples, batches and exports; with no SDK the API does nothing.', 'A [[trace]] is a tree of [[span|spans]] sharing one trace_id; a [[resource]] says who produced them.', 'The W3C [[traceparent]] header is `00-<trace-id>-<parent-id>-<flags>`; bit 0 of the flags is "sampled".', 'Break the header chain and the trace splits; always extract on the way in and inject on the way out.'],
      cheat: [['traceparent: 00-<32 hex>-<16 hex>-01', 'the propagation header'], ['OTEL_SERVICE_NAME=checkout', 'name the service'], ['OTEL_EXPORTER_OTLP_ENDPOINT=http://collector:4318', 'where to send'], ['OTEL_TRACES_SAMPLER=parentbased_traceidratio', 'sampler by env var']] }
  ]
};

/* ---------- Lesson 13: OTLP, the Collector and sampling ---------- */
const OB4_MODES = ['Head sampling', 'Tail sampling'];
function OB4_sample(v) {
  const N = 10e6, err = v.err / 100, p = v.ratio / 100, tail = v.mode === OB4_MODES[1];
  const errKept = tail ? (v.split ? 0.5 : 1) : p, kept = tail ? N * err * errKept + N * (1 - err) * p : N * p;
  return { kept, errKept, mem: tail ? Math.round(N / 86400 * 10) : 0 }; // traces buffered while the collector waits decision_wait = 10 s
}
const OB4_collector = {
  id: 'obs-collector', title: 'OTLP, the Collector, sampling and exemplars', mins: 12,
  goal: 'read a Collector pipeline, choose between head and tail sampling, and link a metric to a trace with an exemplar.',
  cards: [
    { t: 'read', h: 'Where should telemetry go before it reaches the backend?',
      body: 'Apps send telemetry over [[OTLP]], the OpenTelemetry protocol: gRPC on port **4317** or HTTP on **4318** (`/v1/traces`, `/v1/metrics`, `/v1/logs`), as protobuf or JSON. Instead of sending straight to every backend, run a [[Collector]]: a process with a **pipeline** of receivers (take data in), processors (change it) and exporters (send it on).\n\nDefining a component is not enough. It runs only if a pipeline under `service.pipelines` lists it. Prometheus can receive OTLP metrics itself when started with `--web.enable-otlp-receiver`, at `/api/v1/otlp/v1/metrics`.',
      code: 'receivers:\n  otlp:\n    protocols:\n      grpc: { endpoint: 0.0.0.0:4317 }\n      http: { endpoint: 0.0.0.0:4318 }\nprocessors:\n  memory_limiter: { check_interval: 1s, limit_mib: 400 }\n  tail_sampling:\n    decision_wait: 10s\n    policies:\n      - { name: errors, type: status_code, status_code: { status_codes: [ERROR] } }\n      - { name: slow, type: latency, latency: { threshold_ms: 1000 } }\n      - { name: baseline, type: probabilistic, probabilistic: { sampling_percentage: 1 } }\n  batch: {}\nexporters:\n  otlp_grpc/traces: { endpoint: "tempo:4317", tls: { insecure: true } }\n  otlp_http/prom: { endpoint: "http://prometheus:9090/api/v1/otlp" }\nservice:\n  pipelines:\n    traces:  { receivers: [otlp], processors: [memory_limiter, tail_sampling, batch], exporters: [otlp_grpc/traces] }\n    metrics: { receivers: [otlp], processors: [memory_limiter, batch], exporters: [otlp_http/prom] }', lang: 'YAML' },
    { t: 'viz', h: 'Receivers, processors, exporters', body: 'Order matters: processors run in the order the pipeline lists them.', size: [800, 330],
      nodes: {
        app: { x: 80, y: 70, label: 'apps', sub: 'OTel SDK', w: 110, kind: 'a' },
        rec: { x: 250, y: 70, label: 'otlp', sub: 'receiver', w: 110, kind: 'b', state: 'off' },
        ml: { x: 400, y: 70, label: 'memory_limiter', sub: 'processor', w: 150, kind: 'c', state: 'off' },
        ts: { x: 560, y: 70, label: 'tail_sampling', sub: 'processor', w: 130, kind: 'c', state: 'off' },
        ex: { x: 720, y: 70, label: 'otlp_grpc', sub: 'exporter', w: 110, kind: 'd', state: 'off' },
        be: { x: 720, y: 230, label: 'backend', sub: 'traces store', w: 130, kind: 'n', state: 'off' },
        pr: { x: 400, y: 230, label: 'Prometheus', sub: 'OTLP receiver', w: 150, kind: 'e', state: 'off' }
      },
      edges: [['app', 'rec'], ['rec', 'ml'], ['ml', 'ts'], ['ts', 'ex'], ['ex', 'be', { dash: true }]],
      steps: [
        { cap: 'The SDK in each app exports spans over OTLP to the Collector, not to the backend.', do: [['set', 'app', { state: 'active' }], ['send', 'app', 'rec', 'OTLP :4317']] },
        { cap: 'The otlp receiver listens on 4317 (gRPC) and 4318 (HTTP). Decoded data enters the traces pipeline.', do: [['set', 'rec', { state: 'ok' }]] },
        { cap: 'memory_limiter goes first: when memory is near its limit it refuses data, so the Collector does not crash.', do: [['set', 'ml', { state: 'ok' }], ['send', 'rec', 'ml', 'spans']] },
        { cap: 'tail_sampling holds each trace for decision_wait, then keeps errors, slow traces and 1% of the rest.', do: [['set', 'ts', { state: 'active' }], ['send', 'ml', 'ts', 'spans'], ['note', 'ts', 'decides per trace']] },
        { cap: 'The exporter sends the survivors to the backend. Metrics follow a second pipeline to Prometheus.', do: [['set', 'ts', { state: 'ok' }], ['set', 'ex', { state: 'ok' }], ['send', 'ts', 'ex', 'kept', 'ok'], ['link', 'ex', 'be', { tone: 'ok' }]] },
        { cap: 'Metrics take their own pipeline: the OTLP HTTP exporter posts to Prometheus\'s OTLP endpoint.', do: [['set', 'pr', { state: 'ok' }], ['send', 'rec', 'pr', 'metrics', 'ok']] }
      ],
      predict: { at: 2, q: 'You list memory_limiter after batch in the traces pipeline. What is wrong?', options: ['It runs too late to protect memory; it should be the first processor', 'Nothing: processor order does not matter', 'The pipeline will not start', 'It will drop all spans'], answer: 0, why: 'Processors run in the listed order. The limiter must come first so it can refuse data before other processors buffer it.' } },
    { t: 'quiz', q: 'You define a `tail_sampling` processor in the `processors:` section of a Collector config, but do not name it in any pipeline. What happens?',
      options: ['It is defined but never runs: only components listed in a service pipeline are enabled', 'The Collector refuses to start', 'It runs in every pipeline automatically', 'It runs only on the traces pipeline'], answer: 0,
      why: 'Defining a component only configures it. A component is enabled when a pipeline under service.pipelines references it. `otelcol validate --config=…` catches references to components that are not configured, not definitions nobody uses.',
      whyNot: { 1: 'An unused definition is allowed. (A pipeline that references an undefined component is an error.)', 2: 'Nothing is applied implicitly. Each pipeline lists its own processors.', 3: 'The processor does not know signals. It is used only where you list it.' } },
    { t: 'play', kind: 'controls', h: 'Try it: head versus tail sampling',
      body: '10 million traces a day, some of them errors. **Head** sampling decides when a trace starts, so it keeps the same share of errors as of everything else. **Tail** sampling decides after the whole trace has arrived, so it can keep every error, but all spans of a trace must reach the same Collector.',
      size: [800, 220],
      init: () => ({ broke: false }),
      controls: [
        { id: 'mode', type: 'select', label: 'Sampling', options: OB4_MODES },
        { id: 'ratio', type: 'range', label: 'Keep (baseline)', min: 1, max: 100, step: 1, value: 100, unit: '%' },
        { id: 'err', type: 'range', label: 'Error traces', min: 0.1, max: 5, step: 0.1, value: 1, unit: '%' },
        { id: 'split', type: 'toggle', label: 'Spans of a trace go to different Collectors' }
      ],
      update: s => { if (s.v.mode === OB4_MODES[1] && s.v.split) s.broke = true; },
      view: s => {
        const r = OB4_sample(s.v), tail = s.v.mode === OB4_MODES[1];
        return { nodes: {
          a: { x: 120, y: 90, label: '10 M traces/day', sub: s.v.err + '% errors', w: 190, kind: 'a' },
          m: { x: 400, y: 90, label: s.v.mode, sub: tail ? 'keeps errors + ' + s.v.ratio + '% rest' : 'keeps ' + s.v.ratio + '% of all', w: 210, kind: 'b', state: tail && s.v.split ? 'warn' : undefined },
          k: { x: 680, y: 90, label: (r.kept / 1e6).toFixed(2) + ' M kept', sub: Math.round(r.errKept * 100) + '% of errors kept', w: 190, kind: 'n', state: r.errKept >= 0.99 ? 'ok' : r.errKept >= 0.5 ? 'warn' : 'bad' }
        }, edges: [['a', 'm'], ['m', 'k', { tone: r.errKept >= 0.99 ? 'ok' : 'warn' }]] };
      },
      readout: s => { const r = OB4_sample(s.v); return [['Traces stored per day', OB1_comma(Math.round(r.kept))], ['Error traces kept', Math.round(r.errKept * 100) + '%'], ['Traces buffered at once', r.mem ? OB1_comma(r.mem) + ' (decision_wait 10 s)' : 'none']]; },
      goals: [
        { text: 'Head-sample at 1% and see how few error traces survive', check: s => s.v.mode === OB4_MODES[0] && s.v.ratio <= 1, solve: [{ ratio: 1 }] },
        { text: 'Switch to tail sampling at a 1% baseline: every error trace is kept', check: s => s.v.mode === OB4_MODES[1] && s.v.ratio <= 1 && OB4_sample(s.v).errKept === 1, solve: [{ mode: OB4_MODES[1] }] },
        { text: 'Break it: split a trace\'s spans across two Collectors, then fix it', check: s => s.broke && s.v.mode === OB4_MODES[1] && !s.v.split, solve: [{ split: true }, { split: false }] }
      ],
      hints: ['Move "Keep" to 1% with head sampling selected. Look at "Error traces kept".', 'Tail sampling decides on the whole trace, so errors are kept by rule and only the rest is sampled.', 'Switch the split toggle on and read "Error traces kept", then switch it off again (route by trace id in practice).'],
      done: 'Head sampling is cheap and simple but blind to errors. Tail sampling keeps the interesting traces, at the cost of memory and the rule that one Collector must see the whole trace (route by trace id).' },
    { t: 'read', h: 'Exemplars: from a metric to a trace',
      body: 'A latency histogram tells you p99 is 2 s. An [[exemplar]] attaches one example to a bucket: the `trace_id` of a request that landed in it. In the OpenMetrics format it is written after the sample: `http_request_duration_seconds_bucket{le="2.5"} 71928 # {trace_id="4bf92f3577b34da6a3ce929d0e0e4736"} 1.84 1767225590`.\n\nPrometheus stores exemplars when started with `--enable-feature=exemplar-storage`, and they can be read from `/api/v1/query_exemplars`. Grafana shows them as dots on the graph: click one to open the trace. OTel SDKs can add exemplars to histograms and counters when a sampled span is active.',
      points: ['Exemplars are experimental in Prometheus: they need a feature flag', 'Only OpenMetrics (and protobuf) carry them, not the classic text format', 'The exemplar label set is limited to 128 characters', 'Metric → exemplar → trace → log is the full path'] },
    { t: 'quiz', q: 'Your service handles 50 requests a second and you need to be sure every request that ends in an error is kept as a trace. Which approach does that?',
      options: ['Tail sampling with a rule that keeps traces with an error status', 'Head sampling at 10%', 'Head sampling at 1% with ParentBased', 'Lowering the metrics scrape interval'], answer: 0,
      why: 'Only a decision made after the trace is complete can see that it ended in an error. Head samplers decide at the first span, before the outcome is known.',
      whyNot: { 1: 'Head sampling at 10% keeps about 10% of the error traces, as it keeps 10% of everything.', 2: 'ParentBased only makes children follow the root\'s decision. The root still samples 1% blindly.', 3: 'The scrape interval affects metrics, not which traces are stored.' } },
    { t: 'quiz', kind: 'order', q: 'Order the path of one slow request from the user to a stored, queryable trace.',
      items: ['The SDK in the app records spans and exports them over OTLP', 'The Collector\'s otlp receiver accepts the batch on port 4317 or 4318', 'Processors run in pipeline order: memory_limiter, tail_sampling, batch', 'The exporter sends the kept traces to the trace backend', 'You open the trace from an exemplar dot on a latency graph'],
      why: 'Telemetry flows app → SDK exporter → Collector receiver → processors → exporter → backend. The exemplar is the link back from a metric graph to the stored trace.' },
    { t: 'read', h: 'Common mistake → best practice',
      body: '**Mistake:** running several Collectors behind a plain load balancer and sampling by outcome in each one. The spans of one trace land on different Collectors, so no Collector sees the whole trace and the "keep errors" policy misses most of them.\n\n**Best practice:** put `memory_limiter` first and `batch` last in a pipeline, and when you need tail sampling, route by trace ID (the `loadbalancing` exporter) to a tier of Collectors that sample. Otherwise sample at the head with a ratio and accept that errors are kept at the same rate as everything else.',
      points: ['Tail sampling needs all spans of a trace in one Collector', 'Route by trace ID with the loadbalancing exporter', '`memory_limiter` first, `batch` last', 'Head sampling is cheap but blind to errors'] },
    { t: 'recap', points: ['[[OTLP]] is the wire protocol: gRPC 4317, HTTP 4318 (`/v1/traces`, `/v1/metrics`, `/v1/logs`).', 'A [[Collector]] pipeline is receivers → processors (in order) → exporters, and a component runs only if a pipeline lists it.', 'Head sampling is cheap but blind to outcomes; tail sampling keeps errors and slow traces but needs the whole trace in one Collector.', '[[Exemplar|Exemplars]] put a trace_id on a histogram bucket, linking metrics to traces.'],
      cheat: [['otelcol validate --config=config.yaml', 'check a Collector config'], ['--web.enable-otlp-receiver', 'Prometheus accepts OTLP metrics'], ['--enable-feature=exemplar-storage', 'store exemplars'], ['sampling_percentage: 1', 'probabilistic sampler policy']] }
  ]
};

const OB4 = { title: 'Alerting, SLOs and OpenTelemetry', desc: 'Stage 4. Rules and Alertmanager, SLO burn-rate alerts, and OpenTelemetry from spans to Collector pipelines and sampling.', lessons: [OB4_alerts, OB4_slo, OB4_otel, OB4_collector] };
