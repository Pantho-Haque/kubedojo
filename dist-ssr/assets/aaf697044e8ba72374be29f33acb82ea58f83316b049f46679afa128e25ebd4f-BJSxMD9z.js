//#region src/go/generated/reading/aaf697044e8ba72374be29f33acb82ea58f83316b049f46679afa128e25ebd4f.json
var aaf697044e8ba72374be29f33acb82ea58f83316b049f46679afa128e25ebd4f_default = [
	{
		"title": "Overview",
		"level": 3,
		"html": "<h5>Overview</h5>"
	},
	{ "html": "<p>Package weak provides ways to safely reference memory weakly, that is, without preventing its reclamation.</p>" },
	{
		"title": "Constants",
		"level": 3,
		"html": "<h5>Constants</h5>"
	},
	{ "html": "<p>This section is empty.</p>" },
	{
		"title": "Variables",
		"level": 3,
		"html": "<h5>Variables</h5>"
	},
	{ "html": "<p>This section is empty.</p>" },
	{
		"title": "Functions",
		"level": 3,
		"html": "<h5>Functions</h5>"
	},
	{ "html": "<p>This section is empty.</p>" },
	{
		"title": "Types",
		"level": 3,
		"html": "<h5>Types</h5>"
	},
	{ "html": "<p>type <a href=\"https://cs.opensource.google/go/go/+/go1.27.3:src/weak/pointer.go;l=60\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer</a> <a href=\"https://pkg.go.dev/weak#Pointer\" target=\"_blank\" rel=\"noopener noreferrer\">¶</a></p>" },
	{ "html": "<p>type Pointer<a href=\"https://pkg.go.dev/builtin#any\" target=\"_blank\" rel=\"noopener noreferrer\">T [any</a> ] struct {</p>" },
	{ "html": "<pre><code>	// contains filtered or unexported fields\n}</code></pre>" },
	{ "html": "<p>Pointer is a weak pointer to a value of type T.</p>" },
	{ "html": "<p>Just like regular pointers, Pointer may reference any part of an object, such as a field of a struct or an element of an array. Objects that are only pointed to by weak pointers are not considered reachable, and once the object becomes unreachable, <a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer.Value</a> may return nil.</p>" },
	{ "html": "<p>The primary use-cases for weak pointers are for implementing caches, canonicalization maps (like the unique package) , and for tying together the lifetimes of separate values (for example, through a map with weak keys) .</p>" },
	{ "html": "<p>Two Pointer values compare equal if and only if the pointers from which they were created compare equal. This property is maintained even after the object referenced by the pointer used to create a weak reference is reclaimed. If multiple weak pointers are made to different offsets within the same object (for example, pointers to different fields of the same struct) , those pointers will not compare equal. In other words, weak pointers map to objects and offsets within those objects, not plain addresses. If a weak pointer is created from an object that becomes unreachable, but is then resurrected due to a finalizer, that weak pointer will not compare equal with weak pointers created after the resurrection.</p>" },
	{ "html": "<p>Calling <a href=\"https://pkg.go.dev/weak#Make\" target=\"_blank\" rel=\"noopener noreferrer\">Make</a> with a nil pointer returns a weak pointer whose <a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer.Value</a> always returns nil. The zero value of a Pointer behaves as if it were created by passing nil to <a href=\"https://pkg.go.dev/weak#Make\" target=\"_blank\" rel=\"noopener noreferrer\">Make</a> and compares equal with such pointers.</p>" },
	{ "html": "<p><a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer.Value</a> is not guaranteed to eventually return nil. <a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer.Value</a> may return nil as soon as the object becomes unreachable. Values stored in global variables, or that can be found by tracing pointers from a global variable, are reachable. A function argument or receiver may become unreachable at the last point where the function mentions it. To ensure <a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer.Value</a> does not return nil, pass a pointer to the object to the <a href=\"https://pkg.go.dev/runtime#KeepAlive\" target=\"_blank\" rel=\"noopener noreferrer\">runtime.KeepAlive</a> function after the last point where the object must remain reachable.</p>" },
	{ "html": "<p>Note that because <a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer.Value</a> is not guaranteed to eventually return nil, even after an object is no longer referenced, the runtime is allowed to perform a space-saving optimization that batches objects together in a single allocation slot. The weak pointer for an unreferenced object in such an allocation may never become nil if it always exists in the same batch as a referenced object. Typically, this batching only happens for tiny (on the order of 16 bytes or less) and pointer-free objects.</p>" },
	{ "html": "<p>func <a href=\"https://cs.opensource.google/go/go/+/go1.27.3:src/weak/pointer.go;l=68\" target=\"_blank\" rel=\"noopener noreferrer\">Make</a> <a href=\"https://pkg.go.dev/weak#Make\" target=\"_blank\" rel=\"noopener noreferrer\">¶</a></p>" },
	{ "html": "<p>func Make<a href=\"https://pkg.go.dev/builtin#any\" target=\"_blank\" rel=\"noopener noreferrer\">T [any</a> ](ptr *T) <a href=\"https://pkg.go.dev/weak#Pointer\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer</a> [T]</p>" },
	{ "html": "<p>Make creates a weak pointer from a pointer to some value of type T.</p>" },
	{ "html": "<p>func (Pointer[T]) <a href=\"https://cs.opensource.google/go/go/+/go1.27.3:src/weak/pointer.go;l=85\" target=\"_blank\" rel=\"noopener noreferrer\">Value</a> <a href=\"https://pkg.go.dev/weak#Pointer.Value\" target=\"_blank\" rel=\"noopener noreferrer\">¶</a></p>" },
	{ "html": "<p>func (p <a href=\"https://pkg.go.dev/weak#Pointer\" target=\"_blank\" rel=\"noopener noreferrer\">Pointer</a> [T]) Value() *T</p>" },
	{ "html": "<p>Value returns the original pointer used to create the weak pointer. It returns nil if the value pointed to by the original pointer was reclaimed by the garbage collector. If a weak pointer points to an object with a finalizer, then Value will return nil as soon as the object&#x27;s finalizer is queued for execution.</p>" }
];
//#endregion
export { aaf697044e8ba72374be29f33acb82ea58f83316b049f46679afa128e25ebd4f_default as default };
