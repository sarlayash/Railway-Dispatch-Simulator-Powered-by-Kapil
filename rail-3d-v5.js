'use strict';
(() => {
 const palettes={
  NDLS:['#9c6c4e','#573c33'],SBC:['#ad9974','#506e65'],MAS:['#a44f43','#693e3d'],
  HWH:['#a76e58','#586971'],CSMT:['#a18b70','#55475d'],PUNE:['#ae8c64','#586574'],
  NGP:['#ae735c','#734843'],HYB:['#a18360','#5a626b']
 };
 const signs={
  NDLS:['New Delhi Junction','नई दिल्ली जंक्शन','ਨਵੀਂ ਦਿੱਲੀ','pa','Gurmukhi','ਪਲੇਟਫਾਰਮ'],
  SBC:['KSR Bengaluru','के एस आर बेंगलुरु','ಕೆ ಎಸ್ ಆರ್ ಬೆಂಗಳೂರು','kn','Kannada','ಪ್ಲಾಟ್‌ಫಾರ್ಮ್'],
  MAS:['MGR Chennai Central','एम जी आर चेन्नई सेंट्रल','எம் ஜி ஆர் சென்னை சென்ட்ரல்','ta','Tamil','நடைமேடை'],
  HWH:['Howrah Junction','हावड़ा जंक्शन','হাওড়া জংশন','bn','Bengali','প্ল্যাটফর্ম'],
  CSMT:['Mumbai CSMT','मुंबई सीएसएमटी','मुंबई छत्रपती शिवाजी महाराज टर्मिनस','mr','Devanagari','फलाट'],
  PUNE:['Pune Junction','पुणे जंक्शन','पुणे जंक्शन','mr','Devanagari','फलाट'],
  NGP:['Nagpur Junction','नागपुर जंक्शन','नागपुर जंक्शन','mr','Devanagari','फलाट'],
  HYB:['Hyderabad Deccan','हैदराबाद दक्कन','హైదరాబాద్ దక్కన్','te','Telugu','ప్లాట్‌ఫారం']
 };
 const body=['#a9363b','#246782','#bf7a41','#554987','#a04465','#347862','#445798','#a06441','#387388'];
 const back=document.createElement('canvas');
 let signature='';
 if(document.fonts){
  const fonts=new Set(['Devanagari',...Object.values(signs).map(info=>info[4])]);
  Promise.allSettled([...fonts].map(font=>document.fonts.load('700 12px "Rail '+font+'"'))).then(()=>{signature=''});
 }
 function showSign(target,info){
  const node=document.getElementById(target.id==='yard'?'stationLanguages':target.id==='advancedYard'?'advancedLanguages':'');
  if(!node||node.dataset.station===info[0])return;
  node.dataset.station=info[0];
  node.replaceChildren(...[['hi','Devanagari',info[1]],[info[3],info[4],info[2]],['en',null,info[0]]].map(([lang,script,value])=>{
   const label=document.createElement('span');label.lang=lang;label.textContent=value;
   if(script)label.style.fontFamily='"Rail '+script+'", sans-serif';
   return label;
  }));
 }

 function glow(p,x,y,rx,ry,color){
  if(rx<=0||ry<=0)return;
  p.save();p.translate(x,y);p.scale(rx,ry);
  const g=p.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,'transparent');
  p.fillStyle=g;p.fillRect(-1,-1,2,2);p.restore();
 }
 function sky(p,width,horizon,night,height=horizon){
  const g=p.createLinearGradient(0,0,0,horizon);
  g.addColorStop(0,night?'#06122c':'#3679b9');
  g.addColorStop(.56,night?'#172d51':'#80b9dd');
  g.addColorStop(1,night?'#405273':'#e0dfc7');
  p.fillStyle=g;p.fillRect(0,0,width,height);
  const x=width*.79,y=horizon*(height===horizon?.24:.11),r=night?10:19;
  if(night){
   for(let i=0;i<66;i++){
    const sx=(i*173+37)%width,sy=(i*37+11)%(horizon*.72);
    p.fillStyle=i%7===0?'#fff5dd':i%3===0?'#bfcfea':'#ffffff69';
    p.fillRect(sx,sy,i%7===0?1.8:1,i%7===0?1.8:1);
   }
  }
  glow(p,x,y,night?35:133,night?34:78,night?'#c3d8ff59':'#ffdb866e');
  p.beginPath();p.arc(x,y,r,0,Math.PI*2);p.fillStyle=night?'#f0efdf':'#fff5cb';p.fill();
  if(night){
   p.fillStyle='#a8b1c4a6';
   for(const [dx,dy,size] of [[-3,2,2],[3,-3,2.5],[2,4,1.5]]){
    p.beginPath();p.arc(x+dx,y+dy,size,0,Math.PI*2);p.fill();
   }
  }
 }
 function birds(p,width,horizon,now,night,storm,still){
  if(night||storm)return;
  const t=still?7:now/1000;
  for(let i=0;i<7;i++){
   const x=(t*32+229+width*2-i*24)%(width+220)-70;
   const y=horizon*.24+Math.ceil(i/2)*6+(i%2?4:0)+Math.sin(t+i)*2;
   const wing=2+Math.sin(t*9+i*.7)*3;
   p.beginPath();p.moveTo(x-5,y-wing);p.quadraticCurveTo(x-3,y-2,x,y);
   p.quadraticCurveTo(x+3,y-2,x+5,y-wing);
   p.strokeStyle='#263d51ca';p.lineWidth=1.2;p.stroke();
  }
 }
 function platformLight(p,x,y,span,depth,lift){
  glow(p,x,y,span,depth,'#ffe6abac');
  glow(p,x,y-lift,13,8,'#fff1c9b5');
  p.fillStyle='#fff2d2';p.fillRect(x-5,y-lift-1,10,2);
 }
 function draw(target,{code,title,tracks=6,trains=[],occupied=[],night=false,now=0,storm=false,still=false}){
  const width=target.width,height=target.height,p=target.getContext('2d'),sc=back.getContext('2d');
  const palette=palettes[code]||palettes.NDLS,info=signs[code]||signs.NDLS;
  showSign(target,info);
  const zBase=-(tracks-1)*34;
  const focal=width*.84,vert=height/480;
  const project=(x,z,h=0)=>{
   const rx=(x-480)*.966+z*.259,rz=-(x-480)*.259+z*.966;
   const q=focal/(1030-rz*.61-h*.67);
   return [width*.49+rx*q,height*.53+(rz*.71-h*.88)*q*vert];
  };
  const poly=(ctx,points,fill)=>{
   ctx.beginPath();const [x,y]=points[0];ctx.moveTo(x,y);
   for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);
   ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  };
  const surface=(ctx,points,color)=>poly(ctx,points.map(point=>project(...point)),color);
  const line=(ctx,a,b,color,size=1)=>{
   ctx.beginPath();ctx.moveTo(...project(...a));ctx.lineTo(...project(...b));
   ctx.strokeStyle=color;ctx.lineWidth=size;ctx.stroke();
  };
  const block=(ctx,x,z,h,w,d,t,colors)=>{
   const top=h+t;
   surface(ctx,[[x,z,h],[x,z+d,h],[x,z+d,top],[x,z,top]],colors[0]);
   surface(ctx,[[x,z+d,h],[x+w,z+d,h],[x+w,z+d,top],[x,z+d,top]],colors[1]);
   surface(ctx,[[x,z,top],[x+w,z,top],[x+w,z+d,top],[x,z+d,top]],colors[2]);
  };
  const text=(ctx,word,point,size,color,align='left',font='monospace')=>{
   const [x,y]=project(...point);ctx.font='700 '+size+'px '+font;ctx.textAlign=align;
   ctx.fillStyle=color;ctx.fillText(word,x,y);ctx.textAlign='left';
  };
  const dot=(ctx,point,r,color)=>{
   ctx.beginPath();ctx.arc(...project(...point),r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  };
  const tag=width+'|'+height+'|'+tracks+'|'+code+'|'+night;
  if(signature!==tag){
   signature=tag;back.width=width;back.height=height;
   sky(sc,width,height*.54,night,height);
   for(let row=0;row<2;row++){
    const hills=[[0,height*.44]];
    for(let i=0;i<=12;i++)hills.push([i*width/12,height*(.31+row*.04+Math.sin(i*1.72+row)*.026)]);
    hills.push([width,height*.55],[0,height*.55]);
    poly(sc,hills,night?(row?'#263941':'#304553'):(row?'#435a55':'#677b70'));
   }
   surface(sc,[[-760,zBase-155,-8],[1800,zBase-155,-8],[1800,zBase+600,-8],[-760,zBase+600,-8]],night?'#283633':'#77766b');
   const rear=zBase-105,front=rear+57;
   const [wall,side]=palette,facing=night?'#8f9790':'#dec9a6';
   const masonry=[side,wall,facing],roof=[side,'#555d5a',night?'#526166':'#80908c'];
   const slab=(x,z,h,w,d,t,colors=masonry)=>block(sc,x,z,h,w,d,t,colors);
   const windowColor=night?'#e0b779':'#314a50';
   function opening(x,h,w,height,shape='square'){
    const top=h+height,points=[[x,front,h],[x+w,front,h],[x+w,front,top-8]];
    if(shape==='arch')points.push([x+w*.83,front,top-2],[x+w*.5,front,top],[x+w*.17,front,top-2],[x,front,top-8]);
    else if(shape==='point')points.push([x+w*.5,front,top+4],[x,front,top-8]);
    else points.push([x+w,front,top],[x,front,top]);
    surface(sc,points,windowColor);
    if(shape!=='square')line(sc,[x,front,top-8],[x+w,front,top-8],'#c7af8b',1);
   }
   function tower(x,w,height){
    slab(x,rear+3,0,w,54,height);
    slab(x-4,rear, height-5,w+8,60,6,roof);
   }
   function gable(x,z,width,height,col){
    surface(sc,[[x,z,height],[x+width,z,height],[x+width/2,z,height+22]],col);
   }
   const baseHeight=code==='SBC'?42:48;
   slab(156,rear,0,642,57,baseHeight);
   slab(149,rear-4,baseHeight,656,66,6,roof);
   switch(code){
    case 'NDLS':
     slab(320,rear-3,0,319,60,68,['#80756d','#b9a891','#d1bc9e']);
     slab(291,rear+20,45,380,46,8,roof);
     for(let i=356;i<635;i+=37)opening(i,10,24,28);
     break;
    case 'SBC':
     slab(279,rear-2,0,400,59,59,['#485758','#536e71','#879d9a']);
     slab(253,rear-9,59,436,75,8,['#385258','#597d82','#9cb0ad']);
     for(let i=297;i<661;i+=31)opening(i,5,24,39);
     for(const i of [202,744]){dot(sc,[i,front+7,12],9,'#55745a');dot(sc,[i+13,front+10,10],7,'#6f8a65')}
     break;
    case 'MAS':
     tower(443,69,131);gable(434,front,87,131,'#794038');
     dot(sc,[478,front,109],7,'#fff0ca');line(sc,[478,front,108],[478,front,115],'#634541',1.6);
     for(const i of [248,354,554,660]){opening(i,3,34,36,'arch');line(sc,[i-6,front,41],[i+42,front,41],facing,1.8)}
     break;
    case 'HWH':
     tower(175,77,68);tower(712,67,68);
     slab(335,rear-5,0,286,62,72);gable(328,front,299,72,'#985b4e');
     for(let i=209;i<741;i+=70)opening(i,3,38,37,'arch');
     for(const h of [11,43,58])line(sc,[180,front,h],[780,front,h],'#cfb498',1.5);
     break;
    case 'CSMT':
     for(const i of [217,350,556,682]){tower(i,45,83);gable(i-5,front,55,83,'#63564f');opening(i+12,49,20,26,'point')}
     tower(432,97,100);
     surface(sc,[[430,front,100],[531,front,100],[517,front,125],[494,front,144],[469,front,144],[446,front,126]],'#9b8d7c');
     line(sc,[481,front,145],[481,front,157],'#615750',2);
     for(let i=185;i<770;i+=50)opening(i,4,28,36,'point');
     break;
    case 'PUNE':
     slab(337,rear-1,0,280,58,62);gable(317,front,319,62,'#817966');
     for(const i of [230,349,449,552,685]){opening(i,3,44,34,'arch');line(sc,[i-7,front,3],[i-7,front,42],facing,3)}
     break;
    case 'NGP':
     tower(261,55,65);tower(648,55,65);
     slab(368,rear+4,0,215,53,65);slab(394,rear+4,65,161,53,12);
     for(let i=188;i<756;i+=58)opening(i,4,31,31,'arch');
     line(sc,[170,front,39],[781,front,39],'#ccb090',2.3);
     break;
    case 'HYB':
     tower(270,42,68);tower(646,42,68);
     slab(335,rear+3,0,291,54,59,['#938570','#c7ad81','#e8cda2']);
     for(const i of [365,446,531])opening(i,3,52,46,'arch');
     line(sc,[347,front,53],[615,front,53],'#e4c5a1',3);
     break;
   }
   const signZ=front+4;
   slab(308,signZ-3,17,346,3,27,['#253331','#253331','#384441']);
   text(sc,info[0].toUpperCase(),[481,signZ,30],Math.min(13,width/68),'#ffe0a1','center');
   text(sc,info[1],[481,signZ,20],9,'#f6e8c5','center','"Rail Devanagari", sans-serif');
   for(let lane=0;lane<tracks;lane++){
    const z=zBase+lane*68;
    surface(sc,[[-450,z-18,0],[1420,z-18,0],[1420,z+18,0],[-450,z+18,0]],night?'#202728':'#52534c');
    for(let x=-300;x<=1240;x+=19)line(sc,[x,z-17,1],[x,z+17,1],night?'#4c4941':'#777061',3);
    for(const dz of [-10,10]){
     line(sc,[-450,z+dz,4],[1420,z+dz,4],'#161e23',4);
     line(sc,[-450,z+dz,5],[1420,z+dz,5],night?'#909995':'#b7b9ab',1.7);
    }
    block(sc,68,z+20,0,827,28,10,night?['#485351','#5b6760','#656e64']:['#5d6765','#77827a','#aaa99c']);
    line(sc,[72,z+22,10],[889,z+22,10],night?'#d7af65':'#d9b650',2);
    for(const x of [112,306,512,706]){
     block(sc,x,z+34,10,38,8,6,['#374243','#54665c','#78887e']);
     line(sc,[x+65,z+42,10],[x+65,z+42,43],night?'#7c8b87':'#485f61',2);
     line(sc,[x+65,z+42,43],[x+54,z+37,43],'#d6b779',2);
     if(night){
      const [lx,ly]=project(x+54,z+37,11);
      const [lampX,lampY]=project(x+54,z+37,43);
      glow(sc,lx,ly,64,19,'#ffdf9eb5');
      glow(sc,lampX,lampY,17,13,'#ffe0a29c');
      dot(sc,[x+54,z+37,43],3.2,'#fff3ce');
     }else{
      surface(sc,[[x+65,z+42,10],[x+69,z+42,10],[x+101,z+47,10],[x+97,z+47,10]],'#323d392c');
     }
    }
    const placardX=114+lane*13,placardZ=z+35,floor=10;
    for(const dx of [0,99])line(sc,[placardX+dx,placardZ,floor],[placardX+dx,placardZ,floor+33],'#48504a',1.6);
    block(sc,placardX-5,placardZ-3,27,109,4,26,['#a59570','#eed997','#f5e7be']);
    text(sc,'प्लेटफॉर्म '+(lane+1),[placardX+49,placardZ+1,41],10,'#2b312b','center','"Rail Devanagari", sans-serif');
    text(sc,info[5]+' '+(lane+1),[placardX+49,placardZ+1,30],9,'#2b312b','center','"Rail '+info[4]+'", sans-serif');
   }
  }
  p.drawImage(back,0,0);
  birds(p,width,height*.54,now,night,storm,still);
  for(let lane=0;lane<tracks;lane++){
   const z=zBase+lane*68,signal=occupied.includes(lane)?'#ff886a':'#72bf93';
   for(const x of [49,925]){
    line(p,[x,z+15,0],[x,z+15,30],'#24353a',3);
    dot(p,[x,z+15,31],4,'#182828');dot(p,[x,z+15,31],2.6,signal);
   }
  }
  // Nearby trains are painted last, so their roofs and coach sides occlude distant trains.
  const cars=trains.flatMap(train=>{
   const count=train.count||3;
   return Array.from({length:count},(_,i)=>({
    ...train,x:train.x+i*108,engine:i===(train.dir>0?count-1:0)
   }));
  }).sort((a,b)=>(a.lane-b.lane)*68-(a.x-b.x)*.27);
  for(const car of cars){
   const {x,lane,dir,engine}=car,z=zBase+lane*68;
   if(x<-165||x>1100)continue;
   const color=body[(car.i+body.length)%body.length],nose=x+(dir>0?101:0);
   surface(p,[[x,z-13,2],[x+101,z-13,2],[x+103,z+17,2],[x,z+17,2]],'#1723217a');
   for(const axle of [x+16,x+84])dot(p,[axle,z+13,5],4,'#1e2429');
   if(engine){
    const taper=dir>0?[[x,z-13],[x+86,z-13],[x+101,z-7],[x+101,z+7],[x+86,z+13],[x,z+13]]:
     [[x,z-7],[x+15,z-13],[x+101,z-13],[x+101,z+13],[x+15,z+13],[x,z+7]];
    for(let j=2;j<taper.length;j++){
     const a=taper[j],b=taper[(j+1)%taper.length];
     surface(p,[[...a,7],[...b,7],[...b,33],[...a,33]],j===3||j===4?color:'#30353b');
    }
    surface(p,taper.map(point=>[...point,33]),'#aeb9b8');
    const cab=dir>0?x+85:x+6;
    surface(p,[[cab,z+13,21],[cab+10,z+13,21],[cab+10,z+13,29],[cab,z+13,29]],'#b4dce2');
    line(p,[x+5,z+13.3,14],[x+95,z+13.3,14],'#f1ca81',2);
    const [lampX,lampY]=project(nose,z+5,19),[reachX]=project(nose+dir*145,z,4);
    const beam=p.createLinearGradient(lampX,lampY,reachX,lampY);
    beam.addColorStop(0,night?'#fff2c2c4':'#fff0b95e');
    beam.addColorStop(.45,night?'#ffe2a351':'#ffe2a31d');
    beam.addColorStop(1,'transparent');
    surface(p,[[nose,z-3,18],[nose+dir*145,z-32,3],[nose+dir*145,z+32,3],[nose,z+8,18]],beam);
    glow(p,lampX,lampY,night?24:12,night?19:9,night?'#fff1c7ed':'#fff8d5ad');
    dot(p,[nose,z+5,19],3.4,'#fffef2');
    if(car.id)text(p,car.id,[x+20,z+13.4,17],8,'#fff0ba');
   }else{
    block(p,x,z-13,7,101,26,24,['#263844',color,'#aab5b6']);
    if(night){
     const [wx,wy]=project(x+50,z+13,22),[sx,sy]=project(x+50,z+25,8);
     glow(p,wx,wy,45,10,'#ffc97879');
     glow(p,sx,sy,45,8,'#ffd78a48');
    }
    for(let dx=8;dx<94;dx+=12){
     surface(p,[[x+dx,z+13.2,18],[x+dx+8,z+13.2,18],[x+dx+8,z+13.2,25],[x+dx,z+13.2,25]],night?'#fff0bd':'#244657');
    }
    line(p,[x+2,z+13.2,13],[x+98,z+13.2,13],'#f0c67c',1.7);
   }
  }
 }
 window.rail3D={draw,sky,birds,glow,platformLight};
})();


