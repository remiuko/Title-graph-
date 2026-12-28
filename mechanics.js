// Editorial annotations of premise-level mechanics, not publication history.
// Omission means untagged. Aliases provide matches for common shelf spellings.
export const anchors={
  121496:['SGRDL','A low-ranked hunter gains a private levelling system.','Solo Levelling','I Alone Level Up'],
  147995:['SGRD','An inability to level up pushes the hero towards bonds with powerful beings.','The Player That Can’t Level Up'],
  146979:['SGDL','A betrayed player returns to hunt the hero who betrayed him.'],
  147202:['GRD','The focus shifts from personal power to nurturing other hunters.','The S-Classes That I Raised','The S Classes I Raised'],
  146909:['SR','Copying skills and repeating lives drive the climb through a tower.','SSS-Class Suicide Hunter'],
  147392:['SL','A streamer uses prior knowledge to clear a tower.','Solo Max-Level Newbie','Solo Max Level Newbie'],
  147324:['SL','A brother’s diary guides a climb through a competitive tower.','Ranker Who Lives a Second Time'],
  147438:['SD','Crafting and exploiting dungeon resets replace the usual combat route.'],
  146787:['SL','A student experiences everyday life through RPG rules.'],
  132214:['S','A reader uses knowledge of a novel to survive its scenarios.','Omniscient Reader’s Viewpoint'],
  148009:['SL','A second chance changes the route through a tower of gods.','Leveling Up with the Gods'],
  147538:['SL','A survivor replays an apocalyptic game with advance knowledge.'],
  147727:['SL','A blacksmith class drives progression inside a virtual game.'],
  146944:['SL','A former top player rebuilds his status inside a game.'],
  146761:['SL','Repeated deaths let a skeleton pursue different outcomes.'],
  146742:['RD','A veteran emerges from prolonged training in a tower.']
};
export const axes={S:'Game-like system',G:'Gates on Earth',R:'Ranked hunters',D:'Dungeon runs',L:'Level-based growth'};
export function comparison(a,b){
  if(a.id!==121496&&b.id!==121496)return null;
  const other=a.id===121496?b:a;
  if(other.id===121496||!anchors[other.id])return null;
  const [codes,contrast]=anchors[other.id];
  return {shared:[...codes].map(c=>axes[c]),contrast,title:other.title};
}

// Two independent cues must co-occur in each synopsis. Labels describe
// shared vocabulary in context rather than asserting a plot outcome.
const patterns=[
 ['Dungeon hunting','dungeon dungeons gates','hunter hunters monsters'],
 ['RPG progression','levels player players','skills system game games'],
 ['Competitive sport','basketball football baseball volleyball tennis','team tournament competition training'],
 ['Time travel','travel','past future'],
 ['Reincarnation','reincarnated reborn reincarnation','death memories life'],
 ['Royal court','kingdom royal palace throne','princess prince emperor king queen'],
 ['Court intrigue','noble aristocrat villainess','marriage engaged prince princess'],
 ['School romance','school academy classmates','romance boyfriend girlfriend crush dating'],
 ['Crime investigation','crime murder killer','detective investigation police'],
 ['Martial training','warrior martial sword','training master sect clan'],
 ['Supernatural threats','demons monsters demon ghosts','magic spirits curse cursed powers'],
 ['Survival under threat','apocalypse survival humanity','monsters zombies invasion alien aliens'],
 ['Betrayal and revenge','betrayal betrayed','revenge vengeance'],
 ['Military conflict','army military soldiers','battle enemy invasion empire']
].map(([name,...cues])=>[name,...cues.map(c=>c.split(' '))]);
export function motifs(terms=[]){
  return patterns.filter(([,a,b])=>a.some(w=>terms.includes(w))&&b.some(w=>terms.includes(w))).map(([name])=>name);
}
