const fs=require('node:fs'),path=require('node:path')
process.chdir(path.join(__dirname,'..'))
const write=(p,s)=>{fs.mkdirSync(path.dirname(p),{recursive:true});fs.writeFileSync(p,s+'\n')}
const root='PowerBI-PMO',R=root+'.Report',S=root+'.SemanticModel',D=R+'/definition',M=S+'/definition'
function json(p,s,o){
 const schema=s.includes('/')&&s.startsWith('fabric/')?s:'fabric/item/report/definition/'+s
 write(p,JSON.stringify({$schema:'https://developer.microsoft.com/json-schemas/'+schema+'/schema.json',...o},null,2))
}
json(root+'.pbip','fabric/pbip/pbipProperties/1.0.0',{version:'1.0',artifacts:[{report:{path:R}}],settings:{enableAutoRecovery:true}})
json(R+'/definition.pbir','fabric/item/report/definitionProperties/2.0.0',{version:'4.0',datasetReference:{byPath:{path:'../'+S}}})
json(S+'/definition.pbism','fabric/item/semanticModel/definitionProperties/1.0.0',{version:'4.0',settings:{}})
write(M+'/database.tmdl','database\n\tcompatibilityLevel: 1601')
write(M+'/model.tmdl',`model Model
	culture: it-IT
	defaultPowerBIDataSourceVersion: powerBI_V3
	sourceQueryCulture: it-IT
	dataAccessOptions
		legacyRedirects
		returnErrorValuesAsNull

	annotation PBI_QueryOrder = ["Progetti"]

ref table Progetti`)
const fields='IDProgetto NomeProgetto Cliente ProjectManager DataInizio DataFinePrevista Budget CostoEffettivo Avanzamento Stato'.split(' ')
const names='Cloud Aurora|Portale Vela|ERP Atlante|Rete Orione|App Sirio|CRM Prisma|Backup Faro|Dati Eclisse|API Nadir|Intranet Iris|Analytics Alba|Identità Vega|Migrazione Loto|IoT Quarzo|Pagamenti Onde|Archivio Luna|Help desk Arco|DevOps Delta|Logistica Marea|Mobile Cobalto|Accessi Opale|Catalogo Riva|Ordini Cometa|Privacy Giada|B2B Corallo|Automazione Aria|Inventario Zaffiro|Monitoraggio Eco|Data lake Sole|Collaudo Nebula'.split('|')
const date=d=>new Date(Date.UTC(2026,0,d)).toISOString().slice(0,10)
const rows=names.map((n,i)=>{
 const b=55000+((i*37+12)%97)*2500,a=[100,65,84,47,0,32,100,72,56,23][i%10],start=a===100?1+i:a===0?365+i:45+(i*59)%210
 return ['IT-'+(101+i),n,['Asteria Lab','Bluvio','Corticea','Dorsalia','Elitra Nord','Felcora'][i%6],['Ada Verri','Leo Fanti','Mia Rosi','Ivan Neri','Eva Sala'][i%5],date(start),date(start+(a===100?148:325)+i),b,Math.round(b*a*(85+i*11%38)/10000),a/100,a===100?'Completato':!a?'Pianificato':i%4===3?'A rischio':'In corso']
})
write('data/Progetti.csv',[fields,...rows].map(r=>r.join(',')).join('\n'))
const measures=['Numero Progetti','Budget Totale','Costo Totale','Budget Residuo','Avanzamento Medio']
const dax=['COUNTROWS(Progetti)','SUM(Progetti[Budget])','SUM(Progetti[CostoEffettivo])','[Budget Totale] - [Costo Totale]','AVERAGE(Progetti[Avanzamento])']
const money='"€" #,0;-"€" #,0;"€" 0'
const mtypes=['text','text','text','text','date','date','Int64.Type','Int64.Type','number','text']
const types=['string','string','string','string','dateTime','dateTime','int64','int64','double','string']
const literal=(x,i)=>types[i]==='dateTime'?'#date('+x.split('-').map(Number).join(', ')+')':JSON.stringify(x)
const lines=['table Progetti']
measures.forEach((v,i)=>lines.push('',"\tmeasure '"+v+"' = "+dax[i],'\t\tformatString: '+(i===0?'#,0':i===4?'0.0%':money)))
const portfolio = 'ADDCOLUMNS(ALLSELECTED(Progetti[NomeProgetto]), "@Costo", [Costo Totale])'
function extra(name,formula,format){
 measures.push(name)
 lines.push('',"\tmeasure '"+name+"' =",...formula.split('\n').map(l=>'\t\t\t'+l),'\t\tformatString: '+format)
}
extra('Quota cumulata',`VAR Importo = [Costo Totale]
VAR Nome = SELECTEDVALUE(Progetti[NomeProgetto])
VAR Elenco = ${portfolio}
VAR Progressivo = SUMX(FILTER(Elenco, [@Costo] > Importo || ([@Costo] = Importo && Progetti[NomeProgetto] <= Nome)), [@Costo])
RETURN DIVIDE(Progressivo, SUMX(Elenco, [@Costo]))`,'0.0%')
extra('Soglia 80%', 'IF([Costo Totale] >= 0 && NOT ISBLANK([Costo Totale]), 0.8)', '0%')
extra('Progetti per 80%',`VAR Elenco = ${portfolio}
VAR Totale = SUMX(Elenco, [@Costo])
RETURN IF(Totale > 0, MINX(FILTER(GENERATESERIES(1, COUNTROWS(Elenco)), SUMX(TOPN([Value], Elenco, [@Costo], DESC, Progetti[NomeProgetto], ASC), [@Costo]) >= Totale * 0.8), [Value]))`,'0')
fields.forEach((v,i)=>{
 lines.push('','\tcolumn '+v,'\t\tdataType: '+types[i])
 if(i>=4&&i<=8)lines.push('\t\tformatString: '+(i<6?'dd/MM/yyyy':i===8?'0.0%':money))
 lines.push('\t\tsummarizeBy: none','\t\tsourceColumn: '+v)
})
lines.push('','\tpartition Progetti = m','\t\tmode: import','\t\tsource =','\t\t\t#table(','\t\t\t\ttype table ['+fields.map((f,i)=>f+' = '+mtypes[i]).join(', ')+'],','\t\t\t\t{',rows.map(r=>'\t\t\t\t\t{'+r.map(literal).join(', ')+'}').join(',\n'),'\t\t\t\t}','\t\t\t)')
write(M+'/tables/Progetti.tmdl',lines.join('\n'))
json(D+'/version.json','versionMetadata/1.0.0',{version:'2.0.0'})
json(D+'/report.json','report/3.0.0',{themeCollection:{baseTheme:{name:'CY24SU10',reportVersionAtImport:{visual:'2.5.0',page:'2.0.0',report:'3.0.0'},type:'SharedResources'}},resourcePackages:[{name:'SharedResources',type:'SharedResources',items:[{name:'CY24SU10',path:'BaseThemes/CY24SU10.json',type:'BaseTheme'}]}]})
const page='a2010000000000000001',pareto='a2010000000000000002'
let P=D+'/pages/'+page
const progress='a2010000000000000003'
json(D+'/pages/pages.json','pagesMetadata/1.0.0',{pageOrder:[page,pareto,progress],activePageName:page})
const navy='#102C49',teal='#00796F',white='#FFFFFF'
const lit=Value=>({expr:{Literal:{Value}}}),str=s=>lit("'"+s+"'"),color=s=>({solid:{color:str(s)}}),obj=properties=>[{properties}]
json(P+'/page.json','page/2.0.0',{name:page,displayName:'Executive Overview',displayOption:'FitToPage',width:1280,height:720,objects:{background:obj({color:color('#EDF3F7'),transparency:lit('0D')})}})
let z=0
function visual(type,box,title,roles={},objects={},bg=white){
 const [x,y,width,height]=box,name='b301'+String(++z).padStart(16,'0')
 const queryState={}
 for(const [role,props] of Object.entries(roles))queryState[role]={projections:props.map(Property=>({
 field:{[measures.includes(Property)?'Measure':'Column']:{Expression:{SourceRef:{Entity:'Progetti'}},Property}},queryRef:'Progetti.'+Property,nativeQueryRef:Property,displayName:Property.replace(/([a-z])([A-Z])/g,'$1 $2')
 }))}
 const visual={visualType:type,objects,visualContainerObjects:{background:obj({show:lit('true'),color:color(bg),transparency:lit('0D')})},drillFilterOtherVisuals:true}
 if(title)visual.visualContainerObjects.title=obj({show:lit('true'),text:str(title),fontColor:color(bg===white?navy:white),fontSize:lit('12D'),bold:lit('true')})
 if(type!=='textbox')visual.query={queryState}
 if(type==='barChart'||type==='lineClusteredColumnComboChart')visual.query.sortDefinition={sort:[{field:queryState.Y.projections[0].field,direction:'Descending'}]}
 json(P+'/visuals/'+name+'/visual.json','visualContainer/2.5.0',{name,position:{x,y,width,height,z:z*1000,tabOrder:z*1000},visual})
}
visual('textbox',[20,14,910,64],null,{}, {general:obj({paragraphs:[{textRuns:[{value:'Project Portfolio Overview',textStyle:{fontFamily:'Segoe UI Semibold',fontSize:'25pt',color:white}}]}]})},navy)
visual('slicer',[942,14,318,64],null,{Values:['Cliente']},{data:obj({mode:str('Dropdown')})})
measures.slice(0,4).forEach((m,i)=>visual('card',[20+i*313,90,301,100],m,{Values:[m]},{labels:obj({color:color(white),fontSize:lit('22D'),labelDisplayUnits:lit('1D')}),categoryLabels:obj({show:lit('false')})},i===3?teal:navy))
visual('barChart',[20,202,736,249],'Budget per progetto',{Category:['NomeProgetto'],Y:[measures[1]]},{dataPoint:obj({defaultColor:color(teal)})})
visual('clusteredColumnChart',[768,202,492,249],'Progetti per stato',{Category:['Stato'],Y:[measures[0]]},{dataPoint:obj({defaultColor:color(navy)})})
visual('tableEx',[20,463,1240,241],'Dettaglio progetti',{Values:[...fields.slice(0,4),'Stato','DataFinePrevista',...measures.slice(1,5)]},{columnHeaders:obj({fontColor:color(white),backColor:color(teal)})})
P=D+'/pages/'+pareto
json(P+'/page.json','page/2.0.0',{name:pareto,displayName:'Pareto costi',displayOption:'FitToPage',width:1280,height:720,objects:{background:obj({color:color('#EDF3F7'),transparency:lit('0D')})}})
visual('textbox',[20,14,910,64],null,{}, {general:obj({paragraphs:[{textRuns:[{value:'Pareto dei costi per progetto',textStyle:{fontFamily:'Segoe UI Semibold',fontSize:'25pt',color:white}}]}]})},navy)
visual('slicer',[942,14,318,64],null,{Values:['Cliente']},{data:obj({mode:str('Dropdown')})})
;[2,0,7].forEach((index,i)=>visual('card',[20+i*417,90,406,94],['Costo effettivo','Progetti selezionati','Progetti necessari per coprire l’80% dei costi'][i],{Values:[measures[index]]},{labels:obj({color:color(white),fontSize:lit('22D'),labelDisplayUnits:lit('1D')}),categoryLabels:obj({show:lit('false')})},i===2?teal:navy))
visual('lineClusteredColumnComboChart',[20,196,1240,508],'Costo effettivo e quota cumulata della spesa',{Category:['NomeProgetto'],Y:[measures[2]],Y2:measures.slice(5,7)},{
 valueAxis:obj({secShow:lit('true'),secStart:lit('0D'),secEnd:lit('1D'),start:lit('0D')}),
 categoryAxis:obj({showAxisTitle:lit('false')}),
 legend:obj({show:lit('true'),position:str('Top')}),
 dataPoint:[{properties:{defaultColor:color(teal)}},...['#00796F','#102C49','#D97706'].map((c,i)=>({selector:{metadata:'Progetti.'+measures[[2,5,6][i]]},properties:{fill:color(c)}}))]
})
P=D+'/pages/'+progress
json(P+'/page.json','page/2.0.0',{name:progress,displayName:'Avanzamento progetti',displayOption:'FitToPage',width:1280,height:720,objects:{background:obj({color:color('#EDF3F7'),transparency:lit('0D')})}})
visual('textbox',[20,14,910,64],null,{}, {general:obj({paragraphs:[{textRuns:[{value:'Avanzamento progetti',textStyle:{fontFamily:'Segoe UI Semibold',fontSize:'25pt',color:white}}]}]})},navy)
visual('slicer',[942,14,318,64],null,{Values:['Cliente']},{data:obj({mode:str('Dropdown')})})
const statusColors={'Completato':teal,'In corso':'#30659A','A rischio':'#BC492F','Pianificato':'#627387'}
visual('treemap',[20,90,835,614],'Area proporzionale alla percentuale completata · Colore per stato',{
 Group:['Stato'],Details:['NomeProgetto'],Values:['Avanzamento Medio']
},{
 legend:obj({show:lit('true'),position:str('Top')}),
 labels:obj({show:lit('true'),labelDisplayUnits:lit('1D')}),
 categoryLabels:obj({show:lit('true')}),
 dataPoint:Object.entries(statusColors).map(([state,c])=>({
  selector:{data:[{scopeId:{Comparison:{ComparisonKind:0,Left:{Column:{Expression:{SourceRef:{Entity:'Progetti'}},Property:'Stato'}},Right:{Literal:{Value:"'"+state+"'"}}}}}]},
  properties:{fill:color(c)}
 }))
})
visual('tableEx',[867,90,393,614],'Dettaglio inclusi i progetti allo 0%',{Values:['NomeProgetto','Stato','Avanzamento Medio']},{columnHeaders:obj({fontColor:color(white),backColor:color(teal)})})
