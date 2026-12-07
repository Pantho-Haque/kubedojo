//#region src/linux/engine.js
var WORLD = (() => {
	const W_VERSION = 3;
	const DAY = 864e5;
	const NOW = Date.UTC(2026, 10, 15, 9, 42, 0);
	function rng(seed) {
		return () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
	}
	const pick = (r, a) => a[Math.floor(r() * a.length)];
	const pad2 = (n) => String(n).padStart(2, "0");
	const logTime = (min) => {
		const d = /* @__PURE__ */ new Date(NOW - min * 6e4);
		return "Nov " + String(d.getUTCDate()).padStart(2) + " " + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes()) + ":" + pad2(d.getUTCSeconds());
	};
	function accessLog() {
		const r = rng(7), ips = [
			"203.0.113.7",
			"198.51.100.23",
			"192.0.2.44",
			"203.0.113.90",
			"198.51.100.5"
		], paths = [
			"/",
			"/api/orders",
			"/api/orders/42",
			"/login",
			"/static/app.js",
			"/healthz",
			"/api/users/me"
		];
		const ua = [
			"Mozilla/5.0 (X11; Linux x86_64)",
			"curl/8.5.0",
			"kube-probe/1.30",
			"Mozilla/5.0 (Macintosh)"
		];
		const out = [];
		for (let i = 0; i < 48; i++) {
			let ip = pick(r, ips), p = pick(r, paths), code = r() < .12 ? 500 : r() < .1 ? 404 : 200, m = p === "/login" && r() < .5 ? "POST" : "GET";
			if (i % 6 === 3) {
				ip = "45.155.205.233";
				p = pick(r, [
					"/wp-login.php",
					"/.env",
					"/admin.php",
					"/phpmyadmin/"
				]);
				code = 404;
				m = "GET";
			}
			if (p === "/api/orders" && code === 500) {}
			const t = /* @__PURE__ */ new Date(NOW - (48 - i) * 61e3), ts = pad2(t.getUTCDate()) + "/Nov/2026:" + pad2(t.getUTCHours()) + ":" + pad2(t.getUTCMinutes()) + ":" + pad2(t.getUTCSeconds()) + " +0000";
			const bytes = code === 200 ? 200 + Math.floor(r() * 4e3) : code === 404 ? 162 : 31;
			out.push(`${ip} - - [${ts}] "${m} ${p} HTTP/1.1" ${code} ${bytes} "-" "${ip === "45.155.205.233" ? "zgrab/0.x" : pick(r, ua)}" ${(r() * (code === 500 ? 2.5 : .2)).toFixed(3)}`);
		}
		return out.join("\n") + "\n";
	}
	function authLog() {
		const r = rng(11), bad = [
			"45.155.205.233",
			"45.155.205.233",
			"45.155.205.233",
			"185.220.101.4",
			"185.220.101.4",
			"61.177.172.13"
		], users = [
			"root",
			"admin",
			"ubuntu",
			"test",
			"oracle"
		];
		const out = [];
		for (let i = 0; i < 26; i++) {
			const t = logTime(300 - i * 11), pid = 2e4 + i * 37;
			if (i === 20) out.push(`${t} web-01 sshd[${pid}]: Accepted publickey for deploy from 10.0.1.5 port 52144 ssh2: ED25519 SHA256:q2Lk…`);
			else if (i === 21) out.push(`${t} web-01 sudo:   deploy : TTY=pts/0 ; PWD=/home/deploy ; USER=root ; COMMAND=/usr/bin/systemctl restart nginx`);
			else {
				const ip = pick(r, bad), u = pick(r, users);
				out.push(`${t} web-01 sshd[${pid}]: Failed password for ${r() < .4 ? "invalid user " : ""}${u} from ${ip} port ${3e4 + Math.floor(r() * 3e4)} ssh2`);
			}
		}
		return out.join("\n") + "\n";
	}
	const APP_LOG = [
		[
			95,
			"INFO",
			"app starting, version=2.14.1 pid=905"
		],
		[
			95,
			"INFO",
			"listening on 0.0.0.0:8000"
		],
		[
			80,
			"INFO",
			"GET /api/orders 200 41ms"
		],
		[
			61,
			"WARN",
			"slow query: SELECT * FROM orders WHERE status=$1 took 1840ms"
		],
		[
			44,
			"ERROR",
			"db: could not connect to db.internal:5432: connection timed out"
		],
		[
			43,
			"ERROR",
			"GET /api/orders 500 5003ms (db timeout)"
		],
		[
			30,
			"INFO",
			"GET /healthz 200 1ms"
		],
		[
			22,
			"ERROR",
			"db: could not connect to db.internal:5432: connection timed out"
		],
		[
			21,
			"ERROR",
			"GET /api/orders 500 5001ms (db timeout)"
		],
		[
			12,
			"WARN",
			"report.py is using 98% CPU on this host"
		],
		[
			6,
			"INFO",
			"GET /api/users/me 200 12ms"
		],
		[
			2,
			"ERROR",
			"GET /api/orders 500 5002ms (db timeout)"
		]
	].map(([m, l, t]) => `${(/* @__PURE__ */ new Date(NOW - m * 6e4)).toISOString().slice(0, 19)}Z ${l.padEnd(5)} ${t}`).join("\n") + "\n";
	const ZSHRC = `# ~/.zshrc — read by every new interactive zsh. Reload it with: source ~/.zshrc
HISTFILE=~/.zsh_history
HISTSIZE=5000
SAVEHIST=5000
setopt autocd hist_ignore_dups

export EDITOR=vi
export PATH="$HOME/bin:$PATH"

# %n user, %m host, %1~ current folder, %# is # for root and % for others
PROMPT='%n@%m %1~ %# '

alias ll='ls -lah'
alias la='ls -A'
alias kc='kubectl'
alias ports='ss -tlnp'
`;
	const PASSWD = `root:x:0:0:root:/root:/bin/bash
daemon:x:1:1:daemon:/usr/sbin:/usr/sbin/nologin
www-data:x:33:33:www-data:/var/www:/usr/sbin/nologin
nobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin
syslog:x:104:111::/home/syslog:/usr/sbin/nologin
sshd:x:105:65534::/run/sshd:/usr/sbin/nologin
deploy:x:1000:1000:Deploy User,,,:/home/deploy:/usr/bin/zsh
postgres:x:113:120:PostgreSQL administrator:/var/lib/postgresql:/bin/bash
`;
	const GROUP = `root:x:0:\nadm:x:4:syslog,deploy\nsudo:x:27:deploy\nwww-data:x:33:\nshadow:x:42:\ndeploy:x:1000:\ndocker:x:998:deploy\n`;
	const f = (c, m = "644", u = "root", g = u, x = {}) => Object.assign({
		t: "f",
		m,
		u,
		g,
		c,
		d: 30
	}, x);
	const d = (m = "755", u = "root", g = u, x = {}) => Object.assign({
		t: "d",
		m,
		u,
		g,
		d: 60
	}, x);
	const l = (to) => ({
		t: "l",
		to,
		m: "777",
		u: "root",
		g: "root",
		d: 200
	});
	function baseFs(o) {
		return {
			"/": d(),
			"/bin": o.usrmerge ? l("usr/bin") : d(),
			"/etc": d(),
			"/home": d(),
			"/root": d("700"),
			"/tmp": d("1777"),
			"/usr": d(),
			"/usr/bin": d(),
			"/usr/local": d(),
			"/usr/local/bin": d(),
			"/var": d(),
			"/var/log": d("775", "root", o.alpine ? "root" : "syslog"),
			"/var/tmp": d("1777"),
			"/opt": d(),
			"/dev": d(),
			"/proc": d("555"),
			"/sys": d("555"),
			"/sys/fs": d("555"),
			"/sys/fs/cgroup": d("555"),
			"/run": d(),
			"/srv": d(),
			"/mnt": d(),
			"/lib": o.usrmerge ? l("usr/lib") : d(),
			"/sbin": o.usrmerge ? l("usr/sbin") : d(),
			"/usr/sbin": d(),
			"/usr/lib": d(),
			"/etc/hostname": f(o.host + "\n"),
			"/etc/os-release": f(o.osRelease),
			"/etc/passwd": f(o.passwd || PASSWD),
			"/etc/group": f(o.group || GROUP),
			"/etc/shadow": f("root:*:19700:0:99999:7:::\ndeploy:$y$j9T$Kx…:19800:0:99999:7:::\n", "640", "root", "shadow"),
			"/etc/hosts": f(o.hosts),
			"/etc/resolv.conf": f(o.resolv)
		};
	}
	function vmFs() {
		const fs = baseFs({
			host: "web-01",
			usrmerge: true,
			osRelease: "PRETTY_NAME=\"Ubuntu 24.04.1 LTS\"\nNAME=\"Ubuntu\"\nVERSION_ID=\"24.04\"\nVERSION=\"24.04.1 LTS (Noble Numbat)\"\nID=ubuntu\nID_LIKE=debian\nHOME_URL=\"https://www.ubuntu.com/\"\n",
			hosts: "127.0.0.1 localhost\n127.0.1.1 web-01\n10.0.2.15 db.internal\n\n# The following lines are desirable for IPv6 capable hosts\n::1 ip6-localhost ip6-loopback\n",
			resolv: "# This is /run/systemd/resolve/stub-resolv.conf managed by man:systemd-resolved(8).\nnameserver 127.0.0.53\noptions edns0 trust-ad\nsearch ec2.internal\n"
		});
		Object.assign(fs, {
			"/home/deploy": d("750", "deploy"),
			"/home/deploy/.zshrc": f(ZSHRC, "644", "deploy", "deploy", { d: 3 }),
			"/home/deploy/.zsh_history": f(": 1763190000:0;sudo systemctl restart nginx\n: 1763190100:0;tail -n 50 /var/log/nginx/error.log\n: 1763190200:0;kubectl get pods\n: 1763190300:0;df -h\n", "600", "deploy"),
			"/home/deploy/.ssh": d("700", "deploy"),
			"/home/deploy/.ssh/authorized_keys": f("ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOq… deploy@laptop\n", "600", "deploy"),
			"/home/deploy/bin": d("755", "deploy"),
			"/home/deploy/notes.txt": f("TODO\n- find out why /api/orders returns 500\n- disk on / is almost full, check /var/log and /srv/backups\n- worker.service keeps failing after the last deploy\n- the api pod has no curl; worker pod has no ps\n", "644", "deploy", "deploy", { d: 1 }),
			"/home/deploy/app": d("755", "deploy"),
			"/home/deploy/app/app.py": f("import logging, os\nfrom http.server import HTTPServer, BaseHTTPRequestHandler\n\nDB = os.environ.get(\"DB_HOST\", \"db.internal\")\n\nclass H(BaseHTTPRequestHandler):\n    def do_GET(self):\n        self.send_response(200)\n        self.end_headers()\n        self.wfile.write(b\"ok\\n\")\n\nHTTPServer((\"0.0.0.0\", 8000), H).serve_forever()\n", "644", "deploy", "deploy", { d: 9 }),
			"/home/deploy/app/config.yaml": f("server:\n  port: 8000\n  workers: 4\ndatabase:\n  host: db.internal\n  port: 5432\n  name: shop\nlog_level: debug\n", "644", "deploy", "deploy", { d: 9 }),
			"/home/deploy/app/.env": f("DB_HOST=db.internal\nDB_USER=shop\nDB_PASSWORD=s3cr3t-Pa55\nSTRIPE_KEY=sk_test_51Hx…\n", "600", "deploy", "deploy", { d: 9 }),
			"/home/deploy/app/requirements.txt": f("requests==2.32.3\npsycopg[binary]==3.2.1\n", "644", "deploy", "deploy", { d: 40 }),
			"/home/deploy/app/deploy.sh": f("#!/bin/bash\n# deploy.sh - back up the config, then restart the app\nset -e\necho \"backing up config...\"\ncp config.yaml /tmp/config.yaml.bak\necho \"restarting app...\"\nsudo systemctl restart app\necho \"deploy finished at $(date +%H:%M)\"\n", "644", "deploy", "deploy", { d: 2 }),
			"/home/deploy/app/report.py": f("# nightly report: someone left it running\nwhile True:\n    sum(i * i for i in range(10**6))\n", "644", "deploy", "deploy", { d: 1 }),
			"/etc/nginx": d(),
			"/etc/nginx/nginx.conf": f("user www-data;\nworker_processes auto;\npid /run/nginx.pid;\nevents { worker_connections 768; }\nhttp {\n    access_log /var/log/nginx/access.log;\n    error_log /var/log/nginx/error.log;\n    include /etc/nginx/sites-enabled/*;\n}\n"),
			"/etc/nginx/sites-enabled": d(),
			"/etc/nginx/sites-enabled/default": f("server {\n    listen 80 default_server;\n    server_name _;\n    location / {\n        proxy_pass http://127.0.0.1:8000;\n    }\n}\n"),
			"/etc/systemd": d(),
			"/etc/systemd/system": d(),
			"/etc/systemd/system/app.service": f("[Unit]\nDescription=Shop API (python)\nAfter=network.target\n\n[Service]\nUser=deploy\nWorkingDirectory=/home/deploy/app\nExecStart=/usr/bin/python3 /home/deploy/app/app.py\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n"),
			"/etc/systemd/system/worker.service": f("[Unit]\nDescription=Background worker\nAfter=network.target\n\n[Service]\nExecStart=/opt/worker/run.sh\nRestart=on-failure\n\n[Install]\nWantedBy=multi-user.target\n", "644", "root", "root", { d: 2 }),
			"/etc/sudoers": f("Defaults env_reset\nroot ALL=(ALL:ALL) ALL\n%sudo ALL=(ALL:ALL) ALL\n", "440"),
			"/etc/crontab": f("SHELL=/bin/sh\n# m h dom mon dow user command\n17 *  * * *  root  cd / && run-parts --report /etc/cron.hourly\n0  2  * * *  deploy /home/deploy/app/backup.sh >> /var/log/backup.log 2>&1\n"),
			"/etc/fstab": f("LABEL=cloudimg-rootfs  /  ext4  discard,errors=remount-ro  0 1\n"),
			"/etc/ssh": d(),
			"/etc/ssh/sshd_config": f("Port 22\nPermitRootLogin no\nPasswordAuthentication no\nPubkeyAuthentication yes\n"),
			"/opt/worker": d(),
			"/opt/worker/run.sh": f("#!/bin/sh\n# worker loop\nexec /usr/bin/python3 -m worker --queue default\n", "644", "root", "root", { d: 2 }),
			"/var/log/syslog": f([
				[50, "systemd[1]: Started cron.service - Regular background program processing daemon."],
				[44, "app[905]: db: could not connect to db.internal:5432: connection timed out"],
				[31, "systemd[1]: worker.service: Main process exited, code=exited, status=203/EXEC"],
				[31, "systemd[1]: worker.service: Failed with result 'exit-code'."],
				[20, "kernel: [812345.12] python3 invoked oom-killer: gfp_mask=0x140cca, order=0, oom_score_adj=0"],
				[20, "kernel: [812345.13] Out of memory: Killed process 1011 (python3) total-vm:2210340kB, anon-rss:1498212kB, file-rss:0kB, shmem-rss:0kB, UID:1000 pgtables:3120kB oom_score_adj:0"],
				[3, "CRON[2211]: (root) CMD (cd / && run-parts --report /etc/cron.hourly)"]
			].map(([m, t]) => logTime(m) + " web-01 " + t).join("\n") + "\n", "640", "syslog", "adm", { d: 0 }),
			"/var/log/auth.log": f(authLog(), "640", "syslog", "adm", { d: 0 }),
			"/var/log/nginx": d("755", "root", "adm"),
			"/var/log/nginx/access.log": f(accessLog(), "640", "www-data", "adm", { d: 0 }),
			"/var/log/nginx/error.log": f(logTime(43).replace(/^Nov (\d+)/, "2026/11/$1") + " [error] 812#812: *311 upstream timed out (110: Connection timed out) while reading response header from upstream, client: 203.0.113.7, server: _, request: \"GET /api/orders HTTP/1.1\", upstream: \"http://127.0.0.1:8000/api/orders\"\n", "640", "www-data", "adm", { d: 0 }),
			"/var/log/app": d("755", "deploy"),
			"/var/log/app/app.log": f(APP_LOG, "644", "deploy", "deploy", { d: 0 }),
			"/var/log/app/debug.log": f("2026-11-15T09:41:59Z DEBUG sql=SELECT 1 params=() rows=1\n2026-11-15T09:41:59Z DEBUG cache miss key=orders:open\n(… 41 million more lines …)\n", "644", "deploy", "deploy", {
				d: 0,
				sz: 64e8
			}),
			"/srv/backups": d("755", "deploy"),
			"/srv/backups/shop-2026-10-01.tar.gz": f("(binary)", "644", "deploy", "deploy", {
				d: 45,
				sz: 21e8
			}),
			"/srv/backups/shop-2026-10-15.tar.gz": f("(binary)", "644", "deploy", "deploy", {
				d: 31,
				sz: 22e8
			}),
			"/srv/backups/shop-2026-11-01.tar.gz": f("(binary)", "644", "deploy", "deploy", {
				d: 14,
				sz: 23e8
			}),
			"/srv/backups/shop-2026-11-14.tar.gz": f("(binary)", "644", "deploy", "deploy", {
				d: 1,
				sz: 24e8
			}),
			"/var/www": d(),
			"/var/www/html": d(),
			"/var/www/html/index.html": f("<!doctype html><h1>Welcome to nginx!</h1>\n"),
			"/root/.bashrc": f("# root bashrc\nPS1='\\u@\\h:\\w\\$ '\n", "644"),
			"/usr/bin/zsh": f("(ELF 64-bit LSB pie executable, x86-64)", "755", "root", "root", { sz: 947232 })
		});
		return fs;
	}
	const P = (pid, ppid, u, cmd, x = {}) => Object.assign({
		pid,
		ppid,
		u,
		cmd,
		rss: 4,
		cpu: 0,
		st: "S",
		start: "08:01"
	}, x);
	function vmHost() {
		return {
			name: "web-01",
			kind: "vm",
			os: "Ubuntu 24.04.1 LTS",
			kernel: "6.8.0-45-generic",
			arch: "x86_64",
			shell: "zsh",
			flavor: "gnu",
			home: {
				deploy: "/home/deploy",
				root: "/root"
			},
			users: {
				root: {
					uid: 0,
					gid: 0,
					groups: ["root"]
				},
				deploy: {
					uid: 1e3,
					gid: 1e3,
					groups: [
						"deploy",
						"adm",
						"sudo",
						"docker"
					]
				},
				"www-data": {
					uid: 33,
					gid: 33,
					groups: ["www-data"]
				}
			},
			fs: vmFs(),
			next: 2300,
			procs: [
				P(1, 0, "root", "/sbin/init splash", { rss: 13 }),
				P(388, 1, "root", "/usr/lib/systemd/systemd-journald", { rss: 22 }),
				P(702, 1, "root", "/usr/sbin/cron -f -P", { rss: 3 }),
				P(715, 1, "root", "sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups", {
					rss: 8,
					port: 22
				}),
				P(811, 1, "root", "nginx: master process /usr/sbin/nginx -g daemon on; master_process on;", {
					rss: 6,
					port: 80
				}),
				P(812, 811, "www-data", "nginx: worker process", { rss: 9 }),
				P(905, 1, "deploy", "/usr/bin/python3 /home/deploy/app/app.py", {
					rss: 182,
					cpu: 2.1,
					port: 8e3,
					open: ["/var/log/app/debug.log", "/var/log/app/app.log"]
				}),
				P(1022, 1, "deploy", "python3 /home/deploy/app/report.py", {
					rss: 1430,
					cpu: 98.7,
					st: "R",
					start: "07:12"
				}),
				P(1340, 715, "root", "sshd: deploy [priv]", {
					rss: 9,
					start: "09:30"
				}),
				P(1388, 1340, "deploy", "sshd: deploy@pts/0", {
					rss: 7,
					start: "09:30"
				})
			],
			svcs: {
				ssh: {
					desc: "OpenBSD Secure Shell server",
					pid: 715,
					active: "active",
					enabled: true,
					unit: "/usr/lib/systemd/system/ssh.service"
				},
				cron: {
					desc: "Regular background program processing daemon",
					pid: 702,
					active: "active",
					enabled: true,
					unit: "/usr/lib/systemd/system/cron.service"
				},
				nginx: {
					desc: "A high performance web server and a reverse proxy server",
					pid: 811,
					active: "active",
					enabled: true,
					unit: "/usr/lib/systemd/system/nginx.service"
				},
				app: {
					desc: "Shop API (python)",
					pid: 905,
					active: "active",
					enabled: true,
					unit: "/etc/systemd/system/app.service",
					exec: "/usr/bin/python3 /home/deploy/app/app.py",
					user: "deploy",
					port: 8e3
				},
				worker: {
					desc: "Background worker",
					pid: 0,
					active: "failed",
					enabled: true,
					unit: "/etc/systemd/system/worker.service",
					exec: "/opt/worker/run.sh",
					user: "root"
				}
			},
			journal: [
				[
					95,
					"app",
					"systemd[1]: Started app.service - Shop API (python)."
				],
				[
					95,
					"app",
					"python3[905]: app starting, version=2.14.1"
				],
				[
					44,
					"app",
					"python3[905]: db: could not connect to db.internal:5432: connection timed out"
				],
				[
					31,
					"worker",
					"systemd[1]: Started worker.service - Background worker."
				],
				[
					31,
					"worker",
					"(run.sh)[2051]: worker.service: Unable to locate executable '/opt/worker/run.sh': Permission denied"
				],
				[
					31,
					"worker",
					"(run.sh)[2051]: worker.service: Failed at step EXEC spawning /opt/worker/run.sh: Permission denied"
				],
				[
					31,
					"worker",
					"systemd[1]: worker.service: Main process exited, code=exited, status=203/EXEC"
				],
				[
					31,
					"worker",
					"systemd[1]: worker.service: Failed with result 'exit-code'."
				],
				[
					30,
					"worker",
					"systemd[1]: worker.service: Scheduled restart job, restart counter is at 5."
				],
				[
					30,
					"worker",
					"systemd[1]: worker.service: Start request repeated too quickly."
				],
				[
					30,
					"worker",
					"systemd[1]: Failed to start worker.service - Background worker."
				],
				[
					20,
					"kernel",
					"kernel: Out of memory: Killed process 1011 (python3) total-vm:2210340kB, anon-rss:1498212kB, file-rss:0kB, shmem-rss:0kB, UID:1000 pgtables:3120kB oom_score_adj:0"
				],
				[
					9,
					"nginx",
					"systemd[1]: Reloaded nginx.service - A high performance web server and a reverse proxy server."
				]
			].map(([m, u, t]) => ({
				t: logTime(m),
				u,
				m: t
			})),
			net: {
				ifs: [{
					n: "lo",
					ip: "127.0.0.1/8",
					mac: "00:00:00:00:00:00",
					up: true
				}, {
					n: "eth0",
					ip: "10.0.1.12/24",
					mac: "0a:3e:91:5c:22:10",
					up: true
				}],
				gw: "10.0.1.1",
				dnsServer: "127.0.0.53",
				search: ["ec2.internal"],
				ndots: 1
			},
			disk: {
				dev: "/dev/root",
				size: 3e10,
				base: 125e8,
				inodes: 1966080,
				iused: 212e3
			},
			mem: { total: 38e8 },
			cpus: 2,
			load: [
				1.12,
				1.05,
				.98
			],
			up: "12 days,  3:04",
			bins: "su paste apt apt-get awk base64 basename cat chgrp chmod chown cp curl cut date df diff dig dirname dmesg du echo env file find free getent grep groups gzip head host hostname htop id ip journalctl kill killall kubectl less ln ls lsof mkdir more mount mv nano nc nl nohup nproc nslookup ping pgrep pkill printenv printf ps pstree pwd python3 readlink realpath rev rm rmdir sed seq sleep sort ss stat sudo systemctl tail tar tee test top touch tr true false uname uniq uptime vi vim w wc wget which whoami xargs yes zsh bash sh column timeout watch".split(" "),
			banner: "Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-45-generic x86_64)\n\n  System load:  1.12   Usage of /:  94.1% of 28.0GB   Memory usage: 61%   Processes: 142\n\n  => / is using 94.1% of 28.0GB\n\nLast login: Sun Nov 15 08:55:12 2026 from 10.0.1.5"
		};
	}
	const POD_RESOLV = "search default.svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.96.0.10\noptions ndots:5\n";
	function podFs(o) {
		const fs = baseFs(Object.assign({
			hosts: `# Kubernetes-managed hosts file.\n127.0.0.1\tlocalhost\n::1\tlocalhost ip6-localhost ip6-loopback\n${o.ip}\t${o.host}\n`,
			resolv: POD_RESOLV
		}, o));
		Object.assign(fs, {
			"/var/run": l("/run"),
			"/run/secrets": d(),
			"/run/secrets/kubernetes.io": d(),
			"/run/secrets/kubernetes.io/serviceaccount": d(),
			"/run/secrets/kubernetes.io/serviceaccount/namespace": f("default"),
			"/run/secrets/kubernetes.io/serviceaccount/token": f("eyJhbGciOiJSUzI1NiIsImtpZCI6IjZ…"),
			"/run/secrets/kubernetes.io/serviceaccount/ca.crt": f("-----BEGIN CERTIFICATE-----\nMIIC/jCCAeagAwIBAgIBADANBgkqhkiG9w0BAQsFADAVMRMwEQYDVQQDEwprdWJl…\n-----END CERTIFICATE-----\n"),
			"/sys/fs/cgroup/memory.max": f(o.memMax + "\n"),
			"/sys/fs/cgroup/memory.current": f(o.memCur + "\n"),
			"/sys/fs/cgroup/memory.events": f(`low 0\nhigh 0\nmax ${o.ooms * 9}\noom ${o.ooms}\noom_kill ${o.ooms}\n`),
			"/sys/fs/cgroup/cpu.max": f(o.cpuMax + "\n"),
			"/sys/fs/cgroup/pids.current": f("7\n")
		});
		return fs;
	}
	const podEnv = (pod, extra) => Object.assign({
		HOSTNAME: pod,
		KUBERNETES_SERVICE_HOST: "10.96.0.1",
		KUBERNETES_SERVICE_PORT: "443",
		KUBERNETES_PORT: "tcp://10.96.0.1:443",
		API_SERVICE_HOST: "10.96.0.20",
		API_SERVICE_PORT: "80"
	}, extra);
	function apiPod() {
		const name = "api-6f7d9c-x2k";
		const fs = podFs({
			host: name,
			ip: "10.244.1.17",
			osRelease: "NAME=\"Alpine Linux\"\nID=alpine\nVERSION_ID=3.20.3\nPRETTY_NAME=\"Alpine Linux v3.20\"\nHOME_URL=\"https://alpinelinux.org/\"\n",
			passwd: "root:x:0:0:root:/root:/bin/sh\nnobody:x:65534:65534:nobody:/:/sbin/nologin\nnode:x:1000:1000::/home/node:/bin/sh\n",
			group: "root:x:0:root\nnode:x:1000:\n",
			memMax: 536870912,
			memCur: 98123776,
			ooms: 0,
			cpuMax: "50000 100000",
			alpine: true
		});
		Object.assign(fs, {
			"/app": d(),
			"/app/server.js": f("const http = require('http');\nconst db = process.env.DATABASE_URL;\nhttp.createServer((req, res) => {\n  res.setHeader('content-type', 'application/json');\n  res.end(JSON.stringify({ ok: true, pod: process.env.HOSTNAME }));\n}).listen(3000);\n"),
			"/app/package.json": f("{\n  \"name\": \"api\",\n  \"version\": \"1.8.0\",\n  \"main\": \"server.js\"\n}\n"),
			"/home/node": d("755", "node"),
			"/bin/busybox": f("(busybox binary)", "755", "root", "root", { sz: 817136 }),
			"/etc/apk": d(),
			"/etc/apk/repositories": f("https://dl-cdn.alpinelinux.org/alpine/v3.20/main\nhttps://dl-cdn.alpinelinux.org/alpine/v3.20/community\n")
		});
		return {
			name,
			kind: "pod",
			image: "node:20-alpine",
			os: "Alpine Linux v3.20",
			kernel: "6.8.0-1015-gke",
			arch: "x86_64",
			shell: "ash",
			flavor: "busybox",
			home: { root: "/root" },
			users: { root: {
				uid: 0,
				gid: 0,
				groups: ["root"]
			} },
			defaultUser: "root",
			workdir: "/app",
			fs,
			next: 40,
			procs: [P(1, 0, "root", "node server.js", {
				rss: 61,
				cpu: .4,
				port: 3e3,
				start: "08:10"
			})],
			env: podEnv(name, {
				NODE_VERSION: "20.18.0",
				DATABASE_URL: "postgres://app:hunter2@postgres.db:5432/app",
				PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
			}),
			net: {
				ifs: [{
					n: "lo",
					ip: "127.0.0.1/8",
					mac: "00:00:00:00:00:00",
					up: true
				}, {
					n: "eth0",
					ip: "10.244.1.17/24",
					mac: "3e:21:aa:09:51:7c",
					up: true
				}],
				gw: "10.244.1.1",
				dnsServer: "10.96.0.10",
				search: [
					"default.svc.cluster.local",
					"svc.cluster.local",
					"cluster.local"
				],
				ndots: 5
			},
			disk: {
				dev: "overlay",
				size: 98e9,
				base: 41e9,
				inodes: 64e5,
				iused: 702113
			},
			mem: { total: 156e8 },
			cpus: 4,
			load: [
				.31,
				.4,
				.38
			],
			up: "3 days,  1:12",
			bins: "paste ash sh busybox apk awk base64 basename cat chgrp chmod chown cp cut date df dirname dmesg du echo env find free grep groups gzip head hostname id ifconfig ip kill killall less ln ls mkdir more mount mv nc netstat nl node nohup nproc nslookup ping pgrep pkill printenv printf ps pwd readlink realpath rev rm rmdir sed seq sleep sort stat tail tar tee test top touch tr true false uname uniq uptime vi wc wget which whoami xargs yes timeout watch".split(" ")
		};
	}
	function workerPod() {
		const name = "worker-5c8b4-q9z";
		const fs = podFs({
			host: name,
			ip: "10.244.2.9",
			usrmerge: true,
			osRelease: "PRETTY_NAME=\"Debian GNU/Linux 12 (bookworm)\"\nNAME=\"Debian GNU/Linux\"\nVERSION_ID=\"12\"\nVERSION=\"12 (bookworm)\"\nID=debian\n",
			passwd: "root:x:0:0:root:/root:/bin/bash\nnobody:x:65534:65534:nobody:/nonexistent:/usr/sbin/nologin\napp:x:1000:1000::/home/app:/bin/bash\n",
			group: "root:x:0:\napp:x:1000:\n",
			memMax: 268435456,
			memCur: 251658240,
			ooms: 3,
			cpuMax: "100000 100000"
		});
		Object.assign(fs, {
			"/app": d("755", "app"),
			"/app/worker": d("755", "app"),
			"/app/worker/__main__.py": f("import time, queue\n# pulls jobs and keeps every result in memory (bug: never frees it)\ncache = []\nwhile True:\n    cache.append(bytearray(10 * 1024 * 1024))\n    time.sleep(1)\n", "644", "app"),
			"/app/requirements.txt": f("redis==5.0.8\n", "644", "app"),
			"/home/app": d("755", "app"),
			"/var/lib/dpkg": d(),
			"/var/lib/dpkg/lock-frontend": f("", "640"),
			"/usr/local/bin/python3": f("(python)", "755", "root", "root", { sz: 14512 })
		});
		return {
			name,
			kind: "pod",
			image: "python:3.12-slim",
			os: "Debian GNU/Linux 12 (bookworm)",
			kernel: "6.8.0-1015-gke",
			arch: "x86_64",
			shell: "bash",
			flavor: "gnu",
			home: {
				app: "/home/app",
				root: "/root"
			},
			users: {
				app: {
					uid: 1e3,
					gid: 1e3,
					groups: ["app"]
				},
				root: {
					uid: 0,
					gid: 0,
					groups: ["root"]
				}
			},
			defaultUser: "app",
			workdir: "/app",
			fs,
			next: 60,
			procs: [P(1, 0, "app", "python -m worker --queue default", {
				rss: 240,
				cpu: 12.5,
				start: "09:31"
			})],
			env: podEnv(name, {
				PYTHON_VERSION: "3.12.7",
				REDIS_URL: "redis://redis:6379/0",
				PATH: "/usr/local/bin:/usr/local/sbin:/usr/sbin:/usr/bin:/sbin:/bin",
				HOME: "/home/app"
			}),
			net: {
				ifs: [{
					n: "lo",
					ip: "127.0.0.1/8",
					mac: "00:00:00:00:00:00",
					up: true
				}, {
					n: "eth0",
					ip: "10.244.2.9/24",
					mac: "9a:10:4f:c3:2e:01",
					up: true
				}],
				gw: "10.244.2.1",
				dnsServer: "10.96.0.10",
				search: [
					"default.svc.cluster.local",
					"svc.cluster.local",
					"cluster.local"
				],
				ndots: 5
			},
			disk: {
				dev: "overlay",
				size: 98e9,
				base: 52e9,
				inodes: 64e5,
				iused: 812113
			},
			mem: { total: 156e8 },
			cpus: 4,
			load: [
				1.9,
				1.7,
				1.6
			],
			up: "5 days,  6:40",
			bins: "paste bash sh apt apt-get awk base64 basename cat chgrp chmod chown cp cut date df diff dirname du echo env find getent grep groups gzip head hostname id kill ln ls mkdir mount mv nl nohup nproc perl printenv printf pwd python python3 readlink realpath rev rm rmdir sed seq sleep sort stat tail tar tee test touch tr true false uname uniq wc which whoami xargs yes timeout".split(" ")
		};
	}
	function paymentsPod() {
		const name = "payments-7b9f-m4t";
		return {
			name,
			kind: "pod",
			image: "gcr.io/distroless/static-debian12",
			os: "Debian GNU/Linux 12 (distroless)",
			shell: null,
			flavor: "none",
			fs: {
				"/": d(),
				"/payments": f("(go binary)", "755", "root", "root", { sz: 18e6 }),
				"/etc": d(),
				"/etc/passwd": f("root:x:0:0:root:/root:/sbin/nologin\nnonroot:x:65532:65532:nonroot:/home/nonroot:/sbin/nologin\n")
			},
			users: { nonroot: {
				uid: 65532,
				gid: 65532,
				groups: ["nonroot"]
			} },
			defaultUser: "nonroot",
			workdir: "/",
			next: 10,
			procs: [P(1, 0, "nonroot", "/payments --listen=:8080", {
				rss: 24,
				port: 8080
			})],
			env: podEnv(name, {}),
			net: {
				ifs: [{
					n: "eth0",
					ip: "10.244.1.30/24",
					up: true
				}],
				gw: "10.244.1.1",
				dnsServer: "10.96.0.10",
				search: [],
				ndots: 5
			},
			disk: {
				dev: "overlay",
				size: 98e9,
				base: 41e9
			},
			mem: { total: 156e8 },
			cpus: 4,
			load: [
				.3,
				.3,
				.3
			],
			bins: []
		};
	}
	function cluster() {
		return {
			pods: {
				"api-6f7d9c-x2k": {
					ns: "default",
					ready: "1/1",
					status: "Running",
					restarts: 0,
					age: "3d",
					ip: "10.244.1.17",
					node: "gke-pool-1-a1",
					container: "api",
					image: "node:20-alpine",
					limits: {
						memory: "512Mi",
						cpu: "500m"
					},
					port: 3e3
				},
				"worker-5c8b4-q9z": {
					ns: "default",
					ready: "1/1",
					status: "Running",
					restarts: 3,
					age: "5d",
					ip: "10.244.2.9",
					node: "gke-pool-1-b2",
					container: "worker",
					image: "python:3.12-slim",
					limits: {
						memory: "256Mi",
						cpu: "1"
					},
					last: {
						reason: "OOMKilled",
						code: 137,
						at: "Sun, 15 Nov 2026 09:30:58 +0000"
					}
				},
				"payments-7b9f-m4t": {
					ns: "default",
					ready: "1/1",
					status: "Running",
					restarts: 0,
					age: "2d",
					ip: "10.244.1.30",
					node: "gke-pool-1-a1",
					container: "payments",
					image: "gcr.io/distroless/static-debian12",
					limits: {
						memory: "128Mi",
						cpu: "250m"
					},
					port: 8080
				},
				"postgres-0": {
					ns: "db",
					ready: "1/1",
					status: "Running",
					restarts: 0,
					age: "40d",
					ip: "10.244.3.4",
					node: "gke-pool-1-c3",
					container: "postgres",
					image: "postgres:16",
					port: 5432
				}
			},
			svcs: {
				"default/api": {
					ip: "10.96.0.20",
					ports: "80/TCP",
					target: "api-6f7d9c-x2k:3000"
				},
				"default/payments": {
					ip: "10.96.0.31",
					ports: "8080/TCP",
					target: "payments-7b9f-m4t:8080"
				},
				"default/kubernetes": {
					ip: "10.96.0.1",
					ports: "443/TCP"
				},
				"db/postgres": {
					ip: "10.96.4.2",
					ports: "5432/TCP"
				}
			}
		};
	}
	const REMOTES = {
		"10.96.0.20:80": {
			kind: "http",
			body: "{\"ok\":true,\"pod\":\"api-6f7d9c-x2k\"}",
			ctype: "application/json",
			server: ""
		},
		"10.244.1.17:3000": {
			kind: "http",
			body: "{\"ok\":true,\"pod\":\"api-6f7d9c-x2k\"}",
			ctype: "application/json"
		},
		"10.96.0.31:8080": {
			kind: "http",
			body: "{\"status\":\"healthy\"}",
			ctype: "application/json"
		},
		"10.244.1.30:8080": {
			kind: "http",
			body: "{\"status\":\"healthy\"}",
			ctype: "application/json"
		},
		"10.96.4.2:5432": { kind: "tcp" },
		"10.244.3.4:5432": { kind: "tcp" },
		"10.96.0.1:443": {
			kind: "http",
			tls: true,
			code: 403,
			body: "{\"kind\":\"Status\",\"status\":\"Failure\",\"message\":\"forbidden: User \\\"system:anonymous\\\" cannot get path \\\"/\\\"\",\"code\":403}",
			ctype: "application/json"
		},
		"10.0.2.15:5432": { kind: "timeout" },
		"10.0.2.15:22": { kind: "tcp" },
		"93.184.215.14:80": {
			kind: "http",
			body: "<!doctype html>\n<html><head><title>Example Domain</title></head>\n<body><h1>Example Domain</h1></body></html>",
			ctype: "text/html",
			server: "ECAcc (nyd/D16C)"
		},
		"93.184.215.14:443": {
			kind: "http",
			tls: true,
			body: "<!doctype html>\n<html><head><title>Example Domain</title></head>\n<body><h1>Example Domain</h1></body></html>",
			ctype: "text/html"
		},
		"140.82.112.6:443": {
			kind: "http",
			tls: true,
			body: "{\n  \"current_user_url\": \"https://api.github.com/user\"\n}",
			ctype: "application/json; charset=utf-8"
		}
	};
	const DNS_PUBLIC = {
		"example.com": "93.184.215.14",
		"api.github.com": "140.82.112.6",
		"dl-cdn.alpinelinux.org": "151.101.2.132",
		"deb.debian.org": "151.101.130.132"
	};
	const DNS_CLUSTER = {
		"api.default.svc.cluster.local": "10.96.0.20",
		"payments.default.svc.cluster.local": "10.96.0.31",
		"kubernetes.default.svc.cluster.local": "10.96.0.1",
		"postgres.db.svc.cluster.local": "10.96.4.2",
		"kube-dns.kube-system.svc.cluster.local": "10.96.0.10"
	};
	function newWorld() {
		const vm = vmHost();
		return {
			v: W_VERSION,
			hosts: {
				"web-01": vm,
				"api-6f7d9c-x2k": apiPod(),
				"worker-5c8b4-q9z": workerPod(),
				"payments-7b9f-m4t": paymentsPod()
			},
			k8s: cluster(),
			at: [],
			ev: [],
			last: null,
			jobs: 0
		};
	}
	return {
		newWorld,
		NOW,
		DAY,
		REMOTES,
		DNS_PUBLIC,
		DNS_CLUSTER,
		W_VERSION
	};
})();
var C = {};
var B = {};
var ShExit = class {
	constructor(code) {
		this.code = code;
	}
};
var parentOf = (p) => p === "/" ? "/" : p.slice(0, p.lastIndexOf("/")) || "/";
var baseOf = (p) => p === "/" ? "/" : p.slice(p.lastIndexOf("/") + 1);
function norm(p, cwd) {
	if (!p.startsWith("/")) p = (cwd === "/" ? "" : cwd) + "/" + p;
	const out = [];
	for (const seg of p.split("/")) {
		if (!seg || seg === ".") continue;
		if (seg === "..") out.pop();
		else out.push(seg);
	}
	return "/" + out.join("/");
}
function real(h, p, follow = true, depth = 0) {
	const segs = p.split("/").filter(Boolean);
	let cur = "";
	for (let i = 0; i < segs.length; i++) {
		cur += "/" + segs[i];
		const n = h.fs[cur];
		if (n && n.t === "l" && (follow || i < segs.length - 1) && depth < 12) {
			const tgt = n.to.startsWith("/") ? n.to : norm(n.to, parentOf(cur));
			return real(h, norm(segs.slice(i + 1).join("/") || ".", tgt), follow, depth + 1);
		}
	}
	return cur || "/";
}
var sizeOf = (n) => n.sz != null ? n.sz : n.t === "d" ? 4096 : n.t === "l" ? n.to.length : (n.c || "").length;
function human(b, si) {
	const u = [
		"",
		"K",
		"M",
		"G",
		"T"
	];
	let i = 0;
	b = Number(b);
	while (b >= 1024 && i < 4) {
		b /= 1024;
		i++;
	}
	return i === 0 ? String(Math.round(b)) : (b < 10 ? (Math.ceil(b * 10) / 10).toFixed(1) : String(Math.ceil(b))) + u[i];
}
function dyn(w, h, p) {
	const pr = h.procs, fn = (c) => ({
		t: "f",
		m: "444",
		u: "root",
		g: "root",
		c,
		d: 0,
		dyn: 1
	}), dir = {
		t: "d",
		m: "555",
		u: "root",
		g: "root",
		d: 0,
		dyn: 1
	};
	if (p === "/dev/null") return {
		t: "c",
		m: "666",
		u: "root",
		g: "root",
		c: "",
		d: 0,
		dyn: 1
	};
	if (p === "/dev/stdout" || p === "/dev/stderr" || p === "/dev/tty") return {
		t: "c",
		m: "620",
		u: "root",
		g: "tty",
		c: "",
		d: 0,
		dyn: 1
	};
	if (p === "/dev") return dir;
	if (p === "/proc") return dir;
	let m;
	if (p === "/proc/self") return {
		t: "l",
		to: String(curSess(w).pid),
		m: "777",
		u: "root",
		g: "root",
		d: 0,
		dyn: 1
	};
	if (m = /^\/proc\/self(\/.*)?$/.exec(p)) return dyn(w, h, "/proc/" + curSess(w).pid + (m[1] || ""));
	const totalMem = h.mem.total, used = pr.reduce((a, q) => a + q.rss, 0) * 1048576 + 6e8;
	const kb = (b) => String(Math.round(b / 1024)).padStart(8) + " kB";
	const files = {
		"/proc/meminfo": () => `MemTotal:       ${kb(totalMem)}\nMemFree:        ${kb(Math.max(totalMem - used - 9e8, 5e7))}\nMemAvailable:   ${kb(Math.max(totalMem - used, 8e7))}\nBuffers:        ${kb(52e6)}\nCached:         ${kb(82e7)}\nSwapTotal:             0 kB\nSwapFree:              0 kB\n`,
		"/proc/loadavg": () => `${h.load.map((n) => n.toFixed(2)).join(" ")} ${pr.filter((q) => q.st === "R").length + 1}/${pr.length + 90} ${h.next}\n`,
		"/proc/uptime": () => "1047840.12 2051230.55\n",
		"/proc/version": () => `Linux version ${h.kernel} (buildd@lcy02-amd64-044) (x86_64-linux-gnu-gcc-13 (Ubuntu 13.2.0-23ubuntu4) 13.2.0) #45-Ubuntu SMP PREEMPT_DYNAMIC\n`,
		"/proc/cpuinfo": () => Array.from({ length: h.cpus }, (_, i) => `processor\t: ${i}\nmodel name\t: Intel(R) Xeon(R) Platinum 8259CL CPU @ 2.50GHz\ncpu MHz\t\t: 2499.998\n`).join("\n"),
		"/proc/mounts": () => `${h.disk.dev} / ${h.kind === "pod" ? "overlay rw,relatime,lowerdir=/var/lib/containerd/…" : "ext4 rw,relatime,discard,errors=remount-ro"} 0 0\nproc /proc proc rw,nosuid,nodev,noexec,relatime 0 0\ntmpfs /tmp tmpfs rw,nosuid,nodev 0 0\n${h.kind === "pod" ? "tmpfs /run/secrets/kubernetes.io/serviceaccount tmpfs ro,relatime 0 0\n" : ""}`,
		"/proc/net": null,
		"/proc/net/tcp": () => "  sl  local_address rem_address   st tx_queue rx_queue tr tm->when retrnsmt   uid  timeout inode\n" + pr.filter((q) => q.port).map((q, i) => `   ${i}: 00000000:${q.port.toString(16).toUpperCase().padStart(4, "0")} 00000000:0000 0A 00000000:00000000 00:00000000 00000000  ${String((h.users[q.u] || { uid: 0 }).uid).padStart(4)}        0 ${31e3 + i} 1 0000000000000000 100 0 0 10 0`).join("\n") + "\n"
	};
	if (p === "/proc/net") return dir;
	if (files[p]) return fn(files[p]());
	if (m = /^\/proc\/(\d+)(?:\/(\w+))?$/.exec(p)) {
		const q = pr.find((x) => x.pid === +m[1]);
		if (!q) return null;
		const u = h.users[q.u] || { uid: 0 };
		if (!m[2]) return {
			t: "d",
			m: "555",
			u: q.u,
			g: q.u,
			d: 0,
			dyn: 1
		};
		const env = q.pid === 1 && h.env ? h.env : q.env || {};
		const c = {
			cmdline: q.cmd.split(" ").join("\0") + "\0",
			status: `Name:\t${baseOf(q.cmd.split(" ")[0]).replace(/:$/, "")}\nState:\t${q.st} (${{
				R: "running",
				S: "sleeping",
				T: "stopped",
				Z: "zombie"
			}[q.st]})\nPid:\t${q.pid}\nPPid:\t${q.ppid}\nUid:\t${u.uid}\t${u.uid}\t${u.uid}\t${u.uid}\nVmRSS:\t${kb(q.rss * 1048576).trim()}\nThreads:\t${q.pid === 1 && h.kind === "pod" ? 11 : 1}\n`,
			environ: Object.entries(env).map(([k, v]) => k + "=" + v).join("\0") + "\0",
			cgroup: h.kind === "pod" ? "0::/\n" : "0::/system.slice/" + (Object.keys(h.svcs || {}).find((k) => h.svcs[k].pid === q.pid) || "user.slice") + ".service\n",
			comm: baseOf(q.cmd.split(" ")[0]) + "\n"
		}[m[2]];
		if (c == null) return null;
		return {
			t: "f",
			m: m[2] === "environ" ? "400" : "444",
			u: q.u,
			g: q.u,
			c,
			d: 0,
			dyn: 1
		};
	}
	return null;
}
function isDynPath(p) {
	return /^\/(proc|dev)(\/|$)/.test(p);
}
function getNode(w, h, p, follow = true) {
	const r = follow ? real(h, p) : real(h, parentOf(p)) === "/" && p !== "/" ? "/" + baseOf(p) : p === "/" ? "/" : norm(baseOf(p), real(h, parentOf(p)));
	if (isDynPath(r)) {
		const n = dyn(w, h, r);
		if (n && n.t === "l" && follow) return getNode(w, h, norm(n.to, parentOf(r)));
		return n;
	}
	if (h.fs[r]) return h.fs[r];
	const m = /^\/(?:usr\/)?s?bin\/([^/]+)$/.exec(r);
	if (m && h.bins && h.bins.includes(m[1])) return {
		t: "f",
		m: "755",
		u: "root",
		g: "root",
		c: "(ELF 64-bit LSB pie executable, x86-64)",
		sz: h.flavor === "busybox" ? 817136 : 4e4 + m[1].length * 9973 % 3e5,
		d: 200,
		bin: 1
	};
	return null;
}
function children(w, h, dir) {
	const r = real(h, dir);
	if (r === "/proc") return h.procs.map((q) => String(q.pid)).concat([
		"cpuinfo",
		"loadavg",
		"meminfo",
		"mounts",
		"net",
		"self",
		"uptime",
		"version"
	]);
	if (/^\/proc\/\d+$/.test(r)) return [
		"cgroup",
		"cmdline",
		"comm",
		"environ",
		"status"
	];
	if (r === "/proc/net") return ["tcp"];
	if (r === "/dev") return [
		"null",
		"stderr",
		"stdout",
		"tty"
	];
	if (r === "/usr/bin" && h.bins) {
		const own = Object.keys(h.fs).filter((k) => parentOf(k) === r && k !== r).map(baseOf);
		return [...new Set(own.concat(h.bins.filter((b) => !["cd"].includes(b))))].sort();
	}
	const pre = r === "/" ? "/" : r + "/";
	return Object.keys(h.fs).filter((k) => k !== "/" && k.startsWith(pre) && !k.slice(pre.length).includes("/")).map((k) => k.slice(pre.length)).sort((a, b) => a.replace(/^\./, "").localeCompare(b.replace(/^\./, "")));
}
function uinfo(h, u) {
	if (h.users && h.users[u]) return h.users[u];
	if (typeof u === "number" || /^\d+$/.test(u)) {
		const num = +u;
		if (h.users) {
			const match = Object.values(h.users).find((v) => v.uid === num);
			if (match) return match;
		}
	}
	if (h.fs && h.fs["/etc/passwd"]) {
		const lines = (h.fs["/etc/passwd"].c || "").split("\n");
		for (const line of lines) {
			if (!line || line.startsWith("#")) continue;
			const parts = line.split(":");
			if (parts[0] === u || (typeof u === "number" || /^\d+$/.test(u)) && +parts[2] === +u) {
				const uname = parts[0], uid = parseInt(parts[2], 10), gid = parseInt(parts[3], 10);
				const groups = [];
				if (h.fs["/etc/group"]) {
					const glines = (h.fs["/etc/group"].c || "").split("\n");
					for (const gline of glines) {
						if (!gline || gline.startsWith("#")) continue;
						const gp = gline.split(":"), ggid = parseInt(gp[2], 10), gname = gp[0];
						const gm = (gp[3] || "").split(",").map((m) => m.trim());
						if (ggid === gid && !groups.includes(gname)) groups.unshift(gname);
						else if (gm.includes(uname) && !groups.includes(gname)) groups.push(gname);
					}
				}
				if (!groups.length) groups.push(uname);
				const info = {
					uid,
					gid,
					groups,
					home: parts[5],
					shell: parts[6]
				};
				if (h.users) h.users[uname] = info;
				return info;
			}
		}
	}
	return {
		uid: 65534,
		gid: 65534,
		groups: []
	};
}
function userLoginShell(w, h, user, fallbackSh) {
	if (h && h.fs && h.fs["/etc/passwd"]) {
		const lines = (h.fs["/etc/passwd"].c || "").split("\n");
		for (const l of lines) if (l.startsWith(user + ":")) {
			const parts = l.split(":");
			if (parts[6] && !parts[6].includes("nologin")) return parts[6];
		}
	}
	return fallbackSh === "zsh" ? "/usr/bin/zsh" : fallbackSh === "bash" ? "/bin/bash" : "/bin/sh";
}
function can(h, user, n, op) {
	if (!n) return false;
	const u = uinfo(h, user), bits = n.m.slice(-3);
	if (u.uid === 0) return op !== "x" || n.t === "d" || /[1357]/.test(bits);
	const b = +bits[n.u === user ? 0 : (u.groups || []).includes(n.g) ? 1 : 2];
	return op === "r" ? !!(b & 4) : op === "w" ? !!(b & 2) : !!(b & 1);
}
function reach(w, h, user, p) {
	if (uinfo(h, user).uid === 0) return true;
	let cur = "";
	const segs = real(h, parentOf(p)).split("/").filter(Boolean);
	for (const s of segs) {
		cur += "/" + s;
		const n = getNode(w, h, cur);
		if (n && n.t === "d" && !can(h, user, n, "x")) return false;
	}
	return can(h, user, getNode(w, h, "/"), "x");
}
var curSess = (w) => w.at[w.at.length - 1];
var curHost = (w) => w.hosts[curSess(w).h];
function newSession(w, hname, user, sh, extra = {}) {
	const h = w.hosts[hname], home = (h.home || {})[user] || (user === "root" ? "/root" : "/");
	const parent = curSess(w);
	const isSubshell = parent && parent.h === hname && parent.u === user && !extra.login;
	let cwd = extra.cwd;
	if (!cwd) {
		if (isSubshell) cwd = parent.cwd;
		else cwd = (h.kind === "pod" ? h.workdir : null) || home;
	}
	let old = extra.old !== void 0 ? extra.old : isSubshell ? parent.old : "";
	const s = Object.assign({
		h: hname,
		u: user,
		sh,
		cwd,
		old,
		vars: {},
		exp: [],
		al: {},
		opts: {},
		jobs: [],
		pid: h.next++
	}, extra);
	const loginShell = userLoginShell(w, h, user, sh);
	if (isSubshell) {
		for (const k of parent.exp) if (parent.vars[k] != null) {
			s.vars[k] = parent.vars[k];
			s.exp.push(k);
		}
		s.vars.PWD = s.cwd;
		if (!s.exp.includes("PWD")) s.exp.push("PWD");
		s.vars.OLDPWD = s.old;
		if (s.old && !s.exp.includes("OLDPWD")) s.exp.push("OLDPWD");
		const prevLvl = parseInt(parent.vars.SHLVL || "1", 10) || 1;
		s.vars.SHLVL = String(prevLvl + 1);
		if (!s.exp.includes("SHLVL")) s.exp.push("SHLVL");
		s.vars.SHELL = parent.vars.SHELL || loginShell;
		if (!s.exp.includes("SHELL")) s.exp.push("SHELL");
		delete s.vars.BASH_VERSION;
		delete s.vars.ZSH_VERSION;
		if (sh === "zsh") s.vars.ZSH_VERSION = "5.9";
		if (sh === "bash") s.vars.BASH_VERSION = "5.2.15(1)-release";
		if (sh === "bash" && !s.vars.PS1) s.vars.PS1 = "\\u@\\h:\\w\\$ ";
		if (sh === "ash") s.vars.PS1 = "\\w \\$ ";
		if (sh === "zsh" && !s.vars.PROMPT) s.vars.PROMPT = "%m%# ";
	} else {
		const base = Object.assign({
			PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
			TERM: "xterm-256color",
			LANG: "C.UTF-8"
		}, h.env || {}, {
			HOME: home,
			USER: user,
			LOGNAME: user,
			SHELL: loginShell,
			PWD: s.cwd,
			SHLVL: "1",
			HOSTNAME: h.name
		});
		if (sh === "zsh") Object.assign(base, { ZSH_VERSION: "5.9" });
		if (sh === "bash") Object.assign(base, { BASH_VERSION: "5.2.15(1)-release" });
		for (const [k, v] of Object.entries(base)) {
			s.vars[k] = v;
			if (!/^(ZSH_VERSION|BASH_VERSION)$/.test(k)) s.exp.push(k);
		}
		if (sh === "bash" && !s.vars.PS1) s.vars.PS1 = "\\u@\\h:\\w\\$ ";
		if (sh === "ash") s.vars.PS1 = "\\w \\$ ";
		if (sh === "zsh" && !s.vars.PROMPT) s.vars.PROMPT = "%m%# ";
	}
	if (extra.vars) Object.assign(s.vars, extra.vars);
	if (extra.exp) s.exp = Array.from(/* @__PURE__ */ new Set([...s.exp, ...extra.exp]));
	const isLoginProcess = extra.login || !parent || parent.h !== hname;
	const cmdName = sh === "zsh" ? isLoginProcess ? "-zsh" : "zsh" : sh === "bash" ? isLoginProcess ? "-bash" : "bash" : sh === "ash" ? isLoginProcess ? "-ash" : "ash" : "sh";
	h.procs.push({
		pid: s.pid,
		ppid: extra.ppid || (parent ? parent.pid : h.kind === "pod" ? 0 : 1388),
		u: user,
		cmd: cmdName,
		rss: 5,
		cpu: 0,
		st: "S",
		start: "09:42",
		tty: "pts/" + w.at.length
	});
	w.at.push(s);
	if (sh === "zsh") {
		const rc = getNode(w, h, home + "/.zshrc");
		if (rc) runText(w, rc.c, { quiet: true });
	}
	if (sh === "bash" && user === "root" && h.kind === "vm") {
		const rc = getNode(w, h, "/root/.bashrc");
		if (rc) runText(w, rc.c, { quiet: true });
	}
	return s;
}
function endSession(w) {
	const s = w.at.pop(), h = w.hosts[s.h];
	h.procs = h.procs.filter((q) => q.pid !== s.pid && !(q.ppid === s.pid && !q.nohup));
	return s;
}
function tildify(p, home) {
	return home && home !== "/" && (p === home || p.startsWith(home + "/")) ? "~" + p.slice(home.length) : p;
}
function prompt(w) {
	const s = curSess(w), h = curHost(w), home = s.vars.HOME, root = uinfo(h, s.u).uid === 0;
	if (s.sh === "zsh") return (s.vars.PROMPT || "%m%# ").replace(/%F\{[^}]*\}|%f|%[BbUuSs]|%K\{[^}]*\}|%k/g, "").replace(/%(\d*)~|%[nmMd\/#%?]/g, (t, n) => {
		if (t.endsWith("~")) {
			const p = tildify(s.cwd, home);
			return n ? p === "/" ? "/" : p.split("/").filter(Boolean).slice(-n).join("/") || "/" : p;
		}
		return {
			"%n": s.u,
			"%m": h.name.split(".")[0],
			"%M": h.name,
			"%d": s.cwd,
			"%/": s.cwd,
			"%#": root ? "#" : "%",
			"%%": "%",
			"%?": String(w.code || 0)
		}[t];
	});
	return (s.vars.PS1 || "\\$ ").replace(/\\[uhHwW$]/g, (t) => ({
		"\\u": s.u,
		"\\h": h.name.split(".")[0],
		"\\H": h.name,
		"\\w": tildify(s.cwd, home),
		"\\W": s.cwd === home ? "~" : baseOf(s.cwd),
		"\\$": root ? "#" : "$"
	})[t]);
}
var OPS = [
	"&&",
	"||",
	";;",
	">>",
	"<<<",
	"<<",
	"&>",
	"2>&1",
	"1>&2",
	">&2",
	"2>>",
	"2>",
	"1>",
	"|",
	"&",
	";",
	">",
	"<",
	"(",
	")",
	"\n"
];
function lex(src) {
	const toks = [];
	let i = 0, word = null, pendingDocs = [];
	const flush = () => {
		if (word) {
			toks.push(word);
			word = null;
		}
	};
	const add = (s, q) => {
		if (!word) word = {
			t: "w",
			p: []
		};
		word.p.push({
			s,
			q
		});
	};
	const readSub = (open, close) => {
		let depth = 1, j = i, q = null;
		while (j < src.length) {
			const c = src[j];
			if (q) {
				if (c === q) q = null;
				else if (c === "\\" && q === "\"") j++;
			} else if (c === "'" || c === "\"") q = c;
			else if (c === open && open !== close) depth++;
			else if (c === close) {
				depth--;
				if (!depth) break;
			}
			j++;
		}
		if (j >= src.length) throw new Error("unclosed " + open);
		const body = src.slice(i, j);
		i = j + 1;
		return body;
	};
	while (i < src.length) {
		const c = src[i];
		if (c === "\\" && src[i + 1] === "\n") {
			i += 2;
			continue;
		}
		if (c === " " || c === "	") {
			flush();
			i++;
			continue;
		}
		if (c === "#" && !word) {
			while (i < src.length && src[i] !== "\n") i++;
			continue;
		}
		if (c === "\n" && pendingDocs.length) {
			flush();
			toks.push({
				t: "op",
				v: "\n"
			});
			i++;
			for (const doc of pendingDocs) {
				const lines = [];
				while (i <= src.length) {
					let e = src.indexOf("\n", i);
					if (e < 0) e = src.length;
					const line = src.slice(i, e);
					i = e + 1;
					if ((doc.strip ? line.replace(/^\t+/, "") : line) === doc.delim) {
						doc.done = true;
						break;
					}
					lines.push(doc.strip ? line.replace(/^\t+/, "") : line);
					if (e >= src.length) break;
				}
				doc.body = lines.length ? lines.join("\n") + "\n" : "";
			}
			pendingDocs = [];
			continue;
		}
		if (c === "'") {
			const e = src.indexOf("'", i + 1);
			if (e < 0) throw new Error("quote");
			add(src.slice(i + 1, e), 1);
			i = e + 1;
			continue;
		}
		if (c === "\"") {
			i++;
			let buf = "";
			while (i < src.length && src[i] !== "\"") {
				if (src[i] === "\\" && /["\\$`\n]/.test(src[i + 1] || "")) {
					if (buf) add(buf, 2);
					buf = "";
					if (src[i + 1] !== "\n") add(src[i + 1], 1);
					i += 2;
					continue;
				}
				if (src[i] === "$" && src[i + 1] === "(" && src[i + 2] !== "(") {
					if (buf) add(buf, 2);
					buf = "";
					i += 2;
					add(readSub("(", ")"), 2);
					word.p[word.p.length - 1].sub = 1;
					continue;
				}
				if (src[i] === "`") {
					if (buf) add(buf, 2);
					buf = "";
					i++;
					add(readSub("`", "`"), 2);
					word.p[word.p.length - 1].sub = 1;
					continue;
				}
				buf += src[i++];
			}
			if (i >= src.length) throw new Error("dquote");
			i++;
			add(buf, 2);
			continue;
		}
		if (c === "\\") {
			add(src[i + 1] || "", 1);
			i += 2;
			continue;
		}
		if (c === "$" && src[i + 1] === "(" && src[i + 2] === "(") {
			i += 3;
			const body = readSub("(", ")");
			if (src[i] === ")") i++;
			add("$((" + body.replace(/\)$/, "") + "))", 0);
			continue;
		}
		if (c === "$" && src[i + 1] === "(") {
			i += 2;
			add(readSub("(", ")"), 0);
			word.p[word.p.length - 1].sub = 1;
			continue;
		}
		if (c === "`") {
			i++;
			add(readSub("`", "`"), 0);
			word.p[word.p.length - 1].sub = 1;
			continue;
		}
		if (c === "$" && /[A-Za-z_0-9?$#@*!]/.test(src[i + 1] || "")) {
			const m = /^\$([A-Za-z_]\w*|[0-9?$#@*!])/.exec(src.slice(i));
			add(m[0], 0);
			i += m[0].length;
			continue;
		}
		if (c === "$" && src[i + 1] === "{") {
			const e = src.indexOf("}", i);
			if (e < 0) throw new Error("brace");
			add(src.slice(i, e + 1), 0);
			i = e + 1;
			continue;
		}
		const op = !word || /^\d$/.test(word.p.map((x) => x.s).join("")) && /^[<>]/.test(c) ? OPS.find((o) => src.startsWith(o, i)) : OPS.find((o) => !/^\d/.test(o) && src.startsWith(o, i));
		if (op) {
			if (word && /^\d$/.test(word.p.map((x) => x.s).join("")) && /^[<>]/.test(op)) {
				const fd = word.p[0].s;
				word = null;
				toks.push({
					t: "op",
					v: op,
					fd: +fd
				});
				i += op.length;
				continue;
			}
			flush();
			i += op.length;
			if (op === "<<") {
				while (src[i] === " ") i++;
				const strip = src[i] === "-";
				if (strip) i++;
				while (src[i] === " ") i++;
				let m = /^(['"]?)([\w.-]+)\1/.exec(src.slice(i));
				if (!m) throw new Error("heredoc");
				i += m[0].length;
				const doc = {
					delim: m[2],
					quoted: !!m[1],
					strip,
					body: null,
					done: false
				};
				pendingDocs.push(doc);
				toks.push({
					t: "op",
					v: "<<",
					doc
				});
				continue;
			}
			toks.push({
				t: "op",
				v: op
			});
			continue;
		}
		let j = i;
		while (j < src.length && !/[\s'"\\$`|&;<>()]/.test(src[j])) j++;
		if (j === i) {
			add(c, 0);
			i++;
			continue;
		}
		add(src.slice(i, j), 0);
		i = j;
	}
	flush();
	for (const d of pendingDocs) if (!d.done) throw new Error("heredoc:" + d.delim);
	toks.forEach((t) => {
		if (t.doc && !t.doc.done) throw new Error("heredoc:" + t.doc.delim);
	});
	return toks;
}
var wordText = (w) => w.p.map((p) => p.s).join("");
var isKw = (t, k) => t && t.t === "w" && t.p.length === 1 && t.p[0].q === 0 && !t.p[0].sub && (k ? t.p[0].s === k : /^(if|then|else|elif|fi|for|while|until|do|done|in|case|esac|function)$/.test(t.p[0].s));
function parse(toks) {
	let i = 0;
	const peek = () => toks[i], isOp = (v) => toks[i] && toks[i].t === "op" && toks[i].v === v;
	const skipNl = () => {
		while (isOp("\n")) i++;
	};
	function seq(stop) {
		const items = [];
		skipNl();
		if (isOp(";")) throw new Error("syntax error near unexpected token ';'");
		while (i < toks.length && !(stop && stop.some((k) => isKw(peek(), k))) && !isOp(")")) {
			const p = pipeline();
			if (!p) break;
			const t = peek();
			let op = ";";
			if (t && t.t === "op" && [
				"&&",
				"||",
				";",
				"&",
				"\n"
			].includes(t.v)) {
				op = t.v === "\n" ? ";" : t.v;
				i++;
			}
			items.push({
				p,
				op
			});
			skipNl();
			if (stop && stop.some((k) => isKw(peek(), k))) break;
			if (isOp(")")) break;
			if (isOp(";")) throw new Error("syntax error near unexpected token ';'");
		}
		return items;
	}
	function pipeline() {
		let neg = false;
		if (peek() && peek().t === "w" && wordText(peek()) === "!" && peek().p[0].q === 0) {
			neg = true;
			i++;
		}
		const cmds = [];
		const c = command();
		if (!c) return null;
		cmds.push(c);
		while (isOp("|")) {
			i++;
			while (isOp("\n")) i++;
			const n = command();
			if (!n) throw new Error("syntax error near unexpected token `|'");
			cmds.push(n);
		}
		return {
			cmds,
			neg
		};
	}
	function expectKw(k) {
		while (isOp("\n") || isOp(";")) i++;
		if (!isKw(peek(), k)) throw new Error(`parse error: expected '${k}'`);
		i++;
	}
	function redirs(cmd) {
		while (peek() && peek().t === "op" && [
			">",
			">>",
			"<",
			"<<",
			"<<<",
			"&>",
			"2>",
			"2>>",
			"1>",
			"2>&1",
			"1>&2",
			">&2"
		].includes(peek().v)) {
			const t = toks[i++];
			let v = t.v, fd = t.fd;
			if (v === "2>&1") {
				cmd.r.push({
					op: "dup",
					fd: 2,
					to: 1
				});
				continue;
			}
			if (v === "1>&2" || v === ">&2") {
				cmd.r.push({
					op: "dup",
					fd: 1,
					to: 2
				});
				continue;
			}
			if (v === "2>" || v === "2>>") {
				fd = 2;
				v = v.slice(1);
			} else if (v === "1>") {
				fd = 1;
				v = ">";
			}
			if (v === "<<") {
				cmd.r.push({
					op: "<<",
					doc: t.doc
				});
				continue;
			}
			if ((v === ">" || v === ">>") && toks[i] && toks[i].t === "op" && toks[i].v === "&") {
				i++;
				const tgt = toks[i++];
				cmd.r.push({
					op: "dup",
					fd: fd == null ? 1 : fd,
					to: +wordText(tgt)
				});
				continue;
			}
			const tw = toks[i++];
			if (!tw || tw.t !== "w") throw new Error("parse error near `" + t.v + "'");
			if (v === ">" && fd === 2 && /^&\d$/.test(wordText(tw))) {
				cmd.r.push({
					op: "dup",
					fd: 2,
					to: +wordText(tw)[1]
				});
				continue;
			}
			cmd.r.push({
				op: v,
				fd: fd == null ? v === "<" || v === "<<<" ? 0 : 1 : fd,
				w: tw
			});
		}
	}
	function command() {
		const t = peek();
		if (!t) return null;
		if (isKw(t, "for")) {
			i++;
			const v = wordText(toks[i++]);
			const list = [];
			skipNl();
			if (isKw(peek(), "in")) {
				i++;
				while (peek() && peek().t === "w" && !isKw(peek(), "do")) list.push(toks[i++]);
			}
			expectKw("do");
			const body = seq(["done"]);
			expectKw("done");
			const c = {
				k: "for",
				v,
				list,
				body,
				r: []
			};
			redirs(c);
			return c;
		}
		if (isKw(t, "while") || isKw(t, "until")) {
			i++;
			const cond = seq(["do"]);
			expectKw("do");
			const body = seq(["done"]);
			expectKw("done");
			const c = {
				k: "while",
				until: t.p[0].s === "until",
				cond,
				body,
				r: []
			};
			redirs(c);
			return c;
		}
		if (isKw(t, "if")) {
			i++;
			const branches = [];
			let els = null;
			const cond = seq(["then"]);
			expectKw("then");
			branches.push({
				cond,
				body: seq([
					"elif",
					"else",
					"fi"
				])
			});
			while (isKw(peek(), "elif")) {
				i++;
				const c2 = seq(["then"]);
				expectKw("then");
				branches.push({
					cond: c2,
					body: seq([
						"elif",
						"else",
						"fi"
					])
				});
			}
			if (isKw(peek(), "else")) {
				i++;
				els = seq(["fi"]);
			}
			expectKw("fi");
			const c = {
				k: "if",
				branches,
				els,
				r: []
			};
			redirs(c);
			return c;
		}
		if (t.t === "op" && t.v === "(") {
			i++;
			const body = seq();
			if (!isOp(")")) throw new Error("parse error: expected ')'");
			i++;
			const c = {
				k: "sub",
				body,
				r: []
			};
			redirs(c);
			return c;
		}
		if (t.t === "w" && wordText(t) === "{" && t.p[0].q === 0) {
			i++;
			const body = seq(["}"]);
			if (!(peek() && wordText(peek()) === "}")) throw new Error("parse error: expected '}'");
			i++;
			const c = {
				k: "grp",
				body,
				r: []
			};
			redirs(c);
			return c;
		}
		if (t.t === "w" && wordText(t) === "[[" && t.p[0].q === 0) {
			i++;
			const words = [{
				t: "w",
				p: [{
					s: "[[",
					q: 1
				}]
			}];
			while (i < toks.length) {
				const x = peek();
				if (x.t === "w" && wordText(x) === "]]" && x.p[0].q === 0) {
					i++;
					break;
				}
				if (x.t === "op") {
					words.push({
						t: "w",
						p: [{
							s: x.v,
							q: 1
						}]
					});
					i++;
					continue;
				}
				words.push({
					t: "w",
					p: x.p.map((p) => ({
						s: p.s,
						q: p.q === 0 ? 10 : p.q,
						sub: p.sub
					}))
				});
				i++;
			}
			const c = {
				k: "s",
				a: [],
				w: words,
				r: []
			};
			redirs(c);
			return c;
		}
		if (isKw(t) && !isKw(t, "function")) throw new Error(`parse error near \`${wordText(t)}'`);
		const c = {
			k: "s",
			a: [],
			w: [],
			r: []
		};
		if (t.t === "w" && toks[i + 1] && toks[i + 1].t === "op" && toks[i + 1].v === "(" && toks[i + 2] && toks[i + 2].t === "op" && toks[i + 2].v === ")") {
			const name = wordText(t);
			i += 3;
			skipNl();
			return {
				k: "fn",
				name,
				body: command(),
				r: []
			};
		}
		while (i < toks.length) {
			const x = peek();
			if (x.t === "w") {
				if (!c.w.length && /^[A-Za-z_]\w*=/.test(x.p[0].s) && x.p[0].q === 0) {
					const s0 = x.p[0].s, k = s0.slice(0, s0.indexOf("="));
					c.a.push({
						k,
						w: {
							t: "w",
							p: [{
								s: s0.slice(k.length + 1),
								q: 0
							}, ...x.p.slice(1)]
						}
					});
					i++;
					continue;
				}
				c.w.push(x);
				i++;
				continue;
			}
			if (x.t === "op" && [
				">",
				">>",
				"<",
				"<<",
				"<<<",
				"&>",
				"2>",
				"2>>",
				"1>",
				"2>&1",
				"1>&2",
				">&2"
			].includes(x.v)) {
				redirs(c);
				continue;
			}
			break;
		}
		if (!c.w.length && !c.a.length && !c.r.length) {
			const x = peek();
			if (x && x.t === "op" && !["\n", ";"].includes(x.v)) throw new Error(`parse error near \`${x.v === "\n" ? "\\n" : x.v}'`);
			return null;
		}
		return c;
	}
	const out = seq();
	if (i < toks.length) {
		const t = toks[i];
		throw new Error(`parse error near \`${t.t === "op" ? t.v : wordText(t)}'`);
	}
	return out;
}
function needMore(src) {
	try {
		const t = lex(src);
		if (t.length && t[t.length - 1].t === "op" && [
			"|",
			"&&",
			"||"
		].includes(t[t.length - 1].v)) return {
			"|": "pipe> ",
			"&&": "cmdand> ",
			"||": "cmdor> "
		}[t[t.length - 1].v];
		parse(t);
		return /\\$/.test(src) ? "> " : null;
	} catch (e) {
		const m = String(e.message);
		if (m === "quote") return "quote> ";
		if (m === "dquote") return "dquote> ";
		if (m.startsWith("heredoc:")) return "heredoc> ";
		if (m.startsWith("unclosed")) return "cmdsubst> ";
		if (/expected '(done|do)'/.test(m)) return /\bwhile\b/.test(src) ? "while> " : "for> ";
		if (/expected '(fi|then)'/.test(m)) return "then> ";
		if (/expected '\}'/.test(m)) return "cursh> ";
		return null;
	}
}
function arith(expr, s) {
	const e = expr.replace(/\$?\{?([A-Za-z_]\w*)\}?/g, (_, k) => String(Number(s.vars[k]) || 0));
	if (!/^[\d\s+\-*/%()<>=!&|]+$/.test(e)) return 0;
	try {
		return Math.trunc(Function("return (" + e + ")")());
	} catch (err) {
		return 0;
	}
}
function expandVars(str, x, quoted) {
	const s = x.s;
	return str.replace(/\$\(\((.+?)\)\)|\$\{([#!]?)([A-Za-z_]\w*|\d+|[@*#?$!])(?:(:?[-=+?])([^}]*)|(%%?|##?)([^}]*))?\}|\$([A-Za-z_]\w*|\d+|[@*#?$!])/g, (all, ar, pre, k1, op, arg, trim, pat, k2) => {
		if (ar) return String(arith(ar, s));
		const k = k1 || k2;
		let v = getVar(x, k);
		if (pre === "#") return String((v || "").length);
		if (op) {
			const empty = op.startsWith(":") ? !v : v == null;
			const o = op.replace(":", "");
			if (o === "-" && empty) return arg;
			if (o === "=" && empty) {
				setVar(x.s, k, arg);
				return arg;
			}
			if (o === "+") return empty ? "" : arg;
			if (o === "?" && empty) throw new ShErr((x.s.sh === "zsh" ? "zsh: " : x.s.sh + ": ") + k + ": " + (arg || "parameter not set"));
		}
		if (trim && v != null) {
			trim.length === 2 && trim[0] === "#" || trim.length === 1 && trim === "#" || trim.length;
			v = trim[0] === "#" ? stripPre(v, pat, trim.length === 2) : stripSuf(v, pat, trim.length === 2);
		}
		if (v == null && x.s.opts.u && !/^[@*#?$!0]$/.test(k)) throw new ShErr((x.script && x.s.sh !== "zsh" ? "bash: " : x.s.sh === "zsh" ? "zsh: " : x.s.sh + ": ") + (/^\d$/.test(k) ? "$" + k : k) + ": " + (x.s.sh === "zsh" && !x.script ? "parameter not set" : "unbound variable"));
		return v == null ? "" : String(v);
	});
}
var ShErr = class {
	constructor(msg, code = 1) {
		this.msg = msg;
		this.code = code;
	}
};
function stripPre(v, pat, long) {
	const rx = globToRe(pat, true);
	for (let n = long ? v.length : 0; long ? n >= 0 : n <= v.length; n += long ? -1 : 1) if (rx.test(v.slice(0, n))) return v.slice(n);
	return v;
}
function stripSuf(v, pat, long) {
	const rx = globToRe(pat, true);
	for (let n = long ? 0 : v.length; long ? n <= v.length : n >= 0; n += long ? 1 : -1) if (rx.test(v.slice(n))) return v.slice(0, n);
	return v;
}
function globToRe(g, anySlash = false) {
	let r = "";
	for (let i = 0; i < g.length; i++) {
		const c = g[i];
		if (c === "*") r += anySlash ? ".*" : "[^/]*";
		else if (c === "?") r += anySlash ? "." : "[^/]";
		else if (c === "[") {
			const e = g.indexOf("]", i + 1);
			if (e > i) {
				r += "[" + g.slice(i + 1, e).replace(/^!/, "^").replace(/\\/g, "\\\\") + "]";
				i = e;
			} else r += "\\[";
		} else r += c.replace(/[.+^${}()|\\]/g, "\\$&");
	}
	return new RegExp("^" + r + "$");
}
function getVar(x, k) {
	const s = x.s;
	if (k === "?") return String(x.w.code || 0);
	if (k === "$") return String(s.pid);
	if (k === "!") return String(s.lastBg || "");
	if (k === "#") return String((x.argv0 || []).length);
	if (k === "@" || k === "*") return (x.argv0 || []).join(" ");
	if (/^\d+$/.test(k)) return k === "0" ? x.script || (s.sh === "zsh" ? "zsh" : s.sh === "bash" ? "bash" : "sh") : (x.argv0 || [])[+k - 1];
	if (k === "PWD") return s.cwd;
	if (k === "OLDPWD") return s.old;
	if (k === "RANDOM") return String(Math.floor(Math.random() * 32768));
	if (k === "UID") return String(uinfo(x.h, s.u).uid);
	if (k === "HOSTNAME") return x.h.name;
	if (k === "SECONDS") return "1847";
	if (k === "PPID") return String((x.h.procs.find((q) => q.pid === s.pid) || {}).ppid || 1);
	return s.vars[k];
}
function setVar(s, k, v, exp) {
	s.vars[k] = v;
	if (exp && !s.exp.includes(k)) s.exp.push(k);
}
function globExpand(x, pattern) {
	const abs = pattern.startsWith("/");
	pattern.split("/").filter((p, i) => p || i === 0);
	abs || x.s.cwd;
	let results = [{
		p: abs ? "/" : x.s.cwd,
		shown: abs ? "/" : ""
	}];
	const parts = pattern.split("/");
	if (abs) parts.shift();
	for (let i = 0; i < parts.length; i++) {
		const seg = parts[i];
		if (seg === "") continue;
		const next = [];
		for (const r of results) {
			const n = getNode(x.w, x.h, r.p);
			if (!n || n.t !== "d") continue;
			if (seg === "**" && x.s.sh === "zsh") {
				const walk = (p, shown) => {
					next.push({
						p,
						shown,
						rec: 1
					});
					for (const c of children(x.w, x.h, p)) {
						if (c.startsWith(".")) continue;
						const cp = norm(c, p), cn = getNode(x.w, x.h, cp);
						if (cn && cn.t === "d" && !isDynPath(cp)) walk(cp, shown + c + "/");
					}
				};
				walk(r.p, r.shown);
				continue;
			}
			if (!/[*?[]/.test(seg)) {
				const cp = norm(seg, r.p);
				if (getNode(x.w, x.h, cp)) next.push({
					p: cp,
					shown: r.shown + seg + (i < parts.length - 1 ? "/" : "")
				});
				continue;
			}
			const rx = globToRe(seg);
			for (const c of children(x.w, x.h, r.p)) if (rx.test(c) && (!c.startsWith(".") || seg.startsWith("."))) next.push({
				p: norm(c, r.p),
				shown: r.shown + c + (i < parts.length - 1 ? "/" : "")
			});
		}
		results = next.map((r) => r.rec ? r : r).filter((r, k, a) => a.findIndex((z) => z.p === r.p) === k);
	}
	return results.map((r) => r.shown.replace(/\/$/, pattern.endsWith("/") ? "/" : "")).filter(Boolean).sort();
}
function expandWord(word, x) {
	const bi = word.p.findIndex((p) => p.q === 0 && !p.sub && !p.s.startsWith("$") && /\{[^{}\s]*(,|\.\.)[^{}\s]*\}/.test(p.s));
	if (bi >= 0 && x.s.sh !== "ash") {
		const s = word.p[bi].s, m = /\{([^{}\s]*(?:,|\.\.)[^{}\s]*)\}/.exec(s);
		let items;
		const r = /^(-?\d+|[a-zA-Z])\.\.(-?\d+|[a-zA-Z])$/.exec(m[1]);
		if (r) {
			const num = /\d/.test(r[1]), a = num ? +r[1] : r[1].charCodeAt(0), b = num ? +r[2] : r[2].charCodeAt(0);
			items = [];
			for (let k = a; a <= b ? k <= b : k >= b; k += a <= b ? 1 : -1) {
				items.push(num ? String(k) : String.fromCharCode(k));
				if (items.length > 1e3) break;
			}
		} else items = m[1].split(",");
		return items.flatMap((it) => expandWord({
			t: "w",
			p: word.p.map((p, k) => k === bi ? {
				s: s.slice(0, m.index) + it + s.slice(m.index + m[0].length),
				q: 0
			} : p)
		}, x));
	}
	let fields = [""], hasGlob = false, globPat = "", allQuoted = true, hadSplit = false;
	for (let pi = 0; pi < word.p.length; pi++) {
		const part = word.p[pi];
		let v;
		if (part.q === 1) v = part.s;
		else if (part.sub) v = cmdSubst(part.s, x);
		else {
			v = part.s;
			if (part.q === 0 && pi === 0 && /^~(?=\/|$)/.test(v)) v = x.s.vars.HOME + v.slice(1);
			else if (part.q === 0 && pi === 0 && /^~[a-z][\w-]*(?=\/|$)/.test(v)) {
				const u = /^~([a-z][\w-]*)/.exec(v)[1];
				const home = (x.h.home || {})[u];
				if (home) v = home + v.slice(u.length + 1);
			}
			v = expandVars(v, x, part.q === 2);
		}
		if (part.q === 0) {
			allQuoted = false;
			if (/[*?]|\[.+\]/.test(part.s) && !part.sub && !part.s.startsWith("$")) {
				hasGlob = true;
				globPat += v;
			} else globPat += v.replace(/[*?[]/g, "\\$&");
			if (x.s.sh !== "zsh" && (part.sub || /\$/.test(part.s)) && /\s/.test(v)) {
				const sp = v.split(/\s+/);
				fields[fields.length - 1] += sp[0];
				for (const t of sp.slice(1)) fields.push(t);
				hadSplit = true;
				continue;
			}
			if (part.sub && x.s.sh === "zsh" && /\n/.test(v)) {
				const sp = v.split(/\n/);
				fields[fields.length - 1] += sp[0];
				for (const t of sp.slice(1)) fields.push(t);
				hadSplit = true;
				continue;
			}
		} else if (part.q === 10) allQuoted = false;
		else globPat += v.replace(/[*?[\]]/g, "\\$&");
		fields[fields.length - 1] += v;
	}
	if (hasGlob && !hadSplit) {
		const pat = fields[0], found = globExpand(x, pat);
		if (found.length) return found;
		if (x.s.sh === "zsh") throw new ShErr("zsh: no matches found: " + pat);
		return [pat];
	}
	if (!allQuoted) fields = fields.filter((f, i) => f !== "" || fields.length === 1 && word.p.some((p) => p.q));
	if (!allQuoted && fields.length === 1 && fields[0] === "" && word.p.every((p) => p.q === 0)) return [];
	return fields;
}
function cmdSubst(src, x) {
	let out = "";
	const io = {
		in: { s: "" },
		put: (t, e) => {
			if (e) x.io.put(t, true);
			else out += t;
		}
	};
	try {
		execSeq(parse(lex(src)), Object.assign({}, x, {
			io,
			notty: true,
			depth: (x.depth || 0) + 1
		}));
	} catch (e) {
		if (e instanceof ShExit) {} else if (e instanceof ShErr) x.io.put(e.msg + "\n", true);
		else throw e;
	}
	return out.replace(/\n+$/, "");
}
function execSeq(items, x) {
	let code = x.w.code || 0;
	for (let k = 0; k < items.length; k++) {
		const { p, op } = items[k], prev = k ? items[k - 1].op : ";";
		if (k && prev === "&&" && code !== 0) {
			if (op === "||" || op === ";" || op === "&") continue;
			continue;
		}
		if (k && prev === "||" && code === 0) continue;
		code = op === "&" ? background(p, x) : execPipe(p, x);
		x.w.code = code;
		if (x.s.opts.e && code !== 0 && !x.cond && op !== "&&" && op !== "||" && !(k && (prev === "&&" || prev === "||"))) throw new ShExit(code);
	}
	return code;
}
function execPipe(p, x) {
	const top = !x.depth, stages = [];
	let code = 0, codes = [];
	if (p.cmds.length === 1) {
		code = execCmd(p.cmds[0], Object.assign({}, x, { stage: stages }));
		codes = [code];
	} else {
		let buf = x.io.in;
		const tmp = p.cmds.map((c) => c.k === "s" && c.w.length ? {
			pid: x.h.next++,
			ppid: x.s.pid,
			u: x.u || x.s.u,
			cmd: c.w.map(wordText).join(" "),
			rss: 2,
			cpu: 0,
			st: "R",
			start: "09:42",
			tty: "pts/0",
			tmp: 1
		} : null).filter(Boolean);
		x.h.procs.push(...tmp);
		p.cmds.forEach((c, i) => {
			const last = i === p.cmds.length - 1;
			let out = "";
			const io = {
				in: i ? { s: buf } : x.io.in,
				put: last ? x.io.put : (t, e) => {
					if (e) x.io.put(t, true);
					else out += t;
				}
			};
			const c0 = execCmd(c, Object.assign({}, x, {
				io,
				stage: stages,
				pipeIn: i > 0,
				notty: x.notty || !last
			}));
			codes.push(c0);
			buf = out;
		});
		x.h.procs = x.h.procs.filter((q) => !q.tmp);
		code = codes[codes.length - 1];
		if (x.s.opts.pipefail) {
			const bad = codes.filter((c) => c !== 0);
			if (bad.length) code = bad[bad.length - 1];
		}
	}
	if (p.neg) code = code ? 0 : 1;
	if (top && stages.length) x.w._pipe = stages;
	return code;
}
function background(p, x) {
	const s = x.s, h = x.h, line = p.cmds.map((c) => c.k === "s" ? c.w.map(wordText).join(" ") : c.k).join(" | ");
	const n = s.jobs.reduce((a, j) => Math.max(a, j.n), 0) + 1, pid = h.next++;
	const first = p.cmds[0], argv = first.k === "s" ? first.w.map(wordText) : [];
	let name = argv[0], longRun = false, port = null, cmdline = line, nohup = false;
	if (name === "nohup") {
		nohup = true;
		argv.shift();
		name = argv[0];
		cmdline = argv.join(" ");
	}
	if (name === "sleep" || name === "yes" || name === "top" || name === "watch" || name === "tail" && argv.includes("-f") || name === "ping" && !argv.includes("-c") || name === "tcpdump") longRun = true;
	if (/^python3?$/.test(name) && argv[1] === "-m" && argv[2] === "http.server") {
		longRun = true;
		port = +(argv[3] || 8e3);
		cmdline = "python3 -m http.server " + port;
	}
	if (name === "nc" && argv.includes("-l")) {
		longRun = true;
		const i = argv.indexOf("-p");
		port = +(i > 0 ? argv[i + 1] : argv[argv.length - 1]);
	}
	if (!h.bins.includes(name) && !B[name]) {
		x.io.put(`[${n}] ${pid}\n`);
		x.io.put(notFound(x, name) + "\n", true);
		x.io.put(`[${n}]  + exit 127   ${line}\n`);
		return 0;
	}
	s.lastBg = pid;
	x.io.put(`[${n}] ${pid}\n`);
	if (nohup) x.io.put("nohup: ignoring input and appending output to 'nohup.out'\n", true);
	if (longRun) {
		if (port && h.procs.some((q) => q.port === port)) {
			x.io.put(name === "nc" ? "nc: Address already in use\n" : `OSError: [Errno 98] Address already in use\n`, true);
			x.io.put(`[${n}]  + exit 1     ${line}\n`);
			return 0;
		}
		h.procs.push({
			pid,
			ppid: s.pid,
			u: s.u,
			cwd: s.cwd,
			cmd: cmdline,
			rss: port ? 18 : name === "yes" ? 2 : 1,
			cpu: name === "yes" ? 99.3 : 0,
			st: name === "yes" ? "R" : "S",
			start: "09:42",
			port,
			nohup,
			tty: "pts/0"
		});
		s.jobs.push({
			n,
			pid,
			cmd: line,
			st: "running"
		});
		x.w._viz = {
			kind: "proc",
			pid
		};
	} else {
		execPipe(p, Object.assign({}, x, { depth: (x.depth || 0) + 1 }));
		x.io.put(`[${n}]  + ${pid} done       ${line}\n`);
	}
	return 0;
}
function notFound(x, name) {
	return x.s.sh === "zsh" ? "zsh: command not found: " + name : x.s.sh === "bash" ? "bash: " + name + ": command not found" : "sh: " + name + ": not found";
}
function shErr(x, msg, path) {
	if (x.s.sh === "zsh") return "zsh: " + msg.toLowerCase() + ": " + path;
	return (x.s.sh === "bash" ? "bash: " : "sh: ") + path + ": " + msg;
}
function openRedirs(cmd, x) {
	let fd = {
		1: x.io.put === void 0 ? null : "P",
		2: "E"
	}, inp = x.io.in, files = {}, log = [];
	for (const r of cmd.r) {
		if (r.op === "dup") {
			fd[r.fd] = fd[r.to];
			log.push({
				fd: r.fd,
				to: "&" + r.to
			});
			continue;
		}
		if (r.op === "<<") {
			inp = { s: r.doc.quoted ? r.doc.body : expandVars(r.doc.body || "", x) };
			log.push({
				fd: 0,
				to: "heredoc"
			});
			continue;
		}
		const target = expandWord(r.w, x)[0] || "";
		if (r.op === "<<<") {
			inp = { s: target + "\n" };
			continue;
		}
		const p = norm(target, x.s.cwd);
		if (r.op === "<" && /^\/dev\/tcp\/[^/]+\/\d+$/.test(p)) {
			if (x.s.sh !== "bash") throw new ShErr(shErr(x, "No such file or directory", target));
			const [, , , th, tp] = p.split("/");
			const r2 = netConnect(x, th, +tp);
			x.w._viz = {
				kind: "net",
				conn: r2
			};
			if (r2.res !== "open") throw new ShErr("bash: connect: " + (r2.res === "refused" ? "Connection refused" : r2.res === "nxdomain" ? "Name or service not known" : "Connection timed out") + "\nbash: " + target + ": " + (r2.res === "refused" ? "Connection refused" : r2.res === "nxdomain" ? "Invalid argument" : "Connection timed out"));
			inp = { s: "" };
			continue;
		}
		if (r.op === "<") {
			const n = getNode(x.w, x.h, p);
			if (!n) throw new ShErr(shErr(x, "No such file or directory", target));
			if (n.t === "d") throw new ShErr(shErr(x, "Is a directory", target));
			if (!can(x.h, x.u, n, "r") || !reach(x.w, x.h, x.u, p)) throw new ShErr(shErr(x, "Permission denied", target));
			inp = { s: n.c || "" };
			log.push({
				fd: 0,
				to: p
			});
			continue;
		}
		const tcp = /^\/dev\/tcp\/([^/]+)\/(\d+)$/.exec(p);
		if (tcp) {
			if (x.s.sh !== "bash") throw new ShErr(shErr(x, "No such file or directory", target));
			const r2 = netConnect(x, tcp[1], +tcp[2]);
			x.w._viz = {
				kind: "net",
				conn: r2
			};
			if (r2.res !== "open") throw new ShErr("bash: connect: " + (r2.res === "refused" ? "Connection refused" : r2.res === "nxdomain" ? "Name or service not known" : "Connection timed out") + "\nbash: " + target + ": " + (r2.res === "refused" ? "Connection refused" : r2.res === "nxdomain" ? "Invalid argument" : "Connection timed out"));
			const key = r.op === "&>" ? "B" : "D" + r.fd;
			files[key] = { p: "/dev/null" };
			if (r.op === "&>") {
				fd[1] = key;
				fd[2] = key;
			} else fd[r.fd] = key;
			continue;
		}
		if (p !== "/dev/null" && p !== "/dev/stdout" && p !== "/dev/stderr") {
			let n = getNode(x.w, x.h, p);
			if (n && n.t === "d") throw new ShErr(shErr(x, "Is a directory", target));
			const dir = getNode(x.w, x.h, parentOf(p));
			if (!dir) throw new ShErr(shErr(x, "No such file or directory", target));
			if (n ? !can(x.h, x.u, n, "w") : !can(x.h, x.u, dir, "w")) throw new ShErr(shErr(x, "Permission denied", target));
			if (!reach(x.w, x.h, x.u, p)) throw new ShErr(shErr(x, "Permission denied", target));
			if (x.h.ro && !p.startsWith("/tmp")) throw new ShErr(shErr(x, "Read-only file system", target));
			if (!n) {
				const rp = norm(baseOf(p), real(x.h, parentOf(p)));
				x.h.fs[rp] = {
					t: "f",
					m: modeFromUmask(x.s, false),
					u: x.u,
					g: (uinfo(x.h, x.u).groups || [x.u])[0],
					c: "",
					d: 0
				};
				n = x.h.fs[rp];
				touched(x, rp, "new");
			}
			if (r.op === ">" || r.op === "&>") {
				n.c = "";
				delete n.sz;
				n.d = 0;
			} else n.d = 0;
		}
		const key = "F" + Object.keys(files).length;
		files[key] = {
			p,
			buf: ""
		};
		log.push({
			fd: r.op === "&>" ? "1+2" : r.fd,
			to: p,
			app: r.op === ">>"
		});
		if (r.op === "&>") {
			fd[1] = key;
			fd[2] = key;
		} else fd[r.fd] = key;
	}
	const route = (k, t) => {
		if (k === "P" || k === null) x.io.put(t);
		else if (k === "E") x.io.put(t, true);
		else if (files[k]) files[k].buf += t;
	};
	const io = {
		in: inp,
		put: (t, e) => route(e ? fd[2] : fd[1], t)
	};
	const flush = () => {
		for (const k of Object.keys(files)) {
			const { p, buf } = files[k];
			if (!buf && p !== "/dev/stdout") continue;
			if (p === "/dev/null") continue;
			if (p === "/dev/stdout") {
				x.io.put(buf);
				continue;
			}
			if (p === "/dev/stderr") {
				x.io.put(buf, true);
				continue;
			}
			const n = getNode(x.w, x.h, p);
			if (n) {
				n.c = (n.c || "") + buf;
				touched(x, real(x.h, p), "write");
			}
		}
	};
	return {
		io,
		flush,
		log,
		ttyOff: fd[1] !== "P" && fd[1] !== null
	};
}
function modeFromUmask(s, dir) {
	const um = parseInt(s.umask || "022", 8);
	return ((dir ? 511 : 438) & ~um).toString(8).padStart(3, "0");
}
function touched(x, p, how) {
	(x.w._touched = x.w._touched || []).push({
		p,
		how,
		h: x.h.name
	});
}
function execCmd(cmd, x) {
	let r;
	try {
		r = openRedirs(cmd, x);
	} catch (e) {
		if (e instanceof ShErr) {
			x.io.put(e.msg + "\n", true);
			return e.code || 1;
		}
		throw e;
	}
	const x2 = Object.assign({}, x, { io: r.io });
	if (r.ttyOff) x2.notty = true;
	if (r.log.length && x.stage) (x.w._redir = x.w._redir || []).push(...r.log);
	let code;
	try {
		code = run(cmd, x2);
	} catch (e) {
		if (e instanceof ShErr) {
			x.io.put(e.msg + "\n", true);
			code = e.code;
		} else {
			r.flush();
			throw e;
		}
	}
	r.flush();
	return code;
}
function run(cmd, x) {
	const s = x.s;
	if (cmd.k === "sub" || cmd.k === "grp") {
		const saved = cmd.k === "sub" ? JSON.stringify({
			cwd: s.cwd,
			vars: s.vars
		}) : null;
		const c = execSeq(cmd.body, Object.assign({}, x, { depth: (x.depth || 0) + 1 }));
		if (saved) {
			const o = JSON.parse(saved);
			s.cwd = o.cwd;
			s.vars = o.vars;
		}
		return c;
	}
	if (cmd.k === "fn") {
		(s.fns = s.fns || {})[cmd.name] = cmd.body;
		return 0;
	}
	if (cmd.k === "for") {
		let code = 0;
		const items = cmd.list.length ? cmd.list.flatMap((w) => expandWord(w, x)) : x.argv0 || [];
		for (const it of items) {
			setVar(s, cmd.v, it);
			code = execSeq(cmd.body, Object.assign({}, x, { depth: (x.depth || 0) + 1 }));
			if (x.w._break) {
				x.w._break = 0;
				break;
			}
		}
		return code;
	}
	if (cmd.k === "while") {
		let code = 0, guard = 0;
		while (guard++ < 500) {
			const c = execSeq(cmd.cond, Object.assign({}, x, {
				cond: 1,
				depth: (x.depth || 0) + 1
			}));
			if (cmd.until ? c === 0 : c !== 0) break;
			code = execSeq(cmd.body, Object.assign({}, x, { depth: (x.depth || 0) + 1 }));
			if (x.w._break) {
				x.w._break = 0;
				break;
			}
		}
		if (guard >= 500) x.io.put("(simulator stopped this loop after 500 rounds — a real shell would keep going; press Ctrl-C there)\n", true);
		return code;
	}
	if (cmd.k === "if") {
		for (const b of cmd.branches) if (execSeq(b.cond, Object.assign({}, x, {
			cond: 1,
			depth: (x.depth || 0) + 1
		})) === 0) return execSeq(b.body, Object.assign({}, x, { depth: (x.depth || 0) + 1 }));
		return cmd.els ? execSeq(cmd.els, Object.assign({}, x, { depth: (x.depth || 0) + 1 })) : 0;
	}
	let argv = [];
	for (const w of cmd.w) argv.push(...expandWord(w, x));
	const assigns = cmd.a.map((a) => [a.k, expandWord(a.w, x).join(" ")]);
	if (!argv.length) {
		for (const [k, v] of assigns) {
			setVar(s, k, v);
			if (s.opts.x) x.io.put("+ " + k + "=" + (/\s/.test(v) ? "'" + v + "'" : v) + "\n", true);
		}
		return 0;
	}
	const w0 = cmd.w[0];
	if (w0 && w0.p.length === 1 && w0.p[0].q === 0 && s.al[argv[0]] && !(x.noAlias || []).includes(argv[0])) {
		const exp = parse(lex(s.al[argv[0]] + " " + cmd.w.slice(1).map((w) => w.p.map((p) => p.q === 1 ? "'" + p.s.replace(/'/g, "'\\''") + "'" : p.q === 2 ? "\"" + p.s.replace(/(["\\])/g, "\\$1") + "\"" : p.s).join("")).join(" ")));
		x.w._aliased = (x.w._aliased || []).concat([[argv[0], s.al[argv[0]]]]);
		if (exp.length === 1 && exp[0].p.cmds.length === 1) {
			const c2 = exp[0].p.cmds[0];
			c2.r = c2.r.concat(cmd.r.filter(() => false));
			c2.a = cmd.a.concat(c2.a);
			return run(c2, Object.assign({}, x, { noAlias: (x.noAlias || []).concat(argv[0]) }));
		}
		return execSeq(exp, Object.assign({}, x, { noAlias: (x.noAlias || []).concat(argv[0]) }));
	}
	if (s.opts.x) x.io.put((x.script || s.sh !== "zsh" ? "+ " : "+zsh:1> ") + argv.map((a) => /\s/.test(a) ? "'" + a + "'" : a).join(" ") + "\n", true);
	return invoke(argv, x, assigns);
}
function invoke(argv, x, assigns = []) {
	const s = x.s, h = x.h, name = argv[0];
	(x.w._names = x.w._names || []).push(name);
	const stageRec = x.stage ? {
		name,
		argv: argv.slice(),
		inN: x.pipeIn ? lines(x.io.in.s).length : null,
		outN: 0,
		errN: 0,
		code: 0
	} : null;
	let outN = "", errN = "";
	let subS = s;
	if (assigns.length) {
		const newVars = Object.assign({}, s.vars);
		const newExp = s.exp.slice();
		for (const [k, v] of assigns) {
			newVars[k] = v;
			if (!newExp.includes(k)) newExp.push(k);
		}
		subS = Object.assign({}, s, {
			vars: newVars,
			exp: newExp
		});
	}
	const xc = Object.assign({}, x, {
		s: subS,
		argv: argv.slice(1),
		name,
		in: x.io.in,
		u: x.u || s.u,
		env: assigns.length ? Object.assign({}, Object.fromEntries(assigns)) : x.env || {},
		o: (t) => {
			outN += t;
			x.io.put(t);
		},
		e: (t) => {
			errN += t;
			x.io.put(t, true);
		}
	});
	if (x.stage && x.pipeIn) xc.in = x.io.in;
	let code;
	try {
		if (s.fns && s.fns[name]) code = run(s.fns[name], Object.assign({}, xc, {
			argv0: argv.slice(1),
			depth: (x.depth || 0) + 1
		}));
		else if (B[name]) code = B[name](xc);
		else if (name.includes("/")) code = execPath(xc, name, argv.slice(1));
		else if (h.bins.includes(name) || name === "python" && h.bins.includes("python3")) code = C[name] ? C[name](xc) : (xc.e(`${name}: (installed on this machine, but this simulator does not model it — try 'help')\n`), 1);
		else {
			const dir = (s.vars.PATH || "").split(":").find((d) => d && !/^\/(usr\/)?(local\/)?s?bin$/.test(d) && (getNode(x.w, h, norm(name, d)) || {}).t === "f");
			if (dir) code = execPath(xc, norm(name, dir), argv.slice(1));
			else {
				xc.e(notFound(x, name) + "\n");
				code = 127;
				x.w._missing = name;
			}
		}
	} catch (e) {
		if (e instanceof ShErr) {
			xc.e(e.msg + "\n");
			code = e.code;
		} else throw e;
	}
	if (subS !== s) {
		s.cwd = subS.cwd;
		s.old = subS.old;
		const assignKeys = assigns.map((a) => a[0]);
		for (const [k, v] of Object.entries(subS.vars)) if (!assignKeys.includes(k)) {
			s.vars[k] = v;
			if (subS.exp.includes(k) && !s.exp.includes(k)) s.exp.push(k);
		}
		for (const k of Object.keys(s.vars)) if (!assignKeys.includes(k) && !(k in subS.vars)) {
			delete s.vars[k];
			s.exp = s.exp.filter((e) => e !== k);
		}
		s.al = subS.al;
		s.opts = subS.opts;
	}
	if (stageRec) {
		stageRec.outN = lines(outN).length;
		stageRec.errN = lines(errN).length;
		stageRec.code = code == null ? 0 : code;
		stageRec.outS = outN.slice(0, 400);
		stageRec.errS = errN.slice(0, 200);
		x.stage.push(stageRec);
	}
	return code == null ? 0 : code;
}
var lines = (t) => (t || "").split("\n").filter((l, i, a) => !(i === a.length - 1 && l === ""));
function execPath(x, p, args) {
	const ap = norm(p, x.s.cwd), n = getNode(x.w, x.h, ap);
	const bin = baseOf(ap);
	if (!n) {
		x.e(shErr(x, "No such file or directory", p) + "\n");
		return 127;
	}
	if (n.t === "d") {
		if (x.s.sh === "zsh" && x.s.opts.autocd !== false) return B.cd(Object.assign({}, x, { argv: [p] }));
		x.e(shErr(x, "Is a directory", p) + "\n");
		return 126;
	}
	if (!can(x.h, x.u, n, "x") || !reach(x.w, x.h, x.u, ap)) {
		x.e(shErr(x, "Permission denied", p) + "\n");
		return 126;
	}
	if (/^\/(usr\/)?s?bin\//.test(ap) && C[bin] && !n.c?.startsWith("#!")) return C[bin](Object.assign({}, x, {
		name: bin,
		argv: args
	}));
	if (!can(x.h, x.u, n, "r")) {
		x.e(shErr(x, "Permission denied", p) + "\n");
		return 126;
	}
	return runScript(x, n.c || "", p, args);
}
function runScript(x, text, name, args, opts = {}) {
	const s = x.s, saved = opts.source ? null : JSON.stringify({
		vars: s.vars,
		exp: s.exp,
		opts: s.opts,
		cwd: s.cwd,
		fns: s.fns || {}
	});
	if (!opts.source) s.opts = Object.assign({}, opts.flags || {});
	const shebang = /^#!\s*(\S+)(?:\s+(\S+))?/.exec(text);
	if (shebang && !opts.source) {
		const interp = baseOf(shebang[2] && /env$/.test(shebang[1]) ? shebang[2] : shebang[1]);
		if (!x.h.bins.includes(interp) && interp !== "sh") {
			x.e((x.s.sh === "zsh" ? "zsh: " : x.s.sh + ": ") + name + ": " + shebang[1] + ": bad interpreter: No such file or directory\n");
			if (saved) Object.assign(s, JSON.parse(saved));
			return 126;
		}
		if (/python/.test(interp)) {
			x.e(`(simulator: ${name} is a Python script; only shell scripts run here)\n`);
			if (saved) Object.assign(s, JSON.parse(saved));
			return 0;
		}
	}
	let code = 0;
	try {
		code = execSeq(parse(lex(text)), Object.assign({}, x, {
			argv0: args,
			script: name,
			depth: (x.depth || 0) + 1
		}));
	} catch (e) {
		if (e instanceof ShExit) code = e.code;
		else if (e instanceof Error) {
			x.e(`${name}: line 1: syntax error: ${e.message}\n`);
			code = 2;
		} else throw e;
	}
	if (saved) {
		const o = JSON.parse(saved);
		s.vars = o.vars;
		s.exp = o.exp;
		s.opts = o.opts;
		s.cwd = o.cwd;
		s.fns = o.fns;
	}
	return code;
}
function runText(w, text, o = {}) {
	const x = ctx(w, { put: () => {} });
	try {
		execSeq(parse(lex(text)), x);
	} catch (e) {}
}
function ctx(w, put) {
	const s = curSess(w);
	return {
		w,
		s,
		h: curHost(w),
		u: s.u,
		io: {
			in: { s: "" },
			put: put.put || put
		}
	};
}
function resolveName(x, name) {
	const h = x.h, via = [];
	if (/^\d+\.\d+\.\d+\.\d+$/.test(name)) return {
		ip: name,
		via,
		fqdn: name
	};
	if (name === "localhost" || name === h.name) return {
		ip: name === "localhost" ? "127.0.0.1" : h.net.ifs.find((i) => i.n === "eth0").ip.split("/")[0],
		via: [{
			q: name,
			ans: "/etc/hosts"
		}],
		fqdn: name
	};
	const hostsF = getNode(x.w, h, "/etc/hosts");
	for (const line of (hostsF ? hostsF.c : "").split("\n")) {
		const p = line.trim().split(/\s+/);
		if (p[0] && !p[0].startsWith("#") && p.slice(1).includes(name)) return {
			ip: p[0],
			via: [{
				q: name,
				ans: p[0] + " (/etc/hosts)"
			}],
			fqdn: name
		};
	}
	const n = name.replace(/\.$/, ""), dots = (n.match(/\./g) || []).length, cands = [];
	if (h.kind === "pod" && dots < h.net.ndots && !name.endsWith(".")) for (const sfx of h.net.search) cands.push(n + "." + sfx);
	cands.push(n);
	if (h.kind === "vm" && dots === 0) cands.unshift(n + ".ec2.internal");
	for (const q of cands) {
		const ip = (h.kind === "pod" ? WORLD.DNS_CLUSTER[q] : null) || WORLD.DNS_PUBLIC[q];
		via.push({
			q,
			ans: ip || "NXDOMAIN"
		});
		if (ip) return {
			ip,
			via,
			fqdn: q
		};
	}
	return {
		err: "nxdomain",
		via
	};
}
function netConnect(x, host, port) {
	const r = resolveName(x, host), out = {
		host,
		port,
		via: r.via || []
	};
	if (r.err) return Object.assign(out, { res: "nxdomain" });
	out.ip = r.ip;
	out.fqdn = r.fqdn;
	const myIps = x.h.net.ifs.map((i) => i.ip.split("/")[0]);
	if (r.ip === "127.0.0.1" || myIps.includes(r.ip)) {
		const q = x.h.procs.find((p) => p.port === port);
		return Object.assign(out, q ? {
			res: "open",
			local: q,
			kind: /http|nginx|python|node|payments/.test(q.cmd) ? "http" : "tcp"
		} : { res: "refused" });
	}
	const rem = WORLD.REMOTES[r.ip + ":" + port];
	if (!rem) {
		if (/^10\.(96|244)\./.test(r.ip) && x.h.kind === "vm") return Object.assign(out, { res: "timeout" });
		return Object.assign(out, { res: Object.keys(WORLD.REMOTES).some((k) => k.startsWith(r.ip + ":")) ? "refused" : "timeout" });
	}
	if (rem.kind === "timeout") return Object.assign(out, { res: "timeout" });
	if (x.h.kind === "vm" && /^10\.(96|244)\./.test(r.ip)) return Object.assign(out, { res: "timeout" });
	return Object.assign(out, {
		res: "open",
		rem,
		kind: rem.kind
	});
}
function start(w) {
	if (!w.at.length) newSession(w, "web-01", "deploy", "zsh");
	return w.hosts["web-01"].banner;
}
function expandHistory(w, s0, src, put) {
	if (s0.sh === "ash" || !src.includes("!")) return src;
	const shPrefix = s0.sh === "zsh" ? "zsh" : s0.sh === "bash" ? "bash" : "sh";
	const hist = w.hist || [];
	const prev = hist[hist.length - 1] || "";
	const lastArg = (prev.match(/(\S+)\s*$/) || ["", ""])[1];
	let res = "", inSingle = false, expanded = false, err = null;
	for (let i = 0; i < src.length; i++) {
		const c = src[i];
		if (c === "'" && (i === 0 || src[i - 1] !== "\\")) {
			inSingle = !inSingle;
			res += c;
			continue;
		}
		if (!inSingle && c === "!" && (i === 0 || src[i - 1] !== "\\")) {
			const rest = src.slice(i + 1);
			if (rest.startsWith("!")) {
				if (!prev) {
					err = `${shPrefix}: event not found: !`;
					break;
				}
				res += prev;
				i += 1;
				expanded = true;
				continue;
			}
			if (rest.startsWith("$")) {
				if (!lastArg) {
					err = `${shPrefix}: event not found: $`;
					break;
				}
				res += lastArg;
				i += 1;
				expanded = true;
				continue;
			}
			if (rest.startsWith("*")) {
				if (!prev) {
					err = `${shPrefix}: event not found: *`;
					break;
				}
				const parts = prev.trim().split(/\s+/);
				res += parts.slice(1).join(" ");
				i += 1;
				expanded = true;
				continue;
			}
			const numMatch = /^-?\d+/.exec(rest);
			if (numMatch) {
				const numStr = numMatch[0], n = parseInt(numStr, 10);
				let cmd = n > 0 ? hist[n - 1] : n < 0 ? hist[hist.length + n] : null;
				if (cmd == null) {
					err = `${shPrefix}: event not found: ${numStr}`;
					break;
				}
				res += cmd;
				i += numStr.length;
				expanded = true;
				continue;
			}
			const strMatch = /^[A-Za-z_][\w-]*/.exec(rest);
			if (strMatch) {
				const prefix = strMatch[0];
				let found = null;
				for (let j = hist.length - 1; j >= 0; j--) if (hist[j].startsWith(prefix)) {
					found = hist[j];
					break;
				}
				if (found == null) {
					err = `${shPrefix}: event not found: ${prefix}`;
					break;
				}
				res += found;
				i += prefix.length;
				expanded = true;
				continue;
			}
		}
		res += c;
	}
	if (err) {
		put(err + "\n", true);
		return null;
	}
	if (expanded && res !== src) {
		if (s0.sh === "zsh" || s0.sh === "bash") put(res + "\n");
		return res;
	}
	return src;
}
function runLine(w, src) {
	w._pipe = null;
	w._redir = null;
	w._viz = null;
	w._names = [];
	w._touched = [];
	w._missing = null;
	w._aliased = null;
	w._edit = null;
	w._clear = false;
	const s0 = curSess(w), before = {
		h: s0.h,
		u: s0.u,
		cwd: s0.cwd,
		depth: w.at.length
	};
	const chunks = [];
	const put = (t, e) => {
		if (!t) return;
		const last = chunks[chunks.length - 1];
		if (last && last.e === !!e) last.s += t;
		else chunks.push({
			s: t,
			e: !!e
		});
	};
	let code = 0;
	const expSrc = expandHistory(w, s0, src, put);
	if (expSrc === null) {
		w.code = 1;
		return {
			chunks,
			code: 1,
			clear: false,
			edit: null,
			resetWorld: null,
			prompt: prompt(w)
		};
	}
	src = expSrc;
	if (src.trim()) w.hist = (w.hist || []).concat(src).slice(-500);
	try {
		code = execSeq(parse(lex(src)), ctx(w, put));
	} catch (e) {
		if (e instanceof ShExit) code = e.code;
		else if (e instanceof ShErr) {
			put(e.msg + "\n", true);
			code = e.code;
		} else if (e && e.message) {
			put((s0.sh === "zsh" ? "zsh: " : s0.sh === "bash" ? "bash: " : "sh: ") + e.message.replace(/^parse error/, s0.sh === "zsh" ? "parse error" : "syntax error") + "\n", true);
			code = s0.sh === "zsh" ? 1 : 2;
		} else throw e;
	}
	w.code = code;
	const s1 = curSess(w);
	const ev = {
		h: before.h,
		u: before.u,
		line: src,
		names: (w._names || []).slice(0, 20),
		code,
		cwd: before.cwd,
		hostAfter: s1.h,
		out: chunks.filter((c) => !c.e).map((c) => c.s).join("").slice(0, 2e3),
		err: chunks.filter((c) => c.e).map((c) => c.s).join("").slice(0, 500)
	};
	w.ev = (w.ev || []).concat(ev).slice(-400);
	w.last = {
		line: src,
		code,
		h: before.h,
		h1: s1.h,
		u: s1.u,
		cwd: s1.cwd,
		pipe: w._pipe,
		redir: w._redir,
		viz: w._viz,
		touched: w._touched,
		missing: w._missing,
		aliased: w._aliased,
		names: w._names,
		hopped: before.h !== s1.h || before.depth !== w.at.length,
		t: (w.last ? w.last.t : 0) + 1
	};
	const res = {
		chunks,
		code,
		clear: w._clear,
		edit: w._edit,
		resetWorld: w._resetWorld,
		prompt: prompt(w)
	};
	for (const k of [
		"_resetWorld",
		"_pipe",
		"_redir",
		"_viz",
		"_names",
		"_touched",
		"_missing",
		"_aliased",
		"_edit",
		"_clear",
		"_break"
	]) delete w[k];
	return res;
}
function complete(w, line) {
	const s = curSess(w), h = curHost(w), word = /(\S*)$/.exec(line)[1], first = !/\S\s/.test(line.replace(/\S*$/, "") + " ") ? true : line.trim().split(/\s+/).length <= 1 && !/\s$/.test(line);
	let cands;
	if (first && !word.includes("/")) cands = [.../* @__PURE__ */ new Set([
		...h.bins,
		...Object.keys(B),
		...Object.keys(s.al)
	])].filter((c) => c.startsWith(word)).sort();
	else {
		const exp = word.replace(/^~(?=\/|$)/, s.vars.HOME), dir = exp.includes("/") ? exp.slice(0, exp.lastIndexOf("/") + 1) : "", pre = exp.slice(dir.length);
		const ap = norm(dir || ".", s.cwd), n = getNode(w, h, ap);
		if (!n || n.t !== "d") return {
			word,
			cands: []
		};
		cands = children(w, h, ap).filter((c) => c.startsWith(pre) && (pre.startsWith(".") || !c.startsWith("."))).map((c) => {
			const cn = getNode(w, h, norm(c, ap));
			return word.slice(0, word.length - pre.length) + c + (cn && cn.t === "d" ? "/" : "");
		});
	}
	return {
		word,
		cands
	};
}
function load(json) {
	try {
		const w = JSON.parse(json);
		if (w && w.v === WORLD.W_VERSION && w.at && w.at.length) return w;
	} catch (e) {}
	return null;
}
function saveFile(w, path, text) {
	const s = curSess(w), h = curHost(w);
	s.u;
	const n = getNode(w, h, path), dir = getNode(w, h, parentOf(path));
	if (n && n.t === "d") return `"${path}" is a directory`;
	if (!dir) return `"${path}" E212: Can't open file for writing`;
	if (n ? !can(h, s.u, n, "w") : !can(h, s.u, dir, "w")) return `"${path}" E212: Can't open file for writing`;
	if (!n) {
		const rp = norm(baseOf(path), real(h, parentOf(path)));
		h.fs[rp] = {
			t: "f",
			m: modeFromUmask(s, false),
			u: s.u,
			g: (uinfo(h, s.u).groups || [s.u])[0],
			c: text,
			d: 0
		};
	} else {
		n.c = text;
		delete n.sz;
		n.d = 0;
	}
	w.ev = (w.ev || []).concat({
		h: h.name,
		u: s.u,
		line: ":w " + path,
		names: ["vi"],
		code: 0,
		cwd: s.cwd,
		hostAfter: s.h,
		out: "",
		err: "",
		saved: path
	}).slice(-400);
	w.last = Object.assign({}, w.last, {
		viz: {
			kind: "fs",
			path: parentOf(path),
			file: path
		},
		touched: [{
			p: real(h, path),
			how: "write",
			h: h.name
		}],
		pipe: null,
		redir: null,
		t: (w.last ? w.last.t : 0) + 1
	});
	return null;
}
var SH = {
	saveFile,
	newWorld: WORLD.newWorld,
	start,
	runLine,
	prompt,
	needMore,
	complete,
	load,
	curSess,
	curHost,
	getNode,
	children,
	norm,
	real,
	can,
	human,
	sizeOf,
	resolveName,
	netConnect,
	uinfo,
	newSession,
	endSession,
	parentOf,
	baseOf,
	lex,
	parse,
	lines
};
function parseOpts(argv, withVal = "", longVal = []) {
	const o = {
		f: {},
		v: {},
		a: [],
		L: {}
	};
	for (let i = 0; i < argv.length; i++) {
		const a = argv[i];
		if (a === "--") {
			o.a.push(...argv.slice(i + 1));
			break;
		}
		if (a.startsWith("--") && a.length > 2) {
			const [k, ...v] = a.slice(2).split("=");
			const val = v.length ? v.join("=") : longVal.includes(k) ? argv[++i] : true;
			if (o.L[k] !== void 0) {
				if (!Array.isArray(o.L[k])) o.L[k] = [o.L[k]];
				o.L[k].push(val);
			} else o.L[k] = val;
			continue;
		}
		if (a.startsWith("-") && a.length > 1 && !/^-\d/.test(a) || /^-\d/.test(a) && withVal.includes("#")) {
			if (/^-\d+$/.test(a) && withVal.includes("#")) {
				o.v["#"] = a.slice(1);
				continue;
			}
			for (let j = 1; j < a.length; j++) {
				const c = a[j];
				if (withVal.includes(c)) {
					const val = a.slice(j + 1) || argv[++i];
					if (o.v[c] !== void 0) {
						if (!Array.isArray(o.v[c])) o.v[c] = [o.v[c]];
						o.v[c].push(val);
					} else o.v[c] = val;
					break;
				}
				o.f[c] = true;
			}
			continue;
		}
		o.a.push(a);
	}
	return o;
}
var shName = (x) => x.s.sh === "zsh" ? "zsh" : x.s.sh === "bash" ? "bash" : "sh";
var ZOPTS = [
	"autocd",
	"hist_ignore_dups",
	"nomatch",
	"extended_glob",
	"correct",
	"share_history",
	"interactive_comments"
];
B.cd = (x) => {
	const s = x.s;
	let t = x.argv[0];
	if (t === void 0 || t === "~") t = s.vars.HOME;
	else if (t === "-") {
		if (!s.old) {
			x.e(x.s.sh === "zsh" ? "cd: no old directory\n" : shName(x) + ": cd: OLDPWD not set\n");
			return 1;
		}
		t = s.old;
		x.o(tildify(s.old, s.vars.HOME) === s.old || x.s.sh !== "zsh" ? s.old + "\n" : tildify(s.old, s.vars.HOME) + "\n");
	}
	const p = norm(t, s.cwd), n = getNode(x.w, x.h, p);
	const fail = (why) => {
		x.e(x.s.sh === "zsh" ? `cd: ${why.toLowerCase()}: ${t}\n` : x.s.sh === "bash" ? `bash: cd: ${t}: ${why}\n` : `sh: cd: can't cd to ${t}: ${why}\n`);
		return 1;
	};
	if (!n) return fail("No such file or directory");
	if (n.t !== "d") return fail("Not a directory");
	if (!can(x.h, x.u, n, "x") || !reach(x.w, x.h, x.u, p)) return fail("Permission denied");
	s.old = s.cwd;
	s.cwd = p;
	s.vars.PWD = p;
	s.vars.OLDPWD = s.old;
	x.w._viz = {
		kind: "fs",
		path: p
	};
	return 0;
};
B.pwd = (x) => {
	x.o((x.argv.includes("-P") ? real(x.h, x.s.cwd) : x.s.cwd) + "\n");
	x.w._viz = {
		kind: "fs",
		path: x.s.cwd
	};
	return 0;
};
function unescape(t) {
	return t.replace(/\\(n|t|\\|e|a|r|0\d*|c)/g, (m, c) => c === "n" ? "\n" : c === "t" ? "	" : c === "\\" ? "\\" : c === "e" ? "" : c === "r" ? "" : c === "a" ? "" : c === "c" ? "\0" : String.fromCharCode(parseInt(c, 8) || 0));
}
B.echo = (x) => {
	let a = x.argv.slice(), nl = true, esc = x.s.sh === "zsh" || x.s.sh === "ash";
	while (a.length && /^-[neE]+$/.test(a[0])) {
		const f = a.shift();
		if (f.includes("n")) nl = false;
		if (f.includes("e")) esc = true;
		if (f.includes("E")) esc = false;
	}
	let t = a.join(" ");
	if (esc) {
		t = unescape(t);
		const c = t.indexOf("\0");
		if (c >= 0) {
			t = t.slice(0, c);
			nl = false;
		}
	}
	x.o(t + (nl ? "\n" : ""));
	return 0;
};
B.print = (x) => {
	if (x.s.sh !== "zsh") {
		x.e(notFound(x, "print") + "\n");
		return 127;
	}
	const o = parseOpts(x.argv);
	x.o(o.f.l ? o.a.map((a) => a + "\n").join("") : (o.f.r ? o.a.join(" ") : unescape(o.a.join(" "))) + (o.f.n ? "" : "\n"));
	return 0;
};
function fmtPrintf(fmt, args) {
	let out = "", i = 0, guard = 0;
	do
		out += unescape(fmt).replace(/%([-+ 0#]*)(\d*)(?:\.(\d+))?([sdifxXoc%b])/g, (m, fl, wd, pr, cv) => {
			if (cv === "%") return "%";
			let a = args[i++];
			if (a === void 0) a = cv === "s" || cv === "b" ? "" : "0";
			let v = cv === "d" || cv === "i" ? String(Math.trunc(Number(a) || 0)) : cv === "f" ? (Number(a) || 0).toFixed(pr === void 0 ? 6 : +pr) : cv === "x" ? (Number(a) >>> 0).toString(16) : cv === "X" ? (Number(a) >>> 0).toString(16).toUpperCase() : cv === "o" ? (Number(a) >>> 0).toString(8) : cv === "c" ? String(a)[0] || "" : cv === "b" ? unescape(String(a)) : pr !== void 0 ? String(a).slice(0, +pr) : String(a);
			if (fl.includes("+") && /[dif]/.test(cv) && Number(a) >= 0) v = "+" + v;
			if (wd) v = fl.includes("-") ? v.padEnd(+wd) : v.padStart(+wd, fl.includes("0") && /[dif]/.test(cv) ? "0" : " ");
			return v;
		});
	while (i < args.length && /%[^%]/.test(fmt) && ++guard < 200);
	return out;
}
B.printf = (x) => {
	if (!x.argv.length) {
		x.e(shName(x) === "zsh" ? "printf: not enough arguments\n" : "printf: usage: printf [-v var] format [arguments]\n");
		return 1;
	}
	x.o(fmtPrintf(x.argv[0], x.argv.slice(1)));
	return 0;
};
B.export = (x) => {
	if (!x.argv.length || x.argv[0] === "-p") {
		for (const k of x.s.exp.slice().sort()) x.o((x.s.sh === "zsh" ? "export " : "declare -x ") + k + "=" + JSON.stringify(x.s.vars[k] ?? "") + "\n");
		return 0;
	}
	for (const a of x.argv) {
		const m = /^([A-Za-z_]\w*)(?:=(.*))?$/s.exec(a);
		if (!m) {
			x.e(`${shName(x)}: export: \`${a}': not a valid identifier\n`);
			return 1;
		}
		setVar(x.s, m[1], m[2] !== void 0 ? m[2] : x.s.vars[m[1]] ?? "", true);
	}
	x.w._viz = {
		kind: "env",
		keys: x.argv.map((a) => a.split("=")[0])
	};
	return 0;
};
B.unset = (x) => {
	for (const k of x.argv.filter((a) => !a.startsWith("-"))) {
		delete x.s.vars[k];
		x.s.exp = x.s.exp.filter((e) => e !== k);
		if (x.s.fns) delete x.s.fns[k];
	}
	return 0;
};
B.local = B.typeset = B.declare = (x) => {
	for (const a of x.argv.filter((a) => !a.startsWith("-"))) {
		const m = /^([A-Za-z_]\w*)(?:=(.*))?$/s.exec(a);
		if (m) setVar(x.s, m[1], m[2] ?? "", x.argv.includes("-x"));
	}
	return 0;
};
B.readonly = B.local;
B.alias = (x) => {
	const s = x.s, args = x.argv.filter((a) => a !== "-g");
	if (!args.length) {
		for (const k of Object.keys(s.al).sort()) x.o(x.s.sh === "zsh" ? `${k}=${/[\s'"]/.test(s.al[k]) ? "'" + s.al[k] + "'" : s.al[k]}\n` : `alias ${k}='${s.al[k]}'\n`);
		return 0;
	}
	let code = 0;
	for (const a of args) {
		const i = a.indexOf("=");
		if (i < 0) {
			if (s.al[a] != null) x.o(x.s.sh === "zsh" ? `${a}='${s.al[a]}'\n` : `alias ${a}='${s.al[a]}'\n`);
			else {
				if (x.s.sh !== "zsh") x.e(`${shName(x)}: alias: ${a}: not found\n`);
				code = 1;
			}
		} else s.al[a.slice(0, i)] = a.slice(i + 1);
	}
	x.w._viz = {
		kind: "env",
		aliases: 1
	};
	return code;
};
B.unalias = (x) => {
	for (const a of x.argv) if (a === "-a") x.s.al = {};
	else if (x.s.al[a] != null) delete x.s.al[a];
	else {
		x.e(x.s.sh === "zsh" ? `unalias: no such hash table element: ${a}\n` : `${shName(x)}: unalias: ${a}: not found\n`);
		return 1;
	}
	return 0;
};
B.source = B["."] = (x) => {
	const f = x.argv[0];
	if (!f) {
		x.e(`${shName(x)}: ${x.name}: filename argument required\n`);
		return 2;
	}
	const p = norm(f.replace(/^~(?=\/|$)/, x.s.vars.HOME), x.s.cwd), n = getNode(x.w, x.h, p);
	if (!n) {
		x.e(x.s.sh === "zsh" ? `${x.name}: no such file or directory: ${f}\n` : `${shName(x)}: ${f}: No such file or directory\n`);
		return 1;
	}
	if (!can(x.h, x.u, n, "r")) {
		x.e(x.s.sh === "zsh" ? `${x.name}: permission denied: ${f}\n` : `${shName(x)}: ${f}: Permission denied\n`);
		return 1;
	}
	x.w._viz = {
		kind: "env",
		sourced: p
	};
	return runScript(x, n.c || "", f, x.argv.slice(1), { source: true });
};
B.history = (x) => {
	const h = x.w.hist || [], o = parseOpts(x.argv);
	if (o.f.c) {
		x.w.hist = [];
		return 0;
	}
	const n = o.a[0] ? +o.a[0] : x.s.sh === "zsh" ? 16 : h.length;
	const start = Math.max(0, h.length - n - 1);
	h.slice(start, h.length - 1).forEach((l, i) => x.o(String(start + i + 1).padStart(5) + "  " + l + "\n"));
	return 0;
};
B.fc = (x) => {
	if (x.argv.includes("-l")) return B.history(Object.assign({}, x, { argv: [] }));
	x.e("fc: editing history is not simulated; use history\n");
	return 1;
};
function whatIs(x, name) {
	const s = x.s;
	if (s.al[name] != null) return {
		k: "alias",
		v: s.al[name]
	};
	if (!B[name] && !x.h.bins.includes(name)) {
		const dir = (s.vars.PATH || "").split(":").find((d) => d && (getNode(x.w, x.h, norm(name, d)) || {}).t === "f");
		if (dir) return {
			k: "file",
			v: norm(name, dir)
		};
	}
	if (s.fns && s.fns[name]) return { k: "function" };
	if (B[name] && !(name === "print" && s.sh !== "zsh") && !(["setopt", "unsetopt"].includes(name) && s.sh !== "zsh")) return { k: "builtin" };
	if (x.h.bins.includes(name)) return {
		k: "file",
		v: ([
			"ip",
			"ss",
			"sysctl",
			"lsof"
		].includes(name) && x.h.kind === "vm" ? "/usr/sbin/" : x.h.flavor === "busybox" ? [
			"ps",
			"ip",
			"ifconfig",
			"mount",
			"ping",
			"netstat",
			"ls",
			"cat",
			"grep",
			"sed",
			"sh",
			"ash"
		].includes(name) ? "/bin/" : "/usr/bin/" : "/usr/bin/") + name
	};
	return null;
}
B.type = (x) => {
	let code = 0;
	for (const n of x.argv.filter((a) => !a.startsWith("-"))) {
		const r = whatIs(x, n), z = x.s.sh === "zsh";
		if (!r) {
			x.e(z ? `${n} not found\n` : `${shName(x)}: type: ${n}: not found\n`);
			code = 1;
			continue;
		}
		x.o(r.k === "alias" ? z ? `${n} is an alias for ${r.v}\n` : `${n} is aliased to \`${r.v}'\n` : r.k === "builtin" ? `${n} is a shell builtin\n` : r.k === "function" ? z ? `${n} is a shell function\n` : `${n} is a function\n` : `${n} is ${r.v}\n`);
	}
	return code;
};
B.which = (x) => {
	let code = 0;
	const all = x.argv.includes("-a");
	for (const n of x.argv.filter((a) => !a.startsWith("-"))) {
		const r = whatIs(x, n), z = x.s.sh === "zsh";
		if (!r || !z && r.k !== "file") {
			if (z) x.o(`${n} not found\n`);
			code = 1;
			continue;
		}
		x.o(!z ? r.v + "\n" : r.k === "alias" ? `${n}: aliased to ${r.v}\n` : r.k === "builtin" ? `${n}: shell built-in command\n` : r.k === "function" ? `${n} () { … }\n` : r.v + "\n");
		if (all && r.k !== "file" && x.h.bins.includes(n)) x.o("/usr/bin/" + n + "\n");
	}
	return code;
};
B.command = (x) => {
	const o = x.argv;
	if (o[0] === "-v" || o[0] === "-V") {
		let code = 0;
		for (const n of o.slice(1)) {
			const r = whatIs(x, n);
			if (!r) {
				code = 1;
				continue;
			}
			x.o(o[0] === "-V" ? r.k === "file" ? `${n} is ${r.v}\n` : `${n} is a shell ${r.k}\n` : (r.k === "file" ? r.v : r.k === "alias" ? `alias ${n}='${r.v}'` : n) + "\n");
		}
		return code;
	}
	if (!o.length) return 0;
	return invoke(o, Object.assign({}, x, { noAlias: Object.keys(x.s.al) }));
};
B.set = (x) => {
	const s = x.s;
	if (!x.argv.length) {
		for (const k of Object.keys(s.vars).sort()) x.o(`${k}=${/\s/.test(s.vars[k]) ? "'" + s.vars[k] + "'" : s.vars[k]}\n`);
		return 0;
	}
	for (let i = 0; i < x.argv.length; i++) {
		const a = x.argv[i];
		if (a === "-o" || a === "+o") {
			const name = x.argv[++i];
			if (!name) {
				x.o([
					"errexit",
					"nounset",
					"xtrace",
					"pipefail"
				].map((n) => n.padEnd(15) + (s.opts[{
					errexit: "e",
					nounset: "u",
					xtrace: "x",
					pipefail: "pipefail"
				}[n]] ? "on" : "off")).join("\n") + "\n");
				continue;
			}
			const k = {
				errexit: "e",
				nounset: "u",
				xtrace: "x",
				pipefail: "pipefail"
			}[name] || name;
			s.opts[k] = a === "-o";
			continue;
		}
		if (/^[-+][euxvo]+$/.test(a)) {
			for (const c of a.slice(1)) if (c === "o") {
				const name = x.argv[++i];
				const k = {
					errexit: "e",
					nounset: "u",
					xtrace: "x",
					pipefail: "pipefail"
				}[name] || name;
				if (name) s.opts[k] = a[0] === "-";
			} else s.opts[c] = a[0] === "-";
			continue;
		}
		x.argv0 = x.argv.slice(i);
		break;
	}
	return 0;
};
B.setopt = (x) => {
	if (x.s.sh !== "zsh") {
		x.e(notFound(x, "setopt") + "\n");
		return 127;
	}
	if (!x.argv.length) {
		x.o(Object.keys(x.s.opts).filter((k) => x.s.opts[k] && k.length > 1).join("\n") + "\n");
		return 0;
	}
	for (const a of x.argv) {
		const k = a.toLowerCase().replace(/^no_?/, "");
		if (!ZOPTS.includes(k)) {
			x.e(`setopt: no such option: ${a}\n`);
			return 1;
		}
		x.s.opts[k] = !/^no_?/i.test(a);
	}
	return 0;
};
B.unsetopt = (x) => {
	if (x.s.sh !== "zsh") {
		x.e(notFound(x, "unsetopt") + "\n");
		return 127;
	}
	for (const a of x.argv) x.s.opts[a.toLowerCase()] = false;
	return 0;
};
B.read = (x) => {
	const o = parseOpts(x.argv, "pdtn");
	const names = o.a.length ? o.a : ["REPLY"];
	const inp = x.in || { s: "" };
	if (!inp.s) return 1;
	const nl = inp.s.indexOf("\n");
	let line = nl < 0 ? inp.s : inp.s.slice(0, nl);
	inp.s = nl < 0 ? "" : inp.s.slice(nl + 1);
	if (!o.f.r) line = line.replace(/\\(.)/g, "$1");
	const ifs = x.s.vars.IFS != null ? x.s.vars.IFS : " 	\n", parts = ifs === " 	\n" ? line.trim().split(/\s+/) : line.split(new RegExp("[" + ifs.replace(/[\]\\^-]/g, "\\$&") + "]"));
	names.forEach((n, i) => setVar(x.s, n, i === names.length - 1 ? parts.slice(i).join(ifs === " 	\n" ? " " : ifs[0]) : parts[i] || ""));
	return 0;
};
B.test = B["["] = (x) => {
	let a = x.argv.slice();
	if (x.name === "[") {
		if (a[a.length - 1] !== "]") {
			x.e(`${shName(x)}: [: missing \`]'\n`);
			return 2;
		}
		a.pop();
	}
	return testExpr(x, a) ? 0 : 1;
};
B["[["] = (x) => {
	const a = x.argv.slice();
	if (a[0] === "[[") a.shift();
	if (a[a.length - 1] === "]]") a.pop();
	return testExpr(x, a, true) ? 0 : 1;
};
function testExpr(x, a, dbl) {
	const orI = a.indexOf(dbl ? "||" : "-o");
	if (orI > 0) return testExpr(x, a.slice(0, orI), dbl) || testExpr(x, a.slice(orI + 1), dbl);
	const andI = a.indexOf(dbl ? "&&" : "-a");
	if (andI > 0 && a.length > 3) return testExpr(x, a.slice(0, andI), dbl) && testExpr(x, a.slice(andI + 1), dbl);
	if (a[0] === "!") return !testExpr(x, a.slice(1), dbl);
	if (a.length === 0) return false;
	if (a.length === 1) return a[0] !== "";
	if (a.length === 2) {
		const [op, v] = a, p = norm(v, x.s.cwd), n = getNode(x.w, x.h, p);
		switch (op) {
			case "-z": return v === "";
			case "-n": return v !== "";
			case "-e":
			case "-a": return !!n;
			case "-f": return !!n && n.t === "f";
			case "-d": return !!n && n.t === "d";
			case "-L":
			case "-h": return !!getNode(x.w, x.h, p, false) && getNode(x.w, x.h, p, false).t === "l";
			case "-r": return can(x.h, x.u, n, "r");
			case "-w": return can(x.h, x.u, n, "w");
			case "-x": return can(x.h, x.u, n, "x");
			case "-s": return !!n && sizeOf(n) > 0;
		}
		return false;
	}
	const [l, op, r] = a, nl = Number(l), nr = Number(r);
	switch (op) {
		case "=":
		case "==": return dbl ? globToRe(r).test(l) : l === r;
		case "!=": return l !== r;
		case "=~": try {
			return new RegExp(r).test(l);
		} catch (e) {
			return false;
		}
		case "-eq": return nl === nr;
		case "-ne": return nl !== nr;
		case "-gt": return nl > nr;
		case "-ge": return nl >= nr;
		case "-lt": return nl < nr;
		case "-le": return nl <= nr;
		case "<": return l < r;
		case ">": return l > r;
	}
	x.e(`${shName(x)}: test: ${op}: binary operator expected\n`);
	return false;
}
B.true = () => 0;
B.false = () => 1;
B[":"] = () => 0;
B.break = (x) => {
	x.w._break = 1;
	return 0;
};
B.continue = () => 0;
B.return = (x) => {
	throw new ShExit(+(x.argv[0] || 0));
};
B.shift = (x) => {
	if (x.argv0) x.argv0.shift();
	return 0;
};
B.eval = (x) => {
	return execSeq(parse(lex(x.argv.join(" "))), x);
};
B.exec = (x) => {
	if (!x.argv.length) return 0;
	const n = x.argv[0];
	if ([
		"zsh",
		"bash",
		"sh"
	].includes(n) && x.h.bins.includes(n)) {
		const s = endSession(x.w);
		newSession(x.w, s.h, s.u, n === "sh" ? x.h.flavor === "busybox" ? "ash" : "bash" : n, {
			ppid: (x.h.procs.find((q) => q.pid === s.pid) || {}).ppid,
			cwd: s.cwd,
			old: s.old,
			vars: Object.assign({}, s.vars),
			exp: s.exp.slice()
		});
		x.w._viz = { kind: "where" };
		return 0;
	}
	const c = invoke(x.argv, x);
	B.exit(Object.assign({}, x, { argv: [String(c)] }));
	return c;
};
B.exit = B.logout = (x) => {
	const w = x.w;
	if (x.script) throw new ShExit(+(x.argv[0] || 0));
	const s = endSession(w);
	if (s.debug) delete w.hosts[s.h];
	if (!w.at.length) {
		x.o(s.sh === "zsh" ? "" : "logout\n");
		x.o("Connection to web-01 closed.\n\n[dojo] You logged out of the VM. Reconnecting you: ssh deploy@web-01\n");
		newSession(w, "web-01", "deploy", "zsh");
	} else if (s.h !== curSess(w).h) {
		if (x.w.hosts[s.h] && x.w.hosts[s.h].kind === "pod" || s.debug) x.o(s.debug ? "Session ended, the ephemeral container will not be restarted.\n" : "");
	} else if (s.sh === "bash" && s.u === "root") x.o("logout\n");
	w._viz = { kind: "where" };
	throw new ShExit(+(x.argv[0] || 0));
};
B.jobs = (x) => {
	for (const j of x.s.jobs) {
		const alive = x.h.procs.some((q) => q.pid === j.pid);
		x.o(x.s.sh === "zsh" ? `[${j.n}]  ${j === x.s.jobs[x.s.jobs.length - 1] ? "+" : "-"} ${x.argv.includes("-l") ? j.pid + " " : ""}${alive ? j.st === "suspended" ? "suspended" : "running" : "done"}    ${j.cmd}\n` : `[${j.n}]${j === x.s.jobs[x.s.jobs.length - 1] ? "+" : "-"}  ${x.argv.includes("-l") ? j.pid + " " : ""}${alive ? j.st === "suspended" ? "Stopped" : "Running" : "Done"}                 ${j.cmd} &\n`);
	}
	x.s.jobs = x.s.jobs.filter((j) => x.h.procs.some((q) => q.pid === j.pid));
	x.w._viz = { kind: "proc" };
	return 0;
};
function jobFor(x, spec) {
	const js = x.s.jobs;
	if (!js.length) return null;
	if (!spec || spec === "%+" || spec === "%%") return js[js.length - 1];
	const n = +String(spec).replace("%", "");
	return js.find((j) => j.n === n) || null;
}
B.fg = (x) => {
	const j = jobFor(x, x.argv[0]);
	if (!j) {
		x.e(x.s.sh === "zsh" ? "fg: no current job\n" : `${shName(x)}: fg: current: no such job\n`);
		return 1;
	}
	x.o(x.s.sh === "zsh" ? `[${j.n}]  - ${j.pid} continued  ${j.cmd}\n` : j.cmd + "\n");
	x.o("[dojo] The job is now in the foreground. A real terminal would wait here; press Ctrl-C to stop it, or Ctrl-Z then bg to send it back.\n[dojo] Simulated: Ctrl-C sent → job stopped.\n");
	x.h.procs = x.h.procs.filter((q) => q.pid !== j.pid);
	x.s.jobs = x.s.jobs.filter((k) => k !== j);
	x.w._viz = {
		kind: "proc",
		killed: [j.pid]
	};
	return 130;
};
B.bg = (x) => {
	const j = jobFor(x, x.argv[0]);
	if (!j) {
		x.e(x.s.sh === "zsh" ? "bg: no current job\n" : `${shName(x)}: bg: current: no such job\n`);
		return 1;
	}
	j.st = "running";
	const q = x.h.procs.find((p) => p.pid === j.pid);
	if (q) q.st = "S";
	x.o(`[${j.n}]  - ${j.pid} continued  ${j.cmd}\n`);
	return 0;
};
B.wait = (x) => {
	for (const j of x.s.jobs) x.h.procs = x.h.procs.filter((q) => q.pid !== j.pid);
	if (x.s.jobs.length) x.o("[dojo] Simulated: waited for every background job to finish.\n");
	x.s.jobs = [];
	return 0;
};
B.disown = (x) => {
	const j = jobFor(x, x.argv[0]);
	if (j) {
		x.s.jobs = x.s.jobs.filter((k) => k !== j);
		const q = x.h.procs.find((p) => p.pid === j.pid);
		if (q) {
			q.nohup = true;
			q.ppid = 1;
		}
	}
	return 0;
};
B.umask = (x) => {
	if (!x.argv.length) {
		x.o((x.s.umask || "022").padStart(4, "0") + "\n");
		return 0;
	}
	if (x.argv[0] === "-S") {
		const m = parseInt(x.s.umask || "022", 8);
		const sym = (s) => [
			"r",
			"w",
			"x"
		].filter((c, i) => !(m >> 6 - s * 3 & 4 >> i)).join("");
		x.o(`u=${sym(0)},g=${sym(1)},o=${sym(2)}\n`);
		return 0;
	}
	if (!/^[0-7]{1,4}$/.test(x.argv[0])) {
		x.e(`umask: bad umask\n`);
		return 1;
	}
	x.s.umask = x.argv[0].slice(-3).padStart(3, "0");
	x.w._viz = {
		kind: "perm",
		umask: x.s.umask
	};
	return 0;
};
B.ulimit = (x) => {
	if (x.argv.includes("-a")) {
		x.o("-t: cpu time (seconds)              unlimited\n-f: file size (blocks)              unlimited\n-d: data seg size (kbytes)          unlimited\n-s: stack size (kbytes)             8192\n-c: core file size (blocks)         0\n-v: address space (kbytes)          unlimited\n-l: locked-in-memory size (kbytes)  8192\n-u: processes                       15432\n-n: file descriptors                1024\n");
		return 0;
	}
	if (x.argv.includes("-n")) {
		x.o("1024\n");
		return 0;
	}
	x.o("unlimited\n");
	return 0;
};
B.time = (x) => {
	if (!x.argv.length) return 0;
	const c = invoke(x.argv, x);
	x.e(x.s.sh === "zsh" ? `${x.argv.join(" ")}  0.00s user 0.01s system 82% cpu 0.012 total\n` : "\nreal	0m0.012s\nuser	0m0.000s\nsys	0m0.010s\n");
	return c;
};
B.hash = (x) => 0;
B.rehash = (x) => 0;
B.help = (x) => {
	x.o(`Linux Dojo — everything here is a simulation of a real shell. Some commands to try:

  Where am I    whoami  id  hostname  uname -a  cat /etc/os-release  echo $SHELL  ps -p $$
  Files         ls -la  cd  pwd  tree  find  stat  cat  less  head  tail  cp  mv  rm  mkdir  ln -s  vi
  Text          grep  sed  awk  cut  sort  uniq  wc  tr  tee  xargs  column  diff
  Permissions   chmod  chown  umask  sudo  id  groups
  Processes     ps aux  top  pgrep  kill  jobs  fg  bg  nohup  pstree  lsof
  Services      systemctl  journalctl  dmesg
  Resources     df -h  du -sh  free -h  uptime  cat /proc/meminfo  cat /sys/fs/cgroup/memory.max
  Network       ip a  ip r  ss -tlnp  curl -v  wget  nc -zv  ping  dig  nslookup  getent hosts
  Pods          kubectl get pods  kubectl exec -it <pod> -- sh  kubectl logs  kubectl describe  kubectl debug
  Packages      apt install  apk add
  zsh           alias  source ~/.zshrc  setopt  history  !!  !$  cd -  ls **/*.log

  Keys: Tab completes · ↑/↓ history · Ctrl-L clears · Ctrl-C cancels a line
  Dojo: 'dojo reset' rebuilds the whole world, 'dojo where' shows the map.
`);
	return 0;
};
B.clear = (x) => {
	x.w._clear = true;
	return 0;
};
B.reset = B.clear;
B.dojo = (x) => {
	const sub = x.argv[0];
	if (sub === "reset") {
		x.w._resetWorld = true;
		x.o("[dojo] rebuilding the world: fresh VM, fresh pods, progress kept.\n");
		return 0;
	}
	if (sub === "where" || !sub) {
		x.o("You are: " + x.w.at.map((s) => `${s.u}@${x.w.hosts[s.h].name} (${s.sh})`).join("  →  ") + "\nType exit to go back one level.\n");
		x.w._viz = { kind: "where" };
		return 0;
	}
	x.e("dojo: try \"dojo where\" or \"dojo reset\"\n");
	return 1;
};
var isBB = (x) => x.h.flavor === "busybox";
var abs = (x, p) => norm(String(p).replace(/^~(?=\/|$)/, x.s.vars.HOME), x.s.cwd);
var MON = [
	"Jan",
	"Feb",
	"Mar",
	"Apr",
	"May",
	"Jun",
	"Jul",
	"Aug",
	"Sep",
	"Oct",
	"Nov",
	"Dec"
];
function mtime(n, full) {
	const t = /* @__PURE__ */ new Date(WORLD.NOW - (n.d || 0) * WORLD.DAY - (n.c || "").length % 50 * 6e4), mon = MON[t.getUTCMonth()], day = String(t.getUTCDate()).padStart(2);
	if (full) return t.toISOString().replace("T", " ").slice(0, 19) + ".000000000 +0000";
	return (n.d || 0) > 180 ? `${mon} ${day}  ${t.getUTCFullYear()}` : `${mon} ${day} ${pad2h(t.getUTCHours())}:${pad2h(t.getUTCMinutes())}`;
}
var pad2h = (n) => String(n).padStart(2, "0");
function modeStr(n) {
	const m = n.m.padStart(4, "0"), sp = +m[0];
	let s = n.t === "d" ? "d" : n.t === "l" ? "l" : n.t === "c" ? "c" : "-";
	for (let i = 0; i < 3; i++) {
		const b = +m[i + 1];
		let r = (b & 4 ? "r" : "-") + (b & 2 ? "w" : "-"), xb = b & 1 ? "x" : "-";
		if (i === 0 && sp & 4) xb = b & 1 ? "s" : "S";
		if (i === 1 && sp & 2) xb = b & 1 ? "s" : "S";
		if (i === 2 && sp & 1) xb = b & 1 ? "t" : "T";
		s += r + xb;
	}
	return s;
}
function fileErr(x, cmd, p, why) {
	if (cmd === "ls") return isBB(x) ? `ls: ${p}: ${why}\n` : `ls: cannot access '${p}': ${why}\n`;
	if (isBB(x) && (cmd === "cat" || cmd === "head" || cmd === "tail")) return `${cmd}: can't open '${p}': ${why}\n`;
	return `${cmd}: ${p}: ${why}\n`;
}
function readF(x, p, cmd) {
	const ap = abs(x, p), n = getNode(x.w, x.h, ap);
	if (!n) {
		x.e(fileErr(x, cmd, p, "No such file or directory"));
		return null;
	}
	if (n.t === "d") {
		x.e(cmd === "cat" && isBB(x) ? `cat: read error: Is a directory\n` : `${cmd}: ${p}: Is a directory\n`);
		return null;
	}
	if (!reach(x.w, x.h, x.u, ap) || !can(x.h, x.u, n, "r")) {
		x.e(fileErr(x, cmd, p, "Permission denied"));
		x.w._viz = {
			kind: "perm",
			path: real(x.h, ap),
			denied: "r"
		};
		return null;
	}
	if (n.sz && n.sz > 1e8 && cmd === "cat") return n.c || "";
	return n.c || "";
}
function stdinOr(x, files, cmd, cb) {
	if (!files.length || files.length === 1 && files[0] === "-") {
		const t = x.in ? x.in.s : "";
		if (x.in) x.in.s = "";
		cb(t || "", "(standard input)");
		return 0;
	}
	let code = 0;
	for (const f of files) {
		const t = readF(x, f, cmd);
		if (t == null) {
			code = cmd === "grep" ? 2 : 1;
			continue;
		}
		cb(t, f);
	}
	return code;
}
function mkNode(x, p, node) {
	const rp = norm(baseOf(p), real(x.h, parentOf(p)));
	x.h.fs[rp] = Object.assign({
		u: x.u,
		g: (uinfo(x.h, x.u).groups || [x.u])[0],
		d: 0
	}, node);
	touched(x, rp, "new");
	return rp;
}
function canCreate(x, p, cmd, verb = "create") {
	const dir = getNode(x.w, x.h, parentOf(p));
	if (!dir || dir.t !== "d") {
		x.e(`${cmd}: cannot ${verb} '${p}': No such file or directory\n`);
		return false;
	}
	if (!can(x.h, x.u, dir, "w") || !reach(x.w, x.h, x.u, p)) {
		x.e(isBB(x) ? `${cmd}: can't ${verb} '${p}': Permission denied\n` : `${cmd}: cannot ${verb} ${verb === "create" && cmd === "mkdir" ? "directory " : ""}'${p}': Permission denied\n`);
		x.w._viz = {
			kind: "perm",
			path: real(x.h, parentOf(p)),
			denied: "w"
		};
		return false;
	}
	if (x.h.ro && !p.startsWith("/tmp")) {
		x.e(`${cmd}: cannot ${verb} '${p}': Read-only file system\n`);
		return false;
	}
	return true;
}
function walk(x, p, cb, depth = 0, max = 99) {
	const n = getNode(x.w, x.h, p);
	if (!n) return;
	cb(p, n, depth);
	if (n.t === "d" && depth < max && !/^\/(proc|sys|dev)(\/|$)/.test(p) && (can(x.h, x.u, n, "r") || uinfo(x.h, x.u).uid === 0)) for (const c of children(x.w, x.h, p)) walk(x, norm(c, p), cb, depth + 1, max);
}
function cols(names, width = 88) {
	if (!names.length) return "";
	const w = Math.max(...names.map((n) => n.length)) + 2, per = Math.max(1, Math.floor(width / w)), rows = Math.ceil(names.length / per), out = [];
	for (let r = 0; r < rows; r++) {
		let line = "";
		for (let c = 0; c < per; c++) {
			const n = names[c * rows + r];
			if (n !== void 0) line += c === per - 1 || names[(c + 1) * rows + r] === void 0 ? n : n.padEnd(w);
		}
		out.push(line);
	}
	return out.join("\n") + "\n";
}
C.ls = (x) => {
	const o = parseOpts(x.argv, "", []), f = o.f;
	if (o.L.all) f.a = true;
	if (o.L["human-readable"]) f.h = true;
	const targets = o.a.length ? o.a : ["."], files = [], dirs = [];
	let code = 0;
	for (const t of targets) {
		const p = abs(x, t), n = getNode(x.w, x.h, p);
		if (!n) {
			x.e(fileErr(x, "ls", t, "No such file or directory"));
			code = 2;
			continue;
		}
		const ln0 = getNode(x.w, x.h, p, false);
		if (n.t === "d" && !f.d && !(ln0 && ln0.t === "l" && (f.l || f.F) && !t.endsWith("/"))) dirs.push([t, p]);
		else files.push([
			t,
			p,
			n
		]);
	}
	const long = f.l || f.n || f.g || f.o;
	const fmt = (name, p, n, lnk) => {
		const src = lnk || n, sz = f.h ? human(sizeOf(src)) : String(sizeOf(src)), owner = f.n ? String(uinfo(x.h, src.u).uid) : src.u, grp = f.n ? String((uinfo(x.h, src.g) || {}).gid ?? src.g) : src.g;
		const nlink = lnk ? 1 : n.t === "d" ? 2 + children(x.w, x.h, p).filter((c) => (getNode(x.w, x.h, norm(c, p)) || {}).t === "d").length : 1;
		return {
			mode: modeStr(lnk || n),
			nlink: String(nlink),
			owner,
			grp,
			sz,
			date: mtime(lnk || n),
			name: name + (lnk ? " -> " + lnk.to : "") + (f.F && !lnk ? n.t === "d" ? "/" : can(x.h, "root", n, "x") && n.t === "f" && /[1357]/.test(n.m.slice(-3)) ? "*" : "" : ""),
			ino: String(1e3 + (p.length * 97 + p.charCodeAt(p.length - 1)) % 9e3)
		};
	};
	const emit = (rows) => {
		if (!rows.length) return;
		if (long) {
			const W = (k) => Math.max(...rows.map((r) => r[k].length));
			const wn = W("nlink"), wo = W("owner"), wg = W("grp"), ws = W("sz");
			for (const r of rows) x.o((f.i ? r.ino + " " : "") + `${r.mode} ${r.nlink.padStart(wn)} ${f.g ? "" : r.owner.padEnd(wo) + " "}${f.o ? "" : r.grp.padEnd(wg) + " "}${r.sz.padStart(ws)} ${r.date} ${r.name}\n`);
		} else if (f["1"] || x.notty) rows.forEach((r) => x.o((f.i ? r.ino + " " : "") + r.name + "\n"));
		else x.o(cols(rows.map((r) => (f.i ? r.ino + " " : "") + r.name)));
	};
	const sortRows = (arr) => {
		if (f.S) arr.sort((a, b) => sizeOf(b.n) - sizeOf(a.n));
		else if (f.t) arr.sort((a, b) => (a.n.d || 0) - (b.n.d || 0));
		if (f.r) arr.reverse();
		return arr;
	};
	emit(sortRows(files.map(([t, p, n]) => ({
		n,
		r: fmt(t, p, getNode(x.w, x.h, p), (getNode(x.w, x.h, p, false) || {}).t === "l" && long ? getNode(x.w, x.h, p, false) : null)
	}))).map((e) => e.r));
	const listDir = (t, p, first) => {
		const n = getNode(x.w, x.h, p);
		if (!can(x.h, x.u, n, "r") || !reach(x.w, x.h, x.u, p + "/x")) {
			x.e(isBB(x) ? `ls: can't open '${t}': Permission denied\n` : `ls: cannot open directory '${t}': Permission denied\n`);
			x.w._viz = {
				kind: "perm",
				path: real(x.h, p),
				denied: "r"
			};
			code = 2;
			return;
		}
		if (dirs.length + files.length > 1 || f.R) x.o((first ? "" : "\n") + t + ":\n");
		let names = children(x.w, x.h, p);
		if (!f.a && !f.A) names = names.filter((c) => !c.startsWith("."));
		if (f.a) names = [".", ".."].concat(names);
		const ents = names.map((c) => {
			const cp = c === "." ? p : c === ".." ? parentOf(p) : norm(c, p);
			const ln = getNode(x.w, x.h, cp, false);
			const cn = getNode(x.w, x.h, cp) || ln;
			return {
				n: cn || {
					t: "f",
					m: "000",
					u: "?",
					g: "?",
					d: 0
				},
				r: fmt(c, cp, cn || ln, ln && ln.t === "l" && long ? ln : null),
				cp,
				c
			};
		});
		if (long) x.o(`total ${Math.round(ents.reduce((a, e) => a + Math.ceil(sizeOf(e.n) / 4096) * 4, 0))}\n`);
		emit(sortRows(ents).map((e) => e.r));
		if (f.R) {
			for (const e of ents) if (e.n.t === "d" && ![".", ".."].includes(e.c)) listDir((t === "." ? "." : t.replace(/\/$/, "")) + "/" + e.c, e.cp, false);
		}
	};
	dirs.forEach(([t, p], i) => listDir(t, p, i === 0 && !files.length));
	x.w._viz = {
		kind: "fs",
		path: dirs.length ? dirs[0][1] : files.length ? parentOf(files[0][1]) : x.s.cwd,
		long: !!long
	};
	return code;
};
C.dir = C.ls;
C.cat = (x) => {
	const o = parseOpts(x.argv);
	let n = 0;
	const code = stdinOr(x, o.a, "cat", (t) => {
		if (o.f.n) t = lines(t).map((l) => String(++n).padStart(6) + "	" + l).join("\n") + (t ? "\n" : "");
		x.o(t);
	});
	if (o.a.length === 1) {
		const p = abs(x, o.a[0]);
		x.w._viz = {
			kind: /^\/(proc|sys)/.test(p) ? "res" : "fs",
			path: parentOf(p),
			file: p
		};
	}
	return code;
};
C.less = C.more = (x) => {
	const r = C.cat(x);
	if (!x.notty && r === 0 && !x.pipeIn) x.e(`(${x.name} is a pager: in a real terminal use ↑ ↓ space /search and q to quit)\n`);
	return r;
};
C.touch = (x) => {
	const o = parseOpts(x.argv);
	if (!o.a.length) {
		x.e(isBB(x) ? "touch: missing file operand\n" : "touch: missing file operand\nTry 'touch --help' for more information.\n");
		return 1;
	}
	let code = 0;
	for (const t of o.a) {
		const p = abs(x, t), n = getNode(x.w, x.h, p);
		if (n) {
			if (!can(x.h, x.u, n, "w") && uinfo(x.h, x.u).uid !== 0 && n.u !== x.u) {
				x.e(`touch: cannot touch '${t}': Permission denied\n`);
				code = 1;
				continue;
			}
			n.d = 0;
			touched(x, real(x.h, p), "write");
			continue;
		}
		if (!canCreate(x, p, "touch", "touch")) {
			code = 1;
			continue;
		}
		mkNode(x, p, {
			t: "f",
			m: modeFromUmask(x.s, false),
			c: ""
		});
	}
	x.w._viz = {
		kind: "fs",
		path: x.s.cwd
	};
	return code;
};
C.mkdir = (x) => {
	const o = parseOpts(x.argv, "m");
	if (!o.a.length) {
		x.e(isBB(x) ? "mkdir: missing operand\n" : "mkdir: missing operand\nTry 'mkdir --help' for more information.\n");
		return 1;
	}
	let code = 0;
	for (const t of o.a) {
		const p = abs(x, t);
		if (getNode(x.w, x.h, p)) {
			if (!o.f.p) {
				x.e(isBB(x) ? `mkdir: can't create directory '${t}': File exists\n` : `mkdir: cannot create directory '${t}': File exists\n`);
				code = 1;
			}
			continue;
		}
		const chain = [];
		let q = p;
		while (!getNode(x.w, x.h, q)) {
			chain.unshift(q);
			q = parentOf(q);
		}
		if (chain.length > 1 && !o.f.p) {
			x.e(isBB(x) ? `mkdir: can't create directory '${t}': No such file or directory\n` : `mkdir: cannot create directory '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		for (const c of chain) {
			if (!canCreate(x, c, "mkdir")) {
				code = 1;
				break;
			}
			mkNode(x, c, {
				t: "d",
				m: o.v.m || modeFromUmask(x.s, true)
			});
			if (o.f.v) x.o(`mkdir: created directory '${c}'\n`);
		}
	}
	x.w._viz = {
		kind: "fs",
		path: o.a[0] ? parentOf(abs(x, o.a[0])) : x.s.cwd
	};
	return code;
};
function procsHolding(x, rp) {
	return x.h.procs.filter((q) => (q.open || []).includes(rp));
}
function removeNode(x, rp, n) {
	for (const q of procsHolding(x, rp)) (x.h.deleted = x.h.deleted || []).push({
		p: rp,
		sz: sizeOf(n),
		pid: q.pid
	});
	delete x.h.fs[rp];
	touched(x, rp, "rm");
}
C.rm = (x) => {
	const o = parseOpts(x.argv), f = o.f;
	if (o.L.recursive) f.r = true;
	if (o.L.force) f.f = true;
	let code = 0;
	if (!o.a.length) {
		if (!f.f) {
			x.e(isBB(x) ? "BusyBox v1.36.1 (2024-06-10 07:11:47 UTC) multi-call binary.\n\nUsage: rm [-irf] FILE...\n" : "rm: missing operand\nTry 'rm --help' for more information.\n");
			return 1;
		}
		return 0;
	}
	for (const t of o.a) {
		const p = abs(x, t), ln = getNode(x.w, x.h, p, false), n = ln && ln.t === "l" ? ln : getNode(x.w, x.h, p);
		if (p === "/") {
			x.e("rm: it is dangerous to operate recursively on '/'\nrm: use --no-preserve-root to override this failsafe\n");
			code = 1;
			continue;
		}
		if (!n) {
			if (!f.f) {
				x.e(isBB(x) ? `rm: can't remove '${t}': No such file or directory\n` : `rm: cannot remove '${t}': No such file or directory\n`);
				code = 1;
			}
			continue;
		}
		if (n.t === "d" && !(f.r || f.R)) {
			x.e(isBB(x) ? `rm: can't remove '${t}': Is a directory\n` : `rm: cannot remove '${t}': Is a directory\n`);
			code = 1;
			continue;
		}
		const rp = n === ln ? norm(baseOf(p), real(x.h, parentOf(p))) : real(x.h, p), dir = getNode(x.w, x.h, parentOf(rp));
		if (/^\/(proc|sys|dev)/.test(rp)) {
			x.e(`rm: cannot remove '${t}': Operation not permitted\n`);
			code = 1;
			continue;
		}
		if (!can(x.h, x.u, dir, "w") || !reach(x.w, x.h, x.u, rp)) {
			x.e(isBB(x) ? `rm: can't remove '${t}': Permission denied\n` : `rm: cannot remove '${t}': Permission denied\n`);
			x.w._viz = {
				kind: "perm",
				path: parentOf(rp),
				denied: "w"
			};
			code = 1;
			continue;
		}
		if (dir.m.length === 4 && dir.m[0] === "1" && n.u !== x.u && dir.u !== x.u && uinfo(x.h, x.u).uid !== 0) {
			x.e(`rm: cannot remove '${t}': Operation not permitted\n`);
			code = 1;
			continue;
		}
		const victims = [];
		if (n.t === "d") walk(x, rp, (q) => victims.push(q));
		else victims.push(rp);
		for (const v of victims.reverse()) {
			const vn = x.h.fs[v] || n;
			if (f.v) x.o(vn.t === "d" ? `removed directory '${v}'\n` : `removed '${v}'\n`);
			removeNode(x, v, vn);
		}
	}
	x.w._viz = {
		kind: "fs",
		path: o.a[0] ? parentOf(abs(x, o.a[0])) : x.s.cwd
	};
	return code;
};
C.rmdir = (x) => {
	const o = parseOpts(x.argv);
	if (!o.a.length) {
		x.e(isBB(x) ? "rmdir: missing operand\n" : "rmdir: missing operand\nTry 'rmdir --help' for more information.\n");
		return 1;
	}
	let code = 0;
	for (const t of o.a) {
		const p = abs(x, t), n = getNode(x.w, x.h, p);
		if (!n) {
			x.e(`rmdir: failed to remove '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		if (n.t !== "d") {
			x.e(`rmdir: failed to remove '${t}': Not a directory\n`);
			code = 1;
			continue;
		}
		if (children(x.w, x.h, p).length) {
			x.e(`rmdir: failed to remove '${t}': Directory not empty\n`);
			code = 1;
			continue;
		}
		if (!can(x.h, x.u, getNode(x.w, x.h, parentOf(p)), "w")) {
			x.e(`rmdir: failed to remove '${t}': Permission denied\n`);
			code = 1;
			continue;
		}
		removeNode(x, real(x.h, p), n);
	}
	return code;
};
function copyTree(x, src, dst, keep) {
	const n = getNode(x.w, x.h, src);
	const copy = JSON.parse(JSON.stringify(n));
	delete copy.dyn;
	if (!keep) {
		copy.u = x.u;
		copy.g = (uinfo(x.h, x.u).groups || [x.u])[0];
		copy.d = 0;
	}
	mkNode(x, dst, copy);
	if (n.t === "d") for (const c of children(x.w, x.h, src)) copyTree(x, norm(c, src), norm(c, dst), keep);
}
C.cp = (x) => {
	const o = parseOpts(x.argv), f = o.f;
	if (f.a) {
		f.r = true;
		f.p = true;
	}
	if (o.a.length < 2) {
		x.e(`cp: missing destination file operand after '${o.a[0] || ""}'\n`);
		return 1;
	}
	const dest = abs(x, o.a[o.a.length - 1]), dn = getNode(x.w, x.h, dest);
	let code = 0;
	for (const t of o.a.slice(0, -1)) {
		const src = abs(x, t), n = getNode(x.w, x.h, src);
		if (!n) {
			x.e(isBB(x) ? `cp: can't stat '${t}': No such file or directory\n` : `cp: cannot stat '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		if (n.t === "d" && !(f.r || f.R)) {
			x.e(isBB(x) ? `cp: omitting directory '${t}'\n` : `cp: -r not specified; omitting directory '${t}'\n`);
			code = 1;
			continue;
		}
		if (!can(x.h, x.u, n, "r") || !reach(x.w, x.h, x.u, src)) {
			x.e(`cp: cannot open '${t}' for reading: Permission denied\n`);
			code = 1;
			continue;
		}
		const target = dn && dn.t === "d" ? norm(baseOf(src), dest) : dest, tn = getNode(x.w, x.h, target);
		if (tn && tn.t === "f" && n.t === "f") {
			if (!can(x.h, x.u, tn, "w")) {
				x.e(`cp: cannot create regular file '${target}': Permission denied\n`);
				code = 1;
				continue;
			}
			tn.c = n.c;
			tn.sz = n.sz;
			tn.d = 0;
			touched(x, real(x.h, target), "write");
			if (f.v) x.o(`'${t}' -> '${target}'\n`);
			continue;
		}
		if (!canCreate(x, target, "cp", "create regular file")) {
			code = 1;
			continue;
		}
		copyTree(x, src, target, f.p);
		if (f.v) x.o(`'${t}' -> '${target}'\n`);
	}
	x.w._viz = {
		kind: "fs",
		path: dn && dn.t === "d" ? dest : parentOf(dest)
	};
	return code;
};
C.mv = (x) => {
	const o = parseOpts(x.argv);
	if (o.a.length < 2) {
		x.e(`mv: missing destination file operand after '${o.a[0] || ""}'\n`);
		return 1;
	}
	const dest = abs(x, o.a[o.a.length - 1]), dn = getNode(x.w, x.h, dest);
	let code = 0;
	for (const t of o.a.slice(0, -1)) {
		const src = abs(x, t);
		if (!getNode(x.w, x.h, src, false)) {
			x.e(isBB(x) ? `mv: can't rename '${t}': No such file or directory\n` : `mv: cannot stat '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		const target = dn && dn.t === "d" ? norm(baseOf(src), dest) : dest;
		if (!can(x.h, x.u, getNode(x.w, x.h, parentOf(src)), "w")) {
			x.e(`mv: cannot move '${t}' to '${target}': Permission denied\n`);
			code = 1;
			continue;
		}
		if (!canCreate(x, target, "mv", "move")) {
			code = 1;
			continue;
		}
		const rs = norm(baseOf(src), real(x.h, parentOf(src))), rt = norm(baseOf(target), real(x.h, parentOf(target)));
		for (const k of Object.keys(x.h.fs)) if (k === rs || k.startsWith(rs + "/")) {
			x.h.fs[rt + k.slice(rs.length)] = x.h.fs[k];
			delete x.h.fs[k];
		}
		for (const q of x.h.procs) if (q.open) q.open = q.open.map((p) => p === rs ? rt : p);
		touched(x, rt, "new");
		touched(x, rs, "rm");
		if (o.f.v) x.o(`renamed '${t}' -> '${target}'\n`);
	}
	x.w._viz = {
		kind: "fs",
		path: dn && dn.t === "d" ? dest : parentOf(dest)
	};
	return code;
};
C.ln = (x) => {
	const o = parseOpts(x.argv);
	if (!o.a.length) {
		x.e("ln: missing file operand\n");
		return 1;
	}
	let code = 0;
	const sources = o.a.slice(0, o.a.length > 1 ? -1 : 1);
	const destArg = o.a.length > 1 ? o.a[o.a.length - 1] : null;
	const destPath = destArg ? abs(x, destArg) : null;
	const destNode = destPath ? getNode(x.w, x.h, destPath) : null;
	const isDestDir = destNode && destNode.t === "d";
	if (sources.length > 1 && !isDestDir) {
		x.e(`ln: target '${destArg}' is not a directory\n`);
		return 1;
	}
	for (const tgt of sources) {
		const link = abs(x, destArg ? isDestDir ? norm(baseOf(tgt), destPath) : destPath : abs(x, baseOf(tgt)));
		if (getNode(x.w, x.h, link, false)) {
			if (!o.f.f) {
				x.e(`ln: failed to create ${o.f.s ? "symbolic" : "hard"} link '${destArg || baseOf(tgt)}': File exists\n`);
				code = 1;
				continue;
			}
			delete x.h.fs[norm(baseOf(link), real(x.h, parentOf(link)))];
		}
		if (!canCreate(x, link, "ln", "create symbolic link")) {
			code = 1;
			continue;
		}
		if (o.f.s) mkNode(x, link, {
			t: "l",
			to: tgt,
			m: "777"
		});
		else {
			const n = getNode(x.w, x.h, abs(x, tgt));
			if (!n) {
				x.e(`ln: failed to access '${tgt}': No such file or directory\n`);
				code = 1;
				continue;
			}
			if (n.t === "d") {
				x.e(`ln: ${tgt}: hard link not allowed for directory\n`);
				code = 1;
				continue;
			}
			x.h.fs[norm(baseOf(link), real(x.h, parentOf(link)))] = n;
			touched(x, link, "new");
		}
		x.w._viz = {
			kind: "fs",
			path: parentOf(link)
		};
	}
	return code;
};
C.readlink = (x) => {
	const o = parseOpts(x.argv);
	if (!o.a.length) {
		x.e("readlink: missing operand\nTry 'readlink --help' for more information.\n");
		return 1;
	}
	let code = 0;
	for (const t of o.a) {
		const p = abs(x, t);
		if (o.f.f || o.f.e || o.f.m) {
			x.o(real(x.h, p) + "\n");
			continue;
		}
		const n = getNode(x.w, x.h, p, false);
		if (!n || n.t !== "l") {
			code = 1;
			continue;
		}
		x.o(n.to + "\n");
	}
	return code;
};
C.realpath = (x) => {
	const o = parseOpts(x.argv, "", ["canonicalize-missing"]);
	if (!o.a.length) {
		x.e("realpath: missing operand\nTry 'realpath --help' for more information.\n");
		return 1;
	}
	let code = 0;
	for (const t of o.a) {
		const p = abs(x, t);
		if (!getNode(x.w, x.h, p) && !o.f.m && !o.L["canonicalize-missing"]) {
			x.e(`realpath: ${t}: No such file or directory\n`);
			code = 1;
			continue;
		}
		x.o(real(x.h, p) + "\n");
	}
	return code;
};
C.basename = (x) => {
	const o = parseOpts(x.argv, "s", ["suffix", "multiple"]);
	const sfx = o.v.s || o.L.suffix;
	if (!o.a.length) {
		x.e("basename: missing operand\nTry 'basename --help' for more information.\n");
		return 1;
	}
	const suffix = sfx != null ? sfx : o.a.length > 1 && !o.f.a && !o.L.multiple ? o.a.pop() : "";
	for (const p of o.a) {
		let b = baseOf(p.replace(/\/+$/, "") || "/");
		if (suffix && b.endsWith(suffix) && b !== suffix) b = b.slice(0, -suffix.length);
		x.o(b + "\n");
	}
	return 0;
};
C.dirname = (x) => {
	const o = parseOpts(x.argv);
	if (!o.a.length) {
		x.e("dirname: missing operand\nTry 'dirname --help' for more information.\n");
		return 1;
	}
	for (const p of o.a) {
		const t = p.replace(/\/+$/, "");
		x.o((t.includes("/") ? parentOf(t) : ".") + "\n");
	}
	return 0;
};
C.stat = (x) => {
	const o = parseOpts(x.argv, "c");
	if (!o.a.length) {
		x.e("stat: missing operand\nTry 'stat --help' for more information.\n");
		return 1;
	}
	let code = 0;
	for (const t of o.a) {
		const p = abs(x, t), n = getNode(x.w, x.h, p, false);
		if (!n) {
			x.e(`stat: cannot statx '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		const fmt = o.v.c || (x.argv.find((v) => v.startsWith("--format=")) || "").slice(9);
		if (fmt) {
			x.o(fmt.replace(/%([aAUGsnFyi])/g, (m, c) => ({
				a: n.m.replace(/^0/, ""),
				A: modeStr(n),
				U: n.u,
				G: n.g,
				s: sizeOf(n),
				n: t,
				F: n.t === "d" ? "directory" : n.t === "l" ? "symbolic link" : "regular file",
				y: mtime(n, true),
				i: 1e3 + p.length * 97 % 9e3
			})[c]) + "\n");
			x.w._viz = {
				kind: "perm",
				path: real(x.h, p)
			};
			continue;
		}
		const u = uinfo(x.h, n.u), g = x.h.users[n.g] || u;
		x.o(`  File: ${t}${n.t === "l" ? " -> " + n.to : ""}\n  Size: ${String(sizeOf(n)).padEnd(15)} Blocks: ${String(Math.ceil(sizeOf(n) / 512)).padEnd(10)} IO Block: 4096   ${n.t === "d" ? "directory" : n.t === "l" ? "symbolic link" : n.t === "c" ? "character special file" : sizeOf(n) ? "regular file" : "regular empty file"}\nDevice: 8,1     Inode: ${1e3 + p.length * 97 % 9e3}       Links: 1\nAccess: (${n.m.padStart(4, "0")}/${modeStr(n)})  Uid: (${String(u.uid).padStart(5)}/${n.u.padStart(8)})   Gid: (${String(g.gid ?? 0).padStart(5)}/${n.g.padStart(8)})\nModify: ${mtime(n, true)}\n`);
		x.w._viz = {
			kind: "perm",
			path: real(x.h, p)
		};
	}
	return code;
};
C.file = (x) => {
	const targets = x.argv.filter((a) => !a.startsWith("-"));
	if (!targets.length) {
		x.e("Usage: file [OPTION...] [FILE...]\nTry `file --help' for more information.\n");
		return 1;
	}
	for (const t of targets) {
		const p = abs(x, t), n = getNode(x.w, x.h, p, false);
		if (!n) {
			x.o(`${t}: cannot open \`${t}' (No such file or directory)\n`);
			continue;
		}
		const c = n.c || "";
		x.o(`${t}: ` + (n.t === "d" ? "directory" : n.t === "l" ? "symbolic link to " + n.to : n.t === "c" ? "character special (1/3)" : /^\(ELF|^\(go|^\(busybox|^\(python/.test(c) ? "ELF 64-bit LSB pie executable, x86-64, dynamically linked" : /\.tar\.gz$|\.gz$/.test(p) ? "gzip compressed data, original size modulo 2^32 0" : /^#!.*bash/.test(c) ? "Bourne-Again shell script, ASCII text executable" : /^#!.*sh/.test(c) ? "POSIX shell script, ASCII text executable" : /^#!.*python|^import |^#.*python|\.py$/.test(p + "\n" + c) ? "Python script, ASCII text executable" : !c ? "empty" : /^\{/.test(c) ? "JSON text data" : "ASCII text") + "\n");
	}
	return 0;
};
C.tree = (x) => {
	const o = parseOpts(x.argv, "L"), max = o.v.L ? +o.v.L : 99, root = o.a[0] || ".", p = abs(x, root), n = getNode(x.w, x.h, p);
	if (!n || n.t !== "d") {
		x.o(`${root}  [error opening dir]\n\n0 directories, 0 files\n`);
		return 2;
	}
	let nd = 0, nf = 0;
	x.o(root + "\n");
	const rec = (dir, pre, depth) => {
		if (depth >= max) return;
		const dn = getNode(x.w, x.h, dir);
		if (!can(x.h, x.u, dn, "r")) return;
		let kids = children(x.w, x.h, dir);
		if (!o.f.a) kids = kids.filter((c) => !c.startsWith("."));
		if (o.f.d) kids = kids.filter((c) => (getNode(x.w, x.h, norm(c, dir)) || {}).t === "d");
		kids.forEach((c, i) => {
			const cp = norm(c, dir), cn = getNode(x.w, x.h, cp), ln = getNode(x.w, x.h, cp, false), last = i === kids.length - 1;
			x.o(pre + (last ? "└── " : "├── ") + (o.f.p ? "[" + modeStr(ln || cn) + "] " : "") + (o.f.h ? "[" + human(sizeOf(cn || ln)).padStart(4) + "] " : "") + c + (ln && ln.t === "l" ? " -> " + ln.to : "") + "\n");
			if (cn && cn.t === "d" && !(ln && ln.t === "l")) {
				nd++;
				rec(cp, pre + (last ? "    " : "│   "), depth + 1);
			} else nf++;
		});
	};
	rec(p, "", 0);
	x.o(`\n${nd} director${nd === 1 ? "y" : "ies"}, ${nf} file${nf === 1 ? "" : "s"}\n`);
	x.w._viz = {
		kind: "fs",
		path: p
	};
	return 0;
};
C.find = (x) => {
	const a = x.argv.slice(), paths = [];
	while (a.length && !a[0].startsWith("-") && a[0] !== "!" && a[0] !== "(") paths.push(a.shift());
	if (!paths.length) paths.push(".");
	const tests = [];
	let maxd = 99, mind = 0, action = null, neg = false, denied = 0;
	for (let i = 0; i < a.length; i++) {
		const k = a[i], v = a[i + 1];
		const T = (fn) => {
			const nn = neg;
			tests.push(nn ? (...z) => !fn(...z) : fn);
			neg = false;
			i++;
		};
		switch (k) {
			case "!":
			case "-not":
				neg = true;
				break;
			case "-name":
				T((p) => globToRe(v).test(baseOf(p)));
				break;
			case "-iname":
				T((p) => new RegExp(globToRe(v.toLowerCase()).source).test(baseOf(p).toLowerCase()));
				break;
			case "-path":
			case "-wholename":
				T((p, n, shown) => globToRe(v.replace(/\*/g, "")).source && new RegExp("^" + v.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$").test(shown));
				break;
			case "-type":
				T((p, n) => ({
					f: "f",
					d: "d",
					l: "l",
					c: "c"
				})[v] === n.t);
				break;
			case "-user":
				T((p, n) => n.u === v);
				break;
			case "-group":
				T((p, n) => n.g === v);
				break;
			case "-perm":
				T((p, n) => v.startsWith("-") ? (parseInt(n.m, 8) & parseInt(v.slice(1), 8)) === parseInt(v.slice(1), 8) : v.startsWith("/") ? (parseInt(n.m, 8) & parseInt(v.slice(1), 8)) !== 0 : parseInt(n.m, 8) === parseInt(v, 8));
				break;
			case "-size": {
				const m = /^([+-]?)(\d+)([ckMG]?)$/.exec(v || "");
				const mul = {
					c: 1,
					k: 1024,
					M: 1048576,
					G: 1073741824,
					"": 512
				}[m ? m[3] : ""];
				T((p, n) => {
					if (!m || n.t === "d") return false;
					const s = sizeOf(n) / mul;
					return m[1] === "+" ? s > +m[2] : m[1] === "-" ? Math.ceil(s) < +m[2] : Math.ceil(s) === +m[2];
				});
				break;
			}
			case "-mtime": {
				const m = /^([+-]?)(\d+)$/.exec(v || "");
				T((p, n) => {
					const dd = n.d || 0;
					return !m ? false : m[1] === "+" ? dd > +m[2] : m[1] === "-" ? dd < +m[2] : dd === +m[2];
				});
				break;
			}
			case "-mmin": {
				const m = /^([+-]?)(\d+)$/.exec(v || "");
				T((p, n) => {
					const mm = (n.d || 0) * 1440 + 30;
					return !m ? false : m[1] === "+" ? mm > +m[2] : m[1] === "-" ? mm < +m[2] : mm === +m[2];
				});
				break;
			}
			case "-newer": {
				const ref = getNode(x.w, x.h, abs(x, v));
				T((p, n) => ref && (n.d || 0) < (ref.d || 0));
				break;
			}
			case "-empty": {
				const nn = neg;
				neg = false;
				tests.push((p, n) => {
					const r = n.t === "d" ? !children(x.w, x.h, p).length : !sizeOf(n);
					return nn ? !r : r;
				});
				break;
			}
			case "-maxdepth":
				maxd = +v;
				i++;
				break;
			case "-mindepth":
				mind = +v;
				i++;
				break;
			case "-print":
			case "-print0":
				if (!action) action = {
					k: "print",
					z: k === "-print0"
				};
				break;
			case "-ls":
				action = { k: "ls" };
				break;
			case "-delete":
				action = { k: "delete" };
				break;
			case "-exec":
			case "-execdir":
			case "-ok": {
				const cmd = [];
				i++;
				while (i < a.length && a[i] !== ";" && a[i] !== "+" && a[i] !== "\\;") cmd.push(a[i++]);
				if (i >= a.length) {
					x.e("find: missing argument to `-exec'\n");
					return 1;
				}
				action = {
					k: "exec",
					cmd,
					plus: a[i] === "+"
				};
				break;
			}
			case "-o":
			case "-or":
			case "-a":
			case "-and":
			case "(":
			case ")":
			case "\\(":
			case "\\)": break;
			case "-xdev":
			case "-mount":
			case "-follow":
			case "-L":
			case "-H": break;
			default:
				x.e(`find: unknown predicate \`${k}'\n`);
				return 1;
		}
	}
	const hits = [];
	let code = 0;
	for (const root of paths) {
		const rp = abs(x, root);
		if (!getNode(x.w, x.h, rp)) {
			x.e(`find: '${root}': No such file or directory\n`);
			code = 1;
			continue;
		}
		const rec = (p, shown, depth) => {
			const n = getNode(x.w, x.h, p, false) || getNode(x.w, x.h, p);
			if (!n) return;
			if (depth >= mind && tests.every((t) => t(p, n, shown))) hits.push({
				p,
				shown,
				n
			});
			if (n.t === "d" && depth < maxd && !/^\/(proc|sys|dev)(\/|$)/.test(p) || n.t === "d" && depth === 0 && depth < maxd) {
				if (/^\/(proc|sys)(\/|$)/.test(p) && depth > 0) return;
				if (!can(x.h, x.u, n, "r") || !can(x.h, x.u, n, "x")) {
					x.e(`find: '${shown}': Permission denied\n`);
					denied++;
					code = 1;
					return;
				}
				for (const c of children(x.w, x.h, p)) rec(norm(c, p), (shown === "/" ? "" : shown) + "/" + c, depth + 1);
			}
		};
		rec(rp, root.replace(/\/$/, "") || "/", 0);
	}
	if (!action || action.k === "print") hits.forEach((hh) => x.o(hh.shown + (action && action.z ? "\0" : "\n")));
	else if (action.k === "ls") hits.forEach((hh) => x.o(`${String(1e3).padStart(7)}      4 ${modeStr(hh.n)}   1 ${hh.n.u.padEnd(8)} ${hh.n.g.padEnd(8)} ${String(sizeOf(hh.n)).padStart(8)} ${mtime(hh.n)} ${hh.shown}\n`));
	else if (action.k === "delete") for (const hh of hits.reverse()) {
		if (hh.n.t === "d" && children(x.w, x.h, hh.p).some((c) => getNode(x.w, x.h, norm(c, hh.p)))) {
			x.e(`find: cannot delete '${hh.shown}': Directory not empty\n`);
			code = 1;
			continue;
		}
		const dir = getNode(x.w, x.h, parentOf(hh.p));
		if (!can(x.h, x.u, dir, "w")) {
			x.e(`find: cannot delete '${hh.shown}': Permission denied\n`);
			code = 1;
			continue;
		}
		removeNode(x, real(x.h, hh.p), hh.n);
	}
	else if (action.k === "exec") {
		const runOne = (args) => {
			if (invoke(args, Object.assign({}, x, { stage: null }))) code = 1;
		};
		if (action.plus) runOne(action.cmd.flatMap((t) => t === "{}" ? hits.map((hh) => hh.shown) : [t]));
		else for (const hh of hits) runOne(action.cmd.map((t) => t.replace(/\{\}/g, hh.shown)));
	}
	x.w._viz = {
		kind: "find",
		root: abs(x, paths[0]),
		hits: hits.slice(0, 30).map((hh) => real(x.h, hh.p)),
		n: hits.length
	};
	return code;
};
C.du = (x) => {
	const o = parseOpts(x.argv, "d", ["max-depth"]);
	const maxd = o.v.d != null ? +o.v.d : o.L["max-depth"] != null ? +o.L["max-depth"] : o.f.s ? 0 : 99;
	const fmt = (b) => o.f.h ? human(b) : String(Math.ceil(b / 1024));
	let code = 0, grand = 0;
	for (const t of o.a.length ? o.a : ["."]) {
		const p = abs(x, t);
		if (!getNode(x.w, x.h, p)) {
			x.e(`du: cannot access '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		const rec = (q, shown, depth) => {
			const qn = getNode(x.w, x.h, q);
			if (!qn) return 0;
			if (qn.t !== "d") {
				const s = sizeOf(qn);
				if (o.f.a && depth <= maxd) x.o(fmt(s).padEnd(8) + shown + "\n");
				return s;
			}
			if (!can(x.h, x.u, qn, "r") || !can(x.h, x.u, qn, "x")) {
				x.e(`du: cannot read directory '${shown}': Permission denied\n`);
				code = 1;
				return 4096;
			}
			let tot = 4096;
			for (const c of children(x.w, x.h, q)) {
				if (/^\/(proc|sys|dev)$/.test(norm(c, q))) continue;
				tot += rec(norm(c, q), (shown === "/" ? "" : shown) + "/" + c, depth + 1);
			}
			if (depth <= maxd) x.o(fmt(tot).padEnd(8) + shown + "\n");
			return tot;
		};
		grand += rec(p, t.replace(/\/$/, "") || "/", 0);
	}
	if (o.f.c) x.o(fmt(grand).padEnd(8) + "total\n");
	x.w._viz = {
		kind: "disk",
		path: abs(x, o.a[0] || ".")
	};
	return code;
};
function diskUsed(w, h) {
	let t = h.disk.base;
	for (const k in h.fs) {
		const n = h.fs[k];
		if (n.t === "f") t += sizeOf(n);
	}
	for (const d of h.deleted || []) t += d.sz;
	return t;
}
C.df = (x) => {
	const o = parseOpts(x.argv), h = x.h, used = Math.min(diskUsed(x.w, h), h.disk.size * .999), size = h.disk.size, avail = size - used, pct = Math.ceil(used / size * 100) + "%";
	const H = (b) => o.f.h ? human(b) : o.f.H ? human(b) : String(Math.round(b / 1024));
	if (o.f.i) {
		const iu = h.disk.iused + Object.keys(h.fs).length;
		x.o(`Filesystem       Inodes  IUsed   IFree IUse% Mounted on\n${h.disk.dev.padEnd(14)} ${String(h.disk.inodes).padStart(8)} ${String(iu).padStart(6)} ${String(h.disk.inodes - iu).padStart(7)} ${String(Math.ceil(iu / h.disk.inodes * 100)).padStart(4)}% /\ntmpfs            ${String(498182).padStart(6)}      2  498180    1% /tmp\n`);
		x.w._viz = { kind: "disk" };
		return 0;
	}
	const rows = [[
		h.disk.dev,
		H(size),
		H(used),
		H(avail),
		pct,
		"/"
	], [
		"tmpfs",
		H(2e9),
		H(0),
		H(2e9),
		"0%",
		"/tmp"
	]];
	if (h.kind === "vm") rows.push([
		"/dev/nvme0n1p15",
		H(105e6),
		H(61e5),
		H(99e6),
		"6%",
		"/boot/efi"
	]);
	else rows.push([
		"shm",
		H(64e6),
		"0",
		H(64e6),
		"0%",
		"/dev/shm"
	]);
	if (o.a.length) {
		const want = o.a.map((t) => {
			const p = abs(x, t);
			return p.startsWith("/tmp") ? 1 : p.startsWith("/boot") ? 2 : 0;
		});
		for (let i = rows.length - 1; i >= 0; i--) if (!want.includes(i)) rows.splice(i, 1);
	}
	const T = o.f.T ? [
		h.kind === "pod" ? "overlay" : "ext4",
		"tmpfs",
		h.kind === "vm" ? "vfat" : "tmpfs"
	] : null;
	x.o((o.f.h || o.f.H ? "Filesystem      " + (T ? "Type    " : "") + "Size  Used Avail Use% Mounted on\n" : "Filesystem     " + (T ? "Type    " : "") + "1K-blocks     Used Available Use% Mounted on\n") + rows.map((r, i) => o.f.h || o.f.H ? r[0].padEnd(16) + (T ? T[i].padEnd(8) : "") + r[1].padStart(4) + " " + r[2].padStart(5) + " " + r[3].padStart(5) + " " + r[4].padStart(4) + " " + r[5] : r[0].padEnd(15) + (T ? T[i].padEnd(8) : "") + r[1].padStart(9) + " " + r[2].padStart(8) + " " + r[3].padStart(9) + " " + r[4].padStart(4) + " " + r[5]).join("\n") + "\n");
	x.w._viz = { kind: "disk" };
	return 0;
};
function applyChmod(mode, spec) {
	if (/^[0-7]{3,4}$/.test(spec)) return spec.length === 3 ? (mode.length === 4 && mode[0], "") + spec : spec.replace(/^0/, "") || "000";
	let m = parseInt(mode, 8);
	for (const part of spec.split(",")) {
		const r = /^([ugoa]*)([+\-=])([rwxXst]*)$/.exec(part);
		if (!r) return null;
		const who = r[1] || "a", op = r[2];
		let bits = 0;
		for (const c of r[3]) {
			const b = {
				r: 4,
				w: 2,
				x: 1,
				X: 1
			}[c] || 0;
			if (who.includes("u") || who.includes("a")) bits |= b << 6;
			if (who.includes("g") || who.includes("a")) bits |= b << 3;
			if (who.includes("o") || who.includes("a")) bits |= b;
			if (c === "s") {
				if (who.includes("u") || who === "a") bits |= 2048;
				if (who.includes("g")) bits |= 1024;
			}
			if (c === "t") bits |= 512;
		}
		if (op === "+") m |= bits;
		else if (op === "-") m &= ~bits;
		else {
			let mask = 0;
			if (who.includes("u") || who.includes("a")) mask |= 2496;
			if (who.includes("g") || who.includes("a")) mask |= 1080;
			if (who.includes("o") || who.includes("a")) mask |= 519;
			m = m & ~mask | bits;
		}
	}
	const s = m.toString(8);
	return s.length > 3 ? s.padStart(4, "0") : s.padStart(3, "0");
}
C.chmod = (x) => {
	const o = parseOpts(x.argv.filter((a) => !/^[-+=][rwxXst]+$/.test(a) && !/^-[0-7]/.test(a)), ""), modeArg = x.argv.find((a) => /^[-+=][rwxXst]+$/.test(a)), args = o.a;
	const spec = modeArg || args.shift();
	if (!spec || !args.length) {
		x.e(`chmod: missing operand${spec ? " after '" + spec + "'" : ""}\n`);
		return 1;
	}
	let code = 0;
	for (const t of args) {
		const p = abs(x, t), n = getNode(x.w, x.h, p);
		if (!n) {
			x.e(`chmod: cannot access '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		if (n.u !== x.u && uinfo(x.h, x.u).uid !== 0) {
			x.e(`chmod: changing permissions of '${t}': Operation not permitted\n`);
			x.w._viz = {
				kind: "perm",
				path: real(x.h, p),
				denied: "owner"
			};
			code = 1;
			continue;
		}
		const targets = o.f.R ? [] : [real(x.h, p)];
		if (o.f.R) walk(x, real(x.h, p), (q) => targets.push(q));
		for (const q of targets) {
			const qn = x.h.fs[q];
			if (!qn) continue;
			const before = qn.m, nm = applyChmod(qn.m, spec);
			if (nm == null) {
				x.e(`chmod: invalid mode: '${spec}'\n`);
				return 1;
			}
			qn.m = nm;
			if (o.f.v || o.f.c && before !== nm) x.o(`mode of '${q}' changed from ${before.padStart(4, "0")} (${modeStr(Object.assign({}, qn, { m: before }))}) to ${nm.padStart(4, "0")} (${modeStr(qn)})\n`);
			touched(x, q, "perm");
		}
		x.w._viz = {
			kind: "perm",
			path: real(x.h, p),
			before: n.m
		};
	}
	return code;
};
C.chown = (x) => {
	const o = parseOpts(x.argv), spec = o.a.shift();
	if (!spec || !o.a.length) {
		x.e(`chown: missing operand\n`);
		return 1;
	}
	const [nu, ng] = spec.split(/[:.]/);
	let code = 0;
	if (nu) uinfo(x.h, nu);
	if (nu && !x.h.users[nu] && !/^\d+$/.test(nu)) {
		x.e(`chown: invalid user: '${spec}'\n`);
		return 1;
	}
	for (const t of o.a) {
		const p = abs(x, t);
		if (!getNode(x.w, x.h, p)) {
			x.e(`chown: cannot access '${t}': No such file or directory\n`);
			code = 1;
			continue;
		}
		if (uinfo(x.h, x.u).uid !== 0) {
			x.e(`chown: changing ownership of '${t}': Operation not permitted\n`);
			x.w._viz = {
				kind: "perm",
				path: real(x.h, p),
				denied: "root"
			};
			code = 1;
			continue;
		}
		const targets = [];
		if (o.f.R) walk(x, real(x.h, p), (q) => targets.push(q));
		else targets.push(real(x.h, p));
		for (const q of targets) {
			const qn = x.h.fs[q];
			if (!qn) continue;
			if (nu) qn.u = nu;
			if (ng !== void 0) qn.g = ng || (x.h.users[nu] ? nu : qn.g);
			touched(x, q, "perm");
		}
		x.w._viz = {
			kind: "perm",
			path: real(x.h, p)
		};
	}
	return code;
};
C.chgrp = (x) => {
	const o = parseOpts(x.argv);
	const g = o.a.shift();
	return C.chown(Object.assign({}, x, { argv: (o.f.R ? ["-R"] : []).concat([":" + g], o.a) }));
};
C.tar = (x) => {
	let a = x.argv.slice();
	if (a[0] && !a[0].startsWith("-")) a[0] = "-" + a[0];
	const o = parseOpts(a, "fC"), f = o.f, file = o.v.f, dir = o.v.C ? abs(x, o.v.C) : x.s.cwd;
	if (f.c) {
		if (!file) {
			x.e("tar: Refusing to write archive contents to terminal (missing -f option?)\ntar: Error is not recoverable: exiting now\n");
			return 2;
		}
		const entries = {};
		let total = 0;
		for (const t of o.a) {
			const p = norm(t, dir);
			if (!getNode(x.w, x.h, p)) {
				x.e(`tar: ${t}: Cannot stat: No such file or directory\n`);
				continue;
			}
			walk(x, p, (q, n) => {
				const rel = t.replace(/\/$/, "") + q.slice(p.length);
				entries[rel + (n.t === "d" ? "/" : "")] = n.t === "d" ? {
					t: "d",
					m: n.m
				} : {
					t: "f",
					m: n.m,
					c: n.c,
					sz: n.sz
				};
				total += sizeOf(n);
				if (f.v) x.o(rel + (n.t === "d" ? "/" : "") + "\n");
			});
		}
		const out = abs(x, file);
		if (!canCreate(x, out, "tar", "open")) return 2;
		mkNode(x, out, {
			t: "f",
			m: modeFromUmask(x.s, false),
			c: "(tar archive)",
			sz: Math.round(f.z ? total / 3.2 : total + 10240),
			tar: entries
		});
		x.w._viz = {
			kind: "fs",
			path: parentOf(out)
		};
		return 0;
	}
	if (f.x || f.t) {
		if (!file) {
			x.e("tar: Refusing to read archive contents from terminal (missing -f option?)\n");
			return 2;
		}
		const n = getNode(x.w, x.h, abs(x, file));
		if (!n) {
			x.e(`tar: ${file}: Cannot open: No such file or directory\ntar: Error is not recoverable: exiting now\n`);
			return 2;
		}
		const ent = n.tar || {
			"shop/": {
				t: "d",
				m: "755"
			},
			"shop/app.py": {
				t: "f",
				m: "644",
				c: "# backup copy\n"
			},
			"shop/config.yaml": {
				t: "f",
				m: "644",
				c: "database:\n  host: db.internal\n"
			}
		};
		for (const [rel, e] of Object.entries(ent)) {
			if (f.t) {
				x.o((f.v ? (e.t === "d" ? "drwxr-xr-x" : "-rw-r--r--") + " deploy/deploy " + String(e.sz || (e.c || "").length).padStart(8) + " 2026-11-15 09:40 " : "") + rel + "\n");
				continue;
			}
			const p = norm(rel.replace(/\/$/, ""), dir);
			if (!getNode(x.w, x.h, parentOf(p))) continue;
			if (!getNode(x.w, x.h, p)) {
				if (!canCreate(x, p, "tar", "open")) return 2;
				mkNode(x, p, Object.assign({}, e));
			}
			if (f.v) x.o(rel + "\n");
		}
		x.w._viz = {
			kind: "fs",
			path: dir
		};
		return 0;
	}
	x.e("tar: You must specify one of the '-Acdtrux', '--delete' or '--test-label' options\nTry 'tar --help' or 'tar --usage' for more information.\n");
	return 2;
};
C.gzip = (x) => {
	const o = parseOpts(x.argv);
	for (const t of o.a) {
		const p = abs(x, t), n = getNode(x.w, x.h, p);
		if (!n) {
			x.e(`gzip: ${t}: No such file or directory\n`);
			return 1;
		}
		if (o.f.l) {
			x.o(`         compressed        uncompressed  ratio uncompressed_name\n${String(Math.round(sizeOf(n) / 4)).padStart(19)} ${String(sizeOf(n)).padStart(19)}  75.0% ${t}\n`);
			continue;
		}
		const rp = real(x.h, p);
		delete x.h.fs[rp];
		x.h.fs[rp + ".gz"] = Object.assign({}, n, {
			sz: Math.round(sizeOf(n) / 4),
			gz: n.c,
			c: "(gzip data)"
		});
		touched(x, rp + ".gz", "new");
	}
	x.w._viz = {
		kind: "fs",
		path: x.s.cwd
	};
	return 0;
};
C.gunzip = (x) => {
	for (const t of parseOpts(x.argv).a) {
		const p = abs(x, t), n = getNode(x.w, x.h, p);
		if (!n) {
			x.e(`gzip: ${t}: No such file or directory\n`);
			return 1;
		}
		const rp = real(x.h, p);
		delete x.h.fs[rp];
		x.h.fs[rp.replace(/\.gz$/, "")] = Object.assign({}, n, {
			c: n.gz || "",
			sz: void 0
		});
	}
	return 0;
};
C.zcat = (x) => {
	for (const t of x.argv) {
		const n = getNode(x.w, x.h, abs(x, t));
		if (n) x.o(n.gz || "");
	}
	return 0;
};
C.head = (x) => {
	const o = parseOpts(x.argv, "nc#"), nArg = o.v.n || o.v["#"] || "10", many = o.a.length > 1;
	return stdinOr(x, o.a, "head", (t, name) => {
		if (many) x.o(`==> ${name} <==\n`);
		if (o.v.c) {
			x.o(t.slice(0, +o.v.c));
			return;
		}
		const L = lines(t), n = +nArg;
		x.o((nArg.startsWith("-") ? L.slice(0, Math.max(0, L.length + n)) : L.slice(0, n)).map((l) => l + "\n").join(""));
	});
};
C.tail = (x) => {
	const o = parseOpts(x.argv, "nc#"), nArg = o.v.n || o.v["#"] || "10", many = o.a.length > 1;
	const code = stdinOr(x, o.a, "tail", (t, name) => {
		if (many) x.o(`==> ${name} <==\n`);
		const L = lines(t);
		x.o((nArg.startsWith("+") ? L.slice(+nArg.slice(1) - 1) : L.slice(-+nArg || L.length)).map((l) => l + "\n").join(""));
	});
	if ((o.f.f || o.f.F) && !code) x.e("[dojo] tail -f keeps waiting for new lines. In a real terminal press Ctrl-C to stop. (simulated: stopped)\n");
	return code;
};
C.wc = (x) => {
	const o = parseOpts(x.argv), f = Object.keys(o.f).length ? o.f : {
		l: 1,
		w: 1,
		c: 1
	};
	const tot = [
		0,
		0,
		0
	], rows = [];
	const code = stdinOr(x, o.a, "wc", (t, name) => {
		const r = [
			lines(t).length && (t.match(/\n/g) || []).length,
			(t.match(/\S+/g) || []).length,
			t.length
		];
		r.forEach((v, i) => tot[i] += v);
		rows.push([r, o.a.length ? name : ""]);
	});
	if (o.a.length > 1) rows.push([tot, "total"]);
	const one = rows.length === 1 && Object.keys(f).length === 1, wd = o.a.length ? Math.max(...rows.flatMap(([r]) => r).map((v) => String(v).length)) : 7;
	for (const [r, name] of rows) x.o([
		f.l && r[0],
		f.w && r[1],
		f.c && r[2],
		f.m && r[2]
	].filter((v) => v !== false && v !== void 0).map((v) => one ? String(v) : String(v).padStart(wd)).join(" ") + (name ? " " + name : "") + "\n");
	return code;
};
C.vi = C.vim = C.view = C.vim = (x) => {
	const t = x.argv.filter((a) => !a.startsWith("-") && !a.startsWith("+"))[0];
	if (x.notty) {
		x.e("Vim: Warning: Output is not to a terminal\n");
		return 1;
	}
	let text = "", exists = false, p = null, ro = x.name === "view";
	if (t) {
		p = abs(x, t);
		const n = getNode(x.w, x.h, p);
		if (n && n.t === "d") {
			x.e(`"${t}" is a directory\n`);
			return 1;
		}
		if (n) {
			if (!can(x.h, x.u, n, "r") || !reach(x.w, x.h, x.u, p)) {
				x.e(`"${t}" [Permission Denied]\n`);
				return 1;
			}
			text = n.c || "";
			exists = true;
			if (!can(x.h, x.u, n, "w")) ro = true;
		}
	}
	x.w._edit = {
		path: p,
		name: t || "",
		text,
		exists,
		ro,
		busybox: isBB(x)
	};
	return 0;
};
C.nano = (x) => {
	x.e("[dojo] nano is installed on real Ubuntu, but this simulator only ships vi.\nTry: vi " + (x.argv[0] || "notes.txt") + "   (i to type, Esc, then :wq to save)\n");
	return 1;
};
C.diff = (x) => {
	const o = parseOpts(x.argv);
	if (o.a.length < 2) {
		x.e("diff: missing operand\n");
		return 2;
	}
	const A = readF(x, o.a[0], "diff"), Bt = readF(x, o.a[1], "diff");
	if (A == null || Bt == null) return 2;
	if (A === Bt) return 0;
	const a = lines(A), b = lines(Bt);
	if (o.f.u) {
		x.o(`--- ${o.a[0]}\n+++ ${o.a[1]}\n@@ -1,${a.length} +1,${b.length} @@\n`);
		const set = new Set(b);
		a.forEach((l) => x.o((set.has(l) ? " " : "-") + l + "\n"));
		b.filter((l) => !a.includes(l)).forEach((l) => x.o("+" + l + "\n"));
		return 1;
	}
	a.forEach((l, i) => {
		if (b[i] !== l) x.o(`${i + 1}c${i + 1}\n< ${l}\n---\n> ${b[i] ?? ""}\n`);
	});
	if (b.length > a.length) x.o(`${a.length}a${a.length + 1},${b.length}\n` + b.slice(a.length).map((l) => "> " + l + "\n").join(""));
	return 1;
};
function bre(p, ext) {
	if (ext) return p;
	return p.replace(/\\([|+?(){}])|([|+?(){}])/g, (m, esc, lit) => esc ? esc : "\\" + lit);
}
C.grep = (x) => {
	const o = parseOpts(x.argv, "eABCmf", [
		"color",
		"colour",
		"include",
		"exclude"
	]), f = o.f;
	if (x.name === "egrep") f.E = true;
	if (x.name === "fgrep") f.F = true;
	const pats = o.v.e ? [].concat(o.v.e) : o.a.length ? [o.a.shift()] : null;
	if (!pats) {
		x.e(isBB(x) ? "BusyBox v1.36.1 multi-call binary.\n\nUsage: grep [-HhnlLoqvsrRiwFE] [-m N] [-A|B|C N] { PATTERN | -e PATTERN... | -f FILE... } [FILE]...\n" : "Usage: grep [OPTION]... PATTERNS [FILE]...\nTry 'grep --help' for more information.\n");
		return 2;
	}
	let rx;
	try {
		const src = pats.map((p) => f.F ? p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : bre(p, f.E || f.P)).join("|");
		rx = new RegExp(f.w ? "\\b(?:" + src + ")\\b" : f.x ? "^(?:" + src + ")$" : src, f.i ? "gi" : "g");
	} catch (e) {
		x.e(`grep: Invalid regular expression\n`);
		return 2;
	}
	const files = [];
	let recursive = f.r || f.R;
	if (recursive) for (const t of o.a.length ? o.a : ["."]) {
		const p = abs(x, t);
		walk(x, p, (q, n) => {
			if (n.t === "f" && !/^\/(proc|sys|dev)/.test(q) && (!o.L.include || globToRe(o.L.include).test(baseOf(q)))) files.push((t === "." ? "." : t.replace(/\/$/, "")) + q.slice(p.length) || t);
		});
	}
	else files.push(...o.a);
	const showName = (files.length > 1 || recursive) && !f.h || f.H;
	let matched = 0, code = 1;
	const A = +(o.v.A || o.v.C || 0), Bf = +(o.v.B || o.v.C || 0), max = o.v.m ? +o.v.m : Infinity;
	const err = stdinOr(Object.assign({}, x, { e: (t) => {
		if (!f.s) x.e(t);
	} }), files, "grep", (t, name) => {
		const L = lines(t);
		let cnt = 0, lastPrinted = -1, after = 0;
		const pre = (n) => showName ? name + (n ? ":" : "") : "";
		if (/\(binary\)|\(gzip data\)|^\(ELF/.test(t) && rx.test(t)) {
			rx.lastIndex = 0;
			if (!f.q && !f.c) x.o(`grep: ${name}: binary file matches\n`);
			code = 0;
			return;
		}
		for (let i = 0; i < L.length && cnt < max; i++) {
			rx.lastIndex = 0;
			if (rx.test(L[i]) !== !!f.v) {
				cnt++;
				matched++;
				code = 0;
				if (f.q || f.l || f.L || f.c) continue;
				if (Bf) for (let j = Math.max(lastPrinted + 1, i - Bf); j < i; j++) x.o((showName ? name + "-" : "") + (f.n ? j + 1 + "-" : "") + L[j] + "\n");
				if ((A || Bf) && lastPrinted >= 0 && i - lastPrinted > 1 + Bf) x.o("--\n");
				if (f.o && !f.v) {
					rx.lastIndex = 0;
					for (const m of L[i].matchAll(rx)) x.o(pre(1) + (f.n ? i + 1 + ":" : "") + m[0] + "\n");
				} else x.o(pre(1) + (f.n ? i + 1 + ":" : "") + L[i] + "\n");
				lastPrinted = i;
				after = A;
			} else if (after > 0 && !f.q && !f.c && !f.l) {
				x.o((showName ? name + "-" : "") + (f.n ? i + 1 + "-" : "") + L[i] + "\n");
				lastPrinted = i;
				after--;
			}
		}
		if (f.c) x.o(pre(1) + cnt + "\n");
		if (f.l && cnt) x.o(name + "\n");
		if (f.L && !cnt) x.o(name + "\n");
	});
	if (f.q) return matched ? 0 : err ? 2 : 1;
	return err && !matched ? 2 : code;
};
C.egrep = C.fgrep = C.grep;
function sedParse(script) {
	const cmds = [];
	let i = 0;
	const addr = () => {
		const s = script.slice(i);
		let m;
		if (m = /^(\d+)/.exec(s)) {
			i += m[0].length;
			return { n: +m[1] };
		}
		if (s[0] === "$") {
			i++;
			return { last: 1 };
		}
		if (s[0] === "/") {
			let j = 1, re = "";
			while (j < s.length && s[j] !== "/") {
				if (s[j] === "\\" && s[j + 1] === "/") {
					re += "/";
					j += 2;
					continue;
				}
				re += s[j++];
			}
			i += j + 1;
			return { re };
		}
		return null;
	};
	while (i < script.length) {
		while (/[\s;]/.test(script[i] || "")) i++;
		if (i >= script.length) break;
		const a1 = addr();
		let a2 = null;
		if (a1 && script[i] === ",") {
			i++;
			a2 = addr();
		}
		let neg = false;
		while (script[i] === " ") i++;
		if (script[i] === "!") {
			neg = true;
			i++;
		}
		const c = script[i++];
		if (c === "s" || c === "y") {
			const d = script[i++];
			const parts = [];
			let cur = "";
			while (i < script.length && parts.length < 2) {
				const ch = script[i];
				if (ch === "\\" && script[i + 1] === d) {
					cur += d;
					i += 2;
					continue;
				}
				if (ch === "\\" && script[i + 1] !== d) {
					cur += ch + script[i + 1];
					i += 2;
					continue;
				}
				if (ch === d) {
					parts.push(cur);
					cur = "";
					i++;
					continue;
				}
				cur += ch;
				i++;
			}
			let fl = "";
			while (i < script.length && /[gipI0-9w]/.test(script[i])) fl += script[i++];
			cmds.push({
				a1,
				a2,
				neg,
				c,
				pat: parts[0],
				rep: parts[1] || "",
				fl
			});
			continue;
		}
		if ("aic".includes(c)) {
			let t = script.slice(i).replace(/^\\?\s?/, "");
			t.indexOf(";");
			i = script.length;
			cmds.push({
				a1,
				a2,
				neg,
				c,
				text: t
			});
			continue;
		}
		if ("pdqPnN=".includes(c)) {
			cmds.push({
				a1,
				a2,
				neg,
				c
			});
			continue;
		}
		if (c === "{" || c === "}") continue;
		throw new Error(`-e expression #1, char ${i}: unknown command: \`${c}'`);
	}
	return cmds;
}
C.sed = (x) => {
	const o = parseOpts(x.argv, "ef", []), ext = o.f.E || o.f.r;
	const scripts = o.v.e ? [].concat(o.v.e) : o.a.length ? [o.a.shift()] : [];
	if (!scripts.length) {
		x.e("Usage: sed [OPTION]... {script-only-if-no-other-script} [input-file]...\n");
		return 1;
	}
	let cmds = [];
	try {
		for (const sc of scripts) cmds.push(...sedParse(sc));
	} catch (e) {
		x.e("sed: " + e.message + "\n");
		return 1;
	}
	const inPlace = o.f.i || o.L["in-place"] !== void 0;
	const process = (t) => {
		const L = lines(t), out = [];
		const range = cmds.map(() => false);
		for (let n = 0; n < L.length; n++) {
			let line = L[n], del = false, quit = false;
			const app = [];
			const match = (a, k) => a.n != null ? a.n === n + 1 : a.last ? n === L.length - 1 : a.re != null ? new RegExp(bre(a.re, ext)).test(line) : false;
			for (let k = 0; k < cmds.length && !del; k++) {
				const c = cmds[k];
				let on = true;
				if (c.a1 && c.a2) {
					if (!range[k]) {
						if (match(c.a1)) {
							range[k] = true;
							on = true;
							if (c.a2.n != null && c.a2.n <= n + 1) range[k] = false;
						} else on = false;
					} else {
						on = true;
						if (match(c.a2)) range[k] = false;
					}
				} else if (c.a1) on = match(c.a1);
				if (c.neg) on = !on;
				if (!on) continue;
				if (c.c === "s") {
					const fl = (c.fl.includes("g") ? "g" : "") + (c.fl.includes("i") || c.fl.includes("I") ? "i" : "");
					let rx;
					try {
						rx = new RegExp(bre(c.pat, ext), fl);
					} catch (e) {
						x.e("sed: -e expression #1: invalid regex\n");
						return null;
					}
					const before = line;
					line = line.replace(rx, (...g) => c.rep.replace(/\\(\d)|&|\\n|\\t|\\&/g, (s, d) => d !== void 0 ? g[+d] ?? "" : s === "&" ? g[0] : s === "\\n" ? "\n" : s === "\\t" ? "	" : "&"));
					if (c.fl.includes("p") && before !== line) out.push(line);
				} else if (c.c === "y") {
					const [a, b] = [c.pat, c.rep];
					line = [...line].map((ch) => a.includes(ch) ? b[a.indexOf(ch)] : ch).join("");
				} else if (c.c === "p") out.push(line);
				else if (c.c === "d") del = true;
				else if (c.c === "q") quit = true;
				else if (c.c === "=") out.push(String(n + 1));
				else if (c.c === "a") app.push(c.text);
				else if (c.c === "i") out.push(c.text);
				else if (c.c === "c") {
					out.push(c.text);
					del = true;
				}
			}
			if (!del && !o.f.n) out.push(line);
			out.push(...app);
			if (quit) break;
		}
		return out.map((l) => l + "\n").join("");
	};
	if (inPlace) {
		let code = 0;
		for (const t of o.a) {
			const p = abs(x, t), n = getNode(x.w, x.h, p);
			if (!n) {
				x.e(`sed: can't read ${t}: No such file or directory\n`);
				code = 2;
				continue;
			}
			const dir = getNode(x.w, x.h, parentOf(p));
			if (!can(x.h, x.u, n, "r") || !can(x.h, x.u, dir, "w")) {
				x.e(`sed: couldn't open temporary file ${parentOf(t) === "/" ? "" : t.includes("/") ? parentOf(t) + "/" : "./"}sedAbC12x: Permission denied\n`);
				x.w._viz = {
					kind: "perm",
					path: parentOf(real(x.h, p)),
					denied: "w"
				};
				code = 4;
				continue;
			}
			const r = process(n.c || "");
			if (r == null) return 1;
			n.c = r;
			n.d = 0;
			touched(x, real(x.h, p), "write");
		}
		x.w._viz = {
			kind: "fs",
			path: o.a[0] ? parentOf(abs(x, o.a[0])) : x.s.cwd,
			file: o.a[0] ? real(x.h, abs(x, o.a[0])) : null
		};
		return code;
	}
	let code = stdinOr(x, o.a, "sed", (t) => {
		const r = process(t);
		if (r != null) x.o(r);
	});
	if (code) x.e("");
	return code ? 2 : 0;
};
function awkLex(src) {
	const T = [];
	let i = 0, lastSig = null;
	const opnd = () => !lastSig || /^(op|\(|,|\{|;|nl|kw)$/.test(lastSig.t) && !(lastSig.t === "kw" && /^(getline)$/.test(lastSig.v));
	while (i < src.length) {
		const c = src[i];
		if (c === " " || c === "	") {
			i++;
			continue;
		}
		if (c === "\\" && src[i + 1] === "\n") {
			i += 2;
			continue;
		}
		if (c === "#") {
			while (i < src.length && src[i] !== "\n") i++;
			continue;
		}
		if (c === "\n") {
			T.push(lastSig = { t: "nl" });
			i++;
			continue;
		}
		if (c === "\"") {
			let j = i + 1, s = "";
			while (j < src.length && src[j] !== "\"") {
				if (src[j] === "\\") {
					const n = src[j + 1];
					s += n === "n" ? "\n" : n === "t" ? "	" : n === "\"" ? "\"" : n === "\\" ? "\\" : n === "/" ? "/" : "\\" + n;
					j += 2;
					continue;
				}
				s += src[j++];
			}
			T.push(lastSig = {
				t: "str",
				v: s
			});
			i = j + 1;
			continue;
		}
		if (c === "/" && opnd()) {
			let j = i + 1, s = "";
			while (j < src.length && src[j] !== "/") {
				if (src[j] === "\\" && src[j + 1] === "/") {
					s += "/";
					j += 2;
					continue;
				}
				s += src[j++];
			}
			T.push(lastSig = {
				t: "re",
				v: s
			});
			i = j + 1;
			continue;
		}
		let m;
		if (m = /^\d+(\.\d+)?([eE][-+]?\d+)?/.exec(src.slice(i))) {
			T.push(lastSig = {
				t: "num",
				v: +m[0]
			});
			i += m[0].length;
			continue;
		}
		if (m = /^[A-Za-z_]\w*/.exec(src.slice(i))) {
			const w = m[0];
			T.push(lastSig = /^(BEGIN|END|print|printf|if|else|for|while|do|next|exit|in|delete|getline|return|function|break|continue)$/.test(w) ? {
				t: "kw",
				v: w
			} : {
				t: "name",
				v: w
			});
			i += w.length;
			continue;
		}
		if (m = /^(\+\+|--|\+=|-=|\*=|\/=|%=|\^=|==|!=|<=|>=|&&|\|\||!~|>>|[-+*\/%^<>=!~?:$(){}\[\],;|])/.exec(src.slice(i))) {
			const v = m[0];
			T.push(lastSig = {
				t: "(){}[],;".includes(v) && v.length === 1 ? v : "op",
				v
			});
			i += v.length;
			continue;
		}
		throw new Error(`syntax error at source line 1: unexpected '${c}'`);
	}
	return T;
}
function awkParse(T) {
	let i = 0;
	const pk = (o = 0) => T[i + o], is = (t, v) => T[i] && T[i].t === t && (v === void 0 || T[i].v === v), eat = (t, v) => {
		if (!is(t, v)) throw new Error(`syntax error at source line 1 near '${T[i] ? T[i].v ?? T[i].t : "end"}'`);
		return T[i++];
	};
	const nls = () => {
		while (is("nl") || is(";")) i++;
	};
	const items = [];
	function block() {
		eat("{");
		const b = [];
		nls();
		while (!is("}")) {
			b.push(stmt());
			nls();
		}
		eat("}");
		return b;
	}
	function simpleEnd() {
		if (is(";") || is("nl")) i++;
	}
	function stmt() {
		if (is("{")) return {
			k: "blk",
			b: block()
		};
		if (is("kw", "if")) {
			i++;
			eat("(");
			const c = expr();
			eat(")");
			nls();
			const t = stmt();
			let e = null;
			const save = i;
			nls();
			if (is("kw", "else")) {
				i++;
				nls();
				e = stmt();
			} else i = save;
			return {
				k: "if",
				c,
				t,
				e
			};
		}
		if (is("kw", "while")) {
			i++;
			eat("(");
			const c = expr();
			eat(")");
			nls();
			return {
				k: "while",
				c,
				b: stmt()
			};
		}
		if (is("kw", "for")) {
			i++;
			eat("(");
			if (is("name") && pk(1) && pk(1).t === "kw" && pk(1).v === "in") {
				const v = T[i].v;
				i += 2;
				const arr = eat("name").v;
				eat(")");
				nls();
				return {
					k: "forin",
					v,
					arr,
					b: stmt()
				};
			}
			const a = is(";") ? null : expr();
			eat(";");
			const c = is(";") ? null : expr();
			eat(";");
			const s = is(")") ? null : expr();
			eat(")");
			nls();
			return {
				k: "for",
				a,
				c,
				s,
				b: stmt()
			};
		}
		if (is("kw", "next")) {
			i++;
			simpleEnd();
			return { k: "next" };
		}
		if (is("kw", "exit")) {
			i++;
			const e = is("}") || is(";") || is("nl") ? null : expr();
			simpleEnd();
			return {
				k: "exit",
				e
			};
		}
		if (is("kw", "break") || is("kw", "continue")) {
			const k = T[i++].v;
			simpleEnd();
			return { k };
		}
		if (is("kw", "delete")) {
			i++;
			const n = eat("name").v;
			let key = null;
			if (is("[")) {
				i++;
				key = expr();
				eat("]");
			}
			simpleEnd();
			return {
				k: "del",
				n,
				key
			};
		}
		if (is("kw", "print") || is("kw", "printf")) {
			const kind = T[i++].v;
			const args = [];
			let paren = false;
			if (is("(")) {
				const save = i;
				try {
					i++;
					const l = [expr(true)];
					while (is(",")) {
						i++;
						l.push(expr(true));
					}
					eat(")");
					if (is("}") || is(";") || is("nl") || is("op", ">") || is("op", ">>") || is("op", "|") || !T[i]) {
						args.push(...l);
						paren = true;
					} else i = save;
				} catch (e) {
					i = save;
				}
			}
			if (!paren && !(is("}") || is(";") || is("nl") || !T[i])) {
				args.push(expr(true));
				while (is(",")) {
					i++;
					args.push(expr(true));
				}
			}
			let redir = null;
			if (is("op", ">") || is("op", ">>")) redir = {
				op: T[i++].v,
				e: primary()
			};
			simpleEnd();
			return {
				k: kind,
				args,
				redir
			};
		}
		const e = expr();
		simpleEnd();
		return {
			k: "expr",
			e
		};
	}
	function expr(noGt) {
		return ternary(noGt);
	}
	function ternary(noGt) {
		const c = or(noGt);
		if (is("op", "?")) {
			i++;
			const a = ternary(noGt);
			eat("op", ":");
			return {
				k: "?:",
				c,
				a,
				b: ternary(noGt)
			};
		}
		return c;
	}
	function or(n) {
		let l = and(n);
		while (is("op", "||")) {
			i++;
			nlsSoft();
			l = {
				k: "bin",
				op: "||",
				l,
				r: and(n)
			};
		}
		return l;
	}
	function and(n) {
		let l = inop(n);
		while (is("op", "&&")) {
			i++;
			nlsSoft();
			l = {
				k: "bin",
				op: "&&",
				l,
				r: inop(n)
			};
		}
		return l;
	}
	function nlsSoft() {
		while (is("nl")) i++;
	}
	function inop(n) {
		let l = match(n);
		while (is("kw", "in")) {
			i++;
			l = {
				k: "in",
				key: l,
				arr: eat("name").v
			};
		}
		return l;
	}
	function match(n) {
		let l = cmp(n);
		while (is("op", "~") || is("op", "!~")) l = {
			k: "bin",
			op: T[i++].v,
			l,
			r: cmp(n)
		};
		return l;
	}
	function cmp(n) {
		let l = concat(n);
		while (is("op", "<") || is("op", "<=") || is("op", ">=") || is("op", "==") || is("op", "!=") || !n && is("op", ">")) l = {
			k: "bin",
			op: T[i++].v,
			l,
			r: concat(n)
		};
		return l;
	}
	function startsOperand() {
		const t = T[i];
		if (!t) return false;
		return t.t === "num" || t.t === "str" || t.t === "name" || t.t === "(" || t.t === "op" && (t.v === "$" || t.v === "!" || t.v === "-" || t.v === "++" || t.v === "--") || t.t === "re";
	}
	function concat(n) {
		let l = add();
		while (startsOperand() && !is("op", "-") && !is("kw", "in")) l = {
			k: "cat",
			l,
			r: add()
		};
		return l;
	}
	function add() {
		let l = mul();
		while (is("op", "+") || is("op", "-")) l = {
			k: "bin",
			op: T[i++].v,
			l,
			r: mul()
		};
		return l;
	}
	function mul() {
		let l = unary();
		while (is("op", "*") || is("op", "/") || is("op", "%")) l = {
			k: "bin",
			op: T[i++].v,
			l,
			r: unary()
		};
		return l;
	}
	function unary() {
		if (is("op", "!")) {
			i++;
			return {
				k: "not",
				e: unary()
			};
		}
		if (is("op", "-")) {
			i++;
			return {
				k: "neg",
				e: unary()
			};
		}
		if (is("op", "+")) {
			i++;
			return {
				k: "num",
				e: unary()
			};
		}
		return pow();
	}
	function pow() {
		const l = post();
		if (is("op", "^")) {
			i++;
			return {
				k: "bin",
				op: "^",
				l,
				r: unary()
			};
		}
		return l;
	}
	function post() {
		if (is("op", "++") || is("op", "--")) return {
			k: "pre",
			op: T[i++].v,
			e: post()
		};
		let e = primary();
		if (is("op", "++") || is("op", "--")) return {
			k: "post",
			op: T[i++].v,
			e
		};
		if (T[i] && T[i].t === "op" && /^[-+*\/%^]?=$/.test(T[i].v) && T[i].v !== "==" && (e.k === "var" || e.k === "idx" || e.k === "fld")) return {
			k: "asg",
			op: T[i++].v,
			l: e,
			r: ternary()
		};
		return e;
	}
	function primary() {
		const t = T[i];
		if (!t) throw new Error("syntax error at source line 1: unexpected end");
		if (t.t === "num") {
			i++;
			return {
				k: "lit",
				v: t.v
			};
		}
		if (t.t === "str") {
			i++;
			return {
				k: "lit",
				v: t.v
			};
		}
		if (t.t === "re") {
			i++;
			return {
				k: "re",
				v: t.v
			};
		}
		if (t.t === "(") {
			i++;
			const e = expr();
			eat(")");
			return e;
		}
		if (t.t === "op" && t.v === "$") {
			i++;
			return {
				k: "fld",
				e: is("(") ? primary() : is("num") ? {
					k: "lit",
					v: T[i++].v
				} : is("name") ? {
					k: "var",
					n: T[i++].v
				} : primary()
			};
		}
		if (t.t === "name") {
			i++;
			if (is("(") && T[i - 1]) {
				i++;
				const args = [];
				if (!is(")")) {
					args.push(expr());
					while (is(",")) {
						i++;
						args.push(expr());
					}
				}
				eat(")");
				return {
					k: "call",
					n: t.v,
					args
				};
			}
			if (is("[")) {
				i++;
				const k = [expr()];
				while (is(",")) {
					i++;
					k.push(expr());
				}
				eat("]");
				return {
					k: "idx",
					n: t.v,
					key: k
				};
			}
			return {
				k: "var",
				n: t.v
			};
		}
		if (t.t === "kw" && t.v === "getline") {
			i++;
			return {
				k: "lit",
				v: 0
			};
		}
		throw new Error(`syntax error at source line 1 near '${t.v ?? t.t}'`);
	}
	nls();
	while (i < T.length) {
		if (is("kw", "BEGIN")) {
			i++;
			nls();
			items.push({
				when: "BEGIN",
				b: block()
			});
		} else if (is("kw", "END")) {
			i++;
			nls();
			items.push({
				when: "END",
				b: block()
			});
		} else if (is("{")) items.push({ b: block() });
		else {
			const p = expr();
			let p2 = null;
			if (is(",")) {
				i++;
				p2 = expr();
			}
			items.push({
				p,
				p2,
				b: is("{") ? block() : null
			});
		}
		nls();
	}
	return items;
}
function awkRun(prog, text, x, vars) {
	const isNum = (v) => typeof v === "number" || typeof v === "string" && /^\s*[-+]?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?\s*$/.test(v);
	const num = (v) => typeof v === "number" ? v : parseFloat(v) || 0;
	const str = (v) => typeof v === "number" ? Number.isInteger(v) ? String(v) : String(+v.toPrecision(6)) : v == null ? "" : String(v);
	const V = Object.assign({
		NR: 0,
		NF: 0,
		FS: " ",
		OFS: " ",
		ORS: "\n",
		RS: "\n",
		SUBSEP: "",
		FILENAME: ""
	}, vars), A = {};
	let F = [""], out = "";
	const files = {};
	const split = (s, fs) => fs === " " ? s.trim().split(/[ \t\n]+/).filter(Boolean) : fs.length === 1 && fs !== "\\" ? s.split(fs) : s.split(new RegExp(fs));
	const setRec = (s) => {
		F = [s].concat(s === "" ? [] : split(s, V.FS));
		V.NF = F.length - 1;
	};
	const rebuild = () => {
		F[0] = F.slice(1).join(V.OFS);
	};
	const NEXT = {}, EXIT = {}, BRK = {}, CNT = {};
	let exitCode = 0;
	function get(e) {
		switch (e.k) {
			case "lit": return e.v;
			case "re": return new RegExp(e.v).test(F[0]) ? 1 : 0;
			case "var": return V[e.n] !== void 0 ? V[e.n] : "";
			case "fld": {
				const n = num(get(e.e));
				return n === 0 ? F[0] : F[n] !== void 0 ? F[n] : "";
			}
			case "idx": {
				const k = e.key.map(get).map(str).join(V.SUBSEP);
				const a = A[e.n] = A[e.n] || {};
				if (!(k in a)) a[k] = "";
				return a[k];
			}
			case "in": {
				const k = str(get(e.key));
				return A[e.arr] && k in A[e.arr] ? 1 : 0;
			}
			case "cat": return str(get(e.l)) + str(get(e.r));
			case "not": return truthy(get(e.e)) ? 0 : 1;
			case "neg": return -num(get(e.e));
			case "num": return num(get(e.e));
			case "?:": return truthy(get(e.c)) ? get(e.a) : get(e.b);
			case "pre":
			case "post": {
				const old = num(get(e.e)), nv = old + (e.op === "++" ? 1 : -1);
				set(e.e, nv);
				return e.k === "pre" ? nv : old;
			}
			case "asg": {
				let v = get(e.r);
				if (e.op !== "=") {
					const l = num(get(e.l)), r = num(v);
					v = e.op === "+=" ? l + r : e.op === "-=" ? l - r : e.op === "*=" ? l * r : e.op === "/=" ? l / r : e.op === "%=" ? l % r : Math.pow(l, r);
				}
				set(e.l, v);
				return v;
			}
			case "bin": {
				if (e.op === "&&") return truthy(get(e.l)) && truthy(get(e.r)) ? 1 : 0;
				if (e.op === "||") return truthy(get(e.l)) || truthy(get(e.r)) ? 1 : 0;
				if (e.op === "~" || e.op === "!~") {
					const r = e.r.k === "re" ? e.r.v : str(get(e.r));
					const m = new RegExp(r).test(str(get(e.l)));
					return e.op === "~" === m ? 1 : 0;
				}
				const l = get(e.l), r = get(e.r);
				if ([
					"<",
					"<=",
					">",
					">=",
					"==",
					"!="
				].includes(e.op)) {
					const both = isNum(l) && isNum(r);
					const a = both ? num(l) : str(l), b = both ? num(r) : str(r);
					return {
						"<": a < b,
						"<=": a <= b,
						">": a > b,
						">=": a >= b,
						"==": a === b,
						"!=": a !== b
					}[e.op] ? 1 : 0;
				}
				const a = num(l), b = num(r);
				return e.op === "+" ? a + b : e.op === "-" ? a - b : e.op === "*" ? a * b : e.op === "/" ? b === 0 ? (() => {
					throw new Error("division by zero");
				})() : a / b : e.op === "%" ? a % b : Math.pow(a, b);
			}
			case "call": return call(e);
		}
		return "";
	}
	function set(e, v) {
		if (e.k === "var") {
			V[e.n] = v;
			if (e.n === "NF") {
				F.length = num(v) + 1;
				rebuild();
			}
		} else if (e.k === "idx") (A[e.n] = A[e.n] || {})[e.key.map(get).map(str).join(V.SUBSEP)] = v;
		else if (e.k === "fld") {
			const n = num(get(e.e));
			if (n === 0) setRec(str(v));
			else {
				while (F.length <= n) F.push("");
				F[n] = str(v);
				V.NF = F.length - 1;
				rebuild();
			}
		}
	}
	const truthy = (v) => typeof v === "number" ? v !== 0 : isNum(v) && v !== "" ? num(v) !== 0 : v !== "";
	function call(e) {
		const a = e.args;
		switch (e.n) {
			case "length": return a.length ? a[0].k === "var" && A[a[0].n] ? Object.keys(A[a[0].n]).length : str(get(a[0])).length : F[0].length;
			case "substr": {
				const s = str(get(a[0])), st = Math.round(num(get(a[1]))), ln = a[2] ? Math.round(num(get(a[2]))) : Infinity;
				const from = Math.max(st, 1), to = st + ln;
				return s.slice(from - 1, Math.max(from - 1, to - 1));
			}
			case "index": return str(get(a[0])).indexOf(str(get(a[1]))) + 1;
			case "split": {
				const parts = split(str(get(a[0])), a[2] ? a[2].k === "re" ? a[2].v : str(get(a[2])) : V.FS);
				A[a[1].n] = {};
				parts.forEach((p, k) => A[a[1].n][k + 1] = p);
				return parts.length;
			}
			case "sub":
			case "gsub": {
				const r = a[0].k === "re" ? a[0].v : str(get(a[0])), rep = str(get(a[1])), tgt = a[2] || {
					k: "fld",
					e: {
						k: "lit",
						v: 0
					}
				};
				let n = 0;
				set(tgt, str(get(tgt)).replace(new RegExp(r, e.n === "gsub" ? "g" : ""), (m) => {
					n++;
					return rep.replace(/\\&/g, "").replace(/&/g, m).replace(/\u0001/g, "&");
				}));
				return n;
			}
			case "match": {
				const m = new RegExp(a[1].k === "re" ? a[1].v : str(get(a[1]))).exec(str(get(a[0])));
				V.RSTART = m ? m.index + 1 : 0;
				V.RLENGTH = m ? m[0].length : -1;
				return V.RSTART;
			}
			case "tolower": return str(get(a[0])).toLowerCase();
			case "toupper": return str(get(a[0])).toUpperCase();
			case "int": return Math.trunc(num(get(a[0])));
			case "sqrt": return Math.sqrt(num(get(a[0])));
			case "log": return Math.log(num(get(a[0])));
			case "exp": return Math.exp(num(get(a[0])));
			case "rand": return Math.random();
			case "srand": return 0;
			case "sprintf": return fmtPrintf(str(get(a[0])).replace(/\\/g, "\\\\"), a.slice(1).map((z) => str(get(z))));
			case "system": return invoke([
				"sh",
				"-c",
				str(get(a[0]))
			], x);
			case "strftime": return new Date(WORLD.NOW).toISOString();
		}
		throw new Error(`calling undefined function ${e.n}`);
	}
	const emit = (s, redir) => {
		if (redir) {
			const fn = str(get(redir.e));
			files[fn] = files[fn] || (redir.op === ">>" ? null : "");
			files[fn] = (files[fn] || "") + s;
		} else out += s;
	};
	function exec(b) {
		for (const s of b) switch (s.k) {
			case "blk":
				exec(s.b);
				break;
			case "expr":
				get(s.e);
				break;
			case "print":
				emit((s.args.length ? s.args.map((z) => {
					const v = get(z);
					return typeof v === "number" ? str(v) : str(v);
				}).join(V.OFS) : F[0]) + V.ORS, s.redir);
				break;
			case "printf": {
				const [f0, ...rest] = s.args.map(get).map(str);
				emit(fmtPrintf(f0.replace(/\\/g, "\\\\"), rest), s.redir);
				break;
			}
			case "if":
				if (truthy(get(s.c))) exec([s.t]);
				else if (s.e) exec([s.e]);
				break;
			case "while": {
				let g = 0;
				while (truthy(get(s.c)) && g++ < 1e5) try {
					exec([s.b]);
				} catch (er) {
					if (er === BRK) break;
					if (er !== CNT) throw er;
				}
				break;
			}
			case "for": {
				if (s.a) get(s.a);
				let g = 0;
				while ((!s.c || truthy(get(s.c))) && g++ < 1e5) {
					try {
						exec([s.b]);
					} catch (er) {
						if (er === BRK) break;
						if (er !== CNT) throw er;
					}
					if (s.s) get(s.s);
				}
				break;
			}
			case "forin":
				for (const k of Object.keys(A[s.arr] || {})) {
					V[s.v] = k;
					try {
						exec([s.b]);
					} catch (er) {
						if (er === BRK) break;
						if (er !== CNT) throw er;
					}
				}
				break;
			case "next": throw NEXT;
			case "exit":
				exitCode = s.e ? num(get(s.e)) : 0;
				throw EXIT;
			case "break": throw BRK;
			case "continue": throw CNT;
			case "del": if (s.key) delete (A[s.n] || {})[str(get(s.key))];
			else A[s.n] = {};
		}
	}
	let done = false;
	try {
		for (const it of prog.filter((p) => p.when === "BEGIN")) exec(it.b);
	} catch (er) {
		if (er === EXIT) done = true;
		else throw er;
	}
	const inRange = prog.map(() => false);
	if (!done && prog.some((p) => !p.when)) {
		const recs = lines(text);
		try {
			for (const r of recs) {
				V.NR++;
				V.FNR = V.NR;
				setRec(r);
				try {
					prog.forEach((it, k) => {
						if (it.when) return;
						let ok;
						if (it.p2) {
							if (!inRange[k]) {
								ok = truthy(get(it.p));
								if (ok) inRange[k] = !truthy(get(it.p2));
							} else {
								ok = true;
								if (truthy(get(it.p2))) inRange[k] = false;
							}
						} else ok = !it.p || truthy(get(it.p));
						if (ok) {
							if (it.b) exec(it.b);
							else out += F[0] + V.ORS;
						}
					});
				} catch (er) {
					if (er !== NEXT) throw er;
				}
			}
		} catch (er) {
			if (er === EXIT) done = true;
			else throw er;
		}
	}
	try {
		for (const it of prog.filter((p) => p.when === "END")) exec(it.b);
	} catch (er) {
		if (er !== EXIT) throw er;
	}
	return {
		out,
		files,
		code: exitCode
	};
}
C.awk = C.gawk = C.mawk = (x) => {
	const o = parseOpts(x.argv, "Fvf");
	const vars = {};
	if (o.v.F) vars.FS = o.v.F === "t" ? "	" : o.v.F.replace(/^\\t$/, "	");
	for (const a of [].concat(o.v.v || [])) {
		const i = a.indexOf("=");
		vars[a.slice(0, i)] = a.slice(i + 1);
	}
	x.argv.forEach((a, i) => {
		if (a === "-v" && x.argv[i + 1]) {
			const s = x.argv[i + 1], k = s.indexOf("=");
			vars[s.slice(0, k)] = s.slice(k + 1);
		}
	});
	const src = o.a.shift();
	if (src == null) {
		x.e("usage: awk [-F fs][-v var=value][prog | -f progfile][file ...]\n");
		return 2;
	}
	let prog;
	try {
		prog = awkParse(awkLex(src));
	} catch (e) {
		x.e(`awk: ${e.message}\n awk: ${src.length > 40 ? src.slice(0, 40) + "…" : src}\n`);
		return 2;
	}
	let text = "";
	const code = stdinOr(x, o.a, "awk", (t) => {
		text += t;
	});
	try {
		const r = awkRun(prog, text, x, vars);
		x.o(r.out);
		for (const [fn, buf] of Object.entries(r.files)) {
			if (fn === "/dev/stderr") {
				x.e(buf);
				continue;
			}
			const p = abs(x, fn);
			let n = getNode(x.w, x.h, p);
			if (!n) {
				if (!canCreate(x, p, "awk", "open")) continue;
				mkNode(x, p, {
					t: "f",
					m: modeFromUmask(x.s, false),
					c: ""
				});
				n = getNode(x.w, x.h, p);
			}
			n.c = buf;
		}
		return code ? 2 : r.code;
	} catch (e) {
		x.e(`awk: ${e.message}\n`);
		return 2;
	}
};
function fieldList(spec) {
	return spec.split(",").map((r) => {
		const m = /^(\d*)-(\d*)$/.exec(r);
		return m ? [m[1] ? +m[1] : 1, m[2] ? +m[2] : Infinity] : [+r, +r];
	});
}
C.cut = (x) => {
	const o = parseOpts(x.argv, "dfcb");
	const d = o.v.d != null ? o.v.d : "	";
	if (!o.v.f && !o.v.c && !o.v.b) {
		x.e("cut: you must specify a list of bytes, characters, or fields\n");
		return 1;
	}
	const ranges = fieldList(o.v.f || o.v.c || o.v.b), inR = (i) => ranges.some(([a, b]) => i >= a && i <= b);
	return stdinOr(x, o.a, "cut", (t) => {
		for (const l of lines(t)) if (o.v.f) {
			if (!l.includes(d)) {
				if (!o.f.s) x.o(l + "\n");
				continue;
			}
			x.o(l.split(d).filter((_, i) => inR(i + 1)).join(d) + "\n");
		} else x.o([...l].filter((_, i) => inR(i + 1)).join("") + "\n");
	});
};
function hnum(s) {
	const m = /^\s*([\d.]+)\s*([KMGT]?)/i.exec(s);
	return m ? parseFloat(m[1]) * Math.pow(1024, " KMGT".indexOf((m[2] || " ").toUpperCase())) : 0;
}
C.sort = (x) => {
	const o = parseOpts(x.argv, "ktTo", ["key", "field-separator"]), f = o.f;
	const kspec = o.v.k || o.L.key, sep = o.v.t || o.L["field-separator"];
	let all = "";
	const code = stdinOr(x, o.a, "sort", (t) => {
		all += t;
	});
	let L = lines(all);
	const keyOf = (l) => {
		if (!kspec) return l;
		const [a, b] = kspec.split(",");
		const fa = parseInt(a), fb = b ? parseInt(b) : null;
		const parts = sep ? l.split(sep) : l.trim().split(/\s+/);
		return (fb ? parts.slice(fa - 1, fb) : parts.slice(fa - 1)).join(sep || " ");
	};
	const kn = (kspec || "").replace(/[\d,]/g, "");
	const num = f.n || /n/.test(kn), hum = f.h || /h/.test(kn), rev = f.r || /r/.test(kn);
	L = L.map((l, i) => ({
		l,
		k: keyOf(l),
		i
	}));
	L.sort((a, b) => {
		let r;
		if (hum) r = hnum(a.k) - hnum(b.k);
		else if (num) r = (parseFloat(a.k) || 0) - (parseFloat(b.k) || 0);
		else {
			const A = f.f ? a.k.toLowerCase() : a.k, Bk = f.f ? b.k.toLowerCase() : b.k;
			r = A < Bk ? -1 : A > Bk ? 1 : 0;
		}
		if (r === 0 && !f.s) r = a.l < b.l ? -1 : a.l > b.l ? 1 : 0;
		return rev ? -r : r;
	});
	let out = L.map((e) => e.l);
	if (f.u) out = out.filter((l, i) => i === 0 || (num ? parseFloat(keyOf(l)) !== parseFloat(keyOf(out[i - 1])) : keyOf(l) !== keyOf(out[i - 1])));
	x.o(out.map((l) => l + "\n").join(""));
	return code;
};
C.uniq = (x) => {
	const o = parseOpts(x.argv), f = o.f;
	let all = "";
	const code = stdinOr(x, o.a.slice(0, 1), "uniq", (t) => {
		all += t;
	});
	const L = lines(all), groups = [];
	for (const l of L) {
		const g = groups[groups.length - 1];
		if (g && (f.i ? g.l.toLowerCase() === l.toLowerCase() : g.l === l)) g.n++;
		else groups.push({
			l,
			n: 1
		});
	}
	x.o(groups.filter((g) => f.d ? g.n > 1 : f.u ? g.n === 1 : true).map((g) => (f.c ? String(g.n).padStart(7) + " " : "") + g.l + "\n").join(""));
	return code;
};
function trSet(s) {
	s = s.replace(/\[:upper:\]/g, "A-Z").replace(/\[:lower:\]/g, "a-z").replace(/\[:digit:\]/g, "0-9").replace(/\[:space:\]/g, " 	\n\r").replace(/\[:alpha:\]/g, "A-Za-z").replace(/\[:alnum:\]/g, "A-Za-z0-9").replace(/\[:punct:\]/g, "!-/:-@[-`{-~");
	s = unescape(s);
	const out = [];
	for (let i = 0; i < s.length; i++) if (s[i + 1] === "-" && s[i + 2]) {
		for (let c = s.charCodeAt(i); c <= s.charCodeAt(i + 2); c++) out.push(String.fromCharCode(c));
		i += 2;
	} else out.push(s[i]);
	return out;
}
C.tr = (x) => {
	const o = parseOpts(x.argv);
	const [a, b] = o.a;
	if (!a) {
		x.e("tr: missing operand\n");
		return 1;
	}
	const A = trSet(a), Bs = b ? trSet(b) : [];
	let t = x.in ? x.in.s : "";
	if (x.in) x.in.s = "";
	let out = "";
	if (o.f.d) {
		const del = new Set(A);
		out = [...t].filter((c) => o.f.c ? del.has(c) || c === "\n" : !del.has(c)).join("");
	} else if (b) out = [...t].map((c) => {
		const i = A.indexOf(c);
		return i < 0 ? c : Bs[Math.min(i, Bs.length - 1)];
	}).join("");
	else out = t;
	if (o.f.s) {
		const sq = new Set(b ? Bs : A);
		out = out.replace(/(.)\1+/g, (m, c) => sq.has(c) ? c : m);
	}
	x.o(out);
	return 0;
};
C.tee = (x) => {
	const o = parseOpts(x.argv), t = x.in ? x.in.s : "";
	if (x.in) x.in.s = "";
	let code = 0;
	for (const fn of o.a) {
		const p = abs(x, fn);
		let n = getNode(x.w, x.h, p);
		if (n ? !can(x.h, x.u, n, "w") : !getNode(x.w, x.h, parentOf(p)) || !can(x.h, x.u, getNode(x.w, x.h, parentOf(p)), "w")) {
			x.e(`tee: ${fn}: Permission denied\n`);
			x.w._viz = {
				kind: "perm",
				path: real(x.h, n ? p : parentOf(p)),
				denied: "w"
			};
			code = 1;
			continue;
		}
		if (!n) {
			mkNode(x, p, {
				t: "f",
				m: modeFromUmask(x.s, false),
				c: ""
			});
			n = getNode(x.w, x.h, p);
		}
		n.c = o.f.a ? (n.c || "") + t : t;
		n.d = 0;
		touched(x, real(x.h, p), "write");
	}
	x.o(t);
	return code;
};
C.xargs = (x) => {
	const o = {
		f: {},
		v: {}
	};
	let i = 0;
	for (; i < x.argv.length && x.argv[i].startsWith("-"); i++) {
		const a = x.argv[i], k = a[1];
		if ("nIPL".includes(k)) o.v[k] = a.length > 2 ? a.slice(2) : x.argv[++i];
		else for (const c of a.slice(1)) o.f[c] = true;
	}
	const cmd = i < x.argv.length ? x.argv.slice(i) : ["echo"];
	const input = x.in ? x.in.s : "";
	if (x.in) x.in.s = "";
	const items = o.f["0"] ? input.split("\0").filter(Boolean) : o.v.I ? lines(input) : (input.match(/"[^"]*"|'[^']*'|\S+/g) || []).map((s) => s.replace(/^["']|["']$/g, ""));
	if (!items.length && (o.f.r || x.h.flavor === "busybox")) return 0;
	let code = 0;
	const run1 = (args) => {
		if (o.f.t || o.f.p) x.e(args.join(" ") + "\n");
		if (invoke(args, Object.assign({}, x, {
			stage: null,
			io: {
				in: { s: "" },
				put: x.io.put
			}
		}))) code = 123;
	};
	if (o.v.I) for (const it of items) run1(cmd.map((t) => t.split(o.v.I).join(it)));
	else if (o.v.n || o.v.L) {
		const n = +(o.v.n || o.v.L);
		for (let i = 0; i < items.length; i += n) run1(cmd.concat(items.slice(i, i + n)));
	} else run1(cmd.concat(items));
	return code;
};
C.rev = (x) => stdinOr(x, x.argv, "rev", (t) => x.o(lines(t).map((l) => [...l].reverse().join("") + "\n").join("")));
C.nl = (x) => {
	let n = 0;
	return stdinOr(x, x.argv.filter((a) => !a.startsWith("-")), "nl", (t) => x.o(lines(t).map((l) => l.trim() ? String(++n).padStart(6) + "	" + l + "\n" : "       \n").join("")));
};
C.column = (x) => {
	const o = parseOpts(x.argv, "s");
	let all = "";
	const code = stdinOr(x, o.a, "column", (t) => {
		all += t;
	});
	if (!o.f.t) {
		x.o(all);
		return code;
	}
	const rows = lines(all).map((l) => o.v.s ? l.split(o.v.s) : l.trim().split(/\s+/)), w = [];
	rows.forEach((r) => r.forEach((c, i) => w[i] = Math.max(w[i] || 0, c.length)));
	x.o(rows.map((r) => r.map((c, i) => i === r.length - 1 ? c : c.padEnd(w[i] + 2)).join("") + "\n").join(""));
	return code;
};
C.seq = (x) => {
	const n = x.argv.filter((a) => !a.startsWith("-s")).map(Number);
	let [a, s, b] = n.length === 1 ? [
		1,
		1,
		n[0]
	] : n.length === 2 ? [
		n[0],
		1,
		n[1]
	] : n;
	const out = [];
	for (let i = a; s > 0 ? i <= b : i >= b; i += s) {
		out.push(String(i));
		if (out.length > 5e3) break;
	}
	x.o(out.join("\n") + (out.length ? "\n" : ""));
	return 0;
};
C.yes = (x) => {
	if (!x.notty) {
		x.o("y\n".repeat(40) + "^C\n");
		x.e("[dojo] yes prints forever. Pipe it (yes | head -3) or press Ctrl-C.\n");
		return 130;
	}
	x.o(((x.argv[0] || "y") + "\n").repeat(2e3));
	return 0;
};
C.base64 = (x) => {
	const o = parseOpts(x.argv);
	let t = "";
	const code = stdinOr(x, o.a, "base64", (s) => {
		t += s;
	});
	try {
		if (o.f.d || o.L.decode) x.o(decodeURIComponent(escape(atob(t.replace(/\s+/g, "")))));
		else x.o((btoa(unescape(encodeURIComponent(t))).match(/.{1,76}/g) || [""]).join("\n") + "\n");
	} catch (e) {
		x.e("base64: invalid input\n");
		return 1;
	}
	return code;
};
C.date = (x) => {
	const d = new Date(WORLD.NOW + (x.w.ev || []).length % 60 * 1e3), f = x.argv.find((a) => a.startsWith("+"));
	x.argv.includes("-u");
	const D = [
		"Sun",
		"Mon",
		"Tue",
		"Wed",
		"Thu",
		"Fri",
		"Sat"
	], p2 = (n) => String(n).padStart(2, "0");
	if (f) {
		x.o(f.slice(1).replace(/%([YmdHMSFTsabeDjzZ%])/g, (m, c) => ({
			Y: d.getUTCFullYear(),
			m: p2(d.getUTCMonth() + 1),
			d: p2(d.getUTCDate()),
			e: String(d.getUTCDate()).padStart(2),
			H: p2(d.getUTCHours()),
			M: p2(d.getUTCMinutes()),
			S: p2(d.getUTCSeconds()),
			F: d.toISOString().slice(0, 10),
			T: d.toISOString().slice(11, 19),
			s: Math.floor(d / 1e3),
			a: D[d.getUTCDay()],
			b: MON[d.getUTCMonth()],
			D: `${p2(d.getUTCMonth() + 1)}/${p2(d.getUTCDate())}/${String(d.getUTCFullYear()).slice(2)}`,
			j: "319",
			z: "+0000",
			Z: "UTC",
			"%": "%"
		})[c]) + "\n");
		return 0;
	}
	x.o(`${D[d.getUTCDay()]} ${MON[d.getUTCMonth()]} ${String(d.getUTCDate()).padStart(2)} ${d.toISOString().slice(11, 19)} UTC ${d.getUTCFullYear()}\n`);
	return 0;
};
C.sleep = (x) => {
	const n = parseFloat(x.argv[0]);
	if (isNaN(n)) {
		x.e("sleep: missing operand\n");
		return 1;
	}
	if (n > 3 && !x.script) x.e(`[dojo] sleep ${x.argv[0]} would block the terminal for ${x.argv[0]}s. Simulated as instant. Tip: run it in the background with &\n`);
	return 0;
};
C.env = (x) => {
	const a = x.argv.slice(), extra = {};
	const ignoreEnv = a[0] === "-i";
	if (ignoreEnv) a.shift();
	while (a.length && /^[A-Za-z_]\w*=/.test(a[0])) {
		const s = a.shift(), i = s.indexOf("=");
		extra[s.slice(0, i)] = s.slice(i + 1);
	}
	if (a.length) {
		const baseVars = ignoreEnv ? {} : Object.assign({}, x.s.vars);
		const baseExp = ignoreEnv ? [] : x.s.exp.slice();
		for (const [k, v] of Object.entries(extra)) {
			baseVars[k] = v;
			if (!baseExp.includes(k)) baseExp.push(k);
		}
		const subS = Object.assign({}, x.s, {
			vars: baseVars,
			exp: baseExp
		});
		return invoke(a, Object.assign({}, x, { s: subS }));
	}
	if (ignoreEnv) for (const [k, v] of Object.entries(extra)) x.o(k + "=" + v + "\n");
	else {
		const allExp = Array.from(/* @__PURE__ */ new Set([...x.s.exp, ...Object.keys(extra)]));
		for (const k of allExp) {
			const v = k in extra ? extra[k] : x.s.vars[k];
			if (v != null) x.o(k + "=" + v + "\n");
		}
	}
	x.w._viz = { kind: "env" };
	return 0;
};
C.printenv = (x) => {
	if (!x.argv.length) return C.env(Object.assign({}, x, { argv: [] }));
	let code = 0;
	for (const k of x.argv) if (x.s.exp.includes(k) && x.s.vars[k] != null) x.o(x.s.vars[k] + "\n");
	else code = 1;
	return code;
};
C.timeout = (x) => {
	parseOpts(x.argv.slice(0, 1));
	const secs = parseFloat(x.argv[0]);
	const cmd = x.argv.slice(1);
	if (isNaN(secs) || !cmd.length) {
		x.e("timeout: missing operand\nTry 'timeout --help' for more information.\n");
		return 125;
	}
	if (cmd[0] === "sleep" && parseFloat(cmd[1]) > secs) return 124;
	if ((cmd[0] === "bash" || cmd[0] === "sh") && cmd[1] === "-c") {
		const c = invoke(cmd, x);
		return c === 28 ? 124 : c;
	}
	return invoke(cmd, x);
};
C.watch = (x) => {
	const a = x.argv.filter((v, i) => !v.startsWith("-") && !/^-n$/.test(x.argv[i - 1] || ""));
	x.o(`Every 2.0s: ${a.join(" ")}                    web-01: Sun Nov 15 09:42:00 2026\n\n`);
	const c = invoke(a, x);
	x.e("[dojo] watch reruns this every 2 seconds until you press Ctrl-C. (simulated: one frame)\n");
	return c;
};
C.true = () => 0;
C.false = () => 1;
C.test = B.test;
C.sh = C.bash = C.zsh = C.ash = (x) => {
	const name = x.name;
	if (x.argv[0] === "-c") {
		const src = x.argv[1] || "";
		const childVars = {};
		for (const k of x.s.exp) if (x.s.vars[k] != null) childVars[k] = x.s.vars[k];
		childVars.PWD = x.s.cwd;
		childVars.SHLVL = String((parseInt(x.s.vars.SHLVL || "1", 10) || 1) + 1);
		if (x.s.vars.SHELL) childVars.SHELL = x.s.vars.SHELL;
		delete childVars.BASH_VERSION;
		delete childVars.ZSH_VERSION;
		if (name === "zsh") childVars.ZSH_VERSION = "5.9";
		if (name === "bash") childVars.BASH_VERSION = "5.2.15(1)-release";
		const childExp = Array.from(/* @__PURE__ */ new Set([
			...x.s.exp,
			"PWD",
			"SHLVL",
			"SHELL"
		]));
		const sub = Object.assign({}, x.s, {
			sh: name === "zsh" ? "zsh" : name === "bash" ? "bash" : x.h.flavor === "busybox" ? "ash" : "bash",
			vars: childVars,
			exp: childExp,
			opts: {}
		});
		let code;
		try {
			code = execSeq(parse(lex(src)), Object.assign({}, x, {
				s: sub,
				argv0: x.argv.slice(3),
				script: x.argv[2] || name,
				depth: (x.depth || 0) + 1
			}));
		} catch (e) {
			if (e instanceof ShExit) code = e.code;
			else if (e instanceof Error) {
				x.e(`${name}: -c: line 1: syntax error: ${e.message}\n`);
				code = 2;
			} else throw e;
		}
		return code;
	}
	if (x.argv[0] === "--version") {
		x.o(name === "zsh" ? "zsh 5.9 (x86_64-ubuntu-linux-gnu)\n" : name === "bash" ? "GNU bash, version 5.2.21(1)-release (x86_64-pc-linux-gnu)\n" : "");
		return 0;
	}
	let fl = {};
	while (x.argv[0] && /^-[exuv]+$/.test(x.argv[0]) && x.argv[1]) {
		for (const c of x.argv[0].slice(1)) fl[c] = true;
		x.argv = x.argv.slice(1);
	}
	if (x.argv[0] === "-n" && x.argv[1]) {
		const n = getNode(x.w, x.h, abs(x, x.argv[1]));
		if (!n) {
			x.e(`${name}: ${x.argv[1]}: No such file or directory\n`);
			return 127;
		}
		try {
			parse(lex(n.c || ""));
			return 0;
		} catch (e) {
			x.e(`${x.argv[1]}: line 1: syntax error: ${e.message}\n`);
			return 2;
		}
	}
	if (x.argv[0] && !x.argv[0].startsWith("-")) {
		const p = abs(x, x.argv[0]), n = getNode(x.w, x.h, p);
		if (!n) {
			x.e(`${name}: ${x.argv[0]}: No such file or directory\n`);
			return 127;
		}
		if (!can(x.h, x.u, n, "r")) {
			x.e(`${name}: ${x.argv[0]}: Permission denied\n`);
			return 126;
		}
		const sub = x.s.sh;
		x.s.sh = name === "zsh" ? "zsh" : name === "bash" ? "bash" : x.h.flavor === "busybox" ? "ash" : "bash";
		const c = runScript(x, (n.c || "").replace(/^#![^\n]*\n/, ""), x.argv[0], x.argv.slice(1), { flags: fl });
		x.s.sh = sub;
		return c;
	}
	if (x.notty || x.script) {
		x.e(`[dojo] an interactive ${name} cannot start inside a pipe here\n`);
		return 1;
	}
	newSession(x.w, x.s.h, x.u, name === "zsh" ? "zsh" : name === "bash" ? "bash" : x.h.flavor === "busybox" ? "ash" : "bash", { ppid: x.s.pid });
	x.w._viz = { kind: "where" };
	return 0;
};
C.paste = (x) => {
	const o = parseOpts(x.argv, "d"), d = o.v.d != null ? unescape(o.v.d) : "	";
	if (o.f.s) return stdinOr(x, o.a, "paste", (t) => x.o(lines(t).map((l, i, a) => l + (i < a.length - 1 ? d[i % d.length] : "")).join("") + "\n"));
	const cols = [];
	const code = stdinOr(x, o.a, "paste", (t) => cols.push(lines(t)));
	const n = Math.max(0, ...cols.map((c) => c.length));
	for (let i = 0; i < n; i++) x.o(cols.map((c) => c[i] ?? "").join(d) + "\n");
	return code;
};
C.whoami = (x) => {
	x.o(x.u + "\n");
	x.w._viz = { kind: "where" };
	return 0;
};
C.id = (x) => {
	const o = parseOpts(x.argv), arg = o.a[0] || x.u;
	const u = uinfo(x.h, arg);
	const uname = Object.keys(x.h.users || {}).find((k) => x.h.users[k] === u) || (u.uid === 0 ? "root" : arg);
	if (!x.h.users[uname]) {
		x.e(`id: '${arg}': no such user\n`);
		return 1;
	}
	const gid = (g) => {
		if (x.h.users[g]?.gid != null) return x.h.users[g].gid;
		if ({
			adm: 4,
			sudo: 27,
			docker: 998,
			shadow: 42
		}[g] != null) return {
			adm: 4,
			sudo: 27,
			docker: 998,
			shadow: 42
		}[g];
		if (x.h.fs && x.h.fs["/etc/group"]) {
			const m = (x.h.fs["/etc/group"].c || "").split("\n").map((l) => l.split(":")).find((p) => p[0] === g);
			if (m && m[2]) return parseInt(m[2], 10);
		}
		return 0;
	};
	if (o.f.u) {
		x.o((o.f.n ? uname : u.uid) + "\n");
		return 0;
	}
	if (o.f.g) {
		x.o((o.f.n ? u.groups[0] : u.gid) + "\n");
		return 0;
	}
	if (o.f.G) {
		x.o(u.groups.map((g) => o.f.n ? g : gid(g)).join(" ") + "\n");
		return 0;
	}
	x.o(`uid=${u.uid}(${uname}) gid=${u.gid}(${u.groups[0]}) groups=${u.groups.map((g) => gid(g) + "(" + g + ")").join(",")}\n`);
	x.w._viz = {
		kind: "perm",
		who: uname
	};
	return 0;
};
C.groups = (x) => {
	const arg = x.argv[0] || x.u, u = uinfo(x.h, arg);
	const uname = Object.keys(x.h.users || {}).find((k) => x.h.users[k] === u) || arg;
	if (!x.h.users[uname]) {
		x.e(`groups: '${arg}': no such user\n`);
		return 1;
	}
	x.o((x.argv[0] ? arg + " : " : "") + u.groups.join(" ") + "\n");
	return 0;
};
C.hostname = (x) => {
	const ip = x.h.net.ifs.find((i) => i.n === "eth0").ip.split("/")[0];
	if (x.argv.includes("-I") || x.argv.includes("-i")) x.o(ip + " \n");
	else if (x.argv.includes("-f")) x.o(x.h.name + (x.h.kind === "vm" ? ".ec2.internal" : "") + "\n");
	else if (x.argv.length && !x.argv[0].startsWith("-")) {
		x.e(x.h.kind === "pod" ? "hostname: sethostname: Operation not permitted\n" : "hostname: you must be root to change the host name\n");
		return 1;
	} else x.o(x.h.name + "\n");
	x.w._viz = { kind: "where" };
	return 0;
};
C.uname = (x) => {
	const o = parseOpts(x.argv), h = x.h, ver = h.kind === "vm" ? "#45-Ubuntu SMP PREEMPT_DYNAMIC Fri Aug 30 12:02:04 UTC 2024" : "#19-Ubuntu SMP Wed Oct 16 08:23:01 UTC 2024";
	if (o.f.a) {
		x.o(`Linux ${h.name} ${h.kernel} ${ver} ${h.arch}${isBB(x) ? "" : " x86_64 x86_64"} ${isBB(x) ? "Linux" : "GNU/Linux"}\n`);
		x.w._viz = { kind: "where" };
		return 0;
	}
	const parts = [];
	if (o.f.s || !Object.keys(o.f).length) parts.push("Linux");
	if (o.f.n) parts.push(h.name);
	if (o.f.r) parts.push(h.kernel);
	if (o.f.v) parts.push(ver);
	if (o.f.m || o.f.p || o.f.i) parts.push(h.arch);
	if (o.f.o) parts.push(isBB(x) ? "Linux" : "GNU/Linux");
	x.o(parts.join(" ") + "\n");
	return 0;
};
function loadAvg(h) {
	const c = h.procs.reduce((a, q) => a + (q.st === "T" ? 0 : q.cpu), 0) / 100;
	const base = h.kind === "vm" ? .13 : .2;
	return [
		base + c,
		base + c * .93,
		base + c * .86
	].map((n) => +n.toFixed(2));
}
C.uptime = (x) => {
	const l = loadAvg(x.h);
	if (x.argv.includes("-p")) {
		x.o(x.h.kind === "vm" ? "up 1 week, 5 days, 3 hours, 4 minutes\n" : "up 3 days, 1 hour, 12 minutes\n");
		return 0;
	}
	x.o(` 09:42:${String((x.w.ev || []).length % 60).padStart(2, "0")} up ${x.h.up || "1 day"},  ${x.h.kind === "vm" ? "1 user" : "0 users"},  load average: ${l.map((n) => n.toFixed(2)).join(", ")}\n`);
	x.w._viz = { kind: "res" };
	return 0;
};
C.w = (x) => {
	const l = loadAvg(x.h);
	x.o(` 09:42:00 up ${x.h.up},  1 user,  load average: ${l.map((n) => n.toFixed(2)).join(", ")}\nUSER     TTY      FROM             LOGIN@   IDLE   JCPU   PCPU WHAT\ndeploy   pts/0    10.0.1.5         09:30    0.00s  0.04s  0.00s w\n`);
	return 0;
};
C.nproc = (x) => {
	x.o(x.h.cpus + "\n");
	return 0;
};
function memStats(h) {
	const total = h.mem.total, used = h.procs.reduce((a, q) => a + q.rss, 0) * 1048576 + (h.kind === "vm" ? 64e7 : 21e8), cache = h.kind === "vm" ? 105e7 : 42e8;
	return {
		total,
		used,
		free: Math.max(total - used - cache, 6e7),
		cache,
		shared: 12e6,
		avail: Math.max(total - used, 9e7)
	};
}
C.free = (x) => {
	const o = parseOpts(x.argv), m = memStats(x.h);
	const H = (b) => o.f.h ? b >= 1073741824 ? (b / 1073741824).toFixed(1) + "Gi" : b >= 1048576 ? Math.round(b / 1048576) + "Mi" : Math.round(b / 1024) + "Ki" : o.f.m ? String(Math.round(b / 1048576)) : o.f.g ? String(Math.round(b / 1073741824)) : String(Math.round(b / 1024));
	const r = [
		H(m.total),
		H(m.used),
		H(m.free),
		H(m.shared),
		H(m.cache),
		H(m.avail)
	];
	x.o("               total        used        free      shared  buff/cache   available\nMem:    " + r.map((v) => v.padStart(12)).join("") + "\nSwap:   " + [
		H(0),
		H(0),
		H(0)
	].map((v) => (o.f.h ? v.replace(/^0Ki$/, "0B") : v).padStart(12)).join("") + "\n");
	if (x.h.kind === "pod") x.e("[dojo] free shows the whole NODE. The container limit lives in /sys/fs/cgroup/memory.max\n");
	x.w._viz = { kind: "res" };
	return 0;
};
var shortCmd = (q) => q.cmd.split(" ")[0].replace(/:$/, "");
function procTime(q) {
	const s = Math.round(q.cpu * 37 + q.rss / 20);
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
function psCols(x, q, cols, h) {
	const m = memStats(h);
	return cols.map((c) => {
		switch (c) {
			case "pid": return String(q.pid);
			case "ppid": return String(q.ppid);
			case "user":
			case "uname":
			case "euser": return q.u.length > 8 ? q.u.slice(0, 7) + "+" : q.u;
			case "uid": return String(uinfo(h, q.u).uid);
			case "%cpu":
			case "pcpu":
			case "c": return q.cpu.toFixed(1);
			case "%mem":
			case "pmem": return (q.rss * 1048576 / m.total * 100).toFixed(1);
			case "rss": return String(q.rss * 1024);
			case "vsz": return String(q.rss * 1024 * 3 + 7e3);
			case "stat":
			case "s": return q.st + (q.pid === 1 || /master|sshd: \/|systemd/.test(q.cmd) ? "s" : "") + (q.cpu > 50 ? "" : "");
			case "tty": return q.tty || "?";
			case "start":
			case "stime": return q.start;
			case "time": return procTime(q);
			case "ftime": return "00:" + procTime(q).padStart(5, "0");
			case "etime": return "1-03:04:11";
			case "comm": return baseOf(shortCmd(q));
			case "cmd":
			case "args":
			case "command": return q.cmd;
			case "ni": return "0";
		}
		return "-";
	});
}
C.ps = (x) => {
	const h = x.h, argv = x.argv;
	x.w._viz = { kind: "proc" };
	if (isBB(x)) {
		const oi = argv.indexOf("-o");
		if (oi >= 0) {
			const cols = argv[oi + 1].split(",");
			x.o(cols.map((c) => c.toUpperCase().padStart(c === "pid" ? 5 : 0)).join(" ") + "\n");
			for (const q of h.procs) x.o(psCols(x, q, cols, h).join(" ") + "\n");
			return 0;
		}
		x.o("PID   USER     TIME  COMMAND\n" + h.procs.map((q) => `${String(q.pid).padStart(5)} ${q.u.padEnd(8)} ${procTime(q).padStart(5)} ${q.cmd}`).join("\n") + "\n");
		return 0;
	}
	argv.join(" ");
	const o = parseOpts(argv.filter((a) => !/^[a-z]+$/.test(a) || a.startsWith("-")), "opuC", ["sort", "format"]), bsd = argv.find((a) => /^[a-z]+$/.test(a)) || "";
	let list = h.procs.slice();
	if (!(/a/.test(bsd) && /x/.test(bsd) || o.f.e || o.f.A) && !o.v.p && !o.v.u && !o.v.C && !/x/.test(bsd)) list = list.filter((q) => q.tty && q.u === x.u);
	if (o.v.p) {
		const ids = o.v.p.split(",").map(Number);
		list = list.filter((q) => ids.includes(q.pid));
	}
	if (o.v.u) list = list.filter((q) => q.u === o.v.u);
	if (o.v.C) list = list.filter((q) => baseOf(shortCmd(q)) === o.v.C);
	const sort = o.L.sort;
	if (sort) {
		const desc = sort.startsWith("-"), k = sort.replace(/^[-+]/, "");
		list.sort((a, b) => {
			const va = k.includes("mem") || k === "rss" ? a.rss : k.includes("cpu") ? a.cpu : k === "pid" ? a.pid : 0, vb = k.includes("mem") || k === "rss" ? b.rss : k.includes("cpu") ? b.cpu : k === "pid" ? b.pid : 0;
			return desc ? vb - va : va - vb;
		});
	}
	const fmt = o.v.o || o.L.format;
	const forest = o.L.forest || /f/.test(bsd);
	const order = forest ? (() => {
		const out = [];
		const rec = (pid, d) => {
			for (const q of list.filter((p) => p.ppid === pid)) {
				out.push([q, d]);
				rec(q.pid, d + 1);
			}
		};
		const roots = list.filter((q) => !list.some((p) => p.pid === q.ppid));
		for (const r of roots) {
			out.push([r, 0]);
			rec(r.pid, 1);
		}
		return out;
	})() : list.map((q) => [q, 0]);
	const tree = (q, d) => (d ? "  ".repeat(d - 1) + " \\_ " : "") + q.cmd;
	let cols, head;
	if (fmt) {
		cols = fmt.split(",").map((c) => c.replace(/=.*$/, ""));
		head = fmt.split(",").map((c) => c.includes("=") ? c.split("=")[1] : c.toUpperCase().replace("ARGS", "COMMAND").replace("COMM", "COMMAND"));
	} else if (/u/.test(bsd)) {
		cols = [
			"user",
			"pid",
			"%cpu",
			"%mem",
			"vsz",
			"rss",
			"tty",
			"stat",
			"start",
			"time",
			"command"
		];
		head = [
			"USER",
			"PID",
			"%CPU",
			"%MEM",
			"VSZ",
			"RSS",
			"TTY",
			"STAT",
			"START",
			"TIME",
			"COMMAND"
		];
	} else if (o.f.f || o.f.F) {
		cols = [
			"uid",
			"pid",
			"ppid",
			"c",
			"stime",
			"tty",
			"ftime",
			"cmd"
		];
		head = [
			"UID",
			"PID",
			"PPID",
			"C",
			"STIME",
			"TTY",
			"TIME",
			"CMD"
		];
	} else {
		cols = [
			"pid",
			"tty",
			"ftime",
			"comm"
		];
		head = [
			"PID",
			"TTY",
			"TIME",
			"CMD"
		];
	}
	const rows = order.map(([q, d]) => {
		const r = psCols(x, q, cols, h);
		if (o.f.f && cols[0] === "uid") r[0] = q.u.length > 8 ? q.u.slice(0, 7) + "+" : q.u;
		const last = cols.length - 1;
		if (/cmd|command|args/.test(cols[last]) && forest) r[last] = tree(q, d);
		return r;
	});
	const W = head.map((hh, i) => i === head.length - 1 ? 0 : Math.max(hh.length, ...rows.map((r) => r[i].length)));
	const line = (r) => r.map((c, i) => i === r.length - 1 ? c : [
		"USER",
		"UID",
		"TTY",
		"STAT",
		"START",
		"STIME"
	].includes(head[i]) ? c.padEnd(W[i]) : c.padStart(W[i])).join(" ");
	if (!o.L["no-headers"]) x.o(line(head) + "\n");
	x.o(rows.map(line).map((l) => l + "\n").join(""));
	x.w._viz = {
		kind: "proc",
		pids: list.map((q) => q.pid)
	};
	return list.length ? 0 : 1;
};
C.top = C.htop = (x) => {
	const h = x.h, l = loadAvg(h), m = memStats(h), list = h.procs.slice().sort((a, b) => b.cpu - a.cpu || b.rss - a.rss), us = Math.min(99, h.procs.reduce((a, q) => a + q.cpu, 0) / h.cpus).toFixed(1);
	if (isBB(x)) x.o(`Mem: ${Math.round(m.used / 1024)}K used, ${Math.round(m.free / 1024)}K free, 0K shrd, 0K buff, ${Math.round(m.cache / 1024)}K cached\nCPU:  ${us}% usr   1.0% sys   0.0% nic  ${(99 - us).toFixed(1)}% idle   0.0% io   0.0% irq   0.0% sirq\nLoad average: ${l.join(" ")} 2/${h.procs.length} ${h.next}\n  PID  PPID USER     STAT   VSZ %VSZ CPU %CPU COMMAND\n` + list.map((q) => `${String(q.pid).padStart(5)} ${String(q.ppid).padStart(5)} ${q.u.padEnd(8)} ${q.st.padEnd(4)} ${String(Math.round(q.rss * 3.2)) + "m".padEnd(1)}  ${(q.rss / 156).toFixed(0).padStart(3)}   0 ${String(Math.round(q.cpu)).padStart(4)} ${q.cmd}`).join("\n") + "\n");
	else {
		const mb = (b) => (b / 1048576).toFixed(1).padStart(8);
		x.o(`top - 09:42:00 up ${h.up},  1 user,  load average: ${l.map((n) => n.toFixed(2)).join(", ")}\nTasks: ${h.procs.length + 120} total,   ${h.procs.filter((q) => q.st === "R").length + 1} running, ${h.procs.length + 119 - h.procs.filter((q) => q.st === "R").length} sleeping,   ${h.procs.filter((q) => q.st === "T").length} stopped,   0 zombie\n%Cpu(s): ${us.padStart(4)} us,  1.2 sy,  0.0 ni, ${(98.6 - us).toFixed(1).padStart(4)} id,  0.2 wa,  0.0 hi,  0.0 si,  0.0 st\nMiB Mem : ${mb(m.total)} total, ${mb(m.free)} free, ${mb(m.used)} used, ${mb(m.cache)} buff/cache\nMiB Swap:      0.0 total,      0.0 free,      0.0 used. ${mb(m.avail)} avail Mem\n\n    PID USER      PR  NI    VIRT    RES    SHR S  %CPU  %MEM     TIME+ COMMAND\n` + list.slice(0, 14).map((q) => `${String(q.pid).padStart(7)} ${q.u.padEnd(9)} 20   0 ${String(q.rss * 3 * 1024).padStart(7)} ${String(q.rss * 1024).padStart(6)} ${String(Math.round(q.rss * 300)).padStart(6)} ${q.st} ${q.cpu.toFixed(1).padStart(5)} ${(q.rss * 1048576 / m.total * 100).toFixed(1).padStart(5)} ${(procTime(q) + ".12").padStart(9)} ${baseOf(shortCmd(q))}`).join("\n") + "\n");
	}
	if (!x.notty && !x.argv.includes("-b")) x.e(`[dojo] ${x.name} redraws every few seconds in a real terminal: press q to quit, P sorts by CPU, M by memory, k kills a PID. (simulated: one frame)\n`);
	x.w._viz = {
		kind: "proc",
		top: 1
	};
	return 0;
};
C.pstree = (x) => {
	const h = x.h, p = x.argv.includes("-p"), names = (q) => baseOf(shortCmd(q)).replace(/^-/, "") + (p ? `(${q.pid})` : "");
	const rec = (q, pre) => {
		const kids = h.procs.filter((c) => c.ppid === q.pid);
		let s = names(q);
		kids.forEach((k, i) => {
			const sub = rec(k, pre + " ".repeat(s.length + (i ? 0 : 0))).split("\n");
			s += (i === 0 ? kids.length > 1 ? "─┬─" : "───" : "\n" + pre + " ".repeat(names(q).length) + (i === kids.length - 1 ? " └─" : " ├─")) + sub.join("\n");
		});
		return s;
	};
	const root = h.procs.find((q) => q.pid === 1) || h.procs[0];
	x.o(rec(root, "").replace(/^init/, "systemd") + "\n");
	x.w._viz = { kind: "proc" };
	return 0;
};
var SIGS = {
	HUP: 1,
	INT: 2,
	QUIT: 3,
	KILL: 9,
	USR1: 10,
	USR2: 12,
	PIPE: 13,
	TERM: 15,
	CHLD: 17,
	CONT: 18,
	STOP: 19,
	TSTP: 20
};
function sigOf(s) {
	if (s == null) return 15;
	if (/^\d+$/.test(s)) return +s;
	return SIGS[s.toUpperCase().replace(/^SIG/, "")] || null;
}
function sigName(n) {
	return Object.keys(SIGS).find((k) => SIGS[k] === n) || String(n);
}
function signal(x, pid, sig) {
	const h = x.h, q = h.procs.find((p) => p.pid === pid);
	if (!q) return "esrch";
	if (uinfo(h, x.u).uid !== 0 && q.u !== x.u) return "eperm";
	if (sig === 0) return null;
	const ev = (unit, m) => h.journal && h.journal.push({
		t: logTimeNow(),
		u: unit,
		m
	});
	if (h.kind === "pod" && pid === 1 && (sig === 15 || sig === 9 || sig === 2)) {
		x.w._viz = {
			kind: "proc",
			pid,
			note: "pid1"
		};
		return null;
	}
	if (sig === 19 || sig === 20) {
		q.st = "T";
		x.w._viz = {
			kind: "proc",
			pid,
			stopped: 1
		};
		return null;
	}
	if (sig === 18) {
		q.st = q.cpu > 50 ? "R" : "S";
		x.w._viz = {
			kind: "proc",
			pid
		};
		return null;
	}
	const svcName = Object.keys(h.svcs || {}).find((k) => h.svcs[k].pid === pid);
	if (sig === 1 && /nginx: master/.test(q.cmd)) {
		ev("nginx", "systemd[1]: Reloading nginx.service... (SIGHUP)");
		return null;
	}
	if (sig === 10 || sig === 12) return null;
	const sess = x.w.at.find((s) => s.pid === pid && s.h === h.name);
	if (sess && sig !== 9 && sig !== 1) return null;
	killTree(x, h, q, sig);
	if (sess) {
		while (x.w.at.length && x.w.at.includes(sess)) endSession(x.w);
		if (!x.w.at.length) newSession(x.w, "web-01", "deploy", "zsh");
		x.w._killedSelf = 1;
	}
	if (svcName) {
		const svc = h.svcs[svcName], unclean = sig === 9 || sig === 3 || sig === 6;
		ev(svcName, `systemd[1]: ${svcName}.service: Main process exited, code=killed, status=${sig}/${sigName(sig)}`);
		if (unclean && svcName === "app") {
			const np = h.next++;
			svc.pid = np;
			svc.since = "now";
			const old = Object.assign({}, q);
			h.procs.push(Object.assign(old, {
				pid: np,
				start: "09:42",
				open: (old.open || []).filter((f) => getNode(x.w, h, f))
			}));
			ev(svcName, `systemd[1]: ${svcName}.service: Scheduled restart job, restart counter is at 1.`);
			ev(svcName, `systemd[1]: Started ${svcName}.service - ${svc.desc}.`);
			x.w._viz = {
				kind: "proc",
				killed: [pid],
				respawned: np
			};
		} else {
			svc.active = unclean ? "failed" : "inactive";
			svc.pid = 0;
			svc.since = "now";
			ev(svcName, unclean ? `systemd[1]: ${svcName}.service: Failed with result 'signal'.` : `systemd[1]: ${svcName}.service: Deactivated successfully.`);
		}
	}
	for (const s of x.w.at) s.jobs = s.jobs.filter((j) => h.procs.some((p) => p.pid === j.pid));
	return null;
}
var JT = 0;
function logTimeNow() {
	const s = 10 + JT++;
	return "Nov 15 " + (s < 60 ? "09:42:" + String(s).padStart(2, "0") : "09:4" + Math.min(9, 2 + Math.floor(s / 60)) + ":" + String(s % 60).padStart(2, "0"));
}
function killTree(x, h, q, sig) {
	const dead = [q.pid];
	if (/nginx: master|sshd:|^-?(zsh|bash|sh)$/.test(q.cmd)) {
		const rec = (pid) => h.procs.filter((c) => c.ppid === pid && !c.nohup).forEach((c) => {
			dead.push(c.pid);
			rec(c.pid);
		});
		rec(q.pid);
	} else h.procs.filter((c) => c.ppid === q.pid).forEach((c) => c.ppid = 1);
	h.procs = h.procs.filter((p) => !dead.includes(p.pid));
	if (h.deleted) h.deleted = h.deleted.filter((d) => !dead.includes(d.pid));
	x.w._viz = Object.assign({ kind: "proc" }, x.w._viz && x.w._viz.kind === "proc" ? x.w._viz : {}, {
		killed: (x.w._viz && x.w._viz.killed || []).concat(dead),
		sig
	});
}
C.kill = B.kill = (x) => {
	const a = x.argv.slice();
	let sig = 15, code = 0;
	if (a[0] === "-l" || a[0] === "-L") {
		if (a[1]) {
			const n = +a[1];
			x.o((n > 128 ? sigName(n - 128) : sigName(n)) + "\n");
			return 0;
		}
		x.o(x.s.sh === "zsh" ? "HUP INT QUIT ILL TRAP ABRT BUS FPE KILL USR1 SEGV USR2 PIPE ALRM TERM STKFLT CHLD CONT STOP TSTP TTIN TTOU URG XCPU XFSZ VTALRM PROF WINCH POLL PWR SYS\n" : " 1) SIGHUP	 2) SIGINT	 3) SIGQUIT	 4) SIGILL	 5) SIGTRAP\n 6) SIGABRT	 7) SIGBUS	 8) SIGFPE	 9) SIGKILL	10) SIGUSR1\n11) SIGSEGV	12) SIGUSR2	13) SIGPIPE	14) SIGALRM	15) SIGTERM\n17) SIGCHLD	18) SIGCONT	19) SIGSTOP	20) SIGTSTP\n");
		return 0;
	}
	if (a[0] === "-s" || a[0] === "-n") {
		a.shift();
		sig = sigOf(a.shift());
	} else if (a[0] && a[0].startsWith("-") && a[0] !== "--") sig = sigOf(a.shift().slice(1));
	if (a[0] === "--") a.shift();
	if (sig == null) {
		x.e(`${shName(x)}: kill: invalid signal specification\n`);
		return 1;
	}
	if (!a.length) {
		x.e(x.s.sh === "zsh" ? "kill: not enough arguments\n" : "kill: usage: kill [-s sigspec | -n signum | -sigspec] pid | jobspec ... or kill -l [sigspec]\n");
		return x.s.sh === "zsh" ? 1 : 2;
	}
	for (const t of a) {
		let pid = +t;
		if (t.startsWith("%")) {
			const j = jobFor(x, t);
			if (!j) {
				x.e(x.s.sh === "zsh" ? `kill: no such job: ${t}\n` : `${shName(x)}: kill: ${t}: no such job\n`);
				code = 1;
				continue;
			}
			pid = j.pid;
		}
		if (!Number.isInteger(pid)) {
			x.e(x.s.sh === "zsh" ? `kill: illegal pid: ${t}\n` : `${shName(x)}: kill: ${t}: arguments must be process or job IDs\n`);
			code = 1;
			continue;
		}
		const job = t.startsWith("%") ? jobFor(x, t) : x.s.jobs.find((j) => j.pid === pid);
		const err = signal(x, pid, sig);
		if (!err && job && !x.h.procs.some((q) => q.pid === job.pid)) {
			x.o(x.s.sh === "zsh" ? `[${job.n}]  + ${job.pid} ${sig === 9 ? "killed" : "terminated"}  ${job.cmd}\n` : `[${job.n}]+  ${sig === 9 ? "Killed" : "Terminated"}              ${job.cmd}\n`);
			x.s.jobs = x.s.jobs.filter((k) => k !== job);
			continue;
		}
		if (err === "esrch") {
			x.e(x.s.sh === "zsh" ? `kill: kill ${pid} failed: no such process\n` : isBB(x) ? `sh: can't kill pid ${pid}: No such process\n` : `${shName(x)}: kill: (${pid}) - No such process\n`);
			code = 1;
		} else if (err === "eperm") {
			x.e(x.s.sh === "zsh" ? `kill: kill ${pid} failed: operation not permitted\n` : isBB(x) ? `sh: can't kill pid ${pid}: Operation not permitted\n` : `${shName(x)}: kill: (${pid}) - Operation not permitted\n`);
			x.w._viz = {
				kind: "proc",
				pid,
				denied: 1
			};
			code = 1;
		}
	}
	if (x.w._killedSelf) {
		delete x.w._killedSelf;
		throw new ShExit(137);
	}
	return code;
};
function matchProcs(x, pat, full, user) {
	let rx;
	try {
		rx = new RegExp(pat);
	} catch (e) {
		rx = /$^/;
	}
	return x.h.procs.filter((q) => (full ? rx.test(q.cmd) : rx.test(baseOf(shortCmd(q)).replace(/^-/, ""))) && (!user || q.u === user) && !x.w.at.some((s) => s.pid === q.pid && s.h === x.h.name && false));
}
C.pgrep = (x) => {
	const o = parseOpts(x.argv, "u");
	const pat = o.a[0];
	if (!pat) {
		x.e("pgrep: no matching criteria specified\nTry `pgrep --help' for more information.\n");
		return 2;
	}
	const ps = matchProcs(x, pat, o.f.f, o.v.u);
	x.o(ps.map((q) => o.f.a ? `${q.pid} ${q.cmd}` : o.f.l ? `${q.pid} ${baseOf(shortCmd(q))}` : String(q.pid)).join(o.f.d ? "," : "\n") + (ps.length ? "\n" : ""));
	x.w._viz = {
		kind: "proc",
		pids: ps.map((q) => q.pid)
	};
	return ps.length ? 0 : 1;
};
C.pkill = (x) => {
	const a = x.argv.slice();
	let sig = 15;
	if (a[0] && /^-[A-Z0-9]+$/i.test(a[0]) && a[0] !== "-f") sig = sigOf(a.shift().slice(1));
	const o = parseOpts(a, "u");
	const ps = matchProcs(x, o.a[0] || "$^", o.f.f, o.v.u);
	let code = ps.length ? 0 : 1;
	for (const q of ps) if (signal(x, q.pid, sig) === "eperm") {
		x.e(`pkill: killing pid ${q.pid} failed: Operation not permitted\n`);
		code = 1;
	}
	if (x.w._killedSelf) {
		delete x.w._killedSelf;
		throw new ShExit(137);
	}
	return code;
};
C.killall = (x) => {
	const a = x.argv.slice();
	let sig = 15;
	if (a[0] && a[0].startsWith("-")) sig = sigOf(a.shift().slice(1));
	const ps = x.h.procs.filter((q) => baseOf(shortCmd(q)) === a[0]);
	if (!ps.length) {
		x.e(`${a[0]}: no process found\n`);
		return 1;
	}
	for (const q of ps) signal(x, q.pid, sig);
	return 0;
};
C.nohup = (x) => {
	if (!x.argv.length) {
		x.e("nohup: missing operand\n");
		return 125;
	}
	x.e("nohup: ignoring input and appending output to 'nohup.out'\n");
	let out = "";
	const c = invoke(x.argv, Object.assign({}, x, { io: {
		in: { s: "" },
		put: (t) => {
			out += t;
		}
	} }));
	const p = abs(x, "nohup.out");
	let n = getNode(x.w, x.h, p);
	if (!n) {
		if (!canCreate(x, p, "nohup", "open")) return 125;
		mkNode(x, p, {
			t: "f",
			m: "600",
			c: ""
		});
		n = getNode(x.w, x.h, p);
	}
	n.c += out;
	return c;
};
C.lsof = (x) => {
	const o = parseOpts(x.argv.filter((v) => !v.startsWith("+")), "ipuc"), h = x.h, root = uinfo(h, x.u).uid === 0;
	let rows = [];
	const plus = x.argv.find((a) => /^\+L1?$/.test(a));
	const vis = h.procs.filter((q) => root || q.u === x.u);
	const fd = (q, i, name, type, size, node, nl = 1) => ({
		c: baseOf(shortCmd(q)).slice(0, 9),
		pid: q.pid,
		u: q.u,
		fd: i,
		type,
		dev: type === "IPv4" ? String(31e3 + q.pid) : "259,1",
		size,
		nl,
		node,
		name
	});
	for (const q of vis) {
		if (q.port) rows.push(fd(q, "3u", `TCP *:${q.port} (LISTEN)`, "IPv4", "0t0", "TCP"));
		(q.open || []).forEach((f, i) => {
			const n = getNode(x.w, h, f);
			if (n) rows.push(fd(q, 4 + i + "w", f, "REG", String(sizeOf(n)), String(262144 + i * 7)));
		});
		for (const d of (h.deleted || []).filter((d) => d.pid === q.pid)) rows.push(Object.assign(fd(q, "4w", d.p + " (deleted)", "REG", String(d.sz), "262148"), { nl: 0 }));
	}
	if (plus) rows = rows.filter((r) => r.nl === 0);
	if (o.v.i !== void 0 || o.f.i) {
		const port = (o.v.i || "").replace(/^.*:/, "");
		rows = rows.filter((r) => r.type === "IPv4" && (!port || r.name.includes(":" + port + " ")));
	}
	if (o.v.p) rows = rows.filter((r) => r.pid === +o.v.p);
	if (o.v.u) rows = rows.filter((r) => r.u === o.v.u);
	if (o.v.c) rows = rows.filter((r) => r.c.startsWith(o.v.c));
	if (o.a.length) {
		const p = abs(x, o.a[0]);
		rows = rows.filter((r) => r.name === p || r.name.startsWith(p + " "));
	}
	if (!rows.length) {
		if (!root && (o.v.i !== void 0 || o.f.i)) x.e("");
		return 1;
	}
	x.o((plus ? "COMMAND   PID   USER   FD   TYPE DEVICE    SIZE/OFF NLINK   NODE NAME\n" : "COMMAND   PID   USER   FD   TYPE DEVICE    SIZE/OFF   NODE NAME\n") + rows.map((r) => `${r.c.padEnd(9)} ${String(r.pid).padStart(5)} ${r.u.padEnd(6)} ${r.fd.padStart(4)} ${r.type.padEnd(6)} ${r.dev.padStart(6)} ${r.size.padStart(11)} ${plus ? String(r.nl).padStart(5) + " " : ""}${r.node.padStart(6)} ${r.name}`).join("\n") + "\n");
	x.w._viz = {
		kind: plus ? "disk" : o.v.i !== void 0 || o.f.i ? "net" : "proc",
		lsof: 1
	};
	return 0;
};
function unitLines(x, svc, name) {
	return (x.h.journal || []).filter((j) => j.u === name).slice(-10).map((j) => `${j.t} ${x.h.name} ${j.m}`);
}
function svcStatus(x, name) {
	const h = x.h, svc = h.svcs[name];
	const q = h.procs.find((p) => p.pid === svc.pid), kids = q ? h.procs.filter((p) => p.ppid === q.pid) : [];
	let s = `${svc.active === "active" ? "●" : svc.active === "failed" ? "×" : "○"} ${name}.service - ${svc.desc}\n     Loaded: loaded (${svc.unit}; ${svc.enabled ? "enabled" : "disabled"}; preset: enabled)\n`;
	if (svc.active === "active") s += `     Active: active (running) since ${svc.since === "now" ? "Sun 2026-11-15 09:42:00 UTC; 2s ago" : "Tue 2026-11-03 06:38:11 UTC; 1 week 5 days ago"}\n   Main PID: ${svc.pid} (${baseOf(shortCmd(q || { cmd: "?" }))})\n      Tasks: ${1 + kids.length} (limit: 4598)\n     Memory: ${(q ? q.rss + kids.reduce((a, k) => a + k.rss, 0) : 0).toFixed(1)}M\n        CPU: 1min 2.331s\n     CGroup: /system.slice/${name}.service\n` + [q, ...kids].filter(Boolean).map((p, i, arr) => `             ${i === arr.length - 1 ? "└─" : "├─"}${p.pid} "${p.cmd}"`).join("\n") + "\n";
	else if (svc.active === "failed") s += `     Active: failed (Result: exit-code) since Sun 2026-11-15 ${svc.since === "now" ? "09:42:00 UTC; 1s ago" : "09:11:58 UTC; 30min ago"}\n   Duration: 12ms\n    Process: ${svc.lastPid || 2051} ExecStart=${svc.exec} (code=exited, status=203/EXEC)\n   Main PID: ${svc.lastPid || 2051} (code=exited, status=203/EXEC)\n        CPU: 4ms\n`;
	else s += `     Active: inactive (dead) since Sun 2026-11-15 09:42:00 UTC; 1s ago\n   Duration: 1w 5d 3h 4min\n`;
	const jl = unitLines(x, svc, name);
	if (jl.length) s += "\n" + jl.join("\n") + "\n";
	return s;
}
function needRoot(x, verb, unit) {
	if (uinfo(x.h, x.u).uid === 0) return false;
	x.e(`Failed to ${verb} ${unit}.service: Interactive authentication required.\nSee system logs and 'systemctl status ${unit}.service' for details.\n`);
	x.w._viz = {
		kind: "svc",
		unit,
		denied: 1
	};
	return true;
}
function startSvc(x, name) {
	const h = x.h, svc = h.svcs[name], push = (m) => h.journal.push({
		t: logTimeNow(),
		u: name,
		m
	});
	if (svc.active === "active") return true;
	if (name === "worker") {
		const n = getNode(x.w, h, "/opt/worker/run.sh");
		push(`systemd[1]: Started worker.service - Background worker.`);
		if (!n || !/[1357]/.test(n.m.slice(-3))) {
			const pid = h.next++;
			svc.lastPid = pid;
			push(`(run.sh)[${pid}]: worker.service: Unable to locate executable '/opt/worker/run.sh': ${n ? "Permission denied" : "No such file or directory"}`);
			push(`(run.sh)[${pid}]: worker.service: Failed at step EXEC spawning /opt/worker/run.sh: ${n ? "Permission denied" : "No such file or directory"}`);
			push(`systemd[1]: worker.service: Main process exited, code=exited, status=203/EXEC`);
			push(`systemd[1]: worker.service: Failed with result 'exit-code'.`);
			svc.active = "failed";
			svc.since = "now";
			return false;
		}
	}
	const pid = h.next++;
	svc.pid = pid;
	svc.active = "active";
	svc.since = "now";
	const proto = {
		ssh: [
			"root",
			"sshd: /usr/sbin/sshd -D [listener] 0 of 10-100 startups",
			8,
			22
		],
		cron: [
			"root",
			"/usr/sbin/cron -f -P",
			3
		],
		nginx: [
			"root",
			"nginx: master process /usr/sbin/nginx -g daemon on; master_process on;",
			6,
			80
		],
		app: [
			"deploy",
			"/usr/bin/python3 /home/deploy/app/app.py",
			64,
			8e3
		],
		worker: [
			"root",
			"/usr/bin/python3 -m worker --queue default",
			40
		]
	}[name];
	h.procs.push({
		pid,
		ppid: 1,
		u: proto[0],
		cmd: proto[1],
		rss: proto[2],
		cpu: name === "app" ? .8 : 0,
		st: "S",
		start: "09:42",
		port: proto[3],
		open: name === "app" ? ["/var/log/app/app.log", "/var/log/app/debug.log"].filter((f) => getNode(x.w, h, f)) : void 0
	});
	if (name === "nginx") h.procs.push({
		pid: h.next++,
		ppid: pid,
		u: "www-data",
		cmd: "nginx: worker process",
		rss: 9,
		cpu: 0,
		st: "S",
		start: "09:42"
	});
	push(`systemd[1]: Started ${name}.service - ${svc.desc}.`);
	return true;
}
function stopSvc(x, name) {
	const h = x.h, svc = h.svcs[name];
	if (svc.active !== "active") {
		svc.active = "inactive";
		return;
	}
	const q = h.procs.find((p) => p.pid === svc.pid);
	if (q) killTree(x, h, q, 15);
	h.procs = h.procs.filter((p) => !(p.ppid === svc.pid));
	h.journal.push({
		t: logTimeNow(),
		u: name,
		m: `systemd[1]: Stopping ${name}.service - ${svc.desc}...`
	}, {
		t: logTimeNow(),
		u: name,
		m: `systemd[1]: ${name}.service: Deactivated successfully.`
	}, {
		t: logTimeNow(),
		u: name,
		m: `systemd[1]: Stopped ${name}.service - ${svc.desc}.`
	});
	svc.active = "inactive";
	svc.pid = 0;
}
C.systemctl = (x) => {
	const h = x.h, a = x.argv.filter((v) => !/^--(no-pager|now|quiet|plain|all|full)$|^-l$|^-q$/.test(v)), now = x.argv.includes("--now");
	const verb = a.find((v) => !v.startsWith("-")) || "list-units", units = a.slice(a.indexOf(verb) + 1).filter((v) => !v.startsWith("-")).map((u) => u.replace(/\.service$/, ""));
	const unknown = (u) => {
		if (h.svcs[u]) return false;
		x.e(verb === "status" ? `Unit ${u}.service could not be found.\n` : `Failed to ${verb} ${u}.service: Unit ${u}.service not found.\n`);
		return true;
	};
	x.w._viz = {
		kind: "svc",
		unit: units[0]
	};
	switch (verb) {
		case "status": {
			if (!units.length) {
				x.o(`● ${h.name}\n    State: ${Object.values(h.svcs).some((s) => s.active === "failed") ? "degraded" : "running"}\n    Units: 241 loaded (incl. loaded aliases)\n     Jobs: 0 queued\n   Failed: ${Object.values(h.svcs).filter((s) => s.active === "failed").length} units\n    Since: Tue 2026-11-03 06:38:01 UTC; 1 week 5 days ago\n`);
				return 0;
			}
			let code = 0;
			for (const u of units) {
				if (unknown(u)) {
					code = 4;
					continue;
				}
				x.o(svcStatus(x, u));
				if (h.svcs[u].active !== "active") code = 3;
			}
			return code;
		}
		case "start":
		case "stop":
		case "restart":
		case "reload":
		case "try-restart":
		case "reload-or-restart": {
			let code = 0;
			for (const u of units) {
				if (unknown(u)) {
					code = 5;
					continue;
				}
				if (needRoot(x, verb, u)) return 1;
				if (verb === "stop") stopSvc(x, u);
				else if (verb === "reload") {
					if (u === "nginx") h.journal.push({
						t: logTimeNow(),
						u,
						m: "systemd[1]: Reloaded nginx.service - A high performance web server and a reverse proxy server."
					});
					else {
						x.e(`Failed to reload ${u}.service: Job type reload is not applicable for unit ${u}.service.\n`);
						code = 1;
					}
				} else {
					if (verb !== "start") stopSvc(x, u);
					if (!startSvc(x, u)) {
						x.e(`Job for ${u}.service failed because the control process exited with error code.\nSee "systemctl status ${u}.service" and "journalctl -xeu ${u}.service" for details.\n`);
						code = 1;
					}
				}
			}
			return code;
		}
		case "enable":
		case "disable":
			for (const u of units) {
				if (unknown(u)) return 1;
				if (needRoot(x, verb, u)) return 1;
				h.svcs[u].enabled = verb === "enable";
				x.e(verb === "enable" ? `Created symlink /etc/systemd/system/multi-user.target.wants/${u}.service → ${h.svcs[u].unit}.\n` : `Removed "/etc/systemd/system/multi-user.target.wants/${u}.service".\n`);
				if (now) verb === "enable" ? startSvc(x, u) : stopSvc(x, u);
			}
			return 0;
		case "is-active": {
			const s = h.svcs[units[0]];
			x.o((s ? s.active : "inactive") + "\n");
			return s && s.active === "active" ? 0 : 3;
		}
		case "is-enabled": {
			const s = h.svcs[units[0]];
			x.o((s ? s.enabled ? "enabled" : "disabled" : "not-found") + "\n");
			return s && s.enabled ? 0 : 1;
		}
		case "is-failed": {
			const s = h.svcs[units[0]];
			x.o((s ? s.active : "inactive") + "\n");
			return s && s.active === "failed" ? 0 : 1;
		}
		case "daemon-reload":
			if (uinfo(h, x.u).uid !== 0) {
				x.e("Failed to reload daemon: Interactive authentication required.\n");
				return 1;
			}
			return 0;
		case "cat":
			for (const u of units) {
				if (unknown(u)) return 1;
				const n = getNode(x.w, h, h.svcs[u].unit);
				x.o(`# ${h.svcs[u].unit}\n` + (n ? n.c : `[Unit]\nDescription=${h.svcs[u].desc}\n\n[Service]\nExecStart=${h.svcs[u].exec || "/usr/sbin/" + u}\n`));
			}
			return 0;
		case "list-units":
		case "list-unit-files":
		case "--failed": {
			const failed = x.argv.includes("--failed") || x.argv.includes("--state=failed") || verb === "--failed";
			const rows = Object.entries(h.svcs).filter(([, s]) => !failed || s.active === "failed");
			if (verb === "list-unit-files") {
				x.o("UNIT FILE          STATE    PRESET\n" + rows.map(([k, s]) => `${(k + ".service").padEnd(18)} ${(s.enabled ? "enabled" : "disabled").padEnd(8)} enabled`).join("\n") + `\n\n${rows.length} unit files listed.\n`);
				return 0;
			}
			x.o("  UNIT               LOAD   ACTIVE   SUB     DESCRIPTION\n" + rows.map(([k, s]) => `${s.active === "failed" ? "●" : " "} ${(k + ".service").padEnd(18)} loaded ${s.active.padEnd(8)} ${(s.active === "active" ? "running" : s.active === "failed" ? "failed" : "dead").padEnd(7)} ${s.desc}`).join("\n") + `\n\nLOAD   = Reflects whether the unit definition was properly loaded.\nACTIVE = The high-level unit activation state, i.e. generalization of SUB.\nSUB    = The low-level unit activation state, values depend on unit type.\n${rows.length} loaded units listed.\n`);
			return 0;
		}
	}
	x.e(`Unknown command verb '${verb}'.\n`);
	return 1;
};
C.service = (x) => {
	const [u, v] = x.argv;
	if (!u) {
		x.e("Usage: service < option > | --status-all | [ service_name [ command | --full-restart ] ]\n");
		return 1;
	}
	return C.systemctl(Object.assign({}, x, { argv: [v || "status", u] }));
};
C.journalctl = (x) => {
	const o = parseOpts(x.argv, "unpb", [
		"since",
		"until",
		"unit",
		"priority",
		"lines",
		"output"
	]), h = x.h;
	if (uinfo(h, x.u).uid !== 0 && !(uinfo(h, x.u).groups || []).includes("adm")) {
		x.e("Hint: You are currently not seeing messages from other users and the system.\n      Users in groups 'adm', 'systemd-journal' can see all messages.\n      Pass -q to turn off this notice.\n-- No entries --\n");
		return 1;
	}
	let L = (h.journal || []).slice();
	const unit = (o.v.u || o.L.unit || "").replace(/\.service$/, "");
	if (unit) L = L.filter((j) => j.u === unit);
	if (o.f.k || o.L.dmesg) L = L.filter((j) => j.u === "kernel");
	const pr = o.v.p || o.L.priority;
	if (pr && /err|0|1|2|3|crit|alert|emerg/.test(pr)) L = L.filter((j) => /error|fail|Out of memory|denied|timed out/i.test(j.m));
	const n = o.v.n || o.L.lines;
	if (n) L = L.slice(-+n);
	else if (o.f.e) L = L.slice(-20);
	if (o.f.r || o.L.reverse) L.reverse();
	const cat = (o.v.o || o.L.output) === "cat";
	if (!L.length) {
		x.o("-- No entries --\n");
		return 0;
	}
	x.o(L.map((j) => cat ? j.m.replace(/^[^:]+: /, "") : `${j.t} ${h.name} ${j.m}`).join("\n") + "\n");
	if (o.f.f || o.L.follow) x.e("[dojo] -f keeps following new lines until Ctrl-C. (simulated: stopped)\n");
	x.w._viz = {
		kind: "svc",
		unit,
		logs: 1
	};
	return 0;
};
C.dmesg = (x) => {
	if (uinfo(x.h, x.u).uid !== 0) {
		x.e("dmesg: read kernel buffer failed: Operation not permitted\n");
		return 1;
	}
	if (x.h.kind === "pod") {
		x.e(isBB(x) ? "dmesg: klogctl: Operation not permitted\n" : "dmesg: read kernel buffer failed: Operation not permitted\n");
		return 1;
	}
	const T = x.argv.includes("-T") || x.argv.includes("--ctime");
	x.o([
		[0, "Linux version 6.8.0-45-generic (buildd@lcy02-amd64-044) (x86_64-linux-gnu-gcc-13) #45-Ubuntu SMP PREEMPT_DYNAMIC"],
		[0, "Command line: BOOT_IMAGE=/vmlinuz-6.8.0-45-generic root=LABEL=cloudimg-rootfs ro console=ttyS0"],
		[1.9, "EXT4-fs (nvme0n1p1): mounted filesystem 6a1c… r/w with ordered data mode. Quota mode: none."],
		[4.2, "ena 0000:00:05.0 eth0: Elastic Network Adapter (ENA) found"],
		[812345.12, "python3 invoked oom-killer: gfp_mask=0x140cca(GFP_HIGHUSER_MOVABLE|__GFP_COMP), order=0, oom_score_adj=0"],
		[812345.13, "Out of memory: Killed process 1011 (python3) total-vm:2210340kB, anon-rss:1498212kB, file-rss:0kB, shmem-rss:0kB, UID:1000 pgtables:3120kB oom_score_adj:0"],
		[812350.4, "audit: type=1400 audit(1763197800.512:212): apparmor=\"DENIED\" operation=\"open\" profile=\"/usr/sbin/nginx\" name=\"/home/deploy/app/\" pid=812 comm=\"nginx\" requested_mask=\"r\" denied_mask=\"r\""]
	].map(([t, m]) => (T ? `[${t > 1e3 ? "Sun Nov 15 09:22:11 2026" : "Tue Nov  3 06:38:0" + Math.floor(t) + " 2026"}] ` : `[${t.toFixed(6).padStart(12)}] `) + m).join("\n") + "\n");
	x.w._viz = { kind: "res" };
	return 0;
};
C.mount = (x) => {
	if (x.argv.length && uinfo(x.h, x.u).uid !== 0) {
		x.e("mount: only root can do that\n");
		return 1;
	}
	x.o(dyn(x.w, x.h, "/proc/mounts").c.split("\n").filter(Boolean).map((l) => {
		const [d, m, t, o] = l.split(" ");
		return `${d} on ${m} type ${t} (${o})`;
	}).join("\n") + "\n");
	return 0;
};
C.sudo = (x) => {
	const h = x.h, me = uinfo(h, x.u);
	if (!(me.groups || []).includes("sudo") && me.uid !== 0) {
		x.e(`[sudo] password for ${x.u}: \n${x.u} is not in the sudoers file.\n`);
		return 1;
	}
	let a = x.argv.slice(), as = "root";
	if (!a.length) {
		x.e("usage: sudo -h | -K | -k | -V\nusage: sudo [-AbEHknPS] [-u user] [command [arg ...]]\n");
		return 1;
	}
	if (a[0] === "-l") {
		x.o(`Matching Defaults entries for ${x.u} on ${h.name}:\n    env_reset, mail_badpass, secure_path=/usr/local/sbin\\:/usr/local/bin\\:/usr/sbin\\:/usr/bin\\:/sbin\\:/bin\n\nUser ${x.u} may run the following commands on ${h.name}:\n    (ALL : ALL) ALL\n`);
		return 0;
	}
	if (a[0] === "-u") {
		as = a[1];
		a = a.slice(2);
		uinfo(h, as);
		if (!h.users[as]) {
			x.e(`sudo: unknown user ${as}\n`);
			return 1;
		}
	}
	if (!x.w.sudoOk) {
		x.w.sudoOk = 1;
		x.e(`[sudo] password for ${x.u}: ••••••••   [dojo: password accepted; sudo remembers it for 15 minutes]\n`);
	}
	if (a[0] === "-i" || a[0] === "-s" || a[0] === "su" && (!a[1] || a[1] === "-" || a[1] === "root") || [
		"bash",
		"sh",
		"zsh"
	].includes(a[0]) && a.length === 1) {
		if (x.notty) {
			x.e("sudo: a terminal is required here\n");
			return 1;
		}
		const s = newSession(x.w, x.s.h, as, a[0] === "zsh" ? "zsh" : "bash", {
			ppid: x.s.pid,
			login: a[0] === "-i" || a[1] === "-"
		});
		if (a[0] === "-s" || a[0] === "bash" || a[0] === "su" && !a[1]) s.cwd = x.s.cwd;
		x.w._viz = { kind: "where" };
		return 0;
	}
	return invoke(a, Object.assign({}, x, {
		u: as,
		s: Object.assign({}, x.s, { u: as })
	}));
};
C.su = (x) => {
	const target = x.argv.filter((v) => v !== "-" && v !== "-l")[0] || "root";
	uinfo(x.h, target);
	if (!x.h.users[target]) {
		x.e(`su: user ${target} does not exist or the user entry does not contain all the required fields\n`);
		return 1;
	}
	if (uinfo(x.h, x.u).uid !== 0) {
		x.e("Password: \nsu: Authentication failure\n");
		return 1;
	}
	newSession(x.w, x.s.h, target, "bash", { ppid: x.s.pid });
	x.w._viz = { kind: "where" };
	return 0;
};
var PKGS = {
	tree: ["tree"],
	jq: ["jq"],
	htop: ["htop"],
	strace: ["strace"],
	"net-tools": ["ifconfig", "netstat"],
	dnsutils: [
		"dig",
		"nslookup",
		"host"
	],
	"bind9-dnsutils": [
		"dig",
		"nslookup",
		"host"
	],
	"bind-tools": [
		"dig",
		"nslookup",
		"host"
	],
	"iputils-ping": ["ping"],
	iputils: ["ping"],
	procps: [
		"ps",
		"top",
		"pgrep",
		"pkill",
		"free",
		"uptime",
		"w",
		"watch"
	],
	iproute2: ["ip", "ss"],
	curl: ["curl"],
	wget: ["wget"],
	vim: ["vi", "vim"],
	"vim-tiny": ["vi"],
	lsof: ["lsof"],
	"netcat-openbsd": ["nc"],
	netcat: ["nc"],
	less: ["less"],
	file: ["file"],
	bash: ["bash"],
	tcpdump: ["tcpdump"],
	psmisc: ["killall", "pstree"],
	nano: ["nano"]
};
function addBins(h, pkg) {
	const b = PKGS[pkg];
	if (!b) return false;
	for (const c of b) if (!h.bins.includes(c)) h.bins.push(c);
	return true;
}
C.apt = C["apt-get"] = (x) => {
	const h = x.h, a = x.argv.filter((v) => !/^-(y|q|qq|-yes|-no-install-recommends|-assume-yes)$/.test(v)), verb = a[0], pkgs = a.slice(1), root = uinfo(h, x.u).uid === 0;
	if (x.name === "apt" && !x.notty) x.e("");
	if (verb === "update") {
		if (!root) {
			x.e("Reading package lists... Done\nE: Could not open lock file /var/lib/apt/lists/lock - open (13: Permission denied)\nE: Unable to lock directory /var/lib/apt/lists/\n");
			return 100;
		}
		h.aptUpdated = true;
		x.o(h.kind === "vm" ? "Hit:1 http://archive.ubuntu.com/ubuntu noble InRelease\nGet:2 http://security.ubuntu.com/ubuntu noble-security InRelease [126 kB]\nFetched 126 kB in 1s (148 kB/s)\nReading package lists... Done\nBuilding dependency tree... Done\n12 packages can be upgraded. Run 'apt list --upgradable' to see them.\n" : "Get:1 http://deb.debian.org/debian bookworm InRelease [151 kB]\nGet:2 http://deb.debian.org/debian bookworm/main amd64 Packages [8789 kB]\nFetched 8940 kB in 2s (4470 kB/s)\nReading package lists... Done\n");
		return 0;
	}
	if (verb === "install") {
		if (!root) {
			x.e("E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?\n");
			x.w._viz = {
				kind: "perm",
				path: "/var/lib/dpkg/lock-frontend",
				denied: "w"
			};
			return 100;
		}
		if (h.kind === "pod" && !h.aptUpdated) {
			x.o("Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n");
			x.e(`E: Unable to locate package ${pkgs[0]}\n`);
			x.e("[dojo] Container images ship with empty package lists. Run apt-get update first.\n");
			return 100;
		}
		x.o("Reading package lists... Done\nBuilding dependency tree... Done\nReading state information... Done\n");
		for (const p of pkgs) {
			if (!PKGS[p]) {
				x.e(`E: Unable to locate package ${p}\n`);
				return 100;
			}
			if (PKGS[p].every((b) => h.bins.includes(b))) {
				x.o(`${p} is already the newest version.\n0 upgraded, 0 newly installed, 0 to remove and 12 not upgraded.\n`);
				continue;
			}
			x.o(`The following NEW packages will be installed:\n  ${p}\n0 upgraded, 1 newly installed, 0 to remove and 12 not upgraded.\nNeed to get 147 kB of archives.\nGet:1 http://${h.kind === "vm" ? "archive.ubuntu.com/ubuntu noble/main" : "deb.debian.org/debian bookworm/main"} amd64 ${p} [147 kB]\nFetched 147 kB in 0s (1210 kB/s)\nSelecting previously unselected package ${p}.\nUnpacking ${p} ...\nSetting up ${p} ...\n`);
			addBins(h, p);
		}
		x.w._viz = {
			kind: "where",
			pkg: pkgs
		};
		return 0;
	}
	if (verb === "remove" || verb === "purge") {
		if (!root) {
			x.e("E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)\nE: Unable to acquire the dpkg frontend lock (/var/lib/dpkg/lock-frontend), are you root?\n");
			return 100;
		}
		for (const p of pkgs) {
			h.bins = h.bins.filter((b) => !(PKGS[p] || []).includes(b));
			x.o(`Removing ${p} ...\n`);
		}
		return 0;
	}
	if (verb === "list") {
		x.o("Listing... Done\n" + Object.keys(PKGS).filter((p) => PKGS[p].every((b) => h.bins.includes(b))).map((p) => `${p}/now 1.0 amd64 [installed]`).join("\n") + "\n");
		return 0;
	}
	if (verb === "search" || verb === "show" || verb === "policy") {
		x.o(Object.keys(PKGS).filter((p) => p.includes(pkgs[0] || "")).map((p) => `${p}/stable 1.0 amd64\n  provides: ${PKGS[p].join(", ")}\n`).join("\n"));
		return 0;
	}
	x.e(`E: Invalid operation ${verb || ""}\n`);
	return 100;
};
C.apk = (x) => {
	const h = x.h, a = x.argv.filter((v) => !/^--(no-cache|update)$/.test(v)), verb = a[0], pkgs = a.slice(1).filter((p) => !p.startsWith("-"));
	if (verb === "add" || verb === "del" || verb === "update") {
		if (uinfo(h, x.u).uid !== 0) {
			x.e("ERROR: Unable to lock database: Permission denied\nERROR: Failed to open apk database: Permission denied\n");
			return 99;
		}
		x.o("fetch https://dl-cdn.alpinelinux.org/alpine/v3.20/main/x86_64/APKINDEX.tar.gz\nfetch https://dl-cdn.alpinelinux.org/alpine/v3.20/community/x86_64/APKINDEX.tar.gz\n");
		if (verb === "update") {
			x.o("v3.20.3-215-g3a1b2c4 [https://dl-cdn.alpinelinux.org/alpine/v3.20/main]\nOK: 24166 distinct packages available\n");
			return 0;
		}
		const bad = pkgs.filter((p) => !PKGS[p]);
		if (bad.length) {
			x.e(`ERROR: unable to select packages:\n${bad.map((p) => `  ${p} (no such package):\n    required by: world[${p}]`).join("\n")}\n`);
			return 1;
		}
		pkgs.forEach((p, i) => {
			if (verb === "add") {
				x.o(`(${i + 1}/${pkgs.length}) Installing ${p} (${p === "curl" ? "8.11.0-r2" : "1.0-r0"})\n`);
				addBins(h, p);
			} else {
				x.o(`(${i + 1}/${pkgs.length}) Purging ${p}\n`);
				h.bins = h.bins.filter((b) => !(PKGS[p] || []).includes(b));
			}
		});
		x.o("Executing busybox-1.36.1-r29.trigger\nOK: 13 MiB in 22 packages\n");
		x.w._viz = {
			kind: "where",
			pkg: pkgs
		};
		return 0;
	}
	if (verb === "info" || verb === "list") {
		x.o("musl\nbusybox\nalpine-baselayout\nca-certificates-bundle\n" + Object.keys(PKGS).filter((p) => PKGS[p].every((b) => h.bins.includes(b)) && !["bash"].includes(p)).join("\n") + "\n");
		return 0;
	}
	x.e(`apk-tools 2.14.4, compiled for x86_64.\n\nusage: apk [<OPTIONS>...] COMMAND [<ARGUMENTS>...]\n`);
	return 1;
};
var myIp = (h) => h.net.ifs.find((i) => i.n === "eth0").ip;
C.ip = (x) => {
	const a = x.argv.filter((v) => !/^-(br|brief|4|6|c|color|s)$/.test(v)), br = x.argv.some((v) => /^-(br|brief)$/.test(v)), h = x.h, obj = a[0] || "";
	x.w._viz = { kind: "net" };
	if (/^a(d(dr?)?)?$/.test(obj) || obj === "address") {
		if (br) {
			x.o(h.net.ifs.map((i) => `${i.n.padEnd(16)} ${(i.n === "lo" ? "UNKNOWN" : "UP").padEnd(14)} ${i.ip}${i.n === "lo" ? " ::1/128" : ""}`).join("\n") + "\n");
			return 0;
		}
		x.o(h.net.ifs.map((i, k) => `${k + 1}: ${i.n}${h.kind === "pod" && i.n === "eth0" ? "@if" + (14 + k) : ""}: <${i.n === "lo" ? "LOOPBACK,UP,LOWER_UP" : "BROADCAST,MULTICAST,UP,LOWER_UP"}> mtu ${i.n === "lo" ? 65536 : h.kind === "pod" ? 1460 : 9001} qdisc ${i.n === "lo" ? "noqueue" : "mq"} state ${i.n === "lo" ? "UNKNOWN" : "UP"} group default qlen 1000\n    link/${i.n === "lo" ? "loopback" : "ether"} ${i.mac || "00:00:00:00:00:00"} brd ${i.n === "lo" ? "00:00:00:00:00:00" : "ff:ff:ff:ff:ff:ff"}\n    inet ${i.ip} ${i.n === "lo" ? "" : "brd " + i.ip.replace(/\.\d+\/\d+$/, ".255") + " "}scope ${i.n === "lo" ? "host" : "global"} ${i.n}\n       valid_lft forever preferred_lft forever`).join("\n") + "\n");
		return 0;
	}
	if (/^r(o(u(te?)?)?)?$/.test(obj)) {
		if (a[1] === "get") {
			const ip = resolveName(x, a[2] || "").ip || a[2];
			const local = /^10\.0\.1\.|^10\.244\.\d+\./.test(ip) && ip.split(".").slice(0, 3).join(".") === myIp(h).split(".").slice(0, 3).join(".");
			x.o(`${ip} ${local ? "" : "via " + h.net.gw + " "}dev eth0 src ${myIp(h).split("/")[0]} uid ${uinfo(h, x.u).uid} \n    cache \n`);
			return 0;
		}
		const net = myIp(h).replace(/\.\d+\/(\d+)$/, ".0/$1");
		x.o(`default via ${h.net.gw} dev eth0 ${h.kind === "vm" ? "proto dhcp src " + myIp(h).split("/")[0] + " metric 100 " : ""}\n${net} dev eth0 proto kernel scope link src ${myIp(h).split("/")[0]}${h.kind === "vm" ? " metric 100" : ""} \n`);
		return 0;
	}
	if (/^l(i(nk?)?)?$/.test(obj)) {
		x.o(h.net.ifs.map((i, k) => `${k + 1}: ${i.n}: <${i.n === "lo" ? "LOOPBACK,UP,LOWER_UP" : "BROADCAST,MULTICAST,UP,LOWER_UP"}> mtu 1500 state ${i.n === "lo" ? "UNKNOWN" : "UP"}\n    link/${i.n === "lo" ? "loopback" : "ether"} ${i.mac || ""}`).join("\n") + "\n");
		return 0;
	}
	if (/^n(e(i(gh?)?)?)?$/.test(obj)) {
		x.o(`${h.net.gw} dev eth0 lladdr 0a:1b:2c:3d:4e:5f REACHABLE\n`);
		return 0;
	}
	x.e(isBB(x) ? "BusyBox v1.36.1 multi-call binary.\n\nUsage: ip [OPTIONS] address|route|link|tunnel|neigh|rule [ARGS]\n" : "Usage: ip [ OPTIONS ] OBJECT { COMMAND | help }\nwhere  OBJECT := { address | link | route | neigh | rule | ... }\n");
	return obj ? 1 : 255;
};
C.ifconfig = (x) => {
	x.o(x.h.net.ifs.slice().reverse().map((i) => `${i.n.padEnd(10)}Link encap:${i.n === "lo" ? "Local Loopback" : "Ethernet  HWaddr " + i.mac.toUpperCase()}\n          inet addr:${i.ip.split("/")[0]}  ${i.n === "lo" ? "" : "Bcast:" + i.ip.replace(/\.\d+\/\d+$/, ".255") + "  "}Mask:255.${i.n === "lo" ? "0.0.0" : "255.255.0"}\n          UP ${i.n === "lo" ? "LOOPBACK " : "BROADCAST "}RUNNING  MTU:${i.n === "lo" ? 65536 : 1460}  Metric:1\n          RX packets:184223 errors:0 dropped:0 overruns:0 frame:0\n          TX packets:171920 errors:0 dropped:0 overruns:0 carrier:0\n`).join("\n"));
	x.w._viz = { kind: "net" };
	return 0;
};
function listeners(x) {
	return x.h.procs.filter((q) => q.port).map((q) => ({
		q,
		addr: /nginx|sshd/.test(q.cmd) || q.port === 3e3 || q.port === 8e3 ? "0.0.0.0" : "0.0.0.0",
		port: q.port
	}));
}
C.ss = (x) => {
	const f = parseOpts(x.argv).f, root = uinfo(x.h, x.u).uid === 0;
	if (f.s) {
		x.o(`Total: 214\nTCP:   ${listeners(x).length + 3} (estab 2, closed 0, orphaned 0, timewait 0)\n`);
		return 0;
	}
	const L = listeners(x);
	x.o(f.l ? "State  Recv-Q Send-Q Local Address:Port  Peer Address:Port Process\n" : "State  Recv-Q Send-Q    Local Address:Port      Peer Address:Port Process\n");
	const proc = (q) => f.p && (root || q.u === x.u) ? `users:(("${baseOf(shortCmd(q)).replace(/:$/, "").replace(/^nginx.*/, "nginx")}",pid=${q.pid},fd=${q.port === 22 ? 3 : 6}))` : "";
	for (const { q, addr, port } of L) x.o(`LISTEN 0      ${String(q.port === 80 ? 511 : 128).padEnd(6)} ${(addr + ":" + (f.n ? port : {
		22: "ssh",
		80: "http"
	}[port] || port)).padStart(17)} ${"0.0.0.0:*".padStart(18)} ${proc(q)}\n`);
	if (!f.l || f.a) {
		if (x.h.kind === "vm") x.o(`ESTAB  0      0           10.0.1.12:22         10.0.1.5:52144 ${f.p && root ? "users:((\"sshd\",pid=1340,fd=4))" : ""}\nESTAB  0      0           127.0.0.1:46210     127.0.0.1:8000  \n`);
	}
	if (f.p && !root && L.some((l) => l.q.u !== x.u)) x.e("[dojo] Process names show only for your own processes. Use sudo ss -tlnp to see them all.\n");
	x.w._viz = {
		kind: "net",
		listen: 1
	};
	return 0;
};
C.netstat = (x) => {
	const o = parseOpts(x.argv), L = listeners(x);
	x.o("Active Internet connections (" + (o.f.l ? "only servers" : "servers and established") + ")\nProto Recv-Q Send-Q Local Address           Foreign Address         State       " + (o.f.p ? "PID/Program name" : "") + "\n");
	for (const { q, port } of L) x.o(`tcp        0      0 ${("0.0.0.0:" + port).padEnd(23)} ${"0.0.0.0:*".padEnd(23)} LISTEN      ${o.f.p ? q.pid + "/" + baseOf(shortCmd(q)) : ""}\n`);
	x.w._viz = {
		kind: "net",
		listen: 1
	};
	return 0;
};
C.ping = (x) => {
	const o = parseOpts(x.argv, "cWwi"), host = o.a[0], n = Math.min(+(o.v.c || 4), 10);
	if (!host) {
		x.e(isBB(x) ? "BusyBox v1.36.1 multi-call binary.\n\nUsage: ping [OPTIONS] HOST\n" : "ping: usage error: Destination address required\n");
		return 2;
	}
	const r = resolveName(x, host);
	x.w._viz = {
		kind: "net",
		conn: {
			host,
			res: r.err ? "nxdomain" : "icmp",
			ip: r.ip,
			via: r.via
		}
	};
	if (r.err) {
		x.e(isBB(x) ? `ping: bad address '${host}'\n` : `ping: ${host}: Temporary failure in name resolution\n`);
		return 2;
	}
	const ip = r.ip, mine = ip === "127.0.0.1" || ip === myIp(x.h).split("/")[0];
	const answers = mine || /^10\.244\./.test(ip) && x.h.kind === "pod" || WORLD.REMOTES[ip + ":80"] && !/^10\.96\./.test(ip) || ip === "93.184.215.14" || ip === "140.82.112.6";
	x.o(`PING ${host} (${ip}) 56(84) bytes of data.\n`.replace(" 56(84) bytes", isBB(x) ? ": 56 data bytes" : " 56(84) bytes").replace("of data.", isBB(x) ? "" : "of data."));
	if (answers) for (let i = 1; i <= n; i++) x.o(`64 bytes from ${mine ? host === "localhost" ? "localhost (127.0.0.1)" : ip : ip}: ${isBB(x) ? "seq=" + (i - 1) : "icmp_seq=" + i} ttl=${mine ? 64 : 54} time=${mine ? "0.04" + i : (11 + i * .3).toFixed(1)} ms\n`);
	x.o(`\n--- ${host} ping statistics ---\n${n} packets transmitted, ${answers ? n : 0} ${isBB(x) ? "packets " : ""}received, ${answers ? "0" : "100"}% packet loss${isBB(x) ? "" : ", time " + (n - 1) * 1001 + "ms"}\n${answers ? isBB(x) ? "round-trip min/avg/max = 11.2/11.9/12.4 ms\n" : `rtt min/avg/max/mdev = ${mine ? "0.041/0.043/0.046/0.002" : "11.300/11.750/12.200/0.330"} ms\n` : ""}`);
	if (!o.v.c) x.e("[dojo] Without -c, ping runs until Ctrl-C. (simulated: stopped after 4)\n");
	if (!answers && /^10\.96\./.test(ip)) x.e("[dojo] Service IPs (10.96.x.x) are virtual: kube-proxy forwards TCP/UDP ports, so ping never answers. Use nc -zv or curl instead.\n");
	return answers ? 0 : 1;
};
function dnsServer(h) {
	return h.net.dnsServer;
}
C.nslookup = (x) => {
	const host = x.argv.filter((a) => !a.startsWith("-"))[0];
	if (!host) {
		x.e("nslookup: interactive mode is not simulated; use nslookup <name>\n");
		return 1;
	}
	const r = resolveName(x, host), srv = dnsServer(x.h);
	x.w._viz = {
		kind: "dns",
		name: host,
		r
	};
	x.o(`Server:\t\t${srv}\nAddress:\t${srv}${isBB(x) ? ":53" : "#53"}\n\n`);
	if (r.err) {
		if (isBB(x) && x.h.kind === "pod") x.e(r.via.map((v) => `** server can't find ${v.q}: NXDOMAIN\n`).join(""));
		else x.e(`** server can't find ${host}: NXDOMAIN\n`);
		return 1;
	}
	if (/hosts/.test((r.via[0] || {}).ans || "") && !isBB(x)) {
		x.o(`Non-authoritative answer:\nName:\t${host}\nAddress: ${r.ip}\n`);
		return 0;
	}
	x.o(`${x.h.kind === "vm" ? "Non-authoritative answer:\n" : ""}Name:\t${r.fqdn}\nAddress: ${r.ip}\n${isBB(x) ? "\n" : ""}`);
	return 0;
};
C.dig = (x) => {
	const short = x.argv.includes("+short"), host = x.argv.filter((a) => !a.startsWith("+") && !a.startsWith("@") && !/^(A|AAAA|MX|TXT|CNAME|NS)$/.test(a))[0] || ".", srv = (x.argv.find((a) => a.startsWith("@")) || "@" + dnsServer(x.h)).slice(1);
	const r = x.argv.includes("+search") ? resolveName(x, host) : (() => {
		const ip = (x.h.kind === "pod" ? WORLD.DNS_CLUSTER[host.replace(/\.$/, "")] : null) || WORLD.DNS_PUBLIC[host.replace(/\.$/, "")];
		return ip ? {
			ip,
			fqdn: host.replace(/\.$/, ""),
			via: [{
				q: host,
				ans: ip
			}]
		} : {
			err: "nxdomain",
			via: [{
				q: host,
				ans: "NXDOMAIN"
			}]
		};
	})();
	x.w._viz = {
		kind: "dns",
		name: host,
		r,
		dig: 1
	};
	if (short) {
		if (!r.err) x.o(r.ip + "\n");
		return 0;
	}
	x.o(`\n; <<>> DiG 9.18.28-0ubuntu0.24.04.1-Ubuntu <<>> ${x.argv.join(" ")}\n;; global options: +cmd\n;; Got answer:\n;; ->>HEADER<<- opcode: QUERY, status: ${r.err ? "NXDOMAIN" : "NOERROR"}, id: 41267\n;; flags: qr rd ra; QUERY: 1, ANSWER: ${r.err ? 0 : 1}, AUTHORITY: 0, ADDITIONAL: 1\n\n;; QUESTION SECTION:\n;${(r.fqdn || host).replace(/\.?$/, ".")}\t\t\tIN\tA\n`);
	if (!r.err) x.o(`\n;; ANSWER SECTION:\n${r.fqdn.replace(/\.?$/, ".")}\t\t${/^10\./.test(r.ip) ? 30 : 1847}\tIN\tA\t${r.ip}\n`);
	x.o(`\n;; Query time: ${r.err ? 4 : 12} msec\n;; SERVER: ${srv}#53(${srv}) (UDP)\n;; WHEN: Sun Nov 15 09:42:00 UTC 2026\n;; MSG SIZE  rcvd: 56\n\n`);
	if (r.err && x.h.kind === "pod" && !host.includes(".")) x.e("[dojo] dig does not use the search domains in /etc/resolv.conf. Try: dig +search " + host + "  (or the full name)\n");
	return 0;
};
C.host = (x) => {
	const n = x.argv[0];
	if (!n) {
		x.e("Usage: host [-aCdilrTvVw] hostname [server]\n");
		return 1;
	}
	const r = resolveName(x, n);
	x.w._viz = {
		kind: "dns",
		name: n,
		r
	};
	if (r.err) {
		x.e(`Host ${n} not found: 3(NXDOMAIN)\n`);
		return 1;
	}
	x.o(`${r.fqdn} has address ${r.ip}\n`);
	return 0;
};
C.getent = (x) => {
	const [db, key] = x.argv;
	if (db === "hosts" || db === "ahosts") {
		const r = resolveName(x, key || "");
		x.w._viz = {
			kind: "dns",
			name: key,
			r
		};
		if (r.err) return 2;
		x.o(`${r.ip.padEnd(15)} ${r.fqdn}\n`);
		return 0;
	}
	if (db === "passwd" || db === "group") {
		const n = getNode(x.w, x.h, "/etc/" + db);
		const L = lines(n ? n.c : "");
		const out = key ? L.filter((l) => l.split(":")[0] === key) : L;
		x.o(out.map((l) => l + "\n").join(""));
		return out.length ? 0 : 2;
	}
	x.e(`Unknown database: ${db}\n`);
	return 1;
};
function parseUrl(u) {
	const m = /^(?:(https?):\/\/)?([^/:?#\s]+)(?::(\d+))?([^\s#]*)?/.exec(u || "");
	if (!m) return null;
	const scheme = m[1] || "http";
	return {
		scheme,
		host: m[2],
		port: +(m[3] || (scheme === "https" ? 443 : 80)),
		path: m[4] || "/"
	};
}
function httpResponse(x, conn, u, method) {
	const R = (code, body, ctype = "text/plain", extra = {}) => ({
		code,
		reason: {
			200: "OK",
			301: "Moved Permanently",
			403: "Forbidden",
			404: "Not Found",
			500: "Internal Server Error",
			502: "Bad Gateway",
			504: "Gateway Timeout"
		}[code],
		headers: Object.assign({
			"Content-Type": ctype,
			"Content-Length": String(body.length)
		}, extra),
		body
	});
	if (conn.local) {
		const q = conn.local, h = x.h;
		if (/nginx/.test(q.cmd)) {
			const app = h.procs.find((p) => p.port === 8e3), sv = {
				Server: "nginx/1.24.0 (Ubuntu)",
				Date: "Sun, 15 Nov 2026 09:42:00 GMT",
				Connection: "keep-alive"
			};
			if (!app) {
				(h.journal || []).push({
					t: logTimeNow(),
					u: "nginx",
					m: "nginx[812]: connect() failed (111: Connection refused) while connecting to upstream, upstream: \"http://127.0.0.1:8000/\""
				});
				return R(502, "<html>\r\n<head><title>502 Bad Gateway</title></head>\r\n<body>\r\n<center><h1>502 Bad Gateway</h1></center>\r\n<hr><center>nginx/1.24.0 (Ubuntu)</center>\r\n</body>\r\n</html>\r\n", "text/html", sv);
			}
			if (/^\/api\/orders/.test(u.path)) return R(504, "<html>\r\n<head><title>504 Gateway Time-out</title></head>\r\n<body>\r\n<center><h1>504 Gateway Time-out</h1></center>\r\n<hr><center>nginx/1.24.0 (Ubuntu)</center>\r\n</body>\r\n</html>\r\n", "text/html", sv);
			return R(200, "ok\n", "text/plain", sv);
		}
		if (/http\.server/.test(q.cmd)) {
			const dir = q.cwd || "/";
			return R(200, `<!DOCTYPE HTML>\n<html lang="en">\n<head><title>Directory listing for /</title></head>\n<body>\n<h1>Directory listing for /</h1>\n<hr>\n<ul>\n${children(x.w, h, dir).filter((c) => !c.startsWith(".")).map((n) => `<li><a href="${n}">${n}</a></li>`).join("\n")}\n</ul>\n<hr>\n</body>\n</html>\n`, "text/html; charset=utf-8", { Server: "SimpleHTTP/0.6 Python/3.12.3" });
		}
		if (/app\.py/.test(q.cmd)) return /^\/api\/orders/.test(u.path) ? R(500, "{\"error\":\"db: could not connect to db.internal:5432: connection timed out\"}\n", "application/json", { Server: "BaseHTTP/0.6 Python/3.12.3" }) : R(200, "ok\n", "text/plain", { Server: "BaseHTTP/0.6 Python/3.12.3" });
		if (/node server/.test(q.cmd)) return R(200, `{"ok":true,"pod":"${h.name}"}`, "application/json");
		if (/payments/.test(q.cmd)) return R(200, "{\"status\":\"healthy\"}", "application/json");
		return R(200, "ok\n");
	}
	const rem = conn.rem;
	return R(rem.code || 200, rem.body + (rem.body.endsWith("\n") ? "" : ""), rem.ctype, rem.server ? { Server: rem.server } : {});
}
C.curl = (x) => {
	const o = parseOpts(x.argv, "oXHdwmuAe", [
		"connect-timeout",
		"max-time",
		"data",
		"header",
		"request",
		"write-out",
		"output",
		"user-agent"
	]), f = o.f;
	const url = o.a[0];
	if (!url) {
		x.e("curl: try 'curl --help' or 'curl --manual' for more information\n");
		return 2;
	}
	const u = parseUrl(url);
	if (!u) {
		x.e(`curl: (3) URL rejected: Malformed input to a URL function\n`);
		return 3;
	}
	const method = o.v.X || o.L.request || (o.v.d || o.L.data ? "POST" : f.I || o.L.head ? "HEAD" : "GET");
	const conn = netConnect(x, u.host, u.port);
	x.w._viz = {
		kind: "net",
		conn: Object.assign({
			tool: "curl",
			url,
			path: u.path
		}, conn)
	};
	const silent = f.s && !f.S, quietMeter = f.s, v = f.v || o.L.verbose, tmo = +(o.v.m || o.L["max-time"] || o.L["connect-timeout"] || 0);
	const vlog = (t) => {
		if (v) x.e(t);
	};
	if (conn.res === "nxdomain") {
		vlog(`* Could not resolve host: ${u.host}\n`);
		if (!silent) x.e(`curl: (6) Could not resolve host: ${u.host}\n`);
		return 6;
	}
	vlog(`*   Trying ${conn.ip}:${u.port}...\n`);
	if (conn.res === "refused") {
		if (!silent) x.e(`curl: (7) Failed to connect to ${u.host} port ${u.port} after 0 ms: Couldn't connect to server\n`);
		return 7;
	}
	if (conn.res === "timeout") {
		const ms = tmo ? tmo * 1e3 + 1 : 133412;
		if (!silent) x.e(tmo ? `curl: (28) Connection timed out after ${ms} milliseconds\n` : `curl: (28) Failed to connect to ${u.host} port ${u.port} after ${ms} ms: Couldn't connect to server\n`);
		if (!tmo) x.e("[dojo] No answer at all = a firewall/security group is dropping packets (not \"refused\"). Use -m 5 to give up sooner.\n");
		return 28;
	}
	if (conn.kind === "tcp") {
		vlog(`* Connected to ${u.host} (${conn.ip}) port ${u.port}\n> ${method} ${u.path} HTTP/1.1\n> Host: ${u.host}${u.port === 80 || u.port === 443 ? "" : ":" + u.port}\n> User-Agent: curl/8.5.0\n> Accept: */*\n>\n`);
		if (!silent) x.e(`curl: (52) Empty reply from server\n`);
		x.e(`[dojo] The port is open but it doesn't speak HTTP (port ${u.port} — a database?). Check it with nc -zv ${u.host} ${u.port}\n`);
		return 52;
	}
	if (u.scheme === "http" && conn.rem && conn.rem.tls) {
		if (!silent) x.e(`curl: (52) Empty reply from server\n`);
		return 52;
	}
	const res = httpResponse(x, conn, u, method);
	if (v) x.e(`* Connected to ${u.host} (${conn.ip}) port ${u.port}\n${u.scheme === "https" ? "* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384\n" : ""}> ${method} ${u.path} HTTP/1.1\n> Host: ${u.host}${u.port === 80 || u.port === 443 ? "" : ":" + u.port}\n> User-Agent: curl/8.5.0\n> Accept: */*\n>\n< HTTP/1.1 ${res.code} ${res.reason}\n` + Object.entries(res.headers).map(([k, vv]) => `< ${k}: ${vv}\n`).join("") + "<\n");
	const head = `HTTP/1.1 ${res.code} ${res.reason}\r\n` + Object.entries(res.headers).map(([k, vv]) => `${k}: ${vv}\r\n`).join("") + "\r\n";
	if (f.f && res.code >= 400) {
		if (!silent) x.e(`curl: (22) The requested URL returned error: ${res.code}\n`);
		return 22;
	}
	let out = method === "HEAD" ? head : (f.i ? head : "") + res.body;
	const ofile = o.v.o || o.L.output || (f.O ? baseOf(u.path) || "index.html" : null);
	if (ofile && ofile !== "-") {
		const p = abs(x, ofile);
		let n = getNode(x.w, x.h, p);
		if (!n) {
			if (!canCreate(x, p, "curl", "open")) {
				x.e(`curl: (23) Failure writing output to destination\n`);
				return 23;
			}
			mkNode(x, p, {
				t: "f",
				m: modeFromUmask(x.s, false),
				c: ""
			});
			n = getNode(x.w, x.h, p);
		} else if (!can(x.h, x.u, n, "w")) {
			x.e(`Warning: Failed to open the file ${ofile}: Permission denied\ncurl: (23) Failure writing output to destination\n`);
			return 23;
		}
		n.c = res.body;
		n.d = 0;
		touched(x, real(x.h, p), "write");
		if (!quietMeter) x.e(`  % Total    % Received % Xferd  Average Speed   Time    Time     Time  Current\n                                 Dload  Upload   Total   Spent    Left  Speed\n100  ${String(res.body.length).padStart(5)}  100  ${String(res.body.length).padStart(5)}    0     0   41k      0 --:--:-- --:--:-- --:--:-- 41.2k\n`);
		out = "";
	}
	const wfmt = o.v.w || o.L["write-out"];
	if (wfmt) out += unescape(wfmt.replace(/%\{http_code\}/g, res.code).replace(/%\{time_total\}/g, "0.012345").replace(/%\{remote_ip\}/g, conn.ip).replace(/%\{size_download\}/g, res.body.length));
	x.o(out);
	return 0;
};
C.wget = (x) => {
	const o = parseOpts(x.argv, "OTt", ["timeout"]), url = o.a[0];
	if (!url) {
		x.e(isBB(x) ? "BusyBox v1.36.1 multi-call binary.\n\nUsage: wget [-cqS] [--spider] [-O FILE] [-T SEC] URL...\n" : "wget: missing URL\n");
		return 1;
	}
	const u = parseUrl(url), conn = netConnect(x, u.host, u.port);
	x.w._viz = {
		kind: "net",
		conn: Object.assign({
			tool: "wget",
			url,
			path: u.path
		}, conn)
	};
	const q = o.f.q, bb = isBB(x);
	if (!q && !bb) x.e(`--2026-11-15 09:42:00--  ${url}\nResolving ${u.host} (${u.host})... ${conn.ip || ""}\n`);
	if (conn.res === "nxdomain") {
		x.e(bb ? `wget: bad address '${u.host}'\n` : `failed: Name or service not known.\nwget: unable to resolve host address '${u.host}'\n`);
		return bb ? 1 : 4;
	}
	if (!q && bb) x.e(`Connecting to ${u.host} (${conn.ip}:${u.port})\n`);
	if (conn.res === "refused") {
		x.e(bb ? `wget: can't connect to remote host (${conn.ip}): Connection refused\n` : `Connecting to ${u.host} (${u.host})|${conn.ip}|:${u.port}... failed: Connection refused.\n`);
		return bb ? 1 : 4;
	}
	if (conn.res === "timeout") {
		x.e(bb ? "wget: download timed out\n" : `Connecting to ${u.host} (${u.host})|${conn.ip}|:${u.port}... failed: Connection timed out.\n`);
		return bb ? 1 : 4;
	}
	if (conn.kind === "tcp") {
		x.e(bb ? "wget: error getting response: Connection reset by peer\n" : "Read error (Connection reset by peer) in headers.\n");
		return 1;
	}
	const res = httpResponse(x, conn, u, "GET");
	if (res.code >= 400) {
		x.e(bb ? `wget: server returned error: HTTP/1.1 ${res.code} ${res.reason}\n` : `HTTP request sent, awaiting response... ${res.code} ${res.reason}\n2026-11-15 09:42:00 ERROR ${res.code}: ${res.reason}.\n`);
		return 8;
	}
	if (o.L.spider) {
		x.e(bb ? "" : "Remote file exists.\n");
		return 0;
	}
	const ofile = o.v.O != null ? o.v.O : baseOf(u.path) || "index.html";
	if (ofile === "-") {
		if (!q) x.e(bb ? "writing to stdout\n" : "");
		x.o(res.body);
		if (!q && bb) x.e(`-                    100% |********************************|    ${res.body.length}  0:00:00 ETA\nwritten to stdout\n`);
		return 0;
	}
	const p = abs(x, ofile);
	let n = getNode(x.w, x.h, p);
	if (!n) {
		if (!canCreate(x, p, "wget", "create")) return 1;
		mkNode(x, p, {
			t: "f",
			m: modeFromUmask(x.s, false),
			c: ""
		});
		n = getNode(x.w, x.h, p);
	}
	n.c = res.body;
	if (!q) x.e(bb ? `saving to '${ofile}'\n${ofile.padEnd(20)} 100% |********************************|    ${res.body.length}  0:00:00 ETA\n'${ofile}' saved\n` : `HTTP request sent, awaiting response... 200 OK\nLength: ${res.body.length}\nSaving to: '${ofile}'\n\n'${ofile}' saved [${res.body.length}/${res.body.length}]\n`);
	return 0;
};
C.nc = (x) => {
	const o = parseOpts(x.argv, "wpq"), [host, port] = o.a;
	if (o.f.l) {
		x.e("[dojo] nc -l waits for a connection forever. Run it in the background: nc -l -p 9000 &\n");
		return 1;
	}
	if (!host || !port) {
		x.e(isBB(x) ? "BusyBox v1.36.1 multi-call binary.\n\nUsage: nc [OPTIONS] HOST PORT  - connect\n" : "usage: nc [-46CDdFhklNnrStUuvZz] [-I length] [-i interval] [-M ttl]\n	  [-m minttl] [-O length] [-P proxy_username] [-p source_port]\n	  [-q seconds] [-s sourceaddr] [-T keyword] [-V rtable] [-W recvlimit]\n	  [-w timeout] [-X proxy_protocol] [-x proxy_address[:port]]\n	  [destination] [port]\n");
		return 1;
	}
	const conn = netConnect(x, host, +port);
	x.w._viz = {
		kind: "net",
		conn: Object.assign({ tool: "nc" }, conn)
	};
	const bb = isBB(x), v = o.f.v || o.f.z;
	if (conn.res === "nxdomain") {
		x.e(bb ? `nc: bad address '${host}'\n` : `nc: getaddrinfo for host "${host}" port ${port}: Name or service not known\n`);
		return 1;
	}
	if (conn.res === "refused") {
		if (v) x.e(bb ? `nc: ${host} (${conn.ip}:${port}): Connection refused\n` : `nc: connect to ${host} (${conn.ip}) port ${port} (tcp) failed: Connection refused\n`);
		return 1;
	}
	if (conn.res === "timeout") {
		if (v) x.e(bb ? `nc: ${host} (${conn.ip}:${port}): Operation timed out\n` : `nc: connect to ${host} (${conn.ip}) port ${port} (tcp) timed out: Operation now in progress\n`);
		return 1;
	}
	if (v) x.e(bb ? `${host} (${conn.ip}:${port}) open\n` : `Connection to ${host} (${conn.ip}) ${port} port [tcp/${{
		22: "ssh",
		80: "http",
		443: "https",
		5432: "postgresql",
		3e3: "*",
		8e3: "*",
		8080: "http-alt"
	}[+port] || "*"}] succeeded!\n`);
	if (!o.f.z && x.in && x.in.s && conn.kind === "http") {
		const res = httpResponse(x, conn, { path: "/" }, "GET");
		x.o(`HTTP/1.1 ${res.code} ${res.reason}\r\n` + Object.entries(res.headers).map(([k, vv]) => `${k}: ${vv}\r\n`).join("") + "\r\n" + res.body);
	}
	return 0;
};
C.telnet = (x) => {
	const [host, port = 23] = x.argv;
	const conn = netConnect(x, host || "", +port);
	x.w._viz = {
		kind: "net",
		conn
	};
	if (conn.res !== "open") {
		x.e(`Trying ${conn.ip || host}...\ntelnet: Unable to connect to remote host: ${conn.res === "refused" ? "Connection refused" : "Connection timed out"}\n`);
		return 1;
	}
	x.o(`Trying ${conn.ip}...\nConnected to ${host}.\nEscape character is '^]'.\nConnection closed by foreign host.\n`);
	return 0;
};
C.traceroute = (x) => {
	const r = resolveName(x, x.argv[0] || "");
	if (r.err) {
		x.e(`${x.argv[0]}: Name or service not known\n`);
		return 2;
	}
	x.o(`traceroute to ${x.argv[0]} (${r.ip}), 30 hops max, 60 byte packets\n 1  ${x.h.net.gw}  0.311 ms  0.290 ms  0.281 ms\n 2  * * *\n 3  ${r.ip}  11.902 ms  11.871 ms  11.840 ms\n`);
	return 0;
};
C.python3 = C.python = (x) => {
	const a = x.argv;
	if (a[0] === "--version" || a[0] === "-V") {
		x.o(x.h.kind === "vm" ? "Python 3.12.3\n" : "Python 3.12.7\n");
		return 0;
	}
	if (a[0] === "-m" && a[1] === "http.server") {
		x.o(`Serving HTTP on 0.0.0.0 port ${a[2] || 8e3} (http://0.0.0.0:${a[2] || 8e3}/) ...\n^C\nKeyboard interrupt received, exiting.\n`);
		x.e("[dojo] A server in the foreground blocks your terminal. Start it in the background: python3 -m http.server 8080 &\n");
		return 0;
	}
	if (a[0] === "-m" && a[1] === "json.tool") {
		const t = x.in ? x.in.s : "";
		try {
			x.o(JSON.stringify(JSON.parse(t), null, 4) + "\n");
			return 0;
		} catch (e) {
			x.e("Expecting value: line 1 column 1 (char 0)\n");
			return 1;
		}
	}
	if (a[0] === "-c") {
		const src = a[1] || "";
		let m;
		if (m = /urlopen\(\s*['"]([^'"]+)['"]/.exec(src)) {
			const u = parseUrl(m[1]), conn = netConnect(x, u.host, u.port);
			x.w._viz = {
				kind: "net",
				conn: Object.assign({
					tool: "python3",
					url: m[1]
				}, conn)
			};
			if (conn.res !== "open" || conn.kind !== "http") {
				x.e(`Traceback (most recent call last):\n  File "<string>", line 1, in <module>\n  File "/usr/local/lib/python3.12/urllib/request.py", line 215, in urlopen\nurllib.error.URLError: <urlopen error ${conn.res === "nxdomain" ? "[Errno -2] Name or service not known" : conn.res === "refused" ? "[Errno 111] Connection refused" : conn.res === "timeout" ? "timed out" : "Remote end closed connection without response"}>\n`);
				return 1;
			}
			const res = httpResponse(x, conn, u, "GET");
			if (res.code >= 400) {
				x.e(`urllib.error.HTTPError: HTTP Error ${res.code}: ${res.reason}\n`);
				return 1;
			}
			x.o(/\.read\(\)\.decode|print\(.*read\(\)/.test(src) ? (/decode/.test(src) ? res.body : "b'" + res.body.replace(/\n/g, "\\n") + "'") + "\n" : "");
			if (/status/.test(src)) x.o(res.code + "\n");
			return 0;
		}
		if ((m = /create_connection\(\s*\(\s*['"]([^'"]+)['"]\s*,\s*(\d+)/.exec(src)) || (m = /connect\(\s*\(\s*['"]([^'"]+)['"]\s*,\s*(\d+)/.exec(src))) {
			const conn = netConnect(x, m[1], +m[2]);
			x.w._viz = {
				kind: "net",
				conn: Object.assign({ tool: "python3" }, conn)
			};
			if (conn.res === "open") {
				const pm = /print\(\s*['"]([^'"]*)['"]\s*\)/.exec(src);
				if (pm) x.o(pm[1] + "\n");
				return 0;
			}
			x.e(`Traceback (most recent call last):\n  File "<string>", line 1, in <module>\n  File "/usr/local/lib/python3.12/socket.py", line 852, in create_connection\n${conn.res === "nxdomain" ? "socket.gaierror: [Errno -2] Name or service not known" : conn.res === "refused" ? "ConnectionRefusedError: [Errno 111] Connection refused" : "TimeoutError: timed out"}\n`);
			return 1;
		}
		if (m = /gethostbyname\(\s*['"]([^'"]+)['"]/.exec(src)) {
			const r = resolveName(x, m[1]);
			x.w._viz = {
				kind: "dns",
				name: m[1],
				r
			};
			if (r.err) {
				x.e("Traceback (most recent call last):\n  File \"<string>\", line 1, in <module>\nsocket.gaierror: [Errno -2] Name or service not known\n");
				return 1;
			}
			x.o(r.ip + "\n");
			return 0;
		}
		if (/os\.listdir\(\s*['"]\/proc['"]/.test(src)) {
			x.o("[" + x.h.procs.map((q) => `'${q.pid}'`).join(", ") + ", 'self', 'meminfo', 'loadavg']\n");
			return 0;
		}
		if (m = /^\s*print\(\s*(['"])(.*)\1\s*\)\s*$/.exec(src)) {
			x.o(m[2] + "\n");
			return 0;
		}
		if (m = /^\s*print\(\s*([\d\s+\-*/().]+)\)\s*$/.exec(src)) try {
			x.o(String(Function("return " + m[1])()) + "\n");
			return 0;
		} catch (e) {}
		x.e("[dojo] This simulator runs only a few Python one-liners: urllib.request.urlopen(url), socket.create_connection((host, port)), socket.gethostbyname(name), print(...).\n");
		return 1;
	}
	if (!a.length) {
		x.e("[dojo] An interactive Python prompt is not simulated. Use python3 -c \"…\"\n");
		return 1;
	}
	return runScriptPy(x, a);
};
function runScriptPy(x, a) {
	if (!getNode(x.w, x.h, abs(x, a[0]))) {
		x.e(`python3: can't open file '${abs(x, a[0])}': [Errno 2] No such file or directory\n`);
		return 2;
	}
	x.e(`[dojo] ${a[0]} would run here; Python scripts are not executed by this simulator.\n`);
	return 0;
}
C.node = (x) => {
	const a = x.argv;
	if (a[0] === "--version" || a[0] === "-v") {
		x.o("v20.18.0\n");
		return 0;
	}
	if (a[0] === "-e" || a[0] === "-p") {
		const src = a[1] || "";
		const m = /get\(\s*['"]([^'"]+)['"]/.exec(src) || /fetch\(\s*['"]([^'"]+)['"]/.exec(src);
		if (m) {
			const u = parseUrl(m[1]), conn = netConnect(x, u.host, u.port);
			x.w._viz = {
				kind: "net",
				conn: Object.assign({
					tool: "node",
					url: m[1]
				}, conn)
			};
			if (conn.res !== "open") {
				x.e(`node:events:497\n      throw er; // Unhandled 'error' event\n      ^\n\nError: ${conn.res === "nxdomain" ? "getaddrinfo ENOTFOUND " + u.host : conn.res === "refused" ? "connect ECONNREFUSED " + conn.ip + ":" + u.port : "connect ETIMEDOUT " + conn.ip + ":" + u.port}\n`);
				return 1;
			}
			x.o(httpResponse(x, conn, u, "GET").body + "\n");
			return 0;
		}
		const pm = /console\.log\(\s*(['"`])(.*)\1\s*\)/.exec(src);
		if (pm) {
			x.o(pm[2] + "\n");
			return 0;
		}
		if (/process\.env/.test(src)) {
			x.o(JSON.stringify(x.h.env || {}, null, 2) + "\n");
			return 0;
		}
		x.e("[dojo] node -e supports http.get(url) / fetch(url) / console.log here.\n");
		return 1;
	}
	x.e("[dojo] The node REPL is not simulated. Use node -e \"…\"\n");
	return 1;
};
C.ssh = (x) => {
	const t = x.argv.filter((a) => !a.startsWith("-"))[0];
	if (!t) {
		x.e("usage: ssh [-46AaCfGgKkMNnqsTtVvXxYy] [-B bind_interface] destination [command [argument ...]]\n");
		return 255;
	}
	const host = t.replace(/^.*@/, "");
	if (host === "web-01" || host === "localhost") {
		x.e(`[dojo] You are already on web-01.\n`);
		return 0;
	}
	const conn = netConnect(x, host, 22);
	x.w._viz = {
		kind: "net",
		conn: Object.assign({ tool: "ssh" }, conn)
	};
	if (conn.res === "nxdomain") {
		x.e(`ssh: Could not resolve hostname ${host}: Name or service not known\n`);
		return 255;
	}
	if (conn.res !== "open") {
		x.e(`ssh: connect to host ${host} port 22: ${conn.res === "refused" ? "Connection refused" : "Connection timed out"}\n`);
		return 255;
	}
	x.e(`${t.includes("@") ? t.split("@")[0] : x.u}@${host}: Permission denied (publickey).\n`);
	return 255;
};
C.scp = (x) => {
	x.e("[dojo] scp needs a second machine. In Kubernetes, copy files with: kubectl cp <pod>:/path ./local\n");
	return 1;
};
C.tcpdump = (x) => {
	if (uinfo(x.h, x.u).uid !== 0) {
		x.e("tcpdump: eth0: You don't have permission to perform this capture on that device\n(socket: Operation not permitted)\n");
		return 1;
	}
	x.o("tcpdump: verbose output suppressed, use -v[v]... for full protocol decode\nlistening on eth0, link-type EN10MB (Ethernet), snapshot length 262144 bytes\n09:42:00.101 IP 10.0.1.5.52144 > 10.0.1.12.22: Flags [P.], seq 1:53, ack 1, win 501, length 52\n09:42:00.312 IP 10.0.1.12.48310 > 10.0.2.15.5432: Flags [S], seq 31337, win 62727, length 0\n09:42:01.320 IP 10.0.1.12.48310 > 10.0.2.15.5432: Flags [S], seq 31337, win 62727, length 0\n^C\n3 packets captured\n");
	x.e("[dojo] Notice the SYN to 10.0.2.15:5432 is sent twice and never answered: packets are being dropped.\n");
	return 0;
};
C.strace = (x) => {
	if (!x.argv.length) {
		x.e("strace: must have PROG [ARGS] or -p PID\n");
		return 1;
	}
	x.e("execve(\"/usr/bin/" + x.argv[0] + "\", [\"" + x.argv.join("\", \"") + "\"], 0x7ffd… /* 24 vars */) = 0\nopenat(AT_FDCWD, \"/etc/ld.so.cache\", O_RDONLY|O_CLOEXEC) = 3\n…\n+++ exited with 0 +++\n");
	return 0;
};
C.jq = (x) => {
	const filt = x.argv.filter((a) => !a.startsWith("-"))[0] || ".", t = x.in ? x.in.s : "";
	try {
		let v = JSON.parse(t);
		for (const k of filt.split(".").filter(Boolean)) v = v == null ? null : v[k.replace(/\[\]$/, "")];
		x.o((x.argv.includes("-r") && typeof v === "string" ? v : JSON.stringify(v, null, 2)) + "\n");
		return 0;
	} catch (e) {
		x.e("jq: error (at <stdin>:0): Cannot parse input as JSON\n");
		return 2;
	}
};
function podHost(w, name) {
	return w.hosts[name];
}
function findPod(x, name, ns) {
	const p = x.w.k8s.pods[name];
	return p && (!ns || p.ns === ns) ? p : null;
}
C.kubectl = (x) => {
	const a = x.argv.slice(), w = x.w, k = w.k8s;
	let ns = "default";
	const nsI = a.findIndex((v) => v === "-n" || v === "--namespace");
	if (nsI >= 0) {
		ns = a[nsI + 1];
		a.splice(nsI, 2);
	}
	const nsEq = a.findIndex((v) => v.startsWith("--namespace="));
	if (nsEq >= 0) {
		ns = a[nsEq].split("=")[1];
		a.splice(nsEq, 1);
	}
	const allNs = a.includes("-A") || a.includes("--all-namespaces");
	const verb = a[0];
	x.w._viz = {
		kind: "where",
		k8s: 1
	};
	const notFound = (kind, n) => {
		x.e(`Error from server (NotFound): ${kind} "${n}" not found\n`);
		return 1;
	};
	if (!verb) {
		x.o("kubectl controls the Kubernetes cluster manager.\n\nBasic Commands: get describe logs exec debug delete top\n");
		return 0;
	}
	if (verb === "version") {
		x.o("Client Version: v1.31.2\nKustomize Version: v5.4.2\nServer Version: v1.30.5-gke.1014001\n");
		return 0;
	}
	if (verb === "config" && a[1] === "current-context") {
		x.o("gke_shop-prod_europe-west1_main\n");
		return 0;
	}
	if (verb === "get") {
		const what = (a[1] || "").replace(/^(po|pod)$/, "pods").replace(/^(svc|service)$/, "services").replace(/^(ns|namespace)$/, "namespaces"), wide = a.includes("-o") && a[a.indexOf("-o") + 1] === "wide" || a.includes("-owide");
		const named = a[2] && !a[2].startsWith("-") ? a[2] : null;
		if (what === "pods") {
			let rows = Object.entries(k.pods).filter(([n, p]) => (allNs || p.ns === ns) && (!named || n === named));
			if (named && !rows.length) return notFound("pods", named);
			if (!rows.length) {
				x.e(`No resources found in ${ns} namespace.\n`);
				return 0;
			}
			x.o((allNs ? "NAMESPACE   " : "") + "NAME                 READY   STATUS    RESTARTS      AGE" + (wide ? "   IP            NODE" : "") + "\n" + rows.map(([n, p]) => (allNs ? p.ns.padEnd(12) : "") + `${n.padEnd(20)} ${p.ready.padEnd(7)} ${p.status.padEnd(9)} ${(p.restarts + (p.restarts ? " (12m ago)" : "")).padEnd(13)} ${p.age.padEnd(4)}` + (wide ? `  ${p.ip.padEnd(13)} ${p.node}` : "")).join("\n") + "\n");
			return 0;
		}
		if (what === "services") {
			const rows = Object.entries(k.svcs).filter(([n]) => allNs || n.startsWith(ns + "/"));
			x.o((allNs ? "NAMESPACE   " : "") + "NAME         TYPE        CLUSTER-IP    EXTERNAL-IP   PORT(S)    AGE\n" + rows.map(([n, s]) => (allNs ? n.split("/")[0].padEnd(12) : "") + `${n.split("/")[1].padEnd(12)} ClusterIP   ${s.ip.padEnd(13)} <none>        ${s.ports.padEnd(10)} 40d`).join("\n") + "\n");
			return 0;
		}
		if (what === "namespaces") {
			x.o("NAME              STATUS   AGE\ndb                Active   40d\ndefault           Active   40d\nkube-system       Active   40d\n");
			return 0;
		}
		if (what === "nodes") {
			x.o("NAME            STATUS   ROLES    AGE   VERSION\ngke-pool-1-a1   Ready    <none>   40d   v1.30.5-gke.1014001\ngke-pool-1-b2   Ready    <none>   40d   v1.30.5-gke.1014001\ngke-pool-1-c3   Ready    <none>   40d   v1.30.5-gke.1014001\n");
			return 0;
		}
		if (what === "events") {
			x.o("LAST SEEN   TYPE      REASON      OBJECT                 MESSAGE\n12m         Warning   BackOff     pod/worker-5c8b4-q9z   Back-off restarting failed container worker\n12m         Normal    Pulled      pod/worker-5c8b4-q9z   Container image \"python:3.12-slim\" already present on machine\n12m         Normal    Started     pod/worker-5c8b4-q9z   Started container worker\n");
			return 0;
		}
		x.e(`error: the server doesn't have a resource type "${a[1] || ""}"\n`);
		return 1;
	}
	if (verb === "describe") {
		const n = a[2] || a[1];
		const p = findPod(x, (n || "").replace(/^pods?\//, ""), allNs ? null : ns);
		if (!p) return notFound("pods", n);
		const name = (n || "").replace(/^pods?\//, "");
		x.o(`Name:             ${name}\nNamespace:        ${p.ns}\nNode:             ${p.node}/10.132.0.${name.length}\nStatus:           ${p.status}\nIP:               ${p.ip}\nContainers:\n  ${p.container}:\n    Image:          ${p.image}\n    State:          Running\n      Started:      Sun, 15 Nov 2026 09:31:02 +0000\n` + (p.last ? `    Last State:     Terminated\n      Reason:       ${p.last.reason}\n      Exit Code:    ${p.last.code}\n      Finished:     ${p.last.at}\n` : "") + `    Ready:          True\n    Restart Count:  ${p.restarts}\n` + (p.limits ? `    Limits:\n      cpu:     ${p.limits.cpu}\n      memory:  ${p.limits.memory}\n` : "") + `Events:\n  Type     Reason     Age                From     Message\n  ----     ------     ----               ----     -------\n` + (p.last ? `  Warning  BackOff    12m (x3 over 40m)  kubelet  Back-off restarting failed container ${p.container} in pod ${name}\n  Normal   Pulled     12m (x4 over 5d)   kubelet  Container image "${p.image}" already present on machine\n` : "  <none>\n"));
		x.w._viz = {
			kind: "where",
			k8s: 1,
			pod: name
		};
		return 0;
	}
	if (verb === "logs") {
		const n = a.find((v, i) => i > 0 && !v.startsWith("-") && !/^\d+$/.test(v));
		if (!findPod(x, n, ns)) return notFound("pods", n || "");
		const prev = a.includes("--previous") || a.includes("-p");
		const tail = a.find((v) => v.startsWith("--tail"));
		let L;
		if (n.startsWith("api")) L = [
			"Server listening on :3000",
			"GET /healthz 200 1ms",
			"GET /orders 200 22ms",
			"GET /healthz 200 1ms"
		];
		else if (n.startsWith("worker")) L = prev ? [
			"[worker] starting, queue=default",
			"[worker] processed 120 jobs, cache=820 MiB",
			"[worker] processed 240 jobs, cache=1.6 GiB",
			"Killed"
		] : ["[worker] starting, queue=default", "[worker] processed 40 jobs, cache=230 MiB"];
		else if (n.startsWith("payments")) L = ["{\"level\":\"info\",\"msg\":\"listening\",\"addr\":\":8080\"}", "{\"level\":\"info\",\"msg\":\"GET /healthz\",\"status\":200}"];
		else L = ["LOG:  database system is ready to accept connections"];
		if (tail) L = L.slice(-(+(tail.split("=")[1] || a[a.indexOf(tail) + 1]) || L.length));
		x.o(L.join("\n") + "\n");
		if (a.includes("-f")) x.e("[dojo] -f streams until Ctrl-C. (simulated: stopped)\n");
		return 0;
	}
	if (verb === "exec") {
		const dd = a.indexOf("--");
		const pre = dd >= 0 ? a.slice(1, dd) : a.slice(1), cmd = dd >= 0 ? a.slice(dd + 1) : pre.slice(1);
		const name = pre.find((v) => !v.startsWith("-") && !["-c", "--container"].includes(v));
		const p = findPod(x, name, ns);
		if (!p) return notFound("pods", name || "");
		if (dd < 0) {
			x.e("error: exec [POD] [COMMAND] is not supported anymore. Use exec [POD] -- [COMMAND] instead\n");
			return 1;
		}
		const h = podHost(w, name);
		const interactive = pre.some((v) => /^-(it|ti|i|t)$/.test(v) || v === "--stdin" || v === "--tty");
		if (!h || !cmd.length) {
			x.e("error: you must specify at least one command for the container\n");
			return 1;
		}
		const bin = baseOf(cmd[0]);
		if (!h.bins.includes(bin) && !(bin === "sh" && h.shell)) {
			x.e(`OCI runtime exec failed: exec failed: unable to start container process: exec: "${cmd[0]}": executable file not found in $PATH: unknown\ncommand terminated with exit code 126\n`);
			x.w._viz = {
				kind: "where",
				k8s: 1,
				pod: name,
				fail: cmd[0]
			};
			if (!h.shell) x.e("[dojo] This is a distroless image: there is no shell at all. Use: kubectl debug -it " + name + " --image=busybox --target=" + p.container + "\n");
			else if (bin === "bash") x.e("[dojo] Alpine/busybox images have no bash. Use sh instead.\n");
			return 126;
		}
		if ([
			"sh",
			"bash",
			"ash",
			"zsh"
		].includes(bin) && cmd.length === 1) {
			if (!interactive) return 0;
			newSession(w, name, h.defaultUser, bin === "bash" ? "bash" : h.flavor === "busybox" ? "ash" : "bash", { ppid: 0 });
			x.w._viz = {
				kind: "where",
				hop: name
			};
			return 0;
		}
		const s = newSession(w, name, h.defaultUser, h.flavor === "busybox" ? "ash" : "bash", { ppid: 0 });
		let code;
		try {
			code = invoke(cmd, Object.assign({}, x, {
				s,
				h,
				u: s.u,
				stage: null
			}));
		} catch (e) {
			code = e instanceof ShExit ? e.code : 1;
		}
		if (curSess(w) === s) endSession(w);
		else {
			const i = w.at.indexOf(s);
			if (i >= 0) {
				w.at.splice(i, 1);
				h.procs = h.procs.filter((q) => q.pid !== s.pid);
			}
		}
		if (code) x.e(`command terminated with exit code ${code}\n`);
		x.w._viz = Object.assign({
			kind: "where",
			k8s: 1,
			pod: name
		}, x.w._viz && x.w._viz.kind === "net" ? {} : {});
		return code;
	}
	if (verb === "debug") {
		const name = a.find((v, i) => i > 0 && !v.startsWith("-"));
		const p = findPod(x, name, ns);
		if (!p) return notFound("pods", name || "");
		const img = (a.find((v) => v.startsWith("--image=")) || "--image=busybox").split("=")[1];
		const target = (a.find((v) => v.startsWith("--target=")) || "").split("=")[1];
		const id = name + "~debug";
		const base = w.hosts[name];
		w.hosts[id] = {
			name,
			kind: "pod",
			image: img,
			os: "BusyBox (ephemeral debug container)",
			kernel: "6.8.0-1015-gke",
			arch: "x86_64",
			shell: "ash",
			flavor: "busybox",
			home: { root: "/root" },
			users: { root: {
				uid: 0,
				gid: 0,
				groups: ["root"]
			} },
			defaultUser: "root",
			workdir: "/",
			next: 50,
			fs: {
				"/": {
					t: "d",
					m: "755",
					u: "root",
					g: "root",
					d: 0
				},
				"/bin": {
					t: "d",
					m: "755",
					u: "root",
					g: "root",
					d: 0
				},
				"/etc": {
					t: "d",
					m: "755",
					u: "root",
					g: "root",
					d: 0
				},
				"/tmp": {
					t: "d",
					m: "1777",
					u: "root",
					g: "root",
					d: 0
				},
				"/root": {
					t: "d",
					m: "700",
					u: "root",
					g: "root",
					d: 0
				},
				"/etc/resolv.conf": {
					t: "f",
					m: "644",
					u: "root",
					g: "root",
					c: "search default.svc.cluster.local svc.cluster.local cluster.local\nnameserver 10.96.0.10\noptions ndots:5\n",
					d: 0
				},
				"/etc/hosts": {
					t: "f",
					m: "644",
					u: "root",
					g: "root",
					c: `127.0.0.1\tlocalhost\n${p.ip}\t${name}\n`,
					d: 0
				},
				"/etc/passwd": {
					t: "f",
					m: "644",
					u: "root",
					g: "root",
					c: "root:x:0:0:root:/root:/bin/sh\n",
					d: 0
				}
			},
			procs: target && base ? base.procs.map((q) => Object.assign({}, q)) : [],
			env: base ? base.env : {},
			net: base ? base.net : w.hosts["api-6f7d9c-x2k"].net,
			disk: {
				dev: "overlay",
				size: 98e9,
				base: 41e9,
				inodes: 64e5,
				iused: 702113
			},
			mem: { total: 156e8 },
			cpus: 4,
			load: [
				.3,
				.3,
				.3
			],
			up: "2 days",
			bins: w.hosts["api-6f7d9c-x2k"].bins.filter((b) => !["node", "apk"].includes(b))
		};
		x.o(`Defaulting debug container name to debugger-x7k2p.\nIf you don't see a command prompt, try pressing enter.\n`);
		newSession(w, id, "root", "ash", {
			ppid: 0,
			debug: true
		});
		curSess(w).cwd = "/";
		x.w._viz = {
			kind: "where",
			hop: name,
			debug: 1
		};
		return 0;
	}
	if (verb === "delete" && /^(pod|pods|po)$/.test(a[1] || "")) {
		const name = a[2];
		const p = findPod(x, name, ns);
		if (!p) return notFound("pods", name || "");
		if (w.at.some((s) => s.h === name)) {
			x.e("[dojo] You are inside that pod in another level. exit first.\n");
			return 1;
		}
		x.o(`pod "${name}" deleted\n`);
		const suffix = "abcdefghjkmnpqrstvwxyz23456789", rnd = () => Array.from({ length: 5 }, (_, i) => suffix[(name.length * 7 + i * 11 + (w.ev || []).length) % 30]).join("");
		const fresh = WORLD.newWorld().hosts[name];
		if (!fresh) return 0;
		const nn = name.replace(/-[a-z0-9]{3,5}$/, "-" + rnd());
		fresh.name = nn;
		fresh.fs["/etc/hostname"].c = nn + "\n";
		if (fresh.env) fresh.env.HOSTNAME = nn;
		delete w.hosts[name];
		w.hosts[nn] = fresh;
		k.pods[nn] = Object.assign({}, p, {
			age: "1s",
			restarts: 0,
			last: void 0
		});
		delete k.pods[name];
		x.w._viz = {
			kind: "where",
			k8s: 1,
			pod: nn
		};
		return 0;
	}
	if (verb === "top") {
		x.o(a[1] && a[1].startsWith("no") ? "NAME            CPU(cores)   CPU%   MEMORY(bytes)   MEMORY%\ngke-pool-1-a1   412m         10%    6120Mi          40%\n" : "NAME                 CPU(cores)   MEMORY(bytes)\napi-6f7d9c-x2k       4m           93Mi\nworker-5c8b4-q9z     125m         240Mi\npayments-7b9f-m4t    1m           24Mi\n");
		return 0;
	}
	if (verb === "cp") {
		x.e("[dojo] kubectl cp needs tar inside the pod. It is not simulated here; inside the pod use cat/base64 to move small files.\n");
		return 1;
	}
	x.e(`error: unknown command "${verb}" for "kubectl"\n`);
	return 1;
};
var Vi = class {
	constructor(o) {
		this.name = o.name || "";
		this.readOnly = !!o.readOnly;
		this.writeFn = o.write;
		this.rows = o.rows || 20;
		this.cols = o.cols || 80;
		const t = o.text || "";
		this.lines = t === "" ? [""] : t.replace(/\n$/, "").split("\n");
		this.y = 0;
		this.x = 0;
		this.top = 0;
		this.left = 0;
		this.mode = "n";
		this.count = "";
		this.op = null;
		this.opCount = "";
		this.pre = "";
		this.cl = null;
		this.reg = {
			text: "",
			line: false
		};
		this.undo = [];
		this.redo = [];
		this.dirty = false;
		this.number = false;
		this.last = null;
		this.done = false;
		this.want = 0;
		this.msg = !this.name ? "" : o.exists === false ? `"${this.name}" [New]` : `"${this.name}" ${t ? this.lines.length : 0}L, ${t.length}B`;
	}
	get line() {
		return this.lines[this.y];
	}
	text() {
		return this.lines.length === 1 && this.lines[0] === "" ? "" : this.lines.join("\n") + "\n";
	}
	snap() {
		this.undo.push({
			l: this.lines.slice(),
			y: this.y,
			x: this.x
		});
		if (this.undo.length > 200) this.undo.shift();
		this.redo = [];
		this.dirty = true;
	}
	clamp() {
		this.y = Math.max(0, Math.min(this.y, this.lines.length - 1));
		const max = this.mode === "i" ? this.line.length : Math.max(0, this.line.length - 1);
		this.x = Math.max(0, Math.min(this.x, max));
	}
	firstNb(y) {
		const m = /\S/.exec(this.lines[y]);
		return m ? m.index : Math.max(0, this.lines[y].length - 1);
	}
	cls(c) {
		return c === void 0 || /\s/.test(c) ? 0 : /\w/.test(c) ? 1 : 2;
	}
	reset() {
		this.count = "";
		this.op = null;
		this.opCount = "";
		this.pre = "";
	}
	nextW(y, x) {
		const L = this.lines;
		const c = this.cls(L[y][x]);
		if (c) while (x < L[y].length && this.cls(L[y][x]) === c) x++;
		for (;;) {
			if (x >= L[y].length) {
				if (y === L.length - 1) return {
					y,
					x: L[y].length
				};
				y++;
				x = 0;
				if (L[y].length === 0) return {
					y,
					x: 0
				};
				continue;
			}
			if (this.cls(L[y][x]) === 0) {
				x++;
				continue;
			}
			return {
				y,
				x
			};
		}
	}
	prevW(y, x) {
		const L = this.lines;
		for (;;) {
			if (x === 0) {
				if (y === 0) return {
					y: 0,
					x: 0
				};
				y--;
				x = L[y].length;
				if (x === 0) return {
					y,
					x: 0
				};
			}
			x--;
			if (this.cls(L[y][x]) !== 0) break;
		}
		const c = this.cls(L[y][x]);
		while (x > 0 && this.cls(L[y][x - 1]) === c) x--;
		return {
			y,
			x
		};
	}
	endW(y, x) {
		const L = this.lines;
		for (;;) {
			x++;
			if (x >= L[y].length) {
				if (y === L.length - 1) return {
					y,
					x: Math.max(0, L[y].length - 1)
				};
				y++;
				x = -1;
				continue;
			}
			if (this.cls(L[y][x]) !== 0) break;
		}
		const c = this.cls(L[y][x]);
		while (x + 1 < L[y].length && this.cls(L[y][x + 1]) === c) x++;
		return {
			y,
			x
		};
	}
	motion(k, n) {
		const has = n !== null;
		const c = n || 1;
		const L = this.lines;
		let p = {
			y: this.y,
			x: this.x
		};
		switch (k) {
			case "h":
			case "Left":
			case "Backspace":
				if (this.x === 0) return null;
				return {
					y: this.y,
					x: Math.max(0, this.x - c)
				};
			case "l":
			case "Right":
			case " ": return {
				y: this.y,
				x: Math.min(this.line.length, this.x + c)
			};
			case "j":
			case "Down":
			case "Enter":
				if (this.y + c > L.length - 1 && this.y === L.length - 1) return null;
				return {
					y: Math.min(L.length - 1, this.y + c),
					x: this.want,
					line: true,
					keep: true
				};
			case "k":
			case "Up":
				if (this.y === 0) return null;
				return {
					y: Math.max(0, this.y - c),
					x: this.want,
					line: true,
					keep: true
				};
			case "0":
			case "Home": return {
				y: this.y,
				x: 0
			};
			case "^": return {
				y: this.y,
				x: this.firstNb(this.y)
			};
			case "$":
			case "End": {
				const y = Math.min(L.length - 1, this.y + c - 1);
				return {
					y,
					x: Math.max(0, L[y].length - 1),
					incl: true,
					eol: true
				};
			}
			case "G": {
				const y = has ? Math.min(L.length, c) - 1 : L.length - 1;
				return {
					y,
					x: this.firstNb(y),
					line: true
				};
			}
			case "gg": {
				const y = has ? Math.min(L.length, c) - 1 : 0;
				return {
					y,
					x: this.firstNb(y),
					line: true
				};
			}
			case "w":
				for (let i = 0; i < c; i++) p = this.nextW(p.y, p.x);
				return p;
			case "b":
				for (let i = 0; i < c; i++) p = this.prevW(p.y, p.x);
				return p;
			case "e":
				for (let i = 0; i < c; i++) p = this.endW(p.y, p.x);
				return {
					...p,
					incl: true
				};
			case "n":
			case "N": {
				if (!this.last) {
					this.msg = "E35: No previous regular expression";
					return null;
				}
				const fwd = k === "n" === (this.last.dir === 1);
				return this.find(this.last.pat, fwd ? 1 : -1);
			}
		}
		return null;
	}
	find(pat, dir) {
		let rx;
		try {
			rx = new RegExp(pat, "g");
		} catch (e) {
			rx = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "g");
		}
		const L = this.lines, N = L.length;
		for (let i = 0; i <= N; i++) {
			const y = ((dir === 1 ? this.y + i : this.y - i) % N + N) % N;
			let ms = [...L[y].matchAll(rx)].filter((m) => m[0] !== "");
			if (i === 0) ms = ms.filter((m) => dir === 1 ? m.index > this.x : m.index < this.x);
			if (ms.length) {
				const m = dir === 1 ? ms[0] : ms[ms.length - 1];
				if (i > 0 && (dir === 1 ? y <= this.y : y >= this.y)) this.msg = dir === 1 ? "search hit BOTTOM, continuing at TOP" : "search hit TOP, continuing at BOTTOM";
				return {
					y,
					x: m.index
				};
			}
		}
		this.msg = `E486: Pattern not found: ${pat}`;
		return null;
	}
	getRange(a, b) {
		if (a.y === b.y) return this.lines[a.y].slice(a.x, b.x);
		let s = this.lines[a.y].slice(a.x) + "\n";
		for (let y = a.y + 1; y < b.y; y++) s += this.lines[y] + "\n";
		return s + this.lines[b.y].slice(0, b.x);
	}
	delRange(a, b) {
		const t = this.lines[a.y].slice(0, a.x) + this.lines[b.y].slice(b.x);
		this.lines.splice(a.y, b.y - a.y + 1, t);
		this.y = a.y;
		this.x = a.x;
	}
	applyOp(op, m, n) {
		let a = {
			y: this.y,
			x: this.x
		}, b = {
			y: m.y,
			x: m.x
		};
		const L = this.lines;
		if (b.y < a.y || b.y === a.y && b.x < a.x) [a, b] = [b, a];
		if (m.line) {
			const text = L.slice(a.y, b.y + 1).join("\n");
			this.reg = {
				text,
				line: true
			};
			if (op === "y") {
				this.y = a.y;
				this.msg = b.y > a.y ? `${b.y - a.y + 1} lines yanked` : "";
				return;
			}
			this.snap();
			L.splice(a.y, b.y - a.y + 1);
			if (op === "c") {
				L.splice(a.y, 0, "");
				this.y = a.y;
				this.x = 0;
				this.mode = "i";
				this.clamp();
				return;
			}
			if (!L.length) L.push("");
			this.y = Math.min(a.y, L.length - 1);
			this.x = this.firstNb(this.y);
			if (b.y > a.y) this.msg = `${b.y - a.y + 1} fewer lines`;
			return;
		}
		if (m.incl) b = {
			y: b.y,
			x: b.x + 1
		};
		const text = this.getRange(a, b);
		if (!text && op !== "c") return;
		this.reg = {
			text,
			line: false
		};
		if (op === "y") {
			this.y = a.y;
			this.x = a.x;
			return;
		}
		this.snap();
		this.delRange(a, b);
		if (op === "c") {
			this.mode = "i";
			this.clamp();
		} else this.clamp();
	}
	put(before) {
		const r = this.reg;
		if (!r.text && !r.line) {
			this.msg = "E353: Nothing in register \"";
			return;
		}
		this.snap();
		if (r.line) {
			const at = before ? this.y : this.y + 1;
			this.lines.splice(at, 0, ...r.text.split("\n"));
			this.y = at;
			this.x = this.firstNb(at);
			return;
		}
		const at = before ? this.x : Math.min(this.line.length, this.x + 1);
		const ln = this.line;
		const parts = r.text.split("\n");
		if (parts.length === 1) {
			this.lines[this.y] = ln.slice(0, at) + r.text + ln.slice(at);
			this.x = at + r.text.length - 1;
			return;
		}
		const tail = ln.slice(at);
		this.lines[this.y] = ln.slice(0, at) + parts[0];
		this.lines.splice(this.y + 1, 0, ...parts.slice(1, -1), parts[parts.length - 1] + tail);
		this.x = at;
	}
	key(k) {
		if (this.done) return;
		if (this.mode === "i") {
			this.msg = "";
			this.insertKey(k);
		} else if (this.mode === "c") this.cmdKey(k);
		else {
			this.msg = "";
			this.normalKey(k);
		}
		this.clamp();
		if (this.mode !== "i" && !this.keepWant) this.want = this.x;
		this.keepWant = false;
		this.scroll();
	}
	scroll() {
		const r = this.rows;
		if (this.y < this.top) this.top = this.y;
		if (this.y >= this.top + r) this.top = this.y - r + 1;
		const nw = this.number ? String(this.lines.length).length + 1 : 0;
		const w = Math.max(10, this.cols - nw);
		const dx = this.disp(this.y, this.x);
		if (dx < this.left) this.left = dx;
		if (dx >= this.left + w) this.left = dx - w + 1;
	}
	disp(y, x) {
		let c = 0;
		const s = this.lines[y];
		for (let i = 0; i < x && i < s.length; i++) c += s[i] === "	" ? 8 - c % 8 : 1;
		return c;
	}
	expand(s) {
		let o = "";
		for (const ch of s) o += ch === "	" ? " ".repeat(8 - o.length % 8) : ch;
		return o;
	}
	insertKey(k) {
		if (k === "Escape" || k === "C-c") {
			this.mode = "n";
			this.x = Math.max(0, this.x - 1);
			return;
		}
		const ln = this.line;
		if (k === "Enter") {
			this.lines[this.y] = ln.slice(0, this.x);
			this.lines.splice(this.y + 1, 0, ln.slice(this.x));
			this.y++;
			this.x = 0;
		} else if (k === "Backspace") {
			if (this.x > 0) {
				this.lines[this.y] = ln.slice(0, this.x - 1) + ln.slice(this.x);
				this.x--;
			} else if (this.y > 0) {
				const p = this.lines[this.y - 1];
				this.lines.splice(this.y - 1, 2, p + ln);
				this.y--;
				this.x = p.length;
			}
		} else if (k === "Delete") {
			if (this.x < ln.length) this.lines[this.y] = ln.slice(0, this.x) + ln.slice(this.x + 1);
			else if (this.y < this.lines.length - 1) this.lines.splice(this.y, 2, ln + this.lines[this.y + 1]);
		} else if (k === "Left") this.x = Math.max(0, this.x - 1);
		else if (k === "Right") this.x = Math.min(ln.length, this.x + 1);
		else if (k === "Up" || k === "Down") {
			this.y = Math.max(0, Math.min(this.lines.length - 1, this.y + (k === "Up" ? -1 : 1)));
			this.x = Math.min(this.x, this.line.length);
		} else if (k === "Home") this.x = 0;
		else if (k === "End") this.x = ln.length;
		else if (k === "Tab") {
			this.lines[this.y] = ln.slice(0, this.x) + "	" + ln.slice(this.x);
			this.x++;
		} else if (k.length === 1) {
			this.lines[this.y] = ln.slice(0, this.x) + k + ln.slice(this.x);
			this.x++;
		}
	}
	normalKey(k) {
		if (k === "Escape" || k === "C-c") {
			this.reset();
			return;
		}
		if (this.pre === "r") {
			const n = Number(this.count) || 1;
			this.reset();
			if (k.length === 1 && this.x + n <= this.line.length) {
				this.snap();
				this.lines[this.y] = this.line.slice(0, this.x) + k.repeat(n) + this.line.slice(this.x + n);
				this.x += n - 1;
			}
			return;
		}
		if (this.pre === "Z") {
			this.reset();
			if (k === "Z") this.ex("x");
			else if (k === "Q") this.ex("q!");
			return;
		}
		let key = k;
		if (this.pre === "g") {
			this.pre = "";
			if (k !== "g") {
				this.reset();
				return;
			}
			key = "gg";
		} else if (k === "g") {
			this.pre = "g";
			return;
		}
		if (/^[1-9]$/.test(k) || k === "0" && (this.op ? this.opCount : this.count)) {
			if (this.op) this.opCount += k;
			else this.count += k;
			return;
		}
		const n1 = this.count ? Number(this.count) : null, n2 = this.opCount ? Number(this.opCount) : null;
		const n = n1 === null && n2 === null ? null : (n1 || 1) * (n2 || 1);
		if (this.op) {
			const op = this.op;
			this.reset();
			if (key === op) {
				const y2 = Math.min(this.lines.length - 1, this.y + (n || 1) - 1);
				this.applyOp(op, {
					y: y2,
					x: 0,
					line: true
				});
				if (op === "c") this.mode = "i";
				return;
			}
			let mk = key;
			if (op === "c" && key === "w" && this.cls(this.line[this.x]) !== 0) mk = "e";
			const m = mk === "e" && key === "w" && this.cls(this.line[this.x + 1]) !== this.cls(this.line[this.x]) && !(n > 1) ? {
				y: this.y,
				x: this.x
			} : this.motion(mk, n);
			if (!m) return;
			if (key === "w" && m.y > this.y && op !== "c") {
				m.y = this.y;
				m.x = this.line.length;
			}
			if (mk === "e" && key === "w") m.incl = true;
			this.applyOp(op, m, n);
			return;
		}
		if ("dcy".includes(key) && key.length === 1) {
			this.op = key;
			return;
		}
		if (key === ".") {
			this.reset();
			this.msg = "repeat (.) is not supported in this vi";
			return;
		}
		const cnt = n || 1;
		this.reset();
		switch (key) {
			case "i":
				this.snap();
				this.mode = "i";
				return;
			case "a":
				this.snap();
				this.mode = "i";
				if (this.line.length) this.x++;
				return;
			case "I":
				this.snap();
				this.mode = "i";
				this.x = this.firstNb(this.y);
				if (!/\S/.test(this.line)) this.x = this.line.length;
				return;
			case "A":
				this.snap();
				this.mode = "i";
				this.x = this.line.length;
				return;
			case "o":
				this.snap();
				this.lines.splice(this.y + 1, 0, "");
				this.y++;
				this.x = 0;
				this.mode = "i";
				return;
			case "O":
				this.snap();
				this.lines.splice(this.y, 0, "");
				this.x = 0;
				this.mode = "i";
				return;
			case "x":
			case "Delete":
				if (this.line.length) this.applyOp("d", {
					y: this.y,
					x: Math.min(this.line.length, this.x + cnt),
					line: false
				});
				return;
			case "X":
				if (this.x > 0) this.applyOp("d", {
					y: this.y,
					x: Math.max(0, this.x - cnt)
				});
				return;
			case "s":
				this.applyOp("c", {
					y: this.y,
					x: Math.min(this.line.length, this.x + cnt)
				});
				this.mode = "i";
				return;
			case "S":
				this.applyOp("c", {
					y: Math.min(this.lines.length - 1, this.y + cnt - 1),
					x: 0,
					line: true
				});
				return;
			case "D":
				this.applyOp("d", this.motion("$", cnt));
				return;
			case "C":
				this.applyOp("c", this.motion("$", cnt));
				this.mode = "i";
				return;
			case "Y":
				this.applyOp("y", {
					y: Math.min(this.lines.length - 1, this.y + cnt - 1),
					x: 0,
					line: true
				});
				return;
			case "p":
				for (let i = 0; i < cnt; i++) this.put(false);
				return;
			case "P":
				for (let i = 0; i < cnt; i++) this.put(true);
				return;
			case "r":
				this.pre = "r";
				this.count = String(cnt);
				return;
			case "Z":
				this.pre = "Z";
				return;
			case "J": {
				if (this.y >= this.lines.length - 1) return;
				this.snap();
				const a = this.line.replace(/\s+$/, ""), b = this.lines[this.y + 1].replace(/^\s+/, "");
				this.lines.splice(this.y, 2, a + (a && b ? " " : "") + b);
				this.x = Math.max(0, a.length);
				return;
			}
			case "~": {
				if (!this.line.length) return;
				this.snap();
				const ch = this.line[this.x];
				this.lines[this.y] = this.line.slice(0, this.x) + (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()) + this.line.slice(this.x + 1);
				this.x++;
				return;
			}
			case "u": {
				const s = this.undo.pop();
				if (!s) {
					this.msg = "Already at oldest change";
					return;
				}
				this.redo.push({
					l: this.lines,
					y: this.y,
					x: this.x
				});
				this.lines = s.l;
				this.y = s.y;
				this.x = s.x;
				return;
			}
			case "C-r": {
				const s = this.redo.pop();
				if (!s) {
					this.msg = "Already at newest change";
					return;
				}
				this.undo.push({
					l: this.lines,
					y: this.y,
					x: this.x
				});
				this.lines = s.l;
				this.y = s.y;
				this.x = s.x;
				return;
			}
			case ":":
				this.mode = "c";
				this.cl = {
					p: ":",
					t: ""
				};
				return;
			case "/":
			case "?":
				this.mode = "c";
				this.cl = {
					p: key,
					t: ""
				};
				return;
			case "C-f":
			case "PageDown":
				this.y = Math.min(this.lines.length - 1, this.y + this.rows - 2);
				this.top = Math.min(this.y, this.top + this.rows - 2);
				return;
			case "C-b":
			case "PageUp":
				this.y = Math.max(0, this.y - this.rows + 2);
				return;
			case "C-d":
				this.y = Math.min(this.lines.length - 1, this.y + (this.rows >> 1));
				return;
			case "C-u":
				this.y = Math.max(0, this.y - (this.rows >> 1));
				return;
			case "v":
			case "V":
				this.msg = "visual mode is not supported in this vi: use d/y/c with a motion (dw, y$, 3dd …)";
				return;
		}
		const m = this.motion(key, n);
		if (m) {
			this.y = m.y;
			this.x = m.x;
			if (m.keep) this.keepWant = true;
			if (key === "G" || key === "gg") {}
		}
	}
	cmdKey(k) {
		const c = this.cl;
		if (k === "Escape" || k === "C-c") {
			this.mode = "n";
			this.cl = null;
			return;
		}
		if (k === "Backspace") {
			if (!c.t) {
				this.mode = "n";
				this.cl = null;
			} else c.t = c.t.slice(0, -1);
			return;
		}
		if (k === "Enter") {
			this.mode = "n";
			this.cl = null;
			if (c.p === ":") this.ex(c.t);
			else if (c.t) {
				this.last = {
					pat: c.t,
					dir: c.p === "/" ? 1 : -1
				};
				const m = this.find(c.t, this.last.dir);
				if (m) {
					this.y = m.y;
					this.x = m.x;
				}
			} else if (this.last) {
				const m = this.find(this.last.pat, this.last.dir);
				if (m) {
					this.y = m.y;
					this.x = m.x;
				}
			}
			return;
		}
		if (k.length === 1) c.t += k;
		else if (k === "Tab") c.t += "	";
	}
	save(name) {
		name = name || this.name;
		if (!name) {
			this.msg = "E32: No file name";
			return false;
		}
		if (this.readOnly && name === this.name) {
			this.msg = "E45: 'readonly' option is set (add ! to override)";
			return false;
		}
		const t = this.text();
		const err = this.writeFn ? this.writeFn(name, t) : null;
		if (err) {
			this.msg = err;
			return false;
		}
		if (!this.name) this.name = name;
		if (name === this.name) this.dirty = false;
		this.msg = `"${name}" ${t ? this.lines.length : 0}L, ${t.length}B written`;
		return true;
	}
	ex(cmd) {
		cmd = cmd.trim().replace(/^:+/, "");
		if (!cmd) return;
		if (/^\d+$/.test(cmd)) {
			this.y = Math.max(0, Math.min(this.lines.length - 1, Number(cmd) - 1));
			this.x = this.firstNb(this.y);
			return;
		}
		if (cmd === "$") {
			this.y = this.lines.length - 1;
			this.x = this.firstNb(this.y);
			return;
		}
		let m;
		if (m = /^(?:(%)|(\d+|\.|\$)(?:,(\d+|\.|\$))?)?s([^\w\s])(.*)$/.exec(cmd)) return this.sub(m);
		if (m = /^(?:(%)|(\d+|\.|\$)(?:,(\d+|\.|\$))?)?d$/.exec(cmd)) {
			const [a, b] = this.range(m);
			this.y = a;
			this.x = 0;
			this.applyOp("d", {
				y: b,
				x: 0,
				line: true
			});
			return;
		}
		const [, name, bang, arg] = /^(\w+)(!?)\s*(.*)$/.exec(cmd) || [];
		switch (name) {
			case "w":
			case "write":
				this.save(arg);
				return;
			case "wq":
			case "x":
			case "xit":
			case "exit":
				if (name !== "wq" && !this.dirty && this.name && !arg) {
					this.done = true;
					return;
				}
				if (this.save(arg)) this.done = true;
				return;
			case "q":
			case "quit":
			case "qa":
			case "qall":
			case "cq":
				if (this.dirty && !bang) {
					this.msg = "E37: No write since last change (add ! to override)";
					return;
				}
				this.done = true;
				return;
			case "set":
			case "se":
				for (const o of arg.split(/\s+/)) if (/^(nu|number)$/.test(o)) this.number = true;
				else if (/^(nonu|nonumber)$/.test(o)) this.number = false;
				else if (o && !/^(ts|sw|tabstop|shiftwidth|expandtab|et|autoindent|ai|noai|hlsearch|hls|nohls|ic|ignorecase|list|nolist|paste|nopaste)/.test(o)) this.msg = `E518: Unknown option: ${o}`;
				else if (o) this.msg = `(":set ${o}" is accepted but has no effect here)`;
				return;
			case "noh":
			case "nohlsearch": return;
			case "h":
			case "help":
				this.msg = "i a o insert · Esc normal · h j k l move · w b e 0 $ gg G · x dd dw yy p u · /text n · :w :q :wq :q! · :%s/a/b/g · ZZ save+quit";
				return;
			case "e":
			case "edit":
				if (!bang && this.dirty) {
					this.msg = "E37: No write since last change (add ! to override)";
					return;
				}
				this.msg = "opening another file is not supported: quit and run vi again";
				return;
		}
		if (cmd[0] === "!") {
			this.msg = "shell escapes are not supported: quit with :q and run the command in the terminal";
			return;
		}
		this.msg = `E492: Not an editor command: ${cmd}`;
	}
	range(m) {
		const L = this.lines.length;
		const p = (s) => s === "." ? this.y : s === "$" ? L - 1 : Number(s) - 1;
		if (m[1]) return [0, L - 1];
		const a = m[2] ? p(m[2]) : this.y;
		const b = m[3] ? p(m[3]) : a;
		return [Math.max(0, Math.min(a, b)), Math.min(L - 1, Math.max(a, b))];
	}
	sub(m) {
		const d = m[4];
		const rest = m[5];
		const parts = [];
		let cur = "", esc = false;
		for (const ch of rest) if (esc) {
			cur += ch === d ? ch : "\\" + ch;
			esc = false;
		} else if (ch === "\\") esc = true;
		else if (ch === d && parts.length < 2) {
			parts.push(cur);
			cur = "";
		} else cur += ch;
		parts.push(cur);
		const [pat, rep = "", flags = ""] = parts;
		if (!pat) {
			this.msg = "E35: No previous regular expression";
			return;
		}
		let rx;
		try {
			rx = new RegExp(pat, flags.includes("g") ? flags.includes("i") ? "gi" : "g" : flags.includes("i") ? "i" : "");
		} catch (e) {
			this.msg = "E486: Pattern not found: " + pat;
			return;
		}
		const [a, b] = this.range(m);
		this.last = {
			pat,
			dir: 1
		};
		let cnt = 0;
		const snapL = this.lines.slice(), sy = this.y, sx = this.x;
		for (let y = a; y <= b; y++) {
			const nl = this.lines[y].replace(rx, (...g) => {
				cnt++;
				return rep.replace(/\\(\d)|\\&|&/g, (s, dg) => dg !== void 0 ? g[Number(dg)] ?? "" : s === "\\&" ? "&" : g[0]);
			});
			this.lines[y] = nl;
		}
		if (!cnt) {
			this.msg = `E486: Pattern not found: ${pat}`;
			return;
		}
		this.undo.push({
			l: snapL,
			y: sy,
			x: sx
		});
		this.redo = [];
		this.dirty = true;
		this.y = b;
		this.x = this.firstNb(b);
		if (cnt > 1) this.msg = `${cnt} substitutions`;
	}
	screen() {
		const nw = this.number ? String(this.lines.length).length + 1 : 0;
		const rows = [];
		for (let i = 0; i < this.rows; i++) {
			const y = this.top + i;
			if (y >= this.lines.length) {
				rows.push("~");
				continue;
			}
			const t = this.expand(this.lines[y]).slice(this.left, this.left + this.cols - nw);
			rows.push((this.number ? String(y + 1).padStart(nw - 1) + " " : "") + t);
		}
		const crow = this.y - this.top, ccol = this.disp(this.y, this.x) - this.left + nw;
		const pct = this.lines.length <= this.rows ? "All" : this.top === 0 ? "Top" : this.top + this.rows >= this.lines.length ? "Bot" : Math.floor(100 * this.top / (this.lines.length - this.rows)) + "%";
		const left = this.mode === "c" ? this.cl.p + this.cl.t : this.mode === "i" ? "-- INSERT --" : this.msg;
		return {
			rows,
			cursor: this.mode === "c" ? {
				row: this.rows,
				col: 1 + this.cl.t.length
			} : {
				row: crow,
				col: ccol
			},
			bottom: left,
			ruler: this.mode === "c" ? "" : `${this.y + 1},${this.x + 1}  ${pct}`,
			mode: this.mode
		};
	}
};
var $ = (s, r = document) => r.querySelector(s);
var esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({
	"&": "&amp;",
	"<": "&lt;",
	">": "&gt;",
	"\"": "&quot;",
	"'": "&#39;"
})[c]);
var store = {
	get(k, d) {
		try {
			const v = localStorage.getItem(k);
			return v == null ? d : JSON.parse(v);
		} catch (e) {
			return d;
		}
	},
	set(k, v) {
		try {
			localStorage.setItem(k, JSON.stringify(v));
		} catch (e) {}
	},
	raw(k) {
		try {
			return localStorage.getItem(k);
		} catch (e) {
			return null;
		}
	},
	del(k) {
		try {
			localStorage.removeItem(k);
		} catch (e) {}
	}
};
var KEYS = {
	world: "kd.linux.world.v3",
	ui: "kd.linux.ui.v1",
	term: "kd.linux.term.v1"
};
var ICON = {
	term: "M4 17l6-5-6-5 M12 19h8",
	folder: "M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
	file: "M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z M14 3v6h6",
	link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1 M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
	lock: "M6 11h12v10H6z M8 11V7a4 4 0 0 1 8 0v4",
	play: "M7 5l12 7-12 7z",
	pause: "M7 5h3v14H7z M14 5h3v14h-3z",
	prev: "M15 6l-6 6 6 6",
	next: "M9 6l6 6-6 6",
	first: "M17 6l-6 6 6 6 M7 6v12",
	reset: "M4 12a8 8 0 1 0 3-6.3 M4 4v5h5",
	book: "M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z M4 19V5",
	moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z",
	sun: "M12 4V2 M12 22v-2 M4 12H2 M22 12h-2 M5 5l1.5 1.5 M17.5 17.5L19 19 M5 19l1.5-1.5 M17.5 6.5L19 5 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z",
	check: "M5 12l5 5 9-10",
	eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
	bolt: "M13 2L4 14h7l-1 8 9-12h-7z",
	home: "M3 11l9-8 9 8 M5 9v11h14V9",
	list: "M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1",
	x: "M6 6l12 12 M18 6L6 18",
	cpu: "M6 6h12v12H6z M9 2v4 M15 2v4 M9 18v4 M15 18v4 M2 9h4 M2 15h4 M18 9h4 M18 15h4"
};
var svgI = (k, cls = "") => `<svg viewBox="0 0 24 24" aria-hidden="true" class="ico ${cls}" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${ICON[k] || ""}"/></svg>`;
function md(text) {
	const inline = (t) => {
		const codes = [];
		return esc(t).replace(/`([^`]+)`/g, (m, c) => {
			codes.push(`<code class="cmd" data-cmd="${c}" title="Click to put this in the terminal">${c}</code>`);
			return "\0" + (codes.length - 1) + "\0";
		}).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/\u0000(\d+)\u0000/g, (m, i) => codes[+i]);
	};
	return String(text || "").trim().split(/\n\s*\n/).map((p) => {
		const lines = p.split("\n");
		if (lines.every((l) => /^\s*- /.test(l))) return "<ul>" + lines.map((l) => "<li>" + inline(l.replace(/^\s*- /, "")) + "</li>").join("") + "</ul>";
		if (p.startsWith("> ")) return "<div class=\"note\">" + inline(p.slice(2)) + "</div>";
		if (p.startsWith("! ")) return "<div class=\"tip\">" + inline(p.slice(2)) + "</div>";
		return "<p>" + inline(p).replace(/\n/g, "<br>") + "</p>";
	}).join("");
}
var Term = (() => {
	let W, out, inp, pr, root, onRun = () => {}, buf = "", histI = -1, draft = "", busy = false, vi = null, viEl = null, scroll = [];
	const MAXL = 600;
	function line(cls, html) {
		const d = document.createElement("div");
		d.className = "ln " + cls;
		d.innerHTML = html;
		out.appendChild(d);
		while (out.childElementCount > MAXL) out.firstChild.remove();
		return d;
	}
	function print(text, cls = "o") {
		const parts = String(text).split("\n");
		if (parts[parts.length - 1] === "") parts.pop();
		for (const p of parts) {
			const isDojo = /^\[dojo\]/.test(p);
			const html = esc(p) || " ";
			line(isDojo ? "lx-dojo" : cls, html);
			scroll.push([isDojo ? "lx-dojo" : cls, p]);
		}
		if (scroll.length > 300) scroll = scroll.slice(-300);
	}
	function echoCmd(p, cmd) {
		line("c", `<span class="p">${esc(p)}</span>${esc(cmd)}`);
		scroll.push([
			"c",
			p + cmd,
			p.length
		]);
	}
	const saveScroll = () => store.set(KEYS.term, scroll.slice(-300));
	function restoreScroll() {
		const s = store.get(KEYS.term, []);
		for (const [c, t, pl] of s) if (c === "c" && pl) line("c", `<span class="p">${esc(t.slice(0, pl))}</span>${esc(t.slice(pl))}`);
		else line(c, esc(t) || " ");
		scroll = s;
	}
	function setPrompt() {
		pr.textContent = buf ? SH.needMore(buf) || "> " : SH.prompt(W());
		const s = SH.curSess(W());
		$("#ttitle").textContent = `${s.u}@${W().hosts[s.h].name}: ${s.cwd}  —  ${s.sh === "ash" ? "sh (busybox ash)" : s.sh}`;
	}
	function scrollEnd() {
		out.scrollTop = out.scrollHeight;
	}
	function fit() {
		inp.style.height = "auto";
		inp.style.height = inp.scrollHeight + "px";
	}
	function submit(text, typed) {
		const w = W(), p = pr.textContent;
		echoCmd(p, text);
		const src = buf ? buf + "\n" + text : text;
		if (SH.needMore(src)) {
			buf = src;
			setPrompt();
			scrollEnd();
			return;
		}
		buf = "";
		histI = -1;
		draft = "";
		if (!src.trim()) {
			setPrompt();
			scrollEnd();
			return;
		}
		const before = Object.fromEntries(Object.entries(w.hosts).map(([k, h]) => [k, h.procs.map((q) => Object.assign({}, q))]));
		const r = SH.runLine(w, src);
		if (r.resetWorld) {
			onRun({ reset: true });
			return;
		}
		if (r.clear) {
			out.innerHTML = "";
			scroll = [];
		}
		let lastNl = true;
		for (const c of r.chunks) {
			print(c.s, c.e ? "e" : "o");
			lastNl = /\n$/.test(c.s);
		}
		if (!lastNl && r.chunks.length && SH.curSess(w).sh === "zsh") line("o", "<span class=\"eol\" title=\"zsh marks output that did not end with a newline\">%</span>");
		if (r.edit) openVi(r.edit);
		setPrompt();
		scrollEnd();
		saveScroll();
		onRun({
			r,
			before,
			src,
			typed
		});
	}
	function openVi(e) {
		vi = new Vi({
			text: e.text,
			name: e.name,
			exists: e.exists,
			readOnly: e.ro,
			rows: 18,
			cols: 90,
			write: (n, t) => {
				const p = SH.norm(n, SH.curSess(W()).cwd);
				return SH.saveFile(W(), p, t);
			}
		});
		viEl = document.createElement("div");
		viEl.className = "vi";
		viEl.tabIndex = 0;
		viEl.setAttribute("role", "application");
		viEl.setAttribute("aria-label", "vi editor: press i to type, Escape then :wq to save and quit");
		viEl.innerHTML = "<pre></pre><div class=\"vbar\"><span class=\"l\"></span><span class=\"r\"></span></div><div class=\"vhelp\">i insert · Esc normal · :w save · :q quit · :wq save+quit · :q! quit without saving · dd delete line · u undo · /text search</div>";
		root.appendChild(viEl);
		drawVi();
		viEl.focus();
		viEl.addEventListener("keydown", viKey);
		viEl.addEventListener("click", () => viEl.focus());
	}
	function drawVi() {
		const sc = vi.screen(), pre = viEl.querySelector("pre");
		pre.innerHTML = sc.rows.map((r, i) => {
			if (r === "~" && i + vi.top >= vi.lines.length) return "<span class=\"tilde\">~</span>";
			if (i === sc.cursor.row && sc.mode !== "c") {
				const c = sc.cursor.col;
				const ch = r[c] || " ";
				return esc(r.slice(0, c)) + `<span class="cur">${esc(ch)}</span>` + esc(r.slice(c + 1));
			}
			return esc(r);
		}).join("\n");
		viEl.querySelector(".l").textContent = sc.bottom || "";
		viEl.querySelector(".r").textContent = sc.ruler || "";
		if (sc.mode === "c") viEl.querySelector(".l").innerHTML = esc(sc.bottom) + "<span class=\"cur\" style=\"background:#e6edf3;color:#0f1318\"> </span>";
	}
	function viKey(ev) {
		let k = ev.key;
		if (ev.metaKey) return;
		if (ev.ctrlKey) {
			if (/^[a-z]$/.test(k)) k = "C-" + k;
			else return;
		}
		if (k.length > 1 && !/^(Escape|Enter|Backspace|Delete|Tab|ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End|PageUp|PageDown|C-.)$/.test(k)) return;
		k = k.replace(/^Arrow/, "");
		ev.preventDefault();
		vi.key(k);
		drawVi();
		if (vi.done) closeVi();
	}
	function closeVi() {
		viEl.remove();
		vi = null;
		viEl = null;
		setPrompt();
		onRun({ vi: true });
		inp.focus();
	}
	const viKeys = (s) => s.match(/<(Esc|Enter|BS|Tab|Up|Down|Left|Right)>|./g).map((k) => ({
		"<Esc>": "Escape",
		"<Enter>": "Enter",
		"<BS>": "Backspace",
		"<Tab>": "Tab",
		"<Up>": "Up",
		"<Down>": "Down",
		"<Left>": "Left",
		"<Right>": "Right"
	})[k] || k);
	function key(ev) {
		const w = W();
		if (ev.key === "Enter" && !ev.shiftKey) {
			ev.preventDefault();
			if (busy) return;
			const t = inp.value;
			inp.value = "";
			fit();
			submit(t);
			return;
		}
		if (ev.key === "ArrowUp" || ev.key === "ArrowDown") {
			if (inp.value.includes("\n")) return;
			const h = w.hist || [];
			if (!h.length) return;
			ev.preventDefault();
			if (histI === -1) {
				draft = inp.value;
				histI = h.length;
			}
			histI = Math.max(0, Math.min(h.length, histI + (ev.key === "ArrowUp" ? -1 : 1)));
			inp.value = histI === h.length ? draft : h[histI];
			fit();
			inp.setSelectionRange(inp.value.length, inp.value.length);
			return;
		}
		if (ev.key === "Tab") {
			ev.preventDefault();
			const pos = inp.selectionStart, left = inp.value.slice(0, pos), { word, cands } = SH.complete(w, left);
			if (!cands.length) return;
			let common = cands[0];
			for (const c of cands) {
				let i = 0;
				while (i < common.length && c[i] === common[i]) i++;
				common = common.slice(0, i);
			}
			if (cands.length === 1) common = cands[0] + (cands[0].endsWith("/") ? "" : " ");
			if (common.length > word.length) {
				inp.value = left.slice(0, left.length - word.length) + common + inp.value.slice(pos);
				const np = left.length - word.length + common.length;
				inp.setSelectionRange(np, np);
			} else {
				echoCmd(pr.textContent, inp.value);
				print(cands.map((c) => c.replace(/^.*\/(?=.)/, "")).join("   "), "d");
				scrollEnd();
			}
			fit();
			return;
		}
		if (ev.ctrlKey && (ev.key === "c" || ev.key === "C") && !getSelection().toString()) {
			ev.preventDefault();
			echoCmd(pr.textContent, inp.value + "^C");
			inp.value = "";
			buf = "";
			fit();
			setPrompt();
			scrollEnd();
			return;
		}
		if (ev.ctrlKey && (ev.key === "l" || ev.key === "L")) {
			ev.preventDefault();
			out.innerHTML = "";
			scroll = [];
			saveScroll();
			return;
		}
		if (ev.ctrlKey && (ev.key === "u" || ev.key === "U")) {
			ev.preventDefault();
			inp.value = inp.value.slice(inp.selectionStart);
			inp.setSelectionRange(0, 0);
			fit();
			return;
		}
		if (ev.ctrlKey && (ev.key === "a" || ev.key === "A")) {
			ev.preventDefault();
			inp.setSelectionRange(0, 0);
			return;
		}
		if (ev.ctrlKey && (ev.key === "e" || ev.key === "E")) {
			ev.preventDefault();
			inp.setSelectionRange(inp.value.length, inp.value.length);
			return;
		}
		if (ev.ctrlKey && (ev.key === "w" || ev.key === "W")) {
			ev.preventDefault();
			const p = inp.selectionStart, l = inp.value.slice(0, p).replace(/\S+\s*$/, "");
			inp.value = l + inp.value.slice(p);
			inp.setSelectionRange(l.length, l.length);
			fit();
			return;
		}
		if (ev.ctrlKey && (ev.key === "d" || ev.key === "D") && !inp.value) {
			ev.preventDefault();
			submit("exit");
			return;
		}
	}
	async function type(cmd, run = true) {
		if (vi || busy) return;
		busy = true;
		inp.focus({ preventScroll: true });
		const fast = matchMedia("(prefers-reduced-motion: reduce)").matches;
		for (const ln of cmd.split("\n")) {
			if (vi) {
				for (const k of viKeys(ln)) {
					if (!vi) break;
					vi.key(k);
					drawVi();
					if (vi.done) {
						closeVi();
						break;
					}
					if (!fast) await new Promise((r) => setTimeout(r, 45));
				}
				continue;
			}
			inp.value = "";
			for (const ch of ln) {
				inp.value += ch;
				fit();
				if (!fast) await new Promise((r) => setTimeout(r, ln.length > 50 ? 8 : 22));
			}
			if (!run) break;
			const t = inp.value;
			inp.value = "";
			fit();
			submit(t, true);
			if (!fast) await new Promise((r) => setTimeout(r, 120));
		}
		busy = false;
	}
	function put(cmd) {
		inp.value = cmd;
		fit();
		inp.focus();
		inp.setSelectionRange(cmd.length, cmd.length);
	}
	function mount(el, getWorld, cb) {
		W = getWorld;
		onRun = cb;
		root = el;
		el.innerHTML = `<div class="tbar"><div class="lights" aria-hidden="true"><i></i><i></i><i></i></div><div class="title" id="ttitle"></div><button type="button" id="tclear" title="Clear the screen (Ctrl-L)">clear</button></div>
      <div class="tout" id="tout" role="log" aria-live="polite" aria-label="Terminal output"></div>
      <div class="tin"><span class="p" id="tprompt"></span><textarea id="tinput" rows="1" spellcheck="false" autocapitalize="off" autocomplete="off" autocorrect="off" aria-label="Terminal input. Type a command and press Enter"></textarea></div>`;
		out = $("#tout", el);
		inp = $("#tinput", el);
		pr = $("#tprompt", el);
		inp.addEventListener("keydown", key);
		inp.addEventListener("input", fit);
		inp.addEventListener("focus", () => el.classList.add("focus"));
		inp.addEventListener("blur", () => el.classList.remove("focus"));
		el.addEventListener("mouseup", (e) => {
			if (!getSelection().toString() && !vi && !e.target.closest("button")) inp.focus({ preventScroll: true });
		});
		$("#tclear", el).onclick = () => {
			out.innerHTML = "";
			scroll = [];
			saveScroll();
			inp.focus();
		};
		restoreScroll();
		setPrompt();
		scrollEnd();
	}
	function banner(t) {
		print(t, "d");
		setPrompt();
		scrollEnd();
		saveScroll();
	}
	function reset() {
		out.innerHTML = "";
		scroll = [];
		buf = "";
		saveScroll();
	}
	return {
		mount,
		type,
		put,
		print,
		banner,
		setPrompt,
		reset,
		focus: () => inp && inp.focus(),
		get editing() {
			return !!vi;
		}
	};
})();
var Viz = (() => {
	const TABS = [
		["map", "Where am I"],
		["files", "Files"],
		["pipe", "Pipes"],
		["proc", "Processes"],
		["net", "Network"],
		["perm", "Permissions"],
		["res", "Disk & memory"],
		["svc", "Services"],
		["env", "Shell & env"]
	];
	let W, el, body, tab = "map", pinned = false, ghosts = {
		procs: [],
		files: []
	};
	const KIND2TAB = {
		fs: "files",
		find: "files",
		perm: "perm",
		proc: "proc",
		net: "net",
		dns: "net",
		disk: "res",
		res: "res",
		svc: "svc",
		env: "env",
		where: "map"
	};
	function autoTab(w) {
		const L = w.last;
		if (!L) return "map";
		if (L.hopped) return "map";
		if (L.pipe && (L.pipe.length > 1 || L.redir && L.redir.length)) return "pipe";
		if (L.viz && KIND2TAB[L.viz.kind]) return KIND2TAB[L.viz.kind];
		if (L.missing) return "map";
		if (L.touched && L.touched.length) return "files";
		return null;
	}
	function mount(node, getWorld) {
		W = getWorld;
		el = node;
		const ui = store.get(KEYS.ui, {});
		tab = ui.vtab || "map";
		pinned = !!ui.vpin;
		el.innerHTML = `<div class="vtabs" role="tablist" aria-label="Visualisations">${TABS.map(([k, l]) => `<button role="tab" type="button" id="vt-${k}" data-t="${k}" aria-selected="false" aria-controls="vbody" tabindex="-1"><span class="pip"></span>${l}</button>`).join("")}<label class="auto" title="Follow the last command automatically"><input type="checkbox" id="vauto"> follow</label></div><div class="vbody" id="vbody" role="tabpanel" tabindex="0"></div>`;
		body = $("#vbody", el);
		el.querySelector(".vtabs").addEventListener("click", (e) => {
			const b = e.target.closest("button[data-t]");
			if (!b) return;
			tab = b.dataset.t;
			pinned = true;
			$("#vauto").checked = false;
			save();
			render();
		});
		el.querySelector(".vtabs").addEventListener("keydown", (e) => {
			if (!/Arrow(Left|Right)/.test(e.key)) return;
			const i = TABS.findIndex((t) => t[0] === tab), n = TABS[(i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length][0];
			tab = n;
			pinned = true;
			$("#vauto").checked = false;
			save();
			render();
			$("#vt-" + n).focus();
		});
		$("#vauto").checked = !pinned;
		$("#vauto").onchange = (e) => {
			pinned = !e.target.checked;
			save();
			update();
		};
		body.addEventListener("click", (e) => {
			const c = e.target.closest("[data-cmd]");
			if (c) Term.put(c.dataset.cmd);
		});
		render();
	}
	const save = () => {
		const ui = store.get(KEYS.ui, {});
		ui.vtab = tab;
		ui.vpin = pinned;
		store.set(KEYS.ui, ui);
	};
	function update(info) {
		const w = W();
		if (info && info.before) {
			const killed = [];
			for (const [k, list] of Object.entries(info.before)) {
				const h = w.hosts[k];
				if (!h) continue;
				for (const q of list) if (!q.tmp && !h.procs.some((p) => p.pid === q.pid)) killed.push(Object.assign({ host: k }, q));
			}
			ghosts.procs = killed;
			ghosts.born = [];
			for (const [k, h] of Object.entries(w.hosts)) {
				const was = info.before[k] || [];
				for (const q of h.procs) if (!was.some((p) => p.pid === q.pid)) ghosts.born.push(q.pid);
			}
		}
		if (!pinned) {
			const t = autoTab(w);
			if (t) tab = t;
		}
		render();
	}
	function render() {
		const w = W();
		if (!w || !body) return;
		for (const [k] of TABS) {
			const b = $("#vt-" + k, el);
			b.setAttribute("aria-selected", String(k === tab));
			b.tabIndex = k === tab ? 0 : -1;
			b.classList.toggle("live", !pinned && k === tab && !!w.last);
		}
		try {
			body.innerHTML = VIEWS[tab](w);
		} catch (e) {
			body.innerHTML = `<div class="empty">This view could not draw: ${esc(e.message)}</div>`;
			console.error(e);
		}
	}
	const sess = (w) => SH.curSess(w), host = (w) => SH.curHost(w);
	const hdr = (title, sub, tag) => `<div class="vhead"><h3>${esc(title)}</h3>${sub ? `<span class="sub">${esc(sub)}</span>` : ""}${tag ? `<span class="tag">${esc(tag)}</span>` : ""}</div>`;
	const chipCmd = (c) => `<code class="cmd" data-cmd="${esc(c)}">${esc(c)}</code>`;
	const TOOLS = [
		"bash",
		"curl",
		"wget",
		"ps",
		"top",
		"ip",
		"ss",
		"netstat",
		"nc",
		"dig",
		"nslookup",
		"ping",
		"vi",
		"less",
		"lsof",
		"sudo",
		"systemctl",
		"python3",
		"apt-get",
		"apk"
	];
	const VIEWS = {
		map(w) {
			const s = sess(w), h = host(w), stack = w.at.map((x) => x.h), hosts = w.hosts;
			const pods = Object.keys(hosts).filter((k) => hosts[k].kind === "pod"), H = 120 + Math.ceil(pods.length / 2) * 74;
			const at = (k) => stack.includes(k), cur = (k) => s.h === k;
			const pos = {};
			pos["web-01"] = {
				x: 20,
				y: 40,
				w: 230,
				h: H - 70
			};
			pods.forEach((k, i) => {
				pos[k] = {
					x: 300 + i % 2 * 200,
					y: 64 + Math.floor(i / 2) * 74,
					w: 186,
					h: 60
				};
			});
			const cls = (k) => (cur(k) ? "st-active " : "") + (at(k) && !cur(k) ? "st-ok " : "");
			const label = (k) => {
				const x = hosts[k];
				return x.kind === "vm" ? "VM · " + x.os : (x.image || "").replace("gcr.io/distroless/", "distroless/");
			};
			const shellOf = (k) => {
				const x = hosts[k];
				return x.shell ? x.shell === "ash" ? "sh (busybox)" : x.shell : "no shell";
			};
			let svg = `<svg viewBox="0 0 720 ${H}" role="img" aria-label="Map of the machines and where your shell is"><defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--acc)"/></marker></defs>`;
			svg += `<g class="sn group"><rect x="286" y="30" width="420" height="${H - 46}" rx="12"/><text x="300" y="47">Kubernetes cluster · namespace default</text></g>`;
			for (const k of ["web-01", ...pods]) {
				const p = pos[k], x = hosts[k], users = w.at.filter((z) => z.h === k).map((z) => z.u + " · " + (z.sh === "ash" ? "sh" : z.sh));
				svg += `<g class="sn ${x.kind === "vm" ? "k-a" : x.shell ? x.flavor === "busybox" ? "k-c" : "k-b" : "k-n"} ${cls(k)}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="10"/>
          <text x="${p.x + p.w / 2}" y="${p.y + 18}">${esc(x.name.length > 22 ? x.name.slice(0, 21) + "…" : x.name)}</text><text class="sub" x="${p.x + p.w / 2}" y="${p.y + 35}">${esc(label(k).slice(0, 30))}</text><text class="sub" x="${p.x + p.w / 2}" y="${p.y + 50}">${esc(shellOf(k))}${x.kind === "pod" ? " · runs as " + esc(x.defaultUser) : ""}</text>
          ${x.kind === "vm" ? `<text class="sub" x="${p.x + p.w / 2}" y="${p.y + 70}">zsh · systemd · sudo · kubectl</text>` : ""}
          ${users.length ? `<text class="badge" x="${p.x + p.w - 8}" y="${p.y - 7}" style="text-anchor:end;fill:var(--acc)">${esc(cur(k) ? "YOU ARE HERE" : "open")}</text>` : ""}</g>`;
			}
			for (let i = 1; i < w.at.length; i++) {
				const a = pos[w.at[i - 1].h], b = pos[w.at[i].h];
				if (!a || !b || a === b) continue;
				svg += `<g class="se t-acc"><path d="M${a.x + a.w} ${a.y + 40} C ${a.x + a.w + 40} ${a.y + 40}, ${b.x - 40} ${b.y + 30}, ${b.x} ${b.y + 30}" marker-end="url(#arr)"/></g>`;
			}
			svg += `<text x="20" y="22" style="font:600 11.5px var(--sans);fill:var(--dim)">SHELL LEVELS: ${esc(w.at.map((z) => `${z.u}@${hosts[z.h].name.split("-")[0]}(${z.sh === "ash" ? "sh" : z.sh})`).join("  →  "))}</text></svg>`;
			const pid1 = h.procs.find((q) => q.pid === 1);
			const tools = TOOLS.map((t) => {
				const has = h.bins.includes(t) || t === "bash" && h.shell === "bash";
				return `<span class="chip ${has ? "ok" : "state"}" title="${has ? "installed" : "not installed"}" style="${has ? "" : "text-decoration:line-through"}">${t}</span>`;
			}).join(" ");
			const missing = w.last && w.last.missing;
			return hdr("Where am I?", `${s.u}@${h.name}`, h.kind === "vm" ? "virtual machine" : "container in a pod") + `<div class="map">${svg}</div>
        <dl class="kv"><dt>OS</dt><dd>${esc(h.os)}${h.image ? " · image " + esc(h.image) : ""}</dd><dt>Shell</dt><dd>${esc(s.sh === "ash" ? "busybox ash (/bin/sh)" : s.sh)} · prompt "${esc(SH.prompt(w))}"</dd><dt>User</dt><dd>${esc(s.u)} (uid ${SH.uinfo(h, s.u).uid})${SH.uinfo(h, s.u).uid === 0 ? " — root, be careful" : ""}</dd><dt>PID 1</dt><dd>${esc(pid1 ? pid1.cmd : "?")}${h.kind === "pod" ? "  ← the app itself, no init system" : ""}</dd><dt>Tools</dt><dd style="font-family:var(--sans);line-height:1.9">${tools}</dd></dl>
        ${missing ? `<p class="vexplain"><b>${esc(missing)}</b> is not installed here. ${h.flavor === "busybox" ? "This is busybox: try the built-in alternatives, or " + chipCmd("apk add " + missing) + " (root only, gone when the pod restarts)." : h.kind === "pod" ? "Slim images leave most tools out. Use what exists (cat /proc, python3, bash /dev/tcp), or debug from outside with kubectl debug." : "Install it with " + chipCmd("sudo apt install " + missing) + "."}</p>` : `<p class="vexplain">Type ${chipCmd("exit")} to go back one level. Hop into a pod with ${chipCmd("kubectl exec -it api-6f7d9c-x2k -- sh")}.</p>`}`;
		},
		files(w) {
			const s = sess(w), h = host(w), L = w.last || {}, v = L.viz || {};
			const dir = v.path && SH.getNode(w, h, v.path) && SH.getNode(w, h, v.path).t === "d" ? v.path : s.cwd;
			const touched = (L.touched || []).filter((t) => t.h === h.name);
			const tmark = (p) => {
				const t = touched.filter((z) => z.p === p).pop();
				return t ? t.how : "";
			};
			const segs = dir.split("/").filter(Boolean);
			let html = hdr("Files", dir, segs.length ? segs.length + " levels below /" : "root of the tree");
			html += `<div class="crumbpath"><span>/</span>${segs.map((sg) => `<span>${esc(sg)}</span>`).join("")}</div>`;
			const node = SH.getNode(w, h, dir);
			if (!SH.can(h, s.u, node, "r")) return html + `<div class="empty">You (${esc(s.u)}) cannot read this directory: it is ${esc(node.m)} owned by ${esc(node.u)}.</div>`;
			let kids = SH.children(w, h, dir);
			const tiles = kids.slice(0, 60).map((c) => {
				const p = SH.norm(c, dir), ln = SH.getNode(w, h, p, false) || {}, n = SH.getNode(w, h, p) || ln, isL = ln.t === "l", isD = n.t === "d";
				const exec = !isD && n.t === "f" && /[1357]/.test((n.m || "").slice(-3)), locked = !SH.can(h, s.u, n, "r");
				const how = tmark(SH.real(h, p)) || tmark(p);
				return `<div class="ft ${isL ? "l" : isD ? "d" : exec ? "x" : "f"} ${locked ? "lock" : ""} ${how} ${v.file === p ? "sel" : ""}" title="${esc(p)}">${svgI(isL ? "link" : isD ? "folder" : locked ? "lock" : "file")}<span class="nm">${esc(c)}${isD ? "/" : ""}${exec ? "*" : ""}</span><span class="mt">${isL ? "→ " + esc(ln.to) : esc(modeLite(n)) + " " + esc(n.u || "") + " " + (isD ? "" : SH.human(SH.sizeOf(n)))}</span></div>`;
			});
			const gone = touched.filter((t) => t.how === "rm" && SH.parentOf(t.p) === SH.real(h, dir) && !kids.includes(SH.baseOf(t.p))).map((t) => `<div class="ft f gone">${svgI("file")}<span class="nm">${esc(SH.baseOf(t.p))}</span><span class="mt">deleted</span></div>`);
			html += `<div class="ftiles">${tiles.join("")}${gone.join("")}</div>`;
			if (kids.length > 60) html += `<p class="vexplain">…and ${kids.length - 60} more.</p>`;
			if (!kids.length) html += `<div class="empty">Empty directory. Create something: ${chipCmd("touch hello.txt")} ${chipCmd("mkdir demo")}</div>`;
			if (v.kind === "find") html += `<p class="vexplain"><b>find</b> matched ${v.n} path${v.n === 1 ? "" : "s"} under ${esc(v.root)}${v.hits && v.hits.length ? ": " + v.hits.slice(0, 6).map((p) => `<code>${esc(p)}</code>`).join(", ") : ""}.</p>`;
			html += `<p class="vexplain">Green = just created, amber = just written, dashed red = just deleted. <b>*</b> means executable. Dot-files (like .zshrc) hide from plain <code>ls</code>; see them with ${chipCmd("ls -la")}.</p>`;
			return html;
		},
		pipe(w) {
			const L = w.last;
			if (!L || !L.pipe || !L.pipe.length) return hdr("Pipes & redirection", "", "stdin → stdout") + `<div class="empty">Run a pipeline and watch the data flow between programs. Try ${chipCmd("cat /var/log/nginx/access.log | awk '{print $9}' | sort | uniq -c")} or ${chipCmd("ls /etc /nope > out.txt 2>&1")}.</div>`;
			const st = L.pipe, rd = L.redir || [];
			const inFile = rd.find((r) => r.fd === 0), outFile = rd.filter((r) => r.fd === 1 || r.fd === "1+2"), errTo = rd.find((r) => r.fd === 2 || r.fd === "1+2");
			const firstFiles = st[0].argv.slice(1).filter((a) => a.startsWith("/") || /\.\w+$/.test(a));
			let html = hdr("Pipes & redirection", L.line.length > 70 ? L.line.slice(0, 69) + "…" : L.line, st.length + " process" + (st.length > 1 ? "es" : ""));
			html += "<div class=\"pipe\">";
			const src = inFile ? `<div class="pst file"><div class="nm">${inFile.to === "heredoc" ? "<<EOF" : "&lt; file"}</div><div class="args">${esc(inFile.to === "heredoc" ? "here-doc text" : SH.baseOf(inFile.to))}</div></div>` : firstFiles.length ? `<div class="pst file"><div class="nm">file</div><div class="args">${esc(firstFiles.map((f) => SH.baseOf(f)).join(" "))}</div></div>` : `<div class="pst io"><div class="nm">keyboard</div><div class="args">stdin</div></div>`;
			html += src;
			st.forEach((s, i) => {
				const inN = i === 0 ? firstFiles.length || inFile ? "read" : "" : `${s.inN} line${s.inN === 1 ? "" : "s"}`;
				html += `<div class="parrow ${i > 0 && !s.inN ? "empty" : ""}"><div class="line"></div><div class="lbl">${esc(inN || "")}</div></div>`;
				html += `<div class="pst ${s.code ? "fail" : ""}"><div class="nm">${esc(s.name)}</div><div class="args">${esc(s.argv.slice(1).join(" ").slice(0, 60))}</div><div class="cnt">out ${s.outN} · exit ${s.code}</div>${s.errN ? `<div class="err">stderr: ${s.errN} line${s.errN === 1 ? "" : "s"}</div>` : ""}</div>`;
			});
			const last = st[st.length - 1];
			html += `<div class="parrow ${last.outN ? "" : "empty"}"><div class="line"></div><div class="lbl">${last.outN} line${last.outN === 1 ? "" : "s"}</div></div>`;
			html += outFile.length ? `<div class="pst file"><div class="nm">${outFile[0].app ? "&gt;&gt; append" : "&gt; file"}</div><div class="args">${esc(outFile[0].to)}</div></div>` : `<div class="pst io"><div class="nm">terminal</div><div class="args">stdout</div></div>`;
			html += "</div>";
			const errs = st.filter((s) => s.errN);
			if (errs.length) html += `<div class="errlane">⚠ stderr from ${errs.map((s) => esc(s.name)).join(", ")} went to <b>${errTo ? esc(errTo.to === "&1" ? "the same place as stdout (2>&1)" : errTo.to) : "the terminal (pipes carry stdout only)"}</b>${errs[0].errS ? ": " + esc(errs[0].errS.split("\n")[0].slice(0, 90)) : ""}</div>`;
			if (rd.length) html += `<div class="fdmap">${rd.map((r) => `<span class="fd">${r.fd === "1+2" ? "1,2" : r.fd}</span><span class="to">→ ${esc(r.to === "&1" ? "copy of fd 1" : r.to === "&2" ? "copy of fd 2" : r.to)}${r.app ? " (append)" : ""}</span>`).join("")}</div>`;
			html += `<p class="vexplain">Each box is a separate process running at the same time. <b>|</b> connects one program's stdout (fd 1) to the next one's stdin (fd 0). Errors use stderr (fd 2), which a pipe does not carry unless you add <code>2>&amp;1</code>.</p>`;
			return html;
		},
		proc(w) {
			const s = sess(w), h = host(w), v = w.last && w.last.viz || {}, mine = w.at.filter((z) => z.h === s.h).map((z) => z.pid);
			const dead = ghosts.procs.filter((g) => g.host === s.h), born = ghosts.born || [];
			const all = h.procs.concat(dead.map((d) => Object.assign({}, d, { dead: 1 })));
			const kids = (pid) => all.filter((q) => q.ppid === pid && q.pid !== pid);
			const roots = all.filter((q) => !all.some((p) => p.pid === q.ppid) || q.ppid === 0);
			const rows = [];
			const rec = (q, pre, last, depth) => {
				rows.push([q, depth ? pre + (last ? "└─" : "├─") : ""]);
				const k = kids(q.pid);
				k.forEach((c, i) => rec(c, depth ? pre + (last ? "  " : "│ ") : "", i === k.length - 1, depth + 1));
			};
			roots.forEach((r) => rec(r, "", true, 0));
			const maxCpu = Math.max(1, ...h.procs.map((q) => q.cpu));
			let html = hdr("Processes", `${h.procs.length} running on ${h.name}`, h.kind === "pod" ? "container: PID 1 is the app" : "PID 1 is systemd");
			html += "<div class=\"ptree\">" + rows.map(([q, pre]) => {
				const port = q.port ? `<span class="chip port">:${q.port}</span>` : "", st = q.st === "T" ? "<span class=\"chip warn\">stopped</span>" : q.st === "R" && q.cpu > 50 ? "<span class=\"chip bad\">hot</span>" : "", you = mine.includes(q.pid) ? "<span class=\"chip you\">your shell</span>" : "", ded = q.dead ? `<span class="chip bad">${v.sig === 9 ? "killed (9)" : "ended"}</span>` : "";
				return `<div class="prow ${mine.includes(q.pid) ? "me" : ""} ${q.cpu > 50 ? "hot" : ""} ${q.st === "T" ? "stopped" : ""} ${q.dead ? "killed" : ""} ${born.includes(q.pid) && !q.dead ? "fresh" : ""}" title="${esc(q.cmd)}"><span class="indent">${esc(pre)}</span><span class="pid">${q.pid}</span><span class="who">${esc(q.u)}</span><span class="cm">${esc(q.cmd)}${port}${st}${you}${ded}</span><span class="bar" title="${q.cpu}% CPU"><i style="width:${Math.min(100, q.cpu / maxCpu * 100)}%"></i></span></div>`;
			}).join("") + "</div>";
			if (v.note === "pid1") html += `<p class="vexplain"><b>Nothing happened.</b> Inside a container, PID 1 ignores TERM and KILL sent from inside unless it installed a handler. Restart the pod from outside instead.</p>`;
			else if (v.denied) html += `<p class="vexplain"><b>Operation not permitted:</b> you can only signal your own processes. Root (sudo) can signal anyone.</p>`;
			else if (v.respawned) html += `<p class="vexplain"><b>It came back</b> as PID ${v.respawned}: systemd restarts app.service after a crash (Restart=on-failure). Use <code>sudo systemctl stop app</code> to stop a service.</p>`;
			else html += `<p class="vexplain">Tree = who started whom (PPID). Bars show CPU. Try ${chipCmd("ps aux --sort=-%cpu | head")} ${chipCmd("sleep 300 &")} ${chipCmd("jobs")}.</p>`;
			return html;
		},
		net(w) {
			sess(w);
			const h = host(w), v = w.last && w.last.viz || {}, c = v.conn, r = v.r;
			let html = hdr("Network", h.net.ifs.filter((i) => i.n !== "lo").map((i) => i.n + " " + i.ip).join(" · "), h.kind === "pod" ? "pod network" : "VPC subnet");
			const listen = h.procs.filter((q) => q.port);
			if (c || v.kind === "dns" && r) {
				const via = (c ? c.via : r.via) || [];
				const res = c ? c.res : r.err ? "nxdomain" : "resolved";
				const tone = {
					open: "ok",
					resolved: "ok",
					icmp: "ok",
					refused: "bad",
					timeout: "warn",
					nxdomain: "bad"
				}[res] || "n";
				const target = c ? `${c.ip || c.host}:${c.port || ""}` : r.ip || "—";
				const word = {
					open: "connected",
					resolved: "resolved",
					refused: "connection refused",
					timeout: "timed out (no answer)",
					nxdomain: "name not found",
					icmp: "ping"
				}[res];
				html += `<svg viewBox="0 0 720 150" role="img" aria-label="Connection from you to the target"><defs><marker id="na" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--faint)"/></marker></defs>
          <g class="sn k-a st-active"><rect x="10" y="45" width="150" height="56" rx="10"/><text x="85" y="66">${esc(h.name.slice(0, 18))}</text><text class="sub" x="85" y="84">${esc(myIpOf(h))}</text></g>
          <g class="sn k-b"><rect x="260" y="10" width="180" height="44" rx="22"/><text x="350" y="27">DNS ${esc(h.net.dnsServer)}</text><text class="sub" x="350" y="43">${via.length ? via.length + " quer" + (via.length === 1 ? "y" : "ies") : "not needed"}</text></g>
          <g class="se"><path d="M160 60 L258 36" marker-end="url(#na)"/></g>
          <g class="sn ${tone === "ok" ? "st-ok" : tone === "bad" ? "st-bad" : tone === "warn" ? "st-warn" : "k-n"}"><rect x="540" y="45" width="170" height="56" rx="10"/><text x="625" y="66">${esc(c ? c.host : v.name || "")}</text><text class="sub" x="625" y="84">${esc(target)}</text></g>
          <g class="se t-${tone === "ok" ? "ok" : tone === "warn" ? "warn" : "bad"}"><path d="M160 85 L538 85" marker-end="url(#na)"/><text x="350" y="102">${esc(word)}</text></g>
          ${c && c.tool ? `<text x="85" y="122" style="font:500 11px var(--mono);fill:var(--dim);text-anchor:middle">${esc(c.tool)}</text>` : ""}</svg>`;
				if (via.length) html += `<ol class="dnssteps">${via.map((q, i) => `<li class="${/NXDOMAIN/.test(q.ans) ? "miss" : "hit"}" style="animation-delay:${i * 120}ms"><span>${i + 1}. ${esc(q.q)}</span><span>${esc(q.ans)}</span></li>`).join("")}</ol>`;
				const why = {
					refused: "The machine answered, but nothing listens on that port (the app is down or on another port). Check with <code>ss -tlnp</code> on the target.",
					timeout: "Nothing answered at all. A firewall or security group is probably dropping the packets, or the IP is unreachable from here.",
					nxdomain: "DNS has no such name. In a pod, short names only work in the same namespace: <code>postgres</code> fails but <code>postgres.db</code> works.",
					open: res === "open" && c && c.kind === "tcp" ? "The TCP port is open. It is not HTTP, so curl gets an empty reply; nc -z is the right test." : "Connected and got an answer."
				}[res];
				if (why) html += `<p class="vexplain"><b>${esc(word)}:</b> ${why}</p>`;
				if (h.kind === "pod" && via.length > 1) html += `<p class="vexplain">ndots:${h.net.ndots} means a name with fewer than ${h.net.ndots} dots is tried with every <b>search</b> domain first.</p>`;
			} else html += `<div class="empty">Test a connection and watch DNS → TCP: ${chipCmd("curl -v localhost")} ${chipCmd("nc -zv db.internal 5432")} ${chipCmd("getent hosts example.com")}</div>`;
			html += `<h3 style="font-size:12.5px;margin:12px 0 4px">Listening on ${esc(h.name)}</h3>` + (listen.length ? `<div class="ptree">${listen.map((q) => `<div class="prow" style="grid-template-columns:70px 60px 1fr"><span class="chip port" style="margin:0;text-align:center">:${q.port}</span><span class="pid">${q.pid}</span><span class="cm">${esc(q.cmd)}</span></div>`).join("")}</div>` : "<p class=\"vexplain\">Nothing listens here.</p>");
			return html;
		},
		perm(w) {
			const s = sess(w), h = host(w), v = w.last && w.last.viz || {}, me = SH.uinfo(h, s.u);
			let html = hdr("Permissions", `you are ${s.u} (uid ${me.uid})`, "groups: " + (me.groups || []).join(", "));
			if (v.umask) return html + `<div class="octal">${esc(v.umask)}<small>umask</small></div><p class="vexplain">New files start at 666 and folders at 777, minus the umask. With ${esc(v.umask)}: files get <b>${(438 & ~parseInt(v.umask, 8)).toString(8)}</b>, folders <b>${(511 & ~parseInt(v.umask, 8)).toString(8)}</b>.</p>`;
			const p = v.path;
			const n = p ? SH.getNode(w, h, p, false) || SH.getNode(w, h, p) : null;
			if (!n) return html + `<div class="empty">Check a file's permissions: ${chipCmd("ls -l ~/app/deploy.sh")} ${chipCmd("stat /etc/shadow")} ${chipCmd("id")}</div>`;
			const bits = n.m.slice(-3).split("").map(Number), rows = [
				["owner", n.u],
				["group", n.g],
				["others", "everyone else"]
			];
			const row = me.uid === 0 ? -1 : n.u === s.u ? 0 : (me.groups || []).includes(n.g) ? 1 : 2;
			html += `<div class="octal">${esc(n.m.padStart(4, "0").replace(/^0(?=\d{3}$)/, ""))}<small>${esc(modeFull(n))}  ${esc(p)}</small></div>`;
			html += `<div class="permgrid"><span></span><span class="h">read</span><span class="h">write</span><span class="h">exec</span>` + rows.map(([who, name], i) => `<span class="who ${i === row ? "row-you" : ""}">${who}<small>${esc(name)}</small></span>` + [
				4,
				2,
				1
			].map((b, j) => `<span class="bit ${bits[i] & b ? "on" : ""} ${i === row && v.denied === "rwx"[j] ? "denied" : ""}">${bits[i] & b ? "rwx"[j] : "–"}</span>`).join("")).join("") + `</div>`;
			html += `<p class="vexplain">${me.uid === 0 ? "<b>You are root:</b> read and write are always allowed; execute needs at least one x bit." : `<b>Your row is ${[
				"owner",
				"group",
				"others"
			][row]}</b>: Linux checks owner first, then group, then others — and uses only the first row that matches.`}${v.denied === "owner" ? " Only the owner (or root) may chmod a file." : v.denied === "root" ? " Only root may give a file away with chown." : v.denied ? ` Missing <b>${esc(v.denied)}</b> → Permission denied.` : ""}${n.t === "d" ? " On a folder: r = list names, w = create/delete inside, x = enter it (cd)." : ""}</p>`;
			if (v.before && v.before !== n.m) html += `<p class="vexplain">Changed from <b>${esc(v.before)}</b> to <b>${esc(n.m)}</b>.</p>`;
			return html;
		},
		res(w) {
			const h = host(w);
			sess(w);
			const big = Object.entries(h.fs).filter(([, n]) => n.t === "f" && SH.sizeOf(n) > 3e8).map(([p, n]) => [p, SH.sizeOf(n)]).sort((a, b) => b[1] - a[1]);
			const del = (h.deleted || []).reduce((a, d) => a + d.sz, 0), bigSum = big.reduce((a, b) => a + b[1], 0), size = h.disk.size, base = h.disk.base + Object.values(h.fs).filter((n) => n.t === "f" && SH.sizeOf(n) <= 3e8).reduce((a, n) => a + SH.sizeOf(n), 0);
			const pct = (x) => (x / size * 100).toFixed(1) + "%", used = base + bigSum + del;
			let html = hdr("Disk & memory", h.name, h.kind === "pod" ? "container" : "VM");
			html += `<div class="meter"><div class="lab"><span>Disk / (${esc(h.disk.dev)})</span><span>${SH.human(used)} of ${SH.human(size)} · ${Math.round(used / size * 100)}%</span></div><div class="tr"><i class="base" style="width:${pct(base)}"></i><i class="big" style="width:${pct(bigSum)}"></i><i class="ghost" style="width:${pct(del)}"></i></div><div class="legend"><span><i style="background:var(--k-n)"></i>system + small files</span><span><i style="background:var(--k-d)"></i>big files</span><span><i style="background:var(--bad)"></i>deleted but still open</span></div></div>`;
			if (big.length) html += `<table class="envtbl" style="margin-bottom:12px">${big.slice(0, 6).map(([p, z]) => `<tr><td>${SH.human(z)}</td><td>${esc(p)}</td></tr>`).join("")}</table>`;
			if (del) html += `<p class="vexplain" style="margin-top:-4px"><b>${SH.human(del)} is still used by deleted files</b> that a process keeps open. The space comes back only when that process closes them: ${chipCmd("lsof +L1")} then restart it.</p>`;
			const procMem = h.procs.reduce((a, q) => a + q.rss, 0) * 1048576, total = h.mem.total, sys = h.kind === "vm" ? 64e7 : 21e8;
			html += `<div class="meter"><div class="lab"><span>Memory (${h.kind === "pod" ? "whole node, what free shows" : "RAM"})</span><span>${SH.human(procMem + sys)} of ${SH.human(total)}</span></div><div class="tr"><i class="base" style="width:${(sys / total * 100).toFixed(1)}%"></i><i class="ok" style="width:${(procMem / total * 100).toFixed(1)}%"></i></div></div>`;
			if (h.kind === "pod") {
				const max = +(h.fs["/sys/fs/cgroup/memory.max"] || { c: "0" }).c, cur = +(h.fs["/sys/fs/cgroup/memory.current"] || { c: "0" }).c, ooms = /oom_kill (\d+)/.exec((h.fs["/sys/fs/cgroup/memory.events"] || { c: "" }).c);
				html += `<div class="meter"><div class="lab"><span>Container limit (cgroup memory.max)</span><span>${SH.human(cur)} of ${SH.human(max)}${ooms && +ooms[1] ? " · " + ooms[1] + " OOM kills" : ""}</span></div><div class="tr"><i class="${cur / max > .85 ? "hot" : "ok"}" style="width:${Math.min(100, cur / max * 100).toFixed(1)}%"></i></div></div><p class="vexplain">Inside a container, <b>free</b> and <b>top</b> show the node. The real limit is the cgroup: ${chipCmd("cat /sys/fs/cgroup/memory.max")}. Over it, the kernel kills the app (exit 137, OOMKilled).</p>`;
			}
			const load = (h.kind === "vm" ? .13 : .2) + h.procs.reduce((a, q) => a + (q.st === "T" ? 0 : q.cpu), 0) / 100;
			html += `<div class="meter"><div class="lab"><span>CPU load (1 min) vs ${h.cpus} cores</span><span>${load.toFixed(2)}</span></div><div class="tr"><i class="${load > h.cpus * .5 ? "hot" : "ok"}" style="width:${Math.min(100, load / h.cpus * 100).toFixed(1)}%"></i></div></div>`;
			if (!w.last || !w.last.viz) html += `<p class="vexplain">Try ${chipCmd("df -h")} ${chipCmd("du -sh /var/log/* | sort -h")} ${chipCmd("free -h")} ${chipCmd("uptime")}</p>`;
			return html;
		},
		svc(w) {
			const h = host(w), v = w.last && w.last.viz || {};
			if (!h.svcs) return hdr("Services", h.name, "no systemd") + `<div class="empty">Containers have no systemd: PID 1 is the app itself and Kubernetes restarts it. Use <code>kubectl logs</code> and <code>kubectl describe pod</code> from the VM instead.</div>`;
			const sel = v.unit && h.svcs[v.unit] ? v.unit : Object.keys(h.svcs).find((k) => h.svcs[k].active === "failed") || "nginx";
			let html = hdr("Services (systemd)", h.name, Object.values(h.svcs).some((s) => s.active === "failed") ? "degraded" : "running");
			html += Object.entries(h.svcs).map(([k, s]) => `<div class="svcrow ${k === sel ? "sel" : ""}"><span class="dot ${s.active}"></span><span><b>${esc(k)}</b>.service</span><span>${esc(s.active)}</span><span style="color:var(--dim)">${s.pid ? "PID " + s.pid : ""} ${esc(s.desc)}</span></div>`).join("");
			const j = (h.journal || []).filter((e) => e.u === sel).slice(-6);
			html += `<div class="journal">${j.map((e) => `<span class="${/fail|denied|error|exited/i.test(e.m) ? "bad" : ""}">${esc(e.t + " " + e.m)}</span>`).join("\n") || "no log lines"}</div>`;
			html += v.denied ? `<p class="vexplain"><b>Starting and stopping services needs root.</b> Use ${chipCmd("sudo systemctl restart " + sel)}.</p>` : `<p class="vexplain">${chipCmd("systemctl status " + sel)} ${chipCmd("journalctl -u " + sel + " -n 20")}</p>`;
			return html;
		},
		env(w) {
			const s = sess(w), v = w.last && w.last.viz || {}, chg = v.keys || [];
			let html = hdr("Shell & environment", s.sh === "zsh" ? "zsh 5.9 · ~/.zshrc" : s.sh, `${s.exp.length} exported`);
			const al = Object.entries(s.al);
			if (s.sh === "zsh") html += `<p class="vexplain" style="margin-top:0">zsh reads <b>~/.zshrc</b> when it starts. After you edit it, run ${chipCmd("source ~/.zshrc")} to load the changes into this shell.${v.sourced ? ` <b>Just sourced ${esc(v.sourced)}.</b>` : ""}</p>`;
			html += `<h3 style="font-size:12.5px;margin:10px 0 4px">Aliases</h3>` + (al.length ? `<table class="envtbl">${al.map(([k, x]) => `<tr><td>${esc(k)}</td><td>${esc(x)}</td></tr>`).join("")}</table>` : "<p class=\"vexplain\">none</p>");
			html += `<h3 style="font-size:12.5px;margin:12px 0 4px">Exported variables (children see these)</h3><table class="envtbl">${s.exp.filter((k) => s.vars[k] != null).sort().map((k) => `<tr class="${chg.includes(k) ? "chg" : ""}"><td>${esc(k)}</td><td>${esc(String(s.vars[k]).slice(0, 160))}</td></tr>`).join("")}</table>`;
			const local = Object.keys(s.vars).filter((k) => !s.exp.includes(k) && !/^(PS1|PROMPT|HISTFILE|HISTSIZE|SAVEHIST|ZSH_VERSION|BASH_VERSION)$/.test(k));
			if (local.length) html += `<h3 style="font-size:12.5px;margin:12px 0 4px">Shell-only variables (not exported)</h3><table class="envtbl">${local.map((k) => `<tr class="${chg.includes(k) ? "chg" : ""}"><td>${esc(k)}</td><td>${esc(String(s.vars[k]).slice(0, 120))}</td></tr>`).join("")}</table>`;
			const on = Object.entries(s.opts).filter(([, x]) => x).map(([k]) => k);
			if (on.length) html += `<p class="vexplain">Options on: <b>${esc(on.join(", "))}</b></p>`;
			return html;
		}
	};
	function modeFull(n) {
		const m = n.m.padStart(4, "0");
		let s = n.t === "d" ? "d" : n.t === "l" ? "l" : "-";
		for (let i = 1; i < 4; i++) {
			const b = +m[i];
			s += (b & 4 ? "r" : "-") + (b & 2 ? "w" : "-") + (b & 1 ? "x" : "-");
		}
		if (m[0] === "1") s = s.slice(0, -1) + (s.endsWith("x") ? "t" : "T");
		return s;
	}
	function modeLite(n) {
		return modeFull(n).slice(1);
	}
	function myIpOf(h) {
		const e = h.net.ifs.find((i) => i.n === "eth0");
		return e ? e.ip : "";
	}
	return {
		mount,
		update,
		render,
		show: (t) => {
			tab = t;
			pinned = true;
			const c = $("#vauto");
			if (c) c.checked = false;
			save();
			render();
		}
	};
})();
function checks(w) {
	const S = SH.curSess(w), ev = w.ev || [];
	const hostByPrefix = (p) => Object.values(w.hosts).find((h) => h.name.startsWith(p));
	return {
		w,
		ev,
		ran: (re, o = {}) => ev.some((e) => re.test(e.line) && (!o.host || e.h.startsWith(o.host)) && (!o.ok || e.code === 0) && (!o.out || o.out.test(e.out)) && (!o.err || o.err.test(e.err)) && (!o.u || e.u === o.u) && (o.code === void 0 || e.code === o.code)),
		used: (name, o = {}) => ev.some((e) => e.names.includes(name) && (!o.host || e.h.startsWith(o.host)) && (!o.ok || e.code === 0)),
		out: (re, o = {}) => ev.some((e) => re.test(e.out) && (!o.host || e.h.startsWith(o.host))),
		err: (re, o = {}) => ev.some((e) => re.test(e.err) && (!o.host || e.h.startsWith(o.host))),
		at: (p) => SH.curSess(w).h.startsWith(p),
		user: () => SH.curSess(w).u,
		shell: () => SH.curSess(w).sh,
		cwd: () => SH.curSess(w).cwd,
		host: hostByPrefix,
		vm: w.hosts["web-01"],
		file: (p, path) => {
			const h = hostByPrefix(p);
			return h ? h.fs[path] : null;
		},
		proc: (p, re) => {
			const h = hostByPrefix(p);
			return !!h && h.procs.some((q) => re.test(q.cmd));
		},
		svc: (n) => w.hosts["web-01"].svcs[n],
		levels: () => w.at.length,
		sess: S
	};
}
function Scene(el, spec) {
	const size = spec.size || [760, 330], frames = spec.frames, NS = "http://www.w3.org/2000/svg";
	let k = 0, timer = null, alive = true, predicted = !spec.predict;
	el.innerHTML = `<div class="scene"><svg viewBox="0 0 ${size[0]} ${size[1]}" role="img" aria-label="${esc(spec.h)}"><defs><marker id="sa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--faint)"/></marker></defs><g class="E"></g><g class="N"></g><g class="P"></g></svg>
    <div class="cap"><span class="n"></span><span class="t" aria-live="polite"></span></div>
    <div class="ctl"><button class="sbtn" type="button" data-a="first" aria-label="Restart">${svgI("first")}</button><button class="sbtn" type="button" data-a="prev" aria-label="Previous step">${svgI("prev")}</button><button class="sbtn" type="button" data-a="play" aria-label="Play">${svgI("play")}</button><button class="sbtn" type="button" data-a="next" aria-label="Next step">${svgI("next")}</button><input type="range" min="0" max="${frames.length - 1}" value="0" aria-label="Scrub through the steps"></div></div><div class="pq"></div>`;
	const svg = el.querySelector("svg"), E = svg.querySelector(".E"), N = svg.querySelector(".N"), P = svg.querySelector(".P"), cap = el.querySelector(".cap .t"), num = el.querySelector(".cap .n"), range = el.querySelector("input"), pq = el.querySelector(".pq");
	const nodeEls = {};
	function stateAt(i) {
		const nodes = JSON.parse(JSON.stringify(spec.nodes || {})), edges = (spec.edges || []).map((e) => e.slice());
		for (let f = 0; f <= i; f++) for (const op of frames[f].do || []) {
			const [o, a, b, c] = op;
			if (o === "add") nodes[a] = b;
			else if (o === "rm") delete nodes[a];
			else if (o === "set") nodes[a] = Object.assign({}, nodes[a], b);
			else if (o === "move") nodes[a] = Object.assign({}, nodes[a], {
				x: b,
				y: c
			});
			else if (o === "link") edges.push([
				a,
				b,
				c
			]);
			else if (o === "unlink") {
				const ix = edges.findIndex((e) => e[0] === a && e[1] === b);
				if (ix >= 0) edges.splice(ix, 1);
			}
		}
		return {
			nodes,
			edges
		};
	}
	const dims = (n) => {
		const sh = n.shape || "box";
		if (sh === "circle") return [n.w || 64, n.w || 64];
		if (sh === "pill") return [n.w || 120, n.h || 40];
		if (sh === "group") return [n.w, n.h];
		if (sh === "text") return [n.w || 10, 10];
		return [n.w || Math.max(110, (n.label || "").length * 8.2 + 22), n.h || (n.sub ? 52 : 42)];
	};
	function edgePts(a, b, bend) {
		const [aw, ah] = dims(a), [bw, bh] = dims(b), dx = b.x - a.x, dy = b.y - a.y;
		const clip = (n, w, h, sx, sy) => {
			const t = Math.min(Math.abs((w / 2 + 4) / (sx || 1e-9)), Math.abs((h / 2 + 4) / (sy || 1e-9)));
			return [n.x + sx * t, n.y + sy * t];
		};
		const p1 = clip(a, aw, ah, dx, dy), p2 = clip(b, bw, bh, -dx, -dy);
		if (!bend) return {
			d: `M${p1[0]} ${p1[1]} L${p2[0]} ${p2[1]}`,
			mx: (p1[0] + p2[0]) / 2,
			my: (p1[1] + p2[1]) / 2,
			p1,
			p2
		};
		const mx = (p1[0] + p2[0]) / 2 - dy / Math.hypot(dx, dy) * bend, my = (p1[1] + p2[1]) / 2 + dx / Math.hypot(dx, dy) * bend;
		return {
			d: `M${p1[0]} ${p1[1]} Q${mx} ${my} ${p2[0]} ${p2[1]}`,
			mx,
			my,
			p1,
			p2,
			q: [mx, my]
		};
	}
	function draw(i, animate) {
		const { nodes, edges } = stateAt(i), f = frames[i], focus = (f.do || []).find((o) => o[0] === "focus");
		E.innerHTML = edges.map(([a, b, p]) => {
			const A = nodes[a], Bn = nodes[b];
			if (!A || !Bn) return "";
			const pr = typeof p === "string" ? { label: p } : p || {};
			const g = edgePts(A, Bn, pr.bend);
			const dim = focus && !(focus.slice(1).includes(a) && focus.slice(1).includes(b));
			return `<g class="se ${pr.tone ? "t-" + pr.tone : ""} ${pr.dash ? "dash" : ""} ${dim ? "dim" : ""}"><path d="${g.d}" ${pr.arrow === false ? "" : "marker-end=\"url(#sa)\""}/>${pr.label ? `<text x="${g.mx}" y="${g.my - 6}">${esc(pr.label)}</text>` : ""}</g>`;
		}).join("");
		const seen = /* @__PURE__ */ new Set();
		for (const [id, n] of Object.entries(nodes)) {
			seen.add(id);
			let g = nodeEls[id];
			const fresh = !g;
			if (!g) {
				g = document.createElementNS(NS, "g");
				nodeEls[id] = g;
				N.appendChild(g);
			}
			const [w, h] = dims(n), sh = n.shape || "box", dim = focus && !focus.slice(1).includes(id);
			g.setAttribute("class", `sn ${sh === "group" ? "group" : ""} k-${n.kind || "n"} ${n.state ? "st-" + n.state : ""} ${dim ? "dim" : ""} ${fresh && animate ? "enter" : ""}`);
			g.style.setProperty("--t", `translate(${n.x}px,${n.y}px)`);
			g.setAttribute("transform", `translate(${n.x},${n.y})`);
			const badge = {
				ok: "✓",
				warn: "!",
				bad: "✕"
			}[n.state];
			g.innerHTML = sh === "group" ? `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="12"/><text x="${-w / 2 + 12}" y="${-h / 2 + 16}">${esc(n.label || "")}</text>` : sh === "text" ? `<text style="font-weight:500;fill:var(--dim)">${esc(n.label)}</text>` : `${sh === "circle" ? `<ellipse rx="${w / 2}" ry="${h / 2}"/>` : sh === "db" ? `<path class="shape" d="M${-w / 2} ${-h / 2 + 8} a${w / 2} 8 0 0 0 ${w} 0 v${h - 16} a${w / 2} 8 0 0 1 ${-w} 0 z M${-w / 2} ${-h / 2 + 8} a${w / 2} 8 0 0 1 ${w} 0"/>` : `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="${sh === "pill" ? h / 2 : sh === "term" ? 4 : 9}"/>`}<text y="${n.sub ? -8 : 0}" ${sh === "term" ? "style=\"font-family:var(--mono)\"" : ""}>${esc(n.label || "")}</text>${n.sub ? `<text class="sub" y="11">${esc(n.sub)}</text>` : ""}${badge ? `<text class="badge" x="${w / 2 - 9}" y="${-h / 2 + 10}" style="fill:var(--${n.state === "ok" ? "ok" : n.state === "warn" ? "warn" : "bad"})">${badge}</text>` : ""}`;
		}
		for (const id of Object.keys(nodeEls)) if (!seen.has(id)) {
			nodeEls[id].remove();
			delete nodeEls[id];
		}
		P.innerHTML = (f.do || []).filter((o) => o[0] === "note" && nodes[o[1]]).map(([, id, t]) => {
			const n = nodes[id], [, h] = dims(n), wv = Math.min(300, t.length * 6.6 + 18);
			return `<g class="callout"><rect x="${n.x - wv / 2}" y="${n.y - h / 2 - 34}" width="${wv}" height="24" rx="6"/><path d="M${n.x - 6} ${n.y - h / 2 - 10} L${n.x} ${n.y - h / 2 - 4} L${n.x + 6} ${n.y - h / 2 - 10}" style="fill:var(--text)"/><text x="${n.x}" y="${n.y - h / 2 - 22}">${esc(t)}</text></g>`;
		}).join("");
		cap.innerHTML = md(f.cap).replace(/^<p>|<\/p>$/g, "");
		num.textContent = `${i + 1}/${frames.length}`;
		range.value = i;
		el.querySelector("[data-a=prev]").disabled = i === 0;
		el.querySelector("[data-a=next]").disabled = i === frames.length - 1;
		if (animate) sends(nodes, f);
	}
	async function sends(nodes, f) {
		const ss = (f.do || []).filter((o) => o[0] === "send");
		const fast = matchMedia("(prefers-reduced-motion: reduce)").matches;
		for (const [, a, b, label, tone] of ss) {
			if (!alive || !nodes[a] || !nodes[b]) continue;
			const g = edgePts(nodes[a], nodes[b], 0);
			const p = document.createElementNS(NS, "g");
			p.setAttribute("class", "pkt " + (tone ? "t-" + tone : ""));
			p.innerHTML = `<circle r="6"/>${label ? `<text y="-11">${esc(label)}</text>` : ""}`;
			P.appendChild(p);
			const dur = fast ? 1 : 750;
			const t0 = performance.now();
			await new Promise((res) => {
				const tick = (now) => {
					if (!alive) return res();
					const t = Math.min(1, (now - t0) / dur), e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
					p.setAttribute("transform", `translate(${g.p1[0] + (g.p2[0] - g.p1[0]) * e},${g.p1[1] + (g.p2[1] - g.p1[1]) * e})`);
					if (t < 1) requestAnimationFrame(tick);
					else {
						setTimeout(() => p.remove(), fast ? 0 : 350);
						res();
					}
				};
				requestAnimationFrame(tick);
			});
		}
	}
	function to(i, animate = true) {
		i = Math.max(0, Math.min(frames.length - 1, i));
		if (spec.predict && !predicted && i >= spec.predict.at) {
			ask();
			i = spec.predict.at - 1;
			stop();
			if (k === i) return;
		}
		k = i;
		draw(k, animate);
	}
	function ask() {
		const q = spec.predict;
		if (pq.innerHTML) return;
		pq.innerHTML = `<div class="predict"><p>Predict: ${md(q.q).replace(/^<p>|<\/p>$/g, "")}</p><div class="opts">${q.options.map((o, j) => `<button class="opt" type="button" data-j="${j}"><span class="l">${"ABCD"[j]}</span><span>${md(o).replace(/^<p>|<\/p>$/g, "")}</span></button>`).join("")}</div><div class="pw"></div></div>`;
		pq.querySelectorAll(".opt").forEach((b) => b.onclick = () => {
			const j = +b.dataset.j;
			pq.querySelectorAll(".opt").forEach((o, i) => {
				o.disabled = true;
				o.classList.toggle("right", i === q.answer);
				o.classList.toggle("wrong", i === j && j !== q.answer);
			});
			pq.querySelector(".pw").innerHTML = `<div class="why ${j === q.answer ? "good" : "bad"}"><b>${j === q.answer ? "You called it." : "Surprise!"}</b> ${md(q.why).replace(/^<p>|<\/p>$/g, "")}</div>`;
			predicted = true;
			setTimeout(() => to(q.at), 300);
		});
		pq.scrollIntoView({
			block: "nearest",
			behavior: "smooth"
		});
	}
	function play() {
		if (timer) return stop();
		if (k >= frames.length - 1) to(0);
		setPlay(true);
		timer = setInterval(() => {
			if (k >= frames.length - 1 || spec.predict && !predicted && k + 1 >= spec.predict.at) {
				if (spec.predict && !predicted && k + 1 >= spec.predict.at) ask();
				stop();
				return;
			}
			to(k + 1);
		}, 2600);
	}
	function stop() {
		clearInterval(timer);
		timer = null;
		setPlay(false);
	}
	function setPlay(on) {
		const b = el.querySelector("[data-a=play]");
		b.innerHTML = svgI(on ? "pause" : "play");
		b.setAttribute("aria-label", on ? "Pause" : "Play");
	}
	el.querySelector(".ctl").addEventListener("click", (e) => {
		const a = e.target.closest("[data-a]");
		if (!a) return;
		const A = a.dataset.a;
		if (A === "first") {
			stop();
			to(0);
		}
		if (A === "prev") {
			stop();
			to(k - 1);
		}
		if (A === "next") {
			stop();
			to(k + 1);
		}
		if (A === "play") play();
	});
	range.addEventListener("input", () => {
		stop();
		to(+range.value, false);
	});
	el.querySelector(".scene").addEventListener("keydown", (e) => {
		if (e.key === "ArrowRight") {
			to(k + 1);
			e.preventDefault();
		}
		if (e.key === "ArrowLeft") {
			to(k - 1);
			e.preventDefault();
		}
	});
	to(0, true);
	return {
		stop() {
			alive = false;
			stop();
		},
		to,
		get k() {
			return k;
		}
	};
}
//#endregion
export { KEYS, SH, Scene, Term, Vi, Viz, checks, md, store };
