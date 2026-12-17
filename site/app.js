const $ = id => document.getElementById(id);
const names = ['Tesseract','PaddleOCR'];
const engines = {}, results = {}, scripts = new Map();
let source, fileName, busy = false, history = [];
const canvas = $('preview');
const ctx = canvas.getContext('2d', {willReadFrequently:true});
const vendor = new URL('./vendor/', location.href).href;
const ms = start => Math.round(performance.now()-start);
function script(file) {
  if (!scripts.has(file)) scripts.set(file,new Promise((resolve,reject)=>{
    const tag = document.createElement('script');
    tag.src = vendor+file; tag.onload=resolve; tag.onerror=()=>{scripts.delete(file);tag.remove();reject(Error('无法加载 '+file))};
    document.head.append(tag);
  }));
  return scripts.get(file);
}
async function engine(name) {
  if (engines[name]) return engines[name];
  if (name==='Tesseract') {
    await script('tess.js');
    engines[name]=await Tesseract.createWorker('chi_sim+eng',1,{workerPath:vendor+'worker.js',corePath:vendor,langPath:vendor,cachePath:'ocr-lab-v02',logger:message=>{
      if(message.status==='recognizing text'){
        $('progress').value=message.progress;
        $('status').textContent='Tesseract 正在识别 '+Math.round(message.progress*100)+'%';
      }
    }});
  } else {
    await Promise.all([script('cv.js'),script('clipper.js')]);
    const {PaddleOCR}=await import('./vendor/paddle.mjs');
    engines[name]=await PaddleOCR.create({
      textDetectionModelName:'PP-OCRv5_mobile_det',textDetectionModelAsset:{url:vendor+'det.tar'},
      textRecognitionModelName:'PP-OCRv5_mobile_rec',textRecognitionModelAsset:{url:vendor+'rec.tar'},
      ortOptions:{backend:'wasm',numThreads:1,wasmPaths:vendor,proxy:false}
    });
  }
  return engines[name];
}
function controls(lock) {
  busy=lock;
  document.querySelectorAll('input,select,#sample,[data-run]').forEach(el=>el.disabled=lock||(el.hasAttribute('data-run')&&!source));
}
function draw() {
  clearResults();
  if (!source) return;
  canvas.width=source.naturalWidth;canvas.height=source.naturalHeight;canvas.hidden=false;
  ctx.drawImage(source,0,0);
  if ($('mode').value==='contrast') {
    const pix=ctx.getImageData(0,0,canvas.width,canvas.height), a=pix.data;
    for(let i=0;i<a.length;i+=4) a[i]=a[i+1]=a[i+2]=(a[i]*.299+a[i+1]*.587+a[i+2]*.114-128)*1.35+128;
    ctx.putImageData(pix,0,0);
  }
  $('status').textContent=fileName+' · '+canvas.width+' × '+canvas.height;
}
async function load(blobPromise,name) {
  controls(true);source=null;canvas.hidden=true;history=[];$('native').value='';clearResults();
  let url;
  try {url=URL.createObjectURL(await blobPromise);const img=new Image();img.src=url;await img.decode();source=img;fileName=name;draw()}
  catch(e){$('status').textContent='图片读取失败：'+e.message}
  finally {if(url)URL.revokeObjectURL(url);controls(false)}
}
$('file').onchange=e=>{const f=e.target.files[0];if(f)load(f,f.name)};
$('sample').onclick=()=>load(fetch('./tests/order.png').then(r=>r.blob()),'order.png');
$('mode').onchange=draw;$('psm').onchange=draw;
function clearResults(){for(const n of names) delete results[n];render()}
function render(){
  $('results').replaceChildren();
  for(const name of names){
    const r=results[name], card=document.createElement('article');
    card.innerHTML='<h2></h2><p></p><textarea readonly aria-label="识别原文"></textarea><button>复制原文</button><details><summary>查看行坐标</summary><pre></pre></details>';
    card.querySelector('h2').textContent=name;
    card.querySelector('p').textContent=r?.error|| (r?'加载 '+r.loadMs+' ms · 识别 '+r.recognitionMs+' ms · '+r.lines.length+' 行':'等待识别');
    const area=card.querySelector('textarea');area.value=r?.text||'';
    const copy=card.querySelector('button');copy.disabled=!area.value;copy.onclick=async()=>{try{await navigator.clipboard.writeText(area.value);$('status').textContent='已复制'}catch{area.focus();area.select();$('status').textContent='请复制选中的文本'}};
    card.querySelector('pre').textContent=r?.lines?JSON.stringify(r.lines,null,2):'';
    $('results').append(card);
  }
  $('save').disabled=!history.length;
}
async function run(name){
  const entry={engine:name,mode:$('mode').value,psm:name==='Tesseract'?$('psm').value:null,reused:!!engines[name]};
  try{
    $('progress').hidden=false;
    $('progress').removeAttribute('value');
    $('status').textContent='加载 '+name+'…';await new Promise(r=>setTimeout(r,20));
    let start=performance.now();const instance=await engine(name);entry.loadMs=ms(start);
    $('status').textContent=name+' 正在识别…';await new Promise(r=>setTimeout(r,20));
    start=performance.now();
    if(name==='Tesseract'){
      await instance.setParameters({tessedit_pageseg_mode:entry.psm});
      const {data}=await instance.recognize(canvas,{}, {text:true,blocks:true});
      entry.text=data.text;entry.lines=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines.map(l=>({text:l.text,bbox:l.bbox,confidence:l.confidence}))));
    }else{
      const [data]=await instance.predict(canvas,{textDetLimitType:'max',textDetLimitSideLen:1280});
      entry.lines=data.items.map(({poly,text,score})=>({poly,text,score}));entry.text=entry.lines.map(l=>l.text).join('\n');
    }
    entry.recognitionMs=ms(start);
  }catch(e){entry.error=String(e?.message||e)}
  results[name]=entry;history.push(entry);render();
}
document.querySelectorAll('[data-run]').forEach(el=>el.onclick=async()=>{
  if(busy||!source)return;controls(true);
  const selected=el.dataset.run==='both'?names:[el.dataset.run];
  try {for(const n of selected)await run(n);$('status').textContent=selected.some(n=>results[n]?.error)?'有引擎失败，请查看结果卡。':'识别完成'}finally{$('progress').hidden=true;controls(false)}
});
$('save').onclick=()=>{
 const data={version:'0.2',fileName,width:canvas.width,height:canvas.height,userAgent:navigator.userAgent,shortcutText:$('native').value,runs:history};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
 const a=document.createElement('a');a.href=url;a.download='ocr-lab-results.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
};
controls(false);render();
if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
