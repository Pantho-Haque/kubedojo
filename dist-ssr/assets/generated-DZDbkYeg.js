var generated_default = {
	categories: [
		{
			"id": "devops",
			"title": "Kubernetes & DevOps",
			"blurb": "Containers, clusters, charts, infrastructure and pipelines, practised on simulators you can break."
		},
		{
			"id": "go",
			"title": "Go",
			"blurb": "Write Go and watch it run: stack frames, the heap, goroutines and channels, animated step by step."
		},
		{
			"id": "ai",
			"title": "AI & ML",
			"blurb": "Ship AI features with models as APIs, then open the models up and check the math by hand."
		}
	],
	courses: [
		{
			"slug": "kubernetes",
			"order": 1,
			"category": "devops",
			"engine": "md",
			"simulate": "k8s",
			"title": "Kubernetes",
			"subtitle": "From “what is this?” to running your own cluster",
			"description": "Pods, Deployments, Services, config, storage, health, updates, debugging, Helm, and your own cluster, one idea at a time.",
			"stages": [
				"🌱 Meet Kubernetes",
				"🚀 Run your app",
				"🧱 Give your app what it needs",
				"🛠️ Operate it",
				"🏗️ Build your own cluster"
			],
			"practice": "laptop",
			"lessons": [
				{
					"id": "welcome",
					"slug": "welcome",
					"title": "Start here",
					"emoji": "👋",
					"stage": 0,
					"quiz": 0,
					"practice": null,
					"tries": 0
				},
				{
					"id": "why",
					"slug": "why",
					"title": "Why does Kubernetes exist?",
					"emoji": "🤔",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "containers",
					"slug": "containers",
					"title": "Containers in 2 minutes",
					"emoji": "📦",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cluster",
					"slug": "cluster",
					"title": "The cluster: a brain and some muscles",
					"emoji": "🏢",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "pod",
					"slug": "pod",
					"title": "Pods, and reading YAML without fear",
					"emoji": "🫛",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "deploy",
					"slug": "deploy",
					"title": "Deployments: stop looking after pods",
					"emoji": "🔁",
					"stage": 1,
					"quiz": 3,
					"practice": "k8s",
					"tries": 0
				},
				{
					"id": "nodedies",
					"slug": "nodedies",
					"title": "When a whole machine dies",
					"emoji": "💥",
					"stage": 1,
					"quiz": 2,
					"practice": "k8s",
					"tries": 0
				},
				{
					"id": "service",
					"slug": "service",
					"title": "Services: one address for many pods",
					"emoji": "📞",
					"stage": 1,
					"quiz": 3,
					"practice": "k8s",
					"tries": 1
				},
				{
					"id": "outside",
					"slug": "outside",
					"title": "Letting the internet in",
					"emoji": "🌍",
					"stage": 1,
					"quiz": 4,
					"practice": null,
					"tries": 0
				},
				{
					"id": "config",
					"slug": "config",
					"title": "Config & Secrets",
					"emoji": "🔑",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "storage",
					"slug": "storage",
					"title": "Storage that survives",
					"emoji": "💾",
					"stage": 2,
					"quiz": 4,
					"practice": null,
					"tries": 0
				},
				{
					"id": "health",
					"slug": "health",
					"title": "Health checks & resource limits",
					"emoji": "❤️",
					"stage": 2,
					"quiz": 4,
					"practice": "k8s",
					"tries": 0
				},
				{
					"id": "rollout",
					"slug": "rollout",
					"title": "Updates with no downtime (and undo!)",
					"emoji": "🚀",
					"stage": 3,
					"quiz": 3,
					"practice": "k8s",
					"tries": 1
				},
				{
					"id": "debug",
					"slug": "debug",
					"title": "Detective mode: debugging",
					"emoji": "🕵️",
					"stage": 3,
					"quiz": 4,
					"practice": null,
					"tries": 1
				},
				{
					"id": "security",
					"slug": "security",
					"title": "Namespaces, permissions & staying safe",
					"emoji": "🛡️",
					"stage": 3,
					"quiz": 3,
					"practice": null,
					"tries": 1
				},
				{
					"id": "helm",
					"slug": "helm",
					"title": "Helm: stop copy-pasting YAML",
					"emoji": "⛵",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "laptop",
					"slug": "laptop",
					"title": "Your first real cluster (on your laptop)",
					"emoji": "💻",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 6
				},
				{
					"id": "k3s",
					"slug": "k3s",
					"title": "A real multi-machine cluster (k3s)",
					"emoji": "🖥️",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 2
				},
				{
					"id": "day2",
					"slug": "day2",
					"title": "Day 2: keeping your cluster healthy",
					"emoji": "🧰",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 0
				},
				{
					"id": "grad",
					"slug": "grad",
					"title": "Graduation",
					"emoji": "🎓",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "linux",
			"order": 2,
			"category": "devops",
			"engine": "dojo",
			"simulate": "linux",
			"playground": "linux",
			"title": "Linux",
			"subtitle": "Land on any box, a VM or a pod, and know what to do",
			"description": "Shells, files, permissions, text tools, processes, services, disk, memory, networking and scripts, practised on one persistent Ubuntu VM and its pods.",
			"stages": [
				"Land on any machine",
				"Files, permissions & editing",
				"Text is the API",
				"Processes & services",
				"Disk, memory & network",
				"Automate it"
			],
			"practice": "where-am-i",
			"lessons": [
				{
					"id": "where-am-i",
					"slug": "where-am-i",
					"title": "Where am I? Read any box in 30 seconds",
					"emoji": "",
					"stage": 0,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "zsh-home",
					"slug": "zsh-home",
					"title": "Your shell is a program: zsh, ~/.zshrc and friends",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "hop-into-pods",
					"slug": "hop-into-pods",
					"title": "Hopping in: kubectl exec, missing tools and distroless",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 10
				},
				{
					"id": "fs-map",
					"slug": "fs-map",
					"title": "The filesystem map: where things live",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 9
				},
				{
					"id": "permissions",
					"slug": "permissions",
					"title": "Permission denied: reading rwx like a pro",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 7
				},
				{
					"id": "sudo-root",
					"slug": "sudo-root",
					"title": "sudo, root and the redirect trap",
					"emoji": "",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "vi-editing",
					"slug": "vi-editing",
					"title": "Editing files with no IDE: vi, heredocs, sed -i",
					"emoji": "",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "pipes-redirects",
					"slug": "pipes-redirects",
					"title": "Pipes and redirection: where output really goes",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "log-triage",
					"slug": "log-triage",
					"title": "Log triage: grep, awk, sort, uniq",
					"emoji": "",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 6
				},
				{
					"id": "find-xargs",
					"slug": "find-xargs",
					"title": "find, xargs and loops: act on many files",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "processes",
					"slug": "processes",
					"title": "Processes and signals: who is eating the CPU?",
					"emoji": "",
					"stage": 3,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "systemd-logs",
					"slug": "systemd-logs",
					"title": "Fix a failing service with systemctl and journalctl",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 8
				},
				{
					"id": "disk-full",
					"slug": "disk-full",
					"title": "The disk is full: df, du and the file that won't go away",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 7
				},
				{
					"id": "network-vm",
					"slug": "network-vm",
					"title": "Is it the network? A checklist from the VM",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 12
				},
				{
					"id": "pod-debugging",
					"slug": "pod-debugging",
					"title": "Debugging inside pods: DNS, missing tools, memory limits",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 13
				},
				{
					"id": "shell-scripts",
					"slug": "shell-scripts",
					"title": "Shell scripts that fail loudly",
					"emoji": "",
					"stage": 5,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 6
				}
			]
		},
		{
			"slug": "docker",
			"order": 3,
			"category": "devops",
			"engine": "dojo",
			"simulate": "docker",
			"playground": "app",
			"title": "Docker & Compose",
			"subtitle": "From your first container to a reliable Compose app",
			"description": "Images, containers, builds, networks, volumes, and a two-service Compose app that starts reliably.",
			"stages": [
				"Meet containers",
				"Build and share images",
				"Run them well",
				"Work with Compose",
				"Build, recover, and connect"
			],
			"practice": "real",
			"lessons": [
				{
					"id": "d-start",
					"slug": "start",
					"title": "Start here: Docker and Compose",
					"emoji": "🐳",
					"stage": 0,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-model",
					"slug": "model",
					"title": "Image, container, and Docker Engine",
					"emoji": "📦",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-life",
					"slug": "life",
					"title": "Run, stop, start, remove",
					"emoji": "▶️",
					"stage": 0,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 5
				},
				{
					"id": "d-file",
					"slug": "file",
					"title": "Read and write a Dockerfile",
					"emoji": "📄",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "d-cache",
					"slug": "cache",
					"title": "Build cache: what must run again?",
					"emoji": "⚡",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "d-stages",
					"slug": "stages",
					"title": "Build stages, secrets, and small images",
					"emoji": "🏗️",
					"stage": 1,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "d-registry",
					"slug": "registry",
					"title": "Tags, digests, registries, and platforms",
					"emoji": "🌍",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "d-network",
					"slug": "network",
					"title": "Ports, localhost, and service names",
					"emoji": "🔌",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 5
				},
				{
					"id": "d-storage",
					"slug": "storage",
					"title": "Writable layers, volumes, and bind mounts",
					"emoji": "💾",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 5
				},
				{
					"id": "d-config",
					"slug": "config",
					"title": "Config and secrets at build time and runtime",
					"emoji": "🔑",
					"stage": 2,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "d-process",
					"slug": "process",
					"title": "Main process, shutdown, health, and restart",
					"emoji": "❤️",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-security",
					"slug": "security",
					"title": "Permissions, resources, and safe defaults",
					"emoji": "🛡️",
					"stage": 2,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "d-debug",
					"slug": "debug",
					"title": "Debug first, clean up carefully",
					"emoji": "🔎",
					"stage": 2,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "d-compose",
					"slug": "compose",
					"title": "Compose: one file for the whole app",
					"emoji": "🧩",
					"stage": 3,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "d-startup",
					"slug": "startup",
					"title": "Started is not ready",
					"emoji": "⏳",
					"stage": 3,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "d-compose-config",
					"slug": "compose-config",
					"title": "Compose values, overrides, profiles, and secrets",
					"emoji": "🎛️",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-compose-life",
					"slug": "compose-life",
					"title": "Up, restart, recreate, down",
					"emoji": "🔄",
					"stage": 3,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-compose-scale",
					"slug": "compose-scale",
					"title": "Development, scaling, and production limits",
					"emoji": "🛠️",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 2
				},
				{
					"id": "d-real",
					"slug": "real",
					"title": "Build the real two-service app",
					"emoji": "💻",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-backup",
					"slug": "backup",
					"title": "Back up, restore, and remove only your lab",
					"emoji": "🧰",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-integration",
					"slug": "integration",
					"title": "How Docker connects to Kubernetes and Helm",
					"emoji": "🔗",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "d-grad",
					"slug": "grad",
					"title": "Docker and Compose finish line",
					"emoji": "🎓",
					"stage": 4,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				}
			]
		},
		{
			"slug": "helm-3",
			"order": 4,
			"category": "devops",
			"engine": "dojo",
			"simulate": "helm",
			"playground": "explorer",
			"title": "Helm 3",
			"subtitle": "From your first chart to a release on Kubernetes",
			"description": "Charts, values, releases, upgrades, failures, and rollbacks with today’s Helm.",
			"stages": [
				"Meet Helm",
				"Build a chart",
				"Manage releases",
				"Use it with your cluster"
			],
			"practice": "real",
			"lessons": [
				{
					"id": "h-start",
					"slug": "start",
					"title": "Start here: your Helm path",
					"emoji": "⛵",
					"stage": 0,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h-idea",
					"slug": "idea",
					"title": "Chart, values, release",
					"emoji": "📦",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h-bridge",
					"slug": "bridge",
					"title": "Where Helm fits into Kubernetes",
					"emoji": "🔗",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 2
				},
				{
					"id": "h-files",
					"slug": "files",
					"title": "Look inside a small chart",
					"emoji": "🗂️",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h-values",
					"slug": "values",
					"title": "Choose values and preview the result",
					"emoji": "🎛️",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 1
				},
				{
					"id": "h-install",
					"slug": "install",
					"title": "Install and watch the handoff",
					"emoji": "🚀",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "h-upgrade",
					"slug": "upgrade",
					"title": "Upgrade, break, and roll back",
					"emoji": "↩️",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 5
				},
				{
					"id": "h-debug",
					"slug": "debug",
					"title": "Find the problem at the right layer",
					"emoji": "🔎",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h-team",
					"slug": "team",
					"title": "Environments, packages, and GitOps",
					"emoji": "🤝",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h-real",
					"slug": "real",
					"title": "Use Helm on your learning cluster",
					"emoji": "💻",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h-grad",
					"slug": "grad",
					"title": "Your Helm finish line",
					"emoji": "🎓",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				}
			]
		},
		{
			"slug": "helm-4",
			"order": 5,
			"category": "devops",
			"engine": "dojo",
			"simulate": "helm4",
			"playground": "explorer",
			"title": "Helm 4",
			"subtitle": "What changed after Helm 3, and how to release safely with it",
			"description": "Server-side apply, the kstatus watcher, --rollback-on-failure, install by digest, Wasm plugins, and moving your Helm 3 scripts over. Plus Helm 2, 3 and 4 side by side.",
			"stages": [
				"Meet Helm 4",
				"Release safely",
				"Registries, plugins and charts",
				"Move from Helm 3"
			],
			"practice": "install",
			"lessons": [
				{
					"id": "h4-start",
					"slug": "start",
					"title": "Start here: Helm 4 in one page",
					"emoji": "⛵",
					"stage": 0,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h4-compare",
					"slug": "compare",
					"title": "Helm 2 vs 3 vs 4: what changed",
					"emoji": "🔀",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0,
					"tasks": 1
				},
				{
					"id": "h4-install",
					"slug": "install",
					"title": "Install with server-side apply",
					"emoji": "📦",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "h4-wait",
					"slug": "wait",
					"title": "Wait for ready with kstatus",
					"emoji": "⏱️",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 2
				},
				{
					"id": "h4-rollback",
					"slug": "rollback",
					"title": "Undo failures with --rollback-on-failure",
					"emoji": "↩️",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "h4-apply",
					"slug": "apply",
					"title": "Old releases keep their apply method",
					"emoji": "🔒",
					"stage": 1,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "h4-oci",
					"slug": "oci",
					"title": "Pin a chart by digest",
					"emoji": "📌",
					"stage": 2,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 5
				},
				{
					"id": "h4-plugins",
					"slug": "plugins",
					"title": "Wasm plugins, post-renderers and chart v3",
					"emoji": "🧩",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h4-migrate",
					"slug": "migrate",
					"title": "Move your scripts from Helm 3",
					"emoji": "🚚",
					"stage": 3,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "h4-grad",
					"slug": "grad",
					"title": "Finish line: your Helm 4 checklist",
					"emoji": "🎓",
					"stage": 3,
					"quiz": 1,
					"practice": null,
					"tries": 0,
					"tasks": 0
				}
			]
		},
		{
			"slug": "helm-2",
			"order": 6,
			"category": "devops",
			"engine": "dojo",
			"simulate": "helm2",
			"playground": "app",
			"title": "Helm 2",
			"subtitle": "The Helm with Tiller, the one the playground runs",
			"description": "Install Tiller, release with --name, roll back, purge, lock Tiller down, and move your releases to Helm 3.",
			"stages": [
				"Meet Helm 2 and Tiller",
				"Install and change releases",
				"Run it safely, then move on"
			],
			"practice": "grad",
			"lessons": [
				{
					"id": "h2-start",
					"slug": "start",
					"title": "Start here: your Helm 2 path",
					"emoji": "🧭",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h2-tiller",
					"slug": "tiller",
					"title": "Tiller: the server Helm 2 needs",
					"emoji": "🛞",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "h2-install",
					"slug": "install",
					"title": "Install a release with --name",
					"emoji": "📦",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "h2-upgrade",
					"slug": "upgrade",
					"title": "Upgrade, break, and roll back",
					"emoji": "🔁",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "h2-delete",
					"slug": "delete",
					"title": "Delete, and purge the history",
					"emoji": "🧹",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "h2-security",
					"slug": "security",
					"title": "Tiller’s power, and how teams locked it down",
					"emoji": "🔐",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h2-migrate",
					"slug": "migrate",
					"title": "Move to Helm 3 with helm-2to3",
					"emoji": "🚚",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "h2-grad",
					"slug": "grad",
					"title": "Your Helm 2 finish line",
					"emoji": "🎓",
					"stage": 2,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				}
			]
		},
		{
			"slug": "terraform",
			"order": 7,
			"category": "devops",
			"engine": "dojo",
			"simulate": "terraform",
			"playground": "explorer",
			"title": "Terraform",
			"subtitle": "From your first plan to infrastructure you can change safely",
			"description": "Write infrastructure as code, read every plan, catch drift, and clean up without surprises.",
			"stages": [
				"Meet Terraform",
				"Write and apply",
				"Change safely",
				"Use it for real"
			],
			"practice": "real",
			"lessons": [
				{
					"id": "tf-start",
					"slug": "start",
					"title": "Start here: your Terraform path",
					"emoji": "🧱",
					"stage": 0,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-idea",
					"slug": "idea",
					"title": "Infrastructure as code: write what you want",
					"emoji": "📝",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-bridge",
					"slug": "bridge",
					"title": "Where Terraform fits with Docker, Kubernetes, and Helm",
					"emoji": "🔗",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-files",
					"slug": "files",
					"title": "Read a configuration: blocks and resources",
					"emoji": "📄",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-workflow",
					"slug": "workflow",
					"title": "init, plan, apply: the core loop",
					"emoji": "🔁",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "tf-state",
					"slug": "state",
					"title": "The state file: Terraform’s memory",
					"emoji": "🗂️",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 2
				},
				{
					"id": "tf-vars",
					"slug": "vars",
					"title": "Variables, outputs, and locals",
					"emoji": "🎛️",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 1
				},
				{
					"id": "tf-plan",
					"slug": "plan",
					"title": "Read a plan: +, ~, -/+, -",
					"emoji": "🧾",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0,
					"tasks": 6
				},
				{
					"id": "tf-drift",
					"slug": "drift",
					"title": "Drift: when someone clicks in the console",
					"emoji": "🕵️",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "tf-modules",
					"slug": "modules",
					"title": "Modules: reuse without copy-paste",
					"emoji": "🧩",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-debug",
					"slug": "debug",
					"title": "When it goes wrong",
					"emoji": "🔧",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-team",
					"slug": "team",
					"title": "Teams: remote state, locking, and reviews",
					"emoji": "🤝",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-real",
					"slug": "real",
					"title": "Run Terraform on your computer",
					"emoji": "💻",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "tf-grad",
					"slug": "grad",
					"title": "Your Terraform finish line",
					"emoji": "🎓",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				}
			]
		},
		{
			"slug": "cicd",
			"order": 8,
			"category": "devops",
			"engine": "dojo",
			"simulate": "gitops",
			"playground": "explorer",
			"title": "CI/CD & GitOps",
			"subtitle": "From a commit to a running app, automatically",
			"description": "Pipelines that test, build, scan, and promote, and Argo CD keeping the cluster in step with git.",
			"stages": [
				"Meet the pipeline",
				"Continuous integration",
				"GitOps delivery",
				"Use it for real"
			],
			"practice": "real",
			"lessons": [
				{
					"id": "ci-start",
					"slug": "start",
					"title": "Start here: your CI/CD & GitOps path",
					"emoji": "🚦",
					"stage": 0,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-why",
					"slug": "why",
					"title": "Why automate: from “works on my laptop” to every commit tested",
					"emoji": "🤔",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-bridge",
					"slug": "bridge",
					"title": "Where each tool fits in the pipeline",
					"emoji": "🔗",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-workflow",
					"slug": "workflow",
					"title": "Read a workflow: triggers, jobs, steps",
					"emoji": "📄",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-pipeline",
					"slug": "pipeline",
					"title": "Test → build → scan → push",
					"emoji": "🧪",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 5
				},
				{
					"id": "ci-tags",
					"slug": "tags",
					"title": "Image tags you can trust",
					"emoji": "🏷️",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-secrets",
					"slug": "secrets",
					"title": "Secrets in pipelines",
					"emoji": "🔐",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-gitops",
					"slug": "gitops",
					"title": "GitOps: git is the desired state",
					"emoji": "🐙",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 4
				},
				{
					"id": "ci-repos",
					"slug": "repos",
					"title": "App repository and config repository",
					"emoji": "🗂️",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-drift",
					"slug": "drift",
					"title": "Drift and self-heal",
					"emoji": "🩹",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "ci-rollback",
					"slug": "rollback",
					"title": "Roll back with git revert",
					"emoji": "↩️",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 3
				},
				{
					"id": "ci-team",
					"slug": "team",
					"title": "Team rules: protected branches, checks, approvals",
					"emoji": "🤝",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-real",
					"slug": "real",
					"title": "Run the whole loop yourself",
					"emoji": "💻",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				},
				{
					"id": "ci-grad",
					"slug": "grad",
					"title": "Your CI/CD & GitOps finish line",
					"emoji": "🎓",
					"stage": 3,
					"quiz": 0,
					"practice": null,
					"tries": 0,
					"tasks": 0
				}
			]
		},
		{
			"slug": "go-foundations",
			"order": 1,
			"category": "go",
			"engine": "go",
			"simulate": null,
			"title": "Go foundations",
			"subtitle": "Values, functions, slices, maps and interfaces, watched in memory",
			"description": "Every Go building block, from your first program to generics, with the stack and heap drawn as your code runs.",
			"stages": [
				"Values and memory",
				"Flow and functions",
				"Strings, slices and maps",
				"Methods, closures and interfaces",
				"Errors and generics"
			],
			"practice": null,
			"track": "A",
			"lessons": [
				{
					"id": "A01",
					"slug": "your-program-and-the-memory-map",
					"title": "Your program and the memory map",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A02",
					"slug": "variables",
					"title": "Variables",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A03",
					"slug": "types-sizes-and-numbers",
					"title": "Types, sizes and numbers",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A04",
					"slug": "constants",
					"title": "Constants",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A05",
					"slug": "control-flow",
					"title": "Control flow",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A06",
					"slug": "functions-and-the-call-stack",
					"title": "Functions and the call stack",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A07",
					"slug": "pointers",
					"title": "Pointers",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A08",
					"slug": "arrays-and-structs-layout",
					"title": "Arrays and structs: layout",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A09",
					"slug": "strings",
					"title": "Strings",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A10",
					"slug": "slices",
					"title": "Slices",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A11",
					"slug": "append-and-growth",
					"title": "Append and growth",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A12",
					"slug": "maps",
					"title": "Maps",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A13",
					"slug": "copy-or-share",
					"title": "Copy or share?",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A14",
					"slug": "methods-receivers-and-embedding",
					"title": "Methods, receivers and embedding",
					"emoji": "",
					"stage": 3,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A15",
					"slug": "closures",
					"title": "Closures",
					"emoji": "",
					"stage": 3,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A16",
					"slug": "interfaces",
					"title": "Interfaces",
					"emoji": "",
					"stage": 3,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A17",
					"slug": "nil-one-word-six-meanings",
					"title": "Nil: one word, six meanings",
					"emoji": "",
					"stage": 3,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A18",
					"slug": "errors",
					"title": "Errors",
					"emoji": "",
					"stage": 4,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A19",
					"slug": "defer-panic-and-recover",
					"title": "Defer, panic and recover",
					"emoji": "",
					"stage": 4,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "A20",
					"slug": "generics",
					"title": "Generics",
					"emoji": "",
					"stage": 4,
					"quiz": 3,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "go-memory",
			"order": 2,
			"category": "go",
			"engine": "go",
			"simulate": null,
			"title": "Memory deep dive",
			"subtitle": "Stacks, escape analysis, allocation and the garbage collector",
			"description": "See where each value lives, why some escape to the heap, and how the collector paces itself.",
			"stages": ["Where values live", "The garbage collector"],
			"practice": null,
			"track": "B",
			"lessons": [
				{
					"id": "B01",
					"slug": "stacks",
					"title": "Stacks",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "B02",
					"slug": "escape-analysis",
					"title": "Escape analysis",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "B03",
					"slug": "allocation",
					"title": "Allocation",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "B04",
					"slug": "garbage-collection-basics",
					"title": "Garbage collection basics",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "B05",
					"slug": "gc-pacing-and-tuning",
					"title": "GC pacing and tuning",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "B06",
					"slug": "memory-friendly-go-and-leaks",
					"title": "Memory-friendly Go and leaks",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "go-scheduler",
			"order": 3,
			"category": "go",
			"engine": "go",
			"simulate": null,
			"title": "Goroutines and the scheduler",
			"subtitle": "Goroutines and the GMP scheduler, step by step",
			"description": "How goroutines are created, queued, stolen, preempted and parked on the network and timers.",
			"stages": [
				"Goroutines",
				"The scheduler",
				"Waiting on the world"
			],
			"practice": null,
			"track": "C",
			"lessons": [
				{
					"id": "C01",
					"slug": "goroutines",
					"title": "Goroutines",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "C02",
					"slug": "creation",
					"title": "Creation",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "C03",
					"slug": "the-gmp-scheduler",
					"title": "The GMP scheduler",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "C04",
					"slug": "run-queues-and-work-stealing",
					"title": "Run queues and work stealing",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "C05",
					"slug": "preemption",
					"title": "Preemption",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "C06",
					"slug": "networking-and-the-netpoller",
					"title": "Networking and the netpoller",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "C07",
					"slug": "timers-and-sleeping",
					"title": "Timers and sleeping",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "go-concurrency",
			"order": 4,
			"category": "go",
			"engine": "go",
			"simulate": null,
			"title": "Concurrency",
			"subtitle": "Channels, select, locks and the memory model",
			"description": "Coordinate goroutines safely, build pipelines with cancellation, and fix the classic concurrency bugs.",
			"stages": [
				"Channels and select",
				"Synchronization",
				"Patterns and bugs"
			],
			"practice": null,
			"track": "D",
			"lessons": [
				{
					"id": "D01",
					"slug": "channels",
					"title": "Channels",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "D02",
					"slug": "select",
					"title": "Select",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "D03",
					"slug": "synchronization",
					"title": "Synchronization",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "D04",
					"slug": "ordering-and-the-memory-model",
					"title": "Ordering and the memory model",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "D05",
					"slug": "pipelines",
					"title": "Pipelines",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "D06",
					"slug": "cancellation",
					"title": "Cancellation",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "D07",
					"slug": "concurrency-bug-clinic",
					"title": "Concurrency bug clinic",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "go-operate",
			"order": 5,
			"category": "go",
			"engine": "go",
			"simulate": null,
			"title": "Observe and operate",
			"subtitle": "Diagnose, profile, trace and benchmark real programs",
			"description": "The tools you use on a running Go service: profiles, traces, runtime stats, GODEBUG and benchmarks.",
			"stages": [
				"Measure",
				"Trace and inspect",
				"Benchmarks and releases"
			],
			"practice": null,
			"track": "E",
			"lessons": [
				{
					"id": "E01",
					"slug": "diagnostics",
					"title": "Diagnostics",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "E02",
					"slug": "profiling",
					"title": "Profiling",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "E03",
					"slug": "tracing",
					"title": "Tracing",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "E04",
					"slug": "runtime-stats-and-godebug",
					"title": "Runtime stats and GODEBUG",
					"emoji": "",
					"stage": 1,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "E05",
					"slug": "benchmarks-and-allocations",
					"title": "Benchmarks and allocations",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "E06",
					"slug": "releases-what-changed-when",
					"title": "Releases: what changed when",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "go-capstones",
			"order": 6,
			"category": "go",
			"engine": "go",
			"simulate": null,
			"title": "Capstones",
			"subtitle": "Five end-to-end problems that use everything",
			"description": "Follow a request, find a leak, tune the allocator, survive races and deadlocks, and build a cancellable pipeline.",
			"stages": ["Capstones"],
			"practice": null,
			"track": "F",
			"lessons": [
				{
					"id": "F01",
					"slug": "follow-a-request-end-to-end",
					"title": "Follow a request end to end",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "F02",
					"slug": "find-the-leak",
					"title": "Find the leak",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "F03",
					"slug": "tune-the-allocator",
					"title": "Tune the allocator",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "F04",
					"slug": "race-and-deadlock-gauntlet",
					"title": "Race and deadlock gauntlet",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "F05",
					"slug": "build-a-cancellable-pipeline",
					"title": "Build a cancellable pipeline",
					"emoji": "",
					"stage": 0,
					"quiz": 3,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "ai-engineering",
			"order": 1,
			"category": "ai",
			"engine": "studio",
			"simulate": null,
			"title": "AI Engineering",
			"subtitle": "For full-stack web developers",
			"description": "You already know most of it. Treat the model as an API, then add context, tools and tests, one small safe step at a time. No math proofs required.",
			"stages": [
				"The model is just an API",
				"Context and RAG",
				"Tools and agents",
				"Production: tests, cost and choices",
				"Capstone: build DocsBot"
			],
			"practice": null,
			"lessons": [
				{
					"id": "first-call",
					"slug": "first-call",
					"title": "Your first model call: it's just an API",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "tokens",
					"slug": "tokens",
					"title": "Tokens and the context window",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "sampling",
					"slug": "sampling",
					"title": "Temperature and top-p: the randomness dials",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "streaming",
					"slug": "streaming",
					"title": "Streaming answers with SSE",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "structured",
					"slug": "structured",
					"title": "Structured outputs you can trust",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "embeddings",
					"slug": "embeddings",
					"title": "Embeddings: meaning as coordinates",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "chunking",
					"slug": "chunking",
					"title": "Chunking: cutting documents the right way",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "pgvector",
					"slug": "pgvector",
					"title": "Storing vectors in Postgres with pgvector",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "rag",
					"slug": "rag",
					"title": "RAG: answering from your own data",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "tools",
					"slug": "tools",
					"title": "Tool calling: the model asks, your code acts",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "agent-loop",
					"slug": "agent-loop",
					"title": "The agent loop (ReAct) and its guardrails",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "mcp-obs",
					"slug": "mcp-obs",
					"title": "MCP and tracing: plug in tools, see every step",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "evals",
					"slug": "evals",
					"title": "Evals: unit tests for AI",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cost-cache",
					"slug": "cost-cache",
					"title": "Cost, latency and prompt caching",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "choose-approach",
					"slug": "choose-approach",
					"title": "Prompt, RAG, fine-tune or local? Choosing well",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-scaffold",
					"slug": "cap-scaffold",
					"title": "Step 1: Scaffold DocsBot",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-chat",
					"slug": "cap-chat",
					"title": "Step 2: Stream your first answer",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-schema",
					"slug": "cap-schema",
					"title": "Step 3: Typed answers end to end",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-ingest",
					"slug": "cap-ingest",
					"title": "Step 4: Index your docs",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-rag",
					"slug": "cap-rag",
					"title": "Step 5: Cited answers",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-agent",
					"slug": "cap-agent",
					"title": "Step 6: Let DocsBot act: a guarded ticket tool",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "cap-ship",
					"slug": "cap-ship",
					"title": "Step 7: Ship with confidence: traces, evals, caching",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				}
			]
		},
		{
			"slug": "ml-foundations",
			"order": 2,
			"category": "ai",
			"engine": "studio",
			"simulate": null,
			"title": "ML Foundations",
			"subtitle": "The math and mechanics inside modern AI",
			"description": "Open the black box: tensors, gradients, evaluation, Transformers and fine-tuning, each shown with real numbers you could check by hand.",
			"stages": [
				"The engine room",
				"Data and evaluation",
				"Transformer mechanics",
				"Adapting models",
				"Capstone: your ML lab"
			],
			"practice": null,
			"lessons": [
				{
					"id": "ml-tensors",
					"slug": "ml-tensors",
					"title": "Tensors and shapes",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-dot",
					"slug": "ml-dot",
					"title": "Dot products and matrix multiplication",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-loss",
					"slug": "ml-loss",
					"title": "Loss functions",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-gd",
					"slug": "ml-gd",
					"title": "Gradient descent and learning rate",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-backprop",
					"slug": "ml-backprop",
					"title": "Backpropagation",
					"emoji": "",
					"stage": 0,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-splits",
					"slug": "ml-splits",
					"title": "Splits and data leakage",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-overfit",
					"slug": "ml-overfit",
					"title": "Overfitting and regularization",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-confusion",
					"slug": "ml-confusion",
					"title": "Precision, recall and F1",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-threshold",
					"slug": "ml-threshold",
					"title": "Thresholds and the PR trade-off",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-ranking",
					"slug": "ml-ranking",
					"title": "Ranking metrics: Recall@K, MRR, nDCG",
					"emoji": "",
					"stage": 1,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-embed-pos",
					"slug": "ml-embed-pos",
					"title": "Embeddings and positions",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-attention",
					"slug": "ml-attention",
					"title": "Self-attention, by hand",
					"emoji": "",
					"stage": 2,
					"quiz": 3,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-enc-dec",
					"slug": "ml-enc-dec",
					"title": "Encoders vs decoders",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-kvcache",
					"slug": "ml-kvcache",
					"title": "The KV cache and inference memory",
					"emoji": "",
					"stage": 2,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-training-stages",
					"slug": "ml-training-stages",
					"title": "Pre-training, SFT and DPO",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-lora",
					"slug": "ml-lora",
					"title": "LoRA and QLoRA",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "ml-quant",
					"slug": "ml-quant",
					"title": "Quantization and local serving",
					"emoji": "",
					"stage": 3,
					"quiz": 2,
					"practice": null,
					"tries": 0
				},
				{
					"id": "mlcap-xor",
					"slug": "mlcap-xor",
					"title": "Step 1: A NumPy network learns XOR",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "mlcap-spam",
					"slug": "mlcap-spam",
					"title": "Step 2: A scikit-learn spam classifier",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "mlcap-embed",
					"slug": "mlcap-embed",
					"title": "Step 3: Inside a Transformer with Hugging Face",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "mlcap-lora",
					"slug": "mlcap-lora",
					"title": "Step 4: A LoRA fine-tune on Colab",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				},
				{
					"id": "mlcap-serve",
					"slug": "mlcap-serve",
					"title": "Step 5: Quantize and serve with Ollama",
					"emoji": "",
					"stage": 4,
					"quiz": 1,
					"practice": null,
					"tries": 0
				}
			]
		}
	]
};
//#endregion
export { generated_default as t };
