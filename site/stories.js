// Stories, spotlights ("big pushes") and moments. Loaded after content.js; extends it.
// Facts checked against Wikipedia (Broadway, Commissioners' Plan, Seneca Village, Central Park,
// Robert Moses, Cross Bronx Expressway, Death Avenue) and the app's existing sourced text.

// Broadway's whole length in the model's km grid (from the stations under it), south to north.
const BROADWAY_KM = [[-2.875, -0.02], [-2.689, 0.284], [-2.49, 0.596], [-2.277, 0.919], [-1.838, 1.612], [-1.494, 2.145],
  [-1.054, 2.81], [-0.953, 3.019], [-0.877, 3.419], [-0.788, 4.029], [-0.733, 4.494], [-0.658, 4.95], [-0.565, 5.672],
  [-0.422, 5.993], [-0.16, 7.003], [-0.194, 7.603], [-0.166, 8.152], [0.007, 8.761], [0.319, 9.284], [0.648, 9.869],
  [0.981, 10.483], [1.333, 11.09], [1.325, 11.41], [1.825, 12.273], [2.501, 13.491], [2.963, 14.322], [3.916, 16.039],
  [4.269, 16.674], [4.596, 17.262], [5.163, 17.716], [5.462, 18.252], [5.99, 18.82], [6.343, 19.296], [6.678, 19.941],
  [6.86, 20.43], [7.09, 22.09]];

Object.assign(SPOTS, {
  broadway: {
    title: 'Broadway: the road older than the grid', lon: -73.9897, lat: 40.7411,
    body: [
      'Broadway began as the Wickquasgeck trail, a path the Lenape used to travel the length of the island. The Dutch made it their main road; in 1642 David de Vries wrote of "the Wickquasgeck Road over which the Indians passed daily." The Dutch called it the Heeren Wegh, the Gentlemen\'s Way. The English renamed it Broadway because it was unusually wide.',
      'When the Commissioners\' Plan of 1811 laid its grid over the island, Broadway wasn\'t part of it. It was already there, so it stayed, and it still runs on its old diagonal across the straight streets. Farther north it followed Bloomingdale Road (opened 1703), which was widened into "The Boulevard" in 1868. On February 14, 1899, the name Broadway was given to the whole route.',
      'Everywhere Broadway slices across an avenue it leaves an odd-shaped open space, and New York turned them into its famous squares: Union Square (14th St), Madison Square with the Flatiron Building (23rd), Herald Square (34th), Times Square (42nd–47th) and Columbus Circle (59th).',
      'It runs about 13 miles through Manhattan, 2 through the Bronx and 18 more through Westchester. By the 1890s electric lights lined it from 23rd to 34th Street, and by 1902 people were calling it the "Great White Way." The stretch from Bowling Green to City Hall is the Canyon of Heroes, the ticker-tape parade route. Subways run beneath long stretches of it.',
    ],
    timeline: [[1642, 'Wickquasgeck Road recorded'], [1703, 'Bloomingdale Road opens'], [1811, 'Grid ignores Broadway'], [1868, 'The Boulevard'], [1899, 'One name: Broadway'], [1904, 'Subway opens under it']],
  },
  cp: {
    title: 'Central Park, and the village it replaced', lon: -73.9665, lat: 40.782,
    body: [
      'On September 27, 1825, Andrew Williams, a 25-year-old African American shoe shiner, bought three lots near today\'s 85th Street and Central Park West for $125. Epiphany Davis, a trustee of the AME Zion church, bought twelve more for $578. It was the beginning of Seneca Village, Manhattan\'s first prominent community of Black property owners.',
      'By 1855 about 225 people lived there in 52 houses, with three churches, a school (Colored School No. 3) and three cemeteries. About a third of residents were Irish immigrants by then. In 1850 more than half of Black residents owned property, five times the rate for the city as a whole. That mattered: New York only let Black men vote if they owned $250 in property. Of about 100 Black voters in the whole city in 1845, 10 lived here.',
      'The Central Park Act passed in July 1853. The city took the land by eminent domain, and on October 1, 1857, officials reported the last holdouts removed. Owners got about $700 on average; Andrew Williams received $2,335 for his house and lots (he had asked for $3,500). Hundreds of other people lived on the land too, many of them poor Irish and German immigrants with small farms and pigs. Renters and squatters got nothing. About 1,600 people in all were evicted. Few records say where they went.',
      'Frederick Law Olmsted and Calvert Vaux\'s Greensward Plan beat 32 other entries in 1858. More than 20,000 people worked on the park. They hauled out about five million cubic feet of soil and rock, and blasting used more gunpowder than the Battle of Gettysburg. The Lake opened to ice skaters in December 1858, the park reached 110th Street in 1863, and it was finished in 1876.',
      'The park pulled the city north: mansions rose on Fifth Avenue, and apartment houses like the Dakota (1884) appeared on Central Park West, soon followed by the els on Ninth (Columbus) and Third Avenues. The old rectangular reservoir inside the park was drained in the 1930s and became the Great Lawn (1936).',
      'Archaeologists dug up the site of one Seneca Village family\'s home in 2011. Today signs in the park, near 85th Street and Central Park West, tell the village\'s story.',
    ],
    timeline: [[1825, 'Seneca Village founded'], [1853, 'Central Park Act'], [1857, 'Residents removed; construction begins'], [1858, 'Greensward Plan chosen; skaters on the Lake'], [1863, 'Park reaches 110th Street'], [1876, 'Park finished'], [1936, 'Great Lawn opens on the old reservoir'], [2011, 'Archaeological dig at Seneca Village']],
  },
  moses: {
    title: 'Robert Moses and the Bronx', lon: -73.885, lat: 40.842,
    body: [
      'Robert Moses was never elected to anything, yet from 1934 to 1968 he shaped New York more than any mayor. He held as many as 12 official titles at once. His power base was the Triborough Bridge Authority, whose tolls paid for more bridges and highways. He built 13 bridges, 416 miles of parkways and 658 playgrounds.',
      'He built for cars. Critics say his expressways took the place of planned subway lines and starved transit for decades. Robert Caro estimated that his projects displaced around 250,000 people.',
      'The Cross Bronx Expressway was his. Built from 1948 to 1963 at a cost of about $128 million, it cut across the borough through Tremont, West Farms and the Grand Concourse area. In East Tremont, Caro reported, about 1,530 families lost their homes in a single mile. Residents found an alternative route two blocks south, along the edge of Crotona Park, that would have taken park land instead of apartment buildings. Moses kept his route.',
      'Neighborhoods along the expressway declined in the decades that followed. Today nearly 180,000 vehicles a day use it, and the Bronx\'s asthma rate is about three times the national average. Since 2024 the city and state have been meeting with residents about reconnecting the neighborhoods it split.',
      'Moses\'s power ended on March 1, 1968, when the Triborough Authority was folded into the new MTA.',
    ],
    timeline: [[1934, 'Becomes Parks Commissioner'], [1936, 'Triborough Bridge'], [1948, 'Cross Bronx construction begins'], [1955, 'First long section opens'], [1963, 'Cross Bronx completed'], [1968, 'Out of power']],
  },
  les: {
    title: 'The Lower East Side, around 1900', lon: -73.99, lat: 40.7184,
    view: { label: 'See the street in 1900', ll: [-73.9887, 40.7182], dist: 1.25, elev: 26, azim: 205, year: [1880, 1931, 1900.5] },
    body: [
      'By 1900 the blocks east of the Bowery were packed with tenements: five- and six-storey brick buildings where families crowded into small apartments above street-level shops. Most newcomers were Eastern European Jews; Italians, Greeks, Hungarians, Poles, Romanians, Russians, Slovaks and Ukrainians lived here too, often in their own enclaves.',
      'Orchard Street was a market street, with pushcart vendors along the curbs and storefronts below the apartments. One block west, the Second Avenue El ran above Allen Street from 1880. The street was so narrow then that the el blocked out most of its light.',
      'Laws tried to bring in light and air. An 1867 law required fire escapes, the iron balconies on the fronts. An 1879 law required every room to have a window facing fresh air rather than an inner hallway; the narrow air shafts built to meet it proved unsanitary. Jacob Riis\'s photographs in How the Other Half Lives (1890) shocked readers, and the Tenement House Act of 1901 required new buildings to have outward-facing windows in every room, an open courtyard, ventilation and indoor toilets.',
      '97 Orchard Street was built in 1863 by Lukas Glockner, a Prussian-born immigrant, and housed families until 1935, when the landlord evicted the residents, boarded the upper windows and sealed the upper floors, leaving only the shops open. The Tenement Museum, founded there in 1988 by Ruth J. Abram and Anita Jacobson, estimates that about 15,000 people from more than 20 nations lived in its two buildings over the years.',
      'Allen Street was widened in the early 1930s by tearing down the buildings on its east side, the block you see between the el and the yards. The el itself came down in 1942.',
      'The miniature is an illustration, not a survey: its tenements are typical of the period, not portraits of particular buildings.',
    ],
    timeline: [[1863, '97 Orchard Street built'], [1867, 'Fire escapes required'], [1879, 'A window in every room required'], [1880, 'Second Avenue El opens over Allen Street'], [1890, 'How the Other Half Lives'], [1901, 'Tenement House Act'], [1935, '97 Orchard Street sealed'], [1942, 'The el comes down'], [1988, 'Tenement Museum founded']],
  },
  deathave: {
    title: 'Death Avenue and the West Side cowboys', lon: -74.0045, lat: 40.752,
    body: [
      'In 1847 the city let the New York Central Railroad lay freight tracks right down Tenth and Eleventh Avenues, at street level. Trains hauling coal, milk and beef rolled through Chelsea and Hell\'s Kitchen past children, wagons and people on foot.',
      'People called it "Death Avenue." One group counted 548 deaths and 1,574 injuries along Eleventh Avenue by 1910.',
      'To make it safer, the railroad hired the "West Side cowboys": men on horseback who rode ahead of each train waving a red flag to clear the street.',
      'In 1929 the city, the state and the railroad agreed on the West Side Improvement, a $150 million project that removed 105 street crossings. Its centerpiece was an elevated freight line that ran right through buildings: the High Line, opened in 1934. The last street-level track came off Eleventh Avenue in 1941. The trains stopped in 1980, and the old viaduct became the High Line park in 2009.',
    ],
    timeline: [[1847, 'Street tracks allowed'], [1929, 'West Side Improvement agreed'], [1934, 'High Line opens'], [1941, 'Last street track removed'], [2009, 'High Line park']],
  },
});

EVENTS.push(
  [1642, '', 'city', 'The Wickquasgeck Road', 'David de Vries writes of "the Wickquasgeck Road over which the Indians passed daily." It will become Broadway.', -74.0112, 40.7074],
  [1703, '', 'city', 'Bloomingdale Road opens', 'A country road up the West Side; much of it later becomes Broadway.', -73.982, 40.775],
  [1847, '', 'transit', 'Freight trains on Tenth and Eleventh Avenues', 'The New York Central gets permission to run street-level freight down the West Side, soon nicknamed "Death Avenue."', -74.0045, 40.752],
  [1858, '1858-12', 'park', 'Skaters on the Lake', 'The Lake is the first part of Central Park to open, to ice skaters in December 1858.', -73.971, 40.776],
  [1899, '1899-02-14', 'city', 'All of it is Broadway', 'The name Broadway is given to the whole route, including Bloomingdale Road and the Boulevard.', -73.9817, 40.7784],
  [1902, '1902-02-03', 'city', 'The Great White Way', 'A newspaper headline names Broadway\'s blaze of electric signs "the Great White Way."', -73.9878, 40.7496],
  [1948, '', 'city', 'Cross Bronx Expressway begins', 'Robert Moses\'s expressway starts cutting across the Bronx; it takes until 1963 to finish.', -73.89, 40.84],
  [1934, '', 'transit', 'The High Line opens', 'An elevated freight line lifts trains off the West Side\'s streets.', -74.0048, 40.748],
  [1963, '', 'city', 'Cross Bronx Expressway completed', 'The final piece opens with the Alexander Hamilton Bridge over the Harlem River.', -73.93, 40.846],
);
// City Hall station: the first subway's showpiece
Object.assign(SPOTS.cityhall, {
  title: 'City Hall station: the first subway\'s showpiece',
  view: { label: 'See the station in 1904', ll: [-74.0066, 40.7128], dist: 0.75, elev: 30, azim: 200, year: [1904.82, 2027, 1904.85] },
  body: [
    'The first subway began and ended here, on a loop of track under City Hall Park. City Hall station opened with the line on October 27, 1904. Ceremonies began at 1 p.m., and at 2:34 p.m. the first train left the station with Mayor George B. McClellan Jr. at the controls. More than 15,000 people had passes for the first rides; 27,000 rode free until 6 p.m., and another 125,000 paid to ride in the next six hours.',
    'It was the line\'s showpiece. Heins & LaFarge were the architects, and Rafael Guastavino covered the roof with twelve tiled vaults: white tile with green and brown borders. Twelve nickel-finished chandeliers hang from the vaults, and three of them once let in daylight through leaded-glass skylights. It is the only one of the original stations in the Romanesque Revival style.',
    'Its single track runs along a curved platform 240 feet long, built for five-car trains. Because the platform curves and the cars are straight, there was a two-foot gap between the train doors and the platform edge.',
    'That was its undoing. The city wanted ten-car trains, and the Brooklyn Bridge station, about 600 feet away, was far busier: in its last year City Hall had 255,000 riders, against 14 million at Brooklyn Bridge. It closed on December 31, 1945.',
    'The station is still there. 6 trains use the loop to turn around, so riders who stay on past Brooklyn Bridge can glimpse the platform, and the New York Transit Museum has run tours.',
    'The miniature cuts the ground away so you can see in. It shows the inner half of the vaults; the stairway and kiosk are placed for clarity, not exactly where they stood.',
  ],
  timeline: [[1904, 'Opens with the first subway (October 27)'], [1945, 'Closes (December 31)'], [1979, 'Transit Museum tour for the 75th anniversary'], [2026, '6 trains still loop through']],
});
EVENTS.push(
  [1945, '1945-12-31', 'transit', 'City Hall station closes', 'Its curved platform is too short for ten-car trains. 6 trains still loop through it today.', -74.0071, 40.7123],
);

// The High Line, from freight line to park
SPOTS.ellis = {
  title: 'Ellis Island', lon: -74.0402, lat: 40.6987,
  views: [{ label: 'See the island on its busiest day, 1907', ll: [-74.0394, 40.6989], dist: 0.6, elev: 19, azim: 222, year: [1900.97, 1914.5, 1907.29] },
    { label: 'Open the front and look into the great hall', ll: [-74.0396, 40.69905], up: 0.02, dist: 0.15, elev: 15, azim: 224, year: [1900.97, 1914.5, 1907.29] },
    { label: 'Watch families walk up from the barges', ll: [-74.0394, 40.6987], dist: 0.17, elev: 22, azim: 196, year: [1900.97, 1914.5, 1907.29] },
    { label: 'See it empty, with the ferry sunk at its dock, 1970', ll: [-74.0400, 40.6988], dist: 0.42, elev: 21, azim: 236, year: [1968.7, 1984.9, 1970.5] },
    { label: 'Visit the museum today', ll: [-74.0394, 40.6989], dist: 0.55, elev: 19, azim: 222, year: [1990.7, 2027, 2025.5] }],
  body: [
    'About 12 million people came through Ellis Island on their way to a new life in America. The first, on January 1, 1892, was Annie Moore, a teenager from Ireland, traveling with her two younger brothers. That first station was built of wood and burned down in 1897. The brick one in this miniature opened on December 17, 1900.',
    'Passengers with first- and second-class tickets were checked on their ship and could walk straight off. Everyone who had crossed in steerage, the cheap crowded space near the bottom of the ship, was put on a barge and brought here.',
    'Newcomers left their bags downstairs and climbed to the Registry Room, 200 feet long and 100 feet wide. Doctors marked anyone who looked sick with a letter in chalk. Then inspectors asked for each person\'s name, home town and job, and how much money they had. If all was well it took three to five hours. About two people in a hundred were sent back.',
    'People often say names were changed here. They weren\'t: inspectors checked names against lists that had been written before the ships left Europe. Most families who changed their names did it later, on their own.',
    'In July 1916 German agents blew up a huge store of ammunition across the water in New Jersey. The blast shattered windows here and wrecked the ceiling of the hall. The new one, finished in 1918, is made of thin tiles, by the same Guastavino company that built the ceiling of City Hall subway station.',
    'New laws in the 1920s let far fewer people in. The island closed in November 1954. The little ferry that had made the trip to Manhattan for fifty years stayed tied to its dock until it sank there in a storm in August 1968. Weeds grew through the buildings. After a big restoration it opened as a museum in September 1990.',
    'So is it in New York or New Jersey? Both. The original island is New York, and the parts made later with landfill are New Jersey. The Supreme Court decided that in 1998.',
    'About the miniature: come close and the front swings open like a doll\'s house. The building, slip, hospital and powerhouse are about where they belong, but the hospital side is squeezed and part of it is left out. The people are made up.',
  ],
  timeline: [[1892, 'The first station opens; Annie Moore is first in line'], [1897, 'It burns down'], [1900, 'The brick building opens'], [1907, 'Busiest year: over a million people'], [1916, 'An explosion wrecks the ceiling'], [1924, 'New laws cut immigration sharply'], [1954, 'The island closes'], [1968, 'The ferry sinks at its dock'], [1990, 'A museum opens']],
};

SPOTS.fair = {
  title: 'The 1939 World\'s Fair', lon: -73.8441, lat: 40.7473,
  views: [{ label: 'See the whole fair', ll: [-73.8446, 40.7466], dist: 0.72, elev: 20, azim: 164, year: [1939.33, 1940.8, 1939.5] },
    { label: 'Open the Perisphere and look inside', ll: [-73.8448, 40.7466], up: 0.02, dist: 0.165, elev: 31, azim: 168, year: [1939.33, 1940.8, 1939.5] },
    { label: 'Lift the roof off Futurama', ll: [-73.8470, 40.7457], up: 0.004, dist: 0.2, elev: 36, azim: 150, year: [1939.33, 1940.8, 1939.5] },
    { label: 'Watch trains arrive on the lost subway line', ll: [-73.8424, 40.7468], dist: 0.24, elev: 15, azim: 150, year: [1939.33, 1939.83, 1939.5] },
    { label: 'See the biggest steam engine, running on rollers', ll: [-73.8453, 40.7457], dist: 0.15, elev: 12, azim: 158, year: [1939.33, 1940.8, 1939.5] },
    { label: 'See the fountains at night', light: 'night', ll: [-73.8436, 40.7469], dist: 0.5, elev: 17, azim: 170, year: [1939.33, 1940.8, 1939.5] },
    { label: 'Watch it go up on the ash dump, 1938', ll: [-73.8446, 40.7466], dist: 0.72, elev: 20, azim: 164, year: [1937.8, 1939.2, 1938.45] }],
  body: [
    'This part of Queens was a giant dump for ashes from the city\'s coal furnaces. Crews working day and night leveled it, and in 1939 it became the World\'s Fair, "The World of Tomorrow": 1,202 acres, about 375 buildings, and just over 45 million visits in two summers.',
    'Its symbols were the Trylon, a white spike 610 feet tall, and the Perisphere, a white ball 180 feet across. An escalator carried people up into the ball. Inside, they stood on turning balcony rings and looked down on Democracity, a model town of the future. They walked out down the Helicline, a ramp 950 feet long.',
    'The longest lines were for Futurama. People rode in moving chairs over a model of America in 1960, with half a million tiny buildings, a million trees, and highways with fourteen lanes. General Motors, which makes cars, paid for it. A lot of those highways got built, and some of them went straight through people\'s neighborhoods.',
    'The city built a whole subway line just for the fair. The World\'s Fair Railroad ran on a wooden trestle over the marsh, and a ride cost a dime when other subway rides cost a nickel. The last train left at 5 a.m. on October 28, 1940, and a few months later the line was torn down. The Van Wyck Expressway runs along much of the same path now. Look for it in Transit view, in 1939 and 1940.',
    'The railroads showed off the S1, the longest steam engine of its kind ever built: 140 feet with its tender. It stood on rollers and ran at 60 miles an hour all day long without going anywhere.',
    'On opening night Albert Einstein gave a short talk about cosmic rays, then threw a switch to light up the Trylon and the fair. It caused a short circuit, and the whole place went dark for a while.',
    'Four months after the fair opened, World War II began in Europe. Some of the countries with pavilions here were invaded, and many of their workers could not go home. The fair closed in October 1940 and nearly all of it was torn down. The Parachute Jump moved to Coney Island, where it still stands. The Unisphere, from the 1964 fair, stands where the Perisphere was. And a time capsule is still buried in the park, to be opened in the year 6939.',
    'About the miniature: the fair is squeezed to a small part of its real size. The Trylon, Perisphere and ramp are the right size, but the avenues are much shorter, the subway station really stood farther south-east, and most of the smaller pavilions are made up in the style of the fair.',
  ],
  timeline: [[1936, 'Work starts on the ash dump'], [1939, 'The fair opens on April 30'], [1939, 'War begins in Europe in September'], [1940, 'The fair closes on October 27'], [1941, 'The subway line is torn down'], [1964, 'A second World\'s Fair, on the same spot']],
};

SPOTS.dutch = {
  title: 'New Amsterdam in 1660', lon: -74.0118, lat: 40.7041,
  views: [{ label: 'See the whole town from the East River', ll: [-74.0112, 40.7042], dist: 0.8, elev: 19, azim: 150, year: [1655.1, 1698.9, 1660.5] },
    { label: 'Look into the fort, with the windmill behind', ll: [-74.0131, 40.7038], dist: 0.24, elev: 21, azim: 152, year: [1655.1, 1663.5, 1660.5] },
    { label: 'Follow the canal, where Broad Street is now', ll: [-74.0113, 40.7038], dist: 0.2, elev: 17, azim: 138, year: [1655.1, 1676.4, 1660.5] },
    { label: 'Walk along the wall to Wall Street', ll: [-74.0099, 40.7053], dist: 0.26, elev: 17, azim: 116, year: [1655.1, 1698.9, 1660.5] },
    { label: 'See it by candlelight', light: 'night', ll: [-74.0114, 40.704], dist: 0.42, elev: 15, azim: 146, year: [1655.1, 1698.9, 1660.5] }],
  body: [
    'This is where the city began. About 1,500 people lived here in 1660, in some 300 houses squeezed below a timber wall. It belonged to the Dutch West India Company, a trading business that wanted beaver furs. As early as 1643 a visitor was told that people here spoke eighteen different languages.',
    'Fort Amsterdam stood at the tip of the island. Its walls were mostly packed earth, and they kept crumbling. In 1650 people complained that the town\'s pigs had trampled them down. Inside were a stone church, 72 feet long, soldiers\' barracks, and the house of the director, Peter Stuyvesant. A windmill for grinding grain, built in 1628, turned nearby until about 1662.',
    'The Dutch missed their canals, so they dug one. The Heere Gracht ran from the East River up to about where Exchange Place is now, with three bridges over it. It smelled awful. The English filled it in in 1676, and that is why Broad Street is so broad.',
    'The best tavern in town, five stories tall and built of stone, became the City Hall in 1653. The wall went up the same year, across the whole island, to keep out the English. It had two gates: one at Pearl Street by the water, and one at Broadway.',
    'Not everyone here was free. From the 1620s the Company brought enslaved Africans to Manhattan and made them build the fort, clear land, and work on the roads and the wall. The Lenape, whose home this was, still came to trade by canoe, after years of broken deals and war.',
    'On September 8, 1664, four English warships took the town without a shot, and New Amsterdam became New York. The Dutch won it back in 1673, but gave it up for good the next year.',
    'About the miniature: it is based on the Castello Plan, a map drawn from a survey of 1660, but the town is squeezed to about a quarter of its houses. The fort, church, mill, canal, City Hall and wall are where they belong. The single houses, gardens, ships and people are made up.',
  ],
  timeline: [[1626, 'Fort Amsterdam begun'], [1642, 'A stone church and a stone tavern'], [1653, 'The town gets its own government, and a wall'], [1660, 'The survey behind the Castello Plan'], [1664, 'The English take over: New York'], [1676, 'The canal is filled in'], [1699, 'The wall comes down']],
};

SPOTS.curve = {
  title: 'The elevated curve at 110th Street', lon: -73.9591, lat: 40.8013,
  views: [{ label: 'See the curve in the steam days, 1880', ll: [-73.9591, 40.8013], dist: 0.6, elev: 13, azim: 190, year: [1879.72, 1940.4, 1880.5] },
    { label: 'Look up at it from the street', ll: [-73.9582, 40.8009], dist: 0.2, elev: 4, azim: 226, year: [1879.72, 1940.4, 1880.5] },
    { label: 'See the station with its elevators, 1905', ll: [-73.9591, 40.8011], dist: 0.26, elev: 15, azim: 196, year: [1903.45, 1940.4, 1905.5] },
    { label: 'See the express track on top, 1925', ll: [-73.9591, 40.8013], dist: 0.55, elev: 16, azim: 168, year: [1917.1, 1940.4, 1925.5] }],
  body: [
    'In 1879 the elevated railroad on Ninth Avenue pushed north to Harlem. Ninth Avenue (now Columbus Avenue) ended at the cliffs of Morningside Park, so at 110th Street the tracks turned right, ran one long block, and turned left again onto Eighth Avenue. From above it looks like a giant letter S.',
    'North of 104th Street the ground falls away into a valley, but steam trains could not climb steep hills. So the tracks stayed almost level while the street dropped, and the iron legs grew taller and taller. At 110th Street the tracks were 63 feet up, as high as a six-story building. Some writers say the highest spots reached 100 feet.',
    'Seven men and a team of horses could set up 10 to 40 columns in a day. Ferdinand de Lesseps, who built the Suez Canal, called the curve "an extraordinary audacious bit of civil engineering." New Yorkers called it Angel\'s Curve. When it opened there was not much around it but rocks, shacks, goats and garden patches.',
    'For its first 24 years the trains sailed past without stopping, because nobody wanted to climb that many stairs. A station opened on June 3, 1903, with something rare on the elevated lines: four electric elevators. That same month the last steam engine ran on the line, and electric trains took over. A third track for express trains was finished in 1917. Here it ran on a level of its own, on top of the other two.',
    'In 1932 the city opened its own subway right underneath Eighth Avenue. The el closed on June 11, 1940, and the curve was taken down later that year.',
    'About the miniature: the shape of the curve, the 63 feet, the station and the double-decker track follow what was there. The shacks, houses, shops and ball field are made up. The cathedral on the hill is St. John the Divine; the first part of it opened in 1911.',
  ],
  timeline: [[1879, 'Trains run round the curve (September)'], [1903, 'Station with elevators opens; the last steam engines'], [1917, 'Third track finished, on top'], [1932, 'The subway opens underneath Eighth Avenue'], [1940, 'The el closes (June 11) and comes down']],
};

Object.assign(SPOTS.penn, {
  title: 'Pennsylvania Station',
  views: [{ label: 'See the station cut open, about 1912', ll: [-73.9934, 40.7506], dist: 0.66, elev: 13, azim: 196, year: [1910.7, 1963.8, 1912.5] },
    { label: 'Go down to the trains', ll: [-73.99385, 40.75], dist: 0.42, elev: 10, azim: 203, year: [1910.92, 1963.8, 1912.5] },
    { label: 'Look at the Seventh Avenue front', ll: [-73.9916, 40.7499], dist: 0.6, elev: 15, azim: 128, year: [1910.7, 1963.8, 1912.5] },
    { label: 'See the streamlined GG1 engines', ll: [-73.99385, 40.75], dist: 0.42, elev: 10, azim: 203, year: [1935.2, 1963.8, 1945.5] },
    { label: 'See it half torn down', ll: [-73.9934, 40.7506], dist: 1.5, elev: 18, azim: 188, year: [1964.3, 1966.5, 1965.35] }],
  body: [
    'The Pennsylvania Railroad wanted its trains to run straight into Manhattan instead of stopping at the Hudson and putting everyone on ferries. It dug tunnels under the Hudson and the East River and built a giant station between 31st and 33rd Streets, from Seventh to Eighth Avenue: 788 feet long and 432 feet wide. About 500 buildings were torn down for it, and thousands of people, many of them Black New Yorkers, lost their homes.',
    'The architects, McKim, Mead & White, wrapped it in pink granite with 84 columns. You came in from Seventh Avenue, walked down an arcade of shops, and took a grand stairway into the main waiting room, 150 feet high and modeled on the Baths of Caracalla in ancient Rome. Next came the concourse, all glass and bare steel, and from there stairs led down to 21 tracks about 45 feet below the street.',
    'Long Island Rail Road trains used it from September 8, 1910, and Pennsylvania Railroad trains from November 27, when about 100,000 people came just to look. Its busiest year was 1945, with more than 100 million passengers.',
    'After World War II more people drove and flew, and the railroad was losing money. It sold the space above the tracks. Architects marched outside with signs that said "Don\'t Amputate, Renovate." On October 28, 1963, at 9 a.m., in light rain, workers started with one of the 22 stone eagles while picketers in black armbands watched without a word. It took three years. A steel deck was laid over the tracks so the trains could keep running.',
    'Much of the granite was dumped in the Secaucus Meadows in New Jersey. But 14 of the eagles are known to survive: two stand outside today\'s station, one is at Cooper Union, and four are on the Market Street Bridge in Philadelphia. The loss also led to the city\'s landmarks law of 1965, which later helped save Grand Central.',
    'Madison Square Garden opened on top in 1968. Today the station below is used by Amtrak, NJ Transit and the Long Island Rail Road. In 2021 the Moynihan Train Hall opened across Eighth Avenue inside the old post office of 1914, designed by the same architects.',
    'About the miniature: it is sliced just south of the middle, so the waiting room shows two of its three bays. The main sizes follow the real building. The people, shops, offices and timetable are made up. The first engines are the Pennsylvania\'s own DD1 electrics; from 1935 you see the streamlined GG1, dark green with five gold stripes.',
  ],
  timeline: [[1910, 'Opens (LIRR September 8, PRR November 27)'], [1945, 'Busiest year: more than 100 million passengers'], [1963, 'Demolition begins (October 28)'], [1965, 'The city passes its landmarks law'], [1968, 'Madison Square Garden opens on top'], [2021, 'Moynihan Train Hall opens (January 1)']],
});

SPOTS.highline = {
  title: 'The High Line: from freight trains to a park in the air', lon: -74.0048, lat: 40.748,
  view: { label: 'See the park', ll: [-74.0048, 40.7475], dist: 1.6, elev: 30, azim: 210, year: [2009.44, 2027, 2015.5] },
  body: [
    'The High Line was built to get freight trains off the streets of the West Side. It was dedicated on June 29, 1934, as the first finished part of the West Side Improvement, and it ran right through some buildings so that milk, meat, produce and goods could be unloaded without crossing traffic.',
    'Trucks took the business away. The southernmost section was torn down in the 1960s, and the last train ran in 1980: three cars of frozen turkeys.',
    'The rest stood rusting and overgrown with wild plants. In October 1999 two neighbours, Joshua David and Robert Hammond, formed Friends of the High Line to save it.',
    'The first section opened as a park on June 8, 2009, from Gansevoort Street to 20th Street. The next reached 30th Street on June 7, 2011, and the third reached 34th Street in September 2014; the Spur over Tenth Avenue followed in 2019. The park runs 1.45 miles (2.33 km). It was designed by James Corner Field Operations and Diller Scofidio + Renfro, with planting by Piet Oudolf.',
    'By 2014 nearly five million people a year were walking it; by 2019, about eight million.',
  ],
  timeline: [[1934, 'Freight line dedicated (June 29)'], [1980, 'Last train: frozen turkeys'], [1999, 'Friends of the High Line formed'], [2009, 'First section opens as a park'], [2011, 'Second section opens'], [2014, 'Third section opens'], [2019, 'The Spur opens']],
};
EVENTS.push(
  [1980, '', 'transit', 'The last train on the High Line', 'Three cars of frozen turkeys make the final run on the elevated freight line.', -74.0047, 40.7425],
  [1999, '1999-10', 'park', 'Friends of the High Line', 'Joshua David and Robert Hammond start a campaign to save the abandoned viaduct.', -74.0051, 40.7455],
  [2009, '2009-06-08', 'park', 'The High Line park opens', 'The first section, from Gansevoort Street to 20th Street, opens as a park on the old freight viaduct.', -74.0078, 40.7405],
  [2011, '2011-06-07', 'park', 'The High Line reaches 30th Street', 'The second section of the park opens.', -74.0043, 40.7505],
  [2014, '2014-09', 'park', 'The High Line reaches 34th Street', 'The third section opens; the park is now 1.45 miles long.', -74.0035, 40.7545],
);

// Coney Island, and more on the Brooklyn Bridge for its opening-day miniature
SPOTS.coney = {
  title: 'Coney Island, from 1903 to 1944', lon: -73.977, lat: 40.5765,
  view: { label: 'See Coney Island in 1910', ll: [-73.97695, 40.57598], dist: 1.4, elev: 28, azim: 200, year: [1903.37, 1944.6, 1910.55] },
  views: [{ label: 'See Coney Island in 1910', ll: [-73.97695, 40.57598], dist: 1.4, elev: 28, azim: 200, year: [1903.37, 1944.6, 1910.55] },
    { label: 'See it in 1930: the Wonder Wheel and the Cyclone', ll: [-73.97795, 40.57545], dist: 1.25, elev: 26, azim: 210, year: [1927.5, 1944.6, 1930.55] }],
  body: [
    'Coney Island was New York\'s summer playground. Steam railroads reached it from 1864; by the 1900s the BRT had bought them, electrified them and run trolleys and elevated trains to the beach.',
    'Frederic Thompson and Elmer "Skip" Dundy switched on Luna Park\'s lights on May 16, 1903: more than 200,000 bulbs on 132 towers and turrets. About 45,000 people came through the gates that night, and admission was ten cents. The 200-foot Electric Tower stood in the middle of its lagoon, and a Shoot-the-Chutes kept from Sea Lion Park, the park that stood here before, sent boats sliding into the water.',
    'Across Surf Avenue, former state senator William H. Reynolds opened Dreamland on May 15, 1904, meaning to beat Luna Park with elegance: white buildings with touches of green and yellow, a million lights, and the Beacon Tower, about 375 feet tall, at the head of its lagoon. It had its own Shoot-the-Chutes, a replica of the canals of Venice, and an ocean pier with a ballroom.',
    'Early on May 27, 1911, during repairs to the Hell Gate ride, a bucket of hot pitch was kicked over. Wind off the ocean spread the fire, low water pressure held the firefighters back, and almost everything burned; the tower fell just after 3 a.m. No one was killed, but about 60 animals died. Reynolds did not rebuild. The New York Aquarium has stood on the site since 1957.',
    'Culver and Brighton trains ended at the Culver Depot, on Surf Avenue near West 5th Street, opened in 1875. In 1919 and 1920 they moved to the new elevated terminal at Stillwell Avenue, and the fare to Coney Island dropped from 10 cents to 5. To the west, past the edge of the miniature, was George C. Tilyou\'s Steeplechase Park (1897), rebuilt after a fire in 1907.',
    'The Wonder Wheel opened on Memorial Day, 1920, by West 12th Street and the boardwalk. Charles Hermann designed it, and the Eccentric Ferris Wheel Company built it for Herman J. Garms between 1918 and 1920. It stands 150 feet tall and weighs about 200 tons. Of its 24 cars, eight white ones are fixed to the rim; the other sixteen slide along curving rails between the hub and the rim as the wheel turns, swinging riders out over the drop. The Vourderis family has run it since 1983.',
    'The Cyclone opened on June 26, 1927, at Surf Avenue and West 10th Street, where the Giant Racer had stood since 1911. Vernon Keenan designed it, the Rosenthal brothers paid for it, and Harry C. Baker built it: a wooden track on a white steel frame, with a first drop of 58.1 degrees, speeds of about 60 miles an hour, six fan turns and twelve drops in 2,640 feet. A ride cost 25 cents. Both rides still run, and both are official city landmarks.',
    'The miniature squeezes the stretch from about West 12th to West 5th Street onto one stand. Its buildings suggest the parks; they are not plans of them.',
  ],
  timeline: [[1875, 'Culver Depot opens'], [1897, 'Steeplechase Park opens'], [1903, 'Luna Park opens (May 16)'], [1904, 'Dreamland opens (May 15)'], [1907, 'Steeplechase burns and is rebuilt'], [1911, 'Dreamland burns (May 27)'], [1919, 'Stillwell Avenue terminal opens'], [1920, 'Wonder Wheel opens (May 30); Culver trains move; the fare drops to 5 cents'], [1927, 'The Cyclone opens (June 26)'], [1944, 'Luna Park burns'], [1957, 'The New York Aquarium opens on the Dreamland site'], [1988, 'The Cyclone becomes a city landmark'], [1989, 'So does the Wonder Wheel']],
};
if (SPOTS.bbridge) {
  SPOTS.bbridge.view = { label: 'See opening day, 1883', ll: [-73.9949, 40.70437], dist: 1.3, elev: 24, azim: 215, year: [1883.39, 1898, 1883.4] };
  SPOTS.bbridge.body = SPOTS.bbridge.body.concat([
    'On opening day, May 24, 1883, President Chester A. Arthur and Mayor Franklin Edson came for the ceremony, with thousands of people on shore and ships crowding the river. Emily Warren Roebling was officially the first to cross. By the end of the day 1,800 vehicles and 150,300 people had crossed. An estimated 27 men died building it.',
    'Six days later, on May 30, a stampede on the crowded bridge killed at least 12 people. On May 17, 1884, P. T. Barnum led 21 elephants across, with Jumbo in front.',
    'Less than a week after the opening, the ferries reported a sharp drop in riders. The Fulton Ferry, which had crossed here since 1814, kept running until 1924.',
    'In the miniature, carriages use the outer roadways, the cable cars run in the inner lanes from September 1883, and people walk on the raised promenade in the middle. The tower is built to its real size; the ferry house and the stores along the shore are typical of the waterfront, not portraits.',
  ]);
  SPOTS.bbridge.timeline = [[1870, 'Construction begins'], [1883, 'Opens (May 24); railway that September'], [1884, 'Barnum\'s elephants cross'], [1898, 'Elevated trains run through'], [1924, 'The Fulton Ferry stops'], [1944, 'Last elevated train crosses']];
}

EVENTS.push(
  [1863, '', 'city', '97 Orchard Street is built', 'Lukas Glockner, a Prussian-born immigrant, builds the tenement that is now the Tenement Museum.', -73.9899, 40.7188],
  [1890, '', 'city', 'How the Other Half Lives', 'Jacob Riis\'s book of photographs shows readers how people live in the tenements.', -73.9925, 40.7155],
  [1901, '', 'city', 'The Tenement House Act', 'New tenements must have outward-facing windows in every room, an open courtyard, ventilation and indoor toilets.', -73.9875, 40.7205],
  [1883, '1883-05-30', 'bridge', 'Stampede on the bridge', 'Six days after the opening, a stampede on the crowded Brooklyn Bridge kills at least 12 people.', -73.9975, 40.7064],
  [1884, '1884-05-17', 'bridge', 'Barnum\'s elephants', 'P. T. Barnum leads 21 elephants across the Brooklyn Bridge, with Jumbo in front.', -73.9958, 40.7050],
  [1903, '1903-05-16', 'city', 'Luna Park lights up', 'More than 200,000 electric bulbs on 132 towers and turrets; about 45,000 people come the first night.', -73.97744, 40.57733],
  [1904, '1904-05-15', 'city', 'Dreamland opens', 'Across Surf Avenue from Luna Park: white buildings, a million lights and the Beacon Tower, about 375 feet tall.', -73.97641, 40.57541],
  [1911, '1911-05-27', 'city', 'Dreamland burns', 'The fire starts during repairs to a ride. No one is killed, but about 60 animals die, and the park is never rebuilt.', -73.9757, 40.5750],
  [1920, '1920-05-01', 'transit', 'A nickel to Coney Island', 'Culver trains move to the new Stillwell Avenue terminal, and the fare to Coney Island drops from 10 cents to 5.', -73.98123, 40.57742],
);
EVENTS.sort((a, b) => a[0] - b[0] || String(a[1]).localeCompare(String(b[1])));

// Named pushes: periods when a lot of effort went into one thing. They get a band on the
// timeline, a card, and highlight what they built while playing through them.
const SPOTLIGHTS = [
  { id: 'grid', name: 'The Commissioners\' Plan', years: [1807, 1811], color: '#8a6d3b', spot: 'grid',
    body: ['In 1807 the state named three commissioners — Gouverneur Morris, John Rutherfurd and Simeon De Witt — to plan Manhattan\'s streets. Their surveyor, John Randel Jr., was a 20-year-old hired in 1808.', 'The 1811 plan: 12 avenues 100 feet wide, 155 cross streets, about 2,000 long narrow blocks — laid over hills, ponds and farms alike. "Straight-sided and right-angled houses are the most cheap to build and the most convenient to live in," they wrote.'],
    view: { ll: [-73.975, 40.77], dist: 16 } },
  { id: 'cp', name: 'Building Central Park', years: [1853, 1876], color: '#4f7d3a', spot: 'cp',
    body: ['The Central Park Act passed in 1853. About 1,600 people were evicted from the site, including the whole of Seneca Village.', 'Olmsted and Vaux\'s Greensward Plan beat 32 other entries in 1858. More than 20,000 people worked on it; about five million cubic feet of soil and rock were hauled out, and more gunpowder was used than at the Battle of Gettysburg. The Lake opened to skaters in December 1858; the park was finished in 1876.'],
    view: { ll: [-73.966, 40.782], dist: 8 } },
  { id: 'els', name: 'The elevated era', years: [1868, 1893], color: '#8b2a22', spot: 'els', match: { struct: 'el', opened: [1868, 1893] },
    body: ['From 1868 to 1880 four els were built over Ninth, Sixth, Third and Second Avenues, mostly pulled by small steam engines (the very first was pulled by a cable). Brooklyn built its own from 1885.', 'For the first time, people could live far uptown or out in Brooklyn and still get downtown to work quickly.'],
    view: { ll: [-73.98, 40.74], dist: 18 } },
  { id: 'contract1', name: 'The first subway', years: [1900, 1908], color: '#b3261e', match: { ops: ['irt'], opened: [1904, 1908], struct: 'sub' },
    body: ['Ground was broken at City Hall on March 24, 1900. Contractor John B. McDonald won Contract 1 for $35 million, backed by banker August Belmont Jr., who formed the Interborough Rapid Transit Company in 1902; William Barclay Parsons was chief engineer.', 'The first line opened on October 27, 1904, from City Hall to 145th Street, for five cents. Extensions reached the Bronx and, by 1908, Brooklyn.'],
    view: { ll: [-73.98, 40.76], dist: 14 } },
  { id: 'dual', name: 'The Dual Contracts', years: [1913, 1931], color: '#c26a00', match: { ops: ['irt', 'brt', 'bmt'], opened: [1913, 1931] },
    body: ['On March 19, 1913, the city signed contracts with both the IRT and the BRT to build and rebuild hundreds of miles of lines — the biggest transit expansion in the city\'s history.', 'Watch the network explode between 1915 and 1920: new subways and els reached deep into the Bronx, Brooklyn and Queens, and the open land along them filled with apartment buildings within a few years.'],
    view: { ll: [-73.93, 40.73], dist: 40 } },
  { id: 'ind', name: 'The city builds its own: the IND', years: [1925, 1940], color: '#1f5fbf', match: { ops: ['ind'], opened: [1932, 1940] },
    body: ['Mayor John Hylan wanted a subway owned and run by the city. Ground was broken on March 14, 1925; the IND opened under Eighth Avenue on September 10, 1932.', 'Many IND lines were built next to IRT and BMT lines on purpose — to compete with them and replace the old els.'],
    view: { ll: [-73.95, 40.74], dist: 30 } },
  { id: 'moses', name: 'Robert Moses builds for the car', years: [1934, 1968], color: '#5a5a5a', spot: 'moses', highways: true,
    body: ['From 1934 to 1968 Robert Moses — never elected — built 13 bridges, 416 miles of parkways, expressways, parks and pools, paid for largely by bridge tolls.', 'His Cross Bronx Expressway (1948–1963) split the Bronx. Robert Caro estimated his projects displaced around 250,000 people. Critics say his highways took the place of new subway lines.'],
    view: { ll: [-73.89, 40.835], dist: 14 } },
  { id: 'unify', name: 'Unification, and the els come down', years: [1938, 1956], color: '#6d5d4b', match: { closed: [1938, 1956] },
    body: ['The city bought the BMT and IRT in June 1940; for the first time one owner ran every line.', 'The new owner closed most of the els within 15 years: Sixth Avenue (1938), Ninth Avenue (1940), Second Avenue (1942), Third Avenue in Manhattan (1955). Watch them turn into ghosts.'],
    view: { ll: [-73.98, 40.76], dist: 16 } },
  { id: 'landmarks', name: 'Losing Penn Station, saving Grand Central', years: [1963, 1978], color: '#7a4f8a',
    body: ['Demolition of the original Penn Station began on October 28, 1963. The outcry led to the city\'s landmarks law and the Landmarks Preservation Commission in 1965.', 'In 1978 the U.S. Supreme Court upheld the city\'s right to protect Grand Central Terminal — a decision that protects historic buildings across the country.'],
    view: { ll: [-73.985, 40.751], dist: 3.5 } },
  { id: 'sas', name: 'The Second Avenue Subway', years: [2007, 2017], color: '#00a6a6', spot: 'sas', match: { names: ['Second Av'] },
    body: ['Planned in 1929, started in 1972 and stopped by the 1975 fiscal crisis, it was finally built: Phase 1 opened on January 1, 2017, with stations at 72nd, 86th and 96th Streets.'],
    view: { ll: [-73.955, 40.776], dist: 5 } },
];

// Moments worth stopping for. During play the timeline pauses, the camera moves in, and a
// short animation plays. `vig` picks the animation.
const MOMENTS = [
  { t: 1653.5, id: 'wall', title: 'New Amsterdam builds a wall', text: 'A wall of timber planks and earth goes up across the island. Enslaved Africans owned by the Dutch West India Company were among those forced to build it. The street along it will be called Wall Street.', ll: [-74.0095, 40.7066], dist: 1.6, elev: 32, azim: 160, vig: 'wall' },
  { t: 1811.25, id: 'grid', title: 'The grid is drawn', text: 'The Commissioners\' Plan lays 12 avenues and 155 streets over hills, ponds and farms. Broadway, already there, keeps its old diagonal.', ll: [-73.975, 40.77], dist: 15, elev: 50, azim: 200, vig: 'grid' },
  { t: 1832.9, id: 'horsecar', title: 'The first street railway', text: 'The New York and Harlem Railroad starts running horse-drawn cars on rails up the Bowery — among the first street railways in the world.', ll: [-73.993, 40.722], dist: 1.4, elev: 28, azim: 200, vig: 'horsecar', fam: /Harlem/ },
  { t: 1857.75, id: 'seneca', title: 'Seneca Village is gone', text: 'October 1, 1857: the last residents are gone. Free Black New Yorkers founded Seneca Village in 1825, and by 1855 about 225 people lived here, with three churches, a school and cemeteries. Owning land mattered: Black men could only vote if they owned $250 of property. The city took the village, and the homes of about 1,600 people in all, to build Central Park. Only then could the park begin to spread across the land.', ll: [-73.9697, 40.7843], dist: 1.3, elev: 34, azim: 210, vig: 'seneca', hold: 27, pull: [11.5, 16, 6.4, -73.9655, 40.7832, 52], after: 1857.76 },
  { t: 1826.4, id: 'wsq', title: 'A graveyard becomes a parade ground', text: 'From 1797 to 1825 this field was the city\'s potter\'s field, a public burial ground for the poor and for many who died in yellow fever epidemics. More than 20,000 people are still buried here. In 1826 it was covered over as a parade ground for soldiers; in 1849 and 1850 it became a park: Washington Square.', ll: [-73.9973, 40.7308], dist: 1.05, elev: 30, azim: 200, vig: 'wsq', hold: 20, after: 1826.41 },
  { t: 1888.197, id: 'blizzard', title: 'The Great Blizzard', text: 'March 12, 1888: snow and a howling wind bury the city. About 22 inches fall, and drifts pile up 15 to 30 feet high in many places. Trains on the elevated lines stick fast with their riders inside; one man with a pair of ladders charges 25 cents to climb down. The New York Times demands rapid transit that storms cannot stop, and the city starts to plan its subway.', ll: [-73.9862, 40.7345], dist: 0.8, elev: 17, azim: 232, lift: 0.03, vig: 'blizzard', light: 'day', snow: true, storm: true, trains: 'off', hold: 24 },
  { t: 1907.9975, id: 'balldrop', title: 'The first New Year\'s ball', text: 'December 31, 1907: the city has banned the fireworks that used to go off at the Times Tower, so The New York Times lowers a ball of light down the flagpole instead. Jacob Starr, a young immigrant metalworker, built it from iron and wood: 5 feet across, 700 pounds, with a hundred light bulbs. The crowd shouts "Hurrah for 1908!" So many people come that they pour up out of the subway station below.', ll: [-73.98665, 40.7566], dist: 1.12, elev: 11, azim: 203, lift: 0.125, vig: 'balldrop', light: 'night', noTags: true, hold: 29, after: 1908.004 },
  { t: 1664.688, id: 'english', title: 'New Amsterdam becomes New York', text: 'September 8, 1664: four English warships with several hundred soldiers have sailed into the harbor and pointed their guns at the town. Director Peter Stuyvesant wants to fight, but he has little gunpowder and crumbling walls, and his neighbors talk him out of it. He gives up the town without a shot. The English rename it for the king\'s brother, the Duke of York.', ll: [-74.0124, 40.7032], dist: 0.62, elev: 15, azim: 150, pull: [10, 14, 0.3, -74.0132, 40.7037, 16], orbit: 0.012, lift: 0.012, vig: 'english', dio: 'dutch', noTags: true, hold: 31, after: 1664.72 },
  { t: 1879.713, id: 'ride110', title: 'The train in the sky', text: 'September 17, 1879: the Ninth Avenue El reaches 125th Street in Harlem. To get there it makes a giant S at 110th Street, swinging from Columbus Avenue over to Eighth Avenue. The ground drops away into a valley, but a train cannot dive down a hill, so the tracks stay level, 63 feet above the street. Ferdinand de Lesseps, who built the Suez Canal, calls it "an extraordinary audacious bit of civil engineering." Hold on: you are about to ride it.', ll: [-73.9591, 40.8013], dist: 0.55, elev: 13, azim: 182, orbit: 0.012, mid: [-73.9591, 40.8013], vig: 'ride110', dio: 'curve', noTags: true, hold: 31 },
  { t: 1907.2911, id: 'ellis', title: 'The busiest day at Ellis Island', text: 'April 17, 1907: 11,747 people come through Ellis Island in a single day, the most ever. Barges bring them over from their ships. Families carry everything they own up the stairs while doctors watch how they walk, then wait in long lines to answer an inspector\'s questions. Most are on their way again within a few hours. About two in every hundred are turned away.', ll: [-74.0394, 40.6989], dist: 0.6, elev: 17, azim: 218, orbit: 0.012, mid: [-74.0396, 40.6990], vig: 'ellis', dio: 'ellis', noTags: true, hold: 33 },
  { t: 1939.3285, id: 'fair', title: 'The World of Tomorrow', text: 'April 30, 1939: the World\'s Fair opens on an old ash dump in Queens. President Roosevelt\'s speech goes out on television, a brand-new invention. Inside the Perisphere, visitors look down from slowly turning balconies on a model town of the future. That night Albert Einstein explains cosmic rays, then throws the switch to light up the fair. It causes a short circuit, and everything goes dark. Soon the lights are back.', ll: [-73.8446, 40.7466], dist: 0.78, elev: 17, azim: 166, orbit: 0.012, lift: 0.03, mid: [-73.8448, 40.7466], vig: 'worldsfair', dio: 'fair', light: 'day', noTags: true, hold: 43 },
  { t: 1910.905, id: 'pennopen', title: 'Pennsylvania Station opens', text: 'November 27, 1910: for the first time, Pennsylvania Railroad trains run under the Hudson River and straight into Manhattan. They stop about 45 feet below the street, under a glass concourse and a waiting room 150 feet high, modeled on the Baths of Caracalla in ancient Rome. The station fills two whole blocks. About 100,000 people come to look on the first day.', ll: [-73.99385, 40.75], dist: 0.42, elev: 11, azim: 200, lift: 0.012, pull: [7, 13, 0.6, -73.9941, 40.7502, 14], orbit: 0.014, mid: [-73.9932, 40.7505], vig: 'pennopen', dio: 'penn', light: 'gold', noTags: true, hold: 27 },
  { t: 1963.822, id: 'pennfall', title: 'Penn Station comes down', text: 'October 28, 1963, 9 a.m., in light rain: a granite eagle is the first thing to go. Over the next three years the station is torn down to make room for Madison Square Garden and an office tower, while the trains keep running underneath. Many of its granite columns end up dumped in a New Jersey marsh. "One entered the city like a god," the historian Vincent Scully wrote. "One scuttles in now like a rat." In 1965 the city passes a law to protect its landmarks.', ll: [-73.99185, 40.74972], dist: 0.175, elev: 12, azim: 140, lift: 0.038, pull: [9.4, 13, 0.7, -73.9942, 40.7503, 19, 194], orbit: 0.01, mid: [-73.9932, 40.7505], vig: 'pennfall', dio: 'penn', light: 'day', rain: true, noTags: true, hold: 32 },
  { t: 1965.857, id: 'blackout', title: 'The night the lights went out', text: 'November 9, 1965, 5:27 p.m.: the power fails across the Northeast at the height of the rush hour. More than 800,000 people are trapped in the subway, and some 30 million people from New York to Ontario are in the dark. One wrongly set safety switch at a power station near Niagara Falls started it. A bright full moon helps people find their way home. Power is back for all of the city by about seven the next morning.', ll: [-73.982, 40.69], dist: 42, elev: 47, azim: 184, vig: 'blackout', light: 'night', trains: 'stop', stopAt: 6, hold: 29 },
  { t: 1904.27, id: 'squares', title: 'Broadway\'s squares', text: 'April 8, 1904: Longacre Square is renamed Times Square. Broadway is older than the street grid and runs on a slant, so wherever it crosses an avenue it leaves an odd-shaped space too awkward to build on. New York made those spaces into its squares: Union, Madison, Herald, Times and Columbus Circle.', ll: [-73.9874, 40.7488], dist: 6.6, elev: 52, azim: 205, vig: 'squares', words: ['Union', 'Madison', 'Herald', 'Times', 'Columbus Circle'], hold: 21 },
  { t: 1927.866, id: 'holland', title: 'Under the Hudson: the Holland Tunnel', text: 'November 13, 1927: cars drive under the Hudson River to New Jersey for the first time. Workers called sandhogs dug from both shores at once, pushing steel shields through the mud of the riverbed while compressed air held the water back, and met in the middle on October 29, 1924. Chief engineer Clifford Holland had died two days before; the tunnel is named for him. 84 big fans change all its air every 90 seconds.', ll: [-74.0228, 40.7265], dist: 5.6, elev: 7, azim: 180, lift: -0.13, quiet: true, vig: 'holland', hold: 28 },
  { t: 1868.53, id: 'firstel', title: 'The first elevated railway', text: 'A cable-pulled car runs on stilts above Greenwich Street — the beginning of the el.', ll: [-74.0125, 40.709], dist: 1.4, elev: 26, azim: 220, vig: 'eltrain', fam: /Ninth|9th|Greenwich/ },
  { t: 1885.3645, id: 'bkel', boro: ['brooklyn'], title: 'Brooklyn gets its first el', text: 'May 13, 1885, four in the afternoon: a steam train climbs onto Brooklyn\'s own elevated railroad, two years after the bridge. It runs from York and Washington Streets, near the bridge, out to Gates Avenue and Broadway. There is a train every five minutes and the fare is a nickel. Until today, everyone here got around at the speed of a horse. Climb on behind it.', ll: [-73.9750, 40.6965], dist: 2.7, elev: 34, azim: 205, vig: 'bkel', hold: 30, fam: /Lexington Ave/ },
  { t: 1903.966, id: 'williamsburg', boro: ['manhattan', 'brooklyn'], title: 'The Williamsburg Bridge', text: 'December 19, 1903: fireworks and parades open the second bridge over the East River. It joins Delancey Street on the Lower East Side to Williamsburg in Brooklyn. At 1,600 feet its span is a few feet longer than the Brooklyn Bridge, and the longest of its kind in the world for 21 years. Crowded families from the Lower East Side start moving across it. Trains cross from 1908; today they are the J, M and Z.', ll: [-73.9723, 40.7136], dist: 2.6, elev: 21, azim: 158, vig: 'span', bridge: 'Williamsburg Bridge', show: true, light: 'night', hold: 20, endsAt: [[-73.9835, 40.7180], [-73.9610, 40.7104]] },
  { t: 1909.9975, id: 'manhattanbr', boro: ['manhattan', 'brooklyn'], title: 'The Manhattan Bridge', text: 'December 31, 1909: the third suspension bridge over the East River joins Canal Street in Chinatown to Flatbush Avenue in Downtown Brooklyn. Its engineer, Leon Moisseiff, used a new kind of math that made bridges lighter and thinner, and builders copied it for thirty years. The subway tracks were hung on the outside edges, so every train tilted the bridge a little, until it was fixed in 2004. Today it carries the B, D, N and Q. From south to north, remember them as BMW: Brooklyn, Manhattan, Williamsburg.', ll: [-73.9905, 40.7075], dist: 2.5, elev: 22, azim: 214, vig: 'span', bridge: 'Manhattan Bridge', hold: 20, endsAt: [[-73.9955, 40.7156], [-73.9857, 40.6989]] },
  { t: 1883.4, id: 'bbridge', title: 'The Brooklyn Bridge opens', text: 'May 24, 1883: the longest suspension bridge in the world joins New York and Brooklyn. Fireworks light up the river.', ll: [-73.9967, 40.7057], dist: 1.9, elev: 22, azim: 250, vig: 'fireworks', light: 'night', hold: 20 },
  { t: 1903.37, id: 'luna', title: 'Luna Park lights up', text: 'May 16, 1903: at Coney Island, Luna Park switches on more than 200,000 electric bulbs on 132 towers and turrets, and about 45,000 people come through the gates. Admission is ten cents.', ll: [-73.97695, 40.57598], dist: 1.35, elev: 26, azim: 200, light: 'night', hold: 20 },
  { t: 1886.82, id: 'liberty', title: 'Liberty Enlightening the World', text: 'October 28, 1886: the Statue of Liberty is dedicated, standing 305 feet from the ground to the tip of her torch. She isn\'t green yet: her copper skin is a shiny reddish brown, like a new penny. Air and rain slowly turn the copper to green patina, which covers her completely by 1906.', ll: [-74.0445, 40.6892], dist: 0.8, elev: 15, azim: 240, vig: 'liberty', orbit: 0.24, hold: 26 },
  { t: 1898.01, id: 'greater', title: 'Greater New York', text: 'January 1, 1898: Manhattan, Brooklyn, the Bronx, Queens and Staten Island become one city of more than three million people.', ll: [-73.95, 40.7], dist: 60, elev: 55, azim: 180, vig: 'boroughs' },
  { t: 1904.83, id: 'subway', title: 'The subway opens!', text: 'October 27, 1904: the first subway runs from City Hall to 145th Street. The fare is five cents. More than 100,000 people rode it that first night.', ll: [-74.0069, 40.7134], dist: 0.9, elev: 26, azim: 200, fall: true, vig: 'subway' },
  { t: 1934.5, id: 'highline', title: 'The High Line lifts the trains', text: 'For decades, men on horseback rode ahead of freight trains on Tenth and Eleventh Avenues waving red flags. Now an elevated line carries the freight above the streets.', ll: [-74.0045, 40.749], dist: 1.2, elev: 26, azim: 300, vig: 'cowboy', hold: 17 },
  { t: 2009.44, id: 'hlpark', title: 'The High Line becomes a park', text: 'June 8, 2009: the old elevated freight line on the West Side, where the last train ran in 1980 with three cars of frozen turkeys, opens as a park in the air, planted with grasses, flowers and trees.', ll: [-74.0048, 40.7478], dist: 1.5, elev: 30, azim: 215, vig: 'hlpark' },
  { t: 1955.85, id: 'crossbronx', title: 'The Cross Bronx Expressway', text: 'Robert Moses\'s expressway cuts across the Bronx. In East Tremont, about 1,530 families lost their homes in a single mile, Robert Caro reported.', ll: [-73.888, 40.842], dist: 4.5, elev: 40, azim: 200, vig: 'highway' },
  { t: 2017.02, id: 'sas', title: 'The Second Avenue Subway, at last', text: 'January 1, 2017: 88 years after it was first planned, the Second Avenue Subway opens with three new stations.', ll: [-73.955, 40.776], dist: 2.2, elev: 32, azim: 200, vig: 'subway2' },
];

// Opening years for today's expressways and parkways, matched by name to the OpenStreetMap
// geometry the pipeline downloads (data/highways.json). Approximate: most opened in stages over
// several years; `byLon` gives staged roads a year per section (first entry whose longitude the
// section's middle is east of). `moses`: built under Robert Moses.
const HIGHWAYS = [
  { re: /^Cross Bronx Expressway$/, byLon: [[-73.877, 1955.85], [-73.925, 1961.1], [-999, 1963.5]], moses: true },
  { re: /^Bruckner Expressway$/, open: 1972, moses: true },
  { re: /^Major Deegan Expressway$/, open: 1956, moses: true },
  { re: /^Sheridan (Expressway|Boulevard)$/, open: 1963, moses: true },
  { re: /^Throgs Neck Expressway$/, open: 1961, moses: true },
  { re: /^Trans-Manhattan Expressway$/, open: 1962, moses: true },
  { re: /^New England Thruway$/, open: 1958 },
  { re: /^Bronx River Parkway$/, open: 1925 },
  { re: /^Hutchinson River Parkway$/, open: 1941 },
  { re: /^Henry Hudson Parkway$/, open: 1937, moses: true },
  { re: /^Harlem River Drive$/, open: 1964, moses: true },
  { re: /^(FDR Drive|Franklin D\.? Roosevelt (East River )?Drive)$/, open: 1942, moses: true },
  { re: /^(West Side Highway|Joe DiMaggio Highway|West Street|12th Avenue)$/, periods: [[1937, 1973.95], [2001, 9999]] },
  { re: /^Garden State Parkway$/, open: 1955 },
  { re: /^Palisades Interstate Parkway$/, open: 1958 },
  { re: /^Grand Central Parkway$/, open: 1936, moses: true },
  { re: /^(Jackie Robinson|Interborough) Parkway$/, open: 1935, moses: true },
  { re: /^(Belt|Shore|Southern|Laurelton|Cross Island) Parkway$/, open: 1940, moses: true },
  { re: /^Whitestone Expressway$/, open: 1939, moses: true },
  { re: /^Van Wyck Expressway$/, open: 1950, moses: true },
  { re: /^(Long Island|Queens[- ]Midtown) Expressway$/, open: 1955, moses: true },
  { re: /^Clearview Expressway$/, open: 1963, moses: true },
  { re: /^Brooklyn[- –]Queens Expressway$/, open: 1955, moses: true },
  { re: /^Gowanus Expressway$/, open: 1941, moses: true },
  { re: /^Prospect Expressway$/, open: 1962, moses: true },
  { re: /^Staten Island Expressway$/, open: 1964, moses: true },
  { re: /^Korean War Veterans Parkway$/, open: 1972 },
  { re: /^West Shore Expressway$/, open: 1976 },
  { re: /^Nassau Expressway$/, open: 1971 },
  { re: /^Pulaski Skyway$/, open: 1932 },
  { re: /^New Jersey Turnpike$/, open: 1951 },
];


// Miniature street scenes ("dioramas") that rise out of the map when you come close in the right years.
// xy is in the model's km grid; rot is the street direction in degrees (counter-clockwise from east);
// k is how much the scene is enlarged; base is the plinth height (km). lanes: [y in metres, people, 'still'];
// tags: [label, x, y, height] in the scene's own metres.
const DIORAMAS = [
  { id: 'les', model: 'dio_les', xy: [-0.7362, 1.469], rot: 75.2, k: 3, base: 0.035, years: [1880, 1931], spot: 'les',
    lanes: [[-34.8, 10], [-46.2, 9], [-39.2, 12, 'still'], [-41.2, 8], [34.8, 7], [46.2, 7]],
    tags: [['Orchard Street', 34, -40.5, 7], ['Allen Street', 34, 40.5, 15], ['97 Orchard Street stood on this block', -32, -18, 24], ['Second Avenue El', -30, 40.5, 15]] },
  // the Brooklyn tower on opening day: model origin at the tower, X toward Brooklyn, +Y upstream
  { id: 'bridge', model: 'dio_bridge', xy: [-1.2321, -0.0835], rot: -43.3, k: 2.5, base: 0.035, years: [1883.39, 1898], spot: 'bbridge',
    phases: [['od_', 1883.39, 1883.6]],
    lanes: [[1.3, 14, '', 40.2, -92, 70], [-1.3, 14, '', 40.2, -92, 70], [0.4, 12, '', 40.2, -92, 70, 1883.39, 1883.6], [-0.4, 12, '', 40.2, -92, 70, 1883.39, 1883.6],
      [-18.5, 5, '', 1.36, 38, 70], [-29.5, 5, '', 1.36, 38, 70], [24, 3, 'still', 2.1, -10, 28]],
    tags: [['Brooklyn tower, 276.5 ft', 0, 0, 98], ['Raised promenade', -62, 0, 45], ['Cable railway, from September 1883', -45, -6, 41, 1883.73], ['Fulton Ferry', 40, -47, 30], ['East River', -72, 44, 5]] },
  // City Hall station, 1904: a cut-away under City Hall Park; the loop curves round a point 55 m north of the platform
  { id: 'cityhall', model: 'dio_cityhall', xy: [-2.2527, 0.8435], rot: -25, k: 2.5, base: 0.0335, stand: false, years: [1904.82, 2027], spot: 'cityhall',
    phases: [['od_', 1904.82, 1904.92]],
    lanes: [[59.4, 12, 'arc', -9.9, -34, 34, 1904.82, 1946], [60.8, 8, 'arcstill', -9.9, -34, 34, 1904.82, 1946], [58.4, 10, 'arc', -9.9, -33, 33, 1904.82, 1904.92],
      [19, 8, '', 0.06, -28, 28], [20.2, 6, '', 0.06, -28, 28], [12, 8, 'still', 0.02, -26, 26, 1904.82, 1904.92]],
    tags: [['City Hall station, 1904', -28.2, 2.0, -7.5, 0, 1946], ['City Hall station, closed December 31, 1945', -28.2, 2.0, -7.5, 1946], ['Guastavino tile vaults', -7.7, 0.5, -2.4], ['Leaded-glass skylight', 14.9, 0.5, 1.4], ['Platform: 240 ft, for five-car trains', 27.7, 0.7, -8.8, 0, 1946],
      ['Entrance kiosk', 52.9, -3.7, 8, 0, 1946], ['6 trains still loop through', -38.9, 16.1, -5, 1946]] },
  // Ellis Island: model origin at the front door of the main building, X south-east along its front, +Y north-east (inland); the ferry slip is in front
  { id: 'ellis', model: 'dio_ellis', xy: [-5.03, -0.66], rot: -45, k: 1.3, base: 0.0117, stand: false, years: [1900.96, 2027], spot: 'ellis', labelDist: 1.9, clear: 1.03,
    phases: [['vp_', 0, 1916.58], ['vt_', 1917.9, 9999], ['ra_', 0, 1911.9], ['be_', 1911.9, 1955.5], ['w2_', 0, 1912.6], ['w3_', 1912.6, 9999], ['cp_', 1902.5, 1932.5], ['bk_', 1914.9, 9999], ['bd_', 1909.2, 9999], ['b3_', 1914.3, 9999], ['fo_', 0, 1935.2], ['fn_', 1936.2, 9999], ['h2_', 1907.5, 9999], ['h3_', 1909.5, 9999], ['ov_', 1957, 1985], ['mu_', 1990.69, 9999]],
    lanes: [[-32.6, 12, '', 0.06, -98, 90, 0, 1954.87], [-32.6, 12, '', 0.06, -98, 90, 1990.69], [-88, 9, '', 0.06, -90, 68, 0, 1951], [-20, 8, 'still', 0.06, -58, 58, 0, 1954.87], [-20, 9, 'still', 0.06, -58, 58, 1990.69], [40.6, 6, '', 0.06, -80, 60, 0, 1954.87]],
    tags: [['Ellis Island', 0, 18, 46, 0, 1954.87], ['Ellis Island, closed and overgrown', 0, 18, 46, 1954.87, 1990.69], ['Ellis Island, now a museum', 0, 18, 46, 1990.69], ['The Registry Room is behind these arches', 0, -1, 14], ['Ferry to Manhattan, from 1904', -76, -61, 23, 1904.42, 1954.91], ['The old ferry sank here in 1968', -76, -61, 14, 1968.62, 2009.85], ['Barges from the ocean liners', 58, -46, 11, 0, 1914.6],
      ['Hospital', -73, -113, 19], ['Powerhouse', -80, 42, 38], ['Kitchen and laundry', -48, 52, 17], ['Wall of Honor', 80, 38, 5, 1990.69], ['New York Harbor', 118, -62, 0]] },
  // The 1939 World's Fair: model origin under the Perisphere, X east-north-east down Constitution Mall, +Y north-north-west
  { id: 'fair', model: 'dio_fair', xy: [11.4068, 4.6172], rot: 22, k: 1.15, base: 0.0092, stand: false, years: [1937.75, 1941.4], spot: 'fair', labelDist: 2.4, clear: 1.03, front: 0.08,
    lanes: [[-9, 16, '', 0.07, 64, 146, 1939.33, 1939.84], [9, 16, '', 0.07, 64, 146, 1939.33, 1939.84], [-9, 14, '', 0.07, 64, 146, 1940.36, 1940.83], [9, 14, '', 0.07, 64, 146, 1940.36, 1940.83], [-50.6, 24, '', 0.07, -90, 206, 1939.33, 1940.83], [67, 20, '', 0.07, -90, 206, 1939.33, 1940.83], [-16.5, 12, '', 0.07, 66, 214, 1939.33, 1940.83], [16.5, 12, '', 0.07, 66, 214, 1939.33, 1940.83],
      [-59.2, 14, 'still', 0.07, -88, -44, 1939.33, 1940.83], [-80.6, 18, 'still', 7.08, 128, 230, 1939.33, 1939.84], [-81.8, 10, '', 7.08, 128, 230, 1939.33, 1940.83], [-43.4, 8, 'still', 0.07, 150, 204, 1939.33, 1940.83]],
    tags: [["The World's Fair, going up on an ash dump", -10, 0, 76, 0, 1939.32], ["The 1939 World's Fair", -10, 0, 76, 1939.32, 1940.83], ["The World's Fair, coming down", -10, 0, 76, 1940.83], ['Trylon, 610 ft', -52, 24, 120, 1938.8, 1940.9], ['Perisphere, 180 ft across', 14, -26, 40, 1938.8, 1940.9], ['Helicline, a 950-foot ramp', 40, -36, 9, 1939, 1940.86], ['Futurama', -165, -20, 20, 1938.9, 1940.86], ['The S1, running on rollers', -66, -66, 9, 1939.2, 1940.83], ["World's Fair subway station", 179, -78, 19, 1939.2, 1941], ['Constitution Mall', 108, 0, 9, 1939.2, 1940.86],
      ['Lagoon of Nations', 180, 0, 20, 1939.2, 1940.86], ['Parachute Jump, later moved to Coney Island', 104, -66, 88, 1939.2, 1940.84], ['A cash register that counted visitors', 36, 88, 27, 1939.2, 1940.86], ['Soviet pavilion, 1939 only', 178, 84, 76, 1939.2, 1939.9], ['Grand Central Parkway', -111, 78, 2]] },
  // New Amsterdam: X runs along the East River shore (Pearl Street) from the harbour to the wall, +Y inland to the Hudson
  { id: 'dutch', model: 'dio_dutch', xy: [-2.640, -0.120], rot: 34, k: 1.6, base: 0.0128, stand: false, years: [1655, 1699], spot: 'dutch', labelDist: 2.4, clear: 1.03,
    phases: [['cn_', 0, 1676.5], ['cf_', 1676.5, 9999], ['f1_', 0, 1664.69], ['f2_', 1664.69, 9999]],
    lanes: [[-1.4, 16, '', 0.03, -40, 34], [-2.2, 14, '', 0.03, 46, 130], [34.5, 9, '', 0.03, -26, 26], [34.5, 10, '', 0.03, 54, 130], [63, 6, '', 0.03, -26, 26], [63, 6, '', 0.03, 54, 130], [89.5, 14, '', 0.03, -26, 158], [-20, 5, 'still', -0.05, 3, 7], [2.2, 4, 'still', 0.03, 132, 139], [48, 7, 'still', 0.12, -70, -52]],
    tags: [['New Amsterdam', 20, 60, 34, 0, 1664.69], ['New York (it was New Amsterdam)', 20, 60, 34, 1664.69], ['Fort Amsterdam', -76, 50, 22], ['The church in the fort', -67, 40, 26], ['Windmill', -104, 90, 25, 0, 1664.7], ['The canal, now Broad Street', 40, 20, 5, 0, 1676.5], ['The canal, filled in: Broad Street', 40, 20, 5, 1676.5], ['City Hall, once a tavern', 100, 10, 27],
      ['The wall, now Wall Street', 141, 48, 8], ['Water Gate', 140, 2, 10], ['Pearl Street, along the shore', 70, -5, 1], ['Broadway', 0, 90, 4], ['Land Gate', 140, 89, 7], ['East River', 60, -55, -1], ['Hudson River', -60, 113, 0]] },
  // The elevated curve at 110th Street: model origin where Manhattan Avenue meets 110th Street, X east, +Y north
  { id: 'curve', model: 'dio_curve', xy: [1.7627, 10.6925], rot: -29, k: 1.35, base: 0.0203, stand: false, years: [1879.63, 1940.95], spot: 'curve', labelDist: 2.1, clear: 1.04, front: 0.24, wide: [0.03, 0.06],
    phases: [['e1_', 0, 1896], ['e2_', 1896, 9999], ['ca_', 1911.3, 9999]],
    lanes: [[-12.2, 12, '', 0.05, -36, 100], [12.2, 12, '', 0.05, -36, 100], [-12, 8, '', 0.05, 140, 170, 1896], [12.4, 6, '', 0.05, 140, 170, 1896], [6.6, 14, 'still', 20.25, -36, 36, 1903.42, 1940.44], [-6.6, 14, 'still', 20.25, -36, 36, 1903.42, 1940.44], [7.2, 5, '', 20.25, -36, 36, 1903.42, 1940.44], [-7.2, 5, '', 20.25, -36, 36, 1903.42, 1940.44]],
    tags: [['The curve at 110th Street', 0, 0, 40], ['The tracks: 63 ft above the street', 70, -4, 22.5, 1879.72, 1940.5], ['Columbus Avenue', -122, -52, 11], ['Eighth Avenue', 122, 78, 3], ['Station with four elevators, 1903', 14, -13, 31, 1903.42, 1940.5], ['Express track on top, 1917', -70, 0, 28.5, 1917.05, 1940.5], ['Morningside Park', -78, 40, 12],
      ['Shacks and garden patches', 40, -34, 4, 0, 1896], ['Cathedral of St. John the Divine', -146, 74, 46, 1911.3], ['Central Park', 155, -40, 10], ['Steam engine', -96, -24, 27, 1879.72, 1903.4]] },
  // Pennsylvania Station: model origin on the station's centre line (32nd Street), X east, +Y north; cut open just south of the middle
  { id: 'penn', model: 'dio_penn', xy: [-1.1306, 5.0389], rot: -29, k: 1.35, base: 0.0243, stand: false, years: [1907.7, 1966.62], spot: 'penn', labelDist: 2.1, clear: 1.06, front: 0.3, wide: [0.075, 0.15],
    phases: [['c1_', 1965.05, 9999], ['c2_', 1963.7, 9999], ['s1_', 1917.42, 9999], ['s2_', 1932.69, 9999]],
    lanes: [[-13, 6, '', -5.48, -14, 14, 1910.69, 1963.83], [-7.4, 7, '', -5.48, -14, 14, 1910.69, 1963.83], [8, 7, '', -5.48, -14, 14, 1910.69, 1963.83], [15, 6, 'still', -5.48, -7, 7, 1910.69, 1963.83], [26, 7, '', -5.48, -7, 7, 1910.69, 1963.83], [38, 6, '', -5.48, -7, 7, 1910.69, 1963.83],
      [-9, 11, '', -5.48, -74, -20, 1910.69, 1964.7], [-4.4, 9, 'still', -5.48, -74, -20, 1910.69, 1964.7], [6, 11, '', -5.48, -74, -20, 1910.69, 1964.7], [15, 9, '', -5.48, -74, -20, 1910.69, 1964.7], [27, 9, 'still', -5.48, -74, -20, 1910.69, 1964.7], [38, 8, '', -5.48, -74, -20, 1910.69, 1964.7],
      [-12.6, 22, 'still', -12.5, -108, 108, 1910.69], [-12.9, 9, '', -12.5, -110, 110, 1910.69], [0, 18, 'still', -12.5, -108, 108, 1910.69]],
    tags: [['Pennsylvania Station, under construction', 0, -17, 50, 0, 1910.69], ['Pennsylvania Station, 1910', 0, -17, 50, 1910.69, 1963.84], ['Pennsylvania Station, coming down', 0, -17, 50, 1963.84], ['Main waiting room, 150 ft high', 0, 4, 9, 1910.2, 1963.84], ['Glass and steel concourse', -47, -10, 22.5, 1910.2, 1963.84], ['Seventh Avenue: 35-foot granite columns', 124, 30, 9, 1909.6, 1965.9],
      ['Trains, about 45 ft below the street', -96, -17, -9.4, 1910.69], ['Shopping arcade', 76, 0, 25.5, 1910.2, 1963.84], ['Grand stairway', 26, -14, 8, 1910.2, 1963.84], ['Day and Night beside the clock', 124, 0, 24, 1910.2, 1963.84],
      ['Seventh Avenue subway, 1917', 134, -17, -3.6, 1917.42], ['Eighth Avenue subway, 1932', -134, -17, -3.6, 1932.69]] },
  // Times Square: model origin in the middle of 42nd Street, X east along it, +Y north; cut away to show the subway and the pressroom
  { id: 'tsquare', model: 'dio_tsquare', xy: [-0.5963, 5.6337], rot: -29, k: 2.2, base: 0.0418, stand: false, years: [1904.82, 1963.8], spot: 'tsquare', labelDist: 1.9, clear: 1.2, front: 0.26,
    phases: [['e1_', 0, 1928.5], ['e2_', 1928.5, 9999], ['zip_', 1928.85, 9999]],
    lanes: [[12.3, 12, '', 0.16, -62, -34], [12.3, 10, '', 0.16, 36, 62], [12.7, 3, 'still', 0.16, -8, 8], [63.8, 8, '', 0.02, -60, 58], [10.6, 16, 'still', -7.05, -58, 58], [8.9, 9, '', -7.05, -60, 60], [11.6, 8, '', -7.05, -60, 60],
      [72, 5, 'still', 0.02, -30, -14], [84, 6, 'still', 0.02, -31, -13], [98, 6, 'still', 0.02, -31, -14], [40, 4, 'still', 0.16, -37.5, -34], [28, 4, 'still', 0.16, -37.5, -34],
      ...Array.from({ length: 13 }, (_, i) => [18 + i * 7.2, 9, 'still', 0.04, -32, -13, 1907.985, 1908.012]), ...Array.from({ length: 13 }, (_, i) => { const y = 18 + i * 7.2; return [y, 9, 'still', 0.04, 12.5 - 0.264 * (y - 15), 31 - 0.264 * (y - 15), 1907.985, 1908.012]; })],
    tags: [['Times Tower, 1904 · 363 ft', -1, 24, 134], ['Times Square station: the subway runs through the basement', 26, 0, -5.4], ['The newspaper\'s pressroom, 55 ft down', -1, 0, -13.5], ['Hotel Astor, 1904', -50, 72, 47], ['Broadway', 22, 34, 3], ['Seventh Avenue', -22, 40, 3], ['42nd Street', 50, 4, 2.5], ['The "zipper", 1928: news headlines in moving lights', 0, 15, 19.5, 1928.85]] },
  // Coney Island: model origin on Surf Avenue's centre line, X east along the avenue, +Y north
  { id: 'coney', model: 'dio_coney', xy: [0.27, -14.2802], rot: -17.8, k: 2.5, base: 0.03, years: [1903.37, 1944.6], spot: 'coney',
    phases: [['dl_', 1904.37, 1911.4], ['ruin_', 1911.4, 1921], ['pc_', 0, 1919.5], ['ww_', 1920.41, 9999], ['cy_', 1927.48, 9999]],
    lanes: [[8.6, 14, '', 0.16, -86, 86], [-8.6, 14, '', 0.16, -86, 86], [26.5, 8, '', 0, -66, -6], [53, 5, '', 0, -52, -10], [-57.6, 8, '', 0.35, -86, 86],
      [-64, 12, 'still', -0.02, -86, 86], [-68.5, 10, 'still', -0.02, -86, 86], [-66, 6, '', -0.02, -86, 86], [-79, 9, 'still', -0.95, -80, 80], [-82.5, 6, 'still', -0.95, -80, 80]],
    tags: [['Luna Park, 1903', -34, 13, 36], ['Electric Tower, 200 ft', -34, 40, 66], ['Shoot-the-Chutes', -56, 58, 25], ['Surf Avenue', -72, 0, 4],
      ['Dreamland, 1904–1911', 4, -14, 24, 1904.37, 1911.4], ['Beacon Tower, about 375 ft', 25, -25.5, 119, 1904.37, 1911.4], ['Dreamland burned on May 27, 1911', 25, -30, 12, 1911.4, 1921], ['Wonder Wheel, 1920 · 150 ft', -66, -40, 47, 1920.41], ['The Cyclone, 1927', -2, -23, 27, 1927.48],
      ['Culver Depot', 74, 38, 16], ['The beach', -30, -66, 5]] },
];

// Squares, Washington Square's buried past, and the crossings over and under the rivers.
// Facts checked against Wikipedia (Commissioners' Plan, Union Square, Madison Square Park, Herald Square,
// Times Square, Washington Square Park, Holland Tunnel, the list of New York City bridges and tunnels).
Object.assign(SPOTS, {
  squares: {
    title: 'Squares: where Broadway crosses the grid', lon: -73.9893, lat: 40.7445,
    body: [
      'The Commissioners\' Plan of 1811 laid straight streets and avenues over Manhattan and left very little room for parks. One open space it kept was "the Parade", about 240 acres between 23rd and 34th Streets set aside in 1807 for military drills. It shrank to about 90 acres in 1814 and was later given up almost entirely.',
      'Broadway is older than the grid and runs on a slant across it. Wherever it crosses an avenue it leaves a wedge or bow tie of land too awkward to build on, and New York turned those leftover spaces into its famous squares.',
      'At 14th Street, Bloomingdale Road (today\'s Broadway) met the Bowery. The angled road made the lots around it hard to use, so the planners made a square at this "union of the two principal thoroughfares of the island", first called Union Place. Union Square opened as a park in July 1839.',
      'At 23rd Street Broadway crosses Fifth Avenue: Madison Square, a small leftover of the old Parade, opened on May 10, 1847. It is named after Madison Cottage, a roadhouse that was itself named for President James Madison. From 1876 to 1882 the Statue of Liberty\'s torch and arm stood in the park to raise money for her pedestal, and the Flatiron Building (1902) fills the wedge at its south end.',
      'At 34th Street Broadway crosses Sixth Avenue at Herald Square, named for the New York Herald, whose building stood there from 1894; the southern half is Greeley Square, after Horace Greeley of the rival Tribune. At 42nd to 47th Streets it crosses Seventh Avenue: Longacre Square, renamed Times Square on April 8, 1904, when The New York Times moved into its new tower. The first ball dropped there on December 31, 1907. At 59th Street Broadway meets Eighth Avenue at Columbus Circle.',
      'Union Square has long been the city\'s gathering place. On September 5, 1882, at least 10,000 workers marched up Broadway past a reviewing stand there, in the first Labor Day parade.',
    ],
    timeline: [[1807, 'The Parade set aside'], [1811, 'The grid ignores Broadway'], [1839, 'Union Square opens'], [1847, 'Madison Square opens'], [1876, 'Liberty\'s torch on display in Madison Square'], [1882, 'First Labor Day parade'], [1894, 'Herald building on Herald Square'], [1904, 'Longacre Square becomes Times Square'], [1907, 'First ball drop']],
  },
  wsq: {
    title: 'Washington Square: a park on top of a graveyard', lon: -73.9973, lat: 40.7308,
    body: [
      'In April 1797 the city bought farm fields north of town for a potter\'s field: a public burial ground for people too poor for a churchyard, and for many who died in the yellow fever epidemics of those years. Between 10,000 and 22,000 people were buried there in a hurry, most without headstones. It closed in 1825. More than 20,000 people are still thought to lie beneath the park.',
      'In 1826 the burial ground was covered over as the Washington Military Parade Ground. In 1849 and 1850 it was remade into the first park on the site, and fine houses went up around it, like the Greek Revival row on the north side.',
      'For the 100th anniversary of George Washington\'s inauguration, in 1889, a temporary arch of plaster and wood went up over Fifth Avenue. People liked it so much that Stanford White designed a permanent one in white marble, 77 feet tall, finished in 1892. Digging its foundations, workers found human remains, a coffin and a gravestone dated 1803; tombstones from as early as 1799 have turned up since.',
      'The "Hangman\'s Elm" in the park\'s northwest corner is often called the old gallows tree, but that is a legend. Records show only one public hanging at the potter\'s field.',
      'Buses and cars once drove right through the park on Fifth Avenue. In 1952 Robert Moses finished plans to extend the avenue through it. Shirley Hayes, Jane Jacobs and their neighbors fought him for seven years, and in August 1959 the park closed to traffic.',
    ],
    timeline: [[1797, 'Potter\'s field'], [1825, 'Burials stop'], [1826, 'Parade ground'], [1850, 'The first park'], [1889, 'Plaster-and-wood arch'], [1892, 'Marble arch'], [1959, 'Closed to traffic']],
  },
  crossings: {
    title: 'Crossing the rivers: bridges and tunnels', lon: -73.997, lat: 40.712,
    body: [
      'Manhattan is an island, and for most of its history the only way across the East and Hudson Rivers was by boat. Robert Fulton\'s steam ferry began crossing to Brooklyn in 1814. The first big crossing was over the narrow Harlem River: the High Bridge (1848) carried the Croton Aqueduct\'s water, not traffic.',
      'The Brooklyn Bridge (1883) was the first to cross the East River, and the longest suspension bridge in the world. Three more followed: the Williamsburg (1903), the first big suspension bridge with steel towers; the Queensboro (1909), a cantilever bridge that rests on Blackwell\'s (now Roosevelt) Island; and the Manhattan Bridge (1909), which carries subway trains. Today about 789 bridges and tunnels tie the city together.',
      'The Hudson is wider, and busy with big ships, so the first road across it went underneath: the Holland Tunnel (1927). Sandhogs dug from both shores at once, pushing steel shields through the mud of the riverbed while compressed air held the water back. They worked in such high pressure that they had to come back out slowly through airlocks; there were 528 cases of the bends, but none was fatal. The Lincoln Tunnel followed in 1937.',
      'The George Washington Bridge (1931) leapt the Hudson with a span of 3,500 feet, almost twice as long as any bridge before it. Its engineer, Othmar Ammann, also designed the Bronx–Whitestone (1939), Throgs Neck (1961) and Verrazzano-Narrows (1964) bridges; the Verrazzano\'s 4,260-foot span was the longest in the world when it opened.',
      'Robert Moses built many of these crossings, paid for with tolls. He wanted a bridge from the Battery to Brooklyn too, but the federal government said no, and the Brooklyn–Battery Tunnel (1950) was dug instead.',
    ],
    timeline: [[1814, 'Steam ferry to Brooklyn'], [1848, 'High Bridge'], [1883, 'Brooklyn Bridge'], [1903, 'Williamsburg Bridge'], [1909, 'Queensboro and Manhattan Bridges'], [1917, 'Hell Gate Bridge'], [1927, 'Holland Tunnel'], [1931, 'George Washington Bridge'], [1936, 'Triborough Bridge'], [1937, 'Lincoln Tunnel'], [1950, 'Brooklyn–Battery Tunnel'], [1964, 'Verrazzano-Narrows Bridge']],
  },
});

EVENTS.push(
  [1797, '1797-04', 'park', 'A potter\'s field', 'The city buys fields north of town for a public burial ground: today\'s Washington Square. More than 20,000 people are thought to lie beneath the park.', -73.9973, 40.7308],
  [1826, '', 'park', 'The potter\'s field becomes a parade ground', 'The burial ground closed in 1825; now it becomes the Washington Military Parade Ground. In 1849–50 it is remade into a park.', -73.9973, 40.7308],
  [1839, '1839-07', 'park', 'Union Square opens', 'A park opens where Bloomingdale Road (Broadway) met the Bowery, the "union of the two principal thoroughfares".', -73.9903, 40.7359],
  [1847, '1847-05-10', 'park', 'Madison Square opens', 'A small leftover of the old military Parade becomes a park where Broadway crosses Fifth Avenue at 23rd Street.', -73.9879, 40.742],
  [1882, '1882-09-05', 'city', 'The first Labor Day parade', 'At least 10,000 workers march up Broadway past a reviewing stand at Union Square.', -73.9903, 40.7359],
  [1892, '1892', 'landmark', 'Washington Square Arch', 'Stanford White\'s marble arch, 77 feet tall, replaces the plaster-and-wood arch of 1889. Digging its foundations, workers find a gravestone dated 1803.', -73.9971, 40.7314],
  [1904, '1904-04-08', 'city', 'Times Square gets its name', 'Longacre Square is renamed for The New York Times, which has moved into its new tower at 42nd Street.', -73.9855, 40.758],
  [1920, '1920-05-30', 'landmark', 'The Wonder Wheel', 'Coney Island\'s 150-foot wheel opens on Memorial Day. Sixteen of its 24 cars slide along curving rails as it turns.', -73.9776, 40.5741],
  [1924, '1924-10-29', 'tunnel', 'The Holland Tunnel holes through', 'Sandhogs digging from New York and New Jersey meet under the Hudson. Chief engineer Clifford Holland died two days earlier.', -74.022, 40.727],
  [1927, '1927-06-26', 'landmark', 'The Cyclone', 'Coney Island\'s wooden roller coaster opens, with a first drop of 58 degrees. A ride costs 25 cents.', -73.9758, 40.5751],
  [1959, '1959-08', 'park', 'Cars leave Washington Square', 'After a seven-year fight led by Shirley Hayes, with Jane Jacobs, the park closes to traffic.', -73.9973, 40.7308],
);
EVENTS.sort((a, b) => a[0] - b[0] || String(a[1] || '').localeCompare(String(b[1] || '')));   // keep the year's events in date order

// Times Square, the 1888 blizzard, the 1965 blackout and the first electric light.
// Facts checked against timessquarenyc.org, Smithsonian Magazine, nycsubway.org and Wikipedia (One Times Square,
// Great Blizzard of 1888, Northeast blackout of 1965, Pearl Street Station, Hotel Astor).
Object.assign(SPOTS, {
  tsquare: {
    title: 'Times Square and the first ball drop', lon: -73.98665, lat: 40.7564,
    views: [{ label: 'See Times Square on New Year\'s Eve, 1907', ll: [-73.98665, 40.7566], dist: 1.0, elev: 13, azim: 203, year: [1904.82, 1963.8, 1907.99] },
      { label: 'Look into the subway under 42nd Street', ll: [-73.98695, 40.75585], dist: 0.55, elev: 9, azim: 208, year: [1904.82, 1963.8, 1910.5] },
      { label: 'See the electric signs of 1935', ll: [-73.98665, 40.7566], dist: 0.85, elev: 16, azim: 215, year: [1904.82, 1963.8, 1935.5] }],
    body: [
      'This was Longacre Square until April 8, 1904, when it was renamed for The New York Times, which was building its new headquarters on the narrow block between Broadway and Seventh Avenue at 42nd Street. The Times Tower rose 363 feet. Its architects, Cyrus Eidlitz and Andrew McKenzie, borrowed the cornice at the top from Giotto\'s bell tower in Florence.',
      'The subway opened under it on October 27, 1904, and the tower and the station were fitted together like a puzzle. The station takes up part of the basement, so some of the building\'s steel reaches out over the tunnel, and its columns stand on cushions of sand to soak up the shaking of the trains. The pressroom was even deeper, about 55 feet down, with four big printing presses.',
      'To celebrate, the Times held a party on December 31, 1904, with fireworks, and some 200,000 people came. Then the city banned the fireworks. For December 31, 1907, the paper lowered a ball of light down the tower\'s flagpole instead: iron and wood, 5 feet across, 700 pounds, with a hundred 25-watt bulbs, built by a young immigrant metalworker named Jacob Starr. It has come down almost every year since. In 1942 and 1943 the city was dimmed for the war, so there was no ball: the crowd stood for a minute of silence and listened to chimes.',
      'On November 6, 1928, the "zipper" began to run round the tower: moving headlines made of 14,800 light bulbs. The first big news was that Herbert Hoover had been elected president. On the miniature, the zipper spells out headlines from this map for whatever year you choose.',
      'The Hotel Astor, with its roof garden, opened in 1904 between 44th and 45th Streets and was torn down in 1967. The Times itself moved round the corner in 1913. In 1963 the tower was stripped to its steel and covered in plain marble panels, but it is still there under all the signs.',
      'The miniature squeezes several blocks onto one stand. The Times Tower follows the real one; the other buildings and most of the signs are made up to suggest the square.',
    ],
    timeline: [[1904, 'Longacre Square becomes Times Square (April 8); the subway opens (October 27)'], [1905, 'The Times moves in (January 1)'], [1907, 'The first ball drop (December 31)'], [1913, 'The Times moves to 43rd Street'], [1928, 'The zipper starts (November 6)'], [1942, 'No ball for two wartime years'], [1963, 'The tower is stripped to its frame'], [1967, 'Hotel Astor torn down']],
  },
  blizzard: {
    title: 'The Blizzard of 1888', lon: -73.9862, lat: 40.7345,
    body: [
      'It was raining on Sunday, March 11, 1888. That night the rain turned to snow, and it kept coming for about 36 hours. Around 22 inches fell on New York. The wind did the real damage: it piled the snow into drifts 15 to 30 feet high in many parts of the city, and one drift in Gravesend, Brooklyn, was measured at 52 feet.',
      'The elevated trains were the city\'s rapid transit, and they ran out in the open. By ten in the morning on Monday the 12th, not one in ten was moving. Riders sat for hours in cars stuck between stations; the Sun reckoned that at least 50,000 people were caught that way. A man with two ladders tied together charged them 25 cents each to climb down.',
      'More than 400 people died in the storm along the East Coast, about 200 of them in New York City (the counts vary). Telegraph and telephone wires came down everywhere, and afterwards the city began to put them underground.',
      'The New York Times wrote that the city needed "a really rapid transit which cannot be made inoperable by storms". A plan for a subway followed in 1894, digging began in 1900, and the first line opened in 1904. Boston got there first, in 1897.',
    ],
    timeline: [[1888, 'The blizzard (March 11–14)'], [1894, 'A subway plan is agreed'], [1900, 'Digging begins'], [1904, 'The subway opens']],
  },
  blackout: {
    title: 'The blackout of 1965', lon: -73.957, lat: 40.7615,
    body: [
      'At 5:27 in the afternoon of November 9, 1965, the lights in New York City began to flicker, and then went out. A safety relay at a power station near Niagara Falls, in Ontario, had been set wrong. It switched off a line that was working normally, the power rushed onto the other lines, and they failed one after another.',
      'It was the rush hour. More than 800,000 people were trapped in the subway. In all, about 30 million people across 80,000 square miles lost their power, some for as long as 13 hours.',
      'Staten Island and part of Brooklyn stayed lit, because their power station was cut off from the rest of the network in time. The sky was clear and the moon was full, which helped people walk home.',
      'Parts of Brooklyn had power again by 11 p.m., and the rest of the borough by midnight. The whole city was back to normal by nearly seven the next morning.',
    ],
    timeline: [[1965, 'November 9, 5:27 p.m.: the lights go out'], [1965, 'November 10, nearly 7 a.m.: power is back']],
  },
});
EVENTS.push(
  [1882, '1882-09-04', 'city', 'Electric light comes to New York', 'Thomas Edison\'s Pearl Street station starts up and lights 400 lamps for its first 82 customers in lower Manhattan.', -74.0045, 40.7075],
  [1907, '1907-12-31', 'city', 'The first New Year\'s ball', 'A ball of iron and wood with a hundred light bulbs is lowered from the Times Tower\'s flagpole at midnight.', -73.98665, 40.7564],
  [1928, '1928-11-06', 'city', 'Headlines in lights circle Times Square', 'On election night a new kind of sign starts running around the Times Tower: the news, spelled out in 14,800 light bulbs that seem to move. People call it "the zipper" because the words zip past. Its first headline says that Herbert Hoover is president. Times Square had bright electric ads long before this, from 1904, but this was the first sign there that told you the news.', -73.98665, 40.7564],
  [1965, '1965-11-09', 'city', 'The great blackout', 'Power fails across the Northeast at rush hour. More than 800,000 people are trapped in the subway.', -73.957, 40.7615],
);
EVENTS.sort((a, b) => a[0] - b[0] || String(a[1] || '').localeCompare(String(b[1] || '')));
