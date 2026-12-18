# Rishi Patel: Single-Page CV (Web Development Portfolio)

A responsive, accessible, single-page CV built with plain HTML, CSS and JavaScript. No build step and no dependencies.

## Where each task lives

| Task | What | Files |
|------|------|-------|
| 3 | Semantic HTML structure | `index.html` |
| 4 | CSS fundamentals | `css/task4-styles.css` |
| 5 | Responsive layout (mobile-first, Flexbox and Grid) | `css/task5-responsive.css` |
| 6 | Form validation and DOM manipulation (project filter) | `js/task6-interactivity.js` |
| 7 | Advanced CSS (dark theme, animations, reveal) | `css/task7-advanced.css` |
| 7 | Theme toggle and scroll reveal | `js/task7-enhancements.js` |
| 7 | Public API with fetch and async/await (JokeAPI) | `js/task7-api.js` |

Tasks 1, 2 and 8 are written tasks and go in the PDF report, not in this repository.

## Interactive features

- Typing role line, count-up stats, animated skill bars and scroll reveal
- Sticky navigation with scroll-spy highlighting, a mobile menu, a scroll progress bar and a back-to-top button
- Dark and light theme toggle that remembers your choice
- Project filter plus "View details" pop-ups (native `<dialog>`), 3D card tilt on desktop
- Contact form with live validation, a character meter and toast notifications
- Developer joke loaded from a public API, with a graceful fallback
- Every animation is switched off for visitors who prefer reduced motion

## Run locally

Option 1: double click `index.html`. Everything works except that some browsers restrict API calls from `file://` pages.

Option 2 (recommended): serve it locally.

```bash
cd rishi-cv-portfolio
python3 -m http.server 8000
# then open http://localhost:8000
```

## Publish on GitHub Pages

1. Create a new GitHub repository (for example `cv-portfolio`).
2. Upload the contents of this folder (so `index.html` is at the repository root), or use git:
   ```bash
   git init
   git add .
   git commit -m "Add CV portfolio"
   git branch -M main
   git remote add origin https://github.com/<your-username>/cv-portfolio.git
   git push -u origin main
   ```
3. On GitHub go to Settings, then Pages. Under "Build and deployment" choose "Deploy from a branch", select `main` and `/ (root)`, then Save.
4. After a minute the site is live at `https://<your-username>.github.io/cv-portfolio/`.

