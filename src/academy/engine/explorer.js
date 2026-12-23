// The dojo playground for Helm 3, Helm 4, Terraform and CI/CD: a practice terminal over a live picture of one simulator.
// Helm 4 (subject 'helm4') is the Helm world plus what Helm 4 changed: server-side apply for new releases (an existing release keeps its
// apply method), --atomic/--force renamed with a deprecation warning, the kstatus watcher behind --wait, install by digest, domain-only registry login.
// Framework-free: it owns `el`. host: {name, storageKey, onCommand({line, ok, out})}. Returns {setValue, focus, reset, stop}.
import { HelmSim, PipelineSim, SHAS, TerraformSim, esc } from './sims.js';
import { CMDS } from './explorerCmds.js';
import { helmArgs, helmTemplate, HELM_APP_VERSION } from './files.js';
// Helm prints dates in Go's time.ANSIC layout ("Mon Dec 22 09:00:00 2026") and helm list in Go's default time format.
const ANSIC=t=>{const d=new Date(t||Date.now()),p=n=>String(n).padStart(2,'0');return `${'Sun Mon Tue Wed Thu Fri Sat'.split(' ')[d.getUTCDay()]} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:${p(d.getUTCSeconds())} ${d.getUTCFullYear()}`};
const GOTIME=t=>{const d=new Date(t||Date.now());return d.toISOString().replace('T',' ').replace(/\.(\d{3})Z$/,'.$1000 +0000 UTC')};
const cols=(rows,sep='\t')=>{const w=rows[0].map((_,i)=>Math.max(...rows.map(r=>String(r[i]).length)));return rows.map(r=>r.map((c,i)=>i===r.length-1?String(c):String(c).padEnd(w[i])).join(sep).trimEnd()).join('\n')};
import '../product.css';
import { Terminal } from '../../terminal/terminal.js';
export function Explorer(el,subject,host){
  const V4=subject==='helm4',LIST=CMDS[subject];if(V4)subject='helm';
  const helm=subject==='helm',tf=subject==='terraform',ci=subject==='gitops',P=helm?'h':tf?'t':'c',NAME=host.name;
  // The save key keeps the id of the experiment this world first lived in, so saved worlds still load.
  const SAVE_ID={helm:'release',terraform:'first',gitops:'ship'}[subject];
  // The prompt looks like /app's (user@host:~$), with this world's name as the host.
  const PS='user@'+(V4?'helm4':{helm:'helm',terraform:'terraform',gitops:'cicd'}[subject])+':~$ ';
  const FIRST={helm:'helm install pizza ./pizza-chart',terraform:'terraform init',gitops:'git commit -am "Update menu" && git push'}[subject];
  /* Every command presses the simulator's own hidden buttons, so the picture and the terminal always agree. */
  const DIGEST='sha256:4f9a1c27e8b05d3a6c91f2e7b84d0a5c3e19f6b2d78a04c5e9b31f60d2a87c4e'; // the practice registry's pizza-chart 0.1.0
  const attr=c=>esc(c).replace(/"/g,'&quot;');
  const states=ctx=>Object.fromEntries(Object.entries(ctx.nodes).map(([k,n])=>[k,String(n.state)]));
  function print(ctx,text,tone=''){
    if(ctx.cap){ctx.cap.out.push(String(text));if(tone==='bad')ctx.cap.ok=false}
    if(tone==='cmd'){for(const line of String(text).split('\n'))ctx.term.echo(PS,line.replace(/^(\$ |user@\S+:~\$ )/,''));return} // saved sessions keep commands as [text,'cmd']; older ones echoed "$ cmd"
    ctx.term.print(text,tone);
  }
  // Print the simulator's explanation once, after the command output.
  function note(ctx){const m=ctx.sim.snapshot().message.replace(/\s*(Use|Choose) Next step[^.]*\./g,'');if(m&&m!==ctx.lastMsg){ctx.lastMsg=m;print(ctx,'→ '+m,'note')}}
  // Set engine inputs, then press one engine button. False means the model says that action is not possible now.
  function press(ctx,key,settings={}){
    for(const [name,value] of Object.entries(settings)){const input=ctx.engine.querySelector(`[name=${name}]`);if(input.value!==value){input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}))}}
    const b=key&&ctx.engine.querySelector(`[data-${P}=${key}]`);if(!b||b.disabled)return false;b.click();return true;
  }
  // Animation requests for the next render: packets along rows, glowing boxes, a box being worked on, staggered build steps.
  const freshFx=()=>({rows:{},hits:{},work:null,build:false});
  const flow=(ctx,row,ok,d=0)=>{ctx.fx.rows[row]={ok,d}};
  const hit=(ctx,id,ok,d=0)=>{ctx.fx.hits[id]={ok,d}};
  // One visible change: remember the old picture, let fn press buttons and request animations, then draw.
  function change(ctx,fn){ctx.beforeNodes=states(ctx);ctx.glow=true;ctx.fx=freshFx();fn();render(ctx)}
  function finishCmd(ctx){
    if(!ctx.cap||ctx.busy||ctx.rest)return;
    const {line,out,ok}=ctx.cap;ctx.cap=null;
    host.onCommand?.({line,ok,out:out.join('\n')});
  }
  // Steps that take time in real life. The terminal waits until the last one; [ms, fn] pairs run one after another.
  function seq(ctx,steps){
    ctx.busy=true;ctx.term.setBusy(true);let i=0;
    const next=()=>{
      if(i===steps.length||!ctx.busy){const done=ctx.busy;ctx.busy=false;ctx.term.setBusy(false);const rest=ctx.rest;ctx.rest=null;if(rest)runParts(ctx,rest);else if(done)finishCmd(ctx);return}
      const [ms,fn]=steps[i++];ctx.timer=setTimeout(()=>{if(!ctx.busy)return;try{fn()}finally{next()}},ms);
    };
    next();
  }
  // A background timer that does not block the terminal (a health check passing while you keep typing).
  function stopTimers(ctx){clearTimeout(ctx.timer);clearTimeout(ctx.bg);ctx.busy=false;ctx.rest=null;ctx.cap=null;ctx.term.setBusy(false)}
  function runCommand(ctx,line){
    line=line.trim();if(!line)return;
    if(ctx.busy){print(ctx,'⏳ Still working on the last command. Watch the picture, then try again.','note');return}
    ctx.touched=true; // the terminal has echoed the line and kept it in its history
    if(line==='clear'){ctx.term.clear();persist(ctx);return} // clearing also clears the saved history
    const man=/^(?:man|tldr)(?:\s+(.+))?$/.exec(line)||/^(.+?)\s+(?:--help|-h)$/.exec(line);if(man){manPage(ctx,(man[1]||'').trim().replace(/\s+/g,' '));return} // the "Meet the commands" entry, as a manual page
    ctx.cap={line,out:[],ok:true};
    runParts(ctx,line.split('&&').map(x=>x.trim().replace(/\s+/g,' ')).filter(Boolean));
  }
  // man NAME (or NAME --help): the course's command dictionary (src/academy/commands), loaded on first use.
  const MAN=()=>Promise.all([import('../commands/kube.js'),import('../commands/helm.js'),import('../commands/terraform.js'),import('../commands/gitops.js'),import('../../linux/commands.js')])
    .then(([k,h,t,g,lx])=>({dict:{...lx.CMDS,...k.TOOLS,...k.KUBE,...(helm?{...h.HELM,...(V4&&h.HELM4)}:{}),...(tf?t.TF:{}),...(ci?{...g.GITOPS}:{})},manText:lx.manText}));
  function manPage(ctx,name){
    MAN().then(({dict,manText})=>{
      if(!name){ctx.term.print('What manual page do you want? For example: man '+FIRST.split(' ').slice(0,2).join(' '),'err');return}
      const text=manText(name,dict);
      if(!text){ctx.term.print('No manual entry for '+name,'err');const near=Object.keys(dict).filter(k=>k.startsWith(name.split(' ')[0]+' '));ctx.term.print(near.length?'Try: man '+near.join(' · man '):'help lists the commands this terminal runs.','tip');return}
      for(const l of text.trimEnd().split('\n'))ctx.term.print(l,/^[A-Z][A-Z0-9 -]*$/.test(l)?'ok':/^ {4}\$ /.test(l)?'cmd':'');
      persist(ctx);
    });
  }
  function runParts(ctx,parts){
    ctx.beforeNodes=states(ctx);ctx.glow=true;ctx.fx=freshFx();ctx.running=true;
    try{
      while(parts.length){
        const part=parts.shift(),r=EXEC[subject](ctx,part,ctx.sim.snapshot());
        if(r===false)break;
        if(ctx.busy){if(parts.length)ctx.rest=parts;break}
        note(ctx);
      }
    }finally{ctx.running=false;render(ctx);finishCmd(ctx)}
  }
  function common(ctx,cmd,say){
    if(cmd==='help'){say('Commands this experiment understands. Click a box in the picture to see the ones for it.\n'+[...new Set(LIST.map(c=>c[1]))].map(c=>'  '+c).join('\n')+'\n  help · clear · ↑ for history · man <command> for its manual\nedit <file> stands in for opening the file in your editor. simulate … and break … stand in for events you do not control.','note');return true}
    return false;
  }
  function unknown(cmd,fail){return fail(/^(docker|curl|edit|helm|kubectl|terraform|git|gh|argocd|simulate|break)\b/.test(cmd)?'This practice terminal models only a few commands here. Type help to see them, or man <command> to read about one.':`command not found: ${cmd.split(' ')[0]}. Type help.`)}
  const EXEC={
    helm(ctx,cmd,s){
      const say=(t,tone)=>print(ctx,t,tone),fail=t=>{say(t,'bad');return false};
      if(common(ctx,cmd,say,fail))return;
      const installed=s.history.length>0,last=s.history.at(-1);
      // Like real Helm without --reuse-values: anything you do not pass falls back to the chart defaults. helmArgs follows Helm's value merge order.
      // Only a preview renders under the name you typed; an install or upgrade here always manages the release "pizza".
      function args(dry){
        const a=helmArgs(cmd);if(a.error)return fail(a.error)&&null;
        if(!dry)a.settings.relname='pizza';
        return a.settings;
      }
      // helm --wait, paced: Kubernetes accepts the objects, starts Pods, then Helm checks readiness.
      // Helm 4: watch = the kstatus watcher's view of each resource; rof = --rollback-on-failure (undo a failed upgrade, remove a failed install).
      function wait({watch=false,rof=false}={}){
        const k=(res,st)=>{if(watch)print(ctx,`watcher (kstatus): ${res.padEnd(31)}${st}`,'note')};
        seq(ctx,[
          [700,()=>{change(ctx,()=>{press(ctx,'step');flow(ctx,'render',true);hit(ctx,'deployment',true,.9);hit(ctx,'service',true,.9)});note(ctx);k('Service/helm-practice/pizza','Current');k('Deployment/helm-practice/pizza','InProgress')}],
          [1200,()=>{let bad;change(ctx,()=>{press(ctx,'step');bad=ctx.sim.snapshot().desired?.tag==='does-not-exist';flow(ctx,'k8s',!bad);hit(ctx,'pods',!bad,bad?.7:.9)});note(ctx);if(bad)k('Deployment/helm-practice/pizza','InProgress (no Pod ready: ImagePullBackOff)')}],
          [1400,()=>{let r;change(ctx,()=>{press(ctx,'step');r=ctx.sim.snapshot().history.at(-1);hit(ctx,'release',r.status==='deployed')});
            k('Deployment/helm-practice/pizza',r.status==='failed'?'InProgress, timed out':'Current');
            if(r.status==='failed'&&rof){
              const h=ctx.sim.snapshot().history,good=r.op!=='install'&&h.filter(x=>x!==r&&(x.status==='deployed'||x.status==='superseded')).at(-1);
              print(ctx,`Error: ${r.op==='install'?'INSTALLATION':'UPGRADE'} FAILED: release pizza failed, and has been ${good?'rolled back':'uninstalled'} due to rollback-on-failure being set: context deadline exceeded`,'bad');
              ctx.rest=[good?`helm rollback pizza ${good.rev}`:'helm uninstall pizza -n helm-practice',...(ctx.rest||[])]; // runs right after this step, as part of the same command
            }
            else if(r.status==='failed')print(ctx,`Error: ${r.op==='install'?'INSTALLATION':'UPGRADE'} FAILED: context deadline exceeded (resource Deployment/helm-practice/pizza not ready)`,'bad');
            else if(r.op==='rollback')print(ctx,'Rollback was a success! Happy Helming!','ok');
            else print(ctx,`NAME: pizza\nLAST DEPLOYED: ${ANSIC(r.at)}\nNAMESPACE: helm-practice\nSTATUS: deployed\nREVISION: ${r.rev}\nTEST SUITE: None\nNOTES:\n${r.replicas} cop${r.replicas===1?'y':'ies'} of nginx:${r.tag} ready.`,'ok');
            note(ctx)}]
        ]);
      }
      if(V4){ // what Helm 4 changed at the command line
        if(/ --atomic\b/.test(cmd)){say('Flag --atomic has been deprecated, use --rollback-on-failure instead','warn');cmd=cmd.replace(/ --atomic\b/,' --rollback-on-failure')}
        if(/ --force(?![-\w])/.test(cmd)){say('Flag --force has been deprecated, use --force-replace instead','warn');cmd=cmd.replace(/ --force(?![-\w])/,' --force-replace')}
        if(/^helm version\b/.test(cmd))return say(/--short\b/.test(cmd)?'v4.0.0+g4d1ab4e':'version.BuildInfo{Version:"v4.0.0", GitCommit:"4d1ab4ef5b6b1e3d53dd6d8c4c9d0c2f8e3a9b71", GitTreeState:"clean", GoVersion:"go1.25.4"}'); // the GitCommit here is a stand-in
        if(/^helm registry login\b/.test(cmd)){
          const reg=cmd.split(' ')[3]||'';
          if(!reg)return fail('Error: helm registry login needs the registry: helm registry login registry.example.com');
          if(/[:/]/.test(reg))return fail(`Error: Helm 4 logs in with the registry's domain name only, not a URL (got ${reg}). Try: helm registry login registry.example.com`);
          return say('Login Succeeded');
        }
        const oci=cmd.match(/^helm install pizza oci:\/\/registry\.example\.com\/charts\/pizza-chart(?:@(sha256:\w+))?/);
        if(oci){
          if(installed)return fail('Error: INSTALLATION FAILED: cannot re-use a name that is still in use');
          if(oci[1]&&oci[1]!==DIGEST)return fail(`Error: INSTALLATION FAILED: chart digest mismatch: you pinned ${oci[1].slice(0,19)}…, the registry has ${DIGEST.slice(0,19)}…. Nothing was installed.`);
          say(oci[1]?`Pulled: registry.example.com/charts/pizza-chart@${DIGEST.slice(0,19)}… (digest matches)`:'Pulled: registry.example.com/charts/pizza-chart:0.1.0','note');
          cmd=cmd.replace(oci[0],'helm install pizza ./pizza-chart');
        }
      }
      // Helm 4's apply method: server-side for a new release; an upgrade or rollback follows the release's method unless --server-side says otherwise.
      function applyNote(op){
        if(!V4)return '';
        const flag=cmd.match(/--server-side(?:=(true|false))?(?=\s|$)/)||[],chosen=flag[0]?(flag[1]==='false'?'client-side':'server-side'):null;
        const method=chosen||(op==='install'?'server-side':ctx.apply||'server-side');ctx.apply=method;
        return ` Applying it with ${method} apply (${chosen?'you chose it with --server-side':op==='install'?'the Helm 4 default for a new release':'the method this release already uses'}).`;
      }
      if(/^helm template\b/.test(cmd)||/^helm install\b/.test(cmd)&&helmArgs(cmd).dry){
        const set=args(true);if(!set)return false;press(ctx,'preview',set);flow(ctx,'render',true);hit(ctx,'yaml',true,.9);
        const pv=ctx.sim.snapshot().preview,v={name:(/name: (\S+)/.exec(pv)||[])[1],replicas:(/replicas: (\d+)/.exec(pv)||[])[1],tag:(/image: "nginx:([^"]+)"/.exec(pv)||[])[1]},out=helmTemplate(v);
        if(/^helm template\b/.test(cmd))return say(out);
        return say(`NAME: ${v.name}\nLAST DEPLOYED: ${ANSIC()}\nNAMESPACE: helm-practice\nSTATUS: pending-install\nREVISION: 1\nTEST SUITE: None\nHOOKS:\nMANIFEST:\n${out}`); // install --dry-run: the release it would make, and its manifests
      }
      if(/^helm (install|upgrade)\b/.test(cmd)){
        const op=/^helm upgrade --install\b/.test(cmd)?(installed?'upgrade':'install'):cmd.split(' ')[1];
        if(op==='install'&&installed)return fail('Error: INSTALLATION FAILED: cannot re-use a name that is still in use');
        if(op==='upgrade'&&!installed)return fail('Error: UPGRADE FAILED: "pizza" has no deployed releases');
        const set=args();if(!set)return false;
        if(!press(ctx,op,set))return fail('Helm is still busy with the last operation.');
        if(V4&&/ --force-replace\b/.test(cmd))say('helm: --force-replace forces resource updates by replacement: changed objects are replaced instead of patched.','note');
        hit(ctx,'release',true);hit(ctx,'yaml',true);say(`helm: rendered the chart and recorded revision ${ctx.sim.snapshot().history.at(-1).rev} (pending-${op}).${applyNote(op)} Waiting for Kubernetes…`,'note');note(ctx);
        wait({watch:V4&&/ --wait(=watcher)?(?=\s|$)/.test(cmd),rof:V4&&/ --rollback-on-failure\b/.test(cmd)});return;
      }
      if(/^helm rollback\b/.test(cmd)){
        if(!installed)return fail('Error: release: not found');
        const ok=s.history.filter(r=>r.status==='deployed'||r.status==='superseded'),n=+(cmd.match(/^helm rollback pizza (\d+)/)||[])[1]||ok.filter(r=>r!==last).at(-1)?.rev;
        const r=s.history.find(x=>x.rev===n);
        if(!r)return fail(`Error: release has no ${n||'earlier'} version`);
        if(!ok.includes(r))return fail(`Revision ${n} ${r.status==='failed'?'failed':'is not finished'}. Pick one that worked: helm history pizza`);
        const next=s.history.length+1;press(ctx,'rollback',{revision:String(n)});hit(ctx,'release',true);say(`helm: rolling back. Revision ${next} reuses revision ${n}’s settings.${applyNote('rollback')} Waiting for Kubernetes…`,'note');note(ctx);wait();return;
      }
      if(/^helm history\b/.test(cmd)){
        if(!installed)return fail('Error: release: not found');
        return say(cols([['REVISION','UPDATED','STATUS','CHART','APP VERSION','DESCRIPTION'],...s.history.map(r=>[String(r.rev),ANSIC(r.at),r.status,'pizza-chart-0.1.0',HELM_APP_VERSION,({install:r.status==='failed'?'Release "pizza" failed: context deadline exceeded':'Install complete',upgrade:r.status==='failed'?'Upgrade "pizza" failed: context deadline exceeded':'Upgrade complete',rollback:'Rollback to '+(r.from||r.rev-1)}[r.op]||r.op)])]));
      }
      if(/^helm (list|ls)\b/.test(cmd))return say(cols([['NAME','NAMESPACE','REVISION','UPDATED','STATUS','CHART','APP VERSION'],...(installed?[['pizza','helm-practice',String(last.rev),GOTIME(last.at),last.status,'pizza-chart-0.1.0',HELM_APP_VERSION]]:[])]));
      if(/^helm uninstall\b/.test(cmd)){if(!installed)return fail('Error: uninstall: Release not loaded: pizza: release: not found');press(ctx,'uninstall');hit(ctx,'release',false);ctx.apply=null;return say('release "pizza" uninstalled')}
      if(/^kubectl get (pods?|po)\b/.test(cmd)){
        const bad=s.desired?.tag==='does-not-exist'&&s.phase!==1&&s.phase!==2;
        const rows=[...Array.from({length:s.ready},(_,i)=>[`pizza-7d9f5-${'abcdefgh'[i]}x2k`,'1/1','Running']),...(bad?[['pizza-5c4b8-zq7m','0/1','ImagePullBackOff']]:[])];
        return rows.length?say('NAME                READY  STATUS\n'+rows.map(r=>r[0].padEnd(20)+r[1].padEnd(7)+r[2]).join('\n')):say('No resources found in helm-practice namespace.');
      }
      if(/^kubectl get (deploy|deployment|deployments)\b/.test(cmd))return s.desired?say(`NAME   READY  UP-TO-DATE  AVAILABLE\npizza  ${s.ready}/${s.desired.replicas}    ${s.desired.tag==='does-not-exist'?0:s.ready}           ${s.ready}`):fail('Error from server (NotFound): deployments.apps "pizza" not found');
      return unknown(cmd,fail);
    },
    terraform(ctx,cmd,s){
      const say=(t,tone)=>print(ctx,t,tone),fail=t=>{say(t,'bad');return false};
      if(common(ctx,cmd,say,fail))return;
      const BOX={'bucket.menu':'bucket','server.web':'server','dns.pizza':'dns'};
      // -var values; anything not passed falls back to the defaults in variables.tf.
      function vars(){
        const v={size:'small',region:'eu-west'};for(const m of cmd.matchAll(/-var[ =]['"]?(size|region)=([\w-]+)/g))v[m[1]]=m[2];
        if(!['small','large'].includes(v.size))return fail('│ Error: Invalid value for variable\n│ The size must be "small" or "large".')&&null;
        if(!['eu-west','us-east'].includes(v.region))return fail('│ Error: this practice cloud has two regions: eu-west and us-east.')&&null;
        return v;
      }
      function showPlan(tail){
        const a=ctx.sim.snapshot();
        if(/^Error/.test(a.message)){flow(ctx,'plan',false);hit(ctx,'plan',false,.7);hit(ctx,'provider',false,1);fail('╷\n│ Error: Inconsistent dependency lock file\n│ \n│ The following dependency selections recorded in the lock file are inconsistent with the current configuration:\n│   - provider registry.terraform.io/pretend/cloud: required by this configuration but no version is selected\n│ \n│ To make the initial dependency selections that will initialize the dependency lock file, run:\n│   terraform init\n╵');return false}
        flow(ctx,'plan',true);hit(ctx,'plan',true,.9);
        if(!a.plan.length){say('No changes. Your infrastructure matches the configuration.\n\nTerraform has compared your real infrastructure against your configuration and found no differences, so no changes are needed.','ok');return true}
        a.planText.forEach(l=>say(l,/^\s*(\+|-\/\+)\s/.test(l)?'ok':/^\s*~\s/.test(l)?'warn':/^\s*-\s/.test(l)?'bad':undefined));
        if(tail==='out')say('\n─────────────────────────────────────────────────────────────────────────────\n\nSaved the plan to: tfplan\n\nTo perform exactly these actions, run the following command to apply:\n    terraform apply "tfplan"');
        else if(tail==='note')say('\n─────────────────────────────────────────────────────────────────────────────\n\nNote: You didn\'t use the -out option to save this plan, so Terraform can\'t guarantee to take exactly these actions if you run "terraform apply" now.');
        return true;
      }
      // Apply the saved plan one resource at a time, the way Terraform reports it.
      function apply(destroying){
        const a=ctx.sim.snapshot();
        if(!a.plan||!a.plan.length){press(ctx,'apply');const m=ctx.sim.snapshot().message;return /^Error/.test(m)?fail('│ '+m):say('No changes to apply.','ok')}
        const ops=[...a.plan.filter(x=>x.op!=='delete'),...a.plan.filter(x=>x.op==='delete').reverse()];
        // Terraform's own progress lines; a replacement is destroy-then-create (the default without create_before_destroy)
        const id=x=>{const o=(s.real||{})[x.a]||{};return o.ip||o.name||x.a.split('.')[1]},A=x=>'pretend_'+x.a;
        const steps=ops.flatMap(x=>x.op==='replace'?[[x,'delete'],[x,'create']]:[[x,x.op]]);
        const doing={create:x=>`${A(x)}: Creating...`,update:x=>`${A(x)}: Modifying... [id=${id(x)}]`,delete:x=>`${A(x)}: Destroying... [id=${id(x)}]`},done={create:x=>`${A(x)}: Creation complete after 1s`,update:x=>`${A(x)}: Modifications complete after 1s [id=${id(x)}]`,delete:x=>`${A(x)}: Destruction complete after 0s`};
        const c={add:ops.filter(x=>x.op==='create'||x.op==='replace').length,change:ops.filter(x=>x.op==='update').length,destroy:ops.filter(x=>x.op==='delete'||x.op==='replace').length};
        seq(ctx,[...steps.map(([x,op])=>[650,()=>{change(ctx,()=>{ctx.fx.work=BOX[x.a]});print(ctx,doing[op](x));print(ctx,done[op](x),'ok')}]),
          [700,()=>{change(ctx,()=>{press(ctx,'apply');ops.forEach((x,i)=>hit(ctx,BOX[x.a],x.op!=='delete',i*.3));hit(ctx,'state',true,ops.length*.3)});print(ctx,destroying?`\nDestroy complete! Resources: ${c.destroy} destroyed.`:`\nApply complete! Resources: ${c.add} added, ${c.change} changed, ${c.destroy} destroyed.`,'ok');note(ctx)}]]);
      }
      if(cmd==='terraform init'){
        if(s.init)return say('Initializing the backend...\nInitializing provider plugins...\n- Reusing previous version of pretend/cloud from the dependency lock file\n- Using previously-installed pretend/cloud v1.4.0\n\nTerraform has been successfully initialized!','ok');
        say('Initializing the backend...\nInitializing provider plugins...\n- Finding pretend/cloud versions matching "~> 1.4"...');
        seq(ctx,[[600,()=>print(ctx,'- Installing pretend/cloud v1.4.0...')],[700,()=>{change(ctx,()=>{press(ctx,'init');hit(ctx,'provider',true)});print(ctx,'- Installed pretend/cloud v1.4.0 (self-signed, key ID 7A3C91E2B04D5F68)\nPartner and community providers are signed by their developers.\nIf you\'d like to know more about provider signing, you can read about it here:\nhttps://developer.hashicorp.com/terraform/cli/plugins/signing\nTerraform has created a lock file .terraform.lock.hcl to record the provider\nselections it made above. Include this file in your version control repository\nso that Terraform can guarantee to make the same selections by default when\nyou run "terraform init" in the future.\n\nTerraform has been successfully initialized!\n\nYou may now begin working with Terraform. Try running "terraform plan" to see\nany changes that are required for your infrastructure. All Terraform commands\nshould now work.','ok');note(ctx)}]]);
        return;
      }
      if(/^terraform plan\b/.test(cmd)){
        const tail=/-out[= ]/.test(cmd)?'out':'note';
        if(/-destroy\b/.test(cmd)){press(ctx,'destroy');return showPlan(tail)||false}
        const v=vars();if(!v)return false;press(ctx,'plan',v);return showPlan(tail)||false;
      }
      if(/^terraform apply\b/.test(cmd)){
        if(!/\btfplan\b/.test(cmd)){
          const v=vars();if(!v)return false;press(ctx,'plan',v);if(!showPlan())return false;
          if(!ctx.sim.snapshot().plan.length)return;
          say('\nDo you want to perform these actions?\n  Terraform will perform the actions described above.\n  Only \'yes\' will be accepted to approve.\n\n  Enter a value: yes   (typed for you in this practice)','note');
        }
        return apply();
      }
      if(cmd==='terraform destroy'){
        press(ctx,'destroy');if(!showPlan())return false;
        if(!ctx.sim.snapshot().plan.length)return;
        say('\nDo you really want to destroy all resources?\n  Terraform will destroy all your managed infrastructure, as shown above.\n  There is no undo. Only \'yes\' will be accepted to confirm.\n\n  Enter a value: yes   (typed for you in this practice)','note');return apply(true);
      }
      if(cmd==='edit main.tf'){const dns=s.settings.dns==='yes'?'no':'yes';press(ctx,null,{dns});hit(ctx,'code',true);return say(dns==='no'?'✎ saved main.tf:\n- resource "pretend_dns" "pizza" {\n-   name   = "pizza.example.com"\n-   target = pretend_server.web.ip\n- }':'✎ saved main.tf:\n+ resource "pretend_dns" "pizza" {\n+   name   = "pizza.example.com"\n+   target = pretend_server.web.ip\n+ }','ok')}
      if(cmd==='simulate console-edit'){if(!s.real['server.web'])return fail('There is no real server yet for a teammate to change. Apply first.');say('# simulated: a teammate resizes pretend_server.web in the cloud website','note');hit(ctx,'server',false);return press(ctx,'console')}
      const NOSTATE='No state file was found!\n\nState management commands require a state file. Run this command\nin a directory where Terraform has been run or use the -state flag\nto point the command to a specific state location.';
      if(cmd==='terraform state list'){const k=Object.keys(s.state);return k.length?say(k.map(a=>'pretend_'+a).join('\n')):(s.serial?say(''):fail(NOSTATE))} // after a destroy the state file exists but is empty
      const show=cmd.match(/^terraform state show (\S+)/);
      if(show){if(!s.serial)return fail(NOSTATE);const key=show[1].replace(/^pretend_/,''),o=/^pretend_/.test(show[1])&&s.state[key];if(!o)return fail('No instance found for the given address!\n\nThis command requires that the address references one specific instance.\nTo view the available instances, use "terraform state list". Please modify\nthe address to reference a specific instance.');
        const ks=Object.keys(o).sort(),w=Math.max(...ks.map(k=>k.length));return say(`# ${show[1]}:\nresource "pretend_${key.split('.')[0]}" "${key.split('.')[1]}" {\n`+ks.map(k=>`    ${k.padEnd(w)} = "${o[k]}"`).join('\n')+'\n}')}
      return unknown(cmd,fail);
    },
    gitops(ctx,cmd,s){
      const say=(t,tone)=>print(ctx,t,tone),fail=t=>{say(t,'bad');return false};
      if(common(ctx,cmd,say,fail))return;
      const JOBS=['test','build','scan','push','promote'];
      // The header argocd app get/sync print (Argo CD 2.9+ layout)
      const argoApp=(st,sync)=>`Name:               argocd/pizza\nProject:            default\nServer:             https://kubernetes.default.svc\nNamespace:          pizza\nURL:                https://argocd.example.com/applications/pizza\nSource:\n- Repo:             https://github.com/you/pizza.git\n  Target:           main\n  Path:             deploy\nSyncWindow:         Sync Allowed\nSync Policy:        Manual\nSync Status:        ${sync} from main${st.tag?' ('+st.tag+')':''}\nHealth Status:      ${st.live?'Healthy':'Missing'}`;
      // The pipeline starts by itself after a push. Its jobs light up one after another.
      function pipeline(sha){
        seq(ctx,[[900,()=>{change(ctx,()=>{press(ctx,'ci');const jobs=ctx.sim.snapshot().run.jobs;flow(ctx,'ci',true);if(!Object.values(jobs).includes('failed')){flow(ctx,'artifact',true,1.9);hit(ctx,'registry',true,1.9);hit(ctx,'config',true,2.8)}});print(ctx,`GitHub Actions · run for ${sha}`,'note')}],
          ...JOBS.map(j=>[450,()=>{const st=ctx.sim.snapshot().run.jobs[j];print(ctx,`${{passed:'✓',failed:'✗',skipped:'–'}[st]} ${j.padEnd(8)}${st==='failed'?(j==='test'?'FAIL: test_menu_lists_every_pizza':'2 HIGH vulnerabilities with fixes available'):st==='skipped'?'skipped':st==='passed'&&j==='push'?'ghcr.io/you/pizza:'+sha:st==='passed'&&j==='promote'?'deploy/kustomization.yaml → newTag: '+sha:''}`,st==='passed'?'ok':st==='failed'?'bad':'note')}]),
          [300,()=>note(ctx)]]);
      }
      if(cmd==='edit app.py'||cmd==='edit app/app.py'){const tests=s.settings.tests==='pass'?'fail':'pass';press(ctx,null,{tests});hit(ctx,'commit',tests==='pass');return say(tests==='fail'?'✎ saved app/app.py:\n-    return {"menu": MENU, "version": VERSION}\n+    return {"menu": MENU[:1], "version": VERSION}   # oops: drops two pizzas. A test will catch it.':'✎ saved app/app.py: the menu bug is fixed\n+    return {"menu": MENU, "version": VERSION}','ok')}
      if(cmd==='edit Dockerfile'||cmd==='edit app/Dockerfile'){const base=s.settings.base==='clean'?'vulnerable':'clean';press(ctx,null,{base});hit(ctx,'commit',base==='clean');return say(base==='vulnerable'?'✎ saved app/Dockerfile:\n- FROM python:3.13-slim\n+ FROM python:3.13.0-slim   # an old patch release with a fixable HIGH vulnerability':'✎ saved app/Dockerfile:\n+ FROM python:3.13-slim   # back on the current base image','ok')}
      if(/^git commit\b/.test(cmd)){ctx.staged=true;ctx.msg=(cmd.match(/-a?m ?["']([^"']+)/)||[])[1]||'Update';return say(`[main ${SHAS[s.n%SHAS.length]}] ${ctx.msg}\n 1 file changed, 1 insertion(+), 1 deletion(-)`)}
      if(/^git revert\b/.test(cmd)){
        if(s.config.length<2)return fail('Nothing to roll back to yet. Ship two versions first, so the previous image exists.');
        const gone=s.config.at(-1);press(ctx,'revert');ctx.reverted=true;hit(ctx,'config',true);return say(`[main 3e8d0c4] Revert "deploy: pizza ${gone}"\n 1 file changed, 1 insertion(+), 1 deletion(-)\n# deploy/kustomization.yaml: newTag back to ${ctx.sim.snapshot().tag}`);
      }
      if(/^git push\b/.test(cmd)){
        if(ctx.reverted){ctx.reverted=false;return say('To github.com:you/pizza.git\n   main -> main\n# CI ignores commits that only change deploy/, so nothing is rebuilt. Argo CD will pick up the old tag.','note')}
        if(!ctx.staged)return say('Everything up-to-date');
        const prev=s.commit?.sha||'9f0e1d2';ctx.staged=false;press(ctx,'commit');hit(ctx,'commit',true);const sha=ctx.sim.snapshot().commit.sha;
        say(`To github.com:you/pizza.git\n   ${prev}..${sha}  main -> main`);note(ctx);pipeline(sha);return;
      }
      if(/^gh run (list|view)\b/.test(cmd)){
        if(!s.run)return say('No runs yet. Push a commit to start one.','note');
        // gh's terminal layout: ✓ success, X failure, * in progress; - for a skipped job
        const failed=Object.values(s.run.jobs).includes('failed'),mark=!s.run.done?'*':failed?'X':'✓',id=String(12840031200+s.n),title=ctx.msg||'Update menu';
        if(/^gh run view\b/.test(cmd))return say(`\n${mark} main CI · ${id}\nTriggered via push less than a minute ago\n\nJOBS\n`+JOBS.map((j,i)=>{const v=s.run.jobs[j];return `${{passed:'✓',failed:'X',skipped:'-',waiting:'*'}[v]||'*'} ${j} in ${v==='skipped'?0:8+i*3}s (ID ${+id*10+i})`}).join('\n')+`\n\n${failed?'X Run CI ('+id+') completed with \'failure\'':'✓ Run CI ('+id+') completed with \'success\''}\nView this run on GitHub: https://github.com/you/pizza/actions/runs/${id}`,failed?'bad':'');
        return say(cols([['STATUS','TITLE','WORKFLOW','BRANCH','EVENT','ID','ELAPSED','AGE'],[mark,title,'CI','main','push',id,s.run.done?'34s':'5s','less than a minute ago']],'  '),failed?'bad':'');
      }
      if(/^argocd app sync\b/.test(cmd)){
        const before=JSON.stringify(s.live);press(ctx,'sync');const a=ctx.sim.snapshot(),moved=before!==JSON.stringify(a.live);
        hit(ctx,'argo',!!a.tag);if(moved){flow(ctx,'cluster',true,.3);hit(ctx,'pods',true,1.2)}
        if(!a.tag)return say(argoApp(a,'Unknown')+'\n# deploy/ has no image tag yet: ship a commit first.','note');
        return say(argoApp(a,'Synced')+`\n\nOperation:          Sync\nSync Revision:      ${a.tag}\nPhase:              Succeeded\nDuration:           1s\nMessage:            successfully synced (all tasks run)\n\n`+cols([['GROUP','KIND','NAMESPACE','NAME','STATUS','HEALTH','HOOK','MESSAGE'],['','Service','pizza','pizza','Synced','Healthy','','service/pizza unchanged'],['apps','Deployment','pizza','pizza','Synced','Healthy','',`deployment.apps/pizza ${moved?'configured':'unchanged'}`]],'  '),moved?'ok':'note');
      }
      if(/^argocd app get\b/.test(cmd)){const sync=!s.tag?'Unknown':s.live&&s.live.tag===s.tag&&!s.drift?'Synced':'OutOfSync',dep=sync==='Synced'?'Synced':'OutOfSync',h=s.live?'Healthy':'Missing';
        return say(argoApp(s,sync)+'\n\n'+cols([['GROUP','KIND','NAMESPACE','NAME','STATUS','HEALTH','HOOK','MESSAGE'],['','Service','pizza','pizza',s.live?'Synced':'OutOfSync',h,'',''],['apps','Deployment','pizza','pizza',dep,h,'','']],'  ')+(s.drift?`\n# argocd app diff pizza would show it: replicas 2 in git, ${s.live.replicas} in the cluster`:''),sync==='Synced'?'ok':sync==='OutOfSync'?'warn':'')}
      if(/^kubectl (-n pizza )?get (pods?|po)\b/.test(cmd))return s.live?say('NAME                 READY  STATUS   IMAGE\n'+Array.from({length:s.live.replicas},(_,i)=>`pizza-${s.live.tag.slice(0,5)}-${'abcdefgh'[i]}k2`.padEnd(21)+'1/1    Running  ghcr.io/you/pizza:'+s.live.tag).join('\n')):say('No resources found in pizza namespace.');
      const scale=cmd.match(/^kubectl (?:-n pizza )?scale (?:deploy|deployment)\/pizza --replicas=(\d+)/);
      if(scale){
        if(!s.live)return fail('Error from server (NotFound): deployments.apps "pizza" not found');
        if(scale[1]!=='5')return fail('This practice cluster models one hand-made change: --replicas=5.');
        press(ctx,'edit');hit(ctx,'pods',false);hit(ctx,'argo',false,.4);return say('deployment.apps/pizza scaled');
      }
      return unknown(cmd,fail);
    }
  };
  /* ---- saved state: one key per subject. Storage can refuse; then nothing is saved. ---- */
  const SAVE_V=1,key=host.storageKey+'.'+SAVE_ID;
  const load=()=>{try{const d=JSON.parse(localStorage.getItem(key)||'null');return d&&d.v===SAVE_V?d:null}catch{return null}};
  function forget(ctx){clearTimeout(ctx.saveT);ctx.skipSave=true;try{localStorage.removeItem(key)}catch{/* ignore */}}
  function persist(ctx){clearTimeout(ctx.saveT);if(ctx.skipSave){ctx.skipSave=false;return}if(!ctx.touched)return; // only a world someone actually used is saved
    ctx.saveT=setTimeout(()=>{if(ctx.busy)return persist(ctx);saveNow(ctx)},400)}
  function saveNow(ctx){
    clearTimeout(ctx.saveT);ctx.saveT=0;
    const log=ctx.term.lines.slice(-200).map(l=>l.cmd?[l.text,'cmd']:[l.text,l.cls||'']);
    try{localStorage.setItem(key,JSON.stringify({v:SAVE_V,at:Date.now(),sim:ctx.sim.save(),selected:ctx.selected,history:ctx.term.hist.slice(-100),log,staged:ctx.staged,reverted:ctx.reverted,lastMsg:ctx.lastMsg,lastCmd:ctx.lastCmd,apply:ctx.apply}))}catch{/* full or blocked: keep working unsaved */}
  }
  function restore(ctx){
    const d=load();if(!d)return false;
    try{ctx.sim.load(d.sim)}catch{forget(ctx);return false}
    ctx.term.load({hist:d.history||[]});
    Object.assign(ctx,{touched:true,selected:d.selected,staged:d.staged,reverted:d.reverted,lastMsg:d.lastMsg,lastCmd:d.lastCmd||'',apply:d.apply||null});
    for(const [text,tone] of d.log||[])print(ctx,text,tone);
    print(ctx,`— restored your session from ${new Date(d.at).toLocaleString([],{dateStyle:'medium',timeStyle:'short'})} · ↺ Reset clears it —`,'note');
    return true;
  }
  el.innerHTML=`<div class="explorer ex-dojo"><div class="ex-pages"><section class="ex-page">`+
    `<div class="lab-term" id="termpane" role="region" aria-label="${NAME} terminal"></div>`+
    `<section class="ex-stage" id="vizpane" aria-label="Live picture"><div class="ex-stage-head"><div><h2>Watch here</h2><p>Click any box to act on it.</p></div><ul class="ex-legend" aria-label="Colour key"><li class="good">working</li><li class="wait">in progress</li><li class="bad">problem</li><li class="absent">not there yet</li></ul></div><div class="ex-map-layout"><div class="ex-diagram"></div><div class="ex-inspector" aria-live="polite"></div></div></section>`+
    `</section></div><div class="ex-engine" hidden></div></div>`;
  const page=el.querySelector('.ex-page');
  const ctx={page,engine:el.querySelector('.ex-engine'),beforeNodes:null,selected:helm?'chart':tf?'code':'commit',nodes:{},sim:null,timer:0,bg:0,busy:false,rest:null,cap:null,glow:false,fx:freshFx(),lastMsg:'',staged:false,reverted:false};
  // the site's terminal, bridged to this lab: every line goes to runCommand; your history, then this lab's commands, feed the grey suggestion
  ctx.term=new Terminal({shell:{prompt:()=>PS,run:line=>runCommand(ctx,line)},label:`${NAME} command`,suggestions:()=>LIST.map(c=>c[1])});
  ctx.term.mount(page.querySelector('.lab-term'));
  function resetCtx(){stopTimers(ctx);forget(ctx);ctx.glow=false;ctx.fx=freshFx();ctx.staged=ctx.reverted=false;ctx.lastCmd='';ctx.engine.querySelector(`[data-${P}=reset]`).click();ctx.lastMsg=ctx.sim.snapshot().message;print(ctx,'— started over —','note')}
  ctx.engine.addEventListener('simulationchange',()=>{if(ctx.sim)render(ctx)});
  ctx.sim=helm?HelmSim(ctx.engine,'sandbox'):ci?PipelineSim(ctx.engine,'sandbox'):TerraformSim(ctx.engine,'sandbox');
  ctx.lastMsg=ctx.sim.snapshot().message;
  if(!restore(ctx))print(ctx,`${NAME} practice terminal. Type help. Try: ${FIRST}`,'note');
  page.addEventListener('click',async e=>{
    const inspect=e.target.closest('[data-inspect]');if(inspect){ctx.selected=inspect.dataset.inspect;ctx.fx=freshFx();render(ctx);return}
    const run=e.target.closest('[data-cmd]');if(!run)return;
    const c=run.dataset.cmd;await ctx.term.run(c);
    // The inspector re-renders; keep keyboard focus on the same command.
    const again=page.querySelector(`.ex-inspector [data-cmd="${CSS.escape(c)}"]`);if(again)again.focus({preventScroll:true});else ctx.term.focus();
  });
  function diagram(ctx,s){
    ctx.nodes={};
    const icons={commit:'💬',ci:'🤖',registry:'📦',config:'🗂️',argo:'🐙',code:'✍️',plan:'🧾',provider:'🔌',state:'🗂️',bucket:'🪣',server:'🖥️',dns:'🧭',chart:'🗺️',yaml:'📜',release:'🏷️',deployment:'📋',pods:'🫛',service:'📞'};
    const node=(id,title,state,detail,tone='',extra='')=>{const icon=icons[id]||'🧱',changed=ctx.glow&&ctx.beforeNodes&&ctx.beforeNodes[id]!==String(state),h=ctx.fx.hits[id],hit=(h?(h.ok?' fx-hit-ok':' fx-hit-bad'):'')+(ctx.fx.work===id?' fx-work':'');ctx.nodes[id]={title,state,detail,icon};return `<button type="button" class="ex-node ${tone}${hit}${ctx.selected===id?' selected':''}${changed?' changed':''}"${h?` style="--hd:${h.d}s"`:''} data-inspect="${id}" aria-pressed="${ctx.selected===id}">${changed?'<em class="ex-badge">Just changed</em>':''}<strong><span class="ex-icon" aria-hidden="true">${icon}</span> ${title}</strong><span class="ex-state">${esc(String(state))}</span>${id==='pods'?'<span class="ex-pod-row" aria-hidden="true">'+Array.from({length:s.ready},(_,i)=>'<span class="ex-pod">Pod '+(i+1)+'</span>').join('')+(s.desired?.tag==='does-not-exist'&&s.phase>=3?'<span class="ex-pod failed">Image missing</span>':'')+'</span>':''}${id==='ci'&&s.run?'<span class="ex-pod-row">'+Object.entries(s.run.jobs).map(([j,v])=>'<span class="ex-pod'+(v==='passed'?'':v==='failed'?' failed':' idle')+'">'+j+'</span>').join('')+'</span>':''}${id==='plan'&&s.planLines?.length?'<span class="ex-plan">'+s.planLines.map(l=>'<code>'+esc(l)+'</code>').join('')+'</span>':''}${extra}</button>`};
    const link=t=>`<span class="ex-link"><span>${t}</span><b aria-hidden="true">→</b></span>`;
    const row=(...parts)=>`<div class="ex-row">${parts.join('')}</div>`;
    // A row a change travels along; the packet stops at the failing box.
    const frow=(name,...parts)=>{const f=ctx.fx.rows[name];return f?`<div class="ex-row fx-flow ${f.ok?'ok':'bad'}">${parts.join('')}<span class="fx-packet" style="animation-delay:${f.d}s" aria-hidden="true"></span></div>`:row(...parts)};
    const boundary=(title,body)=>`<div class="ex-boundary"><p>${title}</p>${body}</div>`;
    if(helm){
      const applied=s.desired,waiting=s.pending&&s.phase<4,failed=applied?.tag==='does-not-exist'&&s.phase>=3;
      return frow('render',node('chart','Chart + values',`${s.settings.replicas} requested · nginx:${s.settings.tag}`,'The chart is a reusable recipe. Values fill its placeholders. These are settings for your next preview or operation; they do not change the running app by themselves.'),link('renders'),node('yaml','Kubernetes YAML',s.preview?'Preview available':'Not rendered yet','Helm turns templates and values into ordinary Kubernetes objects. Preview alone creates no release and no Pods.',s.preview?'good':'absent'))+
        boundary('HELM · tracks the release',row(node('release','Release · pizza',s.history.length?`Revision ${s.history.at(-1).rev} · ${s.history.at(-1).status}`:'Not installed','A release is one named installation of a chart. Helm records revisions for install, upgrade, and rollback. The release history is available in Playground.',s.history.at(-1)?.status==='failed'?'bad':waiting?'wait':s.history.length?'good':'absent')))+
        boundary('KUBERNETES · runs the application',frow('k8s',node('deployment','Deployment',applied?`Wants ${applied.replicas} · nginx:${applied.tag}`:'Not installed','The Deployment describes the desired number of Pods and image. Kubernetes controllers reconcile that desired state after Helm sends the YAML.',applied?'':'absent'),link('creates'),node('pods','Pods',`${s.ready} ready${s.runningTag?' · nginx:'+s.runningTag:''}${failed?' · new image cannot be pulled':waiting?' · update in progress':''}`,'Pods run the containers. Helm waits for readiness; it does not start containers itself. This chart allows old ready Pods to remain during a failed update when capacity is available.',failed?'bad':waiting?'wait fx-boot':s.ready?'good fx-on':'absent'))+row(node('service','Service · pizza',applied?`${s.ready} ready destinations`:'Not installed','A Service gives this app a stable address inside the cluster and routes to ready matching Pods. It does not publish this example to the internet.',applied?'good':'absent')));
    }
    if(ci){
      const t=s.tag,live=s.live,run=s.run,failed=run&&Object.values(run.jobs).includes('failed'),argo=!t?'Waiting for deploy/':live&&live.tag===t&&!s.drift?'Synced':'OutOfSync';
      return frow('ci',node('commit','Your commit',s.commit?`${s.commit.sha} · tests ${s.commit.tests==='pass'?'pass':'broken'}`:'Nothing pushed yet','A push to main starts the pipeline. On a pull request, the pipeline only runs the tests.',s.commit?'good':'absent'),link('starts'),node('ci','CI pipeline · GitHub Actions',!run?'No run yet':!run.done?'Queued':failed?'Failed: later jobs skipped':'Passed','Jobs run in order: test, build, scan, push, promote. If one fails, every job after it is skipped, so nothing new can reach the cluster.',!run?'absent':!run.done?'wait':failed?'bad':'good'))+
        boundary('ARTIFACTS · what CI produces',frow('artifact',node('registry','Registry · ghcr.io',s.registry.length?`${s.registry.length} image${s.registry.length===1?'':'s'} · newest ${s.registry.at(-1)}`:'No images yet','The registry keeps every image, tagged with the commit SHA that built it. Old images stay, which is what makes fast rollbacks possible.',s.registry.length?'good':'absent'),link('tag written to'),node('config','Git · deploy/',t?`newTag: ${t}`:'newTag not set','The folder Argo CD watches. CI changes one line here, and a rollback is a git revert of that line.',t?'good':'absent')))+
        boundary('CLUSTER · kept matching git by Argo CD',frow('cluster',node('argo','Argo CD',argo,'Argo CD runs inside the cluster. It compares git with the cluster and applies the difference. With selfHeal it also undoes changes made by hand.',argo==='Synced'?'good fx-on':t?'wait':'absent'),link('applies'),node('pods','Pizza pods',live?`${live.replicas} running · ${live.tag}`:'Nothing deployed','The running app. It only changes when Argo CD applies what git says.',s.drift?'bad':live?'good fx-on':'absent')));
    }
    if(tf){
      const v=s.settings,same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
      const fmt=(k,o)=>k==='server.web'?`${o.size} · ${o.region} · ${o.ip}`:k==='dns.pizza'?`→ ${o.target}`:'Created';
      const cloud=(id,k,title,detail)=>{const o=s.real[k],drift=o&&s.state[k]&&!same(o,s.state[k]),op=s.plan?.find(x=>x.a===k)?.op;return node(id,title,!o?(op?'Not created · plan: '+op:'Not created'):drift?`${fmt(k,o)} · state says ${s.state[k].size}`:fmt(k,o)+(op?' · plan: '+op:''),detail,drift?'bad':op?'wait':o?'good':'absent')};
      return frow('plan',node('code','Your code · main.tf',`${v.size} server · ${v.region} · ${v.dns==='yes'?'with DNS':'no DNS'}`,'The .tf files describe what you want to exist. Editing them changes nothing until you plan and apply.'),link('plan compares'),node('plan','Plan',/^Error/.test(s.message)?'Error: run init first':s.planSummary||'No plan yet','A plan is a preview. It compares your code with the state file and the real cloud, then lists what it would add (+), change (~), replace (-/+), or destroy (-).',/^Error/.test(s.message)?'bad':s.plan?.length?'wait':s.plan?'good':'absent'))+
        boundary('TERRAFORM · on your computer',frow('tf',node('provider','Provider plugin',s.init?'Installed by init':'Not installed','terraform init downloads providers: plugins that know how to talk to one platform. Without them Terraform cannot plan.',s.init?'good':'absent'),link('records in'),node('state','State file · terraform.tfstate',`${Object.keys(s.state).length} resources recorded`,'State maps each resource in your code to the real object it created. Never edit it by hand, and keep it private: it can contain secrets.',Object.keys(s.state).length?'good':'absent')))+
        boundary('PRETEND CLOUD · real resources',row(cloud('bucket','bucket.menu','Bucket · pizza-menu','Stores menu files. It depends on nothing else, so Terraform can create it first.'),cloud('server','server.web','Server · web','Runs the app. Its size can change in place; a new region needs a new server, so Terraform replaces it.'),cloud('dns','dns.pizza','DNS · pizza.example.com','Points the name at the server address. It depends on the server, so it is created after it and updated when the address changes.')));
    }
  }
  function render(ctx){
    persist(ctx);
    const s=ctx.sim.snapshot(),q=sel=>ctx.page.querySelector(sel);
    const focusId=document.activeElement?.closest('[data-inspect]')?.dataset.inspect;
    q('.ex-diagram').innerHTML=diagram(ctx,s);
    if(!ctx.nodes[ctx.selected]){ctx.selected=Object.keys(ctx.nodes)[0];q('.ex-diagram').innerHTML=diagram(ctx,s)}
    const n=ctx.nodes[ctx.selected],acts=LIST.filter(c=>c[0].split(' ').includes(ctx.selected));
    q('.ex-inspector').innerHTML=`<div class="ex-label">About this box</div><h3><span aria-hidden="true">${n.icon}</span> ${n.title}</h3><strong>${esc(String(n.state))}</strong><p>${n.detail}</p>${acts.length?`<div class="ex-label">Try it on this box</div><div class="lab-acts">${acts.map(c=>`<button type="button" data-cmd="${attr(c[1])}" title="${attr(c[1])}"><code>${esc(c[1])}</code></button>`).join('')}</div>`:''}`;
    // Keep the box that is changing in view when the picture is taller than its space.
    {const hits=Object.keys(ctx.fx.hits),target=ctx.fx.work||hits[hits.length-1];if(target)q(`[data-inspect="${target}"]`)?.scrollIntoView({block:'nearest',inline:'nearest'})}
    if(focusId&&!ctx.page.contains(document.activeElement))q(`[data-inspect="${focusId}"]`)?.focus();
  }
  // Leaving the lesson (or the page) writes a pending save now: the next lesson continues this world.
  const flush=()=>{if(ctx.saveT)saveNow(ctx)};addEventListener('pagehide',flush);
  render(ctx);
  return {
    stop(){removeEventListener('pagehide',flush);flush();stopTimers(ctx);ctx.sim.stop();ctx.term.dispose()},
    setValue(v){ctx.term.put(v)},
    focus(){ctx.term.focus()},
    reset(){resetCtx();render(ctx)}
  };
}
