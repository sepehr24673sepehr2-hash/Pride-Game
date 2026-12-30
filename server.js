// سرور بازی گروهی روی هات‌اسپات. اجرا: node server.js
const http=require('http'),fs=require('fs'),os=require('os'),crypto=require('crypto'),path=require('path');
const dir=__dirname, players=new Map();
const file=n=>path.join(dir,n);
const clean=s=>String(s||'').trim().slice(0,60);
const valid=c=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)||/^\+?\d{10,14}$/.test(c);
function save(name,contact){let a={};try{a=JSON.parse(fs.readFileSync(file('players.json')))}catch(e){}
  a[contact]=name;fs.writeFileSync(file('players.json'),JSON.stringify(a,null,2))}
const client=`
const box=document.createElement('div');
box.style.cssText='position:fixed;inset:0;z-index:20;background:#dfe8f0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px';
box.innerHTML='<h2>ورود به بازی گروهی</h2><input id="jn" maxlength="16" placeholder="اسم"><input id="jc" placeholder="ایمیل یا شماره موبایل" dir="ltr"><input id="jr" maxlength="6" placeholder="کد اتاق (خالی = اتاق جدید)" dir="ltr"><p id="je">ایمیل یا شماره روی سرور بازی ذخیره می‌شه.</p><button id="jb" style="width:220px">ورود</button>';
document.body.append(box);
const tag=document.createElement('div');tag.style.cssText='position:fixed;top:64px;left:12px;font-weight:800;white-space:pre;pointer-events:none';document.body.append(tag);
let id=null,room='',others2={};
document.getElementById('jb').onclick=async()=>{
  const n=document.getElementById('jn').value,c=document.getElementById('jc').value;
  try{const r=await fetch('/join',{method:'POST',body:JSON.stringify({name:n,contact:c,room:document.getElementById('jr').value})});
    if(!r.ok){document.getElementById('je').textContent='اسم و ایمیل یا شماره درست وارد کن';return}
    const j=await r.json();id=j.id;room=j.room;box.remove();name=n.trim();setInterval(sync,100)}
  catch(e){document.getElementById('je').textContent='به سرور وصل نشد'}};
let busy=false;
async function sync(){if(busy)return;busy=true;
  try{const r=await fetch('/sync',{method:'POST',body:JSON.stringify({id,px,dist,run,car:carId})});
    if(r.status==403){location.reload();return}
    const list=await r.json(),seen={};
    for(const p of list){seen[p.key]=1;let o=others2[p.key];if(!o||o.car!==p.car){if(o)scene.remove(o.g);o=others2[p.key]={g:MAKE[p.car]()}}Object.assign(o,p)}
    for(const k in others2)if(!seen[k]){scene.remove(others2[k].g);delete others2[k]}
    tag.textContent='اتاق: '+room+'\\n'+list.map(p=>p.name+' : '+Math.floor(p.dist)+' m').join('\\n');
  }catch(e){tag.textContent='ارتباط قطع شد'}busy=false}
(function move(){for(const k in others2){const o=others2[k],z=dist-o.dist;o.g.visible=o.run&&z<8&&z>-180;o.g.position.set(bend(z)+o.px,0,z)}requestAnimationFrame(move)})();
`;
function send(res,code,type,body){res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store'});res.end(body)}
const lib={'/three.min.js':'node_modules/three/build/three.min.js','/Reflector.js':'node_modules/three/examples/js/objects/Reflector.js'};
http.createServer((req,res)=>{
  if(req.method=='GET'){
    if(req.url=='/'){const h=fs.readFileSync(file('game.html'),'utf8')
      .replace(/https:\/\/cdnjs[^"]+three\.min\.js/,'/three.min.js').replace(/https:\/\/cdn\.jsdelivr[^"]+Reflector\.js/,'/Reflector.js')
      .replace(/<link href="https:\/\/fonts[^>]+>/,'').replace('</body>','<script src="/net.js"></script></body>');return send(res,200,'text/html',h)}
    if(req.url=='/net.js')return send(res,200,'text/javascript',client);
    if(lib[req.url])return send(res,200,'text/javascript',fs.readFileSync(file(lib[req.url])));
    return send(res,404,'text/plain','')}
  let body='';req.on('data',d=>{body+=d;if(body.length>2000)req.destroy()});
  req.on('end',()=>{let m;try{m=JSON.parse(body)||{}}catch(e){return send(res,400,'text/plain','')}
    const now=Date.now();for(const[k,p]of players)if(now-p.seen>5000)players.delete(k);
    if(req.url=='/join'){const name=clean(m.name).slice(0,16),c=clean(m.contact);
      if(!name||!valid(c)||players.size>=200)return send(res,400,'text/plain','');
      const room=clean(m.room).toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,6)||crypto.randomBytes(3).toString('hex').toUpperCase();
      if([...players.values()].filter(p=>p.room==room).length>=8)return send(res,400,'text/plain','');
      const id=crypto.randomUUID();players.set(id,{room,key:id.slice(0,8),name,px:2.2,dist:0,run:false,car:0,seen:now});save(name,c);
      return send(res,200,'application/json',JSON.stringify({id,room}))}
    const me=players.get(m.id);if(req.url!='/sync'||!me)return send(res,403,'text/plain','');
    Object.assign(me,{px:+m.px||0,dist:+m.dist||0,run:!!m.run,car:[0,1,2,3,4,5,6,7,8,9].includes(m.car)?m.car:0,seen:now});
    send(res,200,'application/json',JSON.stringify([...players.values()].filter(p=>p!==me&&p.room==me.room).map(({seen,...p})=>p)))});
}).listen(process.env.PORT||3000,()=>{console.log('روشن شد. روی همین گوشی: http://localhost:3000');
  try{for(const a of Object.values(os.networkInterfaces()).flat())if(a.family=='IPv4'&&!a.internal)console.log('برای دوستان: http://'+a.address+':3000')}catch(e){}});
