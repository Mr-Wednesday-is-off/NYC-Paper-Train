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
  { id: 'harlem', model: 'dio_harlem', xy: [2.53, 11.645], rot: -29, k: 1.35, base: 0.0169, stand: false, years: [1934.0, 2100], spot: 'harlem', labelDist: 2.1, clear: 1.03, front: 0.18, wide: [0.03, 0.03],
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
