//#region src/go/generated/reading/378837cb0986a8201c82508a1deaee3f18e21093cbc360dce28dfb68128107a7.json
var _378837cb0986a8201c82508a1deaee3f18e21093cbc360dce28dfb68128107a7_default = [
	{
		"title": "ExpvarMon",
		"level": 1,
		"html": "<h3>ExpvarMon</h3>"
	},
	{ "html": "<p>TermUI based Go apps monitor using <a href=\"http://golang.org/pkg/expvar/\" target=\"_blank\" rel=\"noopener noreferrer\">expvars</a> variables (/debug/vars) . Quickest way to monitor your Go app.</p>" },
	{
		"title": "Introduction",
		"level": 2,
		"html": "<h4>Introduction</h4>"
	},
	{ "html": "<p>Go apps console monitoring tool. Minimal configuration efforts. Quick and easy monitoring solution for one or multiple services.</p>" },
	{
		"title": "Features",
		"level": 2,
		"html": "<h4>Features</h4>"
	},
	{ "html": "<ul><li>Single- and multi-apps mode</li><li>Local and remote apps support</li><li>HTTP and HTTPS endpoints, including Basic Auth support</li><li>Arbitrary number of apps and vars to monitor (from 1 to 30+, depends on size of your terminal)</li><li>Track restarted/failed apps</li><li>Show maximum value</li><li>Supports: Integer, float, duration, memory, string, bool, array variables</li><li>Sparkline charts for integer, duration and memory data</li><li>Auto-resize on font-size change or window resize</li><li>Uses amazing <a href=\"https://github.com/gizak/termui\" target=\"_blank\" rel=\"noopener noreferrer\">TermUI</a> library by <a href=\"https://github.com/gizak\" target=\"_blank\" rel=\"noopener noreferrer\">gizak</a></li></ul>" },
	{
		"title": "Demo",
		"level": 2,
		"html": "<h4>Demo</h4>"
	},
	{
		"title": "Multiple apps mode",
		"level": 3,
		"html": "<h5>Multiple apps mode</h5>"
	},
	{
		"title": "Single app mode",
		"level": 3,
		"html": "<h5>Single app mode</h5>"
	},
	{ "html": "<p>You can monitor arbitrary number of services and variables:</p>" },
	{
		"title": "Purpose",
		"level": 2,
		"html": "<h4>Purpose</h4>"
	},
	{ "html": "<p>This app targets debug/develop sessions when you need an instant way to monitor you app(s) . It&#x27;s not intended to monitor apps in production. Also it doesn&#x27;t use any storage engines and doesn&#x27;t send notifications.</p>" },
	{
		"title": "Install",
		"level": 2,
		"html": "<h4>Install</h4>"
	},
	{ "html": "<p>Just run go get:</p>" },
	{ "html": "<p>go install github.com/divan/expvarmon@latest</p>" },
	{
		"title": "Usage",
		"level": 2,
		"html": "<h4>Usage</h4>"
	},
	{
		"title": "Prepare your app",
		"level": 3,
		"html": "<h5>Prepare your app</h5>"
	},
	{ "html": "<p>First, you have to add <a href=\"http://golang.org/pkg/expvar/\" target=\"_blank\" rel=\"noopener noreferrer\">expvars</a> support into your Go program. It&#x27;s as simple as:</p>" },
	{ "html": "<pre><code>import _ &quot;expvar&quot;</code></pre>" },
	{ "html": "<p>and note the port your app is listening on. If it&#x27;s not, just add two lines:</p>" },
	{ "html": "<pre><code>import &quot;net/http&quot;\n...\nhttp.ListenAndServe(&quot;:1234&quot;, nil)</code></pre>" },
	{ "html": "<p>and expvar will add handler for &quot;localhost:1234/debug/vars&quot; to your app.</p>" },
	{ "html": "<p>By default, expvars adds two variables: memstats and cmdline. It&#x27;s enough to monitor memory and garbage collector status in your app.</p>" },
	{
		"title": "Run expvarmon",
		"level": 3,
		"html": "<h5>Run expvarmon</h5>"
	},
	{ "html": "<p>Just run expvarmon with -ports=&quot;1234&quot; flag:</p>" },
	{ "html": "<p>expvarmon -ports=&quot;1234&quot;</p>" },
	{ "html": "<p>That&#x27;s it.</p>" },
	{ "html": "<p>More examples:</p>" },
	{ "html": "<p>./expvarmon -ports=&quot;80&quot; ./expvarmon -ports=&quot;23000-23010,http://example.com:80-81&quot; -i=1m ./expvarmon -ports=&quot;80,remoteapp:80&quot; -vars=&quot;mem:memstats.Alloc,duration:Response.Mean,Counter&quot; ./expvarmon -ports=&quot;1234-1236&quot; -vars=&quot;Goroutines&quot; -self ./expvarmon -ports=&quot;https://user:pass@my.remote.app.com:443&quot; -vars=&quot;Goroutines&quot; -self</p>" },
	{
		"title": "Advanced usage",
		"level": 2,
		"html": "<h4>Advanced usage</h4>"
	},
	{ "html": "<p>If you need to monitor more (or less) vars, you can specify them with -vars command line flag.</p>" },
	{ "html": "<p>$ no ports specified. Use -ports arg to specify ports of Go apps to monitor Usage of ./expvarmon:</p>" },
	{ "html": "<pre><code>  -dummy\n    	Use dummy (console) output\n  -endpoint string\n    	URL endpoint for expvars (default &quot;/debug/vars&quot;)\n  -i duration\n    	Polling interval (default 5s)\n  -ports string\n    	Ports/URLs for accessing services expvars (start-end,port2,port3,https://host:port)\n  -self\n    	Monitor itself\n  -vars string\n    	Vars to monitor (comma-separated) (default &quot;mem:memstats.Alloc,mem:memstats.Sys,mem:memstats.HeapAlloc,mem:memstats.HeapInuse,duration:memstats.PauseNs,duration:memstats.PauseTotalNs&quot;)</code></pre>" },
	{ "html": "<p>Examples:</p>" },
	{ "html": "<pre><code>	./expvarmon -ports=&quot;80&quot;\n	./expvarmon -ports=&quot;23000-23010,http://example.com:80-81&quot; -i=1m\n	./expvarmon -ports=&quot;80,remoteapp:80&quot; -vars=&quot;mem:memstats.Alloc,duration:Response.Mean,Counter&quot;\n	./expvarmon -ports=&quot;1234-1236&quot; -vars=&quot;Goroutines&quot; -self</code></pre>" },
	{ "html": "<p>For more details and docs, see README: http://github.com/divan/expvarmon</p>" },
	{ "html": "<p>So, yes, you can specify multiple ports, using &#x27;-&#x27; for ranges, and specify fully-qualified URLs for remote apps. To override default URL endpoint (&quot;/debug/vars&quot;) , use -endpoint flag.</p>" },
	{ "html": "<p>You can also monitor expvarmon itself, using -self flag.</p>" },
	{
		"title": "Basic Auth",
		"level": 3,
		"html": "<h5>Basic Auth</h5>"
	},
	{ "html": "<p>If your expvar endpoint is protected by Basic Auth, you have two options:</p>" },
	{ "html": "<ul><li>Set environmental variables HTTP_USER and HTTP_PASSWORD accordingly. These values will be applied to each endpoint.</li><li>Embed your credentials to URL via command line flag: -ports=&quot;http://user:pass@myapp:1234&quot;</li></ul>" },
	{
		"title": "Vars",
		"level": 3,
		"html": "<h5>Vars</h5>"
	},
	{ "html": "<p>Expvarmon doesn&#x27;t restrict you to monitor only memstats. You can publish your own counters and variables using <a href=\"http://golang.org/pkg/expvar/#Publish\" target=\"_blank\" rel=\"noopener noreferrer\">expvar.Publish() </a> method or using expvar wrappers libraries. Just pass your variables names as they appear in JSON to -var command line flag.</p>" },
	{ "html": "<p>Notation is dot-separated, for example: memstats.Alloc for .MemStats.Alloc field. Quick link to runtime.MemStats documentation: <a href=\"http://golang.org/pkg/runtime/#MemStats\" target=\"_blank\" rel=\"noopener noreferrer\">http://golang.org/pkg/runtime/#MemStats</a></p>" },
	{ "html": "<p>Expvar allows to export only basic types - structs, ints, floats, arrays (int or float) , bools and strings. For arrays, average will be calculated. Ints are used for sparklines, and displayed as is. But you can specify modifier to make sure it will be rendered properly.</p>" },
	{ "html": "<p>Vars are specified as a comma-separated list of var identifiers with (optional) modifiers.</p>" },
	{ "html": "<p>Modifier Description</p>" },
	{ "html": "<p>mem: renders int64 as memory string (KB, MB, etc)</p>" },
	{ "html": "<p>duration: renders int64 as time.Duration (1s, 2ms, 12h23h)</p>" },
	{ "html": "<p>str: doesn&#x27;t display sparklines chart for this value, just display as string</p>" },
	{
		"title": "About",
		"level": 2,
		"html": "<h4>About</h4>"
	},
	{ "html": "<p>TermUI based monitor for Go apps using expvars (/debug/vars) . Quickest way to monitor your Go app(s) .</p>" },
	{
		"title": "Resources",
		"level": 3,
		"html": "<h5>Resources</h5>"
	},
	{ "html": "<p><a href=\"https://github.com/divan/expvarmon#readme-ov-file\" target=\"_blank\" rel=\"noopener noreferrer\">Readme</a></p>" },
	{ "html": "<p><a href=\"https://github.com/divan/expvarmon#MIT-1-ov-file\" target=\"_blank\" rel=\"noopener noreferrer\">MIT license</a></p>" },
	{ "html": "<p><a href=\"https://github.com/divan/expvarmon/activity\" target=\"_blank\" rel=\"noopener noreferrer\">Activity</a></p>" },
	{
		"title": "Stars",
		"level": 3,
		"html": "<h5>Stars</h5>"
	},
	{ "html": "<p>2.0k stars</p>" },
	{
		"title": "Watchers",
		"level": 3,
		"html": "<h5>Watchers</h5>"
	},
	{ "html": "<p>45 watching</p>" },
	{
		"title": "Forks",
		"level": 3,
		"html": "<h5>Forks</h5>"
	},
	{ "html": "<p><a href=\"https://github.com/divan/expvarmon/forks\" target=\"_blank\" rel=\"noopener noreferrer\">98 forks</a></p>" },
	{ "html": "<p><a href=\"https://github.com/contact/report-content?content_url=https%3A%2F%2Fgithub.com%2Fdivan%2Fexpvarmon&amp;report=divan+%28user%29\" target=\"_blank\" rel=\"noopener noreferrer\">Report repository</a></p>" },
	{
		"title": "Releases",
		"level": 2,
		"html": "<h4>Releases</h4>"
	},
	{
		"title": "Packages",
		"level": 2,
		"html": "<h4>Packages</h4>"
	},
	{
		"title": "Used by",
		"level": 2,
		"html": "<h4>Used by</h4>"
	},
	{
		"title": "Contributors",
		"level": 2,
		"html": "<h4>Contributors</h4>"
	},
	{
		"title": "Languages",
		"level": 2,
		"html": "<h4>Languages</h4>"
	}
];
//#endregion
export { _378837cb0986a8201c82508a1deaee3f18e21093cbc360dce28dfb68128107a7_default as default };
