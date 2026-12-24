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
  { t: 1847.02, id: 'poewinter', boro: ['bronx'], vig: 'clocked', dio: 'poe', title: 'A lamp in the window', text: 'Edgar Allan Poe has rented this tiny farmhouse in Fordham because he hopes country air will cure his wife, Virginia. It does not. She dies here in January 1847. He stays, and writes "Annabel Lee." At night he can hear the church bells from the college, and people say they gave him another poem, "The Bells." The village is gone now, but the cottage is still here, in a park of its own.', ll: [-73.8944, 40.8653], dist: 0.44, elev: 13, azim: 208, light: 'night', snow: 0.8, noTags: true, quiet: true, hold: 27,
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
