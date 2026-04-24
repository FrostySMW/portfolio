# Frost — Portfolio

Personal portfolio site for **Frost (FrostySMW)** — Roblox scripter and game owner. Sleek dark mode with a white + pink color story, built as a static site so it deploys to GitHub Pages with zero build step.

> Live: `https://<your-username>.github.io/<repo>/` once deployed (see below).

## Features

- Compact "all-in-one" hero: profile picture, banner, bio, and contact links combined
- Studios & affiliations grid (Nocturnal Studios, Realm Reborn, Solaria, etc.)
- DOs &amp; DON'Ts approach card — clear about what I take on
- Past &amp; current games with status pills (Live / In Development / Beta)
- Showcase grid with embedded MP4 videos for proof-of-work
- Custom 404 page on-brand
- Sticky glass-morphism nav with mobile menu
- Scroll-reveal animations powered by `IntersectionObserver`
- Cursor-tracking glow on studio cards
- Auto-pauses other showcase videos when you start a new one
- Fully responsive, respects `prefers-reduced-motion`
- No build step, no dependencies

## Project structure

```
portfolio/
├── index.html              # Main page (hero, studios, approach, works, showcases)
├── 404.html                # Custom 404
├── README.md
├── .nojekyll               # Tells GitHub Pages to skip Jekyll processing
├── .gitignore
└── assets/
    ├── css/styles.css      # All styles + design tokens
    ├── js/main.js          # Nav, mobile menu, scroll reveals, video pause logic
    ├── images/             # Profile pic, banner, studio logos, game logos
    └── videos/             # Showcase MP4s (NPC system, dragon flight, etc.)
```

## Local preview

Just open `index.html` in your browser. For best results — and so the local MP4 videos load reliably — serve it with any tiny HTTP server:

```bash
# Python
python -m http.server 8000

# Node
npx serve .
```

Then visit `http://localhost:8000`.

## Customizing

All content lives in `index.html`. Common things you'll want to tweak:

| What                               | Where                                                        |
| ---------------------------------- | ------------------------------------------------------------ |
| Bio / years / intro paragraph      | `<header class="hero">` → `.profile__bio`                    |
| Profile pic                        | `assets/images/profilepicture-default.png`                   |
| Banner background                  | `assets/images/profile-banner-background-1.png`              |
| Discord / Roblox links             | Search for `discord.com/users` and `roblox.com/users`        |
| Studios you're part of             | `<section id="studios">` cards                               |
| What you do / don't do             | `<section id="approach">` lists                              |
| Games (status, description, links) | `<section id="works">` `<article class="work">`              |
| Showcase videos                    | `<section id="showcases">` — each `<article class="showcase">` |
| Year in footer                     | Auto-set by `main.js`                                        |

### Adding a new game card

Copy any `<article class="work">` block in `<section id="works">`, swap the image, title, status pill (`status-pill--live` vs `status-pill--dev`), description, and roles.

### Adding a new showcase

Copy any `<article class="showcase">` block. The `.showcase__videos` container can hold one, two, or three videos — add the matching modifier:

```html
<div class="showcase__videos">              <!-- 1 video, full width -->
<div class="showcase__videos showcase__videos--2">  <!-- 2 side-by-side -->
<div class="showcase__videos showcase__videos--3">  <!-- 3 in a row -->
```

Drop your MP4 into `assets/videos/` and reference it.

### Re-theming

All design tokens (colors, radii, shadows, gradients) live at the top of `assets/css/styles.css` under `:root`. Want a different accent? Change `--pink-500` and `--accent-grad` and the whole site re-themes itself.

```css
:root {
  --pink-500: #ff2d7a;
  --accent-grad: linear-gradient(135deg, #ffffff, #ffd1e0, #ff5d96, #ff2d7a);
}
```

## Deploying to GitHub Pages

1. Create a new GitHub repository (any name, e.g. `portfolio`).
2. Push this folder to it:

```bash
git init
git add .
git commit -m "Initial portfolio"
git branch -M main
git remote add origin https://github.com/<your-username>/<repo>.git
git push -u origin main
```

3. On GitHub: **Settings → Pages**.
4. Under **Source**, choose **Deploy from a branch**.
5. Select the `main` branch and the `/ (root)` folder. Save.
6. Wait ~30 seconds. Your site is live at `https://<your-username>.github.io/<repo>/`.

### Want it at the root domain (`<your-username>.github.io`)?

Name the repository **exactly** `<your-username>.github.io`. GitHub Pages then serves it at the apex.

### Custom domain

Add a `CNAME` file in the project root containing your domain (e.g. `frost.dev`), then point your DNS records at GitHub's IPs ([docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)).

## A note on video file size

GitHub Pages has a soft 1 GB repo limit and recommends individual files stay under 100 MB. If your `assets/videos/` folder gets heavy, consider:

- Compressing MP4s with `ffmpeg -i in.mp4 -c:v libx264 -crf 28 -preset slower -an out.mp4`
- Hosting the originals on YouTube / Streamable and embedding via `<iframe>` instead

## License

MIT — do whatever you want with it.
