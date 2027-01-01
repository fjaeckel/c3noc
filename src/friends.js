/* The teams that have been here for ages. Each has a home on the map; once that home is online they say hello, and from then on you may ask
   one of them for one favour a day. It costs two bottles of mate, because nobody visits a team with empty hands. */
D.FRIENDS = {
  loc:{n:'LOC', role:'Logistics', at:'fec', gives:'Everything that has to be carried goes 25 % faster, for 8 hours', hrs:8, skill:'carry',
    hi:'The LOC has network. Until now they tracked 900 pallets in one head, and the head wanted to go to lunch.',
    out:['A forklift arrives, sideways, with a bow on it. The LOC says you may point at things for eight hours.', '“You need something moved?” It has already been moved. The LOC only asks to be polite.', 'The LOC sends a pallet truck and a person who parks it in one go. People have stopped to watch.']},
  power:{n:'Power team', role:'Electricity', at:'a1s', gives:'You get their lift: ladder work goes 25 % faster, for 8 hours', hrs:8, skill:'ladder',
    hi:'The Power team is online. Their first message is a photo of six power strips plugged into each other, and no text at all.',
    out:['The Power team lends you the scissor lift. It goes up slowly, and it beeps like it is proud.', 'Ohm hands over the key to the lift. “It has one button for up,” they say. “Do not find the other one.”', 'You get the lift. In exchange, Ohm would like the name of the person with the waffle iron.']},
  lingo:{n:'c3lingo and c3subtitles', role:'Translation and subtitles', at:'a4m', gives:'They translate the vendor manuals: configuring goes 25 % faster, for 8 hours', hrs:8, skill:'config',
    hi:'c3lingo and c3subtitles are online. One team says what the speaker says, the other one writes it down, and the speaker is still at “hello”.',
    out:['c3lingo translates the switch manual from Vendor into English. It gets four times shorter.', 'c3subtitles puts subtitles under the config. “[ominous BGP noises]” is very helpful.', 'c3lingo reads you the error message in German, French and Swabian. In Swabian you understand it at once.']},
  sign:{n:'c3sign', role:'Signs', at:'axd', gives:'“Please step over me” on every cable: nobody pulls one out for 24 hours', hrs:24,
    hi:'c3sign is online and has printed a sign about it. It is a very good sign.',
    out:['c3sign has hung up 200 signs that say “I am a cable. I have feelings.” People step over them and say sorry.', 'Every cable now has a small arrow and the word “alive”. Nobody touches anything any more.', 'c3sign prints “If you can read this, you are standing on it”. It works within minutes.']},
  tube:{n:'Seidenstraße', role:'Pneumatic post', at:'b4w', gives:'A capsule with two 10G optics and a PoE injector', give:() => { S.adj.o10 = (S.adj.o10 || 0) + 2; S.adj.inj = (S.adj.inj || 0) + 1; },
    hi:'The Seidenstraße has a link light. It is made of drain pipe and vacuum cleaners, and its latency is better than you would like.',
    out:['Fump. Two optics and an injector land on your desk. The capsule is a bottle. It was mate, once.', 'Fump. The capsule went round the hall three times first, because the view is nice.', 'Fump. Two optics, one injector and a note: “Packet loss is when it gets stuck in the bend.”']},
  post:{n:'Chaospost', role:'Postcards', at:'b1h', gives:'A postcard for each angel on shift. They all get a bit better at their work', need:() => S.angels.length ? '' : 'There is no angel on shift to write to.', give:() => { for (const a of S.angels) keep(a.id).lvl++; mood(1); },
    hi:'The Chaospost is online. They print addresses now. The rest is still done by people, with stamps and dignity.',
    out:['Each angel gets a postcard that says “Thank you for your work”. Three of them read it twice, and then the cable tray is suddenly tidy.', 'The Chaospost delivers. Somebody got a card from themselves, written last year. It says “drink something”.', 'A postcard for every angel, stamped by hand. You get one as well. It says “ACK”.']},
  mentors:{n:'Chaospat:innen', role:'Mentors for first-timers', at:'b1a', gives:'They bring you a first-timer who wants to help, for one shift', give:() => addAngels(1),
    hi:'The Chaospat:innen are online. They show first-timers around, and every year some of the first-timers show them something back.',
    out:['“This is their first congress,” say the Chaospat:innen. The newcomer looks at your cable tray like other people look at the sea.', 'A first-timer comes along, very shy. Ten minutes later they are explaining something to Kaktus.', '“We were all new here once,” say the Chaospat:innen. Kaktus was too, but there are no pictures of it.']},
  auti:{n:'c3auti', role:'Quiet rooms', at:'b1a', gives:'An hour in the quiet room. You get 35 energy back', hrs:0, need:() => S.me.energy > 90 ? 'You are wide awake. Keep the chair free for somebody who needs it.' : '', give:() => { S.me.energy = clampN(S.me.energy + 35, 0, 100); },
    hi:'The quiet rooms are online. c3auti says thank you in writing. Everybody finds that very pleasant.',
    out:['Soft light, a blanket, nobody asks you anything. You had forgotten what your own head sounds like. It is nice in there.', 'You sit in the quiet room and look at a lamp. The lamp wants nothing from you. You would like to hire it.', 'Nobody says a word. When you leave, somebody nods. It was the best conversation of the day.']},
  aware:{n:'Awareness team', role:'Somebody who listens', at:'b1a', gives:'They take time for your crew. The mood goes up by 5', give:() => mood(5),
    hi:'The Awareness team can be reached now, day and night. It is good to know that they are there.',
    out:['They sit down with your crew and listen. Nobody has to explain why it was a long day.', 'They bring tea and time. Afterwards the crew talks to each other more, and more kindly.', 'Someone from the Awareness team asks how you are, and waits for the answer. That helps more than you had expected.']},
  cert:{n:'CERT', role:'First aid and fire safety', at:'feu', gives:'They look after your angels: whoever left in a bad state can come back. Mood +2', give:() => { for (const k in S.crew) S.crew[k].hurt = 0; mood(2); },
    hi:'The CERT is online. You both hope that they will have a very boring congress.',
    out:['The CERT visits your crew with plasters, water and the good kind of strict. Everybody sits down for ten minutes, also Kaktus.', 'The CERT looks at everybody once. Verdict: healthy, thirsty, and please close your shoes.', 'The CERT makes your angels drink water. Actual water. One of them asks what is in it.']},
};
Object.setPrototypeOf(D.FRIENDS, null);
C.CHAT.push(
 {ph:'build', t:'The LOC asks where the 40 pallets should go. All of them? Yes. Where? Yes.'},
 {ph:'build', t:'The Power team would like to know what “it is only a small heater” means in ampere.'},
 {ph:'event', t:'c3lingo has translated a pun live. The booth gets its own applause.'},
 {ph:'event', t:'The LOC has found a pallet that nobody ordered. By the evening three teams cannot live without it.'},
 {ph:'event', t:'The Seidenstraße reports a jam near D4. It is a real one. Strawberry.'},
 {ph:'event', t:'A first-timer asks a Chaospat:in when the congress really starts. It started when they asked.'},
 {ph:'tear', t:'The LOC has a plan for the teardown. It is one page long, and everybody is a little afraid of it.'});

const friendWhy = id => { const f = D.FRIENDS[id];   // why not, or '' when they can help right now
  return !f ? 'Nobody knows that team.' : S.phase === 'over' ? 'Everybody is on the way home.' : !Q.online(f.at) ? `${spotN(f.at)} is not online. They cannot hear you yet.` : S.fav.day === S.day ? 'One favour a day. The teams talk to each other.' : S.mate < 2 ? 'You have no mate to bring along.' : f.need ? f.need() : ''; };
Object.assign(Q, {
  favour:id => (S.fav.on[id] || 0) > S.t,
  friendWhy,
  friendsUp:() => Object.keys(D.FRIENDS).filter(id => Q.online(D.FRIENDS[id].at)),
  /* how much faster work with this skill goes, thanks to somebody nice */
  helped:skill => { for (const id in D.FRIENDS) if (D.FRIENDS[id].skill === skill && Q.favour(id)) return 1.25; return 1; },
});
ACT.favour = id => {
  const f = D.FRIENDS[id], why = friendWhy(id); if (why) return no(why);
  S.mate -= 2; S.fav.day = S.day; S.fav.met[id] = (S.fav.met[id] || 0) + 1; if (f.hrs) S.fav.on[id] = S.t + f.hrs; if (f.give) f.give();
  say(f.out[turn1('fav' + id, f.out.length)], 'good'); if (Object.values(S.fav.met).filter(n => n > 0).length >= 6) stick('neighbours'); return after();
};
/* the hello, one team at a time, so that a whole hall coming up is not a choir */
function friends() {
  if (S.t < S.fav.next || S.phase === 'over') return;
  const id = Object.keys(D.FRIENDS).find(id => S.fav.met[id] === undefined && Q.online(D.FRIENDS[id].at)); if (!id) return;
  S.fav.met[id] = 0; S.fav.next = S.t + 1.5; say(D.FRIENDS[id].hi, 'good');
}
