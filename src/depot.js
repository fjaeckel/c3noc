/* The very end: the storage hall, where everything is counted, sorted and strapped to pallets, and the afterparty in the c3lounge, which does not end. */
Object.assign(FIN, {
  sort(j) { const d = S.dep; d.wait = Math.max(0, d.wait - j.n); d.ok += j.n; S.stats.counted += j.n; say(vary('sorted', j.from), 'good'); },
  strap() { S.dep.strap = 1; say('Everything is on pallets, and the straps make that sound. Somebody slaps one and says it: “That is not going anywhere.”', 'good'); }
});
Object.assign(KINDMINI, {sort:['sort'], strap:['stack']}); COST.sort = 6; Object.assign(SKILLOF, {sort:'config', strap:'carry'});
TODAY.counted = ['counted', n => `Count and sort ${n} pieces in the storage hall`];

/* everything that was packed and is in no pile yet, wherever it came from */
const uncounted = () => Math.max(0, S.stats.packed - S.dep.ok - S.dep.wait);
function pile(from) { const n = uncounted(); if (!n) return false; S.dep.wait += n; job('sort', `Count and sort: ${from}`, .2 + n * .012, {n, from}); return true; }
{ const strip = FIN.strip; FIN.strip = j => { strip(j); pile(hallN(j.arg)); }; }
/* true once the truck can go */
function depot() {
  if (S.dep.strap) return true; if (Q.gear().out || countJobs('sort') || countJobs('strip') || countJobs('strap')) return false;
  if (!pile('the last bits')) job('strap', 'Strap it all to the pallets', .6); return false;
}

/* t is absolute, like S.t, but the party has its own clock: the game is over and nothing in it moves any more */
const PARTY = [
  {t:11 * 24 + 8.2, who:'zwerg', h:'The truck has left', p:'Netzwerg waves after it until it is around the corner. Then for a while longer.\nYou should go home now. You have a train. From hall C2 comes a bass line, and everybody in the NOC looks at their shoes, which are already moving.', go:'Just one song'},
  {t:11 * 24 + 10.5, who:'flausch', h:'Just one song', p:'It was a long one. It is still the same one.\nThe c3lounge is the only place in the whole building that nobody has dared to take down. Flausch, who likes it quiet, stands directly in front of the speaker. “It is so loud that it is quiet again,” they shout.', go:'One more'},
  {t:11 * 24 + 13.6, who:'kaktus', h:'The wifi is back', p:'Two hundred people, no network. That worked for eleven minutes.\nThen Kaktus came in with something small and red under one arm. The Fritten!Box is standing on the bar now. It started all of this, and it is not going to miss the end.', go:'To the Fritten!Box'},
  {t:11 * 24 + 17, who:'petra', h:'Petra dances', p:'Petra dances exactly like Petra files. On the beat, in triplicate.\n“This is not a shift,” they say. “There are no hours for this.” They write it down anyway. Old habits.', go:'Dance in triplicate'},
  {t:11 * 24 + 20.5, who:'kassi', h:'99 optics', p:'Kassiopeia has arrived from the storage hall. They set off this morning. In their hand is one single optic.\n“It was in my shell,” they say. The whole NOC cheers. The DJ thinks it was the drop.', go:'Dance with the optic'},
  {t:12 * 24, who:'kaefer', h:'Happy new year', p:'Outside, all of Hamburg explodes. In here nobody notices, because the lights have been doing that since yesterday.\nSternkäfer has limes left. “It is day 5,” they say. There is no day 5. There is now.', go:'It is day 5'},
  {t:12 * 24 + 4, who:'gaffa', h:'Load test', p:'Gaffa has taped somebody to the ceiling. It was a request. It holds.\nThe floor is sticky with mate, and for the first time this week that is somebody else’s ticket.', go:'One more, then really'},
  {t:12 * 24 + 9, who:'printer', h:'Ticket #4097: Bass', p:'The Printer should be in a crate. It is standing next to the DJ and printing the beat.\n“TICKET 4097. Subject: untz. Priority: untz. Description: untz untz untz.” You accept the ticket.', go:'Work on the ticket'},
  {t:12 * 24 + 15, who:'kitchen', h:'Breakfast, or something', p:'Suppenkelle was going to throw nothing away and has now cooked it. It is called “Everything”, and it is good.\nSomebody asks what day it is. Four people answer. There are five answers.', go:'Seconds, then dancing'},
  {t:12 * 24 + 22, who:'bot', h:'Is this the last song?', p:'“Certainly!” says NOCturne.\nThat was nine songs ago.', go:'Is this the last one?'},
  {t:13 * 24 + 6, who:'sauna', h:'Residual heat', p:'“Thirty-eight degrees on the dance floor,” says Sascha, close to tears. “And I did nothing. You did this yourselves.”\nTwo people are asleep on a subwoofer. They say it is the best massage of the year.', go:'Wave at the subwoofer'},
  {t:13 * 24 + 11, who:'hat', h:'The next event', p:'The Person in the Hat holds the door open for somebody in a suit. The suit has booked this hall for a trade fair about garden furniture.\nThe suit looks at the lasers. Then at you. Then it puts down its briefcase and asks if there is somewhere to leave it.', go:'Take the briefcase'},
  {t:13 * 24 + 19, who:'kaktus', h:'The lights go on', p:'So this is what the hall looks like. Nobody wanted to know.\nThe music stops. You can hear thirty people blink. Kaktus pulls the plug of the Fritten!Box, blows off the glitter, and puts it under your arm.\n“Same time next year,” they say. It is not a question.', go:'Same time next year'}
];
const FAREWELL = ['You say goodbye. That is a round of hugs, and at the end of the round you are back at the beginning, with a drink in your hand.', 'You made it to the door. Somebody was standing there who also only wanted to leave. You talked for two hours.', 'You have your jacket on. You are dancing in your jacket.'];
/* leaving takes two tries, as it does every year */
ACT.party = how => {
  const p = S.party; if (S.phase !== 'over' || p.done) return no('The party is over. Really.');
  if (how === 'home' && !p.bye) { p.bye = 1; p.n = Math.min(p.n + 1, PARTY.length - 1); p.say = Math.floor(rnd() * FAREWELL.length); }
  else if (how === 'home' || p.n >= PARTY.length - 1) { p.done = 1; if (p.n >= PARTY.length - 1) stick('lastsong'); }
  else { p.n++; p.say = -1; }
  save(); emit('change'); return ok({done:p.done});
};
Q.party = () => { const p = S.party; return S.phase === 'over' && !p.done ? {...PARTY[p.n], i:p.n, last:p.n === PARTY.length - 1, bye:p.bye, line:FAREWELL[p.say] || ''} : null; };
