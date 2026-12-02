//#region src/go/generated/reading/5a926b7c4af87f198d0ae09f89e2b38cce7bbcbd41d808998f76ba0f7eca5979.json
var _5a926b7c4af87f198d0ae09f89e2b38cce7bbcbd41d808998f76ba0f7eca5979_default = [
	{
		"title": "The Go Blog",
		"level": 1,
		"html": "<h3><a href=\"https://go.dev/blog/\" target=\"_blank\" rel=\"noopener noreferrer\">The Go Blog</a></h3>"
	},
	{
		"title": "Share Memory By Communicating",
		"level": 1,
		"html": "<h3>Share Memory By Communicating</h3>"
	},
	{ "html": "<p>Andrew Gerrand 13 July 2010</p>" },
	{ "html": "<p>Traditional threading models (commonly used when writing Java, C++, and Python programs, for example) require the programmer to communicate between threads using shared memory. Typically, shared data structures are protected by locks, and threads will contend over those locks to access the data. In some cases, this is made easier by the use of thread-safe data structures such as Python’s Queue.</p>" },
	{ "html": "<p>Go’s concurrency primitives - goroutines and channels - provide an elegant and distinct means of structuring concurrent software. (These concepts have an <a href=\"https://swtch.com/~rsc/thread/\" target=\"_blank\" rel=\"noopener noreferrer\">interesting history</a> that begins with C. A. R. Hoare’s <a href=\"http://www.usingcsp.com/\" target=\"_blank\" rel=\"noopener noreferrer\">Communicating Sequential Processes</a> .) Instead of explicitly using locks to mediate access to shared data, Go encourages the use of channels to pass references to data between goroutines. This approach ensures that only one goroutine has access to the data at a given time. The concept is summarized in the document <a href=\"https://go.dev/doc/effective_go.html\" target=\"_blank\" rel=\"noopener noreferrer\">Effective Go</a> (a must-read for any Go programmer) :</p>" },
	{ "html": "<p>Do not communicate by sharing memory; instead, share memory by communicating.</p>" },
	{ "html": "<p>Consider a program that polls a list of URLs. In a traditional threading environment, one might structure its data like so: type Resource struct {</p>" },
	{ "html": "<pre><code>    url        string\n    polling    bool\n    lastPolled int64\n}</code></pre>" },
	{ "html": "<pre><code>type Resources struct {\n    data []*Resource\n    lock *sync.Mutex\n}</code></pre>" },
	{ "html": "<p>And then a Poller function (many of which would run in separate threads) might look something like this: func Poller(res *Resources) {</p>" },
	{ "html": "<pre><code>    for {\n        // get the least recently-polled Resource\n        // and mark it as being polled\n        res.lock.Lock()\n        var r *Resource\n        for _, v := range res.data {\n            if v.polling {\n                continue\n            }\n            if r == nil || v.lastPolled &lt; r.lastPolled {\n                r = v\n            }\n        }\n        if r != nil {\n            r.polling = true\n        }\n        res.lock.Unlock()\n        if r == nil {\n            continue\n        }</code></pre>" },
	{ "html": "<pre><code>        // poll the URL</code></pre>" },
	{ "html": "<pre><code>        // update the Resource&#x27;s polling and lastPolled\n        res.lock.Lock()\n        r.polling = false\n        r.lastPolled = time.Nanoseconds()\n        res.lock.Unlock()\n    }\n}</code></pre>" },
	{ "html": "<p>This function is about a page long, and requires more detail to make it complete. It doesn’t even include the URL polling logic (which, itself, would only be a few lines) , nor will it gracefully handle exhausting the pool of Resources.</p>" },
	{ "html": "<p>Let’s take a look at the same functionality implemented using Go idiom. In this example, Poller is a function that receives Resources to be polled from an input channel, and sends them to an output channel when they’re done. type Resource string</p>" },
	{ "html": "<pre><code>func Poller(in, out chan *Resource) {\n    for r := range in {\n        // poll the URL</code></pre>" },
	{ "html": "<pre><code>        // send the processed Resource to out\n        out &lt;- r\n    }\n}</code></pre>" },
	{ "html": "<p>The delicate logic from the previous example is conspicuously absent, and our Resource data structure no longer contains bookkeeping data. In fact, all that’s left are the important parts. This should give you an inkling as to the power of these simple language features.</p>" },
	{ "html": "<p>There are many omissions from the above code snippets. For a walkthrough of a complete, idiomatic Go program that uses these ideas, see the Codewalk <a href=\"https://go.dev/doc/codewalk/sharemem/\" target=\"_blank\" rel=\"noopener noreferrer\">Share Memory By Communicating</a> .</p>" },
	{ "html": "<p>Next article: <a href=\"https://go.dev/blog/defer-panic-and-recover\" target=\"_blank\" rel=\"noopener noreferrer\">Defer, Panic, and Recover</a> Previous article: <a href=\"https://go.dev/blog/declaration-syntax\" target=\"_blank\" rel=\"noopener noreferrer\">Go&#x27;s Declaration Syntax</a> <a href=\"https://go.dev/blog/all\" target=\"_blank\" rel=\"noopener noreferrer\">Blog Index</a></p>" }
];
//#endregion
export { _5a926b7c4af87f198d0ae09f89e2b38cce7bbcbd41d808998f76ba0f7eca5979_default as default };
