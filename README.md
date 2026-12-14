# Portfolio

My portfolio site, built with Astro.

On Windows, double-click `start.bat` to run it.

```
npm install
npm run dev
```

## Where to edit
- `src/data/site.js` - name, field and intro
- `content/projects/*.md` - one file per project
- `content/notes/*.md` - one file per note
- `content/travel/*.md` - one file per trip (add `date: 2026-12-01` to sort and show it; photos go in `public/images/travel/<trip-name>/`)
- `content/now.md`

## Home page pictures
Each project, note and trip can set `image:` at the top of its file. Put photos in `public/images/` and use a path such as `/images/travel/goa/cover.jpg`. Square photos fit the circles best.
