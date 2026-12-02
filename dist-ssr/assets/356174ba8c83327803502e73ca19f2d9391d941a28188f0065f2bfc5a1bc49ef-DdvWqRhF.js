//#region src/go/generated/reading/356174ba8c83327803502e73ca19f2d9391d941a28188f0065f2bfc5a1bc49ef.json
var _356174ba8c83327803502e73ca19f2d9391d941a28188f0065f2bfc5a1bc49ef_default = [
	{
		"title": "Go's work-stealing scheduler",
		"level": 1,
		"html": "<h3>Go&#x27;s work-stealing scheduler</h3>"
	},
	{ "html": "<p>Sun, Jul 16, 2017 Go scheduler’s job is to distribute runnable goroutines over multiple worker OS threads that runs on one or more processors. In multi-threaded computation, two paradigms have emerged in scheduling: work sharing and work stealing.</p>" },
	{ "html": "<ul><li>Work-sharing: When a processor generates new threads, it attempts to migrate some of them to the other processors with the hopes of them being utilized by the idle/underutilized processors.</li><li>Work-stealing: An underutilized processor actively looks for other processor’s threads and “steal” some.</li></ul>" },
	{ "html": "<p>The migration of threads occurs less frequently with work stealing than with work sharing. When all processors have work to run, no threads are being migrated. And as soon as there is an idle processor, migration is considered.</p>" },
	{ "html": "<p>Go has a work-stealing scheduler since 1.1, contributed by Dmitry Vyukov. This article will go in depth explaining what work-stealing schedulers are and how Go implements one.</p>" },
	{
		"title": "Scheduling basics",
		"level": 2,
		"html": "<h4>Scheduling basics</h4>"
	},
	{ "html": "<p>Go has an M:N scheduler that can also utilize multiple processors. At any time, M goroutines need to be scheduled on N OS threads that runs on at most GOMAXPROCS numbers of processors. Go scheduler uses the following terminology for goroutines, threads and processors:</p>" },
	{ "html": "<ul><li>G: goroutine</li><li>M: OS thread (machine)</li><li>P: processor</li></ul>" },
	{ "html": "<p>There is a P-specific local and a global goroutine queue. Each M should be assigned to a P. Ps may have no Ms if they are blocked or in a system call. At any time, there are at most GOMAXPROCS number of P. At any time, only one M can run per P. More Ms can be created by the scheduler if required.</p>" },
	{ "html": "<p>Each round of scheduling is simply finding a runnable goroutine and executing it. At each round of scheduling, the search happens in the following order: runtime.schedule() {</p>" },
	{ "html": "<pre><code>    // only 1/61 of the time, check the global runnable queue for a G.\n    // if not found, check the local queue.\n    // if not found,\n    //     try to steal from other Ps.\n    //     if not, check the global runnable queue.\n    //     if not found, poll network.\n}</code></pre>" },
	{ "html": "<p>Once a runnable G is found, it is executed until it is blocked.</p>" },
	{ "html": "<p>Note: It looks like the global queue has an advantage over the local queue but checking global queue once a while is crucial to avoid M is only scheduling from the local queue until there are no locally queued goroutines left.</p>" },
	{
		"title": "Stealing",
		"level": 2,
		"html": "<h4>Stealing</h4>"
	},
	{ "html": "<p>When a new G is created or an existing G becomes runnable, it is pushed onto a list of runnable goroutines of current P. When P finishes executing G, it tries to pop a G from own list of runnable goroutines. If the list is now empty, P chooses a random other processor (P) and tries to steal a half of runnable goroutines from its queue.</p>" },
	{ "html": "<p>In the case above, P2 cannot find any runnable goroutines. Therefore, it randomly picks another processor (P1) and steal three goroutines to its own local queue. P2 will be able to run these goroutines and scheduler work will be more fairly distributed between multiple processors.</p>" },
	{
		"title": "Spinning threads",
		"level": 2,
		"html": "<h4>Spinning threads</h4>"
	},
	{ "html": "<p>The scheduler always wants to distribute as much as runnable goroutines to Ms to utilize the processors but at the same time we need to park excessive work to conserve CPU and power. Contradictory to this, scheduler should also need to be able to scale to high-throughput and CPU intense programs.</p>" },
	{ "html": "<p>Constant preemption is both expensive and is a problem for high-throughput programs if the performance is critical. OS threads shouldn’t frequently hand-off runnable goroutines between each other, because it leads to increased latency. Additional to that in the presence of syscalls, OS threads need to be constantly blocked and unblocked. This is costly and adds a lot of overhead.</p>" },
	{ "html": "<p>In order to minimize the hand-off, Go scheduler implements “spinning threads”. Spinning threads consume a little extra CPU power but they minimize the preemption of the OS threads. A thread is spinning if:</p>" },
	{ "html": "<ul><li>An M with a P assignment is looking for a runnable goroutine.</li><li>An M without a P assignment is looking for available Ps.</li><li>Scheduler also unparks an additional thread and spins it when it is readying a goroutine if there is an idle P and there are no other spinning threads.</li></ul>" },
	{ "html": "<p>There are at most GOMAXPROCS spinning Ms at any time. When a spinning thread finds work, it takes itself out of spinning state.</p>" },
	{ "html": "<p>Idle threads with a P assignment don’t block if there are idle Ms without a P assignment. When new goroutines are created or an M is being blocked, scheduler ensures that there is at least one spinning M. This ensures that there are no runnable goroutines that can be otherwise running; and avoids excessive M blocking/unblocking.</p>" },
	{
		"title": "Conclusion",
		"level": 2,
		"html": "<h4>Conclusion</h4>"
	},
	{ "html": "<p>Go scheduler does a lot to avoid excessive preemption of OS threads by scheduling them to the right and underutilized processors by stealing, as well as implementing “spinning” threads to avoid high occurrence of blocked/unblocked transitions.</p>" },
	{ "html": "<p>Scheduling events can be traced by the <a href=\"https://golang.org/cmd/trace/\" target=\"_blank\" rel=\"noopener noreferrer\">execution tracer</a> . You can investigate what’s going on if you happen to believe you have poor processor utilization.</p>" },
	{
		"title": "References",
		"level": 3,
		"html": "<h5>References</h5>"
	},
	{ "html": "<ul><li><a href=\"https://github.com/golang/go/blob/master/src/runtime/proc.go\" target=\"_blank\" rel=\"noopener noreferrer\">The Go runtime scheduler source</a></li><li><a href=\"https://golang.org/s/go11sched\" target=\"_blank\" rel=\"noopener noreferrer\">Scalable Go Scheduler design document</a></li><li><a href=\"https://morsmachine.dk/go-scheduler\" target=\"_blank\" rel=\"noopener noreferrer\">The Go scheduler by Daniel Morsing</a></li></ul>" },
	{ "html": "<p><a href=\"https://rakyll.org/archive/\" target=\"_blank\" rel=\"noopener noreferrer\">cd ~</a></p>" }
];
//#endregion
export { _356174ba8c83327803502e73ca19f2d9391d941a28188f0065f2bfc5a1bc49ef_default as default };
