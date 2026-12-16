'use strict';

window.railCertificate = (() => {
 const base = 'https://sarlayash.github.io/Railway-Dispatch-Simulator-Powered-by-Kapil/';
 const prefix = 'rail-certificate-v1:';
 function read(id){
  try{return localStorage.getItem(prefix+id)}catch{return null}
 }
 function encode(record){
  const bytes=new TextEncoder().encode(JSON.stringify(record));
  return btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
 }
 function decode(token){
  if(!/^[A-Za-z0-9_-]{1,850}$/.test(token))return null;
  try{
   const bytes=Uint8Array.from(atob(token.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));
   const record=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
   const {id,learner,track,score,date}=record;
   if(!/^[a-f0-9]{24}$/.test(id)||typeof learner!=='string'||!learner.trim()||learner.length>60||
      !['beginner','advanced'].includes(track)||![9,10].includes(score)||
      typeof date!=='string'||!Number.isFinite(Date.parse(date)))return null;
   return {id,learner,track,score,date};
  }catch{return null}
 }
 function prepare(learner,advanced,result){
  const track=advanced?'advanced':'beginner';
  const tuple=JSON.stringify([learner,track,result.score,result.issuedAt]);
  const lookup=prefix+'issue:'+tuple;
  let id;
  try{id=localStorage.getItem(lookup)}catch{}
  if(!id)id=Array.from(crypto.getRandomValues(new Uint8Array(12)),byte=>byte.toString(16).padStart(2,'0')).join('');
  const record={id,learner,track,score:result.score,date:result.issuedAt};
  const token=encode(record);
  const qr=qrcode(0,'M');
  qr.addData(base+'?verify=1#certificate='+token,'Byte');
  qr.make();
  return {record,qr,remember(){
   try{
    localStorage.setItem(prefix+id,token);
    localStorage.setItem(lookup,id);
   }catch{}
  }};
 }
 function draw(context,certificate){
  const {qr}=certificate;
  const count=qr.getModuleCount();
  const unit=Math.floor(300/(count+8));
  const extent=(count+8)*unit,x=1498-extent,y=43;
  context.fillStyle='#fff';
  context.fillRect(x,y,extent,extent);
  context.fillStyle='#111';
  for(let row=0;row<count;row++)for(let col=0;col<count;col++){
   if(qr.isDark(row,col))context.fillRect(x+(col+4)*unit,y+(row+4)*unit,unit,unit);
  }
 }
 function showVerification(){
  const token=new URLSearchParams(location.hash.slice(1)).get('certificate');
  if(token===null)return false;
  const dialog=document.getElementById('certificateVerificationDialog');
  const status=document.getElementById('certificateVerificationStatus');
  const fields=document.getElementById('certificateVerificationDetails');
  const record=decode(token);
  const stored=record&&read(record.id);
  fields.hidden=!record;
  status.textContent=!record?'This QR code does not contain a valid Rail Command India certificate record.':
   stored===token?'Verified against the issue record saved in this browser.':
   stored?'The QR details differ from the issue record saved in this browser.':
   'Certificate details only. This browser has no matching issue record.';
  if(record){
   document.getElementById('certificateVerifiedName').textContent=record.learner;
   document.getElementById('certificateVerifiedTrack').textContent=record.track==='advanced'?'Advanced Track':'Beginner Track';
   document.getElementById('certificateVerifiedScore').textContent=record.score+' / 10';
   document.getElementById('certificateVerifiedDate').textContent=new Date(record.date).toLocaleString();
   document.getElementById('certificateVerifiedId').textContent=record.id;
  }
  if(!dialog.open)dialog.showModal();
  return true;
 }
 document.getElementById('certificateVerificationDialog').addEventListener('cancel',event=>event.preventDefault());
 window.addEventListener('hashchange',()=>{
  if(document.getElementById('certificateVerificationDialog').open)showVerification();
 });
 return {prepare,draw,showVerification};
})();
