# Fourfold (concept)

A concept website for a fictional maker of prefab backyard homes in California. Every picture is a 3D render made for this project.

**Live:** https://workwithpratul-collab.github.io/prefab-concept/

```
npm install
npm run dev            # see it while you work
npm run check          # rules, types, unit tests, build, project check, security
npm run test:browser   # real browser, desktop and phone
```

Pushing to `main` runs every check, then publishes.

- `index.html` and the folders beside it are the pages. `src/layout/` holds the shared header and footer.
- `src/domain/home.js` is sizes and prices. `src/domain/lot.js` decides if a home fits a yard. Both are tested.
- `src/ui/` draws and moves things. `src/data/` holds words and positions in the pictures.
- `start/` takes an enquiry and `office/` receives it. Both use `src/domain/leads.js`.
- `docs/HANDOVER.md` lists what a real client has to supply.
