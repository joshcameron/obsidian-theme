# PROTOTYPE: issue 3 inset contrast (throwaway, do not merge)

- `inset-contrast-prototype.html`: side-by-side of the chosen rule (option C) in dark grey, dark #006666, light white, light tinted.
- `inset-contrast-c2.png`: screenshot of the above.
- `PROTOTYPE-inset-C-page-lighter.css`: the rule as an Obsidian CSS snippet.
- `harness-fixture.html`: proof that headless Chrome (`--headless=new --dump-dom`) can compute theme colours with no npm deps. Expects `theme.css` and `proto.css` next to it.

Verdict: option C. Dark page = --bg1 + 3% lightness. Rows = page - 2.5%. Inset (code, table header, alt rows) = page - 5%. Same offsets in light mode, from the white page.
