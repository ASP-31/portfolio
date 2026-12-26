# Arjun S. Pai — Portfolio

A chess-inspired static portfolio website built with HTML, CSS, and vanilla JavaScript. Showcasing software engineering and AI development work with a focus on clear communication of technical experience.

## Architecture

- **Static site** — No framework dependencies. All content is served as HTML/CSS/JS.
- **SVG‑based visual language** — Chess piece graphics and hero artwork are constructed from reusable SVG symbols, keeping asset weight minimal.
- **Responsive layouts** — Mobile‑first CSS with breakpoints at 1024px, 820px, 600px, and 380px.
- **Progressive enhancement** — IntersectionObserver for scroll reveals, `prefers-reduced-motion` support, and feature‑detected fallbacks.

```
portfolio/
├── index.html          # Main page and content
├── styles.css          # Visual design and responsive layouts
├── script.js           # Navigation, reveals, hero artwork, activity heatmap
├── chess.js            # Chess logic for the About-section puzzle
├── assets/projects/    # Project screenshots
├── resume.pdf          # Downloadable resume
├── social-preview.jpg  # 1200×630 Open Graph / Twitter preview image
├── favicon.svg         # Brand icon
├── vercel.json         # Deployment headers and URL behavior
├── robots.txt          # Search crawler rules
└── sitemap.xml         # Search indexing
```

## Features

- **Semantic HTML** — Landmarks, heading hierarchy, skip link, and meaningful `alt` text on all images.
- **SEO & social metadata** — Optimized page title, description, Open Graph, and Twitter cards for recruiter-facing discovery.
- **JSON‑LD structured data** — Person schema with updated job title and education period.
- **Interactive chess position** — A small playable puzzle in the About section with keyboard and mouse support, hint text, and reset.
- **Project gallery** — Six featured projects with status labels (Live/Prototype/Published/Experiment), technology tags, live demo links, and GitHub sources.
- **Skill categorization** — Five groups: Core, Hands‑on, Familiar, AI/Machine Learning, and Tools & Technologies.
- **GitHub activity heatmap** — A year of contributions rendered in the site palette. The grid is pre-rendered in HTML and refreshes live from the GitHub contributions API when available.
- **Light / dark theme** — Header toggle switches between the charcoal theme and a warm ivory reading theme, persisted in `localStorage` with no flash on reload.
- **Mobile navigation** — Escape‑key handling, focus restoration to toggle, and keyboard tab cycling.
- **Reduced‑motion support** — Respects `prefers-reduced-motion` media query.

## Local Development

1. Clone the repository: `git clone https://github.com/ASP-31/portfolio.git`
2. Open `index.html` in a browser, or run a local server: `npx serve` or `python -m http.server`
3. CSS and JS are in `styles.css`, `script.js`, and `chess.js` — no build step required.
4. Project screenshots live in `assets/projects/`.

## Deployment

This portfolio is deployed on **Vercel**. The `vercel.json` file configures:
- `cleanUrls` and `trailingSlash: false` for clean URLs
- Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`)
- Long‑lived cache headers for static assets (`svg`, `css`, `js`, `pdf`)

To deploy a new version:
1. Push changes to the `master` branch on GitHub.
2. Vercel will automatically rebuild and redeploy from the connected repository.

## Screenshots

![Hero section](assets/screenshots/hero.png?style=frame)
![Projects grid](assets/screenshots/projects.png?style=frame)
![About position](assets/screenshots/about.png?style=frame)

*(Screenshot paths are illustrative — add actual captures to `assets/screenshots/`.)*

## Contact

- **Email**: `asp31.2006@gmail.com`
- **GitHub**: [@ASP-31](https://github.com/ASP-31)
- **LinkedIn**: [arjun-s-pai](https://www.linkedin.com/in/arjun-s-pai-263834327/)
- **Phone**: +91 9745006791