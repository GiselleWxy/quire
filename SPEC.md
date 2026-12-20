# A proof on the folding table

Give a printer a list of four slots per sheet. Can we fold it back to the intended book?

* Pages 1..8192 in consecutive reading order. Blank padding goes at the end, never before the first page. Covers count. No inserts.
* Each physical sheet folds once, down its centre. Nest sheets within a signature and stack signatures in reading order. Maximum sheets per signature 1..32. Minimise sheet count, then signature count. Balance the sheets evenly among the resulting signatures, assigning one extra to earlier signatures as needed.
* Portrait book on landscape sheets. Turn the paper over its short (vertical) edge to see the back upright. Face order is front left, front right, back left, back right as seen on each side. In a left-bound 4-page booklet that is 4 1 2 3. Right binding mirrors each side. A blank is a single ASCII hyphen.
* One line per sheet, outermost to innermost within each signature. ASCII space or tab between slots. LF or CRLF, one optional final newline. No annotations, embedded controls, surrounding whitespace or blank rows. Positive integers are canonical ASCII decimal without sign, leading zero or separators. Raw proof limit 65536 UTF-16 code units. Individual run parameters are numbers (safe integers) or canonical decimals. Binding is exactly L or R.
* The proof reader accepts a complete, syntactically valid stack, folds it independently of the imposition code, and reports every mismatch at its physical address. It must refuse malformed input, never silently fix it.
* No PDF manipulation, printer driver configuration, creep, trim, page rotation or colour management. Check orientation on one sheet before sending a run to press.
