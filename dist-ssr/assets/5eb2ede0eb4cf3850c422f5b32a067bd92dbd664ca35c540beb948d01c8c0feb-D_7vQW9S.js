//#region src/go/generated/reading/5eb2ede0eb4cf3850c422f5b32a067bd92dbd664ca35c540beb948d01c8c0feb.json
var _5eb2ede0eb4cf3850c422f5b32a067bd92dbd664ca35c540beb948d01c8c0feb_default = [
	{ "html": "<pre><code>// Copyright 2009 The Go Authors. All rights reserved.\n// Use of this source code is governed by a BSD-style\n// license that can be found in the LICENSE file.\n// Malloc small size classes.\n//\n// See malloc.go for overview.\n// See also runtime/_mkmalloc/mksizeclasses.go for how we decide what size classes to use.\npackage runtime\nimport &quot;internal/runtime/gc&quot;\n// Returns size of the memory block that mallocgc will allocate if you ask for the size,\n// minus any inline space for metadata.\nfunc roundupsize(size uintptr, noscan bool) (reqSize uintptr) {</code></pre>" },
	{ "html": "<p>reqSize = size</p>" },
	{ "html": "<p>if reqSize &lt;= maxSmallSize-gc.MallocHeaderSize {</p>" },
	{ "html": "<p>// Small object.</p>" },
	{ "html": "<p>if !noscan &amp;&amp; reqSize &gt; gc.MinSizeForMallocHeader { // !noscan &amp;&amp; !heapBitsInSpan(reqSize)</p>" },
	{ "html": "<p>reqSize += gc.MallocHeaderSize</p>" },
	{ "html": "<p>}</p>" },
	{ "html": "<p>// (reqSize - size) is either mallocHeaderSize or 0. We need to subtract mallocHeaderSize</p>" },
	{ "html": "<p>// from the result if we have one, since mallocgc will add it back in.</p>" },
	{ "html": "<p>if reqSize &lt;= gc.SmallSizeMax-8 {</p>" },
	{ "html": "<p>return uintptr(gc.SizeClassToSize[gc.SizeToSizeClass8[divRoundUp(reqSize, gc.SmallSizeDiv) ]]) - (reqSize - size)</p>" },
	{ "html": "<p>}</p>" },
	{ "html": "<p>return uintptr(gc.SizeClassToSize[gc.SizeToSizeClass128[divRoundUp(reqSize-gc.SmallSizeMax, gc.LargeSizeDiv) ]]) - (reqSize - size)</p>" },
	{ "html": "<p>}</p>" },
	{ "html": "<p>// Large object. Align reqSize up to the next page. Check for overflow.</p>" },
	{ "html": "<p>reqSize += pageSize - 1</p>" },
	{ "html": "<p>if reqSize &lt; size {</p>" },
	{ "html": "<p>return size</p>" },
	{ "html": "<p>}</p>" },
	{ "html": "<p>return reqSize &amp;^ (pageSize - 1)</p>" },
	{ "html": "<pre><code>}</code></pre>" },
	{ "html": "<p>Powered by <a href=\"https://gerrit.googlesource.com/gitiles/\" target=\"_blank\" rel=\"noopener noreferrer\">Gitiles</a> | <a href=\"https://policies.google.com/privacy\" target=\"_blank\" rel=\"noopener noreferrer\">Privacy</a> | <a href=\"https://policies.google.com/terms\" target=\"_blank\" rel=\"noopener noreferrer\">Terms</a> <a href=\"https://go.googlesource.com/go/+/refs/heads/master/src/runtime/msize.go?format=TEXT\" target=\"_blank\" rel=\"noopener noreferrer\">txt</a> <a href=\"https://go.googlesource.com/go/+/refs/heads/master/src/runtime/msize.go?format=JSON\" target=\"_blank\" rel=\"noopener noreferrer\">json</a></p>" }
];
//#endregion
export { _5eb2ede0eb4cf3850c422f5b32a067bd92dbd664ca35c540beb948d01c8c0feb_default as default };
