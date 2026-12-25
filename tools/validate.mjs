// Validates story.json: node validate.mjs [path/to/story.json]
import fs from "node:fs";
const s=JSON.parse(fs.readFileSync(process.argv[2]??"data/story.json","utf8"));
let bad=0,okc=0; const ok=(c,m)=>{c?okc++:(bad++,console.error("FAIL",m))};
const mins=t=>{const[a,b]=t.split(":").map(Number);return a*60+b};
const E=new Map(s.evidence.map(e=>[e.id,e])), SU=new Set(s.suspects.map(x=>x.id)), order=new Map(s.scenes.map((x,i)=>[x.id,i]));
const at=(id)=>order.get(E.get(id)?.unlock.scene);
// 1 identity and shape
for(const [n,l] of Object.entries({evidence:s.evidence,scenes:s.scenes,puzzles:s.puzzles,suspects:s.suspects})) ok(new Set(l.map(x=>x.id)).size===l.length,`unique ids: ${n}`);
ok(s.suspects.length===6&&s.chapters.length===5&&s.interviews.length===6,"6 suspects, 5 chapters, 6 interviews");
for(const e of s.evidence) for(const k of ["id","title","type","document","context","render","assignedTo","unlock","importance","readStatus"]) ok(e[k]!==undefined&&e[k]!=="",`${e.id}.${k}`);
ok(!/insert .* here|TODO|TBD|lorem|placeholder/i.test(JSON.stringify(s)),"no placeholder text");
// 2 every item is released exactly once, in its own scene, in order
const rel={}; for(const sc of s.scenes) for(const b of sc.beats) if(b.type==="release") for(const id of b.evidence){(rel[id]??=[]).push(sc.id)}
for(const e of s.evidence) ok(rel[e.id]?.length===1&&rel[e.id][0]===e.unlock.scene,`${e.id} released once, in ${e.unlock.scene}`);
for(const id in rel) ok(E.has(id),`released item exists: ${id}`);
// 3 fair split
const cnt=r=>s.evidence.filter(e=>e.assignedTo===r).length;
ok(cnt("moon")===cnt("star"),`balanced evidence ${cnt("moon")}/${cnt("star")}`);
ok(s.splitMoments.length>=4,"at least 4 split moments");
for(const m of s.splitMoments) ok(E.get(m.moon)?.assignedTo==="moon"&&E.get(m.star)?.assignedTo==="star",`${m.id} is genuinely split`);
for(const r of ["moon","star"]) ok(s.roles.find(x=>x.id===r).interviews.length===3,"three interviews each");
// 4 puzzles: evidence in hand, valid answers, both players needed, three hints
for(const p of s.puzzles){ const i=order.get(p.scene);
 ok(s.scenes[i].beats.some(b=>b.type==="puzzle"&&b.id===p.id),`${p.id} appears in its scene`);
 for(const id of p.requires) ok(at(id)<=i,`${p.id} needs ${id}, available in time`);
 ok(new Set(p.parts.map(x=>x.role)).size===2,`${p.id} needs both players`); ok(p.hints.length===3,`${p.id} hints`);
 for(const q of p.parts) for(const a of (q.type==="match"?Object.values(q.answer):[q.answer])) ok(q.options.some(o=>o.id===a),`${p.id}${q.id} answer is an option`);
 if(p.split) for(const r of ["moon","star"]) ok(p.requires.some(id=>E.get(id).assignedTo===r),`${p.id} uses ${r}'s own evidence`);}
// 5 interviews: presses possible while interviews are open, and always cross-player when possible
const iv=s.scenes.findIndex(x=>x.beats.some(b=>b.type==="interviews"));
for(const v of s.interviews) for(const q of v.questions) for(const id of q.requiresShared??[]) ok(E.has(id)&&(at(id)<=iv||q.unlockLater),`${q.id} press evidence ${id} released by the interviews`);
// 6 movements: continuous and physically possible
const P=s.locations.map(l=>l.id), D={}; for(const a of P){D[a]={};for(const b of P)D[a][b]=a===b?0:1e9} for(const[a,b,m]of s.travel)D[a][b]=D[b][a]=m;
for(const k of P)for(const i of P)for(const j of P)D[i][j]=Math.min(D[i][j],D[i][k]+D[k][j]);
for(const[w,segs]of Object.entries(s.movements)) segs.forEach(([f,t,pl],i)=>{ok(mins(f)<=mins(t),`${w} segment ${f}`); if(i){const[,pt,pp]=segs[i-1];ok(mins(f)-mins(pt)>=D[pp][pl],`${w}: ${pp} ${pt} -> ${pl} ${f} needs ${D[pp][pl]} min`)}});
const where=(w,t)=>s.movements[w].find(([f,to])=>mins(f)<=t&&t<=mins(to))?.[2];
for(const e of s.timeline) if(SU.has(e.who)&&/^\d\d:\d\d$/.test(e.time)&&e.place!=="-") ok(where(e.who,mins(e.time))===e.place,`timeline ${e.time} ${e.who} at ${e.place}, movements say ${where(e.who,mins(e.time))}`);
for(const e of s.timeline) for(const id of e.evidence) ok(E.has(id),`timeline evidence ${id}`);
// 7 alibis: coverage must agree with real movements; exactly one suspect uncovered in the window
const a=mins(s.solution.windowStart), b=mins(s.solution.windowEnd), S8="S8"; const open=[];
for(const[w,cs]of Object.entries(s.coverage)){ for(const c of cs){ok(E.has(c.evidence),`coverage ${c.evidence}`);for(let t=mins(c.from);t<=mins(c.to);t++)ok(where(w,t)!==S8,`${w} covered at ${t} but in study`)}
 if(!cs.some(c=>mins(c.from)<=a&&mins(c.to)>=b)) open.push(w);}
ok(open.length===1&&open[0]===s.solution.culprit,`exactly one uncovered suspect: ${open}`);
const inRoom=[...SU].filter(w=>{for(let t=a;t<=b;t++)if(where(w,t)!==S8)return false;return true}); ok(inRoom.length===1&&inRoom[0]===s.solution.culprit,"only the culprit is in the study throughout");
// 8 conclusions: all evidence available before the accusation, and no conclusion needs only the ending
const acc=s.scenes.findIndex(x=>x.beats.some(b=>b.type==="accusation")), C=new Map(s.conclusions.map(c=>[c.id,c]));
for(const c of s.conclusions){for(const id of [...c.needs,...c.anyOf])ok(E.has(id)&&at(id)<acc,`${c.id} evidence ${id} before the accusation`);for(const id of c.needsConclusions??[])ok(C.has(id),`${c.id} -> ${id}`)}
// 9 accusation
const q=Object.fromEntries(s.accusation.questions.map(x=>[x.id,x])); ok(q.who.answer===s.solution.culprit,"accusation matches solution");
for(const x of Object.values(q)) if(x.type==="single") ok(x.options.some(o=>o.id===x.answer),`${x.id} answer`); else {ok(x.accept.length>=x.pick&&x.accept.every(i=>E.has(i)),`${x.id} accepts`);ok(x.pick*x.pointsEach===x.points,`${x.id} points`)}
ok(Object.values(q).reduce((n,x)=>n+x.points,0)===100,"100 points");
for(const r of s.redHerrings) for(const id of r.found) ok(E.has(id)||s.interviews.some(v=>v.questions.some(z=>z.id===id)),`red herring ref ${id}`);
// 10 the TV never names the culprit early
s.scenes.slice(0,s.scenes.findIndex(x=>x.id==="5.3")).forEach(sc=>ok(!/Mizuno (killed|did it|is the)/i.test(JSON.stringify(sc.beats)),`${sc.id} spoils`));
const cues=new Set(s.audio.map(x=>x.id)); for(const sc of s.scenes) for(const x of sc.beats) if(x.type==="sfx") ok(cues.has(x.cue),`audio cue ${x.cue}`);
const total=s.scenes.reduce((n,x)=>n+x.minutes,0); ok(total>=s.meta.targetMinutes[0]&&total<=s.meta.targetMinutes[1],`running time ${total} min`);
console.log(`${okc} checks passed, ${bad} failed. Running time ${total} min. Evidence M/S/shared ${cnt("moon")}/${cnt("star")}/${cnt("shared")}`); process.exit(bad?1:0);
