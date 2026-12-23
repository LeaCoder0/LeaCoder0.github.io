# LeaCoder0: personal site

[leacoder0.github.io](https://leacoder0.github.io/) is one page built around a picture of a desk. Click a monitor to open that part of the page in a window you can drag. By day the chair is empty, by night I'm at the desk.

Plain HTML, CSS and JavaScript. No build step.

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Edit

After changing `styles.css` or `script.js`, run `./bump.sh`. It updates the version in `index.html` so visitors don't get an old cached copy.

- **Text and projects:** `index.html`. Each `<section>` is also what its desk window shows, so there is only one copy to change.
- **Ledger verdicts:** add real numbers to a row in `#ledger-table`, for example `<tr data-hours="4" data-minutes="3" data-runs="90">` (hours to build, minutes saved per run, runs so far). A "Balance" column appears once any row has them.
- **Repos under "Now":** the names in `data-repos` on `#live-list`. Dates come from the GitHub API; the dates in the HTML are the fallback.
- **Monitor positions:** `--x --y --w --h` on each `.spot`, in percent of the picture.
- **Colors:** the `[data-theme]` blocks at the top of `styles.css`.
- **Terminal commands:** `COMMANDS` in `script.js`.

The font is [Anek Tamil](https://github.com/EkType/Anek) (SIL Open Font License). `anek-tamil.woff2` only contains the letters used on the page, so rebuild it from the full font if you add more Tamil text.
