// The practice Helm chart's templates. HelmSim renders them for helm template and the release preview.
export const HELM_FILES={
'Chart.yaml':`apiVersion: v2
name: pizza-chart
description: A small chart for learning Helm
type: application
version: 0.1.0
appVersion: "1.27"
`,
'values.yaml':`replicaCount: 1
image:
  repository: nginx
  tag: "1.27"
`,
 'templates/deployment.yaml':`apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}
spec:
  replicas: {{ .Values.replicaCount }}
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
  selector:
    matchLabels:
      app.kubernetes.io/instance: {{ .Release.Name }}
  template:
    metadata:
      labels:
        app.kubernetes.io/instance: {{ .Release.Name }}
    spec:
      containers:
      - name: web
        image: "{{ .Values.image.repository }}:{{ .Values.image.tag }}"
        ports:
        - containerPort: 80
        readinessProbe:
          httpGet:
            path: /
            port: 80
        resources:
          requests:
            cpu: 100m
            memory: 64Mi
          limits:
            memory: 128Mi
`,
 'templates/service.yaml':`apiVersion: v1
kind: Service
metadata:
  name: {{ .Release.Name }}
spec:
  selector:
    app.kubernetes.io/instance: {{ .Release.Name }}
  ports:
  - port: 80
    targetPort: 80
`
};

// The pizza chart's rendering: this teaching model fills only the placeholders used by the starter chart.
export function helmRender(values){
  const replacements={'.Release.Name':values.name||'pizza','.Values.replicaCount':String(values.replicas),'.Values.image.repository':'nginx','.Values.image.tag':values.tag};
  return ['templates/deployment.yaml','templates/service.yaml'].map(name=>HELM_FILES[name].replace(/{{\s*(.*?)\s*}}/g,(_,key)=>replacements[key])).join('---\n');
}

// What `helm template` prints: every manifest under "---" and a "# Source:" comment, in Helm's install order (Service before Deployment).
export function helmTemplate(values){
  const replacements={'.Release.Name':values.name||'pizza','.Values.replicaCount':String(values.replicas),'.Values.image.repository':'nginx','.Values.image.tag':values.tag};
  return ['templates/service.yaml','templates/deployment.yaml'].map(name=>`---\n# Source: pizza-chart/${name}\n`+HELM_FILES[name].replace(/{{\s*(.*?)\s*}}/g,(_,key)=>replacements[key])).join('').trimEnd();
}
export const HELM_APP_VERSION=(/appVersion:\s*"?([^"\n]+)/.exec(HELM_FILES['Chart.yaml'])||[])[1];

// Reads a `helm template|install|upgrade` line the way Helm does (pkg/cli/values MergeValues, Install.NameAndChart, ValidateReleaseName).
// Returns {error} or {name, settings:{profile,override,tag}}. Values merge in this order, the later one winning:
// every -f/--values file left to right, then every --set, then every --set-string (so --set-string beats --set whatever the order typed).
const VALUE_FLAGS=new Set(['-f','--values','--set','--set-string','--set-file','--set-json','--set-literal','-n','--namespace','--version','--kube-version','--name-template','--timeout','--output-dir','--repo','--post-renderer','--description','-s','--show-only','-a','--api-versions','--username','--password','--ca-file','--cert-file','--key-file']);
const VALUES_FILES={'values.yaml':'default','values-dev.yaml':'dev','values-prod.yaml':'prod'};
const FAILED={install:'INSTALLATION FAILED: ',upgrade:'UPGRADE FAILED: ',template:''};
export function helmArgs(cmd){
  const t=cmd.trim().split(/\s+/).slice(1),sub=t.shift(),files=[],sets=[],strs=[],pos=[],flag={};
  for(let i=0;i<t.length;i++){
    let a=t[i],v;
    const short=/^-([fn])=?(.+)$/.exec(a);
    if(short){a='-'+short[1];v=short[2]}
    else if(a.startsWith('--')&&a.includes('=')){v=a.slice(a.indexOf('=')+1);a=a.slice(0,a.indexOf('='))}
    else if(VALUE_FLAGS.has(a))v=t[++i]??'';
    if(a[0]!=='-'){pos.push(a);continue}
    flag[a]=v??true;
    if(a==='-f'||a==='--values')files.push(...v.split(','));
    else if(a==='--set')sets.push(v);
    else if(a==='--set-string')strs.push(v);
  }
  const fail=m=>({error:'Error: '+(FAILED[sub]||'')+m});
  // 1. the name and the chart (Install.NameAndChart; helm template presets the name to "release-name")
  const use=`helm ${sub} [${sub==='upgrade'?'RELEASE':'NAME'}] [CHART] [flags]`;
  if(sub==='upgrade'&&pos.length!==2)return {error:`Error: "helm upgrade" requires 2 arguments\n\nUsage:  ${use}`};
  if(!pos.length)return {error:`Error: "helm ${sub}" requires at least 1 argument\n\nUsage:  ${use}`};
  if(pos.length>2&&sub!=='upgrade')return fail(`expected at most two arguments, unexpected arguments: ${pos.slice(2).join(', ')}`);
  const generate=flag['-g']||flag['--generate-name'],nameTemplate=flag['--name-template'];let name;
  if(pos.length===2&&sub==='upgrade')name=pos[0]; // upgrade only needs the values checked here
  else if(pos.length===2){
    if(generate)return fail('cannot set --generate-name and also specify a name');
    if(nameTemplate)return fail('cannot set --name-template and also specify a name');
    name=pos[0];
  }else if(nameTemplate)return fail('this practice terminal does not render --name-template. Pass a name instead.');
  else if(sub==='template')name='release-name';
  else if(!generate)return fail('must either provide a name or specify --generate-name');
  else{let base=pos[0].replace(/\/+$/,'').split('/').pop();if(base==='.'||base==='')base='chart';const dot=base.indexOf('.');if(dot!==-1)base=base.slice(0,dot);name=`${base}-${Math.floor(Date.now()/1000)}`}
  // 2. the values
  const settings={profile:'default',override:'',tag:'1.27',relname:name};
  for(const f of files){
    const profile=VALUES_FILES[f.replace(/^(\.\/)?(pizza-chart\/)?/,'')];
    if(!profile)return fail(`open ${f}: no such file or directory`);
    settings.profile=profile; // each file sets replicaCount, so the last file decides it
  }
  for(const [flagName,list] of [['--set',sets],['--set-string',strs]])for(const kv of list.flatMap(s=>s.split(/(?<!\\),/))){
    const eq=kv.indexOf('=');
    if(eq<1)return fail(`failed parsing ${flagName} data: key "${kv.replace(/=.*/,'')}" has no value`);
    const key=kv.slice(0,eq),value=kv.slice(eq+1);
    if(key==='replicaCount'&&/^[1-5]$/.test(value))settings.override=value;
    else if(key==='image.tag'&&['1.27','1.28','does-not-exist'].includes(value))settings.tag=value;
    else return {error:`Error: this practice chart accepts replicaCount=1…5 and image.tag=1.27, 1.28 or does-not-exist (got ${kv})`};
  }
  // 3. the release name must be a DNS name of at most 53 characters (chartutil.ValidateReleaseName)
  if(sub!=='upgrade'&&(name.length>53||!/^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$/.test(name)))
    return fail(`release name "${name}": invalid release name, must match regex ^[a-z0-9]([-a-z0-9]*[a-z0-9])?(\\.[a-z0-9]([-a-z0-9]*[a-z0-9])?)*$ and the length must not be longer than 53`);
  return {name,settings,dry:flag['--dry-run']!==undefined&&flag['--dry-run']!=='none'&&flag['--dry-run']!=='false'};
}
