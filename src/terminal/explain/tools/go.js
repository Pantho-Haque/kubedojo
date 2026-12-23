// `go run main.go` output in the Go courses' workbench console (src/go/components/workbench/Console.tsx). The program runs in a
// teaching interpreter (src/go/core/engine.js) that prints the real Go runtime's messages and traceback layout (minus the absolute
// paths, +0x offsets and argument values real Go adds to each frame).
const TRACE = 'Below it, Go prints the stack of the goroutine that failed, innermost call first, then the program exits with status 2.';
export default {
  id: 'go',
  cmd: /^go\s+(?:run|build|test|vet)\b/,
  lines: [
    [/^panic: runtime error: index out of range \[(-?\d+)\] with length (\d+)/, 'The program read or wrote index `$1` of a slice, array or string that has only `$2` elements (valid indexes are 0 to length−1). Go checks every index at run time and panics instead of touching memory outside it. ' + TRACE],
    [/^panic: runtime error: integer divide by zero/, 'An integer was divided (or taken modulo) by zero. Integer division by zero always panics in Go; floating-point division gives `+Inf` or `NaN` instead. ' + TRACE],
    [/^panic: runtime error: range function continued iteration/, 'A range-over-func iterator kept calling `yield` after the loop body returned false (a `break` or `return`). An iterator must stop as soon as `yield` returns false.'],
    [/^panic: assignment to entry in nil map/, 'The program stored a key in a map that was declared but never made: a nil map can be read (it looks empty) but not written. Create it with `make(map[K]V)` or a literal first. ' + TRACE],
    [/^panic: send on closed channel/, 'A goroutine sent on a channel after it was closed. Only the sender side should close a channel, and only when no more sends can happen. ' + TRACE],
    [/^panic: close of closed channel/, 'The channel was closed twice. Close a channel exactly once, from the one goroutine that owns sending on it. ' + TRACE],
    [/^panic: close of nil channel/, 'The program closed a channel variable that was never made (`var ch chan T` is nil). Create it with `make(chan T)` first. ' + TRACE],
    [/^panic: sync: negative WaitGroup counter/, '`Done()` was called more times than `Add()` counted, so the WaitGroup counter went below zero. Call `Add(n)` before starting the goroutines and `Done()` once in each.'],
    [/^panic: interface conversion: (.*)/, 'A type assertion `x.(T)` failed: $1. The one-value form panics; the two-value form `v, ok := x.(T)` returns `ok == false` instead.'],
    [/^panic: runtime error: invalid memory address or nil pointer dereference/, 'The program used a nil pointer: it read or wrote through a pointer that points nowhere, called a method on a nil interface, or called a nil function value. Check where the value should have been set (a constructor that returned nil, a missing `make` or `&T{}`). ' + TRACE],
    [/^panic: runtime error: slice bounds out of range \[(.*)\](?: with (capacity|length) (\d+))?/, 'A slice expression asked for bounds `[$1]` that do not fit: the high bound may be at most the $2 of the value ($3 here), and the low bound may not exceed the high one. Check the indexes against `len()`/`cap()` first. ' + TRACE],
    [/^\[signal SIGSEGV: segmentation violation code=(\S+) addr=(\S+) pc=(\S+)\]$/, 'The operating-system signal behind the panic above: the program touched memory address $2 (nil), which the OS refuses, and the Go runtime turned the signal into a panic. `pc` is the machine-code address of the failing instruction; the numbers differ from run to run and machine to machine.'],
    [/^panic: (.+)/, 'The program stopped with a panic, carrying the value `$1`: either your code called `panic(…)` or a library function rejected its input. Unless a deferred `recover()` catches it, the goroutine unwinds and the whole program exits. ' + TRACE],
    [/^fatal error: all goroutines are asleep - deadlock!/, 'Every goroutine is blocked (on a channel, a lock or a WaitGroup) and none can ever wake another, so the runtime stops the program. Typical causes: an unbuffered send with no receiver, a receive no one will send to, or `wg.Wait()` with a missing `Done()`. A fatal error cannot be recovered.'],
    [/^fatal error: sync: (?:unlock of unlocked mutex|RUnlock of unlocked RWMutex)/, 'The program unlocked a mutex that was not locked, often a second `Unlock()` or an `Unlock()` on a copy of the mutex. This is a fatal error: `recover()` cannot catch it.'],
    [/^fatal error: (.+)/, 'The Go runtime hit a fatal error ($1): unlike a panic, it cannot be recovered and the program exits at once.'],
    [/^goroutine (\d+) \[running\]:$/, 'The stack trace starts: goroutine $1 was running when it failed (goroutine 1 runs `main`). The calls below are listed innermost first.'],
    [/^goroutine (\d+) \[(chan send|chan receive|chan send \(nil chan\)|chan receive \(nil chan\)|select|select \(no cases\)|sync\.WaitGroup\.Wait|sync\.Mutex\.Lock|sync\.Cond\.Wait|sleep)\]:$/, 'Goroutine $1 is blocked on `$2` (the runtime\'s wait reason): a channel operation with no partner, a select with no ready case, or a WaitGroup, lock or condition no one will release. In a deadlock report every goroutine is listed with what it waits for.'],
    [/^goroutine (\d+) \[([^\]]+)\]:$/, 'Goroutine $1 and what it was doing when the program stopped: `$2`. In a deadlock report every goroutine shows where it is blocked.'],
    [/^main\.(\w+)\(.*\)$/, 'One call on the stack: the function `$1` in package main. The line under it says where in the file that call was.'],
    [/^created by main\.([\w.]+) in goroutine (\d+)$/, 'This goroutine was started by a `go` statement in `$1`, which ran on goroutine $2. The line under it is where that `go` statement is.'],
    [/^\s*main\.go:(\d+)/, 'The position in your file for the call above: line $1 of main.go. Click the matching line in the editor to see it.'],
    [/^main\.go:(\d+):(\d+): (.+)/, 'The program could not be compiled (or the checker rejected it): at line $1, column $2 of main.go: $3. Nothing ran; fix the code and run again.'],
    [/^exit status 2$/, 'The program ended with exit status 2, the status a Go program gets when it dies of an unrecovered panic or a fatal runtime error.'],
    [/^exit status 1$/, 'Exit status 1: the program did not build (a compile or type error above), or it called `os.Exit(1)` / `log.Fatal`.'],
    [/^exit status (\d+)$/, 'The program ended with exit status $1, the value it passed to `os.Exit`. Zero means success; anything else is a failure.'],
    [/^program exited$/, 'The program finished normally: `main` returned, so the process exits with status 0 (any goroutines still running are stopped).'],
    [/ready — press Run$/, 'Nothing has run yet. Press Run: the program runs in your browser and its output types out here in step with the playhead.'],
    [/^(?:Console output limit reached|Simulation limit reached|Parser or execution nesting limit reached)\.?/, 'A limit of this teaching runtime, not of Go: the program printed or ran too much to animate. Make the loop smaller to see it step by step.'],
  ],
  explain(ctx) {
    const t = ctx.out[ctx.i];
    if (t.cls === 'out') return { title: 'Your program\'s output', body: 'A line your program wrote to standard output (`fmt.Println`, `fmt.Printf` and friends). It appears in step with the playhead, so the stage shows the moment it was printed.' };
    return null;
  },
};
