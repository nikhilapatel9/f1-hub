import sys, json
sys.argv=[sys.argv[0], sys.argv[1]]
src = open('data/build_upgrades.py').read().split("rows = []")[0]
exec(src)
rows=[]; key=s=None
for line in open(sys.argv[1], encoding='utf-8'):
    line=line.strip()
    if not line: continue
    if line.startswith('@'):
        k,s=line[1:].split(' ',1); key=int(k); continue
    t,c,r,d=[x.strip() for x in line.split('|')]
    a,p=area_part(c,d)
    rows.append({"meeting_key":key,"team_id":TEAMS[t],"component":c,"reason":r,"description":d,"area":a,"part":p,"kind":kind(r),"source":s})
json.dump(rows, open('data/upgrades_2026.json','w'), ensure_ascii=False, separators=(',',':'))
print(len(rows))
