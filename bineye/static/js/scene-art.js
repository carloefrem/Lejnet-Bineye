/* binaCom. — the painted street, its building and the five rooms.
   Every picture is drawn here as SVG text from a seeded random generator, so it is the same on every visit.
   home.js turns the still parts into bitmaps once (fast to move) and keeps only the moving parts as live SVG. */
{
const NS='http://www.w3.org/2000/svg';
let seed=11;
const reseed=n=>{seed=n};
const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
const rr=(a,b)=>a+(b-a)*rnd();
const pick=a=>a[Math.floor(rnd()*a.length)];
const f=n=>Math.round(n*10)/10;
const wrap=inner=>`<svg xmlns="${NS}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMax slice">${inner}</svg>`;
window.BC={NS,reseed,rnd,rr,pick,f,wrap};

/* ---------- sky layer: gradient, sun, mountains with villages, stone pine, clouds, swallows ---------- */
BC.sky=function(p,d){
 reseed(23);
 const g=d?[['#303b5c',0],['#5a5b82',.32],['#a9839b',.58],['#e3a98c',.78],['#f3c79a',1]]
          :[['#a4cbdd',0],['#c6e0ea',.3],['#e8f0ec',.58],['#f6f0e3',.8],['#FAF6EE',1]];
 let s=`<defs><linearGradient id="${p}sk" x1="0" y1="0" x2="0" y2="1">${g.map(c=>`<stop offset="${c[1]}" stop-color="${c[0]}"/>`).join('')}</linearGradient>
 <radialGradient id="${p}sun" cx="${d?240:1470}" cy="${d?880:80}" r="${d?760:640}" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${d?'#ffd8a2':'#fff8e2'}" stop-opacity="${d?.9:1}"/><stop offset=".4" stop-color="${d?'#f2b48c':'#fff4da'}" stop-opacity="${d?.32:.4}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}cl"><stop offset="0" stop-color="${d?'#f4bfa9':'#fff'}" stop-opacity="${d?.5:.95}"/><stop offset=".55" stop-color="${d?'#f4bfa9':'#fff'}" stop-opacity="${d?.2:.5}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
 <linearGradient id="${p}hz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d?'#f0bf98':'#f7f2e8'}" stop-opacity="0"/><stop offset="1" stop-color="${d?'#f0bf98':'#f7f2e8'}" stop-opacity=".9"/></linearGradient>
 </defs>
 <rect x="-900" y="-1600" width="3600" height="2700" fill="url(#${p}sk)"/>
 <rect x="-900" y="-1600" width="3600" height="2700" fill="url(#${p}sun)"/>`;
 if(d) s+=`<circle cx="430" cy="150" r="1.8" fill="#fff6e4" opacity=".9"/><circle cx="1500" cy="90" r="1.2" fill="#fff6e4" opacity=".6"/>`;
 /* clouds */
 const cl=[[300,170,300,210,0],[1000,110,380,260,90],[1650,230,260,190,40],[-250,280,240,240,150],[620,330,200,200,60]];
 for(const [x,y,w,dur,del] of cl){
  let e='';
  for(let i=0;i<7;i++){const rx=rr(w*.16,w*.3);e+=`<ellipse cx="${f(x+rr(-w/2,w/2))}" cy="${f(y+rr(-w*.05,w*.04))}" rx="${f(rx)}" ry="${f(rx*rr(.32,.46))}" fill="url(#${p}cl)"/>`}
  s+=`<g class="cloud" style="animation-duration:${dur}s;animation-delay:-${del}s">${e}</g>`;
 }
 /* swallows */
 const bird=(path,kt,sc)=>`<g><g transform="scale(${sc})"><path d="M-8 0Q-4-5 0 0Q4-5 8 0" fill="none" stroke="${d?'#2b2e3f':'#3a4641'}" stroke-width="1.7" stroke-linecap="round"><animate attributeName="d" dur=".46s" repeatCount="indefinite" values="M-8 0Q-4-5 0 0Q4-5 8 0;M-8 2Q-4 3 0 0Q4 3 8 2;M-8 0Q-4-5 0 0Q4-5 8 0"/></path></g><animateMotion path="${path}" dur="30s" begin="0s" repeatCount="indefinite" keyPoints="0;0;1;1" keyTimes="${kt}" calcMode="linear"/></g>`;
 s+=bird('M1900 250C1500 170 1250 330 860 210S260 150-320 230','0;.1;.7;1',1)+bird('M1960 300C1560 230 1300 360 900 260S300 220-280 300','0;.14;.74;1',.8);
 return BC.wrap(s);
};
}
{
const {rr,pick,f,reseed,rnd}=BC;const C=new Proxy({},{get:(t,k)=>BC.C[k]});
const DK='.62 .08 .04 0 .02 .06 .52 .1 0 .02 .1 .12 .62 0 .07 0 0 0 1 0';
const BLK=`<feMorphology operator="dilate" radius=".8"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/>`;
const CREAM=['#f1e5d0','#e0c8a6'],SAGE=['#efe2cb','#657B59'],TERRA=['#f1e5d0','#BC7658'],PLAIN=['#E4CFB3'],OCH=['#f4e6c8','#c98f3e'],BLUE=['#efe6d4','#6f8fa3'];

/* ---------- hills: three ranges of Mount Lebanon, villages and a hillside town; lights come on at dusk ---------- */
BC.hills=function(p,d){
 reseed(29);
 const ridge=(base,a1,p1,a2,p2,ph)=>x=>base-a1*Math.sin(x/p1+ph)-a2*Math.sin(x/p2+ph*2)-12*Math.sin(x/37);
 const top=ridge(690,70,460,34,170,.4),far=ridge(742,58,330,28,120,1),near=ridge(812,36,250,16,85,2.4);
 const path=fn=>{let s=`M-1200 1000`;for(let x=-1200;x<=3000;x+=24)s+=`L${x} ${f(fn(x))}`;return s+'L3000 1000Z'};
 let s=`<defs><linearGradient id="${p}r0" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d?'#a49cba':'#eef3f2'}"/><stop offset=".35" stop-color="${d?'#8c86a5':'#d7e3e4'}"/></linearGradient>
 <linearGradient id="${p}hh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d?'#f0bf98':'#f7f2e8'}" stop-opacity="0"/><stop offset="1" stop-color="${d?'#f0bf98':'#f7f2e8'}" stop-opacity=".9"/></linearGradient></defs>`;
 s+=`<path d="${path(top)}" fill="url(#${p}r0)"/>`;
 s+=`<path d="${path(far)}" fill="${d?'#7d7895':'#c7d9dd'}"/>`;
 let lt='';const light=(x,y,r=1.5)=>{if(!d)return;const tw=rnd()<.35?' tw':'';lt+=`<circle class="vl${tw}" style="transition-delay:${f(rr(.2,3.6))}s;animation-delay:-${f(rr(0,4))}s" cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${pick(['#ffd89a','#ffe6b8','#f7c27e'])}"/>`};
 /* villages on the far range: a handful of houses and, at night, their lights */
 for(let k=0;k<16;k++){const cx=rr(-1100,2900),n=Math.round(rr(3,8));for(let i=0;i<n;i++){const x=cx+rr(-22,22),y=far(x)+rr(6,26);
  s+=`<rect x="${f(x)}" y="${f(y)}" width="${f(rr(2.4,4))}" height="${f(rr(2,3))}" fill="${d?'#6f6a86':'#eae4d8'}" opacity=".8"/>`;if(rnd()<.7)light(x+1.5,y+1,rr(1,1.6))}}
 s+=`<path d="${path(near)}" fill="${d?'#65607e':'#adc3bd'}"/>`;
 for(let k=0;k<26;k++){const cx=rr(-1100,2900);for(let i=0;i<rr(4,10);i++){const x=cx+rr(-26,26),y=near(x)+rr(8,40);
  s+=`<rect x="${f(x)}" y="${f(y)}" width="${f(rr(3,5.5))}" height="${f(rr(2.4,3.6))}" fill="${d?'#6f6a86':pick(['#f3eee4','#efe7d8','#c98d70','#f3eee4'])}" opacity=".8"/>`;if(rnd()<.6)light(x+2,y+1.5,rr(1.2,1.9))}}
 for(let i=0;i<70;i++){const x=rr(-1100,2900);s+=`<ellipse cx="${f(x)}" cy="${f(near(x)+rr(2,30))}" rx="${f(rr(3,6))}" ry="${f(rr(1.8,3))}" fill="${d?'#55506c':'#8ea79a'}" opacity=".7"/>`}
 /* the hillside town: terraces of small blocks, a few tiled roofs, a church tower and a minaret */
 let tw='';let x=-1200;
 while(x<3000){const w=rr(16,34),h=rr(14,48),y=Math.min(near(x)+rr(26,70),872);
  tw+=`<rect x="${f(x)}" y="${f(y-h)}" width="${f(w)}" height="${f(h+60)}" fill="${d?pick(['#8a7f99','#948aa3','#7f7690']):pick(['#efe9df','#e8e1d4','#e3dccd','#ece4d6','#f1ece3'])}"/>`;
  if(rnd()<.35)tw+=`<path d="M${f(x-2)} ${f(y-h)}L${f(x+w/2)} ${f(y-h-7)}L${f(x+w+2)} ${f(y-h)}Z" fill="${d?'#8c6f7d':'#d8a68e'}"/>`;
  for(let yy=y-h+5;yy<y-3;yy+=8)for(let xx=x+4;xx<x+w-3;xx+=7)if(rnd()<.5){
   tw+=`<rect x="${f(xx)}" y="${f(yy)}" width="2.4" height="3" fill="${d?'#5e5672':'#9aa39b'}" opacity="${d?.9:.5}"/>`;
   if(d&&rnd()<.45)lt+=`<rect class="vl${rnd()<.2?' tw':''}" style="transition-delay:${f(rr(.4,4))}s;animation-delay:-${f(rr(0,4))}s" x="${f(xx)}" y="${f(yy)}" width="2.4" height="3" fill="#ffd89a"/>`}
  if(rnd()<.03){const tx=x+w/2;tw+=`<rect x="${f(tx-3)}" y="${f(y-h-34)}" width="6" height="36" fill="${d?'#8a7f99':'#efe9df'}"/><path d="M${f(tx-4)} ${f(y-h-34)}L${f(tx)} ${f(y-h-46)}L${f(tx+4)} ${f(y-h-34)}Z" fill="${d?'#7f7690':'#d9d2c4'}"/>`}
  x+=w+rr(-4,6)}
 const haze=`<rect x="-1200" y="760" width="4200" height="150" fill="url(#${p}hh)"/>`;
 if(!d) return BC.wrap(s+tw+haze);
 /* at dusk the village lights get their own thin live layer (with the haze over them, as before),
    so they can still come on one by one and twinkle while the hills themselves are a still picture */
 return {svg:BC.wrap(s+tw),lights:BC.wrap(`<defs><linearGradient id="${p}hh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0bf98" stop-opacity="0"/><stop offset="1" stop-color="#f0bf98" stop-opacity=".9"/></linearGradient></defs>`+lt+haze)};
};

/* ---------- the street: a continuous row of neighbours, x -600 to 2600 ---------- */
/* a scalloped fabric awning (tanda), optionally let down as a curtain */
function awning(p,key,a,z,yt,drop,st,cur){
 const id=`${p}aw${key}`,yb=yt+drop,r=5;
 const scal=(a,z,y,r)=>{let d='';for(let x=z;x>a+.1;x-=2*r){const nx=Math.max(a,x-2*r);d+=`A${f((x-nx)/2)} ${r} 0 0 1 ${f(nx)} ${f(y)}`}return d};
 const shape=`M${f(a)} ${f(yt)}H${f(z)}V${f(yb)}${scal(a,z,yb,r)}Z`;
 let fill=`<rect x="${f(a)}" y="${f(yt)}" width="${f(z-a)}" height="${f(drop+r+1)}" fill="${st[0]}"/>`;
 if(st[1])for(let x=a+4;x<z;x+=12)fill+=`<rect x="${f(x)}" y="${f(yt)}" width="5" height="${f(drop+r+1)}" fill="${st[1]}"/>`;
 let s=`<clipPath id="${id}"><path d="${shape}"/></clipPath><g clip-path="url(#${id})">${fill}<rect x="${f(a)}" y="${f(yt)}" width="${f(z-a)}" height="5" fill="#3a2a1c" opacity=".14"/></g><path d="${shape}" fill="none" stroke="#5b4430" stroke-opacity=".18" stroke-width=".8"/>`;
 s+=`<path d="M${f(a+4)} ${f(yb+r+2)}H${f(z-4)}" stroke="#3a2a1c" stroke-width="5" opacity=".08"/>`;
 if(cur){const [cx,cw,cb]=cur,c2=`${id}c`;
  s+=`<clipPath id="${c2}"><rect x="${f(cx)}" y="${f(yb)}" width="${f(cw)}" height="${f(cb-yb)}"/></clipPath><g clip-path="url(#${c2})"><rect x="${f(cx)}" y="${f(yb)}" width="${f(cw)}" height="${f(cb-yb)}" fill="${st[0]}"/>`;
  if(st[1])for(let x=cx+4;x<cx+cw;x+=12)s+=`<rect x="${f(x)}" y="${f(yb)}" width="5" height="${f(cb-yb)}" fill="${st[1]}"/>`;
  let fo='';for(let x=cx+6;x<cx+cw-3;x+=rr(7,13))fo+=`M${f(x)} ${f(yb+2)}C${f(x+2)} ${f(yb+(cb-yb)*.4)} ${f(x-2)} ${f(yb+(cb-yb)*.7)} ${f(x+1)} ${f(cb-1)}`;
  s+=`<path d="${fo}" stroke="#5b4430" stroke-width="1.4" opacity=".16" fill="none"/><rect x="${f(cx+cw-5)}" y="${f(yb)}" width="5" height="${f(cb-yb)}" fill="#3a2a1c" opacity=".12"/></g>`}
 return s;
}
/* a washing line with the week's laundry */
function laundry(a,z,y){
 let s=`<path d="M${f(a)} ${f(y)}Q${f((a+z)/2)} ${f(y+7)} ${f(z)} ${f(y)}" stroke="#4a443c" stroke-width=".9" fill="none" opacity=".7"/>`;
 for(let x=a+8;x<z-12;x+=rr(14,24)){const t=(x-a)/(z-a),yy=y+7*4*t*(1-t),k=rnd(),c=pick(['#f4f1ea','#b9cfd8','#d7856e','#e9d9a8','#8fa98a','#f0d6d0','#6f8fa3','#efe9dc']);
  if(k<.35)s+=`<path d="M${f(x)} ${f(yy)}h14l3 5-3 2v13h-14v-13l-3-2z" fill="${c}"/>`;
  else if(k<.6)s+=`<rect x="${f(x)}" y="${f(yy)}" width="${f(rr(14,22))}" height="${f(rr(16,24))}" fill="${c}"/>`;
  else if(k<.8)s+=`<path d="M${f(x)} ${f(yy)}h12l1 20h-5l-2-12-2 12h-5z" fill="${c}"/>`;
  else s+=`<rect x="${f(x)}" y="${f(yy)}" width="6" height="9" fill="${c}"/><rect x="${f(x+8)}" y="${f(yy)}" width="6" height="9" fill="${c}"/>`;
  s+=`<path d="M${f(x+2)} ${f(yy-2)}v4M${f(x+11)} ${f(yy-2)}v4" stroke="#8a7a62" stroke-width="1.4"/>`}
 return s;
}
/* a hanging planter on a railing: geraniums or jasmine */
const planter=(x,y,w,kind)=>`<rect x="${f(x-w/2)}" y="${f(y)}" width="${w}" height="10" rx="2" fill="${C.ter}"/><rect x="${f(x-w/2)}" y="${f(y)}" width="${w}" height="2.5" fill="#d79a7b"/>`+BC.plant(x-w*.2,y,w*.32,kind)+BC.plant(x+w*.22,y,w*.3,kind);

/* a concrete apartment block: deep balconies, sliding doors, awnings, AC units, laundry, plants */
function block(p,o){
 const {x0,x1,top,fl,seedN,render,recess,slabC,rails,awn,flip,shop=0,wash=[],pots=[]}=o;reseed(seedN);
 const G=905,base=shop?G-shop:G-34,W=[],fh=(base-top)/fl,sl=12,wd=x1-x0;let cid=0,fr='';
 const slide=(x,t,w,h,panes)=>{
  let s=`<rect x="${f(x)}" y="${f(t)}" width="${f(w)}" height="${f(h)}" fill="url(#${p}in)"/><rect x="${f(x)}" y="${f(t)}" width="${f(w)}" height="${f(h)}" fill="url(#${p}gl)"/>`;
  let m='';for(let k=1;k<panes;k++)m+=`M${f(x+w*k/panes)} ${f(t)}V${f(t+h)}`;
  let q='';if(rnd()<.7)q+=`<path d="M${f(x+3)} ${f(t+3)}H${f(x+w*.45)}C${f(x+w*.38)} ${f(t+h*.4)} ${f(x+w*.46)} ${f(t+h*.7)} ${f(x+w*.4)} ${f(t+h-3)}H${f(x+3)}Z" fill="#f8f2e6" opacity=".55"/>`;
  q+=`<path d="${m}" stroke="#f1ebdf" stroke-width="2.6"/><rect x="${f(x)}" y="${f(t)}" width="${f(w)}" height="${f(h)}" fill="none" stroke="#f1ebdf" stroke-width="3"/><rect x="${f(x)}" y="${f(t)}" width="${f(w)}" height="6" fill="#22180f" opacity=".22"/>`;
  W.push({x:x+w/2,t,w,h});fr+=q;return s+q;
 };
 let b=`<path d="M${flip?x1:x0} ${top}L${flip?x1+24:x0-24} ${top+14}V1000L${flip?x1:x0} 1000Z" fill="url(#${p}sw)"/>`;
 b+=`<rect x="${x0}" y="${top}" width="${wd}" height="${1000-top}" fill="${render}"/>`;
 for(let k=0;k<18;k++)b+=`<rect x="${f(rr(x0,x1-8))}" y="${f(rr(top,G-120))}" width="${f(rr(3,12))}" height="${f(rr(30,110))}" rx="4" fill="#7d6a52" opacity="${f(rr(.04,.1)*100)/100}"/>`;
 for(let i=0;i<fl;i++){
  const yT=top+i*fh,yB=yT+fh,iT=yT+sl,rl=rails[i%rails.length];
  b+=`<rect x="${x0+8}" y="${f(iT)}" width="${wd-16}" height="${f(fh-sl)}" fill="${recess}"/><rect x="${x0+8}" y="${f(iT)}" width="${wd-16}" height="16" fill="#3a2a1c" opacity=".16"/><rect x="${x0+8}" y="${f(iT)}" width="10" height="${f(fh-sl)}" fill="#3a2a1c" opacity=".1"/>`;
  const wt=iT+18,wh=yB-wt-2,kind=i%3;
  if(kind===0){b+=slide(x0+22,wt,wd*.42,wh,3)+slide(x0+wd*.55,wt,wd*.3,wh,2)}
  else if(kind===1){const n=Math.max(1,Math.round(wd/150)),ws=[];for(let c=0;c<n;c++)b+=BC.win(p,{x:x0+wd*(c+.5)/n,t:f(wt+4),w:34,h:f(wh-4),door:true,state:pick(['open','half']),cur:rnd()<.6},ws);ws.forEach(w=>{fr+=w.front;W.push(w)})}
  else b+=slide(x0+wd*.18,wt,wd*.64,wh,4);
  let fw='';
  if(rnd()<.5)rnd();/* (no AC units on the windows) */
  if(wash.includes(i))fw+=laundry(x0+14,x1-14,iT+22);
  const rt=yB-34;
  if(rl==='parapet')fw+=`<rect x="${x0}" y="${f(rt+4)}" width="${wd}" height="30" fill="${slabC}"/><rect x="${x0}" y="${f(rt+4)}" width="${wd}" height="3" fill="#fbf6ec"/>`;
  else{const col=rl==='white'?'#f1ebdf':C.iron;let bars='';for(let x=x0+4;x<x1-2;x+=7)bars+=`M${f(x)} ${f(rt)}V${f(yB)}`;
   fw+=`<g transform="translate(-10 6)" opacity=".1"><path d="${bars}" stroke="#3a2a1c" stroke-width="1.6"/></g><path d="${bars}" stroke="${col}" stroke-width="${rl==='white'?1.8:1.4}"/><rect x="${x0}" y="${f(rt)}" width="${wd}" height="3.2" fill="${col}"/><rect x="${x0}" y="${f(yB-6)}" width="${wd}" height="2.4" fill="${col}"/>`}
  if(pots.includes(i)){const n=Math.max(1,Math.round(wd/110));for(let c=0;c<n;c++)fw+=planter(x0+wd*(c+.5)/n+rr(-14,14),rt+2,rr(26,36),pick(['ger','ger','jas']))}
  const a=awn[i%awn.length];
  if(a){const half=rnd()<.5,ax=half?x0+wd*.45:x0-6,az=x1+6,cu=rnd()<.7?[rnd()<.5?ax:az-wd*.3,wd*.3,rt+30]:null;fw+=awning(p,`${seedN}_${cid++}`,ax,az,iT-2,26,a,cu)}
  fw+=`<rect x="${x0-10}" y="${f(yB)}" width="${wd+20}" height="11" fill="${slabC}"/><rect x="${x0-10}" y="${f(yB)}" width="${wd+20}" height="2" fill="#fbf6ec"/><rect x="${x0-10}" y="${f(yB+11)}" width="${wd+20}" height="7" fill="#3a2a1c" opacity=".14"/>`;
  b+=fw;fr+=fw;
 }
 /* roof: parapet, tanks, solar heater, an open concrete frame */
 b+=`<rect x="${x0-10}" y="${top-8}" width="${wd+20}" height="20" fill="${slabC}"/><rect x="${x0-10}" y="${top-8}" width="${wd+20}" height="2" fill="#fbf6ec"/><rect x="${x0}" y="${top+12}" width="${wd}" height="6" fill="url(#${p}sd)"/>`;
 const rx=flip?x0+wd*.62:x0+18;
 /* (the open concrete roof frame is removed) */
 const tx=flip?x0+30:x1-90;
 b+=`<rect x="${tx}" y="${top-44}" width="52" height="36" rx="8" fill="#4f5d5c"/><path d="M${tx+4} ${top-32}h44M${tx+4} ${top-20}h44" stroke="#25302f" stroke-width="1.2" opacity=".5"/>`;
 /* ground-floor dekkaneh: rolling shutter half up, striped awning, shelves, crates of fruit on the pavement */
 const glows=[];
 if(shop){
  const sx=x0+18,sw=wd-36,st=base+30;
  b+=`<rect x="${x0-6}" y="${base}" width="${wd+12}" height="10" fill="${slabC}"/><rect x="${x0+12}" y="${base+12}" width="${wd-24}" height="17" rx="2" fill="#3f5d4a"/><text x="${(x0+x1)/2}" y="${base+25}" font-size="12" text-anchor="middle" fill="#f6efe2" font-family="Amiri,serif">فرن الحارة · مناقيش وكعك</text>`;
  b+=`<rect x="${sx}" y="${st}" width="${sw}" height="${G-st}" fill="#3b2f26"/>`;
  /* a Lebanese furn: tiled front, brick-domed oven with the fire going, khebz stacked on the shelf, ka'ak hanging, manakish on the marble counter */
  const ox=sx+sw*.3,oy=G-26,orr=Math.min(30,sw*.17);let sh=`<rect x="${sx}" y="${st}" width="${sw}" height="${G-st}" fill="#efe9dc"/>`;
  for(let y=st;y<G;y+=9)sh+=`<path d="M${sx} ${y}H${sx+sw}" stroke="#d8cfbd" stroke-width=".7"/>`;for(let x=sx;x<sx+sw;x+=9)sh+=`<path d="M${x} ${st}V${G}" stroke="#d8cfbd" stroke-width=".7"/>`;
  sh+=`<path d="M${f(ox-orr-14)} ${oy+26}V${f(oy-orr*.4)}Q${f(ox-orr-14)} ${f(oy-orr-22)} ${f(ox)} ${f(oy-orr-24)}Q${f(ox+orr+14)} ${f(oy-orr-22)} ${f(ox+orr+14)} ${f(oy-orr*.4)}V${oy+26}z" fill="#b5653f"/>`;
  for(let k=0;k<5;k++)sh+=`<path d="M${f(ox-orr-14)} ${f(oy+20-k*11)}H${f(ox+orr+14)}" stroke="#8e4a2c" stroke-width=".8" opacity=".7"/>`;
  sh+=`<path d="M${f(ox-orr)} ${oy+4}V${f(oy-orr*.3)}A${f(orr)} ${f(orr)} 0 0 1 ${f(ox+orr)} ${f(oy-orr*.3)}V${oy+4}z" fill="#2a1a12"/><ellipse cx="${f(ox)}" cy="${oy}" rx="${f(orr*.8)}" ry="7" fill="#f0a24a"/><path d="M${f(ox-orr*.6)} ${oy}Q${f(ox-orr*.4)} ${oy-14} ${f(ox-orr*.2)} ${oy}Q${f(ox)} ${oy-20} ${f(ox+orr*.2)} ${oy}Q${f(ox+orr*.4)} ${oy-13} ${f(ox+orr*.6)} ${oy}z" fill="#f7c460"/>`;
  sh+=`<path d="M${f(ox+orr-4)} ${oy-2}L${f(ox+orr+40)} ${oy-22}" stroke="#7a5a3c" stroke-width="2"/><ellipse cx="${f(ox+orr-2)}" cy="${oy-2}" rx="8" ry="2.4" fill="#8a6a48"/>`;
  const shx=sx+sw*.58,shw=sw*.38;sh+=`<rect x="${f(shx)}" y="${st+32}" width="${f(shw)}" height="2.5" fill="#8a6a48"/><rect x="${f(shx)}" y="${st+54}" width="${f(shw)}" height="2.5" fill="#8a6a48"/>`;
  for(const yy of [st+32,st+54])for(let x=shx+4;x<shx+shw-10;x+=14)for(let k=0;k<3;k++)sh+=`<ellipse cx="${f(x+6)}" cy="${f(yy-2-k*2.4)}" rx="7" ry="1.6" fill="${pick(['#e8cf9e','#dcbb85','#efdcb0'])}" stroke="#b9925c" stroke-width=".4"/>`;
  sh+=`<path d="M${sx+6} ${st+26}H${f(sx+sw*.5)}" stroke="#6b5440" stroke-width="1.4"/>`;for(let x=sx+14;x<sx+sw*.5;x+=13)sh+=`<path d="M${x} ${st+26}v4" stroke="#6b5440" stroke-width=".8"/><circle cx="${x}" cy="${st+35}" r="5" fill="none" stroke="#c8914e" stroke-width="2.6"/>`;
  sh+=`<rect x="${f(sx+sw*.52)}" y="${G-30}" width="${f(sw*.46)}" height="30" fill="#c9b79a"/><rect x="${f(sx+sw*.5)}" y="${G-33}" width="${f(sw*.5)}" height="5" rx="1.5" fill="#f3efe7" stroke="#cfc6b6" stroke-width=".6"/>`;
  for(let k=0;k<4;k++){const mx=sx+sw*.56+k*sw*.11;sh+=`<ellipse cx="${f(mx)}" cy="${G-35}" rx="${f(sw*.05)}" ry="2.6" fill="#d9b277"/><ellipse cx="${f(mx)}" cy="${G-35.6}" rx="${f(sw*.038)}" ry="1.8" fill="${k%2?'#6f7a3a':'#c66a3c'}"/>`}
  b+=sh;
  glows.push({x:sx,y:st,w:sw,h:G-st,shop:1});
  let sht='';for(let y=st+2;y<st+16;y+=3)sht+=`M${sx} ${y}H${sx+sw}`;
  let fs=`<rect x="${sx}" y="${st}" width="${sw}" height="16" fill="#a9a59c"/><path d="${sht}" stroke="#7c7870" stroke-width="1"/>`;
  fs+=awning(p,`${seedN}s`,x0+4,x1-4,st+1,16,TERRA,null);
  /* string of bulbs under the awning */
  let bl=`<path d="M${x0+8} ${st+20}Q${(x0+x1)/2} ${st+32} ${x1-8} ${st+20}" stroke="#4a443c" stroke-width=".9" fill="none"/>`;
  for(let k=0;k<=8;k++){const t=k/8,x=x0+8+(wd-16)*t,y=st+20+12*4*t*(1-t)+3;bl+=`<circle cx="${f(x)}" cy="${f(y)}" r="2.2" fill="#f3ead6"/>`;glows.push({bx:x,by:y})}
  fs+=bl;
  /* no fruit crates: a furn keeps its oven mouth clear */
  fs+=`<rect x="${x1-34}" y="${G-34}" width="22" height="34" rx="3" fill="#e9e2d0" stroke="#8a7e6a" stroke-width="1"/><text x="${x1-23}" y="${G-20}" font-size="6.5" text-anchor="middle" fill="#5b4a36" font-family="Amiri,serif">منقوشة</text><text x="${x1-23}" y="${G-11}" font-size="6.5" text-anchor="middle" fill="#5b4a36" font-family="Amiri,serif">زعتر</text>`;
  b+=fs;fr+=fs;
 }
 /* the same light as our building: sun from the upper right, shade pooling at the foot, a watercolour wash and fine grain in the plaster,
    soft corner lines, and at dusk a warm rim from the low sun */
 b+=`<rect x="${x0}" y="${top}" width="${wd}" height="${G-top}" fill="url(#${p}lt)"/><rect x="${x0}" y="${G-80}" width="${wd}" height="80" fill="url(#${p}ao)"/>`;
 b+=`<rect x="${x0}" y="${top}" width="${wd}" height="${G-top}" filter="url(#${p}swa)" opacity=".5" style="mix-blend-mode:multiply"/><rect x="${x0}" y="${top}" width="${wd}" height="${G-top}" filter="url(#${p}sgn)" opacity=".5" style="mix-blend-mode:multiply"/>`;
 b+=`<path d="M${x0} ${top}V${G}M${x1} ${top}V${G}" stroke="#7a6450" stroke-width="1" opacity=".4"/>`;
 if(p==='b')b+=`<rect x="${x0}" y="${top}" width="${wd}" height="${G-top}" fill="url(#${p}srim)"/>`;
 return {b,fr,W,glows};
}


/* trees */
function pine(d,x,y,s){
 let pn=`<path d="M${x} 1000C${x-2} ${y+120} ${x+2} ${y+60} ${x-8} ${y+24}M${x-6} ${y+40}C${x-30} ${y+20} ${x-52} ${y+12} ${x-80} ${y+6}M${x-4} ${y+52}C${x+18} ${y+24} ${x+46} ${y+12} ${x+78} ${y+4}" fill="none" stroke="${d?'#3f3a4c':'#7d7062'}" stroke-width="${f(6*s)}" stroke-linecap="round"/>`;
 const cols=d?['#3d4252','#464b5d','#525769']:['#6e8a76','#7a957f','#86a089','#6a8470'];
 for(const [cx,cy,w] of [[x-64,y,60*s],[x,y-18,96*s],[x+66,y-2,62*s]]){
  for(let i=0;i<30;i++){const xx=cx+rr(-w,w),yy=cy+rr(-14,14)+Math.abs(xx-cx)*.18;pn+=`<ellipse cx="${f(xx)}" cy="${f(yy)}" rx="${f(rr(10,24))}" ry="${f(rr(5,10))}" fill="${pick(cols)}" opacity=".92"/>`}
  for(let i=0;i<12;i++){const xx=cx+rr(-w*.8,w*.8),yy=cy-rr(8,20)+Math.abs(xx-cx)*.18;pn+=`<ellipse cx="${f(xx)}" cy="${f(yy)}" rx="${f(rr(7,16))}" ry="${f(rr(3,6))}" fill="${d?'#5d6176':'#a7bc9f'}" opacity=".75"/>`}}
 return pn;
}
/* a sagging cable between two points */
const sag=(a,b,dy,w=1.2,o=.7)=>`<path d="M${f(a[0])} ${f(a[1])}Q${f((a[0]+b[0])/2)} ${f((a[1]+b[1])/2+dy)} ${f(b[0])} ${f(b[1])}" stroke="#2f2c28" stroke-width="${w}" fill="none" opacity="${o}"/>`;

BC.street=function(p,d){
 /* back: tall stone pines rising behind the roofs */
 let back=pine(d,-330,330,1.1)+pine(d,1890,300,1.05)+pine(d,2420,262,.95);
 const parts=[
  block(p,{x0:-600,x1:-322,top:250,fl:5,seedN:17,render:'#e3c79a',recess:'#d1b184',slabC:'#efe2cb',rails:['iron','white','iron','parapet','iron'],awn:[OCH,null,TERRA,SAGE,null],wash:[1,3],pots:[0,2,4]}),
  block(p,{x0:-300,x1:-34,top:470,fl:4,seedN:57,render:'#e8c9ad',recess:'#d6b394',slabC:'#f2e4cf',rails:['white','iron','iron','parapet'],awn:[BLUE,TERRA,null,CREAM],wash:[2],pots:[0,1,3]}),
  /* (was a red-tile old house; now the same warm-plaster block as its neighbours) */
  block(p,{x0:-12,x1:362,top:430,fl:4,seedN:23,render:'#efdcc2',recess:'#dcc6a8',slabC:'#f6ecdc',rails:['white','iron','white','parapet'],awn:[null,SAGE,null,null],wash:[2],pots:[0,1,3]}),
  block(p,{x0:384,x1:612,top:600,fl:2,seedN:41,flip:1,render:'#d9b892',recess:'#cdb28c',slabC:'#efe2cb',rails:['white','iron','parapet'],awn:[TERRA,null,SAGE],shop:130,pots:[1]}),
  /* the right-hand neighbours share the left block's warm plaster, white-and-iron rails and awning rhythm */
  block(p,{x0:1500,x1:1880,top:265,fl:6,seedN:61,render:'#e8c9ad',recess:'#d6b394',slabC:'#f2e4cf',rails:['white','iron','iron','parapet'],awn:[TERRA,null,BLUE,CREAM,null,TERRA],wash:[2],pots:[0,1,3,5]}),
  block(p,{x0:1902,x1:2168,top:470,fl:4,seedN:58,flip:1,render:'#e6c6a6',recess:'#d4b090',slabC:'#f2e4cf',rails:['iron','white','iron','parapet'],awn:[CREAM,TERRA,null,BLUE],wash:[1],pots:[0,2,3]}),
  block(p,{x0:2190,x1:2620,top:300,fl:5,seedN:89,render:'#e6cba2',recess:'#d4b48a',slabC:'#f0e3cd',rails:['iron','parapet','white','iron','iron'],awn:[SAGE,OCH,null,TERRA,CREAM],wash:[0,3],pots:[1,2]})
 ];
 /* layered blocks behind: the further back, the taller-or-shorter and the paler, like haze over a real street.
    flat colour, faint windows, the odd tank; nothing that competes with the front row */
 const ghost=(x0,x1,top,cols,k)=>{
  /* same language as the front row (warm plaster, white slabs, shuttered windows, iron balcony rails, a roof tank), drawn paler the further back */
  const P=[{w:'#f3e6d4',s:'#f8f1e6',g:'#c9d3c4',gl:'#e4dccd',r:'#cfc8bd'},{w:'#efdfc8',s:'#f7eee1',g:'#b4c4b2',gl:'#dcd1bf',r:'#bdb5a8'},{w:'#ebd6ba',s:'#f5ead9',g:'#9fb59e',gl:'#d2c5b0',r:'#a39b8f'}][k];
  let o=`<rect x="${x0}" y="${top}" width="${x1-x0}" height="${905-top}" fill="${P.w}"/><rect x="${x0-3}" y="${top-5}" width="${x1-x0+6}" height="6" fill="${P.s}"/>`;
  o+=`<rect x="${f(x0+(x1-x0)*.55)}" y="${top-17}" width="20" height="12" rx="3" fill="${['#c3c9c8','#aeb6b5','#97a2a1'][k]}"/>`;
  const fh=60,cw=(x1-x0)/cols;let fl=0;
  for(let y=top+fh;y<890;y+=fh)o+=`<rect x="${x0-2}" y="${y}" width="${x1-x0+4}" height="4" fill="${P.s}"/>`;
  for(let y=top+18;y<850;y+=fh,fl++)for(let c=0;c<cols;c++){const wx=x0+cw*c+cw/2-7;
   o+=`<rect x="${f(wx)}" y="${y}" width="14" height="26" fill="${P.gl}"/><rect x="${f(wx-5)}" y="${y}" width="5" height="26" fill="${P.g}"/><rect x="${f(wx+14)}" y="${y}" width="5" height="26" fill="${P.g}"/>`;
   if((fl+c)%2==0)o+=`<path d="M${f(wx-8)} ${y+16}H${f(wx+22)}M${f(wx-8)} ${y+16}V${y+40}M${f(wx+22)} ${y+16}V${y+40}" stroke="${P.r}" stroke-width="1.2" fill="none"/>`}
  return o};
 let body=ghost(640,740,330,2,0)+ghost(730,812,400,2,0)+ghost(612,690,540,1,1)+ghost(680,790,600,2,2)
  +ghost(1400,1500,320,2,0)+ghost(1336,1420,420,2,1)+ghost(1440,1512,560,1,1)+ghost(1350,1470,640,2,2)+parts.map(q=>q.b).join('');
 /* front of the row: street trees, the cables and the wooden pole */
 let front=BC.tree(-318,905,240,150,{n:5,lobes:9,lean:4})+/* a street tree in the narrow gap between the two far-left buildings */BC.tree(373,905,215,118,{pal:['#2a4428','#38573a','#486a42','#5f824e','#82a065'],n:5,lobes:9,lean:0,crown:.42})+BC.tree(-23,905,220,190,{pal:['#55634a','#6b7a5c','#829170','#9dab89','#bcc6a8'],bark:'#6a5b4c',barkL:'#958571',twin:1,n:6,lobes:10,crown:.34,tw:.065})+BC.tree(2179,905,230,160,{n:5,lobes:9,lean:-4});
 let cab=`<path d="M690 1000V600M676 612H704M680 624H700" stroke="#6d665c" stroke-width="4"/>`;
 const A=[[-600,640],[-322,660],[-300,700],[-34,702],[-12,680],[362,680],[392,640],[612,660],[690,612]];
 for(let i=0;i<A.length-1;i++){const a=A[i],b=A[i+1];if(b[0]-a[0]<30)continue;for(let k=0;k<3;k++)cab+=sag([a[0],a[1]+k*5],[b[0],b[1]+k*4],rr(14,34),rr(.9,1.4))}
 cab+=sag([-322,600],[-14,640],30)+sag([364,560],[690,606],36)+sag([364,566],[690,616],48,1)+sag([612,620],[690,624],10);
 /* the right side gets the same tangle: bundles of three from the pole by our building to every wall, a few strays across */
 /* right side: the cables from the pole land on a junction box on the block's side edge and run up and down the edge in a conduit,
    never across the balconies; short spans hop the narrow gaps between buildings at the corners */
 for(let k=0;k<4;k++)cab+=sag([1488,646+k*4],[1504,676+k*3],4+k*2,rr(.9,1.3));
 cab+=`<path d="M1505 300V676M1509 300V676M1505 700V880M1509 700V860" stroke="#2f2c28" stroke-width="1.1" opacity=".6"/>`;
 for(const y of [340,420,500,580,760,840])cab+=`<rect x="1502" y="${y}" width="10" height="3" rx="1" fill="#5b5650" opacity=".7"/>`;
 for(const [a,b,y] of [[1880,1902,300],[2168,2190,330]])for(let k=0;k<3;k++)cab+=sag([a-2,y+k*5],[b+2,y+6+k*5],6+k*3,1);
 cab+=`<rect x="1502" y="676" width="12" height="24" rx="1.5" fill="#d9d4c8" stroke="#8f887b" stroke-width=".8"/>`;
 /* a string of lanterns across the lane between the old house and the block */
 const lan=[];let ln=sag([-300,640],[-14,620],46,1,.8);
 for(let k=1;k<6;k++){const t=k/6,x=-300+286*t,y=(1-t)*(1-t)*640+2*t*(1-t)*676+t*t*620;ln+=`<path d="M${f(x)} ${f(y)}v5" stroke="#2f2c28" stroke-width="1"/><path d="M${f(x-4)} ${f(y+5)}h8l-1.5 10h-5z" fill="${pick(['#d9a75a','#c0705a','#e2c27a'])}"/>`;lan.push([x,y+10])}
 front+=cab+ln;
 const fr=parts.map(q=>q.fr).join('')+front;
 /* one paint pass for the whole row */
 const blk=`<feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="41"/><feDisplacementMap in="SourceGraphic" scale="2.2" xChannelSelector="R" yChannelSelector="G"/>`;
 /* the row sits a little further back than our building: a breath of air between them */
 const haze=d?'.9 .02 0 0 .02 0 .84 0 0 .01 0 0 .82 0 .02 0 0 0 1 0':'.92 0 0 0 .07 0 .92 0 0 .065 0 0 .92 0 .06 0 0 0 1 0';
 let s=`<defs><filter id="${p}swa" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".007 .014" numOctaves="4" seed="5"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .2 1.4 0 0 0 -.56"/></filter>
 <filter id="${p}sgn" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="9"/><feColorMatrix values="0 0 0 0 .38 0 0 0 0 .28 0 0 0 0 .18 0 0 0 1.6 -.92"/></filter>
 <linearGradient id="${p}srim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6b27c" stop-opacity=".3"/><stop offset=".5" stop-color="#f6b27c" stop-opacity="0"/></linearGradient></defs>`+`<defs><filter id="${p}sp" filterUnits="userSpaceOnUse" x="-700" y="100" width="3400" height="900">${blk}${d?`<feColorMatrix values="${DK}"/>`:''}<feColorMatrix values="${haze}"/></filter></defs><g filter="url(#${p}sp)">${back}${body}${front}</g>`;
 if(!d) return BC.wrap(s);
 /* night: warm glass behind every railing, awning and line of washing */
 reseed(404);let glass='',spill='',lamps='';
 /* same light as our building: a warm lamp deep in the room (bright centre, amber edges), not a flat yellow pane;
    fewer rooms lit, a few others showing only a sliver of light between drawn curtains */
 let dark='';
 /* a lit room is a little scene, not a yellow pane: a warm wall with soft falloff, a lamp pool, curtains drawn to the sides,
    and the dark shapes of a shelf, a sofa back, a pendant or a plant; unlit rooms stay cool and dusky like the sky */
 /* a lit room seen from the street at dusk: a muted back wall, darker ceiling and floor, one light source with its own pool,
    furniture in silhouette, sliding-door frames, straight curtains, and a faint sky reflection on the glass.
    Light types vary like a real street: warm lamps, cool white LEDs, a dim corner lamp, the blue of a TV */
 const TONES={warm:['#b9875d','#ffe1aa','#e9c39a'],white:['#cfc8b8','#fbf7ee','#e9e3d6'],dim:['#7c5944','#f2c287','#c9a282'],tv:['#36344a','#cddaff','#5d5c74']};
 const room=(w,del,tone)=>{const L=w.x-w.w/2,T=+w.t,W=w.w,H=w.h,R=L+W,B=T+H,ink='#2e221d',[wall,lt,fab]=TONES[tone];
  let r=`<rect x="${f(L+1)}" y="${f(T+1)}" width="${f(W-2)}" height="${f(H-2)}" fill="${wall}"/>`;
  const lx=L+W*rr(.25,.75);
  /* the light pool on the back wall, soft and local, never filling the whole window */
  r+=`<ellipse cx="${f(lx)}" cy="${f(T+H*(tone==='white'?.3:.55))}" rx="${f(Math.max(W*.3,14))}" ry="${f(H*.6)}" fill="url(#${p}pool_${tone})"/>`;
  /* depth: ceiling and floor fall into shadow, corners darker */
  r+=`<rect x="${f(L+1)}" y="${f(T+1)}" width="${f(W-2)}" height="${f(H-2)}" fill="url(#${p}vg)"/><rect x="${f(L+1)}" y="${f(T+1)}" width="${f(W-2)}" height="${f(H-2)}" fill="url(#${p}hg)"/>`;
  /* the source itself */
  if(tone==='white')r+=`<rect x="${f(lx-W*.12)}" y="${f(T+3)}" width="${f(W*.24)}" height="2.2" rx="1" fill="#fffdf6"/>`;
  else if(tone==='tv'){const tw=Math.min(W*.3,26);r+=`<rect x="${f(lx-tw/2)}" y="${f(B-H*.52)}" width="${f(tw)}" height="${f(tw*.56)}" fill="#dfe9ff" opacity=".9"/><rect x="${f(lx-tw*.7)}" y="${f(B-H*.52-tw*.2)}" width="${f(tw*1.4)}" height="${f(tw)}" fill="#bcd0ff" opacity=".18"/>`}
  else{r+=`<path d="M${f(lx)} ${f(B-2)}V${f(T+H*.42)}" stroke="${ink}" stroke-width="1" opacity=".6"/><path d="M${f(lx-6)} ${f(T+H*.42)}l2.5 -${f(H*.13)}h7l2.5 ${f(H*.13)}z" fill="${lt}"/>`}
  /* furniture in silhouette */
  const k=rnd();
  if(W>34){
   if(k<.4){const cx=L+W*rr(.3,.7),sw=Math.min(W*.46,52);r+=`<path d="M${f(cx-sw/2)} ${f(B-1)}V${f(B-H*.3)}q0 -${f(H*.09)} ${f(sw*.1)} -${f(H*.09)}h${f(sw*.8)}q${f(sw*.1)} 0 ${f(sw*.1)} ${f(H*.09)}V${f(B-1)}z" fill="${ink}" opacity=".62"/>`}
   else if(k<.65){const sx=rnd()<.5?L+W*.08:R-W*.08-Math.min(W*.24,26),sw=Math.min(W*.24,26);r+=`<rect x="${f(sx)}" y="${f(T+H*.2)}" width="${f(sw)}" height="${f(H*.8-1)}" fill="${ink}" opacity=".55"/>`;for(let n=1;n<4;n++)r+=`<rect x="${f(sx+2)}" y="${f(T+H*.2+H*.19*n-3)}" width="${f(sw-4)}" height="2.4" fill="${lt}" opacity=".35"/>`}
   else if(k<.85){const tx=L+W*rr(.3,.7);r+=`<rect x="${f(tx-W*.18)}" y="${f(B-H*.3)}" width="${f(W*.36)}" height="2.4" fill="${ink}" opacity=".6"/><path d="M${f(tx-W*.15)} ${f(B-H*.3)}V${f(B-1)}M${f(tx+W*.15)} ${f(B-H*.3)}V${f(B-1)}" stroke="${ink}" stroke-width="1.6" opacity=".55"/>`}
   /* a picture on the wall */
   if(rnd()<.55){const px=L+W*rr(.2,.7),pw=Math.min(W*.16,16);r+=`<rect x="${f(px)}" y="${f(T+H*.24)}" width="${f(pw)}" height="${f(pw*.75)}" fill="none" stroke="${ink}" stroke-width="1.2" opacity=".5"/>`}
   /* sometimes someone is home */
   if(rnd()<.22){const hx=L+W*rr(.3,.7),hy=B-H*.48;r+=`<g fill="${ink}" opacity=".7"><circle cx="${f(hx)}" cy="${f(hy)}" r="${f(Math.min(H*.07,4.6))}"/><path d="M${f(hx-H*.12)} ${f(B-1)}V${f(hy+H*.17)}q0 -${f(H*.09)} ${f(H*.12)} -${f(H*.09)}q${f(H*.12)} 0 ${f(H*.12)} ${f(H*.09)}V${f(B-1)}z"/></g>`}
   if(rnd()<.35){const qx=rnd()<.5?L+W*.82:L+W*.14;r+=`<path d="M${f(qx)} ${f(B-2)}c-5 -8 -2 -18 0 -${f(H*.32)}c2 ${f(H*.12)} 7 ${f(H*.18)} 0 ${f(H*.32)}z" fill="#2f3a26" opacity=".6"/>`}
  }
  /* straight curtains, lit from inside, with a couple of folds */
  const cw=Math.min(W*.16,16);
  for(const [cx,dir] of [[L+1,1],[R-1-cw,-1]]){r+=`<rect x="${f(cx)}" y="${f(T+1)}" width="${f(cw)}" height="${f(H-2)}" fill="${fab}" opacity=".55"/><path d="M${f(cx+cw*.35)} ${f(T+1)}V${f(B-1)}M${f(cx+cw*.7)} ${f(T+1)}V${f(B-1)}" stroke="${ink}" stroke-width=".8" opacity=".22"/>`}
  /* a sheer curtain drawn across part of the glass: it glows and softens the room behind it */
  if(rnd()<.5){const sw=W*rr(.28,.48),sx=rnd()<.5?L+1:R-1-sw;r+=`<rect x="${f(sx)}" y="${f(T+1)}" width="${f(sw)}" height="${f(H-2)}" fill="${fab}" opacity=".3"/>`;for(let x=sx+5;x<sx+sw-2;x+=6)r+=`<path d="M${f(x)} ${f(T+1)}V${f(B-1)}" stroke="#fff6e6" stroke-width="1.6" opacity=".16"/>`}
  /* aluminium sliding-door frames */
  if(W>44){const n=W>110?3:2;for(let m=1;m<n;m++){const mx=L+W*m/n;r+=`<path d="M${f(mx)} ${f(T+1)}V${f(B-1)}" stroke="#3b3036" stroke-width="2.2" opacity=".7"/>`}}
  /* the dusk sky caught in the glass */
  r+=`<path d="M${f(L+1)} ${f(T+1)}h${f(W*.55)}l-${f(W*.35)} ${f(H*.7)}h-${f(W*.2)}z" fill="#d9c6e6" opacity=".13"/>`;
  return `<g class="glow" ${del}>${r}</g>`};
 parts.forEach(q=>q.W.forEach(w=>{const L=w.x-w.w/2,del=`style="transition-delay:${f(rr(.2,2.6))}s"`,u=rnd();
  if(u<.6){dark+=`<rect x="${f(L+1)}" y="${f(+w.t+1)}" width="${f(w.w-2)}" height="${f(w.h-2)}" fill="url(#${p}cool)"/>`;
   if(u<.16)glass+=`<g class="glow" ${del}><rect x="${f(w.x-1.6)}" y="${f(+w.t+2)}" width="3.2" height="${f(w.h-4)}" fill="#ffd28c" opacity=".7"/></g>`;return}
  const tone=pick(['warm','warm','warm','warm','warm','white','dim','dim','tv']),lt=TONES[tone][1],T=+w.t,H=w.h,B=T+H;
  glass+=room(w,del,tone);
  /* light leaving the window: a soft bloom on the facade around the opening, and a pool thrown onto the balcony floor */
  spill+=`<g class="glow" ${del}><rect x="${f(L+2)}" y="${f(T+2)}" width="${f(w.w-4)}" height="${f(H-4)}" fill="${lt}" filter="url(#${p}bloom)" opacity="${tone==='tv'?.22:tone==='dim'?.4:tone==='white'?.45:.6}"/>`+
   `<path d="M${f(L+3)} ${f(B)}H${f(L+w.w-3)}l${f(w.w*.14)} ${f(Math.min(H*.3,16))}H${f(L-w.w*.14)}z" fill="${lt}" filter="url(#${p}soft)" opacity=".4"/></g>`}));
 parts.forEach(q=>q.glows.forEach(g=>{
  if(g.shop){glass+=`<g class="glow" style="transition-delay:.2s"><rect x="${g.x}" y="${g.y+16}" width="${g.w}" height="${g.h-16}" fill="url(#${p}wg)" opacity=".42"/></g>`;spill+=`<ellipse class="glow" style="transition-delay:.2s" cx="${g.x+g.w*.32}" cy="${g.y+g.h*.62}" rx="${g.w*.34}" ry="${g.h*.42}" fill="url(#${p}sh)"/><ellipse class="glow" cx="${g.x+g.w/2}" cy="${g.y+g.h}" rx="${g.w*.75}" ry="26" fill="url(#${p}sh)"/>`}
  if(g.bx!=null)lamps+=`<circle class="glow" style="transition-delay:${f(rr(.4,1.6))}s" cx="${f(g.bx)}" cy="${f(g.by)}" r="2.4" fill="#ffe6b0"/><circle class="glow" cx="${f(g.bx)}" cy="${f(g.by)}" r="9" fill="url(#${p}sh)"/>`;
  if(g.lx!=null)lamps+=`<g class="glow"><circle cx="${g.lx}" cy="${g.ly}" r="34" fill="url(#${p}sh)"/><path d="M${g.lx-3.5} ${g.ly-7}h8l-1.5 14h-5z" fill="#ffe1a6"/></g>`}));
 lan.forEach(([x,y],k)=>{lamps+=`<g class="glow" style="transition-delay:${(.5+k*.25).toFixed(2)}s"><circle cx="${f(x)}" cy="${f(y)}" r="16" fill="url(#${p}sh)"/><path d="M${f(x-3)} ${f(y-5)}h6l-1 9h-4z" fill="#ffd590"/></g>`});
 s+=`<defs><linearGradient id="${p}sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7c27a"/><stop offset="1" stop-color="#ffe0a6"/></linearGradient>
 <radialGradient id="${p}wg" cx=".5" cy=".75" r=".75"><stop offset="0" stop-color="#ffdc9c"/><stop offset=".5" stop-color="#efaa60"/><stop offset="1" stop-color="#b9713d"/></radialGradient>
 <radialGradient id="${p}wg2" cx=".4" cy=".6" r=".8"><stop offset="0" stop-color="#ffe7b8"/><stop offset=".55" stop-color="#f3c27e"/><stop offset="1" stop-color="#c98d55"/></radialGradient>
 <radialGradient id="${p}wg3" cx=".6" cy=".65" r=".8"><stop offset="0" stop-color="#ffd9a8"/><stop offset=".55" stop-color="#e8a074"/><stop offset="1" stop-color="#a8604a"/></radialGradient>
 <filter id="${p}bloom" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="7"/></filter><filter id="${p}soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="3.5"/></filter>
 <radialGradient id="${p}pool_warm"><stop offset="0" stop-color="#ffe7b8" stop-opacity=".8"/><stop offset=".5" stop-color="#f0bf80" stop-opacity=".35"/><stop offset="1" stop-color="#e0a060" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}pool_dim"><stop offset="0" stop-color="#f6c88e" stop-opacity=".65"/><stop offset=".5" stop-color="#c98a55" stop-opacity=".25"/><stop offset="1" stop-color="#a06a44" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}pool_white"><stop offset="0" stop-color="#fffdf6" stop-opacity=".7"/><stop offset=".5" stop-color="#f1ede2" stop-opacity=".3"/><stop offset="1" stop-color="#e5ded0" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}pool_tv"><stop offset="0" stop-color="#d9e4ff" stop-opacity=".6"/><stop offset=".5" stop-color="#9fb0e0" stop-opacity=".22"/><stop offset="1" stop-color="#7a88c0" stop-opacity="0"/></radialGradient>
 <linearGradient id="${p}vg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20140f" stop-opacity=".62"/><stop offset=".24" stop-color="#20140f" stop-opacity="0"/><stop offset=".7" stop-color="#20140f" stop-opacity="0"/><stop offset="1" stop-color="#20140f" stop-opacity=".55"/></linearGradient>
 <linearGradient id="${p}hg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#20140f" stop-opacity=".5"/><stop offset=".24" stop-color="#20140f" stop-opacity="0"/><stop offset=".76" stop-color="#20140f" stop-opacity="0"/><stop offset="1" stop-color="#20140f" stop-opacity=".5"/></linearGradient>
 <radialGradient id="${p}ra" cx=".3" cy=".55" r=".85"><stop offset="0" stop-color="#f9dca6"/><stop offset=".28" stop-color="#e0a565"/><stop offset=".62" stop-color="#8f5d3b"/><stop offset="1" stop-color="#4a3328"/></radialGradient>
 <radialGradient id="${p}rb" cx=".7" cy=".5" r=".85"><stop offset="0" stop-color="#fbe2b0"/><stop offset=".3" stop-color="#e3aa6c"/><stop offset=".65" stop-color="#94603c"/><stop offset="1" stop-color="#4c3429"/></radialGradient>
 <radialGradient id="${p}rc" cx=".5" cy=".35" r=".9"><stop offset="0" stop-color="#f6d6a2"/><stop offset=".3" stop-color="#d99a62"/><stop offset=".66" stop-color="#85563a"/><stop offset="1" stop-color="#46302a"/></radialGradient>
 <radialGradient id="${p}rd" cx=".45" cy=".6" r=".85"><stop offset="0" stop-color="#f3cdb0"/><stop offset=".3" stop-color="#d4927a"/><stop offset=".65" stop-color="#7f5048"/><stop offset="1" stop-color="#43302f"/></radialGradient>
 <radialGradient id="${p}lp"><stop offset="0" stop-color="#ffeec4" stop-opacity=".9"/><stop offset=".3" stop-color="#f6c27e" stop-opacity=".55"/><stop offset=".65" stop-color="#e39a58" stop-opacity=".22"/><stop offset="1" stop-color="#d98a4a" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}lp2"><stop offset="0" stop-color="#ffe0c0" stop-opacity=".9"/><stop offset=".4" stop-color="#e9a07a" stop-opacity=".55"/><stop offset="1" stop-color="#b8664a" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}tv"><stop offset="0" stop-color="#dfe8ff" stop-opacity=".75"/><stop offset=".45" stop-color="#9fb2e0" stop-opacity=".35"/><stop offset="1" stop-color="#7a8cc0" stop-opacity="0"/></radialGradient>
 <linearGradient id="${p}rm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3328"/><stop offset=".55" stop-color="#6e4c36"/><stop offset="1" stop-color="#3e2b22"/></linearGradient>
 <linearGradient id="${p}fl2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3a28" stop-opacity="0"/><stop offset="1" stop-color="#5b3a28" stop-opacity=".35"/></linearGradient>
 <linearGradient id="${p}cool" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b4868" stop-opacity=".5"/><stop offset="1" stop-color="#2c2a3e" stop-opacity=".62"/></linearGradient>
 <radialGradient id="${p}sh"><stop offset="0" stop-color="#ffc77e" stop-opacity=".5"/><stop offset="1" stop-color="#ffc77e" stop-opacity="0"/></radialGradient>
 <filter id="${p}sk" filterUnits="userSpaceOnUse" x="-700" y="100" width="3400" height="900">${blk}${BLK}</filter>
 <g id="${p}frs">${fr}</g>
 <mask id="${p}sm" maskUnits="userSpaceOnUse" x="-700" y="100" width="3400" height="900"><rect x="-700" y="100" width="3400" height="900" fill="#fff"/><g filter="url(#${p}sk)"><use href="#${p}frs"/></g></mask></defs>`;
 /* like our building: frames, curtains and railings in front of the lit rooms read as dark silhouettes */
 /* (the fronts are written once in <defs> and reused, instead of being copied into the mask and the silhouettes) */
 s+=`<defs><filter id="${p}sx" filterUnits="userSpaceOnUse" x="-700" y="100" width="3400" height="900">${blk}<feColorMatrix values="0 0 0 0 .2 0 0 0 0 .16 0 0 0 0 .22 0 0 0 1 0"/></filter></defs>`;
 s+=`<g mask="url(#${p}sm)">${dark}${glass}</g><g filter="url(#${p}sx)" opacity=".42"><use href="#${p}frs"/></g><g style="mix-blend-mode:screen" opacity=".7">${spill}${lamps}</g>`;
 return BC.wrap(s);
};

/* foreground foliage: oleander and bougainvillea at the edges, closest to the eye */
BC.fg=function(p,d){
 reseed(509);let s='';
 const bush=(cx,cy,rx,ry,flw)=>{let g='';for(let i=0;i<150;i++){const a=rr(-Math.PI,Math.PI),dd=Math.sqrt(rnd()),x=cx+Math.cos(a)*rx*dd,y=cy+Math.sin(a)*ry*dd;g+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr(10,18))}" ry="${f(rr(3.4,5.6))}" transform="rotate(${f(rr(-60,60))} ${f(x)} ${f(y)})" fill="${pick(['#3f6236','#4d7240','#5b8148','#6f8f55','#355530'])}"/>`}
  if(flw)for(let k=0;k<9;k++)g+=BC.bunch(cx+rr(-rx*.8,rx*.8),cy-ry*rr(.1,.75),rr(12,20),rr(14,22),1);return g};
 s+=bush(-560,1000,180,120,1)+bush(-120,1012,150,84,0)+bush(250,1020,130,70,1)+bush(1600,1020,120,64,1)+bush(1960,1004,170,96,0)+bush(2420,1000,200,120,1);
 return BC.wrap(d?`<g filter="url(#${p}fgk)">${s}</g><filter id="${p}fgk"><feColorMatrix values=".42 .05 .03 0 0 .04 .38 .08 0 0 .08 .1 .5 0 .03 0 0 0 1 0"/></filter>`:s);
};
}
{
const {rr,pick,f,rnd}=BC;
const C=BC.C={st:'#E4CFB3',stL:'#efe2cb',stD:'#d1b693',jt:'#a3876a',sh:['#4f6e5d','#58786a','#466452','#5e7d69'],shD:'#2a4338',shL:'#a7c2ad',iron:'#2e3431',ter:'#BC7658',terD:'#8f523b',fr:'#f1ebdf'};

/* one louvered shutter leaf (abajour) */
BC.leaf=function(x,y,w,h,col,onWall){
 const st=3.2;let d='',l='';
 for(let yy=y+st+2.5;yy<y+h-st-1.5;yy+=4.3){if(Math.abs(yy-(y+h*.5))<2.6)continue;d+=`M${f(x+st)} ${f(yy)}H${f(x+w-st)}`;l+=`M${f(x+st)} ${f(yy+1.5)}H${f(x+w-st)}`}
 let s='';
 if(onWall) s+=`<rect x="${f(x-4.5)}" y="${f(y+4)}" width="5" height="${f(h-2)}" fill="#5b4430" opacity=".2"/>`;
 s+=`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${col}"/>`
  +`<path d="${d}" stroke="${C.shD}" stroke-opacity=".55" stroke-width="1.15"/><path d="${l}" stroke="${C.shL}" stroke-opacity=".34" stroke-width=".8"/>`
  +`<rect x="${f(x)}" y="${f(y+h*.5-1.8)}" width="${f(w)}" height="3.6" fill="${C.shD}" opacity=".45"/>`
  +`<rect x="${f(x+.8)}" y="${f(y+.8)}" width="${f(w-1.6)}" height="${f(h-1.6)}" fill="none" stroke="${C.shD}" stroke-opacity=".75" stroke-width="1.6"/>`
  +`<rect x="${f(x+w-2)}" y="${f(y+1)}" width="1.4" height="${f(h-2)}" fill="#cfe0d2" opacity=".35"/>`;
 if(rnd()<.6) s+=`<rect x="${f(x+rr(2,w*.4))}" y="${f(y+rr(4,h*.6))}" width="${f(rr(5,w*.5))}" height="${f(rr(8,h*.3))}" rx="3" fill="#e9efe4" opacity="${f(rr(.07,.15)*100)/100}"/>`;
 return s;
};

/* a window or balcony door with stone surround, glass, curtain, shutters, sill */
BC.win=function(p,o,wins){
 const {x,t,w=70,h=86,arch=false,state='open',cur=true,door=false,grille=false,fan=false}=o;
 const L=x-w/2,R=x+w/2,B=t+h,r=w/2,sp=arch?t+r:t;
 const shape=arch?`M${L} ${B}V${t+r}A${r} ${r} 0 0 1 ${R} ${t+r}V${B}Z`:`M${L} ${t}H${R}V${B}H${L}Z`;
 let s='';
 /* surround */
 s+=arch?`<path d="M${L-7} ${B}V${t+r}A${r+7} ${r+7} 0 0 1 ${R+7} ${t+r}V${B}Z" fill="${C.stL}"/><path d="M${x-5} ${t-8}h10l-2 10h-6z" fill="#f4ead8" stroke="${C.jt}" stroke-opacity=".4" stroke-width=".8"/>`
  :`<rect x="${L-7}" y="${t-8}" width="${w+14}" height="${h+8}" fill="${C.stL}"/><rect x="${L-11}" y="${t-12}" width="${w+22}" height="6" fill="#f3e8d4"/><rect x="${L-11}" y="${t-6}" width="${w+22}" height="3" fill="#8a7058" opacity=".18"/>`;
 s+=`<path d="${shape}" fill="url(#${p}in)"/>`;
 let fr='';
 /* glass casements */
 if(state!=='closed'||arch){
  const top=sp+1,gh=B-top-(door?h*.3:2);
  for(const [gx,gw] of [[L+2,w/2-2],[x,w/2-2]]){
   s+=`<rect x="${f(gx)}" y="${f(top)}" width="${f(gw)}" height="${f(gh)}" fill="url(#${p}gl)"/>`;
   fr+=`<rect x="${f(gx)}" y="${f(top)}" width="${f(gw)}" height="${f(gh)}" fill="none" stroke="${C.fr}" stroke-width="2.4"/><path d="M${f(gx)} ${f(top+gh/3)}h${f(gw)}M${f(gx)} ${f(top+gh*2/3)}h${f(gw)}" stroke="${C.fr}" stroke-width="1.5"/>`;
  }
  if(door) fr+=`<rect x="${L+2}" y="${f(B-h*.3)}" width="${w-4}" height="${f(h*.3)}" fill="#e6ddcc"/><path d="M${L+6} ${f(B-h*.26)}h${w/2-10}v${f(h*.22)}h-${w/2-10}zM${x+4} ${f(B-h*.26)}h${w/2-10}v${f(h*.22)}h-${w/2-10}z" fill="none" stroke="#b9ab94" stroke-width="1.2"/><path d="M${x} ${sp}V${B}" stroke="${C.fr}" stroke-width="2.4"/>`;
 }
 if(arch&&fan){
  const cols=['#d9a75a','#86aabb','#c0705a','#e2c27a','#7fa0ae'];let fd='';
  for(let i=0;i<5;i++){const a1=Math.PI*(1-i/5),a2=Math.PI*(1-(i+1)/5);fd+=`<path d="M${x} ${t+r}L${f(x+Math.cos(a1)*(r-2))} ${f(t+r-Math.sin(a1)*(r-2))}A${r-2} ${r-2} 0 0 1 ${f(x+Math.cos(a2)*(r-2))} ${f(t+r-Math.sin(a2)*(r-2))}Z" fill="${cols[i]}" opacity=".62"/>`}
  fr+=fd+`<path d="M${L+2} ${t+r}H${R-2}" stroke="${C.fr}" stroke-width="2.4"/><circle cx="${x}" cy="${t+r}" r="5" fill="none" stroke="${C.fr}" stroke-width="1.6"/>`;
 }
 /* sheer curtain */
 if(cur&&state!=='closed'){
  fr+=`<path d="M${L+3} ${sp+3}H${f(x-3)}C${f(x-12)} ${f(sp+h*.35)} ${f(x-2)} ${f(B-h*.3)} ${f(x-9)} ${B-3}H${L+3}Z" fill="#f8f2e6" opacity=".62"/>`
   +`<path d="M${L+9} ${sp+4}V${B-4}M${L+16} ${sp+4}C${L+19} ${f(sp+h*.4)} ${L+14} ${f(B-h*.3)} ${L+17} ${B-4}" stroke="#d9ccb5" stroke-width="1" opacity=".55" fill="none"/>`;
 }
 /* reveal shadows: sun from the upper right */
 fr+=`<rect x="${L}" y="${sp}" width="${w}" height="7" fill="#22180f" opacity=".26"/><rect x="${R-6}" y="${sp}" width="6" height="${h-(sp-t)}" fill="#22180f" opacity=".2"/>`;
 if(arch) fr+=`<path d="M${L} ${t+r}A${r} ${r} 0 0 1 ${R} ${t+r}h-6A${r-6} ${r-4} 0 0 0 ${L+3} ${t+r}z" fill="#22180f" opacity=".2"/>`;
 /* shutters */
 const lh=B-sp,col=pick(C.sh),half=w/2;
 if(state==='closed') fr+=BC.leaf(L,sp,half,lh,col)+BC.leaf(x,sp,half,lh,col);
 if(state==='open') fr+=BC.leaf(L-half-3,sp,half,lh,col,1)+BC.leaf(R+3,sp,half,lh,col,1);
 if(state==='half') fr+=BC.leaf(L-half-3,sp,half,lh,col,1)+BC.leaf(x,sp,half,lh,col);
 if(grille){let g='';for(let gx=L+6;gx<R;gx+=8.5)g+=`M${f(gx)} ${sp}V${B}`;g+=`M${L} ${sp+14}H${R}M${L} ${B-12}H${R}`;fr+=`<path d="${g}" stroke="${C.iron}" stroke-width="1.8" opacity=".9"/>`;
  for(let gx=L+10;gx<R-4;gx+=8.5)fr+=`<circle cx="${f(gx)}" cy="${sp+7}" r="2.6" fill="none" stroke="${C.iron}" stroke-width="1.2"/>`}
 /* sill + its shadow + a water streak */
 if(!door){fr+=`<rect x="${L-10}" y="${B}" width="${w+20}" height="6" fill="#f2e7d3"/><rect x="${L-10}" y="${B+6}" width="${w+20}" height="6" fill="url(#${p}sd)"/>`;
  if(rnd()<.55)fr+=`<rect x="${f(x+rr(-w*.4,w*.3))}" y="${B+8}" width="${f(rr(4,9))}" height="${f(rr(16,34))}" rx="3" fill="url(#${p}stk)"/>`}
 s+=fr;
 wins.push({x,t,w,h,arch,state,door,front:fr});
 return s;
};

/* balcony: wall shadow, slab, wrought-iron railing; contents drawn between */
BC.slab=function(x1,x2,yb){
 return `<path d="M${x1-5} ${yb+13}H${x2+5}L${x2-13} ${yb+36}H${x1-23}Z" fill="#5b4430" opacity=".15"/>`
  +`<rect x="${x1-6}" y="${yb-1}" width="${x2-x1+12}" height="10" fill="${C.stL}"/><rect x="${x1-6}" y="${yb-1}" width="${x2-x1+12}" height="2" fill="#fbf3e4"/><rect x="${x1-6}" y="${yb+9}" width="${x2-x1+12}" height="5" fill="#7a624b" opacity=".38"/>`;
};
BC.rail=function(x1,x2,yb,h=46){
 const top=yb-h;let b='',sh='',c='';
 for(let x=x1+4;x<x2-2;x+=9){b+=`M${f(x)} ${top+3}V${yb-2}`}
 for(let x=x1+8.5;x<x2-6;x+=9){c+=`<circle cx="${f(x)}" cy="${top+11}" r="2.9" fill="none" stroke="${C.iron}" stroke-width="1.25"/><circle cx="${f(x)}" cy="${yb-11}" r="2.9" fill="none" stroke="${C.iron}" stroke-width="1.25"/>`}
 const mx=(x1+x2)/2;
 sh=`<g transform="translate(-13 7)" opacity=".13"><path d="${b}" stroke="#3a2a1c" stroke-width="1.8"/><rect x="${x1}" y="${top}" width="${x2-x1}" height="3.5" fill="#3a2a1c"/></g>`;
 return sh+`<path d="${b}" stroke="${C.iron}" stroke-width="1.7"/>`+c
  +`<rect x="${mx-12}" y="${top+16}" width="24" height="${h-30}" rx="12" fill="none" stroke="${C.iron}" stroke-width="1.6"/><path d="M${mx} ${top+18}V${yb-14}M${mx-10} ${top+h/2}H${mx+10}" stroke="${C.iron}" stroke-width="1.2"/>`
  +`<rect x="${x1}" y="${top}" width="${x2-x1}" height="3.6" rx="1.5" fill="${C.iron}"/><rect x="${x1}" y="${top}" width="${x2-x1}" height="1" fill="#8d958f" opacity=".7"/><rect x="${x1}" y="${yb-5}" width="${x2-x1}" height="2.6" fill="${C.iron}"/>`;
};

/* terracotta pot and plants */
BC.pot=function(x,yb,w,h,col=C.ter){
 return `<path d="M${x-w/2} ${yb-h}H${x+w/2}L${f(x+w*.38)} ${yb}H${f(x-w*.38)}Z" fill="${col}"/><rect x="${f(x-w/2-1.5)}" y="${yb-h-3}" width="${w+3}" height="5" rx="1.5" fill="#cf8a6a"/><path d="M${f(x+w*.2)} ${yb-h+2}L${f(x+w*.15)} ${yb-1}" stroke="#f0b493" stroke-width="2.4" opacity=".45"/><path d="M${f(x-w*.42)} ${yb-h+2}L${f(x-w*.33)} ${yb-1}" stroke="#5d321f" stroke-width="2.4" opacity=".3"/>`;
};
BC.plant=function(x,y,r,kind){
 const lc=kind==='herb'?['#6f9a52','#7fa95d','#5f8a49']:kind==='jas'?['#4f6e45','#5e7c50','#3f5c3a']:['#4f7144','#5f8550','#6a8f55','#43633d'];
 let s='';const n=kind==='herb'?26:22;
 for(let i=0;i<n;i++){const a=rr(-Math.PI,0),d=rr(0,r),rx=kind==='herb'?rr(2.2,3.6):rr(3.2,5.6);
  s+=`<ellipse cx="${f(x+Math.cos(a)*d*1.15)}" cy="${f(y+Math.sin(a)*d*.85)}" rx="${f(rx)}" ry="${f(rx*.55)}" transform="rotate(${f(a*57+90)} ${f(x+Math.cos(a)*d*1.15)} ${f(y+Math.sin(a)*d*.85)})" fill="${pick(lc)}"/>`}
 if(kind==='ger'){for(let k=0;k<3;k++){const cx=x+rr(-r*.7,r*.7),cy=y-rr(r*.4,r*1.05);for(let i=0;i<7;i++)s+=`<circle cx="${f(cx+rr(-4,4))}" cy="${f(cy+rr(-3.5,3))}" r="${f(rr(1.8,2.8))}" fill="${pick(['#d4565e','#e06c66','#c44a5a','#ea8a7c'])}"/>`}}
 if(kind==='jas'){for(let i=0;i<16;i++)s+=`<circle cx="${f(x+rr(-r,r))}" cy="${f(y-rr(0,r))}" r="${f(rr(1.2,2))}" fill="#fbf7ee"/>`}
 return s;
};

/* a hand-painted tree: a sturdy trunk that forks low, boughs reaching into the crown, and a crown built from
   lobes of foliage, each painted shade, body, sunlit top, with gaps where the branches show through */
BC.tree=function(x,base,h,w,o={}){
 const pal=o.pal||['#2c4529','#3b5a34','#4b6c40','#62834e','#86a267'],bark=o.bark||'#5e4b3b',barkL=o.barkL||'#8a735c';
 const lean=o.lean||0,rx=w/2,cTop=base-h,ry=h*(o.crown||.36),cy=cTop+ry,fork=o.fork?base-h*o.fork:Math.min(base-h*.18,cy+ry*.55),tw=Math.max(5,w*(o.tw||.07));
 let s=`<ellipse cx="${f(x+10)}" cy="${f(base+2)}" rx="${f(rx*.8)}" ry="6" fill="#3a2a1c" opacity=".14"/>`;
 /* trunk(s): tapered, a little twisted; olives split into two stems */
 const stems=o.twin?[[-tw*.7,-rx*.22],[tw*.6,rx*.2]]:[[0,lean]];let tr='';
 stems.forEach(([dx,ex])=>{const t=o.twin?tw*.72:tw,bx=x+dx,tx=x+ex;
  tr+=`<path d="M${f(bx-t)} ${base}C${f(bx-t*1.1)} ${f(base-(base-fork)*.4)} ${f(tx-t*.4+(o.twin?ex*.3:0))} ${f(fork+(base-fork)*.25)} ${f(tx-t*.5)} ${f(fork)}L${f(tx+t*.5)} ${f(fork)}C${f(tx+t*.6)} ${f(fork+(base-fork)*.3)} ${f(bx+t*.9)} ${f(base-(base-fork)*.4)} ${f(bx+t*1.15)} ${base}Z" fill="${bark}"/>`;
  tr+=`<path d="M${f(bx+t*.4)} ${base-2}C${f(bx+t*.5)} ${f(base-(base-fork)*.45)} ${f(tx+t*.1)} ${f(fork+(base-fork)*.3)} ${f(tx+t*.2)} ${f(fork+3)}" stroke="${barkL}" stroke-width="${f(t*.3)}" fill="none" opacity=".75"/>`;
  if(o.twin)tr+=`<path d="M${f(bx-t*.3)} ${f(base-(base-fork)*.3)}c${f(t*.4)} -8 ${f(-t*.3)} -16 ${f(t*.2)} -26" stroke="#3f3226" stroke-width="1.2" fill="none" opacity=".5"/>`});
 tr+=`<path d="M${f(x-tw*1.2)} ${base}q-${f(tw*.9)} 2 -${f(tw*1.8)} 3h${f(tw*1.6)}zM${f(x+tw*1.2)} ${base}q${f(tw*.9)} 2 ${f(tw*1.9)} 3h-${f(tw*1.7)}z" fill="${bark}"/>`;
 /* boughs spreading from the fork into the crown */
 let bo='';const n=o.n||5;
 for(let k=0;k<n;k++){const u=(k+.5)/n,ax=x+lean+(u-.5)*2*rx*rr(.55,.8),ay=cy-ry*rr(.05,.55)+Math.abs(u-.5)*ry*.6;
  const sx=x+(stems.length>1?(u<.5?stems[0][1]:stems[1][1]):lean);
  bo+=`<path d="M${f(sx)} ${f(fork+2)}Q${f((sx+ax)/2+rr(-8,8))} ${f(fork-(fork-ay)*.25)} ${f(ax)} ${f(ay)}" stroke="${bark}" stroke-width="${f(tw*rr(.38,.55))}" fill="none" stroke-linecap="round"/>`;
  bo+=`<path d="M${f((sx+ax)/2)} ${f((fork+ay)/2)}q${f(rr(-14,14))} ${f(-rr(10,22))} ${f(rr(-20,20))} ${f(-rr(18,34))}" stroke="${bark}" stroke-width="${f(tw*.22)}" fill="none" stroke-linecap="round"/>`}
 /* crown lobes laid out over an irregular dome */
 const L=[];const m=o.lobes||9;
 for(let k=0;k<m;k++){const a=Math.PI*(1.05+ .9*(k/(m-1)))+rr(-.12,.12),d=rr(.55,.82);L.push([x+lean+Math.cos(a)*rx*d,cy+Math.sin(a)*ry*d*.9+ry*.18,rx*rr(.3,.4)])}
 for(let k=0;k<Math.round(m*.5);k++)L.push([x+lean+rr(-rx*.4,rx*.4),cy+rr(-ry*.35,ry*.25),rx*rr(.3,.38)]);
 L.sort((p,q)=>p[1]-q[1]);
 const blob=(cx,cyy,r,c,op=1)=>{let g='';const k=8;for(let i=0;i<k;i++){const a=i/k*6.28+rr(-.35,.35),d=r*rr(.38,.6);g+=`<circle cx="${f(cx+Math.cos(a)*d)}" cy="${f(cyy+Math.sin(a)*d*.8)}" r="${f(r*rr(.34,.52))}" fill="${c}"/>`}return `<g opacity="${op}">${g}<circle cx="${f(cx)}" cy="${f(cyy)}" r="${f(r*.62)}" fill="${c}"/></g>`};
 const leaves=(cx,cyy,r,cols,nn)=>{let g='';for(let i=0;i<nn;i++){const a=rr(-3.0,-.1),d=r*rr(.25,.78),lx=cx+Math.cos(a)*d,ly=cyy+Math.sin(a)*d*.8,lr=r*rr(.07,.11);g+=`<ellipse cx="${f(lx)}" cy="${f(ly)}" rx="${f(lr)}" ry="${f(lr*.55)}" transform="rotate(${f(rr(-50,50))} ${f(lx)} ${f(ly)})" fill="${pick(cols)}"/>`}return g};
 let back='',front='';
 L.forEach(([cx,cyy,r],i)=>{const g=blob(cx-r*.12,cyy+r*.16,r*1.02,pal[0])+blob(cx,cyy,r*.92,pal[1])+blob(cx+r*.12,cyy-r*.14,r*.66,pal[2])+blob(cx+r*.24,cyy-r*.3,r*.36,pal[3],.9)+leaves(cx,cyy-r*.1,r*1.08,[pal[3],pal[4],pal[2]],22)+leaves(cx-r*.1,cyy+r*.2,r*1.05,[pal[0],pal[1]],10);
  if(i<L.length*.45)back+=g;else front+=g});
 s+=back+tr+bo+front;
 /* (no loose leaves floating off the crown: the outline stays a clean, soft dome) */
 /* grass and a few wildflowers around the foot of the tree */
 let gr='';const gw=Math.max(rx*.75,52);
 gr+=`<ellipse cx="${f(x)}" cy="${base+1}" rx="${f(gw*1.05)}" ry="6" fill="#6f9150" opacity=".55"/>`;
 for(let i=0;i<80;i++){const gx=x+rr(-gw,gw),gh=rr(8,20)*(1-Math.abs(gx-x)/gw*.5),lean2=rr(-3,3);gr+=`<path d="M${f(gx-1.4)} ${base+2}Q${f(gx+lean2*.5)} ${f(base-gh*.6)} ${f(gx+lean2)} ${f(base-gh)}Q${f(gx+lean2*.3+.6)} ${f(base-gh*.5)} ${f(gx+1.4)} ${base+2}Z" fill="${pick(['#5f7f45','#6f9150','#83a35e','#4f6d3c'])}"/>`}
 for(let i=0;i<26;i++){const fx2=x+rr(-gw*.9,gw*.9),fy=base-rr(7,17),fc=pick(['#d4565e','#f3efe4','#f0c54a','#c97a9a','#e7896f']);gr+=`<path d="M${f(fx2)} ${base}V${f(fy)}" stroke="#5f7f45" stroke-width=".9"/><circle cx="${f(fx2)}" cy="${f(fy)}" r="${f(rr(2.4,3.6))}" fill="${fc}"/><circle cx="${f(fx2)}" cy="${f(fy)}" r=".7" fill="#f6d27a"/>`}
 s+=gr;
 return s;
};

/* bougainvillea: bract clusters with leaves */
/* a low rounded garden shrub sitting on the pavement, optionally dotted with small flowers */
BC.shrub=function(x,base,w,h,fl){const {rr,f}=BC;let o=`<ellipse cx="${x}" cy="${base}" rx="${f(w*.55)}" ry="4" fill="#3a2a1c" opacity=".15"/>`;
 const G=['#355a33','#43693d','#527a49','#6a9158','#86aa6c'];
 for(let k=0;k<G.length;k++){const n=7-k;for(let i=0;i<n;i++){const t=(i+.5)/n,cx=x-w/2+w*t+rr(-4,4),cy=base-h*(.35+.12*k)-Math.sin(t*Math.PI)*h*.3+rr(-3,3),r=rr(w*.12,w*.2)*(1-k*.12);
  o+=`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(r)}" ry="${f(r*.85)}" fill="${G[k]}"/>`}}
 if(fl)for(let i=0;i<9;i++)o+=`<circle cx="${f(x+rr(-w*.42,w*.42))}" cy="${f(base-h*rr(.3,.85))}" r="${f(rr(1.8,2.8))}" fill="${fl}"/>`;
 return o};
BC.bunch=function(x,y,r,n,dense){
 let s='';
 for(let i=0;i<Math.round(n*.45);i++){const a=rr(0,6.28),d=rr(0,r);s+=`<ellipse cx="${f(x+Math.cos(a)*d)}" cy="${f(y+Math.sin(a)*d*.8)}" rx="${f(rr(3.4,5.6))}" ry="${f(rr(1.8,2.8))}" transform="rotate(${f(rr(0,180))} ${f(x+Math.cos(a)*d)} ${f(y+Math.sin(a)*d*.8)})" fill="${pick(['#5d7650','#6c8659','#4d6644','#7a9463'])}"/>`}
 for(let i=0;i<n;i++){const a=rr(0,6.28),d=rr(0,r)*(dense?.85:1);const cx=x+Math.cos(a)*d,cy=y+Math.sin(a)*d*.8;
  s+=`<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rr(2.6,4.6))}" ry="${f(rr(2.2,3.6))}" transform="rotate(${f(rr(0,180))} ${f(cx)} ${f(cy)})" fill="${pick(['#C4778C','#d1859a','#b4627c','#dc9aac','#c96f89','#e4b0bd'])}" opacity="${f(rr(.82,.97)*100)/100}"/>`}
 return s;
};
}
{
const {rr,pick,f,reseed,rnd}=BC;const C=BC.C;
/* surroundings: garden walls, cypresses, an olive tree, bougainvillea over the walls (no neighbour houses) */
BC.nbr=function(p,wins){
 let s='';
 /* the garden on the left: an old olive and a carob beside the building, both painted leaf by leaf */
 /* left of our building: a pair of street trees, one a little taller than the other */
 s+=BC.tree(636,902,215,104,{pal:['#2a4428','#38573a','#486a42','#5f824e','#82a065'],n:5,lobes:9,lean:-2,crown:.42})+BC.tree(712,902,250,104,{pal:['#2a4428','#38573a','#486a42','#5f824e','#82a065'],n:5,lobes:9,lean:2,crown:.42});
 /* right of our building: one tall old tree with a broad, natural spreading crown */
 s+=BC.tree(1440,902,345,250,{pal:['#2a4428','#38573a','#486a42','#5f824e','#82a065'],n:6,lobes:12,lean:22,crown:.4,fork:.42,tw:.085});
 /* company for the two street trees: a low jasmine and a hibiscus at their feet, and a couple of terracotta pots, so they sit in a little garden instead of standing alone */
 s+=BC.shrub(592,903,50,30,'#f6f1e6')+BC.shrub(790,903,44,26,'#d9506a')+BC.pot(752,903,20,18)+BC.plant(752,885,16,'ger');
 s+=BC.shrub(1366,903,50,30,'#d9506a')+BC.shrub(1470,903,56,34,'#f6f1e6')+BC.pot(1446,903,18,16,'#b46f52')+BC.plant(1446,887,14,'herb');
 /* the left pole feeds our building too: three cables to a junction box on the side wall */
 s+=`<path d="M690 612Q738 652 776 640M690 618Q740 662 776 648M694 624Q742 668 778 656" fill="none" stroke="#33312c" stroke-width="1.2" opacity=".72"/><rect x="772" y="634" width="12" height="26" rx="1.5" fill="#d9d4c8" stroke="#8f887b" stroke-width=".8"/><path d="M778 660V820" stroke="#33312c" stroke-width="1.2" opacity=".55"/>`;
 s+=`<path d="M1486 902V640M1474 652H1498M1478 664H1494" stroke="#6d665c" stroke-width="4"/>`;
 /* a street lamp on the pavement, cast iron with a lantern head */
 /* (streetlamps removed) */
 return s;
};
BC.house=function(p,d){
 reseed(97);const wins=[];
 const X0=800,X1=1340,G=900;
 let s=`<defs>
 <linearGradient id="${p}in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a302a"/><stop offset="1" stop-color="#5f5146"/></linearGradient>
 <linearGradient id="${p}gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dbeaee" stop-opacity=".55"/><stop offset=".44" stop-color="#9fbfca" stop-opacity=".25"/><stop offset=".5" stop-color="#eef6f6" stop-opacity=".5"/><stop offset=".58" stop-color="#9fbfca" stop-opacity=".2"/><stop offset="1" stop-color="#6c8d99" stop-opacity=".18"/></linearGradient>
 <linearGradient id="${p}sd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b513b" stop-opacity=".3"/><stop offset="1" stop-color="#6b513b" stop-opacity="0"/></linearGradient>
 <linearGradient id="${p}stk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b6450" stop-opacity=".2"/><stop offset="1" stop-color="#7b6450" stop-opacity="0"/></linearGradient>
 <linearGradient id="${p}lt" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff0cc" stop-opacity=".55"/><stop offset=".5" stop-color="#fff1d2" stop-opacity="0"/><stop offset="1" stop-color="#5c4532" stop-opacity=".2"/></linearGradient>
 <linearGradient id="${p}ao" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3626" stop-opacity="0"/><stop offset="1" stop-color="#4a3626" stop-opacity=".26"/></linearGradient>
 <linearGradient id="${p}sw" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f7457"/><stop offset="1" stop-color="#b89c7b"/></linearGradient>
 <linearGradient id="${p}gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9dcc7"/><stop offset=".4" stop-color="#efe5d4"/><stop offset="1" stop-color="#FAF6EE"/></linearGradient>
 <clipPath id="${p}fc"><rect x="${X0}" y="248" width="${X1-X0}" height="${G-248}"/></clipPath>
 <filter id="${p}pt" filterUnits="userSpaceOnUse" x="-700" y="100" width="3400" height="840"><feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/></filter>
 <filter id="${p}wa" filterUnits="userSpaceOnUse" x="${X0}" y="248" width="${X1-X0}" height="${G-248}"><feTurbulence type="fractalNoise" baseFrequency=".007 .014" numOctaves="4" seed="5"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .2 1.4 0 0 0 -.56"/></filter>
 <filter id="${p}gn" filterUnits="userSpaceOnUse" x="${X0}" y="248" width="${X1-X0}" height="${G-248}"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="1" seed="9"/><feColorMatrix values="0 0 0 0 .38 0 0 0 0 .28 0 0 0 0 .18 0 0 0 1.6 -.92"/></filter>
 </defs>`;
 /* ground: garden wall on the left, pavement, street fading into the page */
 s+=`<rect x="-900" y="${G}" width="3600" height="120" fill="url(#${p}gr)"/><path d="M-900 ${G+34}H2700" stroke="#d6c6ad" stroke-width="3"/><path d="M-900 ${G+37}H2700" stroke="#fbf6ec" stroke-width="2"/>`;
 let tl='';for(let x=-880;x<2700;x+=46)tl+=`M${x} ${G+2}l-6 30`;s+=`<path d="${tl}" stroke="#d9cbb4" stroke-width="1" opacity=".7"/>`;
 s+=`<path d="M${X0} ${G}H${X1}L${X1-34} ${G+32}H${X0-60}Z" fill="#5b4430" opacity=".12"/>`;

 /* ---------- the painted building (static, one filter pass) ---------- */
 let b='';
 b+=`<path d="M772 262L${X0} 248V${G}L772 ${G-6}Z" fill="url(#${p}sw)"/><path d="M786 300V${G-4}" stroke="#7a6047" stroke-width="3" opacity=".5"/>`;
 b+=`<rect x="${X0}" y="248" width="${X1-X0}" height="${G-248}" fill="${C.st}"/>`;
 /* ashlar stone courses with tonal variation */
 let jo='',bl='';
 for(let y=272;y<G;){const ch=y>=752?24:20;let x=X0+rr(-30,0);
  while(x<X1){const w=y>=752?rr(56,92):rr(36,70);const t=rnd();
   if(t<.55)bl+=`<rect x="${f(Math.max(x,X0))}" y="${y}" width="${f(Math.min(w,X1-Math.max(x,X0)))}" height="${ch}" fill="${pick(['#ead8bd','#dcc29f','#e8d2b2','#d8bf9c','#efdec5','#e0c7a5'])}" opacity="${f(rr(.35,.9)*100)/100}"/>`;
   if(x+w<X1-2)jo+=`M${f(x+w)} ${y}v${ch}`;x+=w}
  jo+=`M${X0} ${y}H${X1}`;y+=ch}
 b+=bl+`<path d="${jo}" stroke="${C.jt}" stroke-width="${.9}" opacity=".42"/>`;
 b+=`<rect x="${X0}" y="752" width="${X1-X0}" height="${G-752}" fill="#c2a27c" opacity=".14"/>`;
 /* quoins */
 for(let y=276,i=0;y<748;y+=40,i++){b+=`<rect x="${X0}" y="${y}" width="${i%2?22:34}" height="38" fill="#f0e3cd" opacity=".5"/><rect x="${X1-(i%2?34:22)}" y="${y}" width="${i%2?34:22}" height="38" fill="#f6ead6" opacity=".55"/>`}
 /* floor bands */
 for(const y of [392,512,632]) b+=`<rect x="796" y="${y-3}" width="548" height="7" fill="${C.stL}"/><rect x="796" y="${y+4}" width="548" height="5" fill="url(#${p}sd)"/>`;
 b+=`<rect x="792" y="746" width="556" height="11" fill="#f1e6d2"/><rect x="792" y="746" width="556" height="2" fill="#fbf4e6"/><rect x="792" y="757" width="556" height="7" fill="url(#${p}sd)"/>`;

 /* windows and doors, floor by floor (ground, 1, 2, 3, 4) */
 const W=o=>BC.win(p,o,wins);
 b+=W({x:880,t:782,w:62,h:78,state:'closed',grille:true,cur:false})+W({x:1260,t:782,w:62,h:78,state:'closed',grille:true,cur:false});
 b+=W({x:880,t:652,state:'open'})+W({x:1260,t:652,state:'closed'});
 /* first floor: the same tall double door as the floors above, with a quiet stone keystone */
 b+=W({x:1070,t:642,w:92,h:108,door:true,state:'open'});
 b+=`<path d="M1063 626h14l-2 9h-10z" fill="#f4ead8" stroke="${C.jt}" stroke-opacity=".4" stroke-width=".8"/>`;
 b+=W({x:880,t:532,state:'closed'})+W({x:1070,t:522,w:92,h:108,door:true,state:'open'})+W({x:1260,t:532,state:'open',cur:false});
 b+=W({x:880,t:412,state:'none'})+W({x:1070,t:402,w:92,h:108,door:true,state:'half'})+W({x:1260,t:402,w:70,h:108,door:true,state:'open'});
 b+=W({x:880,t:292,state:'half'})+W({x:1070,t:282,w:92,h:108,door:true,state:'closed'})+W({x:1260,t:292,state:'closed'});
 /* window box under the second-floor window */
 b+=`<rect x="1222" y="624" width="76" height="13" rx="2" fill="${C.ter}"/><rect x="1222" y="624" width="76" height="3" fill="#d79a7b"/>`+BC.plant(1260,624,22,'herb');

 /* entrance */
 b+=`<path d="M1018 ${G}V808A52 52 0 0 1 1122 808V${G}Z" fill="#efe2cb"/><path d="M1030 ${G}V808A40 40 0 0 1 1110 808V${G}Z" fill="url(#${p}in)"/>`;
 let sun='';for(let i=1;i<8;i++){const a=Math.PI*i/8;sun+=`M1070 808L${f(1070-Math.cos(a)*38)} ${f(808-Math.sin(a)*38)}`}
 b+=`<path d="M1032 808A38 38 0 0 1 1108 808Z" fill="#ead7b0" opacity=".55"/><path d="${sun}M1050 808A20 20 0 0 1 1090 808" stroke="${C.iron}" stroke-width="1.6" fill="none"/>`;
 b+=`<rect x="1032" y="810" width="76" height="${G-810}" fill="#2f4a3e"/><rect x="1038" y="818" width="27" height="58" fill="url(#${p}gl)"/><rect x="1075" y="818" width="27" height="58" fill="url(#${p}gl)"/>`;
 let dg='';for(let x=1042;x<1102;x+=6.5){if(x>1063&&x<1077)continue;dg+=`M${f(x)} 818v58`}b+=`<path d="${dg}M1032 847H1108" stroke="#22362d" stroke-width="1.4"/><path d="M1070 810V${G}" stroke="#1f3129" stroke-width="2"/><rect x="1063" y="852" width="3" height="10" rx="1.5" fill="#c9a25a"/><rect x="1074" y="852" width="3" height="10" rx="1.5" fill="#c9a25a"/>`;
 b+=`<rect x="1032" y="${G-6}" width="76" height="6" fill="#1f3129" opacity=".5"/><path d="M1030 808A40 40 0 0 1 1110 808" fill="none" stroke="#22180f" stroke-opacity=".22" stroke-width="7"/>`;
 b+=`<rect x="1133" y="806" width="3" height="16" fill="${C.iron}"/><path d="M1129 820h11l-2 22h-7z" fill="#f4e6c4" stroke="${C.iron}" stroke-width="1.4"/><rect x="1128" y="817" width="13" height="4" fill="${C.iron}"/>`;
 b+=`<rect x="1140" y="852" width="20" height="13" rx="2" fill="#3f6f9a"/><text x="1150" y="862" font-size="9" text-anchor="middle" fill="#f3efe6" font-family="Amiri,serif">١٢</text><rect x="1005" y="832" width="10" height="17" rx="1.5" fill="#cfc8bb" stroke="#9e958a" stroke-width=".8"/>`;

 /* balconies: shadows, slabs, contents, railings */
 let fore='';
 fore+=BC.slab(948,1192,752)+BC.pot(966,746,18,16)+BC.plant(966,730,16,'ger')+BC.pot(1174,746,18,16)+BC.plant(1174,730,16,'ger')+BC.rail(948,1192,752);
 fore+=BC.slab(990,1150,632)+BC.pot(1132,626,16,14)+BC.plant(1132,612,14,'herb')+BC.rail(990,1150,632);
 fore+=BC.slab(960,1350,512);
 fore+=`<path d="M1118 512V470h3M1121 476h18M1139 512V476" stroke="${C.iron}" stroke-width="2" fill="none"/><path d="M1206 512V470h-3M1203 476h-18M1185 512V476" stroke="${C.iron}" stroke-width="2" fill="none"/>`;
 fore+=`<path d="M1162 466V512M1150 512h24" stroke="${C.iron}" stroke-width="2.2"/><ellipse cx="1162" cy="463" rx="26" ry="4.5" fill="#f3eee4"/><ellipse cx="1162" cy="465" rx="26" ry="3" fill="#b9ab96" opacity=".5"/>`;
 fore+=`<ellipse cx="1150" cy="459.5" rx="7" ry="1.6" fill="#f7f3eb" stroke="#c9bba5" stroke-width=".6"/><path d="M1145.5 452h9l-1 7h-7z" fill="#fbf8f2"/><rect x="1145.5" y="452" width="9" height="1.2" fill="#c9a25a"/><path d="M1154.6 454a2.4 2.4 0 0 1 0 3.6" fill="none" stroke="#e8e0d2" stroke-width="1.2"/>`;
 fore+=`<path d="M1168 460h12l-2-9a5 5 0 0 0-8 0z" fill="#c99a4f"/><path d="M1171 451l-1-4h8l-1 4z" fill="#b5843d"/><path d="M1180 456l14-6" stroke="#8b6a3a" stroke-width="2" stroke-linecap="round"/><path d="M1168 452l-5-3" stroke="#b5843d" stroke-width="1.6"/>`;
 fore+=BC.pot(984,506,18,16)+BC.plant(984,490,16,'herb')+BC.pot(1328,506,26,24,'#b46f52')+BC.plant(1328,476,30,'jas')+BC.rail(960,1350,512);
 fore+=BC.slab(990,1150,392)+BC.pot(1008,386,14,12)+BC.plant(1008,374,12,'ger')+BC.pot(1132,386,14,12,'#c98466')+BC.plant(1132,374,12,'herb')+BC.rail(990,1150,392);
 b+=fore;

 const b0=b.length;
 /* bougainvillea climbing from its planter, along the first-floor balcony */
 /* planted straight in the ground: a small soil bed let into the pavement at the foot of the wall,
    edged with a thin stone kerb, a little green at the base and fallen petals on the flagstones */
 b+=`<path d="M806 900Q845 892 884 900V905H806Z" fill="#5a4330"/><path d="M804 899Q845 890 886 899" stroke="#e9dcc6" stroke-width="3" fill="none"/><path d="M804 902H886" stroke="#cbbba2" stroke-width="2"/>`;
 for(const [x,y,r] of [[818,894,9],[872,893,10],[830,888,7],[860,886,8],[846,890,6]])b+=`<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*.55}" fill="#4f7a45"/><ellipse cx="${x-1}" cy="${y-1.5}" rx="${r*.6}" ry="${r*.3}" fill="#6f9a5c"/>`;
 for(const [x,y] of [[796,904],[892,903],[903,905],[789,905],[880,905]])b+=`<ellipse cx="${x}" cy="${y}" rx="3" ry="1.4" fill="#d9759a" opacity=".85"/>`;
 b+=`<path d="M836 894C830 870 846 846 840 818S830 796 842 782M850 894C854 868 840 838 848 816S856 798 846 780" fill="none" stroke="#5e4a37" stroke-width="5" stroke-linecap="round"/><path d="M836 894C830 870 846 846 840 818S830 796 842 782" fill="none" stroke="#7d6550" stroke-width="1.6" opacity=".7"/>`;

 b+=`<path d="M842 870C838 840 850 820 838 794S828 752 848 734S842 690 860 664S852 618 872 598S908 568 934 558M848 734C880 730 912 716 948 712S990 706 1010 704M934 558C960 566 978 586 992 600" fill="none" stroke="#6b5440" stroke-width="3.2" stroke-linecap="round"/>`;
 for(const [x,y,r,n] of [[866,872,9,12],[852,804,15,22],[834,782,20,30],[852,754,22,34],[836,722,18,26],[862,698,20,30],[846,668,18,24],[866,640,20,28],[874,612,18,26],[898,586,20,28],[928,566,18,24],[960,574,15,22],[884,728,18,26],[916,722,20,32],[948,714,22,34],[980,708,18,26],[1006,706,13,18],[990,600,14,20],[1008,612,11,16]]) b+=BC.bunch(x,y,r,n);

 const vine=b.slice(b0);
 /* lived-in details: generator wires, junction box, AC unit, small stains */
 b+=`<path d="M1476 653Q1400 700 1330 598C1339 608 1337 618 1324 622V814M1486 650Q1406 697 1332 603C1341 613 1339 623 1327 627V814M1496 653Q1412 700 1334 608C1343 618 1341 628 1330 632V814M1330 598V420Q1330 410 1320 410H1313" fill="none" stroke="#33312c" stroke-width="1.3" opacity=".72"/><rect x="1325" y="592" width="12" height="20" rx="2" fill="#6d665c"/><circle cx="1311" cy="410" r="2.4" fill="#33312c" opacity=".7"/>${[640,686,732,778,460,520,566].map(y=>`<rect x="1321" y="${y}" width="12" height="3" rx="1" fill="#5b5650"/>`).join('')}<rect x="1472" y="648" width="5" height="7" rx="1.5" fill="#cfc9bc"/><rect x="1484" y="645" width="5" height="7" rx="1.5" fill="#cfc9bc"/><rect x="1494" y="648" width="5" height="7" rx="1.5" fill="#cfc9bc"/>`;
 /* water stains under balcony drains, watercolour blooms */
 for(const [x,y,h] of [[956,757,60],[1186,637,48],[998,517,70],[1344,517,52],[998,397,64]])b+=`<rect x="${x}" y="${y}" width="7" height="${h}" rx="3.5" fill="url(#${p}stk)"/>`;
 for(let i=0;i<14;i++)b+=`<ellipse cx="${f(rr(810,1330))}" cy="${f(rr(290,880))}" rx="${f(rr(30,90))}" ry="${f(rr(20,60))}" fill="${pick(['#c9a57c','#b8956d','#e9d3b0','#d9b98f'])}" opacity="${f(rr(.05,.12)*100)/100}"/>`;
 b+=`<rect x="1302" y="814" width="30" height="34" rx="2" fill="#d5d1c8" stroke="#9c958a" stroke-width="1"/><rect x="1308" y="822" width="18" height="10" fill="#b8c2c0"/>`;

 /* roof: water tanks, stair housing, solar heater, antenna, parapet */
 b+=`<rect x="1022" y="198" width="94" height="52" fill="#dcc6a6"/><rect x="1016" y="190" width="106" height="9" fill="${C.stL}"/><rect x="1078" y="214" width="22" height="36" fill="#4d6b5a"/><rect x="1034" y="212" width="20" height="16" fill="url(#${p}in)"/><rect x="1022" y="198" width="94" height="6" fill="#6b513b" opacity=".14"/>`;
 b+=`<ellipse cx="1046" cy="180" rx="10" ry="8" fill="#e4e1da" stroke="#a8a296" stroke-width="1"/><path d="M1046 188v4" stroke="#8a857b" stroke-width="2"/>`;
 for(const [x,y,w,h,c] of [[850,200,66,48,'#3c4747'],[926,210,54,38,'#566568']]){b+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${c}"/><path d="M${x+4} ${y+h*.33}h${w-8}M${x+4} ${y+h*.66}h${w-8}" stroke="#25302f" stroke-width="1.4" opacity=".6"/><rect x="${x+w-12}" y="${y+3}" width="6" height="${h-6}" rx="3" fill="#9aa8a6" opacity=".45"/><rect x="${x+w*.4}" y="${y-5}" width="12" height="6" rx="2" fill="${c}"/>`}
 b+=`<path d="M1198 248L1214 214M1282 248L1290 214" stroke="#8d8f8b" stroke-width="2.4"/><rect x="1190" y="214" width="104" height="30" fill="#3d5568"/><path d="M1216 214v30M1242 214v30M1268 214v30M1190 229h104" stroke="#7d9bb0" stroke-width="1" opacity=".7"/><rect x="1186" y="196" width="112" height="17" rx="8" fill="#e3e0d8"/><rect x="1186" y="207" width="112" height="6" rx="3" fill="#a8a296" opacity=".45"/>`;
 b+=`<path d="M1152 248V118M1136 130h32M1140 142h24" stroke="#5d605c" stroke-width="2"/><path d="M1158 127c2-4 7-4 8 0l-2 2h-6zM1141 139c2-4 6-4 7 0l-2 2h-5z" fill="#3a3f3d"/>`;
 b+=`<rect x="794" y="248" width="552" height="26" fill="${C.st}"/><rect x="790" y="242" width="560" height="9" fill="#f2e7d3"/><rect x="790" y="242" width="560" height="2" fill="#fbf5e8"/><rect x="794" y="251" width="552" height="6" fill="url(#${p}sd)"/>`;

 /* light, wash and grain over the stone */
 b+=`<g clip-path="url(#${p}fc)"><rect x="${X0}" y="248" width="${X1-X0}" height="${G-248}" fill="url(#${p}lt)"/><rect x="${X0}" y="820" width="${X1-X0}" height="80" fill="url(#${p}ao)"/><rect x="${X0}" y="248" width="${X1-X0}" height="${G-248}" filter="url(#${p}wa)" opacity=".62" style="mix-blend-mode:multiply"/><rect x="${X0}" y="248" width="${X1-X0}" height="${G-248}" filter="url(#${p}gn)" opacity=".62" style="mix-blend-mode:multiply"/></g>`;
 b+=`<path d="M${X0} 248V${G}M${X1} 248V${G}" stroke="#7a6450" stroke-width="1" opacity=".45"/>`;
 b=BC.nbr(p,wins)+b;
 s+=`<g filter="url(#${p}pt)">${b}</g>`;
 /* entrance steps on the pavement */
 s+=`<rect x="1012" y="${G}" width="116" height="7" fill="#f1e8d8"/><rect x="1004" y="${G+7}" width="132" height="8" fill="#e9dec9"/><rect x="1004" y="${G+15}" width="132" height="4" fill="#6b513b" opacity=".14"/>`;
 if(d) s=`<filter id="${p}dk" x="-1" y="-1" width="3" height="3"><feColorMatrix values=".62 .08 .04 0 .02 .06 .52 .1 0 .02 .1 .12 .62 0 .07 0 0 0 1 0"/></filter><g filter="url(#${p}dk)">${s}</g><radialGradient id="${p}tl"><stop offset="0" stop-color="#ffc98a" stop-opacity=".42"/><stop offset="1" stop-color="#ffc98a" stop-opacity="0"/></radialGradient><g style="mix-blend-mode:screen"><ellipse cx="628" cy="806" rx="62" ry="92" fill="url(#${p}tl)"/><ellipse cx="700" cy="800" rx="40" ry="70" fill="url(#${p}tl)" opacity=".5"/></g>`;
 return {svg:BC.wrap(s),wins,fore:fore+vine};
};
}
{
const {rr,pick,f,reseed,rnd}=BC;const C=BC.C;
/* life layer: everything that moves on the building, plus hotspot glows and evening lights */
BC.life=function(p,d,wins,fore=''){
 reseed(301);
 let s=`<defs>
 <radialGradient id="${p}sb"><stop offset="0" stop-color="#fff7e0" stop-opacity=".34"/><stop offset="1" stop-color="#fff7e0" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}ls"><stop offset="0" stop-color="#4b3a2a" stop-opacity=".2"/><stop offset="1" stop-color="#4b3a2a" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}zn"><stop offset="0" stop-color="#ffe3a6" stop-opacity=".8"/><stop offset=".5" stop-color="#ffd690" stop-opacity=".38"/><stop offset="1" stop-color="#ffd690" stop-opacity="0"/></radialGradient>
 <radialGradient id="${p}wg" cx=".5" cy=".7" r=".8"><stop offset="0" stop-color="#ffe2a8"/><stop offset=".6" stop-color="#f7bd6e"/><stop offset="1" stop-color="#d98a4a"/></radialGradient>
 <radialGradient id="${p}hl"><stop offset="0" stop-color="#ffc77e" stop-opacity=".42"/><stop offset="1" stop-color="#ffc77e" stop-opacity="0"/></radialGradient>
 <linearGradient id="${p}rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6b27c" stop-opacity=".34"/><stop offset=".5" stop-color="#f6b27c" stop-opacity="0"/></linearGradient>
 </defs>`;
 if(!d){
  s+=`<g class="sunband"><ellipse cx="1040" cy="560" rx="150" ry="430" fill="url(#${p}sb)" transform="rotate(14 1040 560)"/></g>`;
  let ls='';for(let i=0;i<16;i++){const x=rr(1190,1345),y=rr(262,470);ls+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr(14,34))}" ry="${f(rr(6,14))}" fill="url(#${p}ls)" transform="rotate(${f(rr(-30,10))} ${f(x)} ${f(y)})"/>`}

 } else {
  s+=`<rect x="800" y="248" width="540" height="652" fill="url(#${p}rim)"/>`;
  /* night: warm light lives INSIDE the glass. Everything in front of it (muntins, sheers, shutters,
     sills, slabs, railings, pots, vines) is cut out of the glow with a mask, so it stays a dark silhouette. */
  const blk=`<feTurbulence type="fractalNoise" baseFrequency=".028" numOctaves="2" seed="2"/><feDisplacementMap in="SourceGraphic" scale="2.4" xChannelSelector="R" yChannelSelector="G"/><feMorphology operator="dilate" radius=".7"/><feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0"/>`;
  const fronts=wins.map(w=>w.front||'').join('');
  s+=`<defs><filter id="${p}ok" filterUnits="userSpaceOnUse" x="-700" y="0" width="3400" height="1000">${blk}</filter>
  <g id="${p}fo">${fore}</g>
  <mask id="${p}om" maskUnits="userSpaceOnUse" x="-700" y="0" width="3400" height="1000"><rect x="-700" y="0" width="3400" height="1000" fill="#fff"/><g filter="url(#${p}ok)">${fronts}<use href="#${p}fo"/></g></mask>
  <mask id="${p}fm" maskUnits="userSpaceOnUse" x="-700" y="0" width="3400" height="1000"><rect x="-700" y="0" width="3400" height="1000" fill="#fff"/><g filter="url(#${p}ok)"><use href="#${p}fo"/></g></mask>
  <linearGradient id="${p}sl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf8a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf8a" stop-opacity="0"/></linearGradient></defs>`;
  let glass='',slit='',spill='',refl='';
  wins.forEach((w,i)=>{
   const L=w.x-w.w/2,R=w.x+w.w/2,B=w.t+w.h,r=w.w/2,del=`style="transition-delay:${(.3+((i*7)%wins.length)*.22).toFixed(2)}s"`;
   if(w.state==='closed'||[1,8].includes(i)){if(i%2)slit+=`<rect class="glow" ${del} x="${w.x-1.6}" y="${w.arch?w.t+r:w.t}" width="3.2" height="${w.h-(w.arch?r:0)}" fill="#ffd28c" opacity=".7"/>`;return}
   const sh=w.arch?`M${L} ${B}V${w.t+r}A${r} ${r} 0 0 1 ${R} ${w.t+r}V${B}Z`:`M${L} ${w.t}H${R}V${B}H${L}Z`;
   glass+=`<path class="glow" ${del} d="${sh}" fill="url(#${p}wg)" opacity="${[2,7].includes(i)?.7:.95}"/>`;
   spill+=`<ellipse class="glow" ${del} cx="${w.x}" cy="${w.t+w.h*.55}" rx="${w.w*1.25}" ry="${w.h*.85}" fill="url(#${p}hl)"/>`;
   if(!w.door) refl+=`<rect class="glow" ${del} x="${L-8}" y="${B}" width="${w.w+16}" height="7" fill="url(#${p}sl)"/>`;
   else refl+=`<ellipse class="glow" ${del} cx="${w.x}" cy="${B+2}" rx="${w.w*.9}" ry="5" fill="#ffcf8a" opacity=".28"/>`;
  });
  s+=`<g mask="url(#${p}om)">${glass}</g><g mask="url(#${p}fm)">${slit}</g>`;
  s+=`<g style="mix-blend-mode:screen" opacity=".85">${spill}</g><g style="mix-blend-mode:screen" opacity=".8">${refl}</g>`;
  s+=`<g class="glow" style="transition-delay:.1s"><g style="mix-blend-mode:screen" opacity=".6"><ellipse cx="1134" cy="832" rx="46" ry="46" fill="url(#${p}hl)"/><ellipse cx="1070" cy="905" rx="70" ry="10" fill="#ffcf8c" opacity=".5"/></g><path d="M1129 820h11l-2 22h-7z" fill="#ffe1a6"/></g>`;
 }
 /* second-floor curtain breathing in the open window */
 const sp=`calcMode="spline" keyTimes="0;.35;.7;1" keySplines=".45 0 .55 1;.45 0 .55 1;.45 0 .55 1"`;
 s+=`<path fill="#fbf6ec" opacity=".8" d="M1228 535H1262C1258 560 1266 590 1256 615H1228Z">${d?'':`<animate attributeName="d" dur="9s" repeatCount="indefinite" ${sp} values="M1228 535H1262C1258 560 1266 590 1256 615H1228Z;M1228 535H1268C1272 562 1284 588 1279 612H1228Z;M1228 535H1259C1251 565 1261 592 1249 616H1228Z;M1228 535H1262C1258 560 1266 590 1256 615H1228Z"/>`}</path>`;
 s+=`<path fill="none" stroke="#e2d5bf" stroke-width="1.1" opacity=".7" d="M1240 537C1243 565 1238 590 1242 614">${d?'':`<animate attributeName="d" dur="9s" repeatCount="indefinite" ${sp} values="M1240 537C1243 565 1238 590 1242 614;M1242 537C1250 565 1252 590 1258 612;M1240 537C1238 565 1236 592 1236 615;M1240 537C1243 565 1238 590 1242 614"/>`}</path>`;
 s+=`<path fill="#fbf6ec" opacity=".55" d="M1292 535H1280C1284 565 1278 595 1286 616H1292Z">${d?'':`<animate attributeName="d" dur="11s" repeatCount="indefinite" ${sp} values="M1292 535H1280C1284 565 1278 595 1286 616H1292Z;M1292 535H1276C1276 565 1270 592 1274 614H1292Z;M1292 535H1282C1286 565 1282 595 1288 616H1292Z;M1292 535H1280C1284 565 1278 595 1286 616H1292Z"/>`}</path>`;
 /* the neighbour's shutters on the third floor */
 const col='#56766a';
 s+=d?BC.leaf(807,412,35,86,col,1)+BC.leaf(918,412,35,86,col,1)
     :`<g class="leafL">${BC.leaf(845,412,35,86,col)}</g><g class="leafR">${BC.leaf(880,412,35,86,col)}</g>`;
 /* coffee steam */
 if(!d) s+=`<g class="steam" fill="none" stroke-linecap="round"><path d="M1148 449c-3-4 3-6 0-10s3-6 0-9" stroke="#fff" stroke-width="1.5"/><path d="M1151 449c-3-4 3-6 0-10s3-6 0-9" stroke="#fff" stroke-width="1.3"/><path d="M1149.5 449c3-4-3-6 0-10s-3-6 0-9" stroke="#fff" stroke-width="1.4"/></g>`;
 /* bougainvillea sprays and a trailing plant moving in the breeze */
 const spray=(x,y,len,dur,del)=>{let g=`<path d="M${x} ${y}C${x+6} ${y+len*.4} ${x-6} ${y+len*.7} ${x+2} ${y+len}" stroke="#6b5440" stroke-width="1.8" fill="none"/>`;
  for(let k=0;k<4;k++)g+=BC.bunch(x+rr(-4,4),y+len*(.2+k*.26),rr(7,11),rr(10,15));
  return `<g class="sway" style="transform-origin:50% 0;animation-duration:${dur}s;animation-delay:-${del}s">${g}</g>`};
 /* everything above this line is still at dusk; from here on it moves */
 const cut=s.length;
 s+=spray(962,712,58,7.5,1)+spray(992,708,46,8.6,3)+spray(1016,706,34,6.8,5)+spray(946,560,40,9,2);
 let tr=`<path d="M1104 392C1108 404 1100 418 1106 432M1118 392C1116 410 1124 420 1120 440" stroke="#4f6b45" stroke-width="1.2" fill="none"/>`;
 for(let i=0;i<16;i++){const x=rr(1098,1126),y=rr(394,440);tr+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr(3,4.8))}" ry="${f(rr(2.2,3.4))}" fill="${pick(['#6f9a52','#86ac62','#5f8a49'])}"/>`}
 s+=`<g class="sway" style="transform-origin:50% 0;animation-duration:8s">${tr}</g>`;
 /* potted geraniums by the steps */
 /* the street lamp comes on at dusk */
 /* dusk: the still part is baked into a picture, only the swaying plants stay live (the hotspots are never shown at dusk) */
 if(d) return {stat:BC.wrap(s.slice(0,cut)),anim:BC.wrap(s.slice(cut))};
 /* hotspot glows */
 for(const [x,y,rx,ry] of [[1070,838,92,74],[1070,700,150,64],[1260,575,72,62],[1155,462,190,60],[1160,212,190,58]])
  s+=`<ellipse class="zone" cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#${p}zn)"/>`;
 return BC.wrap(s);
};

}
{
/* ---------- five Lebanese interiors, painted in the same hand as the building ---------- */
const {rr,pick,f,reseed,rnd}=BC,C=BC.C;
const P=(pts)=>pts.map((q,i)=>(i?'L':'M')+f(q[0])+' '+f(q[1])).join('')+'Z';

/* shared defs: paint wobble, paper grain, wash, light */
const defs=(p,extra='')=>`<defs>
<filter id="${p}pt" filterUnits="userSpaceOnUse" x="-300" y="-20" width="2300" height="1040"><feTurbulence type="fractalNoise" baseFrequency=".022" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="${p}gn" filterUnits="userSpaceOnUse" x="-300" y="0" width="2300" height="1000"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="1" seed="7"/><feColorMatrix values="0 0 0 0 .38 0 0 0 0 .28 0 0 0 0 .18 0 0 0 1.5 -.9"/></filter>
<filter id="${p}wa" filterUnits="userSpaceOnUse" x="-300" y="0" width="2300" height="1000"><feTurbulence type="fractalNoise" baseFrequency=".006 .012" numOctaves="4" seed="3"/><feColorMatrix values="0 0 0 0 .45 0 0 0 0 .32 0 0 0 0 .2 1.3 0 0 0 -.55"/></filter>
<linearGradient id="${p}beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d6" stop-opacity=".3"/><stop offset="1" stop-color="#fff3d6" stop-opacity="0"/></linearGradient>
<radialGradient id="${p}glow"><stop offset="0" stop-color="#ffe3a8" stop-opacity=".95"/><stop offset=".35" stop-color="#ffd690" stop-opacity=".4"/><stop offset="1" stop-color="#ffd690" stop-opacity="0"/></radialGradient>
<linearGradient id="${p}brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f0d08a"/><stop offset=".45" stop-color="#c39549"/><stop offset="1" stop-color="#8a6230"/></linearGradient>
<linearGradient id="${p}wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94673f"/><stop offset="1" stop-color="#6e4a2e"/></linearGradient>
<linearGradient id="${p}top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3626" stop-opacity=".32"/><stop offset="1" stop-color="#4a3626" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}fl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3626" stop-opacity=".28"/><stop offset=".45" stop-color="#4a3626" stop-opacity="0"/></linearGradient>
<linearGradient id="${p}sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fc8db"/><stop offset=".55" stop-color="#d4e7ec"/><stop offset="1" stop-color="#f6efe0"/></linearGradient>
${extra}</defs>`;
/* each room comes back as two pictures: the still painting (baked once into a bitmap) and the moving things on top of it (live SVG) */
const wrap=(p,stat,anim,extra)=>{const open=`<svg xmlns="${BC.NS}" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">${defs(p,extra)}`;
 return {stat:`${open}<g filter="url(#${p}pt)">${stat}<rect x="-300" y="0" width="2300" height="1000" filter="url(#${p}wa)" opacity=".38" style="mix-blend-mode:multiply"/><rect x="-300" y="0" width="2300" height="1000" filter="url(#${p}gn)" opacity=".55" style="mix-blend-mode:multiply"/></g></svg>`,anim:`${open}${anim}</svg>`}};

/* limestone ashlar wall */
const stone=(x0,y0,x1,y1,base,tones,ch0=30)=>{let s=`<rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" fill="${base}"/>`,bl='',jo='';
 for(let y=y0;y<y1;){const ch=Math.min(rr(ch0,ch0*1.3),y1-y);let x=x0+rr(-60,0);
  while(x<x1){const w=rr(ch0*2,ch0*4);const a=Math.max(x,x0);if(rnd()<.6)bl+=`<rect x="${f(a)}" y="${f(y)}" width="${f(Math.min(w,x1-a))}" height="${f(ch)}" fill="${pick(tones)}" opacity="${f(rr(.35,.9))}"/>`;if(x+w<x1)jo+=`M${f(x+w)} ${f(y)}v${f(ch)}`;x+=w}
  jo+=`M${x0} ${f(y)}H${x1}`;y+=ch}
 return s+bl+`<path d="${jo}" stroke="${C.jt}" stroke-width="1.3" opacity=".38"/>`};
/* plaster wall with soft mottling */
const plaster=(x0,y0,x1,y1,base,spots)=>{let s=`<rect x="${x0}" y="${y0}" width="${x1-x0}" height="${y1-y0}" fill="${base}"/>`;
 for(let i=0;i<26;i++)s+=`<ellipse cx="${f(rr(x0,x1))}" cy="${f(rr(y0,y1))}" rx="${f(rr(60,200))}" ry="${f(rr(40,120))}" fill="${pick(spots)}" opacity="${f(rr(.05,.13))}"/>`;return s};
/* patterned cement-tile floor in one-point perspective */
const floor=(hy,y0,vx,tw,pal,motif=true)=>{
 const Z=14,a=y0-hy,yk=k=>hy+a*Z/(Z-k),xk=(u,k)=>vx+u*tw*Z/(Z-k);let s='',n=0;while(yk(n)<1000)n++;
 for(let k=0;k<n;k++){const wF=tw*Z/(Z-k-1),u0=Math.floor((-320-vx)/wF)-1,u1=Math.ceil((1920-vx)/wF)+1;
  for(let u=u0;u<u1;u++){const A=[xk(u,k),yk(k)],B=[xk(u+1,k),yk(k)],Cc=[xk(u+1,k+1),yk(k+1)],D=[xk(u,k+1),yk(k+1)];
   s+=`<path d="${P([A,B,Cc,D])}" fill="${pal[0]}" stroke="${pal[4]}" stroke-width="1"/>`;
   if(motif){const m=(q,r)=>[(q[0]+r[0])/2,(q[1]+r[1])/2],M=[m(A,B),m(B,Cc),m(Cc,D),m(D,A)],c=m(M[0],M[2]),sh=(q,t)=>[c[0]+(q[0]-c[0])*t,c[1]+(q[1]-c[1])*t];
    s+=`<path d="${P(M.map(q=>sh(q,.92)))}" fill="${(u+k)&1?pal[1]:pal[2]}"/><path d="${P(M.map(q=>sh(q,.45)))}" fill="${pal[3]}"/>`}}}
 s+=`<rect x="-320" y="${y0}" width="2240" height="${1000-y0}" fill="url(#__fl)"/>`;
 return {s,yk,xk}};
/* a view out of a window: sky, hills, a town, a pine */
const view=(p,x0,y0,x1,y1,o={})=>{const h=y1-y0,hz=y0+h*(o.hz||.66);let s=`<rect x="${x0}" y="${y0}" width="${x1-x0}" height="${h}" fill="url(#${p}sky)"/>`;
 if(o.sun)s+=`<circle cx="${o.sun[0]}" cy="${o.sun[1]}" r="${o.sun[2]}" fill="url(#${p}glow)"/>`;
 let d=`M${x0} ${y1}`;for(let x=x0;x<=x1;x+=20)d+=`L${x} ${f(hz-18-14*Math.sin(x/90)-8*Math.sin(x/37))}`;s+=`<path d="${d}L${x1} ${y1}Z" fill="${o.hill||'#b9cfc9'}"/>`;
 let x=x0;while(x<x1){const w=rr(20,44),bh=rr(18,60),y=hz+rr(4,18);s+=`<rect x="${f(x)}" y="${f(y-bh)}" width="${f(w)}" height="${f(y1-y+bh)}" fill="${pick(o.town||['#efe7d8','#e6dccb','#e9d9c1','#f2ece2'])}"/>`;
  if(rnd()<.3)s+=`<path d="M${f(x-2)} ${f(y-bh)}L${f(x+w/2)} ${f(y-bh-9)}L${f(x+w+2)} ${f(y-bh)}Z" fill="#cf8e70"/>`;
  for(let yy=y-bh+6;yy<y1-4;yy+=10)for(let xx=x+5;xx<x+w-4;xx+=8)if(rnd()<.5)s+=`<rect x="${f(xx)}" y="${f(yy)}" width="3" height="4" fill="${o.lit&&rnd()<.5?'#ffd391':'#9aa39b'}" opacity=".6"/>`;x+=w+rr(-3,5)}
 if(o.pine){const [px,py]=o.pine;s+=`<path d="M${px} ${y1}V${py+30}" stroke="#6f6252" stroke-width="7"/>`;for(let i=0;i<36;i++)s+=`<ellipse cx="${f(px+rr(-80,80))}" cy="${f(py+rr(-16,16)+Math.abs(rr(-80,80))*.12)}" rx="${f(rr(14,28))}" ry="${f(rr(6,11))}" fill="${pick(['#6e8a76','#7a957f','#86a089','#5e7a66'])}"/>`}
 return s};
/* leafy house plant */
const bigPlant=(x,y,h,cols=['#5f8550','#4f7144','#6a8f55','#43633d','#7aa064'])=>{let s='';
 for(let i=0;i<22;i++){const a=rr(-2.6,-.5),l=rr(h*.45,h),ex=x+Math.cos(a)*l*.7,ey=y+Math.sin(a)*l;s+=`<path d="M${x} ${y}Q${f(x+(ex-x)*.3)} ${f(y+(ey-y)*.7)} ${f(ex)} ${f(ey)}" stroke="#4c6a40" stroke-width="2" fill="none"/><ellipse cx="${f(ex)}" cy="${f(ey)}" rx="${f(rr(16,30))}" ry="${f(rr(7,12))}" transform="rotate(${f(a*57+90+rr(-30,30))} ${f(ex)} ${f(ey)})" fill="${pick(cols)}"/>`}return s};
const pot=(x,yb,w,h)=>`<path d="M${x-w/2} ${yb-h}H${x+w/2}L${f(x+w*.38)} ${yb}H${f(x-w*.38)}Z" fill="${C.ter}"/><rect x="${f(x-w/2-3)}" y="${yb-h-6}" width="${w+6}" height="10" rx="3" fill="#cf8a6a"/><path d="M${f(x+w*.18)} ${yb-h+4}L${f(x+w*.12)} ${yb-2}" stroke="#f0b493" stroke-width="5" opacity=".4"/><ellipse cx="${x}" cy="${yb+2}" rx="${f(w*.55)}" ry="6" fill="#3a2a1c" opacity=".18"/>`;
/* sheer curtain that breathes */
const curtain=(x,y,w,h,dir=1)=>{const a=`M${x} ${y}H${x+w}C${x+w-8*dir} ${y+h*.4} ${x+w+10*dir} ${y+h*.7} ${x+w-4*dir} ${y+h}H${x}Z`,b=`M${x} ${y}H${x+w}C${x+w+14*dir} ${y+h*.4} ${x+w-6*dir} ${y+h*.7} ${x+w+12*dir} ${y+h}H${x}Z`;
 let fo='';for(let i=1;i<5;i++)fo+=`M${f(x+w*i/5)} ${y+4}C${f(x+w*i/5+5)} ${f(y+h*.4)} ${f(x+w*i/5-5)} ${f(y+h*.7)} ${f(x+w*i/5+2)} ${y+h-4}`;
 return `<g><path d="${a}" fill="#fbf6ec" opacity=".72"><animate attributeName="d" dur="7s" repeatCount="indefinite" values="${a};${b};${a}" calcMode="spline" keySplines=".45 0 .55 1;.45 0 .55 1"/></path><path d="${fo}" stroke="#e2d5bf" stroke-width="2" fill="none" opacity=".6"/></g>`};
/* slow sunlight and dust */
const beam=(p,pts)=>`<path d="${P(pts)}" fill="url(#${p}beam)" style="mix-blend-mode:screen"><animate attributeName="opacity" dur="9s" repeatCount="indefinite" values=".75;1;.75"/></path>`;
const motes=(x0,y0,x1,y1,n=18)=>{let s='';for(let i=0;i<n;i++){const x=rr(x0,x1),y=rr(y0,y1),d=rr(10,18);s+=`<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr(1.2,2.4))}" fill="#fff8e6" opacity="0"><animate attributeName="cy" dur="${f(d)}s" begin="-${f(rr(0,d))}s" repeatCount="indefinite" values="${f(y)};${f(y-rr(40,90))}"/><animate attributeName="opacity" dur="${f(d)}s" begin="-${f(rr(0,d))}s" repeatCount="indefinite" values="0;.8;0"/></circle>`}return s};
const steam=(x,y)=>[0,1,2].map(i=>`<path d="M${x+i*6-6} ${y}c-6-12 6-18 0-30s6-18 0-28" stroke="#fffaf0" stroke-width="3" fill="none" stroke-linecap="round" opacity="0"><animate attributeName="opacity" dur="4s" begin="${i*1.3}s" repeatCount="indefinite" values="0;.7;0"/><animateTransform attributeName="transform" type="translate" dur="4s" begin="${i*1.3}s" repeatCount="indefinite" values="0 0;0 -18"/></path>`).join('');
const arch=(x0,x1,t,b)=>{const r=(x1-x0)/2;return `M${x0} ${b}V${t+r}A${r} ${r} 0 0 1 ${x1} ${t+r}V${b}Z`};
const ironRail=(x0,x1,top,bot,step=22,col=C.iron)=>{let b='',c='';for(let x=x0+6;x<x1;x+=step)b+=`M${f(x)} ${top+6}V${bot-4}`;for(let x=x0+6+step/2;x<x1-6;x+=step)c+=`<circle cx="${f(x)}" cy="${top+20}" r="6" fill="none" stroke="${col}" stroke-width="2.2"/><circle cx="${f(x)}" cy="${bot-20}" r="6" fill="none" stroke="${col}" stroke-width="2.2"/>`;
 return `<path d="${b}" stroke="${col}" stroke-width="3"/>${c}<rect x="${x0}" y="${top}" width="${x1-x0}" height="7" rx="3" fill="${col}"/><rect x="${x0}" y="${top}" width="${x1-x0}" height="2" fill="#8d958f" opacity=".6"/><rect x="${x0}" y="${bot-7}" width="${x1-x0}" height="5" fill="${col}"/>`};

BC.rooms=[];

/* 0 — the entrance: stone lobby, open arch to the street, cement tiles, brass mailboxes, the stairs going up */
BC.rooms[0]=p=>{reseed(301);let s='',a='';
 s+=stone(-320,0,1920,700,'#e6d3b5',['#ecdcc0','#dcc29f','#e8d2b2','#d6bd99','#efe0c8'],34);
 s+=`<rect x="-320" y="0" width="2240" height="160" fill="url(#${p}top)"/>`;
 const x0=880,x1=1260,t=230,b=700,cx=(x0+x1)/2,r=(x1-x0)/2;
 s+=`<path d="${arch(x0-40,x1+40,t-40,b)}" fill="#f2e6d1"/>`;
 let vs='';for(let i=1;i<9;i++){const an=Math.PI*i/9;vs+=`M${f(cx-Math.cos(an)*r)} ${f(t+r-Math.sin(an)*r)}L${f(cx-Math.cos(an)*(r+40))} ${f(t+r-Math.sin(an)*(r+40))}`}
 s+=`<path d="${vs}" stroke="${C.jt}" stroke-width="1.4" opacity=".5"/><path d="M${cx-14} ${t-44}h28l-5 40h-18z" fill="#f7ecda" stroke="${C.jt}" stroke-opacity=".5"/>`;
 s+=`<clipPath id="${p}dc"><path d="${arch(x0,x1,t,b)}"/></clipPath><g clip-path="url(#${p}dc)">${view(p,x0,t,x1,b,{hz:.5,pine:[1180,420]})}
  <rect x="${x0}" y="560" width="${x1-x0}" height="60" fill="#e6d4ba"/><rect x="${x0}" y="556" width="${x1-x0}" height="6" fill="#f1e5d0"/>${[[920,540,22,34],[960,552,18,26],[1010,548,16,22],[1220,546,20,30]].map(q=>BC.bunch(...q)).join('')}
  <rect x="${x0}" y="620" width="${x1-x0}" height="80" fill="#efe6d6"/><path d="M${x0} 648H${x1}M${x0} 676H${x1}" stroke="#d8c9b0" stroke-width="3"/><rect x="${x0}" y="${t}" width="${x1-x0}" height="${b-t}" fill="#fffaf0" opacity=".22"/></g>`;
 s+=`<path d="${arch(x0,x1,t,b)}" fill="none" stroke="#c9b08c" stroke-width="5"/>`;
 /* door leaves folded back against the jambs */
 for(const [e,dir] of [[x0,-1],[x1,1]]){const q=[[e,300],[e+dir*70,270],[e+dir*70,730],[e,700]];s+=`<path d="${P(q)}" fill="#2f3b37"/>`;
  for(let i=0;i<4;i++){const y=320+i*92;s+=`<path d="${P([[e+dir*8,y],[e+dir*62,y-24+i*0],[e+dir*62,y+62-24],[e+dir*8,y+70]])}" fill="#9fbfca" opacity=".45"/><circle cx="${e+dir*35}" cy="${y+22}" r="12" fill="none" stroke="#1f2725" stroke-width="2.4"/>`}}
 /* floor */
 const F=floor(560,700,cx,52,['#ece0c9','#a86b52','#6f8a72','#f4ead8','#cdbb9d']);s+=F.s.replace('#__fl',`#${p}fl`);
 s+=`<rect x="${x0-50}" y="700" width="${x1-x0+100}" height="16" fill="#f1e5d0"/><rect x="${x0-50}" y="716" width="${x1-x0+100}" height="6" fill="#6b513b" opacity=".2"/>`;
 /* brass mailboxes */
 s+=`<rect x="520" y="360" width="250" height="250" rx="6" fill="#5b4430" opacity=".18"/><rect x="510" y="350" width="250" height="250" rx="6" fill="url(#${p}wood)"/>`;
 for(let r2=0;r2<4;r2++)for(let c2=0;c2<2;c2++){const bx=526+c2*118,by=366+r2*58;s+=`<rect x="${bx}" y="${by}" width="104" height="48" rx="3" fill="url(#${p}brass)"/><rect x="${bx+14}" y="${by+12}" width="58" height="6" rx="3" fill="#5a3f1e"/><circle cx="${bx+88}" cy="${by+30}" r="4" fill="#5a3f1e"/><text x="${bx+14}" y="${by+40}" font-family="Fraunces,Georgia,serif" font-size="13" fill="#5a3f1e">${r2*2+c2+1}</text>`}
 s+=`<rect x="540" y="620" width="190" height="10" rx="3" fill="#cdbb9d"/>`;
 /* staircase rising to the right with an iron balustrade */
 let st='';for(let i=0;i<12;i++){const sx=1330+i*44,sy=700-i*30;st+=`<rect x="${sx}" y="${sy-30}" width="${1920-sx}" height="30" fill="${i%2?'#eadbc2':'#e4d2b6'}"/><rect x="${sx}" y="${sy-30}" width="${1920-sx}" height="5" fill="#f7eedf"/><rect x="${sx}" y="${sy-5}" width="${1920-sx}" height="5" fill="#6b513b" opacity=".12"/>`}
 s+=st;let bal='';for(let i=0;i<12;i++){const bx=1350+i*44,by=670-i*30;bal+=`M${bx} ${by}V${by-120}M${bx+22} ${by-15}V${by-135}`}
 s+=`<path d="${bal}" stroke="${C.iron}" stroke-width="3"/><path d="M1340 552L1880 192" stroke="#6e4a2e" stroke-width="12" stroke-linecap="round"/><path d="M1340 548L1880 188" stroke="#a87b52" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
 /* plants either side of the arch */
 s+=bigPlant(806,660,170)+pot(806,740,90,80)+BC.plant(1300,700,26,'ger')+pot(1300,740,60,46);
 /* noticeboard and lantern */
 s+=`<rect x="300" y="380" width="150" height="200" fill="#c79e6f"/><rect x="292" y="372" width="166" height="216" fill="none" stroke="url(#${p}wood)" stroke-width="10"/>${[[316,396,60,74,'#fbf6ec',-3],[384,404,54,62,'#f3e3c0',4],[322,486,70,70,'#e9eef0',2],[392,480,50,82,'#fbf6ec',-2]].map(([x,y,w,h,c,rt])=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" transform="rotate(${rt} ${x+w/2} ${y+h/2})"/><circle cx="${x+w/2}" cy="${y+6}" r="3.5" fill="${C.ter}"/>`).join('')}`;
 s+=`<path d="M${cx} 0V110" stroke="#5a4a38" stroke-width="3"/><path d="M${cx-34} 116h68l-10 86h-48z" fill="url(#${p}brass)"/><path d="M${cx-24} 128h48l-8 64h-32z" fill="#fff0c8" opacity=".85"/><path d="M${cx-40} 112h80l-8-14h-64z" fill="#8a6230"/>`;
 a+=`<circle cx="${cx}" cy="160" r="120" fill="url(#${p}glow)" opacity=".7"><animate attributeName="opacity" dur="5s" repeatCount="indefinite" values=".6;.8;.6"/></circle>`;
 a+=beam(p,[[x0+20,700],[x1-20,700],[cx+430,1000],[cx-430,1000]])+motes(x0-80,300,x1+80,760,22);
 return wrap(p,s,a)};

/* 1 — the salon: triple-arched windows onto the balcony, sheer curtains, a rug, the sofa, a desk corner */
BC.rooms[1]=p=>{reseed(411);let s='',a='';
 s+=plaster(-320,0,1920,640,'#f1e2c8',['#e6cfab','#f7ebd6','#dcc29f']);
 s+=`<rect x="-320" y="0" width="2240" height="34" fill="#f8efe0"/><rect x="-320" y="34" width="2240" height="8" fill="#6b513b" opacity=".14"/><rect x="-320" y="520" width="2240" height="120" fill="#e5cfac" opacity=".55"/><rect x="-320" y="516" width="2240" height="6" fill="#f8efe0"/><rect x="-320" y="624" width="2240" height="16" fill="#cdb28c"/>`;
 s+=`<rect x="-320" y="0" width="2240" height="140" fill="url(#${p}top)"/>`;
 const W0=940,aw=130,gap=22,t=160,b=640;
 s+=`<rect x="${W0-30}" y="${t-34}" width="${aw*3+gap*2+60}" height="${b-t+34}" fill="#f6ead6"/>`;
 for(let i=0;i<3;i++){const x0=W0+i*(aw+gap),x1=x0+aw;
  s+=`<clipPath id="${p}w${i}"><path d="${arch(x0,x1,t,b)}"/></clipPath><g clip-path="url(#${p}w${i})">${view(p,W0,t,W0+aw*3+gap*2,b,{hz:.52,pine:[1270,330],sun:[1380,200,180]})}${ironRail(W0,W0+aw*3+gap*2,500,640,18)}<rect x="${W0}" y="${t}" width="${aw*3+gap*2}" height="${b-t}" fill="#fffaf0" opacity=".18"/></g>`;
  s+=`<path d="${arch(x0,x1,t,b)}" fill="none" stroke="${C.fr}" stroke-width="7"/><path d="M${x0+aw/2} ${t+aw/2}V${b}M${x0} ${t+aw/2}H${x1}M${x0} 400H${x1}" stroke="${C.fr}" stroke-width="4"/>`;
  if(i<2)s+=`<rect x="${x1}" y="${t+40}" width="${gap}" height="${b-t-40}" fill="#efe0c6"/><rect x="${x1-4}" y="${t+aw/2-8}" width="${gap+8}" height="12" fill="#f8efe0"/>`}
 /* floor and rug */
 const F=floor(500,640,1135,50,['#efe3cc','#b8735a','#5f7d69','#f6eddc','#d6c3a3']);s+=F.s.replace('#__fl',`#${p}fl`);
 const q=(u,k)=>[F.xk(u,k),F.yk(k)],R1=[q(-5,1),q(5,1),q(5,8),q(-5,8)];
 const inset=(Q,t2)=>{const c=[(Q[0][0]+Q[2][0])/2,(Q[0][1]+Q[2][1])/2];return Q.map(v=>[c[0]+(v[0]-c[0])*t2,c[1]+(v[1]-c[1])*t2])};
 s+=`<path d="${P(R1)}" fill="#8f3f34"/><path d="${P(inset(R1,.9))}" fill="none" stroke="#e9d3a8" stroke-width="5"/><path d="${P(inset(R1,.82))}" fill="#a24a3c"/><path d="${P(inset(R1,.78))}" fill="none" stroke="#2f4058" stroke-width="9"/>`;
 const rc=[(R1[0][0]+R1[2][0])/2,(R1[0][1]+R1[2][1])/2];s+=`<ellipse cx="${f(rc[0])}" cy="${f(rc[1])}" rx="150" ry="42" fill="#2f4058"/><ellipse cx="${f(rc[0])}" cy="${f(rc[1])}" rx="104" ry="28" fill="#e9d3a8"/><ellipse cx="${f(rc[0])}" cy="${f(rc[1])}" rx="56" ry="15" fill="#8f3f34"/>`;
 for(const k of [1,8]){for(let u=-5;u<=5;u+=.5){const v=q(u,k);s+=`<path d="M${f(v[0])} ${f(v[1])}v${k===8?14:-6}" stroke="#e9d3a8" stroke-width="2"/>`}}
 /* sofa against the wall, left of the windows */
 s+=`<rect x="460" y="520" width="400" height="110" rx="26" fill="#5f7d69"/><rect x="450" y="600" width="420" height="70" rx="16" fill="#6e8c76"/><rect x="430" y="560" width="56" height="120" rx="26" fill="#557260"/><rect x="834" y="560" width="56" height="120" rx="26" fill="#557260"/><path d="M450 690h420" stroke="#3a2a1c" stroke-width="8" opacity=".18"/>`;
 for(const [cx,c] of [[540,'#BC7658'],[650,'#C4778C'],[770,'#e4cfb3']])s+=`<rect x="${cx-46}" y="540" width="92" height="70" rx="18" fill="${c}"/><path d="M${cx-30} 575h60M${cx} 552v46" stroke="#fbf3e4" stroke-width="2" opacity=".5"/>`;
 s+=`<path d="M470 680v26M850 680v26" stroke="#6e4a2e" stroke-width="10"/>`;
 /* gilded mirror above the sofa */
 s+=`<ellipse cx="660" cy="330" rx="104" ry="128" fill="url(#${p}brass)"/><ellipse cx="660" cy="330" rx="86" ry="110" fill="#cfe0e4"/><path d="M600 260q40 50 10 140" stroke="#fff" stroke-width="10" opacity=".35" fill="none"/>`;
 /* coffee table with a brass tray */
 s+=`<path d="${P([[1000,770],[1280,770],[1300,800],[980,800]])}" fill="url(#${p}wood)"/><path d="M1000 800v50M1280 800v50" stroke="#6e4a2e" stroke-width="10"/><ellipse cx="1140" cy="772" rx="96" ry="18" fill="url(#${p}brass)"/>`;
 for(const x of [1100,1150,1192])s+=`<path d="M${x-9} 752h18l-3 16h-12z" fill="#fbf6ec"/><ellipse cx="${x}" cy="768" rx="15" ry="4" fill="#efe3cc"/>`;
 /* desk corner on the right: lamp and the receipts */
 s+=`<rect x="1440" y="600" width="330" height="22" fill="url(#${p}wood)"/><path d="M1460 622v120M1750 622v120" stroke="#6e4a2e" stroke-width="12"/><rect x="1470" y="622" width="140" height="56" fill="#7e5636"/><circle cx="1540" cy="650" r="4" fill="url(#${p}brass)"/>`;
 s+=`<path d="M1700 600v-110" stroke="url(#${p}brass)" stroke-width="6"/><path d="M1660 500h80l-16-60h-48z" fill="#eadcc4"/><rect x="1680" y="596" width="40" height="8" rx="3" fill="url(#${p}brass)"/>`;
 s+=`<path d="${P([[1500,592],[1600,586],[1606,600],[1504,604]])}" fill="#fbf6ec"/><path d="${P([[1520,588],[1612,592],[1610,600],[1518,598]])}" fill="#f3e3c0"/>`;
 s+=bigPlant(905,630,120,['#4f7144','#5f8550','#6a8f55'])+pot(905,690,62,54);
 /* chandelier */
 s+=`<path d="M1135 0V70" stroke="#5a4a38" stroke-width="3"/><ellipse cx="1135" cy="80" rx="16" ry="10" fill="url(#${p}brass)"/>`;for(const dx of [-70,-35,0,35,70])s+=`<path d="M1135 82Q${1135+dx*.5} 120 ${1135+dx} 108" stroke="url(#${p}brass)" stroke-width="4" fill="none"/><rect x="${1131+dx}" y="92" width="8" height="16" fill="#fbf6ec"/>`;
 a+=`<circle cx="1135" cy="96" r="90" fill="url(#${p}glow)" opacity=".45"/><circle cx="1700" cy="520" r="90" fill="url(#${p}glow)" opacity=".55"/>`;
 a+=curtain(W0-60,t-30,90,b-t+60,-1)+curtain(W0+aw*3+gap*2-30,t-30,90,b-t+60,1);
 a+=beam(p,[[W0,640],[W0+aw*3+gap*2,640],[1420,1000],[760,1000]])+motes(860,240,1420,820,22);
 return wrap(p,s,a)};

/* 2 — the dining room: limestone wall, shuttered window, framed cedar painting, the set table, a pendant lamp */
BC.rooms[2]=p=>{reseed(521);let s='',a='';
 s+=stone(-320,0,1920,620,'#e7d4b6',['#ecdcc0','#dcc29f','#e8d2b2','#d6bd99','#efe0c8'],30);
 s+=`<rect x="-320" y="0" width="2240" height="150" fill="url(#${p}top)"/><rect x="-320" y="604" width="2240" height="16" fill="#cdb28c"/>`;
 /* window with green louvered shutters folded open */
 const x0=1200,x1=1350,t=210,b=520;
 s+=`<rect x="${x0-14}" y="${t-16}" width="${x1-x0+28}" height="${b-t+16}" fill="#f2e6d1"/><g clip-path="url(#${p}wc)">${view(p,x0,t,x1,b,{hz:.6,pine:[1300,330]})}</g><clipPath id="${p}wc"><rect x="${x0}" y="${t}" width="${x1-x0}" height="${b-t}"/></clipPath>`;
 s+=`<path d="M${(x0+x1)/2} ${t}V${b}M${x0} ${t+100}H${x1}M${x0} ${t+200}H${x1}" stroke="${C.fr}" stroke-width="5"/><rect x="${x0}" y="${t}" width="${x1-x0}" height="${b-t}" fill="none" stroke="${C.fr}" stroke-width="7"/><rect x="${x0-24}" y="${b}" width="${x1-x0+48}" height="12" fill="#f4ead8"/>`;
 s+=BC.leaf(x0-80,t,76,b-t,'#58786a',1)+BC.leaf(x1+4,t,76,b-t,'#4f6e5d',1);
 /* framed cedar painting and a small frame */
 s+=`<rect x="700" y="230" width="260" height="190" fill="url(#${p}wood)"/><rect x="714" y="244" width="232" height="162" fill="#cfe0e4"/><path d="M714 370L790 300L860 350L946 290V406H714Z" fill="#9fb3ad"/>`;
 for(const [cx,cy,sc] of [[800,330,1],[880,345,.8]])for(let i=0;i<4;i++)s+=`<path d="M${cx-46*sc+i*8*sc} ${cy+i*16*sc}h${(92-i*16)*sc}l-${(46-i*8)*sc}-${22*sc}z" fill="${i%2?'#3f5c3a':'#4f7144'}"/>`;
 s+=`<path d="M800 396V330M880 400V345" stroke="#6b5440" stroke-width="5"/><rect x="1000" y="280" width="120" height="150" fill="url(#${p}brass)"/><rect x="1010" y="290" width="100" height="130" fill="#f3e3c0"/><circle cx="1060" cy="345" r="30" fill="#BC7658" opacity=".8"/><path d="M1020 400q40-50 80 0" fill="#657B59" opacity=".8"/>`;
 /* sideboard with plates and flowers */
 s+=`<rect x="420" y="470" width="270" height="150" fill="url(#${p}wood)"/><rect x="410" y="462" width="290" height="14" fill="#a87b52"/><rect x="436" y="492" width="112" height="112" fill="#7e5636"/><rect x="562" y="492" width="112" height="112" fill="#7e5636"/><circle cx="536" cy="548" r="4" fill="url(#${p}brass)"/><circle cx="574" cy="548" r="4" fill="url(#${p}brass)"/>`;
 for(const [x,r] of [[470,30],[530,36],[600,28]])s+=`<ellipse cx="${x}" cy="${462-r}" rx="${r}" ry="${r}" fill="#fbf6ec" stroke="#5d8aa0" stroke-width="4"/><circle cx="${x}" cy="${462-r}" r="${r*.5}" fill="none" stroke="#5d8aa0" stroke-width="2"/>`;
 s+=`<path d="M660 462l-12-50h28z" fill="#5d8aa0"/>`+BC.bunch(662,400,26,40)+`<path d="M650 410l-8-30M664 410l4-36" stroke="#4f7144" stroke-width="2"/>`;
 /* floor */
 const F=floor(470,620,1060,48,['#e8dcc6','#6f8a72','#c98d70','#f3ead8','#cdbb9d']);s+=F.s.replace('#__fl',`#${p}fl`);
 /* chairs behind the table */
 for(const x of [840,1000,1160,1320]){s+=`<path d="M${x-40} 690V540M${x+40} 690V540" stroke="url(#${p}wood)" stroke-width="10"/>`;for(let i=0;i<4;i++)s+=`<rect x="${x-40}" y="${550+i*30}" width="80" height="9" rx="3" fill="#8a5f3d"/>`}
 /* table with cloth */
 s+=`<path d="${P([[740,680],[1420,680],[1460,720],[700,720]])}" fill="#fbf6ec"/><path d="M700 720H1460V820H700Z" fill="#f4ecdd"/>`;let sc='M700 820';for(let x=700;x<1460;x+=20)sc+=`q10 14 20 0`;s+=`<path d="${sc}V820Z" fill="#f4ecdd"/><path d="${sc}" fill="none" stroke="#e0d2bb" stroke-width="2"/>`;
 let fo='';for(let x=720;x<1460;x+=46)fo+=`M${x} 724v${rr(70,94)}`;s+=`<path d="${fo}" stroke="#e2d5bf" stroke-width="2" opacity=".7"/><path d="M740 836v80M1420 836v80" stroke="#6e4a2e" stroke-width="12" opacity=".0"/>`;
 /* on the table: fruit bowl, jug, glasses, bread */
 s+=`<path d="M1020 682q60 40 120 0z" fill="#5d8aa0"/>`;for(const [x,y] of [[1050,668],[1080,664],[1110,670],[1066,652],[1096,650]])s+=`<circle cx="${x}" cy="${y}" r="17" fill="#e8913f"/><circle cx="${x-5}" cy="${y-6}" r="4" fill="#f6c27a"/>`;
 s+=`<path d="M900 690l6-60q-8-10 0-16h30q8 6 0 16l6 60z" fill="#e9eef0" opacity=".85"/><path d="M936 630q20 10 4 40" stroke="#e9eef0" stroke-width="5" fill="none"/>`;
 for(const x of [1220,1260])s+=`<rect x="${x}" y="650" width="20" height="36" rx="4" fill="#e9eef0" opacity=".7"/>`;
 s+=`<ellipse cx="1340" cy="688" rx="48" ry="12" fill="#c29a6b"/><ellipse cx="1330" cy="678" rx="30" ry="10" fill="#e8c48e"/>`;
 /* pendant lamp */
 s+=`<path d="M1080 0V300" stroke="#3a3a36" stroke-width="2.4"/><path d="M1010 360q70-80 140 0z" fill="#d8b57a"/><path d="M1010 360h140" stroke="#8a6230" stroke-width="4"/>`;
 a+=`<ellipse cx="1080" cy="420" rx="300" ry="190" fill="url(#${p}glow)" opacity=".55"><animate attributeName="opacity" dur="6s" repeatCount="indefinite" values=".5;.62;.5"/></ellipse>`;
 a+=beam(p,[[x0,520],[x1,520],[1460,1000],[1060,1000]])+motes(1100,260,1420,780,14);
 return wrap(p,s,a)};

/* 3 — the balcony (برندا): iron railing, geraniums and jasmine, the coffee table with rakweh and fenajin, the neighbourhood below */
BC.rooms[3]=p=>{reseed(631);let s='',a='';
 s+=view(p,-320,0,1920,760,{hz:.62,sun:[1500,120,320]});
 /* awning edge overhead */
 const aw=`<clipPath id="${p}aw"><path d="M-320 0H1920V64${(()=>{let d='';for(let x=1920;x>-320;x-=40)d+=`A20 14 0 0 1 ${x-40} 64`;return d})()}Z"/></clipPath>`;
 let st='';for(let x=-320;x<1920;x+=36)st+=`<rect x="${x}" y="0" width="18" height="80" fill="#657B59"/>`;s+=aw+`<g clip-path="url(#${p}aw)"><rect x="-320" y="0" width="2240" height="80" fill="#efe2cb"/>${st}<rect x="-320" y="0" width="2240" height="10" fill="#3a2a1c" opacity=".15"/></g>`;
 /* terrace tiles */
 const F=floor(600,740,1150,70,['#d79a7a','#c98a6c','#cf9274','#e2ad8e','#b07258'],false);s+=F.s.replace('#__fl',`#${p}fl`);
 /* parapet edge and railing */
 s+=`<rect x="-320" y="726" width="2240" height="18" fill="#efe2cb"/><rect x="-320" y="744" width="2240" height="6" fill="#6b513b" opacity=".2"/>`+ironRail(-320,1920,560,730,24);
 /* jasmine and geraniums */
 for(const [x,k] of [[150,'jas'],[340,'ger'],[1470,'ger'],[1640,'jas'],[1800,'ger']]){s+=`<g transform="translate(${x} 760) scale(2.4) translate(${-x} -760)">${BC.plant(x,724,22,k)}${pot(x,760,30,26)}</g>`}
 for(let i=0;i<40;i++){const x=rr(-200,500),y=rr(560,720);s+=`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rr(5,9))}" ry="${f(rr(3,5))}" fill="${pick(['#4f6e45','#5e7c50','#3f5c3a'])}"/>`;if(rnd()<.5)s+=`<circle cx="${f(x+rr(-6,6))}" cy="${f(y-rr(2,8))}" r="3" fill="#fbf7ee"/>`}
 for(const [x,y,r,n] of [[1700,90,40,60],[1620,150,30,44],[1760,190,34,50],[1840,120,30,40],[1560,96,22,30]])s+=BC.bunch(x,y,r,n,1);
 /* rush-seat chairs */
 for(const [x,flip] of [[940,1],[1380,-1]]){const W=66*flip,c='#7e5636';
  /* back posts down to the floor, three bowed slats, finials */
  s+=`<path d="M${x} 596V880M${x+W} 596V874" stroke="${c}" stroke-width="9" stroke-linecap="round" fill="none"/>`;
  for(let i=0;i<3;i++)s+=`<path d="M${x} ${622+i*26}q${W/2} 7 ${W} 0" stroke="${c}" stroke-width="7" fill="none"/>`;
  s+=`<circle cx="${x}" cy="592" r="6" fill="${c}"/><circle cx="${x+W}" cy="592" r="6" fill="${c}"/>`;
  /* rush seat, front legs and stretchers */
  s+=`<path d="M${x+16*flip} 800V896M${x+92*flip} 800V890" stroke="${c}" stroke-width="9" stroke-linecap="round"/><path d="M${x} 850L${x+16*flip} 858M${x+W} 846L${x+92*flip} 852M${x+16*flip} 862H${x+92*flip}" stroke="${c}" stroke-width="5"/>`;
  s+=`<path d="${P([[x-6,774],[x+W+6*flip,778],[x+98*flip,800],[x+10*flip,802]])}" fill="#c9a66b"/><path d="${P([[x+10*flip,802],[x+98*flip,800],[x+98*flip,808],[x+10*flip,810]])}" fill="#a7834c"/>`;
  for(let i=0;i<7;i++)s+=`<path d="M${x+i*14*flip} 777l${8*flip} 24" stroke="#a7834c" stroke-width="2"/>`}
 /* mosaic table with the coffee */
 s+=`<path d="M1160 790V900M1120 900h80" stroke="${C.iron}" stroke-width="8"/><ellipse cx="1160" cy="786" rx="170" ry="40" fill="#f4ecdd"/><ellipse cx="1160" cy="786" rx="150" ry="32" fill="#5d8aa0"/>`;for(let i=0;i<40;i++){const an=rr(0,6.28),d=Math.sqrt(rnd())*140;s+=`<rect x="${f(1160+Math.cos(an)*d-5)}" y="${f(786+Math.sin(an)*d*.22-3)}" width="10" height="6" fill="${pick(['#f4ecdd','#e9eef0','#a7c4cf','#3f6d82'])}"/>`}
 s+=`<path d="M1060 770l8-52h40l8 52z" fill="url(#${p}brass)"/><path d="M1066 718h52l-4-10h-44z" fill="#c39549"/><path d="M1116 722L1190 690" stroke="#6e4a2e" stroke-width="7" stroke-linecap="round"/><path d="M1060 720l-14-8" stroke="url(#${p}brass)" stroke-width="5"/>`;
 for(const x of [1210,1260])s+=`<ellipse cx="${x}" cy="776" rx="24" ry="6" fill="#fbf6ec"/><path d="M${x-14} 748h28l-4 26h-20z" fill="#fbf6ec"/><path d="M${x-14} 756h28" stroke="${C.ter}" stroke-width="3"/>`;
 a+=steam(1210,744)+steam(1260,744)+steam(1088,704);
 a+=motes(800,300,1500,700,10);
 return wrap(p,s,a)};

/* 4 — the rooftop at dusk: stone parapet, water tanks, solar heater, string lights, the neighbourhood lighting up */
BC.rooms[4]=p=>{reseed(741);let s='',a='';
 const ex=`<linearGradient id="${p}dk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4166"/><stop offset=".42" stop-color="#8d7a9a"/><stop offset=".7" stop-color="#e3a98c"/><stop offset="1" stop-color="#f6c99a"/></linearGradient><radialGradient id="${p}bulb"><stop offset="0" stop-color="#fff1c8"/><stop offset=".3" stop-color="#ffd48a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd48a" stop-opacity="0"/></radialGradient>`;
 s+=`<rect x="-320" y="0" width="2240" height="1000" fill="url(#${p}dk)"/><circle cx="380" cy="600" r="360" fill="url(#${p}glow)" opacity=".7"/>`;
 for(let i=0;i<40;i++)s+=`<circle cx="${f(rr(-300,1900))}" cy="${f(rr(10,260))}" r="${f(rr(.8,1.8))}" fill="#fff6e4" opacity="${f(rr(.3,.9))}"/>`;
 let m=`M-320 600`;for(let x=-320;x<=1920;x+=20)m+=`L${x} ${f(540-40*Math.sin(x/260+1)-18*Math.sin(x/90))}`;s+=`<path d="${m}L1920 640H-320Z" fill="#6c6584"/>`;
 s+=`<rect x="-320" y="556" width="2240" height="40" fill="#e9b796" opacity=".5"/><path d="M-320 576H1920" stroke="#fde3c2" stroke-width="2" opacity=".6"/>`;
 let x=-320;while(x<1920){const w=rr(30,70),h=rr(30,130),y=650;s+=`<rect x="${f(x)}" y="${f(y-h)}" width="${f(w)}" height="${f(h+40)}" fill="${pick(['#7a6e8a','#857995','#6f6681'])}"/>`;
  for(let yy=y-h+8;yy<y;yy+=12)for(let xx=x+6;xx<x+w-5;xx+=10)if(rnd()<.45)s+=`<rect x="${f(xx)}" y="${f(yy)}" width="4" height="5" fill="${rnd()<.55?'#ffd391':'#5e5672'}" opacity=".9"/>`;x+=w+rr(-4,8)}
 /* rooftop floor and stone parapet */
 const F=floor(560,700,1100,64,['#c9b9a6','#c2b29f','#c2b29f','#d3c5b3','#ab9c8a'],false);s+=F.s.replace('#__fl',`#${p}fl`);
 s+=stone(-320,620,1920,700,'#d7c09f',['#dfc9a8','#cfb592','#e3cfb0'],26)+`<rect x="-320" y="610" width="2240" height="14" fill="#efe2cb"/><rect x="-320" y="700" width="2240" height="10" fill="#3a2a1c" opacity=".2"/>`;
 /* water tanks on a steel stand */
 s+=`<path d="M1330 690V560M1600 690V560M1330 560H1600" stroke="#5d605c" stroke-width="8"/>`;
 for(const [tx,c] of [[1350,'#2f3a3a'],[1480,'#e4ddd0']])s+=`<rect x="${tx}" y="400" width="110" height="160" rx="18" fill="${c}"/><ellipse cx="${tx+55}" cy="400" rx="55" ry="14" fill="${c}"/><rect x="${tx+40}" y="384" width="30" height="14" rx="4" fill="${c}"/><path d="M${tx+6} 450h98M${tx+6} 500h98" stroke="#000" stroke-width="2" opacity=".15"/><rect x="${tx+80}" y="410" width="12" height="140" rx="6" fill="#fff" opacity=".12"/>`;
 /* solar water heater */
 s+=`<path d="M1000 690L1050 540M1240 690L1260 540" stroke="#8d8f8b" stroke-width="5"/><path d="${P([[1000,690],[1240,690],[1270,560],[1040,560]])}" fill="#3d5568"/><path d="M1060 560L1030 690M1120 560L1095 690M1180 560L1160 690M1240 560L1220 690" stroke="#7d9bb0" stroke-width="1.5" opacity=".7"/><rect x="1030" y="520" width="250" height="36" rx="18" fill="#e3e0d8"/><rect x="1030" y="540" width="250" height="16" rx="8" fill="#a8a296" opacity=".45"/>`;
 /* basil in an old tin, a jasmine pot, the committee table */
 s+=`<rect x="300" y="650" width="60" height="62" fill="#9aa6a8"/><rect x="300" y="662" width="60" height="12" fill="${C.ter}"/>`+BC.plant(330,648,26,'herb')+pot(440,712,64,54)+BC.plant(440,656,26,'jas');
 s+=`<path d="${P([[780,760],[1060,760],[1090,790],[750,790]])}" fill="#e9e6df"/><path d="M770 790v110M1070 790v110" stroke="#c9c5bc" stroke-width="10"/>`;
 for(const [px,py,rt] of [[820,744,-4],[900,748,3],[970,742,-2]])s+=`<rect x="${px}" y="${py}" width="64" height="18" fill="#fbf6ec" transform="rotate(${rt} ${px+32} ${py+9})"/>`;
 for(const gx of [1030,1050])s+=`<path d="M${gx-8} 740h16l-3 22h-10z" fill="#d97b4f" opacity=".85"/>`;
 /* string lights between two poles */
 s+=`<path d="M60 700V120M1840 700V150" stroke="#4d4f4c" stroke-width="7"/>`;
 const lines=[[60,130,950,110,90],[950,110,1840,160,80],[60,170,1840,150,170]];let bl='';
 for(const [x1,y1,x2,y2,sag] of lines){const mx=(x1+x2)/2,my=Math.max(y1,y2)+sag;s+=`<path d="M${x1} ${y1}Q${mx} ${my} ${x2} ${y2}" stroke="#3b3a36" stroke-width="2" fill="none"/>`;
  for(let t=.04;t<1;t+=.06){const bx=(1-t)*(1-t)*x1+2*(1-t)*t*mx+t*t*x2,by=(1-t)*(1-t)*y1+2*(1-t)*t*my+t*t*y2+8,du=f(rr(2.5,5));bl+=`<circle cx="${f(bx)}" cy="${f(by)}" r="26" fill="url(#${p}bulb)"><animate attributeName="opacity" dur="${du}s" begin="-${f(rr(0,4))}s" repeatCount="indefinite" values=".7;1;.75;.9;.7"/></circle><circle cx="${f(bx)}" cy="${f(by)}" r="5" fill="#fff3d0"/>`}}
 a+=bl+`<circle cx="1050" cy="740" r="160" fill="url(#${p}glow)" opacity=".35"/>`;
 return wrap(p,s,a,ex)};
}
