// The five borough maps, and the Bronx in detail. Loaded after content.js, facts.js, landmarks.js and stories.js, and adds to their lists.
// Sources are listed in the README.

const BOROUGHS = {
  manhattan: { land: 'Manhattan', name: 'Manhattan', from: 1609, line: 'The wall, the grid, the first subway and the skyline', dist: 12, view: { ll: [-73.978, 40.766], dist: 37, elev: 54, azim: 208 },
    named: 'From the Lenape word manaháhtaan. It was first written down in 1609, as "Manna-hata", by an officer on Henry Hudson\'s ship.',
    pop: [[1900, 1850093], [1910, 2331542], [1920, 2284103], [1930, 1867312], [1940, 1889924], [1950, 1960101], [1960, 1698281], [1970, 1539233], [1980, 1428285], [1990, 1487536], [2000, 1537195], [2010, 1585873], [2020, 1694251]] },
  brooklyn: { land: 'Brooklyn', name: 'Brooklyn', from: 1646, line: 'Dutch villages, the bridges, the first el and Coney Island', dist: 13, view: { ll: [-73.955, 40.645], dist: 29, elev: 55, azim: 190 },
    named: 'Chartered in 1646 as Breuckelen, after the town of Breukelen in the Netherlands.',
    pop: [[1900, 1166582], [1910, 1634351], [1920, 2018356], [1930, 2560401], [1940, 2698285], [1950, 2738175], [1960, 2627319], [1970, 2602012], [1980, 2230936], [1990, 2300664], [2000, 2465326], [2010, 2504700], [2020, 2736074]] },
  queens: { land: 'Queens', name: 'Queens', from: 1683, line: 'Farm towns, the Flushing Line, two airports and two World\'s Fairs', dist: 14, view: { ll: [-73.825, 40.705], dist: 34, elev: 55, azim: 195 },
    named: 'Named in 1683, probably for Catherine of Braganza, the wife of King Charles II of England.',
    pop: [[1900, 152999], [1910, 284041], [1920, 469042], [1930, 1079129], [1940, 1297634], [1950, 1550849], [1960, 1809578], [1970, 1986473], [1980, 1891325], [1990, 1951598], [2000, 2229379], [2010, 2230722], [2020, 2405464]] },
  bronx: { land: 'Bronx', name: 'The Bronx', from: 1639, line: 'Bronck\'s farm, the Concourse, the fires and what came after', dist: 11, view: { ll: [-73.868, 40.836], dist: 27, elev: 54, azim: 197 },
    named: 'Named for the Bronx River, which was named for Jonas Bronck, a farmer who settled here in 1639. That is why it is "the" Bronx.',
    pop: [[1900, 200507], [1910, 430980], [1920, 732016], [1930, 1265258], [1940, 1394711], [1950, 1451277], [1960, 1424815], [1970, 1471701], [1980, 1168972], [1990, 1203789], [2000, 1332650], [2010, 1385108], [2020, 1472654]] },
  staten: { land: 'Staten Island', name: 'Staten Island', from: 1661, line: 'Oude Dorp, the ferry, the Verrazzano and the Greenbelt', dist: 14, view: { ll: [-74.145, 40.582], dist: 29, elev: 55, azim: 165 },
    named: 'The Dutch named it Staaten Eylandt, after the Staten-Generaal, their parliament. The borough was officially called Richmond until 1975.',
    pop: [[1900, 67021], [1910, 85969], [1920, 116531], [1930, 158346], [1940, 174441], [1950, 191555], [1960, 221991], [1970, 295443], [1980, 352121], [1990, 378977], [2000, 443728], [2010, 468730], [2020, 495747]] },
};
const ALLB = ['manhattan', 'brooklyn', 'queens', 'bronx', 'staten'];

// ---------------- how each borough got its name ----------------
MOMENTS.push(
  { t: 1609.72, id: 'nameM', quiet: true, boro: ['manhattan'], vig: 'bname', land: 'Manhattan', at: [-73.975, 40.776], names: ['manaháhtaan', 'Manna-hata', 'Manhattan'], hold: 12, title: 'How Manhattan got its name', text: 'September 1609: Robert Juet, an officer on Henry Hudson\'s ship, writes a name in his logbook: "Manna-hata." It is a Lenape word, manaháhtaan, which means "the place where we get bows." It is the only borough that still has its Lenape name.', ll: [-73.972, 40.777], dist: 27, elev: 55, azim: 200 },
  { t: 1639.5, id: 'nameX', quiet: true, boro: ['bronx'], vig: 'bname', land: 'Bronx', at: [-73.868, 40.848], names: ['Rananchqua', 'Bronck\'s River', 'The Bronx'], hold: 13, title: 'How the Bronx got its name', text: 'In 1639 a farmer named Jonas Bronck, probably born in Sweden, settles about 500 acres north of the Harlem River, on land the Lenape call Rananchqua. The river next to his farm becomes Bronck\'s River. Two centuries later the land takes the river\'s name. That is why people say "the" Bronx.', ll: [-73.868, 40.846], dist: 22, elev: 55, azim: 197 },
  { t: 1646.5, id: 'nameK', quiet: true, boro: ['brooklyn'], vig: 'bname', land: 'Brooklyn', at: [-73.955, 40.645], names: ['Breuckelen', 'Breucklyn', 'Brookland', 'Brooklyn'], hold: 13, title: 'How Brooklyn got its name', text: 'In 1646 the Dutch West India Company makes a small village here official. It is called Breuckelen, after a town in the Netherlands whose name means something like "marshy land by a small stream." Over the next 150 years people spell it at least ten ways, from Breucklyn to Brookland, until it settles on Brooklyn.', ll: [-73.955, 40.645], dist: 27, elev: 55, azim: 190 },
  { t: 1661.6, id: 'nameS', quiet: true, boro: ['staten'], vig: 'bname', land: 'Staten Island', at: [-74.145, 40.582], names: ['Aquehonga Manacknong', 'Staaten Eylandt', 'Richmond', 'Staten Island'], hold: 13, title: 'How Staten Island got its name', text: 'The Lenape call it Aquehonga Manacknong. The Dutch call it Staaten Eylandt, after the Staten-Generaal, their parliament, and start their first lasting village here, Oude Dorp, in 1661. Later the English name the county Richmond, for a son of King Charles II. The borough itself is called Richmond until 1975.', ll: [-74.145, 40.582], dist: 27, elev: 55, azim: 165 },
  { t: 1683.84, id: 'nameQ', quiet: true, boro: ['queens'], vig: 'bname', land: 'Queens', at: [-73.825, 40.71], names: ['Queens County', 'Queens'], hold: 13, title: 'How Queens got its name', text: 'November 1, 1683: the English divide New York into counties and name them for their royal family. Queens is probably for Catherine of Braganza, the wife of King Charles II, though historians still argue about it. The county next door, Brooklyn, is Kings, for Charles himself.', ll: [-73.825, 40.70], dist: 31, elev: 55, azim: 195 },
);

// ---------------- the Bronx: neighborhoods on the map ----------------
LABELS.push(
  ['Norwood', -73.8785, 40.8775, 1910, 9999, 'hood', 0.62], ['Bedford Park', -73.8875, 40.8705, 1890, 9999, 'hood', 0.5], ['Fordham', -73.8985, 40.8600, 1700, 9999, 'hood', 0.62], ['Belmont', -73.8865, 40.8555, 1890, 9999, 'hood', 0.55], ['University Heights', -73.9105, 40.8605, 1894, 9999, 'hood', 0.5],
  ['Morris Heights', -73.9195, 40.8500, 1890, 9999, 'hood', 0.5], ['Highbridge', -73.9265, 40.8375, 1849, 9999, 'hood', 0.55], ['Concourse', -73.9155, 40.8315, 1909, 9999, 'hood', 0.55], ['Tremont', -73.9040, 40.8480, 1850, 9999, 'hood', 0.55], ['East Tremont', -73.8890, 40.8455, 1874, 9999, 'hood', 0.5],
  ['Mott Haven', -73.9250, 40.8090, 1850, 9999, 'hood', 0.62], ['Port Morris', -73.9120, 40.8015, 1850, 9999, 'hood', 0.5], ['Melrose', -73.9135, 40.8225, 1850, 9999, 'hood', 0.5], ['The Hub', -73.9172, 40.8163, 1900, 9999, 'hood', 0.4], ['Longwood', -73.8985, 40.8165, 1898, 9999, 'hood', 0.62], ['Hunts Point', -73.8835, 40.8130, 1688, 9999, 'hood', 0.62],
  ['Crotona Park East', -73.8910, 40.8325, 1900, 9999, 'hood', 0.45], ['Soundview', -73.8680, 40.8250, 1900, 9999, 'hood', 0.55], ['Clason Point', -73.8545, 40.8085, 1900, 9999, 'hood', 0.45], ['Castle Hill', -73.8505, 40.8195, 1900, 9999, 'hood', 0.5], ['Parkchester', -73.8600, 40.8385, 1940, 9999, 'hood', 0.62], ['Van Nest', -73.8640, 40.8455, 1893, 9999, 'hood', 0.45],
  ['Morris Park', -73.8540, 40.8515, 1900, 9999, 'hood', 0.55], ['Westchester Square', -73.8425, 40.8405, 1654, 9999, 'hood', 0.5], ['Throggs Neck', -73.8210, 40.8195, 1700, 9999, 'hood', 0.62], ['Country Club', -73.8215, 40.8405, 1890, 9999, 'hood', 0.45], ['Pelham Bay', -73.8320, 40.8505, 1900, 9999, 'hood', 0.5], ['City Island', -73.7885, 40.8470, 1761, 9999, 'hood', 0.62],
  ['Co-op City', -73.8290, 40.8735, 1968.9, 9999, 'hood', 0.62], ['Baychester', -73.8430, 40.8690, 1900, 9999, 'hood', 0.5], ['Eastchester', -73.8290, 40.8875, 1664, 9999, 'hood', 0.5], ['Williamsbridge', -73.8585, 40.8785, 1860, 9999, 'hood', 0.55], ['Wakefield', -73.8530, 40.8960, 1860, 9999, 'hood', 0.62], ['Woodlawn', -73.8680, 40.8985, 1873, 9999, 'hood', 0.5],
  ['Kingsbridge Heights', -73.9000, 40.8720, 1890, 9999, 'hood', 0.45], ['Spuyten Duyvil', -73.9165, 40.8825, 1890, 9999, 'hood', 0.45], ['Fieldston', -73.9030, 40.8960, 1910, 9999, 'hood', 0.45], ['Marble Hill', -73.9105, 40.8763, 1891, 9999, 'hood', 0.62], ['Hart Island', -73.7700, 40.8525, 1850, 9999, 'hood', 0.4],
  ['Van Cortlandt Park', -73.8860, 40.8975, 1888, 9999, 'hood', 0.56], ['Pelham Bay Park', -73.8060, 40.8680, 1888, 9999, 'hood', 0.56], ['Bronx Park', -73.8740, 40.8580, 1888, 9999, 'hood', 0.56], ['Crotona Park', -73.8960, 40.8390, 1888, 9999, 'hood', 0.46], ['Jerome Park Reservoir', -73.8960, 40.8790, 1906, 9999, 'hood', 0.4],
);

// ---------------- Bronx landmarks ----------------
(function () {
  const BRICK = '#b0674a', RED = '#9c4f3c', LIME = '#e6ddcb', CON = '#cbc3b4', COP = '#8db39f', TAN = '#cfae84', DARK = '#5d5750', GLASS = '#cfe2e6', WHITE = '#f4f0e6', GOLD = '#d8b45a';
  const c = (p, color, since) => [...p, { color, since }];
  const pipes = (x, z, h, a, b, n = 11, r = 6.2) => { const L = [c(['box', a * 1.35, b * 1.35, h + 3, x, z], CON)]; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n * Math.PI * 2; L.push(c(['cyl', r, h - (i % 3) * 2.2, x + a * Math.cos(q), z + b * Math.sin(q), 0, r, 14], '#d4ccbd')); } return L; };
  const arcRow = (R, a0, a1, n, r, h, color) => { const L = []; for (let i = 0; i <= n; i++) { const q = (a0 + (a1 - a0) * i / n) * Math.PI / 180; L.push(c(['cyl', r, h, R * Math.cos(q), R * Math.sin(q), 0, r, 6], color)); L.push(c(['cyl', r * 3.4, 1.5, R * Math.cos(q), R * Math.sin(q), h, r * 3.4, 8], color)); } return L; };
  window.LANDMARKS.push(
    { id: 'vchouse', name: 'Van Cortlandt House', lon: -73.89484, lat: 40.89114, rot: 79, start: 1747.4, done: 1748.6, date: '1748', h: null, by: 'Frederick Van Cortlandt', kind: 'House, now a museum', excl: 22,
      facts: ['The oldest house still standing in the Bronx.', 'The family ran a wheat farm and mill here, worked by enslaved people.', 'George Washington used it as a headquarters more than once during the Revolution, and stopped here in 1783 before riding into the city as the British left.'],
      parts: [c(['box', 20, 14, 9], '#a79f92'), c(['box', 12, 12, 8, -6, 12], '#a79f92'), c(['pyr', 21, 6, 0, 0, 9], DARK), c(['pyr', 13, 5, -6, 12, 8], DARK)] },
    { id: 'vvhouse', name: 'Valentine-Varian House', lon: -73.8796, lat: 40.8774, rot: 80, start: 1757.4, done: 1758.6, date: '1758', h: null, by: 'Isaac Valentine, a blacksmith and farmer', kind: 'House, now the Museum of Bronx History', excl: 14, spot: 'norwood',
      facts: ['A fieldstone farmhouse in Norwood. British, Hessian and American soldiers all took turns living in it during the Revolution.', 'It was moved across the street in 1965 to save it.', 'Today it is the Museum of Bronx History.'], parts: [c(['box', 17, 11, 6.5], '#b3a48e'), c(['pyr', 14, 5, 0, 0, 6.5], DARK)] },
    { id: 'poe', name: 'Poe Cottage', lon: -73.89435, lat: 40.86535, rot: 60, start: 1811.5, done: 1812.5, date: '1812', h: null, by: 'John Wheeler, a farmer', kind: 'Writer\'s house, now a museum', excl: 12,
      facts: ['Edgar Allan Poe rented this farmhouse from 1846 to 1849, hoping country air would help his wife, Virginia, who was sick with tuberculosis. She died here in 1847.', 'It was moved a short way to Poe Park in 1913, when the city grew up around it.'], parts: [c(['box', 13, 8, 5], WHITE), c(['pyr', 10, 3.6, 0, 0, 5], DARK)] },
    { id: 'fordhamu', name: 'Keating Hall, Fordham University', lon: -73.88638, lat: 40.86152, rot: 50, start: 1934.5, done: 1936.5, date: '1936', h: null, by: '', kind: 'University', excl: 40, spot: 'fordhamu',
      facts: ['The stone tower at the heart of the Rose Hill campus.', 'During World War II its tower was a lookout post for enemy planes. Movies love it too: it is in A Beautiful Mind.', 'The university is much older than the building. It opened in 1841 as St. John\'s College, among farms.'],
      parts: [c(['box', 74, 18, 23], '#b9ae99'), c(['box', 17, 17, 40], '#c2b7a2'), ...[[-7, -7], [7, -7], [-7, 7], [7, 7]].map(([x, z]) => c(['pyr', 4, 7, x, z, 40], '#c2b7a2')), c(['box', 18, 34, 22, 30, -18], '#b9ae99')] },
    { id: 'hallfame', name: 'Hall of Fame for Great Americans', lon: -73.91484, lat: 40.85814, rot: 66, start: 1899.5, done: 1901.4, date: '1901', h: null, by: 'Stanford White, of McKim, Mead & White', kind: 'Monument', excl: 40,
      facts: ['A curving open-air hall 630 feet long, lined with bronze heads of famous Americans. It was the first "hall of fame" anywhere, and every other one took the name from it.', 'It was built for New York University\'s Bronx campus, which became Bronx Community College in 1973.', 'It has room for 102 busts and holds 96.'],
      parts: [c(['box', 42, 42, 17], LIME), c(['cyl', 14, 6, 0, 0, 17], LIME), c(['sph', 13, 0, 0, 22], COP), ...arcRow(47, 20, 160, 26, 0.9, 7, LIME)] },
    { id: 'haupt', name: 'Enid A. Haupt Conservatory', lon: -73.8809, lat: 40.8659, rot: 120, start: 1899.05, done: 1902.5, date: '1902', h: null, by: 'Lord & Burnham', kind: 'Glasshouse', excl: 70, spot: 'nybg',
      facts: ['A palace of glass for plants from all over the world, at the New York Botanical Garden.', 'It cost $177,000. Each December since 1992, model trains have run through it past New York landmarks made of bark, leaves and seeds.'],
      parts: [c(['cyl', 15, 12, 0, 0, 0, 14, 20], GLASS), c(['sph', 14, 0, 0, 12], GLASS), c(['cyl', 4, 5, 0, 0, 25, 3, 12], WHITE), ...[[40, 0, 52, 11], [-40, 0, 52, 11]].map(([x, z, w, d]) => c(['barrel', w, d, 7, x, z, 3], GLASS)), ...[[62, 24], [-62, 24]].map(([x, z]) => c(['box', 11, 46, 8, x, z], GLASS)), ...[[62, 0], [-62, 0], [62, 48], [-62, 48]].map(([x, z]) => c(['cyl', 8.5, 13, x, z, 0, 5, 12], GLASS))] },
    { id: 'astorct', name: 'Astor Court, Bronx Zoo', lon: -73.87774, lat: 40.85263, rot: 62, start: 1899.3, done: 1908.9, date: '1899–1910', h: null, by: 'Heins & LaFarge', kind: 'Zoo', excl: 18, spot: 'zoo',
      facts: ['The old heart of the Bronx Zoo. This is the Elephant House, with its tiled dome.', 'The same architects designed the first subway stations and their tiles.'],
      parts: [c(['box', 28, 22, 9], LIME), c(['cyl', 8, 5, 0, 0, 9], LIME), c(['sph', 7.6, 0, 0, 13], '#7fa58f'), c(['box', 9, 30, 6], LIME)] },
    { id: 'karmory', name: 'Kingsbridge Armory', lon: -73.89819, lat: 40.86833, rot: 154, start: 1912.4, done: 1917.4, date: '1917', h: null, by: 'Pilcher & Tachau', kind: 'Armory', excl: 95, spot: 'armory',
      facts: ['Called the Fordham armory by people who live near it. Its drill hall covers about 180,000 square feet, held up by a steel arch 100 feet high.', 'It has been used for soldiers, dog shows, boat shows, boxing, a shelter for homeless people, and food for the neighborhood after Hurricane Sandy and during COVID.', 'In 2025 the city approved a plan for sports, events, shops and 450 homes on the site.'],
      parts: [c(['box', 176, 92, 13, 0, -10], RED), c(['barrel', 172, 88, 26, 0, -10, 13], '#8c8478'), c(['box', 176, 18, 22, 0, 45], RED), c(['box', 30, 24, 28, 0, 47], RED), ...[[-17, 58], [17, 58]].flatMap(([x, z]) => [c(['cyl', 7, 34, x, z], RED), c(['cyl', 7.6, 3, x, z, 34], LIME), c(['cyl', 7, 11, x, z, 37, 0.3, 16], DARK)]), ...[[-86, 54], [86, 54]].flatMap(([x, z]) => [c(['cyl', 5, 25, x, z], RED), c(['cyl', 5.2, 7, x, z, 25, 0.3, 14], DARK)])] },
    { id: 'freedman', name: 'Andrew Freedman Home', lon: -73.92029, lat: 40.83282, rot: 66, start: 1922.5, done: 1924.5, date: '1924', h: null, by: 'Friedlander & Jacobs', kind: 'Mansion, now an arts center', excl: 55,
      facts: ['A grand home built for people who had been rich and lost everything.', 'Andrew Freedman left the money for it in his will. Today artists live and work here.'],
      parts: [c(['box', 112, 20, 20], LIME), c(['box', 30, 27, 23], LIME), c(['box', 114, 22, 2, 0, 0, 20], '#d9cfba')] },
    { id: 'paradise', name: 'Loew\'s Paradise Theatre', lon: -73.89868, lat: 40.86050, rot: 68, start: 1928.4, done: 1929.68, date: 'September 7, 1929', h: null, by: 'John Eberson', kind: 'Movie palace', excl: 38, spot: 'fordhamrd',
      facts: ['A movie palace with almost 4,000 seats, made to feel like a garden in Italy at night. Stars twinkled on a dark blue ceiling.', 'It closed in 1994, was fixed up, and opened again in 2005. The outside and the inside are both city landmarks.', 'A carved St. George on the front used to kill the dragon every hour, when the clock struck. The dragon and St. George are gone; the horse is still there.'],
      parts: [c(['box', 66, 52, 25], TAN), c(['box', 40, 30, 13, 0, -40], LIME), c(['box', 14, 6, 19, 0, -54], LIME), c(['pyr', 8, 4, 0, -54, 19], COP)] },
    { id: 'alexanders', name: 'Alexander\'s, Fordham Road', lon: -73.89748, lat: 40.86298, rot: 60, start: 1932.4, done: 1933.7, date: '1933', h: null, by: 'George Farkas\'s department store', kind: 'Department store', excl: 48, spot: 'fordhamrd',
      facts: ['George Farkas opened his first store on Third Avenue in the Bronx in 1928 with $7,500, and named it for his father, Alexander. This one, at Fordham Road and the Grand Concourse, opened in 1933 and became the most important store in the chain.', 'All the stores closed on May 15, 1992, when the company went bankrupt. A Caldor moved in for a few years.', 'The building is still here. Today it holds P.C. Richard & Son, Marshalls, a bank and offices.'],
      parts: [c(['box', 116, 53, 22], '#e3d6bd'), c(['box', 117.5, 54.5, 2.4, 0, 0, 5.4], DARK), c(['box', 117.5, 54.5, 1.6, 0, 0, 21], '#c9b998'), c(['box', 24, 24, 5, 40, 0, 22], '#d8caae'), c(['box', 3, 3, 17, -57.5, -26, 7], '#b8402f'), c(['box', 3, 3, 17, 57.5, -26, 7], '#b8402f')] },
    { id: 'dollar', name: 'Dollar Savings Bank', lon: -73.89600, lat: 40.86317, rot: 60, start: 1932.4, done: 1933.9, date: '1933; clock tower 1952', h: null, by: 'Halsey, McCormack & Helmer; tower by Adolf L. Muller', kind: 'Bank', excl: 30, spot: 'fordhamrd',
      facts: ['The clock tower has told Fordham Road the time since 1952. The bank hall underneath is older and has giant paintings of Bronx history.', 'The same firm designed the clock tower of the Williamsburgh Savings Bank in Brooklyn.'],
      parts: [c(['box', 44, 30, 16, -8, 6], LIME), c(['box', 18, 30, 46, 16, -9], RED, 1950.6), c(['box', 15, 22, 12, 16, -9, 46], '#c9a37c', 1951.2), ...[[7.6, 0], [-7.6, 0]].map(([x]) => c(['box', 0.8, 9, 9, 16 + x * 1.03, -9, 47.5], WHITE, 1951.2)), ...[11.2, -11.2].map(z => c(['box', 9, 0.8, 9, 16, -9 + z, 47.5], WHITE, 1951.2))] },
    { id: 'bxcourt', name: 'Bronx County Courthouse', lon: -73.92380, lat: 40.82628, rot: 66, start: 1931.4, done: 1934.4, date: '1934', h: null, by: 'Joseph H. Freedlander and Max Hausle', kind: 'Government', excl: 50, spot: 'concourse',
      facts: ['A nine-story block of limestone on top of its own hill, two blocks from Yankee Stadium.', 'Its carvings show people farming, building and working.'],
      parts: [c(['box', 86, 78, 9], '#a8a197'), c(['box', 74, 66, 44, 0, 0, 9], LIME), c(['box', 60, 54, 6, 0, 0, 53], LIME), ...[-30, -18, -6, 6, 18, 30].flatMap(x => [c(['box', 4, 1.6, 36, x, 33.6, 12], '#f1eadb'), c(['box', 4, 1.6, 36, x, -33.6, 12], '#f1eadb')]), ...[-24, -12, 0, 12, 24].flatMap(z => [c(['box', 1.6, 4, 36, 37.6, z, 12], '#f1eadb'), c(['box', 1.6, 4, 36, -37.6, z, 12], '#f1eadb')])] },
    { id: 'orchardb', name: 'Orchard Beach Pavilion', lon: -73.79440, lat: 40.86620, rot: 69, start: 1934.6, done: 1937.48, date: 'June 25, 1937', h: null, by: 'Aymar Embury II, for Robert Moses', kind: 'Beach', excl: 130, spot: 'greens',
      facts: ['The only public beach in the Bronx, called the Bronx Riviera. It is 1.1 miles long and completely made by people: about 4 million cubic yards of sand came by barge from New Jersey and the Rockaways.', 'The pavilion opened again in May 2026 after a $114 million restoration.'],
      parts: [c(['box', 36, 15, 9, 84, 8], '#ded3bd'), c(['box', 36, 15, 9, -84, 8], '#ded3bd'), c(['box', 130, 26, 2, 0, 16], '#cfc6b4'), ...Array.from({ length: 14 }, (_, i) => c(['cyl', 0.8, 7, -62 + i * 9.5, 22, 2, 0.8, 6], '#7fa9bd')), c(['box', 128, 4, 1.2, 0, 22, 9], '#7fa9bd')] },
    { id: 'aamarket', name: 'Arthur Avenue Retail Market', lon: -73.88820, lat: 40.85419, rot: 147, start: 1940.2, done: 1940.8, date: '1940', h: null, by: 'New York City, under Mayor La Guardia', kind: 'Market', excl: 26, spot: 'arthur',
      facts: ['Mayor La Guardia opened it so that people selling from pushcarts could have a roof over their heads, for a small rent.', 'It still has butchers, cheese, olives and people rolling cigars by hand.'],
      parts: [c(['box', 52, 30, 7], BRICK), c(['barrel', 50, 14, 4, 0, 0, 7], GLASS), c(['box', 12, 2, 9, 0, 15], LIME)] },
    { id: 'sedgwick', name: '1520 Sedgwick Avenue', lon: -73.92449, lat: 40.84703, rot: 67, start: 1965.8, done: 1967.5, date: '1967', h: null, by: '', kind: 'Apartments, where hip-hop was born', excl: 34, spot: 'hiphop',
      facts: ['On August 11, 1973, DJ Kool Herc played a party for his sister Cindy in the recreation room downstairs. New York State recognizes this building as the birthplace of hip-hop.', 'It has 18 floors and 102 apartments.'], parts: [c(['box', 72, 19, 50], '#b98563'), ...[-24, -8, 8, 24].flatMap(x => [c(['box', 5, 1.5, 46, x, 10, 3], '#d9c6ab'), c(['box', 5, 1.5, 46, x, -10, 3], '#d9c6ab')]), c(['box', 16, 10, 5, 0, 0, 50], DARK)] },
    { id: 'tracey', name: 'Tracey Towers', lon: -73.88622, lat: 40.87964, rot: 0, start: 1970.4, done: 1972.5, date: '1972', h: [400, 122], by: 'Paul Rudolph', kind: 'Apartments', excl: 66, spot: 'norwood', record: 'Tallest in the Bronx, 1972–1975',
      facts: ['Two towers of 38 and 41 stories with 871 apartments, made of rounded concrete tubes without a single window on the curved parts. The windows and balconies hide in the gaps between them.', 'They were built next to the Jerome Yard, where the 4 train sleeps. The builder bought the air above the tracks. Trains are parked underneath the parking lot.', 'They were planned as luxury apartments but opened as homes for families who could not pay luxury prices.'],
      parts: [...pipes(-1, 38, 120, 17, 15), ...pipes(3, -38, 109, 15, 14)] },
    { id: 'riverpark', name: 'River Park Towers', lon: -73.92250, lat: 40.85236, rot: 70, start: 1973.0, done: 1975.0, date: '1975', h: [404, 123], by: 'Davis, Brody & Associates', kind: 'Apartments', excl: 46, record: 'Tallest in the Bronx since 1975',
      facts: ['Brick towers next to the Harlem River. At 404 feet they are four feet taller than Tracey Towers.'],
      parts: [c(['box', 26, 20, 123, -8, 8], '#a8694f'), c(['box', 20, 26, 117, 8, 14], '#a8694f'), c(['box', 24, 18, 121, -16, -26], '#a8694f'), c(['box', 18, 24, 114, 0, -30], '#a8694f')] },
  );
  const y1 = window.LANDMARKS.find(l => l.id === 'yankee1'); if (y1) y1.spot = 'ystadium'; const y2 = window.LANDMARKS.find(l => l.id === 'yankee2'); if (y2) y2.spot = 'ystadium';
})();

// ---------------- Bronx events on the timeline ----------------
EVENTS.push(
  [1654, '', 'bronx', 'Pell buys the northeast', 'Thomas Pell makes a treaty with the Lenape for a huge piece of land. Pelham Bay and City Island are named or sold out of it later.', -73.81, 40.872],
  [1761, '', 'bronx', 'City Island gets its name', 'Benjamin Palmer buys a small island in Long Island Sound, calls it City Island, and plans a port to beat New York. The Revolution ends that dream.', -73.7885, 40.847],
  [1776, '1776-10-18', 'bronx', 'Battle of Pell\'s Point', 'About 750 Americans hide behind stone walls and slow down 4,000 British soldiers. It gives Washington\'s army time to get away.', -73.812, 40.873],
  [1841, '1841-06-24', 'bronx', 'Fordham University opens', 'Bishop John Hughes opens St. John\'s College on a farm called Rose Hill. It becomes Fordham University in 1907.', -73.8865, 40.8612],
  [1846, '', 'bronx', 'Poe moves to Fordham', 'Edgar Allan Poe rents a farmhouse for his sick wife. The bells of the college nearby may have given him the poem "The Bells".', -73.8943, 40.8655],
  [1867, '', 'bronx', 'The first Belmont Stakes', 'The horse race is run at Jerome Park, a new racetrack. It is under the water of the Jerome Park Reservoir now.', -73.896, 40.878],
  [1888, '', 'park', 'The Bronx gets its great parks', 'Van Cortlandt, Bronx, Pelham Bay, Crotona, Claremont and St. Mary\'s parks are all created together, while the land is still farms. Today about a quarter of the Bronx is green.', -73.874, 40.862],
  [1891, '1891-04-28', 'park', 'The New York Botanical Garden', 'The state sets aside 250 acres of Bronx Park for it. Fifty of them are old forest that was never cut down.', -73.8790, 40.8655],
  [1895, '1895-07-06', 'park', 'America\'s first public golf course', 'It opens in Van Cortlandt Park. Anyone can play.', -73.8955, 40.8960],
  [1899, '1899-11-08', 'park', 'The Bronx Zoo opens', 'It starts with 843 animals. In 1907 the zoo sends bison by train to Oklahoma, to bring them back to the prairie.', -73.8775, 40.8505],
  [1909, '', 'bronx', 'The Grand Concourse opens', 'Engineer Louis Risse dreamed it up in 1890: a tree-lined boulevard 180 feet wide, running from the city to the big parks.', -73.905, 40.845],
  [1910, '', 'transit', 'City Island\'s monorail', 'The "Flying Lady" balances on one rail. On its first trip about 100 people squeeze into a car made for 40, and it tips over on a curve. It runs again until 1914.', -73.806, 40.863],
  [1917, '1917-06-02', 'transit', 'The Jerome Avenue Line opens', 'Now the 4 train. It reaches Woodlawn in April 1918, and new apartment houses follow it all the way up.', -73.9165, 40.8405],
  [1918, '', 'bronx', 'Madonia\'s bakery opens', 'The Madonia family starts baking bread in Belmont. More than a hundred years later they are still at it, on Arthur Avenue.', -73.8882, 40.8546],
  [1923, '1923-04-18', 'bronx', 'Yankee Stadium opens', 'Babe Ruth hits a home run in the first game, and the Yankees beat Boston 4 to 1.', -73.9278, 40.8275],
  [1933, '1933-07-01', 'transit', 'The D train comes to the Concourse', 'The city\'s new subway opens under the Grand Concourse from Harlem to 205th Street, Norwood.', -73.8975, 40.8615],
  [1940, '1940-02-01', 'bronx', 'Parkchester', 'An insurance company builds 171 brick buildings with about 12,000 apartments. Only white families could rent here until 1968.', -73.8600, 40.8385],
  [1960, '1960-06-19', 'bronx', 'Freedomland', 'A theme park shaped like a map of the United States opens on a marsh. It lasts five summers. Co-op City stands here now.', -73.8290, 40.8740],
  [1967, '', 'bronx', 'Hunts Point Market opens', 'Fruit and vegetables for the whole city move from old streets downtown to a giant new market.', -73.8735, 40.8095],
  [1968, '', 'bronx', 'Co-op City', 'The first of about 15,000 families move in. It is so big that it has its own schools and shopping centers.', -73.8290, 40.8735],
  [1973, '1973-08-11', 'bronx', 'Hip-hop is born', 'At a back-to-school party at 1520 Sedgwick Avenue, DJ Kool Herc plays the part of the record that makes people dance, over and over.', -73.9245, 40.8470],
  [1977, '1977-10-05', 'bronx', 'President Carter on Charlotte Street', 'He walks through blocks of rubble and burned-out buildings. The whole country sees it on television.', -73.8925, 40.8365],
  [1978, '', 'bronx', 'Banana Kelly', 'On a curved block of Kelly Street, neighbors save three buildings that were about to be torn down, and rebuild them with their own hands. Their motto: "Don\'t move, improve."', -73.8985, 40.8175],
  [1984, '', 'bronx', 'Charlotte Gardens', 'Ninety small houses with front yards go up where the tenements burned.', -73.8925, 40.8365],
  [2009, '2009-04-16', 'bronx', 'A new Yankee Stadium', 'It opens across 161st Street from the old one, which is torn down for a park.', -73.9264, 40.8297],
  [2025, '', 'park', 'World of Darkness comes back', 'The Bronx Zoo\'s house for animals that live at night opens again after 16 years.', -73.8790, 40.8490],
);

// ---------------- Bronx stories ----------------
if (SPOTS.marble) { SPOTS.marble.boro = ['manhattan', 'bronx']; SPOTS.marble.body = ['Marble Hill is the only part of Manhattan on the mainland. It started as the northern tip of the island. The name came in 1891, from the marble under it, which was cut for buildings downtown.',
  'In 1895 a ship canal was cut straight through on its south side, and Marble Hill became an island. Around 1914 the old creek on its north side was filled in, and it was stuck to the Bronx. Watch the water move as you change the year.',
  'On March 11, 1939, Bronx Borough President James Lyons climbed a rock at 225th Street and planted the Bronx flag. The neighbors booed him. In 1984 the state settled it by law: Marble Hill is in Manhattan.', 'It still has a Bronx zip code, and Bronx trains, buses and police.'];
  SPOTS.marble.timeline = [[1891, 'Named Marble Hill'], [1895, 'The ship canal opens (June 17)'], [1914, 'The old creek is filled in'], [1939, 'The Bronx plants its flag'], [1952, 'Marble Hill Houses finished'], [1984, 'The law says: Manhattan']]; }
Object.assign(SPOTS, {
  norwood: { boro: ['bronx'], title: 'Norwood', lon: -73.8800, lat: 40.8768, body: [
    'Norwood sits between Mosholu Parkway and Woodlawn Cemetery. The D train ends here, at 205th Street, and the 4 stops at Mosholu Parkway. The name may come from a man called Carlisle Norwood, or may just be short for "North Woods."',
    'A round lake used to be here: the Williamsbridge Reservoir, which held drinking water from 1890 to 1934. It is a park now, called the Oval, and you can still see the shape.',
    'From the 1970s to the 1990s so many people came from Northern Ireland that it was nicknamed Little Belfast. Families from Bangladesh, Albania and many other places followed. The biggest employer is Montefiore hospital.',
    'Tracey Towers, by the architect Paul Rudolph, rise 38 and 41 stories beside the Jerome Yard, where 4 trains are parked at night.'],
    views: [{ ll: [-73.8864, 40.8796], dist: 1.35, elev: 24, azim: 160, up: 0.05, label: 'See Tracey Towers', year: [1972.6, 2027, 2010.5] }, { ll: [-73.8790, 40.8775], dist: 2.4, elev: 40, azim: 195, label: 'See Norwood' }],
    timeline: [[1758, 'Valentine-Varian House'], [1890, 'Williamsbridge Reservoir'], [1918, '4 train to Woodlawn'], [1933, 'D train to 205th Street'], [1972, 'Tracey Towers']] },
  longwood: { boro: ['bronx'], title: 'Longwood: Fox, Kelly and Beck Streets', lon: -73.8985, lat: 40.8172, body: [
    'Longwood was countryside until people heard that the subway was coming. Between 1897 and 1900 George Johnson built rows of handsome brick houses here, most of them designed by one architect, Warren Dickerson. They are a city landmark.',
    'It became one of the great music neighborhoods. Casa Amadeo, at 786 Prospect Avenue, has sold Latin music since 1941. It is the oldest Latin music store in the city. Mike Amadeo, who bought it in 1969, wrote songs that Celia Cruz and Héctor Lavoe recorded.',
    'Colin Powell, who became Secretary of State, grew up on Kelly Street and Fox Street.',
    'In the 1970s these blocks were hit very hard by fire. Hunts Point and Longwood lost 65 percent of their people in ten years. In 1978 neighbors on a curved block, "Banana" Kelly Street, took over three buildings that were about to be torn down and fixed them themselves. Their motto was "Don\'t move, improve."'],
    views: [{ ll: [-73.8985, 40.8172], dist: 2.0, elev: 36, azim: 195, label: 'See these blocks' }],
    timeline: [[1897, 'Johnson\'s houses begin'], [1904, 'The subway arrives'], [1941, 'Casa Hernández, now Casa Amadeo'], [1970, 'The fires'], [1978, 'Banana Kelly'], [1980, 'A city landmark district']] },
  fordhamrd: { boro: ['bronx'], title: 'Fordham Road and the Concourse', lon: -73.8972, lat: 40.8622, body: [
    'This corner is downtown for the Bronx. Alexander\'s opened here in 1933, the same year the D train came through underneath. People rode in from all over for its bargains.',
    'One block down is Loew\'s Paradise, a movie palace with almost 4,000 seats and a ceiling full of stars. Across the street is the clock tower of the Dollar Savings Bank.',
    'Alexander\'s went bankrupt in 1992. The building is still there: P.C. Richard is inside it now, with Marshalls and offices upstairs. Fordham Road is still the biggest shopping street in the Bronx.'],
    views: [{ ll: [-73.8968, 40.8624], dist: 1.1, elev: 30, azim: 200, label: 'See the corner', year: [1933.8, 2027, 1952.5] }],
    timeline: [[1929, 'Loew\'s Paradise opens'], [1933, 'Alexander\'s and the D train'], [1952, 'Clock tower finished'], [1992, 'Alexander\'s closes'], [2005, 'The Paradise opens again']] },
  arthur: { boro: ['bronx'], title: 'Arthur Avenue, the Bronx\'s Little Italy', lon: -73.8884, lat: 40.8548, body: [
    'Italian families settled in Belmont around 1900. Many came to build the Bronx Zoo and the Jerome Park Reservoir, and stayed.',
    'Madonia\'s bakery started in 1918 and is still run by the same family, now four generations in. Around it are butchers, pasta shops, a fish market and cafés, most of them family businesses too.',
    'In 1940 Mayor La Guardia opened the indoor market so that people selling from pushcarts could come in out of the weather.',
    'It has always been a mix. Today Albanian, Mexican and Puerto Rican families live and work here alongside the Italian shops, a short walk from Fordham University. The singer Dion grew up here; his group, the Belmonts, was named for Belmont Avenue.'],
    views: [{ ll: [-73.8884, 40.8546], dist: 1.0, elev: 32, azim: 195, label: 'See Arthur Avenue' }],
    timeline: [[1900, 'Italian families arrive'], [1918, 'Madonia\'s bakery'], [1940, 'The indoor market']] },
  fordhamu: { boro: ['bronx'], title: 'Fordham University', lon: -73.8855, lat: 40.8608, body: [
    'It opened on June 24, 1841 as St. John\'s College, on a farm called Rose Hill, when this was still Westchester County. Bishop John Hughes started it, and Jesuit priests soon took over.',
    'Edgar Allan Poe lived nearby and was friends with the priests. Some people think the church bells here gave him his poem "The Bells."',
    'In 1936 its football team had a line so tough it was called the Seven Blocks of Granite. One of them was Vince Lombardi. On September 30, 1939, Fordham played in the first college football game ever shown on television.'],
    views: [{ ll: [-73.8862, 40.8612], dist: 1.3, elev: 32, azim: 200, label: 'See the campus' }],
    timeline: [[1841, 'Opens as St. John\'s College'], [1845, 'University Church'], [1907, 'Renamed Fordham University'], [1939, 'First college football on television']] },
  armory: { boro: ['bronx'], title: 'The Kingsbridge Armory', lon: -73.8982, lat: 40.8690, body: [
    'It looks like a castle, and it was meant to. It was finished in 1917 for the Eighth Regiment. The drill hall inside is one of the biggest rooms anywhere: about 180,000 square feet, more than three football fields.',
    'Since then it has held boat shows, dog shows and boxing. In the 1980s it was a shelter. It handed out food after Hurricane Sandy and during COVID.',
    'For thirty years people argued about what to do with it. In 2025 the city approved a plan with sports, events, shops, space for neighborhood groups and 450 homes.'],
    views: [{ ll: [-73.8982, 40.8683], dist: 1.1, elev: 26, azim: 215, label: 'See the armory' }],
    timeline: [[1917, 'Finished'], [1974, 'City landmark'], [1996, 'The Army hands it to the city'], [2025, 'New plan approved']] },
  concourse: { boro: ['bronx'], title: 'The Grand Concourse', lon: -73.9165, lat: 40.8335, body: [
    'Louis Risse, an engineer from France, thought of it in 1890: a grand boulevard to carry people in carriages from Manhattan to the new parks of the Bronx. It opened in 1909, about 180 feet wide, with rows of trees.',
    'When the D train came in 1933, builders filled it with apartment houses. By the middle of the 1930s there were almost 300 of them, many in Art Deco style, with rounded corners, bright brick and sunken living rooms. The one at 1150 has a mosaic of tropical fish by the door.',
    'To live on the Concourse meant you had made it. In the 1960s and 1970s many families left and the city let it run down. Today the blocks from 153rd to 167th Street are a landmark.'],
    views: [{ ll: [-73.9200, 40.8310], dist: 2.2, elev: 34, azim: 205, label: 'See the Concourse' }],
    timeline: [[1890, 'Risse has the idea'], [1909, 'It opens'], [1933, 'The D train'], [1934, 'County Courthouse'], [2011, 'Landmark district']] },
  hiphop: { boro: ['bronx'], title: 'Where hip-hop was born', lon: -73.9245, lat: 40.8470, body: [
    'August 11, 1973. Cindy Campbell wanted money for new school clothes, so she rented the recreation room of her building, 1520 Sedgwick Avenue, for $25. Girls paid 25 cents and boys paid 50. Her brother Clive, called Kool Herc, was the DJ.',
    'He had noticed that people waited for one part of a record, the break, when the singing stops and the drums take over. He made the break longer, going back to it again and again, while his friend Coke La Rock shouted rhymes over it. The party went on until 4 in the morning.',
    'Out of that came rapping, breakdancing and DJing, in parks and schoolyards all over the Bronx, during the same years the buildings were burning.',
    'It is next to the Major Deegan and the Cross Bronx Expressway, two of Robert Moses\'s roads.'],
    views: [{ ll: [-73.9245, 40.8470], dist: 1.2, elev: 26, azim: 230, label: 'See the building', year: [1967.6, 2027, 1973.6] }],
    timeline: [[1967, 'The building is finished'], [1973, 'The party (August 11)'], [2007, 'New York State calls it the birthplace of hip-hop']] },
  fires: { boro: ['bronx'], title: 'The fires', lon: -73.8940, lat: 40.8330, body: [
    'Between 1970 and 1981 the Bronx lost about 100,000 homes, one in every five. Seven census tracts lost more than 97 percent of their buildings. Hunts Point and Longwood went from 99,493 people to 34,399 in ten years, and Morrisania from 150,636 to 53,635.',
    'Who set them? Mostly it was about money. Banks would not lend here because of who lived here, so owners stopped fixing their buildings. In 1968 a new government insurance plan, called FAIR, let owners insure a building for far more than it was worth. Some of them paid people to burn it. One landlord bought a building for $5,000 and insured it for $250,000. The payouts came from insurance companies and that plan, not from the city.',
    'The city made it worse. Broke, it closed 12 fire companies in the South Bronx between 1974 and 1976, and cut its fire investigators to 35 for all of New York.',
    'People who lived here were blamed for it, though they were the ones who lost their homes. They fought back. Tenants, churches and block groups pushed until the arsonists were charged and the insurance rules changed. Then the burning stopped.',
    'The film "Decade of Fire" (2019), by Vivian Vázquez Irizarry and Gretchen Hildebran, tells the story from the neighborhood\'s side.'],
    views: [{ ll: [-73.8960, 40.8280], dist: 5, elev: 42, azim: 200, label: 'See the South Bronx' }],
    timeline: [[1968, 'FAIR insurance plan'], [1974, 'Fire companies start closing'], [1975, 'City nearly bankrupt; eight landlords charged'], [1977, 'President Carter visits (October 5)'], [1978, 'Banana Kelly; city arson strike force'], [1982, 'Anti-arson law'], [1984, 'Charlotte Gardens'], [1986, 'City\'s ten-year housing plan']] },
  mosesbx: { boro: ['bronx'], title: 'What Robert Moses\'s roads did to the Bronx', lon: -73.8850, lat: 40.8432, body: [
    'No borough was cut up more. From the 1930s to the 1970s Robert Moses built or pushed the Major Deegan, the Cross Bronx, the Bruckner, the Throgs Neck, the Sheridan and the parkways. He was never elected to anything.',
    'The Cross Bronx was the first highway in the country driven through a crowded city. One mile of it cost $40 million, the most expensive mile of road built up to then. Estimates of how many people had to move go as high as 60,000. In East Tremont, neighbors found a route nearby that would have saved most of their homes. Moses said no.',
    'Families who could leave did. Buildings beside the roads lost their value, and landlords stopped fixing them. These were some of the same blocks that later burned.',
    'The trucks are still here. The Bronx has the highest asthma rate of the five boroughs, about three times the national average. People are asking for a park to be built on top of the Cross Bronx.',
    'Moses also built Orchard Beach and Crotona Pool, and the Bronx still uses them every summer.'],
    views: [{ ll: [-73.888, 40.842], dist: 5, elev: 42, azim: 200, label: 'See the Cross Bronx', year: [1955.9, 2027, 1964.5] }],
    timeline: [[1937, 'Orchard Beach'], [1939, 'Bronx-Whitestone Bridge'], [1948, 'Cross Bronx begins'], [1955, 'East Tremont section opens'], [1961, 'Throgs Neck Bridge'], [1963, 'Cross Bronx finished'], [1973, 'Bruckner finished']] },
  ystadium: { boro: ['bronx'], title: 'Yankee Stadium', lon: -73.9272, lat: 40.8283, body: [
    'The Yankees used to share a ballpark with the Giants in Manhattan. When Babe Ruth began drawing bigger crowds than the Giants, they were told to leave. They built their own across the river in under a year.',
    'It opened April 18, 1923. Ruth hit a home run, and the Yankees won. It was the first ballpark in the country with three decks. From the platform of the 4 train you could see onto the field.',
    'It was more than baseball. Joe Louis knocked out Max Schmeling here in 1938. In 1958, 123,707 people came for a meeting of Jehovah\'s Witnesses, the biggest crowd ever.',
    'The last game was September 21, 2008. The new stadium stands across the street, and the old field is a park where kids play ball.'],
    views: [{ ll: [-73.9272, 40.8285], dist: 1.5, elev: 32, azim: 215, label: 'See the stadium', year: [1923.4, 2027, 1927.6] }],
    timeline: [[1923, 'Opens (April 18)'], [1938, 'Louis beats Schmeling'], [1976, 'Rebuilt'], [2008, 'Last game (September 21)'], [2009, 'The new stadium']] },
  greens: { boro: ['bronx'], title: 'The greenest borough you never hear about', lon: -73.8060, lat: 40.8650, body: [
    'About a quarter of the Bronx is parks and open space, about 7,000 acres. In 1888, while this was still farmland, the city created Van Cortlandt, Bronx, Pelham Bay, Crotona, Claremont and St. Mary\'s parks, all at once.',
    'Pelham Bay Park, 2,772 acres, is the biggest park in the city, more than three times the size of Central Park. It has a forest, salt marsh, a mansion from 1842, and Orchard Beach.',
    'Van Cortlandt Park is the third biggest. It has the oldest house in the Bronx and the first public golf course in America.',
    'The Bronx River is the only freshwater river in the city. In 2007 a beaver moved back in, the first one seen here in about 200 years.'],
    views: [{ ll: [-73.8020, 40.8660], dist: 5, elev: 42, azim: 215, label: 'See Pelham Bay Park' }, { ll: [-73.8880, 40.8960], dist: 4, elev: 42, azim: 200, label: 'See Van Cortlandt Park' }],
    timeline: [[1888, 'Six great parks at once'], [1895, 'First public golf course'], [1937, 'Orchard Beach'], [2007, 'A beaver comes back']] },
  zoo: { boro: ['bronx'], title: 'The Bronx Zoo', lon: -73.8765, lat: 40.8512, body: [
    'It opened November 8, 1899 with 843 animals. Today there are more than 4,000, on 265 acres, and over 2 million people visit each year.',
    'When it opened, American bison had almost disappeared. The zoo kept a herd, and in 1907 it sent some by train to Oklahoma to start a new one. The bison you see on the prairie today are partly thanks to the Bronx.',
    'There is something terrible in its past too. In September 1906 the zoo put a young man from the Congo, Ota Benga, on show in the Monkey House. Black ministers protested and it was stopped within weeks. The zoo apologized in 2020.',
    'It has the first animal hospital at any zoo (1916), and since 1977 a monorail that takes you over the animals of Asia.'],
    views: [{ ll: [-73.8765, 40.8515], dist: 1.8, elev: 34, azim: 200, label: 'See the zoo' }],
    timeline: [[1899, 'Opens (November 8)'], [1906, 'Ota Benga'], [1907, 'Bison go home to the prairie'], [1916, 'First zoo animal hospital'], [1977, 'The monorail'], [2025, 'World of Darkness opens again']] },
  nybg: { boro: ['bronx'], title: 'The New York Botanical Garden', lon: -73.8790, lat: 40.8650, body: [
    'The state created it on April 28, 1891. It has 250 acres in Bronx Park.',
    'Fifty of those acres are forest that has never been cut down. It is the biggest piece left of the woods that once covered New York City, with the Bronx River running through it.',
    'The great glasshouse, finished in 1902, keeps a rain forest and a desert alive all winter. Every December since 1992 model trains run past New York buildings made out of bark, leaves, acorns and seeds.',
    'By the river is a stone mill from 1840 where the Lorillard family ground tobacco.'],
    views: [{ ll: [-73.8800, 40.8655], dist: 1.4, elev: 30, azim: 210, label: 'See the glasshouse' }],
    timeline: [[1840, 'Lorillard snuff mill'], [1891, 'The garden is created'], [1902, 'The glasshouse opens'], [1992, 'First Holiday Train Show']] },
  cityisland: { boro: ['bronx'], title: 'City Island', lon: -73.7875, lat: 40.8462, body: [
    'It is a fishing village in New York City: an island a mile and a half long with one main street, boatyards and seafood restaurants. About 4,400 people live here. If you were born on the island you are a "clam digger." If you moved here you are a "mussel sucker."',
    'It was a place for oystermen, and for pilots who guided ships through the dangerous water at Hell Gate. Then it built yachts. Boats made here raced for and won the America\'s Cup.',
    'In 1910 the "Flying Lady," the first monorail in the city, ran from the train station toward the island. On its first trip about 100 people got into a car made for 40, and it fell over on a curve. Its inventor, who was driving, broke a rib. Horses pulled the rest of the way across the bridge until 1914.',
    'The people of the island voted to join New York City in 1895, by a very small margin.'],
    views: [{ ll: [-73.7875, 40.8462], dist: 2.4, elev: 32, azim: 215, label: 'See City Island' }],
    timeline: [[1761, 'Named City Island'], [1873, 'First bridge'], [1887, 'Horsecars'], [1901, 'Steel bridge'], [1910, 'The monorail'], [2017, 'Today\'s bridge']] },
  coop: { boro: ['bronx'], title: 'Co-op City and Freedomland', lon: -73.8290, lat: 40.8738, body: [
    'First there was a marsh. Then in 1960 came Freedomland, a theme park in the shape of the United States: you could see old New York, watch Chicago burn and get put out, and ride through San Francisco in an earthquake. It was built by a man who had helped run Disneyland. It closed in 1964, deep in debt.',
    'Then came Co-op City, one of the largest housing cooperatives anywhere: 35 towers, 15,372 homes, and enough room for a small city. The first families moved in during December 1968.',
    'In 1975 the people who lived there were told to pay 25 percent more. They refused, and held out for 13 months, until they won the right to run it themselves.',
    'It never got the subway it was promised. A Metro-North station is on the way.'],
    views: [{ ll: [-73.8290, 40.8735], dist: 2.8, elev: 34, azim: 200, label: 'See Co-op City', year: [1973.5, 2027, 1990.5] }],
    timeline: [[1960, 'Freedomland opens'], [1964, 'It closes'], [1968, 'First families move in'], [1973, 'Finished'], [1975, 'The 13-month rent strike']] },
  huntspt: { boro: ['bronx'], title: 'Hunts Point: the city\'s kitchen', lon: -73.8740, lat: 40.8098, body: [
    'Named for Thomas Hunt, whose family farmed here in the 1600s. It was a place of big country houses until the subway came in 1904.',
    'In 1967 the city moved its fruit and vegetable market here from downtown Manhattan. Meat came in 1974, and fish later. The whole food center covers 329 acres. If you ate today in New York, some of it probably came through here in the middle of the night.',
    'In a small park nearby are the graves of enslaved Africans who worked for the Hunt family and their neighbors. Schoolchildren helped find them.'],
    views: [{ ll: [-73.8760, 40.8110], dist: 3, elev: 38, azim: 190, label: 'See Hunts Point' }],
    timeline: [[1663, 'English settlers arrive'], [1904, 'The subway'], [1967, 'Produce market'], [1974, 'Meat market']] },
  parkchester: { boro: ['bronx'], title: 'Parkchester', lon: -73.8605, lat: 40.8388, body: [
    'The Metropolitan Life Insurance Company built it all at once, from 1939 to 1942: 171 brick buildings and about 12,000 apartments, with its own shops, movie theater and gardens. Macy\'s opened its first branch store here in 1941.',
    'Look up when you walk through: about 500 little clay figures, of bears, mermaids, gazelles and bullfighters, stand on the corners and over the doors.',
    'For its first 28 years only white families could rent here. That ended in 1968, after a new federal law and pressure from the city.'],
    views: [{ ll: [-73.8605, 40.8388], dist: 2.0, elev: 38, azim: 200, label: 'See Parkchester' }],
    timeline: [[1940, 'First families'], [1941, 'Macy\'s first branch store'], [1968, 'Opens to everyone']] },
});

// ---------------- Bronx moments ----------------
MOMENTS.push(
  { t: 1923.2965, id: 'ystadium', quiet: true, boro: ['bronx'], vig: 'ballgame', title: 'Yankee Stadium opens', text: 'April 18, 1923: the Yankees have a home of their own, built in less than a year across the river from the Giants, who had asked them to leave. The crowd is announced as 74,217. In the third inning Babe Ruth hits a home run, and the Yankees beat Boston 4 to 1. The 4 train runs right past, high enough to see the field.', ll: [-73.9284, 40.8270], dist: 0.68, elev: 28, azim: 196, orbit: 0.012, hold: 19 },
  { t: 1963.93, id: 'mosesbx', quiet: true, boro: ['bronx'], vig: 'roads', title: 'The roads that cut up the Bronx', text: 'By the end of 1963 the Cross Bronx is finished. Watch every highway arrive, year by year. The orange ones are Robert Moses\'s. He drove them straight through neighborhoods where people were living. Thousands of families had to move. The ones who could leave often did, and the blocks beside the roads began to fall apart.', ll: [-73.878, 40.846], dist: 17, elev: 56, azim: 197, hold: 22 },
  { t: 1973.612, id: 'hiphop', quiet: true, boro: ['bronx'], vig: 'party', title: 'Hip-hop is born', text: 'August 11, 1973: Cindy Campbell throws a back-to-school party in the recreation room of 1520 Sedgwick Avenue. Girls pay a quarter, boys pay 50 cents. Her brother, DJ Kool Herc, plays the break, the part where the drums take over, again and again so that nobody has to stop dancing. It goes on until four in the morning.', ll: [-73.9245, 40.8470], dist: 0.95, elev: 24, azim: 232, light: 'night', hold: 20 },
  { t: 1977.76, id: 'fires', quiet: true, boro: ['bronx'], vig: 'fires', title: 'The Bronx is burning', text: 'From 1970 to 1981 the Bronx loses about 100,000 homes. Many landlords let their buildings rot, insured them for more than they were worth, and paid to have them burned, while the city closed fire companies. Each brick box is a lot that was built on again after 1978, in the districts that lost the most people. It is our estimate of where homes were lost, not a record of every fire.', ll: [-73.8975, 40.8245], dist: 4.1, elev: 36, azim: 200, light: 'dusk', hold: 26 },
  { t: 1986.5, id: 'rebuild', quiet: true, boro: ['bronx'], vig: 'rebuild', title: '"Don\'t move, improve"', text: 'The people who stayed start to rebuild. On Kelly Street neighbors save three buildings with their own hands. Ninety small houses with yards go up on Charlotte Street, where a president had stood in the rubble. In 1986 the city begins a ten-year housing plan. Every green box is a real building, going up in the year it was finished.', ll: [-73.8975, 40.8300], dist: 6.4, elev: 42, azim: 200, light: 'day', hold: 22 },
);

// ---------------- the Bronx tour ----------------
BOROUGHS.bronx.tour = [
  [1639.6, BOROUGHS.bronx.view, 'Bronck\'s farm', 'Jonas Bronck settles north of the Harlem River in 1639. The river by his farm, and later the whole borough, takes his name.', 'bronx', 'nameX'],
  [1758.7, { ll: [-73.885, 40.883], dist: 5, elev: 44, azim: 200 }, 'Farmhouses', 'For 200 years this is farmland. Van Cortlandt House (1748) and the Valentine-Varian House (1758) are still standing.', null],
  [1846.6, { ll: [-73.889, 40.862], dist: 3, elev: 40, azim: 200 }, 'Fordham', 'A college opens on Rose Hill in 1841, and Edgar Allan Poe moves in down the road.', 'fordhamu'],
  [1888.6, { ll: [-73.86, 40.868], dist: 15, elev: 52, azim: 200 }, 'The great parks', 'In 1888, before the city arrives, six big parks are set aside.', 'greens'],
  [1902.7, { ll: [-73.8785, 40.858], dist: 3.2, elev: 40, azim: 200 }, 'The zoo and the garden', 'Bronx Park gets a zoo in 1899 and a glasshouse in 1902.', 'zoo'],
  [1910.6, { ll: [-73.795, 40.853], dist: 4.2, elev: 38, azim: 215 }, 'City Island', 'Boatyards, oysters and, for four years, a monorail.', 'cityisland'],
  [1914.6, { ll: [-73.9105, 40.8765], dist: 2.6, elev: 42, azim: 195 }, 'Marble Hill changes sides', 'The creek is filled in, and a piece of Manhattan is now attached to the Bronx.', 'marble'],
  [1923.4, { ll: [-73.9272, 40.8285], dist: 1.6, elev: 32, azim: 215 }, 'Yankee Stadium', 'The Yankees cross the river.', 'ystadium', 'ystadium'],
  [1933.8, { ll: [-73.8968, 40.8620], dist: 1.4, elev: 32, azim: 200 }, 'Fordham Road and the Concourse', 'The D train and Alexander\'s arrive in the same year.', 'fordhamrd'],
  [1941, { ll: [-73.8884, 40.8546], dist: 1.2, elev: 34, azim: 195 }, 'Arthur Avenue', 'Bread, cheese, pasta and a brand-new indoor market.', 'arthur'],
  [1963.95, { ll: [-73.885, 40.843], dist: 6, elev: 44, azim: 200 }, 'The highways', 'Robert Moses\'s roads cut the borough into pieces.', 'mosesbx', 'mosesbx'],
  [1972.7, { ll: [-73.8864, 40.8796], dist: 1.4, elev: 26, azim: 160 }, 'Norwood and Tracey Towers', 'The tallest buildings in the Bronx go up beside the yard where the 4 train sleeps.', 'norwood'],
  [1973.62, { ll: [-73.9245, 40.8470], dist: 1.3, elev: 28, azim: 230 }, 'Hip-hop', 'One party in one recreation room.', 'hiphop', 'hiphop'],
  [1978, { ll: [-73.8960, 40.8280], dist: 5, elev: 42, azim: 200 }, 'The fires', 'One in five homes in the Bronx is lost.', 'fires', 'fires'],
  [1995, { ll: [-73.8985, 40.8172], dist: 2.2, elev: 38, azim: 195 }, 'Longwood rebuilds', 'Neighbors on Kelly Street said, "Don\'t move, improve."', 'longwood', 'rebuild'],
  [2026, BOROUGHS.bronx.view, 'The Bronx today', '1,472,654 people in the 2020 census, a few more than in 1970. It took fifty years to win them all back.', null],
];

// ---------------- miniatures: Fordham, City Island, the zoo, the garden, and Canal Street ----------------
DIORAMAS.push(
  // origin at Fordham Road and the Concourse, X north up the Concourse, +Y west
  { id: 'fordham', model: 'dio_fordham', xy: [6.9647, 17.463], rot: 60, k: 1.35, base: 0.0257, stand: false, years: [1929.7, 2100], spot: 'fordhamrd', labelDist: 2.0, clear: 1.03, front: 0.2, wide: [0.03, 0.03],
    phases: [['alexanders', 1933.45, 9999], ['a1_', 1933.45, 1992.37], ['a2_', 1993.4, 1999.4], ['a3_', 2002, 9999]],
    lanes: [[11.6, 34, '', 0.2, -124, -28], [12.6, 44, '', 0.2, 0, 120], [-3.4, 16, 'still', -14.2, -90, 90, 1933.5], [-6.8, 22, '', -14.2, -92, 92, 1933.5], [5.4, 14, 'still', -14.2, -90, 90, 1933.5]],
    tags: [['Fordham Road and the Grand Concourse', -14, 0, 38], ['Alexander\'s, 1933', 60, 14, 28, 1933.45, 1992.4], ['The old Alexander\'s building', 60, 14, 28, 1992.4, 2100], ['Loew\'s Paradise, 1929', -95, 14, 31], ['The D train, from July 1, 1933', 40, -15, -9.6, 1933.5, 2100], ['The Concourse dives under Fordham Road', -14, -15, -1.6], ['Trolleys until 1948', -14, 40, 7, 1929, 1948.5]] },
  // origin in Eastchester Bay beside the bridge, X toward the island, +Y north-east
  { id: 'cityisland', model: 'dio_cityisland', xy: [15.794, 16.782], rot: -38, k: 1.45, base: 0.0138, stand: false, years: [1901.5, 2100], spot: 'cityisland', labelDist: 2.2, clear: 1.03, front: 0.2, wide: [0.03, 0.03],
    phases: [['m1_', 1910.4, 1914.3], ['c1_', 0, 1934], ['c2_', 1934, 9999]],
    lanes: [[3, 16, '', 0.2, 24, 128], [15.4, 18, '', 0.2, 24, 128], [-27, 8, 'still', 0.1, 34, 84], [25.6, 9, 'still', 1.0, -83, -69, 1910.5, 1914.26], [-29, 14, 'still', 0.1, 92, 126, 1934]],
    tags: [['City Island', 78, 10, 24], ['The Flying Lady, a monorail', -100, 22, 11, 1910.5, 1914.3], ['City Island Bridge, 1901', -20, 9, 13, 1901, 2017.8], ['The 1901 bridge, replaced in 2017', -20, 9, 13, 2017.8, 2100], ['A racing yacht on the slip', 45, -20, 11], ['Oyster shack', 104, -18, 9, 0, 1934], ['Lobsters!', 108, -20, 14, 1934, 2100], ['The horsecar crosses to the island', -40, 9, 7, 1887, 1914.6]] },
  // origin at Astor Court, X east, +Y north
  { id: 'zoo', model: 'dio_zoo', xy: [8.631, 16.460], rot: -28, k: 1.45, base: 0.0102, stand: false, years: [1907, 2100], spot: 'zoo', labelDist: 2.2, clear: 1.03, front: 0.18, wide: [0.03, 0.03],
    phases: [['z2_', 1941.33, 9999], ['z3_', 1977.6, 9999], ['e1_', 1908.5, 9999], ['y1_', 1908.5, 9999], ['o1_', 1910.8, 9999]],
    lanes: [[-17, 34, '', 0.12, -96, 96], [22, 16, '', 0.12, -38, 38], [-8, 14, 'still', 0.12, -20, 20], [7, 12, '', 0.12, -94, -42], [7, 12, '', 0.12, 42, 94], [-20.6, 14, 'still', 0.1, -90, -20], [-20.6, 14, 'still', 0.1, 20, 100, 1941]],
    tags: [['Elephant House, 1908', 0, 50, 29, 1908.5, 2100], ['Sea lion pool', 0, 5, 5], ['Bison', -60, -40, 6], ['African Plains, 1941: a moat instead of bars', 60, -40, 9, 1941.33, 2100], ['Lion House, 1903', -64, 46, 13], ['Wild Asia Monorail, 1977', 70, 68, 14, 1977.6, 2100]] },
  // origin in front of the conservatory, X along it, front to the south-east
  { id: 'nybg', model: 'dio_nybg', xy: [8.361, 17.858], rot: 30, k: 1.45, base: 0.0131, stand: false, years: [1902.4, 2100], spot: 'nybg', labelDist: 2.2, clear: 1.03, front: 0.18, wide: [0.03, 0.03],
    phases: [['t2_', 1992.88, 9999]],
    lanes: [[-11.8, 26, '', 0.12, -98, 68], [-28.2, 16, '', 0.12, -50, 30], [-32.4, 22, 'still', 0.1, -76, 52, 1992.88], [22, 10, '', 0.2, -44, 24]],
    tags: [['The Palm Dome, 90 feet high', -10, 22, 35], ['Desert plants', 42, 4, 15], ['Lily pools', -31, 0, 4], ['Snuff mill, 1840', 74, -3, 17], ['The Bronx River', 92, 8, 4], ['Forest that was never cut down', 60, 48, 18], ['Holiday Train Show, every winter since 1992', -10, -42, 11, 1992.88, 2100]] },
  // origin about where Canal Street meets Broadway, X toward the pond, cut open along the middle of the street
  { id: 'canal', model: 'dio_canal', xy: [-1.978, 1.630], rot: -44, k: 1.35, base: 0.0338, stand: false, years: [1640, 1845], spot: 'canal', labelDist: 2.2, clear: 1.02, front: 0.2, wide: [0.02, 0.02],
    phases: [['p1_', 0, 1804.5], ['p2_', 1804.5, 1811.4], ['p3_', 1811.4, 1819.4], ['p4_', 1819.4, 9999], ['p5_', 1812, 9999], ['p6_', 1818, 9999]],
    lanes: [[8, 12, '', 0.05, -100, 110, 1804.6, 1819.4], [10.8, 40, '', 0.15, -108, 122, 1819.5]],
    tags: [['Collect Pond: 60 feet deep, fed by springs', 66, -8, -7, 0, 1804.5], ['Bayard\'s Mount, 110 feet high', 70, 50, 34, 0, 1804.5], ['Tanneries', 108, 12, 12, 1700, 1804.5], ['Lispenard\'s Meadow, a salt marsh', -50, 20, 6, 0, 1804.5], ['The hill is carted into the pond', 78, 30, 20, 1804.5, 1811.4], ['A canal is dug to the Hudson', -50, -6, 4, 1804.5, 1811.4], ['The canal: 40 feet wide, 8 feet deep', -30, -6, 4, 1811.4, 1819.4], ['The pond is full of dirt and garbage', 66, -8, -11, 1811.4, 1845], ['Canal Street, 1820', -20, 4, 14, 1819.5, 1845], ['The canal still runs, under the street', -30, -8, -6.4, 1819.5, 1845], ['The ground sinks and houses tilt', 88, 16, 17, 1819.5, 1845], ['The Hudson', -122, 10, 3]] },
);
Object.assign(SPOTS, {
  canal: { title: 'Canal Street and Collect Pond', lon: -74.0035, lat: 40.7205, body: [
    'It is called Canal Street because it was one. First there was Collect Pond, about 48 acres of clear water, up to 60 feet deep, fed by springs. For two hundred years it was the main drinking water for the town. In 1796 John Fitch tried out a steamboat on it.',
    'Then tanneries, breweries and a slaughterhouse on its banks turned it filthy. In 1802 the city voted to fill it in. Workers cut down Bayard\'s Mount, a hill 110 feet high next to it, and carted the dirt into the water.',
    'But the springs kept flowing. So the city dug a ditch 40 feet wide and 8 feet deep to carry the water to the Hudson. That was its job: it was a drain, not a canal for ships. Soon it was an open sewer.',
    'In 1819 it was covered over, and in 1820 Canal Street was finished on top. The covered canal had nothing to keep the smell in. Around the old pond the ground sank, houses tilted, and people who could afford to leave did. That neighborhood became Five Points.'],
    views: [{ ll: [-74.0035, 40.7197], dist: 0.62, elev: 12, azim: 224, label: 'See the pond', year: [1640, 1804.5, 1790.5] }, { ll: [-74.0035, 40.7197], dist: 0.62, elev: 12, azim: 224, label: 'See the canal', year: [1811.5, 1819.4, 1815.5] }, { ll: [-74.0035, 40.7197], dist: 0.62, elev: 12, azim: 224, label: 'See Canal Street', year: [1819.5, 1845, 1822.5] }],
    timeline: [[1796, 'Steamboat trial on the pond'], [1802, 'City votes to fill the pond'], [1811, 'The pond is gone (some say 1813)'], [1819, 'The canal is covered'], [1820, 'Canal Street is finished']] },
});
{ const V = (id, ll, dist, elev, azim, label, year) => { const s = SPOTS[id]; s.views = [{ ll, dist, elev, azim, label, year }, ...(s.views || []).slice(id === 'cityisland' || id === 'zoo' || id === 'nybg' || id === 'fordhamrd' ? 1 : 0)]; };
  V('fordhamrd', [-73.8975, 40.8625], 0.52, 9, 120, 'See the miniature', [1933.8, 2027, 1952.5]); V('cityisland', [-73.7928, 40.8562], 0.62, 17, 218, 'See the miniature', [1910.6, 2027, 1911.5]);
  V('zoo', [-73.8777, 40.8533], 0.66, 24, 208, 'See the miniature', [1941.5, 2027, 1950.5]); V('nybg', [-73.8809, 40.8659], 0.66, 22, 150, 'See the miniature', [1992.9, 2027, 1993.5]); }

{ const N = (id, t) => SPOTS[id].body.push('About the miniature: ' + t);
  N('fordhamrd', 'the Paradise really stands a little further south. It has been moved up the street so that you can see both.');
  N('cityisland', 'the bridge is shorter than the real one, and nobody wrote down the color of the Flying Lady, so the red is a guess.');
  N('zoo', 'the animal houses stand closer together than they really do, and the monorail runs on the other side of the river.');
  N('nybg', 'the stone mill has been moved next to the glasshouse, and in real life the little trains run indoors, under the glass.');
  N('canal', 'the real canal was more than half a mile long. Here the pond and the Hudson have been pulled together so that you can see both.'); }

MOMENTS.push(
  { t: 1819.6, id: 'canalst', boro: ['manhattan'], vig: 'clocked', dio: 'canal', clock: [[0, 1796.4], [8, 1799], [8.6, 1806], [14.4, 1809], [15, 1812.2], [21, 1817], [21.6, 1819.8], [60, 1820.9]], title: 'How Canal Street got its name', text: 'It really was a canal. The town\'s best drinking water came from Collect Pond, until tanneries and breweries poisoned it. The city carted a whole hill into the pond, and dug a ditch 40 feet wide to carry its springs away to the Hudson. The ditch began to stink, so in 1819 it was covered over, and a street was built on top.', ll: [-74.0035, 40.7197], dist: 0.6, elev: 11, azim: 224, orbit: 0.006, noTags: true, quiet: true, hold: 32,
    caps: [['1796: a steamboat trial on Collect Pond', 60, 6, 9, 2.6, 8], ['A drain, dug to the Hudson', -52, -5, 6, 9.4, 14.6], ['Bayard\'s Mount goes into the pond', 74, 30, 22, 9.4, 14.6], ['The open canal, soon an open sewer', -30, -5, 6, 15.6, 21.2], ['Canal Street, with the canal still underneath', -24, -8, -7, 22.4, 32]] },
  { t: 1910.54, id: 'monorail', boro: ['bronx'], vig: 'monorail', dio: 'cityisland', title: 'The Flying Lady', text: 'July 1910: City Island gets the first monorail in New York. The car is called the Flying Lady. It balances on one rail and is held up from above. It is built for 40 people, but on the very first trip about 100 squeeze in. At a curve the ground sinks under the rail, and the whole car tips over onto its side. Several people are hurt, and its inventor, who is driving, breaks a rib. It is running again by November, and lasts until 1914.', ll: [-73.7946, 40.8572], dist: 0.42, elev: 13, azim: 214, orbit: 0.01, noTags: true, quiet: true, hold: 23, path: [[1.6, -20, -78, 34, -80, 18, 3], [4.6, -52, -16, 12, -96, 22, 4], [7.6, -50, 1, 7.5, -90, 21, 3.4], [10.4, -58, 3, 6.6, -84, 20, 2.4], [14, -62, 1, 8.5, -84, 19, 2], [18, -30, -60, 26, -70, 16, 3], [22, 0, -110, 46, -50, 10, 3]],
    caps: [['The Flying Lady, first trip', -104, 22, 12, 2.4, 8.4], ['The ground sinks, and over it goes', -84, 20, 12, 9.4, 14]] },
  { t: 1908.87, id: 'zoocourt', boro: ['bronx'], vig: 'mini', dio: 'zoo', title: 'Palaces for the animals', text: 'The Bronx Zoo opened on November 8, 1899, with 843 animals, two finished buildings and a lot of outdoor pens. Now it has a grand court with sea lions in the middle, and in 1908 the elephants get the finest house of all, under a tiled dome. The bison have a whole field. In 1907 the zoo sent some of them by train to Oklahoma, to bring the herds back to the prairie.', ll: [-73.8777, 40.8531], dist: 0.62, elev: 20, azim: 208, noTags: true, quiet: true, hold: 23, path: [[2.4, -46, -124, 36, -52, -34, 2], [6, -50, -82, 13, -60, -42, 1.5], [9.4, -18, -44, 13, -4, 6, 2], [12.4, 10, -14, 9, 2, 8, 1.5], [14.6, 16, 0, 8, 35, 27, 2], [17, 23, 3, 7.5, 35, 27, 2.4], [19.2, 14, -34, 22, 6, 32, 9], [22, 0, -120, 48, 0, 20, 5]], caps: [['Bison, almost gone from the wild', -60, -40, 6, 3.4, 8.6], ['The sea lion pool', 0, 5, 5, 9.4, 13.4], ['Elephants', 35, 27, 5.4, 13.8, 18.2], ['The Elephant House, 1908', 0, 46, 27, 19, 23]] },
  { t: 1933.503, id: 'dtrain', boro: ['bronx'], vig: 'mini', dio: 'fordham', title: 'The D train comes to the Concourse', text: 'July 1, 1933: the city\'s own subway opens under the Grand Concourse, all the way to 205th Street in Norwood. The 4 train already runs above Jerome Avenue, only a few blocks away. Within a few years almost 300 apartment houses line the Concourse. A new department store, Alexander\'s, opens at this corner the same year.', ll: [-73.8975, 40.8623], dist: 0.52, elev: 9, azim: 120, noTags: true, quiet: true, hold: 21, path: [[2, 66, -128, 22, 10, 0, 0], [5.4, 30, -46, -9, 14, -6, -13], [9.4, -14, -40, -10.5, -34, -5, -13], [12.4, -52, -62, 4, -76, 10, 9], [15.6, -6, -84, 15, 30, 12, 10], [19, 30, -132, 34, 0, 8, 2]], caps: [['The new subway, a nickel a ride', 24, -13, -8.4, 3.4, 10], ['Loew\'s Paradise, 1929', -95, 14, 31, 11, 14.6], ['Alexander\'s opens the same year', 60, 14, 28, 15, 21]] },
  { t: 1992.89, id: 'trainshow', boro: ['bronx'], vig: 'mini', dio: 'nybg', title: 'Trains in the garden', text: 'Winter 1992: the New York Botanical Garden starts its Holiday Train Show. Little trains run past the city\'s most famous buildings, all of them made out of bark, twigs, acorns, leaves and seeds. It has come back every winter since. Some of the buildings, like the old Penn Station, can only be visited here.', ll: [-73.8807, 40.8656], dist: 0.6, elev: 17, azim: 150, light: 'dusk', snow: 0.55, noTags: true, quiet: true, hold: 21, path: [[2, 44, -132, 40, -10, 0, 8], [5.6, 34, -72, 11, 6, -42, 3.5], [9, 4, -62, 6.5, -22, -42, 4], [12.4, -40, -60, 7, -66, -40, 6], [15.6, -76, -78, 20, -26, 0, 12], [19, -10, -140, 46, -10, 10, 10]], caps: [['Penn Station, made of bark', 18, -42, 9, 4, 10], ['The Empire State Building', -60, -42, 15, 8, 14]] },
);
BOROUGHS.bronx.tour.forEach(s => { if (s[2] === 'City Island') { s[0] = 1910.6; s[1] = SPOTS.cityisland.views[0]; s[5] = 'monorail'; } if (s[2] === 'The zoo and the garden') s[0] = 1908.9, s[5] = 'zoocourt'; if (s[2] === 'Fordham Road and the Concourse') { s[1] = SPOTS.fordhamrd.views[0]; s[5] = 'dtrain'; } });
