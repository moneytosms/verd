" Keep the output readable with the user's existing theme.
if exists("b:current_syntax")
  finish
endif
syntax match verdTitle /\%1l.*/
syntax match verdSection /^\%(Input\|Expected\|Actual\|Output\|Stderr\|Hint\|Compiler\|Detail\|Sample [0-9]\+  Input\)$/
syntax match verdPass /^\%(AC  \|\[ok\]\).*/
syntax match verdFail /^\%(\%(WA\|CE\|TLE\|RE\|MLE\)  \|\[fail\]\).*/
syntax match verdWarn /^\%(Output preview truncated\|\[warn\]\).*/
highlight default link verdTitle Title
highlight default link verdSection Statement
highlight default link verdPass DiagnosticOk
highlight default link verdFail DiagnosticError
highlight default link verdWarn DiagnosticWarn
let b:current_syntax = "verd"
