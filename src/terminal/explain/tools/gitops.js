// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// Argo CD, the GitHub CLI, git as the CI/CD course's lab prints it, and the lab's pipeline. The lab prints argocd and gh in their real layouts.
const LAB = ' (Commentary of the practice terminal, not real tool output.)';

const SYNC = [
  [/^Synced\b/, 'What runs in the cluster matches what git says: nothing to do.'],
  [/^OutOfSync\b/, 'The cluster differs from git. Either git moved ahead and has not been synced yet, or someone changed the cluster by hand (drift). With auto-sync and self-heal Argo CD fixes it; otherwise run `argocd app sync`.'],
  [/^Unknown\b/, 'Argo CD cannot compare yet: it has not read the git source, or cannot reach it.'],
];
const HEALTH = [
  [/^Healthy\b/, 'All the application\'s objects are working (Deployments have their Pods ready, and so on).'],
  [/^Progressing\b/, 'Something is still rolling out and has not failed yet: Pods starting, a Deployment mid-update. Argo CD waits.'],
  [/^Degraded\b/, 'An object failed: Pods crash-looping, an image that cannot be pulled, a Job that failed. `argocd app get` and `kubectl describe` show which one.'],
  [/^Suspended\b/, 'Paused on purpose, such as a suspended CronJob or a paused rollout.'],
  [/^Missing\b/, 'The object is in git but does not exist in the cluster (for example, before the first sync).'],
  [/^Unknown\b/, 'Argo CD has no health check for this kind, or could not evaluate it.'],
];

export default {
  id: 'gitops',
  cmd: /^(?:argocd|flux|gh|kustomize|act)\b|^git\s+(?:commit|push|revert|pull)\b|^edit\b/,
  tables: [
    { cmd: /^gh run\b/, head: ['STATUS', 'COMMIT', 'JOBS'], title: 'A pipeline run', about: 'Each row below is one pipeline run, newest first.',
      cols: { STATUS: { what: 'How the run ended.', values: [[/success/, 'Every job passed: the image was pushed and `deploy/` was updated.'], [/fail/, 'A job failed, so the later jobs were skipped. Open the run with `gh run view` to see the log.'], [/progress|queued/, 'Still running or waiting for a runner.']] },
        COMMIT: 'The short hash of the commit that started the run.', JOBS: 'Each job and its result, in order: a job only runs if the ones before it passed (`needs:` in the workflow).' } },
    { cmd: /^gh run\b/, head: ['STATUS', 'TITLE', 'WORKFLOW', 'BRANCH', 'EVENT', 'ID'], title: 'A workflow run',
      cols: { STATUS: { what: 'How the run is going: `completed`, `in_progress`, `queued`.', values: [[/completed/, 'It finished: the conclusion (success or failure) is the symbol in front.']] }, TITLE: 'The commit message or pull request title that started it.', WORKFLOW: 'The workflow file\'s name.', BRANCH: 'The branch it ran on.', EVENT: 'What triggered it: `push`, `pull_request`, `schedule`, `workflow_dispatch`.', ID: 'The run id: `gh run view ID`, `gh run rerun ID`.', ELAPSED: 'How long it took.', AGE: 'How long ago it started.' } },
    { cmd: /^argocd app list\b/, head: ['NAME', 'CLUSTER', 'NAMESPACE', 'PROJECT', 'STATUS', 'HEALTH'], title: 'An Argo CD application',
      cols: { NAME: 'The application\'s name (`namespace/name` when listed across namespaces).', CLUSTER: 'The cluster it deploys to (`https://kubernetes.default.svc` is the cluster Argo CD runs in).', NAMESPACE: 'The namespace its objects are deployed into.', PROJECT: 'The Argo CD project: the group that decides which repos and clusters it may use.',
        STATUS: { what: 'Sync status: does the cluster match git?', values: SYNC }, HEALTH: { what: 'Health status: do the objects work?', values: HEALTH }, SYNCPOLICY: 'How syncing happens: `Auto` (Argo CD syncs when git changes) or `Manual` (you run `argocd app sync`).', CONDITIONS: 'Warnings or errors Argo CD attached to the application (for example a comparison error).', REPO: 'The git repository it reads.', PATH: 'The folder in that repository.', TARGET: 'The branch, tag or commit it follows (`HEAD` = the default branch).' } },
    { cmd: /^argocd app (?:get|sync|resources|wait|diff)\b/, head: ['GROUP', 'KIND', 'NAMESPACE', 'NAME', 'STATUS', 'HEALTH'], title: 'An object of the application',
      cols: { TIMESTAMP: 'When this line was printed (during a sync).', GROUP: 'The API group of the object (`apps` for Deployments; empty for core objects such as Service).', KIND: 'What kind of object it is.', NAMESPACE: 'Its namespace.', NAME: 'Its name.',
        STATUS: { what: 'Does this one object match git?', values: SYNC }, HEALTH: { what: 'Is this one object working?', values: HEALTH }, HOOK: 'Whether it is a sync hook (PreSync, Sync, PostSync), run around the sync instead of being part of the app.', MESSAGE: 'What the sync did to it, e.g. `deployment.apps/pizza configured`.' } },
    { cmd: /^argocd app history\b/, head: ['ID', 'DATE', 'REVISION'], title: 'A deployment of the application',
      cols: { ID: 'The history id: `argocd app rollback APP ID` returns to it (only works while auto-sync is off).', DATE: 'When it was synced.', REVISION: 'The git commit that was deployed.' } },
  ],
  explain(ctx) {
    const d = /^edit\b/.test(ctx.cmd) && /^([-+])\s+(\S.*)$/.exec(ctx.out[ctx.i].text);
    if (!d) return null;
    return { title: d[1] === '-' ? 'A removed line' : 'An added line', body: `The practice editor ${d[1] === '-' ? 'removed' : 'added'} this line in the file, shown like a diff. Commit and push the change to start the pipeline.` };
  },
  lines: [
    [/^\[(\S+) ([0-9a-f]{7,})\] (.+)$/, 'git made the commit `$2` on branch `$1` with the message "$3". Nothing has left your machine yet: `git push` sends it to GitHub, and the push starts the pipeline.'],
    // ---- the pipeline the lab prints after a push ----
    [/^GitHub Actions · run for (\S+)$/, 'The pipeline that GitHub Actions started for commit `$1`: a workflow of jobs that run one after another (`needs:`), each only if the one before passed.'],
    [/^✓ test\s*$/, 'The `test` job passed: the unit tests ran against the new code. It is the first gate; every other job needs it.'],
    [/^✓ build\s*$/, 'The `build` job passed: `docker build` made the image from the Dockerfile.'],
    [/^✓ scan\s*$/, 'The `scan` job passed: a vulnerability scanner (such as Trivy) found no fixable HIGH or CRITICAL problem in the image.'],
    [/^✓ push\s+(\S+)$/, 'The `push` job uploaded the image to the registry as `$1`. The tag is the commit\'s hash, so every image traces back to one commit and never changes.'],
    [/^✓ promote (\S+) → newTag: (\S+)$/, 'The `promote` job edited `$1` so its image tag says `$2`, and committed that. This commit is the deploy request: Argo CD reads it and rolls the cluster to it.'],
    [/^✗ test\s+FAIL: (\S+)/, 'The `test` job failed: the test `$1` did not pass. Fix the code (or the test) and push again; read the failing job\'s log with `gh run view --log-failed`.'],
    [/^✗ scan\s+(\d+) HIGH vulnerabilities? with fixes available$/, 'The scanner found $1 HIGH vulnerabilities that already have a fixed version available, and the job is set to fail on those. Update the base image or the dependency, rebuild and push again. Do not switch the scan off.'],
    [/^– (build|scan|push|promote)\s+skipped$/, 'The `$1` job was skipped because a job before it failed (a job runs only if everything it `needs:` passed). Nothing was built or published by this run.'],
    [/^# CI ignores commits that only change deploy\/, so nothing is rebuilt\. Argo CD will pick up the old tag\.$/, 'The workflow ignores changes that only touch `deploy/` (`paths-ignore`), so a revert of a deploy commit starts no build: the old image is already in the registry, and Argo CD simply deploys that tag again.'],
    [/^Nothing to roll back to yet\. Ship two versions first/, 'A rollback is a `git revert` of the last deploy commit, so there must be a previous deploy to go back to.'],
    [/^No runs yet\. Push a commit to start one\.$/, 'The workflow has not run yet. A push starts it.'],
    [/^→ Pushed commit (\S+)\. GitHub Actions queued a pipeline run/, 'Your push (commit `$1`) reached GitHub, which started the workflow.' + LAB],
    [/^→ Pipeline passed\. Image (\S+) is in the registry/, 'All jobs passed: image `$1` is in the registry and `deploy/` now names it. The cluster has not changed yet: Argo CD does that next.' + LAB],
    [/^→ Pipeline failed at (\w+)\./, 'The pipeline stopped at the `$1` job, so nothing new was published and `deploy/` still names the last good image. The cluster keeps running it.' + LAB],
    [/^→ Changed the next commit\./, 'The edit is in your working folder only. Commit and push it to start a pipeline run.' + LAB],
    [/^→ Argo CD found newTag: (\S+) in git and rolled the pods to it\. That was the rollback/, 'Argo CD read `newTag: $1` from git and made the cluster match. Because that image was already in the registry, nothing was rebuilt: that is the GitOps rollback.' + LAB],
    [/^→ Argo CD found newTag: (\S+) in git and rolled the pods to it\./, 'Argo CD read `newTag: $1` from git and made the cluster match: the Deployment rolled its Pods to that image.' + LAB],
    [/^→ Self-heal: the cluster had pods git does not ask for/, 'With self-heal on, Argo CD undoes manual changes: git says 2 replicas, someone scaled to 5 by hand, so Argo CD set it back to 2.' + LAB],
    [/^→ deploy\/ has no image tag yet/, 'Argo CD has nothing to deploy until the pipeline has run once and written an image tag to `deploy/`.' + LAB],
    [/^→ Reverted the deploy of (\S+)\. deploy\/ points at (\S+) again/, 'The revert commit put `deploy/` back to image `$2`. Argo CD will see it on its next check and roll back; you can speed that up with `argocd app sync`.' + LAB],
    [/^→ /, 'The practice terminal\'s own commentary on what the last step did.' + LAB],

    // ---- what `edit` shows ----
    [/^✎ saved (\S+?):(?: (.+))?$/, 'The practice editor changed `$1` ($2). In real life you edit the file in your editor, then commit it.'],

    // ---- git, as printed here ----
    [/^(?:\s+|# )(\S+): newTag back to (\S+)$/, 'The revert commit changed `$1`: its image tag goes back to `$2`. In this repository, that file is what Argo CD deploys from.'],
    [/^\[(\S+)\] (.+)$/, '`git commit` made a new commit on branch `$1` with the message "$2".'],
    [/^\s*(\d+) files? changed\b/, 'How many files this commit changed.'],
    [/^To (\S+)$/, '`git push` is sending the commits to the remote `$1`.'],
    [/^\s+(?:([0-9a-f]{7,})\.\.([0-9a-f]{7,})\s+)?(\S+) -> (\S+)$/, 'The remote branch `$4` moved forward from `$1` to `$2`: the commits in that range arrived. This push is what triggers CI.'],
    [/^Everything up-to-date$/, 'The remote already has all your commits: there was nothing to push.'],

    // ---- Argo CD ----
    [/^Name:\s+(\S+)$/, 'The Argo CD application: `$1`. An Application says "keep this cluster path equal to that git path".'],
    [/^Project:\s+(\S+)$/, 'The Argo CD project `$1` the application belongs to: it limits which repositories and clusters it may use.'],
    [/^Server:\s+(\S+)$/, 'The cluster the application deploys to: `$1`.'],
    [/^Namespace:\s+(\S+)$/, 'The namespace the objects are deployed into: `$1`.'],
    [/^URL:\s+(\S+)$/, 'The application\'s page in the Argo CD web UI: `$1`.'],
    [/^Source:$/, 'Where the desired state comes from: the repository, revision and folder listed below.'],
    [/^SyncWindow:\s+(.+)$/, 'Whether a sync window (a time rule that blocks or allows syncs) lets it sync now: `$1`.'],
    [/^Operation:\s+Sync$/, 'The last operation Argo CD ran on the app: a sync.'],
    [/^Sync Revision:\s+(\S+)$/, 'The git revision that sync applied: `$1`.'],
    [/^Phase:\s+(Succeeded|Failed|Error|Running|Terminating)$/, 'How the operation ended: `$1`.'],
    [/^Duration:\s+(\S+)$/, 'How long the sync took: $1.'],
    [/^Message:\s+successfully synced \(all tasks run\)$/, 'Argo CD applied every manifest (task) of the sync without an error.'],
    [/^# deploy\/ has no image tag yet: ship a commit first\.$/, 'The lab\'s note: the deploy folder in git names no image yet, so there is nothing to sync. Push a commit and let the pipeline promote it.'],
    [/^(?:- )?Repo:\s+(\S+)$/, 'The git repository Argo CD reads the desired state from: `$1`.'],
    [/^\s*Target:\s+(\S+)$/, 'The branch, tag or commit it follows: `$1`.'],
    [/^\s*Path:\s+(\S+)$/, 'The folder in the repository that holds the manifests: `$1`.'],
    [/^Sync Policy:\s+(.+)$/, 'How syncing is triggered: `$1`. `Automated` means Argo CD applies git changes by itself (add `prune` and `selfHeal` to also delete extras and undo manual edits); `<none>` means you run `argocd app sync`.'],
    [/^Sync Status:\s+Synced to (\S+) \((\S+)\)$/, '`Synced`: the cluster matches commit `$2` of `$1` in git: nothing to do. (After `argocd app sync`, it also means the sync just finished.)'],
    [/^Sync Status:\s+Synced \(git says (\S+)\)$/, '`Synced`: the cluster matches what git says (commit `$1`): nothing to do.'],
    [/^Sync Status:\s+OutOfSync \(git says (\S+)\)$/, '`OutOfSync`: the cluster differs from commit `$1`. Either git moved ahead and the cluster has not caught up, or someone changed the cluster by hand (drift). With auto-sync and self-heal Argo CD fixes it by itself; otherwise run `argocd app sync`.'],
    [/^Sync Status:\s+Synced\b.*$/, SYNC[0][1]],
    [/^Sync Status:\s+OutOfSync\b.*$/, SYNC[1][1]],
    [/^Sync Status:\s+Unknown\b.*$/, SYNC[2][1]],
    [/^Health Status:\s+Healthy$/, HEALTH[0][1]],
    [/^Health Status:\s+Progressing$/, HEALTH[1][1]],
    [/^Health Status:\s+Degraded$/, HEALTH[2][1]],
    [/^Health Status:\s+Suspended$/, HEALTH[3][1]],
    [/^Health Status:\s+Missing$/, HEALTH[4][1]],
    [/^Health Status:\s+Unknown$/, HEALTH[5][1]],
    [/^Diff:\s+(.+)$/, 'What differs between git and the cluster: $1. `argocd app diff` prints the whole difference.'],
    [/^(\S*)\s+(Deployment|Service|ConfigMap|Secret|Ingress|StatefulSet|DaemonSet|Job|CronJob|Namespace)\s+(\S+)\s+Synced\s+(.+)$/, 'One object of the application, after the sync: the `$2` `$3` is in sync, and Argo CD reports "$4".'],
  ],
};
