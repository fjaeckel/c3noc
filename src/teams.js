/* The other two operation centers. The C3VOC films the stages, the C3POC runs the phones. Both live on our network, and both give something
   back: cameras see who pulled a cable, phones reach the angels. And people pull cables: nobody means to. */
D.STAGES = {a4s:'access', b7d:'distribute', b7f:'fork', b4i:'inspect', a4m:'modify'};
D.DECT = ['axd', 'a1s', 'b2c', 'b7g', 'b4w', 'a4f'];      // where the phone antennas hang
Object.setPrototypeOf(D.STAGES, null);

/* n = the angel who did it, or the visitor; what = the thing that is unplugged now; at = where */
C.PULL = {
angel:[
 ['An angel tidied up', x => `${x.n} saw a cable on the floor at ${x.at}, rolled it up very neatly and put it on the shelf. It was ${x.what}. It is a beautiful roll.`],
 ['Wrong cable, right angel', x => `“Pull the grey one,” somebody told ${x.n}. At ${x.at} there are forty grey ones. ${x.n} chose with confidence. It was ${x.what}.`],
 ['The ladder has moved', x => `${x.n} moved a ladder at ${x.at}. ${x.What} was leaning on the ladder, in a way. ${x.n} is holding the plug and has gone very quiet.`],
 ['The label said “spare”', x => `${x.n} needed a cable, and one at ${x.at} was labelled “spare”. The label was from 2019. It was ${x.what}.`],
 ['Somebody was testing', x => `${x.n} wanted to know what happens if you unplug ${x.what}. Now ${x.n} knows. So do the people at ${x.at}.`],
 ['Caught by a backpack', x => `${x.n} squeezed past the rack at ${x.at} with a backpack, a crate and a pizza. The pizza is fine. ${x.What} is not.`],
 ['It clicked', x => `“I only leaned on it,” says ${x.n}. ${x.What} at ${x.at} had a plug without a clip. It has been held by hope since last year.`],
 ['A question of colour', x => `${x.n} pulled the yellow cable at ${x.at}, because yellow is always the test cable. Except here, where it is ${x.what}. Nobody can say who decided that. Kaktus looks at the ceiling.`],
],
visitor:[
 ['Somebody needed the socket', x => `Near ${x.at}, a visitor with 2 % battery saw a plug that “did not look busy”. It was ${x.what}. The phone is at 9 % now.`],
 ['A foot met a cable', x => `Somebody at ${x.at} got up to get a drink and took ${x.what} along, for about four metres.`],
 ['The table has been moved', x => `Six people at ${x.at} moved their table one metre to the left, for better feng shui. ${x.What} was not asked.`],
 ['A very small visitor', x => `A visitor of about three years found ${x.what} at ${x.at} and pulled. It came out! It was the best moment of the whole congress. The parents are mortified.`],
 ['A robot with a mission', x => `A home-made robot vacuum has eaten ${x.what} at ${x.at}. Its owner says that it has never done that before, and writes something down.`],
 ['Borrowed, back in five minutes', x => `At ${x.at} there is a note where ${x.what} used to be: “Borrowed your cable, back in 5 min.” The note is an hour old.`],
 ['Art', x => `An installation at ${x.at} needed “something black that hangs”. It is now part of a very moving piece about connection. It used to be ${x.what}.`],
 ['Somebody turned it off and on', x => `The wifi was slow, so somebody at ${x.at} unplugged ${x.what}, to restart the internet. They are still counting to ten.`],
 ['The costume', x => `A person dressed as a satellite went through ${x.at}. The left solar panel has caught ${x.what}. They have apologised in Morse.`],
 ['A lockpicker was bored', x => `Somebody at ${x.at} wanted to see if the locked patch box opens. It does, in eleven seconds. ${x.What} fell out. They have left a note about the lock.`],
 ['A sofa on wheels', x => `The motorised sofa came through ${x.at} with four people, a lamp and good music. ${x.What} is now travelling with it.`],
 ['Dance floor', x => `At ${x.at} somebody danced with their whole heart, and with ${x.what} around one ankle.`],
 ['“Is this yours?”', x => `A friendly visitor puts a plug on the NOC desk. “I found this at ${x.at}. It was stuck in a box, but I got it out.” It is ${x.what}.`],
 ['Trolley against copper', x => `A trolley with nine crates of mate rolled over ${x.what} at ${x.at}. Nobody is angry. It was mate.`],
]};
C.INC.pulled = {title:'Somebody pulled a cable', text:x => x.tell || 'A cable is in a hand, and not in a socket.', fixed:'It is plugged in again.', late:'Somebody has plugged the cable back in, without a word. It works. We will never know who.'};
C.AGAIN.f_pulled = ['The cable is back where it belongs. Click.', 'Plugged in again. Everybody promises to look at their feet.', 'It clicks, it blinks, it works. The culprit gets a hug.', 'Back in its port. There is a small sign now: “I am load-bearing.”', 'The plug is home. Somebody has drawn a face on it, so that people think twice.'];
C.CHAT.push(
 {ph:'build', t:'The C3VOC needs a cable to every stage. The C3POC needs a cable to every corner. We need a cable with more ends.'},
 {ph:'build', t:'Phone 1212 rings. It is the C3POC. They wanted to know if 1212 rings.'},
 {ph:'build', t:'The C3VOC tests a stream. 4 000 people watch an empty stage for an hour. The comments are good.'},
 {ph:'event', t:'Somebody pulled out a cable, got a fright and plugged it back in. It took four seconds. We have all aged.'},
 {ph:'event', t:'The C3POC puts a caller through who only wants to hear the hold music again.'},
 {ph:'event', t:'The talk ended four minutes ago. The recording is already online. The C3VOC sleeps in a different time zone from everybody else, namely never.'},
 {ph:'event', t:'All five stages are on air. The top five in the traffic list are the C3VOC, the C3VOC, the C3VOC, the C3VOC and a fridge.'},
 {ph:'event', t:'Zoom touches an optic, pulls the finger back and says “2160”. It sounds like “ouch”.'},
 {ph:'event', t:'A phone rings in the queue for the toilets. It has been a real desk phone all along, with a cable. The cable is four metres long.'},
 {ph:'event', t:'The camera of the C3VOC has filmed a person who carefully steps over a cable. The clip is shown at the morning meeting. There is applause.'});

function inTalks() { const h = S.t % 24; return S.phase === 'event' && S.t >= D.OPEN + 1 && S.t < D.CLOSE && (h >= 11 || h < 1); }
/* nobody on site moves more traffic: every stage sends its talk out in all resolutions at once */
D.VIDEO = 5;
function video(id) { return S.voc && S.voc.st[id] && inTalks() ? D.VIDEO : 0; }
const pulledAt = (k, id) => S.inc.some(i => i.state === 'open' && i.type === 'pulled' && i[k] === id);
Object.assign(Q, {
  /* what the stream of a stage looks like, in Zoom's own words: 0, 480, 1080 or 2160; null while there is no rack */
  stream(id) { if (!S.voc.st[id]) return null; if (!Q.online(id) || pulledAt('cam', id) || !R.out && !R.fb) return 0; const v = R.q[id] || 0; return v >= .85 ? 2160 : v >= .6 ? 1080 : v >= .25 ? 480 : 0; },
  /* Gbit/s that the video team wants right now */
  video() { return Object.keys(D.STAGES).reduce((a, id) => a + (Q.online(id) ? video(id) : 0), 0); },
  streams() { return Object.keys(D.STAGES).filter(id => Q.stream(id) >= 1080).length; },
  dect(id) { return !!S.poc.at[id] && Q.online(id) && !pulledAt('ant', id); },
  phones() { return D.DECT.filter(id => Q.dect(id)).length / D.DECT.length; },
  dectNext() { return D.DECT.filter(id => !S.poc.at[id] && Q.online(id)).slice(0, 2); },
  cams() { return Q.streams() >= 2; },
  talks:() => inTalks(),
});
Object.assign(SKILLOF, {rack:'carry', dect:'ladder'}); Object.assign(KINDMINI, {rack:['rack', 'stack'], dect:['channels', 'hotline']});
Object.assign(INCMINI, {plug:'tangle', tape:'wind', teach:'crimp', badge:'memo'}); Object.assign(INCSKILL, {plug:'cable', tape:'cable', teach:'cable', badge:'carry'});
TODAY.racks = [() => Object.keys(S.voc.st).length, n => `Bring the C3VOC’s video racks to ${n} stages`];
TODAY.ant = [() => Object.keys(S.poc.at).length, n => `Hang up ${n} phone antennas for the C3POC`];
TODAY.rec = ['rec', n => `Get ${n} hours of talks on air today`];
FIN.rack = j => { if (!D.STAGES[j.arg]) return; S.voc.st[j.arg] = 1; const n = Object.keys(S.voc.st).length; say(n === 5 ? 'Zoom has racks at all five stages and tears in both eyes. “2160,” they whisper. “2160. 2160. 2160. 2160.”' : `The video rack stands at stage “${D.STAGES[j.arg]}”. Zoom looks through the camera and says “1080”. That is a good thing.`, 'good'); };
FIN.dect = j => { const l = (j.sites || []).filter(id => D.DECT.includes(id)); for (const id of l) S.poc.at[id] = 1; const n = Object.keys(S.poc.at).length; if (n >= 6) stick('ringring'); say(n >= 6 ? '“All six antennas are up,” says Ring-Ring. “If you would like to be happy about it, press one.”' : `The phone antennas hang at ${l.map(spotN).join(' and ')}. Ring-Ring calls you from two metres away, to be sure.`, 'good'); };
Object.assign(ACT, {
  rack(id) { const e = live() || need1(D.STAGES[id], 'There is no stage there.') || need1(!S.voc.st[id] && !countJobs('rack', j => j.arg === id), 'The rack is there, or on its way.') || need1(S.phase !== 'tear', 'Too late to build.') || need1(Q.online(id), `${D.SPOTS[id] ? spotN(id) : 'It'} has to be online first. A camera without a network is a mirror.`); if (e) return e;
    job('rack', `Video rack to stage “${D.STAGES[id]}”`, 1, {arg:id, spot:id}); return after(); },
  dect() { const l = Q.dectNext(), e = live() || need1(Object.keys(S.poc.at).length < D.DECT.length, 'They all hang already.') || need1(!countJobs('dect'), 'Somebody is on the ladder already.') || need1(S.phase !== 'tear', 'Too late to build.') || need1(l.length, 'The next places are not online yet: ' + D.DECT.filter(id => !S.poc.at[id]).slice(0, 2).map(spotN).join(', ') + '.'); if (e) return e;
    job('dect', `Phone antennas at ${l.map(spotN).join(' and ')}`, 1.2, {sites:l}); return after(); },
});

/* a cable is in somebody's hand: an uplink, a camera or a phone antenna */
function openPull() {
  if (Q.favour('sign')) return;   // every cable has a sign today
  const cams = Object.keys(D.STAGES).filter(id => Q.stream(id) && !S.voc.tape[id]), ants = D.DECT.filter(id => Q.dect(id) && !S.poc.tape[id]), ls = S.links.filter(l => !l.down && !l.tape && S.sw[l.a] && Q.online(l.a)), r = rnd();
  const i = {id:nid('i'), type:'pulled', start:S.t, state:'open', known:false, acts:[], aff:[], hrs:{}}, x = {}; let kind = cams.length && r < .22 ? 'cam' : ants.length && r < .4 ? 'ant' : ls.length ? 'link' : null; if (!kind) return;
  const seen = Q.cams();
  if (kind === 'link') { const l = pick1(ls); l.down = true; i.link = l.id; i.spot = l.a; x.what = 'the uplink cable'; } else { i.spot = i[kind] = pick1(kind === 'cam' ? cams : ants); x.what = kind === 'cam' ? 'the camera cable' : 'the phone antenna’s cable'; }
  i.hall = D.SPOTS[i.spot].hall; x.at = spotN(i.spot).replace(/^Stage/, 'stage'); x.What = x.what[0].toUpperCase() + x.what.slice(1);
  const crew = S.angels.filter(a => who(a.id)), by = crew.length && rnd() < .45 ? pick1(crew).id : null, pool = C.PULL[by ? 'angel' : 'visitor'], [title, tell] = pool[turn1('pull' + (by ? 'a' : 'v'), pool.length)];
  if (by) { x.n = who(by).n; i.by = by; } const t = tell(x); i.title = title; i.text = t[0].toUpperCase() + t.slice(1);
  if (seen) i.text += ' The C3VOC has it on camera, from two angles, one of them in slow motion.'; else if (kind === 'ant') i.text += ' Nobody could call us about it, for reasons.';
  const base = seen ? .3 : .9, act = (k, label, sub, h) => { i.acts.push({k, label, sub}); i.hrs[k] = h; };
  act('plug', 'Plug it back in', seen ? '20 minutes, the camera shows which one' : 'An hour, most of it under tables', base);
  act('tape', 'Plug it in and tape it down', `${seen ? 'An hour' : '1.5 hours'}. Nobody pulls that one again`, base + .6);
  if (by) act('teach', `Show ${x.n} how it is done`, '1 hour. People who broke something once make the best angels', 1); else if ((S.flags.recruits || 0) < 2 && title !== 'A very small visitor') act('badge', 'Make the culprit an angel', '1 hour and a voucher. They know the port already', 1);
  i.until = S.t + 9; S.stats.pulled++; S.inc.push(i); calc(); if (S.svc.mon || seen || kind !== 'link') announce(i);
}
function pullDone(i, k) {
  const l = linkById(i.link); if (l) l.down = false; if (k === 'late' || k === 'end') return;
  if (k === 'tape') { if (l) l.tape = 1; else S[i.cam ? 'voc' : 'poc'].tape[i.spot] = 1; }
  if (k === 'teach' && i.by) { mood(1.5); if (S.crew[i.by]) S.crew[i.by].lvl++; stick('teach'); }
  if (k === 'badge') { S.flags.recruits = (S.flags.recruits || 0) + 1; addAngels(1); say('The culprit wears a badge now and is telling other people to watch their feet.', 'good'); }
  if (S.stats.pulled >= 5) stick('pulled');
}
/* every step: who is on air, who can be called */
function teams(dt) {
  const on = Q.phones(), n = Object.keys(S.poc.at).length; if (S.phase === 'event') S.stats.calls += on * 55 * dt;
  if (n > 2 && S.phase !== 'tear') { if (on < n / 12) { mood(-.08 * dt); if (!S.poc.quiet) { S.poc.quiet = 1; say('No phone rings anywhere. Ring-Ring has come over on foot. “All our lines are currently dead. Please hold.”', 'bad'); } } else S.poc.quiet = 0; }
  if (!inTalks()) return;
  for (const id in D.STAGES) { const v = Q.stream(id), dark = !v;
    const hot = video(id) && Q.path(id).map(linkById).find(l => l && l.speed > 1 && Q.load(l.id).pct > .9); if (hot && !S.flags['hot_' + id]) { S.flags['hot_' + id] = 1; say(`The ${hot.speed}G uplink of ${spotN(hot.a)} runs hot: the C3VOC streams “${D.STAGES[id]}” through it, in all resolutions at once. You could fry an egg on the optic. Somebody has.`, 'bad'); }
    if (v >= 1080) { S.stats.rec += dt; mood(.015 * dt); } else { S.stats.black += dt; mood((v == null ? -.05 : dark ? -.2 : -.08) * dt); }
    if (v === 0 && !S.voc.dark[id]) { S.voc.dark[id] = 1; if (!pulledAt('cam', id)) say(`“0,” says Zoom. Stage “${D.STAGES[id]}” is off air, and the whole internet has noticed.`, 'bad'); } else if (v) delete S.voc.dark[id]; }
  if (S.stats.rec >= 150) stick('onair');
}
/* the morning after a good day they say thank you, each in their own way */
function thanks() {
  if (S.phase !== 'event') return; const b = S.goals.base, rec = S.stats.rec - (b.rec || 0), black = S.stats.black - (b.black || 0), calls = S.stats.calls - (b.calls || 0);
  if (rec > 25 && black < rec * .08) { S.mate += 8; say(`The C3VOC had ${Math.round(rec)} hours of talks on air yesterday. Zoom puts eight bottles of mate on your desk and says, very warmly, “2160”.`, 'good'); }
  if (calls > 700) { S.beer += 6; say(`${Math.round(calls)} phone calls yesterday. Ring-Ring brings six beers. “Your call was important to us.”`, 'good'); }
}
