//#region src/go/generated/reading/fd39fc53ea6fe8ae661d74f70ad840052fc5826f669d55e8e41f8545ea1bc11e.json
var fd39fc53ea6fe8ae661d74f70ad840052fc5826f669d55e8e41f8545ea1bc11e_default = [
	{
		"title": "runtime: A new method to get function created goroutine required. #11440",
		"level": 1,
		"html": "<h3>runtime: A new method to get function created goroutine required. #11440</h3>"
	},
	{ "html": "<p>New issue</p>" },
	{ "html": "<p>Copy link</p>" },
	{ "html": "<p>New issue</p>" },
	{ "html": "<p>Copy link</p>" },
	{ "html": "<p>Closed</p>" },
	{ "html": "<p>Closed</p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/issues/11440#top\" target=\"_blank\" rel=\"noopener noreferrer\">runtime: A new method to get function created goroutine required.</a> #11440</p>" },
	{ "html": "<p>Copy link</p>" },
	{ "html": "<p>Labels</p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/issues?q=state%3Aopen%20label%3A%22FrozenDueToAge%22\" target=\"_blank\" rel=\"noopener noreferrer\">FrozenDueToAge</a></p>" },
	{ "html": "<p>Milestone</p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/milestone/6\" target=\"_blank\" rel=\"noopener noreferrer\">Unplanned</a></p>" },
	{
		"title": "Description",
		"level": 2,
		"html": "<h4>Description</h4>"
	},
	{ "html": "<p><a href=\"https://github.com/ghost\" target=\"_blank\" rel=\"noopener noreferrer\">ghost</a></p>" },
	{ "html": "<p>opened <a href=\"https://github.com/golang/go/issues/11440#issue-91566085\" target=\"_blank\" rel=\"noopener noreferrer\">on Jun 28, 2015</a></p>" },
	{ "html": "<p>$ go version go version go1.4.2 linux/amd64</p>" },
	{ "html": "<p>runtime.Stack() prints &#x27;createdby&#x27;, but there&#x27;s no other way to access it. runtime.Caller() and runtime.Callers() does not provide goroutine creator info.</p>" },
	{ "html": "<p>Reactions are currently unavailable</p>" },
	{
		"title": "Activity",
		"level": 2,
		"html": "<h4>Activity</h4>"
	},
	{ "html": "<p>ghost changed the title [-]Please provide a method to get goroutine created function.[/-] [+]runtime: A new method to get function created goroutine required.[/+] <a href=\"https://github.com/golang/go/issues/11440#event-342208878\" target=\"_blank\" rel=\"noopener noreferrer\">on Jun 28, 2015</a></p>" },
	{
		"title": "ianlancetaylor commented on Jun 28, 2015",
		"level": 3,
		"html": "<h5>ianlancetaylor commented on Jun 28, 2015</h5>"
	},
	{ "html": "<p><a href=\"https://github.com/ianlancetaylor\" target=\"_blank\" rel=\"noopener noreferrer\">ianlancetaylor</a></p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/issues/11440#issuecomment-116304270\" target=\"_blank\" rel=\"noopener noreferrer\">on Jun 28, 2015</a></p>" },
	{ "html": "<p>Contributor</p>" },
	{ "html": "<p>More actions</p>" },
	{ "html": "<p>What would this function return? What would the arguments be?</p>" },
	{
		"title": "ianlancetaylor commented on Jun 29, 2015",
		"level": 3,
		"html": "<h5>ianlancetaylor commented on Jun 29, 2015</h5>"
	},
	{ "html": "<p><a href=\"https://github.com/ianlancetaylor\" target=\"_blank\" rel=\"noopener noreferrer\">ianlancetaylor</a></p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/issues/11440#issuecomment-116509982\" target=\"_blank\" rel=\"noopener noreferrer\">on Jun 29, 2015</a></p>" },
	{ "html": "<p>Contributor</p>" },
	{ "html": "<p>More actions</p>" },
	{ "html": "<p>I&#x27;m sorry, I still don&#x27;t understand. What would the uintptr argument be?</p>" },
	{ "html": "<p>Are you suggesting something like</p>" },
	{ "html": "<pre><code>func CreatedBy() *Func</code></pre>" },
	{ "html": "<p>which would return the function that created the current goroutine? Or something like</p>" },
	{ "html": "<pre><code>func CreatedBy() (pc uintptr, file string, line int, ok bool)</code></pre>" },
	{ "html": "<p>along the lines of Caller?</p>" },
	{ "html": "<p>One thing I&#x27;m wondering about is how useful it is to get the creator of the current goroutine. I don&#x27;t see any way to ask for the creator of any other goroutine.</p>" },
	{ "html": "<p>Can you describe a use for this in practice?</p>" },
	{
		"title": "ianlancetaylor commented on Jul 11, 2015",
		"level": 3,
		"html": "<h5>ianlancetaylor commented on Jul 11, 2015</h5>"
	},
	{ "html": "<p><a href=\"https://github.com/ianlancetaylor\" target=\"_blank\" rel=\"noopener noreferrer\">ianlancetaylor</a></p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/issues/11440#issuecomment-120606985\" target=\"_blank\" rel=\"noopener noreferrer\">on Jul 11, 2015</a></p>" },
	{ "html": "<p>Contributor</p>" },
	{ "html": "<p>More actions</p>" },
	{ "html": "<p>It doesn&#x27;t make sense to speak of printing other function&#x27;s goroutines. A single function can be being run by many goroutines simultaneously. In your suggested functions, the pc argument seems unnecessary.</p>" },
	{ "html": "<p><a href=\"https://github.com/ianlancetaylor\" target=\"_blank\" rel=\"noopener noreferrer\">ianlancetaylor</a> added this to the  <a href=\"https://github.com/golang/go/milestone/6\" target=\"_blank\" rel=\"noopener noreferrer\">Unplanned</a> milestone <a href=\"https://github.com/golang/go/issues/11440#event-353538923\" target=\"_blank\" rel=\"noopener noreferrer\">on Jul 11, 2015</a></p>" },
	{
		"title": "ianlancetaylor commented on Jul 11, 2015",
		"level": 3,
		"html": "<h5>ianlancetaylor commented on Jul 11, 2015</h5>"
	},
	{ "html": "<p><a href=\"https://github.com/ianlancetaylor\" target=\"_blank\" rel=\"noopener noreferrer\">ianlancetaylor</a></p>" },
	{ "html": "<p><a href=\"https://github.com/golang/go/issues/11440#issuecomment-120637014\" target=\"_blank\" rel=\"noopener noreferrer\">on Jul 11, 2015</a></p>" },
	{ "html": "<p>Contributor</p>" },
	{ "html": "<p>More actions</p>" },
	{ "html": "<p>Please write a complete small example.</p>" },
	{ "html": "<p>ghost closed this as <a href=\"https://github.com/golang/go/issues?q=is%3Aissue%20state%3Aclosed%20archived%3Afalse%20reason%3Acompleted\" target=\"_blank\" rel=\"noopener noreferrer\">completed</a> <a href=\"https://github.com/golang/go/issues/11440#event-367833055\" target=\"_blank\" rel=\"noopener noreferrer\">on Jul 29, 2015</a></p>" },
	{ "html": "<p><a href=\"https://github.com/golang\" target=\"_blank\" rel=\"noopener noreferrer\">golang</a> locked and limited conversation to collaborators <a href=\"https://github.com/golang/go/issues/11440#event-746839457\" target=\"_blank\" rel=\"noopener noreferrer\">on Aug 5, 2016</a></p>" },
	{ "html": "<p><a href=\"https://github.com/gopherbot\" target=\"_blank\" rel=\"noopener noreferrer\">gopherbot</a> added <a href=\"https://github.com/golang/go/issues?q=state%3Aopen%20label%3A%22FrozenDueToAge%22\" target=\"_blank\" rel=\"noopener noreferrer\">FrozenDueToAge</a> <a href=\"https://github.com/golang/go/issues/11440#event-746839458\" target=\"_blank\" rel=\"noopener noreferrer\">on Aug 5, 2016</a></p>" },
	{ "html": "<p><a href=\"https://github.com/signup?return_to=https://github.com/golang/go/issues/11440\" target=\"_blank\" rel=\"noopener noreferrer\">Sign up for free</a> to join this conversation on GitHub. Already have an account? <a href=\"https://github.com/login?return_to=https://github.com/golang/go/issues/11440\" target=\"_blank\" rel=\"noopener noreferrer\">Sign in to comment</a></p>" }
];
//#endregion
export { fd39fc53ea6fe8ae661d74f70ad840052fc5826f669d55e8e41f8545ea1bc11e_default as default };
