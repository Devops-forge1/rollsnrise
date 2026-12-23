// NEW CODE - CONNECTED TO POSTGRES - NO LOCALSTORAGE
const API = 'http://localhost:5000/api';

let purchases = [];
let sales = [];

// Set today's date by default
document.getElementById('filterDate').value = new Date().toISOString().slice(0,10);

loadData();

async function loadData() {
  const pRes = await fetch(API + '/purchases');
  purchases = await pRes.json();
  const sRes = await fetch(API + '/sales');
  sales = await sRes.json();
  render();
}

async function addRow(type) {
  let date = document.getElementById('filterDate').value || new Date().toISOString().slice(0,10);
  let item = prompt("Item name- Ex: Chicken");
  if(!item) return;
  let qty = Number(prompt("Qty?") || 0);
  let rate = Number(prompt("Rate ₹?") || 0);
  if(qty === 0 || rate === 0) {
    alert("Please enter Qty and Rate");
    return;
  }
  let endpoint = type === 'purchaseTable' ? 'purchases' : 'sales';
  await fetch(API + '/' + endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ date, item, qty, rate })
  });
  loadData();
}

async function delRow(type, id) {
  let endpoint = type === 'purchaseTable' ? 'purchases' : 'sales';
  if(!confirm('Delete this entry?')) return;
  await fetch(API + '/' + endpoint + '/' + id, { method: 'DELETE' });
  loadData();
}

function render() {
  let fDate = document.getElementById('filterDate').value;
  let pList = purchases.filter(r => !fDate || (r.date && r.date.slice(0,10) === fDate));
  let sList = sales.filter(r => !fDate || (r.date && r.date.slice(0,10) === fDate));

  document.getElementById('purchaseTable').innerHTML = pList.map(r =>
    `<tr><td>${r.date ? r.date.slice(0,10) : ''}</td><td>${r.item}</td><td>${r.qty}</td><td>${r.rate}</td><td>${r.total}</td><td><button onclick="delRow('purchaseTable',${r.id})">🗑️ </button></td></tr>`
  ).join('') || '<tr><td colspan="6">No purchases found</td></tr>';

  document.getElementById('salesTable').innerHTML = sList.map(r =>
    `<tr><td>${r.date ? r.date.slice(0,10) : ''}</td><td>${r.item}</td><td>${r.qty}</td><td>${r.rate}</td><td>${r.total}</td><td><button onclick="delRow('salesTable',${r.id})">🗑️ </button></td></tr>`
  ).join('') || '<tr><td colspan="6">No sales found</td></tr>';

  let pTotal = pList.reduce((a,b)=>a+Number(b.total || 0),0);
  let sTotal = sList.reduce((a,b)=>a+Number(b.total || 0),0);
  document.getElementById('totalText').innerHTML = ` &nbsp; Purchase: <b>₹${pTotal}</b> | Sales: <b>₹${sTotal}</b> | Profit: <b>₹${sTotal-pTotal}</b>`;
}

function filterByDate(){ render(); }
function showAll(){ document.getElementById('filterDate').value=''; render(); }

function exportExcel() {
  let wb = XLSX.utils.book_new();
  let pSheet = XLSX.utils.json_to_sheet(purchases.length ? purchases : [{Date:'',Item:'',Qty:'',Rate:'',Total:''}]);
  let sSheet = XLSX.utils.json_to_sheet(sales.length ? sales : [{Date:'',Item:'',Qty:'',Rate:'',Total:''}]);
  XLSX.utils.book_append_sheet(wb, pSheet, "Purchase");
  XLSX.utils.book_append_sheet(wb, sSheet, "Sales");
  XLSX.writeFile(wb, `Ambur_RollsRise_${new Date().toISOString().slice(0,10)}.xlsx`);
  alert("Excel downloaded.");
}

loadData();