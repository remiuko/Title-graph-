// Ordered IDs encode reading direction. Only Influence records assert influence.
const sources={
  miura:['Berserk · production references','https://en.wikipedia.org/wiki/Berserk_(manga)#Production'],
  isayama:['Comic Natalie · Isayama interview','https://natalie.mu/music/pp/cinemastaff04'],
  kato:['Comic Natalie · Kato interview','https://natalie.mu/comic/pp/berserk'],
  toriyama:['Dragon Ball · legacy and artbook references','https://en.wikipedia.org/wiki/Dragon_Ball_(manga)#Cultural_impact'],
  horikoshi:['Ki-oon · Horikoshi interview','https://ki-oon.com/actualites/interview-de-l-auteur-de-my-hero-academia'],
  akutami:['Jujutsu Kaisen · production references','https://en.wikipedia.org/wiki/Jujutsu_Kaisen#Production'],
  gotouge:['Gotouge · influences','https://en.wikipedia.org/wiki/Koyoharu_Gotouge'],
  solo:['Yen Press · Solo Leveling','https://yenpress.com/titles/9781975319434-solo-leveling-vol-1-comic'],
  gamer:['WEBTOON · The Gamer','https://www.webtoons.com/en/action/the-gamer/list?title_no=88'],
  hunters:['WEBTOON · My S-Class Hunters','https://www.webtoons.com/en/action/my-s-class-hunters/list?title_no=3963'],
  tower:['WEBTOON · Tower of God','https://www.webtoons.com/en/fantasy/tower-of-god/list?title_no=95'],
  reader:['WEBTOON · Omniscient Reader','https://www.webtoons.com/en/action/omniscient-reader/list?title_no=2154']
};
export const historyLinks=[
  [1149,2,'Influence','Miura cited Fist of the North Star as a major artistic influence. The connection is how he drew action and bodies, not a shared setting.','miura'],
  [2,23390,'Influence','Isayama named Berserk among his influences. This links the creators’ work without claiming that Titans came from Berserk.','isayama'],
  [2,13492,'Commentary','Kazue Kato discussed the balance between Guts, Griffith and Casca as a useful model for contrasting characters. She qualified the word “influence”.','kato'],
  [42,11,'Influence','Kishimoto identified Goku as a model for Naruto. The link concerns the lead character, not the ninja setting. See Uzumaki: The Art of Naruto, pp. 138–139.','toriyama'],
  [42,13,'Influence','Oda discussed Goku as a source for Luffy in Color Walk 1. The connection is protagonist design, not the pirate world.','toriyama'],
  ...[13,11,664].map(id=>[id,75989,'Influence','Horikoshi named One Piece, Naruto and Akira as three major influences on his career. He did not assign a specific plot element to each.','horikoshi']),
  [26,113138,'Influence','Akutami discussed Hunter × Hunter’s rule-based battles when explaining the design of Jujutsu Kaisen’s power system.','akutami'],
  ...[11,12].map(id=>[id,96792,'Influence','Gotouge identified Naruto and Bleach among the manga that informed their work. This does not imply a direct borrowing of a particular technique.','gotouge']),
  [146787,121496,'Earlier example','The Gamer began in 2013, before Solo Leveling’s 2016 novel and 2018 comic. Both turn everyday reality into RPG rules. That chronology does not establish influence.','gamer','solo'],
  [121496,147202,'Comparison','Both start with a low-ranked hunter. Jinwoo develops his own combat power, while Yoojin’s gift is helping other hunters reach their potential.','solo','hunters'],
  [121496,132214,'Comparison','Both use visible rules and tasks. Jinwoo levels up through combat, while Dokja’s advantage is knowing the story that dictates the scenarios.','solo','reader'],
  [122663,147324,'Comparison','Both build progression around ascending a tower. Bam follows Rachel, while Yeonwoo uses his brother’s records to investigate a betrayal.','tower'],
  [122663,146909,'Comparison','Both use tower floors as milestones. Revival Hunter makes death and skill copying central to solving each stage.','tower']
].map(([from,to,kind,note,...refs])=>({from,to,kind,note,refs:refs.map(k=>sources[k])}));
