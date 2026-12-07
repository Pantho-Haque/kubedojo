import { KEYS, SH, Term, Viz, checks, store } from "./engine-EJyEUFKm.js";
/* empty css               */
import { useEffect, useRef } from "react";
import { jsx, jsxs } from "react/jsx-runtime";
//#region src/linux/lessons.js
var MODULES = [];
var LESSONS = [];
var module_ = (n, title, desc) => MODULES.push({
	n,
	title,
	desc
});
var lesson = (o) => LESSONS.push(o);
module_("1", "Land on any machine", "Work out where you are, what shell you have, and how to get into a pod — even one with no shell.");
module_("2", "Files, permissions & editing", "Read the filesystem map, fix \"Permission denied\" for the right reason, use sudo safely and edit files with vi.");
module_("3", "Text is the API", "Chain small tools with pipes and redirects to answer real questions from logs.");
module_("4", "Processes & services", "Find what is eating the CPU, send the right signal, and fix a failing systemd service.");
module_("5", "Disk, memory & network", "Solve a full disk, read memory limits in a pod, and tell \"refused\" from \"timed out\" from \"no such name\".");
module_("6", "Automate it", "Write shell scripts that fail loudly instead of silently.");
lesson({
	id: "where-am-i",
	mod: "1",
	title: "Where am I? Read any box in 30 seconds",
	mins: 7,
	goal: "tell who you are, which OS and shell you have, and whether you are on a VM or inside a container.",
	steps: [
		{
			t: "read",
			h: "You just got a shell. Now what?",
			body: "Someone hands you a login: an incident at 3 a.m., a pod that keeps restarting, a VM nobody has touched in a year. Before you change anything, spend 30 seconds answering four questions.\n\n- **Who am I?** A normal user or root? Which groups?\n- **What machine is this?** Which OS and version?\n- **Which shell?** zsh, bash, or busybox `sh`?\n- **VM or container?** That decides which tools and fixes even make sense.",
			analogy: "A pilot walks around the plane before take-off. These commands are your walk-around: cheap, read-only, and they stop you from doing the right thing on the wrong machine.",
			code: "$ whoami\n$ id\n$ hostname\n$ cat /etc/os-release\n$ echo $SHELL\n$ ps -p $$"
		},
		{
			t: "viz",
			h: "How the shell finds out who and where you are",
			body: "Every one of these answers comes from a file or from the kernel. Nothing is magic.",
			size: [760, 330],
			nodes: { you: {
				x: 90,
				y: 165,
				label: "you",
				sub: "keyboard",
				kind: "a",
				shape: "pill",
				w: 110
			} },
			frames: [
				{
					cap: "You type a command. The **shell** (here zsh) is just a program reading your keystrokes.",
					do: [
						[
							"add",
							"sh",
							{
								x: 300,
								y: 165,
								label: "zsh",
								sub: "PID 2300",
								kind: "b"
							}
						],
						[
							"link",
							"you",
							"sh"
						],
						[
							"send",
							"you",
							"sh",
							"whoami"
						]
					]
				},
				{
					cap: "`whoami` and `id` ask the kernel for your **user ID** (uid 1000), then look the name up in `/etc/passwd`.",
					do: [
						[
							"add",
							"k",
							{
								x: 560,
								y: 70,
								label: "kernel",
								sub: "uid=1000",
								kind: "n"
							}
						],
						[
							"add",
							"pw",
							{
								x: 560,
								y: 165,
								label: "/etc/passwd",
								sub: "1000 → deploy",
								kind: "d",
								w: 140
							}
						],
						[
							"link",
							"sh",
							"k"
						],
						[
							"link",
							"sh",
							"pw"
						],
						[
							"send",
							"sh",
							"k",
							"uid?"
						],
						[
							"send",
							"sh",
							"pw",
							"name?"
						]
					]
				},
				{
					cap: "`cat /etc/os-release` reads a plain text file that every modern distro ships. It names the distro and version.",
					do: [
						[
							"add",
							"os",
							{
								x: 560,
								y: 260,
								label: "/etc/os-release",
								sub: "Ubuntu 24.04",
								kind: "d",
								w: 150
							}
						],
						[
							"link",
							"sh",
							"os"
						],
						[
							"send",
							"sh",
							"os",
							"read"
						]
					]
				},
				{
					cap: "Inside a **container**, the first process (PID 1) is the app itself. On a VM, PID 1 is an init system like systemd.",
					do: [
						[
							"add",
							"p1",
							{
								x: 300,
								y: 285,
								label: "PID 1",
								sub: "systemd (a VM)",
								kind: "c",
								w: 130
							}
						],
						[
							"link",
							"sh",
							"p1",
							{
								dash: true,
								label: "ps -p 1"
							}
						],
						[
							"note",
							"p1",
							"the best container clue"
						]
					]
				},
				{
					cap: "Pods also get `KUBERNETES_SERVICE_HOST` in their environment and a service-account token under `/run/secrets`.",
					do: [
						[
							"set",
							"p1",
							{
								sub: "node server.js (a pod)",
								state: "active"
							}
						],
						[
							"add",
							"env",
							{
								x: 300,
								y: 55,
								label: "env",
								sub: "KUBERNETES_SERVICE_HOST",
								kind: "e",
								w: 190
							}
						],
						[
							"link",
							"sh",
							"env",
							{ dash: true }
						]
					]
				}
			],
			predict: {
				at: 4,
				q: "You are inside a pod running a Node app. What will `cat /proc/1/cmdline` show?",
				options: [
					"`/sbin/init`",
					"`node server.js`",
					"`-zsh`"
				],
				answer: 1,
				why: "A container starts with exactly one process: whatever the image's CMD says. There is no init system, so PID 1 is the app."
			}
		},
		{
			t: "try",
			h: "Walk around web-01",
			body: "You are `deploy` on a VM called web-01. Click any command to put it in the terminal, or type it yourself.",
			tasks: [
				{
					text: "Find out who you are and which groups you are in with `id`.",
					cmd: "id",
					check: (H) => H.ran(/^\s*id(\s|$)/, {
						host: "web-01",
						ok: true
					}),
					hint: "Being in the `sudo` group means you can run commands as root later."
				},
				{
					text: "Read which Linux distribution this is.",
					cmd: "cat /etc/os-release",
					check: (H) => H.ran(/os-release/, { ok: true }) || H.ran(/^\s*(lsb_release|hostnamectl)/, { ok: true }),
					hint: "`cat /etc/os-release` works on almost every distro, including Alpine and Debian."
				},
				{
					text: "Print the kernel version and CPU type with `uname -a`.",
					cmd: "uname -a",
					check: (H) => H.ran(/^\s*uname\s+(-a|-r|-m|-sr)/, { ok: true })
				},
				{
					text: "Confirm which shell you are typing into: look at PID `$$` (your own shell).",
					cmd: "ps -p $$",
					check: (H) => H.ran(/(ps\s.*\$\$|echo\s+\$0|echo\s+\$SHELL|ZSH_VERSION)/, { ok: true }),
					hint: "`$$` expands to the PID of the current shell. `echo $SHELL` shows your login shell, which may differ from the one you are in."
				}
			]
		},
		{
			t: "quiz",
			q: "`echo $SHELL` prints `/usr/bin/zsh`, but you just typed `bash` to start a new shell. What does `echo $SHELL` print now?",
			options: [
				"`/bin/bash` — it always shows the current shell",
				"`/usr/bin/zsh` — it is your login shell, inherited from the parent",
				"Nothing — bash clears it"
			],
			answer: 1,
			why: "`$SHELL` is an environment variable set at login from `/etc/passwd`. Child shells inherit it. To see the shell you are really in, use `ps -p $$` or `echo $0`.",
			whyNot: {
				0: "That is the common belief. `$SHELL` is set once at login and copied to children, so it does not change when you start bash.",
				2: "bash does not clear inherited environment variables."
			}
		},
		{
			t: "try",
			h: "Now spot a container",
			body: "Jump into the `api` pod, ask the same questions, and compare. Leave with `exit`.",
			tasks: [
				{
					text: "Open a shell in the api pod: `kubectl exec -it api-6f7d9c-x2k -- sh`",
					cmd: "kubectl exec -it api-6f7d9c-x2k -- sh",
					check: (H) => H.ev.some((e) => e.hostAfter.startsWith("api")),
					hint: "Using `bash` instead of `sh` fails: Alpine images do not ship bash."
				},
				{
					text: "Show that PID 1 here is the app, not an init system.",
					cmd: "cat /proc/1/cmdline; echo",
					check: (H) => H.ran(/(\/proc\/1\/|ps)/, {
						host: "api",
						ok: true
					})
				},
				{
					text: "Find the Kubernetes clue in the environment.",
					cmd: "env | grep KUBERNETES",
					check: (H) => H.out(/KUBERNETES_SERVICE_HOST/, { host: "api" }),
					hint: "`env` lists exported variables. Pipe it into `grep KUBERNETES`."
				},
				{
					text: "Go back to the VM with `exit`.",
					cmd: "exit",
					check: (H) => H.ran(/^\s*exit/, { host: "api" }) && H.at("web-01")
				}
			]
		},
		{
			t: "recap",
			points: [
				"Start every unknown box with: `id`, `hostname`, `cat /etc/os-release`, `uname -a`, `ps -p $$`.",
				"PID 1 is the best clue: systemd/init means VM or real host; your app means container.",
				"`$SHELL` is your login shell; `$0` or `ps -p $$` is the shell you are actually in.",
				"Pods carry `KUBERNETES_*` variables and a token in `/run/secrets/kubernetes.io/serviceaccount`."
			],
			cheat: [
				["id", "uid, gid and groups (sudo? docker? adm?)"],
				["cat /etc/os-release", "distro name and version"],
				["uname -a", "kernel version and CPU type"],
				["ps -p $$", "which shell you are really in"],
				["cat /proc/1/cmdline; echo", "what PID 1 is (app → container)"],
				["env | grep KUBERNETES", "am I in a Kubernetes pod?"]
			]
		}
	]
});
lesson({
	id: "zsh-home",
	mod: "1",
	title: "Your shell is a program: zsh, ~/.zshrc and friends",
	mins: 8,
	goal: "read and change your ~/.zshrc, reload it, and use history, Tab, cd - and globs to type half as much.",
	steps: [
		{
			t: "read",
			h: "Why does `ll` work here but not on the other box?",
			body: "On web-01 you type `ll` and get a long listing. In a pod, the same `ll` says \"not found\". Nothing is broken. `ll` is not a program at all. It is an **alias**, a nickname your shell learned from a file when it started.\n\nThe **shell** is just a program that reads what you type and starts other programs. Each box in this dojo has a different one:\n\n- **web-01 (VM):** zsh, configured by `~/.zshrc`\n- **worker pod (Debian):** bash\n- **api pod (Alpine):** busybox `sh` (ash), small and plain\n- **payments pod (distroless):** no shell at all",
			analogy: "The shell is a receptionist. `~/.zshrc` is the note they read every morning: \"when someone says ll, they mean ls -lah\". A new receptionist (a new shell) reads the note again. One who is already at the desk does not, unless you tell them to.",
			code: "$ cat ~/.zshrc\n$ alias\n$ type ll\n$ echo $PROMPT"
		},
		{
			t: "viz",
			h: "What zsh does when it starts, and when you type an alias",
			size: [760, 330],
			nodes: { you: {
				x: 90,
				y: 165,
				label: "you",
				sub: "ssh login",
				kind: "a",
				shape: "pill",
				w: 110
			} },
			frames: [
				{
					cap: "You log in. sshd starts your login shell, **zsh**, as a new process.",
					do: [
						[
							"add",
							"zsh",
							{
								x: 330,
								y: 165,
								label: "zsh",
								sub: "PID 2300",
								kind: "b"
							}
						],
						[
							"link",
							"you",
							"zsh"
						],
						[
							"send",
							"you",
							"zsh",
							"login"
						]
					]
				},
				{
					cap: "Before showing a prompt, zsh reads `~/.zshrc` line by line, top to bottom.",
					do: [
						[
							"add",
							"rc",
							{
								x: 330,
								y: 55,
								label: "~/.zshrc",
								sub: "plain text",
								kind: "d"
							}
						],
						[
							"link",
							"rc",
							"zsh"
						],
						[
							"send",
							"rc",
							"zsh",
							"read"
						]
					]
				},
				{
					cap: "Each line runs like a command. The `alias` lines fill a table; `PROMPT=` and `export` lines set variables.",
					do: [
						[
							"add",
							"al",
							{
								x: 620,
								y: 110,
								label: "aliases",
								sub: "ll kc ports",
								kind: "c",
								w: 130
							}
						],
						[
							"add",
							"vars",
							{
								x: 620,
								y: 220,
								label: "variables",
								sub: "PROMPT PATH",
								kind: "c",
								w: 130
							}
						],
						[
							"link",
							"zsh",
							"al"
						],
						[
							"link",
							"zsh",
							"vars"
						]
					]
				},
				{
					cap: "Now zsh draws the prompt from `PROMPT`: `%n` is the user, `%m` the host, `%1~` the folder, `%#` is `%` (or `#` for root).",
					do: [[
						"add",
						"pr",
						{
							x: 330,
							y: 280,
							label: "deploy@web-01 ~ %",
							kind: "n",
							shape: "term",
							w: 190
						}
					], [
						"link",
						"vars",
						"pr",
						{ dash: true }
					]]
				},
				{
					cap: "You type `ll app`. zsh checks the first word against its alias table **before** it looks for a program.",
					do: [
						[
							"send",
							"you",
							"zsh",
							"ll app"
						],
						[
							"send",
							"zsh",
							"al",
							"ll?"
						],
						[
							"set",
							"al",
							{ state: "active" }
						]
					]
				},
				{
					cap: "The alias swaps the word: zsh now runs the real program `ls -lah app`. The `ls` program never sees the word `ll`.",
					do: [
						[
							"set",
							"al",
							{
								state: "ok",
								sub: "ll → ls -lah"
							}
						],
						[
							"add",
							"ls",
							{
								x: 620,
								y: 300,
								label: "ls -lah app",
								sub: "new process",
								kind: "b",
								w: 140
							}
						],
						[
							"link",
							"zsh",
							"ls"
						]
					]
				},
				{
					cap: "Later you append a new alias to `~/.zshrc`. The **running** zsh does not notice: it read the file only once, at start.",
					do: [[
						"set",
						"rc",
						{
							sub: "+ alias logs",
							state: "warn"
						}
					], [
						"note",
						"rc",
						"changed on disk"
					]]
				},
				{
					cap: "`source ~/.zshrc` tells this shell to read the file again, so the new alias works right away.",
					do: [
						[
							"set",
							"rc",
							{ state: "ok" }
						],
						[
							"send",
							"rc",
							"zsh",
							"source"
						],
						[
							"set",
							"al",
							{ sub: "ll kc ports logs" }
						]
					]
				}
			],
			predict: {
				at: 7,
				q: "You added `alias logs='cd /var/log'` to `~/.zshrc` and saved it. You type `logs` in the same terminal. What happens?",
				options: [
					"It works: the file is saved",
					"`zsh: command not found: logs`",
					"zsh asks you to restart"
				],
				answer: 1,
				why: "zsh read `~/.zshrc` when it started. A saved change sits on disk until you `source ~/.zshrc` or open a new shell."
			}
		},
		{
			t: "try",
			h: "Make zsh yours",
			body: "You are `deploy` on web-01. Look at the config, then teach the shell a new word.",
			tasks: [
				{
					text: "Read your shell config with `cat ~/.zshrc`. Spot the `alias` lines and the `PROMPT=` line.",
					cmd: "cat ~/.zshrc",
					check: (H) => H.ran(/^\s*(cat|less|more|head|vi|view)\s+.*\.zshrc/, {
						host: "web-01",
						ok: true
					})
				},
				{
					text: "Ask what `ll` really is with `type ll`.",
					cmd: "type ll",
					check: (H) => H.ran(/^\s*(type|which|alias)\s+ll\b/, {
						host: "web-01",
						ok: true
					}),
					hint: "`type` shows whether a word is an alias, a builtin, a function or a program file."
				},
				{
					text: "Add `alias logs='cd /var/log'` to the end of `~/.zshrc`, reload it with `source ~/.zshrc`, then run `logs`.",
					cmd: "echo \"alias logs='cd /var/log'\" >> ~/.zshrc\nsource ~/.zshrc\nlogs",
					check: (H) => H.ran(/^\s*(source|\.)\s+\S*zshrc/, {
						host: "web-01",
						ok: true
					}) && H.ran(/^\s*logs\s*$/, {
						host: "web-01",
						ok: true
					}),
					hint: "Use `>>` (append), not `>` (which would wipe the whole file). Then `source ~/.zshrc`."
				},
				{
					text: "Jump back to the folder you were in before with `cd -`.",
					cmd: "cd -",
					check: (H) => H.ran(/^\s*cd\s+-\s*$/, {
						host: "web-01",
						ok: true
					}),
					hint: "`cd -` swaps between the current and the previous folder. Run it twice to flip back."
				}
			]
		},
		{
			t: "quiz",
			q: "You add a line to `~/.zshrc`, save it, and type the new alias in the same terminal. It says `command not found`. Why?",
			options: [
				"The alias syntax is wrong",
				"The running shell read `~/.zshrc` when it started; run `source ~/.zshrc`",
				"Aliases only work after a reboot",
				"zsh ignores files that start with a dot"
			],
			answer: 1,
			why: "Config files are read once, at shell start. `source ~/.zshrc` (or opening a new terminal) loads the change into the shell you are using.",
			whyNot: {
				0: "It might be, but a correct line fails the same way until the shell rereads the file.",
				2: "A reboot is never needed. Any new zsh reads the file; so does `source`.",
				3: "Dot only hides the file from plain `ls`. zsh reads `~/.zshrc` on purpose."
			}
		},
		{
			t: "try",
			h: "Type less: history and globs",
			body: "Press ↑ to walk back through history and Tab to complete names. Two zsh tricks: `!!` repeats the last command, and a double star, as in `ls ~/**/*.py`, searches every folder below.",
			tasks: [
				{
					text: "Run `ls /var`, then repeat it exactly with `!!`.",
					cmd: "ls /var\n!!",
					check: (H) => H.ev.some((e, i) => i > 0 && e.h === "web-01" && /^\s*ls\b/.test(e.line) && e.line === H.ev[i - 1].line && e.code === 0),
					hint: "zsh prints the expanded command before it runs it, so you can see what `!!` became."
				},
				{
					text: "List every Python file under your home, at any depth, with `ls ~/**/*.py`.",
					cmd: "ls ~/**/*.py",
					check: (H) => H.ran(/\*\*\//, {
						host: "web-01",
						ok: true
					}),
					hint: "The double star means \"this folder and every folder below it\". bash needs `shopt -s globstar` for this; zsh has it built in."
				},
				{
					text: "Ask for files that do not exist: `ls *.nope`. Read the zsh error.",
					cmd: "ls *.nope",
					check: (H) => H.err(/no matches found/),
					hint: "zsh refuses to run a command whose glob matched nothing. bash would pass the text `*.nope` to ls instead."
				},
				{
					text: "Show your numbered command history with `history`.",
					cmd: "history",
					check: (H) => H.ran(/^\s*history\b/, { ok: true })
				}
			]
		},
		{
			t: "quiz",
			q: "In an empty folder you run `rm *.log`. What does zsh do, and what does bash do?",
			options: [
				"Both delete nothing and print nothing",
				"zsh: `no matches found: *.log` and rm never runs. bash runs `rm '*.log'`, so rm complains it cannot find a file named `*.log`",
				"Both delete every file in the folder",
				"zsh deletes the folder"
			],
			answer: 1,
			why: "zsh treats a glob that matches nothing as an error and stops. bash (and busybox sh) leave the pattern as plain text and hand it to the program. The same script can behave differently in the two shells.",
			whyNot: {
				0: "Both print an error, from different places: zsh from the shell, bash from rm.",
				2: "`*.log` only matches names ending in .log. It never matches every file.",
				3: "rm without -r never removes folders, and nothing matched anyway."
			}
		},
		{
			t: "recap",
			points: [
				"A shell is a program. VM: zsh. Debian pods: bash. Alpine pods: busybox `sh`. Distroless pods: none.",
				"`~/.zshrc` is read once when zsh starts. After editing it, run `source ~/.zshrc`.",
				"Aliases are swapped in before anything runs: `type ll` shows what you really get.",
				"`!!` repeats, `!$` reuses the last argument, `cd -` flips folders, ↑ and Tab save typing.",
				"zsh `ls ~/**/*.py` searches every level; a glob that matches nothing is an error in zsh but plain text in bash."
			],
			cheat: [
				["cat ~/.zshrc", "see your shell config"],
				["source ~/.zshrc", "reload it into this shell"],
				["type ll", "alias, builtin or program?"],
				["alias", "list all aliases"],
				["history", "numbered past commands"],
				["cd -", "back to the previous folder"],
				["ls ~/**/*.py", "zsh recursive glob"],
				["echo $PROMPT", "how the prompt is built"]
			]
		}
	]
});
lesson({
	id: "hop-into-pods",
	mod: "1",
	title: "Hopping in: kubectl exec, missing tools and distroless",
	mins: 9,
	goal: "open a shell inside any pod, work around missing tools, and debug a pod that has no shell at all.",
	steps: [
		{
			t: "read",
			h: "You cannot ssh into a pod",
			body: "The api pod returns errors and you want to look inside. There is no ssh server in a container and no password. Instead you ask Kubernetes to start a program **inside** the running container:\n\n`kubectl exec -it api-6f7d9c-x2k -- sh`\n\nThen the surprises start. Alpine images have no `bash`. Slim Debian images have bash but no `ps`, `ip`, `curl` or `vi`. Distroless images have no shell at all. You need a plan for each.",
			analogy: "A container is a sealed room with only the furniture the image builder packed. `kubectl exec` slides one more tool under the door, but only one that is already inside the room.",
			code: "$ kubectl get pods\n$ kubectl exec -it api-6f7d9c-x2k -- sh\n# -i keeps stdin open, -t gives you a terminal, -- ends kubectl's own options"
		},
		{
			t: "viz",
			h: "What really happens on kubectl exec",
			size: [760, 330],
			nodes: { you: {
				x: 90,
				y: 60,
				label: "kubectl",
				sub: "on web-01",
				kind: "a",
				w: 120
			} },
			frames: [
				{
					cap: "You run `kubectl exec -it api-6f7d9c-x2k -- sh`. kubectl sends the request over HTTPS to the cluster's **API server**.",
					do: [
						[
							"add",
							"api",
							{
								x: 320,
								y: 60,
								label: "API server",
								sub: "checks RBAC",
								kind: "b",
								w: 130
							}
						],
						[
							"link",
							"you",
							"api"
						],
						[
							"send",
							"you",
							"api",
							"exec sh"
						]
					]
				},
				{
					cap: "The API server checks that you are allowed, then forwards the request to the **kubelet** on the node running the pod.",
					do: [
						[
							"add",
							"kl",
							{
								x: 590,
								y: 60,
								label: "kubelet",
								sub: "gke-pool-1-a1",
								kind: "c",
								w: 130
							}
						],
						[
							"link",
							"api",
							"kl"
						],
						[
							"send",
							"api",
							"kl",
							"exec"
						]
					]
				},
				{
					cap: "The kubelet asks the **container runtime** (containerd) to start `sh` in the existing container.",
					do: [
						[
							"add",
							"rt",
							{
								x: 590,
								y: 165,
								label: "containerd",
								sub: "runtime",
								kind: "c",
								w: 130
							}
						],
						[
							"link",
							"kl",
							"rt"
						],
						[
							"add",
							"pod",
							{
								x: 380,
								y: 270,
								label: "pod api · container api",
								shape: "group",
								w: 420,
								h: 110
							}
						]
					]
				},
				{
					cap: "The container is already running its app as PID 1. It has its own files, its own process list and its own network.",
					do: [[
						"add",
						"p1",
						{
							x: 270,
							y: 285,
							label: "PID 1",
							sub: "node server.js",
							kind: "n",
							w: 140
						}
					], [
						"set",
						"pod",
						{ label: "pod api · container api" }
					]]
				},
				{
					cap: "The runtime starts `sh` as a **new process inside the same container**: same files, same PID 1, same IP. Nothing is copied.",
					do: [
						[
							"add",
							"sh",
							{
								x: 490,
								y: 285,
								label: "sh",
								sub: "PID 40",
								kind: "b",
								state: "active"
							}
						],
						[
							"link",
							"rt",
							"sh"
						],
						[
							"send",
							"rt",
							"sh",
							"start"
						]
					]
				},
				{
					cap: "Your keystrokes and its output stream both ways through kubelet and API server. `exit` ends only `sh`; the app keeps running.",
					do: [
						[
							"send",
							"you",
							"api",
							"keys"
						],
						[
							"send",
							"api",
							"kl",
							"keys"
						],
						[
							"send",
							"rt",
							"sh",
							"keys"
						]
					]
				},
				{
					cap: "In a **distroless** pod the image has no `sh` file. The runtime cannot start it: `executable file not found`, exit code 126.",
					do: [
						[
							"set",
							"p1",
							{ sub: "/payments" }
						],
						[
							"set",
							"sh",
							{
								state: "bad",
								sub: "not found"
							}
						],
						[
							"set",
							"pod",
							{ label: "pod payments · distroless" }
						]
					]
				},
				{
					cap: "`kubectl debug --image=busybox --target=payments` adds a temporary **debug container** that brings its own shell and shares the app's process list.",
					do: [[
						"set",
						"sh",
						{
							label: "busybox sh",
							sub: "ephemeral",
							state: "ok",
							w: 130
						}
					], [
						"note",
						"sh",
						"sees PID 1 /payments"
					]]
				}
			],
			predict: {
				at: 4,
				q: "Does `kubectl exec` start a new container, or a new process in the existing one?",
				options: [
					"A new container, copied from the image",
					"A new process inside the existing container",
					"It logs in over ssh"
				],
				answer: 1,
				why: "exec adds one process to the running container. That is why you see the app's live files and its PID 1, and why only tools already in the image can run."
			}
		},
		{
			t: "try",
			h: "Into the Alpine (busybox) pod",
			body: "Start on web-01. The api pod runs Alpine Linux: busybox tools, `sh` not bash, and you are root inside it.",
			tasks: [
				{
					text: "List the pods with `kubectl get pods` (or the alias `kc get pods`).",
					cmd: "kubectl get pods",
					check: (H) => H.ran(/^\s*(kubectl|kc|k)\s+get\s+(po|pods)\b/, {
						host: "web-01",
						ok: true
					})
				},
				{
					text: "Try to open **bash** in the api pod and read the error.",
					cmd: "kubectl exec -it api-6f7d9c-x2k -- bash",
					check: (H) => H.ran(/exec\s.*api.*--\s*bash/, {
						host: "web-01",
						code: 126
					}),
					hint: "Exit code 126 means \"found the request but could not run it\". Here: there is no bash file in the image."
				},
				{
					text: "Open `sh` instead, then check which download tools exist with `which curl wget`.",
					cmd: "kubectl exec -it api-6f7d9c-x2k -- sh\nwhich curl wget",
					check: (H) => H.ran(/^\s*(which|command\s+-v|type)\b.*(curl|wget)/, { host: "api" }),
					hint: "busybox ships `wget` but not `curl`. `wget -qO- api` prints a page to the terminal."
				},
				{
					text: "You are root here, so install curl with `apk add curl`, then fetch `curl -s api`.",
					cmd: "apk add curl\ncurl -s api",
					check: (H) => H.ran(/^\s*apk\s+add\b.*curl/, {
						host: "api",
						ok: true
					}) && H.ran(/^\s*curl\b/, {
						host: "api",
						ok: true
					}),
					hint: "This only lasts until the pod restarts. The container's files come back from the image each time."
				},
				{
					text: "Leave the pod with `exit`.",
					cmd: "exit",
					check: (H) => H.ran(/^\s*exit\b/, { host: "api" }) && H.at("web-01")
				}
			]
		},
		{
			t: "quiz",
			q: "You ran `apk add curl` inside the api pod. Kubernetes restarts the pod an hour later. Is curl still there?",
			options: [
				"Yes, packages stay installed",
				"No: a restarted container starts again from the image, so changes made inside are lost",
				"Only if you ran it as root",
				"Yes, but only on the same node"
			],
			answer: 1,
			why: "A container's writable layer is thrown away when it is replaced. To keep a tool, add it to the Dockerfile, or bring it with `kubectl debug --image=…`.",
			whyNot: {
				0: "That is how a VM behaves. A container is rebuilt from its image every time it starts.",
				2: "Root lets you install now. It does not make the change survive a restart.",
				3: "The node does not matter. The new container starts from the clean image wherever it runs."
			}
		},
		{
			t: "try",
			h: "No ps, no curl, no shell: work around it",
			body: "The worker pod is Debian slim running as a normal user (uid 1000). The payments pod is distroless. Start on web-01.",
			tasks: [
				{
					text: "Open bash in the worker pod and try `ps`.",
					cmd: "kubectl exec -it worker-5c8b4-q9z -- bash\nps",
					check: (H) => H.err(/ps: command not found/, { host: "worker" }),
					hint: "Slim images leave out procps, so there is no `ps`, `top` or `free`."
				},
				{
					text: "Read what PID 1 is straight from the kernel: `cat /proc/1/cmdline; echo`.",
					cmd: "cat /proc/1/cmdline; echo",
					check: (H) => H.ran(/\/proc\/1\//, {
						host: "worker",
						ok: true
					}),
					hint: "`ps` only reads `/proc` for you. `ls /proc` lists every PID as a folder."
				},
				{
					text: "No curl? Python is in the image. Fetch the api service with a one-liner.",
					cmd: "python3 -c \"import urllib.request; print(urllib.request.urlopen('http://api').read().decode())\"",
					check: (H) => H.ran(/python3?\s+-c/, {
						host: "worker",
						ok: true
					}),
					hint: "Use whatever language runtime the image has: python3, node, perl or bash `/dev/tcp`."
				},
				{
					text: "Go back to web-01 and debug the distroless payments pod with a busybox debug container, then run `ps`.",
					cmd: "exit\nkubectl debug -it payments-7b9f-m4t --image=busybox --target=payments\nps",
					check: (H) => H.ran(/^\s*ps\b/, {
						host: "payments",
						ok: true
					}),
					hint: "First see it fail: `kubectl exec -it payments-7b9f-m4t -- sh`. Then use `kubectl debug … --target=payments` so you share its process list."
				},
				{
					text: "Leave the debug container with `exit`.",
					cmd: "exit",
					check: (H) => H.ran(/^\s*exit\b/, { host: "payments" }) && H.at("web-01")
				}
			]
		},
		{
			t: "quiz",
			q: "In the worker pod, `apt-get install procps` fails with `are you root?`. What is the best next step?",
			options: [
				"Run `sudo apt-get install procps`",
				"Read `/proc` directly, or use `kubectl debug` with an image that has the tools",
				"Run `chmod 777 /var/lib/dpkg`",
				"Delete the pod so it comes back as root"
			],
			answer: 1,
			why: "The pod runs as uid 1000 on purpose, and installs would vanish on restart anyway. `/proc` gives you the same data `ps` uses, and a debug container brings any tools you need without changing the app.",
			whyNot: {
				0: "There is no sudo in the image, and you have no root password.",
				2: "Only root can chmod files root owns, and loosening permissions in production is the wrong fix.",
				3: "The pod comes back with the same securityContext: still uid 1000."
			}
		},
		{
			t: "recap",
			points: [
				"`kubectl exec -it POD -- sh` starts a new process inside the running container. It is not ssh and not a new container.",
				"Alpine/busybox: use `sh`, not bash. Exit code 126 + `executable file not found` means the program is not in the image.",
				"Missing tools? Read `/proc` (`/proc/1/cmdline`, `/proc/net/tcp`), or use python3/node/bash one-liners.",
				"Installs inside a container (`apk add`) vanish on restart; non-root pods cannot install at all.",
				"No shell (distroless): `kubectl debug -it POD --image=busybox --target=CONTAINER`."
			],
			cheat: [
				["kubectl get pods", "list pods in this namespace"],
				["kubectl exec -it api-6f7d9c-x2k -- sh", "shell inside a pod"],
				["kubectl exec api-6f7d9c-x2k -- env", "run one command, no shell"],
				["cat /proc/1/cmdline; echo", "PID 1 without ps"],
				["cat /proc/net/tcp", "listening ports without ss"],
				["kubectl debug -it payments-7b9f-m4t --image=busybox --target=payments", "shell for a distroless pod"],
				["exit", "leave one level"]
			]
		}
	]
});
lesson({
	id: "fs-map",
	mod: "2",
	title: "The filesystem map: where things live",
	mins: 8,
	goal: "find config, logs, programs and live kernel data on any Linux box, and follow symlinks to where files really are.",
	steps: [
		{
			t: "read",
			h: "Where is the nginx config? Where do the logs go?",
			body: "Every Linux box hangs everything off one tree that starts at `/`. The layout is a standard (the Filesystem Hierarchy Standard), so once you know it you can find things on a machine you have never seen.\n\n- `/etc`: config files (nginx, ssh, users)\n- `/var/log`: logs. `/var` is data that changes\n- `/home/<user>` and `/root`: personal files\n- `/tmp`: scratch space anyone can write\n- `/usr/bin`: programs. `/opt`: add-on software\n- `/proc` and `/sys`: not on disk at all. The kernel makes them up live",
			analogy: "It is a hotel with the same floor plan in every city: config at the front desk (`/etc`), the logbook in the back office (`/var/log`), guests in their rooms (`/home`).",
			code: "$ ls /\n$ ls -la /etc/nginx\n$ ls -lh /var/log\n$ cat /proc/loadavg"
		},
		{
			t: "viz",
			h: "The tree from /",
			size: [760, 330],
			nodes: { root: {
				x: 380,
				y: 45,
				label: "/",
				sub: "root of the tree",
				kind: "a",
				w: 130
			} },
			frames: [
				{
					cap: "Everything starts at `/`. **/etc** holds config: `/etc/nginx/nginx.conf`, `/etc/passwd`, `/etc/hosts`.",
					do: [
						[
							"add",
							"etc",
							{
								x: 75,
								y: 150,
								label: "/etc",
								sub: "config",
								kind: "d"
							}
						],
						[
							"link",
							"root",
							"etc"
						],
						[
							"set",
							"etc",
							{ state: "active" }
						]
					]
				},
				{
					cap: "**/var** is data that changes. `/var/log` is the first place to look when something breaks.",
					do: [
						[
							"add",
							"var",
							{
								x: 200,
								y: 150,
								label: "/var",
								sub: "changing data",
								kind: "d"
							}
						],
						[
							"add",
							"vlog",
							{
								x: 200,
								y: 265,
								label: "/var/log",
								sub: "nginx, app",
								kind: "d"
							}
						],
						[
							"link",
							"root",
							"var"
						],
						[
							"link",
							"var",
							"vlog"
						]
					]
				},
				{
					cap: "**/home/deploy** is your home (`~`). **/tmp** is shared scratch space: mode 1777, the `t` is the sticky bit.",
					do: [
						[
							"add",
							"home",
							{
								x: 325,
								y: 150,
								label: "/home",
								sub: "your files",
								kind: "c"
							}
						],
						[
							"add",
							"tmp",
							{
								x: 450,
								y: 150,
								label: "/tmp",
								sub: "drwxrwxrwt",
								kind: "c"
							}
						],
						[
							"link",
							"root",
							"home"
						],
						[
							"link",
							"root",
							"tmp"
						]
					]
				},
				{
					cap: "Programs live in **/usr/bin**. That is where `ls`, `grep` and `python3` sit.",
					do: [
						[
							"add",
							"usr",
							{
								x: 575,
								y: 150,
								label: "/usr",
								sub: "programs",
								kind: "b"
							}
						],
						[
							"add",
							"ubin",
							{
								x: 575,
								y: 265,
								label: "/usr/bin",
								sub: "ls grep zsh",
								kind: "b"
							}
						],
						[
							"link",
							"root",
							"usr"
						],
						[
							"link",
							"usr",
							"ubin"
						]
					]
				},
				{
					cap: "**/proc** looks like files, but the kernel builds each one at the moment you read it: processes, memory, load.",
					do: [[
						"add",
						"proc",
						{
							x: 695,
							y: 150,
							label: "/proc",
							sub: "live kernel",
							kind: "e"
						}
					], [
						"link",
						"root",
						"proc",
						{ dash: true }
					]]
				},
				{
					cap: "`cat /proc/loadavg` prints the load right now. There is no file on disk; the numbers are made up fresh for every read.",
					do: [[
						"set",
						"proc",
						{
							state: "ok",
							sub: "0 bytes on disk"
						}
					], [
						"note",
						"proc",
						"generated on read"
					]]
				},
				{
					cap: "On modern Ubuntu and Debian, **/bin** is a **symlink**: a tiny file that says \"look in usr/bin instead\".",
					do: [[
						"add",
						"bin",
						{
							x: 450,
							y: 265,
							label: "/bin",
							sub: "-> usr/bin",
							kind: "n"
						}
					], [
						"link",
						"bin",
						"ubin",
						{
							dash: true,
							label: "symlink",
							tone: "acc"
						}
					]]
				},
				{
					cap: "Open `/bin/ls` and the kernel follows the link: you get `/usr/bin/ls`. `readlink -f /bin/ls` shows the real path.",
					do: [
						[
							"send",
							"bin",
							"ubin",
							"follow"
						],
						[
							"set",
							"ubin",
							{ state: "active" }
						],
						[
							"focus",
							"bin",
							"ubin",
							"usr",
							"root"
						]
					]
				}
			],
			predict: {
				at: 5,
				q: "How much disk space does `/proc/loadavg` use?",
				options: [
					"About 4 KB, like any small file",
					"None: the kernel generates it when you read it",
					"It grows a little every second"
				],
				answer: 1,
				why: "`/proc` is a virtual filesystem. `ls -l` shows size 0, yet `cat` prints data. That is why reading `/proc` works even in pods with no tools."
			}
		},
		{
			t: "try",
			h: "Tour web-01",
			body: "Click a command or type it. Watch the Files panel on the right follow you.",
			tasks: [
				{
					text: "List the top of the tree, hidden entries and all, with `ls -la /`.",
					cmd: "ls -la /",
					check: (H) => H.ran(/^\s*ls\s+(-\S+\s+)*\/\s*$/, {
						host: "web-01",
						ok: true
					}),
					hint: "Look for the arrows: `bin -> usr/bin` is a symlink."
				},
				{
					text: "Find every log file under `/var/log` with `find`.",
					cmd: "find /var/log -type f -name \"*.log\"",
					check: (H) => H.ran(/^\s*find\s+\/var\/log\b/, { ok: true }),
					hint: "`-type f` keeps only files, `-name \"*.log\"` matches the name. Quote the pattern so the shell does not expand it first."
				},
				{
					text: "Read a live kernel file: `cat /proc/loadavg`.",
					cmd: "cat /proc/loadavg",
					check: (H) => H.ran(/^\s*cat\s+\/proc\/(loadavg|meminfo|uptime|cpuinfo|version)/, { ok: true })
				},
				{
					text: "Check the mode of `/tmp` with `stat /tmp` and find the 1777.",
					cmd: "stat /tmp",
					check: (H) => H.ran(/^\s*(stat|ls\s+-\S*d\S*)\s+\/tmp\/?\s*$/, { ok: true }),
					hint: "The leading 1 is the sticky bit: anyone may create files in `/tmp`, but only the owner may delete them."
				},
				{
					text: "`tree` is not installed on Ubuntu by default. Try it, install it with `sudo apt install -y tree`, then run `tree ~/app`.",
					cmd: "tree ~/app\nsudo apt install -y tree\ntree ~/app",
					check: (H) => H.ran(/apt(-get)?\s+install\b.*\btree\b/, {
						host: "web-01",
						ok: true
					}) && H.ran(/^\s*tree\b/, {
						host: "web-01",
						ok: true
					}),
					hint: "No tree and no root? `find ~/app` gives the same list, just flat."
				}
			]
		},
		{
			t: "quiz",
			q: "nginx is misbehaving on a box you have never seen. Where do you look first for its config and its logs?",
			options: [
				"`/usr/bin/nginx` and `/home/nginx`",
				"`/etc/nginx/` for config, `/var/log/nginx/` for logs",
				"`/proc/nginx` for both",
				"`/tmp/nginx`"
			],
			answer: 1,
			why: "Config lives under `/etc`, changing data and logs under `/var`. That holds for nginx, ssh, cron and almost every service.",
			whyNot: {
				0: "`/usr/bin/nginx` is the program itself, not its settings. Services rarely have a home folder.",
				2: "`/proc` has one folder per process ID, not per program name, and holds no config.",
				3: "`/tmp` is scratch space and is often wiped at boot."
			}
		},
		{
			t: "try",
			h: "Follow and make symlinks",
			body: "A **symlink** is a pointer to a path. A **hard link** is a second name for the same data, so the data lives until every name is gone.",
			tasks: [
				{
					text: "See that `/bin` is a link with `ls -ld /bin`.",
					cmd: "ls -ld /bin",
					check: (H) => H.ran(/^\s*ls\s+-\S*d\S*\s+\/bin\/?\s*$/, { ok: true }),
					hint: "`-d` shows the link itself instead of what is inside it."
				},
				{
					text: "Resolve the real path of `/bin/ls` with `readlink -f`.",
					cmd: "readlink -f /bin/ls",
					check: (H) => H.ran(/^\s*(readlink\s+-f|realpath)\s/, { ok: true })
				},
				{
					text: "Make a shortcut in your home: `ln -s /var/log/nginx ~/nginx-logs`.",
					cmd: "ln -s /var/log/nginx ~/nginx-logs",
					check: (H) => {
						const n = H.file("web-01", "/home/deploy/nginx-logs");
						return !!n && n.t === "l";
					},
					hint: "Order is `ln -s TARGET LINKNAME`: the thing that exists first, the new name second."
				},
				{
					text: "Walk through it: `cd ~/nginx-logs`, then `pwd -P` shows where you really are. Come home with `cd`.",
					cmd: "cd ~/nginx-logs && pwd -P\ncd",
					check: (H) => H.ran(/pwd\s+-P/, {
						host: "web-01",
						ok: true
					}),
					hint: "Plain `pwd` shows the path you typed; `pwd -P` resolves every symlink."
				}
			]
		},
		{
			t: "quiz",
			q: "You make `ln -s /srv/app/config.yaml ~/cfg`, then someone deletes `/srv/app/config.yaml`. What does `cat ~/cfg` do?",
			options: [
				"Shows the old contents: the link kept a copy",
				"`No such file or directory`: the link still points at a path that is gone",
				"Deletes the link too",
				"Opens an empty file"
			],
			answer: 1,
			why: "A symlink stores only a path. When the target disappears the link is \"dangling\". A hard link (`ln` without -s) would still show the data, because it is another name for the same data.",
			whyNot: {
				0: "That describes a hard link. A symlink holds a path, not the data.",
				2: "Nothing cleans up links automatically. `ls -l` still shows it, pointing at nothing.",
				3: "cat follows the path, finds nothing there, and reports an error."
			}
		},
		{
			t: "recap",
			points: [
				"`/etc` config · `/var/log` logs · `/home` and `/root` homes · `/tmp` scratch (1777) · `/usr/bin` programs · `/opt` add-ons.",
				"`/proc` and `/sys` are generated by the kernel on every read: great when tools are missing.",
				"`ls -la`, `ls -lh`, `ls -lt` and `stat` read a folder; `find PATH -type f -name \"*.log\"` searches it.",
				"Symlinks point to a path (`ln -s TARGET NAME`); `readlink -f` and `pwd -P` show the real location."
			],
			cheat: [
				["ls -la /", "everything at the top, with hidden entries"],
				["ls -lh /var/log", "sizes in K/M/G"],
				["stat /tmp", "mode, owner, size, time"],
				["find /var/log -type f -name \"*.log\"", "search by type and name"],
				["find /etc -maxdepth 1 -name \"*.conf\"", "search one level only"],
				["cat /proc/loadavg", "live kernel data"],
				["ls -ld /bin", "the link itself"],
				["readlink -f /bin/ls", "real path behind links"],
				["ln -s /var/log/nginx ~/nginx-logs", "make a shortcut"]
			]
		}
	]
});
lesson({
	id: "permissions",
	mod: "2",
	title: "Permission denied: reading rwx like a pro",
	mins: 8,
	goal: "read any `ls -l` line, explain exactly why access was refused, and fix it with the smallest chmod.",
	steps: [
		{
			t: "read",
			h: "Your script will not run",
			body: "You pulled a fresh deploy script onto web-01 and ran it:\n\n`./deploy.sh` → `zsh: permission denied: ./deploy.sh`\n\nYou own the file. You can read it. So why does Linux say no? Because \"run\" is its own permission, and nobody turned it on.\n\nEvery file carries 9 switches: **read**, **write**, **execute** for three groups of people: the **owner**, the file's **group**, and **everyone else**. `ls -l` prints them as `-rw-r--r--`.",
			analogy: "A building badge with three columns: the room's owner, the team that shares it, and visitors. The guard checks which column you fall into first, then reads only that column.",
			code: "$ ls -l ~/app/deploy.sh\n-rw-r--r-- 1 deploy deploy 231 Nov 13 09:11 deploy.sh\n# type, then owner rw-, group r--, others r--\n$ stat -c '%a %U %n' ~/app/deploy.sh\n644 deploy /home/deploy/app/deploy.sh"
		},
		{
			t: "read",
			h: "Numbers, letters and folders",
			body: "Each column is a sum: r = 4, w = 2, x = 1. So `rw-` is 6, `r-x` is 5, `---` is 0.\n\n- `644` owner reads and writes, the rest only read (config files)\n- `755` everyone can run it, only the owner edits (scripts, programs)\n- `600` owner only (secrets like `~/app/.env`)\n- `640` owner writes, group reads, others nothing (`/etc/shadow`)\n- `1777` everyone writes, but the **sticky bit** (the `t` in `drwxrwxrwt`) stops you deleting other people's files (`/tmp`)\n\nOn a **folder** the letters mean: r = list names, w = create or delete inside, x = enter it with `cd`.\n\nNew files start from 666 (folders 777) minus your **umask**. With umask `022` you get 644 files and 755 folders.",
			code: "$ chmod u+x deploy.sh     # add execute for the owner\n$ chmod go-w notes.txt    # take write away from group and others\n$ chmod 600 .env          # exact octal: owner read+write only"
		},
		{
			t: "viz",
			h: "How the kernel decides: first matching row wins",
			body: "Every open() and exec() goes through the same four questions, in this order.",
			nodes: { req: {
				x: 80,
				y: 165,
				label: "cat .env",
				sub: "as deploy",
				kind: "a",
				shape: "pill",
				w: 120
			} },
			frames: [
				{
					cap: "deploy runs `cat ~/app/.env`. The kernel gets a request: **open this file for reading**, from uid 1000.",
					do: [
						[
							"add",
							"root",
							{
								x: 245,
								y: 165,
								label: "root?",
								sub: "uid 0",
								kind: "n"
							}
						],
						[
							"link",
							"req",
							"root"
						],
						[
							"send",
							"req",
							"root",
							"read?"
						]
					]
				},
				{
					cap: "Not root, so no shortcut. Next question: is this user the file's **owner**? `.env` is owned by deploy.",
					do: [
						[
							"set",
							"root",
							{ state: "off" }
						],
						[
							"add",
							"own",
							{
								x: 400,
								y: 165,
								label: "owner?",
								sub: "deploy",
								kind: "b"
							}
						],
						[
							"link",
							"root",
							"own",
							"no"
						]
					]
				},
				{
					cap: "Yes, so the kernel reads **only the owner bits**: `rw-`. Read is on, so cat may open the file.",
					do: [
						[
							"add",
							"ob",
							{
								x: 400,
								y: 280,
								label: "owner: rw-",
								kind: "c"
							}
						],
						[
							"link",
							"own",
							"ob",
							"yes"
						],
						[
							"set",
							"ob",
							{ state: "ok" }
						]
					]
				},
				{
					cap: "Now nginx's worker (user **www-data**) tries to read the same file. Mode is `600`.",
					do: [
						[
							"set",
							"req",
							{
								label: "nginx",
								sub: "as www-data"
							}
						],
						[
							"set",
							"ob",
							{ state: "off" }
						],
						[
							"set",
							"own",
							{ sub: "deploy ≠ www-data" }
						]
					]
				},
				{
					cap: "Not the owner. In the group `deploy`? No. So it falls through to **others**: `---`. Permission denied.",
					do: [
						[
							"add",
							"grp",
							{
								x: 550,
								y: 165,
								label: "group?",
								sub: "deploy",
								kind: "b"
							}
						],
						[
							"add",
							"oth",
							{
								x: 690,
								y: 165,
								label: "others",
								sub: "---",
								kind: "n",
								w: 110,
								state: "bad"
							}
						],
						[
							"link",
							"own",
							"grp",
							"no"
						],
						[
							"link",
							"grp",
							"oth",
							"no"
						]
					]
				},
				{
					cap: "The surprise: with mode `044` the **owner** cannot read, even though others can. The first row that matches is the only row checked.",
					do: [
						[
							"set",
							"req",
							{
								label: "cat .env",
								sub: "as deploy"
							}
						],
						[
							"set",
							"ob",
							{
								label: "owner: ---",
								state: "bad"
							}
						],
						[
							"note",
							"ob",
							"owner matched first, so no read"
						]
					]
				}
			],
			predict: {
				at: 4,
				q: "www-data is not the owner and not in group deploy. The file is `600`. What happens?",
				options: [
					"Allowed: others can always read",
					"Denied: it falls through to the others row, which is `---`",
					"Allowed: services run with extra rights"
				],
				answer: 1,
				why: "600 means owner `rw-`, group `---`, others `---`. Only root skips these checks; service users do not."
			}
		},
		{
			t: "try",
			h: "Make deploy.sh runnable",
			body: "Fix the script the smallest way: give execute to its owner only.",
			tasks: [
				{
					text: "Run `./deploy.sh` from `~/app` and read the error.",
					cmd: "cd ~/app && ./deploy.sh",
					check: (H) => H.err(/permission denied: \.\/deploy\.sh|deploy\.sh: Permission denied/i),
					hint: "You need to be in `~/app` first: `cd ~/app`."
				},
				{
					text: "Look at its mode bits with `ls -l` or `stat`.",
					cmd: "ls -l ~/app/deploy.sh",
					check: (H) => H.ran(/(ls\s+-\w*l|stat).*deploy\.sh/, { ok: true })
				},
				{
					text: "Add execute for the owner, then run it until you see `deploy finished`.",
					cmd: "cd ~/app && chmod u+x deploy.sh && ./deploy.sh",
					check: (H) => H.ran(/chmod\s+(u\+x|\+x|a\+x|u=rwx|[0-7]?7[0-7][0-7])\b.*deploy\.sh/, { ok: true }) && H.out(/deploy finished/),
					hint: "`chmod u+x deploy.sh` touches only the owner column. `chmod 777` would also work, and also let anyone on the box rewrite your deploy script."
				}
			]
		},
		{
			t: "quiz",
			q: "`/etc/shadow` is `-rw-r----- root shadow`. deploy is in groups `deploy adm sudo docker`. Why does `cat /etc/shadow` fail?",
			options: [
				"Only root can ever read files in `/etc`",
				"deploy is not the owner and not in group `shadow`, so the others row `---` applies",
				"The file is too big for cat"
			],
			answer: 1,
			why: "Owner is root (`rw-`), group is shadow (`r--`), others get `---`. deploy matches neither owner nor group, so others it is.",
			whyNot: {
				0: "Most of `/etc` is readable by everyone: try `cat /etc/os-release`. It is about this file's bits, not the folder.",
				2: "Size never causes \"Permission denied\". That error always comes from the permission check."
			}
		},
		{
			t: "try",
			h: "Locked doors, umask and /tmp",
			tasks: [
				{
					text: "Try to read `/etc/shadow` and get refused.",
					cmd: "cat /etc/shadow",
					check: (H) => H.err(/shadow: Permission denied/)
				},
				{
					text: "Show its owner, group and octal mode with `stat -c '%a %U %G %n' /etc/shadow`.",
					cmd: "stat -c '%a %U %G %n' /etc/shadow",
					check: (H) => H.ran(/(stat|ls\s+-\w*l).*shadow/, { ok: true })
				},
				{
					text: "Check your `umask`, create `/tmp/mine.txt`, and confirm it came out as 644.",
					cmd: "umask; touch /tmp/mine.txt; ls -l /tmp/mine.txt",
					check: (H) => H.used("umask") && !!H.file("web-01", "/tmp/mine.txt")
				},
				{
					text: "Find the sticky bit on `/tmp` with `ls -ld /tmp`.",
					cmd: "ls -ld /tmp",
					check: (H) => H.ran(/ls\s+-\w*d\w*\s+\/tmp\/?(\s|$)/, { ok: true }),
					hint: "`-d` lists the folder itself instead of what is inside. Look for the `t` at the end: `drwxrwxrwt`."
				}
			]
		},
		{
			t: "quiz",
			q: "You run `chmod 044 notes.txt` on your own file. Can you still `cat notes.txt`?",
			options: [
				"Yes: others have read, and you are part of everyone",
				"No: you match the owner row first, and it is `---`",
				"Yes: owners can always read their files"
			],
			answer: 1,
			why: "The kernel stops at the first row that matches. You are the owner, so only the owner bits count. You can still fix it with `chmod u+r`, because chmod needs ownership, not read.",
			whyNot: {
				0: "\"Others\" means everyone who is not the owner and not in the group. It never adds to the owner.",
				2: "Only root skips the bits. An owner gets exactly what the owner column says."
			}
		},
		{
			t: "recap",
			points: [
				"`ls -l` shows type + owner/group/others; `stat -c '%a %U %n'` shows the octal number.",
				"r=4, w=2, x=1. Common modes: 644 configs, 755 scripts, 600 secrets, 640 shared logs, 1777 /tmp.",
				"The kernel checks root → owner → group → others and uses only the first row that matches.",
				"Fix the smallest thing: `chmod u+x script.sh`, not `chmod 777`.",
				"On folders: r lists, w creates/deletes, x lets you `cd` in."
			],
			cheat: [
				["ls -l file", "mode, owner, group, size"],
				["stat -c '%a %U %G %n' file", "octal mode and owners"],
				["chmod u+x deploy.sh", "owner may execute"],
				["chmod go-w file", "remove write from group and others"],
				["chmod 600 .env", "owner read/write only"],
				["ls -ld /tmp", "the folder itself (sticky bit t)"],
				["umask", "what new files lose by default"]
			]
		}
	]
});
lesson({
	id: "sudo-root",
	mod: "2",
	title: "sudo, root and the redirect trap",
	mins: 7,
	goal: "run single commands as root, open and leave a root shell, and write to root-owned files without the redirect trap.",
	steps: [
		{
			t: "read",
			h: "sudo did not help?",
			body: "You want a maintenance banner, so you type:\n\n`sudo echo \"down at 22:00\" > /etc/motd`\n\nAnd zsh answers `zsh: permission denied: /etc/motd`. You used sudo. Why is it still denied?\n\n**sudo** runs one command as root, if `/etc/sudoers` allows it. deploy is in the `sudo` group, so it may run anything. But sudo only lifts **the command after it**. The `> /etc/motd` part is not part of that command.",
			analogy: "You ask the manager (sudo) to carry a box into the server room, but you open the server room door yourself first. The door stays locked: the manager was never asked to open it.",
			code: "$ sudo -l          # what am I allowed to run as root?\n$ sudo cat /etc/shadow\n$ sudo -i          # a whole root shell (prompt ends in #)\n$ exit             # back to deploy"
		},
		{
			t: "viz",
			h: "Who opens the file?",
			body: "The shell sets up redirections before it starts any program.",
			nodes: {
				zsh: {
					x: 100,
					y: 165,
					label: "zsh",
					sub: "runs as deploy",
					kind: "a"
				},
				motd: {
					x: 660,
					y: 165,
					label: "/etc/motd",
					sub: "root 644",
					kind: "d"
				}
			},
			frames: [
				{
					cap: "You type `sudo echo hi > /etc/motd`. zsh reads the whole line first, and sees a **redirect**.",
					do: [[
						"note",
						"zsh",
						"parse the line"
					]]
				},
				{
					cap: "Before running anything, **zsh itself** (as deploy) opens /etc/motd for writing. The others row is `r--`: denied.",
					do: [
						[
							"link",
							"zsh",
							"motd",
							{
								tone: "bad",
								label: "open for write"
							}
						],
						[
							"send",
							"zsh",
							"motd",
							"open",
							"bad"
						],
						[
							"set",
							"motd",
							{ state: "bad" }
						]
					]
				},
				{
					cap: "The redirect failed, so the command is cancelled. **sudo never even started.**",
					do: [[
						"add",
						"sudo1",
						{
							x: 380,
							y: 60,
							label: "sudo echo",
							sub: "never ran",
							kind: "n",
							state: "off"
						}
					]]
				},
				{
					cap: "The fix: let a program **started by sudo** open the file. `echo hi | sudo tee /etc/motd`.",
					do: [
						[
							"unlink",
							"zsh",
							"motd"
						],
						[
							"set",
							"motd",
							{ state: "" }
						],
						["rm", "sudo1"],
						[
							"add",
							"echo",
							{
								x: 300,
								y: 270,
								label: "echo hi",
								sub: "as deploy",
								kind: "a"
							}
						],
						[
							"add",
							"tee",
							{
								x: 500,
								y: 270,
								label: "sudo tee",
								sub: "as root",
								kind: "b"
							}
						]
					]
				},
				{
					cap: "echo writes \"hi\" into the **pipe**. That needs no rights at all.",
					do: [
						[
							"link",
							"zsh",
							"echo",
							{ dash: true }
						],
						[
							"link",
							"echo",
							"tee",
							"pipe"
						],
						[
							"send",
							"echo",
							"tee",
							"hi"
						]
					]
				},
				{
					cap: "tee runs as root, so **tee** opens /etc/motd and writes. It also prints \"hi\" back to you.",
					do: [
						[
							"link",
							"tee",
							"motd",
							{
								tone: "ok",
								label: "write"
							}
						],
						[
							"send",
							"tee",
							"motd",
							"hi",
							"ok"
						],
						[
							"set",
							"motd",
							{ state: "ok" }
						]
					]
				}
			],
			predict: {
				at: 1,
				q: "In `sudo echo hi > /etc/motd`, who tries to open /etc/motd?",
				options: [
					"sudo, as root",
					"echo, as root",
					"your zsh, as deploy"
				],
				answer: 2,
				why: "Redirections belong to the shell. zsh opens the file before it starts sudo, with your own rights."
			}
		},
		{
			t: "try",
			h: "Use root on purpose",
			tasks: [
				{
					text: "Ask sudo what you may run: `sudo -l`.",
					cmd: "sudo -l",
					check: (H) => H.ran(/^\s*sudo\s+-l/, { ok: true })
				},
				{
					text: "Open a root shell with `sudo -i`. Notice the prompt now ends in `#`.",
					cmd: "sudo -i",
					check: (H) => H.ran(/^\s*sudo\s+(-i|-s|su\b|bash)/, { ok: true })
				},
				{
					text: "Prove it: run `whoami` as root.",
					cmd: "whoami",
					check: (H) => H.ran(/^\s*(whoami|id)/, {
						u: "root",
						ok: true
					}),
					hint: "If it still says deploy, you are not in the root shell. Run `sudo -i` first."
				},
				{
					text: "Leave the root shell with `exit`. Never stay root longer than you need.",
					cmd: "exit",
					check: (H) => H.ran(/^\s*(exit|logout)/, { u: "root" }) && H.user() === "deploy"
				}
			]
		},
		{
			t: "try",
			h: "Fall into the trap, then climb out",
			tasks: [
				{
					text: "Try `sudo echo \"Maintenance at 22:00\" > /etc/motd` and watch it fail.",
					cmd: "sudo echo \"Maintenance at 22:00\" > /etc/motd",
					check: (H) => H.err(/permission denied: \/etc\/motd|\/etc\/motd: Permission denied/)
				},
				{
					text: "Write it properly with `tee` (or `sudo sh -c '…'`).",
					cmd: "echo \"Maintenance at 22:00\" | sudo tee /etc/motd",
					check: (H) => (H.ran(/\|\s*sudo\s+tee\s+(-a\s+)?\/etc\/motd/, { ok: true }) || H.ran(/sudo\s+(sh|bash)\s+-c.*\/etc\/motd/, { ok: true })) && !!H.file("web-01", "/etc/motd"),
					hint: "Use `tee -a` to append instead of replacing the file."
				},
				{
					text: "Try to give the file to yourself: `chown deploy /etc/motd`. Only root may do that.",
					cmd: "chown deploy /etc/motd",
					check: (H) => H.err(/chown: changing ownership of '\/etc\/motd'/)
				},
				{
					text: "Repeat the last command as root with `sudo !!`.",
					cmd: "sudo !!",
					check: (H) => H.ran(/^\s*sudo\s+chown\b.*\/etc\/motd/, { ok: true }),
					hint: "`!!` is the whole previous command line. zsh shows you the expanded line before it runs it."
				}
			]
		},
		{
			t: "quiz",
			q: "You type `su -` to become root on web-01. It asks for a password and then says `su: Authentication failure`. Why?",
			options: [
				"`su` wants the **root** password, and Ubuntu cloud images have none set",
				"You typed your own password wrong",
				"`su` is not allowed over SSH"
			],
			answer: 0,
			why: "`su` asks for the target user's password. `sudo` asks for **your** password and checks `/etc/sudoers`. With no root password, use `sudo -i`.",
			whyNot: {
				1: "Your own password is what `sudo` wants. `su` never uses it.",
				2: "SSH has nothing to do with it. su works over SSH when the target account has a password."
			}
		},
		{
			t: "recap",
			points: [
				"`sudo cmd` runs one command as root; `sudo -l` shows what you may run.",
				"`sudo -i` opens a root shell (prompt `#`). Do the job, then `exit`.",
				"Redirects (`>`, `>>`) are opened by **your** shell before sudo starts. Use `| sudo tee file` or `sudo sh -c '… > file'`.",
				"`sudo !!` reruns the last command as root.",
				"`su -` needs the root password; on cloud images there usually is none."
			],
			cheat: [
				["sudo -l", "what may I run as root?"],
				["sudo -i", "root login shell; leave with exit"],
				["echo text | sudo tee /etc/file", "write a root-owned file"],
				["echo text | sudo tee -a /etc/file", "append to it"],
				["sudo sh -c 'echo text > /etc/file'", "run the redirect as root too"],
				["sudo !!", "repeat the last command with sudo"]
			]
		}
	]
});
lesson({
	id: "vi-editing",
	mod: "2",
	title: "Editing files with no IDE: vi, heredocs, sed -i",
	mins: 8,
	goal: "open, change, save and quit a file in vi, and edit files with heredocs and sed when no editor exists.",
	steps: [
		{
			t: "read",
			h: "There is no VS Code on the server",
			body: "A config value is wrong on the server. No IDE, no mouse. In a pod there may not even be an editor. You need three tools:\n\n- **vi**: on almost every VM and in busybox images\n- **heredoc**: `cat > file <<EOF` writes several lines with no editor at all\n- **sed -i**: change one value in place with one command\n\nThe famous problem with vi: people get stuck in it. vi has **modes**. Keys are commands until you switch to typing.",
			code: "# vi survival kit\n#   i      start typing (INSERT)      Esc     back to NORMAL\n#   :w     save        :q  quit        :wq     save and quit\n#   :q!    quit, throw away changes\n#   dd     delete line u   undo        /text   search\n#   :%s/debug/info/g   replace everywhere"
		},
		{
			t: "viz",
			h: "vi's three modes",
			body: "Most \"vi is broken\" moments are really \"I am in the wrong mode\".",
			nodes: { sh: {
				x: 380,
				y: 50,
				label: "zsh",
				sub: "vi notes.txt",
				kind: "a"
			} },
			frames: [
				{
					cap: "`vi notes.txt` opens in **NORMAL** mode. Here every key is a command: `x` deletes a character, `dd` deletes a line.",
					do: [
						[
							"add",
							"nor",
							{
								x: 380,
								y: 200,
								label: "NORMAL",
								sub: "move, delete",
								kind: "b"
							}
						],
						[
							"link",
							"sh",
							"nor",
							"vi notes.txt"
						],
						[
							"set",
							"nor",
							{ state: "active" }
						]
					]
				},
				{
					cap: "Press `i` (insert here), `a` (after) or `o` (new line) to go to **INSERT** mode. Now keys type text.",
					do: [
						[
							"add",
							"ins",
							{
								x: 130,
								y: 200,
								label: "INSERT",
								sub: "type text",
								kind: "c"
							}
						],
						[
							"link",
							"nor",
							"ins",
							{
								label: "i  a  o",
								bend: -30
							}
						],
						[
							"send",
							"nor",
							"ins",
							"i"
						]
					]
				},
				{
					cap: "**Esc** always takes you back to NORMAL. When in doubt, press Esc.",
					do: [[
						"link",
						"ins",
						"nor",
						{
							label: "Esc",
							bend: -30
						}
					], [
						"send",
						"ins",
						"nor",
						"Esc"
					]]
				},
				{
					cap: "From NORMAL, `:` opens the **command line** at the bottom: `:w` saves, `:q` quits.",
					do: [[
						"add",
						"cmd",
						{
							x: 630,
							y: 200,
							label: "COMMAND-LINE",
							sub: ":w  :q  :%s",
							kind: "d"
						}
					], [
						"link",
						"nor",
						"cmd",
						{
							label: ":",
							bend: -30
						}
					]]
				},
				{
					cap: "You changed a line and type `:q` Enter. vi refuses: **E37: No write since last change (add ! to override)**.",
					do: [[
						"set",
						"cmd",
						{ state: "warn" }
					], [
						"note",
						"cmd",
						"E37: No write since last change"
					]]
				},
				{
					cap: "Choose: `:wq` saves and quits, `:q!` quits and throws the change away. Both land you back in zsh.",
					do: [
						[
							"set",
							"cmd",
							{ state: "ok" }
						],
						[
							"link",
							"cmd",
							"sh",
							{
								label: ":wq  or  :q!",
								tone: "ok"
							}
						],
						[
							"send",
							"cmd",
							"sh",
							"saved",
							"ok"
						]
					]
				}
			],
			predict: {
				at: 4,
				q: "You edited a line, then typed `:q` and Enter. What does vi do?",
				options: [
					"Quits and saves automatically",
					"Quits and loses the change silently",
					"Refuses with E37 and stays open"
				],
				answer: 2,
				why: "vi protects unsaved work. `:q` only works when nothing changed. Use `:wq` to keep it or `:q!` to drop it."
			}
		},
		{
			t: "try",
			h: "Edit on the VM",
			body: "The editor opens over the terminal. Its bottom line shows the mode and messages.",
			tasks: [
				{
					text: "Open `~/notes.txt` in vi, look around with the arrow keys, and quit with `:q`.",
					cmd: "vi ~/notes.txt\njjj:q<Enter>",
					check: (H) => H.used("vi"),
					hint: "Stuck? Press Esc, then type `:q!` and Enter."
				},
				{
					text: "Add a line to `~/notes.txt` and save it. In vi: `o`, type, Esc, `:wq`. (`echo … >> ~/notes.txt` also counts.)",
					cmd: "vi ~/notes.txt\nGo- learned vi today<Esc>:wq<Enter>",
					check: (H) => H.ev.some((e) => e.saved === "/home/deploy/notes.txt") || H.ran(/>>\s*(~|\/home\/deploy)\/notes\.txt/, { ok: true })
				},
				{
					text: "Change `log_level: debug` to `info` in `~/app/config.yaml` with one `sed -i` command.",
					cmd: "sed -i 's/log_level: debug/log_level: info/' ~/app/config.yaml",
					check: (H) => H.ran(/sed\s+(-\w*i\w*|--in-place)\b.*config\.yaml/, { ok: true }) || H.ev.some((e) => e.saved === "/home/deploy/app/config.yaml"),
					hint: "`sed -i 's/old/new/' file` edits the file in place. Without `-i` it only prints the result."
				},
				{
					text: "Check the change with `grep log_level ~/app/config.yaml`.",
					cmd: "grep log_level ~/app/config.yaml",
					check: (H) => H.ran(/grep.*log_level/, {
						ok: true,
						out: /info/
					})
				}
			]
		},
		{
			t: "quiz",
			q: "You are in vi and type `dd` to delete a line, but instead the letters \"dd\" appear in the file. What happened?",
			options: [
				"vi is broken; restart it",
				"You are in INSERT mode, so keys type text. Press Esc, then `dd`.",
				"`dd` only works in COMMAND-LINE mode"
			],
			answer: 1,
			why: "In INSERT mode every key is text. Esc returns to NORMAL, where `dd` is a command. Then `u` undoes the stray letters.",
			whyNot: {
				0: "Nothing is broken. This is the most common vi surprise: the wrong mode.",
				2: "Commands that start with `:` run on the command line. `dd` is a NORMAL-mode command."
			}
		},
		{
			t: "try",
			h: "No editor? Write files anyway",
			body: "A heredoc feeds several lines to a command. zsh shows `heredoc>` until you type the closing word:\n\n`cat > /tmp/app.conf <<EOF`\n`port=8080`\n`workers=4`\n`EOF`\n\nThis works in any shell, in any pod, with no editor installed.",
			tasks: [
				{
					text: "Create `/tmp/app.conf` with two lines, using the heredoc above (or `printf`).",
					cmd: "printf 'port=8080\\nworkers=4\\n' > /tmp/app.conf",
					check: (H) => H.ran(/\/tmp\/app\.conf/, { ok: true }) && !!H.file("web-01", "/tmp/app.conf"),
					hint: "Type the four lines one by one. The last line must be exactly `EOF`."
				},
				{
					text: "Add an alias to your zsh config: `echo \"alias logs='cd /var/log'\" >> ~/.zshrc`",
					cmd: "echo \"alias logs='cd /var/log'\" >> ~/.zshrc",
					check: (H) => H.ran(/>>\s*(~|\/home\/deploy)\/\.zshrc/, { ok: true }) || H.ev.some((e) => e.saved === "/home/deploy/.zshrc"),
					hint: "Use `>>` (append). A single `>` would wipe your whole `.zshrc`."
				},
				{
					text: "Load the change into this shell with `source ~/.zshrc`.",
					cmd: "source ~/.zshrc",
					check: (H) => H.ran(/^\s*(source|\.)\s+(~|\/home\/deploy)\/\.zshrc/, { ok: true })
				},
				{
					text: "Use your new alias: `logs`, then `pwd`.",
					cmd: "logs",
					check: (H) => H.ev.some((e) => e.line.trim() === "logs" && e.code === 0)
				}
			]
		},
		{
			t: "recap",
			points: [
				"vi starts in NORMAL; `i` to type, Esc to stop, `:wq` save+quit, `:q!` quit without saving.",
				"`E37` means you have unsaved changes: choose `:wq` or `:q!`.",
				"`cat > file <<EOF … EOF` writes a file with no editor at all.",
				"`sed -i 's/old/new/' file` changes a value in place; check with `grep`.",
				"After editing `~/.zshrc`, run `source ~/.zshrc` (or open a new shell)."
			],
			cheat: [
				["vi file", "open (i type, Esc, :wq save+quit)"],
				[":q!", "quit vi, discard changes"],
				[":%s/debug/info/g", "replace everywhere in vi"],
				["sed -i 's/debug/info/' file", "edit in place from the shell"],
				["cat > file <<EOF", "heredoc: type lines, end with EOF"],
				["source ~/.zshrc", "reload zsh config"]
			]
		}
	]
});
lesson({
	id: "pipes-redirects",
	mod: "3",
	title: "Pipes and redirection: where output really goes",
	mins: 8,
	goal: "send output and errors exactly where you want, and use exit codes to chain commands safely.",
	steps: [
		{
			t: "read",
			h: "You saved the output, but the error is still on screen",
			body: "You run `ls /etc /nope > out.txt` to save a listing. The file fills up, but this still appears on screen:\n\n`ls: cannot access '/nope': No such file or directory`\n\nThat is because a program has **two** output channels. Every process starts with three numbered **file descriptors**:\n\n- **0 stdin**: where input comes from (keyboard)\n- **1 stdout**: normal output (terminal)\n- **2 stderr**: errors (also the terminal)\n\n`>` moves only fd 1. Errors keep going to fd 2.",
			code: "$ ls /etc /nope > out.txt          # stdout to file, errors still on screen\n$ ls /etc /nope > out.txt 2>&1     # both into the file\n$ ls /etc /nope 2>/dev/null        # throw errors away\n$ ls /etc /nope &> all.txt         # bash/zsh shortcut for both"
		},
		{
			t: "viz",
			h: "Redirects re-point the arrows, left to right",
			body: "Read a redirect as an assignment that happens in order.",
			nodes: {
				kb: {
					x: 80,
					y: 165,
					label: "keyboard",
					kind: "n"
				},
				p: {
					x: 300,
					y: 165,
					label: "ls /etc /nope",
					kind: "b",
					w: 150
				},
				term: {
					x: 620,
					y: 70,
					label: "terminal",
					kind: "a"
				}
			},
			edges: [
				[
					"kb",
					"p",
					"0 stdin"
				],
				[
					"p",
					"term",
					{
						label: "1 stdout",
						bend: -20
					}
				],
				[
					"p",
					"term",
					{
						label: "2 stderr",
						bend: 25,
						tone: "warn"
					}
				]
			],
			frames: [
				{
					cap: "Every process starts with fd 0 from the keyboard and **fd 1 and fd 2 both on the terminal**.",
					do: [[
						"focus",
						"p",
						"term",
						"kb"
					]]
				},
				{
					cap: "`> out.txt` means \"fd 1 = out.txt\". Only stdout moves. Errors still reach the screen.",
					do: [
						[
							"add",
							"file",
							{
								x: 620,
								y: 270,
								label: "out.txt",
								kind: "d"
							}
						],
						[
							"unlink",
							"p",
							"term"
						],
						[
							"link",
							"p",
							"file",
							"1 stdout"
						]
					]
				},
				{
					cap: "Then `2>&1` means \"fd 2 = **wherever fd 1 points now**\", which is out.txt. Both lines land in the file.",
					do: [
						[
							"unlink",
							"p",
							"term"
						],
						[
							"link",
							"p",
							"file",
							{
								label: "2 → copy of 1",
								bend: 30,
								tone: "warn"
							}
						],
						[
							"send",
							"p",
							"file",
							"error",
							"warn"
						]
					]
				},
				{
					cap: "Now the other order: `2>&1 > out.txt`. Start again: both arrows on the terminal.",
					do: [
						[
							"unlink",
							"p",
							"file"
						],
						[
							"unlink",
							"p",
							"file"
						],
						[
							"link",
							"p",
							"term",
							{
								label: "1 stdout",
								bend: -20
							}
						],
						[
							"link",
							"p",
							"term",
							{
								label: "2 stderr",
								bend: 25,
								tone: "warn"
							}
						]
					]
				},
				{
					cap: "First `2>&1`: fd 2 copies fd 1, which is the **terminal**. Then `> out.txt` moves only fd 1. stderr stays on screen.",
					do: [
						[
							"unlink",
							"p",
							"term"
						],
						[
							"link",
							"p",
							"file",
							"1 stdout"
						],
						[
							"send",
							"p",
							"term",
							"error",
							"warn"
						]
					]
				},
				{
					cap: "A pipe `|` connects fd 1 to the next program's fd 0. stderr is **not** in the pipe unless you add `2>&1` first.",
					do: [
						[
							"add",
							"wc",
							{
								x: 470,
								y: 290,
								label: "wc -l",
								kind: "c"
							}
						],
						[
							"link",
							"p",
							"wc",
							{
								label: "| stdout only",
								tone: "acc"
							}
						],
						[
							"send",
							"p",
							"wc",
							"lines",
							"ok"
						]
					]
				}
			],
			predict: {
				at: 4,
				q: "With `ls /etc /nope 2>&1 > out.txt`, where does the error message go?",
				options: [
					"Into out.txt, same as before",
					"To the terminal: 2>&1 copied fd 1 before fd 1 moved",
					"Nowhere, it is lost"
				],
				answer: 1,
				why: "`2>&1` copies where fd 1 points at that moment, not a link to fd 1 forever. Redirects run left to right."
			}
		},
		{
			t: "try",
			h: "Steer the output",
			body: "Work in `/tmp` so you do not litter your home folder.",
			tasks: [
				{
					text: "Save `ls /etc /nope` to `out.txt` and notice the error still prints.",
					cmd: "cd /tmp && ls /etc /nope > out.txt",
					check: (H) => H.ran(/ls\b.*>\s*\S+/, { err: /cannot access/ })
				},
				{
					text: "Put both output and errors in the file, so the screen stays clean.",
					cmd: "ls /etc /nope > out.txt 2>&1",
					check: (H) => H.ev.some((e) => /\bls\b/.test(e.line) && /(>\s*\S+\s+2>&1|&>)/.test(e.line) && !e.err),
					hint: "`> out.txt 2>&1`, in that order. Or the shortcut `&> out.txt`."
				},
				{
					text: "Do it in the wrong order (`2>&1 > out2.txt`) and see the error escape.",
					cmd: "ls /etc /nope 2>&1 > out2.txt",
					check: (H) => H.ev.some((e) => /2>&1\s*>/.test(e.line) && /cannot access/.test(e.out + e.err))
				},
				{
					text: "Throw errors away and count the good lines: `ls /etc /nope 2>/dev/null | wc -l`.",
					cmd: "ls /etc /nope 2>/dev/null | wc -l",
					check: (H) => H.ran(/2>\s*\/dev\/null\s*\|/, {})
				}
			]
		},
		{
			t: "quiz",
			q: "Which command saves **only the errors** of a script to `err.log` and still shows normal output on screen?",
			options: [
				"`./run.sh > err.log`",
				"`./run.sh 2> err.log`",
				"`./run.sh &> err.log`",
				"`./run.sh | tee err.log`"
			],
			answer: 1,
			why: "`2>` redirects fd 2 (stderr) only. fd 1 stays on the terminal.",
			whyNot: {
				0: "`>` is short for `1>`: it captures normal output, not errors.",
				2: "`&>` captures both, so the screen would show nothing.",
				3: "A pipe carries stdout only. tee would save normal output, and errors would skip the file."
			}
		},
		{
			t: "try",
			h: "Exit codes: did it work?",
			body: "Every command ends with a number: **0 means success**, anything else is a failure. `$?` holds the last one. `&&` runs the next command only on success, `||` only on failure.",
			tasks: [
				{
					text: "Make a command fail, then print its exit code: `ls /nope; echo $?`",
					cmd: "ls /nope; echo $?",
					check: (H) => H.ran(/echo\s+\$\?/, { out: /(^|\n)[1-9]\d*\n/ })
				},
				{
					text: "Chain with `&&` and `||`: `grep -q www-data /etc/passwd && echo found || echo missing`",
					cmd: "grep -q www-data /etc/passwd && echo found || echo missing",
					check: (H) => H.ran(/&&.*\|\|/, { ok: true })
				},
				{
					text: "See why pipes hide failures: `set -o pipefail; false | true; echo $?; set +o pipefail`",
					cmd: "set -o pipefail; false | true; echo $?; set +o pipefail",
					check: (H) => H.ran(/pipefail/, { out: /1/ }),
					hint: "Without pipefail, a pipeline's exit code is the last command's. `false | true` would say 0."
				},
				{
					text: "Watch output and save it at the same time: `df -h | tee /tmp/disk.txt | grep root`",
					cmd: "df -h | tee /tmp/disk.txt | grep root",
					check: (H) => H.ran(/\|\s*tee\s+/, { ok: true })
				}
			]
		},
		{
			t: "quiz",
			q: "In a script, `curl -s http://api/health | grep ok` runs and curl fails to connect. What is `$?` without pipefail?",
			options: [
				"0 or 1, from **grep**, the last command in the pipe",
				"7, curl's \"could not connect\" code",
				"Always 0, pipes cannot fail"
			],
			answer: 0,
			why: "A pipeline returns the exit code of its last command. grep finds nothing and returns 1, and curl's 7 is lost. `set -o pipefail` makes the pipeline fail when any part fails.",
			whyNot: {
				1: "That is what you would want, but only `set -o pipefail` gives it to you.",
				2: "Pipes can fail. By default they report only the last command's result."
			}
		},
		{
			t: "recap",
			points: [
				"fd 0 stdin, fd 1 stdout, fd 2 stderr. `>` and `|` touch only fd 1.",
				"`> file 2>&1` captures both; order matters because redirects run left to right.",
				"`2>/dev/null` hides errors; `&> file` is a bash/zsh shortcut for both.",
				"`$?` is the last exit code (0 = success). `&&` on success, `||` on failure.",
				"`set -o pipefail` makes a pipeline fail if any part fails; `tee` saves and shows at once."
			],
			cheat: [
				["cmd > out.txt 2>&1", "stdout and stderr into one file"],
				["cmd 2> err.log", "only errors to a file"],
				["cmd 2>/dev/null", "discard errors"],
				["cmd >> log.txt", "append instead of overwrite"],
				["cmd | tee file", "show and save"],
				["echo $?", "exit code of the last command"],
				["set -o pipefail", "pipelines fail if any part fails"]
			]
		}
	]
});
lesson({
	id: "log-triage",
	mod: "3",
	title: "Log triage: grep, awk, sort, uniq",
	mins: 8,
	goal: "pull \"which IPs, which paths, how many errors\" out of a raw log with one pipeline.",
	steps: [
		{
			t: "read",
			h: "The site is slow. Which requests are failing?",
			body: "Your boss pings you: \"orders are failing, who is hitting us?\" There is no dashboard. There is `/var/log/nginx/access.log`: one line per request, with the IP first and the status code in field 9.\n\nYou do not need a log tool. Five small programs, chained with `|`, answer almost any question:\n\n- `grep` keeps the lines that match\n- `awk` picks fields (`$1` = IP, `$7` = path, `$9` = status)\n- `sort` puts equal lines next to each other\n- `uniq -c` counts runs of equal lines\n- `head` keeps the top few",
			analogy: "An assembly line. Each worker does one tiny job and hands the result on. No worker knows the whole plan; the pipeline does.",
			code: "# one access.log line, split into fields:\n# $1=IP  $7=path  $9=status  $NF=seconds\n198.51.100.23 - - [15/Nov/2026:08:55:14 +0000] \"GET / HTTP/1.1\" 500 31 \"-\" \"kube-probe/1.30\" 2.310\n$ awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -3"
		},
		{
			t: "viz",
			h: "Watch 48 lines shrink to an answer",
			body: "The pipeline `awk '{print $1}' access.log | sort | uniq -c | sort -rn | head -3`, one stage at a time.",
			nodes: { log: {
				x: 85,
				y: 90,
				label: "access.log",
				sub: "48 lines",
				kind: "d",
				w: 130
			} },
			frames: [
				{
					cap: "The log has **48 lines**. Each is one request: IP, time, path, status, size, user agent.",
					do: [[
						"note",
						"log",
						"one line = one request"
					]]
				},
				{
					cap: "`awk '{print $1}'` splits each line on spaces and prints field 1. Still 48 lines, now just IPs.",
					do: [
						[
							"add",
							"awk",
							{
								x: 260,
								y: 90,
								label: "awk",
								sub: "print $1",
								kind: "b"
							}
						],
						[
							"link",
							"log",
							"awk",
							"48"
						],
						[
							"send",
							"log",
							"awk",
							"lines"
						]
					]
				},
				{
					cap: "`sort` reorders the 48 IPs so equal ones sit **next to each other**.",
					do: [
						[
							"add",
							"sort",
							{
								x: 430,
								y: 90,
								label: "sort",
								sub: "groups equals",
								kind: "b"
							}
						],
						[
							"link",
							"awk",
							"sort",
							"48"
						],
						[
							"send",
							"awk",
							"sort",
							"IPs"
						]
					]
				},
				{
					cap: "`uniq -c` collapses each run of equal lines into one, with a count in front. 48 lines become **6**.",
					do: [
						[
							"add",
							"uniq",
							{
								x: 620,
								y: 90,
								label: "uniq -c",
								sub: "6 lines",
								kind: "b",
								w: 120
							}
						],
						[
							"link",
							"sort",
							"uniq",
							"48"
						],
						[
							"note",
							"uniq",
							"merges neighbours only"
						]
					]
				},
				{
					cap: "`sort -rn` sorts those 6 lines by the number, **r**everse, as **n**umbers (so 10 beats 8).",
					do: [
						[
							"add",
							"rn",
							{
								x: 620,
								y: 245,
								label: "sort -rn",
								sub: "biggest first",
								kind: "b",
								w: 120
							}
						],
						[
							"link",
							"uniq",
							"rn",
							"6"
						],
						[
							"send",
							"uniq",
							"rn",
							"counts"
						]
					]
				},
				{
					cap: "`head -3` keeps the top 3 and throws the rest away.",
					do: [[
						"add",
						"head",
						{
							x: 430,
							y: 245,
							label: "head -3",
							sub: "top 3",
							kind: "b"
						}
					], [
						"link",
						"rn",
						"head",
						"6"
					]]
				},
				{
					cap: "Three lines reach your terminal: **198.51.100.23** made 10 requests. 48 → 3, and you never opened an editor.",
					do: [
						[
							"add",
							"term",
							{
								x: 220,
								y: 245,
								label: "terminal",
								sub: "10 198.51.100.23",
								kind: "a",
								w: 150,
								state: "ok"
							}
						],
						[
							"link",
							"head",
							"term",
							"3"
						],
						[
							"send",
							"head",
							"term",
							"answer",
							"ok"
						]
					]
				}
			],
			predict: {
				at: 3,
				q: "What if you skip the first `sort` and run `awk … | uniq -c` directly?",
				options: [
					"Same counts — uniq finds all duplicates anywhere",
					"Wrong counts — uniq only merges equal lines that are next to each other",
					"An error — uniq refuses unsorted input"
				],
				answer: 1,
				why: "`uniq` compares each line only with the one right before it. Unsorted, the same IP appears in many separate runs, so you get lots of `1`s. That is why `sort | uniq -c` always come as a pair."
			}
		},
		{
			t: "try",
			h: "Interrogate the nginx log",
			body: "You are in the `adm` group, so you can read `/var/log/nginx/access.log` without sudo.",
			tasks: [
				{
					text: "Count how many requests failed with a **500** status. Hint: `grep -c` counts matching lines.",
					cmd: "grep -c ' 500 ' /var/log/nginx/access.log",
					check: (H) => H.ev.some((e) => /access\.log/.test(e.line) && /500|5\[0-9\]|\$9/.test(e.line) && e.code === 0 && /^\s*\d+\s*$/.test(e.out)),
					hint: "Put spaces around 500 so you do not match a byte count like 1500. `awk '$9 >= 500' … | wc -l` works too."
				},
				{
					text: "Find the **top 3 IPs** by number of requests.",
					cmd: "awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head -3",
					check: (H) => H.ran(/uniq\s+-c/, {
						ok: true,
						out: /198\.51\.100\.23/
					}),
					hint: "awk prints field 1, then sort, uniq -c, sort -rn, head -3."
				},
				{
					text: "Which **paths** return 5xx errors? Print field 7 only for lines whose status (field 9) is 500 or more, then count them.",
					cmd: "awk '$9 >= 500 {print $7}' /var/log/nginx/access.log | sort | uniq -c | sort -rn",
					check: (H) => H.ev.some((e) => /access\.log/.test(e.line) && /\$7|-f\s*7|-f7/.test(e.line) && /500|5\[0-9\]|\$9/.test(e.line) && e.code === 0 && /\//.test(e.out)),
					hint: "An awk pattern before the braces filters lines: `$9 >= 500 {print $7}`."
				}
			]
		},
		{
			t: "quiz",
			q: "You run `awk '{print $1}' access.log | uniq -c | sort -rn | head -3` and every count is 1 or 2. Why?",
			options: [
				"The log has no repeated IPs",
				"`uniq` only merges duplicate lines that are next to each other, so you need `sort` before it",
				"`sort -rn` should come before `uniq -c`",
				"`awk` printed the wrong field"
			],
			answer: 1,
			why: "Without sorting, the same IP is scattered through the file. `uniq -c` sees many short runs and counts each one separately. Always `sort | uniq -c`.",
			whyNot: {
				0: "The earlier pipeline found one IP with 10 hits, so repeats exist. The tool, not the data, is the problem.",
				2: "`sort -rn` ranks the counts after they exist. It cannot fix counts that `uniq -c` already got wrong.",
				3: "Field 1 is the IP, which is correct. The counts are low because of ordering, not the field."
			}
		},
		{
			t: "try",
			h: "Who is trying to break in?",
			body: "`/var/log/auth.log` records every SSH login attempt. Failed ones say `Failed password … from <IP> port <n> ssh2`. The IP is 4th from the end: `$(NF-3)`.",
			tasks: [
				{
					text: "Count the **Failed password** lines in `/var/log/auth.log`.",
					cmd: "grep 'Failed password' /var/log/auth.log | wc -l",
					check: (H) => H.ev.some((e) => /auth\.log/.test(e.line) && /Failed/.test(e.line) && e.code === 0 && /^\s*\d+\s*$/.test(e.out)),
					hint: "`grep -c 'Failed password' /var/log/auth.log` gives the same number."
				},
				{
					text: "Rank the attacking IPs: pull `$(NF-3)` out of those lines, then sort and count.",
					cmd: "grep 'Failed password' /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -rn",
					check: (H) => H.ran(/auth\.log/, {
						ok: true,
						out: /\d+\s+45\.155\.205\.233/
					}),
					hint: "`NF` is the number of fields, so `$(NF-3)` counts back from the end. That works even when \"invalid user\" adds extra words."
				},
				{
					text: "Drop the noisy health checks: show the last 5 nginx lines that do **not** contain `healthz`.",
					cmd: "grep -v healthz /var/log/nginx/access.log | tail -n 5",
					check: (H) => H.ran(/grep\s+(-\w*v\w*|--invert-match)\b/, { ok: true }),
					hint: "`grep -v` inverts the match: keep everything that does not match."
				}
			]
		},
		{
			t: "recap",
			points: [
				"Logs are text; `grep` filters lines, `awk` picks fields, `sort | uniq -c | sort -rn | head` ranks them.",
				"`uniq` only merges neighbours, so `sort` must come first.",
				"An awk pattern filters before printing: `awk '$9 >= 500 {print $7}'`.",
				"`$NF` is the last field and `$(NF-3)` is the 4th from the end. That is handy when the number of words varies.",
				"`grep -v` removes noise; `grep -c` counts; `tail -n` shows the newest lines."
			],
			cheat: [
				["grep -c ' 500 ' /var/log/nginx/access.log", "count matching lines"],
				["grep -E ' 5[0-9]{2} ' /var/log/nginx/access.log", "extended regex: any 5xx"],
				["awk '{print $1}' /var/log/nginx/access.log | sort | uniq -c | sort -rn | head", "top talkers"],
				["awk '$9 >= 500 {print $7}' /var/log/nginx/access.log", "filter on a field, print another"],
				["cut -d' ' -f1 /var/log/nginx/access.log | sort -u", "unique values of a field"],
				["grep 'Failed password' /var/log/auth.log | awk '{print $(NF-3)}' | sort | uniq -c | sort -rn", "brute-force IPs"],
				["grep -v healthz /var/log/nginx/access.log | tail -n 20", "newest lines without the noise"]
			]
		}
	]
});
lesson({
	id: "find-xargs",
	mod: "3",
	title: "find, xargs and loops: act on many files",
	mins: 8,
	goal: "find files by name, age, size or owner and run a command on every one of them safely.",
	steps: [
		{
			t: "read",
			h: "Clean up old backups without clicking 400 files",
			body: "Disk is filling up and `/srv/backups` holds a 2 GB archive for every few days. You need \"every backup older than 30 days\", not one file at a time.\n\n`find` walks a folder tree and tests every entry: name, type, age, size, owner, permissions. The entries that pass every test are printed, or handed to a command.\n\nThen you act on them. Use `-exec`, `-delete`, `xargs`, or a shell loop.",
			analogy: "find is a security guard walking every corridor with a checklist. Only people who pass every item on the list get sent to the next room.",
			code: "$ find /srv/backups -type f -name \"*.tar.gz\" -mtime +30\n$ find / -size +1G 2>/dev/null\n$ find /srv/backups -type f -mtime +30 -exec ls -lh {} +\n# -mtime +30 = modified more than 30 days ago\n# -size +1G  = bigger than 1 GiB"
		},
		{
			t: "viz",
			h: "find tests every file, then -exec acts",
			body: "Running `find /srv/backups -type f -mtime +30 -exec ls -lh {} …`",
			nodes: { root: {
				x: 100,
				y: 165,
				label: "/srv/backups",
				sub: "start here",
				kind: "a",
				w: 130
			} },
			frames: [
				{
					cap: "find starts at `/srv/backups` and visits every entry under it, one by one.",
					do: [[
						"note",
						"root",
						"walks the whole tree"
					]]
				},
				{
					cap: "`shop-2026-10-01.tar.gz` is a file (`-type f`) and 45 days old: **passes** `-mtime +30`.",
					do: [
						[
							"add",
							"f1",
							{
								x: 350,
								y: 45,
								label: "shop-2026-10-01",
								sub: "45 days old",
								kind: "d",
								w: 160,
								state: "ok"
							}
						],
						[
							"link",
							"root",
							"f1"
						],
						[
							"send",
							"root",
							"f1",
							"test"
						]
					]
				},
				{
					cap: "`shop-2026-10-15.tar.gz` is 31 days old. 31 > 30, so it **passes** too.",
					do: [
						[
							"add",
							"f2",
							{
								x: 350,
								y: 125,
								label: "shop-2026-10-15",
								sub: "31 days old",
								kind: "d",
								w: 160,
								state: "ok"
							}
						],
						[
							"link",
							"root",
							"f2"
						],
						[
							"send",
							"root",
							"f2",
							"test"
						]
					]
				},
				{
					cap: "`shop-2026-11-01` is only 14 days old: **fails** the age test and is skipped.",
					do: [[
						"add",
						"f3",
						{
							x: 350,
							y: 205,
							label: "shop-2026-11-01",
							sub: "14 days old",
							kind: "d",
							w: 160,
							state: "off"
						}
					], [
						"link",
						"root",
						"f3",
						{ dash: true }
					]]
				},
				{
					cap: "Yesterday's backup fails too. Two matches out of four.",
					do: [[
						"add",
						"f4",
						{
							x: 350,
							y: 285,
							label: "shop-2026-11-14",
							sub: "1 day old",
							kind: "d",
							w: 160,
							state: "off"
						}
					], [
						"link",
						"root",
						"f4",
						{ dash: true }
					]]
				},
				{
					cap: "With `-exec ls -lh {} \\;` find starts **one ls per match**: `{}` is replaced by the path each time.",
					do: [
						[
							"add",
							"one",
							{
								x: 620,
								y: 85,
								label: "ls ×2",
								sub: "once per file",
								kind: "b",
								w: 130
							}
						],
						[
							"link",
							"f1",
							"one"
						],
						[
							"link",
							"f2",
							"one"
						],
						[
							"send",
							"f1",
							"one",
							"{}"
						],
						[
							"send",
							"f2",
							"one",
							"{}"
						]
					]
				},
				{
					cap: "With `+` instead of `\\;`, find packs all matches into **one** command: `ls -lh file1 file2`. Far fewer processes when there are thousands of files.",
					do: [
						[
							"add",
							"plus",
							{
								x: 620,
								y: 245,
								label: "ls ×1",
								sub: "all files at once",
								kind: "c",
								w: 140,
								state: "ok"
							}
						],
						[
							"link",
							"f1",
							"plus",
							{ tone: "ok" }
						],
						[
							"link",
							"f2",
							"plus",
							{ tone: "ok" }
						],
						[
							"send",
							"f2",
							"plus",
							"{} {}",
							"ok"
						]
					]
				}
			],
			predict: {
				at: 6,
				q: "Now with `-exec ls -lh {} +` and the same 2 matches: how many times does `ls` run?",
				options: [
					"2 times, once per file",
					"1 time, with both paths as arguments",
					"4 times, once per file visited"
				],
				answer: 1,
				why: "`+` batches the matches into as few command runs as possible (like xargs). `\\;` runs the command once per match."
			}
		},
		{
			t: "try",
			h: "Find what is eating the disk",
			body: "Look, but do not delete anything here yet: a later lesson needs this mess.",
			tasks: [
				{
					text: "List the backup **files** in `/srv/backups` older than 30 days.",
					cmd: "find /srv/backups -type f -mtime +30",
					check: (H) => H.ran(/find\s.*-mtime\s+\+\d+/, {
						ok: true,
						out: /shop-2026-10-01/
					}),
					hint: "`-mtime +30` means \"modified more than 30 days ago\". Add `-type f` so the folder itself does not match."
				},
				{
					text: "Search the **whole disk** for files over 1 GB, hiding the \"Permission denied\" noise.",
					cmd: "find / -size +1G 2>/dev/null",
					check: (H) => H.ev.some((e) => /find\s+\/\s.*-size\s+\+/.test(e.line) && /2>\s*\/dev\/null/.test(e.line) && /\.gz|\.log/.test(e.out)),
					hint: "Run it once without `2>/dev/null` and see the errors from `/root`. Errors go to stderr (fd 2); `2>/dev/null` throws them away."
				},
				{
					text: "Show the size and date of the old backups with `-exec` and the batching `+`.",
					cmd: "find /srv/backups -type f -mtime +30 -exec ls -lh {} +",
					check: (H) => H.ran(/find\s.*-exec\s.*\{\}\s*(\+|\\;|;)/, { ok: true }),
					hint: "`{}` stands for each path. End the -exec part with `+` (batch) or `\\;` (one run per file)."
				}
			]
		},
		{
			t: "quiz",
			q: "In `/tmp` there is a file called `c d.log`. Why does `find /tmp -name \"*.log\" | xargs rm` fail on it?",
			options: [
				"`rm` cannot delete files with spaces",
				"`xargs` splits its input on spaces, so it passes `c` and `d.log` as two names",
				"`find` does not print names with spaces",
				"You need sudo for files in /tmp"
			],
			answer: 1,
			why: "xargs treats any whitespace as a separator. Use `find … -print0 | xargs -0 rm` (NUL-separated), `xargs -I {}` (one line per item), or skip xargs with `find … -exec rm {} +`.",
			whyNot: {
				0: "rm handles any name when it gets it as one argument. The name was already split before rm ran.",
				2: "find prints the full name; the split happens later in xargs.",
				3: "You created the file, so you can delete it. The error says \"No such file\" for the halves, not \"Permission denied\"."
			}
		},
		{
			t: "try",
			h: "Practise bulk actions on files you made",
			body: "Work in `/tmp/proj`, where nothing matters. Brace expansion `{a,b}` makes several names from one word.",
			tasks: [
				{
					text: "Create `/tmp/proj/logs` and `/tmp/proj/tmp` in one go, plus three empty logs `a.log b.log c.log`.",
					cmd: "mkdir -p /tmp/proj/{logs,tmp} && touch /tmp/proj/logs/{a,b,c}.log",
					check: (H) => !!H.file("web-01", "/tmp/proj/logs/a.log") && !!H.file("web-01", "/tmp/proj/tmp"),
					hint: "`{logs,tmp}` expands to two words before mkdir runs. Try `echo /tmp/proj/{logs,tmp}` to see it."
				},
				{
					text: "Loop over the logs with `for` and make a `.bak` copy of each.",
					cmd: "for f in /tmp/proj/logs/*.log; do cp \"$f\" \"$f.bak\"; done",
					check: (H) => H.ran(/^\s*for\s+\w+\s+in\s/, { ok: true }) && !!H.file("web-01", "/tmp/proj/logs/a.log.bak"),
					hint: "Quote `\"$f\"` so names with spaces stay one word."
				},
				{
					text: "Remove all the `.bak` files with `find … | xargs rm`.",
					cmd: "find /tmp/proj -name \"*.bak\" | xargs rm",
					check: (H) => H.ran(/\|\s*xargs\b/, { ok: true }) && !H.file("web-01", "/tmp/proj/logs/a.log.bak"),
					hint: "Safe here because none of these names has a space."
				},
				{
					text: "Delete the remaining `.log` files with find's own `-delete`.",
					cmd: "find /tmp/proj -name \"*.log\" -delete",
					check: (H) => H.ran(/find\s.*-delete/, { ok: true }) && !H.file("web-01", "/tmp/proj/logs/a.log"),
					hint: "Run it without `-delete` first to preview exactly what would go."
				},
				{
					text: "Read a file line by line with `while read`: write three service names to `/tmp/proj/svcs.txt`, then print \"check <name>\" for each.",
					cmd: "printf 'nginx\\napp\\nworker\\n' > /tmp/proj/svcs.txt\nwhile read s; do echo \"check $s\"; done < /tmp/proj/svcs.txt",
					check: (H) => H.ran(/while\s+read\s/, {
						ok: true,
						out: /check\s+\w+/
					}),
					hint: "`while read line; do …; done < file` feeds the file into the loop, one line per round."
				}
			]
		},
		{
			t: "quiz",
			q: "Which command deletes old backups but runs `rm` **once**, however many files match?",
			options: [
				"`find /srv/backups -mtime +30 -exec rm {} \\;`",
				"`find /srv/backups -type f -mtime +30 -exec rm {} +`",
				"`rm $(ls /srv/backups) -mtime +30`",
				"`find /srv/backups -mtime +30 | rm`"
			],
			answer: 1,
			why: "`-exec … {} +` hands every match to a single rm. `-type f` also stops the folder itself from matching.",
			whyNot: {
				0: "This works, but `\\;` starts one rm per file. It also has no `-type f`, so it would try to rm the folder.",
				2: "`-mtime` is a find test, not an rm option. rm would complain and might delete the wrong things.",
				3: "rm does not read file names from stdin. That is what xargs is for."
			}
		},
		{
			t: "recap",
			points: [
				"`find PATH tests… action`: tests like `-name`, `-type f`, `-mtime +30`, `-size +1G`, `-user`, `-perm`.",
				"Add `2>/dev/null` to hide \"Permission denied\" when you search from `/`.",
				"`-exec cmd {} +` batches matches; `\\;` runs once per match; `-delete` deletes. Preview without the action first.",
				"`xargs` splits on whitespace: use `-print0 | xargs -0` or `-I {}` for odd names.",
				"`for f in *.log; do …; done` loops over a glob; `while read l; do …; done < file` loops over lines."
			],
			cheat: [
				["find /srv/backups -type f -mtime +30", "older than 30 days"],
				["find / -size +1G 2>/dev/null", "big files, no error noise"],
				["find /home -user deploy -name \"*.sh\"", "by owner and name"],
				["find /srv/backups -type f -mtime +30 -exec ls -lh {} +", "act on all matches at once"],
				["find /tmp/proj -name \"*.log\" -print0 | xargs -0 rm", "xargs safe with spaces"],
				["find /srv/backups -name \"*.gz\" | xargs -I {} echo \"would remove {}\"", "dry run, one per line"],
				["for f in *.log; do gzip \"$f\"; done", "loop over a glob"],
				["while read h; do echo \"$h\"; done < hosts.txt", "loop over lines"]
			]
		}
	]
});
lesson({
	id: "processes",
	mod: "4",
	title: "Processes and signals: who is eating the CPU?",
	mins: 8,
	goal: "find the process that hogs the CPU, stop it with the right signal, and manage background jobs.",
	steps: [
		{
			t: "read",
			h: "Load is 1.12 on a 2-core box. Who is doing it?",
			body: "The app feels sluggish. `uptime` says load average 1.12: on average about one process is always running or waiting for a CPU. This VM has only 2 cores.\n\nEvery running program is a **process** with a number (PID), an owner, and a parent that started it. `ps` lists processes; `top` shows them live, sorted by CPU.\n\nTo stop one, you send it a **signal** with `kill`. Despite the name, kill just delivers a message. The default is TERM, a polite \"please exit\".",
			analogy: "TERM is knocking on the door and asking someone to leave. KILL is security dragging them out mid-sentence. The second always works, but nobody got to save their work.",
			code: "$ uptime\n$ ps aux --sort=-%cpu | head -5\n$ kill 1022        # TERM: please exit\n$ kill -9 1022     # KILL: the kernel removes it, no cleanup"
		},
		{
			t: "viz",
			h: "TERM versus KILL",
			body: "A signal goes from you, through the kernel, to the process.",
			nodes: { you: {
				x: 95,
				y: 165,
				label: "your shell",
				sub: "deploy",
				kind: "a",
				w: 120
			} },
			frames: [
				{
					cap: "`report.py` (PID 1022) is burning 98% of a CPU. You own it, so you may signal it.",
					do: [[
						"add",
						"p1",
						{
							x: 610,
							y: 95,
							label: "report.py",
							sub: "PID 1022 · 98% CPU",
							kind: "d",
							w: 160,
							state: "warn"
						}
					]]
				},
				{
					cap: "`kill 1022` asks the **kernel** to deliver signal 15, **TERM**.",
					do: [
						[
							"add",
							"k",
							{
								x: 340,
								y: 165,
								label: "kernel",
								sub: "delivers signals",
								kind: "n",
								w: 140
							}
						],
						[
							"link",
							"you",
							"k",
							"kill 1022"
						],
						[
							"send",
							"you",
							"k",
							"TERM"
						]
					]
				},
				{
					cap: "The process receives TERM. It **may catch it**: flush files, close connections, then exit.",
					do: [
						[
							"link",
							"k",
							"p1"
						],
						[
							"send",
							"k",
							"p1",
							"SIGTERM"
						],
						[
							"note",
							"p1",
							"can clean up first"
						]
					]
				},
				{
					cap: "report.py exits cleanly. Its PID is gone and the CPU is free.",
					do: [[
						"set",
						"p1",
						{
							state: "off",
							sub: "exited cleanly"
						}
					]]
				},
				{
					cap: "Another process, `stuck.py`, has a TERM handler that does nothing. TERM arrives and it **keeps running**.",
					do: [
						[
							"add",
							"p2",
							{
								x: 610,
								y: 245,
								label: "stuck.py",
								sub: "ignores TERM",
								kind: "d",
								w: 150,
								state: "bad"
							}
						],
						[
							"link",
							"k",
							"p2"
						],
						[
							"send",
							"k",
							"p2",
							"SIGTERM",
							"warn"
						]
					]
				},
				{
					cap: "`kill -9` sends **KILL**. No process can catch or ignore it: the kernel removes it on the spot.",
					do: [
						[
							"send",
							"you",
							"k",
							"KILL",
							"bad"
						],
						[
							"send",
							"k",
							"p2",
							"SIGKILL",
							"bad"
						],
						[
							"set",
							"p2",
							{
								state: "off",
								sub: "removed by kernel"
							}
						]
					]
				},
				{
					cap: "The price of `-9`: no cleanup. Lock files, temp files and half-written data stay behind. Use TERM first, KILL only if it is ignored.",
					do: [[
						"add",
						"junk",
						{
							x: 340,
							y: 285,
							label: "leftovers",
							sub: "locks, temp files",
							kind: "e",
							w: 140,
							state: "warn"
						}
					]]
				}
			],
			predict: {
				at: 5,
				q: "`stuck.py` ignored TERM. What happens with `kill -9`?",
				options: [
					"It catches KILL too and keeps running",
					"The kernel removes it at once; it gets no chance to clean up",
					"Nothing until you reboot"
				],
				answer: 1,
				why: "KILL (9) and STOP (19) are the two signals a process cannot catch, block or ignore. The kernel acts directly."
			}
		},
		{
			t: "try",
			h: "Hunt down the CPU hog",
			tasks: [
				{
					text: "Check the load and compare it with the number of CPUs.",
					cmd: "uptime\nnproc",
					check: (H) => H.used("uptime", { ok: true }) || H.ran(/cat\s+\/proc\/loadavg/, { ok: true }),
					hint: "Load near the core count means busy; well above it means processes queue for CPU."
				},
				{
					text: "List processes sorted by CPU, biggest first.",
					cmd: "ps aux --sort=-%cpu | head -5",
					check: (H) => H.ran(/ps\s.*--sort|^\s*(top|htop)\b/, { ok: true }),
					hint: "`top` shows the same live; here it prints one frame."
				},
				{
					text: "Stop the runaway `report.py` politely (TERM).",
					cmd: "kill $(pgrep -f report.py)",
					check: (H) => !H.proc("web-01", /report\.py/) && H.ran(/\b(kill|pkill)\b/),
					hint: "`pgrep -f report.py` prints its PID (1022). `kill 1022` sends TERM."
				},
				{
					text: "Try to kill the nginx master (PID 811, owned by root) without sudo and read the error.",
					cmd: "kill 811",
					check: (H) => H.err(/operation not permitted/i),
					hint: "Normal users can only signal their own processes. That rule protects the system from you, and you from other users."
				}
			]
		},
		{
			t: "quiz",
			q: "A process ignores `kill 4242`. What is the right next step?",
			options: [
				"Run `kill 4242` ten more times",
				"Check it is still there, then `kill -9 4242` and accept that it cannot clean up",
				"`kill -9` is always the best first choice",
				"Reboot the server"
			],
			answer: 1,
			why: "TERM can be caught or ignored; KILL cannot. Escalate only after TERM failed, because KILL skips all cleanup.",
			whyNot: {
				0: "The same signal gets the same reaction. If the handler ignores TERM, repeating it changes nothing.",
				2: "KILL gives no chance to flush data or remove locks. Reaching for it first leaves messes behind.",
				3: "A reboot kills every process on the box to stop one. KILL does it precisely."
			}
		},
		{
			t: "try",
			h: "Background jobs and the process tree",
			body: "`&` starts a command in the background so your prompt comes back at once. The shell tracks it as a **job**.",
			tasks: [
				{
					text: "Start `sleep 300` in the background, then list your jobs.",
					cmd: "sleep 300 &\njobs",
					check: (H) => H.ran(/^\s*jobs\b/, {
						ok: true,
						out: /sleep/
					}),
					hint: "The `[1] 2307` it prints is the job number and the PID."
				},
				{
					text: "Find it with `ps aux | grep sleep`. Notice the extra line: grep finds **itself**.",
					cmd: "ps aux | grep sleep",
					check: (H) => H.ran(/ps\s.*\|\s*grep\b/, {
						ok: true,
						out: /grep/
					}),
					hint: "grep is a running process too, and its own command line contains \"sleep\". `pgrep sleep` avoids that."
				},
				{
					text: "Kill the job by job number, not PID: `kill %1`.",
					cmd: "kill %1",
					check: (H) => H.ran(/\bkill\s+(-\w+\s+)?%\d/, { ok: true }),
					hint: "`%1` means job 1 of this shell. Run `jobs` to see the numbers."
				},
				{
					text: "Read a process's details straight from the kernel: `/proc/<pid>/status` for your own shell (`$$`).",
					cmd: "cat /proc/$$/status",
					check: (H) => H.ran(/\/proc\/(\$\$|\d+|self)\/status/, { ok: true }),
					hint: "Every PID has a folder in /proc. `cmdline`, `environ` and `status` are plain text."
				}
			]
		},
		{
			t: "recap",
			points: [
				"`uptime` load vs `nproc` cores tells you if the CPU is the bottleneck.",
				"`ps aux --sort=-%cpu | head` or `top` finds the hog; `pgrep -a name` finds PIDs by name.",
				"`kill PID` sends TERM (can be caught); `kill -9 PID` sends KILL (cannot, no cleanup). TERM first.",
				"You can only signal your own processes; root can signal any.",
				"`cmd &` runs in the background; `jobs`, `fg`, `kill %1` manage it; `nohup` keeps it running after you log out."
			],
			cheat: [
				["uptime", "load average (1, 5, 15 min)"],
				["ps aux --sort=-%cpu | head", "top CPU users"],
				["ps -ef --forest", "who started whom (PPID tree)"],
				["pgrep -a python", "PIDs and command lines by name"],
				["kill -TERM 1022", "polite stop (same as kill 1022)"],
				["kill -9 1022", "force stop, no cleanup"],
				["sleep 300 &", "run in background"],
				["kill %1", "signal job 1"],
				["nohup ./long.sh &", "survive logout"],
				["cat /proc/1022/status", "state, PPID, memory of a PID"]
			]
		}
	]
});
lesson({
	id: "systemd-logs",
	mod: "4",
	title: "Fix a failing service with systemctl and journalctl",
	mins: 9,
	goal: "find a failed systemd service, read why it failed, fix it, and know when kill is the wrong tool.",
	steps: [
		{
			t: "read",
			h: "The worker has been down since the last deploy",
			body: "On a VM, long-running programs (nginx, your app, a worker) are **services** managed by systemd, which is PID 1. systemd starts them at boot, restarts them when they crash and keeps their logs.\n\nThe notes say: \"worker.service keeps failing after the last deploy\". Three commands find almost any service problem:\n\n- `systemctl --failed`: what is broken?\n- `systemctl status worker`: its state, main PID, exit code and the last log lines\n- `journalctl -u worker -n 20`: the full recent log for that unit",
			analogy: "systemd is a stage manager. It calls each actor on stage, notices when one walks off, and writes everything in a logbook. You read the logbook before you shout at the actor.",
			code: "$ systemctl --failed\n$ systemctl status worker\n$ journalctl -u worker -n 20 --no-pager"
		},
		{
			t: "viz",
			h: "How a unit ends up \"failed\"",
			body: "worker.service says `ExecStart=/opt/worker/run.sh` and `Restart=on-failure`.",
			nodes: { sd: {
				x: 110,
				y: 165,
				label: "systemd",
				sub: "PID 1",
				kind: "a"
			} },
			frames: [
				{
					cap: "systemd reads the unit file `worker.service`. It says which program to run.",
					do: [[
						"add",
						"unit",
						{
							x: 360,
							y: 55,
							label: "worker.service",
							sub: "ExecStart=run.sh",
							kind: "n",
							w: 150
						}
					], [
						"link",
						"unit",
						"sd",
						"reads"
					]]
				},
				{
					cap: "systemd tries to execute `/opt/worker/run.sh`. The file is `rw-r--r--`: **no execute bit**.",
					do: [
						[
							"add",
							"sh",
							{
								x: 620,
								y: 165,
								label: "run.sh",
								sub: "rw-r--r--",
								kind: "d",
								w: 120,
								state: "bad"
							}
						],
						[
							"link",
							"sd",
							"sh",
							"exec"
						],
						[
							"send",
							"sd",
							"sh",
							"exec"
						]
					]
				},
				{
					cap: "The kernel refuses: Permission denied. systemd records **status=203/EXEC**: it could not even start the program.",
					do: [[
						"send",
						"sh",
						"sd",
						"EACCES",
						"bad"
					], [
						"set",
						"sd",
						{
							sub: "status=203/EXEC",
							state: "warn"
						}
					]]
				},
				{
					cap: "`Restart=on-failure` makes systemd try again, and again. The counter climbs.",
					do: [
						[
							"add",
							"cnt",
							{
								x: 360,
								y: 280,
								label: "restart",
								sub: "counter 1…5",
								kind: "d",
								w: 130
							}
						],
						[
							"link",
							"sd",
							"cnt"
						],
						[
							"send",
							"sd",
							"sh",
							"retry",
							"warn"
						]
					]
				},
				{
					cap: "Five failures in 10 seconds: \"Start request repeated too quickly\". systemd **gives up** and marks the unit **failed**.",
					do: [[
						"set",
						"cnt",
						{
							state: "bad",
							sub: "too quickly"
						}
					], [
						"set",
						"sd",
						{
							state: "bad",
							sub: "worker: failed"
						}
					]]
				},
				{
					cap: "The fix is in the file, not in systemd: `sudo chmod +x /opt/worker/run.sh`.",
					do: [[
						"set",
						"sh",
						{
							state: "ok",
							sub: "rwxr-xr-x"
						}
					], [
						"note",
						"sh",
						"sudo chmod +x"
					]]
				},
				{
					cap: "`sudo systemctl restart worker`: the exec works and the unit is **active (running)**. The counter resets.",
					do: [
						[
							"send",
							"sd",
							"sh",
							"exec",
							"ok"
						],
						[
							"set",
							"sd",
							{
								state: "ok",
								sub: "active (running)"
							}
						],
						[
							"set",
							"cnt",
							{
								state: "off",
								sub: "reset"
							}
						]
					]
				}
			],
			predict: {
				at: 4,
				q: "The program fails to start five times within a few seconds. What does systemd do?",
				options: [
					"Keeps retrying forever",
					"Stops retrying, logs \"Start request repeated too quickly\" and marks the unit failed",
					"Reboots the machine"
				],
				answer: 1,
				why: "systemd rate-limits restarts (StartLimitBurst, 5 in 10 s by default). After that the unit stays failed until you fix it and start it again."
			}
		},
		{
			t: "try",
			h: "Diagnose and fix worker.service",
			tasks: [
				{
					text: "List the failed units.",
					cmd: "systemctl --failed",
					check: (H) => H.ran(/systemctl\s+(--failed|list-units.*(--failed|--state=failed))/, { ok: true }),
					hint: "`systemctl list-units --failed` is the long form."
				},
				{
					text: "Read the worker's status and its last 20 log lines.",
					cmd: "systemctl status worker\njournalctl -u worker -n 20 --no-pager",
					check: (H) => H.ran(/systemctl\s+status\s+worker/) && H.ran(/journalctl\s.*-u\s*worker/, { ok: true }),
					hint: "Look for `status=203/EXEC` and \"Permission denied\" next to the script path."
				},
				{
					text: "Look at the script's permissions.",
					cmd: "ls -l /opt/worker/run.sh",
					check: (H) => H.ran(/(ls\s+-\w*l\w*|stat)\s.*\/opt\/worker/, { ok: true }),
					hint: "No `x` anywhere in `-rw-r--r--`, so nobody may execute it, not even root."
				},
				{
					text: "Fix it and restart the service, then confirm it is active.",
					cmd: "sudo chmod +x /opt/worker/run.sh\nsudo systemctl restart worker\nsystemctl is-active worker",
					check: (H) => H.svc("worker").active === "active",
					hint: "Both commands need root: the file is owned by root and only root may manage services."
				}
			]
		},
		{
			t: "quiz",
			q: "`systemctl status worker` shows `status=203/EXEC`. What does that tell you?",
			options: [
				"The program ran and returned an error code",
				"systemd could not execute the program at all: missing file, no execute bit, or bad interpreter",
				"The service ran out of memory",
				"The unit file has a syntax error"
			],
			answer: 1,
			why: "203/EXEC means the exec step itself failed, before your code ran a single line. Check the path in ExecStart, `ls -l` it, and check the shebang.",
			whyNot: {
				0: "A program that ran and failed shows `status=1/FAILURE` or its own exit code. 203 is systemd's code for \"could not exec\".",
				2: "An OOM kill shows `status=9/KILL` and an \"Out of memory\" kernel line.",
				3: "A broken unit file usually shows `Loaded: error` or \"bad-setting\", not an exec failure."
			}
		},
		{
			t: "try",
			h: "kill vs systemctl, and the kernel log",
			body: "app.service has `Restart=on-failure`. Watch what that means for `kill -9`.",
			tasks: [
				{
					text: "Kill the app hard with `kill -9`, then check its status. It is back, with a **new** PID.",
					cmd: "kill -9 $(pgrep -f app.py)\nsystemctl status app",
					check: (H) => H.ran(/\bkill\s+-(9|KILL|SIGKILL)\b/, { ok: true }) && H.svc("app").active === "active",
					hint: "systemd saw an unclean death and restarted it. `journalctl -u app -n 5` shows the restart."
				},
				{
					text: "Stop it the right way, then curl the site through nginx: you get **502 Bad Gateway**.",
					cmd: "sudo systemctl stop app\ncurl -s localhost",
					check: (H) => H.ran(/systemctl\s+stop\s+app/, { ok: true }) && H.out(/502 Bad Gateway/),
					hint: "nginx on port 80 forwards to the app on port 8000. With the app gone, nginx has nobody to talk to."
				},
				{
					text: "Bring the app back and confirm the site answers again.",
					cmd: "sudo systemctl start app\ncurl -s localhost",
					check: (H) => H.svc("app").active === "active" && H.ran(/systemctl\s+(start|restart)\s+app/, { ok: true }),
					hint: "Never leave a lesson with production down."
				},
				{
					text: "Find the earlier **out of memory** kill in the kernel log (dmesg needs root here).",
					cmd: "sudo dmesg | grep -i 'out of memory'",
					check: (H) => H.ran(/dmesg|journalctl/, { out: /Out of memory/ }),
					hint: "Without sudo, dmesg says \"Operation not permitted\". `journalctl -k` or `journalctl -p err` also show it."
				}
			]
		},
		{
			t: "quiz",
			q: "You `kill -9` the app's PID and a few seconds later it is running again with a new PID. Why?",
			options: [
				"kill -9 does not work on Python",
				"The unit has `Restart=on-failure`; systemd restarts it after an unclean exit. Use `systemctl stop` to stop a service",
				"Another user restarted it",
				"The PID was wrong"
			],
			answer: 1,
			why: "For anything systemd manages, use `systemctl stop/restart`. A plain kill looks like a crash, and crashes are exactly what Restart= is there to undo.",
			whyNot: {
				0: "KILL works on every process. The old one did die; a new one was started.",
				2: "The journal shows systemd itself: \"Scheduled restart job, restart counter is at 1\".",
				3: "The old PID vanished, so the kill hit. The new PID is a new process."
			}
		},
		{
			t: "recap",
			points: [
				"`systemctl --failed` → `systemctl status X` → `journalctl -u X -n 20` finds most service problems.",
				"`status=203/EXEC` = could not start the program (path, execute bit, shebang). Fix the file, then `sudo systemctl restart X`.",
				"Managing services needs root; reading status and logs (as `adm`) does not.",
				"Do not `kill` a managed service: `Restart=` brings it back. Use `systemctl stop`.",
				"Kernel messages such as the OOM killer live in `sudo dmesg` and `journalctl -k`."
			],
			cheat: [
				["systemctl --failed", "what is broken"],
				["systemctl status worker", "state, PID, exit code, last logs"],
				["journalctl -u worker -n 20 --no-pager", "recent logs of one unit"],
				["journalctl -p err", "only errors, all units"],
				["systemctl cat worker", "the unit file systemd uses"],
				["sudo systemctl restart worker", "stop + start"],
				["sudo systemctl enable --now nginx", "start now and at boot"],
				["systemctl is-active app", "active / inactive / failed"],
				["sudo dmesg | grep -i 'out of memory'", "OOM killer victims"]
			]
		}
	]
});
lesson({
	id: "disk-full",
	mod: "5",
	title: "The disk is full: df, du and the file that won't go away",
	mins: 8,
	goal: "find what fills a disk, free space safely, and explain why deleting a file sometimes frees nothing.",
	steps: [
		{
			t: "read",
			h: "/ is at 94% and writes start failing",
			body: "The login banner on web-01 said **/ is using 94%**. At 100%, the database stops writing, logs vanish and deploys fail with `No space left on device`.\n\nWork top-down, from the whole disk to the guilty file:\n\n- `df -h`: how full is each filesystem?\n- `du -sh`: which folder is big?\n- `find -size`: which file is big?\n- `lsof +L1`: is a deleted file still holding space?",
			analogy: "`df` is the fuel gauge. `du` walks the car and weighs each bag. They usually agree. When they do not, something is hiding.",
			code: "$ df -h\n$ df -i\n$ sudo du -sh /var/* /srv/* 2>/dev/null | sort -rh | head\n$ find / -size +1G 2>/dev/null"
		},
		{
			t: "viz",
			h: "rm removes a name, not the data",
			body: "A file has a **name** in a folder, an **inode** (its record), and **data blocks**. Space is freed only when nothing points at the inode any more.",
			nodes: {
				name: {
					x: 110,
					y: 90,
					label: "debug.log",
					sub: "name in /var/log/app",
					kind: "a",
					w: 160
				},
				ino: {
					x: 380,
					y: 165,
					label: "inode 262148",
					sub: "links: 1",
					kind: "b",
					w: 150
				},
				data: {
					x: 640,
					y: 165,
					label: "data 6.4G",
					sub: "disk blocks",
					kind: "d",
					shape: "db",
					w: 130,
					h: 70
				}
			},
			edges: [["name", "ino"], ["ino", "data"]],
			frames: [
				{
					cap: "The folder entry `debug.log` points at an **inode**. The inode points at 6.4G of data blocks.",
					do: []
				},
				{
					cap: "The app (python3, PID 905) **opens** the file to write logs. Its file descriptor 4 also points at the inode.",
					do: [
						[
							"add",
							"app",
							{
								x: 110,
								y: 260,
								label: "python3",
								sub: "PID 905 · fd 4",
								kind: "c",
								w: 150
							}
						],
						[
							"link",
							"app",
							"ino",
							"open"
						],
						[
							"send",
							"app",
							"ino",
							"write"
						]
					]
				},
				{
					cap: "`rm debug.log` deletes the **name**. The inode now has 0 links, but fd 4 still points at it.",
					do: [
						[
							"set",
							"name",
							{
								state: "bad",
								sub: "removed"
							}
						],
						[
							"unlink",
							"name",
							"ino"
						],
						[
							"set",
							"ino",
							{ sub: "links: 0 · open: 1" }
						]
					]
				},
				{
					cap: "So `df` shows **no change**. The 6.4G stays in use, and `du` cannot see it because no name points there.",
					do: [
						[
							"set",
							"data",
							{ state: "warn" }
						],
						[
							"note",
							"data",
							"still 6.4G used"
						],
						[
							"focus",
							"app",
							"ino",
							"data"
						]
					]
				},
				{
					cap: "`lsof +L1` lists open files with 0 links. Restart the app: it closes fd 4, the inode is freed, `df` drops.",
					do: [
						[
							"set",
							"app",
							{ sub: "restarted · new PID" }
						],
						[
							"unlink",
							"app",
							"ino"
						],
						[
							"set",
							"ino",
							{
								state: "off",
								sub: "freed"
							}
						],
						[
							"set",
							"data",
							{
								state: "ok",
								label: "free space"
							}
						]
					]
				},
				{
					cap: "Safer next time: `: > debug.log` **truncates** the data to 0 bytes. The name and fd stay, and the space is freed at once.",
					do: [
						[
							"set",
							"name",
							{
								state: "ok",
								sub: "kept, 0 bytes"
							}
						],
						[
							"link",
							"name",
							"ino"
						],
						[
							"note",
							"name",
							": > file empties it in place"
						]
					]
				}
			],
			predict: {
				at: 3,
				q: "You `rm` a 6.4G log that the app still has open. How much does `df` say you freed?",
				options: [
					"6.4G, the size of the file",
					"Nothing, until the app closes the file",
					"About half, the rest is cached"
				],
				answer: 1,
				why: "rm only removes the name. The data belongs to the inode, and an open file descriptor keeps the inode alive. The space returns when the last process closes it."
			}
		},
		{
			t: "try",
			h: "Find what fills the disk",
			body: "You are `deploy` on web-01. If you are still inside a pod, type `exit` first.",
			tasks: [
				{
					text: "Check how full each filesystem is with `df -h`. Then check inodes with `df -i`.",
					cmd: "df -h\ndf -i",
					check: (H) => H.ran(/^\s*df\s+-\w*h/, {
						host: "web-01",
						ok: true
					}) && H.ran(/^\s*df\s+-\w*i/, {
						host: "web-01",
						ok: true
					}),
					hint: "A disk can be \"full\" with free bytes when it runs out of inodes (millions of tiny files). `df -i` shows that."
				},
				{
					text: "Rank the biggest folders under /var and /srv: `sudo du -sh /var/* /srv/* 2>/dev/null | sort -rh | head`",
					cmd: "sudo du -sh /var/* /srv/* 2>/dev/null | sort -rh | head",
					check: (H) => H.ran(/\bdu\s+-\w*s/, {
						host: "web-01",
						ok: true
					}),
					hint: "`sort -rh` sorts human sizes like 6.0G and 8.4G biggest first. `sudo` lets du read folders you cannot open."
				},
				{
					text: "Find every file bigger than 1 GB on the whole machine.",
					cmd: "find / -size +1G 2>/dev/null",
					check: (H) => H.ran(/find\s.*-size\s+\+/, {
						host: "web-01",
						out: /\.(gz|log)/
					}),
					hint: "`2>/dev/null` hides the \"Permission denied\" noise from folders you cannot read."
				},
				{
					text: "Delete the backups older than 20 days with `find … -type f -mtime +20 -delete`.",
					cmd: "ls -lh /srv/backups\nfind /srv/backups -type f -mtime +20 -delete\nls -lh /srv/backups",
					check: (H) => !H.file("web-01", "/srv/backups/shop-2026-10-01.tar.gz") && !H.file("web-01", "/srv/backups/shop-2026-10-15.tar.gz"),
					hint: "Run the `find` without `-delete` first to see what it would remove. `-type f` stops it touching the folder itself."
				}
			]
		},
		{
			t: "try",
			h: "The file that will not go away",
			body: "Now the big log. Watch `df` closely after each step.",
			tasks: [
				{
					text: "Delete the 6.4G debug log, then run `df -h /` again. Did the space come back?",
					cmd: "rm /var/log/app/debug.log\ndf -h /",
					check: (H) => H.ran(/rm\s.*debug\.log/, { host: "web-01" }),
					hint: "If the file is already gone from an earlier experiment, just run `df -h /` and move on."
				},
				{
					text: "Find deleted files that a process still holds open.",
					cmd: "lsof +L1",
					check: (H) => H.ran(/lsof\s.*\+L1/, { host: "web-01" }),
					hint: "`+L1` means \"link count below 1\": files with no name left. The PID column tells you which program to restart."
				},
				{
					text: "Restart the app so it lets go of the file, then check `df -h /`.",
					cmd: "sudo systemctl restart app\ndf -h /",
					check: (H) => H.ran(/systemctl\s+restart\s+app/, {
						host: "web-01",
						ok: true
					}) && !(H.vm.deleted || []).length,
					hint: "Restarting needs root: `sudo systemctl restart app`."
				}
			]
		},
		{
			t: "quiz",
			q: "A 6 GB log is filling the disk and the app writes to it all the time. You cannot restart the app right now. What frees the space safely?",
			options: [
				"`rm app.log`",
				"`: > app.log`",
				"`mv app.log /tmp/`",
				"`chmod 000 app.log`"
			],
			answer: 1,
			why: "`: > file` truncates the data to zero bytes while the name and the open file descriptor stay. The space is freed at once, and the app keeps writing to the same file.",
			whyNot: {
				0: "rm removes the name only. The app still holds the file open, so the 6 GB stays used and is now invisible to du.",
				2: "mv within the same disk just renames it. The data does not move or shrink, and the app keeps writing to it.",
				3: "Permissions are checked when a file is opened. The app already has it open, so it keeps writing, and nothing is freed."
			}
		},
		{
			t: "recap",
			points: [
				"Go top-down: `df -h` (which disk) → `du -sh … | sort -rh` (which folder) → `find -size +1G` (which file).",
				"`df -i` catches the other kind of full: no free inodes.",
				"`rm` frees space only when no process has the file open. Check with `lsof +L1`, then restart the holder.",
				"For a live log, truncate with `: > file` instead of rm."
			],
			cheat: [
				["df -h", "space used per filesystem"],
				["df -i", "inodes used per filesystem"],
				["sudo du -sh /var/* 2>/dev/null | sort -rh | head", "biggest folders first"],
				["find / -size +1G 2>/dev/null", "files over 1 GB"],
				["find /srv/backups -type f -mtime +20 -delete", "delete files older than 20 days"],
				["lsof +L1", "deleted files still held open"],
				[": > /var/log/app/app.log", "empty a file in place"]
			]
		}
	]
});
lesson({
	id: "network-vm",
	mod: "5",
	title: "Is it the network? A checklist from the VM",
	mins: 8,
	goal: "trace a request hop by hop and tell \"refused\", \"timed out\" and \"no such name\" apart.",
	steps: [
		{
			t: "read",
			h: "/api/orders is broken. Whose fault is it?",
			body: "Users get errors on `/api/orders`. The app log says `could not connect to db.internal:5432: connection timed out`. \"It's the network\" is a guess. Check each hop instead.\n\n- **Me:** which IP and route do I have? (`ip a`, `ip r`)\n- **Listening:** is the program up on its port? (`ss -tlnp`)\n- **Local:** does it answer here? (`curl -v localhost`)\n- **Name:** does the name resolve? (`getent hosts`)\n- **Remote:** can I reach the port? (`nc -zv`)",
			analogy: "Calling a shop. No such number is DNS failing. \"Nobody here by that name\" is a refused connection. Endless ringing with no answer is a timeout: the call never reached anyone.",
			code: "$ ip a\n$ ss -tlnp\n$ curl -v localhost\n$ getent hosts db.internal\n$ nc -zv -w 3 db.internal 5432"
		},
		{
			t: "viz",
			h: "One request, four hops, three ways to fail",
			nodes: {
				you: {
					x: 80,
					y: 120,
					label: "curl",
					sub: "web-01",
					kind: "a",
					shape: "pill",
					w: 110
				},
				ngx: {
					x: 260,
					y: 120,
					label: "nginx :80",
					kind: "b",
					w: 130
				},
				app: {
					x: 450,
					y: 120,
					label: "app :8000",
					kind: "c",
					w: 130
				},
				db: {
					x: 655,
					y: 120,
					label: "db.internal",
					sub: "10.0.2.15:5432",
					kind: "d",
					w: 150
				}
			},
			edges: [
				["you", "ngx"],
				["ngx", "app"],
				[
					"app",
					"db",
					{ dash: true }
				]
			],
			frames: [
				{
					cap: "`curl localhost` hits **nginx** on port 80. nginx forwards the request to the Python **app** on port 8000.",
					do: [[
						"send",
						"you",
						"ngx",
						"GET /"
					], [
						"send",
						"ngx",
						"app",
						"proxy"
					]]
				},
				{
					cap: "`/api/orders` needs the database. The app first asks DNS (here `/etc/hosts`) for **db.internal** and gets 10.0.2.15.",
					do: [
						[
							"add",
							"dns",
							{
								x: 450,
								y: 260,
								label: "/etc/hosts",
								sub: "db.internal → 10.0.2.15",
								kind: "n",
								w: 190
							}
						],
						[
							"link",
							"app",
							"dns",
							{ dash: true }
						],
						[
							"send",
							"app",
							"dns",
							"db.internal?"
						]
					]
				},
				{
					cap: "**Refused**: the machine answers \"nothing listens on that port\" right away. Example: `curl localhost:9999` → curl error 7.",
					do: [[
						"add",
						"x1",
						{
							x: 260,
							y: 260,
							label: "refused",
							sub: "answer: no one home",
							kind: "e",
							state: "bad",
							w: 160
						}
					], [
						"note",
						"x1",
						"instant reply"
					]]
				},
				{
					cap: "The app sends a TCP SYN to 10.0.2.15:5432 and waits… and waits. No reply of any kind comes back.",
					do: [[
						"send",
						"app",
						"db",
						"SYN",
						"warn"
					], [
						"set",
						"db",
						{ state: "warn" }
					]]
				},
				{
					cap: "**Timed out**: a firewall or security group silently drops the packets. Fix the rule, not the app.",
					do: [
						[
							"set",
							"app",
							{
								state: "bad",
								sub: "500: db timeout"
							}
						],
						[
							"set",
							"ngx",
							{
								state: "warn",
								sub: "504 to the user"
							}
						],
						[
							"note",
							"db",
							"packets dropped"
						]
					]
				},
				{
					cap: "**NXDOMAIN**: the name does not exist, so no packet is ever sent. `curl http://nope.internal` → curl error 6.",
					do: [[
						"add",
						"x3",
						{
							x: 655,
							y: 260,
							label: "no such name",
							sub: "curl: (6)",
							kind: "e",
							state: "bad",
							w: 150
						}
					], [
						"focus",
						"x1",
						"x3",
						"db"
					]]
				}
			],
			predict: {
				at: 4,
				q: "`nc -zv -w 3 db.internal 5432` waits 3 seconds, then says \"timed out\". What does that tell you?",
				options: [
					"The database is down",
					"Something between us drops the packets (firewall/security group)",
					"The name db.internal is wrong"
				],
				answer: 1,
				why: "A machine that is up but has nothing on the port answers instantly with \"refused\". Silence until the timer runs out means the packets never got a reply: usually a firewall rule."
			}
		},
		{
			t: "try",
			h: "Walk the hops",
			body: "Run these on web-01 (type `exit` first if you are in a pod).",
			tasks: [
				{
					text: "See your IP address and your default route.",
					cmd: "ip a\nip r",
					check: (H) => H.ran(/^\s*ip\s+(-br\s+)?a(ddr?)?\b/, {
						host: "web-01",
						ok: true
					}) && H.ran(/^\s*ip\s+r(oute)?\b/, {
						host: "web-01",
						ok: true
					}),
					hint: "`ip a` shows addresses per interface. `ip r` shows where packets go; \"default via\" is the gateway."
				},
				{
					text: "List who listens on which TCP port, with process names: `sudo ss -tlnp`",
					cmd: "sudo ss -tlnp",
					check: (H) => H.ran(/sudo\s+ss\s+-\w*l/, {
						host: "web-01",
						ok: true
					}),
					hint: "Without sudo you only see the names of your own processes. t = TCP, l = listening, n = numbers, p = process."
				},
				{
					text: "Follow a request through nginx with `curl -v localhost`.",
					cmd: "curl -v localhost",
					check: (H) => H.ran(/curl\s.*-v.*localhost|curl\s+localhost.*-v/, {
						host: "web-01",
						ok: true
					}),
					hint: "Lines with `>` are what you sent. Lines with `<` are what came back."
				},
				{
					text: "Ask the app directly for `/api/orders` and read the real error.",
					cmd: "curl -s localhost:8000/api/orders",
					check: (H) => H.out(/could not connect to db\.internal/, { host: "web-01" }),
					hint: "nginx only says 504. Skipping it (port 8000) shows the app's own message."
				}
			]
		},
		{
			t: "try",
			h: "Name, refused or timed out?",
			body: "Make each failure happen once, so you recognise it at 3 a.m.",
			tasks: [
				{
					text: "Resolve db.internal the way programs do: `getent hosts db.internal`",
					cmd: "getent hosts db.internal",
					check: (H) => H.ran(/getent\s+(a?hosts)\s+db\.internal/, {
						host: "web-01",
						ok: true
					}),
					hint: "`getent` follows /etc/hosts first, then DNS, just like the app. `dig` asks DNS only."
				},
				{
					text: "Test the database port with a 3-second limit: `nc -zv -w 3 db.internal 5432`",
					cmd: "nc -zv -w 3 db.internal 5432",
					check: (H) => H.ran(/nc\s.*db\.internal\s+5432/, {
						host: "web-01",
						err: /timed out/
					})
				},
				{
					text: "Now see a **refused** connection on a port nobody uses.",
					cmd: "curl localhost:9999",
					check: (H) => H.ran(/curl/, {
						host: "web-01",
						err: /\(7\)/
					})
				},
				{
					text: "And a name that does not exist.",
					cmd: "curl http://nope.internal",
					check: (H) => H.ran(/curl/, {
						host: "web-01",
						err: /\(6\)/
					})
				},
				{
					text: "Print just the HTTP status code of the home page.",
					cmd: "curl -o /dev/null -s -w '%{http_code}\\n' localhost",
					check: (H) => H.ran(/curl\s.*-w/, {
						host: "web-01",
						ok: true,
						out: /^\d{3}\s*$/m
					}),
					hint: "`-o /dev/null` throws the body away, `-s` hides the progress bar, `-w` prints what you ask for."
				}
			]
		},
		{
			t: "try",
			h: "Be the server for a minute",
			tasks: [
				{
					text: "Start a tiny web server on port 8080 in the background.",
					cmd: "python3 -m http.server 8080 &",
					check: (H) => H.ran(/http\.server\s+8080\s*&/, { host: "web-01" }),
					hint: "The `&` gives you your prompt back. Without it the server blocks the terminal."
				},
				{
					text: "Check it listens, then ask it for its status code.",
					cmd: "ss -tln\ncurl -s -o /dev/null -w '%{http_code}\\n' localhost:8080",
					check: (H) => H.ran(/curl\s.*localhost:8080/, {
						host: "web-01",
						ok: true
					})
				},
				{
					text: "Stop it and watch the same curl get **refused**.",
					cmd: "pkill -f http.server\ncurl localhost:8080",
					check: (H) => !H.proc("web-01", /http\.server 8080/) && H.ran(/curl\s.*localhost:8080/, {
						host: "web-01",
						err: /\(7\)/
					}),
					hint: "`kill %1` also works if it is your first background job; `jobs` lists them."
				}
			]
		},
		{
			t: "quiz",
			q: "`curl db.internal:5432` returns `curl: (7) Failed to connect … Couldn't connect to server` instantly. What is the most likely cause?",
			options: [
				"A firewall drops the packets",
				"The host is up, but nothing listens on 5432",
				"db.internal does not resolve"
			],
			answer: 1,
			why: "An instant \"refused\" means a machine answered and said no program has that port open. Check that the database runs and listens on that port and address.",
			whyNot: {
				0: "Dropped packets get no answer, so curl waits and ends with error 28 (timed out), not an instant 7.",
				2: "A name that does not resolve fails with error 6 \"Could not resolve host\" before any connection."
			}
		},
		{
			t: "recap",
			points: [
				"Check hop by hop: `ip a`/`ip r` → `ss -tlnp` → `curl -v localhost` → `getent hosts` → `nc -zv`.",
				"**Refused** (curl 7) = host up, nothing listening. **Timed out** (curl 28) = packets dropped. **Could not resolve** (curl 6) = DNS or /etc/hosts.",
				"Use `-m 5` or `-w 3` so a dead host costs you seconds, not minutes.",
				"Skip the proxy (`curl localhost:8000`) to see the app's own error."
			],
			cheat: [
				["ip a", "my addresses"],
				["ip r", "my routes and default gateway"],
				["sudo ss -tlnp", "listening TCP ports with process names"],
				["curl -v localhost", "request and response headers"],
				["curl -o /dev/null -s -w '%{http_code}\\n' localhost", "just the status code"],
				["getent hosts db.internal", "resolve like a program does"],
				["nc -zv -w 3 db.internal 5432", "is the TCP port reachable?"],
				["curl -m 5 http://db.internal:5432", "give up after 5 seconds"]
			]
		}
	]
});
lesson({
	id: "pod-debugging",
	mod: "5",
	title: "Debugging inside pods: DNS, missing tools, memory limits",
	mins: 9,
	goal: "debug name lookups, connections and memory inside pods, even when curl, ps and free are missing.",
	steps: [
		{
			t: "read",
			h: "\"It works on my laptop\" — but not in the pod",
			body: "The worker pod keeps restarting and the api pod cannot reach `postgres`. Inside a pod, three things differ from a VM:\n\n- **DNS** has search domains. Short names only work inside the same namespace.\n- **Tools are missing.** Alpine has `wget` but not `curl`. Debian slim has no `ps`, `curl` or `nc`.\n- **Memory** is limited by a cgroup. `free` shows the whole node, not your limit.",
			analogy: "A pod is a hotel room. Calling \"reception\" works from any room. Calling \"Bob\" only works if Bob is on your floor (your namespace).",
			code: "$ cat /etc/resolv.conf\n$ nslookup postgres.db\n$ cat /sys/fs/cgroup/memory.max"
		},
		{
			t: "viz",
			h: "How a pod looks up \"postgres\"",
			body: "`/etc/resolv.conf` says `search default.svc.cluster.local svc.cluster.local cluster.local` and `options ndots:5`. A name with fewer than 5 dots is tried with each search domain first.",
			nodes: {
				pod: {
					x: 90,
					y: 165,
					label: "api pod",
					sub: "namespace default",
					kind: "a",
					w: 140
				},
				dns: {
					x: 320,
					y: 165,
					label: "CoreDNS",
					sub: "10.96.0.10",
					kind: "b",
					w: 120
				},
				q1: {
					x: 600,
					y: 45,
					label: "postgres.default",
					sub: ".svc.cluster.local",
					kind: "n",
					w: 220
				},
				q2: {
					x: 600,
					y: 125,
					label: "postgres.svc",
					sub: ".cluster.local",
					kind: "n",
					w: 220
				},
				q3: {
					x: 600,
					y: 205,
					label: "postgres.cluster",
					sub: ".local",
					kind: "n",
					w: 220
				},
				q4: {
					x: 600,
					y: 285,
					label: "postgres",
					sub: "as typed",
					kind: "n",
					w: 220
				}
			},
			edges: [["pod", "dns"]],
			frames: [
				{
					cap: "The app connects to **postgres**. It has 0 dots, fewer than ndots:5, so the resolver tries the search list first.",
					do: [[
						"send",
						"pod",
						"dns",
						"postgres?"
					]]
				},
				{
					cap: "Try 1: **postgres.default.svc.cluster.local**. There is no postgres Service in namespace default → NXDOMAIN.",
					do: [
						[
							"link",
							"dns",
							"q1"
						],
						[
							"send",
							"dns",
							"q1",
							"?"
						],
						[
							"set",
							"q1",
							{ state: "bad" }
						]
					]
				},
				{
					cap: "Tries 2 and 3 add **svc.cluster.local** and **cluster.local**. Both are wrong too.",
					do: [
						[
							"link",
							"dns",
							"q2"
						],
						[
							"link",
							"dns",
							"q3"
						],
						[
							"set",
							"q2",
							{ state: "bad" }
						],
						[
							"set",
							"q3",
							{ state: "bad" }
						]
					]
				},
				{
					cap: "Last try: the name **as typed**. No public \"postgres\" exists either. The lookup fails: `can't find postgres: NXDOMAIN`.",
					do: [
						[
							"link",
							"dns",
							"q4"
						],
						[
							"set",
							"q4",
							{ state: "bad" }
						],
						[
							"set",
							"pod",
							{
								state: "bad",
								sub: "NXDOMAIN"
							}
						]
					]
				},
				{
					cap: "Now try **postgres.db** (Service postgres in namespace db). The first search candidate is `postgres.db.svc.cluster.local`.",
					do: [
						[
							"set",
							"q1",
							{
								label: "postgres.db.svc",
								sub: ".cluster.local",
								state: void 0
							}
						],
						[
							"set",
							"q2",
							{ state: "off" }
						],
						[
							"set",
							"q3",
							{ state: "off" }
						],
						[
							"set",
							"q4",
							{ state: "off" }
						],
						[
							"set",
							"pod",
							{
								state: void 0,
								sub: "namespace default"
							}
						]
					]
				},
				{
					cap: "That name exists: **10.96.4.2**, the Service IP. One query, done.",
					do: [
						[
							"set",
							"q1",
							{
								state: "ok",
								sub: "→ 10.96.4.2"
							}
						],
						[
							"send",
							"q1",
							"dns",
							"10.96.4.2",
							"ok"
						],
						[
							"send",
							"dns",
							"pod",
							"10.96.4.2",
							"ok"
						]
					]
				}
			],
			predict: {
				at: 5,
				q: "From a pod in namespace default, you look up `postgres.db`. Which query answers?",
				options: [
					"`postgres.db.svc.cluster.local` (the first search domain)",
					"`postgres.db` exactly as typed",
					"None: you must type the full name"
				],
				answer: 0,
				why: "`postgres.db` has 1 dot, fewer than 5, so search domains go first. Adding `.svc.cluster.local` gives the real Service name `postgres.db.svc.cluster.local`."
			}
		},
		{
			t: "try",
			h: "Inside the api pod (Alpine, busybox)",
			tasks: [
				{
					text: "Open a shell in the api pod and read its DNS settings.",
					cmd: "kubectl exec -it api-6f7d9c-x2k -- sh\ncat /etc/resolv.conf",
					check: (H) => H.ran(/resolv\.conf/, {
						host: "api",
						ok: true
					}),
					hint: "Use `sh`. There is no bash in Alpine."
				},
				{
					text: "Look up `postgres`, then `postgres.db`. Compare.",
					cmd: "nslookup postgres\nnslookup postgres.db",
					check: (H) => H.ran(/nslookup\s+postgres\s*$/, { host: "api" }) && H.ran(/nslookup\s+postgres\.db/, {
						host: "api",
						ok: true
					}),
					hint: "The database Service lives in namespace `db`. From namespace default you need `<service>.<namespace>`."
				},
				{
					text: "No curl here. Call the api Service with `wget` and test the database port with `nc`.",
					cmd: "wget -qO- api\nnc -zv postgres.db 5432",
					check: (H) => H.ran(/wget\s.*-\w*O/, {
						host: "api",
						ok: true
					}) && H.ran(/nc\s.*postgres\.db\s+5432/, {
						host: "api",
						ok: true
					}),
					hint: "`wget -qO- URL` prints the body to the terminal, like `curl -s URL`."
				},
				{
					text: "Ping the api Service and see it fail, even though wget worked.",
					cmd: "ping -c 2 api",
					check: (H) => H.ran(/ping\s.*api/, { host: "api" }),
					hint: "Service IPs are virtual. Only TCP/UDP ports are forwarded, so ICMP ping never gets an answer."
				},
				{
					text: "Compare the memory `free` reports with this container's real limit.",
					cmd: "free -h\ncat /sys/fs/cgroup/memory.max",
					check: (H) => H.ran(/memory\.max/, {
						host: "api",
						ok: true
					}) && H.ran(/^\s*free/, { host: "api" }),
					hint: "memory.max is in bytes: 536870912 = 512 MiB."
				}
			]
		},
		{
			t: "quiz",
			q: "In a pod, `ping api` shows 100% packet loss, but `wget -qO- api` returns JSON. What is going on?",
			options: [
				"The api pod is crashing",
				"Service IPs only forward TCP/UDP ports, not ping",
				"DNS gives different answers to ping and wget"
			],
			answer: 1,
			why: "A ClusterIP is a virtual address that kube-proxy turns into port forwarding rules. ICMP has no port, so nothing answers ping. Test Services with a real connection: wget, curl or nc.",
			whyNot: {
				0: "wget got a real answer through the Service, so a pod behind it is running.",
				2: "Both resolved `api` to the same 10.96.0.20. The difference is the protocol, not DNS."
			}
		},
		{
			t: "try",
			h: "Inside the worker pod (Debian slim, almost no tools)",
			body: "This pod was OOM-killed 3 times. It has bash and python3, but no `ps`, `curl`, `nc` or `free`.",
			tasks: [
				{
					text: "Leave the api pod, open bash in the worker pod, and try `ps`.",
					cmd: "exit\nkubectl exec -it worker-5c8b4-q9z -- bash\nps",
					check: (H) => H.ran(/^\s*ps\b/, { host: "worker" })
				},
				{
					text: "No ps? Read PID 1 straight from /proc.",
					cmd: "cat /proc/1/cmdline; echo",
					check: (H) => H.ran(/\/proc\/1\//, {
						host: "worker",
						ok: true
					}),
					hint: "`ps` itself just reads /proc. `ls /proc` shows one folder per PID."
				},
				{
					text: "No nc? Test the database port with bash's built-in `/dev/tcp`.",
					cmd: "timeout 3 bash -c '</dev/tcp/postgres.db/5432' && echo open",
					check: (H) => H.ran(/\/dev\/tcp\/postgres\.db\/5432/, {
						host: "worker",
						ok: true
					}),
					hint: "Opening `/dev/tcp/HOST/PORT` makes bash connect. It is a bash feature: it does not work in zsh or busybox sh."
				},
				{
					text: "No curl? Use python3 to call the api Service.",
					cmd: "python3 -c \"import urllib.request; print(urllib.request.urlopen('http://api').read().decode())\"",
					check: (H) => H.ran(/python3?\s+-c/, {
						host: "worker",
						ok: true
					})
				},
				{
					text: "Read the cgroup: the memory limit and how often the kernel killed this container.",
					cmd: "cat /sys/fs/cgroup/memory.max\ncat /sys/fs/cgroup/memory.events",
					check: (H) => H.out(/oom_kill\s+[1-9]/, { host: "worker" }),
					hint: "`oom_kill 3` means the kernel killed a process 3 times for going over memory.max (268435456 bytes = 256 MiB)."
				}
			]
		},
		{
			t: "try",
			h: "Back on the VM: confirm it with kubectl",
			tasks: [
				{
					text: "Leave the pod.",
					cmd: "exit",
					check: (H) => H.ran(/^\s*exit/, { host: "worker" }) && H.at("web-01")
				},
				{
					text: "Describe the worker pod. Find **Last State**, **Reason** and **Exit Code**.",
					cmd: "kubectl describe pod worker-5c8b4-q9z",
					check: (H) => H.ran(/\b(kubectl|kc|k)\s+describe\s+(pods?\s+|pods?\/)?worker/, {
						host: "web-01",
						ok: true
					}),
					hint: "Exit code 137 = 128 + 9: the process got SIGKILL. With Reason OOMKilled, the memory limit did it."
				},
				{
					text: "Read the logs of the crashed container, not the current one.",
					cmd: "kubectl logs worker-5c8b4-q9z --previous",
					check: (H) => H.ran(/\b(kubectl|kc|k)\s+logs\s.*worker.*(--previous|\s-p\b)/, {
						host: "web-01",
						ok: true
					}),
					hint: "Without `--previous` you see the fresh container that has not crashed yet."
				}
			]
		},
		{
			t: "recap",
			points: [
				"In pods, short names only reach Services in your own namespace. Use `service.namespace` (`postgres.db`) across namespaces.",
				"Missing tools: `wget -qO-` for curl, `cat /proc/1/cmdline` for ps, `bash -c '</dev/tcp/host/port'` or python3 for nc.",
				"Service IPs never answer ping. Test them with a real TCP connection.",
				"`free` shows the node. The container limit is `/sys/fs/cgroup/memory.max`; kills show in `memory.events` and as `OOMKilled`, exit code 137.",
				"Anything you `apk add` disappears when the pod restarts, so fix the image, not the container."
			],
			cheat: [
				["cat /etc/resolv.conf", "search domains and ndots"],
				["nslookup postgres.db", "resolve service.namespace"],
				["wget -qO- api", "curl replacement in busybox"],
				["timeout 3 bash -c '</dev/tcp/postgres.db/5432' && echo open", "port test with no nc"],
				["cat /sys/fs/cgroup/memory.max", "real memory limit (bytes)"],
				["kubectl describe pod worker-5c8b4-q9z", "Last State: OOMKilled, exit 137"],
				["kubectl logs worker-5c8b4-q9z --previous", "logs of the crashed container"]
			]
		}
	]
});
lesson({
	id: "shell-scripts",
	mod: "6",
	title: "Shell scripts that fail loudly",
	mins: 8,
	goal: "write a small script, make it executable, and make it stop at the first failure instead of lying.",
	steps: [
		{
			t: "read",
			h: "The script said \"done\". It was not done.",
			body: "A deploy script copied a config, the copy failed, and the last line still printed **deploy finished**. By default a shell script runs every line, whatever happens to the line before it. The exit status is only the last command's status.\n\nThree habits fix this:\n\n- Start with a **shebang** (`#!/bin/bash`) and `chmod +x`.\n- Add `set -e` (stop on errors), `set -u` (unset variables are errors) and `set -o pipefail` (a failing pipe stage counts). Together they are usually written `set -euo pipefail`.\n- **Quote** your variables: `\"$file\"`, not `$file`.",
			analogy: "A script without `set -e` is a cook who burns the sauce and serves the plate anyway, with a smile.",
			code: "#!/bin/bash\nset -e\nset -u\nset -o pipefail\ntarget=${1:-localhost}\ncurl -fs -o /dev/null \"http://$target\"\necho \"web ok\""
		},
		{
			t: "viz",
			h: "The same script, with and without set -e",
			nodes: {
				l1: {
					x: 150,
					y: 50,
					label: "echo checking",
					kind: "n",
					w: 220,
					shape: "term"
				},
				l2: {
					x: 150,
					y: 120,
					label: "curl -fs localhost:9999",
					kind: "n",
					w: 220,
					shape: "term"
				},
				l3: {
					x: 150,
					y: 190,
					label: "echo \"web ok\"",
					kind: "n",
					w: 220,
					shape: "term"
				},
				rc: {
					x: 150,
					y: 280,
					label: "exit status",
					sub: "?",
					kind: "b",
					w: 150
				},
				out: {
					x: 560,
					y: 120,
					label: "terminal",
					sub: "what you see",
					kind: "a",
					w: 160
				}
			},
			frames: [
				{
					cap: "bash runs a script **one line at a time**, top to bottom. Line 1 prints \"checking\".",
					do: [
						[
							"set",
							"l1",
							{ state: "ok" }
						],
						[
							"link",
							"l1",
							"out",
							{ dash: true }
						],
						[
							"send",
							"l1",
							"out",
							"checking"
						]
					]
				},
				{
					cap: "Line 2: curl cannot connect. It prints nothing (`-s`) and **exits with 7**.",
					do: [[
						"set",
						"l2",
						{ state: "bad" }
					], [
						"note",
						"l2",
						"exit 7"
					]]
				},
				{
					cap: "Without `set -e`, bash ignores that and **runs line 3** anyway. \"web ok\" appears. It is a lie.",
					do: [
						[
							"set",
							"l3",
							{ state: "warn" }
						],
						[
							"link",
							"l3",
							"out",
							{
								dash: true,
								tone: "warn"
							}
						],
						[
							"send",
							"l3",
							"out",
							"web ok",
							"warn"
						]
					]
				},
				{
					cap: "The script's exit status is the **last** command's: echo succeeded, so it returns **0**. Monitoring thinks all is well.",
					do: [[
						"set",
						"rc",
						{
							sub: "0 (success!?)",
							state: "warn"
						}
					], [
						"link",
						"l3",
						"rc"
					]]
				},
				{
					cap: "Now add `set -e` at the top and run it again.",
					do: [
						[
							"set",
							"l1",
							{ label: "set -e; echo checking" }
						],
						[
							"set",
							"l3",
							{ state: "off" }
						],
						[
							"unlink",
							"l3",
							"out"
						],
						[
							"unlink",
							"l3",
							"rc"
						],
						[
							"set",
							"rc",
							{
								sub: "?",
								state: void 0
							}
						]
					]
				},
				{
					cap: "With `set -e`, the failing curl **stops the script**. Line 3 never runs, and the script exits with curl's code: **7**.",
					do: [
						[
							"link",
							"l2",
							"rc",
							{ tone: "bad" }
						],
						[
							"set",
							"rc",
							{
								sub: "7 (failed)",
								state: "bad"
							}
						],
						[
							"note",
							"l3",
							"never runs"
						]
					]
				}
			],
			predict: {
				at: 5,
				q: "With `set -e` at the top, curl on line 2 fails with code 7. What happens next?",
				options: [
					"Line 3 still prints \"web ok\", exit status 0",
					"The script stops at line 2 and exits with 7",
					"bash asks whether to continue"
				],
				answer: 1,
				why: "`set -e` makes the shell exit as soon as a command fails (outside if/&&/||). The script's exit status is the failing command's code."
			}
		},
		{
			t: "try",
			h: "Write a health check",
			body: "`~/bin` is already on your PATH (see `~/.zshrc`), so scripts there run by name. The command below writes the script with `printf`, one line per argument.",
			tasks: [
				{
					text: "Create `~/bin/healthcheck.sh`, then read it back with `cat`.",
					cmd: "printf '%s\\n' '#!/bin/bash' 'target=${1:-localhost}' 'echo \"checking $target\"' 'curl -fs -o /dev/null \"http://$target\"' 'echo \"web ok\"' > ~/bin/healthcheck.sh\ncat ~/bin/healthcheck.sh",
					check: (H) => {
						const f = H.file("web-01", "/home/deploy/bin/healthcheck.sh");
						return !!f && /curl/.test(f.c || "");
					},
					hint: "`${1:-localhost}` means \"the first argument, or localhost if there is none\". You could also use `vi ~/bin/healthcheck.sh`."
				},
				{
					text: "Run it. It is not executable yet, so fix that with `chmod +x`, then run it again.",
					cmd: "healthcheck.sh\nchmod +x ~/bin/healthcheck.sh\nhealthcheck.sh",
					check: (H) => H.ran(/^\s*(~\/bin\/|\.\/)?healthcheck\.sh\s*$/, {
						host: "web-01",
						ok: true,
						out: /^web ok$/m
					}),
					hint: "New files get mode 644 (no x). The shell refuses to run them until you add the execute bit."
				},
				{
					text: "Point it at a dead port and look at the output and `$?`.",
					cmd: "healthcheck.sh localhost:9999; echo \"exit=$?\"",
					check: (H) => H.ran(/^\s*(~\/bin\/|\.\/)?healthcheck\.sh\s+\S*:9999/, {
						host: "web-01",
						out: /^web ok$/m
					}),
					hint: "It says \"web ok\" and exit 0 although curl failed. That is the bug."
				}
			]
		},
		{
			t: "try",
			h: "Make it fail loudly",
			tasks: [
				{
					text: "Insert `set -e` as line 2 with `sed -i`, then check the top of the file.",
					cmd: "sed -i '2i set -e' ~/bin/healthcheck.sh\nhead -3 ~/bin/healthcheck.sh",
					check: (H) => {
						const f = H.file("web-01", "/home/deploy/bin/healthcheck.sh");
						return !!f && /^set -e/m.test(f.c || "");
					},
					hint: "`2i TEXT` inserts TEXT before line 2. `-i` edits the file in place."
				},
				{
					text: "Run it against the dead port again. It should stop before \"web ok\" and exit with 7.",
					cmd: "healthcheck.sh localhost:9999; echo \"exit=$?\"",
					check: (H) => H.ev.some((e) => /healthcheck\.sh\s+\S*:9999/.test(e.line) && /checking/.test(e.out) && !/web ok/.test(e.out))
				},
				{
					text: "Turn on tracing with `set -x` and watch each line run, prefixed with `+`.",
					cmd: "sed -i '2a set -x' ~/bin/healthcheck.sh\nhealthcheck.sh",
					check: (H) => H.ran(/healthcheck\.sh/, {
						host: "web-01",
						err: /^\+.*curl/m
					}),
					hint: "Tracing goes to stderr, so it never mixes into data you pipe somewhere."
				}
			]
		},
		{
			t: "quiz",
			q: "Your script runs `rm -rf $dir/*` and `dir` was never set. With `set -u`, what happens?",
			options: [
				"It runs `rm -rf /*` (deletes everything it can)",
				"It stops with \"dir: unbound variable\" before rm runs",
				"rm deletes the current folder"
			],
			answer: 1,
			why: "`set -u` turns an unset variable into an error, so the line fails before rm starts. Without it, `$dir` silently becomes empty and the command becomes `rm -rf /*`.",
			whyNot: {
				0: "That is exactly what happens **without** `set -u`. With it, the shell refuses to expand the unset variable.",
				2: "An unset variable is not replaced by the current folder. Without `set -u` it becomes an empty string, which is far worse."
			}
		},
		{
			t: "quiz",
			q: "A file is called `my report.txt` (with a space). Which line in a bash script deletes it correctly?",
			options: [
				"`rm $f`",
				"`rm \"$f\"`",
				"`rm '$f'`"
			],
			answer: 1,
			why: "Double quotes keep the value as one word and still expand the variable. In bash, an unquoted `$f` splits on spaces into `my` and `report.txt`.",
			whyNot: {
				0: "bash splits the unquoted value into two words, so rm tries to delete `my` and `report.txt`. (zsh does not split, which hides this bug until the script runs under bash.)",
				2: "Single quotes stop expansion: rm looks for a file literally named `$f`."
			}
		},
		{
			t: "recap",
			points: [
				"Start scripts with `#!/bin/bash`, then `chmod +x` them. Put them in a folder on your PATH, like `~/bin`.",
				"`set -e` stops at the first failure, `set -u` catches unset variables, `set -o pipefail` catches failures inside pipes. Together: `set -euo pipefail`.",
				"A script's exit status is its last command's. Check it with `echo $?`.",
				"`set -x` (or `bash -x script`) prints each line before it runs.",
				"Quote variables: `\"$f\"`. Use `${1:-default}` for optional arguments."
			],
			cheat: [
				["chmod +x ~/bin/healthcheck.sh", "make a script executable"],
				["healthcheck.sh localhost:9999; echo \"exit=$?\"", "run it and show its exit status"],
				["sed -i '2i set -e' ~/bin/healthcheck.sh", "insert a line in place"],
				["set -euo pipefail", "fail fast, catch unset vars and pipe failures"],
				["set -x", "trace each command"],
				["[ -f \"$f\" ] && echo exists", "test a file before using it"]
			]
		}
	]
});
//#endregion
//#region src/academy/dojo/LinuxPlayground.jsx
var WELCOME = "\n\n[dojo] This is one persistent machine. Lessons change on the left; this shell keeps its state. Type help for ideas.";
function LinuxPlayground({ lessonId, onCommand, apiRef }) {
	const term = useRef(null), viz = useRef(null), check = useRef(() => {}), cur = useRef({
		lessonId,
		onCommand
	});
	useEffect(() => {
		cur.current = {
			lessonId,
			onCommand
		};
		check.current();
	}, [lessonId, onCommand]);
	useEffect(() => {
		let world = SH.load(store.raw(KEYS.world)), banner = "";
		if (!world) {
			world = SH.newWorld();
			banner = SH.start(world);
		}
		const save = () => {
			try {
				localStorage.setItem(KEYS.world, JSON.stringify(world));
			} catch {}
		};
		check.current = () => {
			const l = LESSONS.find((x) => x.id === cur.current.lessonId);
			if (!l) return;
			const H = checks(world), ticks = [];
			l.steps.filter((s) => s.t === "try").flatMap((s) => s.tasks).forEach((t, j) => {
				try {
					if (t.check(H)) ticks.push(j);
				} catch {}
			});
			if (ticks.length) cur.current.onCommand?.({ ticks });
		};
		const after = (info) => {
			if (info.reset) {
				world = SH.newWorld();
				const b = SH.start(world);
				save();
				Term.reset();
				Term.banner("[dojo] Fresh world. Your lesson progress is kept.\n\n" + b);
				Viz.update();
				return;
			}
			save();
			Viz.update(info);
			check.current();
		};
		Term.mount(term.current, () => world, after);
		if (banner) {
			save();
			Term.banner(banner + WELCOME);
		} else Term.setPrompt();
		Viz.mount(viz.current, () => world);
		check.current();
		apiRef.current = {
			setValue: (v) => v.includes("\n") ? Term.type(v) : Term.put(v),
			focus: () => Term.focus(),
			reset: () => after({ reset: true })
		};
		return () => {
			apiRef.current = null;
			check.current = () => {};
		};
	}, [apiRef]);
	return /* @__PURE__ */ jsxs("div", {
		className: "lx dj-lx",
		children: [/* @__PURE__ */ jsx("div", {
			className: "term",
			ref: term
		}), /* @__PURE__ */ jsx("div", {
			className: "viz",
			ref: viz,
			"aria-label": "What your last command did"
		})]
	});
}
//#endregion
export { LinuxPlayground as default };
