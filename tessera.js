{
/* ---------- 文言（<html lang> で切り替え） ---------- */
const I18N={
ja:{blurL:'ぼかしの強さ',mosaicL:'粗さ',radius:'半径',block:'ブロック',notImage:'画像ファイルを選んでください。',
  loadFail:'この画像は読み込めませんでした。PNG か JPEG で試してください。',sep:'　',
  hints:{rect:'ドラッグして範囲を囲みます。Shift で正方形になります。',ellipse:'ドラッグして範囲を囲みます。Shift で正円になります。',brush:'なぞったところにかかります。',erase:'なぞったところを元に戻します。'},
  cleared:'すべての範囲を消しました。「戻す」で元に戻せます。',exportFail:'書き出せませんでした。画像が大きすぎる可能性があります。',
  saved:'保存しました。',saveCancel:'保存を取り消しました。',saveFail:'保存できませんでした。コピーを使ってください。',
  copied:'画像をコピーしました。',copyFail:'コピーできませんでした。保存を使ってください。',
  card:'会員証',cardSub:'MEMBER CARD',rows:[['氏名','山田 花子'],['電話','090-1234-5678'],['会員番号','0042-7781-3306']]},
en:{blurL:'Blur strength',mosaicL:'Coarseness',radius:'Radius',block:'Block',notImage:'Please choose an image file.',
  loadFail:'This image could not be opened. Try a PNG or JPEG.',sep:'  ',
  hints:{rect:'Drag to frame an area. Hold Shift for a square.',ellipse:'Drag to frame an area. Hold Shift for a circle.',brush:'Paint over the parts to cover.',erase:'Paint over areas to restore them.'},
  cleared:'Cleared every area. Use Undo to bring them back.',exportFail:'Could not export. The image may be too large.',
  saved:'Saved.',saveCancel:'Save cancelled.',saveFail:'Could not save. Try Copy instead.',
  copied:'Image copied.',copyFail:'Could not copy. Try Save instead.',
  card:'Member Card',cardSub:'MEMBERSHIP',rows:[['Name','Jane Smith'],['Phone','555-0142-7781'],['ID No.','0042-7781-3306']]}
};
const T=I18N[document.documentElement.lang.slice(0,2)]||I18N.ja;
const $=s=>document.querySelector(s);
const view=$('#view'),ov=$('#ov'),wrap=$('#wrap'),area=$('#area');
const vx=view.getContext('2d'),ox=ov.getContext('2d');
const mk=()=>document.createElement('canvas');
const src=mk(),fx=mk(),mask=mk(),tmp=mk();
const mx=mask.getContext('2d');
let W=0,H=0,name='sample',tool='rect',effect='mosaic',strength=30,color='#111827',brush=40,zoom=1,fit=true;
let drag=null,cursor=null,raf=0,dl=null,hasFilter='filter' in vx;
const undo=[],redo=[],MAXH=25;

const size=(c,w,h)=>{c.width=w;c.height=h};
const clone=c=>{const n=mk();size(n,c.width,c.height);n.getContext('2d').drawImage(c,0,0);return n};
const unit=()=>Math.max(2,Math.round(Math.min(W,H)*strength/1000));

let tt=0;
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('on'),2600)}

function buildFx(){
  if(!W)return;
  const b=unit(),c=fx.getContext('2d');
  c.clearRect(0,0,W,H);
  if(effect==='mosaic'){
    const sw=Math.ceil(W/b),sh=Math.ceil(H/b),s=mk();size(s,sw,sh);
    const sc=s.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(src,0,0,W/b,H/b);
    c.imageSmoothingEnabled=false;c.drawImage(s,0,0,sw,sh,0,0,sw*b,sh*b);c.imageSmoothingEnabled=true;
  }else if(effect==='blur'){
    c.drawImage(src,0,0);
    if(hasFilter){c.filter=`blur(${b}px)`;c.drawImage(src,0,0);c.filter='none'}
    else{const k=Math.max(2,b),s=mk();size(s,Math.ceil(W/k),Math.ceil(H/k));const sc=s.getContext('2d');sc.imageSmoothingQuality='high';sc.drawImage(src,0,0,s.width,s.height);c.imageSmoothingQuality='high';c.drawImage(s,0,0,W,H)}
  }else{c.fillStyle=color;c.fillRect(0,0,W,H)}
}
function compose(){
  if(!W)return;
  vx.clearRect(0,0,W,H);vx.drawImage(src,0,0);
  const t=tmp.getContext('2d');
  t.globalCompositeOperation='copy';t.drawImage(fx,0,0);
  t.globalCompositeOperation='destination-in';t.drawImage(mask,0,0);
  t.globalCompositeOperation='source-over';
  vx.drawImage(tmp,0,0);
}
const schedule=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;compose()})};

function strLabel(){
  $('#strL').textContent=effect==='blur'?T.blurL:T.mosaicL;
  $('#strV').textContent=W?(effect==='blur'?`${T.radius} ${unit()}px`:`${T.block} ${unit()}px`):'';
}
function upd(){
  $('#undoBtn').disabled=!undo.length;$('#redoBtn').disabled=!redo.length;
  for(const id of ['#saveBtn','#save2','#copyBtn','#clearBtn','#cmp'])$(id).disabled=!W;
  strLabel();
}
function pushHist(c){undo.push(c);if(undo.length>MAXH)undo.shift();redo.length=0}
function restore(from){mx.clearRect(0,0,W,H);mx.drawImage(from,0,0)}

/* ---------- 画像の読み込み ---------- */
function setImage(img,n){
  W=img.naturalWidth||img.width;H=img.naturalHeight||img.height;
  for(const c of [src,fx,mask,tmp,view,ov])size(c,W,H);
  src.getContext('2d').drawImage(img,0,0);
  name=n;undo.length=0;redo.length=0;
  buildFx();compose();fitZoom();upd();
}
function loadFile(f){
  if(!f||!/^image\//.test(f.type)){toast(T.notImage);return}
  const url=URL.createObjectURL(f),img=new Image();
  img.onload=()=>{setImage(img,f.name.replace(/\.[^.]+$/,'')||'image');URL.revokeObjectURL(url);
    $('#meta').textContent=`${f.name}${T.sep}${W} × ${H}px`};
  img.onerror=()=>{URL.revokeObjectURL(url);toast(T.loadFail)};
  img.src=url;
}
$('#openBtn').addEventListener('click',()=>$('#file').click());
$('#file').addEventListener('change',e=>{loadFile(e.target.files[0]);e.target.value=''});
document.addEventListener('paste',e=>{const f=[...(e.clipboardData?.files||[])].find(f=>/^image\//.test(f.type));if(f){e.preventDefault();loadFile(f)}});
document.addEventListener('dragover',e=>{e.preventDefault();area.classList.add('over')});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)area.classList.remove('over')});
document.addEventListener('drop',e=>{e.preventDefault();area.classList.remove('over');const f=e.dataTransfer?.files?.[0];if(f)loadFile(f)});

/* ---------- 表示倍率 ---------- */
function applyZoom(){wrap.style.width=W*zoom+'px';wrap.style.height=H*zoom+'px';$('#zv').textContent=Math.round(zoom*100)+'%';drawOv()}
function fitZoom(){if(!W)return;const r=area.getBoundingClientRect();zoom=Math.max(.02,Math.min((r.width-32)/W,(r.height-32)/H,1));fit=true;applyZoom()}
const zoomBy=k=>{if(!W)return;zoom=Math.min(8,Math.max(.02,zoom*k));fit=false;applyZoom()};
$('#zi').addEventListener('click',()=>zoomBy(1.25));
$('#zo').addEventListener('click',()=>zoomBy(.8));
$('#zf').addEventListener('click',fitZoom);
const ro=new ResizeObserver(()=>{if(fit)fitZoom()});ro.observe(area);

/* ---------- 描く ---------- */
function pt(e){const r=ov.getBoundingClientRect();return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height,k:W/r.width}}
function shapePath(c,a,b,sq){
  let w=b.x-a.x,h=b.y-a.y;
  if(sq){const m=Math.max(Math.abs(w),Math.abs(h));w=Math.sign(w||1)*m;h=Math.sign(h||1)*m}
  c.beginPath();
  if(tool==='rect')c.rect(a.x,a.y,w,h);
  else c.ellipse(a.x+w/2,a.y+h/2,Math.abs(w/2),Math.abs(h/2),0,0,Math.PI*2);
  return Math.abs(w)>3&&Math.abs(h)>3;
}
function stroke(a,b){
  const lw=brush*b.k;
  mx.globalCompositeOperation=tool==='erase'?'destination-out':'source-over';
  mx.strokeStyle=mx.fillStyle='#fff';mx.lineWidth=lw;mx.lineCap=mx.lineJoin='round';
  mx.beginPath();mx.moveTo(a.x,a.y);mx.lineTo(b.x,b.y);mx.stroke();
  mx.beginPath();mx.arc(b.x,b.y,lw/2,0,Math.PI*2);mx.fill();
  mx.globalCompositeOperation='source-over';
}
function drawOv(){
  ox.clearRect(0,0,W,H);
  if(!cursor||!(tool==='brush'||tool==='erase'))return;
  const k=cursor.k,r=brush*k/2;
  ox.beginPath();ox.arc(cursor.x,cursor.y,r,0,Math.PI*2);
  ox.lineWidth=3*k;ox.strokeStyle='rgba(255,255,255,.9)';ox.stroke();
  ox.lineWidth=1.25*k;ox.strokeStyle='rgba(17,24,39,.9)';ox.stroke();
}
ov.addEventListener('pointerdown',e=>{
  if(!W||e.button>0)return;
  e.preventDefault();ov.setPointerCapture(e.pointerId);
  const p=pt(e);drag={p0:p,last:p,before:clone(mask),ok:false};
  if(tool==='brush'||tool==='erase'){stroke(p,p);drag.ok=true;schedule()}
});
ov.addEventListener('pointermove',e=>{
  if(!W)return;
  const p=pt(e);cursor=p;
  if(drag){
    if(tool==='rect'||tool==='ellipse'){restore(drag.before);mx.fillStyle='#fff';drag.ok=shapePath(mx,drag.p0,p,e.shiftKey);if(drag.ok)mx.fill();}
    else stroke(drag.last,p);
    drag.last=p;schedule();
  }
  drawOv();
});
function endDrag(){
  if(!drag)return;
  if(drag.ok)pushHist(drag.before);else restore(drag.before);
  drag=null;schedule();upd();
}
ov.addEventListener('pointerup',endDrag);
ov.addEventListener('pointercancel',endDrag);
ov.addEventListener('pointerleave',()=>{cursor=null;drawOv()});

/* ---------- 道具と効果 ---------- */
const hints=T.hints;
function setTool(t){
  tool=t;
  for(const b of document.querySelectorAll('#tools .btn'))b.setAttribute('aria-pressed',b.dataset.t===t);
  const br=t==='brush'||t==='erase';
  $('#brushBox').classList.toggle('hide',!br);ov.classList.toggle('nc',br);
  $('#toolHint').textContent=hints[t];drawOv();
}
$('#tools').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(b)setTool(b.dataset.t)});
function setBrush(v){brush=Math.max(4,Math.min(200,v));$('#brush').value=brush;$('#brushV').textContent=brush+'px';drawOv()}
$('#brush').addEventListener('input',e=>setBrush(+e.target.value));
$('#effects').addEventListener('click',e=>{
  const b=e.target.closest('[data-e]');if(!b)return;effect=b.dataset.e;
  for(const x of document.querySelectorAll('#effects .btn'))x.setAttribute('aria-pressed',x===b);
  $('#strBox').classList.toggle('hide',effect==='fill');$('#colBox').classList.toggle('hide',effect!=='fill');
  buildFx();compose();strLabel();
});
let fxRaf=0;
$('#str').addEventListener('input',e=>{strength=+e.target.value;strLabel();if(!fxRaf)fxRaf=requestAnimationFrame(()=>{fxRaf=0;buildFx();compose()})});
$('#col').addEventListener('input',e=>{color=e.target.value;buildFx();compose()});

/* ---------- 履歴 ---------- */
function doUndo(){if(!undo.length)return;redo.push(clone(mask));restore(undo.pop());compose();upd()}
function doRedo(){if(!redo.length)return;undo.push(clone(mask));restore(redo.pop());compose();upd()}
$('#undoBtn').addEventListener('click',doUndo);
$('#redoBtn').addEventListener('click',doRedo);
$('#clearBtn').addEventListener('click',()=>{if(!W)return;pushHist(clone(mask));mx.clearRect(0,0,W,H);compose();upd();toast(T.cleared)});

/* 元画像と比べる */
const showSrc=()=>{if(W){vx.clearRect(0,0,W,H);vx.drawImage(src,0,0)}};
$('#cmp').addEventListener('pointerdown',showSrc);
for(const ev of ['pointerup','pointerleave','pointercancel'])$('#cmp').addEventListener(ev,compose);

/* ---------- 書き出し ---------- */
try{window.claude?.use?.('downloads').then(n=>{dl=n}).catch(()=>{})}catch(_){}
function blobOf(type){compose();return new Promise(r=>view.toBlob(r,type,.92))}
async function save(){
  if(!W)return;
  const jpg=$('#fmt').value==='jpg',ext=jpg?'jpg':'png';
  const blob=await blobOf(jpg?'image/jpeg':'image/png');
  if(!blob){toast(T.exportFail);return}
  const filename=`${name}-mosaic.${ext}`;
  if(dl){
    try{await dl.save({filename,data:blob});toast(T.saved)}
    catch(err){toast(err&&err.code==='declined'?T.saveCancel:T.saveFail)}
    return;
  }
  const a=document.createElement('a'),u=URL.createObjectURL(blob);
  a.href=u;a.download=filename;document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(u),4000);
}
$('#saveBtn').addEventListener('click',save);
$('#save2').addEventListener('click',save);
$('#copyBtn').addEventListener('click',async()=>{
  if(!W)return;
  try{await navigator.clipboard.write([new ClipboardItem({'image/png':blobOf('image/png')})]);toast(T.copied)}
  catch(_){toast(T.copyFail)}
});

/* ---------- キー操作 ---------- */
document.addEventListener('keydown',e=>{
  const t=e.target;if(t.tagName==='SELECT'||(t.tagName==='INPUT'&&t.type!=='range'))return;
  const k=e.key.toLowerCase(),mod=e.ctrlKey||e.metaKey;
  if(mod&&k==='z'){e.preventDefault();e.shiftKey?doRedo():doUndo();return}
  if(mod&&k==='y'){e.preventDefault();doRedo();return}
  if(mod&&k==='s'){e.preventDefault();save();return}
  if(mod||e.altKey)return;
  const map={r:'rect',e:'ellipse',b:'brush',x:'erase'};
  if(map[k])setTool(map[k]);
  else if(k==='[')setBrush(brush-6);
  else if(k===']')setBrush(brush+6);
  else if(k==='0')fitZoom();
});

/* ---------- サンプル画像（会員証） ---------- */
function sample(){
  const c=mk();size(c,1200,800);const g=c.getContext('2d');
  const f='ui-sans-serif,system-ui,-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif';
  g.fillStyle='#e9edf2';g.fillRect(0,0,1200,800);
  g.fillStyle='#dfe4ea';for(let x=-800;x<1200;x+=90){g.beginPath();g.moveTo(x,800);g.lineTo(x+800,0);g.lineTo(x+830,0);g.lineTo(x+30,800);g.fill()}
  g.fillStyle='#ffffff';g.beginPath();g.roundRect(240,160,720,480,24);g.fill();
  g.fillStyle='#db2777';g.beginPath();g.roundRect(240,160,720,96,[24,24,0,0]);g.fill();
  g.fillStyle='#ffffff';g.font=`700 38px ${f}`;g.textBaseline='middle';g.fillText(T.card,290,208);
  g.font=`500 22px ${f}`;g.textAlign='right';g.fillText(T.cardSub,910,210);g.textAlign='left';
  g.fillStyle='#cbd5e1';g.beginPath();g.roundRect(290,300,150,190,8);g.fill();
  g.fillStyle='#94a3b8';g.beginPath();g.arc(365,370,36,0,Math.PI*2);g.fill();
  g.beginPath();g.ellipse(365,480,62,52,0,Math.PI,0);g.fill();
  const rows=T.rows.map((r,i)=>[...r,335+i*70]);
  for(const [l,v,y] of rows){g.fillStyle='#6b7280';g.font=`500 22px ${f}`;g.fillText(l,480,y);g.fillStyle='#111827';g.font=`700 32px ${f}`;g.fillText(v,610,y)}
  g.fillStyle='#111827';let x=290,s=7;
  while(x<910){const w=1+(s%4);g.fillRect(x,535,w*2,60);x+=w*2+2+((s*7)%5);s=(s*13+5)%97}
  setImage(c,'sample');
  mx.fillStyle='#fff';
  mx.beginPath();mx.ellipse(365,395,82,104,0,0,Math.PI*2);mx.fill();
  mx.fillRect(600,382,300,48);mx.fillRect(600,452,300,48);
  compose();
}
setBrush(40);sample();
}
/* 言語メニュー: 外側クリックと Esc で閉じる */
{
const m=document.querySelector('.lang');
if(m){
  document.addEventListener('click',e=>{if(m.open&&!m.contains(e.target))m.open=false});
  m.addEventListener('keydown',e=>{if(e.key==='Escape'&&m.open){m.open=false;m.querySelector('summary').focus()}});
}
}
