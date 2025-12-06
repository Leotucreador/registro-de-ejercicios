// app.js

const LS_KEY = 'registro_ejercicios_v1';
const q = sel => document.querySelector(sel);
const qa = sel => document.querySelectorAll(sel);

function uid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function load(){try{return JSON.parse(localStorage.getItem(LS_KEY)) || [];}catch(e){return []}}
function save(data){localStorage.setItem(LS_KEY, JSON.stringify(data));}

let items = load();
let editingId = null;

const form = q('#exerciseForm');
const tBody = q('#table tbody');
const countBadge = q('#count');
const filterExercise = q('#filterExercise');
const from = q('#from');
const to = q('#to');
const applyFilter = q('#applyFilter');
const clearFilter = q('#clearFilter');
const exportPdf = q('#exportPdf');
const clearAll = q('#clearAll');
const resetForm = q('#resetForm');
const chartExercise = q('#chartExercise');
const chartCanvas = q('#chartCanvas');

function formatDate(d){const dt=new Date(d);return isNaN(dt)?'':dt.toLocaleDateString();}

function renderTable(list){
  tBody.innerHTML = '';
  if (!list.length){tBody.innerHTML = '<tr><td colspan="9" class="small">Sin registros</td></tr>'}

  list.forEach(it=>{
    const tr=document.createElement('tr');
    tr.innerHTML = `
      <td>${formatDate(it.fecha)}</td>
      <td>${it.ejercicio}</td>
      <td>${it.nombre||''}</td>
      <td>${it.series||''}</td>
      <td>${it.reps||''}</td>
      <td>${it.peso||''}</td>
      <td>${it.duracion||''}</td>
      <td>${(it.notas||'').slice(0,60)}</td>
      <td>
        <button data-id="${it.id}" class="editBtn">Editar</button>
        <button data-id="${it.id}" class="delBtn secondary">Borrar</button>
      </td>`;
    tBody.appendChild(tr);
  });

  qa('.editBtn').forEach(b=>b.addEventListener('click',e=>startEdit(e.target.dataset.id)));
  qa('.delBtn').forEach(b=>b.addEventListener('click',e=>deleteItem(e.target.dataset.id)));
  countBadge.textContent = `${list.length} registros`;
}

function refresh(){
  renderTable(items.slice().sort((a,b)=> new Date(b.fecha)-new Date(a.fecha)));
  renderChart();
}

function startEdit(id){
  const it = items.find(x=>x.id===id);
  if(!it) return;
  editingId = id;
  q('#fecha').value = it.fecha;
  q('#ejercicio').value = it.ejercicio;
  q('#nombre').value = it.nombre;
  q('#series').value = it.series;
  q('#reps').value = it.reps;
  q('#peso').value = it.peso;
  q('#duracion').value = it.duracion;
  q('#notas').value = it.notas;
}

function deleteItem(id){
  if(!confirm('¿Borrar este registro?')) return;
  items = items.filter(x=>x.id!==id);
  save(items);
  refresh();
}

form.addEventListener('submit', e=>{
  e.preventDefault();
  const data = {
    id: editingId || uid(),
    fecha: q('#fecha').value || new Date().toISOString().slice(0,10),
    ejercicio: q('#ejercicio').value,
    nombre: q('#nombre').value.trim(),
    series: q('#series').value ? Number(q('#series').value) : null,
    reps: q('#reps').value ? Number(q('#reps').value) : null,
    peso: q('#peso').value ? Number(q('#peso').value) : null,
    duracion: q('#duracion').value ? Number(q('#duracion').value) : null,
    notas: q('#notas').value.trim()
  }

  if(editingId){
    items = items.map(it=> it.id===editingId ? data : it);
    editingId = null;
  } else items.push(data);

  save(items);
  form.reset();
  refresh();
});

resetForm.addEventListener('click', ()=>{ form.reset(); editingId = null });

applyFilter.addEventListener('click', ()=>{
  let filtered = items.slice();
  if(filterExercise.value) filtered = filtered.filter(x=>x.ejercicio===filterExercise.value);
  if(from.value) filtered = filtered.filter(x=> new Date(x.fecha) >= new Date(from.value));
  if(to.value) filtered = filtered.filter(x=> new Date(x.fecha) <= new Date(to.value));

  renderTable(filtered.sort((a,b)=> new Date(b.fecha)-new Date(a.fecha)));
});

clearFilter.addEventListener('click', ()=>{filterExercise.value=''; from.value=''; to.value=''; refresh();});

clearAll.addEventListener('click', ()=>{
  if(!confirm('¿Borrar todos los registros?')) return;
  items = [];
  save(items);
  refresh();
});

// Exportar PDF
exportPdf.addEventListener('click', ()=>{
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  doc.text('Registro de Ejercicios', 10, 10);

  let y = 20;
  items.forEach(it=>{
    doc.text(`${formatDate(it.fecha)} | ${it.ejercicio} | ${it.nombre} | ${it.peso||''}kg`, 10, y);
    y += 8;
    if(y > 280){ doc.addPage(); y = 20; }
  });

  doc.save('ejercicios.pdf');
});

// --- Gráfica ---
function renderChart(){
  const ex = chartExercise.value;
  const ctx = chartCanvas.getContext('2d');

  chartCanvas.width = chartCanvas.clientWidth;
  chartCanvas.height = 240;
  ctx.clearRect(0,0,chartCanvas.width,chartCanvas.height);

  const data = items.filter(it=>it.ejercicio===ex && it.peso!=null).sort((a,b)=> new Date(a.fecha)-new Date(b.fecha));
  if(!data.length){ctx.fillText('Sin datos para '+ex,10,20);return;}

  const padding = 40;
  const w = chartCanvas.width - padding*2;
  const h = chartCanvas.height - padding*2;

  const values = data.map(d=>d.peso);
  const dates = data.map(d=>d.fecha);
  const min = Math.min(...values);
  const max = Math.max(...values);

  const sx = i => padding + (i/(values.length-1||1))*w;
  const sy = v => padding + h - ((v-min)/(max-min||1))*h;

  ctx.beginPath();
  ctx.moveTo(sx(0), sy(values[0]));
  values.forEach((v,i)=>ctx.lineTo(sx(i), sy(v)));
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2;
  ctx.stroke();

  values.forEach((v,i)=>{
    ctx.beginPath(); ctx.arc(sx(i), sy(v), 3, 0, Math.PI*2);
    ctx.fillStyle = '#2563eb'; ctx.fill();
  });
}

chartExercise.addEventListener('change', renderChart);
refresh();
