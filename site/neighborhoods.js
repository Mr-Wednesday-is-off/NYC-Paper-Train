/* Neighborhood miniatures: the armory, Poe Cottage, Jerome Avenue, Arthur Avenue, the tip of City Island, and more.
   Same formats as stories.js and boroughs.js. A moment with `clock` runs through the years by itself: [[seconds, year], …]. */

DIORAMAS.push(
  // origin on Kingsbridge Road, X east-south-east along it, +Y north
  { id: 'armory', model: 'dio_armory', xy: [6.903, 18.06], rot: -26, k: 1.35, base: 0.0115, stand: false, years: [1917.2, 2100], spot: 'armory', labelDist: 2.1, clear: 1.03, front: 0.2, wide: [0.03, 0.03],
    phases: [['a1_', 1917, 1945], ['a2_', 1948, 1975]],
    lanes: [[-1.4, 22, '', 0.18, -124, 78], [-16, 14, '', 0.18, -124, 124], [6.6, 8, 'still', 0.26, -30, -14], [62, 22, 'still', 2.4, -110, 70]],
    tags: [['Kingsbridge Armory, 1917', -22, 10, 46], ['The drill hall: 180,000 square feet', 34, 50, 38], ['Field guns, indoors', 34, 48, 6, 1917, 1945], ['A boat show', 34, 48, 6, 1948, 1975], ['Kingsbridge Road station', 92, 50, 17]] },
  // origin in the middle of Jerome Avenue at 183rd Street, X north-east up the avenue
  { id: 'jerome', model: 'dio_jerome', xy: [6.420, 17.026], rot: 59.5, k: 1.35, base: 0.0101, stand: false, years: [1917.2, 2100], spot: 'jerome', labelDist: 2.1, clear: 1.03, front: 0.2, wide: [0.03, 0.03],
    phases: [['f1_', 0, 1923], ['b1_', 1923, 9999], ['s1_', 1923, 1968], ['s2_', 1968, 9999]],
    lanes: [[11.4, 40, '', 0.17, -126, -12, 1923], [12.2, 40, '', 0.17, 8, 126, 1923], [-11.6, 26, '', 0.17, -124, 124, 1923], [12, 10, '', 0.17, -120, 120, 1917, 1923], [8.0, 10, 'still', 10.05, -30, 54], [-8.0, 12, 'still', 10.05, -30, 54]],
    tags: [['The 4 train, over Jerome Avenue since 1917', -78, 0, 19], ['183rd Street station', 14, 0, 19], ['Empty lots', -70, 24, 9, 1917, 1923], ['Stores in the shade of the el', 56, 14, 9.5, 1923, 2100]] },
  // Edgar Allan Poe's house. Everything in it is small, so this one is built at a bigger scale
  { id: 'poe', model: 'dio_poe', xy: [7.222, 17.803], rot: -28, k: 3.0, base: 0.012, stand: false, years: [1844, 2100], spot: 'poe', labelDist: 1.7, clear: 1.03, front: 0.16, wide: [0.02, 0.02],
    phases: [['v_', 0, 1913.86], ['p_', 1913.86, 9999], ['n_', 2008, 9999]],
    lanes: [[-9.4, 7, '', 0.18, -44, 44, 1913.86], [12.4, 8, '', 0.12, -42, 24, 1913.86], [18, 6, 'still', 1.16, 27, 31, 1925, 1960]],
    tags: [['Edgar Allan Poe\'s cottage', -1, 3, 9.6], ['Cherry trees', -15, 4, 8.4, 0, 1913.86], ['Fordham village, 1840s', 24, 6, 11, 0, 1913.86], ['The bandstand in Poe Park', 29, 18.5, 10, 1913.86, 2100], ['Visitor center', -33, 1, 7, 2008, 2100], ['The D train is under here', 39, -9.4, 4.6, 1933.5, 2100]] },
  // origin on Arthur Avenue, X north-north-east along it
  { id: 'arthur', model: 'dio_arthur', xy: [7.779, 16.670], rot: 57, k: 1.45, base: 0.0087, stand: false, years: [1915, 2100], spot: 'arthur', labelDist: 2.0, clear: 1.03, front: 0.18, wide: [0.03, 0.03],
    phases: [['c1_', 0, 1941.82], ['m1_', 1941.82, 9999], ['t_', 1975, 9999]],
    lanes: [[7.4, 46, '', 0.17, -106, 56], [6.6, 14, '', 0.17, 77, 108], [-12.2, 16, '', 0.17, -106, 106], [1.6, 24, 'still', 0.03, -100, 54, 1915, 1941.82], [7.0, 8, 'still', 0.17, 79, 107, 1975]],
    tags: [['Madonia\'s bakery', -49.5, 10, 8.4], ['Our Lady of Mount Carmel', 66, 32, 25], ['Arthur Avenue', 0, 10, 25], ['Pushcarts', 10, -4, 5, 1915, 1941.82], ['The indoor market, 1941', -4, 14, 12, 1941.82, 2100]] },
  // origin at the end of City Island Avenue, X east, front to the open water
  { id: 'belden', model: 'dio_belden', xy: [16.640, 14.665], rot: 15, k: 1.45, base: 0.0138, stand: false, years: [1966.3, 2100], spot: 'belden', labelDist: 2.2, clear: 1.03, front: 0.2, wide: [0.03, 0.03],
    phases: [['j_', 1974, 9999]],
    lanes: [[-2.2, 26, '', 0.16, -8, 46, 1974], [-14.2, 9, 'still', 0.16, -12, 28, 1974], [11, 14, '', 0.05, -56, 52], [-5, 10, '', 0.22, -54, -20]],
    tags: [['Johnny\'s Reef, 1974', 29, 4, 14, 1974, 2100], ['Sammy\'s Fish Box, 1966', -37, 4, 16], ['Stepping Stones Light, 1877', 98, -30, 17], ['City Island Avenue ends here', -1, 24, 7]] },
);

Object.assign(SPOTS, {
  jerome: { boro: ['bronx'], title: 'Under the 4 train', lon: -73.9039, lat: 40.8584, body: [
    'The el came to Jerome Avenue on June 2, 1917. For most of its length there was hardly anything under it: fields, goats, a few wooden houses.',
    'Builders knew what a nickel ride downtown was worth. In about ten years the empty lots became a wall of apartment houses, with stores along the street. In 1910 about 431,000 people lived in the Bronx. By 1930 it was 1,265,000.',
    'Life under an el has its own rules. You stop talking when a train goes over. Shops keep their lights on all day. The sun comes down through the ties in stripes. For a hundred years this has been where newcomers open their first store: Jewish, Irish and Italian at first, then Puerto Rican, Dominican, West African, Bangladeshi and many more.',
    'The trains changed too. First came dark steel cars with bare light bulbs, then red ones, then cars covered in graffiti from end to end, then the "Redbirds," and now stainless steel.'],
    views: [{ ll: [-73.9037, 40.8582], dist: 0.6, elev: 14, azim: 120, label: 'See the el and its stores', year: [1968, 2027, 2010.5] }, { ll: [-73.9037, 40.8582], dist: 0.6, elev: 14, azim: 120, label: 'See the empty lots of 1917', year: [1917.3, 1923, 1918.5] }],
    timeline: [[1917, 'The el opens to Kingsbridge Road'], [1918, 'And on to Woodlawn'], [1930, 'The Bronx passes 1.2 million people'], [1979, 'The Guardian Angels start riding the 4'], [2003, 'The last Redbirds']] },
  poe: { boro: ['bronx'], title: 'Edgar Allan Poe\'s cottage', lon: -73.8944, lat: 40.8654, body: [
    'Edgar Allan Poe moved to this little farmhouse in 1846 with his wife, Virginia, and her mother, Maria Clemm. Fordham was a village then, far out of town. Virginia had tuberculosis, and he hoped the country air would help her. The rent was about $100 a year.',
    'They were very poor. Virginia died in the small bedroom downstairs on January 30, 1847.',
    'Poe wrote some of his best-known poems here, including "Annabel Lee" and "Ulalume." The church bells at the college up the road are said to have given him "The Bells." He left in 1849 on a trip south and died in Baltimore that October.',
    'When the city grew up around it, the house nearly came down. In 1913 it was moved a short way into Poe Park. Big bands played at the park\'s bandstand. In 2008 a visitor center opened, with a roof shaped like a bird spreading its wings.',
    'About the miniature: it is built at more than twice the size of the others, because the real house is so small. The cherry trees and the well are guesses from people\'s descriptions.'],
    views: [{ ll: [-73.8944, 40.8653], dist: 0.42, elev: 14, azim: 208, label: 'See the cottage in 1847', year: [1844, 1913, 1847.5] }, { ll: [-73.8944, 40.8653], dist: 0.42, elev: 18, azim: 208, label: 'See Poe Park', year: [2008, 2027, 2015.5] }],
    timeline: [[1812, 'Built for a farm family'], [1846, 'The Poes move in'], [1847, 'Virginia dies'], [1849, 'Poe dies in Baltimore'], [1913, 'Moved to Poe Park'], [2008, 'Visitor center']] },
  belden: { boro: ['bronx'], title: 'Johnny\'s, Sammy\'s and the end of the island', lon: -73.7828, lat: 40.8374, body: [
    'Follow City Island Avenue as far as it goes and you run out of Bronx. This is Belden Point. In front of you is Long Island Sound, with sailboats, the Throgs Neck Bridge, and a lighthouse on a pile of rocks.',
    'Johnny\'s Reef has been frying shrimp here since 1974. You wait in line, carry your tray outside to a blue table, and guard it from the seagulls. It closes for the winter.',
    'Sammy\'s Fish Box is across the way. It started in 1966 as a snack bar with 26 seats. Today it has about 500.',
    'The lighthouse is Stepping Stones Light, from 1877. An old story says the rocks around it are named for the devil, who used them to escape across the Sound.',
    'About the miniature: the lighthouse is really about a mile away. It has been brought closer so that you can see it.'],
    views: [{ ll: [-73.7826, 40.8366], dist: 0.62, elev: 16, azim: 165, label: 'See Belden Point', year: [1974.3, 2027, 1995.5] }],
    timeline: [[1877, 'Stepping Stones lighthouse'], [1966, 'Sammy\'s opens with 26 seats'], [1974, 'Johnny\'s Reef opens']] },
});
SPOTS.armory.views = [{ ll: [-73.8985, 40.8686], dist: 0.62, elev: 22, azim: 206, label: 'See the armory', year: [1917.5, 2027, 1950.5] }];
SPOTS.armory.body.push('About the miniature: the drill hall is a little shorter and shallower than the real one, and part of the roof has been lifted off so that you can look in.');
SPOTS.arthur.views = [{ ll: [-73.8879, 40.8552], dist: 0.55, elev: 16, azim: 123, label: 'See Arthur Avenue today', year: [1975, 2027, 2012.5] }, { ll: [-73.8879, 40.8552], dist: 0.55, elev: 16, azim: 123, label: 'See the pushcarts', year: [1915, 1941.8, 1930.5] }];
SPOTS.arthur.body[2] = 'The street was packed with pushcarts. Mayor La Guardia thought they looked bad and blocked the fire engines, so he built an indoor market with 120 stalls. It opened on October 28, 1941 (some say 1940), and it is still here.';
SPOTS.arthur.timeline[2] = [1941, 'The indoor market'];

MOMENTS.push(
  { t: 1917.45, id: 'el4', boro: ['bronx'], vig: 'clocked', dio: 'jerome', title: 'The train came first', text: 'June 2, 1917: the first trains run above Jerome Avenue. Look down and there is almost nothing there. That was the plan. A nickel ride to Manhattan turned empty lots into the most wanted land in the city. In ten years there was a wall of apartments and stores. Watch the avenue fill up, and watch the trains change: dark steel, then graffiti, then stainless steel.', ll: [-73.9037, 40.8582], dist: 0.6, elev: 12, azim: 120, noTags: true, quiet: true, hold: 40,
    clock: [[0, 1917.4], [10, 1920], [10.6, 1928], [19.5, 1939], [20.1, 1977], [28.5, 1982], [29.1, 2012], [60, 2024]],
    path: [[2.2, -60, -128, 38, -20, 10, 4], [6, -40, -56, 17, 10, 6, 9], [10, -6, -34, 12.5, 30, 6, 8.5], [15, -78, -40, 7, -30, 10, 7.5], [20, -44, -27, 5.6, 4, 12, 6.5], [25, 74, -34, 12, 10, 2, 9.5], [30, 64, -26, 5.4, 26, 12, 5.6], [35, 88, -44, 15, 30, 4, 8.6], [39.5, 20, -132, 40, 4, 10, 5]],
    caps: [['Nothing but fields and frame houses', -78, 24, 9, 3, 9], ['1928: stores on the ground, families upstairs', 22, 14, 23, 11.4, 18], ['A one-story "taxpayer": it just paid the taxes', -62, 14, 9.4, 13, 18.4], ['Graffiti years', 10, -4, 16, 21, 27.4], ['Still busy: new stores, new languages', 52, 14, 9.4, 30, 36]] },
  { t: 1917.95, id: 'armoryopen', boro: ['bronx'], vig: 'clocked', dio: 'armory', title: 'A castle on Kingsbridge Road', text: 'The Eighth Regiment gets a new home with towers, battlements and an iron gate. Inside is a drill hall of 180,000 square feet, more than three football fields under one roof, so that soldiers can practice with cannons when it rains. Later it holds boxing, dog shows and boat shows. Then it stands mostly empty for years, until the city approves a new plan in 2025.', ll: [-73.8986, 40.8684], dist: 0.62, elev: 18, azim: 206, noTags: true, quiet: true, hold: 28,
    clock: [[0, 1917.9], [15, 1921], [15.6, 1954], [60, 1958]],
    path: [[2.2, -30, -150, 44, -20, 20, 10], [6, -22, -44, 9, -22, 14, 12], [9, 2, -40, 34, 24, 40, 12], [12.5, 38, 14, 27, 34, 52, 3], [18, 28, 10, 27, 36, 52, 2], [22, 66, -40, 30, 40, 40, 10], [27, 60, -140, 60, -4, 30, 8]],
    caps: [['Brand new, and made to look medieval', -22, 10, 46, 4, 8.6], ['Artillery practice, indoors', 34, 48, 6.5, 10.4, 15.2], ['The boat show', 34, 48, 6.5, 16.4, 21.6]] },
  { t: 1847.02, id: 'poewinter', boro: ['bronx'], vig: 'clocked', dio: 'poe', title: 'A lamp in the window', text: 'Edgar Allan Poe has rented this tiny farmhouse in Fordham because he hopes country air will cure his wife, Virginia. It does not. She dies here in January 1847. He stays, and writes "Annabel Lee." At night he can hear the church bells from the college, and people say they gave him another poem, "The Bells." The village is gone now, but the cottage is still here, in a park of its own.', ll: [-73.8944, 40.8653], dist: 0.44, elev: 13, azim: 208, light: 'night', snow: 0.8, sound: ['bells', 3.4], noTags: true, quiet: true, hold: 27,
    clock: [[0, 1847.02], [15, 1847.2], [15.6, 2010], [60, 2010.9]],
    path: [[2.2, -26, -52, 17, 0, 3, 3], [6.5, -9, -14, 4.2, -2, 0, 2.2], [11, -4.6, -7.6, 2.5, -1.4, 0, 1.9], [14.5, -8, -15, 5, 0, 2, 3], [20, 12, -30, 10, 0, 4, 3.4], [26, 34, -50, 20, 2, 8, 3]],
    caps: [['Fordham village, January 1847', 14, 8, 9, 3, 6.6], ['He is up late, writing', -1.8, -1, 4.6, 7.4, 13.6], ['Poe Park, where the city left it a little room', 6, 10, 11.5, 17, 25]] },
  { t: 1941.822, id: 'arthurave', boro: ['bronx'], vig: 'clocked', dio: 'arthur', title: 'Arthur Avenue moves indoors', text: 'For years you did your shopping here from pushcarts in the street. Mayor La Guardia wants the streets clear, so on October 28, 1941, the city opens an indoor market with 120 stalls. Down the block Madonia\'s has been baking bread since 1918. Both are still here. So are the butchers, the pasta makers and the cheese shops, now with neighbors from Albania, Mexico and Puerto Rico.', ll: [-73.8879, 40.8552], dist: 0.55, elev: 14, azim: 123, noTags: true, quiet: true, hold: 30,
    clock: [[0, 1938.2], [10, 1940], [10.6, 1942], [19, 1948], [19.6, 2014], [60, 2016]],
    path: [[2.2, 20, -100, 30, 0, 8, 5], [6, 30, -22, 5, 4, 2, 2.4], [10, 30, -30, 10, -10, 10, 5], [14, -34, -20, 5, -49, 14, 3.2], [17, -51, -5, 2.8, -51, 18, 2.2], [19.4, -53, 2, 2.4, -53, 20, 1.9], [21.4, -40, -20, 6, -14, 12, 5], [24, 14, -36, 11, 36, 10, 6], [26.8, 74, -16, 5, 92, 8, 2.6], [29.5, 40, -90, 32, 14, 10, 5]],
    caps: [['Pushcarts, wheel to wheel', 14, -4, 6, 3, 9.6], ['The indoor market opens', -4, 14, 11, 11, 14.6], ['Bread, from a brick oven', -52, 16, 5.0, 15.4, 20], ['Coffee, outside', 92, 7, 6.4, 24, 28]] },
  { t: 1974.5, id: 'johnnys', boro: ['bronx'], vig: 'mini', dio: 'belden', title: 'Where the Bronx meets the sea', text: 'City Island Avenue runs straight to the water and stops. On one side is Sammy\'s Fish Box, which started in 1966 as a snack bar with 26 seats. On the other is Johnny\'s Reef, new this summer: get your fried shrimp on a tray, find a blue table, watch the sailboats, and do not turn your back on the seagulls.', ll: [-73.7826, 40.8366], dist: 0.62, elev: 14, azim: 165, light: 'gold', noTags: true, quiet: true, hold: 26,
    path: [[2.2, -10, -120, 40, 4, 0, 3], [6.5, 8, -36, 6.5, 28, 0, 4], [10.5, 22, -9.4, 2.4, 44, -20, 1.5], [14, 36, -13, 2.6, 92, -32, 3], [18.5, 70, -54, 7, 98, -30, 6.4], [22, 30, -70, 12, -20, 0, 5], [25.5, -20, -120, 38, 4, 0, 2]],
    caps: [['Johnny\'s Reef', 29, 0, 13.4, 4, 8], ['A table by the water', 24, -8, 6, 8.6, 12.4], ['Stepping Stones Light', 98, -30, 17.5, 13.6, 20], ['Sammy\'s Fish Box', -37, 4, 13.6, 21, 25]] },
);

// ---------------- uptown: the bridge and the lighthouse, Central Park, Columbus Circle, Harlem ----------------
DIORAMAS.push(
  // origin at the foot of the bridge's Manhattan tower, X toward the Heights
  { id: 'gwb', model: 'dio_gwb', xy: [2.826, 16.094], rot: -28, k: 1.15, base: 0.0115, stand: false, years: [1921.5, 2100], spot: 'gwb', labelDist: 2.4, clear: 1.03, front: 0.2, wide: [0.05, 0.05], hide: 'br_gwb',
    phases: [['t_', 1929.3, 9999], ['c_', 1930.6, 9999], ['d_', 1931.4, 9999], ['m_', 1962.65, 9999], ['l1_', 1921.5, 1948.5], ['l2_', 2002.7, 9999]],
    lanes: [[-22, 7, '', 1.7, -9, 0]],
    tags: [['The Little Red Lighthouse', -13, -16, 19], ['George Washington Bridge, 1931', 0, 26, 196, 1929.3, 2100], ['The lower deck, "Martha," 1962', -70, 8, 50, 1962.65, 2100], ['Washington Heights', 100, 30, 62], ['The Hudson', -112, -20, 4]] },
  // origin on the lower terrace, X toward the west side, front to the water
  { id: 'lake', model: 'dio_lake', xy: [0.776, 7.71], rot: 151, k: 1.35, base: 0.0095, stand: false, years: [1863.5, 2100], spot: 'lake', labelDist: 1.9, clear: 1.03, front: 0.14, wide: [0.02, 0.02],
    phases: [['f_', 1873.4, 9999]],
    lanes: [[5, 14, '', 0.14, -34, 34], [24, 12, '', 0.14, -32, 32], [9, 10, 'still', 0.14, -33, 33], [45, 14, '', 6.3, -100, 100]],
    tags: [['Bethesda Fountain, 1873', 0, 15, 14.6, 1873.4, 2100], ['Bethesda Terrace', 24, 36, 13.4], ['The Lake', -60, -40, 3], ['Skaters', -50, -38, 5, 0, 0]] },
  // origin on the far shore of the Pond, seen from Gapstow Bridge
  { id: 'pond', model: 'dio_pond', xy: [0.523, 6.80], rot: 198, k: 1.35, base: 0.0095, stand: false, years: [1896.5, 2100], spot: 'pond', labelDist: 1.9, clear: 1.03, front: 0.34, back: 0.36, wide: [0.12, 0.12],
    phases: [['q_', 2000, 9999], ['h_', 0, 1926], ['pl_', 1907, 9999], ['sn_', 1927.8, 9999], ['pi_', 1930.8, 9999], ['gm_', 1968.6, 9999], ['so_', 1974, 9999]],
    lanes: [[54, 30, '', 3.8, -108, 108], [68, 12, '', 3.8, -108, 40]],
    tags: [['The Pond', 40, -24, 3], ['Gapstow Bridge, 1896', 78, -50, 11], ['The Plaza, 1907', 74, 68, 72, 1907, 2100], ['Sherry-Netherland, 1927', -10, 74, 136, 1927.8, 2100], ['The Pierre, 1930', -78, 74, 116, 1930.8, 2100], ['General Motors Building, 1968', 22, 80, 124, 1968.6, 2100]] },
  // origin in the middle of Central Park West by the circle, X uptown, cut open along the park side
  { id: 'columbus', model: 'dio_columbus', xy: [-0.141, 6.993], rot: 61, k: 1.35, base: 0.0284, stand: false, years: [1892.7, 2100], spot: 'columbus', labelDist: 2.1, clear: 1.03, front: 0.42, back: 0.12, wide: [0.26, 0.04],
    phases: [['c0_', 0, 1954.3], ['co_', 1956.3, 2000.5], ['tw_', 2003.8, 9999], ['ma_', 1913.4, 9999], ['s0_', 0, 1962.5], ['hh_', 1964.2, 9999], ['n0_', 0, 1967.5], ['gw_', 1969.5, 9999], ['fo_', 2005.6, 9999]],
    lanes: [[-20, 20, '', 0.18, -116, 40], [36, 24, '', 0.18, -60, 60], [-12.6, 14, 'still', -5.95, -74, 74, 1904.82], [-12.8, 14, 'still', -14.75, -74, 74, 1932.7]],
    tags: [['Columbus, 1892', 0, 16, 31], ['The first subway, 1904', -90, -20, -3, 1904.82, 2100], ['The Eighth Avenue subway, 1932', 86, -20, -11.8, 1932.7, 2100], ['The Maine monument', 52, -15, 20, 1913.4, 2100], ['New York Coliseum, 1956', -20, 46, 31, 1956.3, 2000.5], ['The twin towers of Columbus Circle, 2003', 0, 60, 124, 2003.8, 2100], ['The "lollipop" building', -97, 46, 40, 1964.2, 2100]] },
  // origin on 125th Street by the Apollo, X toward the east side, cut open along the front
  { id: 'harlem', model: 'dio_harlem', skin: 0.04, xy: [2.53, 11.645], rot: -29, k: 1.35, base: 0.0169, stand: false, years: [1934.0, 2100], spot: 'harlem', labelDist: 2.1, clear: 1.03, front: 0.18, wide: [0.03, 0.03],
    phases: [['savoy', 0, 1958.55], ['x1_', 1959.6, 9999]],
    lanes: [[8.8, 50, '', 0.18, -120, 120], [9.6, 14, 'still', 0.18, -18, 12], [-17.6, 18, '', 0.18, -120, 120], [-13.4, 14, 'still', -7.4, -66, 66]],
    tags: [['The Apollo', -4, 12, 28], ['The Savoy Ballroom (moved here from Lenox Avenue)', 46, 20, 19, 1934, 1958.55], ['Hotel Theresa, 1913', 101, 12, 60], ['The A train', -88, -20, -4.4], ['Brownstones and stoops', -104, 14, 20]] },
);

Object.assign(SPOTS, {
  gwb: { title: 'The great gray bridge and the little red lighthouse', lon: -73.9467, lat: 40.8503, body: [
    'The lighthouse came first. It is 40 feet tall, and it was put on this bit of shore, Jeffrey\'s Hook, in 1921 to warn boats on the Hudson. Ten years later a bridge went up right over its head, with towers 604 feet high.',
    'The George Washington Bridge opened to cars on October 25, 1931. Its main span, 3,500 feet, was almost twice as long as any before it. The towers were supposed to be covered in stone. Then the Depression came, the money was short, and the bare steel stayed. Many people think it looks better that way.',
    'In 1942 a children\'s book, "The Little Red Lighthouse and the Great Gray Bridge," told the story of a small light that was afraid it did not matter anymore. In 1948 the Coast Guard turned the real one off and planned to sell it. So many people protested, and so many of them were children who loved the book, that the plan was dropped. The Parks Department took it over in 1951. It was lit again in 2002.',
    'A lower deck was added in 1962. People called it Martha. The first plans had trains on that level, but they never came. More than 100 million cars, trucks and buses cross every year. It is the busiest bridge for cars in the world.',
    'About the miniature: it shows only the Manhattan end. The whole bridge is almost a mile long.'],
    views: [{ ll: [-73.9465, 40.8503], dist: 0.95, elev: 12, azim: 212, label: 'See the bridge and the lighthouse', year: [1921.6, 2027, 1952.5] }],
    timeline: [[1921, 'The lighthouse is lit'], [1931, 'The bridge opens'], [1942, 'The book'], [1948, 'The light goes out'], [1951, 'Saved'], [1962, 'The lower deck'], [2002, 'Lit again']] },
  lake: { title: 'The Lake and Bethesda Terrace', lon: -73.9712, lat: 40.7743, body: [
    'Everything here is made by people: the Lake used to be a swamp. It was the first part of Central Park to open, in the winter of 1858, and it opened for skating. About 8,000 people were on the ice on Christmas morning.',
    'The terrace was planned as the heart of the park, a big open room where anyone could meet anyone. In the middle is the Angel of the Waters, by Emma Stebbins. She was the first woman to get an order for a major piece of public art in New York. The angel is blessing the water, because clean water from the Croton Aqueduct had ended years of cholera.',
    'By the 1970s the fountain was dry and the walls were covered in graffiti. It was repaired in the 1980s. The ceiling of the arcade, almost 14,000 painted tiles, was so damaged that it sat in storage for more than twenty years. It went back up in 2007.',
    'Stand on the north shore and look south. There are rowboats in front of you, then the terrace, then trees, and then the tops of Midtown.',
    'Try it with snow (press S) in any year before 1950: the Lake turns into a skating rink. After Wollman Rink opened in 1950, and as winters got warmer, skating here ended.'],
    views: [{ ll: [-73.9710, 40.7746], dist: 0.5, elev: 9, azim: 16, label: 'See the terrace from the water', year: [1873.5, 2027, 2021.8] }],
    timeline: [[1858, 'Skating on the Lake'], [1863, 'The terrace takes shape'], [1873, 'The angel is unveiled'], [1950, 'Wollman Rink opens'], [1981, 'Water in the fountain again'], [2007, 'The tiles go back up']] },
  pond: { title: 'The Pond, from Gapstow Bridge', lon: -73.9738, lat: 40.7667, body: [
    'This is the quiet corner. You walk in from the noise of Fifth Avenue and 59th Street, go down a slope, and there is a pond with ducks on it.',
    'Olmsted and Vaux, who designed the park, wanted trees to hide the city completely. That worked until about 1900. Then hotels began to climb over the treetops: the Plaza in 1907, the Sherry-Netherland in 1927, The Pierre in 1930, and the General Motors Building in 1968. The view they tried to prevent is now one of the most photographed in New York.',
    'The stone bridge is Gapstow Bridge, from 1896. On a foggy evening the tops of the towers disappear and it is almost the park they had in mind.',
    'About the miniature: the buildings are closer together and shorter than the real ones.'],
    views: [{ ll: [-73.9737, 40.7664], dist: 0.48, elev: 9, azim: 342, label: 'See the view from the bridge', year: [1896.6, 2027, 2023.33] }],
    timeline: [[1896, 'The stone bridge'], [1907, 'The Plaza'], [1927, 'The Sherry-Netherland'], [1930, 'The Pierre'], [1968, 'General Motors Building']] },
  columbus: { title: 'Columbus Circle', lon: -73.9819, lat: 40.7681, body: [
    'When a sign says "New York 25 miles," it means 25 miles from here. The circle is the traditional zero point for measuring distances to the city.',
    'The column went up on October 12, 1892, four hundred years after Columbus landed. Italian immigrants paid for it, raising the money through their newspaper, Il Progresso. Many Americans looked down on Italians then, and this was a way to say: we belong here. For Native people, and for many others, Columbus stands for the beginning of a disaster. In 2018 the city studied whether to take the statue down and decided to keep it. People still disagree.',
    'Traffic has gone around in one direction since 1905. It was one of the first places anywhere to try that.',
    'Under the street are two subways, one on top of the other: the first line of 1904, now the 1 train, and the Eighth Avenue line of 1932, now the A, B, C and D.',
    'Robert Moses built the New York Coliseum here in 1956, a huge hall for car and boat shows. It was torn down in 2000, and two glass towers opened in its place in 2003.'],
    views: [{ ll: [-73.9816, 40.7681], dist: 0.62, elev: 15, azim: 119, label: 'See the circle and its two subways', year: [1932.8, 2027, 2010.5] }, { ll: [-73.9816, 40.7681], dist: 0.62, elev: 15, azim: 119, label: 'See it in 1905', year: [1892.9, 1932, 1905.5] }],
    timeline: [[1892, 'The column'], [1904, 'The first subway'], [1905, 'One-way traffic'], [1913, 'The Maine monument'], [1932, 'The A train'], [1956, 'The Coliseum'], [2003, 'The glass towers']] },
  harlem: { title: 'Harlem: 125th Street', lon: -73.9500, lat: 40.8101, body: [
    'Harlem was built for middle-class white families around 1900. Builders put up too many houses, and Black families, shut out of most of the city, rented them. Many thousands more came from the South and the Caribbean to get away from violence and find work. By the 1920s this was the capital of Black America, full of writers, painters and musicians. That time is called the Harlem Renaissance.',
    'But look at who owned what. The Apollo was built in 1914 as a burlesque theater where Black people could not buy a ticket. It reopened on January 26, 1934, for Black performers and Black audiences. On Amateur Night the crowd decides: cheer and you are a star, boo and you are gone. A teenager named Ella Fitzgerald won that same year.',
    'The Savoy Ballroom opened in 1926 on Lenox Avenue. It could hold 4,000 people, it had two bandstands so that the music never stopped, and Black and white people danced there together when almost nowhere else allowed it. The Lindy Hop grew up on its floor. It closed in 1958 and was torn down for apartments.',
    'Duke Ellington\'s band had a hit about how to get here: you take the A train. The express has stopped at 125th Street since 1932.',
    'About the miniature: the Savoy was really at 140th Street, and the subway crosses 125th Street instead of running along it. Most store names are invented.'],
    views: [{ ll: [-73.9500, 40.8099], dist: 0.58, elev: 13, azim: 209, label: 'See 125th Street', year: [1934.1, 2027, 1938.5] }],
    timeline: [[1914, 'The theater opens, whites only'], [1926, 'The Savoy Ballroom'], [1932, 'The A train'], [1934, 'The Apollo'], [1958, 'The Savoy closes'], [1983, 'The Apollo becomes a landmark']] },
});

MOMENTS.push(
  { t: 1931.815, id: 'lighthouse', vig: 'clocked', dio: 'gwb', boro: ['manhattan'], title: 'The little lighthouse and the great bridge', text: 'A small red lighthouse has been guarding this corner of the Hudson since 1921. In 1931 the longest bridge in the world opens right over its head. In 1948 the Coast Guard turns the light off and plans to sell it. But thousands of children know it from a picture book, and they will not have it. The lighthouse stays. In 2002 its light comes back on.', ll: [-73.9465, 40.8503], dist: 0.95, elev: 9, azim: 212, light: 'dusk', noTags: true, quiet: true, hold: 33,
    clock: [[0, 1922], [7, 1926.6], [7.4, 1929.2], [10.6, 1931.0], [11.2, 1931.83], [17, 1940], [17.6, 1949], [22.5, 1951], [23, 2002.8], [60, 2010]],
    path: [[2.2, -44, -84, 20, -13, -14, 5], [6, -30, -40, 9, -12, -14, 7], [9.5, -34, -47, 5, 0, 20, 54], [13, -46, -78, 16, 0, 26, 92], [17, -66, -100, 60, 0, 26, 84], [20.5, -26, -36, 12, -13, -15, 9], [25, -25, -37, 10, -11, -10, 17], [32, -100, -190, 72, 0, 20, 78]],
    caps: [['40 feet tall', -13, -16, 18.5, 3.4, 7.2], ['Towers of 604 feet', 0, 26, 150, 10, 16.4], ['1948: the light goes out', -13, -16, 18.5, 17.8, 22.4], ['2002: lit again', -13, -16, 18.5, 23.4, 27]] },
  { t: 1866.06, id: 'skating', vig: 'mini', dio: 'lake', boro: ['manhattan'], title: 'Everyone is on the ice', text: 'Central Park is not even finished, and it already has its first big hit: skating on the Lake. On Christmas morning in 1858 about 8,000 people came to the ice. On cold days as many as 30,000 visit the park. The big terrace at the edge of the water is still being built, and its fountain is seven years away.', ll: [-73.9710, 40.7746], dist: 0.5, elev: 10, azim: 18, snow: 0.7, light: 'day', noTags: true, quiet: true, hold: 21,
    path: [[2.2, 44, -120, 34, 0, 0, 2], [6.5, 60, -66, 7, 6, -30, 0.4], [11, 12, -58, 3.4, -20, -20, 1], [15.5, -46, -52, 7, 10, 6, 3], [20.5, -10, -126, 36, 0, 4, 3]], caps: [['Skaters, 1866', 0, -34, 5, 4, 9], ['The terrace, with no angel yet', 0, 34, 12, 12, 18]] },
  { t: 1873.415, id: 'angel', vig: 'mini', dio: 'lake', boro: ['manhattan'], title: 'The Angel of the Waters', text: 'The fountain at the heart of the park is finished. The sculptor is Emma Stebbins, the first woman to get an order for a major public artwork in New York. Her angel is blessing the water. For years dirty water made people here sick with cholera. Now clean water flows in from the Croton River, forty miles away.', ll: [-73.9710, 40.7746], dist: 0.5, elev: 9, azim: 16, light: 'gold', noTags: true, quiet: true, hold: 25,
    path: [[2.2, 30, -116, 28, 0, 6, 3], [6.5, 40, -58, 5, 2, 8, 4], [10.5, 17, -20, 3.2, 0, 14, 5.4], [14, 8, -3, 7.4, 0, 15, 8.4], [17.5, -12, -1, 8.4, 0, 16, 7.8], [24.5, -44, -104, 26, 0, 14, 5]], caps: [['Rowboats for hire', 36, -40, 5, 4.6, 8.6], ['Emma Stebbins\'s angel', 0, 15, 13.4, 9.6, 17]] },
  { t: 2023.327, id: 'pondrain', vig: 'clocked', dio: 'pond', boro: ['manhattan'], title: 'Rain on the Pond', text: 'Stand on Gapstow Bridge and wait 130 years. The men who designed Central Park planted trees to hide the city. For a while it worked. Then the Plaza looks over the treetops, then the Sherry-Netherland and The Pierre, then a slab of white marble. On a wet evening in April, the fog rubs the tops out again. Two people have the whole place to themselves.', ll: [-73.9737, 40.7664], dist: 0.48, elev: 8, azim: 342, fog: 0.2, rain: 0.5, fogAt: [[0, 0.1], [18.6, 0.5]], noTags: true, quiet: true, hold: 34,
    clock: [[0, 1897.3], [6.5, 1905], [7, 1908.3], [11, 1920], [11.5, 1931.3], [15.5, 1950], [16, 1969.3], [18.6, 1972], [19, 2023.3], [60, 2023.4]],
    path: [[2.2, 88, -196, 36, 2, 30, 30], [6, 72, -146, 19, 0, 40, 38], [18, 62, -134, 17, 0, 40, 42], [22, 26, -56, 7, -4, 0, 6], [25, 5, -26, 2.8, -3, -6, 2.2], [27.4, 14, -48, 5, -3, 4, 8], [33.5, 60, -150, 20, 0, 40, 42]],
    caps: [['1897: nothing above the trees but sky', -30, 56, 34, 3, 6.6], ['The Plaza, 1907', 74, 68, 72, 7.4, 11], ['Sherry-Netherland and The Pierre', -44, 74, 122, 12, 15.6], ['General Motors Building, 1968', 20, 80, 120, 16.2, 18.8]] },
  { t: 1892.782, id: 'circle', vig: 'clocked', dio: 'columbus', boro: ['manhattan'], title: 'The place all the distances start', text: 'When a road sign tells you how far it is to New York, it means to this spot. Italian immigrants paid for the column in 1892. Then the city changes around it, again and again: one subway under the street, then another under that one; carriages, then cars; theaters, then a windowless hall for Robert Moses, then towers of glass.', ll: [-73.9816, 40.7681], dist: 0.62, elev: 13, azim: 119, noTags: true, quiet: true, hold: 36,
    clock: [[0, 1892.9], [6, 1900], [6.6, 1905], [13, 1925], [13.6, 1933], [19, 1950], [19.6, 1957], [24.5, 1998], [25, 2006], [60, 2016]],
    path: [[2.2, 40, -130, 46, 0, 14, 8], [6, 24, -30, 16, 0, 16, 14], [10.5, -10, -60, -1, 14, -14, -5], [15.5, 40, -62, -8, 0, -14, -10], [20.5, 48, -62, 26, -8, 34, 14], [25.5, 20, -92, 24, 0, 40, 36], [30, -40, -70, 6, 4, 20, 16], [35.5, 50, -150, 56, 0, 20, 24]],
    caps: [['Columbus, 1892', 0, 16, 31, 3, 6.6], ['The first subway, 1904', 20, -18, -2.6, 8, 13], ['The city\'s own subway, 1932', 20, -18, -11.4, 14.2, 18.6], ['The Coliseum, 1956', -14, 44, 31, 20, 24.4], ['Glass towers, 2003', 0, 50, 122, 25.6, 30]] },
  { t: 1934.071, id: 'apollo', vig: 'mini', dio: 'harlem', boro: ['manhattan'], title: 'Uptown, Saturday night', text: 'January 26, 1934: a theater on 125th Street that used to turn Black people away opens again as the Apollo, for Black performers and Black audiences. On Amateur Night the crowd decides who is a star. Up the avenue, the Savoy Ballroom has two bandstands so the music never stops, and anyone can dance with anyone. That is rare in 1934. And the A train brings you right here.', ll: [-73.9500, 40.8099], dist: 0.58, elev: 11, azim: 209, light: 'night', sound: ['swing', 184], noTags: true, quiet: true, hold: 32,
    path: [[2.2, 20, -130, 40, 10, 10, 6], [6.5, -34, -36, 5, -4, 10, 9], [10.5, -14, -17, 2.8, 2, 8, 9], [14.5, 30, -26, 13, 44, 18, 8], [18.5, 42, 4, 9.4, 47, 24, 7.4], [22.5, 60, 9, 8.2, 40, 26, 7], [24.6, 58, -40, 15, 30, -4, 2], [27, 14, -58, 0, 22, -14, -6], [31.5, -20, -140, 46, 6, 8, 8]],
    caps: [['The Apollo', -4, 8, 27, 5, 12], ['The Savoy: one flight up, 4,000 dancers', 45, 14, 17.6, 14, 18.4], ['The Lindy Hop', 46, 20, 11, 19, 24], ['Take the A train', 10, -14, -2.8, 25.4, 29]] },
);

// ---------------- Chinatown, Little Italy, Hell's Kitchen, Times Square ----------------
DIORAMAS.push(
  // origin at the bend in Doyers Street, X toward the Bowery, the near side taken away
  { id: 'chinatown', model: 'dio_chinatown', xy: [-1.535, 1.045], rot: -25, k: 1.35, base: 0.0081, stand: false, years: [1881, 2100], spot: 'chinatown', labelDist: 1.7, clear: 1.03, front: 0.2, back: 0.04, wide: [0.04, 0.04],
    phases: [['th_', 0, 1911.5], ['x1_', 1911.7, 9999], ['o0_', 0, 1949.2], ['ol_', 1950.2, 9999], ['pb_', 1970, 2012], ['mu_', 2021.6, 9999]],
    lanes: [[-7.2, 22, '', 0.18, 0, 70], [-19.2, 16, '', 0.18, -10, 70], [-13.6, 16, '', 0.18, -74, -18], [-7.8, 8, 'still', 0.18, 2, 60]],
    tags: [['The Chinese Theatre, 1893', -32, 0, 16, 1893.2, 1911.5], ['On Leong building, 1950 (moved here from Canal Street)', -62, -6, 32, 1950.2, 2100], ['The Bloody Angle', -8, -8, 12], ['Nom Wah Tea Parlor, 1920', 22, -4, 13, 1920, 2100], ['Rice Terraces, 2021', 44, -14, 4, 2021.6, 2100]] },
  // origin on Mulberry Street by the church, X uptown
  { id: 'mulberry', model: 'dio_mulberry', xy: [-1.545, 1.44], rot: 70, k: 1.35, base: 0.0068, stand: false, years: [1895, 2100], spot: 'mulberry', labelDist: 1.7, clear: 1.03, front: 0.2, back: 0.03, wide: [0.03, 0.03],
    phases: [['it_', 0, 1985.5], ['cs_', 1985.5, 9999], ['ca_', 1948, 9999]],
    lanes: [[3.4, 40, '', 0.18, -77, 77], [-13.4, 22, '', 0.18, -77, 77], [-0.6, 14, 'still', 0.04, -74, 74, 1895, 1936], [-8.4, 10, 'still', 0.04, -74, 74, 1895, 1936]],
    tags: [['Church of the Most Precious Blood', 2, 13, 24], ['Pushcarts', -40, -8, 5, 1895, 1936], ['Chinatown moves in', 60, 8, 24, 1985.5, 2100]] },
  // origin in the middle of a cross street at about Tenth Avenue, X toward the east
  { id: 'hells', model: 'dio_hells', xy: [-1.392, 6.03], rot: -29, k: 1.35, base: 0.0088, stand: false, years: [1896, 2100], spot: 'hells', labelDist: 2, clear: 1.03, front: 0.5, back: 0.04, wide: [0.06, 0.06],
    phases: [['st_', 0, 1941.5], ['el_', 0, 1940.7], ['pm_', 0, 1938], ['fa_', 0, 2003.5], ['gt_', 2006, 9999], ['ta_', 0, 1936.2], ['lt_', 1937.9, 9999], ['rs_', 1975, 9999]],
    lanes: [[-2.4, 34, '', 0.18, -66, 62], [-22.4, 26, '', 0.18, -66, 62], [-1.6, 8, 'still', 0.18, -62, 58]],
    tags: [['Freight trains in the street', -84, 10, 9, 1896, 1941.5], ['The Ninth Avenue el', 81, 10, 15, 1896, 1940.7], ['Paddy\'s Market', 81, -8, 5, 1896, 1938], ['Lincoln Tunnel, 1937', 26, 13, 13, 1937.9, 2100], ['Piano factory', -36, 8, 20, 1896, 2003.5]] },
  // origin at Father Duffy's statue, X east along 47th Street, cut open along the front; the Palace is lifted in 2022
  { id: 'palace', model: 'dio_palace', xy: [-0.408, 5.968], rot: -29, k: 1.2, base: 0.0126, stand: false, years: [1964.6, 2100], spot: 'palace', labelDist: 1.9, clear: 1.03, front: 0.52, back: 0.1, wide: [0.05, 0.05],
    phases: [['o1_', 0, 1987], ['lob_', 0, 2019], ['ps_', 0, 2019], ['ts_', 2022.35, 9999], ['statue', 1937.33, 9999], ['sc_', 1959.7, 9999], ['tk_', 1973.48, 2006.4], ['rs_', 2008.79, 9999], ['pl_', 2009.4, 9999], ['n0_', 0, 1989.4], ['n2_', 1990.5, 9999], ['l0_', 0, 1995], ['l1_', 0, 1995], ['l2_', 1996, 9999]],
    lanes: [[-42, 26, '', 0.18, -78, -36], [-40, 14, '', 0.18, 36, 82], [26, 40, '', 0.18, -76, 78], [10, 14, '', 0.18, -76, -38]],
    tags: [['The Palace Theatre, 1913', 58, -12, 30, 1913, 2021.9], ['The Palace, 30 feet up', 58, -30, 38, 2022.1, 2100], ['Father Duffy', 0, -10, 9, 1937.33, 2100], ['The ticket booth, 1973', 0, 0, 10, 1973.48, 2006.4], ['The red steps, 2008', 0, 6, 11, 2008.79, 2100], ['1, 2 and 3 trains', -22, -46, -1], ['N, Q, R and W trains', 22, -46, -1]] },
);

Object.assign(SPOTS, {
  chinatown: { title: 'Chinatown: the street with a bend', lon: -73.9982, lat: 40.7144, body: [
    'Doyers Street is only 200 feet long, and it has a sharp bend in the middle. In the early 1900s people called the bend the Bloody Angle. Rival gangs, called tongs, fought here, and you could not see who was waiting around the corner.',
    'The bigger fight was with the law. In 1882 Congress passed the Chinese Exclusion Act. It kept Chinese workers out of the country because they were Chinese, and it kept the ones already here from becoming citizens. Very few women could come. In 1900 the census counted 7,028 Chinese men in the city and 142 Chinese women. The law stood for 61 years, until 1943, when China was an American ally in the war.',
    'From 1893 to 1911 the first Chinese-language theater in New York was on this street. Nom Wah opened as a bakery and tea parlor in 1920 and still serves dumplings here.',
    'After the immigration law changed in 1965, whole families could finally come. Chinatown grew past Canal Street and into Little Italy.',
    'The building with the green roofs belongs to a merchants\' association. Poy Gum Lee, an architect who was born in Chinatown, designed it in 1950. The colors on the street are a painting from 2021 called "Rice Terraces."',
    'About the miniature: the merchants\' building is really a few blocks away, at Mott and Canal. Most store names are invented. Come at Lunar New Year (late January or February) to see the dragon.'],
    views: [{ ll: [-73.9981, 40.7144], dist: 0.42, elev: 15, azim: 205, label: 'See the theater in 1900', year: [1893.3, 1911, 1900.5] }, { ll: [-73.9981, 40.7144], dist: 0.42, elev: 15, azim: 205, label: 'See Lunar New Year', year: [1950.3, 2027, 1985.12] }],
    timeline: [[1882, 'The Exclusion Act'], [1893, 'The Chinese Theatre'], [1920, 'Nom Wah'], [1943, 'Exclusion ends'], [1950, 'The merchants\' building'], [1965, 'A new immigration law'], [2021, 'Rice Terraces']] },
  mulberry: { title: 'Little Italy: Mulberry Street', lon: -73.9984, lat: 40.7180, body: [
    'Around 1900 every block here belonged to a different part of Italy. Mulberry Street was for people from Naples. In 1910 almost 10,000 Italians lived in this small neighborhood, most of them in crowded tenements like these.',
    'In September 1926 the cafe owners held a feast for San Gennaro, the patron saint of Naples. They set up a little chapel in the street, people pinned money to the saint\'s ribbons, and the money went to poor neighbors. It lasted one day. Now it lasts eleven, with sausages, zeppole and lights, and it still ends with the saint being carried through the street.',
    'The church in the middle of the block is the Church of the Most Precious Blood, finished in 1904. It is the saint\'s home.',
    'After World War II most Italian families moved to Brooklyn, Staten Island and New Jersey. A survey in 2010 found nobody living in Little Italy who had been born in Italy. What is left is a few blocks of restaurants, and much of the old neighborhood is Chinatown now. Neighborhoods are not furniture. They move.',
    'About the miniature: the store names are invented. Set the year to any September after 1926 to see the feast.'],
    views: [{ ll: [-73.9983, 40.7180], dist: 0.4, elev: 14, azim: 110, label: 'See the pushcarts in 1905', year: [1895.2, 1926, 1905.5] }, { ll: [-73.9983, 40.7180], dist: 0.4, elev: 12, azim: 110, label: 'See the feast of San Gennaro', year: [1926.8, 2027, 1965.715] }],
    timeline: [[1888, 'The parish begins'], [1904, 'The church is finished'], [1910, 'Almost 10,000 Italians'], [1926, 'The first feast'], [1965, 'Chinatown starts to grow'], [2010, 'Nobody here was born in Italy']] },
  hells: { title: 'Hell\'s Kitchen, between two railroads', lon: -73.9965, lat: 40.7593, body: [
    'Nobody is sure where the name comes from. In 1881 a newspaper used it for one bad building at 39th Street and Tenth Avenue. In the most popular story, a young policeman says the place is as hot as hell, and the older one, Dutch Fred, says: "Hell\'s a mild climate. This is Hell\'s Kitchen."',
    'People from Ireland and Germany lived here, close to the docks, the factories and the railroad. On Eleventh Avenue the freight trains ran right in the street, with a rider in front waving a red flag. On Ninth Avenue the el ran over people\'s heads, and next to it was Paddy\'s Market, where on Saturday nights the food carts were lit by torches.',
    'The worst accident in the history of the els happened on Ninth Avenue. On September 11, 1905, a train took the curve at 53rd Street far too fast and a car fell to the street. Thirteen people died.',
    'Then the city needed the space. Blocks of homes came down for the Lincoln Tunnel, which opened in 1937, and the market was pushed out. The el closed in 1940. The last tracks in the street were gone in 1941. The bus terminal came in 1950.',
    'In 1959 some people tried to change the name to Clinton. It never really stuck. Today Ninth Avenue has food from almost everywhere, and the old factories have turned into glass apartment towers that most of the old neighbors could not afford.',
    'About the miniature: Ninth and Eleventh Avenues are really two long blocks apart. The factory and most stores are invented.'],
    views: [{ ll: [-73.9965, 40.7592], dist: 0.66, elev: 20, azim: 209, label: 'See it with both railroads', year: [1896.3, 1936, 1911.5] }, { ll: [-73.9965, 40.7592], dist: 0.66, elev: 20, azim: 209, label: 'See it today', year: [2006.2, 2027, 2020.5] }],
    timeline: [[1849, 'Trains on Eleventh Avenue'], [1881, 'The name in the newspaper'], [1905, 'The Ninth Avenue crash'], [1937, 'The Lincoln Tunnel'], [1940, 'The el closes'], [1950, 'The bus terminal'], [1959, '"Clinton"']] },
  palace: { title: 'Times Square, Broadway and the theater that went up', lon: -73.9848, lat: 40.7588, body: [
    'The Palace Theatre opened on March 24, 1913. It had 1,820 seats and it was the most important vaudeville house in America: singers, jugglers, comedians and dogs, one after the other. If you "played the Palace," you had made it. Movies took over in 1932. In 1966 it became a Broadway theater.',
    'A Broadway theater is not just a theater on Broadway. It is one with at least 500 seats, and there are 41 of them. Most are on the side streets.',
    'The statue is Father Francis Duffy, an army chaplain in World War I. The ticket booth behind him opened in 1973. In 2008 it got a new roof: 27 glowing red steps that anyone can sit on for free. In 2009 the city took Broadway away from the cars here and gave it to people with chairs.',
    'In 2022 something very strange happened to the Palace. The inside of the theater is a landmark, so nobody could tear it down. But the space at street level had become too valuable for a theater. So builders lifted the whole auditorium about 30 feet, on 34 posts, and put stores underneath. The lift took from January to April. The theater opened again on May 28, 2024.',
    'Under your feet are two subways side by side: the 1, 2 and 3 on the left, and the N, Q, R and W on the right.',
    'About the miniature: the old signs are invented, and so are the pictures on the screens.'],
    views: [{ ll: [-73.9848, 40.7586], dist: 0.55, elev: 16, azim: 209, label: 'See Times Square in 1978', year: [1964.8, 1995, 1978.5] }, { ll: [-73.9848, 40.7586], dist: 0.55, elev: 16, azim: 209, label: 'See it now, with the theater up in the air', year: [2022.4, 2027, 2024.5] }],
    timeline: [[1913, 'The Palace opens'], [1937, 'Father Duffy'], [1973, 'Half-price tickets'], [2008, 'The red steps'], [2009, 'No more cars on Broadway'], [2020, 'Every theater goes dark'], [2022, 'The Palace goes up']] },
});

MOMENTS.push(
  { t: 1882.35, id: 'exclusion', vig: 'clocked', dio: 'chinatown', boro: ['manhattan'], title: 'The law that said no', text: 'In May 1882 Congress passes a law to keep Chinese workers out of the United States, just because they are Chinese. It lasts 61 years. In 1900 the city has 7,028 Chinese men and only 142 Chinese women. Look at the theater: almost everyone in the seats is a man far from his family. The law ends in 1943. After 1965, families can come at last. Now look at the street.', ll: [-73.9981, 40.7144], dist: 0.42, elev: 14, azim: 205, noTags: true, quiet: true, hold: 35,
    clock: [[0, 1882.4], [5, 1890], [5.4, 1893.6], [13.6, 1901], [14.4, 1912], [17.6, 1943.9], [18.2, 1950.5], [21.6, 1965.8], [22, 1985.08], [32, 1985.14], [60, 1985.15]],
    path: [[2.2, 14, -120, 44, 0, 4, 6], [5.4, -18, -58, 14, -32, 0, 6], [9.5, -34, -34, 7, -32, 6, 4.4], [13.4, -40, -30, 6, -30, 8, 4], [17.4, -30, -66, 18, -40, 0, 10], [21.4, -40, -62, 14, -58, 0, 15], [25.4, 30, -36, 6, 14, -8, 3.4], [29.5, 4, -36, 4.6, 26, -10, 2.6], [34, 10, -100, 36, 0, 0, 6]],
    caps: [['1900: 7,028 men, 142 women', -32, -11, 14.4, 6.4, 13.2], ['1943: the law ends', -30, -11, 17, 15.4, 18], ['Families come at last', 24, -6, 13, 22.6, 28]] },
  { t: 1926.72, id: 'gennaro', vig: 'clocked', dio: 'mulberry', boro: ['manhattan'], title: 'The saint comes down Mulberry Street', text: 'It is September 1926. People from Naples hold a feast in the street for their saint, San Gennaro. They pin money to his ribbons, and it goes to poor neighbors. The feast lasts one day. Now it lasts eleven. But look at the store signs. Most Italian families moved away long ago, and Chinatown moved in. The party is still here.', ll: [-73.9983, 40.7180], dist: 0.4, elev: 11, azim: 110, light: 'dusk', noTags: true, quiet: true, hold: 32,
    clock: [[0, 1901], [6.4, 1925], [6.8, 1926.71], [18, 1926.74], [18.6, 1948.2], [23, 1984], [23.6, 2019.7], [60, 2019.71]],
    path: [[2.2, -6, -96, 30, 0, 0, 8], [6, -46, -24, 6, -24, 0, 3], [10.5, -52, -13, 3.4, -20, -4, 5], [14.5, -20, -20, 5, 0, -2, 5], [18, 10, -40, 11, 2, 6, 9], [22, 44, -30, 7, 58, 4, 5], [26.4, 30, -19, 4, 62, 2, 5], [31.5, 0, -92, 30, 0, 0, 8]],
    caps: [['Pushcarts, 1901', -40, -4, 6, 3, 6.2], ['The first feast, 1926', -30, -4, 13.4, 7.4, 13], ['1985: the signs change', 58, 5, 16, 19.6, 24], ['The feast, 2019', 48, -4, 13.4, 24.4, 28.6]] },
  { t: 1937.975, id: 'kitchen', vig: 'clocked', dio: 'hells', boro: ['manhattan'], title: 'Between two railroads', text: 'In Hell\'s Kitchen, freight trains run right down the middle of Eleventh Avenue, with a rider in front waving a red flag. On Ninth Avenue the el rattles past the bedroom windows, above a market lit by torches. In 1937 homes come down for the Lincoln Tunnel, and the market has to go. In 1940 the el closes. Then the street tracks go, and at last the factories.', ll: [-73.9965, 40.7592], dist: 0.66, elev: 17, azim: 209, noTags: true, quiet: true, hold: 37,
    clock: [[0, 1904], [20, 1935], [20.6, 1938], [25, 1940.2], [25.6, 1941.7], [29, 2002], [29.6, 2007], [60, 2020]],
    path: [[2.2, 10, -170, 62, 0, 6, 8], [6, -74, -34, 8, -86, 10, 3], [9.2, -76, 45, 4.8, -89, 8, 2.8], [11.2, -76, 43, 4.8, -89, 0, 3], [13.8, -58, -62, 17, -10, 0, 8], [16.4, 40, -46, 10, 80, 12, 8], [19.6, 62, -24, 4, 80, 14, 7], [23.6, 26, -44, 12, 26, 10, 5], [27, 40, -80, 26, 40, 6, 8], [30.5, -10, -90, 24, -30, 10, 30], [36.5, 0, -190, 66, 0, 6, 20]],
    caps: [['Eleventh Avenue', -86, 4, 9, 4.6, 11.6], ['The el, and Paddy\'s Market', 81, 2, 15, 14.6, 20], ['The Lincoln Tunnel, 1937', 26, 13, 13, 21.4, 25.4], ['Glass where the factory was', -36, 10, 60, 30, 35]] },
  { t: 2022.03, id: 'palace', vig: 'clocked', dio: 'palace', boro: ['manhattan'], title: 'They picked up a theater', text: 'The Palace opened in 1913, and every performer in America wanted to play here. The square changes around it: a priest in bronze, half-price tickets, red steps, a street without cars. By 2022 the ground floor is worth more than the show. But the theater is a landmark, and nobody may tear it down. So builders lift the whole thing 30 feet in the air and put stores underneath.', ll: [-73.9848, 40.7586], dist: 0.55, elev: 13, azim: 209, light: 'night', noTags: true, quiet: true, hold: 36,
    clock: [[0, 1913.3], [9, 1931], [9.6, 1938], [12, 1960], [12.4, 1974], [15.4, 1986], [15.8, 1997], [18, 2005], [18.4, 2009.6], [22.4, 2018.5], [22.8, 2022.0], [29.5, 2022.28], [30, 2024.5], [60, 2025]],
    path: [[2.2, 20, -170, 50, 6, 0, 18], [6, 52, -62, 16, 60, -10, 8], [9.4, 46, -44, 9, 66, -12, 6], [13, 4, -56, 7, 0, 0, 7], [18, -20, -62, 10, 0, 6, 10], [22, 10, -84, 16, 30, 0, 14], [26, 40, -92, 20, 58, -10, 14], [30, 30, -100, 26, 50, -8, 20], [35.5, 8, -190, 60, 4, 0, 40]],
    caps: [['The Palace, 1913', 58, -30, 28, 3.6, 9], ['Father Duffy, 1937', 0, -9, 9, 10, 12.4], ['Tickets for half price, 1973', 0, -1, 10, 12.9, 15.6], ['The red steps, 2008', 0, 8, 11, 18.8, 22], ['January to April 2022: going up', 58, -30, 36, 23.4, 29.6]] },
);

// ---------------- the World Trade Center, South Ferry, the whales, the reef ----------------
DIORAMAS.push(
  // origin at the Sphere, X uptown, seen from Church Street; true size
  { id: 'wtc', model: 'dio_wtc', xy: [-2.797, 0.688], rot: 61, k: 1, base: 0.026, stand: false, years: [1973.3, 2100], spot: 'wtc', labelDist: 2, clear: 1.01, front: 0.62, back: 0, wide: [0.14, 0.02],
    phases: [['tw_', 0, 2001.693], ['u1_', 0, 2001.693, 2018.68], ['ua_', 0, 2001.693, 2003.9], ['pi_', 2001.693, 2011.69], ['me_', 2011.69, 9999]],
    lanes: [[-88, 26, '', 0.02, -122, 122], [-60, 24, '', 0.02, -22, 122], [-28, 20, '', 0.02, -24, 122], [-6, 26, '', 0.02, -122, 122], [18, 18, '', 0.02, -122, 24], [82, 14, '', 0.02, -122, 122], [-90.4, 16, 'still', -6.8, -84, 84, 1973, 2001.692], [-90.4, 16, 'still', -6.8, -84, 84, 2018.68, 9999], [-90, 18, 'still', -20.2, -104, 104, 1973, 2001.692], [-90, 18, 'still', -20.2, -104, 104, 2003.9, 9999]],
    tags: [['South Tower', -63, -44, 430, 1973, 2001.692], ['North Tower', 63, 44, 480, 1973, 2001.692], ['The Sphere', 0, 0, 14, 1973, 2001.692], ['The empty ground', -63, -44, 10, 2001.693, 2011.69], ['The memorial, 2011', -63, -44, 12, 2011.69, 2100], ['The 1 train', -104, -100, -3], ['PATH trains to New Jersey', 96, -100, -15]] },
  // origin in front of the ferry terminal, X toward the west, the harbor at the back
  { id: 'southferry', model: 'dio_southferry', xy: [-2.79, -0.352], rot: 160, k: 1.2, base: 0.0324, stand: false, years: [1905.52, 2100], spot: 'southferry', labelDist: 1.8, clear: 1.03, front: 0.4, back: 0.04, wide: [0.05, 0.05],
    phases: [['ne_', 2009.2, 9999], ['nl_', 2009.2, 9999], ['f0_', 0, 1991.7], ['f1_', 2005.1, 9999]],
    lanes: [[-7, 26, '', 0.02, -66, 66], [1, 22, '', 0.02, -66, 66], [-22, 16, '', 0.02, -20, 20], [-24.4, 20, 'still', -24.35, -64, 64, 2009.2, 2012.8], [-24.4, 20, 'still', -24.35, -64, 64, 2017.5, 9999]],
    tags: [['The old loop, 1905', -40, -20, -4], ['The new station, 2009', 30, -30, -15, 2009.2, 2100], ['To the Staten Island Ferry', 0, 4, 29]] },
  // origin in the sea off Beach 116th Street, X toward the east, the beach at the back
  { id: 'whale', model: 'dio_whale', xy: [11.76, -15.45], rot: 20, k: 1.35, base: 0.0324, stand: false, years: [2010.5, 2100], spot: 'whale', labelDist: 1.9, clear: 1.03,
    tags: [['Humpback whale', 14, -13, 9], ['Menhaden', -58, -18, -3], ['Rockaway Beach and the A train', 40, 66, 28]] },
  // the reef is really far to the south; the block of sea stands at the edge of the map
  { id: 'reef', model: 'dio_reef', xy: [4.2, -19.1], rot: 10, k: 1.35, base: 0.0405, stand: false, years: [2001.6, 2100], spot: 'reef', labelDist: 2, clear: 1.03,
    phases: [['gr_', 2002.6, 9999], ['ss_', 2008.6, 9999]],
    tags: [['Redbirds, retired from the numbered lines', -30, -14, -17], ['The barge', 0, 13, 9, 2001.6, 2003.9], ['The barge', 0, 13, 9, 2008.2, 2010.31], ['Stainless steel cars: these fell apart', 66, -10, -18, 2008.6, 2100]] },
);

Object.assign(SPOTS, {
  wtc: { title: 'The World Trade Center', lon: -74.0131, lat: 40.7113, body: [
    'Before 1966 this was Radio Row, blocks of small electronics stores. The stores were forced out, and by 1973 two towers of 110 floors stood here, for a short time the tallest buildings in the world. PATH trains to New Jersey ran deep underneath, and the subway ran above them.',
    'On the morning of September 11, 2001, a bright, clear Tuesday, terrorists crashed two hijacked airplanes into the towers. The first hit at 8:46. The South Tower fell at 9:59, the North Tower at 10:28. More than 2,600 people were killed here, and 2,977 in New York, Washington and Pennsylvania together. They came from more than 90 countries. 343 of them were firefighters.',
    'Most of the people below the places where the planes hit got out. Train crews helped. At 8:55 a PATH train from Newark stopped only to pick people up. At 9:10 an empty train came back for the last dozen people in the station. The station was destroyed soon after. In 2003 the first train into the new one was that same train.',
    'The 1 line was buried under the buildings. Trains ran through again in September 2002, but without stopping. The Cortlandt Street station opened again on September 8, 2018, seventeen years later.',
    'The memorial opened on September 11, 2011. Two pools fill the footprints of the towers, with the names of the dead cut into bronze around the edges. Every September 11, two beams made of 88 searchlights shine into the sky. When too many birds get caught in the light, the beams are turned off for twenty minutes so the birds can fly on.',
    'About the miniature: it is the true size of the towers. The trains have been moved toward you so that you can see them. The low buildings around the plaza are left out, and the beams really stand a few blocks to the south.'],
    views: [{ ll: [-74.0129, 40.7112], dist: 1.35, elev: 11, azim: 119, label: 'See it in 1995', year: [1973.4, 2001.6, 1995.5] }, { ll: [-74.0129, 40.7112], dist: 0.55, elev: 26, azim: 119, label: 'See the memorial', year: [2011.7, 2027, 2020.5] }],
    timeline: [[1966, 'Radio Row is cleared'], [1973, 'The Twin Towers'], [2001, 'September 11'], [2002, 'The 1 train runs again'], [2003, 'PATH comes back'], [2011, 'The memorial'], [2018, 'Cortlandt Street opens again']] },
  southferry: { title: 'South Ferry and Hurricane Sandy', lon: -74.0131, lat: 40.7016, body: [
    'The first South Ferry station, from 1905, was built on a loop so tight that there were big gaps between the train and the platform. Metal plates slid out to fill them. Only the first five cars of a train could open their doors.',
    'On March 16, 2009, a new station opened deep below it. It cost $530 million and could take a whole train.',
    'Three and a half years later, on October 29, 2012, Hurricane Sandy pushed the harbor into the city. The water at the Battery stood more than 14 feet above low tide, higher than ever measured. It poured down the stairs and filled the new station, 80 feet deep. Eight subway tunnels under the rivers flooded too.',
    'Just before 8:30 that night, there was a blue-green flash at the power plant on East 14th Street. Manhattan below 39th Street went dark, and most of it stayed dark for days, until the evening of November 3.',
    'Sandy killed 43 people in New York City, most of them on Staten Island. In Breezy Point a fire in the flooded streets destroyed more than 100 homes.',
    'The old loop station was put back to work in April 2013. The new one was repaired for $345 million and opened again on June 27, 2017.',
    'About the miniature: the two stations have been straightened a little and moved in front of the ferry terminal.'],
    views: [{ ll: [-74.0131, 40.7017], dist: 0.42, elev: 8, azim: 20, label: 'See the two stations', year: [2009.3, 2012.8, 2010.5] }, { ll: [-74.0131, 40.7017], dist: 0.42, elev: 8, azim: 20, label: 'See the station under water', year: [2012.83, 2012.86, 2012.84] }],
    timeline: [[1905, 'The loop'], [2009, 'The new station'], [2012, 'Sandy'], [2013, 'The loop comes back'], [2017, 'The new station, again']] },
  whale: { title: 'The whales came back', lon: -73.8405, lat: 40.5655, body: [
    'You can take the A train to see a whale. Get off at Rockaway Beach in summer, look at the water, and wait.',
    'For most of the 20th century there was not much to see. The harbor was full of sewage and factory waste, and whales had been hunted almost to nothing. Laws in the 1970s changed that. The water got cleaner, and tiny plants and animals came back. They fed the menhaden, small oily fish that swim in huge schools. Humpback whales love menhaden.',
    'In 2011 the volunteers of Gotham Whale recorded five humpbacks around New York City. In 2018 there were 272 sightings.',
    'It is not only good news. This is one of the busiest ports in the country, and ships hit whales. Many of the dead whales that scientists examine have been struck by a ship or caught in fishing gear.',
    'About the miniature: whales do not jump on a schedule. Everything here is squeezed close together.'],
    views: [{ ll: [-73.8405, 40.5662], dist: 0.44, elev: 10, azim: 160, label: 'Watch the whales', year: [2010.6, 2027, 2018.6] }],
    timeline: [[1972, 'The Clean Water Act'], [2011, 'Five humpbacks'], [2018, '272 sightings']] },
  reef: { title: 'Where old subway cars go to live', lon: -73.9302, lat: 40.5329, body: [
    'What do you do with 2,580 worn-out subway cars? From 2001 to 2010 New York put them on barges and pushed them into the Atlantic Ocean, so that fish could move in.',
    'First the cars were cleaned and stripped down to the shell. The first ones were Redbirds, the dark red cars of the numbered lines. 1,269 of them went down between 2001 and 2003. They are made of strong carbon steel, and they work. Mussels, sponges and corals grow on them, and sea bass and flounder live inside. Off Delaware, one study found 400 times more food on each square foot of the reef than on bare sand.',
    'Then came 1,311 stainless steel cars, from 2008 to 2010. These were a mistake in some places. New Jersey sank 48 of them off Atlantic City in April 2008. Within months, 46 had fallen apart. New Jersey stopped, and in 2010 the whole program ended.',
    'It saved the city about $30 million. So was it recycling, or was it dumping? It depends a lot on which cars you look at.',
    'About the miniature: this block of sea is on the wrong part of the map. The real reefs are farther south, off New Jersey, Delaware, Maryland, Virginia, South Carolina and Georgia. The most famous one, Redbird Reef, is 16 miles off the coast of Delaware, under 80 feet of water.'],
    views: [{ ll: [-73.93, 40.5335], dist: 0.46, elev: 7, azim: 170, label: 'See the first cars go down', year: [2001.7, 2003.8, 2002.6] }, { ll: [-73.93, 40.5335], dist: 0.46, elev: 7, azim: 170, label: 'See the reef today', year: [2010.4, 2027, 2020.5] }],
    timeline: [[2001, 'The first Redbirds'], [2003, '1,269 cars'], [2008, 'Stainless steel cars'], [2010, 'The program ends']] },
});

MOMENTS.push(
  { t: 2001.6922, id: 'sept11', vig: 'clocked', dio: 'wtc', boro: ['manhattan'], title: 'A blue Tuesday morning', text: 'September 11, 2001, a quarter to nine. The sky is bright blue. People come up from the trains and buy their coffee. We stop the clock here. A minute later the first plane hits. By 10:28 both towers are gone, and 2,977 people have been killed here, in Washington and in Pennsylvania. 343 of them are firefighters, who went up while everyone else was coming down. Every September, two beams of light stand in the dark.', ll: [-74.0129, 40.7112], dist: 1.0, elev: 14, azim: 119, light: 'day', blue: 1, far: true, noTags: true, quiet: true, hold: 44, tall: { 35: [35, 0, -260, 62, -4, 0, 10], 39: [39, 0, -480, 110, 0, 0, 60], 43.4: [43.4, 0, -760, 170, 0, 0, 110] }, stopAt: 15, goAt: 26, nightAt: 25.4,
    clock: [[0, 2001.6921], [28.2, 2001.6925], [28.4, 2011.7], [44, 2026.7], [80, 2026.7]],
    path: [[2.2, 40, -560, 170, 0, 0, 170], [6, 24, -150, 5, 4, -40, -5], [9.5, 4, -99, 3.2, 2, 0, 9], [13, 2, -80, 2.4, 2, 0, 8], [18, -2, -61, 2.2, 6, 0, 10], [21, -2, -58, 2.2, 8, 6, 80], [25.6, -3, -60, 2.6, 2, 10, 260], [28.6, -4, -86, 14, 0, 10, 330], [32, -8, -152, 40, -62, -40, -14], [35, -14, -240, 62, -70, -10, 24], [39, -20, -430, 110, -84, 0, 130], [43.4, -30, -680, 170, -120, 0, 220]],
    caps: [['Coming up from the trains', 14, -88, 4, 5.4, 9.4], ['8:45 a.m.', 0, 0, 15, 9.8, 14.8], ['We stop the clock here', 0, 0, 15, 15.4, 22], ['Every September 11', 0, 0, 60, 32, 42]] },
  { t: 2012.826, id: 'sandy', vig: 'sandy', dio: 'southferry', boro: ['manhattan'], title: 'The night the lights went out', text: 'October 29, 2012. Hurricane Sandy pushes the ocean into New York Harbor. Just before 8:30 at night there is a flash at the power plant on 14th Street, and Manhattan goes dark below 39th Street. At the bottom of the island the water comes over the sea wall, down the stairs, and into a subway station that is only three years old. It fills to the ceiling. Most of the lights stay off for days.', ll: [-73.9950, 40.7200], dist: 5.2, elev: 22, azim: 118, light: 'night', rain: 0.75, noTags: true, quiet: true, hold: 37,
    marks: [['A flash on 14th Street', -73.9737, 40.7275, 0.32, 7.8, 11], ['Dark below 39th Street', -73.9930, 40.7230, 0.42, 11.4, 15.4, 'big'], ['Midtown still has power', -73.9800, 40.7570, 0.62, 11.8, 15.4]],
    path: [[19.4, 14, -124, 8, -8, -20, -14], [23, -30, -72, -3, -43, -24, -11], [27, -8, -78, -11, -16, -24, -21], [31, 18, -86, -8, 2, -20, -19], [36.4, 10, -190, 36, -24, 0, -14]],
    caps: [['The harbor comes down the stairs', -34, -28, 3, 20.4, 25], ['The new station: 80 feet of water', 6, -32, -14.6, 25.6, 32]] },
  { t: 2018.6, id: 'whales', vig: 'whales', dio: 'whale', boro: ['queens'], title: 'Take the A train to the whales', text: 'In 2011, whale watchers counted five humpback whales around New York City. In 2018 they saw whales 272 times. The water is cleaner now. Clean water brings back the menhaden, small silver fish that swim in giant schools, and the whales come to eat them. You can sometimes see them from the beach at the end of the A train. The big danger is ships.', ll: [-73.8405, 40.5662], dist: 0.44, elev: 9, azim: 160, light: 'day', noTags: true, quiet: true, hold: 30,
    path: [[2.2, 10, -150, 26, 0, 0, 0], [6, 34, -62, -5, 16, -12, -7], [8.6, 40, -56, 4, 16, -12, 2], [12, 30, -58, 6, 10, -12, 1], [16, -40, -58, -4, -30, 0, -4], [20, -14, -58, -8, 10, -12, -6], [23.8, 2, -62, 4, 14, -12, 2], [29.4, 20, -150, 34, 0, 10, 0]],
    caps: [['Menhaden', 18, -13, -1.6, 4.4, 7.4], ['Lunch', 14, -13, 10, 8.4, 11], ['A mother and her calf', -30, 11, 3, 14, 18.6]] },
  { t: 2001.645, id: 'reef', vig: 'clocked', dio: 'reef', title: 'The last stop of the Redbirds', text: 'These dark red cars carried people on the numbered lines for about 40 years. Now they are scrubbed, stripped and pushed into the Atlantic, off Delaware and other states, for fish to live in. It works: mussels, sponges and sea bass move in. Later the city sinks stainless steel cars as well. Off New Jersey, 46 of the first 48 fall apart within months. In 2010 the program ends.', ll: [-73.93, 40.5335], dist: 0.46, elev: 7, azim: 170, light: 'day', noTags: true, quiet: true, hold: 35,
    clock: [[0, 2001.65], [16, 2002.4], [17, 2004], [23.6, 2007.6], [24.2, 2008.7], [28, 2010.2], [60, 2024]],
    path: [[2.2, 20, -170, 24, 0, 0, -6], [6, 40, -50, 14, 8, 10, 1], [9.4, 34, -60, 2, 10, -4, -3], [13.6, 36, -68, -14, 10, -22, -18], [18, -14, -66, -16, -34, -14, -20], [22.4, -44, -56, -17, -30, -14, -20], [27, 44, -58, -14, 64, -8, -22], [30, 20, -64, -12, 0, -14, -19], [34.4, 10, -160, 14, 0, 0, -8]],
    caps: [['2,580 cars in ten years', -10, 13, 7, 4, 8], ['New neighbors', -34, -14, -16, 18, 23], ['Stainless steel: gone in months', 66, -8, -18, 25, 29]] },
);
