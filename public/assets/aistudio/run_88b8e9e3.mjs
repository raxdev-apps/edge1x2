import fs from 'node:fs';
const read=f=>JSON.parse(fs.readFileSync(f)),cfg=read('config.json'),mode=process.argv[2]||'morning';
const {ODDS_API_KEY:OK,FOOTBALL_DATA_KEY:FK}=process.env;
if(!OK||!FK){console.log('Ključa še nista nastavljena, preskakujem.');process.exit(0)}
// isti model kot v aplikaciji
const html=fs.readFileSync('index.html','utf8');
const pick=new Function(`const MK=['1','2','1X','X2'],TAGS=['AWAY_DOMINANCE','HOME_FORTRESS','UNBEATEN_VALUE','OPPONENT_SLUMP'],num=v=>parseFloat(v)||0;
${html.slice(html.indexOf('const ppg='),html.indexOf('function stats('))};return pick`)();
const SPORT={PL:'soccer_epl',ELC:'soccer_efl_champ',PD:'soccer_spain_la_liga',SA:'soccer_italy_serie_a',BL1:'soccer_germany_bundesliga',FL1:'soccer_france_ligue_one',DED:'soccer_netherlands_eredivisie',PPL:'soccer_portugal_primeira_liga'};
const sleep=t=>new Promise(r=>setTimeout(r,t));
const get=async(u,h)=>{const r=await fetch(u,{headers:h});if(!r.ok)throw Error(r.status+' '+u.split('?')[0]);return r.json()};
let D=read('data.json');D={start:cfg.start,unit:cfg.unit,matches:[],bets:[],...D};
const fd={};
for(const c of cfg.leagues){try{fd[c]=(await get(`https://api.football-data.org/v4/competitions/${c}/matches`,{'X-Auth-Token':FK})).matches}catch(e){console.log(e.message)}await sleep(6500)}
// obračun
const all=new Map(Object.values(fd).flat().map(m=>[m.id,m]));
for(const b of D.bets.filter(b=>b.res=='pending')){const m=all.get(b.fd);if(!m)continue;
 if(['POSTPONED','CANCELLED','AWARDED'].includes(m.status))b.res='void';
 else if(m.status=='FINISHED'){const {home:h,away:a}=m.score.fullTime;
  b.res=({'1':h>a,'2':a>h,'1X':h>=a,'X2':a>=h})[b.k]?'won':'lost'}}
const words=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().split(/[^a-z]+/).filter(w=>w.length>2&&!['afc','club','the'].includes(w));
const sim=(a,b)=>words(a).filter(x=>words(b).some(y=>x.startsWith(y)||y.startsWith(x))).length;
function form(ms,id,side){const l=ms.filter(m=>m.status=='FINISHED'&&(side?m[side+'Team'].id==id:m.homeTeam.id==id||m.awayTeam.id==id)).sort((a,b)=>b.utcDate.localeCompare(a.utcDate)).slice(0,6);
 let gd=0;const s=l.map(m=>{const h=m.homeTeam.id==id,d=(m.score.fullTime.home-m.score.fullTime.away)*(h?1:-1);gd+=d;return d>0?'W':d<0?'L':'D'}).join('');return {s,gd}}
if(mode=='morning'){
 const now=Date.now(),matches=[];
 for(const c of cfg.leagues){if(!fd[c])continue;
  const next=fd[c].filter(m=>{const t=Date.parse(m.utcDate);return t>now&&t<now+864e5});if(!next.length)continue;
  let ev;try{ev=await get(`https://api.the-odds-api.com/v4/sports/${SPORT[c]}/odds?apiKey=${OK}&regions=eu&markets=h2h&oddsFormat=decimal`)}catch(e){console.log(e.message);continue}
  for(const m of next){
   const e=ev.filter(e=>Math.abs(Date.parse(e.commence_time)-Date.parse(m.utcDate))<72e5)
    .map(e=>({e,n:Math.min(sim(e.home_team,m.homeTeam.name),sim(e.away_team,m.awayTeam.name))})).sort((a,b)=>b.n-a.n)[0];
   if(!e||!e.n){console.log('Brez kvot:',m.homeTeam.name,m.awayTeam.name);continue}
   const best={'1':0,X:0,'2':0},sum={'1':0,X:0,'2':0};let n=0;
   for(const bk of e.e.bookmakers){const o=bk.markets.find(x=>x.key=='h2h')?.outcomes;if(!o||o.length!=3)continue;
    const p=t=>o.find(x=>x.name==t)?.price,v=[p(e.e.home_team),p('Draw'),p(e.e.away_team)];if(!v.every(Boolean))continue;
    const tot=v.reduce((s,x)=>s+1/x,0);['1','X','2'].forEach((k,i)=>{best[k]=Math.max(best[k],v[i]);sum[k]+=1/v[i]/tot});n++}
   if(n<3)continue;
   const h=m.homeTeam.id,a=m.awayTeam.id,F=[form(fd[c],h),form(fd[c],h,'home'),form(fd[c],a),form(fd[c],a,'away')];
   if(F.some(f=>f.s.length<6))continue;
   matches.push({id:'f'+m.id,fd:m.id,lg:m.competition.name,home:m.homeTeam.shortName||m.homeTeam.name,away:m.awayTeam.shortName||m.awayTeam.name,t:m.utcDate,
    h:F[0].s,hs:F[1].s,a:F[2].s,as:F[3].s,gh:F[0].gd,ga:F[2].gd,o:{...best,'1X':'',X2:''},pm:{'1':sum['1']/n,X:sum.X/n,'2':sum['2']/n}})}
 }
 D.matches=matches;
 const day=new Date().toISOString().slice(0,10);
 const profit=D.bets.reduce((s,b)=>s+b.R*b.ur*(b.res=='won'?b.odds-1:b.res=='lost'?-1:0),0);
 const left=cfg.maxPicks-D.bets.filter(b=>b.at.startsWith(day)).length;
 const fresh=matches.filter(m=>!D.bets.some(b=>b.fd==m.fd));
 for(const {m,c} of pick(fresh,Math.max(0,left)))D.bets.unshift({mid:m.id,fd:m.fd,name:m.home+' : '+m.away,k:c.k,odds:c.o,R:c.R,ur:(D.start+profit)*D.unit/100,tags:c.tags,res:'pending',at:new Date().toISOString()});
}
D.updated=new Date().toISOString();
fs.writeFileSync('data.json',JSON.stringify(D));
console.log(mode,'tekem:',D.matches.length,'stav:',D.bets.length);
