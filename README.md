# NYC Paper Train

**Live:** https://nyc-paper-train.shaheim.workers.dev

A paper relief model of New York City you can scrub through from 1609 to today. Watch every elevated line, subway, and railroad open, change hands, merge, and come down, year by year. Switch to **Paper map** to see the city the way Alexander Chen's [Paper Terrain](https://github.com/alexanderchen/paper-terrain) shows places: real USGS survey maps draped over real terrain, with every building rising in the year it was finished.

Everything is clickable. Lines, stations, companies, bridges, tunnels and landmarks open cards that say who built them, where the idea came from, how big and how old they are, who owned them, and who they competed with.

## What's in here

```
site/                 The app (static files — this is what Cloudflare Pages serves)
  index.html          Page and styles
  app.js              The 3D model, timeline, panels and cards (three.js)
  content.js          Events, crossings, labels and story pins
  facts.js            Companies, fares, rivalries, line and station facts
  landmarks.js        Landmark models and their fact cards
  stories.js          The miniatures, big moments and long stories
  life.js             Trains, boats, trees, miniatures and moments in motion
  look.js             Light, weather (rain, fog, autumn, snow) and the finishing pass
  sw.js, manifest.webmanifest, icons/   Installable, works offline (PWA)
  data/               Generated data (see below)
blender/              build_models.py builds every 3D model; preview.html shows them
pipeline/             Scripts that build site/data
  fetch_dem.py        USGS 3DEP terrain        -> data/height.png
  fetch_maps.py       USGS historical topo maps -> data/maps/
  fetch_maptiles.py   Sharper 5x5 map tiles per era -> data/maps/
  fetch_buildings.py  NYC building footprints   -> data/bldg/
  source/             Builders for the transit lines (lines.json) and city layers (world.json)
.github/workflows/build-data.yml   Runs the pipeline on GitHub and commits the results
```

## How the data gets built

The pipeline runs on GitHub Actions, which has open internet access to the USGS and NYC Open Data servers. It runs automatically when anything in `pipeline/` changes, every three months (to pick up new buildings), or on demand: **Actions → Build map data → Run workflow** (type `all` in the box to rebuild everything). It commits the new files to `site/data`, and Cloudflare Pages redeploys on its own.

The log of the latest run is committed to `pipeline/logs/last-run.log`.

## Hosting on Cloudflare

The live site is a Cloudflare Worker connected to this repo (Workers & Pages → nyc-paper-train). Every push to `main`, including the data commits from the pipeline, redeploys it in about a minute. The two `[WARNING]` lines in its build log (workers.dev and preview URLs) are just Cloudflare noting its defaults.

To set it up again from scratch as a Pages project instead:

1. In the Cloudflare dashboard: **Workers & Pages → Create → Pages → Connect to Git**.
2. Pick this repository and the `main` branch.
3. Framework preset **None**, build command **empty**, build output directory **`site`**.
4. Save and deploy. Every push to `main` (including the data commits from the pipeline) redeploys the site.

Open the site on a phone and use **Add to Home Screen** to install it; after the first visit it works offline.

## Running it locally

```
cd site && python3 -m http.server 8000
```
then open http://localhost:8000.

## Sources and credits

- Concept and data approach: Alexander Chen, [Paper Terrain](https://github.com/alexanderchen/paper-terrain) (MIT License).
- Terrain: USGS 3D Elevation Program (3DEP) — public domain.
- Historical maps: USGS Historical Topographic Map Collection and The National Map US Topo — public domain.
- Buildings: NYC Open Data, *Building Footprints* (NYC Office of Technology and Innovation). Construction years before 2002 come from Department of Finance records and are approximate (the city says "accurate to within a decade, at best"). The map shows buildings that stand today; demolished buildings appear only as landmark models.
- Stations: the MTA's station list (via the `mta-subway-stations` package).
- Line dates and company history: each line's Wikipedia article, nycsubway.org, and the articles on the IRT, BRT, BMT, IND, Dual Contracts, Hudson & Manhattan and LIRR.
- three.js (MIT).
