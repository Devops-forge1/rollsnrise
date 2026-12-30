// UMARABAD - CONNECTED TO POSTGRES
const API = 'http://localhost:5000/api/umarabad';
function getGeminiKey(){ return localStorage.getItem('GEMINI_KEY') || ''; }
function saveGeminiKey(){
  const el = document.getElementById('geminiKeyInput');
  const k = el ? el.value.trim() : '';
  if(!k){ showToast('Paste your key first'); return; }
  localStorage.setItem('GEMINI_KEY', k);
  showToast('✅ Key saved!');
  if(el) el.value = '';
}
function showToast(msg){
  const t = document.getElementById('toast');
  if(!t) return;
  t.innerText = msg; t.style.display = 'block';
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(()=> t.style.display = 'none', 2200);
}

let purchases = [];
let sales = [];
let scannedItems = [];
let scanTarget = 'purchase';
let showAllData = true;
let addRowType = 'purchaseTable';
let deleteType = 'purchaseTable';
let deleteId = null;

document.getElementById('filterDate').value = new Date().toISOString().slice(0,10);
loadData();

async function loadData() {
  try {
    const pRes = await fetch(API + '/purchases');
    purchases = await pRes.json();
    const sRes = await fetch(API + '/sales');
    sales = await sRes.json();
    render();
  } catch(e){ console.error('Backend not running?', e); }
}

// --- ADD - ATTRACTIVE ---
function addRow(type){
  addRowType = type;
  let isSale = type === 'salesTable';
  document.getElementById('addModalTitle').innerText = isSale ? 'Add Sale 💰' : 'Add Purchase 🛒';
  document.getElementById('addItemName').value = '';
  document.getElementById('addItemQty').value = '';
  document.getElementById('addItemRate').value = '';
  document.getElementById('addItemTotal').innerText = '₹0';
  document.getElementById('addModal').style.display = 'flex';
  setTimeout(()=> document.getElementById('addItemName').focus(), 100);
}
function closeAddRow(){ document.getElementById('addModal').style.display = 'none'; }
document.addEventListener('input', (e)=>{
  if(e.target.id === 'addItemQty' || e.target.id === 'addItemRate'){
    let q = Number(document.getElementById('addItemQty').value || 0);
    let r = Number(document.getElementById('addItemRate').value || 0);
    document.getElementById('addItemTotal').innerText = '₹' + (q*r);
  }
});
async function saveAddRow(){
  let date = document.getElementById('filterDate').value || new Date().toISOString().slice(0,10);
  let item = document.getElementById('addItemName').value.trim();
  let qty = Number(document.getElementById('addItemQty').value || 0);
  let rate = Number(document.getElementById('addItemRate').value || 0);
  if(!item){ showToast('Please enter Item name'); return; }
  if(qty === 0 || rate === 0){ showToast('Please enter Qty and Rate'); return; }
  let endpoint = addRowType === 'purchaseTable' ? 'purchases' : 'sales';
  await fetch(API + '/' + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, item, qty, rate }) });
  closeAddRow(); loadData(); showToast('✅ ' + item + ' added');
}

// --- DELETE - ATTRACTIVE ---
function delRow(type, id){
  deleteType = type; deleteId = id;
  let list = type === 'purchaseTable' ? purchases : sales;
  let row = list.find(r => r.id === id);
  document.getElementById('deleteText').innerText = row ? row.item + ' • Qty ' + row.qty + ' • ₹' + row.total + '\nThis cannot be undone.' : 'This cannot be undone.';
  document.getElementById('deleteModal').style.display = 'flex';
}
function closeDeleteModal(){ document.getElementById('deleteModal').style.display = 'none'; deleteId = null; }
async function confirmDeleteRow(){
  if(deleteId === null) return;
  let endpoint = deleteType === 'purchaseTable' ? 'purchases' : 'sales';
  await fetch(API + '/' + endpoint + '/' + deleteId, { method: 'DELETE' });
  closeDeleteModal(); loadData(); showToast('🗑️ Deleted');
}

function render() {
  let fDate = document.getElementById('filterDate').value;
  let pList = purchases.filter(r => showAllData || !fDate || (r.date && r.date.slice(0,10) === fDate));
  let sList = sales.filter(r => showAllData || !fDate || (r.date && r.date.slice(0,10) === fDate));
  document.getElementById('purchaseTable').innerHTML = pList.map(r =>
    `<tr><td>${r.date ? r.date.slice(0,10) : ''}</td><td>${r.item}</td><td>${r.qty}</td><td>${r.rate}</td><td>${r.total}</td><td><button onclick="delRow('purchaseTable',${r.id})">🗑️</button></td></tr>`
  ).join('') || '<tr><td colspan="6">no purchases</td></tr>';
  document.getElementById('salesTable').innerHTML = sList.map(r =>
    `<tr><td>${r.date ? r.date.slice(0,10) : ''}</td><td>${r.item}</td><td>${r.qty}</td><td>${r.rate}</td><td>${r.total}</td><td><button onclick="delRow('salesTable',${r.id})">🗑️</button></td></tr>`
  ).join('') || '<tr><td colspan="6">no sales</td></tr>';
  let pTotal = pList.reduce((a,b)=>a+Number(b.total || 0),0);
  let sTotal = sList.reduce((a,b)=>a+Number(b.total || 0),0);
  document.getElementById('totalText').innerHTML = ` Purchase: <b>₹${pTotal}</b> | Sales: <b>₹${sTotal}</b> | Profit: <b>₹${sTotal-pTotal}</b>`;
}
function filterByDate(){ showAllData = false; render(); }
function showAll(){ showAllData = true; render(); }

// EXPORT - SAME AS YOURS - CSV
// EXPORT - XLSX ONLY - Same as Ambur - Opens in LibreOffice
function exportExcel() {
  let wb = XLSX.utils.book_new();

  // Purchase Sheet - with totals at bottom
  let pData = purchases.map(r => ({ Date: r.date ? r.date.slice(0,10) : '', Item: r.item, Qty: r.qty, Rate: r.rate, Total: r.total }));
  let pTotal = purchases.reduce((a,b)=>a+Number(b.total||0),0);
  pData.push({ Date:'', Item:'', Qty:'', Rate:'TOTAL', Total: pTotal });
  let pSheet = XLSX.utils.json_to_sheet(pData.length ? pData : [{Date:'',Item:'',Qty:'',Rate:'',Total:''}]);
  XLSX.utils.book_append_sheet(wb, pSheet, "Purchase");

  // Sales Sheet - with totals at bottom
  let sData = sales.map(r => ({ Date: r.date ? r.date.slice(0,10) : '', Item: r.item, Qty: r.qty, Rate: r.rate, Total: r.total }));
  let sTotal = sales.reduce((a,b)=>a+Number(b.total||0),0);
  sData.push({ Date:'', Item:'', Qty:'', Rate:'TOTAL', Total: sTotal });
  let sSheet = XLSX.utils.json_to_sheet(sData.length ? sData : [{Date:'',Item:'',Qty:'',Rate:'',Total:''}]);
  XLSX.utils.book_append_sheet(wb, sSheet, "Sales");

  // Summary Sheet
  let sumSheet = XLSX.utils.json_to_sheet([
    { Branch: 'UMARABAD - Rolls Rise', Date: new Date().toISOString().slice(0,10) },
    { Branch: 'Total Purchase', Date: pTotal },
    { Branch: 'Total Sales', Date: sTotal },
    { Branch: 'Profit', Date: sTotal - pTotal },
  ]);
  XLSX.utils.book_append_sheet(wb, sumSheet, "Summary");

  XLSX.writeFile(wb, `Umarabad_RollsRise_${new Date().toISOString().slice(0,10)}.xlsx`);
  showToast("📥 Excel downloaded");
}
// ============ SMART SCANNER - 1 CLICK, NO CHOICE ============
function openAiScan(target) {
  scanTarget = target || 'purchase';
  const btn = document.getElementById('confirmScanBtn');
  if (btn) btn.innerText = scanTarget === 'sale' ? '✅ Add All to Sales' : '✅ Add All to Purchase';
  document.getElementById('billImageInput').click();
}
function closeAiModal() {
  document.getElementById('aiModal').style.display = 'none';
  document.getElementById('billImageInput').value = '';
}
async function scanBill(input) {
  const file = input.files[0];
  if (!file) return;
  document.getElementById('aiModal').style.display = 'flex';
  const preview = document.getElementById('billPreview');
  preview.src = URL.createObjectURL(file);
  preview.style.display = 'block';
  const status = document.getElementById('scanStatus');
  const rawEl = document.getElementById('scanRawText');
  status.innerText = `🔍 Scanning bill... please wait...`;
  document.getElementById('scanResults').innerHTML = '';
  rawEl.innerText = '';
  try {
    const key = getGeminiKey();
    if (key) {
      try {
        scannedItems = await scanWithGemini(file);
        if (scannedItems.length) {
          status.innerText = `✅ Found ${scannedItems.length} item(s). Verify & Add.`;
          renderScanResults();
          return;
        }
      } catch(e){ console.log('Auto fallback', e); }
    }
    const result = await Tesseract.recognize(file, 'eng', { logger: m => { if (m.status === 'recognizing text') status.innerText = `🔍 Scanning... ${Math.round(m.progress * 100)}%`; } });
    const text = result.data.text || '';
    scannedItems = parseBillText(text);
    if (!scannedItems.length) { status.innerText = '⚠️ Could not read well. Try clearer photo.'; scannedItems = [{ item: '', qty: 1, rate: 0 }]; }
    else status.innerText = `✅ Found ${scannedItems.length} item(s). Verify & Add.`;
    renderScanResults();
  } catch (e) {
    status.innerText = '❌ Scan failed. Try again.';
    scannedItems = [{ item: '', qty: 1, rate: 0 }];
    renderScanResults();
  }
}
async function scanWithGemini(file) {
  const key = getGeminiKey();
  const base64 = await fileToBase64(file);
  const prompt = `You are a bill reader for a rice shop. Read this bill image (it may be handwritten). Extract purchase items.
  Return ONLY valid JSON array like: [{"item":"Chicken","qty":10,"rate":120},{"item":"Oil","qty":2,"rate":200}]
  Rules: item = short name, qty = number, rate = price per unit. If qty missing assume 1. If rate missing skip. No explanation, only JSON.`;
  const body = { contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/jpeg', data: base64.split(',')[1] } }] }] };
  const models = ['gemini-3.5-flash-lite', 'gemini-3.5-flash', 'gemini-3.5-flash'];
  let lastError = '';
  for (const model of models) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const data = await res.json();
      if (data.error) { lastError = data.error.message; continue; }
      let txt = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      txt = txt.replace(/```json|```/g, '').trim();
      const start = txt.indexOf('['); const end = txt.lastIndexOf(']') + 1;
      if (start === -1) { lastError = 'No JSON'; continue; }
      const parsed = JSON.parse(txt.slice(start, end));
      return parsed.map(p => ({ item: String(p.item || ''), qty: Number(p.qty) || 1, rate: Number(p.rate) || 0 })).filter(p => p.item && p.rate > 0);
    } catch (e) { lastError = e.message; }
  }
  throw new Error(lastError || 'No JSON');
}
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX = 1024;
      let w = img.width, h = img.height;
      if (w > MAX || h > MAX) { const scale = MAX / Math.max(w, h); w = Math.round(w * scale); h = Math.round(h * scale); }
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.8));
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(file);
  });
}
function parseBillText(text) {
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 2);
  const items = [];
  const skipWords = ['total', 'grand', 'subtotal', 'cash', 'change', 'balance', 'thank', 'bill', 'gst', 'cgst', 'sgst', 'date', 'invoice', 'receipt', 'shop', 'ambur', 'rolls', 'umarabad'];
  for (const line of lines) {
    const lower = line.toLowerCase();
    if (skipWords.some(w => lower.includes(w))) continue;
    const nums = line.match(/(\d+(?:\.\d+)?)/g);
    if (!nums) continue;
    let rate = parseFloat(nums[nums.length - 1]);
    let qty = 1;
    if (nums.length >= 2) { const q = parseFloat(nums[nums.length - 2]); if (q > 0 && q <= 100) qty = q; }
    let item = line.replace(/[\d\.\,xX\*\-]+$/g, '').replace(/[^A-Za-z ]/g, ' ').trim();
    if (item.length < 2) item = line;
    if (rate <= 0) continue;
    if (qty > 1 && rate > 0) rate = Math.round((rate / qty) * 100) / 100;
    items.push({ item: item.substring(0, 40), qty, rate });
  }
  if (!items.length && lines.length) {
    const allNums = text.match(/(\d+(?:\.\d{2})?)/g);
    if (allNums) items.push({ item: lines[0].substring(0, 40), qty: 1, rate: parseFloat(allNums[allNums.length - 1]) });
  }
  return items;
}
function renderScanResults() {
  document.getElementById('scanResults').innerHTML = `
    <div style="display:grid; grid-template-columns:1fr 60px 80px 28px; gap:6px; font-weight:800; font-size:12px; color:#666; padding:0 2px; margin-bottom:6px;"><span>Item</span><span>Qty</span><span>Rate ₹</span><span></span></div>
  ` + scannedItems.map((it, i) => `
    <div style="display:grid; grid-template-columns:1fr 60px 80px 28px; gap:6px; margin-bottom:8px;">
      <input value="${(it.item || '').replace(/"/g, '')}" placeholder="Item" onchange="scannedItems[${i}].item=this.value" style="padding:10px 8px; border:1.5px solid #ffcc80; border-radius:10px; font-size:14px; width:100%; box-sizing:border-box;">
      <input type="number" value="${it.qty}" placeholder="Qty" onchange="scannedItems[${i}].qty=Number(this.value)" style="padding:10px 6px; border:1.5px solid #ffcc80; border-radius:10px; font-size:14px; width:100%; box-sizing:border-box;">
      <input type="number" value="${it.rate}" placeholder="Rate ₹" onchange="scannedItems[${i}].rate=Number(this.value)" style="padding:10px 6px; border:1.5px solid #ffcc80; border-radius:10px; font-size:14px; width:100%; box-sizing:border-box;">
      <button onclick="scannedItems.splice(${i},1); renderScanResults()" style="border:none; background:#ffebee; color:#e53935; border-radius:10px; cursor:pointer;">✕</button>
    </div>`).join('') + `<button onclick="scannedItems.push({item:'',qty:1,rate:0}); renderScanResults()" style="width:100%; margin-top:4px; padding:10px; background:#fff; border:1.5px dashed #ffcc80; border-radius:12px; cursor:pointer;">+ Add another item</button>`;
}
async function confirmScannedItems() {
  let date = document.getElementById('filterDate').value || new Date().toISOString().slice(0, 10);
  const valid = scannedItems.filter(it => it.item && it.qty > 0 && it.rate > 0);
  if (!valid.length) { showToast('Please enter Item, Qty and Rate'); return; }
  document.getElementById('scanStatus').innerText = `Saving ${valid.length} item(s)...`;
  let endpoint = scanTarget === 'sale' ? '/sales' : '/purchases';
  for (const it of valid) { await fetch(API + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, item: it.item, qty: it.qty, rate: it.rate }) }); }
  try {
    const billImg = document.getElementById('billPreview') ? document.getElementById('billPreview').src : '';
    await fetch(API + '/scan-history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, bill_image: (billImg || '').substring(0, 500), detected_items: valid }) });
  } catch(e) {}
  closeAiModal(); loadData(); showToast(`✅ ${valid.length} ${scanTarget === 'sale' ? 'sale' : 'purchase'} item(s) added!`);
}