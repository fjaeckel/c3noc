/* The gear is a crowd: every switch and router on site is somebody. CROWD.of(spot) says who sits there (the same person for
   the whole game, whichever box they wear), CROWD.body() draws them for the map, CROWD.pic() the same as a picture.
   Box: x -21..21, y -14..15; hair and ears go up to about y -34. */
const CROWD = (() => {
  const O = '#1E2640', W = '#fff';
  const p = (d, f, w = 2.4) => `<path d="${d}" fill="${f}" stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const l = (d, w = 2.2, c = O) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const c = (x, y, r, f, w = 0) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"${w ? ` stroke="${O}" stroke-width="${w}"` : ' stroke="none"'}/>`;
  const FLAG = {
    trans:['#5BCEFA', '#F5A9B8', '#fff', '#F5A9B8', '#5BCEFA'], rainbow:['#E40303', '#FF8C00', '#FFED00', '#008026', '#24408E', '#732982'], enby:['#FCF434', '#fff', '#9C59D1', '#2C2C2C'],
    bi:['#D60270', '#D60270', '#9B4F96', '#0038A8', '#0038A8'], pan:['#FF218C', '#FFD800', '#21B1FF'], ace:['#2C2C2C', '#A3A3A3', '#fff', '#800080'], lesbian:['#D52D00', '#FF9A56', '#fff', '#D362A4', '#A30262'], fluid:['#FF76A4', '#fff', '#C011D7', '#2F3CBE'],
  };
  /* a sash across the lower half; ports stay readable below it */
  const sash = f => { const s = FLAG[f], w = 38 / s.length; return `<g stroke="none">${s.map((k, i) => `<rect x="${(-19 + i * w).toFixed(1)}" y="7.500" width="${(w + .3).toFixed(1)}" height="5.600" fill="${k}"/>`).join('')}</g><path d="M-19 7.500H19" stroke="${O}" stroke-width="1.600"/>`; };
  const cape = f => { const s = FLAG[f], h = 26 / s.length; return `<g stroke="none">${s.map((k, i) => `<path d="M${-22 - i * 9 / s.length} ${(-9 + i * h).toFixed(1)}H${22 + i * 9 / s.length}v${(h + .4).toFixed(1)}H${-22 - i * 9 / s.length - 1}z" fill="${k}"/>`).join('')}</g><path d="M-22-9l-10 26H32L22-9" fill="none" stroke="${O}" stroke-width="2.400" stroke-linejoin="round"/>`; };
  /* back: behind the box. top: on the head. face: over the eyes. */
  const BACK = {
    long:h => p('M-18-15Q-30-10-27 17L-15 15-14-14zM18-15Q30-10 27 17L15 15 14-14z', h), braids:h => p('M-19-10q-9 2-6 9-6 3-2 9-4 4 1 9 5-3 3-8 4-3 1-9zM19-10q9 2 6 9 6 3 2 9 4 4-1 9-5-3-3-8-4-3-1-9z', h),
    dreads:h => l('M-20-10q-6 8-4 22M-16-10q-10 4-12 18M20-10q6 8 4 22M16-10q10 4 12 18', 6.4) + l('M-20-10q-6 8-4 22M-16-10q-10 4-12 18M20-10q6 8 4 22M16-10q10 4 12 18', 3, h),
    foxtail:h => p('M17 12q16 5 18-8 1-8-5-13 1 9-5 11-7 1-9 3z', h) + p('M35-1q0-6-5-10 .500 5-1.500 8z', W, 1.8), cattail:h => l('M19 12q13 3 12-9-1-7 4-9', 7) + l('M19 12q13 3 12-9-1-7 4-9', 3.4, h),
    wings:h => p('M-19-2q-15-11-17 2 1 10 17 9zM19-2q15-11 17 2-1 10-17 9z', h), dragontail:h => p('M17 13q18 4 17-12l4-3-7-4-2 7q1 7-12 6z', h), wheels:h => c(-17, 15, 8, h, 2.4) + c(17, 15, 8, h, 2.4) + c(-17, 15, 2, O) + c(17, 15, 2, O),
  };
  const TOP = {
    mohawk:h => p('M-9-13q-2-9-4-13 5 1 6 4 0-6-1-10 6 2 7 8 1-6 3-10 4 4 4 10 3-3 6-4-1 8-4 15z', h), afro:h => p('M-19-9q-8-4-4-11-2-8 7-9 4-7 12-4Q4-37 9-32q9 0 9 7 7 5 1 12 0 3-2 4z', h), curls:h => p('M-20-6q-7-3-3-9-3-7 5-8 2-7 9-5 5-5 10-1 8-2 10 5 7 2 4 9 3 5-3 9l-4-7H-15z', h),
    swoop:h => p('M-20-4q-4-19 14-21 20-3 27 14-9 1-15-6-8 9-26 13z', h), bob:h => p('M-22 6q-6-30 22-31Q28-24 22 6l-5-1q2-13-4-15-14 3-26 0-5 3-4 15z', h), spikes:h => p('M-20-9l-5-10 8 3-1-11 8 7 3-11 6 10 6-9 2 10 9-6-3 10 6 1-6 6z', h), buns:h => c(-14, -22, 7, h, 2.4) + c(14, -22, 7, h, 2.4) + p('M-20-8q1-13 20-13T20-8q-9-5-20-5T-20-8z', h), quiff:h => p('M-19-9q-3-15 9-14 2-8 14-7 13 2 13 11 4 4 2 10-18-7-38 0z', h),
    beanie:h => p('M-18-11q0-15 18-15t18 15z', h) + p('M-21-13h42v6h-42z', W) + c(0, -28, 3.6, h, 2.2), wizard:h => p('M-15-13L4-39l11 26z', h) + p('M-25-13q25-7 50 0-25 6-50 0z', h) + p('M1-28l1.200 2.700 2.800.300-2 2 .600 2.900L1-21.600l-2.600 1.500.600-2.900-2-2 2.800-.300z', '#FFD23F', 1.2),
    propeller:h => p('M-17-12q0-13 17-13t17 13z', h) + l('M0-25v-5') + p('M0-30q-14-5-14 0t14 0q14 5 14 0T0-30z', '#FFD23F', 2), hood:h => p('M-25 12q-4-39 25-41Q29-27 25 12l-5-3v-22q-20-6-40 0V9z', h), sailor:h => p('M-17-13v-6h34v6z', O, 2) + p('M-20-19q-4-10 20-10t20 10z', h) + l('M14-13q7 1 6 8', 3),
    foil:() => p('M-19-11L-6-22l3-12 6 11 7 2 9 10z', '#D5DEEC') + l('M-6-22l5 5 4-6M3-17l7-4', 1.4, '#8891AE'), scarf:h => p('M-23 8q-5-34 23-35Q28-26 23 8q-1 7-9 9-3-4-28 0-8-2-9-9z', h) + p('M-17-11q17-7 34 0v20q-17 4-34 0z', 'inherit', 2), witch:h => p('M-13-13q3-10-3-22 14 4 28 22z', h) + p('M-26-13q26-6 52 0-26 7-52 0z', h) + p('M-13-15h24v3h-24z', '#7B61FF', 1.4),
    cap:h => p('M-17-11q0-14 17-14t17 14z', h) + p('M10-12q15-2 17 3-7 1-17 1z', h), crown:() => p('M-14-13l-3-15 9 6 8-10 8 10 9-6-3 15z', '#FFD23F'), helmet:h => p('M-22-6q-1-22 22-22T22-6z', h) + l('M-4-28v16M4-28v16', 2),
    cat:h => p('M-19-11l-3-20 14 11zM19-11l3-20L8-20z', h) + p('M-17-17l-1-7 6 5zM17-17l1-7-6 5z', '#FFB3D1', 1.4), fox:h => p('M-19-10l-6-23 19 13zM19-10l6-23L6-20z', h) + p('M-22-26l-3-7 7 5zM22-26l3-7-7 5z', O, 1.2) + p('M-16-15l-3-7 7 5zM16-15l3-7-7 5z', W, 1.2), bunny:h => p('M-13-12q-9-22-3-27 8-1 10 26zM13-12q9-22 3-27-8-1-10 26z', h) + p('M-12-17q-4-14-2-17 3 1 4 16zM12-17q4-14 2-17-3 1-4 16z', '#FFB3D1', 1.2),
    wolf:h => p('M-20-9l-4-21 8 5 7 7zM20-9l4-21-8 5-7 7z', h) + p('M-7-14l3-8 4 6 4-6 3 8z', h), horns:h => p('M-16-12q-12-4-8-18 2 9 13 11zM16-12q12-4 8-18-2 9-13 11z', h), dino:h => p('M-20-9q0-17 20-17T20-9z', h) + p('M-9-23l2-9 6 7 5-9 4 9 7-5 1 9z', '#FFD23F', 2) + c(-9, -17, 2.6, W, 1.6) + c(9, -17, 2.6, W, 1.6), antenna:() => l('M-8-14l-5-14M8-14l5-14') + c(-13, -29, 3.4, '#FF4F9A', 2) + c(13, -29, 3.4, '#3FD0C9', 2), duck:() => p('M-9-14q-7-10 4-12 1-9 9-8 7 2 5 10 7 5 1 10z', '#FFD23F') + p('M12-28l7 2-7 3z', '#FF8A3D', 1.8) + c(8, -29, 1.4, O),
  };
  const eye2 = (f = O, r = 2.6) => c(-7, -3, r, f) + c(7, -3, r, f) + c(-6.2, -3.9, .9, W) + c(7.8, -3.9, .9, W);
  const EYE = {
    plain:() => eye2(), round:() => c(-7, -3, 5.6, W, 2.2) + c(7, -3, 5.6, W, 2.2) + l('M-1.400-3h2.800') + eye2(O, 2.2), nerd:() => p('M-13.500-8h12.500v9h-12.500zM1-8h12.500v9H1z', W, 2.6) + l('M-1-5h2') + eye2(O, 2), shades:() => p('M-14-7.500H-1.500q0 9-6 9-6.500 0-6.500-9zM1.500-7.500H14q0 9-6.500 9-6 0-6-9z', O, 1.6) + l('M-2-7h4') + l('M-11-5l3 3M4.500-5l3 3', 1.4, '#8EC9FF'),
    goggles:() => p('M-15-9h30q3 6 0 11h-9L0-1l-6 3h-9q-3-5 0-11z', '#8EE3F5', 2.4) + eye2(O, 2.2), visor:() => p('M-16-7h32v7h-32z', '#FF3B5C', 2.2) + l('M-11-3.500h7', 2, '#FFD0D8'), liner:() => eye2(O, 2.8) + l('M-11-5.500l-3.500-2.500M11-5.500l3.500-2.500'), sleepy:() => l('M-10-3q3 2.600 6 0M4-3q3 2.600 6 0'), stars:() => p('M-7-8l1.500 3.200 3.500.400-2.600 2.400.700 3.400L-7-.300l-3.100 1.700.700-3.400-2.600-2.400 3.500-.400zM7-8l1.500 3.200 3.500.400-2.600 2.400.700 3.400L7-.300 3.900 1.400l.700-3.400L2-4.400l3.500-.400z', '#FFD23F', 1.4),
    patch:() => eye2() + p('M2.500-7.500h9.500q0 9-4.800 9t-4.700-9z', O, 1) + l('M-18-10l21 3.500M12-6.500l7-3', 1.6), glow:() => c(-7, -3, 3.4, '#6BFFB8', 1.8) + c(7, -3, 3.4, '#6BFFB8', 1.8), cat:() => p('M-11.500-4q4.500-5 9 0-4.500 4.500-9 0zM2.500-4q4.500-5 9 0-4.500 4.500-9 0z', '#C6FF6B', 1.6) + l('M-7-6v3.600M7-6v3.600', 1.8), wink:() => c(-7, -3, 2.6, O) + l('M4-2.500q3-3 6 0'), mask:() => eye2() + p('M-12 0q12-3 24 0-1 7-12 7T-12 0z', '#BDE9F7', 2),
  };
  const MOUTH = { smile:'M-3.400 2.400q3.400 3.400 6.800 0', grin:'M-5 1.800q5 5 10 0z', flat:'M-3 3.400h6', o:'M-1.500 3a1.500 1.500 0 103 0 1.500 1.500 0 10-3 0', w:'M-4 2.400q2 3 4 0 2 3 4 0', smirk:'M-3 3.200q4 1 6.500-2', fang:'M-4 2.400h8l-1.800 0-.900 2.600-.900-2.600' };
  const EX = {
    beard:h => p('M-13 1q1 14 13 14T13 1q-5 4-8 2-5-2-10 0-3 2-8-2z', h, 2), tache:h => p('M0 2.400q-3-2.500-9 .800 5 3 9 .600 4 2.400 9-.600-6-3.300-9-.800z', h, 1.4), phones:h => l('M-21-4q-2-24 21-24T21-4', 3) + p('M-25-7h6v12h-6zM19-7h6v12h-6z', h), headset:h => l('M-21-4q-2-24 21-24T21-4', 2.6) + p('M-25-7h6v10h-6z', h) + l('M-22 3q2 5 10 3', 2),
    ring:() => l('M-1.600 1.200q1.600 3 3.200 0', 1.6, '#E9A23B'), earring:() => c(-21.500, 4, 2, '#FFD23F', 1.4) + c(-21.500, 8, 2, '#FF4F9A', 1.4), blush:() => c(-12, 1.500, 2.6, '#FF7FA6') + c(12, 1.500, 2.6, '#FF7FA6'), freckles:() => [-13, -11, -12, 11, 13, 12].map((x, i) => c(x, [0, .6, 2][i % 3], .8, '#B4552F')).join(''),
    snout:() => p('M-6 1q6-4 12 0 1 6-6 6t-6-6z', W, 1.6) + p('M-2 1h4l-2 2z', O, 1), whisk:() => l('M-19 0l6 1M-19 4l6-1M19 0l-6 1M19 4l-6-1', 1.4) + p('M-1.800.600h3.600L0 2.200z', '#FF4F9A', 1), bow:h => p('M12-15l-8-5v9zM12-15l8-5v9z', h, 2) + c(12, -15, 2, h, 1.6), tusk:() => p('M-5 2.500l1.500 4 1.500-4zM2 2.500l1.500 4 1.500-4z', W, 1), tie:() => p('M-5 6l5 2 5-2v5l-5-2-5 2z', '#E5404F', 1.6), lips:() => p('M-4 2.600q2-2 4-.600 2-1.400 4 .600-4 4.400-8 0z', '#E5284F', 1.2), scar:() => l('M10-9l5 7M10.500-4l3.500-2', 1.2),
  };
  const mk = (n, pr, look, bio) => ({n, pr, bio, ...look});
  /* look: b back, bh its colour, t top, th, e eyes, m mouth, x extras (id or [id, colour]), f sash flag, k cape flag */
  const P = [
    mk('Luna', 'she/her', {b:'long', bh:'#F5A9B8', t:'swoop', th:'#5BCEFA', e:'liner', m:'smile', k:'trans', x:['blush']}, 'Changed the hostname years ago. Even Netbog got it right on the first try.'),
    mk('Fennec 802.1Q', 'it/its', {b:'foxtail', bh:'#FF8A3D', t:'fox', th:'#FF8A3D', e:'plain', m:'w', x:['snout']}, 'The tail is three times as expensive as the switch, and better maintained.'),
    mk('Bernd', 'he/him', {t:'propeller', th:'#E5404F', e:'nerd', m:'grin', x:['freckles']}, 'Knows RFC 1925 by heart. Truth 3: with enough thrust, pigs fly. He has asked Ohm for the thrust.'),
    mk('Zoë', 'they/them', {t:'mohawk', th:'#7B61FF', e:'plain', m:'smirk', f:'enby', x:['ring', 'earring']}, 'There are 4 094 usable VLANs. People keep asking them to pick one of two.'),
    mk('Grandma Token', 'she/her', {t:'buns', th:'#EDEFF7', e:'round', m:'smile', x:['blush']}, 'Ran a ring in 1986. Knits patch cables. Has no time for your spanning tree.'),
    mk('Mitternacht', 'she/they', {b:'long', bh:'#2B2A3A', t:'witch', th:'#2B2A3A', e:'liner', m:'flat', x:['lips']}, 'Only answers ARP after sunset. Ask her in daylight and the cables get a shade blacker.'),
    mk('Kiwi', 'xe/xem', {b:'cattail', bh:'#4BC95F', t:'cat', th:'#4BC95F', e:'cat', m:'w', x:['whisk'], f:'pan'}, 'Purrs at line rate. Pushes unused SFPs off the table to see what happens.'),
    mk('Professor Uplink', 'he/him', {t:'curls', th:'#EDEFF7', e:'nerd', m:'flat', x:['tie', ['beard', '#EDEFF7']]}, 'Has a slide about this. Has 94 slides about this.'),
    mk('Amal', 'she/her', {t:'scarf', th:'#3FC4C9', e:'round', m:'smile', x:['blush']}, 'Broke the badge crypto on Day 1. The patch was in your inbox before the bug report.'),
    mk('DJ Jitter', 'he/they', {t:'dreads0', b:'dreads', bh:'#4A2F27', e:'shades', m:'grin', x:[['phones', '#FF4F9A']]}, 'Never drops a packet. Drops the bass around two, and then the whole hall has jitter.'),
    mk('Rolle', 'she/her', {b:'wheels', bh:'#8EC9FF', t:'spikes', th:'#FF4F9A', e:'goggles', m:'grin'}, 'Fastest box in the hall. Has mapped every ramp and has opinions on nine of them.'),
    mk('Drago', 'they/it', {b:'dragontail', bh:'#22C47A', t:'horns', th:'#FFD23F', e:'cat', m:'fang', f:'rainbow'}, 'Hoards optics. The warm air at the back is normal. The smoke rings are for fun.'),
    mk('Sören', 'he/him', {t:'beanie', th:'#2F8CFF', e:'plain', m:'smile', x:[['beard', '#D9552F']], f:'bi'}, 'Brews beer, bread and his own kernel. One of them is still rising.'),
    mk('Pixel', 'fae/faer', {b:'wings', bh:'#C5F3E1', t:'antenna', e:'stars', m:'o', x:['blush']}, 'Joined for one LED. Now has four hundred, and all of them do something.'),
    mk('The Intern', 'any', {t:'hood', th:'#2E3658', e:'glow', m:'flat'}, 'Nobody hired them. They have fixed eleven things since Tuesday.'),
    mk('Trudi', 'she/her', {t:'bob', th:'#E5404F', e:'round', m:'smirk', f:'lesbian'}, 'Married to the switch in the next rack. One shared power strip, two heartbeats, no failover needed.'),
    mk('Hoppel', 'he/him', {t:'bunny', th:'#F4F6FC', e:'plain', m:'w', x:['blush', 'whisk']}, 'Adds one hop, and tells the whole traceroute about it.'),
    mk('Q', 'they/she', {t:'wizard', th:'#7B61FF', e:'patch', m:'smirk'}, 'Level 4 VLAN mage. Casts one tag per day and then needs a long rest.'),
    mk('Mo', 'they/them', {t:'afro', th:'#4A2F27', e:'nerd', m:'grin', f:'ace', x:['earring']}, 'Has a drawer full of unpaired cables and is content. There is also cake in the drawer.'),
    mk('Käpt’n Kabel', 'he/him', {t:'cap', th:'#E5404F', e:'patch', m:'grin', x:[['tache', '#4A2F27']]}, 'Sails the cable ducts from B1 to B7. Has never been on a boat, gets seasick.'),
    mk('Rexa', 'she/her', {t:'dino', th:'#4BC95F', e:'plain', m:'fang', b:'dragontail', bh:'#4BC95F'}, 'Inflatable since Day −3. The fan inside is louder than all the other fans.'),
    mk('Null', 'he/him', {t:'foil', e:'plain', m:'flat', x:['scar']}, 'Trusts no cloud, no wifi and no toaster. Has been right about the toaster.'),
    mk('Wolfgang', 'he/him', {t:'wolf', th:'#8891AE', b:'foxtail', bh:'#8891AE', e:'shades', m:'fang', x:['snout']}, 'Howls when a link goes down. We have turned off the other alarm.'),
    mk('Isa', 'she/they', {b:'braids', bh:'#F0B84A', t:'helmet', th:'#FFD23F', e:'plain', m:'smile', x:['freckles']}, 'Climbs. Ceilings, towers, once the forklift. Always clips in first.'),
    mk('Tofu', 'he/him', {t:'quiff', th:'#2B2A3A', e:'wink', m:'grin', f:'rainbow', x:['earring']}, 'Cooks for the whole row. Every year somebody looks for the meat. It is still tofu.'),
    mk('Mx. Matrix', 'they/them', {t:'buns', th:'#FF4F9A', e:'visor', m:'flat', f:'fluid'}, 'Changes the login banner every day. The config below it has been perfect since 2015.'),
    mk('Onkel Flux', 'he/him', {t:'cap', th:'#22B573', e:'round', m:'smile', x:[['beard', '#EDEFF7']]}, 'Has soldered at every congress since the first one. The burns form a map.'),
    mk('Quack', 'they/them', {t:'duck', e:'plain', m:'o', x:['blush']}, 'Listens to your problem in silence until you have solved it. Charges nothing, closes the ticket.'),
    mk('Vio', 'she/her', {t:'mohawk', th:'#F5A9B8', e:'goggles', m:'grin', f:'trans', x:['earring']}, 'Wrote her own firmware. The last entry in the changelog says: “Finally sounds like me.”'),
    mk('Kapuze', 'he/they', {t:'hood', th:'#E5404F', e:'sleepy', m:'o'}, 'Has slept under four different tables. Rates the one in B2 highest, for the acoustics.'),
    mk('Emo Schnittstelle', 'they/them', {t:'swoop', th:'#2B2A3A', e:'liner', m:'flat', x:['ring', ['bow', '#FF4F9A']]}, 'Nobody understands them, mainly because of the MTU.'),
    mk('Frau Doktor Patch', 'she/her', {t:'bob', th:'#A9B0C4', e:'mask', m:'smile'}, 'Looks at your cable and says “hm”. Nine out of ten cables get up and walk home.'),
    mk('Moth', 'it/its', {b:'wings', bh:'#C9A27A', t:'antenna', e:'glow', m:'o', x:['blush']}, 'Came for the link LED. It is a very good LED.'),
    mk('Barfuss-Jochen', 'he/him', {b:'long', bh:'#7A4A2B', e:'sleepy', m:'smile', x:[['beard', '#7A4A2B']]}, 'Barefoot since 2004, in every hall, in December. Knows where the floor heating is.'),
    mk('Bumblebyte', 'she/her', {b:'wings', bh:'#E8F6FF', t:'antenna', e:'round', m:'smile', x:['blush'], f:'enby'}, 'Too small for that much throughput. Nobody has told her.'),
    mk('Kassandra', 'she/her', {t:'curls', th:'#2B2A3A', e:'liner', m:'flat', x:['lips']}, 'Predicts every outage. Is ignored every time. Keeps a list.'),
    mk('Schraube', 'they/them', {t:'spikes', th:'#4BC95F', e:'visor', m:'smirk', x:['tusk', 'scar']}, 'Half cyborg, half gaffer tape. Gaffa claims the bigger half.'),
    mk('Honigdachs', 'he/him', {t:'wolf', th:'#2B2A3A', e:'plain', m:'fang', x:['whisk']}, 'Was told that this port does not do 10G. It does now. The port is still thinking about it.'),
  ];
  const CORE = {
    cw:mk('Rey Reflector', 'he/him', {b:'foxtail', bh:'#FF8A3D', t:'fox', th:'#FF8A3D', e:'nerd', m:'grin', x:['snout', ['phones', '#2F8CFF']]}, 'Fox by choice, router by contract. Tells everybody everything exactly once.'),
    ce:mk('Majesty Metric', 'she/her', {b:'long', bh:'#F5A9B8', t:'crown', e:'liner', m:'smirk', k:'trans', x:['lips', 'blush']}, 'Came out in 2019, came online in 2020. Preferred path ever since.'),
    hh:mk('Hein Moin', 'he/him', {t:'sailor', th:'#fff', e:'plain', m:'smile', x:[['beard', '#EDEFF7']]}, 'Says “moin” and nothing else until the ticket is closed.'),
    ber:mk('Tek Nokrat', 'they/them', {t:'mohawk', th:'#2B2A3A', e:'shades', m:'flat', f:'rainbow', x:['ring', 'earring']}, 'Has been awake since Friday. Did not say which Friday.'),
  };
  /* one look per model for the crates in the gear list */
  const KIND = {purr:6, fluff:16, arr:12, ahoy:30, cloud:18, disco:9, hippie:4, tik:21, desk:27};
  const hash = s => { let h = 7; for (const k of String(s)) h = Math.imul(h ^ k.charCodeAt(0), 16777619); return (h ^ h >>> 13) >>> 0; };
  let order = null, forSeed = null;
  const of = id => { if (CORE[id]) return CORE[id]; const ids = Object.keys(D.SPOTS), sd = typeof S !== 'undefined' && S ? S.seed | 0 : 0; if (forSeed !== sd || !order) { forSeed = sd; order = P.map((_, i) => i).sort((a, b) => hash(sd + 'x' + a) - hash(sd + 'x' + b)); } return P[order[Math.max(0, ids.indexOf(id)) % P.length]]; };
  const BLOCK = 'M5 0H1.200L0 1.200V5.800L1.200 7H5V5H2V2H5zM5.700 0H7.700V2.200H8.700V0H10.700V3.200L9.200 4.700V7H7.200V4.700L5.700 3.200zM11.400 0H15.400L16.400 1V2.800L15.700 3.500 16.400 4.200V6L15.400 7H11.400zM13.300 1.600V2.700H14.500V1.600zM13.300 4.300V5.400H14.500V4.300zM17.100 0H22.100V1.800H19.100V2.600H21.500V4.300H19.100V5.200H22.100V7H17.100zM22.800 0H26.800L27.800 1V3L26.900 4 27.800 7H25.700L25 4.600H24.800V7H22.800zM24.800 1.600V2.800H25.900V1.600z';
  const cyber = (x, y, r = -8, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><rect x="-17" y="-6" width="34" height="12" fill="#FFE800" stroke="#000" stroke-width=".700"/><path transform="translate(-13.900 -3.500)" d="${BLOCK}" fill="#000" fill-rule="evenodd" stroke="none"/></g>`;
  const cyberPic = (px = 60, r = -6) => `<svg class="cy" viewBox="-19 -10 38 20" width="${px}" height="${Math.round(px * 20 / 38)}" aria-hidden="true" style="flex:none;overflow:visible">${cyber(0, 0, r)}</svg>`;
  /* mood: ok, nap, dead (= fainted) */
  function body(w, col, mood = 'ok', o = {}) {
    const top = TOP[w.t], scarf = w.t === 'scarf' || w.t === 'hood', x = (w.x || []).map(k => Array.isArray(k) ? k : [k, '#7B61FF']), over = x.filter(k => ['phones', 'headset', 'bow'].includes(k[0])), on = x.filter(k => !['phones', 'headset', 'bow'].includes(k[0]));
    const eyes = mood === 'dead' ? l('M-10-6l5 5M-5-6l-5 5M5-6l5 5M10-6L5-1') : mood === 'nap' ? EYE.sleepy() : (EYE[w.e] || EYE.plain)();
    const mth = w.e === 'mask' ? '' : mood === 'dead' ? l('M-3.500 4.400q3.500-3 7 0') : `<path d="${MOUTH[w.m] || MOUTH.smile}" fill="${w.m === 'grin' ? W : 'none'}" stroke="${O}" stroke-width="1.900" stroke-linejoin="round" stroke-linecap="round"/>`;
    return `<g fill="${col}">${w.k ? cape(w.k) : ''}${w.b ? BACK[w.b](w.bh || '#7B61FF') : ''}<rect x="-18" y="-11" width="42" height="29" rx="8" fill="${O}" stroke="none"/><rect x="-21" y="-14" width="42" height="29" rx="8" stroke="${O}" stroke-width="3"/>${w.f ? sash(w.f) : ''}<path d="M-13 ${w.f ? 14 : 10.5}H14" stroke="${O}" stroke-width="${w.f ? 1.2 : 4}" stroke-dasharray="3 2.400" fill="none"/>${top ? top(w.th || '#7B61FF').replace('fill="inherit"', '') : ''}${on.filter(k => k[0] === 'beard').map(k => EX.beard(k[1])).join('')}${on.filter(k => k[0] === 'snout' && mood !== 'dead').map(() => EX.snout()).join('')}${eyes}${on.some(k => k[0] === 'lips') && mood === 'ok' || on.some(k => k[0] === 'snout') ? '' : mth}${on.filter(k => !['beard', 'snout'].includes(k[0]) && !(k[0] === 'lips' && mood !== 'ok')).map(k => EX[k[0]](k[1])).join('')}${over.map(k => EX[k[0]](k[1])).join('')}${[[8, 12, -9], [-11, 11, 7], [2, -11, -4]].slice(0, o.cyber || 0).map(c => cyber(c[0], c[1], c[2], .66)).join('')}</g>`;
  }
  const COL = {junipurr:'#3CC9A7', arrrhipster:'#4C8DFF', disco:'#FF86BE', hippie:'#FFA24A', cumuloose:'#9BE2F2', mikrowtik:'#C6D0E4', netgrrr:'#B59BFF', core:'#FF4F9A'};
  const pic = (w, col, px = 64, mood, o) => `<svg class="cr" viewBox="-39 -42 78 64" width="${px}" height="${Math.round(px * 64 / 78)}" aria-hidden="true" style="flex:none;overflow:visible">${body(w, col, mood, o)}</svg>`;
  /* the Fritten!Box: a red home router that is also a portion of chips. Two of the chips are antennas. */
  const fries = (s = 1) => `<g transform="scale(${s})" stroke="${O}" stroke-linejoin="round" stroke-linecap="round"><g fill="#FFD23F" stroke-width="2.200"><path d="M-15-4l-3-15 5-1 3 15zM-9-4l-1-19h5l1 19zM-2-4v-14h5v14zM5-4l1-20h5l-1 20zM11-4l4-14 5 1.500-4 13z"/></g><g stroke-width="2.600"><path d="M-8-23v-7M8.500-24v-7"/><circle cx="-8" cy="-31.500" r="2" fill="#fff" stroke-width="2"/><circle cx="8.500" cy="-32.500" r="2" fill="#fff" stroke-width="2"/></g><path d="M-21-7q21 7 42 0l-4 25q-17 4-34 0z" fill="#E5342B" stroke-width="3"/><path d="M-8-3.600l1.500 22M8-3.600l-1.500 22" stroke="#fff" stroke-width="3.400" opacity=".9"/><circle cx="-6" cy="5" r="2.200" fill="${O}" stroke="none"/><circle cx="6" cy="5" r="2.200" fill="${O}" stroke="none"/><path d="M-4 9.500q4 3.600 8 0" fill="none" stroke-width="2"/><path d="M-12 14.800h.1M12 14.800h.1" stroke="#7CFF6B" stroke-width="3.400"/></g>`;
  const friesPic = (px = 64) => `<svg class="cr" viewBox="-28 -38 56 62" width="${px}" height="${Math.round(px * 62 / 56)}" aria-hidden="true" style="flex:none;overflow:visible">${fries()}</svg>`;
  return {BLOCK, fries, friesPic, of, body, pic, cyber, cyberPic, COL, P, CORE, kind:k => P[KIND[k] ?? 2], squirrel:(x = 0, y = 0, s = 1, nut) => `<g transform="translate(${x} ${y}) scale(${s})">${p('M9 12q17 2 16-14-1-15-13-13 7 4 3 11-5 6-8 8z', '#C8642B')}${p('M-9 13q-4-14 5-17Q9-3 11 13z', '#D9773A')}${p('M-3 13q-2-9 3-11 5 3 4 11z', '#FFE1BF', 1.4)}${p('M-15-7q-1-9 8-9 9 1 9 8 0 7-9 7-6 0-8-6z', '#D9773A')}${p('M-7-15l1-6 5 6zM-12-15l-1-5 5 4z', '#D9773A', 2)}${c(-8, -9, 2, O)}${c(-8.600, -9.700, .7, W)}${c(-15, -6.500, 1.4, O)}${p('M-14-3h3v3h-2.600z', W, 1)}${nut ? p('M-19 3q0-5 5-5t5 5q-1 6-5 7-4-1-5-7z', '#8A5A2B', 1.8) : l('M-26 3q8-6 14 0t10 2', 3.4, '#FFD23F') + l('M-26 3q8-6 14 0t10 2', .8)}</g>`};
})();
