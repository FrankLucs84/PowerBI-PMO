const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
process.chdir(path.join(__dirname,'..'))
const read=p=>fs.readFileSync(p,'utf8').trim(),json=p=>JSON.parse(read(p))
const R=json('PowerBI-PMO.pbip').artifacts[0].report.path
const S=path.join(R,json(R+'/definition.pbir').datasetReference.byPath.path)
json(S+'/definition.pbism')
const D=R+'/definition'
json(D+'/report.json')
json(D+'/version.json')
const pages=json(D+'/pages/pages.json')
assert.equal(pages.pageOrder.length,3)
assert(pages.pageOrder.includes(pages.activePageName))
const P=D+'/pages/'+pages.pageOrder[0],page=json(P+'/page.json')
assert.deepEqual([page.name,page.displayName,page.width,page.height],[pages.pageOrder[0],'Executive Overview',1280,720])
assert(read(S+'/definition/model.tmdl').includes('ref table Progetti'))
const t=read(S+'/definition/tables/Progetti.tmdl')
const measures=[...t.matchAll(/measure '([^']+)' =/g)].map(m=>m[1])
const [header,...csv]=read('data/Progetti.csv').split(/\r?\n/)
const fields=header.split(',')
assert.deepEqual([...t.matchAll(/column (\w+)/g)].map(m=>m[1]),fields)
assert.equal(measures.length,8)
assert.equal(csv.length,30)
const rows=csv.map(r=>r.split(','))
assert.equal(new Set(rows.map(r=>r[0])).size,30)
const embedded=t.split('\n').map(l=>l.trim()).filter(l=>l.startsWith('{"IT-')).map(l=>l.replace(/#date\((\d+), (\d+), (\d+)\)/g,(_,y,m,d)=>[y,m.padStart(2,'0'),d.padStart(2,'0')].join('-')).replace(/[{}"]/g,'').replace(/,$/,'').split(', ').join(','))
assert.deepEqual(embedded,csv)
for(const r of rows)assert(r.length===10&&r[4]<r[5]&&+r[8]>=0&&+r[8]<=1)
const sum=i=>rows.reduce((a,r)=>a+Number(r[i]),0)
const kpi=[rows.length,sum(6),sum(7),sum(6)-sum(7),+(sum(8)/rows.length).toFixed(6)]
assert.deepEqual(kpi,[30,5200000,3181991,2018009,0.579])
function verify(P,count,expectedCards,expectedMeasures){
const seen=new Set(),boxes=[],cards=[]
for(const id of fs.readdirSync(P+'/visuals')){
 const {name,position:b,visual:v}=json(P+'/visuals/'+id+'/visual.json')
 assert.equal(id,name)
 assert(b.x>=0&&b.y>=0&&b.x+b.width<=1280&&b.y+b.height<=720)
 for(const a of boxes)assert(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+a.height<=b.y||b.y+b.height<=a.y)
 boxes.push(b)
 for(const role of Object.values(v.query?.queryState||{}))for(const p of role.projections){
  const f=p.field.Measure||p.field.Column
  assert.equal(f.Expression.SourceRef.Entity,'Progetti')
  assert((p.field.Measure?measures:fields).includes(f.Property))
  assert.equal(p.queryRef,'Progetti.'+f.Property)
  if(p.field.Measure)seen.add(f.Property)
  if(v.visualType==='card')cards.push(f.Property)
 }
}
assert.deepEqual(cards,expectedCards)
assert.deepEqual(seen,new Set(expectedMeasures))
assert.equal(boxes.length,count)
}
verify(P,9,measures.slice(0,4),measures.slice(0,5))
const Q=D+'/pages/'+pages.pageOrder[1]
assert.equal(json(Q+'/page.json').displayName,'Pareto costi')
verify(Q,6,[measures[2],measures[0],measures[7]],[measures[0],measures[2],...measures.slice(5)])
const sorted=rows.map(r=>+r[7]).sort((a,b)=>b-a)
let total=0
const cumulative=sorted.map(v=>(total+=v)/sum(7))
const n=cumulative.findIndex(v=>v>=0.8)+1
assert.equal(cumulative.at(-1),1)
const progress=D+'/pages/'+pages.pageOrder[2]
assert.equal(json(progress+'/page.json').displayName,'Avanzamento progetti')
verify(progress,4,[],['Avanzamento Medio'])
const map=fs.readdirSync(progress+'/visuals').map(id=>json(progress+'/visuals/'+id+'/visual.json').visual).find(v=>v.visualType==='treemap')
for(const [role,field] of Object.entries({Group:'Stato',Details:'NomeProgetto',Values:'Avanzamento Medio'}))
 assert.equal(map.query.queryState[role].projections[0].queryRef,'Progetti.'+field)
console.log('OK: 3 pagine, 19 visual, 8 misure',kpi,n,cumulative[n-2],cumulative[n-1])
