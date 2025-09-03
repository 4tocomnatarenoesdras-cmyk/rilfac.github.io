// app.js — Dibuja App Final
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const canvas = $('#canvas');
const ctx = canvas.getContext('2d');
const layersEl = $('#layers');

let state = {
  tool: 'brush',
  color: '#000000',
  size: 6,
  layers: [], // each layer: {type:'brush'|'image'|'text'|'sticker', props..., visible:true}
  selected: -1,
  drawing: false,
  last: null
};

// UI elements
const colorInput = $('#color');
const sizeInput = $('#size');
const stickerGallery = $('#stickerGallery');
const fileInput = $('#fileInput');
const exportPNG = $('#exportPNG');
const saveProject = $('#saveProject');
const loadProjectBtn = $('#loadProjectBtn');
const loadProject = $('#loadProject');

// Tool buttons
$$('.tools button').forEach(b=>{
  b.addEventListener('click', ()=>{
    $$('.tools button').forEach(x=>x.classList.remove('active'));
    b.classList.add('active');
    state.tool = b.dataset.tool;
  });
});

// color/size
colorInput.addEventListener('input', e=> state.color = e.target.value);
sizeInput.addEventListener('input', e=> state.size = +e.target.value);

// stickers
stickerGallery.addEventListener('click', e=>{
  const btn = e.target.closest('.sticker'); if(!btn) return;
  const char = btn.textContent.trim();
  const layer = { type:'sticker', char, x:canvas.width/2-20, y:canvas.height/2, size:48, visible:true };
  state.layers.push(layer); renderLayers(); redraw();
});

// Drag & drop images to canvas
['dragenter','dragover'].forEach(ev=>{
  window.addEventListener(ev, e=>{ e.preventDefault(); e.dataTransfer && (e.dataTransfer.dropEffect='copy'); });
});

window.addEventListener('drop', e=>{
  e.preventDefault();
  if(e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length){
    for(const f of e.dataTransfer.files){
      if(!f.type.startsWith('image/')) continue;
      const url = URL.createObjectURL(f);
      addImageLayer(url, e.clientX, e.clientY);
    }
  }
});

// file input import
fileInput.addEventListener('change', e=>{
  for(const f of e.target.files){ if(!f.type.startsWith('image/')) continue; const url = URL.createObjectURL(f); addImageLayer(url, canvas.width/2, canvas.height/2); }
});

function addImageLayer(url, clientX, clientY){
  const img = new Image(); img.onload = ()=>{
    // position relative to canvas
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(10, Math.min(canvas.width-20, (clientX - rect.left) || canvas.width/2));
    const y = Math.max(10, Math.min(canvas.height-20, (clientY - rect.top) || canvas.height/2));
    const w = Math.min(img.width, 400);
    const h = img.height * (w / img.width);
    const layer = { type:'image', src: url, x, y, w, h, visible:true };
    state.layers.push(layer); renderLayers(); redraw();
  };
  img.src = url;
}

// Drawing brush
canvas.addEventListener('mousedown', e=>{
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left);
  const y = (e.clientY - rect.top);
  if(state.tool === 'text'){
    const text = prompt('Escribe tu texto:'); if(text){ state.layers.push({type:'text', text, x, y, color:state.color, size:24, visible:true}); renderLayers(); redraw(); }
    return;
  }
  state.drawing = true; state.last = {x,y};
});
canvas.addEventListener('mousemove', e=>{
  if(!state.drawing) return;
  const rect = canvas.getBoundingClientRect(); const x=(e.clientX-rect.left), y=(e.clientY-rect.top);
  if(state.tool === 'brush'){
    const l = {type:'brush', x1:state.last.x, y1:state.last.y, x2:x, y2:y, color:state.color, size:state.size, visible:true};
    state.layers.push(l); state.last={x,y}; renderLayers(); redraw();
  } else if(state.tool === 'eraser'){
    // simple eraser: clear small rect
    ctx.clearRect(x-10,y-10,20,20);
  }
});
canvas.addEventListener('mouseup', e=>{ state.drawing=false; state.last=null; });

// redraw all layers
function redraw(){
  ctx.clearRect(0,0,canvas.width,canvas.height);
  for(const layer of state.layers){ if(layer.visible===false) continue; if(layer.type==='brush'){ ctx.strokeStyle=layer.color; ctx.lineWidth=layer.size; ctx.lineCap='round'; ctx.beginPath(); ctx.moveTo(layer.x1,layer.y1); ctx.lineTo(layer.x2,layer.y2); ctx.stroke(); }
    else if(layer.type==='image'){ const img = new Image(); img.src = layer.src; ctx.drawImage(img, layer.x, layer.y, layer.w, layer.h); }
    else if(layer.type==='text'){ ctx.fillStyle = layer.color||'#000'; ctx.font = (layer.size||20)+'px sans-serif'; ctx.fillText(layer.text, layer.x, layer.y); }
    else if(layer.type==='sticker'){ ctx.font = (layer.size||40)+'px sans-serif'; ctx.fillText(layer.char, layer.x, layer.y); }
  }
}

// layers UI: render, selection, drag reorder
function renderLayers(){ layersEl.innerHTML = ''; state.layers.forEach((l,i)=>{
  const li = document.createElement('li'); li.draggable = true; li.dataset.index = i;
  li.innerHTML = `<span>${i}: ${l.type}</span>`;
  const btnVis = document.createElement('button'); btnVis.textContent = l.visible? '👁' : '🚫'; btnVis.onclick = ()=>{ l.visible = !l.visible; renderLayers(); redraw(); };
  const btnDel = document.createElement('button'); btnDel.textContent='🗑'; btnDel.onclick = ()=>{ state.layers.splice(i,1); renderLayers(); redraw(); };
  li.appendChild(btnVis); li.appendChild(btnDel);
  // drag events
  li.addEventListener('dragstart', e=>{ e.dataTransfer.setData('text/plain', i); li.classList.add('dragging'); });
  li.addEventListener('dragend', e=>{ li.classList.remove('dragging'); });
  li.addEventListener('dragover', e=>{ e.preventDefault(); });
  li.addEventListener('drop', e=>{ e.preventDefault(); const from = +e.dataTransfer.getData('text/plain'); const to = +li.dataset.index; reorderLayers(from,to); });
  layersEl.appendChild(li);
}); }

function reorderLayers(from,to){ if(from===to) return; const item = state.layers.splice(from,1)[0]; state.layers.splice(to,0,item); renderLayers(); redraw(); }

// save/load project JSON
saveProject.addEventListener('click', ()=>{
  const data = { layers: state.layers, width: canvas.width, height: canvas.height };
  const blob = new Blob([JSON.stringify(data, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'dibuja_project.json'; a.click(); URL.revokeObjectURL(url);
});

loadProjectBtn.addEventListener('click', ()=> loadProject.click());
loadProject.addEventListener('change', e=>{
  const f = e.target.files[0]; if(!f) return; const reader = new FileReader(); reader.onload = ()=>{
    try{ const data = JSON.parse(reader.result); state.layers = data.layers || []; renderLayers(); redraw(); alert('Proyecto cargado'); }catch(err){ alert('JSON inválido'); }
  }; reader.readAsText(f);
});

// export PNG
exportPNG.addEventListener('click', ()=>{ const link = document.createElement('a'); link.download='dibujo.png'; link.href = canvas.toDataURL('image/png'); link.click(); });

// initial render
renderLayers(); redraw();








