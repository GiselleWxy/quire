# Quire
**Code Olympics Winter Championship 2026 · Precision**

Seventeen pages, folded in fours, a limit of three sheets per gathering. Where do the three blanks go? Who catches the sheet that comes back with two numbers swapped? Quire imposes a booklet, then checks a proposed stack by simulating the fold. The diagram and the CLI work offline. No install, tracking or upload.

![Inspection of the first sheet of a 19-page booklet](preview.jpg)

### Try the built version

[Download the build (.zip)](https://codeload.github.com/GiselleWxy/quire/zip/refs/heads/main), unzip it and open **Quire.html** in a modern browser. The HTML file works on its own. English and Chinese are built in. The sample has 19 pages and a three-sheet limit. Select **Plant an error**, then **Next mismatch**. The first sheet now has two reversed panels. The diagram marks them red. Use **Rebuild plan** to restore the job. The first two page buttons at the bottom locate the same piece of paper. Turn that sheet over its short edge to check the second page. **Print checklist** produces a line for each physical sheet.

Change a number in the left pane or paste your own proof, then select **Check proof**. Changing parameters invalidates the previous result. Rebuilding replaces the text. Saving exports the canonical plan for a verified stack.

### Test from a clean checkout

Use Node 20 or later from the root. No package install.

```sh
node --test fold.test.cjs
```

Run the terminal tool or rebuild the self-contained page.

```sh
node quire.cjs plan 19 3 L > press.txt
node quire.cjs check 19 3 L < press.txt
node build.cjs
```

A clean proof exits 0. Well-formed but misplaced faces exit 1 with JSON addresses in reading order. Invalid input exits 2 with a diagnostic on stderr. Row, column, signature and sheet are one-based. A dash in text means a blank, represented by null in JSON.

### Why use two algorithms?

1. **Sizing.** Each sheet carries four pages. Round up the sheet count, then round up the number of signatures needed at the chosen limit. Split by quotient and remainder. The result uses the fewest sheets and signatures allowed, and the thickest and thinnest gatherings differ by at most one sheet.
2. **Planning.** The outer sheet wraps the entire signature. In a left-bound run its first page sits at front right and its last at front left. Turning that sheet reveals the second and penultimate pages. Peel two numbers off either end and repeat. Mirror the two faces separately for right binding.
3. **Proof.** Read four slots per sheet. Start at the centre with an empty stack. Every enclosing sheet attaches two pages at its head and two at its tail, preserving the physical addresses. Concatenate the folded signatures and compare each slot with consecutive numbers followed by blanks. This also catches duplicate, omitted or displaced blanks. The verifier never generates a reference plan. The two paths share only the job specification and the declared gathering sizes.

See [SPEC.md](SPEC.md) for exact syntax and limits. For a worst-case job there are 2,048 rows. Each signature spans at most 128 pages, bounding the cost of inserting at the head. Proof text is limited to 65,536 UTF-16 units after decoding. The CLI reads UTF-8 in chunks. The web form uses the browser's text-field newline normalization. The library and CLI enforce the interchange grammar. Parameters are validated as received by the program.

### A two-sheet check by hand

For eight pages bound on the left, the cover sits next to the back cover. A row lists front left, front right, back left and back right. The outer sheet comes first.

```text
8 1 2 7
6 3 4 5
```

Folding the inner sheet gives 3, 4, 5, 6. The outer sheet contributes 1 and 2 at the front and 7 and 8 at the back. Swap the first two numbers in row one and every page still appears exactly once. The proof catches the swap at both ends of the book. Reproduce that defect in a POSIX shell with this command.

```sh
printf '1 8 2 7\n6 3 4 5\n' | node quire.cjs check 8 2 L
```

### Evidence and bounds

The suite checks all 262,144 size/limit pairs for minimality and balancing. It independently compares all 40,320 permutations of an eight-page specimen against known physical addresses. Additional tests cover short, padded and maximal books in both directions, altered blanks, duplicate pages, oversized input, confusable digits, separators, control characters, coordinate reporting, exported CLI status and malformed arguments. A perfect fold cannot tell which way up a printer fed the stock. Run a single-sheet proof. Quire deals in page numbers and never reads the actual artwork.

### Files and authorship

- `fold.js` contains input validation, planning and proof logic. `quire.cjs` is the terminal interface.
- `table.js` renders the inspection view using text nodes. `index.html` and `press.css` provide the source layout. `build.cjs` inlines those sources into `Quire.html`.
- OpenAI Codex designed the two algorithms, wrote the code, interface, documentation and test cases, and ran the local tests during the competition window. The folding convention and numerical examples are documented so the decisions can be inspected and explained. No external library, reused project or generated media is required.


### Development record

This repository was uploaded through GitHub’s web interface. The original six local commits are preserved in `Quire-history.bundle`. To inspect the build sequence, run the following from the repository root.

```sh
git clone Quire-history.bundle quire-history
git -C quire-history log --oneline --reverse
```
