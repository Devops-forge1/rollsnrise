let purchases = JSON.parse(localStorage.getItem('umarabad_purchase') || '[]');
let sales = JSON.parse(localStorage.getItem('umarabad_sales') || '[]');

function save() {
  localStorage.setItem('umarabad_purchase', JSON.stringify(purchases));
  localStorage.setItem('umarabad_sales', JSON.stringify(sales));
  render();
}

function addRow(type) {
  let date = document.getElementById('filterDate').value || new Date().toISOString().slice(0,10);
  let item = prompt("Item naam - Ex: Chicken");
  if(!item) return;
  let qty = Number(prompt("Qty?") || 0);
  let rate = Number(prompt("Rate ₹?") || 0);
  let row = { date, item, qty, rate, total: qty*rate };
  if(type === 'purchaseTable') purchases.push(row); else sales.push(row);
  save();
}

function delRow(type, i) {
  if(type === 'purchaseTable') purchases.splice(i,1); else sales.splice(i,1);
  save();
}

function render() {
  let fDate = document.getElementById('filterDate').value;
  let pList = purchases.map((r,i)=>({...r, idx:i})).filter(r => !fDate || r.date === fDate);
  let sList = sales.map((r,i)=>({...r, idx:i})).filter(r => !fDate || r.date === fDate);

  document.getElementById('purchaseTable').innerHTML = pList.map(r =>
    `<tr><td>${r.date}</td><td>${r.item}</td><td>${r.qty}</td><td>${r.rate}</td><td>${r.total}</td><td><button onclick="delRow('purchaseTable',${r.idx})">❌</button></td></tr>`
  ).join('') || '<tr><td colspan="6">Koi Purchase nahi</td></tr>';

  document.getElementById('salesTable').innerHTML = sList.map(r =>
    `<tr><td>${r.date}</td><td>${r.item}</td><td>${r.qty}</td><td>${r.rate}</td><td>${r.total}</td><td><button onclick="delRow('salesTable',${r.idx})">❌</button></td></tr>`
  ).join('') || '<tr><td colspan="6">Koi Sale nahi</td></tr>';

  let pTotal = pList.reduce((a,b)=>a+b.total,0);
  let sTotal = sList.reduce((a,b)=>a+b.total,0);
  document.getElementById('totalText').innerHTML = ` Purchase: <b>₹${pTotal}</b> | Sales: <b>₹${sTotal}</b> | Profit: <b>₹${sTotal-pTotal}</b>`;
}

function filterByDate(){ render(); }
function showAll(){ document.getElementById('filterDate').value=''; render(); }

function exportExcel() {
  let csv = "UMARABAD - Rolls Rise\n\n";
  csv += "PURCHASE ITEMS\nDate,Item,Qty,Rate,Total\n";
  purchases.forEach(r => { csv += `${r.date},${r.item},${r.qty},${r.rate},${r.total}\n`; });
  csv += "\nSALES\nDate,Item,Qty,Rate,Total\n";
  sales.forEach(r => { csv += `${r.date},${r.item},${r.qty},${r.rate},${r.total}\n`; });
  let pTotal = purchases.reduce((a,b)=>a+Number(b.total||0),0);
  let sTotal = sales.reduce((a,b)=>a+Number(b.total||0),0);
  csv += `\nTotal Purchase,${pTotal}\nTotal Sales,${sTotal}\nProfit,${sTotal-pTotal}\n`;
  let blob = new Blob([csv], { type: 'text/csv' });
  let a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `Umarabad_RollsRise_${new Date().toISOString().slice(0,10)}.csv`;
  a.click();
  alert("done!");
}
render();