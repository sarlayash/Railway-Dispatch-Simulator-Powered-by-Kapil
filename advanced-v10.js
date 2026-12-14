'use strict';
(() => {
 const missions=[
  {city:'Pune',name:'Signal Control',code:'PUNE',points:150,base:911,rows:[[3,8],[3,10]]},
  {city:'Nagpur',name:'Predict the Peak',code:'NGP',points:200,base:921,rows:[[0,6],[2,9],[4,11],[6,14],[9,15],[13,19]]},
  {city:'Hyderabad',name:'Dispatch Exam',code:'HYB',points:250,base:931,rows:[[0,8],[1,10],[3,12],[5,13],[8,16],[12,18],[17,22]]}
 ];
 const panel=get('advancedPanel'),yard=get('advancedYard'),pen=yard.getContext('2d');
 const invite=get('advancedInvite'),board=get('announcementBoard');
 let visible=false,projection=false,revealed=false,state=null,timer,runToken=0,inviteTimer,frame;
 const progress=()=>profile?.advanced;
 const idOf=i=>i<0?'KR-900':'KR-'+(missions[state.index].base+i);
 const direction=i=>i%2===0?1:-1;
 const earned=()=>missions.reduce((xp,m,i)=>xp+(progress()?.done.includes(i)?m.points:0),0);
 function halt(){
  clearTimeout(timer);runToken++;
  if(state)state.running=false;
  get('advancedRun').textContent='Run timetable';
 }
 function sync(view){
  const wanted=view==='advanced'&&!!progress();
  if(visible&&!wanted){
   halt();cancelAnimationFrame(frame);stopStationAudio();get('beginnerBoardAnchor').after(board);
  }
  visible=wanted;panel.hidden=!wanted;
  get('advancedLauncher').hidden=!progress()||wanted||view==='intro';
  if(wanted)get('advancedBoardSlot').append(board);
 }
 function offer(){
  const learner=profile;
  if(!learner?.alighted||learner.done.length!==5||learner.advanced)return;
  learner.advanced={done:[],completedAt:null};save();
  sync('journey');
  clearTimeout(inviteTimer);
  inviteTimer=setTimeout(()=>{
   if(profile===learner&&!invite.open&&!visible)invite.showModal();
  },380);
 }
 function start(){
  const data=progress();if(!data)return;
  stop();stopStationAudio();showView('advanced');
  visitMission(Math.min(data.done.length,missions.length-1));frame=requestAnimationFrame(draw);
 }
 get('advancedAccept').onclick=()=>{invite.close();start()};
 get('advancedLauncher').onclick=start;
 get('advancedExit').onclick=()=>showWelcome();
 window.advancedTrack={sync,offer};

 function earliestPeak(rows){
  let total=0,peak=0,time=0;
  for(const e of schedule(rows)){
   total+=e.delta;
   if(total>peak){peak=total;time=e.m}
  }
  return {peak,time};
 }
 function examRows(rows){
  const seed=Array.from(name.toLowerCase()).reduce((sum,ch)=>sum+ch.codePointAt(0),0);
  const shift=seed%8;
  return rows.map(([arrival,departure],i)=>[arrival+shift,departure+shift+(i===0&&seed%2===0?1:0)]);
 }
 function syncProgress(){
  const data=progress();
  get('advancedXP').textContent=earned()+' / 600 ADVANCED XP';
  const completed=data.done.length===missions.length;
  const assessed=!!window.railAssessment?.passed?.('advanced');
  get('advancedCertificate').hidden=!completed||!assessed;
  get('advancedAssessment').hidden=!completed||assessed;
  get('shareDispatch').hidden=!completed;
  get('advancedFinalCheck').hidden=state.index!==2||!data.capacityProven||data.done.includes(2);
  get('advancedNav').replaceChildren(...missions.map((m,i)=>{
   const button=document.createElement('button');
   button.textContent=m.city+(data.done.includes(i)?' ✓':'');
   button.disabled=i>0&&!data.done.includes(i-1);
   if(i===state.index)button.setAttribute('aria-current','step');
   button.onclick=()=>visitMission(i);return button;
  }));
  get('advancedNext').hidden=!data.done.includes(state.index)||state.index===missions.length-1;
  if(state.index<missions.length-1)get('advancedNext').textContent='Continue to '+missions[state.index+1].city;
 }
 function award(){
  const data=progress(),index=state.index;
  if(!data.done.includes(index)){
   data.done.push(index);
   if(data.done.length===missions.length)data.completedAt=new Date().toISOString();
   save();
  }
  syncProgress();
 }
 function announceStatus(text,issue=false){
  const area=get('advancedStatus');
  area.textContent=text;area.classList.toggle('advancedIssue',issue);
 }
 function feedback(text,issue=false){
  const area=get('advancedFeedback');
  area.textContent=text;area.classList.toggle('advancedIssue',issue);
 }
 function visitMission(index){
  loadMission(index);window.learning.checkHalt(index+5,()=>{},showWelcome);
 }
 function loadMission(index){
  halt();stopStationAudio();revealed=false;
  const mission=missions[index],rows=index===2?examRows(mission.rows):mission.rows;
  state={index,rows,events:schedule(rows),target:earliestPeak(rows),locked:false,finished:false,trial:false,running:false,trace:[],cursor:0,clock:0,active:new Map(),moves:[],dispatchIndex:0,peak:0,limit:platformLimit,blocked:null};
  get('advancedTitle').textContent=mission.city+' · '+mission.name;
  get('advancedRoute').replaceChildren(...['Mumbai',...missions.map(m=>m.city)].map((city,i)=>{
   const stop=document.createElement('li');stop.textContent=city;
   if(i===index+1)stop.setAttribute('aria-current','step');
   return stop;
  }));
  get('advancedDispatch').hidden=index!==0;
  get('advancedSweep').hidden=index===0;
  get('advancedSimControls').hidden=true;
  get('advancedTrial').hidden=true;
  get('nagpurWalk').hidden=get('nagpurResult').hidden=index!==1;
  get('nagpurResult').textContent='Show worked example';
  get('hyderabadHint').hidden=get('hyderabadExample').hidden=index!==2;
  get('hyderabadConflict').hidden=get('hyderabadHelp').hidden=true;
  if(index>0)get('advancedPeakTime').replaceChildren(...['',...new Set(rows.map(([arrival])=>hhmm(arrival)))].map(time=>{
   const option=document.createElement('option');option.value=time;option.textContent=time||'Choose a time';return option;
  }));
  get('advancedPeakTime').value='';
  get('advancedCount').value='';get('advancedReason').value='';
  get('advancedReasonLabel').hidden=index!==2;get('advancedReason').required=index===2;
  get('advancedForm').hidden=index===0;
  get('advancedCommit').textContent=index===2?'Submit dispatch plan':'Check prediction';
  get('advancedBrief').textContent=[
   'Two trains approach from opposite ends at 09:03. Platform 2 frees at 09:04. Assign both arrivals a free platform now.',
   'Predict the minimum number of platforms. Add a peak time if you like, then check your answer or walk through the trains. At a tie, arrivals count before departures.',
   'Try a dispatch plan, or use the hint and worked example. Then replay with one fewer platform to find the first train that must wait.'
  ][index];
  get('advancedTimetable').replaceChildren(...rows.map(([a,d],i)=>{
   const row=document.createElement('tr');
   for(const value of [idOf(i),hhmm(a),hhmm(d)]){
    const cell=document.createElement('td');cell.textContent=value;row.append(cell);
   }
   return row;
  }));
  feedback('');syncProgress();
  if(index===0){
   state.active.set(-1,1);state.limit=3;state.clock=3;
   announceStatus('09:03 · P2 occupied until 09:04. Two arrivals approaching.');
   renderDispatch();
  }else announceStatus(index===1?'Make a prediction or open the worked example.':'Timetable held pending your prediction.');
  updateEvidence();get('advancedTitle').focus();
 }
 function renderDispatch(){
  const train=state.dispatchIndex,complete=train===2;
  get('advancedDispatchAsk').textContent=complete?'Both trains have been routed.':idOf(train)+' approaching from the '+(train===0?'left.':'right.');
  get('advancedPicks').replaceChildren(...Array.from({length:3},(_,lane)=>{
   const button=document.createElement('button');
   const occupant=[...state.active].find(([,assigned])=>assigned===lane);
   button.textContent='P'+(lane+1)+' · '+(occupant?'Occupied':'Free');
   if(occupant)button.classList.add('occupied');
   button.disabled=complete;
   button.onclick=()=>dispatch(lane);return button;
  }));
 }
 function warningBoard(hi,en){
  stopStationAudio();
  const messages={hi,en};
  if(sound&&lastAudio?.state==='running'){
   playLocalAnnouncement(6,true,(language,start,audio)=>{
    boardCues.push({message:messages[language],language,start,audio});
   });
  }else{
   const start=performance.now()/1000;
   boardCues.push({message:hi,language:'hi',start},{message:en,language:'en',start:start+1.6});
  }
 }
 function dispatch(lane){
  if(state.dispatchIndex>=2)return;
  const i=state.dispatchIndex,id=idOf(i);
  if([...state.active.values()].includes(lane)){
   announceStatus('Red signal · '+id+' held outside platform '+(lane+1)+'.',true);
   feedback(lane===1?'Platform 2 frees at 09:04. Both trains are arriving at 09:03, so use a free platform now.':'That platform already has a train. Choose the other free platform.',true);
   warningBoard('गाड़ी '+id+' · प्लेटफॉर्म '+(lane+1)+' व्यस्त है','Train '+id+' · Platform '+(lane+1)+' occupied');return;
  }
  if(boardCues.some(cue=>!cue.times))stopStationAudio();state.active.set(i,lane);
  state.moves.push({i,lane,arrival:true,start:performance.now()});
  state.dispatchIndex++;
  announceStatus('Green signal · '+id+' routed to platform '+(lane+1)+'.');
  playStationAudio(id,lane,true,state.rows[i]);
  feedback('Track clear. '+id+' can enter platform '+(lane+1)+'.');
  if(state.dispatchIndex===2){
   award();
   feedback('Both arrivals fit. Three trains overlap at 09:03, including the train already at platform 2. You need three platforms at that moment.');
  }
  renderDispatch();
 }
 function resetRun(trial=false){
  halt();stopStationAudio();
  Object.assign(state,{trial,finished:false,cursor:0,clock:0,active:new Map(),moves:[],trace:[],peak:0,blocked:null,limit:trial?state.target.peak-1:platformLimit});
  revealed=false;
  get('advancedStep').disabled=get('advancedRun').disabled=false;
  get('hyderabadConflict').hidden=!trial;
  announceStatus(trial?'Capacity reduced to '+state.limit+' platforms. Find the first blocked arrival.':'Timetable ready. Step through arrivals and departures.');
  updateEvidence();
 }
 function updateEvidence(){
  const show=state.index>0&&state.cursor>0&&(!projection||revealed);
  get('advancedEvidence').hidden=!show;
  get('advancedReveal').hidden=!projection||revealed||state.cursor===0;
  if(!show)return;
  get('advancedCounters').textContent='Occupied: '+state.active.size+' · Peak so far: '+state.peak+(state.trial?' · Available: '+state.limit:'');
  get('advancedStrip').replaceChildren(...state.trace.map((e,i)=>{
   const item=document.createElement('li');
   item.className=i===state.trace.length-1?'active':'';
   const peak=e.delta>0&&e.m===state.target.time&&e.count===state.target.peak;
   if(peak)item.classList.add('peak');
   item.textContent=hhmm(e.m)+' '+idOf(e.i)+' '+(e.blocked?'HELD':e.delta>0?'IN':'OUT')+(peak?' · PEAK':'');
   return item;
  }));
  const last=state.trace.at(-1);
  const tied=state.events.some(e=>e.m===last.m&&e.delta!==last.delta);
  get('advancedEvidenceNote').textContent=last.blocked
   ?'Every available platform was occupied when this train arrived.'
   :tied?'Same-minute rule: process all arrivals first, then departures at '+hhmm(last.m)+'.'
   :last.delta>0?'An arrival uses one free platform.':'A departure frees its platform for another train.';
 }
 function nagpurPrediction(){
  return {count:selectedCount('advancedCount'),time:get('advancedPeakTime').value};
 }
 function beginNagpur(){
  state.prediction=nagpurPrediction();state.locked=true;
  get('advancedForm').hidden=true;get('advancedSimControls').hidden=false;
  get('nagpurResult').hidden=false;get('nagpurResult').textContent='Show result now';
  resetRun();
 }
 function completeNagpur(){
  revealed=true;updateEvidence();award();
  get('nagpurResult').hidden=true;
  get('advancedForm').hidden=true;
  const {peak,time}=state.target,when=hhmm(time),guess=state.prediction;
  const simultaneous=state.rows.flatMap(([arrival,departure],i)=>arrival<=time&&time<=departure?[idOf(i)]:[]);
  const comparison=guess?.count===peak?'Your platform count was right. ':guess?.count?'You predicted '+guess.count+'. ':'';
  const timeNote=guess?.time&&guess.time!==when?' Your time prediction was '+guess.time+'.':'';
  announceStatus('Timetable complete · First peak '+peak+' at '+when+'.');
  feedback(comparison+'At '+when+', '+simultaneous.join(', ')+' overlap. The arrival is counted before the same-minute departure, so '+peak+' platforms are needed.'+timeNote);
 }
 function finishRun(){
  halt();state.finished=true;
  get('advancedStep').disabled=get('advancedRun').disabled=true;
  if(state.index===1){
   if(projection&&!revealed){
    announceStatus('Timetable complete · ready for the classroom reveal.');
    get('nagpurResult').hidden=false;get('nagpurResult').textContent='Reveal result';
   }else completeNagpur();
  }
 }
 get('nagpurWalk').onclick=()=>{
  beginNagpur();feedback('Follow the trains one event at a time, or select Show result now.');
 };
 get('nagpurResult').onclick=()=>{
  if(state.index!==1)return;
  if(!state.locked)beginNagpur();
  halt();stopStationAudio();revealed=true;
  while(!state.finished&&state.cursor<state.events.length)advance(false);
  if(!get('nagpurResult').hidden)completeNagpur();
 };
 function advance(animate=true){
  if(!state.locked||state.finished||state.cursor>=state.events.length)return;
  const e=state.events[state.cursor++],id=idOf(e.i);
  state.clock=e.m;
  let lane=state.active.get(e.i);
  if(e.delta>0){
   lane=0;while([...state.active.values()].includes(lane))lane++;
   if(lane>=state.limit){
    state.blocked=e;state.finished=true;
    halt();get('advancedStep').disabled=get('advancedRun').disabled=true;
    get('hyderabadConflict').hidden=true;
    state.trace.push({...e,blocked:true});updateEvidence();
    announceStatus(hhmm(e.m)+' · Red signal · '+id+' must wait.',true);
    warningBoard('गाड़ी '+id+' · कोई खाली प्लेटफॉर्म नहीं','Train '+id+' · No free platform');
    feedback('Dispatch limit proven. At '+hhmm(e.m)+', '+state.limit+' platforms are occupied and '+id+' still needs one. Use this evidence to tackle the final timetable.');
    if(!progress().done.includes(2)){
     progress().capacityProven=true;save();syncProgress();
     get('advancedFinalCheck').onclick();
    }
    return;
   }
   state.active.set(e.i,lane);state.peak=Math.max(state.peak,state.active.size);
  }else state.active.delete(e.i);
  state.moves=state.moves.filter(move=>move.i!==e.i);
  state.trace.push({...e,count:state.active.size});
  let doneAt;
  if(animate){
   state.moves.push({i:e.i,lane,arrival:e.delta>0,start:performance.now()});
   announceStatus(hhmm(e.m)+' · '+id+(e.delta>0?' arrives at ':' leaves ')+'platform '+(lane+1)+'.');
   doneAt=playStationAudio(id,lane,e.delta>0,state.rows[e.i]);
   updateEvidence();
  }
  if(state.cursor===state.events.length)finishRun();
  return doneAt;
 }
 async function autoStep(token){
  const doneAt=await advance();
  if(visible&&state.running&&runToken===token){
   const interval=sound&&lastAudio&&doneAt?(doneAt-lastAudio.currentTime)*1000+180:1500;
   timer=setTimeout(()=>autoStep(token),Math.max(1500,interval));
  }
 }
 get('advancedRun').onclick=()=>{
  if(state.running){halt();return}
  state.running=true;get('advancedRun').textContent='Pause';autoStep(++runToken);
 };
 get('advancedStep').onclick=()=>{halt();advance()};
 get('advancedReplay').onclick=()=>{
  resetRun(state.trial);
  if(state.index===1){
   get('advancedForm').hidden=true;get('nagpurResult').hidden=false;
   get('nagpurResult').textContent='Show result now';
  }
  state.running=true;get('advancedRun').textContent='Pause';autoStep(++runToken);
 };
 get('advancedReveal').onclick=()=>{
  revealed=true;updateEvidence();
  if(state.index===1&&state.finished)completeNagpur();
 };
 get('advancedNext').onclick=()=>visitMission(state.index+1);
 get('advancedProjector').onclick=()=>{
  projection=!projection;panel.classList.toggle('advancedProjection',projection);
  get('advancedClassNote').hidden=!projection;
  get('advancedProjector').setAttribute('aria-pressed',String(projection));revealed=false;updateEvidence();
 };
 get('advancedForm').onsubmit=e=>{
  e.preventDefault();
  if(state.locked||state.index===0)return;
  const count=selectedCount('advancedCount'),time=get('advancedPeakTime').value;
  if(state.index===1){
   beginNagpur();get('nagpurResult').onclick();return;
  }
  if(count!==state.target.peak){
   feedback('Count the most trains present together. Show hint gives you a starting point.',true);return;
  }
  if(time&&time!==hhmm(state.target.time)){
   feedback('Your platform count is right. Check the first time that count is reached, or leave the optional time blank.',true);return;
  }
  if(get('advancedReason').value!=='overlap'){
   feedback('Explain why the trains present together need separate platforms and how departures free them.',true);return;
  }
  acceptExamPlan();
 };
 function acceptExamPlan(){
  state.locked=true;get('advancedForm').hidden=true;
  get('hyderabadHint').hidden=get('hyderabadExample').hidden=get('hyderabadHelp').hidden=true;
  get('advancedTrial').hidden=false;get('advancedTrial').focus();
  feedback('Your next step is the replay with '+(state.target.peak-1)+' platforms. See which train has to wait.');
 }
 function examHelp(message){
  const help=get('hyderabadHelp');
  help.textContent=message;help.hidden=false;
 }
 get('hyderabadHint').onclick=()=>{
  const [arrival,departure]=state.rows[0],second=state.rows[1][0];
  examHelp('Start at '+hhmm(arrival)+': '+idOf(0)+' uses one platform. At '+hhmm(second)+', '+idOf(1)+' arrives before the first train leaves at '+hhmm(departure)+', so you need two. Keep a running count. Add arrivals before subtracting departures at the same time.');
 };
 get('hyderabadExample').onclick=()=>{
  const {peak,time}=state.target;
  const trains=state.rows.flatMap(([arrival,departure],i)=>arrival<=time&&time<=departure?[idOf(i)]:[]);
  examHelp('At '+hhmm(time)+', '+trains.join(', ')+' all need a platform. That is the first peak of '+peak+'. Each overlapping train needs its own platform. After a departure, another train can use the free platform.');
  get('advancedCount').value=peak;get('advancedPeakTime').value=hhmm(time);
  get('advancedReason').value='overlap';acceptExamPlan();
 };
 get('hyderabadConflict').onclick=()=>{
  halt();stopStationAudio();revealed=true;
  while(!state.finished&&state.cursor<state.events.length)advance(false);
 };
 get('advancedTrial').onclick=()=>{
  get('advancedTrial').hidden=true;get('advancedForm').hidden=true;
  get('hyderabadHint').hidden=get('hyderabadExample').hidden=true;
  get('advancedSimControls').hidden=false;resetRun(true);
  feedback('Notice which arrival exhausts the available platforms.');
  state.running=true;get('advancedRun').textContent='Pause';autoStep(++runToken);
 };
 function rect(x,y,w,h,fill){pen.fillStyle=fill;pen.fillRect(x,y,w,h)}
 function line(x,y,a,b,stroke,width=1){pen.strokeStyle=stroke;pen.lineWidth=width;pen.beginPath();pen.moveTo(x,y);pen.lineTo(a,b);pen.stroke()}
 function circle(x,y,r,fill){pen.fillStyle=fill;pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill()}
 function text(value,x,y,fill,size){pen.fillStyle=fill;pen.font='bold '+size+'px monospace';pen.fillText(value,x,y)}
 function drawTrain(i,lane,x){
  renderRollingStock(pen,i,x,94+lane*41,direction(i),idOf(i),2);
 }
 function draw(now){
  if(!visible||!state)return;
  const city=missions[state.index];
  if(use3D){
   const trains=[...state.active].filter(([i])=>!state.moves.some(m=>m.i===i)).map(([i,lane])=>({i,lane,x:380,dir:direction(i),id:idOf(i),count:2}));
   for(const move of state.moves){
    const t=reduced?1:Math.min(1,(now-move.start)/950),dir=direction(move.i);
    const edge=move.arrival?(dir>0?-210:968):(dir>0?968:-210);
    const x=move.arrival?edge+(380-edge)*(1-(1-t)**3):380+(edge-380)*t*t;
    trains.push({i:move.i,lane:move.lane,x,dir,id:idOf(move.i),count:2});
   }
   state.moves=state.moves.filter(m=>!reduced&&now-m.start<950);
   if(state.index===0){
    for(let i=state.dispatchIndex;i<2;i++)trains.push({i,lane:i===0?0:2,x:i===0?-132:892,dir:direction(i),id:idOf(i),count:2});
   }else if(state.blocked){
    const i=state.blocked.i,dir=direction(i);
    trains.push({i,lane:0,x:dir>0?-132:892,dir,id:idOf(i),count:2});
   }
   window.rail3D.draw(yard,{code:city.code,title:city.city,tracks:state.limit,trains,occupied:[...state.active.values()],night:conditions.night,now,storm:conditions.rain||conditions.clouds,still:reduced});
   frame=requestAnimationFrame(draw);return;
  }
  const {night,rain,clouds}=conditions;
  rect(0,0,960,350,night?'#1d2b34':'#475950');
  window.rail3D.sky(pen,960,90,night);
  window.rail3D.birds(pen,960,76,now,night,rain||clouds,reduced);
  rect(0,69,960,21,night?'#263845':'#536f62');
  rect(260,28,440,40,'#223b38');text(city.code+'  ·  '+city.city.toUpperCase(),280,54,'#f3cc8c',22);
  text(hhmm(state.clock),792,53,'#ffd78f',23);
  for(let lane=0;lane<state.limit;lane++){
   const y=106+lane*41,used=[...state.active.values()].includes(lane);
   rect(0,y-9,960,25,'#303733');
   for(let x=0;x<960;x+=18)rect(x,y-6,4,20,'#625a49');
   line(0,y-3,960,y-3,'#909a91',2);line(0,y+10,960,y+10,'#909a91',2);
   rect(90,y+15,780,13,night?'#515b55':'#9b9e8a');rect(90,y+15,780,2,'#d3b673');
   if(night)for(const x of [116,322,533,748,851])window.rail3D.platformLight(pen,x,y+21,62,11,5);
   rect(237,y+17,31,10,'#314844');text('P'+(lane+1),241,y+25,'#ffe2ab',9);
   for(const x of [55,902])circle(x,y+3,5,used?'#ff8a68':'#68d4a0');
  }
  for(const [i,lane] of state.active)if(!state.moves.some(m=>m.i===i))drawTrain(i,lane,380);
  for(const move of state.moves){
   const t=reduced?1:Math.min(1,(now-move.start)/950),dir=direction(move.i);
   const edge=move.arrival?(dir>0?-210:968):(dir>0?968:-210);
   const x=move.arrival?edge+(380-edge)*(1-(1-t)**3):380+(edge-380)*t*t;
   drawTrain(move.i,move.lane,x);
  }
  state.moves=state.moves.filter(m=>!reduced&&now-m.start<950);
  if(state.index===0){
   for(let i=state.dispatchIndex;i<2;i++)drawTrain(i,i===0?0:2,i===0?-132:892);
  }else if(state.blocked)drawTrain(state.blocked.i,0,direction(state.blocked.i)>0?-132:892);
  frame=requestAnimationFrame(draw);
 }
 get('advancedFinalCheck').onclick=()=>window.learning.finalCheck(award);
 get('advancedAssessment').onclick=()=>window.railAssessment.open('advanced',syncProgress);
 get('advancedCertificate').onclick=()=>{
  const result=window.railAssessment.passed('advanced');if(!result)return;
  downloadDispatchCertificate({learner:name,advanced:true,result});
 };
})();

