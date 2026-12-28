"""Run with the Data/manga.csv snapshot linked in README."""
import ast,csv,json,sys,re
from collections import Counter
rows=sorted(csv.DictReader(open(sys.argv[1],encoding='utf8')),key=lambda r:-int(r['members'] or 0))
limits={'manhwa':420,'manga':330,'light_novel':70,'manhua':40}
data=[]
seen=set()
for r in rows:
    kind=r['type']
    if r['sfw']!='True' or not limits.get(kind):continue
    title=r['title_english'] or r['title']
    if title.casefold() in seen:continue
    genres=ast.literal_eval(r['genres'] or '[]')
    if 'Ecchi' in genres or not genres: continue
    authors=[' '.join(filter(None,[a['first_name'],a['last_name']])) for a in ast.literal_eval(r['authors'] or '[]') if a['role']!='Original Character Design']
    themes=ast.literal_eval(r['themes'] or '[]')
    data.append([int(r['manga_id']),title,r['title'] if title!=r['title'] else '',kind.replace('_',' ').title(),genres,themes,authors,r['synopsis']])
    seen.add(title.casefold())
    limits[kind]-=1
# Store distinctive shared vocabulary only, never descriptions or artwork.
ignore=set('the one day after life story time young world years finds school high people manga however himself must their about first will they only them other with from into have when what more than there this that even been before since being some while many becomes things every written rewrite source adapted volume through found friends family makes until which without always decides still like seems most just start well know take lives together wants upon soon begins each having both everything herself those girl students chapter novel another become names known does where order goes back come starts find very whose also then much could despite called same nothing never under between ever starts made around goes student falls suddenly trouble meets named different begins again once gets comes every such turns work against takes meets gets something make future members follows able along goes comes down after days series wants they goes people everyone comes learn change past thinks begins might would other each comes'.split())
def terms(s):
    return set(re.findall(r'[a-z]{5,}',s.lower()))-ignore
vocabulary=set("revenge vengeance avenging dungeon dungeons hunter hunters monster monsters tower demons demon dragon dragons sword swords warrior warriors martial cultivation sect clan assassin assassins mercenary knight knights emperor empire palace royal royalty princess prince queen throne kingdom kingdoms noble nobles aristocrat villainess reincarnation reincarnated reborn regression memories second chance death virtual game games players player online levels skills system gods magic magical mage wizard witch curse cursed spirits ghosts spirit supernatural powers ability abilities superhuman heroes superhero guild gates portal apocalypse zombies survival humanity alien aliens planet universe space science robots military soldiers army battle battlefield invasion fight fighting tournament strongest training swordsman academy classmates teacher college university childhood marriage married wedding arranged husband contract divorce dating romance romantic crush boyfriend girlfriend idol music musician band basketball football baseball volleyball talent dream dreams competition school bullying bullied police mystery murder serial killer detective crime criminals investigation gang mafia corruption betrayal betrayed secret identity family business company money father parents mother sister brother twins orphan disease hospital doctor vampire vampires gods devil hell heaven angels immortality immortal future travel trapped labyrinth journey adventure legendary destiny fate prophecy freedom prison samurai ninja pirate pirates boxing boxing tennis racing".split())
counts=Counter(w for row in data for w in terms(row[-1]))
for row in data:
    row[-1]=sorted((w for w in terms(row[-1]) if w in vocabulary and 2<=counts[w]<=85),key=lambda w:(counts[w],w))[:16]
open('catalogue.js','w').write('export default '+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
print(len(data),limits)
