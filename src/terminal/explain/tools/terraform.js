// Output knowledge for the "click a line to explain it" terminal feature: see ../core.js for the shape.
// Terraform 1.x and OpenTofu (same output). The lab simulates a tiny provider ("pretend/cloud") with the real plan/apply layout.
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

    // ---- init (re-run) and plan ----
    [/^- Reusing previous version of (\S+) from the dependency lock file$/, '`init` ran before: it takes the version of `$1` recorded in `.terraform.lock.hcl` instead of looking for a newer one. `terraform init -upgrade` would look again.'],
    [/^- Using previously-installed (\S+) (v\S+)$/, '`$1` $2 is already in `.terraform/`, so nothing is downloaded.'],
    [/^Partner and community providers are signed by their developers\.$/, 'Providers not published by HashiCorp are signed with their author\'s own key, which is the "key ID" above. Terraform checked the download against it.'],
    [/^If you'd like to know more about provider signing, you can read about it here:$/, 'Part of Terraform\'s note about provider signatures; the link below explains how signing works.'],
    [/^https:\/\/developer\.hashicorp\.com\/terraform\/cli\/plugins\/signing$/, 'HashiCorp\'s page on provider signing.'],
    [/^Terraform used the selected providers to generate the following execution plan\. Resource actions are indicated with the following symbols:$/, 'The plan starts: below are the symbols used in it, then one block per resource Terraform would change.'],
    [/^\s*\+ create$/, 'Legend: `+` marks a resource Terraform would create.'],
    [/^\s*~ update in-place$/, 'Legend: `~` marks a resource changed in place, without destroying it.'],
    [/^-\/\+ destroy and then create replacement$/, 'Legend: `-/+` marks a resource that must be destroyed and created again, because a setting cannot change in place.'],
    [/^\s*- destroy$/, 'Legend: `-` marks a resource Terraform would destroy.'],
    [/^Terraform will perform the following actions:$/, 'The list of changes follows: one block per resource, each with the attributes that would change.'],
    [/^\s*# (\S+) will be created$/, '`$1` does not exist yet, so apply would create it. The block below lists the values it would get.'],
    [/^\s*# (\S+) will be updated in-place$/, '`$1` exists and can be changed without destroying it. The `~` lines below are the attributes that change.'],
    [/^\s*# (\S+) must be replaced$/, 'A setting of `$1` cannot change on an existing object, so Terraform would destroy it and create a new one. The attribute marked `# forces replacement` is the cause. Replacing can lose data.'],
    [/^\s*# (\S+) will be destroyed$/, '`$1` exists but your code no longer asks for it (or you ran `terraform destroy`), so apply would delete it.'],
    [/^\s*# (\S+) has changed$/, 'Someone changed `$1` outside Terraform. This is what the refresh found; the plan below decides whether to undo it.'],
    [/^\s*(\+|~|-\/\+|-) resource "([^"]+)" "([^"]+)" \{$/, 'The resource block for `$2.$3`, written like your code. The sign in front is the action: `+` create, `~` update, `-/+` replace, `-` destroy.'],
    [/^\s*\+ (\w+)\s+= \(known after apply\)$/, '`$1` will get its value only when the resource is created (the cloud chooses it, like an IP address), so the plan cannot show it.'],
    [/^\s*\+ (\w+)\s+= (.+)$/, 'The new resource will get `$1 = $2`.'],
    [/^\s*~ (\w+)\s+= (.+?) -> \(known after apply\)$/, '`$1` is now $2, and its new value will only be known after apply (it depends on a resource being created or replaced).'],
    [/^\s*~ (\w+)\s+= (.+?) -> (.+?) # forces replacement$/, '`$1` changes from $2 to $3, and this setting cannot change in place: it is the reason the resource is replaced.'],
    [/^\s*~ (\w+)\s+= (.+?) -> (.+)$/, '`$1` changes from $2 to $3.'],
    [/^\s*- (\w+)\s+= (.+?) -> null$/, '`$1` (now $2) goes away with the resource.'],
    [/^\s*# \((\d+) unchanged attributes? hidden\)$/, 'Terraform hides the $1 attribute(s) of this resource that stay the same, to keep the plan short.'],
    [/^Plan: (\d+) to add, (\d+) to change, (\d+) to destroy\.$/, 'The plan\'s total: $1 to create, $2 to change in place and $3 to destroy. A replacement counts once as add and once as destroy.'],
    [/^No changes\. Your infrastructure matches the configuration\.$/, 'Code, state and real cloud agree: nothing to do.'],
    [/^Terraform has compared your real infrastructure against your configuration and found no differences, so no changes are needed\.$/, 'The refresh read the real objects and compared them with your code: no differences.'],
    [/^Note: Objects have changed outside of Terraform$/, 'The refresh found differences between the state file and the real cloud: someone changed things by hand (drift). The blocks below show what changed.'],
    [/^Terraform detected the following changes made outside of Terraform since the last "terraform apply"/, 'The changes listed next were made outside Terraform, after the last apply.'],
    [/^Unless you have made equivalent changes to your configuration, or ignored the relevant attributes using ignore_changes/, 'Terraform warns that the plan below will undo the manual change unless you put the same value in your code, or tell Terraform to ignore that attribute with `lifecycle { ignore_changes = [...] }`.'],
    [/^─{20,}$/, 'A separator line Terraform prints between parts of its output.'],
    [/^Saved the plan to: (\S+)$/, 'The plan was written to the file `$1` (because of `-out`). Applying that file does exactly these actions, nothing else.'],
    [/^To perform exactly these actions, run the following command to apply:$/, 'How to apply this exact plan: the command is on the next line.'],
    [/^\s*terraform apply "(\S+)"$/, 'The command that applies the saved plan `$1` without asking again.'],
    [/^Note: You didn't use the -out option to save this plan/, 'Without `-out`, the plan is only a preview: a later `terraform apply` makes a new plan, which may differ if something changed in between.'],
    [/^\s*\}$/, 'The end of this resource block.'],
    [/^No changes to apply\.$/, 'The saved plan contains no actions, so `apply` did nothing.'],
    [/^Do you (?:really )?want to (?:destroy all resources|perform these actions)\?$/, 'Terraform asks for confirmation before it changes anything. Only typing `yes` continues; `-auto-approve` skips the question.'],
    [/^\s*Terraform will perform the actions described above\.$/, 'Part of the confirmation prompt: apply will do exactly the plan above.'],
    [/^\s*Terraform will destroy all your managed infrastructure, as shown above\.$/, 'Part of the destroy prompt: every resource in the state file will be deleted.'],
    [/^\s*Only 'yes' will be accepted to approve\.$/, 'Anything but `yes` cancels the apply.'],
    [/^\s*There is no undo\. Only 'yes' will be accepted to confirm\.$/, 'Destroyed resources cannot be brought back by Terraform (their data is gone). Anything but `yes` cancels.'],

    // ---- apply ----
    [/^(\S+): Creating\.\.\.$/, '`$1` is being created now.'],
    [/^(\S+): Creation complete after (\S+)(?: \[id=(.+)\])?$/, '`$1` now exists (it took $2).'],
    [/^(\S+): Modifying\.\.\. \[id=(.+)\]$/, '`$1` (the provider\'s id for it: `$2`) is being changed in place.'],
    [/^(\S+): Modifications complete after (\S+) \[id=(.+)\]$/, '`$1` was changed in place (it took $2).'],
    [/^(\S+): Destroying\.\.\. \[id=(.+)\]$/, '`$1` (id `$2`) is being destroyed now. In a replacement, the create follows right after.'],
    [/^(\S+): Destruction complete after (\S+)$/, '`$1` is gone (it took $2).'],
    [/^Apply complete! Resources: (\d+) added, (\d+) changed, (\d+) destroyed\.$/, 'Apply finished: $1 added, $2 changed, $3 destroyed. The state file now records the result.'],
    [/^Destroy complete! Resources: (\d+) destroyed\.$/, '`terraform destroy` finished: $1 resource(s) deleted, and the state file is now empty.'],

    // ---- errors ----
    [/^╷$/, 'The top of the box Terraform draws around an error or warning.'],
    [/^╵$/, 'The bottom of the error box.'],
    [/^│ ?$/, 'A blank line inside the error box.'],
    [/^│ The following dependency selections recorded in the lock file are inconsistent with the current configuration:$/, 'The lock file does not cover a provider the code needs: it was never installed in this folder.'],
    [/^│\s+- provider (\S+): required by this configuration but no version is selected$/, 'The code requires `$1`, but `init` never picked (or installed) a version of it.'],
    [/^│ To make the initial dependency selections that will initialize the dependency lock file, run:$/, 'The fix is on the next line.'],
    [/^│\s+terraform init$/, 'Run `terraform init`: it installs the providers and writes the lock file.'],
    [/^No instance found for the given address!$/, 'The state has no resource with that address. List the real addresses with `terraform state list` (in this lab they start with `pretend_`).'],
    [/^This command requires that the address references one specific instance\.$/, 'Part of the error: the address must name one resource from `terraform state list`.'],
    [/^To view the available instances, use "terraform state list"\. Please modify$/, 'Part of the error: run `terraform state list` to see valid addresses.'],
    [/^the address to reference a specific instance\.$/, 'Part of the error: then retry with one of those addresses.'],
    [/^No state file was found!$/, 'There is no state file yet: nothing has been applied in this folder, so Terraform tracks nothing.'],
    [/^State management commands require a state file\. Run this command$/, 'Part of the error: `terraform state` needs a state file, which the first `apply` creates.'],
    [/^in a directory where Terraform has been run or use the -state flag$/, 'Part of the error: run it in the folder you applied from, or point at a state file with `-state`.'],
    [/^to point the command to a specific state location\.$/, 'Part of the error message about the missing state file.'],
    [/^selections it made above\. Include this file in your version control repository$/, 'The lock file paragraph: commit `.terraform.lock.hcl` to git.'],
    [/^so that Terraform can guarantee to make the same selections by default when$/, 'With the lock file in git, everyone and every CI run get the same provider versions.'],
    [/^you run "terraform init" in the future\.$/, 'The end of the lock file paragraph.'],
    [/^You may now begin working with Terraform\. Try running "terraform plan" to see$/, '`init` is done; the usual next step is `terraform plan`.'],
    [/^any changes that are required for your infrastructure\. All Terraform commands$/, 'Part of the message after a successful `init`: `plan` will show what would change.'],
    [/^should now work\.$/, 'The end of the message after a successful `init`.'],
    [/^│ Error: Inconsistent dependency lock file$/, 'The lock file does not match the configuration: a required provider is not installed yet. Run `terraform init`.'],
    [/^│ The provider (\S+) is not installed\. Run "terraform init"\.$/, 'No plugin for `$1` is installed in this folder. `terraform init` downloads it.'],
    [/^│ Error: required provider is not installed\. Run terraform init first\.$/, 'Terraform needs its provider plugin before it can plan or apply. Run `terraform init`.'],
    [/^│ Error: Invalid value for variable$/, 'A variable got a value its `validation` block rejects. Terraform stops before planning anything.'],
    [/^│ The (\w+) must be (.+)\.$/, 'The validation message the module author wrote for the variable `$1`: only $2 are allowed. Fix it with `-var` or in the `.tfvars` file.'],
    [/^No instance found for the given address: (\S+)$/, 'The state has no resource called `$1`. List the real addresses with `terraform state list` (nothing is listed until you apply).'],
    [/^No state\. Nothing has been applied yet\.$/, 'There is no state file yet, so Terraform tracks no resources. `terraform apply` creates it.'],
  ],
};
