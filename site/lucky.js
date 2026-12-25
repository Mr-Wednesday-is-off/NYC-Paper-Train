// "I feel lucky": random stories that still make sense. A story is one idea, four to six stops in the order they happened, and a line that connects them.
// Most stops are scenes the map already has (MOMENTS); PLACES adds shorter ones, mostly outside Manhattan.
const LUCKY_IDEAS = {
  arrive: { name: 'Who came here', intro: 'One question at every stop: who gets to be a New Yorker? Follow the line.', end: 'Some people came by choice and some in chains. At almost every stop, somebody said that the newcomers did not belong here. They built the city anyway.' },
  rails: { name: 'What the trains changed', intro: 'A line on a map is a decision. Watch what happens to the places a train reaches, and to the places it does not.', end: 'Every line here was somebody\'s decision: who gets the train, who gets the noise, and who is still waiting. Look at the map again and ask who decided.' },
  storm: { name: 'Fires, floods and dark nights', intro: 'These are bad days. Watch what each one breaks, and what people change afterward.', end: 'Wider doors, buried wires, bigger pipes, safer trains. Many of the rules around you were written after something went wrong, and often after somebody had already said that it would.' },
  lost: { name: 'Lost places', intro: 'Everything in this story is gone, or almost gone. Some of it wore out. Some of it was in somebody\'s way.', end: 'Some of these places were worn out. Some were in the way. Some were taken from people who had no say. It is worth asking which was which.' },
  war: { name: 'The summer and fall of 1776', intro: 'Thirteen colonies have just called themselves a country. The biggest battles of the war for it are fought right here. The Americans lose nearly all of them.', end: 'New York was lost for seven years. The army was not. Look at who kept it alive: fishermen, farmers, Black and Native soldiers, and a woman who took over a cannon.' },
  play: { name: 'The city at play', intro: 'Skating, dancing, roller coasters, baseball. Fun has a history too.', end: 'Look at who got in. Some of these places kept people out, and some were made by people who had been kept out. The best parties here often started because nobody was invited to the other one.' },
};
// id: [boroughs, { idea: the sentence that leads to this stop }]
const LUCKY_STOPS = {
  // scenes from the timeline
  english: ['manhattan', { arrive: 'New flag, new name, same people.' }],
  remonstrance: ['queens', { arrive: 'Someone in charge says: not those people. Thirty neighbors answer him.' }],
  market1711: ['manhattan', { arrive: 'Not everyone who came here chose to.', lost: 'This building is gone. For 250 years nobody marked the spot.' }],
  revolt1712: ['manhattan', { arrive: 'Some of them decide that they have had enough.', storm: 'This fire was set on purpose.' }],
  abg: ['manhattan', { arrive: 'They were here from the start. The city built on top of them.', lost: 'This one was lost for two hundred years. Then somebody dug.' }],
  sandyground: ['staten', { arrive: 'One family buys land. Then a whole village sails up from Maryland.', lost: 'Dirty water took the work. A fire took the houses.' }],
  sir1860: ['staten', { rails: 'One borough gets a train that goes to a boat.' }],
  siferry: ['staten', { rails: 'A crash in the harbor, and the city buys a ferry.', storm: 'It starts with two boats and one bad moment.' }],
  verrazzano: ['staten brooklyn', { rails: 'This time the city builds for cars. There is no train on it.', lost: 'Every big bridge lands on somebody\'s house.' }],
  clipper: ['queens', { play: 'Everybody comes out to watch a boat fly.', lost: 'For about ten years, the fanciest way to travel took off from the water in Queens.' }],
  satchmo: ['queens', { arrive: 'He could live anywhere. He picks a block in Corona.', play: 'You know he is home when you hear the horn.' }],
  brooklyn76: ['brooklyn', { war: 'It starts badly.', lost: 'The farm is gone. The creek is a canal.' }],
  escape76: ['brooklyn manhattan', { war: 'Nine thousand men, one river, one night.', storm: 'Sometimes bad weather is the best thing that can happen.' }],
  pell76: ['bronx', { war: 'The same fishermen turn up in the Bronx.' }],
  corbin76: ['manhattan', { war: 'One last hill.' }],
  horsecar: ['manhattan', { rails: 'It begins with a horse.' }],
  poewinter: ['bronx', { lost: 'A famous writer moves to the country. The country is the Bronx.' }],
  senecaup: ['manhattan', { arrive: 'A man who shines shoes buys a piece of the island.', lost: 'It starts with three lots of land and $125.' }],
  senecalife: ['manhattan', { arrive: 'Thirty years later there are churches, gardens and a school.', lost: 'Take a good look around.' }],
  seneca: ['manhattan', { arrive: 'A village is in the way of a park.', lost: 'A village is in the way of a park.' }],
  skating: ['manhattan', { play: 'The new park has one big hit, and it is frozen.' }],
  firstel: ['manhattan', { rails: 'Somebody has an idea: put the train in the air.' }],
  angel: ['manhattan', { play: 'The park gets an angel.' }],
  ride110: ['manhattan', { rails: 'The train climbs over the edge of the city.' }],
  exclusion: ['manhattan', { arrive: 'For one group of people, the door is closed by law.' }],
  bbridge: ['manhattan brooklyn', { rails: 'Two cities want to be one. First they need a bridge.' }],
  bkel: ['brooklyn', { rails: 'Brooklyn wants trains in the air too.' }],
  liberty: ['manhattan', { arrive: 'A statue goes up in the harbor. It is not about immigrants yet. It will be.' }],
  blizzard: ['manhattan', { storm: 'It starts as rain.' }],
  circle: ['manhattan', { arrive: 'People who are looked down on buy the city a monument.' }],
  luna: ['brooklyn', { play: 'At the end of the train line, somebody turns on a quarter of a million lights.', lost: 'It was made of plaster and light bulbs. It could not last.' }],
  williamsburg: ['brooklyn manhattan', { arrive: 'Families on the crowded side of the river look across and see room.', rails: 'A second bridge, and this one has trains.' }],
  whyels: ['manhattan', { rails: 'Everybody wants to go north, and nobody can move.' }],
  whysub: ['manhattan bronx', { rails: 'A map with a strange corner in it. Somebody with money did that.' }],
  subway: ['manhattan', { rails: 'The train goes underground.' }],
  whytubes: ['manhattan', { rails: 'There is a river in the way.' }],
  gctopen: ['manhattan', { rails: 'A crash in the smoke changes the shape of the city.' }],
  whydual: ['manhattan brooklyn queens bronx', { arrive: 'Families in the crowded tenements get a way out for a nickel.', rails: 'The city sends trains to empty fields, on purpose.' }],
  corona: ['queens', { arrive: 'Some of them get off here, where the crops used to be.', rails: 'People laugh at a train through farmland. For about a month.' }],
  whyind: ['manhattan bronx queens brooklyn', { rails: 'A mayor holds a grudge, and the city gets a subway.' }],
  whyunify: ['manhattan brooklyn bronx queens', { rails: 'Five cents was a promise nobody could afford to keep.', lost: 'One owner takes over, and starts turning off the lights.' }],
  lastel: ['manhattan bronx', { rails: 'The sun comes back to Third Avenue. The train does not.', lost: 'Some people cheered when this one went.' }],
  whystop: ['manhattan queens bronx', { rails: 'Dotted lines on a map, and holes in the street.', lost: 'You can also lose a place before it is ever built.' }],
  gctsaved: ['manhattan', { lost: 'This one was next on the list. Then people spoke up.', rails: 'A bankrupt railroad has a plan for its own roof.' }],
  ellis: ['manhattan', { arrive: '11,747 people in one day.' }],
  balldrop: ['manhattan', { play: 'A newspaper has an idea for New Year\'s Eve.' }],
  zoocourt: ['bronx', { play: 'You can take the subway to see an elephant.' }],
  monorail: ['bronx', { rails: 'A train of the future is ready for its first trip.', lost: 'A train of the future. It is hard to find a trace of it now.' }],
  pennopen: ['manhattan', { rails: 'The railroad comes in under the river, to a palace.', lost: 'First you have to see how beautiful it was.' }],
  el4: ['bronx', { rails: 'The train arrives before the city does.' }],
  armoryopen: ['bronx', { play: 'A building made for soldiers turns out to be good for other things.' }],
  ystadium: ['bronx', { play: 'A team is told to leave Manhattan. It does not go far.' }],
  gennaro: ['manhattan', { arrive: 'When you live far from home, you bring your saint with you.', play: 'A street in Little Italy fills with lights.' }],
  lighthouse: ['manhattan', { lost: 'This one was almost lost.' }],
  dtrain: ['bronx', { rails: 'The city builds a subway of its own, all the way up the Grand Concourse.' }],
  apollo: ['manhattan', { arrive: 'Some of the people who came here were Americans already. They were running from the South.', play: 'A theater that kept Black people out opens again, for them.' }],
  highline: ['manhattan', { rails: 'The freight trains finally leave the street.' }],
  kitchen: ['manhattan', { rails: 'A neighborhood between two railroads is about to lose both.', lost: 'A neighborhood is about to meet a tunnel.' }],
  fair: ['queens', { rails: 'In Queens, a subway line is built for a party.', play: 'An ash dump in Queens becomes the World of Tomorrow.', lost: 'It was built to be thrown away.' }],
  arthurave: ['bronx', { arrive: 'The mayor does not like pushcarts. The people who push them need a roof.' }],
  crossbronx: ['bronx', { lost: 'A road needs to go somewhere. People live there.' }],
  pennfall: ['manhattan', { lost: 'Nobody thought they would really do it.', rails: 'The railroad sells its palace.' }],
  mosesbx: ['bronx', { lost: 'One man draws lines on a map of the Bronx.' }],
  blackout: ['manhattan brooklyn queens bronx staten', { storm: 'At rush hour, the lights go out from the north.' }],
  hiphop: ['bronx', { arrive: 'An eighteen-year-old from Jamaica sets up two record players.', play: 'Nobody invited them to the big clubs. So they make their own party.' }],
  johnnys: ['bronx', { play: 'At the end of the bus line, there is fried fish.' }],
  fires: ['bronx', { storm: 'These fires did not take one night. They took ten years.', lost: 'Whole blocks disappear.' }],
  trainshow: ['bronx', { play: 'What if the whole city were made of leaves and bark?' }],
  reef: ['queens', { rails: 'Even a subway car gets to retire.', lost: 'And where do the old trains go?' }],
  sept11: ['manhattan', { storm: 'The sky is perfectly blue.', lost: 'Two towers that could be seen from every borough.' }],
  hlpark: ['manhattan', { rails: 'The freight trains are gone. The tracks are still there.', play: 'What do you do with a railroad that nobody needs?' }],
  sandy: ['manhattan', { storm: 'The harbor comes into the city.', rails: 'The water finds the subway stairs.' }],
  sas: ['manhattan', { rails: 'People were promised this line in the 1920s.' }],
  whales: ['queens', { play: 'The best show at the beach is not on the beach.' }],
  palace: ['manhattan', { play: 'What do you do with a theater that is in the way?', lost: 'This one is saved, in the strangest possible way.' }],
  // the shorter stops
  p_burial: ['manhattan', { arrive: 'Not everyone chose to come.' }],
  p_flushing: ['queens', { arrive: 'A small town in Queens tells the governor that he is wrong.' }],
  p_fire1835: ['manhattan', { storm: 'It is so cold that the rivers are frozen.' }],
  p_sandyground: ['staten', { arrive: 'Free Black families come to Staten Island for the oysters.', lost: 'A town that lived on oysters needs clean water.' }],
  p_quarantine: ['staten', { arrive: 'What do you do with newcomers who are sick?', storm: 'This fire was not an accident.' }],
  p_weeks: ['brooklyn', { arrive: 'Some people had to build their own town to be safe.', lost: 'A whole village is forgotten. Then somebody goes up in an airplane.' }],
  p_slocum: ['bronx', { arrive: 'A whole neighborhood gets on a boat.', storm: 'It is a beautiful morning for a boat trip.' }],
  p_ferry: ['staten', { rails: 'One borough still goes to work by boat.', play: 'The best boat ride in the city does not cost anything.' }],
  p_triangle: ['manhattan', { arrive: 'The newcomers go to work. This is what the work was like.', storm: 'It is almost time to go home.' }],
  p_corona: ['queens', { arrive: 'The train reaches empty fields, and people follow it.', rails: 'A train is built to nowhere. That is the point.' }],
  p_malbone: ['brooklyn', { rails: 'A strike, a man who was never trained, and a curve.', storm: 'A strike, a man who was never trained, and a curve.' }],
  p_tunnel: ['staten brooklyn', { rails: 'Staten Island is promised a subway.', lost: 'You can lose something you never had.' }],
  p_ebbets: ['brooklyn', { play: 'One man walks out to first base, and baseball changes.', lost: 'Brooklyn thought it would have its team forever.' }],
  p_dump: ['staten', { lost: 'What a city throws away has to go somewhere.' }],
  p_puerto: ['bronx', { arrive: 'For the first time, people come by airplane.' }],
  p_freedom: ['bronx', { play: 'For five summers, the Bronx has its own Disneyland.', lost: 'For five summers, the Bronx had its own Disneyland.' }],
  p_shea: ['queens', { play: 'Nobody can hear the music.', lost: 'The loudest night of a stadium that is gone.' }],
  p_carnival: ['brooklyn', { arrive: 'A party from the Caribbean needs a wider street.', play: 'A party from the Caribbean needs a wider street.' }],
  p_brighton: ['brooklyn', { arrive: 'At the end of the subway line there is a new language.' }],
  p_breezy: ['queens', { storm: 'There is water everywhere, and nobody can put out the fire.' }],
  p_midland: ['staten', { storm: 'On Staten Island the water comes faster than people can leave.' }],
  p_seven: ['queens', { arrive: 'And today?', rails: 'Get on the 7 and go around the world.' }],
};
const LUCKY_PLACES = [
  { id: 'p_burial', t: 1712, title: 'The burial ground', ll: [-74.0043, 40.7145], dist: 1.3, elev: 32, azim: 200, place: 'The African Burial Ground', light: 'gold', text: 'Around 1626 the Dutch West India Company brought eleven enslaved African men here to build the town. Thousands of people followed, against their will. They were not allowed a grave in the churchyard, so they buried their families outside the wall. Perhaps 15,000 people lie here. The city built on top of them and forgot. In 1991 workers digging for an office building found them again.' },
  { id: 'p_flushing', t: 1657.99, title: 'Thirty names on a letter', ll: [-73.829, 40.763], dist: 2.2, elev: 28, azim: 200, place: 'Flushing', text: 'Governor Stuyvesant has forbidden Quakers to pray together. On December 27, 1657, thirty people in Flushing sign a letter to say no: anyone may come to their town in peace, whatever they believe. Not one of the thirty is a Quaker. Stuyvesant arrests the leaders. But a few years later his own company tells him to stop. Some people call the letter the beginning of religious freedom in America.' },
  { id: 'p_fire1835', t: 1835.96, title: 'The night the hoses froze', ll: [-74.0095, 40.7058], dist: 1.4, elev: 28, azim: 160, place: 'The Great Fire', fire: 1, light: 'night', text: 'December 16, 1835. It is so cold that both rivers are frozen. When a warehouse catches fire, firefighters chop holes in the ice, but the water freezes in the hoses. The fire burns 17 city blocks and more than 500 buildings, most of the business district. Seven years later clean water flows into the city from the Croton River, enough to drink and enough to fight a fire.' },
  { id: 'p_sandyground', t: 1850, title: 'Sandy Ground', ll: [-74.2150, 40.5430], dist: 1.9, elev: 30, azim: 190, place: 'Sandy Ground', text: 'After slavery ends in New York in 1827, free Black families buy land at the south end of Staten Island. Many know the oyster business, and the oysters here are excellent. They build houses, a church and a town. By about 1916 the harbor is too dirty for oysters. In 1963 a fire burns most of the old houses. But some of the families stayed, so it is one of the oldest free Black communities in the country.' },
  { id: 'p_quarantine', t: 1858.67, title: 'They burned the hospital', ll: [-74.0760, 40.6410], dist: 1.6, elev: 26, azim: 80, place: 'The Quarantine', fire: 1, light: 'night', text: 'Ships full of immigrants have to stop here. Anyone who might have yellow fever or smallpox goes to this hospital. The neighbors are afraid, and they also worry about what their land is worth. On the night of September 1, 1858, the patients are carried out and the buildings burn. The next night the neighbors come back for the rest. A judge decides that they were only defending themselves, and the leaders go free.' },
  { id: 'p_weeks', t: 1863.54, title: 'The village that opened its doors', ll: [-73.9250, 40.6745], dist: 1.5, elev: 28, azim: 200, place: 'Weeksville', text: 'In 1838 James Weeks, who had once been enslaved, bought land here, and Black families built their own town around it, with a school and churches. In July 1863, white mobs attack Black people in Manhattan. Many run to Weeksville, and Weeksville takes them in. Later the city grew over it and forgot it. In 1968 a historian and a pilot flew over Brooklyn with an old map, looked down, and found four of the houses.' },
  { id: 'p_slocum', t: 1904.455, title: 'The General Slocum', ll: [-73.8990, 40.8010], dist: 2.3, elev: 26, azim: 215, place: 'North Brother Island', fire: 1, text: 'June 15, 1904. A German church from the Lower East Side has rented a steamboat for its yearly picnic. Almost everyone on board is a mother or a child. The boat catches fire. The hoses are rotten and burst. The life jackets fall apart. The captain runs it onto this island, but 1,021 people die. Until 2001 it was the deadliest day in the city\'s history. The boat had passed its safety inspection only weeks before.' },
  { id: 'p_ferry', t: 1905.815, title: 'The orange boat', ll: [-74.0560, 40.6650], dist: 4.6, elev: 24, azim: 210, place: 'The Staten Island Ferry', light: 'gold', text: 'In October 1905 the city takes over the ferry to Staten Island. Private boats had been crowded, late and sometimes deadly. Bridges and tunnels tie the other boroughs together, but Staten Island never gets a subway to Manhattan. So the boat still goes, day and night. Since 1997 it has been free. You pass the Statue of Liberty on the way.' },
  { id: 'p_triangle', t: 1911.228, title: 'The locked door', ll: [-73.9955, 40.7300], dist: 1.0, elev: 22, azim: 200, place: 'The Triangle factory', fire: 1, text: 'Saturday, March 25, 1911, 4:40 in the afternoon. Fire breaks out in a shirt factory near Washington Square. The workers are mostly young Jewish and Italian immigrants, many of them teenagers. The bosses keep a door locked, because they think the workers steal. 146 people die in about 18 minutes. After that, New York writes new laws: doors that open, sprinklers, fire drills, shorter hours for children.' },
  { id: 'p_corona', t: 1917.31, title: 'A subway to the fields', ll: [-73.8627, 40.7498], dist: 2.6, elev: 26, azim: 200, place: '103rd Street, Corona', text: 'On April 21, 1917, the elevated line that is now the 7 opens to Corona. There is not much here yet. That is how it works in Queens: first the train, then the city. Within a few years there are six-story apartment houses on the old fields. Trains reach Flushing in 1928. The first piece of the line, a tunnel under the East River, had been started 25 years earlier by the piano maker William Steinway.' },
  { id: 'p_malbone', t: 1918.838, title: 'The curve at Malbone Street', ll: [-73.9627, 40.6630], dist: 1.4, elev: 24, azim: 200, place: 'Malbone Street', light: 'dusk', text: 'November 1, 1918. The motormen are on strike, so the company puts an office worker in the front of a rush-hour train. He has almost no training. The curve before the tunnel is marked 6 miles an hour. He takes it at more than 30. At least 93 people die, in one of the worst train crashes in American history. The street had such a terrible name after that that the city changed it to Empire Boulevard.' },
  { id: 'p_tunnel', t: 1923.285, title: 'The subway that stops under the water', ll: [-74.0390, 40.6410], dist: 3.4, elev: 30, azim: 200, place: 'The tunnel to nowhere', text: 'In April 1923 the mayor breaks ground in Bay Ridge for a subway under the harbor to Staten Island. A few months later there is a ceremony on the other side too. Then the politicians fight about money and freight trains, and in 1925 the work stops. The tunnel goes about 150 feet out under the water and ends. It is still there. Staten Island is still waiting.' },
  { id: 'p_ebbets', t: 1947.288, title: 'Number 42 at Ebbets Field', ll: [-73.9580, 40.6650], dist: 1.2, elev: 24, azim: 200, place: 'Ebbets Field', text: 'For more than 60 years, no Black player has been allowed in the major leagues. On April 15, 1947, Jackie Robinson plays first base for the Brooklyn Dodgers. Other teams shout at him. He keeps winning. Ten years later the owner moves the Dodgers to Los Angeles, because he wants a new stadium and cannot get the land. In 1960 Ebbets Field is torn down. Apartment houses stand there now.' },
  { id: 'p_dump', t: 1948, title: 'The biggest dump in the world', ll: [-74.1870, 40.5760], dist: 4.2, elev: 30, azim: 170, place: 'Fresh Kills', text: 'In 1948 the city begins to dump garbage on a salt marsh in Staten Island. It is supposed to be for a few years. It goes on until March 2001, and the trash grows into real hills. After September 11, what was left of the World Trade Center was brought here and searched by hand. Now it is slowly turning into a park almost three times the size of Central Park.' },
  { id: 'p_puerto', t: 1953, title: 'The first airplane migration', ll: [-73.9172, 40.8165], dist: 2.0, elev: 26, azim: 200, place: 'The Hub, South Bronx', text: 'People from Puerto Rico have been American citizens since 1917, so nobody can stop them at the door. In the 1950s a cheap night flight brings them to New York. In 1953 alone, 75,000 people leave the island. Many settle in East Harlem and here in the South Bronx. They are citizens, and still landlords and bosses often tell them no. A few years later their children will help to invent salsa and hip-hop.' },
  { id: 'p_freedom', t: 1960.468, title: 'Freedomland', ll: [-73.8300, 40.8740], dist: 2.2, elev: 32, azim: 180, place: 'Freedomland U.S.A.', text: 'In June 1960 a theme park opens in the Bronx, shaped like a map of the United States. You can visit old New York, the Wild West and San Francisco. Again and again Chicago burns down, and children help the firefighters put it out. It lasts five summers. In 1964 it goes bankrupt. Co-op City, one of the biggest groups of apartment buildings in the world, is built on part of the land.' },
  { id: 'p_shea', t: 1965.62, title: 'The Beatles at Shea', ll: [-73.8480, 40.7557], dist: 1.6, elev: 26, azim: 200, place: 'Shea Stadium', light: 'night', text: 'August 15, 1965. The stadium in Queens is one year old. The Beatles run out to a little stage in the middle of the baseball field, and 55,600 people start to scream. The band cannot hear itself play. It is one of the first big rock concerts in a stadium. Shea was torn down in 2009, and its place is a parking lot for the stadium next door.' },
  { id: 'p_carnival', t: 1969.665, title: 'Carnival moves to Brooklyn', ll: [-73.9470, 40.6692], dist: 1.6, elev: 24, azim: 200, place: 'Eastern Parkway', text: 'In the 1930s Jessie Waddell and her friends from Trinidad gave costume parties in Harlem, in rooms like the Savoy Ballroom. Later there was a parade. In 1964 the city took the permit away. So the party moved to where many Caribbean families now lived. In 1969 it got Eastern Parkway in Brooklyn, one of the widest streets in the city. Every Labor Day, more than a million people come.' },
  { id: 'p_brighton', t: 1979, title: 'Little Odessa', ll: [-73.9614, 40.5776], dist: 1.5, elev: 22, azim: 160, place: 'Brighton Beach', text: 'In the 1970s the Soviet Union begins to let some of its Jewish citizens leave. Thousands of them come to Brighton Beach, where the apartments are cheap and the sea looks a little like the Black Sea at Odessa. There are older neighbors here who survived the Holocaust. Under the elevated train the store signs change to Russian. Later more people come from Ukraine, Uzbekistan and other places.' },
  { id: 'p_breezy', t: 2012.829, title: 'The fire in the flood', ll: [-73.9270, 40.5560], dist: 1.9, elev: 24, azim: 200, place: 'Breezy Point', fire: 1, light: 'night', rain: 0.6, text: 'October 29, 2012, the night of Hurricane Sandy. At the far end of Queens, the sea and the bay meet in the middle of Breezy Point. Then a house catches fire. The wind carries it from roof to roof. The streets are full of water, so the fire trucks can hardly get in. By morning 111 buildings are gone. Many of the people who lived here were firefighters.' },
  { id: 'p_midland', t: 2012.8285, title: 'The shore of Staten Island', ll: [-74.0890, 40.5740], dist: 2.4, elev: 24, azim: 200, place: 'Midland Beach', light: 'night', rain: 0.7, text: 'October 29, 2012. The storm pushes the ocean over the beach and into streets of small houses. Many had been built as summer cottages, on land that used to be marsh. Sandy kills 43 people in New York City, most of them on Staten Island. Afterward some neighborhoods ask the state to buy their homes and give the land back to the water.' },
  { id: 'p_seven', t: 2019, title: 'The 7 train today', ll: [-73.8913, 40.7466], dist: 1.8, elev: 22, azim: 200, place: '74th Street, Jackson Heights', text: 'Ride the 7 across Queens and look down. At 74th Street there is food from India, Nepal, Tibet and Bangladesh. A few stops on, it is Colombia, Ecuador and Mexico. At the end of the line, it is China and Korea. Almost half of the people in Queens were born in another country. More languages are spoken along these tracks than almost anywhere on earth.' },
];
// some stops belong together: when one follows the other, this sentence is used
const LUCKY_PAIRS = {
  'apollo>p_carnival': 'The Savoy Ballroom had costume parties from the Caribbean. Now the party goes outdoors.',
  'pennopen>pennfall': 'It was supposed to stand for hundreds of years. It stood for 53.',
  'p_quarantine>exclusion': 'First people burn a hospital. Then the government writes a law.',
  'p_quarantine>ellis': 'The hospital was moved to little islands in the harbor. So was the door to America.',
  'seneca>skating': 'The village is gone. The park opens.',
  'p_slocum>p_triangle': 'Rotten hoses then. A locked door now.',
  'sandy>p_breezy': 'The same night, at the other end of the city.',
  'p_midland>p_breezy': 'The same night, across the water.',
  'p_corona>fair': 'Past the fields there was a mountain of ashes. Now look.',
  'fair>p_shea': 'A second world\'s fair came to the same park in 1964, with a new stadium next door.',
  'crossbronx>fires': 'First the road. Then the landlords stop fixing things.',
  'fires>p_seven': 'People who had lost everything rebuilt the Bronx. People from everywhere filled Queens.',
  'luna>fair': 'The last word in electric dreams, again. This time in Queens.',
  'p_tunnel>sas': 'Staten Island is still waiting. So was the Upper East Side.',
  'p_puerto>hiphop': 'The children grow up.',
  'ystadium>p_ebbets': 'Across town, another ballpark.',
};
const LUCKY_ORDER = ['manhattan', 'brooklyn', 'queens', 'bronx', 'staten'];
const luckyRng = seed => { let s = (seed >>> 0) || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// everything a story can stop at, for one idea and a set of boroughs (none: all five)
function luckyPool(idea, boros, byId) { const B = boros && boros.length ? boros : LUCKY_ORDER; return Object.keys(LUCKY_STOPS).filter(id => byId(id) && LUCKY_STOPS[id][1][idea] && LUCKY_STOPS[id][0].split(' ').some(b => B.includes(b))); }
// make up a story: { idea, boros, stops: [ids in order] }
function luckyStory({ idea, boros, seed, seen, byId }) {
  const R = luckyRng(seed ?? Math.floor(Math.random() * 1e9)), pick = a => a[Math.floor(R() * a.length)], names = Object.keys(LUCKY_IDEAS);
  let B = boros && boros.length ? LUCKY_ORDER.filter(b => boros.includes(b)) : null;
  if (!B) { const r = R(); if (r > 0.4) { const n = r > 0.8 ? 3 : 2, L = LUCKY_ORDER.slice(); B = []; while (B.length < n) B.push(L.splice(Math.floor(R() * L.length), 1)[0]); B = LUCKY_ORDER.filter(b => B.includes(b)); } }   // sometimes two boroughs, sometimes three, often all five
  const ok = names.filter(k => luckyPool(k, B, byId).length >= 4 && (!B || B.every(b => luckyPool(k, [b], byId).length)));
  if (!idea || !names.includes(idea)) idea = pick(ok.length ? ok : names);
  let pool = luckyPool(idea, B, byId); if (pool.length < 3) { if (!(boros && boros.length)) B = null; if (pool.length < 2) { B = null; } pool = luckyPool(idea, B, byId); }
  const n = Math.min(pool.length, pool.length > 9 ? 5 + (R() < 0.35 ? 1 : 0) : pool.length > 5 ? 5 : 4), out = [], T = id => byId(id).t, bo = id => LUCKY_STOPS[id][0].split(' ');
  const w = id => { let k = id.startsWith('p_') ? 1 : 1.5; if (seen && seen.includes(id)) k *= 0.18; const c = out.filter(o => bo(o).some(b => bo(id).includes(b))).length; k *= 1 / (1 + c * 1.1); for (const o of out) { const g = Math.abs(T(o) - T(id)); if (g < 4) k *= 0.35; if (LUCKY_PAIRS[o + '>' + id] || LUCKY_PAIRS[id + '>' + o]) k *= 2.4; } return k; };
  const take = L => { const W = L.map(w), s = W.reduce((a, b) => a + b, 0); let r = R() * s; for (let i = 0; i < L.length; i++) if ((r -= W[i]) <= 0) return L[i]; return L[L.length - 1]; };
  for (const b of B || []) { if (out.some(o => bo(o).includes(b))) continue; const L = pool.filter(id => bo(id).includes(b) && !out.includes(id)); if (L.length && out.length < n) out.push(take(L)); }   // every borough you asked for gets a stop
  while (out.length < n) { const L = pool.filter(id => !out.includes(id)); if (!L.length) break; out.push(take(L)); }
  out.sort((a, b) => T(a) - T(b));
  return { idea, boros: B, stops: out };
}
const luckyCode = s => [s.idea, ...s.stops].join('.');
function luckyParse(code, byId) { const [idea, ...ids] = String(code || '').split('.'); const stops = ids.filter(id => LUCKY_STOPS[id] && byId(id)); if (!LUCKY_IDEAS[idea] || stops.length < 2 || stops.length > 8) return null; return { idea, boros: null, stops: [...new Set(stops)] }; }
