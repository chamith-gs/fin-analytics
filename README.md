# Fin Analytics · Inventory dashboard

## Run
```
npm install
npm run dev
```

## Data
- Put your Excel file (`.xlsx`, `.xls` or `.csv`) in this **root folder** (next to `package.json`).
  It is loaded automatically on start. If there are several, the first alphabetically is used.
  No file → the bundled sample (`src/data/mockInventory.json`) is shown.
- You can also drop a file on **Upload Excel** at any time.
- Excel files are git-ignored (`.gitignore`), so your data is not committed.

## Live mode (demo)
- Numbers move slightly every ~4–5 s (items stay within ±1.2 % of their real value, valuation within ±0.4 %).
- The Excel file is never modified; the drift is applied to an in-memory copy.
- The % chips show change since the page was opened.
- **Pause** (top right) freezes the feed and shows the exact figures from the file.
- Tuning: `src/hooks/useLiveItems.ts` → `TICK_MIN_MS`, `TICK_MAX_MS`, `MAX_DRIFT`, `STEP`, `VALUE_DRIFT`.

## Theme
Light / dark toggle in the top bar; the choice is remembered. First visit follows the OS setting.
