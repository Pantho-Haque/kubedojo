// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// Terraform 1.x and OpenTofu (same output). The lab simulates a tiny provider ("pretend/cloud"), so its resource lines are shorter than the real ones.
const LAB = ' (Commentary of the practice terminal, not real Terraform output.)';

export default {
  id: 'terraform',
  cmd: /^(?:terraform|tofu)\b|^simulate\b|^edit\s+\S+\.tf\b/,
  explain(ctx) {
    const t = ctx.out[ctx.i].text, c = ctx.cmd;
    // `terraform state list`: one address per line
    if (/^(?:terraform|tofu) state list\b/.test(c) && /^[\w.\-[\]"]+$/.test(t.trim())) return { title: 'A resource address', body: `\`${t.trim()}\` is the address of one resource Terraform tracks in the state: \`TYPE.NAME\` (or \`module.X.TYPE.NAME\` inside a module). Use it with \`terraform state show ${t.trim()}\`, \`plan -target\` or \`state rm\`.` };
    if (/^(?:terraform|tofu) state show\b/.test(c)) {
      const addr = /^# (\S+):$/.exec(t); if (addr) return { title: 'The resource', body: `What the state file records about \`${addr[1]}\`: the last known values, as Terraform saw them at the end of the last apply or refresh.` };
      if (/^resource "([^"]+)" "([^"]+)" \{$/.test(t)) return { title: 'The resource block', body: `A resource of type \`${t.split('"')[1]}\` named \`${t.split('"')[3]}\`, printed as if it were written in a \`.tf\` file. The attributes inside are the recorded ones.` };
      const attr = /^\s+(\w+)\s+= (.+)$/.exec(t); if (attr) return { title: 'An attribute', body: `\`${attr[1]}\` is recorded as \`${attr[2]}\`. \`terraform plan\` compares this with your code (and with the real cloud, after a refresh) to decide what to change.${attr[1] === 'ip' ? ' Values such as an address are computed by the provider: you cannot set them, but other resources can read them (the DNS record uses it).' : ''}` };
      if (t.trim() === '}') return { title: 'End of the resource', body: 'Closes the resource block.' };
    }
    // `edit main.tf`: the lab shows the change as a diff
    if (/^edit\b/.test(c) && ctx.i > 0) {
      const d = /^([-+]) (.*)$/.exec(t); if (d) return { title: d[1] === '-' ? 'A removed line' : 'An added line', body: `A line of ${d[1] === '-' ? 'main.tf that was removed' : 'main.tf that was added'}, shown like a diff. Nothing in the cloud has changed: only \`terraform plan\` and \`apply\` act on the file.` };
    }
    return null;
  },
  lines: [
    // ---- the lab ----
    [/^✎ saved (\S+?):?(?:\s.*)?$/, 'The practice editor changed `$1`. In real life you edit the file yourself; Terraform never changes your `.tf` files.'],
    [/^# simulated: (.+)$/, 'The practice terminal pretends that $1. In real life someone else changes the cloud outside Terraform: drift.'],
    [/^There is no real server yet for a teammate to change\. Apply first\.$/, 'The simulated teammate needs something to edit: apply the plan first so the server exists.'],
    [/^→ Terraform downloaded the provider plugin/, 'A provider is the plugin that talks to one cloud\'s API. `init` downloaded it and recorded the exact version in `.terraform.lock.hcl`. No resource exists yet.' + LAB],
    [/^→ Plan: (\d+) to add, (\d+) to change, (\d+) to destroy\./, 'Plan: $1 to add, $2 to change, $3 to destroy. A plan only previews: the cloud and the state are untouched until you apply.' + LAB],
    [/^→ Terraform read the real cloud and found a change made outside Terraform/, 'During the refresh part of `plan`, Terraform compared the real server with the state and saw a difference nobody made through Terraform (drift). Plan proposes to change it back to what your code says.' + LAB],
    [/^→ No changes\./, 'Code, state and real cloud agree, so there is nothing to do.' + LAB],
    [/^→ No changes to apply\./, 'The saved plan had no actions.' + LAB],
    [/^→ Apply complete! Resources: (\d+) added, (\d+) changed, (\d+) destroyed/, 'Apply finished: $1 added, $2 changed, $3 destroyed. The state file was updated to match the cloud.' + LAB],
    [/^→ The real server is now/, 'The cloud changed behind Terraform\'s back, so the state is out of date. The next `terraform plan` refreshes the state and shows the difference.' + LAB],
    [/^→ You edited main\.tf/, 'The code changed, but the cloud did not. `terraform plan` shows what the edit would do.' + LAB],
    [/^→ /, 'The practice terminal\'s own commentary on what the last step did.' + LAB],
    [/^\s*Enter a value: yes\s+\(typed for you in this practice\)$/, 'Real Terraform waits here for you to type `yes`. The practice terminal types it for you; in CI use `-auto-approve` (or apply a saved plan) so it does not hang.'],
    [/^Do you (?:really )?want to (?:destroy all resources|perform these actions)\?(?: Only "yes" will be accepted\.)?$/, 'Terraform asks for confirmation before changing anything. Only the word `yes` counts. Applying a saved plan file skips this question, because you already reviewed it.'],

    // ---- init ----
    [/^Initializing the backend\.\.\.$/, 'The backend decides where the state file lives (here the default: a local `terraform.tfstate`). `init` sets it up first.'],
    [/^Initializing provider plugins\.\.\.$/, '`init` now downloads every provider your configuration needs.'],
    [/^- Finding (\S+) versions matching "([^"]+)"\.\.\.$/, 'Looking up `$1` versions that satisfy your constraint `$2` (`~> 1.4` means 1.4 or newer, but below 2.0).'],
    [/^- Installing (\S+) (v\S+)\.\.\.$/, 'Downloading `$1` $2 into the hidden `.terraform/` folder.'],
    [/^- Installed (\S+) (v\S+) \((.+)\)$/, '`$1` $2 is installed; ($3) means its signature was verified.'],
    [/^Terraform has created a lock file (\S+)/, '`$1` records the exact provider versions and checksums chosen. Commit it, so everyone (and CI) uses the same ones; `terraform init -upgrade` changes them on purpose.'],
    [/^Terraform has been successfully initialized!(?: \(The provider was already installed\.\))?$/, 'The working folder is ready: providers installed, backend configured. Run `terraform plan` next. Run `init` again after adding a provider, module or backend.'],

    // ---- plan ----
    [/^\s*\+ (\S+) will be created$/, '`+` means create: `$1` does not exist yet, so apply would add it.'],
    [/^\s*~ (\S+) will be updated in-place(?: \((.+)\))?$/, '`~` means update in place: `$1` exists and one setting can change without destroying it. $2 is old → new.'],
    [/^\s*-\/\+ (\S+) must be replaced(?: \((.+)\))?$/, '`-/+` means destroy and then create a replacement: a setting of `$1` cannot be changed in place ($2, old → new), so the provider must rebuild it. Anything depending on it, such as its address, may change too. Real plans mark the attribute with `# forces replacement`.'],
    [/^\s*- (\S+) will be destroyed$/, '`-` means destroy: `$1` exists and your code no longer asks for it (or you ran `terraform destroy`).'],
    [/^Plan: (\d+) to add, (\d+) to change, (\d+) to destroy\.$/, 'The plan\'s total: $1 to create, $2 to change in place and $3 to destroy. A replacement counts as one add and one destroy. Nothing has happened yet: `apply` does it.'],
    [/^No changes\. Your infrastructure matches the configuration\.$/, 'Code, state and real cloud agree: nothing to do. (Real Terraform adds that it compared your real infrastructure with the configuration and found no differences.)'],
    [/^No changes to apply\.$/, 'The saved plan contains no actions, so `apply` did nothing.'],
    [/^Do you really want to destroy all resources\?$/, 'Terraform asks for confirmation before destroying.'],

    // ---- apply ----
    [/^(\S+): Creating\.\.\.$/, '`$1` is being created now.'],
    [/^(\S+): Creation complete after (\S+)$/, '`$1` now exists (it took $2). Real output adds `[id=...]`, the provider\'s id for it.'],
    [/^(\S+): Modifying\.\.\.$/, '`$1` is being changed in place.'],
    [/^(\S+): Modifications complete after (\S+)$/, '`$1` was changed in place (it took $2).'],
    [/^(\S+): Destroying and recreating\.\.\.$/, '`$1` is being replaced: destroyed, then created again. (Real Terraform prints the two steps separately.)'],
    [/^(\S+): Replacement complete after (\S+)$/, '`$1` was replaced by a new one (it took $2).'],
    [/^(\S+): Destroying\.\.\.$/, '`$1` is being destroyed now.'],
    [/^(\S+): Destruction complete after (\S+)$/, '`$1` is gone (it took $2).'],

    // ---- errors ----
    [/^│ Error: Inconsistent dependency lock file$/, 'The lock file does not match the configuration: a required provider is not installed yet. Run `terraform init`.'],
    [/^│ The provider (\S+) is not installed\. Run "terraform init"\.$/, 'No plugin for `$1` is installed in this folder. `terraform init` downloads it.'],
    [/^│ Error: required provider is not installed\. Run terraform init first\.$/, 'Terraform needs its provider plugin before it can plan or apply. Run `terraform init`.'],
    [/^│ Error: Invalid value for variable$/, 'A variable got a value its `validation` block rejects. Terraform stops before planning anything.'],
    [/^│ The (\w+) must be (.+)\.$/, 'The validation message the module author wrote for the variable `$1`: only $2 are allowed. Fix it with `-var` or in the `.tfvars` file.'],
    [/^No instance found for the given address: (\S+)$/, 'The state has no resource called `$1`. List the real addresses with `terraform state list` (nothing is listed until you apply).'],
    [/^No state\. Nothing has been applied yet\.$/, 'There is no state file yet, so Terraform tracks no resources. `terraform apply` creates it.'],
  ],
};
