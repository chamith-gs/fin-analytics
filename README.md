# Fin Analytics · Inventory dashboard

## Run
```
npm install
npm run dev
```

## Data
- Put your Excel file (`.xlsx`, `.xls` or `.csv`) in this **root folder** (next to `package.json`) and restart `npm run dev`.
  If there are several, the first alphabetically is used. No file → bundled sample data.
- Excel files are git-ignored, so your data is not committed.

## Drill-down
- Click any donut slice, legend row, bar, timeline month or the two expiry KPIs to filter the whole page.
- Active filters show as chips at the top; click × or "Clear all".
- Click a batch in the watchlist to jump to its stock lines.
- **Export** downloads the filtered lines with the exact figures from the file.

## Shelf life
Remaining shelf life = days to expiry ÷ (expiry date − receipt date).

## Live mode (demo)
- Every 15–25 s one stock line gets a receipt or issue, sized to the line
  (thousands move in 100s, hundreds in 10s; lines under 20 units never move).
- Lines stay within ±12 % of the real quantity and lean back towards it.
- The latest movement shows in the activity line at the top.
- The Excel file is never modified. **Pause** shows the exact file figures.
- Tuning: `src/hooks/useLiveItems.ts` (`TICK_MIN_MS`, `TICK_MAX_MS`, `MIN_QTY_TO_MOVE`, `MAX_STEP_SHARE`, `BAND`).

## Theme
Light / dark toggle in the top bar; the choice is remembered.
