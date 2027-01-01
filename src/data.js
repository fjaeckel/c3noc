/* Fixed data: the halls, the spots that want a switch, the loan pool. The venue is invented:
   no such building exists, and nobody sits there in real life. Metres, y up. */
const D = {};
const VERSION = 2;

/* ---- calendar: t is hours since 20 December, 00:00 ---- */
D.T0 = 9;                 // 20 Dec, 09:00: the keys to the halls
D.OPEN = 7 * 24 + 10;     // 27 Dec, 10:00: doors
D.CLOSE = 10 * 24 + 18;   // 30 Dec, 18:00: closing event over
D.TRUCK = 11 * 24 + 8;    // 31 Dec, 08:00: the loan pool's truck leaves

/* ---- halls. poly in metres (x right, y up). c = short name on signs and fiber labels (the key is only an id, saves use it).
   lvl 0 or 1. opens = day index when we may enter ---- */
D.HALLS = {
  A4: {n:'Hall C3', c:'C3', sub:'Stage “access”', lvl:0, opens:0, poly:[[194.7,363.1],[185.1,383.2],[167.7,397],[146,402],[124.3,397],[106.9,383.2],[97.3,363.1],[97.3,340.9],[106.9,320.8],[124.3,307],[146,302],[167.7,307],[185.1,320.8],[194.7,340.9]], at:[146,352]},
  AX: {n:'Main Entrance', c:'M', sub:'Foyer and NOC', lvl:0, opens:0, poly:[[202,262],[280,262],[280,350],[222,350],[202,330]], at:[241,306]},
  A1: {n:'Hall C0', c:'C0', sub:'Habitats', lvl:0, opens:0, poly:[[112,148],[222,148],[238,164],[238,236],[222,252],[112,252],[96,236],[96,164]], at:[168,200]},
  TT: {n:'Food Court Tent', c:'T', sub:'Between C0 and C2', lvl:0, opens:2, poly:[[308.4,219.3],[302.6,230.3],[292.1,236.9],[279.7,237.4],[268.7,231.6],[262.1,221.1],[261.6,208.7],[267.4,197.7],[277.9,191.1],[290.3,190.6],[301.3,196.4],[307.9,206.9]], at:[285,214]},
  A2: {n:'Hall C2', c:'C2', sub:'c3lounge', lvl:0, opens:1, poly:[[262,142],[338,142],[352,156],[352,170],[338,184],[262,184]], at:[306,163]},
  B1: {n:'Hall D1', c:'D1', sub:'Kidspace', lvl:0, opens:1, poly:[[334,272],[398,272],[398,350],[362,350],[362,316],[334,316]], at:[376,304]},
  B2: {n:'Hall D2', c:'D2', sub:'Making and hacking', lvl:0, opens:1, poly:[[388,158],[480,158],[480,228],[372,228],[372,174]], at:[428,193]},
  B3: {n:'Hall D3', c:'D3', sub:'Angel kitchen', lvl:0, opens:2, poly:[[480,158],[536,158],[554,193],[536,228],[480,228]], at:[514,193]},
  B4: {n:'Hall D4', c:'D4', sub:'Assemblies', lvl:0, opens:2, poly:[[542,311],[562,272],[620,272],[640,311],[620,350],[562,350]], at:[591,311]},
  B7: {n:'Hall D7', c:'D7', sub:'“distribute” and “fork”', lvl:0, opens:1, poly:[[412,272],[528,272],[514,350],[426,350]], at:[470,311]},
  FE: {n:'Entrance East', c:'E', sub:'Cash desk and core east', lvl:0, opens:0, poly:[[652,200],[722,200],[740,222],[740,264],[722,286],[652,286]], at:[696,243]},
  A4U:{n:'C3 upstairs', c:'C3U', sub:'“modify” and NOC helpdesk', lvl:1, opens:3, poly:[[187,358.5],[177.9,375.8],[161.2,386.3],[141.5,387],[124.2,377.9],[113.7,361.2],[113,341.5],[122.1,324.2],[138.8,313.7],[158.5,313],[175.8,322.1],[186.3,338.8]], at:[150,350]},
  C1: {n:'Main Entrance, upstairs', c:'MU', sub:'Infodesk', lvl:1, opens:0, poly:[[210,266],[276,266],[276,344],[228,344],[210,326]], at:[243,305]},
  B1U:{n:'D1 upstairs', c:'D1U', sub:'Heaven and awareness', lvl:1, opens:3, poly:[[338,276],[398,276],[398,346],[364,346],[364,314],[338,314]], at:[376,304]},
  B2U:{n:'D2 upstairs', c:'D2U', sub:'Civil society', lvl:1, opens:3, poly:[[394,164],[480,164],[480,224],[378,224],[378,178]], at:[430,194]},
  B3U:{n:'D3 upstairs', c:'D3U', sub:'House of Tea', lvl:1, opens:4, poly:[[480,164],[532,164],[547,193],[532,222],[480,222]], at:[512,193]},
  B4U:{n:'D4 upstairs', c:'D4U', sub:'Stage “inspect”', lvl:1, opens:3, poly:[[550,311],[567,278],[615,278],[632,311],[615,344],[567,344]], at:[591,311]},
  FEU:{n:'East, upstairs', c:'EU', sub:'CERT', lvl:1, opens:4, poly:[[670,206],[718,206],[732,224],[732,250],[670,250]], at:[700,228]},
};
/* Outdoor areas, scenery only */
D.YARDS = [
  ['Yard', [[312,230],[650,230],[650,270],[312,270]]],
  ['Forecourt', [[740,210],[772,216],[780,262],[740,276]]],
];

/* ---- core sites. on:'map' sites sit in the halls, 'edge' ones are drawn at the edge of the map ---- */
D.CORES = {
  cw: {n:'Core West', hw:'Junipurr MX960 Maine Coon', where:'NOC, Main Entrance', at:[236,326], lvl:0, asks:3},
  ce: {n:'Core East', hw:'Junipurr MX480 Tomcat', where:'Entrance East', at:[682,262], lvl:0, asks:3},
  hh: {n:'PoP Hamburg', hw:'Junipurr MX204 Kitten', where:'a data center on Wendenstraße', at:[290,395], lvl:0, edge:1, asks:4},
  ber:{n:'PoP Berlin', hw:'Junipurr MX204 Other Kitten', where:'a rack in Berlin', at:[745,395], lvl:0, edge:1, asks:5},
};
/* The backbone: paths between core sites. */
D.PATHS = {
  cwce:{n:'Ring between the cores', a:'cw', b:'ce', cap:200, asks:3, note:'2 × 100G over the only house trunk everybody agrees on'},
  cwhh:{n:'Dark fiber to Hamburg', a:'cw', b:'hh', cap:100, asks:2, note:'100G over dark fiber'},
  ceber:{n:'Wave to Berlin', a:'ce', b:'ber', cap:100, asks:3, note:'100G wave, other side of the building, other trench'},
};
/* AS13020's upstreams as seen in the global table in December 2026, wearing their Series of Tubes names. */
D.UPS = {
  lol:{n:'LOLcom', asn:50629, pop:'hh', cap:100, kind:'IP transit'},
  wil:{n:'William Tel', asn:15943, pop:'hh', cap:100, kind:'IP transit'},
  mag:{n:'Magenta Carta', asn:3320, pop:'hh', cap:100, kind:'IP transit'},
  hur:{n:'Hurricane Eclectic', asn:6939, pop:'ber', cap:40, kind:'IP transit'},
  bcx:{n:'BEER-CIX', asn:16374, pop:'ber', cap:100, kind:'Peering in Berlin'},
};

/* ---- the pool's switches: fixed numbers, nothing can be bought. The mix follows the real congress: Juniper for core, data center
   and distribution, Arista and Cumulus on the floor. dist = a distribution switch: powers the access points of its whole hall and the halls
   next door, and takes VLANs from the EVPN fabric by itself. dc = belongs in the data center. ---- */
D.MODELS = {
  purr:{n:'Junipurr EX3400 Purr', v:'junipurr', ports:48, poe:1, dist:1, up:40, vl:4000, hard:1, qty:11, note:'48 × 1G with PoE. Distribution: one of these in a hall powers every access point there and next door, and brings the team VLANs.'},
  ahoy:{n:'Arrrhipster 7048 Ahoy', v:'arrrhipster', ports:48, up:10, vl:4000, hard:1, qty:12, note:'48 × 1G, no PoE. Stands under every second table since the third congress.'},
  arr:{n:'Arrrhipster 7050 Sea Shanty', v:'arrrhipster', ports:48, ten:1, up:40, vl:4000, hard:1, qty:7, note:'48 × 10G, no PoE, 40G uplink. The fans sing in harmony.'},
  cloud:{n:'Cumuloose Nimbus', v:'cumuloose', ports:48, ten:1, up:100, vl:4000, hard:1, qty:4, note:'48 × 10G, no PoE, 100G uplink. A Linux server that woke up as a switch and decided to go with it.'},
  fluff:{n:'Junipurr PTX10K Panther', v:'junipurr', ports:48, ten:1, dc:1, up:100, vl:4000, hard:1, qty:2, note:'48 × 10G, 100G uplink. For the data center, where the nerds park their file servers.'},
  hippie:{n:'Hippie ProCurveball 2930', v:'hippie', ports:48, poe:1, up:10, vl:2000, hard:1, qty:3, note:'48 × 1G with PoE. Lifetime warranty, nobody asked whose.'},
  disco:{n:'Disco Catalyst 3750-E (2009)', v:'disco', ports:48, poe:1, up:10, vl:1000, hard:1, slow:1, qty:3, note:'48 × 1G with PoE. Boots for as long as a Tschunk lasts.'},
  tik:{n:'Mikrowtik CRS326', v:'mikrowtik', ports:24, up:10, vl:4, hard:1, qty:3, note:'24 × 1G, no PoE. Forgets VLANs after the fourth.'},
  desk:{n:'Netgrrr GS108 from someone’s bag', v:'netgrrr', ports:8, up:1, vl:0, hard:0, qty:5, note:'8 ports, no config, no shame.'},
};
/* Everything else in the truck. Optics are counted in pairs: one pair per link. */
D.STOCK = {o100:5, o40:12, o10:32, drum:6, ap:185, inj:16, srv:4};
/* Day one: the internet for build-up. It leaves once a core router has a way to an upstream. */
D.FRITZ = {n:'Fritten!Box 7590', cap:.25, ports:4, asks:.5};
D.EVPN = {n:'EVPN fabric', asks:3};

/* ---- spots: where an access switch goes.
   seats = wired ports wanted, ap = access points wanted, w = Gbit/s at a busy hour, keep = still needed during teardown until t ---- */
const sp = (id, hall, x, y, n, seats, ap, w, o = {}) => ({id, hall, at:[x, y], n, seats, ap, w, lvl:D.HALLS[hall].lvl, ...o});
D.SPOTS = Object.fromEntries([
  sp('a4s','A4',126,372,'Stage “access”',20,4,3.0,{keep:D.CLOSE+4}),
  sp('a4f','A4',152,316,'“access” front of house',18,4,2.0),
  sp('a4b','A4',172,362,'“access” back rows',4,10,2.2),
  sp('axd','AX',258,296,'Cash desk and phone helpdesk',22,5,1.2,{early:1}),
  sp('yol','AX',222,280,'YOLOCOLO',24,0,9.0,{ten:1}),
  sp('a1n','A1',190,234,'C0 north: lockpicks and solder',34,6,3.2),
  sp('a1w','A1',122,222,'C0 west: capture the flag',40,4,4.6),
  sp('a1e','A1',216,184,'C0 east: hackspaces',36,6,3.6),
  sp('a1s','A1',146,166,'C0 south: the sofa republic',34,6,3.2),
  sp('tta','TT',285,220,'Food court tent',6,6,0.8),
  sp('a2l','A2',278,166,'c3lounge stage',14,4,1.6),
  sp('a2b','A2',334,164,'Bar “loopback”',6,5,0.9,{keep:D.CLOSE+7}),
  sp('b1k','B1',380,334,'Kidspace',16,5,1.2),
  sp('b1b','B1',360,292,'Bar “uptime”',18,5,1.6),
  sp('b2w','B2',396,206,'D2 west: 3D printers',36,4,2.6),
  sp('b2c','B2',430,176,'D2 middle: trains and old computers',34,5,2.6),
  sp('b2e','B2',462,208,'D2 east: Pixelflut and arcade',32,4,3.4),
  sp('b3k','B3',522,190,'Angel kitchen',8,6,0.8,{early:1,keep:D.CLOSE+8}),
  sp('b4w','B4',570,322,'D4 west: hardware hacking',38,5,3.4),
  sp('b4e','B4',614,300,'D4 east: robots and lasers',36,5,3.4),
  sp('b7d','B7',444,312,'Stage “distribute”',20,8,3.0),
  sp('b7f','B7',496,312,'Stage “fork”',20,8,3.0),
  sp('b7g','B7',470,286,'Winter garden',6,5,1.0),
  sp('fec','FE',716,226,'Cash desk east',18,5,1.0,{early:1}),
  sp('a4m','A4U',134,360,'Stage “modify”',14,5,1.6),
  sp('a4w','A4U',166,334,'Workshops and NOC helpdesk',20,6,1.4),
  sp('c1i','C1',246,288,'Infodesk',24,6,1.4,{early:1}),
  sp('b1h','B1U',382,328,'Heaven',28,5,1.2,{early:1,keep:D.CLOSE+10}),
  sp('b1a','B1U',362,294,'Awareness and quiet rooms',12,4,0.6),
  sp('b2u','B2U',416,198,'Digital rights corner',34,6,2.2),
  sp('b3t','B3U',506,200,'House of Tea',16,5,1.2),
  sp('b4i','B4U',608,322,'Stage “inspect”',18,6,2.4),
  sp('b4o','B4U',574,298,'Workshop tables',22,5,1.6),
  sp('feu','FEU',700,226,'CERT',14,3,0.6,{early:1,keep:D.CLOSE+9}),
].map(s => [s.id, s]));

/* ---- services we run ourselves: slots = how many of the 8 server slots one copy takes ---- */
D.SVCS = {
  dhcp:{n:'DHCP', slots:1, hrs:2, why:'Addresses for everyone. No DHCP, no congress.'},
  dns:{n:'DNS', slots:1, hrs:2, why:'It is always DNS. Two copies make it only sometimes DNS.'},
  radius:{n:'RADIUS', slots:1, hrs:3, why:'Lets people into the encrypted wifi with any password at all.'},
  nat64:{n:'NAT64', slots:1, hrs:3, why:'The wifi is IPv6-mostly. This is the door to the old internet.'},
  netbog:{n:'Netbog', slots:1, hrs:4, why:'Knows every cable we have, in its own time. Without it angels plan in a spreadsheet, which is slower still.'},
  mon:{n:'Monitoring', slots:1, hrs:3, why:'Shows load on every link, and finds trouble before a ticket does.'},
};
D.SLOTS_PER_SRV = 2;
/* Halls close enough for our own cable (risers and doors), and which halls sit next to a core router. */
D.NEAR = [['A4','A4U'],['AX','C1'],['AX','A4'],['A1','TT'],['A2','TT'],['B1','B1U'],['B2','B2U'],['B3','B3U'],['B4','B4U'],['FE','FEU'],['B2','B3'],['B2U','B3U']];
D.CORE_HALLS = {cw:['AX','C1'], ce:['FE','FEU']};
/* Hours a job waits for Netbog before an angel can start: none running, one copy, two copies. */
D.NETBOG = [.4, .25, .2];
/* What the NOC told in the Infrastructure Reviews (media.ccc.de), for comparison at the end. */
D.PAST = [
  {n:'36C3', sw:'300 switches', wifi:'11 000 wifi clients', out:'300G of uplinks, about a fifth used'},
  {n:'37C3', sw:'180 switches', wifi:'244 access points', out:'35 Gbit/s at the peak'},
  {n:'38C3', sw:'200+ switches', wifi:'300+ access points, 10 000 clients', out:'about 30 Gbit/s at the peak'},
  {n:'39C3', sw:'finished on Day −2', wifi:'10 000 clients, a record', out:'35 % IPv6'},
];
D.HOUR = 60000;           // one game hour in ms at 1x
D.FAST = 40;              // how much faster time runs while you sleep or skip
D.START = {vou:12, mate:44, beer:30};
D.MORNING = {vou:6, party:2, mate:12, beer:8};   // what the morning brings; lunch takes three vouchers of it
D.SIP = .6;               // bottles an hour per working pair of hands
D.LUNCH = [3, 3, 4, 5, 7, 8, 9, 10, 10, 10, 10, 3];      // vouchers at 13:00, by day: the crew grows with the network, and the night shift eats too
D.GUESTS = {build:.4, event:2.4, tear:0};   // bottles an hour that friends of the NOC drink while visiting
D.WORK = 1.5;             // job lengths below are in calm hours; a real build week takes longer
/* Three goals a day. k is a counter in life.js (TODAY), n the target, r the reward. The last list is the teardown night. */
D.GOALS = [
  [{k:'fritz', n:1, r:{mate:6}}, {k:'cores', n:2, r:{vou:1}}, {k:'handy', n:2, r:{vou:1}}],
  [{k:'ups', n:2, r:{vou:1}}, {k:'on', n:4, r:{mate:10}}, {k:'traced', n:4, r:{vou:1}}],
  [{k:'paths', n:3, r:{vou:1}}, {k:'svc', n:6, r:{mate:12}}, {k:'on', n:9, r:{vou:1}}],
  [{k:'on', n:15, r:{vou:2}}, {k:'hard', n:7, r:{mate:10}}, {k:'solved', n:3, r:{vou:1}}],
  [{k:'on', n:22, r:{vou:2}}, {k:'ap', n:90, r:{mate:12}}, {k:'ant', n:4, r:{vou:1}}],
  [{k:'on', n:29, r:{vou:2}}, {k:'hard', n:18, r:{mate:12}}, {k:'racks', n:4, r:{vou:1}}],
  [{k:'on', n:34, r:{vou:2}}, {k:'ap', n:150, r:{mate:12}}, {k:'hard', n:26, r:{beer:12}}],
  [{k:'fixed', n:5, r:{vou:1}}, {k:'solved', n:5, r:{mate:12}}, {k:'net', n:85, r:{vou:2}}],
  [{k:'fixed', n:7, r:{vou:1}}, {k:'calm', n:1, r:{vou:2}}, {k:'net', n:88, r:{mate:15}}],
  [{k:'fixed', n:7, r:{mate:12}}, {k:'rec', n:55, r:{vou:1}}, {k:'net', n:90, r:{vou:2}}],
  [{k:'fixed', n:3, r:{vou:1}}, {k:'solved', n:3, r:{beer:12}}, {k:'given', n:8, r:{mate:12}}],
  [{k:'packed', n:150, r:{mate:12}}, {k:'counted', n:150, r:{vou:2}}, {k:'handy', n:4, r:{beer:10}}],
];
/* looked up by id from everywhere: 'constructor' is not a switch */
for (const k of ['HALLS', 'CORES', 'PATHS', 'UPS', 'MODELS', 'STOCK', 'SPOTS', 'SVCS', 'CORE_HALLS']) Object.setPrototypeOf(D[k], null);
