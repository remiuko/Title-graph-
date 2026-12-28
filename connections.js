// Relationship provenance is independent of the recommendation score.
import {credits,meta,relations} from './records.js?v=7';
const md=id=>'https://mangadex.org/title/'+meta[id].md;
const wiki=page=>'https://en.wikipedia.org/wiki/'+page;
const web=(path,id)=>'https://www.webtoons.com/en/'+path+'/list?title_no='+id;
const works=[
 [11,95210,'Assistant','Mikio Ikemoto assisted Kishimoto on Naruto before illustrating Boruto.',wiki('Mikio_Ikemoto')],
 [22,13,'Assistant','Eiichiro Oda assisted Nobuhiro Watsuki on Rurouni Kenshin before serialising One Piece.',wiki('Eiichiro_Oda')],
 [98270,112318,'Assistant','Yuji Kaku assisted on Fire Punch before creating Hell’s Paradise.',wiki('Yuji_Kaku')],
 ...[98270,116778,112318].map(id=>[id,135496,'Assistant','Yukinobu Tatsu worked as an assistant on the earlier series before creating Dandadan.',wiki('Yukinobu_Tatsu')]),
 [10685,147530,'Timeline','Gosu follows Yongbi in the same martial world with a new protagonist.',wiki('Gosu_(manhwa)')],
 [91037,908,'Timeline','Fire Force is a prequel to Soul Eater, despite being published later.',wiki('Fire_Force')],
 [8586,146867,'Timeline','New Waves connects the original Breaker to Eternal Force.',wiki('The_Breaker_(manhwa)')],
 [121496,172429,'Timeline','Ragnarok follows the next generation through Jinwoo’s son Suho.',wiki('Solo_Leveling')],
 [154318,164924,'Writer','Sangyeong (SK) wrote both original works. The two succession struggles are separate stories.',web('drama/reborn-rich',4956),'Official'],
 [183811,-2,'Adaptation','Kim Ggulbal adapted both stories for WEBTOON.',web('action/chronicles-of-the-lazy-sovereign',9265),'Official'],
 [172750,174691,'Writer','WEBTOON lists both under original author Y.H.JANG.',web('action/absolute-reign',7366),'Official'],
 [172750,168981,'Writer','WEBTOON lists both under original author Y.H.JANG.',web('action/absolute-reign',7366),'Official'],
 [168981,174691,'Writer','WEBTOON lists both under original author Y.H.JANG.',web('action/absolute-reign',7366),'Official'],
 [146878,183811,'Writer','Biga wrote both original works.',web('action/chronicles-of-the-lazy-sovereign',9265),'Official',web('action/return-of-the-blossoming-blade',2849)],
 [168980,147863,'Writer','Hanjung Wolya wrote both original works.',web('historical/myst-might-mayhem',6532),'Official'],
 [149880,147863,'Writer','Hanjung Wolya wrote both original works.',web('action/absolute-sword-sense',5100),'Official'],
 ...[149880,168980,147863].map(id=>[-5,id,'Writer','Munpia credits Hanjung Wolya on both source novels.','https://www.munpia.com/event/1162068/viewpage','Official','https://series.naver.com/comic/detail.series?productNo=15016847']),
 ...[149880,168980,147863].map(id=>[-5,id,'World','Readers place Mumu earlier in the same martial world. This ordering is community-reported.','https://invincible-mumu.fandom.com/wiki/Invincible_Mumu','Community','https://dsstree.com/invincible'])
];
const records=[];
function add(from,to,kind,note,url,tier='Catalogue',other){
  const refs=[url,other].filter(Boolean).map(href=>[new URL(href).hostname.replace(/^www\./,''),href]);
  records.push({from,to,kind,note,refs,tier});
}
for(const row of works)add(...row);
for(const [a,b,kind] of relations){
  const note=kind==='Related edition'?'Sources list related editions but disagree on the order.':
    kind==='Timeline'?'MangaDex lists these in series order. Sequels can change continuity or feature a different cast.':
    kind==='World'?'MangaDex lists a shared universe. No story order is assumed.':'MangaDex lists a side story or spin-off. This does not establish canon.';
  add(a,b,kind,note,md(a),'Catalogue',md(b));
}
for(const [name,key,roles] of credits){
  const url=key.startsWith('mal')?'https://myanimelist.net/people/'+key.slice(3):'https://mangadex.org/author/'+key;
  const ids=Object.keys(roles).map(Number);
  for(const [i,a] of ids.entries())for(const b of ids.slice(i+1)){
    const art=[a,b].every(k=>roles[k].includes('Art'));
    const story=[a,b].every(k=>roles[k].includes('Story'));
    const kind=/studio|redice|^lico$|^PARK Tae Jun$|storysoop/i.test(name)?'Studio':art?'Artist':story?'Writer':'Creator';
    const note=name+' · '+(roles[a]===roles[b]?roles[a]+' on both works':roles[a]+' / '+roles[b]+' respectively');
    add(a,b,kind,note,url);
    if(art&&story&&kind!=='Studio')records.at(-1).writer=true;
  }
}
const rank={Official:3,Catalogue:2,Community:1};
export function connect(nodes,links){
  const byId=new Map();
  for(const n of nodes)if(n.id){
    if(!byId.has(n.id))byId.set(n.id,[]);
    byId.get(n.id).push(n);
  }
  for(const r of records){
    if(!byId.has(r.from)||!byId.has(r.to))continue;
    for(const a of byId.get(r.from))for(const b of byId.get(r.to)){
      let edge=a.near.get(b);
      if(!edge){
        edge={source:a,target:b,score:1,why:[],evidence:[],width:.5};
        links.push(edge);a.near.set(b,edge);b.near.set(a,edge);
      }
      const facts=edge.facts??=[];
      const name=r.note.split(' · ')[0].toLowerCase().split(/[- ]/).sort().join('');
      if(facts.some(f=>f.kind===r.kind&&(f.note===r.note||
        f.note.split(' · ')[0].toLowerCase().split(/[- ]/).sort().join('')===name||
        (f.tier==='Official'&&r.kind==='Writer'&&name!=='jp'))))continue;
      if(r.note.startsWith('Kim Ggulbal ·')&&facts.some(f=>f.kind==='Adaptation'))continue;
      facts.push({...r,from:a.title,to:b.title});
      edge.why.push(r.kind+' · '+r.note);
      if(r.writer)edge.why.push('Writer · '+r.note);
      edge.priority=Math.max(edge.priority||0,rank[r.tier]);
      // A source-only edge has its own visual weight, never a fabricated similarity.
      if(!edge.evidence.length)edge.width=Math.max(edge.width,[0,.6,1.6,2.4][rank[r.tier]]);
    }
  }
  for(const l of links)l.facts?.sort((a,b)=>rank[b.tier]-rank[a.tier]);
}
export const orderLinks=(a,b)=>(b.priority||0)-(a.priority||0)||Number(!!b.history)-Number(!!a.history)||(b.strength||0)-(a.strength||0);
