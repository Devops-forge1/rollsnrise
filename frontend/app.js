let currentBranch = 1;
let currentBranchName = 'Ambur - Rolls Rise';

function showPage(id) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById(id).classList.add('active');
}

function openBranch(id, name) {
  currentBranch = id;
  currentBranchName = name;
  document.getElementById('branchTitle').innerText = name;
  document.getElementById('filterDate').valueAsDate = new Date();
  showPage('branchPage');
}

function openAddEntry(id, name) {
  currentBranch = id;
  currentBranchName = name;
  document.getElementById('branchTitle').innerText = name + ' - Add Entry';
  document.getElementById('filterDate').valueAsDate = new Date();
  showPage('branchPage');
}

function filterByDate() {
  let date = document.getElementById('filterDate').value;
  alert(currentBranchName + ' - Data for: ' + date);
}

function exportToExcel() {
  alert(currentBranchName + ' - Excel Export - Backend se hoga');
}

function backupDB() {
  alert('DB Backup - pg_dump se hoga');
}

// Forms - 
document.getElementById('purchaseForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  let item = document.getElementById('purchaseItem').value;
  let qty = document.getElementById('purchaseQty').value;
  let rate = document.getElementById('purchaseRate').value;
  let li = document.createElement('li');
  li.innerText = `${item} - ${qty} x ₹${rate} = ₹${qty*rate}`;
  document.getElementById('purchaseList').appendChild(li);
  this.reset();
});

document.getElementById('salesForm')?.addEventListener('submit', function(e) {
  e.preventDefault();
  let item = document.getElementById('saleItem').value;
  let qty = document.getElementById('saleQty').value;
  let rate = document.getElementById('saleRate').value;
  let li = document.createElement('li');
  li.innerText = `${item} - ${qty} x ₹${rate} = ₹${qty*rate}`;
  document.getElementById('salesList').appendChild(li);
  this.reset();
});