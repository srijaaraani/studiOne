# studiOne
A personal creative workspace for logging everyday activities, collecting things worth revisiting, organizing projects, and tracking personal goals. Designed as a calm, visual space to capture small steps, ideas, inspiration, and things people want to work toward over time.

## Where it stands
A clickable prototype: a landing page, a Stash page with example folders, and "coming soon" pages for everything else. No accounts and no database yet, so nothing is saved.

## See it on your computer
You need [Node.js](https://nodejs.org) installed (the LTS version is fine).

```
npm install
npm run dev
```

Then open the address it prints (usually http://localhost:5173). The page refreshes by itself when you change a file.

## What each part does
- `index.html`: the one HTML page. React draws everything inside it.
- `src/main.tsx`: the starting point that switches the app on.
- `src/App.tsx`: the map of the site, which page shows at which address.
- `src/components/Header.tsx`: the top bar on every page.
- `src/pages/Landing.tsx`: the home page and its buttons.
- `src/pages/Stash.tsx`: the Stash section, for saved links in folders.
- `src/pages/ComingSoon.tsx`: shown for pages that aren't built yet.
- `src/index.css`: the look. Colors and fonts are at the top.
- `package.json`: the list of tools the site uses and the commands to run it.
