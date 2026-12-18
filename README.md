# PocketLedger — Student Expense Tracker

A lightweight, offline-first expense and monthly budget tracker built with plain **HTML, CSS, and JavaScript** — no frameworks, no build step, no backend required.

## Features

- Add, edit, and delete daily expenses
- Monthly budget setting with color-coded progress bar (green / warning / over-budget)
- Pure inline SVG donut chart with category breakdown percentages
- Search and filter by month or category
- Light and dark mode toggle
- Persistent storage using browser `localStorage`
- One-click **Load Demo** button for quick testing
- Safe CSV export for spreadsheets

## How to Run

1. Open `index.html` in any modern web browser (Chrome, Edge, Firefox, Safari).
2. Click **Load Demo** to preview sample student expenses, or start adding your own.

## Project Structure

```text
expense-tracker-web/
├── index.html   # Page markup and layout
├── styles.css   # Responsive styling and light/dark theme variables
├── app.js       # State management, SVG chart, filtering, CSV export
├── .gitignore
├── LICENSE
└── README.md
```

## What I Learned

- DOM manipulation and event handling in vanilla JavaScript
- Persisting client-side data with `localStorage`
- Drawing dynamic SVG charts without external charting libraries
- CSS Grid, Flexbox, responsive design, and CSS custom properties
- Safely escaping text when rendering UI elements and exporting CSV files

## License

MIT License — see [LICENSE](LICENSE).
