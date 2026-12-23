/* CourseBoard: platform-independent date rules and atomic native-task plans. */
const CB = (() => {
  const META = 'CourseBoard/1:';
  const FOLDER = {meta:'CourseBoard · Data', events:'CourseBoard · Calendar', work:'课程表 · 作业与考试'};
  const colorList = ['blue','teal','purple','orange','pink','green','indigo','amber','cyan','gray'];
  const dateString = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const parseDate = s => {const [y,m,d]=String(s).split('-').map(Number);return new Date(y,m-1,d,12);};
  const validDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && dateString(parseDate(s))===s;
  const plusDays = (s,n) => {const d=parseDate(s);d.setDate(d.getDate()+n);return dateString(d);};
  const dayNumber = s => {const [y,m,d]=s.split('-').map(Number);return Date.UTC(y,m-1,d)/86400000;};
  const daysBetween = (a,b) => dayNumber(b)-dayNumber(a);
  const monday = s => plusDays(s,-((parseDate(s).getDay()+6)%7));
  const nowDate = () => dateString(new Date());
  const weekOf = (term,date) => Math.floor(daysBetween(term.start,date)/7)+1;
  const inWeek = (term,w,day) => plusDays(term.start,(w-1)*7+day-1);
  const minutes = s => Number(s.slice(0,2))*60+Number(s.slice(3,5));
  const timeValid = s => /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
  const scalar = v => typeof v==='string'?v.trim():'';
  const line = v => scalar(v).replace(/[\r\n]+/g,' ');
  const int = (v,min,max) => Number.isInteger(Number(v)) && Number(v)>=min && Number(v)<=max;
  const issue = (code) => {throw new Error(code);};
  function normalizeTerm(v) {
    const name=line(v.name); if(!name||name.length>80)issue('termName');
    if(!validDate(v.start)||monday(v.start)!==v.start)issue('termMonday');
    if(!int(v.weeks,1,32))issue('termWeeks');
    return {kind:'term',uid:v.uid,name,start:v.start,weeks:Number(v.weeks)};
  }
  function selectedWeeks(c) {
    const a=[];for(let w=c.first;w<=c.last;w++)if(c.pattern==='all'||c.pattern==='odd'&&w%2===1||c.pattern==='even'&&w%2===0||c.pattern==='custom'&&c.custom.includes(w))a.push(w);return a;
  }
  function parseWeeks(s, max) {
    const all=new Set();for(const part of String(s).replace(/[，、]/g,',').split(',')){
      const m=part.trim().match(/^(\d+)(?:\s*[-–~]\s*(\d+))?$/);if(!m)issue('customWeeks');
      const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b>max||a>b)issue('customWeeks');for(let w=a;w<=b;w++)all.add(w);
    } return [...all].sort((a,b)=>a-b);
  }
  function normalizeCourse(v,term) {
    const name=line(v.name),teacher=line(v.teacher),room=line(v.room);
    if(!name||name.length>100||teacher.length>100||room.length>150)issue('courseName');
    if(!int(v.day,1,7)||!int(v.first,1,term.weeks)||!int(v.last,Number(v.first),term.weeks))issue('range');
    if(!timeValid(v.start)||!timeValid(v.end)||minutes(v.start)>=minutes(v.end))issue('timeOrder');
    const pattern=['all','odd','even','custom'].includes(v.pattern)?v.pattern:'all';
    const custom=pattern==='custom'?parseWeeks(Array.isArray(v.custom)?v.custom.join(','):v.custom,term.weeks):[];
    if(!int(v.remind,-1,1440))issue('reminder');
    const result={kind:'course',uid:v.uid,term:term.uid,name,teacher,room,day:Number(v.day),start:v.start,end:v.end,first:Number(v.first),last:Number(v.last),pattern,custom,remind:Number(v.remind),color:colorList.includes(v.color)?v.color:'blue',overrides:{}};
    const allowed=selectedWeeks(result);if(!allowed.length)issue('noWeeks');
    for(const [w,o] of Object.entries(v.overrides||{}))if(allowed.includes(Number(w))&&o&&typeof o==='object')result.overrides[w]=o;
    return result;
  }
  function occurrence(c,term,w) {
    if(!selectedWeeks(c).includes(w))return null;
    const base={key:`${c.uid}:${w}`,uid:c.uid,week:w,name:c.name,teacher:c.teacher,room:c.room,color:c.color,remind:c.remind,date:inWeek(term,w,c.day),start:c.start,end:c.end};
    const o=c.overrides?.[w];if(o?.cancel)return {...base,cancelled:true};
    return o?{...base,date:o.date,start:o.start,end:o.end,room:o.room,moved:true}:base;
  }
  function occurrences(c,term,includeCancelled=false){return selectedWeeks(c).map(w=>occurrence(c,term,w)).filter(o=>o&&(includeCancelled||!o.cancelled));}
  function sortEvents(a,b){return a.date.localeCompare(b.date)||a.start.localeCompare(b.start)||a.name.localeCompare(b.name);}
  function allEvents(courses,terms,includeCancelled=false){return courses.flatMap(c=>{const t=terms.find(s=>s.uid===c.term);return t?occurrences(c,t,includeCancelled):[]}).sort(sortEvents);}
  function conflicts(events){const keys=new Set();const a=events.filter(o=>!o.cancelled).sort(sortEvents);for(let i=0;i<a.length;i++)for(let j=i+1;j<a.length&&a[j].date===a[i].date&&a[j].start<a[i].end;j++){keys.add(a[i].key);keys.add(a[j].key);}return keys;}
  function meta(task){if(typeof task.description!=='string'||!task.description.startsWith(META))return null;try{const v=JSON.parse(task.description.slice(META.length));return v&&['term','course'].includes(v.kind)&&typeof v.uid==='string'?{...v,taskId:task.id}:null;}catch{return null;}}
  function state(data,pid){const folders=data.folders.filter(f=>f.plugin?.id===pid);const fmeta=folders.find(f=>f.name===FOLDER.meta&&f.plugin.access==='hidden');const fevents=folders.find(f=>f.name===FOLDER.events&&f.plugin.access==='view');const fwork=folders.find(f=>f.name===FOLDER.work&&f.plugin.access==='edit')||folders.find(f=>f.plugin.access==='edit'&&f.description==='CourseBoard coursework');const records=data.tasks.filter(t=>t.folder_id===fmeta?.id).map(meta).filter(Boolean);return {terms:records.filter(x=>x.kind==='term').sort((a,b)=>b.start.localeCompare(a.start)),courses:records.filter(x=>x.kind==='course'),fmeta,fevents,fwork,events:data.tasks.filter(t=>t.folder_id===fevents?.id),work:data.tasks.filter(t=>t.folder_id===fwork?.id)};}
  function ensureFolder(s,which,ops,id){if(s[which])return s[which].id;const fid=id();if(which==='fmeta')ops.push({op:'folder.create',id:fid,name:FOLDER.meta,access:'hidden'});else if(which==='fevents')ops.push({op:'folder.create',id:fid,name:FOLDER.events,access:'view',show:['calendar','reminders']});else ops.push({op:'folder.create',id:fid,name:FOLDER.work,description:'CourseBoard coursework',access:'edit',icon:'graduation-cap'});return fid;}
  function saveMeta(s,record,ops,id){const {taskId,...value}=record;const title=record.name,description=META+JSON.stringify(value);if(taskId)ops.push({op:'task.update',id:taskId,title,description});else ops.push({op:'task.create',id:id(),folder_id:ensureFolder(s,'fmeta',ops,id),title,description});}
  const marker = o => `<!-- CourseBoard/1 ${o.key} -->`;
  function eventKey(t){return typeof t.description==='string'?t.description.match(/<!-- CourseBoard\/1 ([\w-]+:\d+) -->\s*$/)?.[1]:undefined;}
  function eventFields(o,term){const description=[`学期 / Semester: ${term.name}`,`周次 / Week: ${o.week}`,o.teacher&&`教师 / Teacher: ${o.teacher}`,o.room&&`教室 / Room: ${o.room}`,o.moved&&'调课 / Rescheduled',marker(o)].filter(Boolean).join('\n\n');const from={date:o.date,time:o.start,...(o.remind>=0?{reminders:[{before:o.remind}]}:{})};return {title:o.name,description,due:{date:o.date,time:o.end,from}};}
  function sameFields(t,f){const due=t.due||{},from=due.from||{};return t.title===f.title&&t.description===f.description&&due.date===f.due.date&&due.time===f.due.time&&from.date===f.due.from.date&&from.time===f.due.from.time&&JSON.stringify(from.reminders||[])===JSON.stringify(f.due.from.reminders||[])&&!due.repeat;}
  function eventPlan(s,c,term,ops,id){const all=s.events.filter(t=>eventKey(t)?.startsWith(c.uid+':'));const wanted=occurrences(c,term);const folder=ensureFolder(s,'fevents',ops,id);for(const o of wanted){const matches=all.filter(t=>eventKey(t)===o.key);const f=eventFields(o,term);if(matches.length){if(!sameFields(matches[0],f))ops.push({op:'task.update',id:matches[0].id,...f});for(const dup of matches.slice(1))ops.push({op:'task.delete',id:dup.id});}else ops.push({op:'task.create',id:id(),folder_id:folder,...f});}const wantedKeys=new Set(wanted.map(o=>o.key));for(const old of all)if(!wantedKeys.has(eventKey(old)))ops.push({op:'task.delete',id:old.id});}
  function coursePlan(s,c,term,id){const ops=[];saveMeta(s,c,ops,id);eventPlan(s,c,term,ops,id);return ops;}
  function deleteCoursePlan(s,c){return [{op:'task.delete',id:c.taskId},...s.events.filter(t=>eventKey(t)?.startsWith(c.uid+':')).map(t=>({op:'task.delete',id:t.id}))];}
  function assignmentPlan(s,v,id){const title=line(v.name);if(!title||title.length>100)issue('taskName');if(!validDate(v.date)||v.time&&!timeValid(v.time))issue('taskDate');if(!int(v.remind,-1,43200))issue('reminder');const ops=[];const folder=ensureFolder(s,'fwork',ops,id);const taskId=id();const due={date:v.date,...(v.time?{time:v.time}:{}),...(Number(v.remind)>=0?{reminders:v.time?[{before:Number(v.remind)}]:[{days:0,time:'09:00'}]}:{})};ops.push({op:'task.create',id:taskId,title,folder_id:folder,description:scalar(v.note).slice(0,4000),due});return {ops,taskId};}
  return {FOLDER,colorList,dateString,parseDate,validDate,plusDays,daysBetween,monday,nowDate,weekOf,inWeek,minutes,timeValid,normalizeTerm,normalizeCourse,parseWeeks,selectedWeeks,occurrence,occurrences,allEvents,sortEvents,conflicts,state,saveMeta,eventPlan,coursePlan,deleteCoursePlan,assignmentPlan,eventKey};
})();
if(typeof module!=='undefined'&&module.exports)module.exports=CB;
