/* ══════════════════════════════════════════════════
   JAWHARA JEWELLERY — GATE MALL BRANCH
   Complete Application Logic
   v2 — Gold/Diamond Sales fields + corrected monthly report
   ══════════════════════════════════════════════════ */

'use strict';

/* ─────────────────────────────────────────────────
   CONSTANTS
───────────────────────────────────────────────── */
const TARGET = 418;   // KWD daily target (profit base)
const PAGE_SIZE = 10;
const API = {
  sales:  'tables/daily_sales',
  pieces: 'tables/sold_pieces'
};

/* ─────────────────────────────────────────────────
   STATE
───────────────────────────────────────────────── */
const state = {
  sales:  { all: [], filtered: [], page: 1 },
  pieces: { all: [], filtered: [], page: 1 },
  dash:   { all: [], filtered: [], piecesAll: [], page: 1 },
  deleteTarget: { table: null, id: null }
};

/* ─────────────────────────────────────────────────
   INIT
───────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setTodayDates();
  loadDashboard();
  loadSalesRecords();
  loadPiecesRecords();
  setDefaultReportMonth();
});

/* ─────────────────────────────────────────────────
   NAVIGATION
───────────────────────────────────────────────── */
function setupNavigation() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      switchSection(item.dataset.section);
      document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      closeSidebar();
    });
  });
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
    document.getElementById('overlay').classList.toggle('active');
  });
}

function switchSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  const t = document.getElementById(`section-${name}`);
  if (t) t.classList.add('active');
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('overlay').classList.remove('active');
}

/* ─────────────────────────────────────────────────
   UTILITIES — DATES
───────────────────────────────────────────────── */
function setTodayDates() {
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  $('salesDate').value   = today;
  $('piecesDate').value  = today;
  $('salesFilterMonth').value  = month;
  $('piecesFilterMonth').value = month;
  $('dashMonth').value         = month;
}

function setDefaultReportMonth() {
  $('reportMonth').value = new Date().toISOString().slice(0, 7);
}

/** Days in a given month string "YYYY-MM" */
function daysInMonth(monthStr) {
  const [y, m] = monthStr.split('-').map(Number);
  return new Date(y, m, 0).getDate(); // day 0 of next month = last day of this month
}

/* ─────────────────────────────────────────────────
   UTILITIES — CALCULATIONS
───────────────────────────────────────────────── */
/**
 * Compute all derived values for one daily entry.
 * Percentages are based on PROFIT / 418.
 */
function calcSales(goldSales, goldProfit, diamondSales, diamondProfit) {
  const gs = parseFloat(goldSales)    || 0;
  const gp = parseFloat(goldProfit)   || 0;
  const ds = parseFloat(diamondSales) || 0;
  const dp = parseFloat(diamondProfit)|| 0;
  const goldPct    = (gp / TARGET) * 100;
  const diamondPct = (dp / TARGET) * 100;
  const totalProfit = gp + dp;
  const totalPct    = goldPct + diamondPct;
  return { gs, gp, ds, dp, goldPct, diamondPct, totalProfit, totalPct };
}

/* ─────────────────────────────────────────────────
   UTILITIES — FORMATTING
───────────────────────────────────────────────── */
function $(id) { return document.getElementById(id); }

function fmt(num, dec = 3) {
  if (num === null || num === undefined || isNaN(num)) return '—';
  return Number(num).toLocaleString('en-KW', {
    minimumFractionDigits: dec,
    maximumFractionDigits: dec
  });
}

function fmtPct(num, dec = 3) {
  if (num === null || num === undefined || isNaN(num)) return '—';
  return Number(num).toFixed(dec) + '%';
}

function fmtDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function monthLabel(monthStr) {
  if (!monthStr) return '';
  const [y, m] = monthStr.split('-');
  return new Date(parseInt(y), parseInt(m) - 1, 1)
    .toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

function escHtml(str) {
  if (!str || str === '—') return str || '—';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function applyMonthAndSearch(records, month, search) {
  const q = (search || '').toLowerCase();
  return records.filter(r => {
    const inMonth  = !month  || (r.date && r.date.startsWith(month));
    const inSearch = !q || (r.notes && r.notes.toLowerCase().includes(q));
    return inMonth && inSearch;
  });
}

function sortByDateDesc(arr) {
  return [...arr].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
}

/* ─────────────────────────────────────────────────
   TOAST
───────────────────────────────────────────────── */
function showToast(message, type = 'info') {
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', info: 'fa-gem' };
  const container = $('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fas ${icons[type] || icons.info} toast-icon"></i>
    <span class="toast-msg">${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 400);
  }, 3500);
}

/* ─────────────────────────────────────────────────
   DELETE MODAL
───────────────────────────────────────────────── */
function openDeleteModal(table, id) {
  state.deleteTarget = { table, id };
  $('deleteModal').classList.add('open');
  $('confirmDeleteBtn').onclick = confirmDelete;
}
function closeDeleteModal() {
  $('deleteModal').classList.remove('open');
  state.deleteTarget = { table: null, id: null };
}
async function confirmDelete() {
  const { table, id } = state.deleteTarget;
  if (!table || !id) return;
  closeDeleteModal();
  try {
    const res = await fetch(`${API[table]}/${id}`, { method: 'DELETE' });
    if (res.status === 204 || res.ok) {
      showToast('Record deleted successfully', 'success');
      if (table === 'sales') { await loadSalesRecords(); await loadDashboard(); }
      else                   { await loadPiecesRecords(); await loadDashboard(); }
    } else throw new Error();
  } catch { showToast('Error deleting record', 'error'); }
}

/* ─────────────────────────────────────────────────
   API HELPERS
───────────────────────────────────────────────── */
async function apiGet(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`GET ${url} → ${res.status}`);
  return res.json();
}
async function apiPost(url, data) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`POST → ${res.status}`);
  return res.json();
}
async function apiPut(url, data) {
  const res = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`PUT → ${res.status}`);
  return res.json();
}
async function fetchAll(apiUrl) {
  let all = [], page = 1;
  while (true) {
    const data = await apiGet(`${apiUrl}?page=${page}&limit=100`);
    all = all.concat(data.data || []);
    if (all.length >= data.total || (data.data || []).length < 100) break;
    page++;
  }
  return all;
}

/* ═══════════════════════════════════════════════════
   DAILY SALES — FORM
═══════════════════════════════════════════════════ */
function liveCalc() {
  const gs = parseFloat($('salesGoldSales').value)    || 0;
  const gp = parseFloat($('salesGold').value)         || 0;
  const ds = parseFloat($('salesDiamondSales').value) || 0;
  const dp = parseFloat($('salesDiamond').value)      || 0;
  const c  = calcSales(gs, gp, ds, dp);

  $('previewGoldSales').textContent    = fmt(c.gs) + ' KWD';
  $('previewGoldPct').textContent      = fmtPct(c.goldPct);
  $('previewDiamondSales').textContent = fmt(c.ds) + ' KWD';
  $('previewDiamondPct').textContent   = fmtPct(c.diamondPct);
  $('previewTotalProfit').textContent  = fmt(c.totalProfit) + ' KWD';
  $('previewTotalPct').textContent     = fmtPct(c.totalPct);
}

function resetSalesForm() {
  $('salesForm').reset();
  $('salesEditId').value = '';
  $('salesFormTitle').innerHTML  = '<i class="fas fa-plus-circle"></i> New Entry';
  $('salesSubmitBtn').innerHTML  = '<i class="fas fa-save"></i> Save Entry';
  $('salesDate').value = new Date().toISOString().slice(0, 10);
  ['previewGoldSales','previewGoldPct','previewDiamondSales',
   'previewDiamondPct','previewTotalProfit','previewTotalPct']
    .forEach(id => { $(id).textContent = '—'; });
}

async function submitSalesForm(e) {
  e.preventDefault();
  const editId       = $('salesEditId').value;
  const date         = $('salesDate').value;
  const goldSales    = parseFloat($('salesGoldSales').value)    || 0;
  const goldProfit   = parseFloat($('salesGold').value)         || 0;
  const diamondSales = parseFloat($('salesDiamondSales').value) || 0;
  const diamondProfit= parseFloat($('salesDiamond').value)      || 0;
  const notes        = $('salesNotes').value.trim();

  const c = calcSales(goldSales, goldProfit, diamondSales, diamondProfit);
  const payload = {
    date,
    gold_sales:     parseFloat(c.gs.toFixed(6)),
    gold_profit:    parseFloat(c.gp.toFixed(6)),
    diamond_sales:  parseFloat(c.ds.toFixed(6)),
    diamond_profit: parseFloat(c.dp.toFixed(6)),
    notes,
    gold_pct:       parseFloat(c.goldPct.toFixed(6)),
    diamond_pct:    parseFloat(c.diamondPct.toFixed(6)),
    total_profit:   parseFloat(c.totalProfit.toFixed(6)),
    total_pct:      parseFloat(c.totalPct.toFixed(6))
  };

  try {
    if (editId) {
      await apiPut(`${API.sales}/${editId}`, payload);
      showToast('Entry updated successfully', 'success');
    } else {
      await apiPost(API.sales, payload);
      showToast('Entry saved successfully', 'success');
    }
    resetSalesForm();
    await loadSalesRecords();
    await loadDashboard();
  } catch (err) {
    showToast('Error saving entry. Please retry.', 'error');
    console.error(err);
  }
}

function editSales(record) {
  $('salesEditId').value         = record.id;
  $('salesDate').value           = record.date           || '';
  $('salesGoldSales').value      = record.gold_sales     || 0;
  $('salesGold').value           = record.gold_profit    || 0;
  $('salesDiamondSales').value   = record.diamond_sales  || 0;
  $('salesDiamond').value        = record.diamond_profit || 0;
  $('salesNotes').value          = record.notes          || '';
  liveCalc();
  $('salesFormTitle').innerHTML  = '<i class="fas fa-edit"></i> Edit Entry';
  $('salesSubmitBtn').innerHTML  = '<i class="fas fa-save"></i> Update Entry';
  document.querySelector('#section-daily-sales .form-card')
    .scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('Editing record — make changes and save', 'info');
}

/* ═══════════════════════════════════════════════════
   DAILY SALES — LIST
═══════════════════════════════════════════════════ */
async function loadSalesRecords() {
  try {
    state.sales.all  = sortByDateDesc(await fetchAll(API.sales));
    state.sales.page = 1;
    filterAndRenderSales();
  } catch (err) {
    console.error('Load sales error:', err);
    showToast('Could not load sales records', 'error');
  }
}

function filterAndRenderSales() {
  const month  = $('salesFilterMonth').value;
  const search = $('salesFilterSearch').value;
  state.sales.filtered = applyMonthAndSearch(state.sales.all, month, search);
  state.sales.page = 1;
  renderSalesTable();
  renderPagination('sales', 'salesPagination');
}

function renderSalesTable() {
  const tbody = $('salesTbody');
  const { filtered, page } = state.sales;
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!slice.length) {
    tbody.innerHTML = `<tr><td colspan="11" class="empty-cell"><i class="fas fa-gem"></i> No records found</td></tr>`;
    return;
  }

  tbody.innerHTML = slice.map(r => `
    <tr>
      <td>${fmtDate(r.date)}</td>
      <td class="num">${fmt(r.gold_sales)} KWD</td>
      <td class="num">${fmt(r.gold_profit)} KWD</td>
      <td class="num">${fmt(r.diamond_sales)} KWD</td>
      <td class="num">${fmt(r.diamond_profit)} KWD</td>
      <td class="num">${fmt(r.total_profit)} KWD</td>
      <td class="pct">${fmtPct(r.gold_pct)}</td>
      <td class="pct">${fmtPct(r.diamond_pct)}</td>
      <td class="pct">${fmtPct(r.total_pct)}</td>
      <td class="notes">${escHtml(r.notes || '—')}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon edit" title="Edit"
            onclick='editSales(${JSON.stringify(r).replace(/'/g,"&#39;")})'>
            <i class="fas fa-pen"></i>
          </button>
          <button class="btn-icon del" title="Delete"
            onclick="openDeleteModal('sales','${r.id}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>`).join('');
}

/* ═══════════════════════════════════════════════════
   SOLD PIECES — FORM
═══════════════════════════════════════════════════ */
function resetPiecesForm() {
  $('piecesForm').reset();
  $('piecesEditId').value = '';
  $('piecesFormTitle').innerHTML = '<i class="fas fa-plus-circle"></i> Add Piece';
  $('piecesSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Save Piece';
  $('piecesDate').value = new Date().toISOString().slice(0, 10);
}

async function submitPiecesForm(e) {
  e.preventDefault();
  const editId    = $('piecesEditId').value;
  const date      = $('piecesDate').value;
  const item_name = $('piecesItem').value.trim();
  const quantity  = parseInt($('piecesQty').value) || 1;
  const notes     = $('piecesNotes').value.trim();

  try {
    if (editId) {
      await apiPut(`${API.pieces}/${editId}`, { date, item_name, quantity, notes });
      showToast('Piece updated successfully', 'success');
    } else {
      await apiPost(API.pieces, { date, item_name, quantity, notes });
      showToast('Piece saved successfully', 'success');
    }
    resetPiecesForm();
    await loadPiecesRecords();
    await loadDashboard();
  } catch (err) {
    showToast('Error saving piece. Please retry.', 'error');
    console.error(err);
  }
}

function editPiece(record) {
  $('piecesEditId').value = record.id;
  $('piecesDate').value   = record.date      || '';
  $('piecesItem').value   = record.item_name || '';
  $('piecesQty').value    = record.quantity  || 1;
  $('piecesNotes').value  = record.notes     || '';
  $('piecesFormTitle').innerHTML = '<i class="fas fa-edit"></i> Edit Piece';
  $('piecesSubmitBtn').innerHTML = '<i class="fas fa-save"></i> Update Piece';
  document.querySelector('#section-sold-pieces .form-card')
    .scrollIntoView({ behavior: 'smooth', block: 'start' });
  showToast('Editing piece — make changes and save', 'info');
}

/* ═══════════════════════════════════════════════════
   SOLD PIECES — LIST
═══════════════════════════════════════════════════ */
async function loadPiecesRecords() {
  try {
    state.pieces.all  = sortByDateDesc(await fetchAll(API.pieces));
    state.pieces.page = 1;
    filterAndRenderPieces();
  } catch (err) {
    console.error('Load pieces error:', err);
    showToast('Could not load pieces records', 'error');
  }
}

function filterAndRenderPieces() {
  const month  = $('piecesFilterMonth').value;
  const search = ($('piecesFilterSearch').value || '').toLowerCase();
  state.pieces.filtered = state.pieces.all.filter(r => {
    const inMonth  = !month  || (r.date && r.date.startsWith(month));
    const inSearch = !search
      || (r.item_name && r.item_name.toLowerCase().includes(search))
      || (r.notes     && r.notes.toLowerCase().includes(search));
    return inMonth && inSearch;
  });
  state.pieces.page = 1;
  renderPiecesTable();
  renderPagination('pieces', 'piecesPagination');
}

function renderPiecesTable() {
  const tbody = $('piecesTbody');
  const { filtered, page } = state.pieces;
  const slice = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  if (!slice.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-cell"><i class="fas fa-ring"></i> No records found</td></tr>`;
    return;
  }
  tbody.innerHTML = slice.map(r => `
    <tr>
      <td>${fmtDate(r.date)}</td>
      <td>${escHtml(r.item_name || '—')}</td>
      <td class="num">${r.quantity || 1}</td>
      <td class="notes">${escHtml(r.notes || '—')}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon edit" title="Edit"
            onclick='editPiece(${JSON.stringify(r).replace(/'/g,"&#39;")})'>
            <i class="fas fa-pen"></i>
          </button>
          <button class="btn-icon del" title="Delete"
            onclick="openDeleteModal('pieces','${r.id}')">
            <i class="fas fa-trash"></i>
          </button>
        </div>
      </td>
    </tr>`).join('');
}

/* ═══════════════════════════════════════════════════
   PAGINATION
═══════════════════════════════════════════════════ */
function renderPagination(stateKey, containerId) {
  const container = $(containerId);
  if (!container) return;
  const { filtered, page } = state[stateKey];
  const totalPages = Math.ceil(filtered.length / PAGE_SIZE);

  if (totalPages <= 1) { container.innerHTML = ''; return; }

  const containerMap = { sales: 'salesPagination', pieces: 'piecesPagination', dash: 'dashPagination' };
  let html = `<button class="page-btn" onclick="changePage('${stateKey}',${page-1})" ${page===1?'disabled':''}>
    <i class="fas fa-chevron-left"></i></button>`;

  let pages = [], last = null;
  for (let i = 1; i <= totalPages; i++) {
    if (i===1 || i===totalPages || (i>=page-2 && i<=page+2)) pages.push(i);
  }
  pages.forEach(p => {
    if (last && p - last > 1) html += `<span class="page-btn" style="cursor:default;opacity:.4">\u2026</span>`;
    html += `<button class="page-btn ${p===page?'active':''}" onclick="changePage('${stateKey}',${p})">${p}</button>`;
    last = p;
  });

  html += `<button class="page-btn" onclick="changePage('${stateKey}',${page+1})" ${page===totalPages?'disabled':''}>
    <i class="fas fa-chevron-right"></i></button>`;
  container.innerHTML = html;
}

function changePage(stateKey, page) {
  const total = Math.ceil(state[stateKey].filtered.length / PAGE_SIZE);
  if (page < 1 || page > total) return;
  state[stateKey].page = page;
  if      (stateKey === 'sales')  renderSalesTable();
  else if (stateKey === 'pieces') renderPiecesTable();
  else if (stateKey === 'dash')   renderDashTable();
  const cmap = { sales:'salesPagination', pieces:'piecesPagination', dash:'dashPagination' };
  renderPagination(stateKey, cmap[stateKey]);
}

/* ═══════════════════════════════════════════════════
   DASHBOARD
═══════════════════════════════════════════════════ */
async function loadDashboard() {
  try {
    const [allSales, allPieces] = await Promise.all([
      fetchAll(API.sales), fetchAll(API.pieces)
    ]);
    state.dash.all       = sortByDateDesc(allSales);
    state.dash.piecesAll = allPieces;
    applyDashboardFilter();
  } catch (err) { console.error('Dashboard load error:', err); }
}

function applyDashboardFilter() {
  const month  = $('dashMonth').value;
  const search = $('dashSearch').value;
  state.dash.filtered = applyMonthAndSearch(state.dash.all, month, search);
  state.dash.page = 1;
  updateKPIs();
  renderDashTable();
  renderPagination('dash', 'dashPagination');
}

function clearDashboardFilter() {
  $('dashMonth').value  = '';
  $('dashSearch').value = '';
  applyDashboardFilter();
}

function updateKPIs() {
  const sales  = state.dash.filtered;
  const pieces = state.dash.piecesAll || [];
  const month  = $('dashMonth').value;

  const totalGold    = sales.reduce((s,r) => s + (parseFloat(r.gold_profit)    || 0), 0);
  const totalDiamond = sales.reduce((s,r) => s + (parseFloat(r.diamond_profit) || 0), 0);
  const totalProfit  = totalGold + totalDiamond;
  const avgPct = sales.length
    ? sales.reduce((s,r) => s + (parseFloat(r.total_pct) || 0), 0) / sales.length
    : 0;

  const fp = month ? pieces.filter(p => p.date && p.date.startsWith(month)) : pieces;
  const totalPieces = fp.reduce((s,p) => s + (parseInt(p.quantity) || 0), 0);

  $('kpiGold').textContent    = fmt(totalGold)    + ' KWD';
  $('kpiDiamond').textContent = fmt(totalDiamond) + ' KWD';
  $('kpiTotal').textContent   = fmt(totalProfit)  + ' KWD';
  $('kpiPct').textContent     = fmtPct(avgPct);
  $('kpiPieces').textContent  = totalPieces.toLocaleString();
  $('kpiDays').textContent    = sales.length.toLocaleString();
}

function renderDashTable() {
  const tbody = $('dashSalesTbody');
  const { filtered, page } = state.dash;
  const slice = filtered.slice((page-1)*PAGE_SIZE, page*PAGE_SIZE);

  if (!slice.length) {
    tbody.innerHTML = `<tr><td colspan="10" class="empty-cell"><i class="fas fa-gem"></i> No records found</td></tr>`;
    return;
  }
  tbody.innerHTML = slice.map(r => `
    <tr>
      <td>${fmtDate(r.date)}</td>
      <td class="num">${fmt(r.gold_sales)} KWD</td>
      <td class="num">${fmt(r.gold_profit)} KWD</td>
      <td class="num">${fmt(r.diamond_sales)} KWD</td>
      <td class="num">${fmt(r.diamond_profit)} KWD</td>
      <td class="num">${fmt(r.total_profit)} KWD</td>
      <td class="pct">${fmtPct(r.gold_pct)}</td>
      <td class="pct">${fmtPct(r.diamond_pct)}</td>
      <td class="pct">${fmtPct(r.total_pct)}</td>
      <td class="notes">${escHtml(r.notes || '—')}</td>
    </tr>`).join('');
}

/* ═══════════════════════════════════════════════════
   MONTHLY REPORT
═══════════════════════════════════════════════════ */

/**
 * Proportional adjustment algorithm
 * Given an array of raw values, returns adjusted array so sum = targetSum exactly.
 * The last element absorbs any floating-point residual.
 *
 * @param {number[]} values  - raw values array
 * @param {number}   total   - sum of all values (passed to avoid recomputing)
 * @param {number}   targetSum - desired sum (default 100)
 */
function proportionalAdjust(values, total, targetSum = 100) {
  if (!values.length) return [];
  if (total === 0) return values.map(() => 0);
  const adjusted = values.map(v => (v / total) * targetSum);
  // Fix last element for rounding residual
  const sumExcLast = adjusted.slice(0, -1).reduce((s, v) => s + v, 0);
  adjusted[adjusted.length - 1] = targetSum - sumExcLast;
  return adjusted;
}

async function generateReport() {
  const month = $('reportMonth').value;
  if (!month) { showToast('Please select a month first', 'info'); return; }

  showToast('Generating report…', 'info');

  try {
    const [allSales, allPieces] = await Promise.all([
      fetchAll(API.sales), fetchAll(API.pieces)
    ]);

    // Filter & sort chronologically (ASC) for the report
    const salesAsc = allSales
      .filter(r => r.date && r.date.startsWith(month))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    const pieces = allPieces
      .filter(r => r.date && r.date.startsWith(month))
      .sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    const output = $('reportOutput');
    output.classList.remove('hidden');

    if (!salesAsc.length) {
      output.innerHTML = `
        <div class="report-container">
          <div class="no-data-report">
            <i class="fas fa-gem" style="font-size:2rem;color:var(--gold);opacity:.4;margin-bottom:16px;display:block"></i>
            No sales records found for <strong>${monthLabel(month)}</strong>
          </div>
        </div>`;
      return;
    }

    const n = salesAsc.length;

    /* ── Monthly target based on calendar days ── */
    const calDays       = daysInMonth(month);           // e.g. 31, 30, 28, 29
    const monthlyTarget = TARGET * calDays;             // 418 × days

    /* ── Raw monthly totals ── */
    const totalGoldSales    = salesAsc.reduce((s,r) => s + (parseFloat(r.gold_sales)    || 0), 0);
    const totalGoldProfit   = salesAsc.reduce((s,r) => s + (parseFloat(r.gold_profit)   || 0), 0);
    const totalDiamondSales = salesAsc.reduce((s,r) => s + (parseFloat(r.diamond_sales) || 0), 0);
    const totalDiamondProfit= salesAsc.reduce((s,r) => s + (parseFloat(r.diamond_profit)|| 0), 0);
    const totalProfit       = totalGoldProfit + totalDiamondProfit;

    /*
     * ── Monthly % from MONTHLY totals (not sum of daily %) ──
     *
     *   Total Gold %    = (Sum of all Gold Profit)    / (418 × days) × 100
     *   Total Diamond % = (Sum of all Diamond Profit) / (418 × days) × 100
     *   Total %         = Total Gold % + Total Diamond %
     *
     * Average daily % (informational):
     *   Avg Gold %    = (sum of daily gold_pct) / days
     *   Avg Diamond % = (sum of daily diamond_pct) / days
     */
    const monthlyGoldPct    = (totalGoldProfit    / monthlyTarget) * 100;
    const monthlyDiamondPct = (totalDiamondProfit / monthlyTarget) * 100;
    const monthlyTotalPct   = monthlyGoldPct + monthlyDiamondPct;

    const avgDailyGoldPct    = salesAsc.reduce((s,r) => s + (parseFloat(r.gold_pct)   ||0), 0) / n;
    const avgDailyDiamondPct = salesAsc.reduce((s,r) => s + (parseFloat(r.diamond_pct)||0), 0) / n;
    const avgDailyTotalPct   = salesAsc.reduce((s,r) => s + (parseFloat(r.total_pct)  ||0), 0) / n;

    /*
     * ── Daily Contribution % Adjustment ──
     *
     * For each day we compute three contribution percentages
     * (Gold Contribution %, Diamond Contribution %, Total Contribution %)
     * such that:
     *
     *   sum(Gold Contribution %)    = 100%
     *   sum(Diamond Contribution %) = 100%
     *   sum(Total Contribution %)   = 100%
     *
     * Each day's raw weight = day_profit / sum_all_profits
     * Adjustment: proportional scaling, last day absorbs residual.
     *
     * For days where a category is zero, contribution is 0.
     */
    const rawGoldContribs    = salesAsc.map(r => parseFloat(r.gold_profit)    || 0);
    const rawDiamondContribs = salesAsc.map(r => parseFloat(r.diamond_profit) || 0);
    const rawTotalContribs   = salesAsc.map(r => parseFloat(r.total_profit)   || 0);

    const adjGold    = proportionalAdjust(rawGoldContribs,    totalGoldProfit,    100);
    const adjDiamond = proportionalAdjust(rawDiamondContribs, totalDiamondProfit, 100);
    const adjTotal   = proportionalAdjust(rawTotalContribs,   totalProfit,        100);

    /* ── Pieces ── */
    const totalPieces = pieces.reduce((s,p) => s + (parseInt(p.quantity)||0), 0);
    const todayStr    = new Date().toLocaleDateString('en-GB',
      { day: '2-digit', month: 'long', year: 'numeric' });

    /* ── Build report HTML ── */
    output.innerHTML = `
      <div class="report-container">

        <!-- HEADER -->
        <div class="report-header">
          <div class="report-brand-name">Jawhara Jewellery</div>
          <div class="report-branch">Gate Mall Branch</div>
          <div class="report-title">Monthly Profit Report</div>
          <div class="report-meta">
            Period: ${monthLabel(month)} &nbsp;|&nbsp;
            Calendar Days: ${calDays} &nbsp;|&nbsp;
            Monthly Target: ${fmt(monthlyTarget, 3)} KWD &nbsp;|&nbsp;
            Generated: ${todayStr}
          </div>
        </div>

        <!-- DAILY BREAKDOWN -->
        <div class="report-section">
          <div class="report-section-title">Daily Sales Breakdown</div>
          <table class="report-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Gold Sales (KWD)</th>
                <th>Gold Profit (KWD)</th>
                <th>Gold %</th>
                <th>Diamond Sales (KWD)</th>
                <th>Diamond Profit (KWD)</th>
                <th>Diamond %</th>
                <th>Total Profit (KWD)</th>
                <th>Daily Total %</th>
                <th>Gold Contrib %</th>
                <th>Diamond Contrib %</th>
                <th>Total Contrib %</th>
              </tr>
            </thead>
            <tbody>
              ${salesAsc.map((r, i) => {
                const isLast = i === n - 1;
                return `
                <tr${isLast ? ' class="report-last-row"' : ''}>
                  <td>${fmtDate(r.date)}</td>
                  <td>${fmt(r.gold_sales)}</td>
                  <td>${fmt(r.gold_profit)}</td>
                  <td>${fmtPct(r.gold_pct)}</td>
                  <td>${fmt(r.diamond_sales)}</td>
                  <td>${fmt(r.diamond_profit)}</td>
                  <td>${fmtPct(r.diamond_pct)}</td>
                  <td>${fmt(r.total_profit)}</td>
                  <td>${fmtPct(r.total_pct)}</td>
                  <td class="${isLast?'adjusted':''}">${fmtPct(adjGold[i])}</td>
                  <td class="${isLast?'adjusted':''}">${fmtPct(adjDiamond[i])}</td>
                  <td class="${isLast?'adjusted':''}">${fmtPct(adjTotal[i])}${isLast?' <span class="adj-star">★adj</span>':''}</td>
                </tr>`;
              }).join('')}
            </tbody>
            <tfoot>
              <tr class="report-totals-row">
                <td><strong>TOTALS</strong></td>
                <td><strong>${fmt(totalGoldSales)}</strong></td>
                <td><strong>${fmt(totalGoldProfit)}</strong></td>
                <td><strong>${fmtPct(monthlyGoldPct)}</strong></td>
                <td><strong>${fmt(totalDiamondSales)}</strong></td>
                <td><strong>${fmt(totalDiamondProfit)}</strong></td>
                <td><strong>${fmtPct(monthlyDiamondPct)}</strong></td>
                <td><strong>${fmt(totalProfit)}</strong></td>
                <td><strong>${fmtPct(monthlyTotalPct)}</strong></td>
                <td><strong>100.000%</strong></td>
                <td><strong>100.000%</strong></td>
                <td><strong>100.000%</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- MONTHLY SUMMARY -->
        <div class="report-section">
          <div class="report-section-title">Monthly Summary</div>
          <div class="report-summary">
            <div class="summary-grid">
              <div class="summary-item">
                <span class="summary-label">Total Gold Sales</span>
                <span class="summary-value">${fmt(totalGoldSales)} KWD</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Gold Profit</span>
                <span class="summary-value">${fmt(totalGoldProfit)} KWD</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Diamond Sales</span>
                <span class="summary-value">${fmt(totalDiamondSales)} KWD</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Diamond Profit</span>
                <span class="summary-value">${fmt(totalDiamondProfit)} KWD</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Profit</span>
                <span class="summary-value total">${fmt(totalProfit)} KWD</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Monthly Target (${calDays}d)</span>
                <span class="summary-value">${fmt(monthlyTarget, 3)} KWD</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Monthly Gold %</span>
                <span class="summary-value">${fmtPct(monthlyGoldPct)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Monthly Diamond %</span>
                <span class="summary-value">${fmtPct(monthlyDiamondPct)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Monthly Total %</span>
                <span class="summary-value">${fmtPct(monthlyTotalPct)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Avg Daily Gold %</span>
                <span class="summary-value">${fmtPct(avgDailyGoldPct)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Avg Daily Diamond %</span>
                <span class="summary-value">${fmtPct(avgDailyDiamondPct)}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Working Days</span>
                <span class="summary-value">${n} / ${calDays}</span>
              </div>
              <div class="summary-item">
                <span class="summary-label">Total Pieces Sold</span>
                <span class="summary-value">${totalPieces}</span>
              </div>
            </div>
          </div>
        </div>

        ${pieces.length > 0 ? `
        <!-- SOLD PIECES -->
        <div class="report-section">
          <div class="report-section-title">Sold Pieces — ${monthLabel(month)}</div>
          <table class="report-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Item Name</th>
                <th>Quantity</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              ${pieces.map(p => `
                <tr>
                  <td>${fmtDate(p.date)}</td>
                  <td>${escHtml(p.item_name || '—')}</td>
                  <td>${p.quantity || 1}</td>
                  <td>${escHtml(p.notes || '—')}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>` : ''}

        <!-- FOOTNOTE -->
        <div class="report-note">
          ★ <strong>Monthly % Formula:</strong>
          Gold % = (Total Gold Profit ÷ ${fmt(monthlyTarget,3)} KWD) × 100 &nbsp;|&nbsp;
          Diamond % = (Total Diamond Profit ÷ ${fmt(monthlyTarget,3)} KWD) × 100<br/>
          Monthly Target = 418 KWD × ${calDays} days = ${fmt(monthlyTarget,3)} KWD<br/>
          ★ <strong>Contribution %</strong> is proportionally adjusted so each column sums to exactly 100.000%.
          The last day's values absorb any floating-point residual.
        </div>

      </div>
    `;

    showToast('Report generated successfully', 'success');
    output.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (err) {
    showToast('Error generating report', 'error');
    console.error(err);
  }
}

function printReport() {
  if ($('reportOutput').classList.contains('hidden')) {
    showToast('Please generate a report first', 'info');
    return;
  }
  window.print();
}
