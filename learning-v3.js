'use strict';
(() => {
 const haltQuestions=[
  {
   question:'One train arrives and five platforms are free. How many platforms does that train need?',
   choices:['Five, because all five are free','One, and it can use any free platform','Two, one for arrival and one for departure'],
   correct:1,why:'A train occupies one platform during its stop. Any of the five free platforms can serve it.'
  },{
   question:'Train A leaves at 09:04. Train B arrives at 09:05. Can they use the same platform?',
   choices:['Yes, the platform is free before B arrives','No, two trains always need two platforms','Only if B comes from the same direction'],
   correct:0,why:'The stops do not overlap. A departure frees the platform for the next train.'
  },{
   question:'One train arrives at the exact minute another departs. Which event counts first in this simulator?',
   choices:['The departure','The train with the smaller number','The arrival'],
   correct:2,why:'At a tie, the simulator counts arrivals first. The departing train is still occupying its platform when the arrival is counted.'
  },{
   question:'At Howrah, what determines the minimum number of platforms for the timetable?',
   choices:['The largest number of trains at the station together','The number of trains that visit throughout the day','The number of trains that depart before noon'],
   correct:0,why:'At the peak, every train present needs a separate platform. Earlier and later trains can reuse them.'
  },{
   question:'Why can a dispatcher assign an arriving train to the first free platform?',
   choices:['The platform number determines the peak','Any free platform works, and departures make it reusable','The first platform is always empty'],
   correct:1,why:'Any free platform can serve the arrival. The peak number of overlapping trains gives the minimum because those trains all need a platform together.'
  }
 ];
 haltQuestions.push(
  {station:'Pune',question:'A platform frees at 09:04. Can a train arriving at 09:03 use it immediately?',choices:['Yes, it frees within a minute','No, it is still occupied at 09:03','Yes, if the train enters from the other side'],correct:1,why:'Check availability at the arrival time. A platform that frees later cannot serve this arrival immediately.'},
  {station:'Nagpur',question:'Three platforms are occupied. A train departs, then another arrives. How many are occupied after both events?',choices:['Two','Four','Three'],correct:2,why:'The departure reduces occupancy to two. The arrival brings it back to three by using a free platform.'},
  {station:'Hyderabad',question:'Three trains arrive or remain at the station together, but only two platforms are available. What happens?',choices:['At least one train must wait','All three can enter if they travel in different directions','The order of the platforms makes a third one available'],correct:0,why:'Each train present needs its own platform. With fewer platforms than overlapping trains, at least one is held.'}
 );
 const quick=get('quickDialog'),halt=get('haltQuiz'),fresh=get('freshDispatch'),share=get('shareDialog');
 let quickState='',quickStart=0,quiz=null,finish=null,freshAnswered=false;
 const rows=[[0,7],[2,12],[4,9],[7,15],[13,19]];
 const sharingUrl=()=>{
  const url=new URL(location.href);url.search='';url.hash='';url.searchParams.set('challenge','timetable');return url.href;
 };
 function drawQuick(now){
  if(!quick.open)return;
  const go=quickState==='green',t=Math.max(0,Math.min(1,(now-quickStart)/1150));
  const x=go?(reduced?350:-90+440*(1-(1-t)**3)):quickState==='red'?-55:-132;
  window.rail3D.draw(get('quickYard'),{
   code:'NDLS',title:'New Delhi · Training bay',tracks:2,occupied:go?[0,1]:[0],
   trains:[{i:0,x:365,lane:0,dir:1,id:'KR-101',count:2},{i:1,x,lane:go?1:0,dir:1,id:'KR-102',count:2}]
  });
  requestAnimationFrame(drawQuick);
 }
 function quickFeedback(message,kind){
  const box=get('quickFeedback');box.textContent=message;box.className='notice '+kind;
 }
 get('quickDispatch').onclick=()=>{
  quickState='';get('quickTicket').hidden=true;get('quickP1').disabled=get('quickP2').disabled=false;
  quickFeedback('Pick a platform to set the signal.','');quick.showModal();requestAnimationFrame(drawQuick);
 };
 get('quickP1').onclick=()=>{
  quickState='red';quickFeedback('Red signal. Platform 1 is still occupied at 09:03. Try the platform that is free now.','bad');
 };
 get('quickP2').onclick=()=>{
  quickState='green';quickStart=performance.now();
  quickFeedback('Green signal. Platform 2 is free at 09:03, so the train can enter now.','good');
  get('quickP1').disabled=get('quickP2').disabled=true;get('quickTicket').hidden=false;
 };
 get('quickTicket').onclick=()=>{quick.close();gate()};

 function showResume(){
  const button=get('resumeJourney');
  const next=scenarios.findIndex((_,i)=>!profile.done.includes(i));
  button.hidden=next<0&&!!profile.alighted;
  button.textContent=next<0?'Resume at Mumbai':next===0?'Start at New Delhi':'Resume at '+stops[next].city;
  button.onclick=()=>openJourney(next<0?4:next,next<0);
 }
 function checkHalt(index,continueToLevel,onBack=null){
  if(profile.halts?.includes(index)){continueToLevel();return}
  const card=haltQuestions[index];
  quiz={index,continueToLevel,owner:profile,passed:false,onBack};
  get('haltContinue').textContent=onBack?'Continue to dispatch':'Enter junction';
  get('haltStation').textContent=(card.station||stops[index].name)+' · Arrival check';
  get('haltQuestion').textContent=card.question;
  get('haltChoices').replaceChildren(...card.choices.map((choice,i)=>{
   const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
   input.type='radio';input.name='haltAnswer';input.value=i;input.required=true;text.textContent=choice;
   label.append(input,text);return label;
  }));
  get('haltCheck').hidden=false;get('haltContinue').hidden=true;
  get('haltFeedback').className='notice';get('haltFeedback').textContent='';
  halt.showModal();
 }
 function backFromHalt(){
  const current=quiz;quiz=null;halt.close();
  if(current?.owner===profile)current.onBack?.();
 }
 get('haltBack').onclick=backFromHalt;
 halt.addEventListener('cancel',e=>{e.preventDefault();backFromHalt()});
 get('haltForm').onsubmit=e=>{
  e.preventDefault();if(!quiz||quiz.owner!==profile||quiz.passed)return;
  const selected=get('haltChoices').querySelector('input:checked');
  if(!selected)return;
  const card=haltQuestions[quiz.index],correct=Number(selected.value)===card.correct;
  const feedback=get('haltFeedback');feedback.className='notice '+(correct?'good':'bad');
  feedback.textContent=(correct?'Correct. ':'Try again. ')+card.why;
  if(!correct)return;
  quiz.passed=true;
  for(const input of get('haltChoices').querySelectorAll('input'))input.disabled=true;
  profile.halts??=[];
  if(!profile.halts.includes(quiz.index)){profile.halts.push(quiz.index);save()}
  get('haltCheck').hidden=true;get('haltContinue').hidden=false;get('haltContinue').focus();
 };
 get('haltContinue').onclick=()=>{
  if(!quiz?.passed||quiz.owner!==profile)return;
  const next=quiz.continueToLevel;quiz=null;halt.close();next();
 };

 function finalCheck(onPass=null){
  finish=onPass;freshAnswered=false;
  get('freshTitle').textContent=finish?'One last dispatch check':'A new timetable';
  get('freshForm').hidden=false;get('freshCount').value='';get('freshReason').value='';
  get('freshFinish').hidden=true;get('freshFeedback').className='notice';get('freshFeedback').textContent='';
  get('freshRows').replaceChildren(...rows.map(([a,d],i)=>{
   const row=document.createElement('tr');
   for(const value of ['KR-'+(971+i),hhmm(a),hhmm(d)]){
    const cell=document.createElement('td');cell.textContent=value;row.append(cell);
   }
   return row;
  }));
  fresh.showModal();
 }
 get('freshHint').onclick=()=>{
  get('freshFeedback').textContent='Look at 09:07. Train KR-974 arrives at the same minute that KR-971 departs. Count the arrival before subtracting that departure.';
 };
 get('freshForm').onsubmit=e=>{
  e.preventDefault();
  if(!fresh.open||freshAnswered)return;
  const value=selectedCount('freshCount');
  const feedback=get('freshFeedback');
  feedback.className='notice bad';
  if(value!==minimum(rows)){
   feedback.textContent='Count which trains are still present when KR-974 arrives. Use the hint to find the peak.';
   get('freshCount').focus();return;
  }
  if(get('freshReason').value!=='reuse'){
   feedback.textContent='Your count is correct. Choose the reason that explains overlap and platform reuse.';
   get('freshReason').focus();return;
  }
  feedback.className='notice good';
  freshAnswered=true;get('freshForm').hidden=true;get('freshFinish').hidden=false;
  get('freshFeedback').textContent='Correct. Four trains overlap at 09:07 before KR-971 departs. After each departure, another train can reuse the free platform.';
  get('freshFinish').focus();
 };
 get('freshFinish').onclick=()=>{
  if(!fresh.open||!freshAnswered)return;
  const award=finish;finish=null;freshAnswered=false;fresh.close();award?.();
 };
 get('freshClose').onclick=()=>{finish=null;fresh.close()};
 fresh.addEventListener('cancel',()=>{finish=null});
 get('shareDispatch').onclick=()=>{
  get('shareUrl').value=sharingUrl();get('shareFeedback').textContent='';share.showModal();
 };
 get('copyDispatch').onclick=async()=>{
  try{
   await navigator.clipboard.writeText(get('shareUrl').value);
   get('shareFeedback').textContent='Link copied.';
  }catch{
   get('shareUrl').select();get('shareFeedback').textContent='Use your device’s Copy command to copy the selected link.';
  }
 };
 window.learning={showResume,checkHalt,finalCheck};
 if(location.protocol!=='file:'&&new URLSearchParams(location.search).get('challenge')==='timetable'){
  if(deviceMode)finalCheck();
  else document.addEventListener('rail-device-ready',()=>finalCheck(),{once:true});
 }
})();

