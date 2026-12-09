"""Time-stamped transit network for NYC Paper Terrain.
Every segment: opened/closed dates from Wikipedia line articles + nycsubway.org IRT timeline (fetched Dec 2026).
Geometry: MTA station coordinates (mta-subway-stations npm package, from MTA Stations.csv), a fitted Manhattan
street-grid model for vanished elevated lines, and hand-placed waypoints elsewhere (approximate)."""
import json, math, pickle
from geo import *

ST = {r['Station ID']: r for r in json.load(open(DATA + '/package/stations.json'))}
at, OFF, *_ = manhattan_grid(ST)


def G(ave, st):
    return at(ave, st)


def s(i):
    return ('s', i)


# 4th Ave (Brooklyn) parallel-avenue offsets: 3rd Ave / 5th Ave are one block either side
def bk_off(lon, lat, k):  # k=+1 -> 5th Ave side (SE), -1 -> 3rd Ave side (NW)
    return (lon + 0.00223 * k, lat - 0.00119 * k)


def stll(i):
    r = ST[str(i)]
    return (float(r['GTFS Longitude']), float(r['GTFS Latitude']))


SEGS = []


def seg(id, line, group, trunk, ops, opened, closed, path, struct=None, note=''):
    SEGS.append(dict(id=id, line=line, group=group, trunk=trunk, ops=ops, open=opened, close=closed,
                     path=path, struct=struct, note=note))


# ---------- operator periods ----------
MRY = lambda o: [[o, 'mry'], ['1903-04-01', 'irt'], ['1940-06-12', 'city_irt']]
IRT = lambda o: [[o, 'irt'], ['1940-06-12', 'city_irt']]
BKEL = lambda o: [[o, 'bkel'], ['~1899', 'brt'], ['1923', 'bmt'], ['1940-06-01', 'city_bmt']]
STEAMB = lambda o, b='~1899': [[o, 'steam'], [b, 'brt'], ['1923', 'bmt'], ['1940-06-01', 'city_bmt']]
BRT = lambda o: [[o, 'brt'], ['1923', 'bmt'], ['1940-06-01', 'city_bmt']]
BMT = lambda o: [[o, 'bmt'], ['1940-06-01', 'city_bmt']]
IND = lambda o: [[o, 'ind'], ['1940-06-01', 'city_ind']]

SF_EL = (-74.0130, 40.7013)  # South Ferry elevated terminal
BATT = (-74.0156, 40.7061)   # Battery Place & Greenwich St
CHATHAM = (-73.9982, 40.7136)

# =====================================================================================
# MANHATTAN ELEVATED LINES
# =====================================================================================
L9 = 'Ninth Avenue El'
GREENWICH = [(-74.0138, 40.7076), (-74.0122, 40.7108)]
seg('n9-1', L9, 'Manhattan els', 'el', MRY('1868-07-03'), '1868-07-03', '1940-06-11', [BATT] + GREENWICH, 'el',
    "Charles T. Harvey's West Side & Yonkers Patent Railway: a cable-pulled test line over Greenwich Street, New York's first elevated railway.")
seg('n9-2', L9, 'Manhattan els', 'el', MRY('1870'), '1870', '1940-06-11',
    [GREENWICH[-1], (-74.0115, 40.7135), (-74.0110, 40.7160), (-74.0103, 40.7200), (-74.0095, 40.7238), (-74.0088, 40.7280),
     (-74.0080, 40.7330), (-74.0072, 40.7375), (-74.0068, 40.7395), G('9', 14), G('9', 23), G('9', 30)], 'el',
    'Public service up Greenwich Street and Ninth Avenue (cable cars replaced by small steam locomotives in 1871).')
seg('n9-3', L9, 'Manhattan els', 'el', MRY('1873-07-30'), '1873-07-30', '1940-06-11', [G('9', 30), G('9', 34)], 'el')
seg('n9-4', L9, 'Manhattan els', 'el', MRY('1875-11-06'), '1875-11-06', '1940-06-11', [G('9', 34), G('9', 42)], 'el')
seg('n9-5', L9, 'Manhattan els', 'el', MRY('1876-01-18'), '1876-01-18', '1940-06-11', [G('9', 42), G('9', 50), G('9', 53), G('9', 59)], 'el')
seg('n9-6', L9, 'Manhattan els', 'el', MRY('1879-06-09'), '1879-06-09', '1940-06-11', [G('9', 59), G('9', 72), G('9', 81)], 'el',
    'West Side line opens up Columbus Avenue (shared by Sixth Avenue trains via 53rd Street).')
seg('n9-7', L9, 'Manhattan els', 'el', MRY('1879-06-21'), '1879-06-21', '1940-06-11', [G('9', 81), G('9', 93), G('9', 104)], 'el')
seg('n9-8', L9, 'Manhattan els', 'el', MRY('1879-09-17'), '1879-09-17', '1940-06-11',
    [G('9', 104), G('9', 109.3), (-73.9602, 40.8019), G('8', 110.4), G('8', 116), G('8', 125)], 'el',
    'The famous "Suicide Curve" at 110th Street carries trains from Columbus Avenue over to Eighth Avenue, high above the street.')
seg('n9-9', L9, 'Manhattan els', 'el', MRY('1879-09-27'), '1879-09-27', '1940-06-11', [G('8', 125), G('8', 135)], 'el')
seg('n9-10', L9, 'Manhattan els', 'el', MRY('1879-12-01'), '1879-12-01', '1940-06-11', [G('8', 135), G('8', 145), G('8', 155)], 'el')
seg('n9-11', 'Polo Grounds Shuttle', 'Manhattan els', 'el', IRT('1918-07-01'), '1918-07-01', '1958-08-31',
    [G('8', 155), (-73.9345, 40.8312), (-73.9296, 40.8328), (-73.9262, 40.8336), (-73.9228, 40.8318)], 'el',
    'Ninth Avenue trains cross the Harlem River on the Putnam Bridge to join the Jerome Avenue line. After 1940 this stub survived as the Polo Grounds Shuttle until the Giants left for San Francisco (1958).')
seg('n9-sf', L9, 'Manhattan els', 'el', MRY('1877-04-05'), '1877-04-05', '1940-06-11', [BATT, (-74.0150, 40.7040), SF_EL], 'el')

L6 = 'Sixth Avenue El'
SIXTH_SOUTH = [(-74.0128, 40.7080), (-74.0108, 40.7110), (-74.0098, 40.7128), (-74.0091, 40.7141), (-74.0101, 40.7150),
               (-74.0093, 40.7163), (-74.0066, 40.7194), (-74.0045, 40.7215), (-74.0030, 40.7236), (-74.0010, 40.7265),
               (-73.9988, 40.7296), (-74.0010, 40.7312), stll(167)]
seg('s6-1', L6, 'Manhattan els', 'el', MRY('1878-06-05'), '1878-06-05', '1938-12-04',
    SIXTH_SOUTH + [stll(229), stll(228), stll(227), stll(226), stll(225), G('6', 53)], 'el',
    'Opens from Rector Street up Trinity Place, Church Street, West Broadway and West 3rd Street, then straight up Sixth Avenue.')
seg('s6-2', L6, 'Manhattan els', 'el', MRY('1878-06-05'), '1878-06-05', '1924-06-16', [G('6', 53), G('6', 58)], 'el',
    'Original 58th Street terminal stub at Central Park.')
seg('s6-3', L6, 'Manhattan els', 'el', MRY('1879-06-09'), '1879-06-09', '1938-12-04', [G('6', 53), G('7', 53), G('8', 53), G('9', 53)], 'el',
    'Link along 53rd Street lets Sixth Avenue trains run up the West Side to Harlem.')
seg('s6-4', L6, 'Manhattan els', 'el', MRY('1881'), '1881', '1938-12-04', [BATT, (-74.0128, 40.7080)], 'el',
    'Morris Street connection joins the Sixth and Ninth Avenue lines at the Battery.')

L3 = 'Third Avenue El'
PEARL = [SF_EL, (-74.0115, 40.7028), (-74.0098, 40.7038), (-74.0075, 40.7055), (-74.0055, 40.7068), (-74.0040, 40.7080),
         (-74.0018, 40.7098), (-74.0003, 40.7116), CHATHAM]
BOWERY = [CHATHAM, (-73.9960, 40.7166), (-73.9948, 40.7187), (-73.9935, 40.7210), (-73.9925, 40.7247), (-73.9910, 40.7270),
          G('3', 8), G('3', 14), G('3', 23), G('3', 34), G('3', 42)]
seg('t3-1', L3, 'Manhattan els', 'el', MRY('1878-08-26'), '1878-08-26', '1950-12-22', PEARL, 'el',
    'Opens from South Ferry up Pearl Street to Chatham Square.')
seg('t3-2', L3, 'Manhattan els', 'el', MRY('1878-08-26'), '1878-08-26', '1955-05-12', BOWERY, 'el',
    'Up the Bowery and Third Avenue to 42nd Street (Grand Central).')
seg('t3-gc', 'Third Ave El – Grand Central spur', 'Manhattan els', 'el', MRY('1878-08-26'), '1878-08-26', '1923-12-06',
    [G('3', 42), G('Lex', 42), G('Park', 42)], 'el')
seg('t3-3', L3, 'Manhattan els', 'el', MRY('1878-12-30'), '1878-12-30', '1955-05-12',
    [G('3', 42)] + [G('3', n) for n in (50, 59, 67, 76, 84, 89, 99, 106, 116, 125)] + [G('3', 129)], 'el',
    'Reaches Harlem (129th Street) on December 30, 1878.')
seg('t3-ch', 'Third Ave El – City Hall spur', 'Manhattan els', 'el', MRY('1879-03-17'), '1879-03-17', '1953-12-31',
    [CHATHAM, (-74.0010, 40.7128), (-74.0036, 40.7122)], 'el')
seg('t3-34', 'Third Ave El – 34th St ferry spur', 'Manhattan els', 'el', MRY('1880-07-01'), '1880-07-01', '1930-07-14',
    [G('3', 34), G('2', 34), G('1', 34), (-73.9718, 40.7441)], 'el')
BX3 = [(-73.9296, 40.8082), (-73.9265, 40.8106), (-73.9222, 40.8134)]
seg('t3-4', L3, 'Manhattan els', 'el', MRY('1886-05-17'), '1886-05-17', '1955-05-12', [G('3', 129)] + BX3, 'el',
    'Suburban Rapid Transit carries the el across the Harlem River into the Bronx on a swing bridge.')
seg('t3-5', L3, 'Manhattan els', 'el', MRY('1887-06-16'), '1887-06-16', '1955-05-12', [BX3[-1], (-73.9181, 40.8161)], 'el')
seg('t3-6', L3, 'Manhattan els', 'el', MRY('1887-07-01'), '1887-07-01', '1973-04-29', [(-73.9181, 40.8161), (-73.9145, 40.8200)], 'el')
seg('t3-7', L3, 'Manhattan els', 'el', MRY('1891-07-20'), '1891-07-20', '1973-04-29',
    [(-73.9145, 40.8200), (-73.9110, 40.8240), (-73.9052, 40.8305), (-73.9020, 40.8385), (-73.8965, 40.8470)], 'el',
    'Bronx extension reaches Tremont Avenue–177th Street.')
seg('t3-8', L3, 'Manhattan els', 'el', MRY('1901-07-01'), '1901-07-01', '1973-04-29',
    [(-73.8965, 40.8470), (-73.8940, 40.8505), (-73.8920, 40.8555), (-73.8895, 40.8605)], 'el')
seg('t3-9', L3, 'Manhattan els', 'el', IRT('1920-10-04'), '1920-10-04', '1973-04-29',
    [(-73.8895, 40.8605), (-73.8855, 40.8695), (-73.8830, 40.8735), (-73.8790, 40.8788), (-73.8740, 40.8785), stll(421)], 'el',
    'Final extension up Webster Avenue to Gun Hill Road. The Bronx stub became the last elevated line to close on Manhattan Railway lineage (1973).')

L2 = 'Second Avenue El'
SECOND_S = [CHATHAM, (-73.9950, 40.7141), (-73.9918, 40.7146), (-73.9910, 40.7162), (-73.9903, 40.7180), (-73.9898, 40.7194),
            (-73.9894, 40.7208), (-73.9888, 40.7226), G('1', 1), G('1', 14), G('1', 23), G('2', 23), G('2', 34), G('2', 42), G('2', 50), G('2', 57)]
seg('a2-1', L2, 'Manhattan els', 'el', MRY('1880-03-01'), '1880-03-01', '1942-06-13', SECOND_S, 'el',
    'Opens from Chatham Square along Division Street, Allen Street and First Avenue, jogging west on 23rd Street to Second Avenue.')
seg('a2-2', L2, 'Manhattan els', 'el', MRY('1880-03-01'), '1880-03-01', '1940-06-11', [G('2', 57), G('2', 65)], 'el')
seg('a2-3', L2, 'Manhattan els', 'el', MRY('1880'), '1880', '1940-06-11',
    [G('2', 65)] + [G('2', n) for n in (72, 80, 86, 92, 99, 105, 111, 117, 121, 125, 127)] + [G('3', 129)], 'el',
    'Extended up Second Avenue to Harlem, joining the Third Avenue El.')
seg('a2-q', 'Second Ave El – Queensboro Bridge', 'Manhattan els', 'el', IRT('1917-07-23'), '1917-07-23', '1942-06-13',
    [G('2', 59.5), (-73.9615, 40.7598), (-73.9520, 40.7562), (-73.9440, 40.7526), stll(461)], 'el',
    'Elevated trains run across the Queensboro Bridge to Queensboro Plaza and on to Astoria and Flushing.')

# Brooklyn Bridge railway
seg('bb', 'Brooklyn Bridge railway', 'Brooklyn els', 'bway',
    [['1883-09', 'bridge'], ['1898-06-18', 'brt'], ['1923', 'bmt'], ['1940-06-01', 'city_bmt']], '1883-09', '1944-03-05',
    [(-74.0040, 40.7124), (-73.9988, 40.7078), (-73.9935, 40.7040), (-73.9890, 40.6995)], 'el',
    'Cable-hauled cars shuttle across the new Brooklyn Bridge; from 1898 Brooklyn elevated trains run straight through to Park Row.')

# =====================================================================================
# BROOKLYN ELEVATED LINES (BRT/BMT)
# =====================================================================================
SANDS = (-73.9890, 40.6995)
FERRY = (-73.9935, 40.7028)
YORKWASH = (-73.9890, 40.7015)
HUDPARK = (-73.9798, 40.6966)
GRANDPARK = (-73.9626, 40.6968)
GRANDMYRTLE = (-73.9640, 40.6937)
LM = 'Lexington Avenue El (Brooklyn)'
seg('lx-1', LM, 'Brooklyn els', 'el', BKEL('1885-05-13'), '1885-05-13', '1889-12-09',
    [YORKWASH, (-73.9796, 40.7011), HUDPARK, GRANDPARK, GRANDMYRTLE], 'el',
    "Brooklyn's first elevated line opens from York & Washington Streets near the bridge.")
seg('lx-2', LM, 'Brooklyn els', 'el', BKEL('1885-05-13'), '1885-05-13', '1950-10-13',
    [GRANDMYRTLE, (-73.9612, 40.6878), (-73.9585, 40.6880), (-73.9535, 40.6882), (-73.9502, 40.6885), (-73.9455, 40.6888),
     (-73.9390, 40.6892), (-73.9295, 40.6896), stll(95)], 'el', 'Along Grand and Lexington Avenues to Broadway at Gates Avenue.')
seg('lx-f', 'Fulton Ferry branch', 'Brooklyn els', 'el', BKEL('1885-11-11'), '1885-11-11', '1904-04-11', [FERRY, YORKWASH], 'el')

LMY = 'Myrtle Avenue El'
MYRTLE_W = [(-73.9890, 40.6965), (-73.9862, 40.6940), (-73.9800, 40.6935), (-73.9690, 40.6935), GRANDMYRTLE]
seg('my-0', LMY, 'Brooklyn els', 'el', BKEL('1888-09-01'), '1888-09-01', '1944-03-05', [SANDS, (-73.9893, 40.6982), MYRTLE_W[0]], 'el')
seg('my-1', LMY, 'Brooklyn els', 'el', BKEL('1888-04-10'), '1888-04-10', '1969-10-04', MYRTLE_W, 'el',
    'Union Elevated opens over Myrtle Avenue.')
seg('my-2', LMY, 'Brooklyn els', 'el', BKEL('1889-04-27'), '1889-04-27', '1969-10-04',
    [GRANDMYRTLE, (-73.9600, 40.6940), (-73.9520, 40.6950), stll(288), (-73.9440, 40.6956), (-73.9405, 40.6961), stll(97)], 'el',
    'Myrtle Avenue El reaches Broadway. This stretch (Jay St–Broadway) closed in 1969 and was torn down.')
seg('my-3', LMY, 'Brooklyn els', '6av', BKEL('1889-07-20'), '1889-07-20', None, [s(97), s(114), s(113), s(112)], 'el')
seg('my-4s', 'Lutheran Cemetery line (surface)', 'Brooklyn els', '6av', BKEL('1906-10-01'), '1906-10-01', '1915-02-22',
    [s(112), s(111), s(110), s(109), s(108)], 'surf')
seg('my-4', LMY, 'Brooklyn els', '6av', BKEL('1915-02-22'), '1915-02-22', None, [s(112), s(111), s(110), s(109), s(108)], 'el',
    'Dual Contracts: the Middle Village branch is raised onto an elevated structure.')

L5 = 'Fifth Avenue El (Brooklyn)'
B4 = lambda i: bk_off(*stll(i), +1)
B3 = lambda i: bk_off(*stll(i), -1)
seg('f5-0', L5, 'Brooklyn els', 'el', BKEL('1888-11-05'), '1888-11-05', '1940-06-01',
    [HUDPARK, (-73.9800, 40.6936), (-73.9790, 40.6900), (-73.9775, 40.6842)], 'el', 'Hudson Avenue el opens from Fulton Ferry to Flatbush Avenue.')
seg('f5-1', L5, 'Brooklyn els', 'el', BKEL('1889-06-22'), '1889-06-22', '1940-06-01', [(-73.9775, 40.6842), B4(28), (-73.9862, 40.6730)], 'el')
seg('f5-2', L5, 'Brooklyn els', 'el', BKEL('1889-08-15'), '1889-08-15', '1940-06-01', [(-73.9862, 40.6730), B4(29), B4(30), B4(31)], 'el',
    'Extended down Fifth Avenue to 25th Street at Green-Wood Cemetery.')
seg('f5-3', L5, 'Brooklyn els', 'el', BKEL('1890-05-29'), '1890-05-29', '1940-06-01', [B4(31), B4(32)], 'el',
    'Reaches the Union Depot at 36th Street, transfer point for the Culver and West End excursion lines to Coney Island.')
seg('f5-4', L5, 'Brooklyn els', 'el', BKEL('1893-10-01'), '1893-10-01', '1940-06-01',
    [B4(32), B3(32), B3(33), B3(34), B3(35), bk_off(-74.0211, 40.6376, -1)], 'el', 'Bay Ridge extension along Third Avenue to 65th Street.')

LF = 'Fulton Street El'
seg('fu-ferry', 'Fulton Ferry branch', 'Brooklyn els', 'el', BKEL('1888-04-24'), '1888-04-24', '1904-04-11', [FERRY, (-73.9915, 40.6995), (-73.9905, 40.6965)], 'el')
seg('fu-sands', LF, 'Brooklyn els', 'el', BKEL('1888-04-24'), '1888-04-24', '1940-05-31', [SANDS, (-73.9905, 40.6965)], 'el')
seg('fu-1', LF, 'Brooklyn els', 'el', BKEL('1888-04-24'), '1888-04-24', '1940-05-31',
    [(-73.9905, 40.6965), (-73.9902, 40.6935), (-73.9878, 40.6918), (-73.9855, 40.6905), (-73.9805, 40.6888), stll(176), stll(177), stll(178), stll(179)], 'el',
    'Kings County Elevated opens along Fulton Street from the ferry and the bridge to Nostrand Avenue.')
seg('fu-2', LF, 'Brooklyn els', 'el', BKEL('1888-05-30'), '1888-05-30', '1940-05-31', [stll(179), stll(180)], 'el')
seg('fu-3', LF, 'Brooklyn els', 'el', BKEL('1888-09-20'), '1888-09-20', '1940-05-31', [stll(180), stll(181), stll(182)], 'el')
seg('fu-4', LF, 'Brooklyn els', 'el', BKEL('1889-07-04'), '1889-07-04', '1940-05-31', [stll(182), stll(183)], 'el')
seg('fu-5', LF, 'Brooklyn els', 'el', BKEL('1889-07-04'), '1889-07-04', '1956-04-26', [stll(183), stll(184)], 'el')
seg('fu-6', LF, 'Brooklyn els', 'el', BKEL('1889-11-18'), '1889-11-18', '1956-04-26', [stll(184), stll(185), stll(186)], 'el',
    'Extended over Snediker and Pitkin Avenues.')
seg('fu-7', LF, 'Brooklyn els', 'el', BKEL('1892-02-22'), '1892-02-22', '1956-04-26', [stll(186), stll(187)], 'el')
seg('fu-8', LF, 'Brooklyn els', 'el', BKEL('1892-03-21'), '1892-03-21', '1956-04-26', [stll(187), stll(188)], 'el')
seg('fu-9', LF, 'Brooklyn els', 'el', BKEL('1894-07-16'), '1894-07-16', '1956-04-26', [stll(188), stll(189), stll(190)], 'el',
    'Reaches Grant Avenue at the Brooklyn–Queens city line.')
seg('fu-10', 'Liberty Avenue El (Fulton El)', 'Brooklyn els', '8av', BRT('1915-09-25') + [['1956-04-29', 'city_ind']], '1915-09-25', None,
    [s(190), s(191), s(192), s(193), s(194), s(195)], 'el',
    'Final extension along Liberty Avenue to Lefferts Avenue, Ozone Park. Since 1956 it has been part of the IND Fulton line (the A train).')

LJ = 'Broadway (Jamaica) El'
seg('j-1', LJ, 'Brooklyn els', 'nassau', BKEL('1885-06-14'), '1885-06-14', None, [s(95), s(94), s(93), s(92)], 'el',
    'Broadway el (built for the Lexington Avenue line) reaches East New York.')
seg('j-2', LJ, 'Brooklyn els', 'nassau', BKEL('1885-09-05'), '1885-09-05', None, [s(92), s(91)], 'el')
seg('j-3', LJ, 'Brooklyn els', 'nassau', BKEL('1885-12-03'), '1885-12-03', None, [s(91), s(90)], 'el')
seg('j-4', LJ, 'Brooklyn els', 'nassau', BKEL('1888-06-25'), '1888-06-25', None, [s(95), s(96), s(97), s(98), s(99), s(100), s(101)], 'el',
    'Union Elevated opens over Broadway toward Williamsburg.')
seg('j-4b', LJ, 'Brooklyn els', 'nassau', BKEL('1888-06-25'), '1888-06-25', '1916-07-03', [s(101), (-73.9610, 40.7093)], 'el')
seg('j-4c', 'Broadway Ferry branch', 'Brooklyn els', 'nassau', BKEL('1888-07-14'), '1888-07-14', '1916-07-03', [(-73.9610, 40.7093), (-73.9672, 40.7108)], 'el')
seg('j-5', LJ, 'Brooklyn els', 'nassau', BKEL('1893-05-30'), '1893-05-30', None, [s(90), s(89), s(88), s(87), s(86)], 'el',
    'Extended over Fulton and Crescent Streets to Cypress Hills.')
seg('j-6', LJ, 'Brooklyn els', 'nassau', BRT('1908-09-16'), '1908-09-16', None, [s(101), (-73.9700, 40.7128), (-73.9790, 40.7160), s(102)], 'el',
    'BRT trains cross the Williamsburg Bridge into Manhattan (Essex Street).')
seg('j-7', 'Nassau Street Line', 'BMT subway', 'nassau', BRT('1913-08-04'), '1913-08-04', None, [s(102), s(103), s(104), s(105)], 'sub',
    'Centre Street Loop subway opens from Essex Street to Chambers Street.')
seg('j-8', 'Nassau Street Line', 'BMT subway', 'nassau', BMT('1931-05-29'), '1931-05-29', None, [s(105), s(106), s(107)], 'sub',
    'Nassau Street Loop completed to Broad Street, linking to the Montague Street Tunnel.')
seg('j-9', LJ, 'Brooklyn els', 'nassau', BRT('1917-05-28'), '1917-05-28', None, [s(86), s(85), s(84), s(83), s(82), s(81)], 'el',
    'Dual Contracts extension out Jamaica Avenue in Queens.')
seg('j-10', LJ, 'Brooklyn els', 'nassau', BRT('1918-07-03'), '1918-07-03', None, [s(81), s(80)], 'el')
seg('j-11', LJ, 'Brooklyn els', 'nassau', BRT('1918-07-03'), '1918-07-03', '1985-04-15',
    [s(80), (-73.8195, 40.7021), (-73.8130, 40.7028)], 'el')
seg('j-12', LJ, 'Brooklyn els', 'nassau', BRT('1918-07-03'), '1918-07-03', '1977-09-10',
    [(-73.8130, 40.7028), (-73.8077, 40.7030), (-73.7985, 40.7048), (-73.7915, 40.7080)], 'el', 'Reaches 168th Street, Jamaica.')
seg('j-13', 'Archer Avenue Line (BMT)', 'BMT subway', 'nassau', [['1988-12-11', 'city_bmt']], '1988-12-11', None,
    [s(80), (-73.8180, 40.7008), (-73.8120, 40.7003), s(279), s(278)], 'sub', 'J/Z trains dive into the new Archer Avenue subway to Jamaica Center.')

# Manhattan Bridge connections
MB_M = (-73.9945, 40.7158); MB_B = (-73.9852, 40.6996)
seg('mb', 'Manhattan Bridge tracks', 'BMT subway', 'bway', BRT('1915-06-22'), '1915-06-22', None, [MB_M, (-73.9905, 40.7075), MB_B, s(26)], 'el',
    'Subway trains begin crossing the Manhattan Bridge.')
seg('mb-s', 'Manhattan Bridge south tracks to Chambers St', 'BMT subway', 'nassau', BRT('1915-06-22'), '1915-06-22', '1967-11-27', [MB_M, s(104)], 'sub')
seg('mb-n', 'BMT Broadway Line (bridge tracks)', 'BMT subway', 'bway', BRT('1917-09-04'), '1917-09-04', None, [s(19), MB_M], 'sub')

# =====================================================================================
# BRT/BMT surface & excursion railroads turned rapid transit
# =====================================================================================
LB = 'Brighton Line'
seg('br-1', 'Franklin Avenue Line', 'BMT subway', 'shuttle', STEAMB('1878-08-18'), '1878-08-18', None, [s(139), s(141), s(142), s(42)], None,
    'Brooklyn, Flatbush & Coney Island Railway opens from Atlantic Avenue toward Brighton Beach.')
seg('br-2s', LB + ' (surface)', 'BMT subway', 'bway', STEAMB('1878-07-02'), '1878-07-02', '1907-08-23',
    [s(n) for n in range(42, 56)], 'surf', 'Steam excursion railway from Prospect Park to the Brighton Beach resort.')
seg('br-2', LB, 'BMT subway', 'bway', BRT('1907-08-23'), '1907-08-23', None, [s(n) for n in range(42, 56)], None,
    'Grade-crossing elimination: the line is sunk into an open cut and raised on an embankment.')
seg('br-3s', LB + ' (surface)', 'BMT subway', 'bway', BRT('1903'), '1903', '1919-05-29', [s(55), s(56), s(57), s(58)], 'surf')
seg('br-3', LB, 'BMT subway', 'bway', BRT('1919-05-29'), '1919-05-29', None, [s(55), s(56), s(57), s(58)], 'el',
    'Rebuilt as an elevated line into the new Stillwell Avenue terminal.')
seg('br-4', LB + ' (Flatbush Ave subway)', 'BMT subway', 'bway', BRT('1920-08-01'), '1920-08-01', None, [s(26), s(40), s(41), s(42)], 'sub',
    'Subway connection under Flatbush Avenue sends Brighton trains straight to Manhattan via DeKalb Avenue.')

LW = 'West End Line'
WE_N = [(-73.9965, 40.6605), s(59), s(60), s(61), s(62), s(63), s(64), s(65), s(66)]
seg('we-s1', LW + ' (surface)', 'BMT subway', '6av', STEAMB('1864'), '1864', '1916-06-24', WE_N, 'surf',
    'Brooklyn, Bath & Coney Island Railroad: steam excursion trains to Coney Island.')
seg('we-s2', LW + ' (surface)', 'BMT subway', '6av', STEAMB('1864'), '1864', '1916-07-29', [s(66), s(67), s(68), s(69)], 'surf')
seg('we-s3', LW + ' (surface)', 'BMT subway', '6av', STEAMB('1864'), '1864', '1917-07-21', [s(69), s(70), s(58)], 'surf')
seg('we-1', LW, 'BMT subway', '6av', BRT('1916-06-24'), '1916-06-24', None, [s(32)] + WE_N[1:], 'el',
    'Dual Contracts elevated rebuild opens, connected to the Fourth Avenue subway at 36th Street.')
seg('we-2', LW, 'BMT subway', '6av', BRT('1916-07-29'), '1916-07-29', None, [s(66), s(67), s(68), s(69)], 'el')
seg('we-3', LW, 'BMT subway', '6av', BRT('1917-07-21'), '1917-07-21', None, [s(69), s(70), s(58)], 'el')

LS = 'Sea Beach Line'
SB = [s(35), s(71), s(72), s(73), s(74), s(75), s(76), s(77), s(78), s(79), s(58)]
seg('sb-s', LS + ' (surface)', 'BMT subway', 'bway', STEAMB('1879', '~1897'), '1879', '1915-06-22', [(-74.0335, 40.6402), stll(35)] + SB[1:], 'surf',
    'New York & Sea Beach Railroad: steam trains from the Bay Ridge ferry to Coney Island.')
seg('sb-1', LS, 'BMT subway', 'bway', BRT('1915-06-22'), '1915-06-22', None, SB, 'open',
    'Rebuilt in an open cut and joined to the new Fourth Avenue subway.')

LC = 'Culver Line'
CUL_N = [s(59), (-73.9875, 40.6432), (-73.9822, 40.6395), s(244)]
CUL_M = [s(244), s(245), s(246), s(247), s(248), s(249), s(250)]
seg('cu-s1', LC + ' (surface)', 'BMT subway', '6av', STEAMB('1875-06-25'), '1875-06-25', '1919-03-16', [(-73.9918, 40.6580)] + CUL_N + CUL_M[1:], 'surf',
    'Prospect Park & Coney Island Railroad opens along Gravesend (now McDonald) Avenue.')
seg('cu-s2', LC + ' (surface)', 'BMT subway', '6av', STEAMB('1875-06-25'), '1875-06-25', '1919-05-10', [s(250), s(251), s(252)], 'surf')
seg('cu-s3', LC + ' (surface)', 'BMT subway', '6av', STEAMB('1875-06-25'), '1875-06-25', '1920-05-01', [s(252), s(253), s(58)], 'surf')
seg('cu-1a', 'Culver Shuttle', 'BMT subway', 'shuttle', BRT('1919-03-16'), '1919-03-16', '1975-05-11', CUL_N, 'el',
    'Northern end of the Culver el. After 1954 it ran as the Culver Shuttle until 1975.')
CULVER_OPS = lambda o: BRT(o) + [['1954-10-30', 'city_ind']]
seg('cu-1b', LC, 'BMT subway', '6av', CULVER_OPS('1919-03-16'), '1919-03-16', None, CUL_M, 'el', 'Dual Contracts elevated over McDonald Avenue opens to Kings Highway.')
seg('cu-2', LC, 'BMT subway', '6av', CULVER_OPS('1919-05-10'), '1919-05-10', None, [s(250), s(251), s(252)], 'el')
seg('cu-3', LC, 'BMT subway', '6av', CULVER_OPS('1920-05-01'), '1920-05-01', None, [s(252), s(253), s(58)], 'el',
    'Culver el completed to Coney Island.')

LCA = 'Canarsie Line'
CAN_E = [s(133), s(134), s(135), s(136), s(137), s(138)]
LANDING = (-73.8848, 40.6292)
seg('ca-s', LCA + ' (steam)', 'BMT subway', 'canarsie', STEAMB('1865-10-21', '1906-05-31'), '1865-10-21', '1906-07-28', CAN_E + [LANDING], 'surf',
    'Brooklyn & Rockaway Beach Railroad: steam trains from East New York to the Canarsie Landing pier, with ferries to Rockaway.')
seg('ca-1', LCA, 'BMT subway', 'canarsie', BRT('1906-07-28'), '1906-07-28', None, CAN_E, None, 'BRT electric elevated service begins.')
seg('ca-1b', 'Canarsie Shuttle', 'BMT subway', 'canarsie', BRT('1906-07-28'), '1906-07-28', '1942-11-23', [s(138), LANDING], 'surf')
seg('ca-2', LCA, 'BMT subway', 'canarsie', BMT('1924-06-30'), '1924-06-30', None, [s(116), s(117), s(118), s(119), s(120), s(121), s(122), s(123), s(124)], 'sub',
    '14th Street–Eastern District subway opens under the East River (14th Street Tunnel).')
seg('ca-3', LCA, 'BMT subway', 'canarsie', BMT('1928-07-14'), '1928-07-14', None, [s(124), s(125), s(126), s(127), s(128), s(129), s(130), s(131), s(132), s(133)], 'sub')
seg('ca-4', LCA, 'BMT subway', 'canarsie', BMT('1931-05-30'), '1931-05-30', None, [s(116), s(115)], 'sub')

# 4th Ave, Broadway (BMT), Astoria, 60th St
L4 = 'Fourth Avenue Line'
seg('fa-1', L4, 'BMT subway', 'bway', BRT('1915-06-22'), '1915-06-22', None, [s(26), s(27), s(28), s(29), s(30), s(31), s(32), s(33), s(34), s(35)], 'sub',
    'Fourth Avenue subway opens from the Manhattan Bridge to 59th Street.')
seg('fa-2', L4, 'BMT subway', 'bway', BRT('1916-01-15'), '1916-01-15', None, [s(35), s(36), s(37), s(38)], 'sub')
seg('fa-3', L4, 'BMT subway', 'bway', BMT('1925-10-31'), '1925-10-31', None, [s(38), s(39)], 'sub')
LBW = 'Broadway Line (BMT)'
seg('bw-1', LBW, 'BMT subway', 'bway', BRT('1917-09-04'), '1917-09-04', None, [s(15), s(16), s(17), s(18), s(19)], 'sub',
    'BRT Broadway subway opens from Canal Street to 14th Street–Union Square.')
seg('bw-2', LBW, 'BMT subway', 'bway', BRT('1918-01-05'), '1918-01-05', None, [s(11), s(12), s(13), s(14), s(15)], 'sub')
seg('bw-3', LBW, 'BMT subway', 'bway', BRT('1918-01-05'), '1918-01-05', None, [s(18), s(20), s(21), s(22)], 'sub')
seg('bw-4', LBW, 'BMT subway', 'bway', BRT('1918-09-20'), '1918-09-20', None, [s(22), s(23)], 'sub')
seg('bw-5', LBW, 'BMT subway', 'bway', BRT('1919-07-10'), '1919-07-10', None, [s(11), s(10), s(9)], 'sub')
seg('bw-6', LBW, 'BMT subway', 'bway', BRT('1919-09-01'), '1919-09-01', None, [s(9), s(8), s(7)], 'sub')
seg('bw-7', LBW + ' (60th St Tunnel)', 'BMT subway', 'bway', BRT('1920-08-01'), '1920-08-01', None, [s(7), (-73.9555, 40.7590), s(461)], 'sub',
    '60th Street Tunnel carries BRT trains under the East River to Queensboro Plaza.')
seg('bw-8', LBW + ' (Montague St Tunnel)', 'BMT subway', 'bway', BRT('1920-08-01'), '1920-08-01', None, [s(23), s(24), s(25), s(26)], 'sub',
    'Montague Street Tunnel links lower Manhattan with downtown Brooklyn.')
seg('as-1', 'Astoria Line', 'IRT subway', 'bway', IRT('1917-02-01') + [['1949-10-17', 'city_bmt']], '1917-02-01', None,
    [s(461), s(6), s(5), s(4), s(3), s(2), s(1)], 'el',
    'Opens as an IRT line (BMT shuttles joined in 1923). In 1949 the platforms were shaved and it became BMT-only.')
seg('bw-63', 'BMT 63rd Street connector', 'BMT subway', 'bway', [['2017-01-01', 'city_bmt']], '2017-01-01', None, [s(9), (-73.9795, 40.7660), (-73.9720, 40.7660), s(223)], 'sub',
    'Built in the 1980s but first used in passenger service when the Q began running to the Second Avenue Subway.')

# =====================================================================================
# IRT SUBWAY
# =====================================================================================
CITYHALL = (-74.0069, 40.7134)
seg('irt-ch', 'City Hall loop', 'IRT subway', 'lex', IRT('1904-10-27'), '1904-10-27', '1945-12-31',
    [s(411), (-74.0055, 40.7128), CITYHALL, (-74.0058, 40.7141), s(411)], 'sub',
    "City Hall, the showpiece station of the first subway, with Guastavino tile vaults. Closed to passengers in 1945; trains still loop through it.")
seg('irt-1', 'Lexington Avenue Line', 'IRT subway', 'lex', IRT('1904-10-27'), '1904-10-27', None, [s(n) for n in range(411, 401, -1)], 'sub',
    'October 27, 1904: the first IRT subway opens from City Hall up Lafayette Street and Park Avenue to Grand Central.')
seg('irt-42', '42nd Street Shuttle', 'IRT subway', 'shuttle', IRT('1904-10-27'), '1904-10-27', None, [s(469), s(468)], 'sub',
    'Part of the 1904 original route across 42nd Street. When the "H" system opened in 1918 it became the shuttle.')
seg('irt-2', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1904-10-27'), '1904-10-27', None, [s(n) for n in range(317, 303, -1)], None,
    'The first subway continues up Broadway to 145th Street, rising onto the Manhattan Valley Viaduct at 125th Street.')
seg('irt-3', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1904-11-12'), '1904-11-12', None, [s(304), s(303)], None)
seg('irt-4', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1906-03-12'), '1906-03-12', None, [s(n) for n in range(303, 296, -1)], None,
    'Extended under Washington Heights (deep stations at 168th and 181st Streets) to 215th Street.')
seg('irt-5', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1907-01-14'), '1907-01-14', None, [s(297), s(296)], None)
seg('irt-6', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1908-08-01'), '1908-08-01', None, [s(296), s(295), s(294), s(293)], None,
    'Reaches Van Cortlandt Park–242nd Street in the Bronx.')
seg('irt-l0', 'Lenox Avenue Line', 'IRT subway', '7av', IRT('1904-11-23'), '1904-11-23', None,
    [s(310), (-73.9622, 40.7983), s(441), s(440), s(439), s(438), s(437)], 'sub', 'Lenox Avenue branch opens to 145th Street.')
seg('irt-l1', 'Lenox Avenue Line', 'IRT subway', '7av', IRT('1968-05-13'), '1968-05-13', None, [s(437), s(436)], 'sub')
seg('irt-w0', 'Lenox–White Plains Road connection', 'IRT subway', '7av', IRT('1905-07-10'), '1905-07-10', None,
    [s(438), (-73.9365, 40.8178), s(435), s(434), s(433)], None, 'Subway trains tunnel under the Harlem River into the Bronx.')
seg('irt-w1', 'White Plains Road Line', 'IRT subway', '7av', IRT('1904-11-26'), '1904-11-26', None,
    [s(433), s(432), s(431), s(430), s(429), s(428), s(427), s(426)], 'el',
    'White Plains Road elevated opens to 180th Street–Bronx Park, first served by Third Avenue El trains.')
seg('irt-w1c', 'Third Ave El connection to White Plains Rd', 'Manhattan els', 'el', IRT('1904-11-26'), '1904-11-26', '1946-11-05',
    [(-73.9181, 40.8161), (-73.9120, 40.8165), stll(433)], 'el')
seg('irt-w2', 'White Plains Road Line', 'IRT subway', '7av', IRT('1917-03-03'), '1917-03-03', None, [s(n) for n in range(426, 419, -1)], 'el')
seg('irt-w3', 'White Plains Road Line', 'IRT subway', '7av', IRT('1917-03-31'), '1917-03-31', None, [s(420), s(419), s(418), s(417)], 'el')
seg('irt-w4', 'White Plains Road Line', 'IRT subway', '7av', IRT('1920-12-13'), '1920-12-13', None, [s(417), s(416)], 'el')
seg('irt-x1', 'Lexington Avenue Line', 'IRT subway', 'lex', IRT('1905-01-16'), '1905-01-16', None, [s(411), s(412)], 'sub')
seg('irt-x2', 'Lexington Avenue Line', 'IRT subway', 'lex', IRT('1905-06-12'), '1905-06-12', None, [s(412), s(413)], 'sub')
seg('irt-x3', 'Lexington Avenue Line', 'IRT subway', 'lex', IRT('1905-07-10'), '1905-07-10', None, [s(413), s(414)], 'sub')
seg('irt-x3s', 'South Ferry loop (Lexington)', 'IRT subway', 'lex', IRT('1905-07-10'), '1905-07-10', '1977-02-13', [s(414), (-74.0130, 40.7020)], 'sub')
seg('irt-x4', 'Lexington Avenue Line (Joralemon St Tunnel)', 'IRT subway', 'lex', IRT('1908-01-09'), '1908-01-09', None, [s(414), s(415)], 'sub',
    "The Joralemon Street Tunnel, the first subway tunnel under the East River, brings the subway to Brooklyn.")
seg('irt-x5', 'Eastern Parkway Line', 'IRT subway', 'lex', IRT('1908-05-01'), '1908-05-01', None, [s(415), s(336), s(337), s(338)], 'sub')
seg('irt-x6', 'Lexington Avenue Line', 'IRT subway', 'lex', IRT('1918-07-17'), '1918-07-17', None, [s(n) for n in range(402, 391, -1)], 'sub',
    'Dual Contracts: the Lexington Avenue line opens north of Grand Central, creating the "H" system.')
seg('irt-7s1', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1917-06-03'), '1917-06-03', None, [s(317), s(318)], 'sub')
seg('irt-7s2', 'Broadway–Seventh Avenue Line', 'IRT subway', '7av', IRT('1918-07-01'), '1918-07-01', None, [s(n) for n in range(318, 331)], 'sub',
    'Seventh Avenue line opens south to South Ferry.')
seg('irt-cl1', 'Clark Street branch', 'IRT subway', '7av', IRT('1918-07-01'), '1918-07-01', None, [s(327), s(331), s(332), s(333)], 'sub')
seg('irt-cl2', 'Clark Street branch (Clark St Tunnel)', 'IRT subway', '7av', IRT('1919-04-15'), '1919-04-15', None, [s(333), s(334), s(335), s(336)], 'sub')
seg('irt-ep1', 'Eastern Parkway Line', 'IRT subway', 'lex', IRT('1920-08-23'), '1920-08-23', None, [s(n) for n in range(338, 346)], None)
seg('irt-ep2', 'Nostrand Avenue Line', 'IRT subway', '7av', IRT('1920-08-23'), '1920-08-23', None, [s(342)] + [s(n) for n in range(353, 360)], 'sub')
seg('irt-ep3', 'New Lots Line', 'IRT subway', '7av', IRT('1920-11-22'), '1920-11-22', None, [s(n) for n in range(345, 350)], None)
seg('irt-ep4', 'New Lots Line', 'IRT subway', '7av', IRT('1920-12-24'), '1920-12-24', None, [s(349), s(350)], 'el')
seg('irt-ep5', 'New Lots Line', 'IRT subway', '7av', IRT('1922-10-16'), '1922-10-16', None, [s(350), s(351), s(352)], 'el')
seg('irt-p1', 'Pelham Line', 'IRT subway', 'lex', IRT('1918-08-01'), '1918-08-01', None, [s(392), (-73.9330, 40.8090), s(377)], 'sub')
seg('irt-p2', 'Pelham Line', 'IRT subway', 'lex', IRT('1919-01'), '1919-01', None, [s(n) for n in range(377, 370, -1)], 'sub')
seg('irt-p3', 'Pelham Line', 'IRT subway', 'lex', IRT('1920-05-30'), '1920-05-30', None, [s(n) for n in range(371, 365, -1)], None)
seg('irt-p4', 'Pelham Line', 'IRT subway', 'lex', IRT('1920-10-24'), '1920-10-24', None, [s(366), s(365), s(364), s(363)], 'el')
seg('irt-p5', 'Pelham Line', 'IRT subway', 'lex', IRT('1920-12-20'), '1920-12-20', None, [s(363), s(362), s(361), s(360)], 'el')
seg('irt-j1', 'Jerome Avenue Line', 'IRT subway', 'lex', IRT('1917-06-02'), '1917-06-02', None, [s(n) for n in range(381, 391)], None,
    'Jerome Avenue el opens as a shuttle from Kingsbridge Road to 149th Street.')
seg('irt-j2', 'Jerome Avenue Line', 'IRT subway', 'lex', IRT('1918-04-15'), '1918-04-15', None, [s(381), s(380), s(379), s(378)], 'el')
seg('irt-j3', 'Jerome Avenue Line', 'IRT subway', 'lex', IRT('1918-07-17'), '1918-07-17', None, [s(390), s(391), s(392)], 'sub')
seg('irt-f1', 'Flushing Line (Steinway Tunnel)', 'IRT subway', 'flush', IRT('1915-06-22'), '1915-06-22', None, [s(465), s(464)], 'sub',
    'The Steinway Tunnel, dug for trolleys and finished in 1907, finally opens for IRT trains to Queens.')
seg('irt-f2', 'Flushing Line', 'IRT subway', 'flush', IRT('1916-02-15'), '1916-02-15', None, [s(464), s(463)], 'sub')
seg('irt-f3', 'Flushing Line', 'IRT subway', 'flush', IRT('1916-11-05'), '1916-11-05', None, [s(463), s(462), s(461)], None)
seg('irt-f4', 'Flushing Line', 'IRT subway', 'flush', IRT('1917-04-21'), '1917-04-21', None, [s(n) for n in range(461, 449, -1)], 'el',
    'Corona elevated opens over Queens Boulevard and Roosevelt Avenue.')
seg('irt-f5', 'Flushing Line', 'IRT subway', 'flush', IRT('1925-10-13'), '1925-10-13', None, [s(450), s(449)], 'el')
seg('irt-f6', 'Flushing Line', 'IRT subway', 'flush', IRT('1926-03-22'), '1926-03-22', None, [s(465), s(466)], 'sub')
seg('irt-f7', 'Flushing Line', 'IRT subway', 'flush', IRT('1927-03-14'), '1927-03-14', None, [s(466), s(467)], 'sub')
seg('irt-f8', 'Flushing Line', 'IRT subway', 'flush', IRT('1927-05-14'), '1927-05-14', None, [s(449), s(448)], 'el')
seg('irt-f9', 'Flushing Line', 'IRT subway', 'flush', IRT('1928-01-21'), '1928-01-21', None, [s(448), s(447)], None)
seg('irt-f10', 'Flushing Line (Hudson Yards)', 'IRT subway', 'flush', [['2015-09-13', 'mta']], '2015-09-13', None, [s(467), G('9', 41), s(471)], 'sub',
    'The 7 train is extended west to 34th Street–Hudson Yards, the first new subway station in 26 years.')
seg('dy-0', 'New York, Westchester & Boston Railway', 'Commuter rail', 'rail', [['1912-05-29', 'nywb']], '1912-05-29', '1937-12-31',
    [(-73.9175, 40.8010), (-73.9050, 40.8090), (-73.8925, 40.8200), (-73.8810, 40.8335), stll(426), stll(446), stll(445), stll(444), stll(443), stll(442),
     (-73.8270, 40.8980), (-73.8160, 40.9200)], 'emb', 'An electric commuter railroad from the Harlem River to Westchester. Bankrupt and abandoned at the end of 1937.')
seg('dy-1', 'Dyre Avenue Line', 'IRT subway', 'lex', IRT('1941-05-15'), '1941-05-15', None, [s(426), s(446), s(445), s(444), s(443), s(442)], None,
    'The city reopens the old NYW&B right-of-way as a subway shuttle (through service from 1957).')

# =====================================================================================
# IND
# =====================================================================================
L8 = 'Eighth Avenue Line'
seg('i8-1', L8, 'IND subway', '8av', IND('1932-09-10'), '1932-09-10', None, [s(n) for n in range(143, 171)], 'sub',
    'September 10, 1932: the city-owned Independent Subway opens its first line, Chambers Street to 207th Street.')
seg('i8-w', L8, 'IND subway', '8av', IND('1932-09-10'), '1932-09-10', None, [s(170), s(171)], 'sub')
seg('i8-2', L8 + ' (Cranberry St Tunnel)', 'IND subway', '8av', IND('1933-02-01'), '1933-02-01', None, [s(170), s(172), s(173), s(174)], 'sub',
    'Cranberry Street Tunnel carries the IND to Brooklyn.')
seg('ic-1', 'Concourse Line', 'IND subway', '6av', IND('1933-07-01'), '1933-07-01', None, [s(151)] + [s(n) for n in range(220, 209, -1)], 'sub',
    'Concourse Line opens under the Grand Concourse.')
seg('iq-1', 'Queens Boulevard Line (53rd St Tunnel)', 'IND subway', '8av', IND('1933-08-19'), '1933-08-19', None,
    [s(162), s(277), s(276), s(275), s(274), s(273), s(272), s(271), s(270), s(269), s(268), s(267)], 'sub',
    'Queens Boulevard Line opens through the 53rd Street Tunnel to Jackson Heights.')
seg('iq-2', 'Queens Boulevard Line', 'IND subway', '8av', IND('1936-12-31'), '1936-12-31', None, [s(n) for n in range(267, 258, -1)], 'sub')
seg('iq-3', 'Queens Boulevard Line', 'IND subway', '8av', IND('1937-04-24'), '1937-04-24', None, [s(n) for n in range(259, 254, -1)], 'sub')
seg('iq-4', 'Queens Boulevard Line', 'IND subway', '8av', [['1950-12-11', 'city_ind']], '1950-12-11', None, [s(255), s(254)], 'sub')
seg('iq-a', 'Archer Avenue Line', 'IND subway', '8av', [['1988-12-11', 'city_ind']], '1988-12-11', None, [s(258), s(280), s(279), s(278)], 'sub')
seg('ix-1', 'Crosstown Line', 'IND subway', 'xtown', IND('1933-08-19'), '1933-08-19', None, [s(281), s(282), s(283), s(284)], 'sub')
seg('ix-2', 'Crosstown Line', 'IND subway', 'xtown', IND('1937-07-01'), '1937-07-01', None, [s(n) for n in range(284, 293)] + [s(175), s(236)], 'sub',
    'Crosstown Line completed to downtown Brooklyn — the only line that never enters Manhattan.')
seg('icu-1', 'Culver Line (IND)', 'IND subway', '6av', IND('1933-03-20'), '1933-03-20', None, [s(174), s(236)], 'sub')
seg('icu-2', 'Culver Line (IND)', 'IND subway', '6av', IND('1933-10-07'), '1933-10-07', None, [s(n) for n in range(236, 244)], None)
seg('icu-3', 'Culver Ramp', 'IND subway', '6av', [['1954-10-30', 'city_ind']], '1954-10-30', None, [s(243), s(244)], None,
    'The Culver Ramp links the IND to the old BMT Culver el, sending IND trains to Coney Island.')
seg('i6-1', 'Sixth Avenue Line (Houston St)', 'IND subway', '6av', IND('1936-01-01'), '1936-01-01', None, [s(167), s(230), s(232), s(233), s(234)], 'sub')
seg('i6-2', 'Sixth Avenue Line (Rutgers St Tunnel)', 'IND subway', '6av', IND('1936-04-09'), '1936-04-09', None, [s(234), s(235), s(174)], 'sub')
seg('i6-3', 'Sixth Avenue Line', 'IND subway', '6av', IND('1940-12-15'), '1940-12-15', None, [s(167), s(229), s(228), s(227), s(226), s(225), s(276)], 'sub',
    'Sixth Avenue subway opens under the street where the el had stood two years earlier.')
seg('i6-c1', 'Chrystie Street Connection', 'IND subway', '6av', [['1967-11-26', 'city_ind']], '1967-11-26', None, [s(230), s(231), MB_M], 'sub',
    'Chrystie Street Connection ties the IND to the Manhattan Bridge and BMT Brooklyn lines.')
seg('i6-c2', 'Chrystie Street Connection', 'IND subway', '6av', [['1968-07-01', 'city_ind']], '1968-07-01', None, [s(230), (-73.9930, 40.7198), s(102)], 'sub')
seg('i6-57', 'Sixth Avenue Line', 'IND subway', '6av', [['1968-07-01', 'city_ind']], '1968-07-01', None, [s(225), s(224)], 'sub')
seg('i63-1', '63rd Street Line', 'IND subway', '6av', [['1989-10-29', 'mta']], '1989-10-29', None, [s(224), (-73.9745, 40.7665), s(223), s(222), s(221)], 'sub',
    "The 63rd Street Tunnel (built 1969–1972) finally opens, to 21st Street–Queensbridge: the 'tunnel to nowhere'.")
seg('i63-2', '63rd Street connector', 'IND subway', '6av', [['2001-12-16', 'mta']], '2001-12-16', None, [s(221), (-73.9330, 40.7540), s(272)], 'sub')
seg('sas-1', 'Second Avenue Subway', 'IND subway', 'bway', [['2017-01-01', 'mta']], '2017-01-01', None, [s(223), s(477), s(476), s(475)], 'sub',
    'Phase 1 of the Second Avenue Subway opens — promised since the 1920s, with tunnel fragments built in the 1970s.')
seg('if-1', 'Fulton Street Line (IND)', 'IND subway', '8av', IND('1936-04-09'), '1936-04-09', None, [s(n) for n in range(174, 184)], 'sub',
    'IND Fulton Street subway opens directly beneath the Fulton Street El.')
seg('if-ct', 'Court Street shuttle', 'IND subway', '8av', IND('1936-04-09'), '1936-04-09', '1946-06-01', [s(175), (-73.9903, 40.6904)], 'sub',
    'Court Street station closed in 1946 — today it is the New York Transit Museum.')
seg('if-2', 'Fulton Street Line (IND)', 'IND subway', '8av', [['1946-12-30', 'city_ind']], '1946-12-30', None, [s(183), s(184)], 'sub')
seg('if-3', 'Fulton Street Line (IND)', 'IND subway', '8av', [['1948-11-28', 'city_ind']], '1948-11-28', None, [s(n) for n in range(184, 189)], 'sub')
seg('if-4', 'Fulton Street Line (IND)', 'IND subway', '8av', [['1956-04-26', 'city_ind']], '1956-04-26', None, [s(188), s(189), s(190)], 'sub',
    'IND trains climb a ramp onto the old Fulton El at 80th Street and run on to Lefferts Boulevard.')
WYE = (-73.8108, 40.5893)
RB = [(-73.8380, 40.6762), s(196), s(197), s(198), s(199), WYE]
seg('rk-l0', 'LIRR Rockaway Beach Branch', 'Commuter rail', 'rail', [['1880', 'lirr']], '1880', '1962-06-08',
    [(-73.8597, 40.7262), (-73.8582, 40.6955), (-73.8462, 40.6812), (-73.8380, 40.6762)], 'emb')
seg('rk-l1', 'LIRR Rockaway Beach Branch', 'Commuter rail', 'rail', [['1880', 'lirr']], '1880', '1950-05-07', RB, 'emb',
    'Railroad trestle across Jamaica Bay. A fire destroyed part of it on May 7, 1950, and the LIRR gave the line up.')
seg('rk-l2', 'LIRR Rockaway Beach Branch', 'Commuter rail', 'rail', [['1880', 'lirr']], '1880', '~1955', [WYE, s(200), s(201), s(202), s(203)], 'emb')
seg('rk-l3', 'LIRR Rockaway Beach Branch', 'Commuter rail', 'rail', [['1880', 'lirr']], '1880', '~1955', [WYE, s(204), s(205), s(206), s(207), s(208), s(209)], 'emb')
seg('rk-1', 'Rockaway Line', 'IND subway', '8av', [['1956-06-28', 'city_ind']], '1956-06-28', None, [s(192)] + RB, None,
    'The city rebuilds the old LIRR trestle across Jamaica Bay — subway trains to the beach.')
seg('rk-2', 'Rockaway Line', 'IND subway', 'shuttle', [['1956-06-28', 'city_ind']], '1956-06-28', None, [WYE, s(200), s(201), s(202), s(203)], 'el')
seg('rk-3', 'Rockaway Line', 'IND subway', '8av', [['1956-06-28', 'city_ind']], '1956-06-28', None, [WYE, s(204), s(205), s(206), s(207), s(208)], 'el')
seg('rk-4', 'Rockaway Line', 'IND subway', '8av', [['1958-01-16', 'city_ind']], '1958-01-16', None, [s(208), s(209)], 'el')

# =====================================================================================
# PATH (Hudson & Manhattan Railroad)
# =====================================================================================
HM = lambda o: [[o, 'hm'], ['1962-09-01', 'path']]
HOB = (-74.0291, 40.7353); NJJ = (-74.0300, 40.7310); NEWPORT = (-74.0337, 40.7268); XPL = (-74.0326, 40.7163)
CHRIS = (-74.0071, 40.7330); P9 = (-73.9990, 40.7342); P14 = (-73.9967, 40.7376); P19 = (-73.9938, 40.7409); P23 = (-73.9925, 40.7429)
P28 = (-73.9904, 40.7458); P33 = (-73.9881, 40.7492); HT = (-74.0115, 40.7117)
GROVE = (-74.0428, 40.7197); JSQ = (-74.0629, 40.7327); HARR = (-74.1560, 40.7390); NWK = (-74.1642, 40.7346)
seg('hm-1', 'Hudson & Manhattan (uptown tubes)', 'PATH', 'path', HM('1908-02-26'), '1908-02-26', None, [HOB, NJJ, (-74.0150, 40.7320), CHRIS, P9, P14, P19], 'sub',
    "The Hudson Tubes open: the first tunnels under the Hudson River. Work had begun in 1874 under DeWitt Haskin and stalled after a deadly 1880 blowout.")
seg('hm-2', 'Hudson & Manhattan (uptown tubes)', 'PATH', 'path', HM('1908-06-15'), '1908-06-15', None, [P19, P23], 'sub')
seg('hm-3', 'Hudson & Manhattan (downtown tubes)', 'PATH', 'path', HM('1909-07-19'), '1909-07-19', None, [XPL, (-74.0220, 40.7135), HT], 'sub',
    'Downtown tubes open to the Hudson Terminal (rebuilt as World Trade Center station, 1971; again 2003 and 2016).')
seg('hm-4', 'Hudson & Manhattan', 'PATH', 'path', HM('1909-08-02'), '1909-08-02', None, [HOB, NJJ, NEWPORT, XPL], 'sub')
seg('hm-5', 'Hudson & Manhattan (uptown tubes)', 'PATH', 'path', HM('1910-11-10'), '1910-11-10', None, [P23, P28, P33], 'sub')
seg('hm-6', 'Hudson & Manhattan', 'PATH', 'path', HM('1910-09-06'), '1910-09-06', None, [XPL, GROVE], 'sub')
seg('hm-6b', 'Hudson & Manhattan', 'PATH', 'path', HM('1910-09-06'), '1910-09-06', None, [NEWPORT, GROVE], 'sub')
seg('hm-7', 'Hudson & Manhattan', 'PATH', 'path', HM('1911-10-01'), '1911-10-01', None, [GROVE, JSQ, (-74.0860, 40.7360), (-74.1200, 40.7395), HARR], 'emb')
seg('hm-8', 'Hudson & Manhattan', 'PATH', 'path', HM('1911-11-26'), '1911-11-26', '1937-06-20', [HARR, (-74.1665, 40.7425)], 'el')
seg('hm-9', 'Hudson & Manhattan', 'PATH', 'path', HM('1937-06-20'), '1937-06-20', None, [HARR, NWK], 'el', 'Trains move into Newark Penn Station.')

# =====================================================================================
# STATEN ISLAND RAILWAY
# =====================================================================================
SIRO = lambda o: [[o, 'sir']]
seg('si-1', 'Staten Island Railway', 'Staten Island Railway', 'sir', SIRO('1860-04-23'), '1860-04-23', None, [s(n) for n in range(504, 515)], None,
    "Staten Island Railway opens from Vanderbilt's Landing (Clifton) down the island.")
seg('si-2', 'Staten Island Railway', 'Staten Island Railway', 'sir', SIRO('1860-05-14'), '1860-05-14', None, [s(514), s(515)], None)
seg('si-3', 'Staten Island Railway', 'Staten Island Railway', 'sir', SIRO('1860-06-02'), '1860-06-02', None, [s(515), s(516), s(517), s(518), s(519), s(523), s(522)], None)
seg('si-4', 'Staten Island Railway', 'Staten Island Railway', 'sir', SIRO('1884-08-01'), '1884-08-01', None, [s(504), s(503), s(502)], None)
seg('si-5', 'Staten Island Railway', 'Staten Island Railway', 'sir', SIRO('1886-03-07'), '1886-03-07', None, [s(502), s(501)], None,
    'St. George terminal opens beside the ferry.')
NS = [stll(501), (-74.0900, 40.6427), (-74.1010, 40.6440), (-74.1075, 40.6422), (-74.1165, 40.6386), (-74.1335, 40.6366), (-74.1395, 40.6361), (-74.1450, 40.6346)]
seg('si-ns1', 'North Shore Branch', 'Staten Island Railway', 'sir', SIRO('1886-02-23'), '1886-02-23', '1953-03-31', NS, 'surf')
seg('si-ns2', 'North Shore Branch', 'Staten Island Railway', 'sir', SIRO('1886'), '1886', '1953-03-31', [NS[-1], (-74.1610, 40.6337), (-74.1745, 40.6352)], 'surf')
seg('si-sb1', 'South Beach Branch', 'Staten Island Railway', 'sir', SIRO('1888-01-01'), '1888-01-01', '1953-03-31',
    [stll(504), (-74.0690, 40.6150), (-74.0652, 40.6062), (-74.0705, 40.5967)], 'surf')
seg('si-sb2', 'South Beach Branch', 'Staten Island Railway', 'sir', SIRO('1893'), '1893', '1953-03-31', [(-74.0705, 40.5967), (-74.0728, 40.5838)], 'surf')

# =====================================================================================
# COMMUTER & INTERCITY RAIL (simplified routes)
# =====================================================================================
RAIL = lambda o, op: [[o, op]]
seg('nyh-1', 'New York & Harlem Railroad (horsecar)', 'Commuter rail', 'rail', [['1832-11-26', 'horse']], '1832-11-26', None,
    [(-73.9935, 40.7225), (-73.9925, 40.7247), (-73.9910, 40.7270), G('4', 9), G('4', 14)], 'surf',
    "November 26, 1832: the world's first street railway — horse-drawn cars on rails along the Bowery from Prince Street to 14th Street.")
seg('nyh-2', 'New York & Harlem Railroad', 'Commuter rail', 'rail', [['1837', 'nyh']], '1837', '1871-10', [G('4', 14), G('4', 23), G('4', 32), G('Park', 42)], 'surf')
seg('nyh-3', 'New York & Harlem Railroad / Park Avenue main line', 'Commuter rail', 'rail',
    [['1837', 'nyh'], ['1873', 'nyc'], ['1968', 'pc'], ['1976', 'conrail'], ['1983', 'mn']], '1837', None,
    [G('Park', 42), G('Park', 56), G('Park', 72), G('Park', 96), G('Park', 106), G('Park', 116), G('Park', 125), G('Park', 132)], None,
    'Harlem Railroad reaches Harlem. Later sunk into a cut (1870s), raised on the Park Avenue Viaduct (1897) and electrified (1906–07).')
seg('nyh-4', 'Harlem Line (Bronx)', 'Commuter rail', 'rail', [['1842', 'nyh'], ['1873', 'nyc'], ['1968', 'pc'], ['1976', 'conrail'], ['1983', 'mn']], '1842', None,
    [G('Park', 132), (-73.9285, 40.8098), (-73.9155, 40.8255), (-73.8995, 40.8470), (-73.8904, 40.8615), (-73.8834, 40.8665), (-73.8712, 40.8785),
     (-73.8628, 40.8950), (-73.8556, 40.9053), (-73.8500, 40.9200)], 'emb')

bor = load_boroughs()
def shore_points(poly_ll_lat_range, lats, side='west', inset_km=0.08):
    """westernmost land x at each lat, inset eastward"""
    from shapely.geometry import LineString as LS
    pts = []
    for la in lats:
        y = to_xy(LON0, la)[1]
        line = LS([(-30, y), (30, y)])
        inter = poly_ll_lat_range.intersection(line)
        if inter.is_empty:
            continue
        xs_ = []
        for g in (inter.geoms if hasattr(inter, 'geoms') else [inter]):
            xs_ += [c[0] for c in g.coords]
        x = min(xs_) + inset_km
        pts.append(to_ll(x, y))
    return pts
import numpy as _np
mb = unary_union([bor['Manhattan'], bor['Bronx']])
west_shore = shore_points(mb, list(_np.arange(40.776, 40.875, 0.006)))
seg('hr-1', 'Hudson River Railroad / Hudson Line', 'Commuter rail', 'rail',
    [['1849', 'hrrr'], ['1869', 'nyc'], ['1968', 'pc'], ['1976', 'conrail'], ['1983', 'mn']], '1849', None,
    [(-74.0092, 40.7170), (-74.0085, 40.7240), (-74.0095, 40.7300), (-74.0080, 40.7390), G('10', 14), G('10', 30), G('11', 30), G('11', 59), G('12', 66)]
    + west_shore + [(-73.9218, 40.8778), (-73.9172, 40.8820), (-73.9150, 40.8930), (-73.9125, 40.9050), (-73.9095, 40.9200)], 'surf',
    "Hudson River Railroad runs up Manhattan's West Side and along the river toward Albany (through service 1851).")
seg('hl-1', 'High Line (West Side Elevated freight)', 'Commuter rail', 'rail', [['1934-06-29', 'nyc'], ['1968', 'pc'], ['1976', 'conrail']], '1934-06-29', '1980',
    [(-74.0088, 40.7255), (-74.0084, 40.7330), (-74.0078, 40.7398), (-74.0068, 40.7420), G('10.4', 16) if False else at(OFF['10'] + 0.12, 16),
     at(OFF['10'] + 0.12, 30), at(OFF['11'], 30.2), at(OFF['11'] - 0.1, 34)], 'el',
    'Elevated freight line lifts trains off "Death Avenue" (Tenth/Eleventh Avenues). Last train 1980; reborn as the High Line park (2009–2014).')
seg('hl-p', 'High Line park', 'Parks', 'park', [['2009-06-09', 'park']], '2009-06-09', None,
    [(-74.0078, 40.7398), (-74.0068, 40.7420), at(OFF['10'] + 0.12, 16), at(OFF['10'] + 0.12, 30), at(OFF['11'], 30.2), at(OFF['11'] - 0.1, 34)], 'el')
PENN = (-73.9935, 40.7506)
seg('prr-1', 'Pennsylvania RR (North River Tunnels)', 'Commuter rail', 'rail', [['1910-11-27', 'prr'], ['1968', 'pc'], ['1971-05-01', 'amtrak']], '1910-11-27', None,
    [PENN, (-74.0000, 40.7522), (-74.0120, 40.7590), (-74.0290, 40.7655), (-74.0400, 40.7675), (-74.0755, 40.7612), (-74.1200, 40.7480), (-74.1460, 40.7410)], 'sub',
    'Pennsylvania Station opens. Trains reach Manhattan through the North River Tunnels under the Hudson.')
seg('prr-2', 'Pennsylvania RR (to Newark)', 'Commuter rail', 'rail', [['1910-11-27', 'prr'], ['1968', 'pc'], ['1971-05-01', 'amtrak']], '1910-11-27', None,
    [(-74.1460, 40.7410), (-74.1560, 40.7375), NWK, (-74.1700, 40.7230), (-74.1850, 40.6950), (-74.2050, 40.6680), (-74.2150, 40.6450), (-74.2300, 40.6150), (-74.2550, 40.5850), (-74.2700, 40.5700)], 'emb')
seg('lirr-er', 'LIRR (East River Tunnels)', 'Commuter rail', 'rail', [['1910-09-08', 'lirr']], '1910-09-08', None,
    [PENN, G('7', 32.5), G('5', 32.5), G('Park', 32.5), G('3', 32.5), G('1', 32.5), (-73.9700, 40.7445), (-73.9520, 40.7448), (-73.9300, 40.7470)], 'sub',
    'Long Island Rail Road trains begin running into Penn Station through the East River Tunnels.')
seg('hg-1', 'New York Connecting RR (Hell Gate Bridge)', 'Commuter rail', 'rail', [['1917-03-09', 'prr'], ['1968', 'pc'], ['1976', 'amtrak']], '1917-03-09', None,
    [(-73.9300, 40.7470), (-73.9250, 40.7560), (-73.9190, 40.7700), (-73.9208, 40.7800), (-73.9230, 40.7860), (-73.9205, 40.7930), (-73.9080, 40.8000)], 'el',
    'Hell Gate Bridge opens — for years the longest steel arch bridge in the world — linking New England to Penn Station.')
seg('nh-1', 'Harlem River & Port Chester RR (New Haven)', 'Commuter rail', 'rail', [['1873', 'nh'], ['1968', 'pc'], ['1976', 'amtrak']], '1873', None,
    [(-73.9175, 40.8010), (-73.9080, 40.8000), (-73.8905, 40.8205), (-73.8700, 40.8330), (-73.8590, 40.8395), (-73.8450, 40.8480), (-73.8280, 40.8590),
     (-73.8195, 40.8735), (-73.8050, 40.8880), (-73.7900, 40.9050)], 'emb')
ATL = [(-74.0003, 40.6905), (-73.9905, 40.6890)]
seg('li-0', 'Atlantic Avenue Tunnel', 'Commuter rail', 'rail', [['1844', 'lirr']], '1844', '1861', ATL, 'sub',
    "The Cobble Hill Tunnel under Atlantic Avenue, often called the world's oldest subway tunnel. Sealed in 1861 and rediscovered in 1980.")
seg('li-1', 'Brooklyn & Jamaica RR / LIRR Atlantic Branch', 'Commuter rail', 'rail', [['1836-04-18', 'lirr']], '1836-04-18', '1861', [ATL[1], (-73.9775, 40.6842)], 'surf')
seg('li-2', 'LIRR Atlantic Branch', 'Commuter rail', 'rail', [['1836-04-18', 'lirr']], '1836-04-18', None,
    [(-73.9775, 40.6842), (-73.9555, 40.6800), (-73.9300, 40.6780), (-73.9030, 40.6760), (-73.8800, 40.6810), (-73.8530, 40.6890), (-73.8300, 40.6950), (-73.8085, 40.7000)], 'surf',
    'The Brooklyn & Jamaica Railroad opens along Atlantic Avenue — the start of the Long Island Rail Road.')
seg('li-3', 'LIRR Main Line', 'Commuter rail', 'rail', [['1837', 'lirr']], '1837', None, [(-73.8085, 40.7000), (-73.7670, 40.7105), (-73.7360, 40.7170), (-73.6900, 40.7230)], 'surf')
seg('li-4', 'LIRR Main Line (to Hunters Point)', 'Commuter rail', 'rail', [['1861', 'lirr']], '1861', None,
    [(-73.9570, 40.7420), (-73.9300, 40.7470), (-73.9030, 40.7457), (-73.8700, 40.7300), (-73.8445, 40.7193), (-73.8310, 40.7095), (-73.8085, 40.7000)], 'surf')
seg('li-5', 'LIRR Port Washington Branch', 'Commuter rail', 'rail', [['1854-06-26', 'lirr']], '1854-06-26', None,
    [(-73.9570, 40.7420), (-73.9300, 40.7470), (-73.9030, 40.7457), (-73.8700, 40.7480), (-73.8435, 40.7545), (-73.8310, 40.7575)], 'surf',
    'Flushing Railroad opens from Hunters Point to Flushing.')
seg('li-6', 'LIRR Port Washington Branch', 'Commuter rail', 'rail', [['1866', 'lirr']], '1866', None,
    [(-73.8310, 40.7575), (-73.8150, 40.7625), (-73.8040, 40.7615), (-73.7895, 40.7610), (-73.7720, 40.7630), (-73.7432, 40.7680), (-73.7200, 40.7740), (-73.6900, 40.7800)], 'surf')
seg('li-7', 'LIRR Far Rockaway Branch', 'Commuter rail', 'rail', [['1869', 'lirr']], '1869', None,
    [(-73.8085, 40.7000), (-73.7650, 40.6750), (-73.7515, 40.6680), (-73.7355, 40.6660), (-73.7200, 40.6600), (-73.7100, 40.6450), (-73.7290, 40.6225), (-73.7360, 40.6155), (-73.7505, 40.6090)], 'surf')
seg('li-esa', 'LIRR East Side Access (Grand Central Madison)', 'Commuter rail', 'rail', [['2023-01-25', 'lirr']], '2023-01-25', None,
    [(-73.9250, 40.7452), (-73.9365, 40.7545), stll(221), stll(222), stll(223), (-73.9700, 40.7635), (-73.9745, 40.7570), (-73.9772, 40.7527)], 'sub',
    'Long Island Rail Road trains begin serving Grand Central Madison, deep beneath Grand Central Terminal.')
seg('at-1', 'AirTrain JFK', 'Commuter rail', 'airtrain', [['2003-12-17', 'airtrain']], '2003-12-17', None,
    [(-73.8077, 40.7004), (-73.8040, 40.6900), (-73.7975, 40.6720), (-73.8020, 40.6610), (-73.7930, 40.6480), (-73.7810, 40.6430), (-73.7770, 40.6470), (-73.7880, 40.6510), (-73.8020, 40.6610)], 'el')
seg('at-2', 'AirTrain JFK', 'Commuter rail', 'airtrain', [['2003-12-17', 'airtrain']], '2003-12-17', None,
    [stll(198), (-73.8180, 40.6618), (-73.8020, 40.6610)], 'el')
seg('tram', 'Roosevelt Island Tramway', 'Commuter rail', 'airtrain', [['1976-05-17', 'tram']], '1976-05-17', None, [(-73.9640, 40.7612), (-73.9535, 40.7570)], 'el')

# =====================================================================================
# Process: resolve coordinates, structures, lengths, water crossings
# =====================================================================================
d = pickle.load(open('' + OUT + '/land.pkl', 'rb'))
allland = d['allland']
from shapely.prepared import prep
pl = prep(allland)
STRUCT_MAP = {'E': 'el', 'V': 'el', 'S': 'sub', 'O': 'open', 'A': 'surf'}
station_usage = {}
out = []
for sg in SEGS:
    pts = []
    for p in sg['path']:
        if isinstance(p, tuple) and len(p) == 2 and p[0] == 's':
            sid = p[1]
            r = ST[str(sid)]
            ll = (float(r['GTFS Longitude']), float(r['GTFS Latitude']))
            stc = sg['struct'] or STRUCT_MAP.get(r['Structure'][0], 'sub')
            pts.append([round(ll[0], 6), round(ll[1], 6), stc, sid])
            station_usage.setdefault(sid, []).append(sg['id'])
        else:
            pts.append([round(p[0], 6), round(p[1], 6), sg['struct'] or 'sub', None])
    # fill struct for hand points between stations when struct None: inherit neighbor
    if sg['struct'] is None:
        for i, q in enumerate(pts):
            if q[3] is None:
                nb = [pts[j][2] for j in (i - 1, i + 1) if 0 <= j < len(pts) and pts[j][3] is not None]
                q[2] = nb[0] if nb else 'sub'
    # densify and tag water
    dens = []
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ax, ay = to_xy(a[0], a[1]); bx_, by_ = to_xy(b[0], b[1])
        L = math.hypot(bx_ - ax, by_ - ay)
        n = max(1, int(L / 0.12))
        for k in range(n):
            t = k / n
            x = ax + (bx_ - ax) * t; y = ay + (by_ - ay) * t
            st_ = a[2] if t < 0.5 else b[2]
            if a[2] != b[2]:
                st_ = a[2] if t < 0.5 else b[2]
            wet = not pl.contains(Point(x, y))
            dens.append([round(x, 4), round(y, 4), st_, 1 if wet else 0])
    lx, ly = to_xy(pts[-1][0], pts[-1][1])
    dens.append([round(lx, 4), round(ly, 4), pts[-1][2], 0 if pl.contains(Point(lx, ly)) else 1])
    length = sum(math.hypot(dens[i + 1][0] - dens[i][0], dens[i + 1][1] - dens[i][1]) for i in range(len(dens) - 1))
    o = {k: sg[k] for k in ('id', 'line', 'group', 'trunk', 'ops', 'open', 'close', 'note')}
    o['pts'] = dens
    o['km'] = round(length, 3)
    o['stations'] = [q[3] for q in pts if q[3] is not None]
    out.append(o)

# stations: name, coords, opening = earliest open among segments using it, closing = latest close if all closed
seg_by = {o['id']: o for o in out}
stations = []
for sid, segs in station_usage.items():
    r = ST[str(sid)]
    rt = [x for x in segs if '(surface)' not in seg_by[x]['line'] and '(steam)' not in seg_by[x]['line']]
    opens = sorted(seg_by[x]['open'] for x in (rt or segs))
    closes = [seg_by[x]['close'] for x in segs]
    close = None if any(c is None for c in closes) else max(closes)
    x, y = to_xy(float(r['GTFS Longitude']), float(r['GTFS Latitude']))
    stations.append(dict(id=sid, name=r['Stop Name'], x=round(x, 4), y=round(y, 4), open=opens[0], close=close,
                         routes=r['Daytime Routes'], line=r['Line'], div=r['Division'], st=STRUCT_MAP.get(r['Structure'][0], 'sub')))
# special station closures
for stn in stations:
    if stn['id'] == 328:
        stn['gap'] = ['2001-09-11', '2018-09-08']
json.dump({'segments': out, 'stations': stations}, open('' + OUT + '/lines.json', 'w'), separators=(',', ':'))
print(len(out), 'segments', len(stations), 'stations', sum(o['km'] for o in out), 'km total')
