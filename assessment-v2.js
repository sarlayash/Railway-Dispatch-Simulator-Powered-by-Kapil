'use strict';
(() => {
 const banks={
  beginner:[
   {prompt:'Services A (09:00–09:05), B (09:06–09:10), and C (09:08–09:12) visit a station. What is the minimum platform count?',choices:['1','2','3','4'],key:1,why:'B and C overlap. Once A departs, one of them can use its former platform.'},
   {prompt:'What does one timetable event with a change of −1 represent?',choices:['A train moves to platform 1','An arrival is delayed by a minute','A train has left and released a platform','A platform stays occupied'],key:2,why:'Each departure reduces the count of trains needing a platform by one.'},
   {prompt:'Four trains occupy the station at 10:20. The count is never higher at any other time. What is the minimum?',choices:['4 platforms','3 platforms','5 platforms','The total number of trains on the timetable'],key:0,why:'The maximum simultaneous occupancy is both necessary and sufficient when platforms are interchangeable.'},
   {prompt:'Three trains all arrive at 09:02. Their departures are at 09:04, 09:07, and 09:12. How many platforms are required?',choices:['1','2','It depends on which train comes from the left','3'],key:3,why:'All three trains need a platform immediately at 09:02.'},
   {prompt:'Two trains follow exactly the same timetable under opposite approach directions. Which change would reduce the peak from two to one?',choices:['Swap their platform labels','Reschedule one stop to start after the other train leaves','Display the trains in reverse order','Send both trains from the left'],key:1,why:'The stop intervals must stop overlapping. Directions and labels do not change capacity.'},
   {prompt:'A train arrives at 09:00 and leaves at 09:30. Three short stops at 09:02–09:06, 09:10–09:14, and 09:17–09:20 occur during that stay. What is the minimum?',choices:['4','3','2','1'],key:2,why:'The long-stay train needs one platform, and the three short services can share a second.'},
   {prompt:'Platform 1 is free, platform 2 has a train, and no other platforms exist. What happens to occupancy if one train arrives now and nobody departs?',choices:['It stays at one','It drops to zero','The arrival must wait','It rises to two'],key:3,why:'The arrival enters platform 1, adding one train to the station.'},
   {prompt:'Which pair of values from each timetable row is sufficient to compute the minimum platform count?',choices:['Arrival time and departure time','Train number and platform number','Arrival time and approach direction','Departure time and destination'],key:0,why:'Those two times define when a train starts and stops occupying a platform.'},
   {prompt:'With no trains scheduled, what minimum does the timetable calculation return?',choices:['1','0','It returns the last platform used','It returns the physical number of platforms'],key:1,why:'An empty timetable has zero occupancy throughout.'},
   {prompt:'After the final scheduled departure, all trains have been served. Which occupancy confirms that every platform has been released?',choices:['The highest occupancy reached','One','Zero','The number of arrivals'],key:2,why:'Every arrival has been matched by a departure, so no train remains at a platform.'}
  ],
  advanced:[
   {prompt:'At 10:15 two trains already occupy platforms. Two more arrive, and one of the original trains departs at 10:15. What peak does this minute require under the game rule?',choices:['3','2','4','5'],key:2,why:'Starting from two, process both arrivals before the departure. The count reaches four.'},
   {prompt:'A occupies 09:00–09:08, B 09:02–09:11, C 09:06–09:12, and D 09:08–09:14. With only three platforms, which arrival first waits?',choices:['A','B','C','D'],key:3,why:'D arrives at 09:08 before A releases its platform, so A, B, and C still occupy all three.'},
   {prompt:'Immediately before 09:12, three platforms are occupied. At 09:12 one more train arrives and two depart. What is the occupancy after every event that minute?',choices:['2','4','1','3'],key:0,why:'The count moves from three to four, then drops to three and finally two.'},
   {prompt:'The trace first hits a peak of five at 09:10, drops to four, then returns to five at 09:18. What should you report as the first peak time?',choices:['09:18','09:10','09:14','Either time is the first peak'],key:1,why:'The first peak is the earliest moment at which the overall maximum is reached.'},
   {prompt:'At capacity five there are no queues. With capacity four, the first queue forms when a fifth train needs a platform. What does that replay establish?',choices:['Four could work by reordering platform labels','A queue proves a sixth platform is needed','Five suffices and four is insufficient','The replay only proves the timetable was entered incorrectly'],key:2,why:'The successful run establishes sufficiency, and the blocked fifth train establishes necessity.'},
   {prompt:'The arrivals and departures are each already sorted. How can you find the peak without tracking train IDs?',choices:['Merge the two lists in time order with two pointers and a running count','Read only the arrivals and count them','Compare the first arrival with the last departure','Process the entire departure list before arrivals'],key:0,why:'A two-pointer sweep visits each time once, adding arrivals and subtracting departures, with arrivals first at ties.'},
   {prompt:'On a timeline, a platform is occupied by a service that arrives and departs at 09:06. A second service starts at 09:06. How many platforms are needed at that minute in this simulator?',choices:['0','1','3','2'],key:3,why:'The same-minute rule processes both arrivals before the first service departs.'},
   {prompt:'With the same timetable, you increase capacity from four to five. What can happen to the first blocked arrival?',choices:['It must move earlier','It moves to a later arrival in the event order, or disappears','It must move exactly one minute later','It must stay at the same arrival'],key:1,why:'The extra platform admits the first train that previously waited. A later arrival may still have to wait, even at the same clock time.'},
   {prompt:'You find a departure whose recorded time is earlier than its own arrival. What should a dispatcher do before using that timetable?',choices:['Sort it and trust the result','Discard all departures','Correct or reject that row as invalid','Count it as a second arrival'],key:2,why:'A service cannot release a platform before occupying it. The input must be corrected before computing the peak.'},
   {prompt:'A new approach restriction prevents some trains from using certain platforms. Does a peak of four alone guarantee that four physical platforms suffice?',choices:['No. You also need a feasible assignment under the restrictions.','Yes. Restrictions cannot affect assignments.','Yes, if all arrivals are processed before all departures.','Yes, if the trains have unique IDs.'],key:0,why:'The overlap count is still a lower bound, but restricted platform eligibility can prevent a feasible assignment.'}
  ]
 };
 const dialog=get('finalAssessmentDialog'),form=get('assessmentForm');
 const passMark=9;
 let attempt=null;
 function eligible(track){
  if(track==='beginner')return profile?.done.length===5&&profile.alighted;
  if(track==='advanced')return profile?.advanced?.done.length===3;
  return false;
 }
 function passed(track){
  const record=profile?.assessments?.[track];
  return eligible(track)&&Number.isInteger(record?.score)&&record.score>=passMark&&record.score<=10&&
   typeof record.issuedAt==='string'&&Number.isFinite(Date.parse(record.issuedAt))?record:null;
 }
 function open(track,onPass){
  if(!eligible(track)||passed(track)||dialog.open)return;
  attempt={track,owner:profile,index:0,answers:Array(banks[track].length).fill(null),onPass,finished:false};
  get('assessmentTitle').textContent=(track==='advanced'?'Advanced':'Beginner')+' final assessment';
  get('assessmentResult').hidden=true;
  get('assessmentReview').replaceChildren();
  get('assessmentRetry').hidden=true;
  form.hidden=false;
  dialog.showModal();render();
 }
 function render(){
  const questions=banks[attempt.track],card=questions[attempt.index];
  const progress=get('assessmentProgress');
  progress.textContent='Question '+(attempt.index+1)+' of '+questions.length;
  get('assessmentQuestion').textContent=card.prompt;
  get('assessmentChoices').replaceChildren(...card.choices.map((choice,i)=>{
   const label=document.createElement('label'),input=document.createElement('input'),text=document.createElement('span');
   input.type='radio';input.name='assessmentChoice';input.required=true;input.value=String(i);
   input.checked=attempt.answers[attempt.index]===i;
   input.onchange=()=>{attempt.answers[attempt.index]=i};
   text.textContent=choice;label.append(input,text);return label;
  }));
  get('assessmentBack').disabled=attempt.index===0;
  get('assessmentNext').textContent=attempt.index===questions.length-1?'Submit assessment':'Next question';
  progress.focus();
 }
 function finish(){
  const {track,answers,onPass}=attempt,questions=banks[track];
  attempt.finished=true;
  const score=questions.reduce((sum,card,i)=>sum+(answers[i]===card.key?1:0),0);
  const pass=score>=passMark;
  form.hidden=true;
  get('assessmentResult').hidden=false;
  const summary=get('assessmentScore');
  summary.textContent=score+' / '+questions.length+' ('+score*10+'%). '+(pass?'Passed. Your certificate is ready.':'A score of 9 / 10 is required. Review the feedback and try again.');
  get('assessmentReview').replaceChildren(...questions.flatMap((card,i)=>{
   if(answers[i]===card.key)return [];
   const item=document.createElement('li');
   item.textContent='Question '+(i+1)+' · '+card.prompt+' The correct answer is '+card.choices[card.key]+'. '+card.why;
   return [item];
  }));
  get('assessmentRetry').hidden=pass;
  if(pass){
   (profile.assessments??={})[track]={score,issuedAt:new Date().toISOString()};
   save();onPass();
  }
  summary.focus();
 }
 form.onsubmit=event=>{
  event.preventDefault();
  if(!attempt||attempt.finished||attempt.owner!==profile||!eligible(attempt.track))return;
  if(attempt.answers[attempt.index]===null)return;
  if(attempt.index<banks[attempt.track].length-1){attempt.index++;render();return}
  const unanswered=attempt.answers.indexOf(null);
  if(unanswered>=0){attempt.index=unanswered;render();return}
  finish();
 };
 get('assessmentBack').onclick=()=>{if(attempt&&!attempt.finished&&attempt.index>0){attempt.index--;render()}};
 get('assessmentRetry').onclick=()=>{
  if(!attempt?.finished||attempt.owner!==profile||passed(attempt.track))return;
  const {track,onPass}=attempt;
  dialog.close();open(track,onPass);
 };
 get('assessmentClose').onclick=()=>{attempt=null;dialog.close()};
 dialog.addEventListener('cancel',()=>{attempt=null});
 window.railAssessment={open,passed};
})();

