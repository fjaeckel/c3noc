/* Fixed data: the halls, the spots that want a switch, the loan pool. The map is our own simplified drawing of the
   Hamburg Messe halls (metres, y up). Who sits where follows the public congress map at https://40c3.c3nav.de. */
const D = {};
const VERSION = 2;

/* ---- calendar: t is hours since 20 December, 00:00 ---- */
D.T0 = 9;                 // 20 Dec, 09:00: the keys to the halls
D.OPEN = 7 * 24 + 10;     // 27 Dec, 10:00: doors
D.CLOSE = 10 * 24 + 18;   // 30 Dec, 18:00: closing event over
D.TRUCK = 11 * 24 + 8;    // 31 Dec, 08:00: the loan pool's truck leaves

/* ---- halls. poly in metres (x right, y up). lvl 0 or 1. opens = day index when we may enter ---- */
D.HALLS = {
  A4: {n:'Hall A4', sub:'Stage “access”', lvl:0, opens:0, poly:[[167,290],[225,337],[156,422],[98,375]], at:[160,357]},
  AX: {n:'Central Entrance', sub:'Atrium and NOC', lvl:0, opens:0, poly:[[170,287],[186,263],[250,312],[297,254],[310,265],[232,361],[214,346],[227,337]], at:[214,304]},
  A1: {n:'Hall A1', sub:'Habitats', lvl:0, opens:0, poly:[[273,156],[335,205],[250,311],[188,262]], at:[262,233]},
  TT: {n:'Food Court Tent', sub:'Between A1 and A2', lvl:0, opens:2, poly:[[242,152],[268,155],[186,257],[180,238]], at:[214,207]},
  A2: {n:'Hall A2', sub:'c3lounge', lvl:0, opens:1, poly:[[209,129],[236,151],[172,229],[144,208]], at:[190,179]},
  B1: {n:'Hall B1', sub:'Kidspace', lvl:0, opens:1, poly:[[340,281],[406,281],[406,332],[324,332],[324,309]], at:[368,308]},
  B2: {n:'Hall B2', sub:'Making and hacking', lvl:0, opens:1, poly:[[422,281],[519,281],[519,331],[422,331]], at:[470,306]},
  B3: {n:'Hall B3', sub:'Angel kitchen', lvl:0, opens:2, poly:[[519,281],[573,281],[573,331],[519,331]], at:[546,306]},
  B4: {n:'Hall B4', sub:'Assemblies', lvl:0, opens:2, poly:[[589,268],[656,268],[656,335],[589,335]], at:[623,304]},
  B7: {n:'Hall B7', sub:'“distribute” and “fork”', lvl:0, opens:1, poly:[[402,240],[516,240],[516,158],[443,158]], at:[475,199]},
  FE: {n:'Entrance East', sub:'Cash desk and core east', lvl:0, opens:0, poly:[[672,283],[730,283],[730,331],[672,331]], at:[702,307]},
  A4U:{n:'A4 conference floors', sub:'“modify” and NOC helpdesk', lvl:1, opens:3, poly:[[190,288],[232,322],[209,350],[167,316]], at:[199,319]},
  C1: {n:'Central, upstairs', sub:'Infodesk', lvl:1, opens:0, poly:[[296,256],[309,266],[290,290],[290,296],[338,296],[338,309],[277,309],[232,361],[219,351]], at:[262,309]},
  B1U:{n:'B1 upstairs', sub:'Heaven and awareness', lvl:1, opens:3, poly:[[338,283],[406,283],[406,331],[328,331],[328,309]], at:[369,307]},
  B2U:{n:'B2 upstairs', sub:'Civil society', lvl:1, opens:3, poly:[[422,290],[521,290],[521,329],[422,329]], at:[471,309]},
  B3U:{n:'B3 upstairs', sub:'House of Tea', lvl:1, opens:4, poly:[[521,290],[573,290],[573,329],[521,329]], at:[547,309]},
  B4U:{n:'B4 upstairs', sub:'Stage “inspect”', lvl:1, opens:3, poly:[[589,274],[656,274],[656,334],[589,334]], at:[622,303]},
  FEU:{n:'East, upstairs', sub:'CERT', lvl:1, opens:4, poly:[[660,300],[724,300],[724,330],[660,330]], at:[692,315]},
};
/* Outdoor areas, scenery only: [label, polygon] */
D.YARDS = [
  ['Yard', [[320,345],[665,345],[665,335],[320,335]]],
  ['Courtyard', [[430,281],[540,281],[540,240],[402,240]]],
  ['Messeplatz', [[730,283],[760,283],[775,331],[730,331]]],
];

/* ---- core sites. on:'map' sites sit in the halls, 'edge' ones are drawn at the edge of the map ---- */
D.CORES = {
  cw: {n:'Core West', hw:'Junipurr MX960 Maine Coon', where:'NOC, Central Entrance', at:[232,340], lvl:0, asks:3},
  ce: {n:'Core East', hw:'Junipurr MX480 Tomcat', where:'Entrance East', at:[695,299], lvl:0, asks:3},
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
  sp('a4s','A4',135,385,'Stage “access”',20,4,3.0,{keep:D.CLOSE+4}),
  sp('a4f','A4',165,330,'“access” front of house',18,4,2.0),
  sp('a4b','A4',190,352,'“access” back rows',4,10,2.2),
  sp('axd','AX',262,309,'Cash desk and phone helpdesk',22,5,1.2,{early:1}),
  sp('yol','AX',285,285,'YOLOCOLO',24,0,9.0,{ten:1}),
  sp('a1n','A1',246,281,'A1 north: lockpicks and solder',34,6,3.2),
  sp('a1w','A1',220,236,'A1 west: capture the flag',40,4,4.6),
  sp('a1e','A1',300,212,'A1 east: hackspaces',36,6,3.6),
  sp('a1s','A1',280,175,'A1 south: cold north',34,6,3.2),
  sp('tta','TT',206,208,'Food court tent',6,6,0.8),
  sp('a2l','A2',200,160,'c3lounge stage',14,4,1.6),
  sp('a2b','A2',180,184,'Bar “rubiks”',6,5,0.9,{keep:D.CLOSE+7}),
  sp('b1k','B1',384,322,'Kidspace',16,5,1.2),
  sp('b1b','B1',362,304,'Bar “zeroday”',18,5,1.6),
  sp('b2w','B2',437,316,'B2 west: Pixelflut and arcade',36,4,2.6),
  sp('b2c','B2',470,296,'B2 middle: robots and trains',34,5,2.6),
  sp('b2e','B2',506,293,'B2 east: hardware hacking',32,4,3.4),
  sp('b3k','B3',553,296,'Angel kitchen',8,6,0.8,{early:1,keep:D.CLOSE+8}),
  sp('b4w','B4',612,319,'B4 west: retro corner',38,5,3.4),
  sp('b4e','B4',639,311,'B4 east: 3D printers',36,5,3.4),
  sp('b7d','B7',480,216,'Stage “distribute”',20,8,3.0),
  sp('b7f','B7',484,176,'Stage “fork”',20,8,3.0),
  sp('b7g','B7',427,219,'Glass hall',6,5,1.0),
  sp('fec','FE',717,317,'Cash desk east',18,5,1.0,{early:1}),
  sp('a4m','A4U',204,320,'Stage “modify”',14,5,1.6),
  sp('a4w','A4U',176,302,'Workshops and NOC helpdesk',20,6,1.4),
  sp('c1i','C1',281,282,'Infodesk',24,6,1.4,{early:1}),
  sp('b1h','B1U',384,321,'Heaven',28,5,1.2,{early:1,keep:D.CLOSE+10}),
  sp('b1a','B1U',368,292,'Awareness and quiet rooms',12,4,0.6),
  sp('b2u','B2U',436,300,'Digital rights corner',34,6,2.2),
  sp('b3t','B3U',537,318,'House of Tea',16,5,1.2),
  sp('b4i','B4U',622,289,'Stage “inspect”',18,6,2.4),
  sp('b4o','B4U',643,313,'Workshop tables',22,5,1.6),
  sp('feu','FEU',672,322,'CERT',14,3,0.6,{early:1,keep:D.CLOSE+9}),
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
