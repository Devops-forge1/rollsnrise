// CONNECTED TO POSTGRES - NO LOCALSTORAGE FOR DATA (only Gemini Key is local)
const API = 'http://localhost:5000/api';

// FIXED: Read key fresh every time, not once at load
function getGeminiKey(){ return localStorage.getItem('GEMINI_KEY') || ''; }
function saveGeminiKey(){
  const el = document.getElementById('geminiKeyInput');
  const k = el ? el.value.trim() : '';
  if(!k){ alert('Paste your key first'); return; }
  localStorage.setItem('GEMINI_KEY', k);
  alert('✅ Gemini Key saved! Now AI Scan will use Gemini for handwritten bills.');
  if(el) el.value = '';
}

let purchases = [];
let sales = [];
let scannedItems = [];
let scanTarget = 'purchase'; // NEW: purchase or sale - decides where AI Scan saves
let showAllData = true; // NEW: Show ALL on load, don't filter by today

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
async function addRow(type) {
  let date = document.getElementById('filterDate').value || new Date().toISOString().slice(0,10);
  let item = prompt("Item name- Ex: Chicken");
  if(!item) return;
  let qty = Number(prompt("Qty?") || 0);
  let rate = Number(prompt("Rate ₹?") || 0);
  if(qty === 0 || rate === 0) { alert("Please enter Qty and Rate"); return; }
  let endpoint = type === 'purchaseTable' ? 'purchases' : 'sales';
  await fetch(API + '/' + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, item, qty, rate }) });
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
  // If showAllData = true, show everything. If false, filter by selected date.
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
  document.getElementById('totalText').innerHTML = ` &nbsp; Purchase: <b>₹${pTotal}</b> | Sales: <b>₹${sTotal}</b> | Profit: <b>₹${sTotal-pTotal}</b>`;
}
// FIXED: Filter only when user picks date, Show All keeps date as Today
function filterByDate(){ showAllData = false; render(); }
function showAll(){ showAllData = true; render(); }
function exportExcel() {
  let wb = XLSX.utils.book_new();
  let pSheet = XLSX.utils.json_to_sheet(purchases.length ? purchases : [{Date:'',Item:'',Qty:'',Rate:'',Total:''}]);
  let sSheet = XLSX.utils.json_to_sheet(sales.length ? sales : [{Date:'',Item:'',Qty:'',Rate:'',Total:''}]);
  XLSX.utils.book_append_sheet(wb, pSheet, "Purchase");
  XLSX.utils.book_append_sheet(wb, sSheet, "Sales");
  XLSX.writeFile(wb, `Ambur_RollsRise_${new Date().toISOString().slice(0,10)}.xlsx`);
  alert("Excel downloaded.");
}

// ============ HYBRID AI SCAN - BOTH WAYS + POSTGRES ============
let scanMode = localStorage.getItem('SCAN_MODE') || (getGeminiKey() ? 'gemini' : 'tesseract');

function openAiScan(target) {
  scanTarget = target || 'purchase';
  // Change modal button text based on where it will save
  const btn = document.getElementById('confirmScanBtn');
  if (btn) btn.innerText = scanTarget === 'sale' ? '✅ Add All to Sales' : '✅ Add All to Purchase';
  const useGemini = confirm('AI Scan - Choose Mode:\n\nOK = 🤖 Gemini AI (Best for Handwritten)\nCancel = 📄 Tesseract (Free, Best for Printed)\n\nCurrent: ' + scanMode.toUpperCase());
  scanMode = useGemini ? 'gemini' : 'tesseract';
  localStorage.setItem('SCAN_MODE', scanMode);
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
  status.innerText = `🔍 Scanning with ${scanMode.toUpperCase()}... please wait...`;
  document.getElementById('scanResults').innerHTML = '';
  rawEl.innerText = '';
  try {
    if (scanMode === 'gemini') {
      const key = getGeminiKey();
      if (!key) {
        alert('Gemini API Key not set! Using Tesseract (free) for now.\n\nPaste your key in the Gemini Key box on the page, or run in Console:\nlocalStorage.setItem("GEMINI_KEY","YOUR_KEY")');
        scanMode = 'tesseract';
      } else {
        scannedItems = await scanWithGemini(file);
        rawEl.innerText = 'Gemini AI used - handwritten optimized';
        status.innerText = scannedItems.length ? `✅ Gemini found ${scannedItems.length} item(s). Verify & Add.` : '⚠️ Gemini found nothing, try clearer photo.';
        if (!scannedItems.length) scannedItems = [{ item: '', qty: 1, rate: 0 }];
        renderScanResults();
        return;
      }
    }
    // TESSERACT - Way 1
    const result = await Tesseract.recognize(file, 'eng', { logger: m => { if (m.status === 'recognizing text') status.innerText = `🔍 Tesseract Scanning... ${Math.round(m.progress * 100)}%`; } });
    const text = result.data.text || '';
    rawEl.innerText = text;
    scannedItems = parseBillText(text);
    if (!scannedItems.length) { status.innerText = '⚠️ Tesseract could not read handwriting well. Try Gemini mode or clearer printed bill.'; scannedItems = [{ item: '', qty: 1, rate: 0 }]; }
    else status.innerText = `✅ Tesseract found ${scannedItems.length} item(s). Verify & Add.`;
    renderScanResults();
  } catch (e) {
    console.error(e);
    status.innerText = '❌ Scan failed: ' + e.message;
    scannedItems = [{ item: '', qty: 1, rate: 0 }];
    renderScanResults();
  }
}

// FIXED GEMINI - New models, better error handling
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
      console.log('Gemini [' + model + '] raw:', data);
      if (data.error) { lastError = data.error.message; console.log('Model', model, 'failed:', lastError); continue; }
      let txt = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
      document.getElementById('scanRawText').innerText = 'Raw Gemini: ' + txt;
      txt = txt.replace(/```json|```/g, '').trim();
      const start = txt.indexOf('['); const end = txt.lastIndexOf(']') + 1;
      if (start === -1) { lastError = 'No JSON in: ' + txt; continue; }
      const parsed = JSON.parse(txt.slice(start, end));
      return parsed.map(p => ({ item: String(p.item || ''), qty: Number(p.qty) || 1, rate: Number(p.rate) || 0 })).filter(p => p.item && p.rate > 0);
    } catch (e) { lastError = e.message; }
  }
  throw new Error(lastError || 'Gemini returned no JSON');
}

// COMPRESSED - Faster Gemini (shrinks photo to 1024px)
function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const MAX = 1024;
      let w = img.width, h = img.height;
      if (w > MAX || h > MAX) {
        const scale = MAX / Math.max(w, h);
        w = Math.round(w * scale); h = Math.round(h * scale);
      }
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
  const skipWords = ['total', 'grand', 'subtotal', 'cash', 'change', 'balance', 'thank', 'bill', 'gst', 'cgst', 'sgst', 'date', 'invoice', 'receipt', 'shop', 'ambur', 'rolls'];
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
    <div class="scan-row scan-head">
      <span>Item</span>
      <span>Qty</span>
      <span>Rate ₹</span>
      <span></span>
    </div>
  ` + scannedItems.map((it, i) => `
    <div class="scan-row">
      <input value="${(it.item || '').replace(/"/g, '')}" placeholder="Item" onchange="scannedItems[${i}].item=this.value">
      <input type="number" value="${it.qty}" placeholder="Qty" onchange="scannedItems[${i}].qty=Number(this.value)">
      <input type="number" value="${it.rate}" placeholder="Rate ₹" onchange="scannedItems[${i}].rate=Number(this.value)">
      <button onclick="scannedItems.splice(${i},1); renderScanResults()">✕</button>
    </div>`).join('') + `<button onclick="scannedItems.push({item:'',qty:1,rate:0}); renderScanResults()" class="btn-mini white" style="width:100%; margin-top:6px;">+ Add another item</button>`;
}
async function confirmScannedItems() {
  let date = document.getElementById('filterDate').value || new Date().toISOString().slice(0, 10);
  const valid = scannedItems.filter(it => it.item && it.qty > 0 && it.rate > 0);
  if (!valid.length) { alert('Please enter Item, Qty and Rate for at least 1 item'); return; }
  document.getElementById('scanStatus').innerText = `Saving ${valid.length} item(s) to Postgres...`;
  let endpoint = scanTarget === 'sale' ? '/sales' : '/purchases';
  for (const it of valid) { await fetch(API + endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, item: it.item, qty: it.qty, rate: it.rate }) }); }
  try {
    const billImg = document.getElementById('billPreview') ? document.getElementById('billPreview').src : '';
    await fetch(API + '/scan-history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date, bill_image: (billImg || '').substring(0, 500), detected_items: valid }) });
  } catch(e) { console.log('Scan history save skipped (no table yet)', e); }
  closeAiModal(); loadData(); alert(`✅ ${valid.length} ${scanTarget === 'sale' ? 'sale' : 'purchase'} item(s) added to Postgres from AI Scan!`);
}