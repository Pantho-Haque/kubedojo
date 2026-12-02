//#region src/go/generated/reading/12010fce7a1f19ca6c0edad087f8db8af1a0cdf9ff3686494d7d552c8b7953bd.json
var _12010fce7a1f19ca6c0edad087f8db8af1a0cdf9ff3686494d7d552c8b7953bd_default = [
	{
		"title": "The Go Blog",
		"level": 1,
		"html": "<h3><a href=\"https://go.dev/blog/\" target=\"_blank\" rel=\"noopener noreferrer\">The Go Blog</a></h3>"
	},
	{
		"title": "Go 1.26 is released",
		"level": 1,
		"html": "<h3>Go 1.26 is released</h3>"
	},
	{ "html": "<p>Carlos Amedee, on behalf of the Go team 10 February 2026</p>" },
	{ "html": "<p>Today the Go team is pleased to release Go 1.26. You can find its binary archives and installers on the <a href=\"https://go.dev/dl/\" target=\"_blank\" rel=\"noopener noreferrer\">download page</a> .</p>" },
	{
		"title": "Language changes",
		"level": 2,
		"html": "<h4>Language changes</h4>"
	},
	{ "html": "<p>Go 1.26 introduces two significant refinements to the language <a href=\"https://go.dev/doc/go1.26#language\" target=\"_blank\" rel=\"noopener noreferrer\">syntax and type system</a> .</p>" },
	{ "html": "<p>First, the built-in new function, which creates a new variable, now allows its operand to be an expression, specifying the initial value of the variable.</p>" },
	{ "html": "<p>A simple example of this change means that code such as this: x := int64(300)</p>" },
	{ "html": "<pre><code>ptr := &amp;x</code></pre>" },
	{ "html": "<p>Can be simplified to: ptr := new(int64(300) )</p>" },
	{ "html": "<p>Second, generic types may now refer to themselves in their own type parameter list. This change simplifies the implementation of complex data structures and interfaces.</p>" },
	{
		"title": "Performance improvements",
		"level": 2,
		"html": "<h4>Performance improvements</h4>"
	},
	{ "html": "<p>The previously experimental <a href=\"https://go.dev/doc/go1.26#new-garbage-collector\" target=\"_blank\" rel=\"noopener noreferrer\">Green Tea garbage collector</a> is now enabled by default.</p>" },
	{ "html": "<p>The baseline <a href=\"https://go.dev/doc/go1.26#faster-cgo-calls\" target=\"_blank\" rel=\"noopener noreferrer\">cgo overhead has been reduced</a> by approximately 30%.</p>" },
	{ "html": "<p>The compiler can now <a href=\"https://go.dev/doc/go1.26#compiler\" target=\"_blank\" rel=\"noopener noreferrer\">allocate the backing store</a> for slices on the stack in more situations, which improves performance.</p>" },
	{
		"title": "Tool improvements",
		"level": 2,
		"html": "<h4>Tool improvements</h4>"
	},
	{ "html": "<p>The go fix command has been completely rewritten to use the <a href=\"https://go.dev/pkg/golang.org/x/tools/go/analysis\" target=\"_blank\" rel=\"noopener noreferrer\">Go analysis framework</a> , and now includes a couple dozen “<a href=\"https://go.dev/pkg/golang.org/x/tools/go/analysis/passes/modernize\" target=\"_blank\" rel=\"noopener noreferrer\">modernizers</a> ”, analyzers that suggest safe fixes to help your code take advantage of newer features of the language and standard library. It also includes the <a href=\"https://go.dev/pkg/golang.org/x/tools/go/analysis/passes/inline#hdr-Analyzer_inline\" target=\"_blank\" rel=\"noopener noreferrer\">inline analyzer</a> , which attempts to inline all calls to each function annotated with a //go:fix inline directive. Two upcoming blog posts will address these features in more detail.</p>" },
	{
		"title": "More improvements and changes",
		"level": 2,
		"html": "<h4>More improvements and changes</h4>"
	},
	{ "html": "<p>Go 1.26 introduces many improvements over Go 1.25 across its <a href=\"https://go.dev/doc/go1.26#tools\" target=\"_blank\" rel=\"noopener noreferrer\">tools</a> , the <a href=\"https://go.dev/doc/go1.26#runtime\" target=\"_blank\" rel=\"noopener noreferrer\">runtime</a> , <a href=\"https://go.dev/doc/go1.26#compiler\" target=\"_blank\" rel=\"noopener noreferrer\">compiler</a> , <a href=\"https://go.dev/doc/go1.26#linker\" target=\"_blank\" rel=\"noopener noreferrer\">linker</a> , and the <a href=\"https://go.dev/doc/go1.26#library\" target=\"_blank\" rel=\"noopener noreferrer\">standard library</a> . This includes the addition of three new packages: <a href=\"https://go.dev/doc/go1.26#new-cryptohpke-package\" target=\"_blank\" rel=\"noopener noreferrer\">crypto/hpke</a> , <a href=\"https://go.dev/doc/go1.26#cryptomlkempkgcryptomlkem\" target=\"_blank\" rel=\"noopener noreferrer\">crypto/mlkem/mlkemtest</a> , and <a href=\"https://go.dev/doc/go1.26#testingcryptotestpkgtestingcryptotest\" target=\"_blank\" rel=\"noopener noreferrer\">testing/cryptotest</a> . There are <a href=\"https://go.dev/doc/go1.26#ports\" target=\"_blank\" rel=\"noopener noreferrer\">port-specific</a> changes and <a href=\"https://go.dev/doc/godebug#go-126\" target=\"_blank\" rel=\"noopener noreferrer\">GODEBUG settings</a> updates.</p>" },
	{ "html": "<p>Some of the additions in Go 1.26 are in an experimental stage and become exposed only when you explicitly opt in. Notably:</p>" },
	{ "html": "<p>An <a href=\"https://go.dev/doc/go1.26#simd\" target=\"_blank\" rel=\"noopener noreferrer\">experimental simd/archsimd package</a> provides access to “single instruction, multiple data” (SIMD) operations.</p>" },
	{ "html": "<p>An <a href=\"https://go.dev/doc/go1.26#new-experimental-runtimesecret-package\" target=\"_blank\" rel=\"noopener noreferrer\">experimental runtime/secret package</a> provides a facility for securely erasing temporaries used in code that manipulates secret information, typically cryptographic in nature.</p>" },
	{ "html": "<p>An <a href=\"https://go.dev/doc/go1.26#goroutineleak-profiles\" target=\"_blank\" rel=\"noopener noreferrer\">experimental goroutineleak profile</a> in the runtime/pprof package that reports leaked goroutines.</p>" },
	{ "html": "<p>These experiments are all expected to be generally available in a future version of Go. We encourage you to try them out ahead of time. We really value your feedback!</p>" },
	{ "html": "<p>Please refer to the <a href=\"https://go.dev/doc/go1.26\" target=\"_blank\" rel=\"noopener noreferrer\">Go 1.26 Release Notes</a> for the complete list of additions, changes, and improvements in Go 1.26.</p>" },
	{ "html": "<p>Over the next few weeks, follow-up blog posts will cover some of the topics relevant to Go 1.26 in more detail. Check back later to read those posts.</p>" },
	{ "html": "<p>Thanks to everyone who contributed to this release by writing code, filing bugs, trying out experimental additions, sharing feedback, and testing the release candidates. Your efforts helped make Go 1.26 as stable as possible. As always, if you notice any problems, please <a href=\"https://go.dev/issue/new\" target=\"_blank\" rel=\"noopener noreferrer\">file an issue</a> .</p>" },
	{ "html": "<p>We hope you enjoy using the new release!</p>" },
	{ "html": "<p>Next article: <a href=\"https://go.dev/blog/gofix\" target=\"_blank\" rel=\"noopener noreferrer\">Using go fix to modernize Go code</a> Previous article: <a href=\"https://go.dev/blog/survey2025\" target=\"_blank\" rel=\"noopener noreferrer\">Results from the 2025 Go Developer Survey</a> <a href=\"https://go.dev/blog/all\" target=\"_blank\" rel=\"noopener noreferrer\">Blog Index</a></p>" }
];
//#endregion
export { _12010fce7a1f19ca6c0edad087f8db8af1a0cdf9ff3686494d7d552c8b7953bd_default as default };
