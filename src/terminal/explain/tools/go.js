// `go run main.go` output in the Go courses' workbench console (src/go/components/workbench/Console.tsx). The program runs in a
// teaching interpreter (src/go/core/engine.js) that prints the real Go runtime's messages; where its wording differs from real Go, the
// text says so.
const TRACE = 'Below it, Go prints the stack of the goroutine that failed, innermost call first, then the program exits with status 2.';
export default {
  id: 'go',
  cmd: /^go\s+(?:run|build|test|vet)\b/,
  lines: [
    [/^panic: runtime error: index out of range \[(-?\d+)\] with length (\d+)/, 'The program read or wrote index `$1` of a slice, array or string that has only `$2` elements (valid indexes are 0 to length−1). Go checks every index at run time and panics instead of touching memory outside it. ' + TRACE],
    [/^panic: (?:runtime error: )?slice bounds out of range/, 'A slice expression `s[low:high]` asked for bounds outside the slice: `high` is larger than its capacity, or `low` is larger than `high`. Real Go words it `panic: runtime error: slice bounds out of range [:5] with capacity 3`, naming the bad bound. ' + TRACE],
    [/^panic: runtime error: invalid memory address or nil pointer dereference/, 'The program followed a nil pointer: it read a field or called a method through a pointer, map or interface that holds nil. Real Go adds a `[signal SIGSEGV …]` line here. ' + TRACE],
    [/^panic: runtime error: integer divide by zero/, 'An integer was divided (or taken modulo) by zero. Integer division by zero always panics in Go; floating-point division gives `+Inf` or `NaN` instead. ' + TRACE],
    [/^panic: runtime error: range function continued iteration/, 'A range-over-func iterator kept calling `yield` after the loop body returned false (a `break` or `return`). An iterator must stop as soon as `yield` returns false.'],
    [/^panic: assignment to entry in nil map/, 'The program stored a key in a map that was declared but never made: a nil map can be read (it looks empty) but not written. Create it with `make(map[K]V)` or a literal first. ' + TRACE],
    [/^panic: send on closed channel/, 'A goroutine sent on a channel after it was closed. Only the sender side should close a channel, and only when no more sends can happen. ' + TRACE],
    [/^panic: close of closed channel/, 'The channel was closed twice. Close a channel exactly once, from the one goroutine that owns sending on it. ' + TRACE],
    [/^panic: close of nil channel/, 'The program closed a channel variable that was never made (`var ch chan T` is nil). Create it with `make(chan T)` first. ' + TRACE],
    [/^panic: sync: negative WaitGroup counter/, '`Done()` was called more times than `Add()` counted, so the WaitGroup counter went below zero. Call `Add(n)` before starting the goroutines and `Done()` once in each.'],
    [/^panic: interface conversion: (.*)/, 'A type assertion `x.(T)` failed: $1. The one-value form panics; the two-value form `v, ok := x.(T)` returns `ok == false` instead.'],
    [/^panic: (?:call of nil function|nil interface method call)/, 'The program called a function value or an interface method that is nil. Real Go reports this as `invalid memory address or nil pointer dereference`; this teaching runtime names the cause directly. ' + TRACE],
    [/^panic: (.+)/, 'The program stopped with a panic, carrying the value `$1`: either your code called `panic(…)` or a library function rejected its input. Unless a deferred `recover()` catches it, the goroutine unwinds and the whole program exits. ' + TRACE],
    [/^fatal error: all goroutines are asleep - deadlock!/, 'Every goroutine is blocked (on a channel, a lock or a WaitGroup) and none can ever wake another, so the runtime stops the program. Typical causes: an unbuffered send with no receiver, a receive no one will send to, or `wg.Wait()` with a missing `Done()`. A fatal error cannot be recovered.'],
    [/^fatal error: sync: (?:unlock of unlocked mutex|RUnlock of unlocked RWMutex)/, 'The program unlocked a mutex that was not locked, often a second `Unlock()` or an `Unlock()` on a copy of the mutex. This is a fatal error: `recover()` cannot catch it.'],
    [/^fatal error: (.+)/, 'The Go runtime hit a fatal error ($1): unlike a panic, it cannot be recovered and the program exits at once.'],
    [/^goroutine (\d+) \[running\]:$/, 'The stack trace starts: goroutine $1 was running when it failed (goroutine 1 runs `main`). The calls below are listed innermost first.'],
    [/^goroutine (\d+) \[([^\]]+)\]:$/, 'Goroutine $1 and what it was doing when the program stopped: `$2`. In a deadlock report every goroutine shows where it is blocked.'],
    [/^main\.(\w+)\(.*\)$/, 'One call on the stack: the function `$1` in package main. The line under it says where in the file that call was.'],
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
    if (/^goroutine \d+ \[running\]:$/.test(t.text) && ctx.out.some(l => /deadlock!$/.test(l.text))) return { title: 'The blocked goroutine', body: 'The stack of the goroutine that was waiting when the deadlock was found. Real Go labels it with what it is blocked on, such as `[chan send]`, `[chan receive]` or `[semacquire]`; this teaching runtime shows `[running]`.' };
    if (t.cls === 'out') return { title: 'Your program\'s output', body: 'A line your program wrote to standard output (`fmt.Println`, `fmt.Printf` and friends). It appears in step with the playhead, so the stage shows the moment it was printed.' };
    return null;
  },
};
