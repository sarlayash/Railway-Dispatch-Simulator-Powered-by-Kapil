'use strict';
(() => {
 const palettes={
  NDLS:['#9c6c4e','#573c33'],SBC:['#ad9974','#506e65'],MAS:['#a44f43','#693e3d'],
  HWH:['#a76e58','#586971'],CSMT:['#a18b70','#55475d'],PUNE:['#ae8c64','#586574'],
  NGP:['#ae735c','#734843'],HYB:['#a18360','#5a626b']
 };
 const body=['#a9363b','#246782','#bf7a41','#554987','#a04465','#347862','#445798','#a06441','#387388'];
 const back=document.createElement('canvas');
 let signature='';
 function draw(target,{code,title,tracks=6,trains=[],occupied=[],night=false}){
  const width=target.width,height=target.height,p=target.getContext('2d'),sc=back.getContext('2d');
  const palette=palettes[code]||palettes.NDLS;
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
  const text=(ctx,word,point,size,color,align='left')=>{
   const [x,y]=project(...point);ctx.font='700 '+size+'px monospace';ctx.textAlign=align;
   ctx.fillStyle=color;ctx.fillText(word,x,y);ctx.textAlign='left';
  };
  const dot=(ctx,point,r,color)=>{
   ctx.beginPath();ctx.arc(...project(...point),r,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  };
  const tag=width+'|'+height+'|'+tracks+'|'+code+'|'+night;
  if(signature!==tag){
   signature=tag;back.width=width;back.height=height;
   const sky=sc.createLinearGradient(0,0,0,height*.64);
   sky.addColorStop(0,night?'#101b36':'#294a5c');sky.addColorStop(1,night?'#35405a':'#dca675');
   sc.fillStyle=sky;sc.fillRect(0,0,width,height);
   sc.beginPath();sc.arc(width*.77,height*.15,night?11:24,0,Math.PI*2);sc.fillStyle=night?'#dbe6fc':'#ffda96';sc.fill();
   for(let row=0;row<2;row++){
    const hills=[[0,height*.44]];
    for(let i=0;i<=12;i++)hills.push([i*width/12,height*(.31+row*.04+Math.sin(i*1.72+row)*.026)]);
    hills.push([width,height*.55],[0,height*.55]);
    poly(sc,hills,night?(row?'#263941':'#304553'):(row?'#435a55':'#677b70'));
   }
   surface(sc,[[-760,zBase-155,-8],[1800,zBase-155,-8],[1800,zBase+600,-8],[-760,zBase+600,-8]],night?'#283633':'#596359');
   const rear=zBase-105;
   block(sc,166,rear,0,625,55,55,[palette[1],palette[0],'#c39f83']);
   block(sc,147,rear-3,55,658,62,9,['#263d41',palette[1],night?'#445464':'#66777a']);
   for(let x=197;x<756;x+=53){
    surface(sc,[[x,rear+55,3],[x+27,rear+55,3],[x+27,rear+55,34],[x,rear+55,34]],night?'#e3bb74':'#213c44');
    line(sc,[x+13,rear+55,3],[x+13,rear+55,34],palette[0],2);
   }
   block(sc,349,rear+52,24,244,6,22,['#24323b','#253a40','#304748']);
   text(sc,title.toUpperCase(),[470,rear+58,29],Math.min(15,width/65),'#ffe0a0','center');
   for(let lane=0;lane<tracks;lane++){
    const z=zBase+lane*68;
    surface(sc,[[-450,z-18,0],[1420,z-18,0],[1420,z+18,0],[-450,z+18,0]],night?'#202728':'#414542');
    for(let x=-300;x<=1240;x+=19)line(sc,[x,z-17,1],[x,z+17,1],night?'#4c4941':'#746752',3);
    for(const dz of [-10,10]){
     line(sc,[-450,z+dz,4],[1420,z+dz,4],'#161e23',4);
     line(sc,[-450,z+dz,5],[1420,z+dz,5],night?'#909995':'#b7b9ab',1.7);
    }
    block(sc,68,z+20,0,827,28,10,night?['#485351','#5b6760','#656e64']:['#5d6765','#77827a','#a0a597']);
    line(sc,[72,z+22,10],[889,z+22,10],night?'#d7af65':'#e8c478',2);
    for(const x of [188,668]){
     block(sc,x,z+34,10,38,8,6,['#374243','#54665c','#78887e']);
     line(sc,[x+65,z+42,10],[x+65,z+42,43],night?'#7c8b87':'#485f61',2);
     line(sc,[x+65,z+42,43],[x+54,z+37,43],'#d6b779',2);
     if(night)dot(sc,[x+54,z+37,43],3.5,'#ffe0a6');
    }
    text(sc,'P'+(lane+1),[100,z+39,12],11,night?'#ffe4a5':'#192d31');
   }
  }
  p.drawImage(back,0,0);
  for(let lane=0;lane<tracks;lane++){
   const z=zBase+lane*68,signal=occupied.includes(lane)?'#ff886a':'#7ceed0';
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
    dot(p,[nose,z+6,19],3.1,'#fff0ad');
    const beam=night?'#ffe3a641':'#ffe3a622';
    surface(p,[[nose,z,18],[nose+dir*50,z-12,7],[nose+dir*50,z+12,7]],beam);
    if(car.id)text(p,car.id,[x+20,z+13.4,17],8,'#fff0ba');
   }else{
    block(p,x,z-13,7,101,26,24,['#263844',color,'#aab5b6']);
    for(let dx=8;dx<94;dx+=12){
     surface(p,[[x+dx,z+13.2,18],[x+dx+8,z+13.2,18],[x+dx+8,z+13.2,25],[x+dx,z+13.2,25]],night?'#f1ce89':'#244657');
    }
    line(p,[x+2,z+13.2,13],[x+98,z+13.2,13],'#f0c67c',1.7);
   }
  }
 }
 window.rail3D={draw};
})();
