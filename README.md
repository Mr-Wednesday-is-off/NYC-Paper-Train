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
  transit.js          What every line, bridge and tunnel connects, ridership, and the train guide
  boroughs.js         The five borough maps, and the Bronx in detail
  scenes.js, scenes2.js   More animated scenes (names, bridges, the Bronx, the neighborhoods)
  neighborhoods.js    Neighborhood miniatures and their stories
  why.js              Why each line was built or closed, Grand Central, and the map scenes that show it
  scenes3.js          The animation for why.js and Seneca Village
  battles.js          Four battles of 1776: the miniatures, the stories and the scenes
  scenes4.js          The animation for battles.js
  chapters.js         Eleven more scenes (1657 to 1964), nine miniatures, and the stops of the short tour
  scenes5.js          The animation for chapters.js
  voice.js            "Read to me": plays the recordings, or uses the device's own voice
  voiceclips.js       How long each recording is and when each sentence starts
  data/voice/         One small MP3 for each scene (98 files, about 40 minutes)
  apps/               One small file per borough, so each map can be installed on its own
  life.js             Trains, boats, trees, miniatures and moments in motion
  look.js             Light, weather (rain, fog, autumn, snow) and the finishing pass
  sw.js, manifest.webmanifest, icons/   Installable, works offline (PWA)
  data/               Generated data (see below)
blender/              build_models.py (with neighborhoods.py) builds every 3D model; preview.html shows them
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

## The short tour and "Read to me"

The switch on the map picks the full tour or a short one of twelve scenes (`SHORT_TOUR` in `site/chapters.js`). The Speed menu can also make every scene wait for a tap, or read every scene aloud. If you change the words on a scene card, its recording in `data/voice` no longer matches: record it again, or delete its line in `voiceclips.js`, and the device's own voice reads it instead.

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

### Borough maps, the Bronx and the train guide (December 2026)

- Links: `?borough=bronx` (or `manhattan`, `brooklyn`, `queens`, `staten`) opens one borough on its own.
- Borough names: Wikipedia articles on Manhattan, Brooklyn, the Bronx, Queens and Staten Island. The Queens namesake is disputed.
- Census figures: U.S. Census via Wikipedia; Bronx community districts 1970 to 2010 from NYC Planning, "New York City Population by Community Districts" (NYC Open Data xi7c-iiu2).
- Park outlines: 2010 census tracts from NYC Planning, via github.com/nycehs/NYC_geography. Lakes traced from USGS US Topo. Rebuild with `tools/build_boroughs.py`.
- The fires: Wikipedia, "1970s South Bronx building fires"; Metropolitics review and The Baffler on Bench Ansfield's "Born in Flames" (2025); Banana Kelly CIA; Forgotten New York on Charlotte Street. The boxes in the scene are lots in community districts 1 to 6 whose buildings date from 1978 to 2015. They are an estimate, not a list of fires, and the year each one burns is made up.
- Bronx places: Wikipedia articles on each place; Forgotten New York on the Grand Concourse; JJ Operating and Houlihan-Parnes on 2501 Grand Concourse (the former Alexander's); News 12 on Madonia's; Untapped New York on the Arthur Avenue market.
- Trains: Wikipedia articles on each car class; New York Transit Museum. Capacities are the operators' planning numbers and are not strictly comparable. The R211 capacity has no published source.
- Ridership: MTA, and Wikipedia's table of yearly subway rides.
- Made up: the row houses along Brooklyn's first el, the people, and the drum beat at the 1973 party. In the miniatures: the color of the Flying Lady, the spots where the animals stand, and most small houses and shops.
- Miniatures of Fordham, City Island, the zoo, the botanical garden and Canal Street: Wikipedia articles on Alexander's, the Paradise Theater, the IND Concourse Line, the Pelham Park and City Island Railway, City Island Bridge, the Bronx Zoo, the New York Botanical Garden, Collect Pond and Canal Street; the Landmarks Preservation Commission's report on Astor Court (LP-1888) for the years of the animal houses; the Gotham Center on Collect Pond. Distances are shortened so that everything fits: the Paradise, the snuff mill, the animal houses, the bridge and the canal are all closer together than in real life. The monorail's first trip was in mid-July 1910; sources disagree on the day.
- Kingsbridge Armory, Poe Cottage, Jerome Avenue, Arthur Avenue and Belden Point: Wikipedia articles on the Kingsbridge Armory, Edgar Allan Poe Cottage and the IRT Jerome Avenue Line; the Historic Districts Council's Six to Celebrate and the Arthur Avenue walking tour (Belmont BID); the Sammy's Fish Box historical marker (HMDB); Yahoo/Chowhound on Johnny's Reef. Store names along Jerome Avenue are invented. The armory's drill hall is shortened, and the Stepping Stones lighthouse is really about a mile away.
- George Washington Bridge, Little Red Lighthouse, Bethesda Terrace, the Pond, Columbus Circle and Harlem: Wikipedia articles on each, on the Columbus Monument, the Apollo Theater and the Savoy Ballroom; the Central Park Conservancy's history of skating on the Lake. The Savoy was really on Lenox Avenue, the subway in the Harlem scene really crosses 125th Street, and the hotels by the Pond are drawn shorter and closer together. The swing tune and the church bells were written for this project and are played by your browser.
- Chinatown, Little Italy, Hell's Kitchen and Times Square: Wikipedia articles on each neighborhood, on Doyers Street, the Feast of San Gennaro, the Church of the Most Precious Blood, the Ninth Avenue derailment, the Palace Theatre, Duffy Square and TKTS; 6sqft on the On Leong building; Barry Popik on Paddy's Market; the Lower East Side Preservation blog on Lunar New Year; Playbill on the Broadway plaza. The On Leong building really stands at Mott and Canal, Hell's Kitchen is squeezed (its avenues are two long blocks apart), and most store names, signs and screens are invented.
- The World Trade Center, South Ferry, the whales and the reef: Wikipedia articles on the September 11 attacks, the World Trade Center PATH station, WTC Cortlandt, Tribute in Light, South Ferry, the effects of Hurricane Sandy in New York and Redbird Reef; CBS New York on the 14th Street explosion; National Geographic on the whales (counts by Gotham Whale); Untapped New York and WHYY on the subway-car reefs. The Twin Towers miniature is true to size, but its trains are moved toward the viewer, and the two beams really stand a few blocks south. The reef is drawn at the edge of this map; the real ones are farther south. In the blackout scene the outline of the dark area is right, but the order in which blocks go dark is invented.
- Why the lines were built and closed (`site/why.js`): Wikipedia articles on the Dual Contracts, George McAneny, the early history of the IRT subway, the Third, Sixth and Jerome Avenue lines, the Flushing, Queens Boulevard, Concourse, Crosstown, Fourth Avenue, Canarsie and Rockaway lines, the Second Avenue Subway, the New York, Westchester and Boston Railway, PATH and the history of the subway; Clifton Hood, "The Impact of the IRT on New York City" (nycsubway.org); "History of the Independent Subway" and "The New York Transit Authority in the 1980s" (nycsubway.org); Lucie Levine on McAneny (Gotham Center); the Skyscraper Museum on tenement crowding; population and density by borough from NYC Planning and the U.S. Census; Mass Transit magazine on the 1939 sale. The dots, the little houses and the speed of the lines in these scenes are drawings, not data.
- Grand Central: Wikipedia articles on Grand Central Terminal and its history; PBS American Experience, "Grand Central"; Library of Congress on William Wilgus; Amtrak's history blog on the Landmark Express; Historical Society of the New York Courts on Penn Central v. New York City. The miniature is shorter and narrower than the real yard, and the buildings on Park Avenue are typical ones, not portraits.
- Seneca Village: Central Park Conservancy; NYC Landmarks Preservation Commission, "Seneca Village Unearthed"; Columbia University's Seneca Village Project; National Park Service; Wikipedia, "Seneca Village"; NPR. No pictures of the buildings are known, so the miniature is a careful guess from an 1856 survey map and from what archaeologists found in 2011.
- The battles of 1776 (`site/battles.js`): The Old Stone House of Brooklyn; American Battlefield Trust; Mount Vernon's encyclopedia; National Park Service; the Marblehead Museum; Benjamin Tallmadge's memoir; NYC Parks on Fort Tryon Park and Glover's Rock; Wikipedia articles on the Battle of Long Island, the Maryland 400, the Battle of Pell's Point, the Battle of Fort Washington and Margaret Corbin. How many Marylanders died at the stone house, how many Hessians were hit at Pell's Point, and exactly where Corbin's cannon stood are all disputed, and the map says so.
- The scenes of `site/chapters.js`:
  - The market at the end of Wall Street: Columbia University's Mapping the African American Past (MAAP); the NYC Public Advocate's text for the 2015 marker; New York Public Library; NYC Municipal Archives; the Skyscraper Museum; WNYC. The miniature follows an old drawing.
  - The uprising of 1712: PBS *Africans in America*; Smithsonian; the American Social History Project (CUNY); Wikipedia. Nobody wrote down what the rebels said.
  - John Peter Zenger: National Park Service (Federal Hall); Historical Society of the New York Courts; ABA Journal; National Constitution Center.
  - The African Burial Ground: National Park Service; General Services Administration; CUNY.
  - The Flushing Remonstrance: Historical Society of the New York Courts; New York State Museum; First Amendment Encyclopedia. The room is a guess.
  - Sandy Ground: MAAP; NYC Landmarks Preservation Commission; Fordham University; City Limits; Billion Oyster Project; American Historical Association.
  - The Staten Island Railway, the tunnel that was never finished, and the ferry: Wikipedia; amNY; Atlas Obscura; siferry.com; NYC DOT; NYC Municipal Archives.
  - The Yankee Clipper and the Marine Air Terminal: National Park Service; Landmarks Preservation Commission; Pan Am Historical Foundation; Port Authority.
  - Louis Armstrong in Corona: Louis Armstrong House Museum; MAAP; Queens College.
  - The Verrazzano-Narrows Bridge: Museum of the City of New York; Baruch College's NYCdata; MTA.
- The reading voice is the map maker's own, cloned and generated with ElevenLabs.
- "I feel lucky" stops: Wikipedia articles on the African Burial Ground, the Flushing Remonstrance, the Great Fire of 1835, Sandy Ground, the Staten Island Quarantine War, Weeksville, the General Slocum, the Triangle fire, the IRT Flushing Line, the Malbone Street wreck, the Staten Island Tunnel, Ebbets Field, Freshkills Park, Puerto Ricans in New York City, Freedomland, Shea Stadium, the Labor Day Carnival and Brighton Beach.

## I feel lucky

The ✦ button (or the R key) tells a random story: one idea, four to six stops in the order they happened, and a red thread that joins them. Choose boroughs or an idea first if you like. The stops, the ideas and every connecting sentence are in `site/lucky.js`; most stops are scenes the map already has. A story can be shared: `?story=arrive.p_flushing.exclusion.gennaro` plays exactly those stops.

## The bars

The buttons are one see-through strip at the top; the arrow at its end folds out the rest (tour, exhibit, music, light). The timeline at the bottom has three sizes: a thin strip, the full chart with its key, and just a play button. Use its arrows or the T key. While the years or a scene are playing, the controls fade after a few seconds and come back when you move the mouse or tap.
