// Landmark models and their fact cards.
// Models are simple paper massings in metres: x runs along `rot` (degrees counter-clockwise
// from east), z is perpendicular to it, y is up. Part types:
//   ['box', w, d, h, x, z, y0]            ['cyl', r, h, x, z, y0, rTop, segments]
//   ['pyr', w, h, x, z, y0]               ['sph', r, x, z, y]
//   ['prism', [[x,z]...], h, y0]          ['stadium', [[x,z]...], h]   (hollow bowl with a green field)
//   ['ring', R, tube, x, z, y, turnDeg]   ['pool', w, d, x, z]          (dark memorial pool)
// A trailing {since: year} on a part makes it appear later (e.g. spires added after the church).
// Years are decimal (1931.33 = May 1931). `razed` = [demolition starts, gone].
(function () {
  const G = -29; // the Manhattan street grid runs about 29 degrees off true east-west
  const oval = (a, b, n = 28, cut = 0) => { const p = []; for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; if (cut && Math.cos(t) > cut) continue; p.push([a * Math.cos(t), b * Math.sin(t)]); } return p; };
  const park = s => [[0, 0], [s, 0], [s, s * 0.55], [s * 0.55, s], [0, s]].map(([x, z]) => [x - s / 2, z - s / 2]);

  window.LANDMARKS = [
    { id: 'cityhall', name: 'City Hall', lon: -74.0060, lat: 40.7128, rot: -25, start: 1803.4, done: 1812.5, date: '1812',
      h: null, by: 'Joseph-François Mangin and John McComb Jr.', kind: 'Government', excl: 45, spot: 'cityhall',
      facts: ['Built 1803–1812. It is the oldest city hall in the United States that still houses its original government functions — the mayor\'s office and the City Council.', 'The City Hall subway station (1904), the first stop of the first subway, is right underneath. It closed in 1945 but you can still glimpse it from a 6 train looping around.'],
      parts: [['box', 66, 26, 15], ['box', 22, 8, 15, 0, -16, 0], ['cyl', 4.5, 9, 0, 0, 15], ['cyl', 3, 7, 0, 0, 24, 1]] },

    { id: 'castle', name: 'Castle Clinton', lon: -74.0168, lat: 40.7034, rot: 0, start: 1808.5, done: 1811.5, date: '1811',
      h: null, by: 'U.S. Army (designed by John McComb Jr. and Jonathan Williams)', kind: 'Fort', excl: 35,
      facts: ['Built as the West Battery on a little island off the tip of Manhattan to guard the harbor in the War of 1812 era. Landfill later joined it to the shore — it now sits inside Battery Park.', 'As Castle Garden it was America\'s first big immigration station (1855–1890): more than 8 million people arrived here before Ellis Island opened.', 'It was the New York Aquarium from 1896 to 1941.'],
      parts: [['cyl', 30, 9, 0, 0, 0, 30, 20]] },

    { id: 'trinity', name: 'Trinity Church', lon: -74.0121, lat: 40.7081, rot: G + 90 - 120, start: 1839.5, done: 1846.4, date: 'May 1846',
      h: [281, 86], by: 'Richard Upjohn', kind: 'Church', excl: 35, record: 'Tallest structure in New York until 1890',
      facts: ['This is the third Trinity Church on the spot; the first was built in 1698.', 'Its 281-foot spire was the highest point in New York City until 1890 — ships used it as a landmark.', 'It stands at the head of Wall Street, the street named for the 1653 wall.'],
      parts: [['box', 55, 24, 20, 8, 0, 0], ['box', 11, 11, 50, -26, 0, 0], ['pyr', 11, 36, -26, 0, 50]] },

    { id: 'stpat', name: "St. Patrick's Cathedral", lon: -73.9760, lat: 40.7585, rot: G + 90, start: 1858.6, done: 1879.4, date: 'May 1879',
      h: [330, 100], by: 'James Renwick Jr.', kind: 'Church', excl: 60,
      facts: ['Work began in 1858, stopped during the Civil War, and the cathedral opened in 1879. The twin spires were finished in 1888.', 'When it was planned, Fifth Avenue at 50th Street was nearly the edge of the built-up city.'],
      parts: [['box', 100, 52, 33], ['box', 12, 12, 62, -44, -16, 0, { since: 1888 }], ['box', 12, 12, 62, -44, 16, 0, { since: 1888 }], ['pyr', 12, 38, -44, -16, 62, { since: 1888 }], ['pyr', 12, 38, -44, 16, 62, { since: 1888 }]] },

    { id: 'bbtowers', name: 'Brooklyn Bridge towers', lon: -73.9967, lat: 40.70575, rot: -43.3, start: 1870.0, done: 1876.5, date: 'Towers 1875–1876; bridge May 24, 1883',
      h: [276.5, 84], by: 'John A. Roebling, Washington Roebling and Emily Warren Roebling', kind: 'Bridge', cross: 'Brooklyn Bridge',
      facts: ['The granite and limestone towers rose above almost everything in the city when they were finished: the Brooklyn tower in 1875 and the Manhattan tower in 1876.', 'Workers dug the foundations inside huge wooden boxes (caissons) sunk into the riverbed. Many got "caisson disease" (the bends) — including Washington Roebling, who then ran the job from his window while Emily Warren Roebling carried his instructions to the site.', 'The bridge opened on May 24, 1883. Trains ran across it from 1883 to 1944.'],
      parts: [['box', 18, 42, 84, -243, 0, 0], ['box', 18, 42, 84, 243, 0, 0]] },

    { id: 'liberty', name: 'Statue of Liberty', lon: -74.0445, lat: 40.6892, rot: 0, start: 1884.5, done: 1886.82, date: 'October 28, 1886',
      h: [305, 93], by: 'Frédéric Auguste Bartholdi (sculptor), Gustave Eiffel (iron frame), Richard Morris Hunt (pedestal)', kind: 'Monument', excl: 40,
      facts: ['A gift from the people of France. Americans paid for the pedestal, helped by a newspaper campaign by Joseph Pulitzer that listed every donor, even kids who gave pennies.', 'The copper statue arrived in 1885 in 350 pieces packed in 214 crates.', '305 feet from the ground to the tip of the torch. The copper is about as thick as two pennies.', 'At her dedication in 1886 she was a shiny reddish brown. The green patina began to spread soon after 1900 and covered her by 1906. That year Congress set aside money to paint her; people protested, and Army engineers found the patina was protecting the copper, so she was painted only on the inside.'],
      parts: [['cyl', 62, 8, 0, 0, 0, 62, 11], ['box', 28, 28, 12, 0, 0, 8], ['box', 19, 19, 27, 0, 0, 20], ['cyl', 6, 34, 0, 0, 47, 3.6, 12], ['sph', 3, 0, 0, 84], ['cyl', 1.2, 13, 4.5, 0, 79], ['cyl', 1.9, 2, 4.5, 0, 91]] },

    { id: 'msg2', name: 'Madison Square Garden (the second one)', lon: -73.98556, lat: 40.74278, rot: G, start: 1889.0, done: 1890.5, razed: [1925.6, 1926.5], date: '1890–1926',
      h: null, by: 'Stanford White (McKim, Mead & White)', kind: 'Arena',
      facts: ['Built at Madison Avenue and 26th Street, beside Madison Square — that is where the name comes from. Its tower was modeled on the Giralda bell tower of Seville Cathedral.', 'On top stood Augustus Saint-Gaudens\'s gilded statue of Diana, turning in the wind like a weathervane.', 'Torn down in 1926; the New York Life Building replaced it. The Garden moved to Eighth Avenue and 50th Street (1925), then to Penn Station (1968), keeping the name.'],
      parts: [['box', 148, 61, 24], ['box', 12, 12, 80, -48, 12, 0], ['pyr', 12, 10, -48, 12, 80]] },

    { id: 'ellis', name: 'Ellis Island immigration station', lon: -74.0396, lat: 40.6994, rot: 20, start: 1898.0, done: 1900.96, date: 'December 17, 1900',
      h: null, by: 'Boring & Tilton (main building)', kind: 'Immigration station', excl: 60,
      facts: ['About 12 million immigrants came through Ellis Island between 1892 and 1954.', 'The first station, built of wood, burned down in 1897. The brick-and-limestone main building you can visit today opened on December 17, 1900.', 'The island was made much bigger with landfill — partly from the dirt dug out for the subway tunnels.'],
      parts: [['box', 100, 48, 20], ['box', 7, 7, 34, -46, -21, 0], ['box', 7, 7, 34, 46, -21, 0], ['box', 7, 7, 34, -46, 21, 0], ['box', 7, 7, 34, 46, 21, 0]] },

    { id: 'flatiron', name: 'Flatiron Building', lon: -73.9897, lat: 40.7411, rot: G + 90, start: 1901.6, done: 1902.75, date: '1902',
      h: [285, 87], by: 'Daniel Burnham', kind: 'Skyscraper', excl: 30,
      facts: ['It fills a triangular block where Broadway crosses Fifth Avenue at 23rd Street, so the building is a triangle — about 6½ feet wide at its narrow tip.', 'Its real name was the Fuller Building; New Yorkers called it the Flatiron because it looked like a clothes iron.', '22 floors on a steel frame. Wind swirling around its sharp corner made it a famous spot for watching hats blow off.'],
      parts: [['prism', [[-30, -14], [-30, 14], [31, 1], [31, -1]], 87, 0]] },

    { id: 'singer', name: 'Singer Building', lon: -74.0105, lat: 40.7096, rot: G, start: 1906.3, done: 1908.33, razed: [1967.6, 1969.0], date: '1908–1968',
      h: [612, 187], by: 'Ernest Flagg, for the Singer sewing machine company', kind: 'Skyscraper', record: "World's tallest building, 1908–1909",
      facts: ['The tallest building in the world when it opened on May 1, 1908 — for about a year, until the Metropolitan Life Tower passed it.', 'When it was torn down in 1967–1969 it was the tallest building ever demolished. It had never been made a city landmark.', 'One Liberty Plaza stands on the site now.'],
      parts: [['box', 60, 40, 45], ['box', 20, 20, 165, 8, 0, 0], ['pyr', 23, 22, 8, 0, 165], ['cyl', 1, 18, 8, 0, 187]] },

    { id: 'metlife', name: 'Metropolitan Life Tower', lon: -73.9873, lat: 40.7414, rot: G, start: 1907.0, done: 1909.9, date: '1909',
      h: [700, 213], by: 'Napoleon LeBrun & Sons', kind: 'Skyscraper', excl: 30, record: "World's tallest building, 1909–1913",
      facts: ['Modeled on the bell tower of St. Mark\'s in Venice, with a giant four-sided clock.', 'The tallest building in the world from 1909 until the Woolworth Building opened in 1913.'],
      parts: [['box', 25, 23, 190], ['pyr', 25, 23, 0, 0, 190]] },

    { id: 'penn', name: 'Pennsylvania Station (the original)', lon: -73.9934, lat: 40.7504, rot: G, start: 1906.4, done: 1910.9, razed: [1963.82, 1966.5], date: 'November 27, 1910 – demolished 1963–1966',
      h: null, by: 'McKim, Mead & White, for the Pennsylvania Railroad', kind: 'Railroad station', spot: 'penn',
      facts: ['The Pennsylvania Railroad tunneled under the Hudson and East rivers so its trains could reach Manhattan for the first time. The station opened for LIRR trains on September 8, 1910 and for Pennsylvania Railroad trains on November 27, 1910.', 'Its pink granite columns and a waiting room modeled on the ancient Roman Baths of Caracalla covered two whole blocks.', 'Demolished starting October 28, 1963. The outcry led to New York City\'s landmarks law and the Landmarks Preservation Commission in 1965. The tracks underneath are still in use.'],
      parts: [['box', 240, 150, 18], ['box', 95, 36, 42, 0, 0, 0], ['box', 150, 10, 24, 0, -78, 0]] },

    { id: 'nypl', name: 'New York Public Library', lon: -73.9822, lat: 40.7532, rot: G + 90, start: 1902.4, done: 1911.39, date: 'May 23, 1911',
      h: null, by: 'Carrère and Hastings', kind: 'Library', excl: 70,
      facts: ['Built on the site of the Croton Distributing Reservoir (1842–1900), a walled lake that held drinking water piped down from the Croton River.', 'The marble lions out front are named Patience and Fortitude.'],
      parts: [['box', 118, 60, 26], ['box', 36, 12, 30, 0, -34, 0]] },

    { id: 'gct', name: 'Grand Central Terminal', lon: -73.9772, lat: 40.7527, rot: G, start: 1903.5, done: 1913.09, date: 'February 2, 1913',
      h: null, by: 'Reed & Stem with Warren & Wetmore, for the New York Central Railroad', kind: 'Railroad station', excl: 85, spot: 'gct',
      facts: ['It replaced Grand Central Depot (1871). Electric trains made it possible to put all the tracks underground, on two levels.', 'It has 44 platforms — more than any other train station in the world.', 'In 1978 the U.S. Supreme Court upheld New York\'s right to protect it as a landmark, saving it from a tower plan. That case protects historic buildings across the country.'],
      parts: [['box', 145, 90, 38], ['box', 60, 12, 46, 0, -40, 0]] },

    { id: 'woolworth', name: 'Woolworth Building', lon: -74.0083, lat: 40.7124, rot: -25, start: 1910.9, done: 1913.31, date: 'April 24, 1913',
      h: [792, 241], by: 'Cass Gilbert, for Frank W. Woolworth', kind: 'Skyscraper', excl: 40, record: "World's tallest building, 1913–1930",
      facts: ['Frank Woolworth made his fortune with five-and-ten-cent stores and paid for the building in cash — about $13.5 million.', 'People nicknamed it the "Cathedral of Commerce" because of its Gothic decoration.', 'On opening night President Woodrow Wilson pressed a button in Washington that lit up the whole building. It was the tallest in the world until 1930.'],
      parts: [['box', 58, 52, 110], ['box', 27, 27, 90, 0, 0, 110], ['pyr', 27, 41, 0, 0, 200]] },

    { id: 'ebbets', name: 'Ebbets Field', lon: -73.9582, lat: 40.6651, rot: 0, start: 1912.2, done: 1913.27, razed: [1960.15, 1960.5], date: 'April 9, 1913 – demolished 1960',
      h: null, by: 'Charles Ebbets, owner of the Brooklyn Dodgers', kind: 'Ballpark',
      facts: ['Home of the Brooklyn Dodgers. Jackie Robinson broke Major League Baseball\'s color line here on April 15, 1947.', 'The Dodgers played their last game here in September 1957 and moved to Los Angeles. Demolition started in February 1960; the Ebbets Field Apartments stand there now.'],
      parts: [['stadium', park(150), 22]] },

    { id: 'polo', name: 'Polo Grounds', lon: -73.9375, lat: 40.8296, rot: 70, start: 1911.3, done: 1911.49, razed: [1964.27, 1964.7], date: '1911 – demolished 1964',
      h: null, by: 'Rebuilt in concrete and steel after a fire in April 1911', kind: 'Ballpark',
      facts: ['A long horseshoe-shaped park under Coogan\'s Bluff by the Harlem River. Center field was about 483 feet away but the foul lines were less than 280 feet — great for short home runs.', 'Home of the New York Giants (1911–1957), the Yankees (1913–1922), football\'s Giants and Jets, and the brand-new Mets (1962–1963).', 'Demolished starting April 10, 1964 — reportedly by the same wrecking ball that knocked down Ebbets Field. The Polo Grounds Towers housing project replaced it.'],
      parts: [['stadium', oval(125, 62, 30), 26]] },

    { id: 'yankee1', name: 'Yankee Stadium (1923)', lon: -73.9278, lat: 40.8275, rot: 20, start: 1922.35, done: 1923.3, razed: [2009.4, 2010.3], date: 'April 18, 1923 – closed 2008',
      h: null, by: 'Osborn Engineering, for Yankees owners Jacob Ruppert and Tillinghast Huston', kind: 'Ballpark',
      facts: ['"The House That Ruth Built." Babe Ruth hit a home run in the very first game, on April 18, 1923.', 'It was the first ballpark called a "stadium." The Yankees played here until 2008, except 1974–1975 when it was rebuilt and they used Shea Stadium.', 'Demolished in 2009–2010; the site is now Heritage Field, a public park.'],
      parts: [['stadium', park(215), 36]] },

    { id: 'wsb', name: 'Williamsburgh Savings Bank Tower', lon: -73.9778, lat: 40.6856, rot: 0, start: 1927.5, done: 1929.33, date: '1929',
      h: [512, 156], by: 'Halsey, McCormack & Helmer', kind: 'Skyscraper', excl: 30, record: 'Tallest building in Brooklyn, 1929–2009',
      facts: ['Brooklyn\'s tallest building for 80 years.', 'Its four clock faces are 27 feet across — for years the biggest clock in New York.', 'A subway entrance to Atlantic Avenue–Barclays Center is inside the building.'],
      parts: [['box', 45, 45, 40], ['box', 30, 30, 95, 0, 0, 40], ['cyl', 9, 10, 0, 0, 135], ['sph', 9, 0, 0, 145], ['cyl', 0.6, 6, 0, 0, 152]] },

    { id: 'fortywall', name: '40 Wall Street', lon: -74.0090, lat: 40.7069, rot: G, start: 1929.4, done: 1930.33, date: '1930',
      h: [927, 283], by: 'H. Craig Severance with Yasuo Matsui', kind: 'Skyscraper', excl: 30,
      facts: ['Built in about a year for the Bank of Manhattan Company.', 'Its builders raced the Chrysler Building for the title of world\'s tallest. They kept adding height — then the Chrysler Building secretly assembled its spire inside and raised it in October 1929, and won.'],
      parts: [['box', 50, 40, 80], ['box', 30, 30, 150, 0, 0, 80], ['pyr', 30, 40, 0, 0, 230], ['cyl', 0.8, 13, 0, 0, 270]] },

    { id: 'chrysler', name: 'Chrysler Building', lon: -73.9755, lat: 40.7516, rot: G, start: 1928.72, done: 1930.4, date: 'May 1930',
      h: [1046, 319], by: 'William Van Alen, for car maker Walter Chrysler', kind: 'Skyscraper', excl: 40, record: "World's tallest building, 1930–1931",
      facts: ['Walter Chrysler paid for it himself.', 'To beat 40 Wall Street, the 185-foot steel spire was built in secret inside the top of the building and hoisted into place on October 23, 1929, in about 90 minutes.', 'The first building taller than 1,000 feet. It held the record for less than a year before the Empire State Building passed it.', 'The gargoyles near the top look like eagles and the hood ornaments of 1929 Chryslers.'],
      parts: [['box', 60, 60, 60], ['box', 42, 42, 140, 0, 0, 60], ['box', 30, 30, 45, 0, 0, 200], ['cyl', 17, 50, 0, 0, 245, 4, 12], ['cyl', 0.8, 24, 0, 0, 295]] },

    { id: 'esb', name: 'Empire State Building', lon: -73.9857, lat: 40.7484, rot: G, start: 1930.21, done: 1931.33, date: 'May 1, 1931',
      h: [1250, 381], tip: [1454, 443], by: 'Shreve, Lamb & Harmon', kind: 'Skyscraper', excl: 70, record: "World's tallest building, 1931–1970",
      facts: ['Built in about 13 months — construction started March 17, 1930 and it opened May 1, 1931. At times the frame rose more than four floors a week.', '102 floors. It stands where the original Waldorf-Astoria Hotel used to be.', 'The tallest building in the world for almost 40 years, until the World Trade Center\'s North Tower passed it in 1970.', 'On July 28, 1945, a B-25 bomber lost in fog crashed into the 79th floor; the building reopened two days later.'],
      parts: [['box', 130, 57, 25], ['box', 82, 46, 55, 0, 0, 25], ['box', 60, 40, 240, 0, 0, 80], ['box', 46, 30, 30, 0, 0, 320], ['box', 28, 22, 23, 0, 0, 350], ['cyl', 7, 8, 0, 0, 373, 3.5, 8], ['cyl', 0.9, 62, 0, 0, 381]] },

    { id: '30rock', name: '30 Rockefeller Plaza', lon: -73.9794, lat: 40.7593, rot: G, start: 1931.6, done: 1933.3, date: '1933',
      h: [850, 259], by: 'Raymond Hood with the Associated Architects, for John D. Rockefeller Jr.', kind: 'Skyscraper', excl: 50,
      facts: ['The center of Rockefeller Center, built during the Great Depression when thousands of construction workers needed jobs. It was first called the RCA Building.', 'The famous photo "Lunch atop a Skyscraper" — eleven workers eating on a steel beam high over the city — was taken on its frame in 1932.'],
      parts: [['box', 100, 60, 30], ['box', 70, 27, 259, 0, 0, 0]] },

    { id: 'trylon', name: 'Trylon and Perisphere', lon: -73.8448, lat: 40.7466, rot: 0, start: 1938.4, done: 1939.33, razed: [1940.83, 1941.2], date: '1939–1940 World\'s Fair',
      h: [610, 186], by: 'Wallace Harrison and J. André Fouilhoux', kind: "World's Fair",
      facts: ['The symbols of the 1939–40 New York World\'s Fair, "The World of Tomorrow," built on a former ash dump in Flushing Meadows.', 'The Trylon was a 610-foot three-sided spike. The Perisphere was a ball 180 feet across; inside, visitors looked down from rotating balconies on "Democracity," a model of a city of the future.', 'They were built to be temporary and were torn down after the fair closed in October 1940. The Unisphere (1964) stands where the Perisphere was.'],
      parts: [['sph', 27.5, 0, 0, 32], ['cyl', 6, 5, 0, 0, 0], ['cyl', 9, 186, 70, 25, 0, 0, 3]] },

    { id: 'parachute', name: 'Parachute Jump', lon: -73.9840, lat: 40.5741, rot: 0, start: 1941.2, done: 1941.45, date: '1941 at Coney Island',
      h: [250, 76], by: 'Built for the 1939 World\'s Fair in Queens, then moved', kind: 'Ride',
      facts: ['A ride at the 1939 World\'s Fair: riders were hoisted up in a two-seat chair and dropped under a parachute.', 'Moved to Steeplechase Park at Coney Island in 1941. Nicknamed "the Eiffel Tower of Brooklyn." It stopped running in 1968 but still stands, lit up at night.'],
      parts: [['cyl', 9, 66, 0, 0, 0, 3, 6], ['ring', 14, 1.2, 0, 0, 70, 0], ['cyl', 14, 2, 0, 0, 72, 2, 12]] },

    { id: 'unisphere', name: 'Unisphere', lon: -73.8448, lat: 40.7466, rot: 0, start: 1963.6, done: 1964.3, date: '1964',
      h: [140, 43], by: 'Designed by Gilmore D. Clarke; built by U.S. Steel', kind: "World's Fair",
      facts: ['The symbol of the 1964–65 New York World\'s Fair: a stainless steel globe 120 feet across and 140 feet tall.', 'It stands on the spot where the 1939 fair\'s Perisphere stood.'],
      parts: [['cyl', 4, 12, 0, 0, 0, 1.5, 8], ['ring', 18, 0.7, 0, 0, 24, 0], ['ring', 18, 0.7, 0, 0, 24, 60], ['ring', 18, 0.7, 0, 0, 24, 120], ['sph', 15.5, 0, 0, 24]] },

    { id: 'shea', name: 'Shea Stadium', lon: -73.8461, lat: 40.7554, rot: 30, start: 1962.8, done: 1964.29, razed: [2009.1, 2009.3], date: 'April 17, 1964 – demolished 2009',
      h: null, by: 'Praeger-Kavanagh-Waterbury, for the City of New York', kind: 'Ballpark',
      facts: ['Home of the New York Mets (1964–2008) and the football Jets (1964–1983). The Yankees played here in 1974–75 while Yankee Stadium was rebuilt.', 'The Beatles played here on August 15, 1965 — one of the first big stadium rock concerts.', 'Its subway stop (Willets Point, now Mets–Willets Point) is on the 7 line; Citi Field replaced it in 2009.'],
      parts: [['stadium', oval(118, 108, 30, 0.75), 30]] },

    { id: 'msg4', name: 'Madison Square Garden (today\'s)', lon: -73.9934, lat: 40.7505, rot: G, start: 1964.5, done: 1968.12, date: 'February 1968',
      h: null, by: 'Charles Luckman Associates', kind: 'Arena', excl: 80, spot: 'penn',
      facts: ['The fourth Madison Square Garden, built on top of Penn Station after the old station building was torn down. The trains still run underneath.', 'A round arena about 400 feet across, hung from a roof of steel cables.'],
      parts: [['cyl', 61, 46, -40, 0, 0, 61, 32], ['box', 25, 60, 150, 75, 0, 0]] },

    { id: 'wtc', name: 'World Trade Center Twin Towers', lon: -74.01315, lat: 40.7112, rot: G, start: 1966.6, done: 1973.26, gone: 2001.693, noGhost: true, date: '1970–1973; destroyed September 11, 2001',
      h: [1368, 417], by: 'Minoru Yamasaki, for the Port Authority of New York and New Jersey', kind: 'Skyscrapers', record: "World's tallest buildings, 1970–1973",
      facts: ['Two 110-story towers. The North Tower (1,368 feet) passed the Empire State Building in 1970 to become the tallest building in the world; the South Tower (1,362 feet) followed.', 'Dirt dug out for the foundations was used to make new land in the Hudson — that is where Battery Park City came from.', 'On September 11, 2001, terrorists crashed hijacked airliners into both towers, and they collapsed. 2,753 people were killed at the World Trade Center. The PATH station and the subway lines below were destroyed and rebuilt.', 'Since 2011, the two pools of the 9/11 Memorial sit in the towers\' footprints.'],
      parts: [['box', 63.4, 63.4, 417, -44, -63, 0], ['box', 63.4, 63.4, 415, 44, 63, 0], ['cyl', 1.5, 110, -44, -63, 417, 1, 6, { since: 1978.5 }]] },   // North Tower (with the antenna) to the north

    { id: 'memorial', name: 'National September 11 Memorial', lon: -74.01315, lat: 40.7112, rot: G, start: 2011.69, done: 2011.7, date: 'September 11, 2011',
      h: null, by: 'Michael Arad and Peter Walker', kind: 'Memorial',
      facts: ['Two pools, each nearly an acre, set into the footprints of the Twin Towers, with the largest man-made waterfalls in North America running down their sides.', 'The names of the 2,983 people killed on September 11, 2001 and in the 1993 World Trade Center bombing are cut into the bronze edges.'],
      parts: [['pool', 60, 60, -44, -63], ['pool', 60, 60, 44, 63]] },

    { id: 'owtc', name: 'One World Trade Center', lon: -74.0133, lat: 40.7130, rot: G, start: 2006.32, done: 2014.84, date: 'November 3, 2014',
      h: [1368, 417], tip: [1776, 541], by: 'David Childs (Skidmore, Owings & Merrill)', kind: 'Skyscraper', excl: 45, record: 'Tallest building in the Western Hemisphere',
      facts: ['Its roof is 1,368 feet up — the height of the original North Tower. The spire takes it to 1,776 feet, for the year of the Declaration of Independence.', 'The tallest building in the United States and the Western Hemisphere.', 'Construction started in April 2006; it opened November 3, 2014.'],
      parts: [['cyl', 43, 417, 0, 0, 0, 30, 4], ['cyl', 1.5, 124, 0, 0, 417, 1, 6]] },

    { id: 'yankee2', name: 'Yankee Stadium (2009)', lon: -73.9262, lat: 40.8296, rot: 20, start: 2006.62, done: 2009.29, date: 'April 2009',
      h: null, by: 'Populous (then HOK Sport), for the New York Yankees', kind: 'Ballpark', excl: 130,
      facts: ['Built across 161st Street from the old stadium, on what had been Macombs Dam Park; the old stadium site became a new park.', 'The 4 train runs past on its elevated tracks — you can see the field from the train.'],
      parts: [['stadium', park(220), 40]] },

    { id: 'citi', name: 'Citi Field', lon: -73.8458, lat: 40.7571, rot: 30, start: 2006.9, done: 2009.28, date: 'April 2009',
      h: null, by: 'Populous (then HOK Sport), for the New York Mets', kind: 'Ballpark', excl: 130,
      facts: ['The Mets\' home since 2009. Its main entrance, the Jackie Robinson Rotunda, was inspired by Ebbets Field.', 'Built in the parking lot next to Shea Stadium, which was torn down once it opened.'],
      parts: [['stadium', park(205), 32]] },
  ];
})();
