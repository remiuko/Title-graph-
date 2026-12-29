// Filter after scoring so a hidden title never manufactures a new match.
import originals from './catalogue.js?v=3';
const rank=new Map(), counts=new Map();
for(const [id,,,type] of originals){
  const i=counts.get(type)||0;
  rank.set(id,i);
  counts.set(type,i+1);
}
const companion=/\b(anthology|gaiden|side stor(?:y|ies)|spin[- ]?off|omake|special|extra chapter|cross epoch|4[- ]?koma|chibi|one[- ]?shot|fanbook|official comic|resurrection f|episode of bardock|digital colored comics|the day naruto became hokage|strawberry flavor)\b/i;
// The discovery view favours combat, progression, survival and intrigue.
// Some titles lack action tags in the source catalogue.
const adjacent=new Set([
  'Reborn Rich','Get Schooled','The Breaker: Eternal Force','Reborn Rookie',
  'Hajime no Ippo','Ashita no Joe','Blue Lock','Delicious in Dungeon',
  'Witch Hat Atelier','Bastard','The Boxer','Wind Breaker','Lout of Count\'s Family',
  'The Greatest Estate Developer','The Ember Knight','The World Is Money and Power'
]);
const action=/^(Action|Martial Arts|Military|Survival|Organized Crime|Super Power|Wuxia)$/;
const related=/^(Adventure|Thriller|Suspense|Mystery|Isekai|Strategy Game|Horror|Reincarnation|Time Travel|Sci-Fi|Psychological)$/;
// Extra editions often inherit broad action tags from their parent franchise.
const extras=/\b(short stories|side-story|extra game|travel guide|vol\. rising|redial|reboot|shihen|oejeon|remake anime comic|catastrophe at sixteen|brain x brave|retry|short story|nabi: the prototype|4d science|takeover|c-kira arc|brand new day|a day in the life|the scarlet spring|howl from the jaws of hell|roxy gets serious|eris sharpens her fangs|rental kareshi|hellsing - the dawn$)/i;
const peripheral=new Set([
  'Doctor Slump','Jaco the Galactic Patrolman','3rd Base 4th','Codename: Sailor V',
  'California Story','Boarding School Juliet','Your Letter','At the End of the Road',
  'Angel Diary','Let Dai','The Friendly Winter','The Beloved Little Princess','Princess',
  'The Villainess Turns the Hourglass','Onanie Master Kurosawa','Yokohama Kaidashi Kikou',
  'Yankee-kun to Megane-chan','The Way of the Househusband',
  'Cardcaptor Sakura: Clear Card','Tomie: Control','Shaman King: The Super Star',
  'That Time I Got Reincarnated as a Slime: Trinity in Tempest',
  'Attack on Titan: Before the Fall','Attack on Titan: No Regrets',
  'Deku & Bakugou: Rising','Bungo Stray Dogs: Wan!','Rohan at the Louvre',
  'Shaman King: Red Crimson','Shaman King: Marcos','Gambling Maniac Midari',
  'Record of Ragnarok: The Legend of Lu Bu Fengxian','The Brief Return of Dr. Slump',
  'My Pancreas Broke, But My Life Got Better','My Alcoholic Escape from Reality',
  'My Wandering Warrior Existence','My Solo Exchange Diary','My Twisted Eating Disorder',
  'How Heavy Are The Dumbbells You Lift?','Trace 1.5: Communicator',
  'Masca - The Beginning','Love in the Mask','Idol Shopping','Red Lion','My Bad Boyfriend'
]);
function inScope(n){
  if(adjacent.has(n.title))return true;
  if(!rank.has(n.id)&&/\b(magica|madoka)\b/i.test(n.title))return false;
  if(companion.test(n.title)||extras.test(n.title)||peripheral.has(n.title))return false;
  const tags=[...n.genres,...n.themes];
  if(tags.some(tag=>action.test(tag)))return true;
  return !n.genres.includes('Romance')&&tags.some(tag=>related.test(tag));
}
export function curate({nodes,links},{personalIds=new Set(),linked=false}={}){
  const personal=n=>n.local||personalIds.has(n.id);
  const keep=new Set(),families=new Map(),authors=new Map();
  for(const n of nodes){
    if(personal(n)||!['Manga','Manhwa'].includes(n.type)){keep.add(n);continue}

    // A personal view only contains direct neighbours, so catalogue-wide
    // degree thresholds would incorrectly discard most of its connections.
    if(linked){keep.add(n);continue}
    const edges=[...n.near.values()];
    const significant=edges.some(l=>l.history||l.match||l.why.some(w=>/^(Story|Characters|Power rules|Art|Assistant) ·/.test(w)));
    if(significant){keep.add(n);continue}
    if(!edges.length)continue;
    const facts=edges.flatMap(l=>l.facts||[]);
    const continuity=facts.some(f=>['World','Timeline'].includes(f.kind));
    const base=rank.has(n.id);
    const distinct=edges.filter(l=>l.evidence.some(e=>/^(Theme|Synopsis) ·/.test(e.label)));
    if(!base&&!continuity&&(!distinct.length||edges.length<3))continue;
    if(!base&&n.type==='Manga'&&facts.some(f=>f.kind==='Side story'&&f.to===n.title)&&
       !facts.some(f=>f.kind==='Timeline')&&distinct.length<2)continue;
    if(n.type==='Manhwa'&&n.genres.includes('Romance')&&!continuity&&rank.get(n.id)>=55&&distinct.length<3)continue;
    if(!continuity&&edges.length<2&&(rank.get(n.id)??Infinity)>=100)continue;
    // Group derivative editions by the original work, even if titles differ.
    const parent=facts.find(f=>['Side story','Related edition','Timeline'].includes(f.kind)&&f.to===n.title);
    if(parent&&parent.kind!=='Timeline'&&!base&&!distinct.length&&!facts.some(f=>f.kind==='World'))continue;
    // Several near-complete same-author cliques crowd out independent series.
    if(!continuity&&n.type==='Manhwa'&&n.authors.length===1){
      const author=n.authors[0],used=authors.get(author)||0;
      const peers=[...n.near.keys()].filter(b=>b.authors?.includes(author)).length;
      if(used>=3&&peers>=5&&peers>=edges.length*.6)continue;
      authors.set(author,used+1);
    }
    const world=[...n.near].filter(([,l])=>l.facts?.some(f=>f.kind==='World'));
    if(!base&&world.length>=10&&world.filter(([b])=>keep.has(b)).length>=6&&
       !facts.some(f=>f.kind==='Timeline'||f.tier==='Official')&&distinct.length<2)continue;
    const family=/jojo.*part [0-9]/i.test(n.title)?'jojo':parent?.from||n.title.split(/: | - | Part \d/i)[0].toLowerCase();
    if((families.get(family)||0)>=2&&!base)continue;
    families.set(family,(families.get(family)||0)+1);
    keep.add(n);
  }
  // Apply the focus last so removing a work cannot backfill a franchise quota.
  for(const n of keep)if(!personal(n)&&['Manga','Manhwa'].includes(n.type)&&!inScope(n))keep.delete(n);
  const retained=nodes.filter(n=>{
    if(!keep.has(n))return false;
    for(const b of n.near.keys())if(!keep.has(b))n.near.delete(b);
    return personal(n)||n.near.size||rank.get(n.id)<25;
  });
  retained.forEach((n,i)=>n.index=i);
  return {nodes:retained,links:links.filter(l=>keep.has(l.source)&&keep.has(l.target))};
}
