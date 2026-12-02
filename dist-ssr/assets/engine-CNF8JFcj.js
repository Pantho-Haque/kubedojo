//#region src/go/core/engine.js
(function(global) {
	const copy = (clock) => new Map(clock), merge = (target, source) => {
		for (const [task, time] of source) target.set(task, Math.max(target.get(task) || 0, time));
	}, before = (left, right) => [...left].every(([task, time]) => time <= (right.get(task) || 0));
	class RaceModel {
		constructor() {
			this.clocks = /* @__PURE__ */ new Map();
			this.memory = /* @__PURE__ */ new Map();
			this.races = [];
			this.atomicClock = /* @__PURE__ */ new Map();
		}
		clock(task) {
			if (!this.clocks.has(task)) this.clocks.set(task, /* @__PURE__ */ new Map([[task, 0]]));
			return this.clocks.get(task);
		}
		tick(task) {
			const clock = this.clock(task);
			clock.set(task, (clock.get(task) || 0) + 1);
			return clock;
		}
		fork(parent, child) {
			this.clocks.set(child, copy(this.tick(parent)));
			this.tick(child);
		}
		release(task) {
			return copy(this.tick(task));
		}
		acquire(task, clock) {
			if (clock) merge(this.clock(task), clock);
			this.tick(task);
		}
		access(task, address, write, site = {}) {
			const clock = copy(this.tick(task)), prior = this.memory.get(address) || {
				write: null,
				reads: /* @__PURE__ */ new Map()
			}, event = {
				task,
				clock,
				write,
				atomic: site.atomic === true,
				site: {
					line: site.line,
					col: site.col
				}
			};
			const conflict = (previous) => {
				if (previous && !(previous.atomic && event.atomic) && previous.task !== task && !before(previous.clock, clock)) {
					const key = address + ":" + [previous.task, task].sort().join(":");
					if (!this.races.some((race) => race.key === key)) this.races.push({
						key,
						address,
						previous: {
							task: previous.task,
							write: previous.write,
							site: previous.site
						},
						current: {
							task,
							write,
							site: event.site
						},
						label: "Teaching model · potential data race"
					});
				}
			};
			conflict(prior.write);
			if (write) {
				for (const previous of prior.reads.values()) conflict(previous);
				prior.write = event;
				prior.reads.clear();
			} else prior.reads.set(task, event);
			this.memory.set(address, prior);
		}
		atomic(task) {
			this.acquire(task, this.atomicClock);
			this.atomicClock = this.release(task);
		}
		snapshot() {
			return this.races.map((race) => ({
				...race,
				previous: { ...race.previous },
				current: { ...race.current }
			}));
		}
	}
	global.GothikRace = Object.freeze({ RaceModel });
})(globalThis);
(function(global) {
	function build(machine) {
		const sites = /* @__PURE__ */ new Map();
		for (const object of machine.objects) {
			const line = (object.site?.line || 0) + 1, site = sites.get(line) || {
				line,
				allocObjects: 0,
				allocSpace: 0,
				inuseObjects: 0,
				inuseSpace: 0
			};
			site.allocObjects++;
			site.allocSpace += machine.modelBytes(object);
			if (!object.freed) {
				site.inuseObjects++;
				site.inuseSpace += machine.modelBytes(object);
			}
			sites.set(line, site);
		}
		const stats = machine.modelStats();
		return {
			label: "Simplified model · logical allocations; not native sampled profiles",
			sources: ["u011", "u024"],
			allocationSites: [...sites.values()],
			goroutines: machine.tasks.map((task) => ({
				id: task.id,
				state: task.state,
				frames: task.frames.map((frame) => frame.name)
			})),
			blocks: machine.blockProfiles.map((event) => ({ ...event })),
			gctrace: "gc " + machine.gcCount + " @virtual " + machine.clock + "ns: " + stats.Alloc + " logical live bytes; model counters",
			stats
		};
	}
	global.GothikProfile = Object.freeze({ build });
})(globalThis);
(function(global) {
	const REASONS = {
		returned: "Its address is returned beyond the creating call.",
		global: "Its address is stored in a package-level variable, which outlives every call.",
		stored: "Its address is stored inside another value (a field, element or map entry), so it lives as long as that value.",
		sent: "Its address is sent on a channel, so another goroutine can use it after this call returns.",
		sentRef: "A reference to its storage is sent on a channel, so another goroutine shares that storage.",
		captured: "A go statement's function literal captures it, and that goroutine can outlive this call.",
		make: "make is given a size known only at run time, so the model places the backing storage on the heap.",
		undetermined: "An address was observed, but this limited rule does not prove whether it escapes through other operations."
	};
	function analyze(program) {
		const reports = [], each = (node, visit, seen = /* @__PURE__ */ new Set()) => {
			if (!node || typeof node !== "object" || seen.has(node)) return;
			seen.add(node);
			if (Array.isArray(node)) {
				node.forEach((child) => each(child, visit, seen));
				return;
			}
			if (visit(node) === false) return;
			for (const [key, value] of Object.entries(node)) if (key !== "checkedType" && value && typeof value === "object") each(value, visit, seen);
		};
		const decls = (list) => list.flatMap((item) => item.kind === "declaregroup" ? item.items : [item]), globals = new Set(decls(program.globals).flatMap((item) => item.names || [])), constants = new Set(decls(program.globals).filter((item) => item.constant).flatMap((item) => item.names));
		const address = (x) => x?.kind === "unary" && x.op === "&" && x.value.kind === "name" ? x.value.name : null, reference = (x) => x?.kind === "name" && [
			"pointer",
			"slice",
			"map",
			"channel"
		].includes(x.checkedType?.kind), constant = (x) => {
			let ok = true;
			each(x, (node) => {
				if (node.kind === "name" && !constants.has(node.name)) ok = false;
			});
			return ok;
		};
		for (const fn of program.functions) {
			const found = /* @__PURE__ */ new Map(), declared = /* @__PURE__ */ new Map(), local = new Set(constants);
			const declare = (name, node) => {
				if (name && name !== "_" && !declared.has(name)) declared.set(name, node.line);
			};
			[fn.receiver, ...fn.params || []].forEach((p) => p && declare(p.name, fn));
			const heap = (name, node, why) => {
				if (!found.get(name)?.heap) found.set(name, {
					name,
					node,
					rule: why,
					heap: true
				});
			}, target = (left, right, node) => {
				const name = address(right);
				if (name && left?.kind === "name" && globals.has(left.name) && !declared.has(left.name)) heap(name, node, "global");
				else if (name && ["select", "index"].includes(left?.kind)) heap(name, node, "stored");
				if (right?.kind === "call" && right.callee.kind === "name" && right.callee.name === "make" && ["slice", "map"].includes(right.args[0]?.type?.kind) && right.args.slice(1).some((arg) => !constant(arg)) && left?.kind === "name") heap(left.name, right, "make");
			};
			const walk = (node, returned = false) => each(node, (n) => {
				if (n.kind === "declare") {
					n.names.forEach((name) => declare(name, n));
					if (n.constant) n.names.forEach((name) => local.add(name));
					n.names.forEach((name, i) => target({
						kind: "name",
						name
					}, n.values[i], n));
				}
				if (n.kind === "assign") {
					if (n.op === ":=") n.left.forEach((x) => x.kind === "name" && declare(x.name, n));
					if (n.left.length === n.right.length) n.left.forEach((x, i) => target(x, n.right[i], n));
				}
				if (n.kind === "range" && n.op === ":=") n.left.forEach((x) => x.kind === "name" && declare(x.name, n));
				if (n.kind === "composite") (n.items || []).forEach((item) => {
					const name = address(Array.isArray(item) ? item[1] : item);
					if (name) heap(name, n, "stored");
				});
				if (n.kind === "send") {
					const name = address(n.value);
					if (name) heap(name, n, "sent");
					else if (reference(n.value)) heap(n.value.name, n, "sentRef");
				}
				if (n.kind === "go" && n.call.callee.kind === "function") {
					const inner = new Set(n.call.callee.params.map((p) => p.name));
					each(n.call.callee.body, (x) => {
						if (x.kind === "declare") x.names.forEach((name) => inner.add(name));
						if (x.kind === "assign" && x.op === ":=") x.left.forEach((y) => inner.add(y.name));
					});
					each(n.call.callee.body, (x) => {
						if (x.kind === "name" && declared.has(x.name) && !inner.has(x.name)) heap(x.name, n, "captured");
					});
				}
				const name = address(n);
				if (name) {
					if (returned) heap(name, n, "returned");
					else if (!found.get(name)?.heap) found.set(name, {
						name,
						node: n,
						rule: "undetermined",
						heap: false
					});
				}
				if (n.kind === "return" && !returned) {
					walk(n.values, true);
					return false;
				}
			});
			walk(fn.body);
			for (const item of found.values()) reports.push({
				name: item.name,
				line: item.node.line + 1,
				site: declared.has(item.name) ? declared.get(item.name) + 1 : item.node.line + 1,
				placement: item.heap ? "heap model" : "undetermined",
				diagnostic: (item.heap ? "moved to heap: " : "placement undetermined: ") + item.name,
				reason: REASONS[item.rule],
				rule: item.rule,
				source: "u010",
				label: "Simplified model · conservative rule categories, not compiler output"
			});
		}
		return reports;
	}
	global.GothikPlacement = Object.freeze({ analyze });
})(globalThis);
(function(global) {
	global.GothikModels = Object.freeze({
		race: global.GothikRace,
		profile: global.GothikProfile,
		placement: global.GothikPlacement
	});
})(globalThis);
(function(global) {
	function check(program) {
		const diagnostics = [], scopes = [], unknown = { kind: "unknown" }, builtinNames = /* @__PURE__ */ new Set([
			"true",
			"false",
			"nil",
			"len",
			"cap",
			"append",
			"copy",
			"make",
			"new",
			"close",
			"delete",
			"print",
			"println",
			"panic",
			"recover",
			"min",
			"max",
			"clear",
			"iota",
			"int",
			"int8",
			"int16",
			"int32",
			"int64",
			"uint",
			"uint8",
			"uint16",
			"uint32",
			"uint64",
			"byte",
			"rune",
			"float32",
			"float64",
			"uintptr",
			"bool",
			"string"
		]);
		const report = (node, message) => {
			if (diagnostics.length < (global.GothikEngineParts?.LIMITS.diagnostics || 10)) diagnostics.push({
				line: (node?.line || 0) + 1,
				column: (node?.col || 0) + 1,
				message,
				code: "TYPE"
			});
		};
		const scope = (parent) => {
			const s = {
				parent,
				names: /* @__PURE__ */ new Map(),
				namedResults: parent?.namedResults || false
			};
			scopes.push(s);
			return s;
		};
		const root = scope(null), find = (s, name) => {
			for (; s; s = s.parent) if (s.names.has(name)) return s.names.get(name);
			return null;
		};
		const declare = (s, name, type, node, extra = {}) => {
			if (name === "_") return null;
			if (s.names.has(name)) {
				report(node, name + " redeclared in this block");
				return s.names.get(name);
			}
			const record = {
				name,
				type,
				node,
				used: false,
				...extra
			};
			s.names.set(name, record);
			return record;
		};
		const alias = {
			rune: "int32",
			byte: "uint8"
		}, conversions = /* @__PURE__ */ new Set([
			"int",
			"int8",
			"int16",
			"int32",
			"int64",
			"uint",
			"uint8",
			"uint16",
			"uint32",
			"uint64",
			"byte",
			"rune",
			"float32",
			"float64",
			"uintptr",
			"bool",
			"string"
		]);
		const shape = (type) => type.name || (alias[type.kind] || type.kind) + (type.elem ? "[" + shape(type.elem) + "]" : type.kind === "struct" ? "{" + type.fields.map((field) => field.name + ":" + shape(field.type)).join(",") + "}" : "");
		const loose = (t) => ["unknown", "builtin"].includes(t.kind), equal = (a, b) => loose(a) || loose(b) || shape(a) === shape(b) || (!a.name || !b.name) && a.kind === b.kind && [
			"function",
			"slice",
			"map",
			"pointer",
			"struct",
			"array",
			"channel"
		].includes(a.kind);
		const satisfies = (type, target) => target.methods.every((required) => {
			const found = global.GothikEngineParts.methodOf(type, required.name, program.functions);
			if (!found || found.needsPointer) return false;
			if (found.builtin) return true;
			const fn = global.GothikEngineParts.methodSignature(found);
			return !!fn && fn.params.length === required.params.length && fn.params.every((param, i) => equal(param.type, required.params[i].type)) && fn.returns.length === required.returns.length && fn.returns.every((result, i) => equal(result, required.returns[i]));
		});
		const errorType = {
			kind: "interface",
			name: "error",
			methods: [{
				name: "Error",
				params: [],
				returns: [{ kind: "string" }]
			}]
		}, duration = {
			kind: "int64",
			name: "time.Duration"
		}, timeType = {
			kind: "time",
			name: "time.Time"
		}, contextType = {
			kind: "context",
			name: "context.Context"
		}, nothing = {
			kind: "tuple",
			items: []
		};
		const packageResult = (name, args) => {
			if ([
				"fmt.Print",
				"fmt.Println",
				"fmt.Printf"
			].includes(name)) return {
				kind: "tuple",
				items: [{ kind: "int" }, errorType]
			};
			if ([
				"fmt.Errorf",
				"errors.New",
				"errors.Unwrap"
			].includes(name)) return errorType;
			if (["errors.Is", "errors.As"].includes(name)) return { kind: "bool" };
			if (name === "time.Now") return timeType;
			if ([
				"time.Since",
				"time.Until",
				"timevalue.Sub"
			].includes(name)) return duration;
			if (name === "time.After") return {
				kind: "channel",
				elem: timeType
			};
			if ([
				"context.Background",
				"context.TODO",
				"context.WithValue"
			].includes(name)) return contextType;
			if ([
				"context.WithCancel",
				"context.WithTimeout",
				"context.WithDeadline"
			].includes(name)) return {
				kind: "tuple",
				items: [contextType, {
					kind: "function",
					params: [],
					returns: []
				}]
			};
			if (name.startsWith("contextvalue.")) return name.endsWith(".Done") ? {
				kind: "channel",
				elem: {
					kind: "struct",
					fields: []
				}
			} : name.endsWith(".Err") ? errorType : name.endsWith(".Value") ? {
				kind: "interface",
				methods: []
			} : unknown;
			if (name === "runtime.GOMAXPROCS" || name === "runtime.NumGoroutine" || name === "debug.SetGCPercent" || name === "timevalue.Milliseconds") return { kind: "int" };
			if (name === "timevalue.UnixNano") return { kind: "int64" };
			if (name.startsWith("WaitGroup.") || name.startsWith("mutex.") || name === "time.Sleep" || name === "runtime.GC" || name === "runtime.ReadMemStats") return nothing;
			if (name === "recover") return {
				kind: "interface",
				methods: []
			};
			if ([
				"min",
				"max",
				"append"
			].includes(name)) return args.find((arg) => !arg.untyped) || args[0] || unknown;
			return unknown;
		};
		const assignable = (a, b, node) => {
			if (loose(a)) return;
			if (b.kind === "interface") {
				if (a.kind === "nil" || a.kind === "unknown") return;
				if (a.kind === "interface" ? b.methods.every((required) => a.methods?.some((method) => method.name === required.name)) : satisfies(a, b)) return;
				report(node, "cannot use " + shape(a) + " as " + shape(b) + ": missing method");
				return;
			}
			if (a.kind === "parameter" && b.kind === "parameter" && a.name === b.name) return;
			if (a.kind === "nil" && [
				"pointer",
				"slice",
				"map",
				"channel",
				"function",
				"interface"
			].includes(b.kind)) return;
			if (!equal(a, b) && !(a.untyped && [
				"int",
				"int8",
				"int16",
				"int32",
				"int64",
				"uint",
				"uint8",
				"uint16",
				"uint32",
				"uint64",
				"rune",
				"byte",
				"float32",
				"float64",
				"uintptr"
			].includes(b.kind) && [
				"int",
				"float64",
				"rune"
			].includes(a.kind)) && !(a.untyped && a.kind === "bool" && b.kind === "bool")) report(node, "cannot use " + a.kind + " as " + b.kind + " value");
		};
		program.imports.forEach((path, i) => declare(root, path.split("/").at(-1), { kind: "package" }, program.importNodes?.[i] || null, { import: path }));
		for (const type of program.types || []) declare(root, type.name, {
			kind: "type",
			target: type.type
		}, null, { global: true });
		for (const fn of program.functions.filter((fn) => !fn.receiver)) declare(root, fn.name, {
			kind: "function",
			params: fn.params,
			returns: fn.returns,
			typeParams: fn.typeParams
		}, fn, { global: true });
		const globals = program.globals.flatMap((node) => node.kind === "declaregroup" ? node.items : [node]);
		for (const node of globals) for (const name of node.names) declare(root, name, node.type || unknown, node, {
			global: true,
			constant: node.constant
		});
		function expression(node, s) {
			if (!node) return unknown;
			let type = unknown;
			switch (node.kind) {
				case "literal":
					type = {
						kind: node.type,
						untyped: true
					};
					break;
				case "type":
					markType(node.type);
					type = {
						kind: "type",
						target: node.type
					};
					break;
				case "name": {
					if (node.name === "_") {
						report(node, "cannot use _ as value");
						break;
					}
					const record = find(s, node.name);
					if (record) {
						record.used = true;
						type = record.type;
					} else if (builtinNames.has(node.name)) type = ["true", "false"].includes(node.name) ? {
						kind: "bool",
						untyped: true
					} : node.name === "nil" ? { kind: "nil" } : node.name === "iota" ? {
						kind: "int",
						untyped: true
					} : {
						kind: "builtin",
						name: node.name
					};
					else report(node, "undefined: " + node.name);
					break;
				}
				case "function":
					checkFunction(node, s);
					type = {
						kind: "function",
						params: node.params,
						returns: node.returns
					};
					break;
				case "select": {
					let base = expression(node.value, s);
					if (base.kind === "package") {
						type = node.value.name === "time" && [
							"Nanosecond",
							"Microsecond",
							"Millisecond",
							"Second",
							"Minute",
							"Hour"
						].includes(node.name) ? duration : node.value.name === "context" && ["Canceled", "DeadlineExceeded"].includes(node.name) ? errorType : {
							kind: "builtin",
							name: node.value.name + "." + node.name
						};
						break;
					}
					if (base.kind === "pointer") base = base.elem;
					if (base.kind === "interface") {
						const required = base.methods.find((method) => method.name === node.name);
						if (required) {
							type = {
								kind: "function",
								params: required.params,
								returns: required.returns
							};
							break;
						}
						report(node, "undefined method: " + node.name);
						break;
					}
					let field = base.fields?.find((field) => field.name === node.name), method = (base.base || base.name) && program.functions.find((fn) => fn.receiver && fn.name === node.name && (fn.receiver.type.elem?.name || fn.receiver.type.name) === (base.base || base.name));
					let promoted = null;
					if (base.kind === "struct" && !field && !method) {
						const found = global.GothikEngineParts.promote(base, node.name, program.functions);
						if (found) {
							let owner = base;
							for (const step of found.path) {
								const next = owner.fields.find((item) => item.name === step).type;
								owner = next.kind === "pointer" ? next.elem : next;
							}
							field = owner.fields?.find((item) => item.name === node.name);
							if (!field) {
								const sought = global.GothikEngineParts.methodOf(owner, node.name, program.functions);
								if (sought?.fn) {
									method = sought.fn;
									base = owner;
								} else promoted = sought?.signature ? {
									kind: "function",
									params: sought.signature.params,
									returns: sought.signature.returns
								} : {
									kind: "builtin",
									name: (owner.kind === "waitgroup" ? "WaitGroup" : owner.kind) + "." + node.name
								};
							}
						} else report(node, "undefined field or method: " + node.name);
					}
					if (promoted) {
						type = promoted;
						break;
					}
					if (method?.typeParams?.length && base.typeArgs) {
						const bindings = new Map(method.typeParams.map((param, i) => [param.name, base.typeArgs[i]]));
						method = {
							params: global.GothikEngineParts.substitute(method.params, bindings),
							returns: global.GothikEngineParts.substitute(method.returns, bindings)
						};
					}
					type = base.kind === "context" ? {
						kind: "builtin",
						name: "contextvalue." + node.name
					} : base.kind === "time" || base.name === "time.Duration" ? {
						kind: "builtin",
						name: "timevalue." + node.name
					} : field?.type || (method ? {
						kind: "function",
						params: method.params,
						returns: method.returns
					} : [
						"mutex",
						"rwmutex",
						"once",
						"cond",
						"waitgroup"
					].includes(base.kind) ? {
						kind: "builtin",
						name: (base.kind === "waitgroup" ? "WaitGroup" : base.kind) + "." + node.name
					} : unknown);
					break;
				}
				case "typeguard":
					report(node, "use of .(type) outside type switch");
					break;
				case "binary": {
					let left = expression(node.left, s), right = expression(node.right, s);
					if (["/", "%"].includes(node.op) && node.right.kind === "literal" && (node.right.value === 0 || node.right.value === 0n)) report(node, "invalid operation: division by zero");
					if (left.untyped && !right.untyped) {
						assignable(left, right, node);
						left = right;
					} else assignable(right, left, node);
					if (["&&", "||"].includes(node.op)) {
						if (left.kind !== "bool" && left.kind !== "unknown" || right.kind !== "bool" && right.kind !== "unknown") report(node, "invalid operation: operator " + node.op + " requires bool");
						type = {
							kind: "bool",
							untyped: true
						};
					} else if ([
						"==",
						"!=",
						"<",
						">",
						"<=",
						">="
					].includes(node.op)) type = {
						kind: "bool",
						untyped: true
					};
					else {
						if (left.kind === "bool") report(node, "invalid operation: operator " + node.op + " on bool");
						type = left;
					}
					break;
				}
				case "unary": {
					const value = expression(node.value, s);
					if (node.op === "&") type = {
						kind: "pointer",
						elem: value
					};
					else if (node.op === "*" || node.op === "<-") type = value.elem || unknown;
					else {
						type = value;
						if (node.op === "!" && !["bool", "unknown"].includes(value.kind)) report(node, "invalid operation: operator ! requires bool");
					}
					break;
				}
				case "assert":
					markType(node.target);
					if (expression(node.value, s).kind !== "interface") report(node, "invalid type assertion: operand is not an interface");
					type = node.target;
					break;
				case "index": {
					const value = expression(node.value, s);
					if (value.kind === "function" && value.typeParams?.length) {
						const typeArgs = (node.indices || [node.index]).map((item) => {
							if (item.kind === "name" && builtinNames.has(item.name)) return { kind: item.name };
							return expression(item, s).target || unknown;
						});
						type = {
							...value,
							typeArgs
						};
						break;
					}
					expression(node.index, s);
					type = value.kind === "string" ? { kind: "byte" } : value.elem || unknown;
					break;
				}
				case "slice": {
					const value = expression(node.value, s);
					for (const field of [
						"low",
						"high",
						"max"
					]) if (node[field]) expression(node[field], s);
					type = value.kind === "array" ? {
						kind: "slice",
						elem: value.elem
					} : value;
					break;
				}
				case "composite":
					markType(node.type);
					if (node.type.kind === "struct") {
						for (let i = 0; i < node.items.length; i++) {
							const item = node.items[i], field = Array.isArray(item) ? node.type.fields.find((field) => field.name === item[0].name) : node.type.fields[i];
							if (!field) report(node, "unknown struct field");
							else assignable(expression(Array.isArray(item) ? item[1] : item, s), field.type, node);
						}
						type = node.type;
						break;
					}
					for (const item of node.items) if (Array.isArray(item)) {
						expression(item[0], s);
						assignable(expression(item[1], s), node.type.elem, item[1]);
					} else assignable(expression(item, s), node.type.elem, item);
					type = node.type;
					break;
				case "call": {
					let fn = expression(node.callee, s);
					let args = node.args.map((arg) => expression(arg, s));
					if (args.length === 1 && args[0].kind === "tuple") args = args[0].items;
					if (fn.kind === "function") {
						if (fn.typeParams?.length) {
							const bindings = /* @__PURE__ */ new Map();
							fn.typeParams.forEach((param, i) => {
								if (fn.typeArgs?.[i]) bindings.set(param.name, fn.typeArgs[i]);
							});
							const infer = (parameter, actual) => {
								if (!parameter || !actual) return;
								if (parameter.kind === "parameter") {
									if (!bindings.has(parameter.name) && !["unknown", "builtin"].includes(actual.kind)) bindings.set(parameter.name, {
										...actual,
										untyped: false
									});
								} else if (parameter.kind === "function" && actual.kind === "function") {
									parameter.params?.forEach((param, i) => infer(param.type, actual.params?.[i]?.type));
									parameter.returns?.forEach((result, i) => infer(result, actual.returns?.[i]));
								} else {
									if (parameter.key && actual.key) infer(parameter.key, actual.key);
									if (parameter.elem && actual.elem) infer(parameter.elem, actual.elem);
								}
							};
							fn.params.map((param, i) => ({
								param,
								i
							})).sort((a, b) => Number(!!args[a.i]?.untyped) - Number(!!args[b.i]?.untyped)).forEach(({ param, i }) => {
								if (args[i]) infer(param.variadic && !node.spread ? param.type.elem : param.type, args[i]);
							});
							for (const param of fn.typeParams) {
								const actual = bindings.get(param.name);
								if (!actual) report(node, "cannot infer " + param.name);
								else if (param.terms.length && !param.terms.some((term) => term.comparable ? ![
									"slice",
									"map",
									"function"
								].includes(actual.kind) : term.underlying ? actual.kind === term.type.kind : equal(actual, term.type))) report(node, shape(actual) + " does not satisfy " + param.name);
							}
							for (const param of fn.typeParams) if (!bindings.has(param.name)) bindings.set(param.name, unknown);
							const replace = (type) => global.GothikEngineParts.substitute(type, bindings);
							fn = {
								...fn,
								params: fn.params.map((param) => ({
									...param,
									type: replace(param.type)
								})),
								returns: fn.returns.map((type) => replace(type))
							};
						}
						const variadic = fn.params.at(-1)?.variadic;
						if (node.spread && !variadic) report(node, "cannot use ... in call to non-variadic function");
						if ((variadic ? args.length < fn.params.length - 1 : args.length !== fn.params.length) && !node.spread) report(node, "wrong argument count: got " + args.length + ", want " + fn.params.length);
						args.forEach((arg, i) => {
							const param = fn.params[i] || fn.params.at(-1);
							if (param) assignable(arg, param.variadic ? node.spread ? param.type : param.type.elem : param.type, node.args[i]);
						});
						type = fn.returns.length === 1 ? fn.returns[0] : {
							kind: "tuple",
							items: fn.returns
						};
					} else if (fn.kind === "type") type = fn.target;
					else if (fn.kind === "builtin") {
						const name = fn.name;
						if (name.startsWith("fmt.")) args.forEach((arg, i) => {
							if (arg.untyped && [
								"int",
								"rune",
								"float64"
							].includes(arg.kind)) representable(constant(node.args[i], s), arg, node.args[i]);
						});
						if (["make", "new"].includes(name)) type = name === "new" ? {
							kind: "pointer",
							elem: args[0]?.target || unknown
						} : args[0]?.target || unknown;
						else if ([
							"len",
							"cap",
							"copy",
							"runtime.NumGoroutine"
						].includes(name)) type = { kind: "int" };
						else if (name === "append") type = args[0] || unknown;
						else if (conversions.has(name)) {
							type = { kind: name };
							representable(constant(node.args[0], s), type, node);
						} else type = packageResult(name, args);
					} else if (fn.kind !== "unknown") report(node, "cannot call non-function");
					break;
				}
			}
			node.checkedType = type;
			return type;
		}
		const markType = (type, seen = /* @__PURE__ */ new Set()) => {
			if (!type || seen.has(type)) return;
			seen.add(type);
			if ([
				"waitgroup",
				"mutex",
				"rwmutex",
				"once",
				"cond"
			].includes(type.kind)) {
				const record = root.names.get("sync");
				if (record) record.used = true;
				else report(null, "undefined: sync");
			}
			if (type.kind === "atomic") {
				const record = root.names.get("atomic");
				if (record) record.used = true;
				else report(null, "undefined: atomic");
			}
			for (const pkg of [type.pkg, type.name?.includes(".") && type.name.split(".")[0].replace(/^\*/, "")]) if (pkg) {
				const record = root.names.get(pkg);
				if (record?.import) record.used = true;
			}
			if (type.params) type.params.forEach((param) => markType(param.type, seen));
			if (type.returns) type.returns.forEach((result) => markType(result, seen));
			if (type.elem) markType(type.elem, seen);
			if (type.fields) type.fields.forEach((field) => markType(field.type, seen));
		};
		const constant = (node, s) => {
			if (!node) return null;
			if (node.kind === "literal" && [
				"int",
				"rune",
				"float64"
			].includes(node.type)) return node.fraction || {
				n: BigInt(node.value),
				d: 1n
			};
			if (node.kind === "name") return find(s, node.name)?.constantValue || null;
			if (node.kind === "unary" && [
				"+",
				"-",
				"^"
			].includes(node.op)) {
				const value = constant(node.value, s);
				return value ? {
					n: node.op === "-" ? -value.n : node.op === "^" ? ~value.n : value.n,
					d: value.d
				} : null;
			}
			if (node.kind === "call" && node.callee.kind === "name" && builtinNames.has(node.callee.name) && node.args.length === 1) return constant(node.args[0], s);
			if (node.kind === "binary") {
				const a = constant(node.left, s), b = constant(node.right, s);
				if (!a || !b) return null;
				const x = a.n, y = b.n;
				if (node.op === "+") return {
					n: x * b.d + y * a.d,
					d: a.d * b.d
				};
				if (node.op === "-") return {
					n: x * b.d - y * a.d,
					d: a.d * b.d
				};
				if (node.op === "*") return {
					n: x * y,
					d: a.d * b.d
				};
				if (node.op === "/" && y !== 0n) return node.checkedType?.kind === "float64" ? {
					n: x * b.d,
					d: a.d * y
				} : {
					n: x / y,
					d: 1n
				};
				if (node.op === "%" && y !== 0n) return {
					n: x % y,
					d: 1n
				};
				if (["<<", ">>"].includes(node.op) && y >= 0n && y <= 65536n) return {
					n: node.op === "<<" ? x << y : x >> y,
					d: 1n
				};
			}
			return null;
		};
		const representable = (value, type, node) => {
			if (!value) return;
			const kind = type.kind;
			if (["float32", "float64"].includes(kind)) {
				const number = global.GothikEngineParts.rationalFloat(value, kind === "float32" ? 32 : 64);
				if (!Number.isFinite(kind === "float32" ? Math.fround(number) : number)) report(node, "constant overflows " + kind);
				return;
			}
			const bits = {
				int: 64,
				uint: 64,
				uintptr: 64,
				byte: 8,
				rune: 32
			}[kind] || Number(/^(?:u?int)(8|16|32|64)$/.exec(kind)?.[1]);
			if (!bits) return;
			if (value.n % value.d !== 0n) {
				report(node, "constant truncated to integer");
				return;
			}
			const number = value.n / value.d, unsigned = kind.startsWith("uint") || kind === "byte", minimum = unsigned ? 0n : -(1n << BigInt(bits - 1)), maximum = unsigned ? (1n << BigInt(bits)) - 1n : (1n << BigInt(bits - 1)) - 1n;
			if (number < minimum || number > maximum) report(node, "constant overflows " + kind);
		};
		const values = (nodes, s) => {
			const out = nodes.map((n) => expression(n, s));
			return out.length === 1 && out[0].kind === "tuple" ? out[0].items : out;
		};
		function statement(node, s, returns = []) {
			if (!node) return;
			switch (node.kind) {
				case "block": {
					const nested = scope(s);
					for (const child of node.body) statement(child, nested, returns);
					break;
				}
				case "declaregroup":
					for (const item of node.items) statement(item, s, returns);
					break;
				case "declare": {
					markType(node.type);
					const types = values(node.values, s);
					node.names.forEach((name, i) => {
						if (node.type && types[i]) assignable(types[i], node.type, node);
						const type = node.type || {
							...types[i] || unknown,
							untyped: !!node.constant && !!types[i]?.untyped
						}, value = constant(node.values[i], s);
						if (node.type || !node.constant) representable(value, type, node);
						declare(s, name, type, node, {
							constant: node.constant,
							constantValue: node.constant ? value : null
						});
					});
					break;
				}
				case "assign": {
					if (node.op === ":=" && !node.left.some((left) => left.kind === "name" && left.name !== "_" && !s.names.has(left.name))) report(node, "no new variables on left side of :=");
					const types = values(node.right, s);
					node.left.forEach((left, i) => {
						if (left.kind === "name" && left.name === "_") return;
						if (node.op === ":=" && left.kind === "name" && !s.names.has(left.name)) {
							if (types[i]?.kind === "nil") report(left, "use of untyped nil in assignment");
							const type = {
								...types[i] || unknown,
								untyped: false
							};
							representable(constant(node.right[i], s), type, left);
							declare(s, left.name, type, left);
						} else {
							if (!["=", ":="].includes(node.op)) expression(left, s);
							const record = left.kind === "name" ? find(s, left.name) : null, target = left.kind === "name" ? record?.type || unknown : expression(left, s);
							if (left.kind === "name" && !record) report(left, "undefined: " + left.name);
							if (record?.constant) report(left, "cannot assign to constant " + left.name);
							if (types[i]) assignable(types[i], target, left);
						}
					});
					break;
				}
				case "if": {
					const nested = scope(s);
					statement(node.init, nested, returns);
					const type = expression(node.condition, nested);
					if (!["bool", "unknown"].includes(type.kind)) report(node.condition, "non-boolean condition in if statement");
					statement(node.yes, nested, returns);
					statement(node.no, nested, returns);
					break;
				}
				case "selectstmt":
					for (const item of node.cases) {
						const nested = scope(s);
						statement(item.operation, nested, returns);
						item.body.forEach((child) => statement(child, nested, returns));
					}
					break;
				case "labeled":
					statement(node.body, s, returns);
					break;
				case "typedecl":
					markType(node.type);
					declare(s, node.name, {
						kind: "type",
						target: node.type
					}, node, { global: true });
					break;
				case "typeswitch": {
					const nested = scope(s);
					statement(node.init, nested, returns);
					const subject = expression(node.value, nested);
					if (subject.kind !== "interface" && subject.kind !== "unknown") report(node, "cannot use a type switch on a non-interface value");
					for (const item of node.cases) {
						const branch = scope(nested);
						item.types.forEach((type) => type && markType(type));
						if (node.bind) declare(branch, node.bind, item.types.length === 1 && item.types[0] ? item.types[0] : subject, node, { parameter: true });
						item.body.forEach((child) => statement(child, branch, returns));
					}
					break;
				}
				case "switch": {
					const nested = scope(s);
					statement(node.init, nested, returns);
					if (node.value) expression(node.value, nested);
					for (const item of node.cases) {
						item.matches.forEach((match) => expression(match, nested));
						const branch = scope(nested);
						item.body.forEach((child) => statement(child, branch, returns));
					}
					break;
				}
				case "for": {
					const nested = scope(s);
					statement(node.init, nested, returns);
					if (node.condition && !["bool", "unknown"].includes(expression(node.condition, nested).kind)) report(node.condition, "non-boolean condition in for statement");
					statement(node.post, nested, returns);
					statement(node.body, nested, returns);
					break;
				}
				case "range": {
					const nested = scope(s), type = expression(node.value, s), yields = type.kind === "function" ? type.params?.[0]?.type?.params || [] : null, first = yields ? yields[0]?.type || unknown : type.kind === "map" ? type.key : type.kind === "channel" ? type.elem : ["unknown", "builtin"].includes(type.kind) ? unknown : { kind: "int" }, second = yields ? yields[1]?.type || unknown : type.kind === "string" ? { kind: "rune" } : type.elem || unknown;
					node.left.forEach((left, i) => {
						if (node.op === ":=" && left.kind === "name") declare(nested, left.name, i ? second : first, left);
						else expression(left, s);
					});
					statement(node.body, nested, returns);
					break;
				}
				case "return": {
					if (!node.values.length && s.namedResults) return;
					const actual = values(node.values, s);
					if (actual.length !== returns.length) report(node, "wrong number of return values");
					actual.forEach((type, i) => {
						if (returns[i]) assignable(type, returns[i], node);
					});
					break;
				}
				case "expression":
					expression(node.value, s);
					break;
				case "increment": {
					const type = expression(node.target, s);
					if (["string", "bool"].includes(type.kind)) report(node, "invalid operation: increment requires numeric operand");
					break;
				}
				case "send":
					expression(node.channel, s);
					expression(node.value, s);
					break;
				case "defer":
				case "go": expression(node.call, s);
			}
		}
		const breaks = (node, label, depth = 0) => {
			let found = false;
			const walk = (n, inner) => {
				if (found || !n || typeof n !== "object" || n.kind === "function") return;
				if (Array.isArray(n)) {
					n.forEach((x) => walk(x, inner));
					return;
				}
				if (n.kind === "break" && (n.label ? n.label === label : !inner)) found = true;
				const nested = [
					"for",
					"range",
					"switch",
					"typeswitch",
					"selectstmt"
				].includes(n.kind);
				for (const [key, value] of Object.entries(n)) if (key !== "type" && key !== "checkedType" && key !== "types" && value && typeof value === "object") walk(value, inner || nested && n !== node);
			};
			walk(node, false);
			return found;
		};
		function terminates(node) {
			if (!node) return false;
			switch (node.kind) {
				case "return":
				case "goto": return true;
				case "block": return terminates(node.body.at(-1));
				case "if": return terminates(node.yes) && terminates(node.no);
				case "labeled": return terminates(node.body);
				case "expression": return node.value.kind === "call" && node.value.callee.kind === "name" && node.value.callee.name === "panic";
				case "for": return !node.condition && !breaks(node, node.label);
				case "switch":
				case "typeswitch":
				case "selectstmt": return (node.kind === "selectstmt" || node.cases.some((item) => item.default)) && node.cases.every((item) => terminates(item.body.at(-1)) || item.body.at(-1)?.kind === "fallthrough") && !breaks(node, node.label);
			}
			return false;
		}
		function checkFunction(fn, parent) {
			const local = scope(parent);
			local.namedResults = fn.resultNames?.length > 0 && fn.resultNames.every(Boolean);
			if (fn.receiver) {
				markType(fn.receiver.type);
				declare(local, fn.receiver.name, fn.receiver.type, fn, { parameter: true });
			}
			fn.returns.forEach((result) => markType(result));
			fn.resultNames?.forEach((name, i) => {
				if (name) declare(local, name, fn.returns[i], fn, { parameter: true });
			});
			for (const param of fn.params) {
				markType(param.type);
				declare(local, param.name, param.type, fn, { parameter: true });
			}
			for (const child of fn.body.body) statement(child, local, fn.returns);
			if (fn.returns.length && !terminates(fn.body)) report(fn, "missing return");
		}
		for (const node of globals) {
			const types = values(node.values, root);
			node.names.forEach((name, i) => {
				const record = root.names.get(name);
				if (record && !node.type) record.type = types[i] || unknown;
				else if (node.type && types[i]) assignable(types[i], node.type, node);
			});
		}
		const main = program.functions.find((fn) => fn.name === "main" && !fn.receiver);
		if (!main) report(null, "function main is undeclared in the main package");
		else if (main.params.length || main.returns.length) report(main, "func main must have no arguments and no return values");
		for (const fn of program.functions) checkFunction(fn, root);
		for (const s of scopes) for (const record of s.names.values()) if (!record.used && !record.global && !record.parameter && !record.constant) {
			if (record.import) report(record.node, "\"" + record.import + "\" imported and not used");
			else report(record.node, "declared and not used: " + record.name);
		}
		return {
			ast: program,
			diagnostics
		};
	}
	global.GothikChecker = Object.freeze({ check });
})(globalThis);
(function(global) {
	const LIMITS = Object.freeze({
		source: 2e4,
		tokens: 6e3,
		depth: 80,
		operations: 2e4,
		steps: 1e3,
		cells: 2048,
		elements: 256,
		goroutines: 32,
		output: 16384,
		snapshotValues: 1e5,
		calls: 64,
		objects: 512,
		allocations: 4096,
		stringBytes: 8192,
		constantBits: 65536,
		constantExponent: 4096,
		displayDepth: 6,
		arguments: 100,
		formatPrecision: 1e3,
		wallClockMillis: 3e3,
		sliceMillis: 8,
		diagnostics: 10
	});
	const BASIC = /* @__PURE__ */ new Set([
		"int",
		"int8",
		"int16",
		"int32",
		"int64",
		"uint",
		"uint8",
		"uint16",
		"uint32",
		"uint64",
		"byte",
		"rune",
		"float32",
		"float64",
		"uintptr",
		"bool",
		"string"
	]);
	const numeric = (value) => typeof value === "number" || typeof value === "bigint";
	const compact = (value) => typeof value === "bigint" && value <= BigInt(Number.MAX_SAFE_INTEGER) && value >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(value) : value;
	const integerBits = (kind) => ({
		byte: 8,
		rune: 32,
		int: 64,
		uint: 64,
		uintptr: 64
	})[kind] || Number(/^(?:u?int)(8|16|32|64)$/.exec(kind)?.[1]);
	const fail = (message, node = {
		line: 0,
		col: 0
	}, code = "RUNTIME") => {
		throw Object.assign(new Error(message), {
			line: node.line || 0,
			col: node.col || 0,
			code
		});
	};
	function fraction(n, d = 1n) {
		if (d === 0n) fail("invalid operation: division by zero", {}, "TYPE");
		if (d < 0n) {
			n = -n;
			d = -d;
		}
		let a = n < 0n ? -n : n, b = d;
		while (b) {
			const next = a % b;
			a = b;
			b = next;
		}
		const gcd = a || 1n;
		return {
			n: n / gcd,
			d: d / gcd
		};
	}
	function decimalFraction(text) {
		const [mantissa, exponent = "0"] = text.toLowerCase().split("e"), parts = mantissa.split("."), power = Number(exponent) - (parts[1]?.length || 0);
		if (Math.abs(power) > LIMITS.constantExponent) fail("Constant exponent exceeds the simulation budget.", {}, "LIMIT");
		const n = BigInt((parts[0] || "0") + (parts[1] || ""));
		return power >= 0 ? fraction(n * 10n ** BigInt(power)) : fraction(n, 10n ** BigInt(-power));
	}
	const rational = (v) => v.fraction || fraction(BigInt(v.value));
	function encodeBytes(text) {
		let out = "";
		for (const char of text) {
			let cp = char.codePointAt(0);
			if (cp >= 55296 && cp <= 57343) cp = 65533;
			const bytes = cp < 128 ? [cp] : cp < 2048 ? [192 | cp >> 6, 128 | cp & 63] : cp < 65536 ? [
				224 | cp >> 12,
				128 | cp >> 6 & 63,
				128 | cp & 63
			] : [
				240 | cp >> 18,
				128 | cp >> 12 & 63,
				128 | cp >> 6 & 63,
				128 | cp & 63
			];
			out += String.fromCharCode(...bytes);
		}
		return out;
	}
	function decodeBytes(bytes) {
		const runes = [];
		let text = "";
		for (let i = 0; i < bytes.length;) {
			const offset = i, first = bytes.charCodeAt(i), size = first < 128 ? 1 : first >= 194 && first <= 223 ? 2 : first >= 224 && first <= 239 ? 3 : first >= 240 && first <= 244 ? 4 : 0;
			let cp = size ? first & [
				0,
				127,
				31,
				15,
				7
			][size] : 65533, valid = size > 0 && i + size <= bytes.length;
			for (let n = 1; valid && n < size; n++) {
				const b = bytes.charCodeAt(i + n);
				if (b < 128 || b > 191) valid = false;
				else cp = cp << 6 | b & 63;
			}
			if (valid && (size === 2 && cp < 128 || size === 3 && cp < 2048 || size === 4 && cp < 65536 || cp > 1114111 || cp >= 55296 && cp <= 57343)) valid = false;
			if (!valid) {
				cp = 65533;
				i++;
			} else i += size;
			text += String.fromCodePoint(cp);
			runes.push({
				offset,
				cp,
				size: i - offset
			});
		}
		return {
			text,
			runes
		};
	}
	function substitute(value, bindings, memo = /* @__PURE__ */ new Map()) {
		if (!value || typeof value !== "object") return value;
		if (value.kind === "parameter") return bindings.get(value.name) || value;
		if (memo.has(value)) return memo.get(value);
		const result = Array.isArray(value) ? [] : {};
		memo.set(value, result);
		for (const [key, item] of Object.entries(value)) result[key] = substitute(item, bindings, memo);
		return result;
	}
	function rationalFloat(value, bits = 64) {
		let n = value.n, d = value.d;
		if (d < 0n) {
			n = -n;
			d = -d;
		}
		const negative = n < 0n;
		if (negative) n = -n;
		if (n === 0n) return negative ? -0 : 0;
		const precision = bits === 32 ? 24 : 53, minimum = bits === 32 ? -126 : -1022, maximum = bits === 32 ? 127 : 1023;
		let exponent = n.toString(2).length - d.toString(2).length;
		if (exponent >= 0 ? n < d << BigInt(exponent) : n << BigInt(-exponent) < d) exponent--;
		exponent = Math.max(exponent, minimum);
		const power = precision - 1 - exponent, scaled = power >= 0 ? n << BigInt(power) : n, denominator = power >= 0 ? d : d << BigInt(-power);
		let q = scaled / denominator;
		const remainder = scaled % denominator;
		if (remainder * 2n > denominator || remainder * 2n === denominator && q % 2n) q++;
		if (q >= 1n << BigInt(precision)) {
			q >>= 1n;
			exponent++;
		}
		const number = exponent > maximum ? Infinity : Number(q) * 2 ** (exponent - (precision - 1));
		return negative ? -number : number;
	}
	function floatFraction(number) {
		const view = /* @__PURE__ */ new DataView(/* @__PURE__ */ new ArrayBuffer(8));
		view.setFloat64(0, Math.abs(number));
		const bits = view.getBigUint64(0), exponent = Number(bits >> 52n & 2047n), mantissa = (bits & (1n << 52n) - 1n) + (exponent ? 1n << 52n : 0n), power = (exponent || 1) - 1023 - 52;
		return power >= 0 ? {
			n: mantissa << BigInt(power),
			d: 1n
		} : {
			n: mantissa,
			d: 1n << BigInt(-power)
		};
	}
	function roundedDecimal(number, power) {
		const ratio = floatFraction(number);
		let n = ratio.n, d = ratio.d;
		if (power >= 0) n *= 10n ** BigInt(power);
		else d *= 10n ** BigInt(-power);
		let q = n / d;
		const remainder = n % d;
		if (remainder * 2n > d || remainder * 2n === d && q % 2n) q++;
		return q;
	}
	function fixedFloat(number, precision) {
		if (!Number.isFinite(number)) return Number.isNaN(number) ? "NaN" : number < 0 ? "-Inf" : "+Inf";
		const negative = number < 0 || Object.is(number, -0), digits = roundedDecimal(number, precision).toString().padStart(precision + 1, "0");
		return (negative ? "-" : "") + (precision ? digits.slice(0, -precision) + "." + digits.slice(-precision) : digits);
	}
	function scientificFloat(number, precision, upper = false) {
		if (!Number.isFinite(number)) return fixedFloat(number, precision);
		let exponent = number === 0 ? 0 : Number(Math.abs(number).toExponential().split("e")[1]), q = roundedDecimal(number, precision - exponent);
		if (q >= 10n ** BigInt(precision + 1)) {
			q /= 10n;
			exponent++;
		}
		const digits = q.toString().padStart(precision + 1, "0");
		return (number < 0 || Object.is(number, -0) ? "-" : "") + digits[0] + (precision ? "." + digits.slice(1) : "") + (upper ? "E" : "e") + (exponent < 0 ? "-" : "+") + Math.abs(exponent).toString().padStart(2, "0");
	}
	function generalFloat(number, precision = null, alternate = false, upper = false) {
		if (!Number.isFinite(number)) return fixedFloat(number, 0);
		const exponent = number === 0 ? 0 : Number(Math.abs(number).toExponential().split("e")[1]);
		let text;
		if (precision === null) {
			text = String(number);
			if (exponent >= 6 || exponent < -4) {
				const digits = text.replace(/^-|\./g, "").split("e")[0].replace(/^0+|0+$/g, "").length || 1;
				text = scientificFloat(number, Math.max(0, digits - 1), upper);
			} else if (/[eE]/.test(text)) text = fixedFloat(number, Math.max(0, -exponent));
		} else {
			precision = Math.max(1, precision);
			text = exponent < -4 || exponent >= precision ? scientificFloat(number, precision - 1, upper) : fixedFloat(number, Math.max(0, precision - 1 - exponent));
		}
		if (Object.is(number, -0) && !text.startsWith("-")) text = "-" + text;
		if (!alternate && text.includes(".")) text = text.replace(/(\.\d*?[1-9])0+(?=[eE]|$)|\.0+(?=[eE]|$)/, (_, digits) => digits || "");
		if (alternate && !text.includes(".")) text = text.replace(/([eE]|$)/, ".$1");
		return upper ? text.replace("e", "E") : text;
	}
	global.GothikEngineParts = {
		LIMITS,
		BASIC,
		numeric,
		compact,
		integerBits,
		fail,
		fraction,
		decimalFraction,
		rational,
		encodeBytes,
		decodeBytes,
		substitute,
		floatFraction,
		roundedDecimal,
		fixedFloat,
		scientificFloat,
		generalFloat,
		rationalFloat
	};
})(globalThis);
(function(global) {
	const typeName = (t) => t.name || typeShape(t);
	const typeShape = (t) => t.kind === "interface" ? "interface{" + t.methods.map((method) => method.name + typeName({
		kind: "function",
		params: method.params,
		returns: method.returns
	})).sort().join(";") + "}" : t.kind === "function" && t.params ? "func(" + t.params.map((p) => typeName(p.type)).join(",") + ")(" + t.returns.map(typeName).join(",") + ")" : t.kind === "struct" ? "struct{" + t.fields.map((f) => f.name + " " + typeName(f.type)).join(";") + "}" : t.kind === "pointer" ? "*" + typeName(t.elem) : t.kind === "slice" ? "[]" + typeName(t.elem) : t.kind === "array" ? "[" + t.size + "]" + typeName(t.elem) : t.kind === "channel" ? (t.direction === "receive" ? "<-chan " : t.direction === "send" ? "chan<- " : "chan ") + typeName(t.elem) : t.kind === "map" ? "map[" + typeName(t.key) + "]" + typeName(t.elem) : t.kind;
	const sameType = (a, b) => typeName(a).replace(/\brune\b/g, "int32").replace(/\bbyte\b/g, "uint8") === typeName(b).replace(/\brune\b/g, "int32").replace(/\bbyte\b/g, "uint8");
	const val = (kind, value, extra = {}) => ({
		type: { kind },
		value,
		...extra
	});
	class Environment {
		constructor(parent = null) {
			this.parent = parent;
			this.vars = /* @__PURE__ */ new Map();
		}
		find(name) {
			for (let e = this; e; e = e.parent) if (e.vars.has(name)) return e.vars.get(name);
			return null;
		}
	}
	const BUILTIN_METHODS = {
		mutex: [
			"Lock",
			"Unlock",
			"TryLock"
		],
		rwmutex: [
			"Lock",
			"Unlock",
			"RLock",
			"RUnlock",
			"TryLock",
			"TryRLock"
		],
		waitgroup: [
			"Add",
			"Done",
			"Wait"
		],
		once: ["Do"],
		builder: [
			"WriteString",
			"WriteByte",
			"WriteRune",
			"String",
			"Len",
			"Reset",
			"Grow"
		]
	};
	const typeKey = (t) => t?.base || t?.name, receiverBase = (fn) => fn.receiver.type.kind === "pointer" ? fn.receiver.type.elem : fn.receiver.type;
	const ownMethod = (t, name, functions) => {
		const key = typeKey(t);
		return key ? functions.find((fn) => fn.receiver && fn.name === name && typeKey(receiverBase(fn)) === key) : void 0;
	};
	function promote(type, name, functions) {
		const strip = (t) => t?.kind === "pointer" ? t.elem : t;
		let level = [{
			type: strip(type),
			path: []
		}];
		for (let depth = 0; depth < 6 && level.length; depth++) {
			const next = [];
			for (const { type: t, path } of level) for (const field of t?.kind === "struct" ? t.fields : []) {
				if (!field.embedded) continue;
				const inner = strip(field.type), route = [...path, field.name];
				if (inner?.kind === "struct" && inner.fields.some((f) => f.name === name) || ownMethod(inner, name, functions) || inner?.kind === "interface" && inner.methods.some((m) => m.name === name) || BUILTIN_METHODS[inner?.kind]?.includes(name)) return { path: route };
				next.push({
					type: inner,
					path: route
				});
			}
			level = next;
		}
		return null;
	}
	function methodOf(type, name, functions) {
		let pointer = type?.kind === "pointer", t = pointer ? type.elem : type;
		if (!t) return null;
		if (t.kind === "interface") {
			const signature = pointer ? null : t.methods.find((m) => m.name === name);
			return signature ? {
				signature,
				path: [],
				owner: t
			} : null;
		}
		const own = ownMethod(t, name, functions);
		if (own) return {
			fn: own,
			path: [],
			owner: t,
			needsPointer: !pointer && own.receiver.type.kind === "pointer"
		};
		if (t.kind === "struct" && t.fields.some((f) => f.name === name)) return null;
		const found = promote(t, name, functions);
		if (!found) return null;
		for (const step of found.path) {
			const field = t.fields.find((f) => f.name === step);
			if (field.type.kind === "pointer") pointer = true;
			t = field.type.kind === "pointer" ? field.type.elem : field.type;
		}
		if (t.kind === "struct" && t.fields.some((f) => f.name === name)) return null;
		const fn = ownMethod(t, name, functions);
		if (fn) return {
			fn,
			path: found.path,
			owner: t,
			needsPointer: !pointer && fn.receiver.type.kind === "pointer"
		};
		if (t.kind === "interface") return {
			signature: t.methods.find((m) => m.name === name),
			path: found.path,
			owner: t
		};
		return {
			builtin: t.kind,
			path: found.path,
			owner: t
		};
	}
	function methodSignature(found) {
		const fn = found.fn || found.signature;
		if (!found.fn?.typeParams?.length || !found.owner?.typeArgs) return fn;
		const bindings = new Map(found.fn.typeParams.map((param, i) => [param.name, found.owner.typeArgs[i]]));
		return {
			params: global.GothikEngineParts.substitute(fn.params, bindings),
			returns: global.GothikEngineParts.substitute(fn.returns, bindings)
		};
	}
	Object.assign(global.GothikEngineParts, {
		typeName,
		typeShape,
		sameType,
		val,
		Environment,
		promote,
		methodOf,
		methodSignature,
		BUILTIN_METHODS
	});
})(globalThis);
(function(global) {
	const { LIMITS, fail, encodeBytes } = global.GothikEngineParts;
	function tokenize(source) {
		const out = [];
		let i = 0, line = 0, col = 0, last = null;
		const token = (kind, value, l = line, c = col) => {
			last = {
				kind,
				value,
				line: l,
				col: c
			};
			out.push(last);
			if (out.length > LIMITS.tokens) fail("Token limit exceeded.", last, "LIMIT");
		};
		const step = () => {
			const c = source[i++];
			if (c === "\n") {
				line++;
				col = 0;
			} else col++;
			return c;
		};
		const newline = () => {
			if (last && (last.kind === "id" && ![
				"package",
				"import",
				"var",
				"const",
				"func",
				"go",
				"if",
				"else",
				"for",
				"range",
				"chan",
				"map",
				"defer"
			].includes(last.value) || [
				"num",
				"str",
				"rune"
			].includes(last.kind) || [
				")",
				"]",
				"}",
				"++",
				"--",
				"break",
				"continue",
				"return"
			].includes(last.value))) token(";", ";");
		};
		while (i < source.length) {
			const c = source[i], l = line, k = col;
			if (c === "\n") {
				newline();
				step();
				continue;
			}
			if (/\s/.test(c)) {
				step();
				continue;
			}
			if (source.startsWith("//", i)) {
				while (i < source.length && source[i] !== "\n") step();
				continue;
			}
			if (source.startsWith("/*", i)) {
				step();
				step();
				let hasNewline = false;
				while (i < source.length && !source.startsWith("*/", i)) if (step() === "\n") hasNewline = true;
				if (i === source.length) fail("Unclosed comment.", {
					line: l,
					col: k
				}, "SYNTAX");
				step();
				step();
				if (hasNewline) newline();
				continue;
			}
			if (/[\p{L}_]/u.test(c)) {
				let text = step();
				while (i < source.length && /[\p{L}\p{N}_]/u.test(source[i])) text += step();
				token("id", text, l, k);
				continue;
			}
			if (/[0-9]/.test(c) || c === "." && /[0-9]/.test(source[i + 1])) {
				const raw = /^(?:0[xX][0-9a-fA-F_]+|0[bB][01_]+|0[oO][0-7_]+|(?:[0-9][0-9_]*(?:\.[0-9_]*)?|\.[0-9_]+)(?:[eE][+-]?[0-9_]+)?)/.exec(source.slice(i))[0];
				if (raw.startsWith("_") || raw.endsWith("_") || raw.includes("__")) fail("Invalid numeric separator.", {
					line: l,
					col: k
				}, "SYNTAX");
				let text = raw.replaceAll("_", "");
				for (let n = 0; n < raw.length; n++) step();
				if (/[a-zA-Z_]/.test(source[i] || "")) fail("Invalid numeric literal.", {
					line: l,
					col: k
				}, "SYNTAX");
				if (/^0[0-9]+$/.test(text)) {
					if (/[89]/.test(text)) fail("Invalid octal digit.", {
						line: l,
						col: k
					}, "SYNTAX");
					text = "0o" + text.slice(1);
				}
				token("num", text, l, k);
				continue;
			}
			if (c === "\"" || c === "'" || c === "`") {
				const quote = step();
				let value = "", closed = false;
				while (i < source.length) {
					let ch = step(), rawByte = false;
					if (ch === quote) {
						closed = true;
						break;
					}
					if (ch === "\n" && quote !== "`") fail("Newline in quoted string.", {
						line: l,
						col: k
					}, "SYNTAX");
					if (ch === "\\" && quote !== "`") {
						ch = step();
						const escapes = {
							n: "\n",
							r: "\r",
							t: "	",
							a: "\x07",
							b: "\b",
							f: "\f",
							v: "\v",
							"\\": "\\",
							"\"": "\"",
							"'": "'"
						};
						if (Object.hasOwn(escapes, ch)) ch = escapes[ch];
						else if (/[0-7]/.test(ch)) {
							let octal = ch;
							for (let n = 0; n < 2; n++) octal += step();
							if (!/^[0-7]{3}$/.test(octal) || parseInt(octal, 8) > 255) fail("Invalid octal escape.", {
								line: l,
								col: k
							}, "SYNTAX");
							ch = String.fromCharCode(parseInt(octal, 8));
							rawByte = quote === "\"";
						} else if ([
							"x",
							"u",
							"U"
						].includes(ch)) {
							const size = ch === "x" ? 2 : ch === "u" ? 4 : 8;
							let hex = "";
							for (let n = 0; n < size; n++) hex += step();
							if (!/^[0-9a-f]+$/i.test(hex) || hex.length !== size) fail("Invalid escape sequence.", {
								line: l,
								col: k
							}, "SYNTAX");
							const cp = parseInt(hex, 16);
							if (cp > 1114111 || cp >= 55296 && cp <= 57343) fail("Invalid Unicode code point.", {
								line: l,
								col: k
							}, "SYNTAX");
							rawByte = ch === "x" && quote === "\"";
							ch = String.fromCodePoint(cp);
						} else fail("Unsupported string escape.", {
							line: l,
							col: k
						}, "UNSUPPORTED");
					}
					if (ch.length === 1 && ch.charCodeAt(0) >= 55296 && ch.charCodeAt(0) <= 56319 && source.charCodeAt(i) >= 56320 && source.charCodeAt(i) <= 57343) ch += step();
					value += quote === "'" || rawByte ? ch : encodeBytes(ch);
				}
				if (!closed) fail("Unclosed string.", {
					line: l,
					col: k
				}, "SYNTAX");
				if (quote === "'" && [...value].length !== 1) fail("A rune literal needs one code point.", {
					line: l,
					col: k
				}, "SYNTAX");
				token(quote === "'" ? "rune" : "str", value, l, k);
				continue;
			}
			const op = [
				"...",
				"<<=",
				">>=",
				"&^=",
				"&=",
				"|=",
				"^=",
				":=",
				"==",
				"!=",
				"<=",
				">=",
				"&&",
				"||",
				"++",
				"--",
				"+=",
				"-=",
				"*=",
				"/=",
				"%=",
				"<-",
				"<<",
				">>",
				"&^"
			].find((s) => source.startsWith(s, i)) || c;
			if (!"{}()[];,:.+-*/%<>=!&|^~".includes(c)) fail("Unsupported character " + JSON.stringify(c) + ".", {
				line: l,
				col: k
			}, "SYNTAX");
			for (let n = 0; n < op.length; n++) step();
			token(op, op, l, k);
		}
		newline();
		token("eof", "eof");
		return out;
	}
	Object.assign(global.GothikEngineParts, { tokenize });
})(globalThis);
(function(global) {
	const { LIMITS, BASIC, fail, compact, decimalFraction, substitute, typeName } = global.GothikEngineParts;
	const holds = (type, target, seen = /* @__PURE__ */ new Set()) => type === target || !seen.has(type) && (seen.add(type), type.kind === "struct" ? type.fields.some((field) => holds(field.type, target, seen)) : type.kind === "array" && holds(type.elem, target, seen));
	class Parser {
		constructor(tokens) {
			this.tokens = tokens;
			this.i = 0;
			this.depth = 0;
			this.types = /* @__PURE__ */ new Map();
		}
		peek(n = 0) {
			return this.tokens[this.i + n] || this.tokens.at(-1);
		}
		pv(n = 0) {
			const t = this.peek(n);
			return t.kind === "str" || t.kind === "rune" || t.kind === "num" ? "\0" + t.kind : t.value;
		}
		is(v) {
			return this.pv() === v;
		}
		take() {
			return this.tokens[this.i++];
		}
		eat(v) {
			if (this.is(v)) return this.take();
			return null;
		}
		need(v) {
			if (!this.is(v)) fail("Expected " + v + ", found " + this.peek().value + ".", this.peek(), "SYNTAX");
			return this.take();
		}
		name() {
			const t = this.take();
			if (t.kind !== "id" || [
				"func",
				"if",
				"for",
				"return",
				"go",
				"var",
				"const",
				"else",
				"range",
				"defer",
				"switch",
				"select",
				"type",
				"map",
				"chan"
			].includes(t.value)) fail("Expected a name.", t, "SYNTAX");
			return t.value;
		}
		skip() {
			while (this.eat(";"));
		}
		node(kind, t, extra = {}) {
			return {
				kind,
				line: t.line,
				col: t.col,
				...extra
			};
		}
		type() {
			if (++this.depth > LIMITS.depth) fail("Type nesting limit exceeded.", this.peek(), "LIMIT");
			let t;
			const n = this.take();
			if (n.value === "*") t = {
				kind: "pointer",
				elem: this.type()
			};
			else if (n.value === "[") {
				if (this.eat("]")) t = {
					kind: "slice",
					elem: this.type()
				};
				else {
					const size = this.take();
					if (size.value === "...") {
						this.need("]");
						t = {
							kind: "array",
							size: "...",
							elem: this.type()
						};
					} else {
						if (size.kind !== "num" || size.value.includes(".")) fail("Array length must be a decimal integer literal in this simulator.", size, "UNSUPPORTED");
						this.need("]");
						t = {
							kind: "array",
							size: Number(size.value),
							elem: this.type()
						};
					}
				}
			} else if (n.value === "<-") {
				this.need("chan");
				t = {
					kind: "channel",
					direction: "receive",
					elem: this.type()
				};
			} else if (n.value === "chan") t = {
				kind: "channel",
				direction: this.eat("<-") ? "send" : null,
				elem: this.type()
			};
			else if (n.value === "map") {
				this.need("[");
				const key = this.type();
				this.need("]");
				t = {
					kind: "map",
					key,
					elem: this.type()
				};
			} else if (n.value === "any") t = {
				kind: "interface",
				methods: []
			};
			else if (n.value === "error") t = {
				kind: "interface",
				name: "error",
				methods: [{
					name: "Error",
					params: [],
					returns: [{ kind: "string" }]
				}]
			};
			else if (n.value === "interface") {
				const methods = [], terms = [];
				this.need("{");
				this.skip();
				while (!this.is("}")) {
					if (this.is("~") || !(this.peek().kind === "id" && this.pv(1) === "(") && !(this.peek().kind === "id" && this.types.get(this.pv())?.kind === "interface" && [";", "}"].includes(this.pv(1)))) do {
						const underlying = !!this.eat("~");
						terms.push({
							type: this.type(),
							underlying
						});
					} while (this.eat("|"));
					else {
						const name = this.name();
						if (this.is("(")) {
							const signature = this.signature();
							methods.push({
								name,
								...signature
							});
						} else {
							const embedded = this.types.get(name);
							methods.push(...embedded.methods);
							if (embedded.terms) terms.push(...embedded.terms);
						}
					}
					if (!this.is("}")) this.need(";");
					this.skip();
				}
				this.need("}");
				t = {
					kind: "interface",
					methods,
					...terms.length ? { terms } : {}
				};
			} else if (n.value === "func") {
				this.need("(");
				const params = [];
				while (!this.is(")")) {
					if (this.peek().kind === "id" && !BASIC.has(this.pv()) && this.peek(1).kind === "id") this.take();
					params.push({ type: this.type() });
					if (!this.eat(",")) break;
				}
				this.need(")");
				const returns = [];
				if (this.eat("(")) {
					if (!this.is(")")) do
						returns.push(this.type());
					while (this.eat(","));
					this.need(")");
				} else if (![
					";",
					")",
					",",
					"}",
					"=",
					"{",
					"]",
					":"
				].includes(this.pv())) returns.push(this.type());
				t = {
					kind: "function",
					params,
					returns
				};
			} else if (n.value === "struct") {
				const fields = [];
				this.need("{");
				this.skip();
				while (!this.is("}")) {
					const star = this.is("*"), at = star ? 1 : 0, qualified = this.pv(at + 1) === ".";
					if (this.peek(at).kind === "id" && (qualified ? [";", "}"].includes(this.pv(at + 3)) : [";", "}"].includes(this.pv(at + 1))) && (star || qualified || this.types.has(this.pv(at)) || ["error", "any"].includes(this.pv(at)))) {
						const name = this.peek(qualified ? at + 2 : at).value;
						fields.push({
							name,
							type: this.type(),
							embedded: true
						});
					} else {
						const names = [this.name()];
						while (this.eat(",")) names.push(this.name());
						const type = this.type();
						for (const field of names) fields.push({
							name: field,
							type
						});
					}
					if (!this.is("}")) this.need(";");
					this.skip();
				}
				this.need("}");
				t = {
					kind: "struct",
					fields
				};
			} else if (BASIC.has(n.value)) t = { kind: n.value };
			else if (this.types.has(n.value)) t = this.types.get(n.value);
			else if (n.value === "runtime") {
				this.need(".");
				this.need("MemStats");
				t = {
					kind: "struct",
					name: "runtime.MemStats",
					fields: [
						"Alloc",
						"TotalAlloc",
						"Mallocs",
						"Frees",
						"HeapAlloc",
						"HeapObjects",
						"NextGC",
						"NumGC"
					].map((name) => ({
						name,
						type: { kind: name === "NumGC" ? "uint32" : "uint64" }
					}))
				};
			} else if (n.value === "time") {
				this.need(".");
				const name = this.name();
				t = name === "Duration" ? {
					kind: "int64",
					name: "time.Duration"
				} : name === "Time" ? {
					kind: "time",
					name: "time.Time"
				} : null;
				if (!t) fail("not supported in gothik yet: time." + name, n, "UNSUPPORTED");
			} else if (n.value === "context") {
				this.need(".");
				this.need("Context");
				t = {
					kind: "context",
					name: "context.Context"
				};
			} else if (n.value === "atomic") {
				this.need(".");
				const name = this.name(), kind = {
					Int32: "int32",
					Int64: "int64",
					Uint32: "uint32",
					Uint64: "uint64",
					Uintptr: "uintptr",
					Bool: "bool"
				}[name];
				if (!kind) fail("not supported in gothik yet: atomic." + name, n, "UNSUPPORTED");
				t = {
					kind: "atomic",
					name: "atomic." + name,
					elem: { kind }
				};
			} else if (n.value === "sync") {
				this.need(".");
				const name = this.name(), kind = {
					WaitGroup: "waitgroup",
					Mutex: "mutex",
					RWMutex: "rwmutex",
					Once: "once",
					Cond: "cond"
				}[name];
				if (!kind) fail("not supported in gothik yet: sync." + name, n, "UNSUPPORTED");
				t = { kind };
			} else if (n.value === "iter") {
				this.need(".");
				const name = this.name(), args = [];
				if (!["Seq", "Seq2"].includes(name)) fail("not supported in gothik yet: iter." + name, n, "UNSUPPORTED");
				this.need("[");
				do
					args.push(this.type());
				while (this.eat(","));
				this.need("]");
				if (args.length !== (name === "Seq" ? 1 : 2)) fail("iter." + name + " needs " + (name === "Seq" ? 1 : 2) + " type argument(s).", n, "TYPE");
				t = {
					kind: "function",
					params: [{ type: {
						kind: "function",
						params: args.map((type) => ({ type })),
						returns: [{ kind: "bool" }]
					} }],
					returns: [],
					pkg: "iter"
				};
			} else if (n.value === "strings") {
				this.need(".");
				this.need("Builder");
				t = {
					kind: "builder",
					name: "strings.Builder"
				};
			} else if (n.value === "fmt" && this.peek()?.value === ".") {
				this.need(".");
				this.need("Stringer");
				t = {
					kind: "interface",
					name: "fmt.Stringer",
					methods: [{
						name: "String",
						params: [],
						returns: [{ kind: "string" }]
					}]
				};
			} else fail("Unsupported type " + n.value + ".", n, "UNSUPPORTED");
			if (t.typeParams?.length && this.eat("[")) {
				const bindings = /* @__PURE__ */ new Map();
				t.typeParams.forEach((param, index) => {
					if (index) this.need(",");
					bindings.set(param.name, this.type());
				});
				this.need("]");
				const original = t;
				t = substitute(t, bindings);
				t.name = original.name + "[" + original.typeParams.map((param) => typeName(bindings.get(param.name))).join(",") + "]";
				t.typeParams = [];
				t.base = original.name;
				t.typeArgs = original.typeParams.map((param) => bindings.get(param.name));
			}
			this.depth--;
			return t;
		}
		typeParameters() {
			const params = [];
			if (!this.eat("[")) return params;
			do {
				const names = [this.name()];
				while (this.is(",") && this.pv(2) !== "]" && this.pv(2) !== "," && this.peek(1).kind === "id" && !BASIC.has(this.pv(1)) && !["any", "comparable"].includes(this.pv(1))) {
					this.take();
					names.push(this.name());
				}
				const terms = [];
				if (this.eat("any")) {} else if (this.eat("comparable")) terms.push({ comparable: true });
				else {
					const wrapped = !!this.eat("interface");
					if (wrapped) this.need("{");
					do {
						const underlying = !!this.eat("~");
						terms.push({
							type: this.type(),
							underlying
						});
					} while (this.eat("|"));
					if (wrapped) {
						this.skip();
						this.need("}");
					}
					if (terms.length === 1 && !terms[0].underlying && terms[0].type.kind === "interface") {
						const named = terms.pop().type;
						terms.push(...named.terms || []);
					}
				}
				for (const name of names) {
					const param = {
						name,
						terms
					};
					params.push(param);
					this.types.set(name, {
						kind: "parameter",
						name
					});
				}
			} while (this.eat(","));
			this.need("]");
			return params;
		}
		signature() {
			this.need("(");
			const params = [];
			while (!this.is(")")) {
				if (this.peek().kind === "id" && !BASIC.has(this.pv()) && this.peek(1).kind === "id") this.take();
				const variadic = !!this.eat("..."), base = this.type();
				params.push({
					type: variadic ? {
						kind: "slice",
						elem: base
					} : base,
					variadic
				});
				if (!this.eat(",")) break;
			}
			this.need(")");
			const returns = [];
			if (this.eat("(")) {
				if (!this.is(")")) do
					returns.push(this.type());
				while (this.eat(","));
				this.need(")");
			} else if (![
				";",
				")",
				",",
				"}"
			].includes(this.pv())) returns.push(this.type());
			return {
				params,
				returns
			};
		}
		params() {
			this.need("(");
			const list = [];
			if (!this.is(")")) do {
				const names = [this.name()];
				while (this.is(",") && this.peek(2).kind === "id" && !BASIC.has(this.pv(1))) {
					this.take();
					names.push(this.name());
				}
				const variadic = !!this.eat("..."), base = this.type(), type = variadic ? {
					kind: "slice",
					elem: base
				} : base;
				for (const name of names) list.push({
					name,
					type,
					variadic
				});
			} while (this.eat(",") && !this.is(")"));
			this.need(")");
			return list;
		}
		function(t, name = null) {
			const priorTypes = new Map(this.types), typeParams = this.typeParameters(), params = this.params(), returns = [], resultNames = [];
			if (params.some((param, index) => param.variadic && index !== params.length - 1)) fail("Variadic parameter must be last.", t, "TYPE");
			if (this.eat("(")) {
				if (!this.is(")")) do {
					let resultName = null;
					if (this.peek().kind === "id" && !BASIC.has(this.pv()) && this.peek(1).kind === "id") resultName = this.name();
					returns.push(this.type());
					resultNames.push(resultName);
				} while (this.eat(","));
				this.need(")");
			} else if (!this.is("{")) {
				returns.push(this.type());
				resultNames.push(null);
			}
			const body = this.block();
			this.types = priorTypes;
			return this.node("function", t, {
				name,
				params,
				returns,
				resultNames,
				typeParams,
				body
			});
		}
		forwardTypes() {
			this.forward = /* @__PURE__ */ new Map();
			this.declared = /* @__PURE__ */ new Set();
			let depth = 0;
			const toks = this.tokens, register = (j) => {
				const name = toks[j], next = toks[j + 1];
				if (name?.kind === "id" && next?.kind !== "=" && !(next?.kind === "[" && toks[j + 2]?.kind === "id") && !this.types.has(name.value)) {
					const placeholder = {};
					this.forward.set(name.value, placeholder);
					this.types.set(name.value, placeholder);
				}
			};
			for (let i = this.i; i < toks.length; i++) {
				const k = toks[i].kind;
				if (k === "{") depth++;
				else if (k === "}") depth--;
				else if (depth === 0 && k === "id" && toks[i].value === "type") {
					if (toks[i + 1]?.kind !== "(") {
						register(i + 1);
						continue;
					}
					for (let j = i + 2, d = 0; j < toks.length; j++) {
						const w = toks[j].kind;
						if ([
							"(",
							"{",
							"["
						].includes(w)) d++;
						else if ([
							")",
							"}",
							"]"
						].includes(w)) {
							if (!d) break;
							d--;
						} else if (!d && w === "id" && [";", "("].includes(toks[j - 1].kind)) register(j);
					}
				}
			}
		}
		typeSpec(t, local = false) {
			const priorTypes = new Map(this.types), name = this.name(), typeParams = this.is("[") && this.peek(1).kind === "id" ? this.typeParameters() : [], alias = !!this.eat("=");
			if (!local) {
				if (this.declared.has(name)) fail(name + " redeclared", t, "TYPE");
				this.declared.add(name);
			}
			const self = !local && !alias && !typeParams.length && this.forward.get(name) || {};
			if (!alias && !typeParams.length) this.types.set(name, self);
			const type = this.type();
			if (!alias && holds(type, self)) fail("invalid recursive type " + name, t, "TYPE");
			const defined = alias ? type : Object.assign(self, type, {
				name,
				typeParams
			});
			this.types = priorTypes;
			this.types.set(name, defined);
			return {
				name,
				type: defined
			};
		}
		program() {
			this.need("package");
			this.need("main");
			this.need(";");
			this.skip();
			this.forwardTypes();
			const imports = [], importNodes = [], functions = [], globals = [], types = [];
			while (!this.is("eof")) {
				const t = this.take();
				if (t.value === "import") {
					if (this.eat("(")) {
						this.skip();
						while (!this.is(")")) {
							const p = this.take();
							if (p.kind !== "str") fail("Import aliases and dot imports are not supported.", p, "UNSUPPORTED");
							imports.push(p.value);
							importNodes.push(p);
							if (!this.is(")")) this.need(";");
							this.skip();
						}
						this.need(")");
					} else {
						const p = this.take();
						if (p.kind !== "str") fail("Expected an import path.", p, "SYNTAX");
						imports.push(p.value);
						importNodes.push(p);
					}
				} else if (t.value === "type") {
					if (this.eat("(")) {
						this.skip();
						while (!this.is(")")) {
							types.push(this.typeSpec(t));
							if (!this.is(")")) this.need(";");
							this.skip();
						}
						this.need(")");
					} else types.push(this.typeSpec(t));
				} else if (t.value === "func") {
					let receiver = null;
					const priorTypes = new Map(this.types), receiverParams = [];
					if (this.eat("(")) {
						const name = this.peek().kind === "id" && ![
							")",
							".",
							"["
						].includes(this.pv(1)) ? this.name() : "_", star = !!this.eat("*"), typeName = this.name(), base = this.types.get(typeName);
						if (!base) fail("Unsupported receiver type " + typeName + ".", t, "UNSUPPORTED");
						if (this.eat("[")) {
							do {
								const param = this.name();
								receiverParams.push({
									name: param,
									terms: []
								});
								this.types.set(param, {
									kind: "parameter",
									name: param
								});
							} while (this.eat(","));
							this.need("]");
						}
						if (!this.is(")")) fail("Method requires one receiver.", t, "TYPE");
						this.need(")");
						receiver = {
							name,
							type: star ? {
								kind: "pointer",
								elem: base
							} : base
						};
					}
					const fn = this.function(t, this.name());
					this.types = priorTypes;
					fn.receiver = receiver;
					if (receiverParams.length) fn.typeParams = [...receiverParams, ...fn.typeParams];
					functions.push(fn);
				} else if (["var", "const"].includes(t.value)) globals.push(this.declaration(t));
				else fail("syntax error: non-declaration statement outside function body", t, "SYNTAX");
				if (!this.is("eof")) this.need(";");
				this.skip();
			}
			return {
				imports,
				importNodes,
				functions,
				globals,
				types
			};
		}
		block() {
			const t = this.need("{"), body = [];
			this.skip();
			if (++this.depth > LIMITS.depth) fail("Block nesting limit exceeded.", t, "LIMIT");
			while (!this.is("}")) {
				if (this.is("eof")) fail("Unclosed block.", t, "SYNTAX");
				body.push(this.statement());
				if (!this.is("}")) this.need(";");
				this.skip();
			}
			this.need("}");
			this.depth--;
			return this.node("block", t, { body });
		}
		declaration(t) {
			if (this.eat("(")) {
				const items = [];
				let previous = null;
				this.skip();
				while (!this.is(")")) {
					const names = [this.name()];
					while (this.eat(",")) names.push(this.name());
					let type = null, values = [];
					if (![
						"=",
						";",
						")"
					].includes(this.pv())) type = this.type();
					if (this.eat("=")) values = this.list();
					else if (t.value === "const" && previous) {
						values = previous.values;
						type = previous.type;
					}
					if (!values.length && !type) fail("Declaration needs a type or initializer.", t, "SYNTAX");
					const item = this.node("declare", t, {
						names,
						type,
						values,
						constant: t.value === "const",
						iota: items.length
					});
					items.push(item);
					previous = item;
					if (!this.is(")")) this.need(";");
					this.skip();
				}
				this.need(")");
				return this.node("declaregroup", t, { items });
			}
			const names = [this.name()];
			while (this.eat(",")) names.push(this.name());
			let type = null, values = [];
			if (!this.is("=") && !this.is(";") && !this.is("}")) type = this.type();
			if (this.eat("=")) values = this.list();
			if (!type && !values.length) fail("Declaration needs a type or value.", t, "SYNTAX");
			if (t.value === "const" && !values.length) fail("Missing constant initializer.", t, "TYPE");
			return this.node("declare", t, {
				names,
				type,
				values,
				constant: t.value === "const",
				iota: 0
			});
		}
		statement() {
			const t = this.peek();
			if (t.value === "{") return this.block();
			if (["var", "const"].includes(t.value)) {
				this.take();
				return this.declaration(t);
			}
			if (t.value === "if") {
				this.take();
				const first = this.simple();
				let init = null, condition;
				if (this.eat(";")) {
					init = first;
					condition = this.expression();
				} else {
					if (first.kind !== "expression") fail("if needs a boolean condition.", t, "SYNTAX");
					condition = first.value;
				}
				const yes = this.block();
				let no = null;
				if (this.eat("else")) no = this.is("if") ? this.statement() : this.block();
				return this.node("if", t, {
					init,
					condition,
					yes,
					no
				});
			}
			if (t.value === "for") {
				this.take();
				if (this.is("{")) return this.node("for", t, { body: this.block() });
				let init = null, condition = null, post = null;
				if (this.eat(";")) {
					if (!this.is(";")) condition = this.expression();
					this.need(";");
					if (!this.is("{")) post = this.simple();
				} else {
					const first = this.simple(true);
					if (first.kind === "range") return {
						...first,
						body: this.block()
					};
					if (this.eat(";")) {
						init = first;
						if (!this.is(";")) condition = this.expression();
						this.need(";");
						if (!this.is("{")) post = this.simple();
					} else {
						if (first.kind !== "expression") fail("for needs a condition or three-part clause.", t, "SYNTAX");
						condition = first.value;
					}
				}
				return this.node("for", t, {
					init,
					condition,
					post,
					body: this.block()
				});
			}
			if (t.kind === "id" && this.pv(1) === ":" && !["default", "case"].includes(t.value)) {
				this.name();
				this.take();
				this.skip();
				const body = this.is("}") ? this.node("block", t, { body: [] }) : this.statement();
				if ([
					"for",
					"range",
					"switch",
					"typeswitch",
					"selectstmt"
				].includes(body.kind)) body.label = t.value;
				return this.node("labeled", t, {
					label: t.value,
					body
				});
			}
			if (t.value === "return") {
				this.take();
				return this.node("return", t, { values: ![";", "}"].includes(this.pv()) ? this.list() : [] });
			}
			if ([
				"break",
				"continue",
				"goto"
			].includes(t.value)) {
				this.take();
				const label = this.peek().kind === "id" ? this.name() : null;
				if (t.value === "goto" && !label) fail("goto needs a label.", t, "SYNTAX");
				return this.node(t.value, t, {
					values: [],
					label
				});
			}
			if (t.value === "type") {
				this.take();
				return this.node("typedecl", t, this.typeSpec(t, true));
			}
			if (t.value === "go" || t.value === "defer") {
				this.take();
				const call = this.expression();
				if (call.kind !== "call") fail(t.value + " needs a function call.", t, "SYNTAX");
				return this.node(t.value, t, { call });
			}
			if (t.value === "switch") {
				this.take();
				let init = null, value = null, guard = null, bind = null;
				if (!this.is("{")) {
					let first = this.simple();
					if (this.eat(";")) {
						init = first;
						first = this.is("{") ? null : this.simple();
					}
					if (first?.kind === "assign" && first.op === ":=" && first.left.length === 1 && first.right.length === 1 && first.right[0].kind === "typeguard") {
						bind = first.left[0].name;
						guard = first.right[0].value;
					} else if (first?.kind === "expression" && first.value.kind === "typeguard") guard = first.value.value;
					else if (first?.kind === "expression") value = first.value;
					else if (first) fail("Invalid switch expression.", t, "SYNTAX");
				}
				this.need("{");
				this.skip();
				const cases = [];
				while (!this.is("}")) {
					const label = this.take();
					if (!["case", "default"].includes(label.value)) fail("Expected case or default.", label, "SYNTAX");
					let matches = [], types = [];
					if (label.value === "case") {
						if (guard) do
							types.push(this.eat("nil") ? null : this.type());
						while (this.eat(","));
						else matches = this.list();
					}
					this.need(":");
					this.skip();
					const body = [];
					while (![
						"case",
						"default",
						"}"
					].includes(this.pv())) {
						body.push(this.statement());
						if (![
							"case",
							"default",
							"}"
						].includes(this.pv())) this.need(";");
						this.skip();
					}
					cases.push(guard ? {
						types,
						body,
						default: label.value === "default"
					} : {
						matches,
						body,
						default: label.value === "default"
					});
				}
				this.need("}");
				if (cases.filter((c) => c.default).length > 1) fail("multiple defaults in switch", t, "TYPE");
				return guard ? this.node("typeswitch", t, {
					init,
					bind,
					value: guard,
					cases
				}) : this.node("switch", t, {
					init,
					value,
					cases
				});
			}
			if (t.value === "fallthrough") {
				this.take();
				return this.node("fallthrough", t);
			}
			if (t.value === "select") {
				this.take();
				this.need("{");
				this.skip();
				const cases = [];
				while (!this.is("}")) {
					const label = this.take();
					if (!["case", "default"].includes(label.value)) fail("Expected case or default.", label, "SYNTAX");
					const operation = label.value === "case" ? this.simple() : null;
					this.need(":");
					this.skip();
					const body = [];
					while (![
						"case",
						"default",
						"}"
					].includes(this.pv())) {
						body.push(this.statement());
						if (![
							"case",
							"default",
							"}"
						].includes(this.pv())) this.need(";");
						this.skip();
					}
					cases.push({
						operation,
						body,
						default: label.value === "default"
					});
				}
				this.need("}");
				if (cases.filter((c) => c.default).length > 1) fail("multiple defaults in select", t, "TYPE");
				return this.node("selectstmt", t, { cases });
			}
			return this.simple();
		}
		simple(range = false) {
			const t = this.peek();
			if (range && this.eat("range")) return this.node("range", t, {
				left: [],
				op: ":=",
				value: this.expression()
			});
			const left = this.list();
			const op = this.pv();
			if ([
				":=",
				"=",
				"+=",
				"-=",
				"*=",
				"/=",
				"%=",
				"<<=",
				">>=",
				"&=",
				"|=",
				"^=",
				"&^="
			].includes(op)) {
				this.take();
				if (range && this.eat("range")) return this.node("range", t, {
					left,
					op,
					value: this.expression()
				});
				return this.node("assign", t, {
					left,
					op,
					right: this.list()
				});
			}
			if (this.eat("<-")) {
				if (left.length !== 1) fail("Send needs one channel.", t, "SYNTAX");
				return this.node("send", t, {
					channel: left[0],
					value: this.expression()
				});
			}
			if (op === "++" || op === "--") {
				this.take();
				if (left.length !== 1) fail("Increment needs one target.", t, "SYNTAX");
				return this.node("increment", t, {
					target: left[0],
					op
				});
			}
			if (left.length !== 1) fail("Expected an assignment.", t, "SYNTAX");
			return this.node("expression", t, { value: left[0] });
		}
		list() {
			const list = [this.expression()];
			while (this.eat(",")) list.push(this.expression());
			return list;
		}
		expression(min = 0) {
			if (++this.depth > LIMITS.depth) fail("Expression nesting limit exceeded.", this.peek(), "LIMIT");
			let left = this.unary();
			const prec = {
				"||": 1,
				"&&": 2,
				"==": 3,
				"!=": 3,
				"<": 3,
				"<=": 3,
				">": 3,
				">=": 3,
				"+": 4,
				"-": 4,
				"|": 4,
				"^": 4,
				"*": 5,
				"/": 5,
				"%": 5,
				"<<": 5,
				">>": 5,
				"&": 5,
				"&^": 5
			};
			while ((prec[this.pv()] || 0) > min) {
				const t = this.take();
				left = this.node("binary", t, {
					op: t.value,
					left,
					right: this.expression(prec[t.value])
				});
			}
			this.depth--;
			return left;
		}
		unary() {
			const t = this.peek();
			if ([
				"-",
				"+",
				"!",
				"&",
				"*",
				"<-",
				"^"
			].includes(this.pv())) {
				this.take();
				return this.node("unary", t, {
					op: t.value,
					value: this.expression(5)
				});
			}
			return this.postfix(this.primary());
		}
		primary() {
			const t = this.peek();
			if (t.kind === "num" || t.kind === "str" || t.kind === "rune") {
				this.take();
				const floating = t.kind === "num" && !/^0[xob]/i.test(t.value) && /[.eE]/.test(t.value);
				return this.node("literal", t, {
					type: t.kind === "str" ? "string" : t.kind === "rune" ? "rune" : floating ? "float64" : "int",
					value: t.kind === "str" ? t.value : t.kind === "rune" ? t.value.codePointAt(0) : floating ? Number(t.value) : compact(BigInt(t.value)),
					...floating ? { fraction: decimalFraction(t.value) } : {}
				});
			}
			if (this.eat("(")) {
				const n = this.expression();
				this.need(")");
				return n;
			}
			if (this.eat("func")) return this.function(t);
			if (this.is("[") || this.is("map") || this.is("struct") || this.types.has(t.value) && ["{", "["].includes(this.pv(1))) {
				const type = this.type();
				if (this.is("(")) return this.node("type", t, { type });
				return this.composite(type, t);
			}
			if (t.kind === "id") {
				this.take();
				return this.node("name", t, { name: t.value });
			}
			fail("Expected an expression, found " + t.value + ".", t, "SYNTAX");
		}
		composite(type, t) {
			this.need("{");
			const items = [], inner = type.kind === "struct" ? null : type.elem, item = (elem) => {
				if (!elem || !this.is("{")) return this.expression();
				const start = this.peek(), literal = this.composite(elem.kind === "pointer" ? elem.elem : elem, start);
				return elem.kind === "pointer" ? this.node("unary", start, {
					op: "&",
					value: literal
				}) : literal;
			};
			while (!this.is("}")) {
				const key = item(type.kind === "map" ? type.key : inner);
				items.push(this.eat(":") ? [key, item(inner)] : key);
				if (!this.eat(",")) break;
				this.skip();
			}
			this.need("}");
			if (type.kind === "array" && type.size === "...") {
				if (items.some(Array.isArray)) fail("Keyed elements in [...] arrays are not supported yet.", t, "UNSUPPORTED");
				type.size = items.length;
			}
			return this.node("composite", t, {
				type,
				items
			});
		}
		postfix(value) {
			while (true) {
				const t = this.peek();
				if (this.eat(".")) {
					if (this.eat("(")) {
						if (this.eat("type")) {
							this.need(")");
							value = this.node("typeguard", t, { value });
							continue;
						}
						const target = this.type();
						this.need(")");
						value = this.node("assert", t, {
							value,
							target
						});
					} else value = this.node("select", t, {
						value,
						name: this.name()
					});
				} else if (this.eat("(")) {
					const args = [];
					if (value.kind === "name" && ["make", "new"].includes(value.name)) {
						args.push(this.node("type", t, { type: this.type() }));
						if (this.eat(",")) args.push(...this.list());
					} else if (!this.is(")")) {
						args.push(this.expression());
						while (this.eat(",") && !this.is(")")) args.push(this.expression());
					}
					const spread = !!this.eat("...");
					this.need(")");
					value = this.node("call", t, {
						callee: value,
						args,
						spread
					});
				} else if (this.eat("[")) {
					let low = null, high = null, max = null;
					if (!this.is(":")) low = this.expression();
					if (this.eat(":")) {
						if (!this.is("]") && !this.is(":")) high = this.expression();
						if (this.eat(":")) max = this.expression();
						this.need("]");
						value = this.node("slice", t, {
							value,
							low,
							high,
							max
						});
					} else {
						const indices = [low];
						while (this.eat(",")) indices.push(this.expression());
						this.need("]");
						value = this.node("index", t, {
							value,
							index: low,
							indices
						});
					}
				} else break;
			}
			return value;
		}
	}
	Object.assign(global.GothikEngineParts, { Parser });
})(globalThis);
(function(global) {
	const { LIMITS, BASIC, numeric, compact, integerBits, fail, fraction, rational, encodeBytes, decodeBytes, substitute, fixedFloat, scientificFloat, generalFloat, rationalFloat, floatFraction, typeName, typeShape, sameType, val, Environment, Parser, tokenize, promote, methodOf, methodSignature, decimalFraction } = global.GothikEngineParts;
	const PACKAGES = {
		fmt: "fmt",
		sync: "sync",
		runtime: "runtime",
		strings: "strings",
		unsafe: "unsafe",
		errors: "errors",
		time: "time",
		context: "context",
		"runtime/debug": "debug",
		"sync/atomic": "atomic",
		strconv: "strconv",
		sort: "sort",
		slices: "slices",
		maps: "maps",
		iter: "iter",
		os: "os",
		math: "math",
		"math/rand": "rand",
		unicode: "unicode",
		"unicode/utf8": "utf8"
	};
	const MATH_CONSTANTS = {
		Pi: "3.14159265358979323846264338327950288419716939937510582097494459",
		E: "2.71828182845904523536028747135266249775724709369995957496696763",
		Sqrt2: "1.41421356237309504880168872420969807856967187537694807317667974",
		Ln2: "0.693147180559945309417232121458176568075500134360255254120680009",
		MaxFloat64: "1.79769313486231570814527423731704356798070e308",
		SmallestNonzeroFloat64: "4.9406564584124654417656879286822137236505980e-324"
	};
	const INLINE = [
		"struct",
		"array",
		"waitgroup",
		"mutex",
		"rwmutex",
		"once",
		"cond",
		"atomic"
	];
	class Machine {
		constructor(program, options = {}) {
			this.program = program;
			this.seed = options.seed === void 0 ? 42 : options.seed >>> 0;
			this.selectWaiters = [];
			this.gcPhase = "idle";
			this.gcCount = 0;
			this.gcPercent = Number.isFinite(options.gcPercent) ? Math.trunc(options.gcPercent) : 100;
			this.memoryLimit = options.memoryLimit == null ? 9223372036854775807n : BigInt(typeof options.memoryLimit === "number" ? Math.trunc(options.memoryLimit) : options.memoryLimit);
			this.schedule = options.schedule === "random" ? "random" : "default";
			this.picks = Array.isArray(options.picks) ? options.picks.map(String) : null;
			this.steered = this.schedule !== "default" || !!this.picks;
			this.preempt = this.steered && options.preempt > 0 ? Math.floor(options.preempt) : 0;
			this.choices = 0;
			this.choice = null;
			this.gomaxprocs = 1;
			this.blockProfiles = [];
			this.escapeReport = global.GothikPlacement?.analyze(program) || [];
			this.valueClocks = /* @__PURE__ */ new WeakMap();
			this.race = global.GothikRace ? new global.GothikRace.RaceModel() : null;
			this.global = new Environment();
			this.tasks = [];
			this.objects = [];
			this.states = [];
			this.cells = 0;
			this.cellSeq = 0;
			this.liveObjects = 0;
			this.ops = 0;
			this.snapshotValues = 0;
			this.output = "";
			this.stderr = "";
			this.active = null;
			this.location = {
				line: 0,
				col: 0
			};
			this.lastChanged = [];
			this.clock = 0;
			this.timers = [];
			this.imports = new Set(program.imports);
			this.fx = [];
			this.frameSeq = 0;
			this.autoGC = options.autoGC !== false;
			this.gcMinimum = this.gcPercent === 100 ? 4096 : Math.max(256, Math.round(4096 * Math.max(0, this.gcPercent) / 100));
			this.gcGoal = this.gcMinimum;
			this.gcDue = false;
		}
		tick(node) {
			this.location = node;
			if (++this.ops > LIMITS.operations) fail("Execution operation limit reached. Shorten the loop or program.", node, "LIMIT");
		}
		cell(value, constant = false) {
			var _value$object;
			if (++this.cells > LIMITS.cells) fail("Simulated memory limit reached.", this.location, "LIMIT");
			const id = "v" + ++this.cellSeq;
			if (!constant) {
				value = { ...value };
				delete value.literal;
				delete value.constexpr;
			}
			if (value.object && INLINE.includes(value.type?.kind)) (_value$object = value.object).holder ?? (_value$object.holder = id);
			return {
				id,
				value,
				constant
			};
		}
		object(kind, items = [], extra = {}) {
			if (items.length > LIMITS.elements || this.liveObjects >= LIMITS.objects) fail("Simulated allocation limit reached: more than " + LIMITS.objects + " live objects.", this.location, "LIMIT");
			if (this.objects.length >= LIMITS.allocations) fail("Simulated allocation budget reached: " + LIMITS.allocations + " allocations in one run.", this.location, "LIMIT");
			this.liveObjects++;
			const o = {
				id: "A" + (this.objects.length + 1),
				kind,
				cells: items.map((v) => this.cell(v)),
				...extra
			};
			o.site = {
				line: this.location.line,
				col: this.location.col
			};
			o.freed = false;
			o.color = this.gcPhase === "idle" ? "white" : "black";
			if (this.markedObjects && this.gcPhase !== "idle") this.markedObjects.add(o);
			for (const cell of o.cells) cell.owner = o;
			this.objects.push(o);
			this.fx.push({
				type: "alloc",
				id: o.id,
				site: o.site.line + 1
			});
			if (this.autoGC && this.gcPhase === "idle" && !this.gcDue) {
				const heap = this.modelStats().HeapAlloc;
				this.gcDue = this.gcPercent >= 0 && heap >= this.gcGoal || heap >= Number(this.memoryLimit);
			}
			return o;
		}
		number(n, type = { kind: "int" }) {
			if (typeof n === "number" && !["float32", "float64"].includes(type.kind) && !Number.isSafeInteger(n)) fail("Invalid or inexact numeric value.", this.location, "LIMIT");
			return {
				type,
				value: compact(n)
			};
		}
		size(n) {
			if (!Number.isSafeInteger(n) || n < 0 || n > LIMITS.elements) fail("Length/capacity must be between 0 and " + LIMITS.elements + ".", this.location, "LIMIT");
			return n;
		}
		zero(type) {
			if (type.kind === "atomic") return {
				type,
				object: this.object("atomic", [this.zero(type.elem)])
			};
			if (type.kind === "context") return {
				type,
				object: null
			};
			if (type.kind === "builder") return {
				type,
				object: this.object("builder", [], { text: "" })
			};
			if (type.kind === "interface") return {
				type,
				dynamic: null
			};
			if (type.kind === "struct") return {
				type,
				object: this.object("struct", type.fields.map((field) => this.zero(field.type)))
			};
			if (type.kind === "array") {
				const n = this.size(type.size);
				return {
					type,
					object: this.object("array", Array.from({ length: n }, () => this.zero(type.elem)))
				};
			}
			if ([
				"mutex",
				"rwmutex",
				"once",
				"cond"
			].includes(type.kind)) return {
				type,
				object: this.object(type.kind, [], {
					owner: null,
					readers: 0,
					waiters: [],
					done: false,
					locker: null
				})
			};
			if (type.kind === "waitgroup") return {
				type,
				object: this.object("waitgroup", [], {
					count: 0,
					waiters: []
				})
			};
			if (type.kind === "function") return {
				type,
				node: null
			};
			if ([
				"slice",
				"map",
				"channel",
				"pointer"
			].includes(type.kind)) return {
				type,
				object: null,
				cell: null,
				len: 0,
				cap: 0,
				offset: 0
			};
			return {
				type,
				value: type.kind === "string" ? "" : type.kind === "bool" ? false : 0
			};
		}
		copy(v) {
			if ([
				"waitgroup",
				"mutex",
				"rwmutex",
				"once",
				"cond",
				"atomic"
			].includes(v.type.kind)) {
				if (v.object.used) fail("not supported in gothik yet: copying a used synchronization value", this.location, "UNSUPPORTED");
				return this.zero(v.type);
			}
			if (v.type.kind === "interface") return {
				...v,
				dynamic: v.dynamic ? this.copy(v.dynamic) : null
			};
			if (["array", "struct"].includes(v.type.kind)) return {
				type: v.type,
				object: this.object(v.type.kind === "struct" ? "struct" : "array", v.object.cells.map((c) => this.copy(c.value)))
			};
			return { ...v };
		}
		assignable(v, type, node) {
			if (type.kind === "channel" && v.type.kind === "channel" && !v.type.direction && sameType(type.elem, v.type.elem)) return {
				...v,
				type
			};
			if (type.kind === "interface") {
				const dynamic = v.type.kind === "interface" ? v.dynamic : v.type.kind === "nil" ? null : v;
				if (dynamic && !this.satisfies(dynamic.type, type)) fail(typeName(dynamic.type) + " does not implement " + typeName(type), node, "TYPE");
				return {
					type,
					dynamic: dynamic ? this.copy(dynamic) : null
				};
			}
			if (v.type.kind === "nil") {
				if ([
					"pointer",
					"slice",
					"map",
					"channel",
					"function"
				].includes(type.kind)) return this.zero(type);
				fail("nil cannot be assigned to " + typeName(type) + ".", node, "TYPE");
			}
			if (!sameType(v.type, type)) {
				if (v.type.kind === "bool" && type.kind === "bool" && !v.type.name) return {
					...v,
					type,
					literal: false
				};
				if (v.literal && BASIC.has(type.kind) && numeric(v.value) && numeric(this.zero(type).value)) return {
					...this.convert(v, type, node, true),
					literal: false,
					constexpr: v.constexpr
				};
				if ([
					"function",
					"slice",
					"map",
					"pointer",
					"struct",
					"array",
					"channel"
				].includes(type.kind) && v.type.kind === type.kind && (!v.type.name || !type.name) && typeShape(v.type) === typeShape(type)) return {
					...v,
					type,
					literal: false
				};
				fail("Cannot use " + typeName(v.type) + " as " + typeName(type) + ".", node, "TYPE");
			}
			if (v.literal && numeric(v.value) && (integerBits(type.kind) || ["float32", "float64"].includes(type.kind))) return {
				...this.convert(v, type, node, true),
				literal: false,
				constexpr: v.constexpr
			};
			return {
				...v,
				literal: false
			};
		}
		convert(v, type, node, constant = false) {
			if (type.kind === "string" && v.type.kind === "slice" && [
				"byte",
				"uint8",
				"rune",
				"int32"
			].includes(v.type.elem.kind)) {
				const items = v.object?.cells.slice(v.offset, v.offset + v.len).map((c) => c.value.value) || [];
				return val("string", ["byte", "uint8"].includes(v.type.elem.kind) ? String.fromCharCode(...items) : encodeBytes(items.map((x) => x < 0 || x > 1114111 || x >= 55296 && x <= 57343 ? "�" : String.fromCodePoint(x)).join("")));
			}
			if (type.kind === "string" && numeric(v.value)) {
				const number = Number(v.value);
				if (!Number.isInteger(number)) fail("String conversion requires an integer.", node, "TYPE");
				return val("string", encodeBytes(number < 0 || number > 1114111 || number >= 55296 && number <= 57343 ? "�" : String.fromCodePoint(number)));
			}
			if (type.kind === "string" && v.type.kind === "string") return val("string", v.value);
			if (type.kind === "bool") {
				if (v.type.kind !== "bool") fail("Cannot convert to bool.", node, "TYPE");
				return val("bool", v.value);
			}
			if (!numeric(v.value) || type.kind === "string") fail("Invalid numeric conversion.", node, "TYPE");
			if (["float32", "float64"].includes(type.kind)) {
				const exact = constant ? v.fraction || ([
					"int",
					"int8",
					"int16",
					"int32",
					"int64",
					"uint",
					"uint8",
					"uint16",
					"uint32",
					"uint64",
					"rune",
					"byte",
					"uintptr"
				].includes(v.type.kind) ? fraction(BigInt(v.value)) : null) : null, n = exact ? rationalFloat(exact, type.kind === "float32" ? 32 : 64) : type.kind === "float32" ? Math.fround(Number(v.value)) : Number(v.value);
				if (constant && !Number.isFinite(n)) fail("Constant overflows " + type.kind + ".", node, "TYPE");
				const result = this.number(n, type);
				if (constant) {
					const binary = floatFraction(n);
					result.fraction = {
						n: n < 0 ? -binary.n : binary.n,
						d: binary.d
					};
				}
				return result;
			}
			if (constant && v.fraction && v.fraction.n % v.fraction.d !== 0n) fail("Constant truncated to integer.", node, "TYPE");
			if (constant && !v.fraction && typeof v.value === "number" && !Number.isInteger(v.value)) fail("Constant truncated to integer.", node, "TYPE");
			const bits = integerBits(type.kind);
			if (!bits) fail("Invalid numeric type.", node, "TYPE");
			const raw = v.fraction ? v.fraction.n / v.fraction.d : typeof v.value === "bigint" ? v.value : BigInt(Math.trunc(v.value)), unsigned = type.kind.startsWith("uint") || type.kind === "byte", low = unsigned ? 0n : -(1n << BigInt(bits - 1)), high = unsigned ? (1n << BigInt(bits)) - 1n : (1n << BigInt(bits - 1)) - 1n;
			if (constant && (raw < low || raw > high)) fail("Constant overflows " + type.kind + ".", node, "TYPE");
			return this.number(unsigned ? BigInt.asUintN(bits, raw) : BigInt.asIntN(bits, raw), type);
		}
		write(cell, v, node) {
			if ([
				"waitgroup",
				"mutex",
				"rwmutex",
				"once",
				"cond",
				"atomic"
			].includes(v.type.kind)) fail("not supported in gothik yet: copying synchronization values; use a pointer", node, "UNSUPPORTED");
			this.race?.access(this.active?.id || "G1", cell.id, true, node);
			if (cell.constant) fail("Cannot assign to a constant.", node, "TYPE");
			v = this.assignable(v, cell.value.type, node);
			if (["array", "struct"].includes(v.type.kind)) {
				const values = v.object.cells.map((c) => this.copy(c.value));
				cell.value.object.cells.forEach((c, i) => this.write(c, values[i], node));
			} else {
				cell.value = this.copy(v);
				delete cell.value.literal;
				delete cell.value.constexpr;
			}
			if (this.markedObjects && this.gcPhase !== "idle") for (const object of this.reachable()) this.markedObjects.add(object);
			this.lastChanged.push(cell.id);
		}
		declare(env, name, v, node, constant = false) {
			if (name === "_") return;
			if (env.vars.has(name)) fail(name + " is already declared in this scope.", node, "TYPE");
			if ([
				"nil",
				"tuple",
				"package",
				"type"
			].includes(v.type.kind) || v.type.kind === "builtin" && !v.receiver) fail("Cannot infer a variable type from this value.", node, "TYPE");
			if (constant && !v.constexpr) fail("Constant initializer is not a constant expression.", node, "TYPE");
			if (!constant && v.literal && numeric(v.value) && (integerBits(v.type.kind) || ["float32", "float64"].includes(v.type.kind))) v = this.convert(v, v.type, node, true);
			const stored = this.copy(v);
			if (!constant) {
				delete stored.literal;
				delete stored.constexpr;
			}
			env.vars.set(name, Object.assign(this.cell(stored, constant), {
				name,
				line: node?.line
			}));
			this.lastChanged.push(env.vars.get(name).id);
		}
		text(v, depth = 0) {
			if (depth > LIMITS.displayDepth) return "…";
			const k = v.type.kind;
			if (k === "errorvalue") return decodeBytes(v.object.message).text;
			if (k === "interface") return v.dynamic ? this.text(v.dynamic, depth + 1) : "<nil>";
			if (k === "nil") return "<nil>";
			if (k === "pointer") return v.cell ? "0x" + (4096 + Number(v.cell.id.slice(1)) * 8).toString(16) : "<nil>";
			if (k === "struct") return "{" + v.object.cells.map((c) => this.text(c.value, depth + 1)).join(" ") + "}";
			if (k === "slice" || k === "array") return "[" + (v.object?.cells.slice(v.offset || 0, (v.offset || 0) + (k === "slice" ? v.len : v.type.size)) || []).map((c) => this.text(c.value, depth + 1)).join(" ") + "]";
			if (k === "map") return "map[" + [...v.object?.entries.values() || []].map((e) => this.text(e.key, depth + 1) + ":" + this.text(e.cell.value, depth + 1)).join(" ") + "]";
			if (k === "channel") return v.object ? "channel " + v.object.id : "<nil>";
			if (k === "function") return "func";
			if (k === "builder") return this.quoteString(v.object.text);
			if (k === "writer") return "os." + (v.stream === "stderr" ? "Stderr" : "Stdout");
			if (k === "sortreverse") return "sort.Reverse";
			if (k === "waitgroup") return "remaining: " + v.object.count;
			if (["float32", "float64"].includes(k)) {
				let number = v.value;
				if (k === "float32" && Number.isFinite(number)) for (let precision = 1; precision <= 9; precision++) {
					const candidate = Number(number.toPrecision(precision));
					if (Math.fround(candidate) === number) {
						number = candidate;
						break;
					}
				}
				return generalFloat(number);
			}
			return k === "string" ? decodeBytes(v.value).text : String(v.value);
		}
		bool(v, node) {
			if (v.type.kind !== "bool") fail("Condition must be bool.", node, "TYPE");
			return v.value;
		}
		integer(v, node) {
			if (!integerBits(v.type.kind) && !(v.literal && numeric(v.value) && Number.isInteger(Number(v.value)))) fail("Expected an integer.", node, "TYPE");
			if (typeof v.value === "bigint") {
				if (v.value > BigInt(Number.MAX_SAFE_INTEGER) || v.value < BigInt(Number.MIN_SAFE_INTEGER)) fail("Index or length exceeds the simulated memory limit.", node, "LIMIT");
				return Number(v.value);
			}
			if (!Number.isInteger(v.value)) fail("Expected an integer.", node, "TYPE");
			return v.value;
		}
		binary(op, a, b, node) {
			if (["==", "!="].includes(op) && (a.type.kind === "interface" || b.type.kind === "interface")) {
				const left = a.type.kind === "interface" ? a.dynamic : a.type.kind === "nil" ? null : a, right = b.type.kind === "interface" ? b.dynamic : b.type.kind === "nil" ? null : b;
				const equal = !left || !right ? !left && !right : sameType(left.type, right.type) && this.binary("==", left, right, node).value;
				return val("bool", op === "==" ? equal : !equal);
			}
			if (a.literal && b.literal && !sameType(a.type, b.type) && [
				"int",
				"rune",
				"float64"
			].includes(a.type.kind) && [
				"int",
				"rune",
				"float64"
			].includes(b.type.kind)) {
				const kind = a.type.kind === "float64" || b.type.kind === "float64" ? "float64" : a.type.kind === "rune" || b.type.kind === "rune" ? "rune" : "int";
				a = {
					...a,
					type: { kind }
				};
				b = {
					...b,
					type: { kind }
				};
			}
			if (["==", "!="].includes(op)) {
				let equal;
				if (a.type.kind === "errorvalue" && b.type.kind === "errorvalue") return val("bool", op === "==" ? a.object === b.object : a.object !== b.object);
				if (a.type.kind === "nil" || b.type.kind === "nil") {
					const v = a.type.kind === "nil" ? b : a;
					if (v.type.kind === "nil") fail("nil needs a concrete comparison type.", node, "TYPE");
					if (![
						"nil",
						"slice",
						"map",
						"channel",
						"pointer",
						"function"
					].includes(v.type.kind)) fail("Cannot compare this value to nil.", node, "TYPE");
					equal = v.type.kind === "function" ? !v.node : v.type.kind === "nil" || !v.object && !v.cell;
				} else {
					if (!["<<", ">>"].includes(op) && !sameType(a.type, b.type)) {
						if (a.literal) a = this.assignable(a, b.type, node);
						else if (b.literal) b = this.assignable(b, a.type, node);
						else fail("Mismatched comparison types.", node, "TYPE");
					}
					if ([
						"slice",
						"map",
						"function"
					].includes(a.type.kind)) fail("This type is only comparable to nil.", node, "TYPE");
					if (["array", "struct"].includes(a.type.kind)) equal = a.object.cells.every((c, i) => this.binary("==", c.value, b.object.cells[i].value, node).value);
					else equal = a.type.kind === "pointer" ? a.cell === b.cell : a.type.kind === "channel" ? a.object === b.object : a.constexpr && b.constexpr && (a.fraction || b.fraction) ? rational(a).n * rational(b).d === rational(b).n * rational(a).d : numeric(a.value) && numeric(b.value) ? a.value == b.value : a.value === b.value;
				}
				return {
					...val("bool", op === "==" ? equal : !equal),
					constexpr: !!a.constexpr && !!b.constexpr
				};
			}
			if (!["<<", ">>"].includes(op) && !sameType(a.type, b.type)) {
				if (a.literal) a = this.assignable(a, b.type, node);
				else if (b.literal) b = this.assignable(b, a.type, node);
				else fail("Mismatched operand types.", node, "TYPE");
			}
			if ([
				"<",
				"<=",
				">",
				">="
			].includes(op)) {
				if (![
					"string",
					"int",
					"float32",
					"float64",
					"uintptr",
					"int8",
					"int16",
					"int32",
					"int64",
					"uint",
					"uint8",
					"uint16",
					"uint32",
					"uint64",
					"byte",
					"rune"
				].includes(a.type.kind)) fail("Values are not ordered.", node, "TYPE");
				const av = a.type.kind === "string" ? [...a.value].map((c) => c.codePointAt(0)) : null, bv = b.type.kind === "string" ? [...b.value].map((c) => c.codePointAt(0)) : null;
				let order;
				if (av) {
					let i = 0;
					while (i < av.length && i < bv.length && av[i] === bv[i]) i++;
					order = i === av.length ? i === bv.length ? 0 : -1 : i === bv.length ? 1 : av[i] < bv[i] ? -1 : 1;
				} else if (a.constexpr && b.constexpr && (a.fraction || b.fraction)) {
					const x = rational(a), y = rational(b), left = x.n * y.d, right = y.n * x.d;
					order = left === right ? 0 : left < right ? -1 : 1;
				} else order = a.value == b.value ? 0 : a.value < b.value ? -1 : 1;
				return {
					...val("bool", op === "<" ? order < 0 : op === "<=" ? order <= 0 : op === ">" ? order > 0 : order >= 0),
					constexpr: !!a.constexpr && !!b.constexpr
				};
			}
			if (op === "+" && a.type.kind === "string") {
				const s = a.value + b.value;
				if (s.length > LIMITS.stringBytes) fail("String size limit reached.", node, "LIMIT");
				return {
					...val("string", s),
					constexpr: !!a.constexpr && !!b.constexpr
				};
			}
			if (!numeric(a.value) || !numeric(b.value)) fail("Operator " + op + " requires numeric values.", node, "TYPE");
			const floating = ["float32", "float64"].includes(a.type.kind), constant = !!a.constexpr && !!b.constexpr;
			if (floating && constant) {
				if (![
					"+",
					"-",
					"*",
					"/"
				].includes(op)) fail("Invalid constant operation.", node, "TYPE");
				const x = rational(a), y = rational(b);
				if (op === "/" && y.n === 0n) fail("invalid operation: division by zero", node, "TYPE");
				const exact = op === "+" ? fraction(x.n * y.d + y.n * x.d, x.d * y.d) : op === "-" ? fraction(x.n * y.d - y.n * x.d, x.d * y.d) : op === "*" ? fraction(x.n * y.n, x.d * y.d) : fraction(x.n * y.d, x.d * y.n);
				const result = {
					type: a.type,
					value: rationalFloat(exact),
					fraction: exact,
					literal: !!a.literal && !!b.literal,
					constexpr: true
				};
				return a.literal ? result : {
					...this.convert(result, a.type, node, true),
					constexpr: true,
					literal: false
				};
			}
			if (!floating && (op === "/" || op === "%") && (b.value === 0 || b.value === 0n)) {
				if (constant) fail("invalid operation: division by zero", node, "TYPE");
				fail("panic: runtime error: integer divide by zero", node);
			}
			if (floating) {
				if (![
					"+",
					"-",
					"*",
					"/"
				].includes(op)) fail("Invalid floating-point operation.", node, "TYPE");
				const x = Number(a.value), y = Number(b.value), n = op === "+" ? x + y : op === "-" ? x - y : op === "*" ? x * y : x / y;
				return this.convert(this.number(n, a.type), a.type, node);
			}
			const x = BigInt(a.value), y = BigInt(b.value);
			let n;
			if (op === "+") n = x + y;
			else if (op === "-") n = x - y;
			else if (op === "*") n = x * y;
			else if (op === "/") n = x / y;
			else if (op === "%") n = x % y;
			else if (op === "&") n = x & y;
			else if (op === "|") n = x | y;
			else if (op === "^") n = x ^ y;
			else if (op === "&^") n = x & ~y;
			else if (op === "<<" || op === ">>") {
				if (y < 0n) fail("negative shift count", node, "TYPE");
				if (y > BigInt(LIMITS.constantBits)) fail("Shift exceeds the constant size budget.", node, "LIMIT");
				n = op === "<<" ? x << y : x >> y;
			} else fail("Invalid numeric operation.", node, "TYPE");
			return {
				...constant && a.literal ? this.number(n, a.type) : this.convert(this.number(n, a.type), a.type, node, constant),
				literal: !!a.literal && !!b.literal,
				constexpr: constant
			};
		}
		*expression(n, env, task) {
			this.tick(n);
			switch (n.kind) {
				case "precomputed": return n.value;
				case "literal": return {
					...val(n.type, n.value),
					...n.fraction ? { fraction: n.fraction } : {},
					literal: true,
					constexpr: true
				};
				case "type": return {
					type: { kind: "type" },
					target: n.type
				};
				case "name": {
					const c = env.find(n.name);
					if (c) {
						this.race?.access(task.id, c.id, false, n);
						return c.value;
					}
					const declaredType = this.program.types.find((type) => type.name === n.name);
					if (declaredType) return {
						type: { kind: "type" },
						target: declaredType.type
					};
					if (n.name === "any") return {
						type: { kind: "type" },
						target: {
							kind: "interface",
							methods: []
						}
					};
					if (n.name === "iota" && this.constantIndex !== void 0) return {
						...val("int", this.constantIndex),
						literal: true,
						constexpr: true
					};
					if (n.name === "true" || n.name === "false") return {
						...val("bool", n.name === "true"),
						constexpr: true
					};
					if (n.name === "nil") return val("nil", null);
					if ([...this.imports].some((path) => PACKAGES[path] === n.name)) return {
						type: { kind: "package" },
						name: n.name
					};
					if ([
						"len",
						"cap",
						"append",
						"copy",
						"make",
						"new",
						"close",
						"delete",
						"print",
						"println",
						"panic",
						"recover",
						"min",
						"max",
						"clear"
					].includes(n.name) || BASIC.has(n.name)) return {
						type: { kind: "builtin" },
						name: n.name
					};
					fail("Undefined name: " + n.name, n, "TYPE");
					break;
				}
				case "function": return {
					type: {
						kind: "function",
						params: n.params,
						returns: n.returns
					},
					node: n,
					env
				};
				case "assert": {
					const value = yield* this.expression(n.value, env, task);
					return this.assertion(value, n.target, n, false).value;
				}
				case "select": {
					let v = yield* this.expression(n.value, env, task);
					if (v.type.kind === "interface") {
						if (!v.dynamic) fail("panic: nil interface method call", n);
						v = v.dynamic;
					}
					if (v.type.kind === "type") return this.methodExpression(v.target, n);
					const nilMethod = v.type.kind === "pointer" && !v.cell && methodOf(v.type, n.name, this.program.functions);
					if (nilMethod?.fn && !nilMethod.path.length && nilMethod.fn.receiver.type.kind === "pointer") return {
						type: {
							kind: "function",
							params: nilMethod.fn.params,
							returns: nilMethod.fn.returns
						},
						node: nilMethod.fn,
						env: this.global,
						receiver: v,
						typeArgs: v.type.elem.typeArgs
					};
					const original = v, pointer = v.type.kind === "pointer";
					if (pointer) {
						if (!v.cell) fail("panic: runtime error: invalid memory address or nil pointer dereference", n);
						v = v.cell.value;
					}
					if (v.type.kind === "package") {
						const member = this.packageMember(v.name, n.name);
						if (member) return member;
						if (v.name === "context" && ["Canceled", "DeadlineExceeded"].includes(n.name)) return this.contextError(n.name);
						if (v.name === "time" && Object.hasOwn({
							Nanosecond: 1,
							Microsecond: 1e3,
							Millisecond: 1e6,
							Second: 1e9,
							Minute: 6e10,
							Hour: 36e11
						}, n.name)) return {
							...val("int64", {
								Nanosecond: 1,
								Microsecond: 1e3,
								Millisecond: 1e6,
								Second: 1e9,
								Minute: 6e10,
								Hour: 36e11
							}[n.name]),
							type: {
								kind: "int64",
								name: "time.Duration"
							},
							constexpr: true
						};
						return {
							type: { kind: "builtin" },
							name: v.name + "." + n.name
						};
					}
					if (v.type.kind === "atomic") return {
						type: { kind: "builtin" },
						name: "atomicvalue." + n.name,
						receiver: v
					};
					if (v.type.kind === "builder") return {
						type: { kind: "builtin" },
						name: "builder." + n.name,
						receiver: v
					};
					if (v.type.kind === "context") return {
						type: { kind: "builtin" },
						name: "contextvalue." + n.name,
						receiver: v
					};
					if (v.type.kind === "timer") {
						if (n.name === "C") return v.channel;
						return {
							type: { kind: "builtin" },
							name: "timer." + n.name,
							receiver: v
						};
					}
					if (v.type.kind === "time" || v.type.name === "time.Duration") return {
						type: { kind: "builtin" },
						name: "timevalue." + n.name,
						receiver: v
					};
					if (v.type.kind === "errorvalue" && n.name === "Error") return {
						type: { kind: "builtin" },
						name: "error.Error",
						receiver: v
					};
					if ([
						"mutex",
						"rwmutex",
						"once",
						"cond"
					].includes(v.type.kind)) return {
						type: { kind: "builtin" },
						name: v.type.kind + "." + n.name,
						receiver: v
					};
					if (v.type.kind === "waitgroup") return {
						type: { kind: "builtin" },
						name: "WaitGroup." + n.name,
						receiver: v
					};
					if (v.type.kind === "struct") {
						const index = v.type.fields.findIndex((field) => field.name === n.name);
						if (index >= 0) {
							this.race?.access(task.id, v.object.cells[index].id, false, n);
							return v.object.cells[index].value;
						}
					}
					const key = v.type.base || v.type.name, method = key && this.program.functions.find((fn) => fn.receiver && fn.name === n.name && (fn.receiver.type.kind === "pointer" ? fn.receiver.type.elem.name : fn.receiver.type.name) === key);
					if (method) {
						let receiver = v;
						if (method.receiver.type.kind === "pointer") {
							const cell = pointer ? original.cell : yield* this.reference(n.value, env, task);
							receiver = {
								type: {
									kind: "pointer",
									elem: v.type
								},
								cell
							};
						} else receiver = this.copy(v);
						return {
							type: {
								kind: "function",
								params: method.params,
								returns: method.returns
							},
							node: method,
							env: this.global,
							receiver,
							typeArgs: v.type.typeArgs
						};
					}
					const promoted = promote(v.type, n.name, this.program.functions);
					if (promoted) return yield* this.expression(this.promotedSelect(original, promoted.path, n), env, task);
					fail("undefined field or method: " + n.name, n, "TYPE");
					break;
				}
				case "binary": {
					const a = yield* this.expression(n.left, env, task);
					if (n.op === "&&" || n.op === "||") {
						const b = this.bool(a, n);
						if (n.op === "&&" && !b || n.op === "||" && b) return val("bool", b);
						return val("bool", this.bool(yield* this.expression(n.right, env, task), n));
					}
					return this.binary(n.op, a, yield* this.expression(n.right, env, task), n);
				}
				case "unary": {
					if (n.op === "&") {
						const c = yield* this.reference(n.value, env, task);
						if (c.mapEntry) fail("Map values are not addressable.", n, "TYPE");
						return {
							type: {
								kind: "pointer",
								elem: c.value.type
							},
							cell: c
						};
					}
					const v = yield* this.expression(n.value, env, task);
					if (n.op === "*" && v.type.kind === "type") return {
						type: { kind: "type" },
						target: {
							kind: "pointer",
							elem: v.target
						}
					};
					if (n.op === "*") {
						if (v.type.kind !== "pointer") fail("Cannot dereference a non-pointer.", n, "TYPE");
						if (!v.cell) fail("panic: runtime error: invalid memory address or nil pointer dereference", n);
						this.race?.access(task.id, v.cell.id, false, n);
						return v.cell.value;
					}
					if (n.op === "<-") {
						if (v.type.direction === "send") fail("cannot receive from send-only channel", n, "TYPE");
						if (v.type.kind !== "channel") fail("Receive needs a channel.", n, "TYPE");
						return (yield {
							block: "receive",
							channel: v.object,
							node: n
						}).value;
					}
					if (n.op === "!") return {
						...val("bool", !this.bool(v, n)),
						constexpr: v.constexpr
					};
					if (n.op === "^") {
						if (v.literal && v.constexpr && integerBits(v.type.kind)) return {
							...v,
							value: compact(~BigInt(v.value))
						};
						if (!integerBits(v.type.kind)) fail("Bitwise complement requires integer.", n, "TYPE");
						return {
							...this.convert(this.number(~BigInt(v.value), v.type), v.type, n, !!v.constexpr),
							literal: v.literal,
							constexpr: v.constexpr
						};
					}
					if (!numeric(v.value)) fail("Unary arithmetic requires a number.", n, "TYPE");
					if (v.fraction && v.constexpr) return {
						...v,
						value: n.op === "-" ? -v.value : v.value,
						fraction: fraction(n.op === "-" ? -v.fraction.n : v.fraction.n, v.fraction.d)
					};
					return {
						...this.convert(this.number(n.op === "-" ? -v.value : v.value, v.type), v.type, n, !!v.constexpr),
						literal: v.literal,
						constexpr: v.constexpr
					};
				}
				case "index": {
					const v = yield* this.expression(n.value, env, task);
					if (v.type.kind === "function" && v.node.typeParams?.length) {
						const types = [];
						for (const item of n.indices || [n.index]) {
							const type = yield* this.expression(item, env, task);
							if (type.type.kind === "type") types.push(type.target);
							else if (type.type.kind === "builtin" && BASIC.has(type.name)) types.push({ kind: type.name });
							else fail("Expected type argument.", item, "TYPE");
						}
						return {
							...v,
							typeArgs: types
						};
					}
					const index = yield* this.expression(n.index, env, task);
					if (v.type.kind === "map") {
						if (v.object) this.race?.access(task.id, v.object.id, false, n);
						const key = this.mapKey(v, index, n);
						return v.object?.entries.get(key)?.cell.value || this.zero(v.type.elem);
					}
					if (v.type.kind === "string") {
						const bytes = this.bytes(v.value), i = this.integer(index, n);
						if (i < 0 || i >= bytes.length) fail("panic: runtime error: index out of range [" + i + "] with length " + bytes.length, n);
						return val("byte", bytes[i]);
					}
					const cell = this.element(v, this.integer(index, n), n);
					this.race?.access(task.id, cell.id, false, n);
					return cell.value;
				}
				case "slice": {
					const v = yield* this.expression(n.value, env, task), kind = v.type.kind;
					if (![
						"slice",
						"array",
						"string"
					].includes(kind)) fail("Cannot slice this value.", n, "TYPE");
					const len = kind === "slice" ? v.len : kind === "array" ? v.type.size : this.bytes(v.value).length, cap = kind === "slice" ? v.cap : len;
					const lo = n.low ? this.integer(yield* this.expression(n.low, env, task), n) : 0, hi = n.high ? this.integer(yield* this.expression(n.high, env, task), n) : len, max = n.max ? this.integer(yield* this.expression(n.max, env, task), n) : cap;
					if (lo < 0 || hi < lo || max < hi || max > cap) fail("panic: slice bounds out of range", n);
					if (kind === "string") {
						if (n.max) fail("Three-index slicing of strings is invalid.", n, "TYPE");
						const bytes = this.bytes(v.value).slice(lo, hi);
						return val("string", String.fromCharCode(...bytes));
					}
					return {
						type: {
							kind: "slice",
							elem: v.type.elem
						},
						object: v.object,
						offset: (v.offset || 0) + lo,
						len: hi - lo,
						cap: max - lo
					};
				}
				case "composite": {
					const t = n.type;
					if (t.kind === "struct") {
						const v = this.zero(t), seen = /* @__PURE__ */ new Set();
						for (let i = 0; i < n.items.length; i++) {
							const item = n.items[i], keyed = Array.isArray(item), index = keyed ? t.fields.findIndex((field) => field.name === item[0].name) : i;
							if (index < 0 || index >= t.fields.length) fail("Unknown or excess struct field.", n, "TYPE");
							if (seen.has(index)) fail("Duplicate struct field.", n, "TYPE");
							seen.add(index);
							v.object.cells[index].value = this.copy(this.assignable(yield* this.expression(keyed ? item[1] : item, env, task), t.fields[index].type, n));
						}
						return v;
					}
					if (t.kind === "map") {
						const v = {
							type: t,
							object: this.object("map", [], { entries: /* @__PURE__ */ new Map() })
						};
						for (const [k, x] of n.items) {
							const key = yield* this.expression(k, env, task), value = this.copy(this.assignable(yield* this.expression(x, env, task), t.elem, x));
							const encoded = this.mapKey(v, key, n);
							if (v.object.entries.has(encoded)) fail("Duplicate map literal key.", k, "TYPE");
							v.object.entries.set(encoded, {
								key,
								cell: this.cell(value)
							});
						}
						return v;
					}
					const values = [];
					for (const x of n.items) values.push(this.copy(this.assignable(yield* this.expression(x, env, task), t.elem, x)));
					const size = t.kind === "array" ? this.size(t.size) : values.length;
					if (values.length > size) fail("Too many array literal values.", n, "TYPE");
					while (values.length < size) values.push(this.zero(t.elem));
					return {
						type: t,
						object: this.object("array", values),
						offset: 0,
						len: size,
						cap: size
					};
				}
				case "call": {
					if (n.callee.kind === "select" && n.callee.value.kind === "name" && n.callee.value.name === "unsafe" && [
						"Sizeof",
						"Alignof",
						"Offsetof"
					].includes(n.callee.name)) {
						if (!this.imports.has("unsafe")) fail("undefined: unsafe", n, "TYPE");
						if (n.args.length !== 1) fail("Measurement requires one argument.", n, "TYPE");
						const arg = n.args[0], type = this.measuredType(arg, env), layout = this.layout(type);
						let value = n.callee.name === "Sizeof" ? layout.size : layout.align;
						if (n.callee.name === "Offsetof") {
							if (arg.kind !== "select") fail("Offsetof needs a field selector.", n, "TYPE");
							let owner = this.measuredType(arg.value, env);
							if (owner.kind === "pointer") owner = owner.elem;
							value = this.layout(owner).offsets[owner.fields.findIndex((field) => field.name === arg.name)];
						}
						return {
							...val("uintptr", value),
							literal: false,
							constexpr: true
						};
					}
					const target = yield* this.expression(n.callee, env, task), args = [];
					for (const x of n.args) {
						const value = this.copy(yield* this.expression(x, env, task));
						if (n.args.length === 1 && value.type.kind === "tuple") args.push(...value.values);
						else args.push(value);
					}
					if (n.spread) {
						const last = args.pop();
						if (last?.type.kind === "string" && target.name === "append" && args[0]?.type.kind === "slice" && ["byte", "uint8"].includes(args[0].type.elem.kind)) args.push(...this.bytes(last.value).map((byte) => val("byte", byte)));
						else {
							if (last?.type.kind !== "slice") fail("... requires a slice.", n, "TYPE");
							args.push(...last.object?.cells.slice(last.offset, last.offset + last.len).map((c) => c.value) || []);
						}
					}
					if (n.spread && target.type.kind === "function" && !target.node.params.at(-1)?.variadic) fail("cannot use ... in call to non-variadic function", n, "TYPE");
					return yield* this.call(target, args, task, n);
				}
				default: fail("Unsupported expression.", n, "UNSUPPORTED");
			}
		}
		constantExpression(n, env) {
			if (n.kind === "literal") return true;
			if (n.kind === "name") return n.name === "true" || n.name === "false" || n.name === "iota" && this.constantIndex !== void 0 || !!env.find(n.name)?.constant;
			if (n.kind === "binary") return this.constantExpression(n.left, env) && this.constantExpression(n.right, env);
			if (n.kind === "unary") return [
				"+",
				"-",
				"!",
				"^"
			].includes(n.op) && this.constantExpression(n.value, env);
			if (n.kind === "call" && n.callee.kind === "select" && n.callee.value.name === "unsafe" && [
				"Sizeof",
				"Alignof",
				"Offsetof"
			].includes(n.callee.name)) return true;
			if (n.kind === "call" && n.callee.kind === "name" && (BASIC.has(n.callee.name) || n.callee.name === "len")) return n.args.every((x) => this.constantExpression(x, env));
			return false;
		}
		bytes(s) {
			return Array.from(s, (c) => c.charCodeAt(0));
		}
		element(v, i, node) {
			if (!["array", "slice"].includes(v.type.kind)) fail("Indexing requires an array, slice, map or string.", node, "TYPE");
			const len = v.type.kind === "array" ? v.type.size : v.len;
			if (i < 0 || i >= len) fail("panic: runtime error: index out of range [" + i + "] with length " + len, node);
			return v.object.cells[(v.offset || 0) + i];
		}
		mapKey(v, k, node) {
			k = this.assignable(k, v.type.key, node);
			const encode = (value) => {
				if (["array", "struct"].includes(value.type.kind)) return [typeName(value.type), value.object.cells.map((cell) => encode(cell.value))];
				if (![
					"string",
					"bool",
					"int",
					"rune",
					"byte",
					"int8",
					"int16",
					"int32",
					"int64",
					"uint",
					"uintptr",
					"uint8",
					"uint16",
					"uint32",
					"uint64",
					"float32",
					"float64"
				].includes(value.type.kind)) fail("invalid map key type " + typeName(value.type), node, "TYPE");
				return [typeName(value.type), String(value.value)];
			};
			return JSON.stringify(encode(k));
		}
		satisfies(type, target) {
			if (type.kind === "errorvalue" && target.kind === "interface") return target.methods.every((method) => method.name === "Error" && method.params.length === 0 && method.returns.length === 1 && method.returns[0].kind === "string");
			if (target.kind !== "interface") return sameType(type, target);
			return target.methods.every((required) => {
				const found = methodOf(type, required.name, this.program.functions);
				if (!found || found.needsPointer) return false;
				if (found.builtin) return true;
				const fn = methodSignature(found);
				return !!fn && fn.params.length === required.params.length && fn.params.every((param, i) => sameType(param.type, required.params[i].type)) && fn.returns.length === required.returns.length && fn.returns.every((result, i) => sameType(result, required.returns[i]));
			});
		}
		assertion(value, target, node, comma) {
			if (value.type.kind !== "interface") fail("Type assertion requires an interface value.", node, "TYPE");
			const dynamic = value.dynamic, ok = !!dynamic && this.satisfies(dynamic.type, target);
			if (!ok && !comma) fail("panic: interface conversion: " + typeName(value.type) + " is " + (dynamic ? typeName(dynamic.type) : "nil") + ", not " + typeName(target), node);
			return {
				value: ok ? target.kind === "interface" ? this.assignable(dynamic, target, node) : this.copy(dynamic) : this.zero(target),
				ok
			};
		}
		layout(type) {
			const align = (n, a) => Math.ceil(n / a) * a;
			if (type.kind === "struct") {
				let size = 0, alignment = 1;
				const offsets = [];
				for (const field of type.fields) {
					const item = this.layout(field.type);
					size = align(size, item.align);
					offsets.push(size);
					size += item.size;
					alignment = Math.max(alignment, item.align);
				}
				return {
					size: align(size, alignment),
					align: alignment,
					offsets
				};
			}
			if (type.kind === "array") {
				const item = this.layout(type.elem);
				return {
					size: item.size * type.size,
					align: item.align
				};
			}
			if (type.kind === "slice") return {
				size: 24,
				align: 8
			};
			if (type.kind === "string") return {
				size: 16,
				align: 8
			};
			if (type.kind === "bool") return {
				size: 1,
				align: 1
			};
			const bits = integerBits(type.kind) || {
				"float32": 32,
				"float64": 64
			}[type.kind];
			if (bits) return {
				size: bits / 8,
				align: bits / 8
			};
			if ([
				"pointer",
				"map",
				"channel",
				"function"
			].includes(type.kind)) return {
				size: 8,
				align: 8
			};
			fail("not supported in gothik yet: size of " + typeName(type), this.location, "UNSUPPORTED");
		}
		measuredType(node, env) {
			if (node.kind === "name") {
				const value = env.find(node.name)?.value;
				if (value) return value.type;
			}
			if (node.kind === "literal") return { kind: node.type };
			if (node.kind === "composite" || node.kind === "type") return node.type;
			if (node.kind === "select") {
				let type = this.measuredType(node.value, env);
				if (type.kind === "pointer") type = type.elem;
				const field = type.fields?.find((f) => f.name === node.name);
				if (field) return field.type;
			}
			if (node.kind === "call" && node.callee.kind === "name") {
				if (BASIC.has(node.callee.name)) return { kind: node.callee.name };
				const fn = env.find(node.callee.name)?.value?.node;
				if (fn?.returns.length === 1) return fn.returns[0];
			}
			fail("not supported in gothik yet: measuring this expression", node, "UNSUPPORTED");
		}
		goType(type) {
			if (type.name) return type.name.includes(".") || type.name === "error" ? type.name : "main." + type.name;
			const go = (t) => this.goType(t);
			switch (type.kind) {
				case "pointer": return "*" + go(type.elem);
				case "slice": return "[]" + go(type.elem);
				case "array": return "[" + type.size + "]" + go(type.elem);
				case "map": return "map[" + go(type.key) + "]" + go(type.elem);
				case "channel": return (type.direction === "receive" ? "<-chan " : type.direction === "send" ? "chan<- " : "chan ") + go(type.elem);
				case "rune": return "int32";
				case "byte": return "uint8";
				case "struct": return type.fields.length ? "struct { " + type.fields.map((f) => (f.embedded ? "" : f.name + " ") + go(f.type)).join("; ") + " }" : "struct {}";
				case "interface": return type.methods.length ? "interface { " + type.methods.map((m) => m.name + go({
					kind: "function",
					params: m.params,
					returns: m.returns
				}).slice(4)).join("; ") + " }" : "interface {}";
				case "function": {
					const results = type.returns.map(go);
					return "func(" + type.params.map((p) => p.variadic ? "..." + go(p.type.elem) : go(p.type)).join(", ") + ")" + (results.length === 1 ? " " + results[0] : results.length ? " (" + results.join(", ") + ")" : "");
				}
			}
			return typeName(type);
		}
		quoteRune(cp, quote) {
			if (cp === quote || cp === 92) return "\\" + String.fromCharCode(cp);
			const escapes = {
				7: "\\a",
				8: "\\b",
				12: "\\f",
				10: "\\n",
				13: "\\r",
				9: "\\t",
				11: "\\v"
			};
			if (escapes[cp]) return escapes[cp];
			if (cp < 32 || cp === 127) return "\\x" + cp.toString(16).padStart(2, "0");
			if (cp < 0 || cp > 1114111 || cp >= 55296 && cp <= 57343) return "\\ufffd";
			const char = String.fromCodePoint(cp);
			if (cp < 127 || /[\p{L}\p{M}\p{N}\p{P}\p{S}]/u.test(char)) return char;
			return cp < 65536 ? "\\u" + cp.toString(16).padStart(4, "0") : "\\U" + cp.toString(16).padStart(8, "0");
		}
		quoteString(value) {
			let quoted = "\"";
			for (const rune of decodeBytes(value).runes) if (rune.cp === 65533 && rune.size === 1) quoted += "\\x" + value.charCodeAt(rune.offset).toString(16).padStart(2, "0");
			else quoted += this.quoteRune(rune.cp, 34);
			return quoted + "\"";
		}
		address(value) {
			const k = value.type.kind;
			if (k === "pointer") return value.cell ? this.text(value) : null;
			if (k === "function") return value.node || value.host ? "0x" + (4694016 + ((value.node?.line || 0) + 1) * 32).toString(16) : null;
			return value.object ? "0x" + (8192 + Number(String(value.object.id).slice(1)) * 64).toString(16) : null;
		}
		compareKeys(a, b) {
			if (a.type.kind === "interface" || b.type.kind === "interface") {
				const x = a.dynamic || a, y = b.dynamic || b;
				if (!a.dynamic || !b.dynamic) return (a.dynamic ? 1 : 0) - (b.dynamic ? 1 : 0);
				const tx = this.goType(x.type), ty = this.goType(y.type);
				return tx < ty ? -1 : tx > ty ? 1 : this.compareKeys(x, y);
			}
			const k = a.type.kind;
			if (k === "bool") return Number(a.value) - Number(b.value);
			if (k === "struct" || k === "array") {
				for (let i = 0; i < a.object.cells.length; i++) {
					const c = this.compareKeys(a.object.cells[i].value, b.object.cells[i].value);
					if (c) return c;
				}
				return 0;
			}
			if (k === "pointer" || k === "channel") {
				const x = this.address(a) || "", y = this.address(b) || "";
				return x.length - y.length || (x < y ? -1 : x > y ? 1 : 0);
			}
			if (k === "string") return a.value < b.value ? -1 : a.value > b.value ? 1 : 0;
			const x = a.value, y = b.value;
			if (Number.isNaN(x)) return Number.isNaN(y) ? 0 : -1;
			if (Number.isNaN(y)) return 1;
			return x < y ? -1 : x > y ? 1 : 0;
		}
		formatValue(input, verb, flags, width, precision, node, depth = 0) {
			const sharp = flags.includes("#"), plus = flags.includes("+"), sharpV = sharp && verb === "v", plusV = plus && verb === "v", pad = (text) => {
				const padding = Math.max(0, width - [...text].length);
				return flags.includes("-") ? text + " ".repeat(padding) : " ".repeat(padding) + text;
			};
			if (input.type.kind === "interface" && !input.dynamic) return depth ? sharpV ? this.goType(input.type) + "(nil)" : "<nil>" : verb === "T" || verb === "v" ? pad("<nil>") : "%!" + verb + "(<nil>)";
			let value = input.type.kind === "interface" ? input.dynamic : input;
			if (value.type.kind === "nil") return verb === "T" || verb === "v" ? pad("<nil>") : "%!" + verb + "(<nil>)";
			if (verb === "T") return pad(this.goType(value.type));
			if ([
				"s",
				"q",
				"x",
				"X"
			].includes(verb) && value.type.kind === "slice" && ["byte", "uint8"].includes(value.type.elem.kind)) value = val("string", String.fromCharCode(...this.items(value).map((item) => item.value)));
			const kind = value.type.kind, each = (item) => this.formatValue(item, verb, flags, width, precision, node, depth + 1);
			if (verb !== "p") {
				if (kind === "pointer" && depth === 0 && value.cell && [
					"struct",
					"array",
					"slice",
					"map"
				].includes(value.cell.value.type.kind)) return "&" + each(value.cell.value);
				if (kind === "struct") {
					const parts = value.type.fields.map((field, i) => (plusV || sharpV ? field.name + ":" : "") + each(value.object.cells[i].value));
					return sharpV ? this.goType(value.type) + "{" + parts.join(", ") + "}" : "{" + parts.join(" ") + "}";
				}
				if (kind === "slice" || kind === "array") {
					if (sharpV && kind === "slice" && !value.object) return this.goType(value.type) + "(nil)";
					const parts = this.items(value).map(each);
					return sharpV ? this.goType(value.type) + "{" + parts.join(", ") + "}" : "[" + parts.join(" ") + "]";
				}
				if (kind === "map") {
					if (sharpV && !value.object) return this.goType(value.type) + "(nil)";
					const parts = [...value.object?.entries.values() || []].sort((a, b) => this.compareKeys(a.key, b.key)).map((entry) => each(entry.key) + ":" + each(entry.cell.value));
					return sharpV ? this.goType(value.type) + "{" + parts.join(", ") + "}" : "map[" + parts.join(" ") + "]";
				}
			}
			let text, prefix = "", numericOutput = false, floating = false;
			const mismatch = () => "%!" + verb + "(" + this.goType(value.type) + "=" + this.formatValue(value, "v", "", 0, null, node) + ")";
			if (verb === "v") {
				if (kind === "string") text = sharpV ? this.quoteString(value.value) : decodeBytes(value.value).text;
				else if (integerBits(kind)) {
					numericOutput = true;
					const number = BigInt(value.value);
					if (sharpV && (kind.startsWith("uint") || kind === "byte")) text = "0x" + number.toString(16);
					else {
						if (number < 0n) prefix = "-";
						text = (number < 0n ? -number : number).toString();
					}
				} else if (["float32", "float64"].includes(kind)) {
					numericOutput = floating = true;
					text = this.text(value);
					if (text.startsWith("-")) {
						prefix = "-";
						text = text.slice(1);
					}
				} else if (kind === "pointer") text = sharpV ? "(" + this.goType(value.type) + ")(" + (value.cell ? this.text(value) : "nil") + ")" : value.cell ? this.text(value) : "<nil>";
				else if (kind === "errorvalue") text = sharpV ? this.goType(value.type) + "{s:" + this.quoteString(value.object.message) + "}" : this.text(value);
				else if (kind === "channel" || kind === "function") {
					const address = this.address(value);
					text = sharpV ? "(" + this.goType(value.type) + ")(" + (address || "nil") + ")" : address || "<nil>";
				} else text = this.text(value);
			} else if (verb === "t") text = kind === "bool" ? String(value.value) : mismatch();
			else if (verb === "s") text = kind === "string" ? decodeBytes(value.value).text : kind === "errorvalue" ? this.text(value) : mismatch();
			else if (verb === "q") {
				if (kind === "string") text = this.quoteString(value.value);
				else if (integerBits(kind)) text = "'" + this.quoteRune(Number(value.value), 39) + "'";
				else text = mismatch();
			} else if (verb === "p") {
				const address = [
					"pointer",
					"map",
					"channel",
					"slice",
					"function"
				].includes(kind) ? this.address(value) : void 0;
				text = address === void 0 ? mismatch() : address || "0x0";
			} else if (["x", "X"].includes(verb) && kind === "string") {
				let bytes = this.bytes(value.value);
				if (precision !== null) bytes = bytes.slice(0, precision);
				text = bytes.map((byte) => byte.toString(16).padStart(2, "0")).join(flags.includes(" ") ? " " : "");
				if (sharp) text = "0x" + text;
				if (verb === "X") text = text.toUpperCase();
			} else if ([
				"d",
				"x",
				"X",
				"o",
				"O",
				"b",
				"c",
				"U"
			].includes(verb) && integerBits(kind)) {
				const number = BigInt(value.value);
				if (verb === "c") text = number < 0n || number > 1114111n ? "�" : String.fromCodePoint(Number(number));
				else if (verb === "U") {
					text = "U+" + number.toString(16).toUpperCase().padStart(4, "0");
					if (sharp && number >= 32n && number <= 1114111n) text += " '" + String.fromCodePoint(Number(number)) + "'";
				} else {
					numericOutput = true;
					prefix = number < 0n ? "-" : plus ? "+" : flags.includes(" ") ? " " : "";
					const absolute = number < 0n ? -number : number, base = {
						d: 10,
						x: 16,
						X: 16,
						o: 8,
						O: 8,
						b: 2
					}[verb];
					text = absolute.toString(base);
					if (precision === 0 && number === 0n) text = "";
					if (precision !== null) text = text.padStart(precision, "0");
					if (verb === "O") prefix += "0o";
					else if (sharp && verb !== "d") prefix += verb === "x" ? "0x" : verb === "X" ? "0X" : verb === "b" ? "0b" : text.startsWith("0") ? "" : "0";
					if (verb === "X") text = text.toUpperCase();
				}
			} else if ([
				"e",
				"E",
				"f",
				"F",
				"g",
				"G"
			].includes(verb) && ["float32", "float64"].includes(kind)) {
				numericOutput = floating = true;
				const number = value.value;
				if (["g", "G"].includes(verb)) text = generalFloat(number, precision, sharp, verb === "G");
				else if (["e", "E"].includes(verb)) text = scientificFloat(number, precision ?? 6, verb === "E");
				else text = fixedFloat(number, precision ?? 6);
				if (text.startsWith("-")) {
					prefix = "-";
					text = text.slice(1);
				} else if (plus && !text.startsWith("+")) prefix = "+";
				else if (flags.includes(" ") && !text.startsWith("+")) prefix = " ";
			} else text = mismatch();
			if (precision !== null && ["s", "v"].includes(verb) && kind === "string") text = [...text].slice(0, precision).join("");
			const padding = Math.max(0, width - [...prefix + text].length);
			if (flags.includes("-")) return prefix + text + " ".repeat(padding);
			if (flags.includes("0") && numericOutput && (precision === null || floating) && !(floating && !Number.isFinite(value.value))) return prefix + "0".repeat(padding) + text;
			return " ".repeat(padding) + prefix + text;
		}
		*stringify(value, verb, sharp, task, node, depth = 0) {
			if (depth > LIMITS.displayDepth || ![
				"v",
				"s",
				"q",
				"x",
				"X"
			].includes(verb) || sharp && verb === "v") return value;
			const v = value.type.kind === "interface" ? value.dynamic : value;
			if (!v || v.type.kind === "errorvalue") return value;
			if (v.type.name === "time.Duration") return val("string", encodeBytes(this.durationString(BigInt(v.value))));
			for (const name of ["Error", "String"]) {
				const found = methodOf(v.type, name, this.program.functions);
				if (found?.fn && !found.needsPointer && !found.fn.params.length && found.fn.returns.length === 1 && found.fn.returns[0].kind === "string") {
					if (v.type.kind === "pointer" && !v.cell && (found.path.length || found.fn.receiver.type.kind !== "pointer")) return val("string", encodeBytes("<nil>"));
					if (v.type.kind === "pointer" && !v.cell) try {
						return val("string", (yield* this.callMethod(v, name, [], task, node)).value);
					} catch (error) {
						if (/^panic: runtime error: invalid memory address/.test(error.message || "")) return val("string", encodeBytes("<nil>"));
						throw error;
					}
					const result = yield* this.callMethod(v, name, [], task, node);
					return val("string", result.value);
				}
			}
			const k = v.type.kind, inner = (item) => this.stringify(item, verb, sharp, task, node, depth + 1);
			if (k === "pointer" && depth === 0 && v.cell && [
				"struct",
				"array",
				"slice",
				"map"
			].includes(v.cell.value.type.kind)) {
				const next = yield* inner(v.cell.value);
				return next === v.cell.value ? value : {
					type: v.type,
					cell: {
						id: v.cell.id,
						value: next
					}
				};
			}
			if (k === "struct") {
				let changed = false;
				const cells = [];
				for (let i = 0; i < v.type.fields.length; i++) {
					const cell = v.object.cells[i], next = /^\p{Lu}/u.test(v.type.fields[i].name) ? yield* inner(cell.value) : cell.value;
					if (next !== cell.value) changed = true;
					cells.push({
						id: cell.id,
						value: next
					});
				}
				return changed ? {
					type: v.type,
					object: {
						...v.object,
						cells
					}
				} : value;
			}
			if (k === "slice" || k === "array") {
				const items = this.items(v), next = [];
				let changed = false;
				for (const item of items) {
					const out = yield* inner(item);
					if (out !== item) changed = true;
					next.push(out);
				}
				return changed ? {
					type: v.type,
					object: {
						id: v.object.id,
						cells: next.map((item) => ({ value: item }))
					},
					offset: 0,
					len: next.length,
					cap: next.length
				} : value;
			}
			if (k === "map" && v.object) {
				const entries = /* @__PURE__ */ new Map();
				let changed = false;
				for (const [key, entry] of v.object.entries) {
					const nextKey = yield* inner(entry.key), nextValue = yield* inner(entry.cell.value);
					if (nextKey !== entry.key || nextValue !== entry.cell.value) changed = true;
					entries.set(key, {
						key: nextKey,
						cell: { value: nextValue }
					});
				}
				return changed ? {
					type: v.type,
					object: {
						id: v.object.id,
						entries
					}
				} : value;
			}
			return value;
		}
		durationString(d) {
			if (d === 0n) return "0s";
			const negative = d < 0n, u = negative ? -d : d, frac = (value, prec) => {
				const scale = 10n ** BigInt(prec), rest = (value % scale).toString().padStart(prec, "0").replace(/0+$/, "");
				return [value / scale, rest ? "." + rest : ""];
			};
			let out;
			if (u < 1000000000n) {
				const [prec, unit] = u < 1000n ? [0, "ns"] : u < 1000000n ? [3, "µs"] : [6, "ms"], [whole, fraction] = frac(u, prec);
				out = whole + fraction + unit;
			} else {
				const [seconds, fraction] = frac(u, 9);
				out = seconds % 60n + fraction + "s";
				const minutes = seconds / 60n;
				if (minutes > 0n) {
					out = minutes % 60n + "m" + out;
					const hours = minutes / 60n;
					if (hours > 0n) out = hours + "h" + out;
				}
			}
			return (negative ? "-" : "") + out;
		}
		*format(format, args, node, task, wrapping = false) {
			let index = 0, previous = 0, text = "", causes = [];
			for (const match of format.matchAll(/%([#+\- 0]*)(\*|\d+)?(?:\.(\*|\d*))?([%A-Za-z])/g)) {
				text += decodeBytes(format.slice(previous, match.index)).text;
				previous = match.index + match[0].length;
				let [, flags, widthText, precisionText, verb] = match, width = widthText === "*" ? Number(args[index++]?.value) : Number(widthText || 0), precision = precisionText === void 0 ? null : precisionText === "*" ? Number(args[index++]?.value) : Number(precisionText || 0);
				if (width < 0) {
					flags += "-";
					width = -width;
				}
				if (precision !== null && precision < 0) precision = null;
				if (!Number.isInteger(width) || width > LIMITS.output || precision !== null && (!Number.isInteger(precision) || precision > LIMITS.formatPrecision)) fail("Format width/precision exceeds the simulation budget.", node, "LIMIT");
				if (verb === "%") {
					text += "%";
					continue;
				}
				const value = args[index++];
				if (!value) {
					text += "%!" + verb + "(MISSING)";
					continue;
				}
				if (verb === "w" && wrapping) {
					const concrete = this.errorDynamic(value);
					if (concrete && this.satisfies(concrete.type, this.errorType())) {
						causes.push(value);
						verb = "v";
					}
				}
				text += this.formatValue(yield* this.stringify(value, verb, flags.includes("#"), task, node), verb, flags, width, precision, node);
			}
			text += decodeBytes(format.slice(previous)).text.replace(/%$/, "%!(NOVERB)");
			if (index < args.length) text += "%!(EXTRA " + args.slice(index).map((value) => {
				const concrete = value.type.kind === "interface" ? value.dynamic : value;
				return !concrete || concrete.type.kind === "nil" ? "<nil>" : this.goType(concrete.type) + "=" + this.formatValue(concrete, "v", "", 0, null, node);
			}).join(", ") + ")";
			return {
				text,
				causes
			};
		}
		promotedSelect(base, path, n) {
			let chain = {
				kind: "precomputed",
				value: base,
				line: n.line,
				col: n.col
			};
			for (const name of path) chain = {
				kind: "select",
				value: chain,
				name,
				line: n.line,
				col: n.col
			};
			return {
				kind: "select",
				value: chain,
				name: n.name,
				line: n.line,
				col: n.col
			};
		}
		hostFunction(type, host, name = "func") {
			return {
				type,
				node: {
					kind: "function",
					name,
					params: type.params.map((param) => ({
						name: "_",
						type: param.type,
						variadic: !!param.variadic
					})),
					returns: type.returns,
					resultNames: [],
					typeParams: [],
					body: {
						kind: "block",
						body: []
					},
					line: this.location.line || 0,
					col: this.location.col || 0
				},
				env: this.global,
				host: host.bind(this)
			};
		}
		*callMethod(value, name, args, task, node) {
			const method = yield* this.expression({
				kind: "select",
				value: {
					kind: "precomputed",
					value
				},
				name,
				line: node.line,
				col: node.col
			}, this.global, task);
			return yield* this.call(method, args, task, node);
		}
		methodExpression(receiverType, n) {
			const found = methodOf(receiverType, n.name, this.program.functions);
			if (!found?.fn || found.needsPointer) fail("invalid method expression " + typeName(receiverType) + "." + n.name, n, "TYPE");
			const signature = methodSignature(found), type = {
				kind: "function",
				params: [{ type: receiverType }, ...signature.params.map((param) => ({
					type: param.type,
					variadic: param.variadic
				}))],
				returns: signature.returns
			};
			return this.hostFunction(type, function* (args, task, node) {
				return yield* this.callMethod(args[0], n.name, args.slice(1), task, node);
			}, typeName(receiverType) + "." + n.name);
		}
		sentinel(message) {
			this.sentinels ?? (this.sentinels = /* @__PURE__ */ new Map());
			if (!this.sentinels.has(message)) this.sentinels.set(message, this.errorValue(encodeBytes(message)));
			return this.sentinels.get(message);
		}
		packageMember(pkg, name) {
			if (pkg === "math") {
				if (Object.hasOwn(MATH_CONSTANTS, name)) {
					const exact = decimalFraction(MATH_CONSTANTS[name]);
					return {
						type: { kind: "float64" },
						value: rationalFloat(exact),
						fraction: exact,
						literal: true,
						constexpr: true
					};
				}
				const bits = /^(Max|Min)(Int|Uint)(8|16|32|64)?$/.exec(name);
				if (bits && !(bits[1] === "Min" && bits[2] === "Uint")) {
					const size = BigInt(bits[3] || 64), value = bits[2] === "Uint" ? (1n << size) - 1n : bits[1] === "Max" ? (1n << size - 1n) - 1n : -(1n << size - 1n);
					return {
						type: { kind: "int" },
						value: compact(value),
						literal: true,
						constexpr: true
					};
				}
			}
			if (pkg === "os" && (name === "Stdout" || name === "Stderr")) return {
				type: {
					kind: "writer",
					name: "*os.File"
				},
				stream: name.toLowerCase()
			};
			if (pkg === "strconv" && (name === "ErrSyntax" || name === "ErrRange")) return this.sentinel(name === "ErrSyntax" ? "invalid syntax" : "value out of range");
			return null;
		}
		owns(error, n, control) {
			return error.control === control && (!error.label || error.label === n.label);
		}
		frameOf(env, task) {
			for (let i = task.frames.length - 1; i >= 0; i--) for (let e = env; e; e = e.parent) if (e === task.frames[i].scope) return task.frames[i];
			return task.frames.at(-1);
		}
		*run(list, env, task) {
			const marks = [];
			for (let i = 0; i < list.length; i++) {
				marks[i] = env.vars.size;
				try {
					yield* this.statement(list[i], env, task);
				} catch (error) {
					if (error.control !== "goto") throw error;
					const j = list.findIndex((item) => item.kind === "labeled" && item.label === error.label);
					if (j < 0) throw error;
					if (marks[j] !== void 0) for (const name of [...env.vars.keys()].slice(marks[j])) env.vars.delete(name);
					i = j - 1;
				}
			}
		}
		*preemptPoint(n, task) {
			if (!this.preempt || (task.ran || 0) < this.preempt || !this.tasks.some((t) => t !== task && t.state === "runnable")) return;
			task.ran = 0;
			yield {
				node: n,
				title: "Preempted between the read and the write; another goroutine may run first.",
				kind: "preempt"
			};
		}
		*rangeFunc(n, seq, env, task) {
			const yieldType = seq.type.params?.[0]?.type;
			if (seq.type.params?.length !== 1 || yieldType?.kind !== "function" || seq.type.returns.length || yieldType.returns.length !== 1 || yieldType.returns[0].kind !== "bool") fail("cannot range over " + this.goType(seq.type), n, "TYPE");
			if (n.left.length > yieldType.params.length) fail("range over " + this.goType(seq.type) + " permits only " + yieldType.params.length + " iteration variable(s)", n, "TYPE");
			if (!seq.node && !seq.host) fail("panic: runtime error: invalid memory address or nil pointer dereference", n);
			const state = {
				done: false,
				pending: null
			};
			const body = function* (args) {
				if (state.done) fail("panic: runtime error: range function continued iteration after function for loop body returned false", n);
				const inner = new Environment(env);
				for (let i = 0; i < n.left.length; i++) {
					const lhs = n.left[i];
					if (lhs.kind === "name" && lhs.name === "_") continue;
					if (n.op === ":=") this.declare(inner, lhs.name, args[i], n);
					else {
						const c = yield* this.reference(lhs, env, task);
						if (c.mapEntry) c.set(args[i]);
						else this.write(c, args[i], n);
					}
				}
				task.scope = inner;
				yield {
					node: n,
					title: "Run the loop body for the next yielded value.",
					kind: "loop"
				};
				try {
					yield* this.statement(n.body, inner, task);
				} catch (error) {
					if (this.owns(error, n, "continue")) return val("bool", true);
					if (!error.control) throw error;
					state.done = true;
					if (!this.owns(error, n, "break")) state.pending = error;
					return val("bool", false);
				}
				return val("bool", true);
			};
			yield* this.call(seq, [this.hostFunction(yieldType, body, "yield")], task, n);
			state.done = true;
			if (state.pending) throw state.pending;
		}
		errorType() {
			return {
				kind: "interface",
				name: "error",
				methods: [{
					name: "Error",
					params: [],
					returns: [{ kind: "string" }]
				}]
			};
		}
		errorValue(message, causes = [], name = "*errors.errorString") {
			return this.assignable({
				type: {
					kind: "errorvalue",
					name
				},
				object: this.object("error", [], {
					message,
					causes
				})
			}, this.errorType(), this.location);
		}
		errorDynamic(value) {
			return value.type.kind === "interface" ? value.dynamic : value.type.kind === "nil" ? null : value;
		}
		*errorFind(value, predicate, task, n, depth = 0) {
			const dynamic = this.errorDynamic(value);
			if (!dynamic || depth > 32) return null;
			if (yield* predicate(dynamic)) return dynamic;
			let causes = dynamic.type.kind === "errorvalue" ? dynamic.object.causes || [] : [];
			if (dynamic.type.kind !== "errorvalue") {
				const found = methodOf(dynamic.type, "Unwrap", this.program.functions);
				if (found?.fn && !found.needsPointer && !found.fn.params.length && found.fn.returns.length === 1) {
					const result = yield* this.callMethod(dynamic, "Unwrap", [], task, n);
					causes = result.type.kind === "slice" ? this.items(result) : [result];
				}
			}
			for (const cause of causes) {
				const hit = yield* this.errorFind(cause, predicate, task, n, depth + 1);
				if (hit) return hit;
			}
			return null;
		}
		*reference(n, env, task) {
			if (n.kind === "select") {
				let v = yield* this.expression(n.value, env, task);
				if (v.type.kind === "pointer") {
					if (!v.cell) fail("panic: runtime error: invalid memory address or nil pointer dereference", n);
					v = v.cell.value;
				}
				if (v.type.kind === "struct") {
					const index = v.type.fields.findIndex((field) => field.name === n.name);
					if (index >= 0) return v.object.cells[index];
					const promoted = promote(v.type, n.name, this.program.functions);
					if (promoted) return yield* this.reference(this.promotedSelect(v, promoted.path, n), env, task);
				}
				fail("Field is not addressable.", n, "TYPE");
			}
			if (n.kind === "precomputed") return this.cell(n.value);
			if (n.kind === "name") {
				const c = env.find(n.name);
				if (!c) fail("Undefined name: " + n.name, n, "TYPE");
				return c;
			}
			if (n.kind === "unary" && n.op === "*") {
				const p = yield* this.expression(n.value, env, task);
				if (p.type.kind !== "pointer") fail("Cannot dereference a non-pointer.", n, "TYPE");
				if (!p.cell) fail("panic: runtime error: invalid memory address or nil pointer dereference", n);
				return p.cell;
			}
			if (n.kind === "index") {
				const v = yield* this.expression(n.value, env, task), i = yield* this.expression(n.index, env, task);
				if (v.type.kind === "map") {
					if (!v.object) fail("panic: assignment to entry in nil map", n);
					const key = this.mapKey(v, i, n);
					return {
						mapEntry: true,
						value: v.object.entries.get(key)?.cell.value || this.zero(v.type.elem),
						get: () => v.object.entries.get(key)?.cell.value || this.zero(v.type.elem),
						set: (value) => {
							this.race?.access(task.id, v.object.id, true, n);
							if (!v.object.entries.has(key) && v.object.entries.size >= LIMITS.elements) fail("Map size limit reached.", n, "LIMIT");
							v.object.entries.set(key, {
								key: i,
								cell: this.cell(this.copy(this.assignable(value, v.type.elem, n)))
							});
						}
					};
				}
				return this.element(v, this.integer(i, n), n);
			}
			if (n.kind === "composite") return this.object("scalar", [yield* this.expression(n, env, task)]).cells[0];
			fail("Assignment target is not addressable.", n, "TYPE");
		}
		*values(list, env, task, wanted = 0) {
			if (list.length === 1 && wanted === 2 && list[0].kind === "assert") {
				const node = list[0], result = this.assertion(yield* this.expression(node.value, env, task), node.target, node, true);
				return [result.value, val("bool", result.ok)];
			}
			const out = [];
			for (const n of list) {
				if (list.length === 1 && wanted === 2 && n.kind === "index") {
					const v = yield* this.expression(n.value, env, task);
					if (v.type.kind === "map") {
						const key = yield* this.expression(n.index, env, task), entry = v.object?.entries.get(this.mapKey(v, key, n));
						return [entry?.cell.value || this.zero(v.type.elem), val("bool", !!entry)];
					}
				}
				if (list.length === 1 && wanted === 2 && n.kind === "unary" && n.op === "<-") {
					const v = yield* this.expression(n.value, env, task);
					if (v.type.direction === "send") fail("cannot receive from send-only channel", n, "TYPE");
					if (v.type.kind !== "channel") fail("Receive needs a channel.", n, "TYPE");
					const r = yield {
						block: "receive",
						channel: v.object,
						node: n
					};
					return [r.value, val("bool", r.ok)];
				}
				const v = yield* this.expression(n, env, task);
				if (v.type.kind === "tuple") out.push(...v.values.map((x) => this.copy(x)));
				else out.push(this.copy(v));
			}
			return out;
		}
		*statement(n, env, task) {
			this.tick(n);
			if (this.preempt) task.ran = (task.ran || 0) + 1;
			task.scope = env;
			if (this.gcDue && this.gcSafe(task)) yield* this.collect(n);
			switch (n.kind) {
				case "block": {
					const inner = new Environment(env);
					task.scope = inner;
					try {
						yield* this.run(n.body, inner, task);
					} finally {
						task.scope = env;
					}
					return;
				}
				case "labeled":
					yield* this.statement(n.body, env, task);
					return;
				case "goto":
					yield {
						node: n,
						title: "Jump to label " + n.label + ".",
						kind: "branch"
					};
					throw {
						control: "goto",
						label: n.label
					};
				case "typedecl":
					env.vars.set(n.name, this.cell({
						type: { kind: "type" },
						target: n.type
					}, true));
					return;
				case "typeswitch": {
					const inner = new Environment(env);
					if (n.init) yield* this.statement(n.init, inner, task);
					const subject = yield* this.expression(n.value, inner, task);
					if (subject.type.kind !== "interface") fail("cannot use a type switch on a non-interface value", n, "TYPE");
					const dynamic = subject.dynamic;
					let chosen = -1, otherwise = -1;
					for (let i = 0; i < n.cases.length && chosen < 0; i++) {
						const item = n.cases[i];
						if (item.default) otherwise = i;
						else if (item.types.some((type) => type === null ? !dynamic : !!dynamic && this.satisfies(dynamic.type, type))) chosen = i;
					}
					if (chosen < 0) chosen = otherwise;
					if (chosen >= 0) {
						const item = n.cases[chosen], block = new Environment(inner), single = item.types.length === 1 ? item.types[0] : null;
						if (n.bind && n.bind !== "_") this.declare(block, n.bind, single ? single.kind === "interface" ? this.assignable(dynamic, single, n) : this.copy(dynamic) : subject, n);
						try {
							yield* this.run(item.body, block, task);
						} catch (error) {
							if (!this.owns(error, n, "break")) throw error;
						}
					}
					task.scope = env;
					return;
				}
				case "declaregroup":
					for (const item of n.items) yield* this.statement(item, env, task);
					break;
				case "declare": {
					if (n.constant) this.constantIndex = n.iota;
					if (n.constant && n.values.some((x) => !this.constantExpression(x, env))) fail("Constant initializer is not a supported constant expression.", n, "TYPE");
					const values = n.values.length ? yield* this.values(n.values, env, task, n.names.length) : n.names.map(() => this.zero(n.type));
					if (values.length !== n.names.length) fail("Assignment count mismatch.", n, "TYPE");
					if (n.constant) values.forEach((v) => {
						v.constexpr = true;
					});
					if (n.values.length && values.some((v) => [
						"waitgroup",
						"mutex",
						"rwmutex",
						"once",
						"cond",
						"atomic"
					].includes(v.type.kind))) fail("Copying synchronization values is not supported. Use a pointer instead.", n, "UNSUPPORTED");
					n.names.forEach((name, i) => this.declare(env, name, n.type ? this.assignable(values[i], n.type, n) : values[i], n, n.constant));
					if (n.constant) this.constantIndex = void 0;
					break;
				}
				case "assign": {
					if (n.op !== ":=" && n.op !== "=" && n.left.length !== 1) fail("Compound assignment needs one target.", n, "TYPE");
					if (n.right.some((x) => x.kind === "name" && env.find(x.name)?.value.type.kind === "waitgroup")) fail("Copying synchronization values is not supported. Use a pointer instead.", n, "UNSUPPORTED");
					if (n.op === ":=" && n.left.some((x) => x.kind !== "name")) fail("Short declaration needs names.", n, "TYPE");
					const names = n.left.filter((x) => x.kind === "name" && x.name !== "_").map((x) => x.name);
					if (n.op === ":=" && new Set(names).size !== names.length) fail("Repeated name in short declaration.", n, "TYPE");
					if (n.op === ":=" && !names.some((name) => !env.vars.has(name))) fail("No new variables on left side of :=.", n, "TYPE");
					const refs = [];
					if (n.op !== ":=") for (const x of n.left) refs.push(x.kind === "name" && x.name === "_" ? null : yield* this.reference(x, env, task));
					const prior = refs.map((ref) => ref ? this.copy(ref.value) : null);
					const values = (yield* this.values(n.right, env, task, n.left.length)).map((v) => this.copy(v));
					if (values.length !== n.left.length) fail("Assignment count mismatch.", n, "TYPE");
					if (n.op !== ":=") yield* this.preemptPoint(n, task);
					n.left.forEach((x, i) => {
						if (x.kind === "name" && x.name === "_") return;
						if (n.op === ":=") {
							if (env.vars.has(x.name)) this.write(env.vars.get(x.name), values[i], n);
							else this.declare(env, x.name, values[i], n);
						} else {
							const ref = refs[i], value = n.op === "=" ? values[i] : this.binary(n.op.slice(0, -1), prior[i], values[i], n);
							if (ref.mapEntry) ref.set(value);
							else this.write(ref, value, n);
						}
					});
					break;
				}
				case "increment": {
					const c = yield* this.reference(n.target, env, task);
					const v = c.mapEntry ? c.get?.() || c.value : c.value;
					const next = this.binary(n.op === "++" ? "+" : "-", v, {
						...val("int", 1),
						literal: true
					}, n);
					yield* this.preemptPoint(n, task);
					if (c.mapEntry) c.set(next);
					else this.write(c, next, n);
					break;
				}
				case "expression":
					if (n.value.kind !== "call" && !(n.value.kind === "unary" && n.value.op === "<-")) fail("Expression is not a statement.", n, "TYPE");
					yield* this.expression(n.value, env, task);
					break;
				case "if": {
					const inner = new Environment(env);
					if (n.init) yield* this.statement(n.init, inner, task);
					const condition = this.bool(yield* this.expression(n.condition, inner, task), n);
					yield {
						node: n,
						title: "Choose the " + (condition ? "true" : "false") + " branch.",
						kind: "branch"
					};
					if (condition) yield* this.statement(n.yes, inner, task);
					else if (n.no) yield* this.statement(n.no, inner, task);
					return;
				}
				case "selectstmt": {
					const descriptors = [];
					let fallback = -1;
					for (let i = 0; i < n.cases.length; i++) {
						const item = n.cases[i], operation = item.operation;
						if (item.default) {
							fallback = i;
							continue;
						}
						if (operation.kind === "send") {
							const channel = yield* this.expression(operation.channel, env, task), value = yield* this.expression(operation.value, env, task);
							if (channel.type.kind !== "channel" || channel.type.direction === "receive") fail("invalid select send", n, "TYPE");
							descriptors.push({
								index: i,
								kind: "send",
								channel: channel.object,
								value: this.copy(this.assignable(value, channel.type.elem, n))
							});
						} else {
							const receive = operation.kind === "assign" ? operation.right[0] : operation.value;
							if (!receive || receive.kind !== "unary" || receive.op !== "<-") fail("select case must send or receive", n, "TYPE");
							const channel = yield* this.expression(receive.value, env, task);
							if (channel.type.kind !== "channel" || channel.type.direction === "send") fail("invalid select receive", n, "TYPE");
							descriptors.push({
								index: i,
								kind: "receive",
								channel: channel.object
							});
						}
					}
					let ready;
					while (!(ready = descriptors.filter((descriptor) => this.selectReady(descriptor, task))).length && fallback < 0) yield {
						block: "select",
						descriptors,
						node: n
					};
					task.selection = null;
					const chosen = ready.length ? ready[this.random() % ready.length] : null, index = chosen ? chosen.index : fallback, inner = new Environment(env);
					if (chosen) {
						const response = yield {
							block: chosen.kind,
							channel: chosen.channel,
							value: chosen.value,
							node: n
						};
						const operation = n.cases[index].operation;
						if (chosen.kind === "receive" && operation.kind === "assign") {
							const values = operation.left.length === 2 ? [response.value, val("bool", response.ok)] : [response.value];
							yield* this.statement({
								...operation,
								right: values.map((value) => ({
									kind: "precomputed",
									value,
									line: n.line,
									col: n.col
								}))
							}, inner, task);
						}
					}
					try {
						yield* this.run(n.cases[index].body, inner, task);
					} catch (error) {
						if (!this.owns(error, n, "break")) throw error;
					}
					task.scope = env;
					return;
				}
				case "switch": {
					const inner = new Environment(env);
					if (n.init) yield* this.statement(n.init, inner, task);
					const value = n.value ? yield* this.expression(n.value, inner, task) : val("bool", true);
					let chosen = -1, otherwise = -1;
					for (let i = 0; i < n.cases.length; i++) {
						const item = n.cases[i];
						if (item.default) {
							otherwise = i;
							continue;
						}
						for (const match of item.matches) if (this.binary("==", value, yield* this.expression(match, inner, task), n).value) {
							chosen = i;
							break;
						}
						if (chosen >= 0) break;
					}
					if (chosen < 0) chosen = otherwise;
					for (let i = chosen; i >= 0 && i < n.cases.length; i++) {
						let fall = false;
						try {
							const block = new Environment(inner);
							yield* this.run(n.cases[i].body, block, task);
						} catch (error) {
							if (error.control === "fallthrough") {
								if (i === n.cases.length - 1) fail("cannot fallthrough final case", n, "TYPE");
								fall = true;
							} else if (!this.owns(error, n, "break")) throw error;
						}
						if (!fall) break;
					}
					task.scope = env;
					return;
				}
				case "fallthrough": throw { control: "fallthrough" };
				case "for": {
					let loop = new Environment(env);
					if (n.init) yield* this.statement(n.init, loop, task);
					while (true) {
						this.tick(n);
						task.scope = loop;
						const pass = !n.condition || this.bool(yield* this.expression(n.condition, loop, task), n);
						yield {
							node: n,
							title: pass ? "Enter the next loop iteration." : "The loop is complete.",
							kind: "loop"
						};
						if (!pass) break;
						try {
							yield* this.statement(n.body, loop, task);
						} catch (e) {
							if (this.owns(e, n, "break")) break;
							if (!this.owns(e, n, "continue")) throw e;
						}
						if (n.init?.kind === "assign" && n.init.op === ":=") {
							const next = new Environment(env);
							for (const [name, c] of loop.vars) next.vars.set(name, Object.assign(this.cell(this.copy(c.value)), {
								name,
								line: c.line
							}));
							loop = next;
						}
						if (n.post) yield* this.statement(n.post, loop, task);
					}
					task.scope = env;
					return;
				}
				case "range": {
					const value = yield* this.expression(n.value, env, task);
					if (value.type.kind === "function") {
						yield* this.rangeFunc(n, value, env, task);
						task.scope = env;
						return;
					}
					if (value.type.kind === "channel") {
						if (value.type.direction === "send" || n.left.length > 1) fail("invalid range over channel", n, "TYPE");
						while (true) {
							const received = yield {
								block: "receive",
								channel: value.object,
								node: n
							};
							if (!received.ok) break;
							const inner = new Environment(env);
							if (n.left.length) {
								const left = n.left[0];
								if (left.kind !== "name") fail("channel range requires a name", n, "TYPE");
								if (left.name !== "_") {
									if (n.op === ":=") this.declare(inner, left.name, received.value, n);
									else this.write(yield* this.reference(left, env, task), received.value, n);
								}
							}
							try {
								yield* this.statement(n.body, inner, task);
							} catch (error) {
								if (this.owns(error, n, "break")) break;
								if (!this.owns(error, n, "continue")) throw error;
							}
						}
						task.scope = env;
						return;
					}
					let entries;
					if (value.type.kind === "string") entries = decodeBytes(value.value).runes.map((r) => [val("int", r.offset), val("rune", r.cp)]);
					else if (["array", "slice"].includes(value.type.kind)) {
						const v = value.type.kind === "array" ? this.copy(value) : value;
						entries = Array.from({ length: v.type.kind === "array" ? v.type.size : v.len }, (_, i) => [val("int", i), () => v.object.cells[(v.offset || 0) + i].value]);
					} else if (value.type.kind === "map") entries = [...value.object?.entries.entries() || []].map(([key, e]) => Object.assign([e.key, () => value.object.entries.get(key)?.cell.value], {
						mapObject: value.object,
						mapKey: key
					}));
					else if (value.type.kind === "int") {
						this.size(Math.max(0, value.value));
						entries = Array.from({ length: Math.max(0, value.value) }, (_, i) => [val("int", i)]);
					} else fail("range supports arrays, slices, maps, strings and small nonnegative ints; channel range is not implemented yet.", n, "UNSUPPORTED");
					if (n.left.length > 2) fail("Too many range variables.", n, "TYPE");
					for (const row of entries) {
						if (row.mapObject && !row.mapObject.entries.has(row.mapKey)) continue;
						const inner = new Environment(env);
						for (let i = 0; i < n.left.length; i++) {
							const lhs = n.left[i], v = typeof row[i] === "function" ? row[i]() : row[i];
							if (!v) fail("Too many range variables.", n, "TYPE");
							if (lhs.kind === "name" && lhs.name === "_") continue;
							if (n.op === ":=") {
								if (lhs.kind !== "name") fail("range declaration requires names.", n, "TYPE");
								this.declare(inner, lhs.name, v, n);
							} else {
								const c = yield* this.reference(lhs, env, task);
								if (c.mapEntry) c.set(v);
								else this.write(c, v, n);
							}
						}
						task.scope = inner;
						yield {
							node: n,
							title: "Read the next range value.",
							kind: "loop"
						};
						try {
							yield* this.statement(n.body, inner, task);
						} catch (e) {
							if (this.owns(e, n, "break")) break;
							if (!this.owns(e, n, "continue")) throw e;
						}
					}
					task.scope = env;
					return;
				}
				case "return": {
					const frame = this.frameOf(env, task), values = n.values.length ? yield* this.values(n.values, env, task) : frame.node?.resultNames?.every(Boolean) ? frame.node.resultNames.map((name) => env.find(name).value) : [];
					if (n.values.length && frame.node?.resultNames?.every(Boolean)) frame.node.resultNames.forEach((name, i) => {
						if (values[i]) this.write(env.find(name), values[i], n);
					});
					yield {
						node: n,
						title: "Return from " + frame.name + ".",
						kind: "return"
					};
					throw {
						control: "return",
						values
					};
				}
				case "break":
				case "continue": throw {
					control: n.kind,
					label: n.label
				};
				case "defer": {
					const target = yield* this.expression(n.call.callee, env, task), args = [];
					for (const arg of n.call.args) args.push(this.copy(yield* this.expression(arg, env, task)));
					if (n.call.spread) {
						const last = args.pop();
						if (last.type.kind !== "slice") fail("... requires a slice.", n, "TYPE");
						args.push(...last.object?.cells.slice(last.offset, last.offset + last.len).map((cell) => cell.value) || []);
					}
					this.frameOf(env, task).deferred.push({
						target,
						args,
						node: n
					});
					break;
				}
				case "go": {
					const target = yield* this.expression(n.call.callee, env, task), args = [];
					for (const x of n.call.args) args.push(this.copy(yield* this.expression(x, env, task)));
					if (n.call.spread) fail("Variadic go calls are not supported.", n, "UNSUPPORTED");
					this.spawn(target, args, n);
					break;
				}
				case "send": {
					const ch = yield* this.expression(n.channel, env, task);
					if (ch.type.direction === "receive") fail("cannot send to receive-only channel", n, "TYPE");
					if (ch.type.kind !== "channel") fail("Send needs a channel.", n, "TYPE");
					const value = this.copy(this.assignable(yield* this.expression(n.value, env, task), ch.type.elem, n));
					yield {
						block: "send",
						channel: ch.object,
						value,
						node: n
					};
					break;
				}
				default: fail("Unsupported statement.", n, "UNSUPPORTED");
			}
			task.scope = env;
			yield {
				node: n,
				title: n.kind === "send" ? "The send completed." : n.kind === "go" ? "Start another goroutine." : n.kind === "expression" ? "Run the function call." : "Update the program’s values.",
				kind: this.statementKind(n)
			};
		}
		*call(target, args, task, node, deferredOwner = null) {
			this.tick(node);
			if (target.type.kind === "type") {
				if (args.length !== 1) fail("Conversion requires one argument.", node, "TYPE");
				const t = target.target, v = args[0];
				if (t.kind === "interface") return this.assignable(v, t, node);
				if (numeric(v.value) && integerBits(t.kind)) return this.convert(v, t, node, !!v.constexpr);
				if (t.kind === "slice" && v.type.kind === "string" && [
					"byte",
					"uint8",
					"rune",
					"int32"
				].includes(t.elem.kind)) {
					const items = ["byte", "uint8"].includes(t.elem.kind) ? this.bytes(v.value) : decodeBytes(v.value).runes.map((r) => r.cp);
					return {
						type: t,
						object: this.object("array", items.map((x) => ({
							type: t.elem,
							value: x
						}))),
						offset: 0,
						len: items.length,
						cap: items.length
					};
				}
				if (t.kind === "string" && v.type.kind === "slice" && [
					"byte",
					"uint8",
					"rune",
					"int32"
				].includes(v.type.elem.kind)) {
					const items = v.object?.cells.slice(v.offset, v.offset + v.len).map((c) => c.value.value) || [];
					return val("string", ["byte", "uint8"].includes(v.type.elem.kind) ? String.fromCharCode(...items) : encodeBytes(items.map((x) => x < 0 || x > 1114111 || x >= 55296 && x <= 57343 ? "�" : String.fromCodePoint(x)).join("")));
				}
				if ([
					"slice",
					"map",
					"pointer",
					"struct",
					"array",
					"channel",
					"function"
				].includes(t.kind) && typeShape(t) === typeShape(v.type)) return {
					...this.copy(v),
					type: t
				};
				if (v.type.kind === "nil" && [
					"slice",
					"map",
					"pointer",
					"channel",
					"function"
				].includes(t.kind)) return this.zero(t);
				fail("not supported in gothik yet: this conversion", node, "UNSUPPORTED");
			}
			if (target.type.kind === "builtin") return yield* this.builtin(target, args, task, node);
			if (target.host) {
				const prior = task.scope;
				try {
					return yield* target.host(args, task, node);
				} finally {
					task.scope = prior;
				}
			}
			if (target.type.kind !== "function") fail("Cannot call a non-function.", node, "TYPE");
			let f = target.node;
			if (f?.typeParams?.length) {
				const bindings = /* @__PURE__ */ new Map();
				f.typeParams.forEach((param, i) => {
					if (target.typeArgs?.[i]) bindings.set(param.name, target.typeArgs[i]);
				});
				const infer = (parameter, actual, soft = false) => {
					if (parameter.kind === "parameter") {
						const previous = bindings.get(parameter.name);
						if (previous && soft) return;
						if (previous && !sameType(previous, actual)) fail("Type argument inference conflict.", node, "TYPE");
						bindings.set(parameter.name, actual);
					} else if (parameter.kind === "function" && actual.kind === "function") {
						parameter.params?.forEach((param, i) => actual.params?.[i] && infer(param.type, actual.params[i].type, soft));
						parameter.returns?.forEach((result, i) => actual.returns?.[i] && infer(result, actual.returns[i], soft));
					} else {
						if (parameter.key && actual.key) infer(parameter.key, actual.key, soft);
						if (parameter.elem && actual.elem) infer(parameter.elem, actual.elem, soft);
					}
				};
				f.params.map((param, i) => ({
					param,
					i
				})).sort((a, b) => Number(!!args[a.i]?.literal) - Number(!!args[b.i]?.literal)).forEach(({ param, i }) => {
					if (args[i]) infer(param.variadic ? param.type.elem : param.type, args[i].type, !!args[i].literal);
				});
				for (const param of f.typeParams) {
					const actual = bindings.get(param.name);
					if (!actual) fail("cannot infer " + param.name, node, "TYPE");
					if (param.terms.length && !param.terms.some((term) => term.comparable ? ![
						"slice",
						"map",
						"function"
					].includes(actual.kind) : term.underlying ? actual.kind === term.type.kind : sameType(actual, term.type))) fail(typeName(actual) + " does not satisfy constraint " + param.name, node, "TYPE");
				}
				f = substitute(f, bindings);
				f.typeParams = [];
				target = {
					...target,
					typeBindings: bindings
				};
			}
			if (!f) fail("panic: call of nil function", node);
			if (f.params.some((p) => [
				"waitgroup",
				"mutex",
				"rwmutex",
				"once",
				"cond",
				"atomic"
			].includes(p.type.kind))) fail("Pass WaitGroup by pointer; copying it is not modelled.", node, "UNSUPPORTED");
			if (f.params.at(-1)?.variadic) {
				const fixed = f.params.length - 1;
				if (args.length < fixed) fail("Not enough function arguments.", node, "TYPE");
				const param = f.params.at(-1), items = args.slice(fixed).map((value) => this.copy(this.assignable(value, param.type.elem, node)));
				args = [...args.slice(0, fixed), {
					type: param.type,
					object: items.length ? this.object("array", items) : null,
					offset: 0,
					len: items.length,
					cap: items.length
				}];
			}
			if (args.length !== f.params.length) fail("Function expects " + f.params.length + " argument(s), got " + args.length + ".", node, "TYPE");
			if (task.frames.length >= LIMITS.calls) fail("Function call depth limit reached.", node, "LIMIT");
			const scope = new Environment(target.env);
			for (const [name, type] of target.typeBindings || []) scope.vars.set(name, this.cell({
				type: { kind: "type" },
				target: type
			}, true));
			if (f.receiver) this.declare(scope, f.receiver.name, target.receiver, node);
			f.params.forEach((p, i) => this.declare(scope, p.name, this.assignable(args[i], p.type, node), node));
			f.resultNames?.forEach((name, i) => {
				if (name) this.declare(scope, name, this.zero(f.returns[i]), node);
			});
			const prior = task.scope;
			const frame = {
				id: task.firstFrame || "F" + ++this.frameSeq,
				callerScope: prior,
				name: f.name || "func literal",
				scope,
				node: f,
				deferred: [],
				recoverOwner: deferredOwner,
				panic: null,
				callSite: node
			};
			task.firstFrame = null;
			task.frames.push(frame);
			task.scope = scope;
			yield {
				node: f,
				title: "Call " + (f.name || "a function") + ".",
				kind: "call"
			};
			let values = [];
			try {
				yield* this.run(f.body.body, scope, task);
				if (f.returns.length) fail("Missing return in " + (f.name || "function") + ".", f, "TYPE");
			} catch (error) {
				if (!error.frames) {
					error.frames = task.frames.map((frame) => ({
						name: frame.name,
						line: (frame.callSite?.line || 0) + 1
					}));
					error.goroutine = task.id;
				}
				if (error.control === "return") values = error.values;
				else if (error.code === "PANIC" || !error.code && error.message?.startsWith("panic:") || error.code === "RUNTIME" && error.message?.startsWith("panic:")) frame.panic = error;
				else {
					task.frames.pop();
					task.scope = prior;
					throw error;
				}
			}
			while (frame.deferred.length) {
				const deferred = frame.deferred.pop();
				try {
					yield* this.call(deferred.target, deferred.args, task, deferred.node, frame);
				} catch (error) {
					if (error.code === "PANIC" || error.message?.startsWith("panic:")) frame.panic = error;
					else {
						task.frames.pop();
						task.scope = prior;
						throw error;
					}
				}
			}
			task.frames.pop();
			task.scope = prior;
			if (frame.panic) throw frame.panic;
			if (f.resultNames?.length && f.resultNames.every(Boolean)) values = f.resultNames.map((name) => this.copy(scope.find(name).value));
			else if (values.length === 0 && f.returns.length) values = f.returns.map((type) => this.zero(type));
			if (values.length !== f.returns.length) fail("Return value count mismatch.", node, "TYPE");
			values = values.map((v, i) => {
				const result = this.copy(this.assignable(v, f.returns[i], node));
				delete result.literal;
				delete result.constexpr;
				return result;
			});
			return values.length === 1 ? values[0] : {
				type: { kind: "tuple" },
				values
			};
		}
		*builtin(target, args, task, n) {
			const name = target.name, arity = (min, max = min) => {
				if (args.length < min || args.length > max) fail(name + " expects " + (min === max ? min : min + "–" + max) + " argument(s).", n, "TYPE");
			};
			if (name === "error.Error") {
				arity(0);
				return val("string", target.receiver.object.message);
			}
			if (name === "errors.New") {
				arity(1);
				if (args[0].type.kind !== "string") fail("errors.New requires string.", n, "TYPE");
				return this.errorValue(args[0].value);
			}
			if (name === "errors.Is") {
				arity(2);
				const targetError = this.errorDynamic(args[1]), error = this.errorDynamic(args[0]);
				if (!targetError) return val("bool", !error);
				const self = this;
				return val("bool", !!(yield* this.errorFind(args[0], function* (dynamic) {
					let same = false;
					try {
						same = sameType(dynamic.type, targetError.type) && self.binary("==", dynamic, targetError, n).value;
					} catch {
						same = false;
					}
					if (same) return true;
					const custom = methodOf(dynamic.type, "Is", self.program.functions);
					return !!(custom?.fn && !custom.needsPointer && custom.fn.params.length === 1 && (yield* self.callMethod(dynamic, "Is", [self.assignable(targetError, self.errorType(), n)], task, n)).value);
				}, task, n)));
			}
			if (name === "errors.Unwrap") {
				arity(1);
				const dynamic = this.errorDynamic(args[0]);
				if (dynamic && dynamic.type.kind !== "errorvalue") {
					const found = methodOf(dynamic.type, "Unwrap", this.program.functions);
					if (found?.fn && !found.needsPointer && !found.fn.params.length && found.fn.returns[0]?.kind === "interface") return yield* this.callMethod(dynamic, "Unwrap", [], task, n);
					return this.zero(this.errorType());
				}
				const causes = dynamic?.object?.causes || [];
				return causes.length === 1 ? causes[0] : this.zero(this.errorType());
			}
			if (name === "errors.As") {
				arity(2);
				const pointer = args[1];
				if (pointer.type.kind !== "pointer" || !pointer.cell) fail("panic: errors: target must be a non-nil pointer", n);
				const type = pointer.type.elem, self = this, found = yield* this.errorFind(args[0], function* (dynamic) {
					return type.kind === "interface" ? self.satisfies(dynamic.type, type) : sameType(dynamic.type, type);
				}, task, n);
				if (found) this.write(pointer.cell, this.assignable(found, type, n), n);
				return val("bool", !!found);
			}
			if (name === "fmt.Errorf") {
				arity(1, LIMITS.arguments);
				if (args[0].type.kind !== "string") fail("Errorf requires format string.", n, "TYPE");
				const formatted = yield* this.format(args[0].value, args.slice(1), n, task, true);
				return this.errorValue(encodeBytes(formatted.text), formatted.causes, formatted.causes.length > 1 ? "*fmt.wrapErrors" : formatted.causes.length ? "*fmt.wrapError" : "*errors.errorString");
			}
			if (name === "clear") {
				arity(1);
				const value = args[0];
				if (value.type.kind === "map") value.object?.entries.clear();
				else if (value.type.kind === "slice") for (let i = 0; i < value.len; i++) this.write(value.object.cells[value.offset + i], this.zero(value.type.elem), n);
				else fail("clear requires map or slice", n, "TYPE");
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "min" || name === "max") {
				arity(1, 257);
				let value = args[0];
				for (const next of args.slice(1)) if (this.binary(name === "min" ? "<" : ">", next, value, n).value) value = next;
				return value;
			}
			if (BASIC.has(name)) {
				arity(1);
				return {
					...this.convert(args[0], { kind: name }, n, !!args[0].constexpr),
					constexpr: args[0].constexpr
				};
			}
			if ([
				"fmt.Println",
				"fmt.Print",
				"fmt.Printf",
				"fmt.Sprint",
				"fmt.Sprintln",
				"fmt.Sprintf",
				"fmt.Fprintln",
				"fmt.Fprint",
				"fmt.Fprintf",
				"println",
				"print"
			].includes(name)) {
				let writer = null;
				if (name.startsWith("fmt.F")) {
					if (!args.length) fail(name + " needs a writer.", n, "TYPE");
					writer = this.writerOf(args[0], n);
					args = args.slice(1);
				}
				args = args.map((value) => value.literal && numeric(value.value) ? this.convert(value, value.type, n, true) : value);
				if (args.some((value) => [
					"context",
					"timer",
					"time",
					"mutex",
					"rwmutex",
					"once",
					"cond",
					"waitgroup",
					"atomic"
				].includes((value.type.kind === "interface" ? value.dynamic?.type : value.type)?.kind))) fail("not supported in gothik yet: native formatting of opaque runtime values", n, "UNSUPPORTED");
				const builtinPrint = name === "print" || name === "println";
				let text;
				if (name.endsWith("f")) {
					if (!args.length) fail(name + " needs a format string.", n, "TYPE");
					if (args.length > LIMITS.arguments) fail(name + " has too many arguments.", n, "TYPE");
					if (args[0].type.kind !== "string") fail("Format requires a string.", n, "TYPE");
					text = (yield* this.format(args[0].value, args.slice(1), n, task)).text;
				} else if (builtinPrint) {
					const newline = name === "println";
					text = args.map((value, i) => (!newline && i && value.type.kind !== "string" && args[i - 1].type.kind !== "string" ? " " : "") + this.text(value)).join(newline ? " " : "") + (newline ? "\n" : "");
				} else {
					const newline = name.endsWith("ln"), isString = (value) => (value.type.kind === "interface" ? value.dynamic?.type.kind : value.type.kind) === "string", parts = [];
					for (const value of args) parts.push(this.formatValue(yield* this.stringify(value, "v", false, task, n), "v", "", 0, null, n));
					text = parts.map((part, i) => (!newline && i && !isString(args[i]) && !isString(args[i - 1]) ? " " : "") + part).join(newline ? " " : "") + (newline ? "\n" : "");
				}
				if (name.startsWith("fmt.S")) return val("string", encodeBytes(text));
				const bytes = encodeBytes(text).length;
				if (writer?.builder) {
					if (writer.builder.text.length + bytes > LIMITS.stringBytes) fail("String size limit reached.", n, "LIMIT");
					writer.builder.text += encodeBytes(text);
				} else this.emit(text, writer?.stream || (builtinPrint ? "stderr" : "stdout"), n);
				if (builtinPrint) return {
					type: { kind: "tuple" },
					values: []
				};
				return {
					type: { kind: "tuple" },
					values: [val("int", bytes), this.zero(this.errorType())]
				};
			}
			if (name === "len" || name === "cap") {
				arity(1);
				const v = args[0], k = v.type.kind;
				let length;
				if (k === "array") length = v.type.size;
				else if (k === "slice") length = name === "cap" ? v.cap : v.len;
				else if (k === "channel") length = name === "cap" ? v.object?.capacity || 0 : v.object?.buffer.length || 0;
				else if (k === "string" && name === "len") length = this.bytes(v.value).length;
				else if (k === "map" && name === "len") length = v.object?.entries.size || 0;
				else fail(name + " is invalid for " + k + ".", n, "TYPE");
				return {
					...val("int", length),
					constexpr: k === "string" && !!v.constexpr
				};
			}
			if (name === "make") {
				arity(1, 3);
				const t = args[0].target;
				if (!t) fail("make needs a type.", n, "TYPE");
				if (t.kind === "slice") {
					if (args.length < 2) fail("make([]T) needs a length.", n, "TYPE");
					const len = this.size(this.integer(args[1], n)), cap = args[2] ? this.size(this.integer(args[2], n)) : len;
					if (cap < len) fail("Slice capacity is smaller than length.", n, "TYPE");
					return {
						type: t,
						object: this.object("array", Array.from({ length: cap }, () => this.zero(t.elem))),
						offset: 0,
						len,
						cap
					};
				}
				if (t.kind === "channel") {
					if (args.length > 2) fail("make(chan T) accepts one optional capacity.", n, "TYPE");
					const capacity = args[1] ? this.size(this.integer(args[1], n)) : 0;
					return {
						type: t,
						object: this.object("channel", [], {
							elem: t.elem,
							capacity,
							buffer: [],
							senders: [],
							receivers: [],
							closed: false
						})
					};
				}
				if (t.kind === "map") {
					if (args.length > 2) fail("make(map) accepts one optional size hint.", n, "TYPE");
					if (args[1]) this.size(this.integer(args[1], n));
					return {
						type: t,
						object: this.object("map", [], { entries: /* @__PURE__ */ new Map() })
					};
				}
				fail("make supports slices, maps and channels.", n, "TYPE");
			}
			if (name === "new") {
				arity(1);
				const t = args[0].target;
				if (!t) fail("new needs a type.", n, "TYPE");
				const object = this.object("scalar", [this.zero(t)]);
				return {
					type: {
						kind: "pointer",
						elem: t
					},
					cell: object.cells[0]
				};
			}
			if (name === "append") {
				arity(2, 257);
				const s = args[0];
				if (s.type.kind !== "slice") fail("append requires a slice.", n, "TYPE");
				const len = this.size(s.len + args.length - 1), items = args.slice(1).map((v) => this.copy(this.assignable(v, s.type.elem, n)));
				let object = s.object, offset = s.offset || 0, cap = s.cap;
				if (len > cap) {
					cap = this.growCap(s.cap, len, s.type.elem);
					object = this.object("array", Array.from({ length: cap }, (_, i) => i < s.len ? this.copy(s.object.cells[offset + i].value) : this.zero(s.type.elem)));
					offset = 0;
				}
				items.forEach((v, i) => this.write(object.cells[offset + s.len + i], v, n));
				return {
					...s,
					object,
					offset,
					len,
					cap
				};
			}
			if (name === "copy") {
				arity(2);
				let [a, b] = args;
				if (b.type.kind === "string" && a.type.kind === "slice" && ["byte", "uint8"].includes(a.type.elem.kind)) b = {
					type: a.type,
					len: b.value.length,
					offset: 0,
					object: { cells: this.bytes(b.value).map((byte) => ({ value: val("byte", byte) })) }
				};
				if (a.type.kind !== "slice" || b.type.kind !== "slice" || !sameType(a.type, b.type)) fail("copy requires two slices of the same element type.", n, "TYPE");
				const len = Math.min(a.len, b.len);
				Array.from({ length: len }, (_, i) => this.copy(b.object.cells[b.offset + i].value)).forEach((v, i) => this.write(a.object.cells[a.offset + i], v, n));
				return val("int", len);
			}
			if (name === "delete") {
				arity(2);
				const m = args[0];
				if (m.object) this.race?.access(task.id, m.object.id, true, n);
				if (m.type.kind !== "map") fail("delete requires a map.", n, "TYPE");
				m.object?.entries.delete(this.mapKey(m, args[1], n));
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "close") {
				arity(1);
				const c = args[0];
				if (c.type.kind !== "channel") fail("close requires a channel.", n, "TYPE");
				if (!c.object) fail("panic: close of nil channel", n);
				if (c.object.closed) fail("panic: close of closed channel", n);
				c.object.closed = true;
				c.object.closeClock = this.race?.release(task.id);
				while (c.object.senders.length) {
					const sender = c.object.senders.shift();
					const location = sender.waitNode;
					this.wake(sender, void 0);
					sender.resumeError = location;
				}
				while (c.object.receivers.length) {
					const waiter = c.object.receivers.shift();
					this.race?.acquire(waiter.id, c.object.closeClock);
					const ok = c.object.buffer.length > 0;
					this.wake(waiter, {
						value: ok ? c.object.buffer.shift() : this.zero(c.type.elem),
						ok
					});
				}
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "context.Background" || name === "context.TODO") {
				arity(0);
				return this.contextRoot();
			}
			if ([
				"context.WithCancel",
				"context.WithTimeout",
				"context.WithDeadline",
				"context.WithValue"
			].includes(name)) {
				arity(name === "context.WithCancel" ? 1 : name === "context.WithValue" ? 3 : 2);
				const parent = args[0];
				if (parent.type.kind !== "context" || !parent.object) fail("panic: cannot create context from nil parent", n);
				const context = this.contextRoot(), state = context.object;
				state.parent = parent;
				state.deadline = parent.object.deadline;
				if (name === "context.WithValue") {
					const key = this.mapKey({ type: { key: args[1].type } }, args[1], n);
					state.values.set(key, args[2]);
					state.done = parent.object.done;
					return context;
				}
				const elem = {
					kind: "struct",
					fields: []
				};
				state.done = {
					type: {
						kind: "channel",
						elem
					},
					object: this.object("channel", [], {
						elem,
						capacity: 0,
						buffer: [],
						senders: [],
						receivers: [],
						closed: false
					})
				};
				parent.object.children.push(context);
				if (name === "context.WithTimeout" || name === "context.WithDeadline") {
					const deadline = name === "context.WithTimeout" ? this.clock + this.integer(args[1], n) : args[1].value;
					state.deadline = state.deadline === null ? deadline : Math.min(state.deadline, deadline);
					state.timer = {
						active: true,
						deadline: state.deadline,
						callback: () => this.cancelContext(context, this.contextError("DeadlineExceeded"))
					};
					this.timers.push(state.timer);
					if (state.deadline <= this.clock) this.cancelContext(context, this.contextError("DeadlineExceeded"));
				}
				if (parent.object.error) this.cancelContext(context, parent.object.error);
				return {
					type: { kind: "tuple" },
					values: [context, {
						type: { kind: "builtin" },
						name: "context.cancel",
						receiver: context
					}]
				};
			}
			if (name === "context.cancel") {
				arity(0);
				this.cancelContext(target.receiver, this.contextError("Canceled"));
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name.startsWith("contextvalue.")) {
				const state = target.receiver.object;
				if (!state) fail("panic: nil context", n);
				const method = name.slice(13);
				if (method === "Done") {
					arity(0);
					return state.done || this.zero({
						kind: "channel",
						elem: {
							kind: "struct",
							fields: []
						}
					});
				}
				if (method === "Err") {
					arity(0);
					return state.error || state.parent?.object.error || this.zero(this.errorType());
				}
				if (method === "Deadline") {
					arity(0);
					return {
						type: { kind: "tuple" },
						values: [{
							type: {
								kind: "time",
								name: "time.Time"
							},
							value: state.deadline || 0
						}, val("bool", state.deadline !== null)]
					};
				}
				if (method === "Value") {
					arity(1);
					const key = this.mapKey({ type: { key: args[0].type } }, args[0], n);
					for (let current = target.receiver; current; current = current.object.parent) if (current.object.values.has(key)) return this.assignable(current.object.values.get(key), {
						kind: "interface",
						methods: []
					}, n);
					return this.zero({
						kind: "interface",
						methods: []
					});
				}
				fail("not supported in gothik yet: context." + method, n, "UNSUPPORTED");
			}
			if (name === "time.Sleep") {
				arity(1);
				const duration = this.integer(args[0], n);
				if (duration > 0) yield {
					block: "sleep",
					deadline: this.clock + duration,
					node: n
				};
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "time.Now") {
				arity(0);
				return {
					type: {
						kind: "time",
						name: "time.Time"
					},
					value: this.clock
				};
			}
			if (name === "time.Since" || name === "time.Until") {
				arity(1);
				if (args[0].type.kind !== "time") fail("Expected time.Time", n, "TYPE");
				return {
					type: {
						kind: "int64",
						name: "time.Duration"
					},
					value: name === "time.Since" ? this.clock - args[0].value : args[0].value - this.clock
				};
			}
			if ([
				"time.After",
				"time.NewTimer",
				"time.NewTicker"
			].includes(name)) {
				arity(1);
				const duration = this.integer(args[0], n);
				if (name === "time.NewTicker" && duration <= 0) fail("panic: non-positive interval for NewTicker", n);
				const type = {
					kind: "channel",
					elem: {
						kind: "time",
						name: "time.Time"
					}
				}, channel = {
					type,
					object: this.object("channel", [], {
						elem: type.elem,
						capacity: 1,
						buffer: [],
						senders: [],
						receivers: [],
						closed: false
					})
				}, entry = {
					deadline: this.clock + Math.max(0, duration),
					interval: name === "time.NewTicker" ? duration : 0,
					active: true,
					channel
				};
				this.timers.push(entry);
				if (name === "time.After") return channel;
				return {
					type: {
						kind: "timer",
						name: name === "time.NewTicker" ? "*time.Ticker" : "*time.Timer"
					},
					channel,
					entry
				};
			}
			if (name === "timer.Stop") {
				arity(0);
				const entry = target.receiver.entry, active = entry.active;
				entry.active = false;
				return val("bool", active);
			}
			if (name === "timer.Reset") {
				arity(1);
				const entry = target.receiver.entry, active = entry.active, duration = this.integer(args[0], n);
				if (entry.interval && duration <= 0) fail("panic: non-positive interval for Reset", n);
				entry.deadline = this.clock + Math.max(0, duration);
				entry.active = true;
				if (entry.interval) entry.interval = duration;
				target.receiver.channel.object.buffer = [];
				return val("bool", active);
			}
			if (name.startsWith("timevalue.")) {
				const value = target.receiver, method = name.slice(10);
				if ([
					"Nanoseconds",
					"Microseconds",
					"Milliseconds"
				].includes(method)) {
					arity(0);
					const scale = {
						Nanoseconds: 1,
						Microseconds: 1e3,
						Milliseconds: 1e6
					}[method];
					return val("int64", Math.trunc(value.value / scale));
				}
				if ([
					"Seconds",
					"Minutes",
					"Hours"
				].includes(method)) {
					arity(0);
					return val("float64", value.value / {
						Seconds: 1e9,
						Minutes: 6e10,
						Hours: 36e11
					}[method]);
				}
				if (method === "Sub") {
					arity(1);
					return {
						type: {
							kind: "int64",
							name: "time.Duration"
						},
						value: value.value - args[0].value
					};
				}
				if (method === "Add") {
					arity(1);
					return {
						...value,
						value: value.value + this.integer(args[0], n)
					};
				}
				if ([
					"Before",
					"After",
					"Equal"
				].includes(method)) {
					arity(1);
					return val("bool", method === "Before" ? value.value < args[0].value : method === "After" ? value.value > args[0].value : value.value === args[0].value);
				}
				if (method === "UnixNano") {
					arity(0);
					return val("int64", value.value);
				}
				fail("not supported in gothik yet: time." + method, n, "UNSUPPORTED");
			}
			if (name.startsWith("atomic.") || name.startsWith("atomicvalue.")) {
				const typed = !!target.receiver, method = name.split(".")[1], operation = typed ? method : method.replace(/(?:Int32|Int64|Uint32|Uint64|Uintptr|Pointer)$/, ""), pointer = typed ? null : args.shift(), cell = typed ? target.receiver.object.cells[0] : pointer?.cell;
				if (!cell) fail("panic: nil atomic pointer", n);
				const taskId = task.id, write = operation !== "Load";
				if (operation !== "Store") this.race?.acquire(taskId, cell.atomicClock);
				this.race?.access(taskId, cell.id, write, {
					...n,
					atomic: true
				});
				const previous = this.copy(cell.value);
				if (operation === "Load") {
					arity(0);
					return previous;
				}
				if (operation === "Store") {
					arity(1);
					cell.value = this.copy(this.assignable(args[0], cell.value.type, n));
				} else if (operation === "Add") {
					arity(1);
					cell.value = this.binary("+", cell.value, this.assignable(args[0], cell.value.type, n), n);
				} else if (operation === "Swap") {
					arity(1);
					cell.value = this.copy(this.assignable(args[0], cell.value.type, n));
				} else if (operation === "CompareAndSwap") {
					arity(2);
					if (!this.binary("==", cell.value, args[0], n).value) return val("bool", false);
					cell.value = this.copy(this.assignable(args[1], cell.value.type, n));
				} else fail("not supported in gothik yet: " + name, n, "UNSUPPORTED");
				cell.atomicClock = this.race?.release(taskId);
				this.lastChanged.push(cell.id);
				return operation === "CompareAndSwap" ? val("bool", true) : operation === "Add" ? cell.value : operation === "Swap" ? previous : {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "sync.NewCond") {
				arity(1);
				let locker = args[0];
				if (locker.type.kind === "pointer") locker = locker.cell?.value;
				if (!locker || !["mutex", "rwmutex"].includes(locker.type.kind)) fail("NewCond requires a locker.", n, "TYPE");
				const value = this.zero({ kind: "cond" });
				value.object.locker = locker;
				return {
					type: {
						kind: "pointer",
						elem: value.type
					},
					cell: this.cell(value)
				};
			}
			if (name.startsWith("mutex.") || name.startsWith("rwmutex.")) {
				arity(0);
				target.receiver.object.used = true;
				const lock = target.receiver.object, read = name.endsWith(".RLock");
				if (name.endsWith(".Unlock") || name.endsWith(".RUnlock")) {
					if (name.endsWith(".RUnlock")) {
						if (lock.readers <= 0) fail("fatal error: sync: RUnlock of unlocked RWMutex", n);
						lock.readers--;
					} else {
						if (!lock.owner) fail("fatal error: sync: unlock of unlocked mutex", n);
						lock.owner = null;
					}
					lock.clocks ?? (lock.clocks = []);
					const released = this.race?.release(task.id);
					if (released) lock.clocks.push(released);
					if (!lock.owner && !lock.readers) while (lock.waiters.length) this.wake(lock.waiters.shift(), null);
				} else {
					while (lock.owner || !read && lock.readers) yield {
						block: "mutex",
						mutex: lock,
						node: n
					};
					for (const clock of lock.clocks || []) this.race?.acquire(task.id, clock);
					if (read) lock.readers++;
					else lock.owner = task.id;
				}
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "once.Do") {
				arity(1);
				target.receiver.object.used = true;
				const once = target.receiver.object;
				if (!once.done) {
					while (once.owner) yield {
						block: "mutex",
						mutex: once,
						node: n
					};
					if (!once.done) {
						once.owner = task.id;
						try {
							yield* this.call(args[0], [], task, n);
						} finally {
							once.done = true;
							once.clock = this.race?.release(task.id);
							once.owner = null;
							while (once.waiters.length) this.wake(once.waiters.shift(), null);
						}
					}
				}
				this.race?.acquire(task.id, once.clock);
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name.startsWith("cond.")) {
				arity(0);
				const cond = target.receiver.object;
				if (!cond.locker) fail("panic: nil Cond locker", n);
				if (name === "cond.Wait") {
					yield* this.builtin({
						name: cond.locker.type.kind + ".Unlock",
						receiver: cond.locker
					}, [], task, n);
					yield {
						block: "condition",
						condition: cond,
						node: n
					};
					yield* this.builtin({
						name: cond.locker.type.kind + ".Lock",
						receiver: cond.locker
					}, [], task, n);
				} else if (name === "cond.Signal") {
					if (cond.waiters.length) this.wake(cond.waiters.shift(), null);
				} else if (name === "cond.Broadcast") while (cond.waiters.length) this.wake(cond.waiters.shift(), null);
				else fail("not supported in gothik yet: " + name, n, "UNSUPPORTED");
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name.startsWith("WaitGroup.")) {
				target.receiver.object.used = true;
				const wg = target.receiver.object;
				if (name === "WaitGroup.Add") {
					arity(1);
					wg.count += this.integer(args[0], n);
				} else if (name === "WaitGroup.Done") {
					arity(0);
					wg.count--;
					const clock = this.race?.release(task.id);
					if (clock) {
						wg.clocks ?? (wg.clocks = []);
						wg.clocks.push(clock);
					}
				} else if (name === "WaitGroup.Go") {
					arity(1);
					const work = args[0];
					wg.count++;
					this.spawn(this.hostFunction({
						kind: "function",
						params: [],
						returns: []
					}, function* (none, worker, node) {
						try {
							yield* this.call(work, [], worker, node);
						} finally {
							wg.count--;
							const clock = this.race?.release(worker.id);
							if (clock) {
								wg.clocks ?? (wg.clocks = []);
								wg.clocks.push(clock);
							}
							if (wg.count === 0) while (wg.waiters.length) this.wake(wg.waiters.shift(), null);
						}
					}, "WaitGroup.Go"), [], n);
				} else if (name === "WaitGroup.Wait") {
					arity(0);
					if (wg.count > 0) yield {
						block: "waitgroup",
						group: wg,
						node: n
					};
					for (const clock of wg.clocks || []) this.race?.acquire(task.id, clock);
				} else fail("Unsupported WaitGroup method.", n, "UNSUPPORTED");
				if (wg.count < 0) fail("panic: sync: negative WaitGroup counter", n);
				if (wg.count === 0) while (wg.waiters.length) this.wake(wg.waiters.shift(), null);
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "runtime.Gosched") {
				arity(0);
				yield {
					node: n,
					title: "Let another runnable goroutine take a turn.",
					kind: "sleep"
				};
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "runtime.GC") {
				arity(0);
				yield* this.collect(n);
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "runtime.NumGoroutine") {
				arity(0);
				return val("int", this.tasks.filter((task) => !["finished", "stopped"].includes(task.state)).length);
			}
			if (name === "runtime.GOMAXPROCS") {
				arity(1);
				const previous = this.gomaxprocs, value = this.integer(args[0], n);
				if (value > 0) this.gomaxprocs = Math.min(value, LIMITS.goroutines);
				return val("int", previous);
			}
			if (name === "runtime.ReadMemStats") {
				arity(1);
				const pointer = args[0];
				if (pointer.type.kind !== "pointer" || pointer.cell?.value.type.name !== "runtime.MemStats") fail("ReadMemStats requires *runtime.MemStats.", n, "TYPE");
				const value = pointer.cell.value, stats = this.modelStats();
				value.type.fields.forEach((field, i) => this.write(value.object.cells[i], this.convert(val("int", stats[field.name]), field.type, n), n));
				return {
					type: { kind: "tuple" },
					values: []
				};
			}
			if (name === "debug.SetGCPercent") {
				arity(1);
				const previous = this.gcPercent;
				this.gcPercent = this.integer(args[0], n);
				return val("int", previous);
			}
			if (name === "debug.SetMemoryLimit") {
				arity(1);
				const previous = this.memoryLimit, value = BigInt(args[0].value);
				if (value >= 0n) this.memoryLimit = value;
				return val("int64", compact(previous));
			}
			if (name.startsWith("builder.")) {
				const builder = target.receiver.object, method = name.slice(8), append = (bytes) => {
					if (builder.text.length + bytes.length > LIMITS.stringBytes) fail("String size limit reached.", n, "LIMIT");
					builder.text += bytes;
					return {
						type: { kind: "tuple" },
						values: [val("int", bytes.length), this.zero(this.errorType())]
					};
				};
				if (method === "WriteString") {
					arity(1);
					return append(args[0].value);
				}
				if (method === "WriteByte") {
					arity(1);
					append(String.fromCharCode(this.integer(args[0], n) & 255));
					return this.zero(this.errorType());
				}
				if (method === "WriteRune") {
					arity(1);
					const cp = this.integer(args[0], n);
					return append(encodeBytes(String.fromCodePoint(cp < 0 || cp > 1114111 || cp >= 55296 && cp <= 57343 ? 65533 : cp)));
				}
				if (method === "String") {
					arity(0);
					return val("string", builder.text);
				}
				if (method === "Len") {
					arity(0);
					return val("int", builder.text.length);
				}
				if (method === "Reset") {
					arity(0);
					builder.text = "";
					return {
						type: { kind: "tuple" },
						values: []
					};
				}
				if (method === "Grow") {
					arity(1);
					return {
						type: { kind: "tuple" },
						values: []
					};
				}
				fail("not supported in gothik yet: strings.Builder." + method, n, "UNSUPPORTED");
			}
			if (name === "panic") {
				arity(1);
				const shown = args[0].type.kind === "nil" ? null : yield* this.stringify(args[0], "v", false, task, n);
				throw Object.assign(/* @__PURE__ */ new Error("panic: " + (args[0].type.kind === "nil" ? "panic called with nil argument" : this.text(shown))), {
					code: "PANIC",
					line: n.line,
					col: n.col,
					panicValue: args[0].type.kind === "nil" ? val("string", encodeBytes("panic called with nil argument")) : args[0]
				});
			}
			if (name === "recover") {
				arity(0);
				const owner = task.frames.at(-1)?.recoverOwner;
				if (!owner?.panic) return this.zero({
					kind: "interface",
					methods: []
				});
				const value = owner.panic.panicValue || val("string", encodeBytes(owner.panic.message.replace(/^panic: /, "")));
				owner.panic = null;
				return this.assignable(value, {
					kind: "interface",
					methods: []
				}, n);
			}
			const result = yield* this.library(name, args, task, n, arity);
			if (result !== void 0) return result;
			fail("Unsupported function " + name + "; it is outside the supported standard-library subset.", n, "UNSUPPORTED");
		}
		items(s) {
			const k = s.type.kind;
			return (k === "slice" || k === "array") && s.object ? s.object.cells.slice(s.offset || 0, (s.offset || 0) + (k === "slice" ? s.len : s.type.size)).map((cell) => cell.value) : [];
		}
		sliceOf(type, values, nonNil = false) {
			if (type.kind !== "slice") type = {
				kind: "slice",
				elem: type
			};
			return {
				type,
				object: values.length || nonNil ? this.object("array", values.map((value) => this.copy(this.assignable(value, type.elem, this.location)))) : null,
				offset: 0,
				len: values.length,
				cap: values.length
			};
		}
		tuple(...values) {
			return {
				type: { kind: "tuple" },
				values
			};
		}
		nilError() {
			return this.zero(this.errorType());
		}
		stringSlice(list) {
			return this.sliceOf({ kind: "string" }, list.map((text) => val("string", text)), true);
		}
		runeSet(bytes) {
			return new Set(decodeBytes(bytes).runes.map((rune) => rune.cp));
		}
		caseMap(bytes, upper) {
			return encodeBytes([...decodeBytes(bytes).text].map((char) => {
				const mapped = upper ? char.toUpperCase() : char.toLowerCase();
				return [...mapped].length === 1 ? mapped : char;
			}).join(""));
		}
		order(a, b, n) {
			return this.binary("<", a, b, n).value ? -1 : this.binary("<", b, a, n).value ? 1 : 0;
		}
		*sortIndices(count, less) {
			const index = [...Array(count).keys()];
			if (count <= 12) {
				for (let i = 1; i < count; i++) for (let j = i; j > 0 && (yield* less(index[j], index[j - 1])); j--) [index[j], index[j - 1]] = [index[j - 1], index[j]];
				return index;
			}
			const merge = function* (list) {
				if (list.length < 2) return list;
				const middle = list.length >> 1, left = yield* merge(list.slice(0, middle)), right = yield* merge(list.slice(middle)), out = [];
				while (left.length && right.length) out.push((yield* less(right[0], left[0])) ? right.shift() : left.shift());
				return out.concat(left, right);
			};
			return yield* merge(index);
		}
		*sortSlice(slice, less, n) {
			if (slice?.type.kind !== "slice") fail("sort needs a slice.", n, "TYPE");
			const values = this.items(slice).map((value) => this.copy(value));
			(yield* this.sortIndices(values.length, (i, j) => less(values[i], values[j], i, j))).forEach((from, i) => this.write(slice.object.cells[slice.offset + i], values[from], n));
		}
		*seqValues(seq, task, n) {
			const rows = [], yieldType = seq.type.params?.[0]?.type;
			if (yieldType?.kind !== "function") fail("expected an iterator function", n, "TYPE");
			yield* this.call(seq, [this.hostFunction(yieldType, function* (args) {
				rows.push(args.map((value) => this.copy(value)));
				return val("bool", true);
			}, "yield")], task, n);
			return {
				rows,
				yieldType
			};
		}
		iterator(types, rows, name) {
			const yieldType = {
				kind: "function",
				params: types.map((type) => ({ type })),
				returns: [{ kind: "bool" }]
			};
			return this.hostFunction({
				kind: "function",
				params: [{ type: yieldType }],
				returns: []
			}, function* (args, task, n) {
				for (const row of rows) {
					const values = row();
					if (!values) continue;
					if (!(yield* this.call(args[0], values, task, n)).value) break;
				}
				return this.tuple();
			}, name);
		}
		numError(fn, input, kind) {
			return this.errorValue(encodeBytes("strconv." + fn + ": parsing " + this.quoteString(input) + ": " + kind), [this.sentinel(kind)], "*strconv.NumError");
		}
		parseInteger(text, base, bits, unsigned) {
			let s = text, negative = false, prefixed = false;
			if (!s) return { error: "invalid syntax" };
			if (s[0] === "+" || s[0] === "-") {
				if (unsigned) return { error: "invalid syntax" };
				negative = s[0] === "-";
				s = s.slice(1);
			}
			if (base === 0) {
				base = 10;
				prefixed = true;
				if (s[0] === "0" && s.length > 1) {
					const marker = s[1].toLowerCase();
					if (marker === "x") {
						base = 16;
						s = s.slice(2);
					} else if (marker === "o") {
						base = 8;
						s = s.slice(2);
					} else if (marker === "b") {
						base = 2;
						s = s.slice(2);
					} else {
						base = 8;
						s = s.slice(1);
					}
				}
			} else if (base < 2 || base > 36) return { error: "invalid base " + base };
			if (prefixed && s.includes("_")) {
				if (/^_|_$|__/.test(s)) return { error: "invalid syntax" };
				s = s.replaceAll("_", "");
			}
			if (!s) return { error: "invalid syntax" };
			let value = 0n;
			for (const char of s.toLowerCase()) {
				const digit = parseInt(char, 36);
				if (Number.isNaN(digit) || digit >= base) return { error: "invalid syntax" };
				value = value * BigInt(base) + BigInt(digit);
			}
			const size = BigInt(bits || 64), max = unsigned ? (1n << size) - 1n : (1n << size - 1n) - 1n, min = unsigned ? 0n : -(1n << size - 1n);
			if (negative) value = -value;
			if (value > max) return {
				value: max,
				error: "value out of range"
			};
			if (value < min) return {
				value: min,
				error: "value out of range"
			};
			return { value };
		}
		writerOf(value, n) {
			let v = value.type.kind === "interface" ? value.dynamic : value;
			if (v?.type.kind === "pointer") v = v.cell?.value;
			if (v?.type.kind === "builder") return { builder: v.object };
			if (v?.type.kind === "writer") return { stream: v.stream };
			fail("not supported in gothik yet: writing to " + (v ? this.goType(v.type) : "nil") + "; use os.Stdout, os.Stderr or *strings.Builder", n, "UNSUPPORTED");
		}
		emit(text, stream, n) {
			if (this.output.length + text.length > LIMITS.output) fail("Console output limit reached.", n, "LIMIT");
			if (stream === "stderr") this.stderr += text;
			else this.output += text;
			this.fx.push({
				type: "output",
				text
			});
		}
		mathCall(fn, args, n, arity) {
			const F = (i) => {
				const v = args[i];
				if (!numeric(v?.value)) fail("math." + fn + " expects a number.", n, "TYPE");
				return Number(v.value);
			}, f = (x) => this.number(x, { kind: "float64" });
			const one = {
				Sqrt: Math.sqrt,
				Abs: Math.abs,
				Floor: Math.floor,
				Ceil: Math.ceil,
				Trunc: Math.trunc,
				Round: (x) => Number.isFinite(x) ? Math.sign(x) * Math.round(Math.abs(x)) : x,
				RoundToEven: (x) => {
					const r = Math.round(x);
					return Math.abs(x % 1) === .5 && r % 2 !== 0 ? r - 1 : r;
				},
				Log: Math.log,
				Log2: Math.log2,
				Log10: Math.log10,
				Log1p: Math.log1p,
				Exp: Math.exp,
				Exp2: (x) => 2 ** x,
				Sin: Math.sin,
				Cos: Math.cos,
				Tan: Math.tan,
				Asin: Math.asin,
				Acos: Math.acos,
				Atan: Math.atan,
				Sinh: Math.sinh,
				Cosh: Math.cosh,
				Tanh: Math.tanh,
				Cbrt: Math.cbrt
			}, two = {
				Pow: Math.pow,
				Max: Math.max,
				Min: Math.min,
				Mod: (x, y) => x % y,
				Hypot: Math.hypot,
				Atan2: Math.atan2,
				Dim: (x, y) => Math.max(x - y, 0),
				Copysign: (x, y) => Math.sign(y) < 0 || Object.is(y, -0) ? -Math.abs(x) : Math.abs(x)
			};
			if (one[fn]) {
				arity(1);
				return f(one[fn](F(0)));
			}
			if (two[fn]) {
				arity(2);
				return f(two[fn](F(0), F(1)));
			}
			if (fn === "Inf") {
				arity(1);
				return f(F(0) >= 0 ? Infinity : -Infinity);
			}
			if (fn === "NaN") {
				arity(0);
				return f(NaN);
			}
			if (fn === "IsNaN") {
				arity(1);
				return val("bool", Number.isNaN(F(0)));
			}
			if (fn === "IsInf") {
				arity(2);
				const x = F(0), sign = F(1);
				return val("bool", sign > 0 ? x === Infinity : sign < 0 ? x === -Infinity : Math.abs(x) === Infinity);
			}
			if (fn === "Signbit") {
				arity(1);
				const x = F(0);
				return val("bool", x < 0 || Object.is(x, -0));
			}
			fail("not supported in gothik yet: math." + fn, n, "UNSUPPORTED");
		}
		*library(name, args, task, n, arity) {
			const dot = name.indexOf("."), pkg = name.slice(0, dot), fn = name.slice(dot + 1), S = (i) => {
				const v = args[i];
				if (v?.type.kind !== "string") fail(name + " expects a string argument.", n, "TYPE");
				return v.value;
			}, I = (i) => this.integer(args[i], n), str = (text) => {
				if (text.length > LIMITS.stringBytes) fail("String size limit reached.", n, "LIMIT");
				return val("string", text);
			}, nothing = this.tuple(), callBool = function* (f, values) {
				return !!(yield* this.call(f, values, task, n)).value;
			}.bind(this), ascending = function* (a, b) {
				return this.order(a, b, n) < 0;
			}.bind(this);
			if (pkg === "math") return this.mathCall(fn, args, n, arity);
			switch (name) {
				case "strings.Split":
				case "strings.SplitN": {
					arity(name === "strings.Split" ? 2 : 3);
					const s = S(0), sep = S(1), limit = name === "strings.SplitN" ? I(2) : -1;
					if (limit === 0) return this.sliceOf({ kind: "string" }, []);
					const parts = [];
					if (sep === "") {
						let used = 0;
						for (const rune of decodeBytes(s).runes) {
							if (limit > 0 && parts.length === limit - 1) break;
							parts.push(s.slice(rune.offset, rune.offset + rune.size));
							used = rune.offset + rune.size;
						}
						if (used < s.length) parts.push(s.slice(used));
					} else {
						let rest = s;
						while (limit < 0 || parts.length < limit - 1) {
							const at = rest.indexOf(sep);
							if (at < 0) break;
							parts.push(rest.slice(0, at));
							rest = rest.slice(at + sep.length);
						}
						parts.push(rest);
					}
					return this.stringSlice(parts);
				}
				case "strings.Join":
					arity(2);
					return str(this.items(args[0]).map((item) => item.value).join(S(1)));
				case "strings.Fields":
					arity(1);
					return this.stringSlice(decodeBytes(S(0)).text.split(/[\s\u0085]+/u).filter(Boolean).map(encodeBytes));
				case "strings.FieldsFunc": {
					arity(2);
					const s = S(0), parts = [];
					let start = -1;
					for (const rune of decodeBytes(s).runes) if (yield* callBool(args[1], [val("rune", rune.cp)])) {
						if (start >= 0) parts.push(s.slice(start, rune.offset));
						start = -1;
					} else if (start < 0) start = rune.offset;
					if (start >= 0) parts.push(s.slice(start));
					return this.stringSlice(parts);
				}
				case "strings.Repeat": {
					arity(2);
					const count = I(1);
					if (count < 0) fail("panic: strings: negative Repeat count", n);
					if (S(0).length * count > LIMITS.stringBytes) fail("String size limit reached.", n, "LIMIT");
					return str(S(0).repeat(count));
				}
				case "strings.Replace":
				case "strings.ReplaceAll": {
					arity(name === "strings.Replace" ? 4 : 3);
					const s = S(0), old = S(1), next = S(2);
					let limit = name === "strings.Replace" ? I(3) : -1, out = "";
					if (old === "") {
						const runes = decodeBytes(s).runes;
						for (let i = 0; i <= runes.length; i++) {
							if (limit !== 0) {
								out += next;
								limit--;
							}
							if (i < runes.length) out += s.slice(runes[i].offset, runes[i].offset + runes[i].size);
							if (out.length > LIMITS.stringBytes) break;
						}
					} else {
						let at = 0;
						while (limit !== 0) {
							const found = s.indexOf(old, at);
							if (found < 0) break;
							out += s.slice(at, found) + next;
							at = found + old.length;
							limit--;
							if (out.length > LIMITS.stringBytes) break;
						}
						out += s.slice(at);
					}
					return str(out);
				}
				case "strings.HasPrefix":
					arity(2);
					return val("bool", S(0).startsWith(S(1)));
				case "strings.HasSuffix":
					arity(2);
					return val("bool", S(0).endsWith(S(1)));
				case "strings.Contains":
					arity(2);
					return val("bool", S(0).includes(S(1)));
				case "strings.Index":
					arity(2);
					return val("int", S(0).indexOf(S(1)));
				case "strings.LastIndex":
					arity(2);
					return val("int", S(0).lastIndexOf(S(1)));
				case "strings.IndexByte":
					arity(2);
					return val("int", S(0).indexOf(String.fromCharCode(I(1) & 255)));
				case "strings.IndexRune":
					arity(2);
					return val("int", decodeBytes(S(0)).runes.find((rune) => rune.cp === I(1))?.offset ?? -1);
				case "strings.ContainsRune":
					arity(2);
					return val("bool", decodeBytes(S(0)).runes.some((rune) => rune.cp === I(1)));
				case "strings.IndexAny":
				case "strings.ContainsAny": {
					arity(2);
					const set = this.runeSet(S(1)), hit = decodeBytes(S(0)).runes.find((rune) => set.has(rune.cp));
					return name === "strings.ContainsAny" ? val("bool", !!hit) : val("int", hit ? hit.offset : -1);
				}
				case "strings.IndexFunc":
				case "strings.ContainsFunc":
					arity(2);
					for (const rune of decodeBytes(S(0)).runes) if (yield* callBool(args[1], [val("rune", rune.cp)])) return name === "strings.IndexFunc" ? val("int", rune.offset) : val("bool", true);
					return name === "strings.IndexFunc" ? val("int", -1) : val("bool", false);
				case "strings.TrimSpace":
					arity(1);
					return str(S(0).replace(/^(?:[\t\n\v\f\r ]|\xc2[\x85\xa0])+|(?:[\t\n\v\f\r ]|\xc2[\x85\xa0])+$/g, ""));
				case "strings.Trim":
				case "strings.TrimLeft":
				case "strings.TrimRight":
				case "strings.TrimFunc":
				case "strings.TrimLeftFunc":
				case "strings.TrimRightFunc": {
					arity(2);
					const s = S(0), runes = decodeBytes(s).runes, byFunc = name.endsWith("Func"), set = byFunc ? null : this.runeSet(S(1)), strip = function* (rune) {
						return byFunc ? yield* callBool(args[1], [val("rune", rune.cp)]) : set.has(rune.cp);
					};
					let start = 0, end = runes.length;
					if (!/Right/.test(name)) while (start < end && (yield* strip(runes[start]))) start++;
					if (!/Left/.test(name)) while (end > start && (yield* strip(runes[end - 1]))) end--;
					return str(start < end ? s.slice(runes[start].offset, runes[end - 1].offset + runes[end - 1].size) : "");
				}
				case "strings.TrimPrefix": {
					arity(2);
					const s = S(0), prefix = S(1);
					return str(s.startsWith(prefix) ? s.slice(prefix.length) : s);
				}
				case "strings.TrimSuffix": {
					arity(2);
					const s = S(0), suffix = S(1);
					return str(suffix && s.endsWith(suffix) ? s.slice(0, s.length - suffix.length) : s);
				}
				case "strings.Count": {
					arity(2);
					const s = S(0), sub = S(1);
					if (!sub) return val("int", decodeBytes(s).runes.length + 1);
					let count = 0;
					for (let at = s.indexOf(sub); at >= 0; at = s.indexOf(sub, at + sub.length)) count++;
					return val("int", count);
				}
				case "strings.EqualFold":
					arity(2);
					return val("bool", this.caseMap(S(0), false) === this.caseMap(S(1), false));
				case "strings.ToUpper":
				case "strings.ToTitle":
				case "strings.ToLower":
					arity(1);
					return str(this.caseMap(S(0), name !== "strings.ToLower"));
				case "strings.Compare": {
					arity(2);
					const a = S(0), b = S(1);
					return val("int", a < b ? -1 : a > b ? 1 : 0);
				}
				case "strings.Cut": {
					arity(2);
					const s = S(0), sep = S(1), at = s.indexOf(sep);
					return at < 0 ? this.tuple(str(s), str(""), val("bool", false)) : this.tuple(str(s.slice(0, at)), str(s.slice(at + sep.length)), val("bool", true));
				}
				case "strings.Map": {
					arity(2);
					let out = "";
					for (const rune of decodeBytes(S(1)).runes) {
						const mapped = this.integer(yield* this.call(args[0], [val("rune", rune.cp)], task, n), n);
						if (mapped >= 0) out += encodeBytes(String.fromCodePoint(mapped > 1114111 || mapped >= 55296 && mapped <= 57343 ? 65533 : mapped));
					}
					return str(out);
				}
				case "strconv.Itoa":
					arity(1);
					return str(String(BigInt(args[0].value)));
				case "strconv.FormatInt":
				case "strconv.FormatUint": {
					arity(2);
					const base = I(1);
					if (base < 2 || base > 36) fail("panic: strconv: illegal AppendInt/FormatInt base", n);
					return str(BigInt(args[0].value).toString(base));
				}
				case "strconv.Atoi":
				case "strconv.ParseInt":
				case "strconv.ParseUint": {
					const atoi = name === "strconv.Atoi", unsigned = name === "strconv.ParseUint";
					arity(atoi ? 1 : 3);
					const result = this.parseInteger(S(0), atoi ? 10 : I(1), atoi ? 0 : I(2), unsigned);
					return this.tuple(this.number(result.value || 0n, { kind: atoi ? "int" : unsigned ? "uint64" : "int64" }), result.error ? this.numError(fn, S(0), result.error) : this.nilError());
				}
				case "strconv.ParseFloat": {
					arity(2);
					const text = S(0);
					let number = 0, error = null;
					if (/^[+-]?(inf|infinity)$/i.test(text)) number = text[0] === "-" ? -Infinity : Infinity;
					else if (/^[+-]?nan$/i.test(text)) number = NaN;
					else if (/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(text)) {
						try {
							number = rationalFloat(decimalFraction(text.replace(/^\+/, "")), I(1) === 32 ? 32 : 64);
						} catch {
							number = /^[+-]?0*\.?0*[eE]-/.test(text) ? 0 : text[0] === "-" ? -Infinity : Infinity;
						}
						if (!Number.isFinite(number)) error = "value out of range";
					} else error = "invalid syntax";
					return this.tuple(this.number(number, { kind: "float64" }), error ? this.numError(fn, text, error) : this.nilError());
				}
				case "strconv.FormatFloat": {
					arity(4);
					const value = I(3) === 32 ? Math.fround(Number(args[0].value)) : Number(args[0].value), verb = String.fromCharCode(I(1)), precision = I(2);
					if (precision >= 0 || !Number.isFinite(value)) return str(["e", "E"].includes(verb) ? scientificFloat(value, Math.max(0, precision), verb === "E") : ["g", "G"].includes(verb) ? generalFloat(value, precision < 0 ? null : precision, false, verb === "G") : fixedFloat(value, Math.max(0, precision)));
					const [mantissa, exponent] = value.toExponential().split("e"), digits = mantissa.replace(/^-|\./g, "").length;
					return str(["e", "E"].includes(verb) ? scientificFloat(value, digits - 1, verb === "E") : ["g", "G"].includes(verb) ? generalFloat(value, null, false, verb === "G") : fixedFloat(value, Math.max(0, digits - 1 - Number(exponent))));
				}
				case "strconv.Quote":
					arity(1);
					return str(encodeBytes(this.quoteString(S(0))));
				case "strconv.QuoteRune":
					arity(1);
					return str(encodeBytes("'" + this.quoteRune(I(0), 39) + "'"));
				case "strconv.ParseBool": {
					arity(1);
					const text = S(0);
					if ([
						"1",
						"t",
						"T",
						"TRUE",
						"true",
						"True"
					].includes(text)) return this.tuple(val("bool", true), this.nilError());
					if ([
						"0",
						"f",
						"F",
						"FALSE",
						"false",
						"False"
					].includes(text)) return this.tuple(val("bool", false), this.nilError());
					return this.tuple(val("bool", false), this.numError(fn, text, "invalid syntax"));
				}
				case "strconv.FormatBool":
					arity(1);
					return str(String(args[0].value));
				case "sort.Ints":
				case "sort.Strings":
				case "sort.Float64s":
				case "slices.Sort":
					arity(1);
					yield* this.sortSlice(args[0], ascending, n);
					return nothing;
				case "sort.Slice":
				case "sort.SliceStable": {
					arity(2);
					const s = args[0].type.kind === "interface" ? args[0].dynamic : args[0];
					yield* this.sortSlice(s, (a, b, i, j) => callBool(args[1], [val("int", i), val("int", j)]), n);
					return nothing;
				}
				case "slices.SortFunc":
				case "slices.SortStableFunc":
					yield* this.sortSlice(args[0], function* (a, b) {
						return this.integer(yield* this.call(args[1], [a, b], task, n), n) < 0;
					}.bind(this), n);
					return nothing;
				case "sort.IntsAreSorted":
				case "sort.StringsAreSorted":
				case "sort.Float64sAreSorted":
				case "slices.IsSorted": {
					arity(1);
					const values = this.items(args[0]);
					return val("bool", values.every((value, i) => !i || this.order(values[i - 1], value, n) <= 0));
				}
				case "sort.Search": {
					arity(2);
					let low = 0, high = I(0);
					while (low < high) {
						const middle = low + high >> 1;
						if (yield* callBool(args[1], [val("int", middle)])) high = middle;
						else low = middle + 1;
					}
					return val("int", low);
				}
				case "sort.SearchInts":
				case "sort.SearchStrings":
				case "sort.SearchFloat64s":
				case "slices.BinarySearch": {
					arity(2);
					const values = this.items(args[0]);
					let low = 0, high = values.length;
					while (low < high) {
						const middle = low + high >> 1;
						if (this.order(values[middle], args[1], n) >= 0) high = middle;
						else low = middle + 1;
					}
					return name === "slices.BinarySearch" ? this.tuple(val("int", low), val("bool", low < values.length && this.order(values[low], args[1], n) === 0)) : val("int", low);
				}
				case "sort.IntSlice":
				case "sort.StringSlice":
				case "sort.Float64Slice":
					arity(1);
					return {
						...args[0],
						type: {
							...args[0].type,
							name
						}
					};
				case "sort.Reverse":
					arity(1);
					return {
						type: {
							kind: "sortreverse",
							name: "*sort.reverse"
						},
						inner: args[0]
					};
				case "sort.Sort":
				case "sort.Stable": {
					arity(1);
					let data = args[0].type.kind === "interface" ? args[0].dynamic : args[0], reverse = false;
					if (data?.type.kind === "sortreverse") {
						reverse = true;
						data = data.inner.type.kind === "interface" ? data.inner.dynamic : data.inner;
					}
					if (!data) fail("panic: runtime error: invalid memory address or nil pointer dereference", n);
					if (/^sort\.(Int|String|Float64)Slice$/.test(data.type.name || "")) {
						yield* this.sortSlice(data, function* (a, b) {
							return this.order(reverse ? b : a, reverse ? a : b, n) < 0;
						}.bind(this), n);
						return nothing;
					}
					const count = this.integer(yield* this.callMethod(data, "Len", [], task, n), n);
					for (let i = 1; i < count; i++) for (let j = i; j > 0; j--) {
						if (!(yield* this.callMethod(data, "Less", reverse ? [val("int", j - 1), val("int", j)] : [val("int", j), val("int", j - 1)], task, n)).value) break;
						yield* this.callMethod(data, "Swap", [val("int", j), val("int", j - 1)], task, n);
					}
					return nothing;
				}
				case "slices.Contains":
				case "slices.Index": {
					arity(2);
					const at = this.items(args[0]).findIndex((item) => this.binary("==", item, args[1], n).value);
					return name === "slices.Contains" ? val("bool", at >= 0) : val("int", at);
				}
				case "slices.IndexFunc":
				case "slices.ContainsFunc": {
					arity(2);
					const values = this.items(args[0]);
					for (let i = 0; i < values.length; i++) if (yield* callBool(args[1], [values[i]])) return name === "slices.IndexFunc" ? val("int", i) : val("bool", true);
					return name === "slices.IndexFunc" ? val("int", -1) : val("bool", false);
				}
				case "slices.Reverse": {
					arity(1);
					const s = args[0];
					this.items(s).map((item) => this.copy(item)).reverse().forEach((item, i) => this.write(s.object.cells[s.offset + i], item, n));
					return nothing;
				}
				case "slices.Max":
				case "slices.Min": {
					arity(1);
					const values = this.items(args[0]);
					if (!values.length) fail("panic: " + name + ": empty list", n);
					let best = values[0];
					for (const item of values.slice(1)) if (this.order(item, best, n) * (name === "slices.Max" ? -1 : 1) < 0) best = item;
					return this.copy(best);
				}
				case "slices.Equal": {
					arity(2);
					const a = this.items(args[0]), b = this.items(args[1]);
					return val("bool", a.length === b.length && a.every((item, i) => this.binary("==", item, b[i], n).value));
				}
				case "slices.Insert": {
					if (args.length < 2) fail("slices.Insert needs a slice and an index.", n, "TYPE");
					const s = args[0], at = I(1), extra = args.slice(2).map((item) => this.copy(this.assignable(item, s.type.elem, n)));
					if (at < 0 || at > s.len) fail("panic: runtime error: slice bounds out of range [:" + at + "] with length " + s.len, n);
					const values = this.items(s).map((item) => this.copy(item));
					values.splice(at, 0, ...extra);
					if (s.object && values.length <= s.cap) {
						values.forEach((item, i) => this.write(s.object.cells[s.offset + i], item, n));
						return {
							...s,
							len: values.length
						};
					}
					return this.sliceOf(s.type, values);
				}
				case "slices.Delete":
				case "slices.Compact": {
					const s = args[0], values = this.items(s).map((item) => this.copy(item));
					let kept;
					if (name === "slices.Delete") {
						arity(3);
						const i = I(1), j = I(2);
						if (i < 0 || j < i || j > s.len) fail("panic: runtime error: slice bounds out of range [" + i + ":" + j + "]", n);
						kept = values.slice(0, i).concat(values.slice(j));
					} else {
						arity(1);
						kept = values.filter((item, i) => !i || !this.binary("==", item, values[i - 1], n).value);
					}
					kept.forEach((item, k) => this.write(s.object.cells[s.offset + k], item, n));
					for (let k = kept.length; k < values.length; k++) this.write(s.object.cells[s.offset + k], this.zero(s.type.elem), n);
					return {
						...s,
						len: kept.length
					};
				}
				case "slices.Clone":
					arity(1);
					return args[0].object ? this.sliceOf(args[0].type, this.items(args[0]), true) : { ...args[0] };
				case "slices.Values":
				case "slices.All":
				case "slices.Backward": {
					arity(1);
					const s = args[0], rows = [...Array(s.len || 0).keys()], read = (i) => s.object.cells[s.offset + i].value;
					if (name === "slices.Backward") rows.reverse();
					return name === "slices.Values" ? this.iterator([s.type.elem], rows.map((i) => () => [read(i)]), "slices.Values") : this.iterator([{ kind: "int" }, s.type.elem], rows.map((i) => () => [val("int", i), read(i)]), name);
				}
				case "slices.Collect":
				case "slices.Sorted": {
					arity(1);
					const { rows, yieldType } = yield* this.seqValues(args[0], task, n), result = this.sliceOf(yieldType.params[0]?.type || { kind: "int" }, rows.map((row) => row[0]));
					if (name === "slices.Sorted" && result.object) yield* this.sortSlice(result, ascending, n);
					return result;
				}
				case "maps.Keys":
				case "maps.Values":
				case "maps.All": {
					arity(1);
					const m = args[0], rows = [...m.object?.entries.keys() || []].map((key) => () => {
						const entry = m.object.entries.get(key);
						return entry && (name === "maps.Keys" ? [entry.key] : name === "maps.Values" ? [entry.cell.value] : [entry.key, entry.cell.value]);
					});
					return this.iterator(name === "maps.All" ? [m.type.key, m.type.elem] : [name === "maps.Keys" ? m.type.key : m.type.elem], rows, name);
				}
				case "maps.Clone": {
					arity(1);
					const m = args[0];
					if (!m.object) return { ...m };
					const copy = {
						type: m.type,
						object: this.object("map", [], { entries: /* @__PURE__ */ new Map() })
					};
					for (const [key, entry] of m.object.entries) copy.object.entries.set(key, {
						key: this.copy(entry.key),
						cell: this.cell(this.copy(entry.cell.value))
					});
					return copy;
				}
				case "maps.Collect": {
					arity(1);
					const { rows, yieldType } = yield* this.seqValues(args[0], task, n), m = {
						type: {
							kind: "map",
							key: yieldType.params[0].type,
							elem: yieldType.params[1].type
						},
						object: this.object("map", [], { entries: /* @__PURE__ */ new Map() })
					};
					for (const [key, value] of rows) m.object.entries.set(this.mapKey(m, key, n), {
						key,
						cell: this.cell(this.copy(value))
					});
					return m;
				}
				case "time.Duration":
					arity(1);
					return {
						...this.convert(args[0], { kind: "int64" }, n, !!args[0].constexpr),
						type: {
							kind: "int64",
							name: "time.Duration"
						}
					};
				case "cmp.Compare":
					arity(2);
					return val("int", this.order(args[0], args[1], n));
				case "cmp.Less":
					arity(2);
					return val("bool", this.order(args[0], args[1], n) < 0);
				case "unicode.IsUpper":
				case "unicode.IsLower":
				case "unicode.IsDigit":
				case "unicode.IsNumber":
				case "unicode.IsLetter":
				case "unicode.IsSpace":
				case "unicode.IsPunct":
				case "unicode.IsPrint": {
					arity(1);
					const cp = I(0), char = cp >= 0 && cp <= 1114111 && !(cp >= 55296 && cp <= 57343) ? String.fromCodePoint(cp) : "";
					return val("bool", !!char && {
						IsUpper: /\p{Lu}/u,
						IsLower: /\p{Ll}/u,
						IsDigit: /\p{Nd}/u,
						IsNumber: /\p{N}/u,
						IsLetter: /\p{L}/u,
						IsSpace: /[\t\n\v\f\r \u0085 \p{Z}]/u,
						IsPunct: /\p{P}/u,
						IsPrint: /[\p{L}\p{M}\p{N}\p{P}\p{S} ]/u
					}[fn].test(char));
				}
				case "unicode.ToUpper":
				case "unicode.ToLower":
				case "unicode.ToTitle": {
					arity(1);
					const cp = I(0);
					if (cp < 0 || cp > 1114111 || cp >= 55296 && cp <= 57343) return val("rune", cp);
					const char = String.fromCodePoint(cp), mapped = fn === "ToLower" ? char.toLowerCase() : char.toUpperCase();
					return val("rune", [...mapped].length === 1 ? mapped.codePointAt(0) : cp);
				}
				case "utf8.RuneCountInString":
					arity(1);
					return val("int", decodeBytes(S(0)).runes.length);
				case "utf8.RuneLen": {
					arity(1);
					const cp = I(0);
					return val("int", cp < 0 || cp > 1114111 || cp >= 55296 && cp <= 57343 ? -1 : cp < 128 ? 1 : cp < 2048 ? 2 : cp < 65536 ? 3 : 4);
				}
				case "utf8.ValidString":
					arity(1);
					return val("bool", !decodeBytes(S(0)).runes.some((rune) => rune.cp === 65533 && rune.size === 1));
				case "rand.Intn":
				case "rand.IntN": {
					arity(1);
					const bound = I(0);
					if (bound <= 0) fail("panic: invalid argument to " + fn, n);
					return val("int", this.pick(bound));
				}
				case "rand.Int":
					arity(0);
					return val("int", this.random() >>> 1);
				case "rand.Float64":
					arity(0);
					return this.number(this.random() / 4294967296, { kind: "float64" });
				case "rand.Seed":
					arity(1);
					return nothing;
				case "rand.Shuffle":
					arity(2);
					for (let i = I(0) - 1; i > 0; i--) yield* this.call(args[1], [val("int", i), val("int", this.pick(i + 1))], task, n);
					return nothing;
				case "errors.Join": {
					const errs = args.filter((value) => this.errorDynamic(value));
					if (!errs.length) return this.nilError();
					const texts = [];
					for (const value of errs) texts.push(this.formatValue(yield* this.stringify(value, "v", false, task, n), "v", "", 0, null, n));
					return this.errorValue(encodeBytes(texts.join("\n")), errs, "*errors.joinError");
				}
			}
		}
		reachable() {
			const objects = /* @__PURE__ */ new Set(), cells = /* @__PURE__ */ new Set(), environments = /* @__PURE__ */ new Set();
			const cell = (value) => {
				if (!value || cells.has(value)) return;
				cells.add(value);
				if (value.owner) object(value.owner);
				visit(value.value);
			};
			const environment = (env) => {
				if (!env || environments.has(env)) return;
				environments.add(env);
				for (const value of env.vars.values()) cell(value);
				environment(env.parent);
			};
			const object = (value) => {
				if (!value || objects.has(value)) return;
				objects.add(value);
				for (const item of value.cells || []) cell(item);
				for (const item of value.entries?.values() || []) cell(item.cell);
				for (const item of value.buffer || []) visit(item);
				for (const item of value.causes || []) visit(item);
			};
			const visit = (value) => {
				if (!value) return;
				if (value.type.kind === "context") {
					if (value.object?.done) visit(value.object.done);
					for (const item of value.object?.values.values() || []) visit(item);
					return;
				}
				if (value.type.kind === "interface") visit(value.dynamic);
				if (value.type.kind === "function") environment(value.env);
				if (value.type.kind === "timer") visit(value.channel);
				object(value.object);
				cell(value.cell);
			};
			environment(this.global);
			for (const task of this.tasks) if (!["finished", "stopped"].includes(task.state)) {
				environment(task.scope);
				visit(task.pending);
				if (!task.frames.length) {
					visit(task.target);
					(task.args || []).forEach(visit);
				}
				for (const frame of task.frames) {
					environment(frame.scope);
					for (const deferred of frame.deferred || []) {
						visit(deferred.target);
						deferred.args.forEach(visit);
					}
				}
			}
			for (const timer of this.timers) if (timer.active && timer.channel) visit(timer.channel);
			return objects;
		}
		growCap(old, need, elem) {
			let size = 1;
			try {
				size = this.layout(elem).size || 1;
			} catch {}
			let c = old * 2;
			if (need > c) c = need;
			else if (old >= 256) {
				c = old;
				while (c < need) c += c + 768 >> 2;
			}
			const bytes = c * size;
			const rounded = bytes <= 32768 ? [
				8,
				16,
				24,
				32,
				48,
				64,
				80,
				96,
				112,
				128,
				144,
				160,
				176,
				192,
				208,
				224,
				240,
				256,
				288,
				320,
				352,
				384,
				416,
				448,
				480,
				512,
				576,
				640,
				704,
				768,
				896,
				1024,
				1152,
				1280,
				1408,
				1536,
				1792,
				2048,
				2304,
				2688,
				3072,
				3200,
				3456,
				4096,
				4864,
				5376,
				6144,
				6528,
				6784,
				6912,
				8192,
				9472,
				9728,
				10240,
				10880,
				12288,
				13568,
				14336,
				16384,
				18432,
				19072,
				20480,
				21760,
				24576,
				27264,
				28672,
				32768
			].find((k) => k >= bytes) : Math.ceil(bytes / 8192) * 8192;
			return Math.max(need, Math.floor(rounded / size));
		}
		modelBytes(object) {
			if (object.modelSize !== void 0) return object.modelSize;
			let size = 0;
			for (const cell of object.cells) try {
				size += this.layout(cell.value.type).size;
			} catch {}
			return object.modelSize = size;
		}
		modelStats() {
			const live = this.objects.filter((object) => !object.freed), alloc = live.reduce((sum, object) => sum + this.modelBytes(object), 0);
			return {
				Alloc: alloc,
				TotalAlloc: this.objects.reduce((sum, object) => sum + this.modelBytes(object), 0),
				Mallocs: this.objects.length,
				Frees: this.objects.length - live.length,
				HeapAlloc: alloc,
				HeapObjects: live.length,
				NextGC: Math.min(Number(this.memoryLimit), Math.ceil(alloc * (1 + Math.max(0, this.gcPercent) / 100))),
				NumGC: this.gcCount
			};
		}
		statementKind(n) {
			if (n.kind === "go") return "spawn";
			if (n.kind === "send") return "send";
			if (n.kind === "declare" || n.kind === "assign" && n.op === ":=") return "declare";
			if (n.kind === "expression") {
				if (this.fx.some((e) => e.type === "output")) return "print";
				const name = n.value.callee?.kind === "select" && n.value.callee.name;
				if (name === "Lock" || name === "RLock") return "lock";
				if (name === "Unlock" || name === "RUnlock") return "unlock";
			}
			return this.fx.some((e) => e.type === "wake") ? "wake" : "assign";
		}
		gcTrigger() {
			const limit = this.memoryLimit < 9223372036854775807n ? Number(this.memoryLimit) : null;
			if (this.gcPercent < 0) return limit;
			return limit === null ? this.gcGoal : Math.min(this.gcGoal, limit);
		}
		gcSafe(task) {
			return this.gcPhase === "idle" && task.frames.length <= 1 && this.tasks.every((t) => t === task || ["finished", "stopped"].includes(t.state) || !t.frames.length || t.boundary);
		}
		*collect(n) {
			this.gcDue = false;
			this.gcPhase = "roots";
			const reachable = this.reachable();
			this.markedObjects = new Set(reachable);
			yield {
				node: n,
				title: "Simplified GC: record the roots.",
				kind: "gc-roots"
			};
			this.gcPhase = "mark";
			for (const object of this.objects) object.color = this.markedObjects.has(object) ? "grey" : "white";
			yield {
				node: n,
				title: "Simplified GC: discover reachable storage.",
				kind: "gc-mark"
			};
			for (const object of this.markedObjects) object.color = "black";
			yield {
				node: n,
				title: "Simplified GC: scan discovered storage.",
				kind: "gc-mark"
			};
			this.gcPhase = "sweep";
			for (const object of this.reachable()) this.markedObjects.add(object);
			for (const object of this.objects) if (!this.markedObjects.has(object) && !object.freed) {
				object.freed = true;
				this.liveObjects--;
				this.cells -= object.cells.length;
				this.fx.push({
					type: "free",
					id: object.id
				});
			}
			if ([...this.reachable()].some((object) => object.freed)) fail("Model invariant failed: reachable storage was freed.", n, "MODEL");
			yield {
				node: n,
				title: "Simplified GC: reclaim unreachable storage.",
				kind: "gc-sweep"
			};
			this.gcCount++;
			this.gcPhase = "idle";
			this.gcGoal = Math.max(this.gcMinimum, Math.ceil(this.modelStats().HeapAlloc * (1 + Math.max(0, this.gcPercent) / 100)));
		}
		captures(f) {
			this.captureCache ?? (this.captureCache = /* @__PURE__ */ new WeakMap());
			if (!f?.body) return [];
			if (!this.captureCache.has(f)) {
				const inner = /* @__PURE__ */ new Set([...(f.params || []).map((p) => p.name), ...f.resultNames || []]), used = /* @__PURE__ */ new Set(), seen = /* @__PURE__ */ new Set(), walk = (n) => {
					if (!n || typeof n !== "object" || seen.has(n)) return;
					seen.add(n);
					if (Array.isArray(n)) {
						n.forEach(walk);
						return;
					}
					if (n.kind === "declare") n.names.forEach((x) => inner.add(x));
					if ((n.kind === "assign" || n.kind === "range") && n.op === ":=") n.left.forEach((x) => x.kind === "name" && inner.add(x.name));
					if (n.kind === "name") used.add(n.name);
					for (const [key, value] of Object.entries(n)) if (key !== "checkedType" && key !== "type" && value && typeof value === "object") walk(value);
				};
				walk(f.body);
				this.captureCache.set(f, [...used].filter((name) => !inner.has(name)));
			}
			return this.captureCache.get(f);
		}
		contextError(name) {
			this.contextErrors ?? (this.contextErrors = /* @__PURE__ */ new Map());
			if (!this.contextErrors.has(name)) this.contextErrors.set(name, this.errorValue(encodeBytes(name === "Canceled" ? "context canceled" : "context deadline exceeded")));
			return this.contextErrors.get(name);
		}
		contextRoot() {
			return {
				type: {
					kind: "context",
					name: "context.Context"
				},
				object: {
					parent: null,
					children: [],
					error: null,
					deadline: null,
					done: null,
					values: /* @__PURE__ */ new Map()
				}
			};
		}
		cancelContext(context, error) {
			const state = context.object;
			if (!state || state.error) return;
			state.error = error;
			const channel = state.done?.object;
			if (channel && !channel.closed) {
				channel.closed = true;
				while (channel.receivers.length) this.wake(channel.receivers.shift(), {
					value: this.zero(channel.elem),
					ok: false
				});
			}
			for (const child of state.children) this.cancelContext(child, error);
			if (state.timer) state.timer.active = false;
		}
		pick(count) {
			return Math.floor(this.random() / 4294967296 * count);
		}
		random() {
			this.seed = Math.imul(this.seed, 1664525) + 1013904223 >>> 0;
			return this.seed;
		}
		selectReady(descriptor, task) {
			const channel = descriptor.channel;
			if (!channel) return false;
			if (channel.closed) return true;
			if (descriptor.kind === "receive" ? channel.buffer.length || channel.senders.length : channel.receivers.length || channel.buffer.length < channel.capacity) return true;
			return this.selectWaiters.some((other) => other !== task && other.state === "waiting" && other.selection?.some((candidate) => candidate.channel === channel && candidate.kind !== descriptor.kind));
		}
		wakeSelects() {
			for (const task of this.selectWaiters) if (task.state === "waiting" && task.selection?.some((descriptor) => this.selectReady(descriptor, task))) this.wake(task, null);
			this.selectWaiters = this.selectWaiters.filter((task) => task.selection);
		}
		spawn(target, args, node) {
			if (this.tasks.filter((t) => t.state !== "finished").length >= LIMITS.goroutines || this.tasks.length >= LIMITS.goroutines * 8) fail("Goroutine limit reached: gothik runs at most " + LIMITS.goroutines + " goroutines at once and " + LIMITS.goroutines * 8 + " in total.", node, "LIMIT");
			const task = {
				id: "G" + (this.tasks.length + 1),
				state: "runnable",
				frames: [],
				scope: this.global,
				response: void 0,
				wait: null
			};
			task.gen = this.call(target, args, task, node);
			Object.assign(task, {
				target,
				args,
				firstFrame: "F" + ++this.frameSeq,
				firstName: target.node?.name || target.name || "func literal",
				firstLine: target.node?.line ?? node.line
			});
			this.race?.fork(this.active?.id || "G1", task.id);
			this.tasks.push(task);
			this.fx.push({
				type: "spawn",
				id: task.id,
				parent: this.active?.id || "G1"
			});
			return task;
		}
		wake(task, response) {
			if (task.blockedAt) {
				this.blockProfiles.push({
					...task.blockedAt,
					duration: this.clock - task.blockedAt.start
				});
				task.blockedAt = null;
			}
			task.state = "runnable";
			task.response = response;
			task.wait = null;
			this.fx.push({
				type: "wake",
				id: task.id
			});
		}
		move(value, from, to, channel) {
			this.fx.push({
				type: "move",
				value: this.text(value),
				from,
				to,
				channel: channel.id
			});
		}
		communicate(task, event) {
			const c = event.channel;
			if (event.block === "select") {
				task.state = "waiting";
				task.wait = "select";
				task.selection = event.descriptors;
				if (!this.selectWaiters.includes(task)) this.selectWaiters.push(task);
				return "Wait for a ready channel case.";
			}
			if (event.block === "sleep") {
				task.state = "waiting";
				task.wait = "virtual timer";
				this.timers.push({
					deadline: event.deadline,
					active: true,
					task
				});
				return "Wait on the virtual clock.";
			}
			if (event.block === "mutex") {
				task.state = "waiting";
				task.wait = "mutex";
				event.mutex.waiters.push(task);
				return "Wait for the lock.";
			}
			if (event.block === "condition") {
				task.state = "waiting";
				task.wait = "condition";
				event.condition.waiters.push(task);
				return "Wait for a condition signal.";
			}
			if (event.block === "waitgroup") {
				task.state = "waiting";
				task.wait = "WaitGroup";
				event.group.waiters.push(task);
				return "Wait for all registered work.";
			}
			if (!c) {
				task.state = "waiting";
				task.wait = "nil channel";
				return "A nil channel blocks this goroutine.";
			}
			if (event.block === "send") {
				this.valueClocks.set(event.value, this.race?.release(task.id));
				if (c.closed) fail("panic: send on closed channel", event.node);
				if (c.receivers.length) {
					const receiver = c.receivers.shift();
					this.race?.acquire(task.id, this.race.release(receiver.id));
					this.race?.acquire(receiver.id, this.valueClocks.get(event.value));
					this.move(event.value, task.id, receiver.id, c);
					this.wake(receiver, {
						value: event.value,
						ok: true
					});
					return "Hand a value to " + receiver.id + ".";
				}
				if (c.buffer.length < c.capacity) {
					c.buffer.push(event.value);
					this.move(event.value, task.id, c.id, c);
					return "Place a value in the channel buffer.";
				}
				task.state = "waiting";
				task.wait = "send " + c.id;
				task.waitNode = event.node;
				task.pending = event.value;
				c.senders.push(task);
				return "Wait for a channel receiver.";
			}
			if (c.buffer.length) {
				const value = c.buffer.shift();
				this.move(value, c.id, task.id, c);
				this.race?.acquire(task.id, this.valueClocks.get(value));
				if (c.senders.length) {
					const sender = c.senders.shift();
					c.buffer.push(sender.pending);
					this.move(sender.pending, sender.id, c.id, c);
					this.race?.acquire(sender.id, this.race.release(task.id));
					this.wake(sender, void 0);
				}
				task.response = {
					value,
					ok: true
				};
				return "Receive the oldest buffered value.";
			}
			if (c.senders.length) {
				const sender = c.senders.shift();
				this.race?.acquire(task.id, this.valueClocks.get(sender.pending));
				this.race?.acquire(sender.id, this.race.release(task.id));
				task.response = {
					value: sender.pending,
					ok: true
				};
				this.move(sender.pending, sender.id, task.id, c);
				this.wake(sender, void 0);
				return "Receive a value from " + sender.id + ".";
			}
			if (c.closed) {
				this.race?.acquire(task.id, c.closeClock);
				task.response = {
					value: this.zero(c.elem),
					ok: false
				};
				return "Receive a zero value from a closed channel.";
			}
			task.state = "waiting";
			task.wait = "receive " + c.id;
			c.receivers.push(task);
			return "Wait for a channel sender.";
		}
		snapshot(node, title, status = "running", kind) {
			if (this.states.length >= LIMITS.steps) fail("Trace step limit reached. Shorten the loop or program.", node, "LIMIT");
			if (this.active) this.active.line = node.line;
			const seen = /* @__PURE__ */ new Set(), visible = /* @__PURE__ */ new Set(), fieldNames = /* @__PURE__ */ new Map(), renderValue = (v, depth = 0) => {
				if (depth > LIMITS.displayDepth) return;
				if (v.type.kind === "struct" && v.object) fieldNames.set(v.object, v.type.fields.map((field) => field.name));
				if (v.type.kind === "context" && v.object) {
					if (v.object.done) renderValue(v.object.done, depth + 1);
					for (const value of v.object.values.values()) renderValue(value, depth + 1);
					return;
				}
				if (v.type.kind === "interface" && v.dynamic) renderValue(v.dynamic, depth + 1);
				const o = v.object;
				if (o && !seen.has(o)) {
					seen.add(o);
					o.cells.forEach((c) => renderValue(c.value, depth + 1));
					o.entries?.forEach((e) => renderValue(e.cell.value, depth + 1));
					o.buffer?.forEach((x) => renderValue(x, depth + 1));
					o.causes?.forEach((x) => renderValue(x, depth + 1));
				}
				if (v.cell && !visible.has(v.cell)) {
					visible.add(v.cell);
					renderValue(v.cell.value, depth + 1);
				}
				if (v.type.kind === "function") {
					for (let e = v.env; e && e !== this.global; e = e.parent) for (const c of e.vars.values()) if (!visible.has(c)) {
						visible.add(c);
						renderValue(c.value, depth + 1);
					}
				}
			};
			const box = (name, c) => {
				renderValue(c.value);
				return {
					id: c.id,
					name,
					value: c.value.type.kind === "builtin" ? "function · " + (c.value.name === "context.cancel" ? "cancel" : c.value.name) : [
						"slice",
						"map",
						"channel"
					].includes(c.value.type.kind) && !c.value.object ? "nil" : c.value.type.kind === "string" ? this.quoteString(c.value.value) : c.value.type.kind === "context" ? !c.value.object ? "nil context" : "context · " + (c.value.object.error ? "cancelled" : "active") : c.value.type.kind === "timer" ? "virtual timer · " + (c.value.entry?.active ? "armed" : "stopped") : c.value.type.kind === "time" ? c.value.value + " virtual ns" : c.value.type.kind === "pointer" ? c.value.cell ? "→ " + c.value.cell.id : "nil" : c.value.object ? c.value.type.kind === "waitgroup" ? "remaining: " + c.value.object.count : "→ " + c.value.object.id : c.value.type.kind === "interface" && c.value.dynamic && this.text(c.value) === "<nil>" ? "(" + typeName(c.value.dynamic.type) + ")(nil)" : this.text(c.value),
					kind: c.value.type.kind === "builtin" ? "function" : typeName(c.value.type),
					detail: name + " · " + typeName(c.value.type) + " · model address " + c.id + ". Storage placement and sizes are illustrative."
				};
			};
			const globals = [...this.global.vars].filter(([, c]) => c.value.type.kind !== "function").map(([name, c]) => box(name, c)), stack = [], frames = [];
			for (const task of this.tasks) {
				const ids = /* @__PURE__ */ new Set();
				for (let e = task.scope; e && e !== this.global; e = e.parent) for (const [name, c] of e.vars) {
					if (c.value.type.kind === "type") continue;
					if (c.value.type.kind === "function") {
						renderValue(c.value);
						continue;
					}
					if (ids.has(c.id)) continue;
					ids.add(c.id);
					stack.push({
						...box(name, c),
						name: task.id + " · " + name
					});
				}
				frames.push({
					goroutine: task.id,
					calls: task.frames.map((f) => f.name),
					state: task.state
				});
			}
			const owners = /* @__PURE__ */ new Map(), inline = (v) => INLINE.includes(v?.type.kind) && v.object ? v.object.id : void 0, refOf = (v) => {
				const k = v.type.kind;
				if (k === "interface") return !v.dynamic ? void 0 : inline(v.dynamic) ? { to: v.dynamic.object.id } : refOf(v.dynamic);
				if (k === "pointer") return !v.cell ? void 0 : v.cell.owner && v.cell.owner.kind !== "scalar" ? {
					to: v.cell.owner.id,
					slot: v.cell.owner.cells.indexOf(v.cell)
				} : { to: v.cell.id };
				if (k === "slice") return v.object ? {
					to: v.object.id,
					offset: v.offset || 0,
					len: v.len,
					cap: v.cap
				} : void 0;
				if (k === "timer") return v.channel?.object ? { to: v.channel.object.id } : void 0;
				return v.object?.id && !inline(v) ? { to: v.object.id } : void 0;
			}, vbox = (name, c, extra) => {
				const b = box(name, c), out = {
					id: c.id,
					name,
					value: b.value,
					kind: b.kind
				}, ref = refOf(c.value), own = inline(c.value);
				if (ref) out.ref = ref;
				if (own) {
					out.inline = own;
					owners.set(own, c);
				}
				return Object.assign(out, extra);
			}, pick = (list, name) => {
				const r = name ? list.find((r) => r.name === name) : list[0];
				return r && {
					placement: r.placement === "heap model" ? "heap" : "undetermined",
					reason: r.reason
				};
			};
			const placed = new Set(globals.map((b) => b.id)), frameCells = [], goroutines = this.tasks.map((t) => {
				const frames = t.frames.map((f, i) => {
					const scopes = [], locals = [];
					for (let e = t.frames[i + 1]?.callerScope ?? t.scope; e && e !== this.global; e = e.parent) {
						scopes.unshift(e);
						if (e === f.scope) break;
					}
					for (const e of scopes) for (const [name, c] of e.vars) {
						if (c.value.type.kind === "type") continue;
						if (c.value.type.kind === "function") {
							renderValue(c.value);
							continue;
						}
						locals.push(vbox(name, c));
						placed.add(c.id);
						frameCells.push([
							t.id,
							name,
							c
						]);
					}
					if (f.scope.parent && f.scope.parent !== this.global) for (const name of this.captures(f.node)) {
						const c = f.scope.parent.find(name);
						if (!c || c === this.global.vars.get(name) || ["type", "function"].includes(c.value.type.kind) || locals.some((b) => b.name === name)) continue;
						if (!visible.has(c)) {
							visible.add(c);
							renderValue(c.value);
						}
						locals.push({
							id: c.id,
							name,
							captured: true
						});
					}
					return {
						id: f.id,
						name: f.name,
						line: (i < t.frames.length - 1 ? t.frames[i + 1].callSite?.line : t.line ?? f.node?.line ?? 0) + 1,
						locals
					};
				});
				if (!frames.length && t.firstFrame && !["finished", "stopped"].includes(t.state)) frames.push({
					id: t.firstFrame,
					name: t.firstName,
					line: t.firstLine + 1,
					locals: []
				});
				return {
					id: t.id,
					state: t.state,
					wait: t.wait || null,
					frames
				};
			});
			{
				const ids = new Set(stack.map((b) => b.id));
				for (const [id, name, c] of frameCells) if (!ids.has(c.id)) {
					ids.add(c.id);
					stack.push({
						...box(name, c),
						name: id + " · " + name
					});
				}
			}
			for (const c of visible) if (!stack.some((b) => b.id === c.id) && !globals.some((b) => b.id === c.id)) stack.push(box("referenced value", c));
			const cells = [];
			for (const c of visible) if (!placed.has(c.id) && !(c.owner && c.owner.kind !== "scalar") && !["type", "function"].includes(c.value.type.kind)) {
				const list = this.escapeReport.filter((r) => c.name && r.name === c.name), escape = pick(list.filter((r) => r.site === c.line + 1).concat(list.length === 1 ? list : []));
				cells.push(vbox(c.name || "referenced value", c, {
					escaped: true,
					...escape ? { escape } : {}
				}));
			}
			const objects = this.objects.filter((o) => seen.has(o) && !o.freed).map((o) => ({
				id: o.id,
				kind: o.kind,
				values: o.kind === "channel" ? o.buffer.map((v) => this.text(v)) : o.kind === "map" ? [...o.entries.values()].map((e) => this.text(e.key) + ": " + this.text(e.cell.value)) : o.kind === "waitgroup" ? [o.count] : o.kind === "builder" ? [this.quoteString(o.text)] : o.cells.map((c) => this.text(c.value)),
				detail: o.kind === "channel" ? "Channel capacity " + o.capacity + "; waiting senders " + o.senders.length + "; waiting receivers " + o.receivers.length : o.kind === "map" ? "Deterministic teaching map. Native map layout and iteration order are not modelled." : "Illustrative storage; not a compiler placement report."
			}));
			for (const entry of objects) {
				const o = this.objects[Number(entry.id.slice(1)) - 1], refs = [];
				(o.kind === "channel" ? o.buffer.map((value) => ({ value })) : o.kind === "map" ? [...o.entries.values()].map((e) => e.cell) : o.cells).forEach((c, slot) => {
					const own = inline(c.value);
					if (own) {
						if (c.id) owners.set(own, c);
						refs.push({
							slot,
							to: own,
							inline: true
						});
					} else {
						const ref = refOf(c.value);
						if (ref) refs.push({
							slot,
							...ref
						});
					}
				});
				Object.assign(entry, {
					site: o.site.line + 1,
					refs
				});
				if (fieldNames.has(o)) entry.fields = fieldNames.get(o);
				if (o.kind === "array") entry.cap = o.cells.length;
			}
			for (const entry of objects) {
				const owner = owners.get(entry.id), escape = pick(this.escapeReport.filter((r) => owner ? r.name === owner.name && r.site === entry.site : r.rule === "make" && r.line === entry.site));
				entry.owner = owner?.id || null;
				if (escape) entry.escape = escape;
			}
			this.snapshotValues += stack.length + globals.length + objects.reduce((n, o) => n + o.values.length, 0);
			if (this.snapshotValues > LIMITS.snapshotValues) fail("Trace memory budget reached.", node, "LIMIT");
			const tasks = this.tasks.map((t) => ({
				id: t.id,
				state: t.state,
				wait: t.wait || null
			})), links = stack.concat(globals).filter((b) => b.value.startsWith("→")).map((b) => b.name + " " + b.value).join(" · ");
			const reachableObjects = this.reachable();
			for (const object of reachableObjects) object.live = true;
			this.states.push({
				heapObjects: this.objects.filter((object) => !object.freed).map((object) => ({
					id: object.id,
					color: object.color || "white",
					size: this.modelBytes(object),
					reachable: reachableObjects.has(object),
					kind: object.kind,
					owner: object.holder || null,
					temp: !object.live
				})),
				races: this.race?.snapshot() || [],
				profile: global.GothikProfile?.build(this) || null,
				escape: this.escapeReport,
				processors: this.gomaxprocs,
				virtualTime: this.clock,
				gcGoal: this.gcTrigger(),
				line: node.line,
				title,
				text: status === "finished" ? "main returned. Any remaining goroutines stop with the program." : "JavaScript Go-subset interpreter · deterministic teaching schedule. Inspect values and replay this event.",
				stack,
				globals,
				objects,
				active: this.active?.id || "G1",
				g1: this.tasks[0]?.state || "not started",
				g2: this.tasks[1]?.state || null,
				tasks,
				frames,
				queue: this.tasks.filter((t) => t.state === "runnable" && t !== this.active).map((t) => t.id),
				gc: this.gcPhase,
				modelStats: this.modelStats(),
				gcCount: this.gcCount,
				modelDisclosure: "Simplified model: logical storage accounting on a modeled 64-bit machine; addresses are synthetic, not measured. MemStats values are model counters, not native runtime measurements.",
				allocation: this.objects.length + " model storage request(s) · append capacity uses minimum required space",
				phase: 0,
				output: this.output.replace(/\n$/, ""),
				status,
				stdout: this.output,
				stderr: this.stderr,
				exitStatus: status === "finished" ? 0 : null,
				operations: this.ops,
				changed: [...this.lastChanged],
				links,
				goroutines,
				cells,
				...this.choice ? { choice: this.choice } : {},
				event: {
					kind: kind || (status === "finished" ? "finish" : status === "ready" ? "start" : "assign"),
					line: node.line + 1,
					fx: [...this.fx.filter((e) => e.type !== "alloc" || objects.some((o) => o.id === e.id)), ...this.lastChanged.map((id) => ({
						type: "write",
						id
					}))]
				}
			});
			this.lastChanged = [];
			this.fx = [];
			this.choice = null;
		}
		*initialize(task) {
			for (const n of this.program.globals) yield* this.statement(n, this.global, task);
			const init = this.global.find("init");
			if (init) yield* this.call(init.value, [], task, init.value.node);
			const main = this.global.find("main");
			if (!main) fail("Program needs func main().", {
				line: 0,
				col: 0
			}, "TYPE");
			if (main.value.node.params.length || main.value.node.returns.length) fail("main must have no parameters or results.", main.value.node, "TYPE");
			yield* this.call(main.value, [], task, main.value.node);
		}
		*events() {
			for (const path of this.program.imports) if (!Object.hasOwn(PACKAGES, path)) fail("Import " + path + " is not supported. No filesystem, network or native packages are available.", {
				line: 0,
				col: 0
			}, "UNSUPPORTED");
			for (const f of this.program.functions) {
				if (f.receiver) continue;
				if (this.global.vars.has(f.name)) fail("Duplicate function " + f.name + ".", f, "TYPE");
				this.global.vars.set(f.name, this.cell({
					type: {
						kind: "function",
						params: f.params,
						returns: f.returns
					},
					node: f,
					env: this.global
				}, true));
			}
			const main = {
				id: "G1",
				state: "runnable",
				scope: this.global,
				frames: [],
				response: void 0
			};
			main.gen = this.initialize(main);
			this.tasks.push(main);
			this.snapshot({ line: -1 }, "Ready to run your program.", "ready");
			let cursor = 0;
			while (main.state !== "finished") {
				yield null;
				this.tick(this.location);
				this.wakeSelects();
				let runnable = this.tasks.filter((t) => t.state === "runnable");
				if (!runnable.length && this.timers.some((timer) => timer.active)) {
					this.clock = Math.min(...this.timers.filter((timer) => timer.active).map((timer) => timer.deadline));
					for (const entry of this.timers.filter((timer) => timer.active && timer.deadline <= this.clock)) {
						entry.active = !!entry.interval;
						if (entry.interval) entry.deadline += entry.interval;
						if (entry.callback) entry.callback();
						if (entry.task) this.wake(entry.task, null);
						if (entry.channel) {
							const channel = entry.channel.object, value = {
								type: {
									kind: "time",
									name: "time.Time"
								},
								value: this.clock
							};
							if (channel.receivers.length) this.wake(channel.receivers.shift(), {
								value,
								ok: true
							});
							else if (channel.buffer.length < channel.capacity) channel.buffer.push(value);
						}
					}
					runnable = this.tasks.filter((t) => t.state === "runnable");
					if (!runnable.length) continue;
				}
				if (!runnable.length) fail("fatal error: all goroutines are asleep - deadlock!", this.location, "DEADLOCK");
				let task = null;
				const choosing = this.steered && runnable.length > 1;
				if (choosing) {
					const n = this.choices++, forced = this.picks?.[n];
					task = runnable.find((t) => t.id === forced) || (this.schedule === "random" ? runnable[this.pick(runnable.length)] : null);
					if (task) cursor = (this.tasks.indexOf(task) + 1) % this.tasks.length;
				}
				if (!task) for (let n = 0; n < this.tasks.length; n++) {
					const index = (cursor + n) % this.tasks.length;
					if (this.tasks[index].state === "runnable") {
						task = this.tasks[index];
						cursor = (index + 1) % this.tasks.length;
						break;
					}
				}
				if (choosing) this.choice = {
					n: this.choices - 1,
					runnable: runnable.map((t) => t.id),
					picked: task.id
				};
				this.active = task;
				if (task.resumeError) fail("panic: send on closed channel", task.resumeError);
				const result = task.gen.next(task.response);
				task.response = void 0;
				if (result.done) {
					task.state = "finished";
					if (task === main) {
						for (const t of this.tasks) if (t.state !== "finished") t.state = "stopped";
						this.snapshot(this.location, "main has returned.", "finished");
						break;
					}
					this.snapshot(this.location, task.id + " has finished.", void 0, "return");
					continue;
				}
				const event = result.value;
				task.boundary = !event.block && event.kind !== "call" && event.kind !== "preempt" && task.frames.length <= 1;
				if (event.block) {
					const title = this.communicate(task, event);
					if (task.state === "waiting") task.blockedAt = {
						task: task.id,
						kind: task.wait,
						line: event.node.line + 1,
						start: this.clock
					};
					this.snapshot(event.node, title, void 0, task.state === "waiting" ? event.block === "select" || event.block === "sleep" ? event.block : "block" : event.block === "send" ? "send" : "recv");
				} else this.snapshot(event.node, event.title, void 0, event.kind);
			}
			return this.states;
		}
		execute() {
			const events = this.events();
			let next;
			do
				next = events.next();
			while (!next.done);
			return next.value;
		}
	}
	function validate(program) {
		const seen = /* @__PURE__ */ new Set(), walk = (n, c) => {
			if (!n || typeof n !== "object" || seen.has(n)) return;
			seen.add(n);
			if (Array.isArray(n)) {
				n.forEach((x) => walk(x, c));
				return;
			}
			if (n.kind === "type") return;
			if (n.kind === "function") {
				const fn = {
					labels: /* @__PURE__ */ new Set(),
					gotos: []
				};
				walk(n.body, {
					loop: false,
					breakable: false,
					labels: [],
					fn
				});
				for (const jump of fn.gotos) if (!fn.labels.has(jump.label)) fail("label " + jump.label + " not defined", jump, "TYPE");
				return;
			}
			if (n.kind === "labeled") {
				if (c.fn?.labels.has(n.label)) fail("label " + n.label + " already defined", n, "TYPE");
				c.fn?.labels.add(n.label);
				const kind = n.body.kind;
				walk(n.body, {
					...c,
					labels: [...c.labels, {
						name: n.label,
						loop: ["for", "range"].includes(kind),
						breakable: [
							"for",
							"range",
							"switch",
							"typeswitch",
							"selectstmt"
						].includes(kind),
						target: n.body
					}]
				});
				return;
			}
			if (n.kind === "goto") {
				c.fn?.gotos.push(n);
				return;
			}
			if (n.kind === "break" || n.kind === "continue") {
				if (n.label) {
					const label = c.labels.findLast((l) => l.name === n.label);
					if (!label || (n.kind === "continue" ? !label.loop : !label.breakable) || !c.inside?.has(label.target)) fail("invalid " + n.kind + " label " + n.label, n, "TYPE");
				} else if (n.kind === "break" && !c.loop && !c.breakable || n.kind === "continue" && !c.loop) fail(n.kind + " requires an enclosing loop in the same function.", n, "TYPE");
				return;
			}
			const enter = (extra) => ({
				...c,
				...extra,
				inside: /* @__PURE__ */ new Set([...c.inside || [], n])
			});
			if (n.kind === "selectstmt") {
				for (const item of n.cases) {
					walk(item.operation, c);
					walk(item.body, enter({ breakable: true }));
				}
				return;
			}
			if (n.kind === "switch" || n.kind === "typeswitch") {
				walk(n.init, c);
				walk(n.value, c);
				for (const item of n.cases) {
					walk(item.matches, enter({ breakable: true }));
					walk(item.body, enter({ breakable: true }));
				}
				return;
			}
			if (n.kind === "for" || n.kind === "range") {
				for (const [key, value] of Object.entries(n)) if (key !== "body") walk(value, c);
				walk(n.body, enter({ loop: true }));
				return;
			}
			for (const value of Object.values(n)) if (value && typeof value === "object") walk(value, c);
		};
		walk(program, {
			loop: false,
			breakable: false,
			labels: [],
			fn: null
		});
	}
	function resultOf(machine, states) {
		return {
			demo: null,
			mode: "interpreted",
			states,
			stdout: machine.output,
			stderr: machine.stderr,
			exitStatus: 0,
			operations: machine.ops
		};
	}
	function failure(error, machine) {
		const line = Number.isInteger(error.line) ? error.line : machine?.location.line || 0, col = error.col || 0, code = error.code || "RUNTIME", message = error.control ? "Invalid " + error.control + " outside its permitted context." : error instanceof RangeError ? "Parser or execution nesting limit reached." : error.message || "Program could not be executed.", text = "main.go:" + (line + 1) + ":" + (col + 1) + ": " + message, states = machine?.states || [], exitStatus = code === "LIMIT" || code === "STOPPED" ? null : [
			"TYPE",
			"SYNTAX",
			"UNSUPPORTED",
			"INPUT"
		].includes(code) ? 1 : 2;
		let stderr = text;
		if (exitStatus === 2) {
			const frames = error.frames?.length ? error.frames : [{
				name: "main",
				line: line + 1
			}];
			stderr = message + "\n\ngoroutine " + String(error.goroutine || machine?.active?.id || "G1").replace("G", "") + " [running]:\n" + frames.slice().reverse().map((frame, index) => "main." + frame.name + "()\n	main.go:" + (index === 0 ? line + 1 : frame.line)).join("\n") + "\nexit status 2";
		}
		if (states.length) {
			const last = JSON.parse(JSON.stringify(states.at(-1)));
			if (machine) {
				last.output = machine.output.replace(/\n$/, "");
				last.stdout = machine.output;
			}
			last.status = "error";
			last.title = code === "LIMIT" ? "Simulation limit reached." : "Program stopped.";
			last.text = text;
			last.diagnostic = text;
			last.stderr = (machine?.stderr || "") + stderr;
			last.exitStatus = exitStatus;
			last.line = line;
			last.event = {
				kind: /^panic:/.test(message) || code === "PANIC" ? "panic" : "error",
				line: line + 1,
				fx: [...machine?.fx || []]
			};
			states.push(last);
		}
		return {
			error: text,
			code,
			line: line + 1,
			column: col + 1,
			demo: null,
			mode: "interpreted",
			states,
			stdout: machine?.output || "",
			stderr: (machine?.stderr || "") + stderr,
			exitStatus,
			operations: machine?.ops || 0
		};
	}
	function checked(program, enabled = true) {
		if (!enabled || !global.GothikChecker) return null;
		const result = global.GothikChecker.check(program);
		if (!result.diagnostics.length) return null;
		const first = result.diagnostics[0];
		return {
			demo: null,
			mode: "interpreted",
			states: [],
			code: "TYPE",
			line: first.line,
			column: first.column,
			stdout: "",
			stderr: result.diagnostics.map((problem) => "main.go:" + problem.line + ":" + problem.column + ": " + problem.message).join("\n"),
			exitStatus: 1,
			diagnostics: result.diagnostics,
			error: "main.go:" + first.line + ":" + first.column + ": " + first.message
		};
	}
	function run(source, options = {}) {
		let machine;
		try {
			if (typeof source !== "string") fail("Provide your Go program as text.", {}, "INPUT");
			if (source.length > LIMITS.source) fail("Source limit is " + LIMITS.source + " characters.", {}, "LIMIT");
			const ast = new Parser(tokenize(source)).program();
			validate(ast);
			const problem = checked(ast, options.check !== false);
			if (problem) return problem;
			machine = new Machine(ast, options);
			const states = machine.execute();
			return resultOf(machine, states);
		} catch (error) {
			return failure(error, machine);
		}
	}
	function runSliced(source, { cancelled = () => false, slice = LIMITS.sliceMillis, ...options } = {}) {
		return new Promise((resolve) => {
			let machine, events;
			const stopped = () => ({
				demo: null,
				mode: "interpreted",
				states: machine?.states || [],
				code: "STOPPED",
				error: "Execution stopped."
			});
			try {
				if (typeof source !== "string" || source.length > LIMITS.source) {
					resolve(run(source, options));
					return;
				}
				const ast = new Parser(tokenize(source)).program();
				validate(ast);
				const problem = checked(ast, options.check !== false);
				if (problem) {
					resolve(problem);
					return;
				}
				machine = new Machine(ast, options);
				events = machine.events();
			} catch {
				resolve(run(source, options));
				return;
			}
			const pump = () => {
				if (cancelled()) {
					resolve(stopped());
					return;
				}
				const started = Date.now();
				try {
					do {
						const next = events.next();
						if (next.done) {
							resolve(resultOf(machine, next.value));
							return;
						}
						if (cancelled()) {
							resolve(stopped());
							return;
						}
					} while (Date.now() - started < slice);
					setTimeout(pump, 0);
				} catch (error) {
					resolve(failure(error, machine));
				}
			};
			setTimeout(pump, 0);
		});
	}
	global.GoInterpreter = Object.freeze({
		run,
		runSliced,
		tokens: tokenize,
		limits: LIMITS,
		check: (source) => {
			try {
				return global.GothikChecker.check(new Parser(tokenize(source)).program());
			} catch (error) {
				return {
					ast: null,
					diagnostics: [{
						line: (error.line || 0) + 1,
						column: (error.col || 0) + 1,
						message: error.message,
						code: error.code || "SYNTAX"
					}]
				};
			}
		},
		parse: (source) => new Parser(tokenize(source)).program()
	});
})(globalThis);
(function(global) {
	global.GothikEngine = Object.freeze({
		run: global.GoInterpreter.run,
		runSliced: global.GoInterpreter.runSliced,
		check: global.GoInterpreter.check,
		parse: global.GoInterpreter.parse,
		limits: global.GoInterpreter.limits
	});
})(globalThis);
(function(global) {
	const clone = (value) => JSON.parse(JSON.stringify(value));
	function pack(states, interval = 50) {
		if (states?.__packedTrace) return states.__packedTrace;
		const records = [];
		let previous = null;
		for (let index = 0; index < states.length; index++) {
			const state = states[index];
			if (index % interval === 0) records.push({ key: clone(state) });
			else {
				const set = {}, remove = [];
				for (const [key, value] of Object.entries(state)) if (JSON.stringify(value) !== JSON.stringify(previous[key])) set[key] = clone(value);
				for (const key of Object.keys(previous)) if (!Object.hasOwn(state, key)) remove.push(key);
				records.push({
					set,
					remove
				});
			}
			previous = state;
		}
		return {
			version: 1,
			interval,
			length: states.length,
			records
		};
	}
	function view(data) {
		if (!data || data.version !== 1 || !Number.isInteger(data.interval) || data.interval < 1 || data.length !== data.records.length) throw Error("Invalid trace data.");
		let cachedIndex = -1, cached = null;
		const at = (index) => {
			index = Number(index);
			if (index < 0) index = data.length + index;
			if (!Number.isInteger(index) || index < 0 || index >= data.length) return void 0;
			if (index === cachedIndex) return cached;
			let state, start;
			if (index === cachedIndex + 1 && cached) {
				state = { ...cached };
				start = index;
			} else {
				start = index - index % data.interval;
				state = { ...data.records[start].key };
				start++;
			}
			for (let cursor = start; cursor <= index; cursor++) {
				const record = data.records[cursor];
				if (record.key) state = { ...record.key };
				else {
					for (const key of record.remove) delete state[key];
					Object.assign(state, record.set);
				}
			}
			cached = state;
			cachedIndex = index;
			return state;
		};
		return new Proxy([], {
			get(target, key) {
				if (key === "length") return data.length;
				if (key === "at") return at;
				if (key === "__packedTrace") return data;
				if (key === Symbol.iterator) return function* () {
					for (let index = 0; index < data.length; index++) yield at(index);
				};
				if (typeof key === "string" && /^\d+$/.test(key)) return at(Number(key));
				return Reflect.get(target, key);
			},
			has(target, key) {
				return typeof key === "string" && /^\d+$/.test(key) ? Number(key) < data.length : Reflect.has(target, key);
			}
		});
	}
	global.GothikTrace = Object.freeze({
		pack,
		view,
		from: (states) => view(pack(states))
	});
})(globalThis);
(function(global) {
	const watchdog = global.GoInterpreter.limits.wallClockMillis;
	function start(source, { forceFallback = false, timeout = watchdog, makeWorker = null, ...options } = {}) {
		options = {
			seed: 42,
			...options
		};
		let worker = null, url = null, timer = null, settled = false, cancelled = false, finish;
		const promise = new Promise((resolve) => {
			finish = (result) => {
				if (settled) return;
				settled = true;
				clearTimeout(timer);
				worker?.terminate();
				if (url) URL.revokeObjectURL(url);
				if (result.states && global.GothikTrace && !result.states.__packedTrace) result = {
					...result,
					states: global.GothikTrace.from(result.states)
				};
				resolve(result);
			};
		});
		const stopped = (message) => ({
			demo: null,
			mode: "interpreted",
			states: [],
			code: "STOPPED",
			error: message
		});
		const fallback = () => {
			worker?.terminate();
			worker = null;
			if (url) {
				URL.revokeObjectURL(url);
				url = null;
			}
			global.GoInterpreter.runSliced(source, {
				...options,
				cancelled: () => cancelled
			}).then(finish);
		};
		timer = setTimeout(() => {
			cancelled = true;
			finish(stopped("Execution exceeded the wall-clock limit and was stopped."));
		}, timeout);
		if (!forceFallback && typeof Worker === "function" && makeWorker) try {
			worker = makeWorker();
			worker.onmessage = (event) => {
				const result = event.data;
				result.states = global.GothikTrace.view(result.packedTrace);
				delete result.packedTrace;
				finish(result);
			};
			worker.onerror = (event) => {
				event.preventDefault?.();
				if (!settled) fallback();
			};
			worker.postMessage({
				source,
				seed: options.seed,
				options
			});
		} catch {
			fallback();
		}
		else fallback();
		return Object.freeze({
			promise,
			stop: () => {
				cancelled = true;
				finish(stopped("Execution stopped."));
			}
		});
	}
	global.GothikExecution = Object.freeze({
		start,
		watchdog
	});
})(globalThis);
var { GoInterpreter, GothikChecker, GothikEngine, GothikExecution, GothikTrace, GothikRace, GothikProfile, GothikPlacement } = globalThis;
//#endregion
export { GoInterpreter, GothikChecker, GothikEngine, GothikExecution, GothikPlacement, GothikProfile, GothikRace, GothikTrace };
