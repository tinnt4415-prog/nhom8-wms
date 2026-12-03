{
/* ===== Nhóm 8 WMS — giao diện ===== */
const E = makeEngine();
const app = document.getElementById('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const N = x => (x == null || isNaN(x)) ? '—' : Number(x).toLocaleString('vi-VN');
const N1 = x => (x == null || isNaN(x)) ? '—' : Number(x).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
const N2 = x => (x == null || isNaN(x)) ? '—' : Number(x).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
const PCT = x => (x == null || isNaN(x)) ? '—' : (x * 100).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + '%';
const VND = x => Math.round(x || 0).toLocaleString('vi-VN') + ' ₫';
const fDT = new Intl.DateTimeFormat('vi-VN', { timeZone: E.TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
const fT = new Intl.DateTimeFormat('vi-VN', { timeZone: E.TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const fLong = new Intl.DateTimeFormat('vi-VN', { timeZone: E.TZ, weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dt = ts => ts ? fDT.format(new Date(ts)) : '—';
const tm = ts => ts ? fT.format(new Date(ts)) : '—';
const dk = k => k ? k.split('-').reverse().join('/') : '—';
const P = E.P, B = E.B, U = E.U;
const S = () => E.S;
const uname = id => id === 'system' ? 'Hệ thống' : (U(id) || { name: id || '—' }).name;
const pname = id => (P(id) || {}).name || id;
function qty(p, q, plain) {
  p = typeof p === 'string' ? P(p) : p; if (q == null) return '—';
  let s = N(q) + ' ' + p.unit;
  if (p.factor > 1 && Math.abs(q) >= p.factor) { const c = Math.trunc(q / p.factor), r = Math.abs(q - c * p.factor); s += plain ? ' (' : ' <span class="sub">('; s += N(c) + ' ' + p.pack + (r ? ' + ' + N(r) + ' ' + p.unit : '') + (plain ? ')' : ')</span>'); }
  return s;
}
const ICONS = {
  home: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', in: 'M12 3v12m0 0l-4-4m4 4l4-4M4 17v3h16v-3', out: 'M12 21V9m0 0l-4 4m4-4l4 4M4 7V4h16v3',
  task: 'M9 11l2 2 4-4M5 4h14v16H5z', count: 'M4 5h16M4 12h16M4 19h10M18 17l2 2 3-4', box: 'M3 7l9-4 9 4-9 4-9-4zm0 0v10l9 4 9-4V7', stock: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15M15 6v15', qr: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM18 18h3v3h-3z', bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  report: 'M5 3h10l4 4v14H5zM9 13h6M9 17h6M9 9h2', users: 'M16 19v-1a4 4 0 0 0-8 0v1M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 19v-1a3 3 0 0 0-2-2.8M4 19v-1a3 3 0 0 1 2-2.8',
  log: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', info: 'M12 8h.01M11 12h1v5h1M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', menu: 'M4 6h16M4 12h16M4 18h16', cam: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  print: 'M6 9V3h12v6M6 17H4v-6h16v6h-2M7 14h10v7H7z', dl: 'M12 4v11m0 0l-4-4m4 4l4-4M5 20h14', x: 'M6 6l12 12M18 6L6 18', sound: 'M4 10v4h4l5 4V6L8 10zM16 9a4 4 0 0 1 0 6', collapse: 'M15 6l-6 6 6 6'
};
const ic = (k, s) => '<svg viewBox="0 0 24 24" width="' + (s || 18) + '" height="' + (s || 18) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + ICONS[k] + '"/></svg>';
const TONE = {
  'Hoàn tất': 'ok', 'Đã duyệt': 'ok', 'Đã lấy': 'ok', 'Đã trả': 'ok', 'Khả dụng': 'ok', 'Đạt': 'ok', 'Hoạt động': 'ok',
  'Nháp': 'mute', 'Đã hủy': 'mute', 'Từ chối': 'red', 'Thiếu hàng': 'red', 'Báo thiếu': 'red', 'Lấy thiếu': 'amber', 'Hư hỏng': 'red', 'Cách ly': 'red', 'Đã khóa': 'red', 'Đang khóa': 'red', 'Trả NCC': 'red',
  'Giữ chỗ': 'info', 'Đã giữ chỗ': 'info', 'Đã phân bổ': 'info', 'Đang lấy hàng': 'info', 'Đang thực hiện': 'info', 'Đang kiểm hàng': 'info', 'Đang đếm': 'info', 'Chờ cất hàng': 'amber'
};
const GLYPH = { ok: '✓', amber: '◷', red: '!', info: '●', mute: '○' };
function bd(s, tone) { const t = tone || TONE[s] || (/^Chờ/.test(s) ? 'amber' : /^Đang/.test(s) ? 'info' : 'mute'); return '<span class="bd ' + t + '"><i>' + GLYPH[t] + '</i>' + esc(s) + '</span>'; }
const stBadge = st => bd(E.ST[st], { AVAIL: 'ok', RESERVED: 'info', ALLOCATED: 'info', DAMAGED: 'red', QUARANTINE: 'red', STAGED: 'amber' }[st]);
const TASKT = { PUTAWAY: 'Cất hàng', PICK: 'Lấy hàng', REPLEN: 'Bổ sung hàng', RETURN: 'Trả hàng về ô', RESLOT: 'Sắp xếp lại vị trí', COUNT: 'Kiểm kê' };
const docLink = d => {
  if (!d) return '—';
  const m = { PN: 'phieu-nhap', PX: 'phieu-xuat', DLH: 'nhiem-vu', NV: 'nhiem-vu', DC: 'kiem-ke', KK: 'kiem-ke', TDK: null };
  let target = m[d.t], id = d.id;
  if (d.t === 'DLH') { const w = S().waves.find(x => x.id === d.id); id = w ? w.task : d.id; }
  if (d.t === 'DC') { const a = S().adjs.find(x => x.id === d.id); if (a && a.count) id = a.count; else target = 'dieu-chinh'; }
  return target ? '<a href="#' + target + '--' + esc(id) + '" class="mono">' + esc(d.id) + '</a>' : '<span class="mono">' + esc(d.id) + '</span>';
};
const binLink = c => c ? (B(c) && !B(c).special ? '<a class="mono" href="#o-ke--' + esc(c) + '">' + esc(c) + '</a>' : '<span title="' + esc((B(c) || {}).name || '') + '">' + esc((B(c) || {}).name || c) + '</span>') : '—';
const lotLink = l => l && l !== '-' ? '<a class="mono" href="#lo-hang--' + esc(l) + '">' + esc(l) + '</a>' : '—';
const skuLink = p => '<a href="#ton-kho--' + esc(P(p).sku) + '">' + esc(P(p).name) + '</a><div class="sub mono">' + esc(P(p).sku) + '</div>';

/* ---------- trạng thái giao diện ---------- */
const ui = { filters: {}, pages: {}, scroll: {}, sound: true, modal: null, collapsed: false, open: false, sel: {}, sig: {}, focus: null, draft: {}, map: { level: 1, filter: 'all', q: '', bin: null, wave: '' }, nonce: {} };
try { const saved = JSON.parse(sessionStorage.getItem('mp-ui') || '{}'); Object.assign(ui.filters, saved.filters || {}); ui.sound = saved.sound !== false; ui.collapsed = !!saved.collapsed; } catch (e) { }
try { ui.draft = JSON.parse(localStorage.getItem('mp-drafts') || '{}'); } catch (e) { }
const saveUI = () => { try { sessionStorage.setItem('mp-ui', JSON.stringify({ filters: ui.filters, sound: ui.sound, collapsed: ui.collapsed })); } catch (e) { } };
const saveDrafts = () => { try { localStorage.setItem('mp-drafts', JSON.stringify(ui.draft)); } catch (e) { } };
try { const a = sessionStorage.getItem('mp-actor'); if (a && U(a) && !U(a).locked) E.setActor(a); } catch (e) { }
const F = (route, key, def) => { const f = ui.filters[route] || {}; return f[key] != null ? f[key] : def; };
const setF = (route, key, v) => { ui.filters[route] = ui.filters[route] || {}; ui.filters[route][key] = v; ui.pages[route] = 0; saveUI(); };

/* ---------- âm thanh, thông báo ---------- */
let actx = null;
function beep(ok) {
  if (!ui.sound) return;
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = ok ? 880 : 220; o.type = ok ? 'sine' : 'square'; g.gain.value = .08; o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + (ok ? .12 : .3)); } catch (e) { }
}
function toast(msg, kind) {
  let box = document.querySelector('.toasts'); if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); document.body.appendChild(box); }
  const t = document.createElement('div'); t.className = 'toast ' + (kind || ''); t.textContent = msg; box.appendChild(t);
  setTimeout(() => t.remove(), kind === 'bad' ? 7000 : 4000);
}
/** Kết quả giao dịch → thông báo; trả true nếu thành công. */
function done(res, okMsg, errEl) {
  if (res.ok) { if (res.warn) { toast(res.warn, 'warn'); } else if (okMsg) toast(typeof okMsg === 'function' ? okMsg(res) : okMsg); beep(!res.warn); render(); return true; }
  beep(false);
  if (errEl) { const el = typeof errEl === 'string' ? document.getElementById(errEl) : errEl; if (el) { el.innerHTML = '<div class="err" role="alert">' + esc(res.msg) + '</div>'; } }
  toast(res.msg, res.dup ? 'warn' : 'bad');
  if (res.dup) render();
  return false;
}
function modal(title, body, wide) { ui.modal = { title, body, wide }; paintModal(); }
function closeModal() { ui.modal = null; paintModal(); stopCamera(); }
function paintModal() {
  let ov = document.getElementById('ov');
  if (!ui.modal) { if (ov) ov.remove(); return; }
  if (!ov) { ov = document.createElement('div'); ov.id = 'ov'; ov.className = 'ov'; document.body.appendChild(ov); }
  ov.innerHTML = '<div class="modal ' + (ui.modal.wide ? 'wide' : '') + '" role="dialog" aria-modal="true" aria-label="' + esc(ui.modal.title) + '"><div class="mh"><h2>' + esc(ui.modal.title) + '</h2><button class="icon-btn" data-act="close-modal" aria-label="Đóng">' + ic('x') + '</button></div><div class="mb">' + ui.modal.body + '</div></div>';
  const f = ov.querySelector('[autofocus]'); if (f) f.focus();
}
function confirmBox(title, text, okLabel, fn, danger) {
  modal(title, '<p>' + text + '</p><div class="row end"><button class="btn" data-act="close-modal">Quay lại</button><button class="btn ' + (danger ? 'danger' : 'pri') + '" id="cf-ok">' + esc(okLabel) + '</button></div>');
  document.getElementById('cf-ok').onclick = () => { closeModal(); fn(); };
}

/* ---------- QR, in ấn, tải tệp ---------- */
function qrSvg(text) {
  try { if (window.qrcode) { const q = window.qrcode(0, 'M'); q.addData(String(text)); q.make(); return q.createSvgTag(4, 2); } } catch (e) { }
  return '<svg viewBox="0 0 100 100"><rect width="100" height="100" fill="#fff" stroke="#000"/><text x="50" y="54" font-size="10" text-anchor="middle">' + esc(text) + '</text></svg>';
}
let DL = null;
try { if (window.claude && window.claude.use) window.claude.use('downloads').then(d => { DL = d; }).catch(() => { }); } catch (e) { }
async function saveFile(name, data) {
  if (DL) {
    try { await DL.save({ filename: name, data }); toast('Đã gửi tệp ' + name + '.'); return; }
    catch (e) { if (e && e.code === 'declined') { toast('Bạn đã hủy tải tệp.', 'warn'); return; } }
  }
  modal('Sao chép nội dung ' + name, '<p class="sub">Khung xem hiện tại không cho tải tệp trực tiếp. Bấm “Sao chép”, rồi dán vào Excel/Notepad và lưu với tên <b>' + esc(name) + '</b>.</p><textarea id="cp-txt" style="height:260px" class="mono">' + esc(data) + '</textarea><div class="row end" style="margin-top:8px"><button class="btn pri" data-act="copy-txt">Sao chép</button></div>', true);
}
function csvOf(head, rows) {
  const q = v => { v = v == null ? '' : String(v); return /[",;\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '﻿' + [head].concat(rows).map(r => r.map(q).join(',')).join('\r\n');
}
function printDoc(title, html) {
  ui.printHtml = { title, html };
  modal('Bản in: ' + title, '<div class="row" style="margin-bottom:10px"><button class="btn pri" data-act="do-print">' + ic('print') + ' In</button><button class="btn" data-act="dl-print">' + ic('dl') + ' Tải bản in (.html)</button><span class="sub">Nếu hộp thoại in không mở trong khung xem, hãy tải bản in rồi mở bằng trình duyệt để in.</span></div><div id="print-root" class="paper">' + html + '</div>', true);
}
const paperHead = (title, code, extra) => '<div class="hd"><div><b>CÔNG TY PHÂN PHỐI HÀNG TIÊU DÙNG MINH PHÁT</b><div>Kho trung tâm · TP. Hồ Chí Minh</div></div><div style="text-align:right"><div class="mono"><b>' + esc(code || '') + '</b></div><div>In lúc ' + dt(E.now()) + '</div></div></div><h1>' + esc(title) + '</h1>' + (extra || '');
const signs = (a, b, c) => '<div class="signs"><div><b>' + a + '</b><div class="sub">(Ký, ghi rõ họ tên)</div></div><div><b>' + b + '</b><div class="sub">(Ký, ghi rõ họ tên)</div></div><div><b>' + c + '</b><div class="sub">(Ký, ghi rõ họ tên)</div></div></div>';

/* ---------- camera / quét mã ---------- */
let camStream = null, camTimer = null;
function stopCamera() { if (camTimer) clearInterval(camTimer); camTimer = null; if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; }
async function openCamera(targetId) {
  modal('Quét mã bằng camera', '<video id="cam-v" playsinline muted style="width:100%;border-radius:8px;background:#000;max-height:50vh"></video><div id="cam-msg" class="sub" style="margin-top:8px">Đang mở camera…</div><div class="row" style="margin-top:10px"><label class="btn">Chọn ảnh mã QR<input type="file" accept="image/*" id="cam-file" hidden></label><button class="btn" data-act="close-modal">Nhập mã thủ công</button></div>');
  const msg = document.getElementById('cam-msg');
  const deliver = code => { closeModal(); const el = document.getElementById(targetId); if (el) { el.value = code; el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); } };
  document.getElementById('cam-file').onchange = async ev => {
    const f = ev.target.files[0]; if (!f) return;
    if (!('BarcodeDetector' in window)) { msg.innerHTML = '<span class="err">Trình duyệt này chưa hỗ trợ đọc mã từ ảnh. Hãy dùng máy quét USB hoặc nhập mã thủ công.</span>'; return; }
    try { const bmp = await createImageBitmap(f); const r = await new window.BarcodeDetector().detect(bmp); if (r[0]) deliver(r[0].rawValue); else msg.textContent = 'Không tìm thấy mã trong ảnh. Chụp gần và rõ hơn.'; } catch (e) { msg.textContent = 'Không đọc được ảnh.'; }
  };
  if (!('BarcodeDetector' in window) || !navigator.mediaDevices) { msg.innerHTML = '<div class="note">Thiết bị/trình duyệt này không hỗ trợ quét bằng camera. Cách khắc phục: dùng máy quét USB (quét vào ô nhập rồi tự nhấn Enter) hoặc gõ mã in dưới nhãn.</div>'; return; }
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const v = document.getElementById('cam-v'); v.srcObject = camStream; await v.play(); msg.textContent = 'Đưa mã QR/mã vạch vào giữa khung hình.';
    const det = new window.BarcodeDetector();
    camTimer = setInterval(async () => { try { const r = await det.detect(v); if (r[0]) { beep(true); deliver(r[0].rawValue); } } catch (e) { } }, 350);
  } catch (e) {
    msg.innerHTML = '<div class="note">Không mở được camera (quyền bị từ chối hoặc khung xem chặn camera). Cách khắc phục: cấp quyền camera trong cài đặt trình duyệt rồi thử lại, hoặc dùng máy quét USB / nhập mã thủ công.</div>';
  }
}
/** Ô quét: Enter (máy quét USB) hoặc nút. */
const scanInput = (id, ph, act, val, extra) => '<div class="scanrow"><input id="' + id + '" data-scan="' + act + '" placeholder="' + esc(ph) + '" value="' + esc(val || '') + '" autocomplete="off" autocapitalize="characters" inputmode="text" ' + (extra || '') + '><button class="btn pri" data-act="scan-go" data-target="' + id + '">Xác nhận</button><button class="btn" data-act="cam" data-target="' + id + '" aria-label="Quét bằng camera" title="Quét bằng camera">' + ic('cam') + '</button></div>';

/* ---------- định tuyến ---------- */
const parseHash = () => { const h = decodeURIComponent(location.hash.slice(1)); const i = h.indexOf('--'); return i < 0 ? [h, ''] : [h.slice(0, i), h.slice(i + 2)]; };
const go = (name, param) => { location.hash = name + (param ? '--' + param : ''); };
const canAny = perm => perm.split('|').some(p => E.can(p));
const ROUTES = {};
const landing = () => { const u = E.me(); return { QTHT: 'nguoi-dung', QLK: 'tong-quan', NVTN: 'nhiem-vu', NVLH: 'nhiem-vu', KT: 'bao-cao' }[u.role] || 'tra-cuu'; };
const NAV = [
  { g: 'Tổng quan', items: [['tong-quan', 'Tổng quan', 'dashboard.view', 'home']] },
  { g: 'Vận hành', items: [['nhap-kho', 'Nhập kho', 'inbound.view', 'in'], ['xuat-kho', 'Xuất kho', 'outbound.view', 'out'], ['nhiem-vu', 'Nhiệm vụ kho', 'tasks.view|task.do', 'task'], ['kiem-ke', 'Kiểm kê', 'count.view|count.do', 'count']] },
  { g: 'Hàng hóa và vị trí', items: [['danh-muc', 'Danh mục hàng hóa', 'master.view', 'box'], ['ton-kho', 'Tồn kho', 'inventory.view', 'stock'], ['so-do-kho', 'Sơ đồ kho', 'map.view', 'map'], ['tra-cuu', 'Tra cứu QR', 'qr.view', 'qr']] },
  { g: 'Quản lý', items: [['canh-bao', 'Cảnh báo', 'alerts.view', 'bell'], ['bao-cao', 'Báo cáo', 'reports.view', 'report'], ['nguoi-dung', 'Người dùng và phân quyền', 'users.manage', 'users'], ['nhat-ky', 'Nhật ký hoạt động', 'audit.view', 'log']] }
];
const SECTION = { 'phieu-nhap': 'nhap-kho', 'tao-phieu-nhap': 'nhap-kho', 'phieu-xuat': 'xuat-kho', 'tao-phieu-xuat': 'xuat-kho', 'dot-lay-hang': 'xuat-kho', 'lo-hang': 'ton-kho', 'o-ke': 'so-do-kho', 'dieu-chinh': 'kiem-ke' };
function myTaskCount() {
  const me = E.actor(); let n = S().tasks.filter(t => t.assignee === me && t.status !== 'Hoàn tất' && t.status !== 'Đã hủy').length;
  n += S().counts.filter(c => c.assignee === me && c.status === 'Đang đếm').length;
  if (E.can('inbound.receive')) n += S().receipts.filter(r => r.receiver === me && ['Chờ tiếp nhận', 'Đang kiểm hàng'].includes(r.status)).length;
  if (E.can('pack.do')) n += S().orders.filter(o => ['Chờ đóng gói', 'Chờ bàn giao'].includes(o.status)).length;
  return n;
}
function shell(name, body) {
  const u = E.me(), cur = SECTION[name] || name;
  const alertsN = E.can('alerts.view') ? E.alerts().length : 0, tasksN = myTaskCount();
  const nav = NAV.map(g => { const items = g.items.filter(i => canAny(i[2])); if (!items.length) return ''; return '<div class="g">' + g.g + '</div>' + items.map(i => { const label = i[0] === 'nhiem-vu' && !E.can('tasks.view') ? 'Nhiệm vụ của tôi' : i[1]; const cnt = i[0] === 'canh-bao' ? alertsN : i[0] === 'nhiem-vu' ? tasksN : 0; return '<a href="#' + i[0] + '" class="' + (cur === i[0] ? 'on' : '') + '" title="' + esc(label) + '">' + ic(i[3]) + '<span>' + label + '</span>' + (cnt ? '<b class="cnt">' + cnt + '</b>' : '') + '</a>'; }).join(''); }).join('');
  const switcher = '<select aria-label="Đổi tài khoản demo" data-act-change="switch-user"><option value="">Đổi tài khoản demo…</option>' + S().users.filter(x => !x.locked).map(x => '<option value="' + x.id + '" ' + (x.id === u.id ? 'disabled' : '') + '>' + esc(x.name) + ' · ' + E.ROLES[x.role] + '</option>').join('') + '</select>';
  const worker = ['NVTN', 'NVLH'].includes(u.role);
  const bottom = '<nav class="bottombar" aria-label="Điều hướng nhanh">' + (worker ? [['nhiem-vu', 'Nhiệm vụ', 'task'], ['tra-cuu', 'Tra cứu QR', 'qr'], ['so-do-kho', 'Sơ đồ', 'map']] : [['tong-quan', 'Tổng quan', 'home'], ['xuat-kho', 'Xuất kho', 'out'], ['canh-bao', 'Cảnh báo', 'bell']]).filter(i => ROUTES[i[0]] && canAny(ROUTES[i[0]].perm)).map(i => '<a href="#' + i[0] + '" class="' + (cur === i[0] ? 'on' : '') + '">' + ic(i[2]) + i[1] + '</a>').join('') + '<a href="javascript:void 0" data-act="mnav">' + ic('menu') + 'Menu</a></nav>';
  return '<div class="app ' + (ui.collapsed ? 'collapsed ' : '') + (ui.open ? 'open' : '') + '"><aside class="side" aria-label="Điều hướng chính"><div class="brand"><span class="logo">N8</span><div><b>Nhóm 8 WMS</b><span>Kho trung tâm TP.HCM</span></div></div><nav class="nav">' + nav + '<div class="g">Bản demo</div><a href="#demo" class="' + (cur === 'demo' ? 'on' : '') + '">' + ic('info') + '<span>Thông tin bản demo</span></a></nav></aside>' +
    '<div class="main"><header class="top"><button class="icon-btn mnav" data-act="mnav" aria-label="Mở menu">' + ic('menu', 22) + '</button><button class="icon-btn desk" data-act="collapse" aria-label="Thu gọn thanh bên">' + ic('collapse') + '</button><span class="sub desk">' + esc(fLong.format(new Date(E.now()))) + '</span><span class="sp"></span>' + switcher +
    '<button class="icon-btn" data-act="sound" aria-label="Bật/tắt âm báo" title="' + (ui.sound ? 'Âm báo: bật' : 'Âm báo: tắt') + '" style="opacity:' + (ui.sound ? 1 : .4) + '">' + ic('sound') + '</button><div class="who"><b>' + esc(u.name) + '</b><span>' + E.ROLES[u.role] + '</span></div><button class="btn sm" data-act="logout">Đăng xuất</button></header><main class="content" id="main">' + body + '</main></div>' + bottom + '</div>';
}
function pageHead(title, sub, action, crumb) {
  return '<div class="ph"><div class="t">' + (crumb ? '<div class="crumb">' + crumb + '</div>' : '') + '<h1>' + title + '</h1>' + (sub ? '<p>' + sub + '</p>' : '') + '</div>' + (action ? '<div class="row">' + action + '</div>' : '') + '</div>';
}
const stepper = (steps, cur, bad) => '<div class="steps">' + steps.map((s, i) => { const ci = steps.indexOf(cur); return '<div class="' + (bad ? (i === 0 ? 'bad' : '') : i < ci ? 'done' : i === ci ? 'cur' : '') + '">' + (i < ci && !bad ? '✓ ' : (i + 1) + '. ') + s + '</div>'; }).join('') + (bad ? '<div class="bad">' + esc(bad) + '</div>' : '') + '</div>';
const nextBox = (who, what, block) => '<div class="next ' + (block ? 'block' : '') + '"><b>' + (block ? 'Đang chờ:' : 'Bước tiếp theo:') + '</b> ' + esc(what) + ' <span class="sub">— người thực hiện: ' + esc(who) + '</span></div>';
function pager(route, total, size) {
  size = size || 20; const pages = Math.max(1, Math.ceil(total / size)); let p = ui.pages[route] || 0; if (p >= pages) p = ui.pages[route] = pages - 1;
  return { start: p * size, end: p * size + size, html: '<div class="pager">' + N(total) + ' dòng · Trang ' + (p + 1) + '/' + pages + ' <button class="btn sm" data-act="page" data-r="' + route + '" data-d="-1" ' + (p ? '' : 'disabled') + '>‹ Trước</button><button class="btn sm" data-act="page" data-r="' + route + '" data-d="1" ' + (p < pages - 1 ? '' : 'disabled') + '>Sau ›</button></div>' };
}
const table = (head, rows, cls, empty) => '<div class="tw"><table class="' + (cls || '') + '"><thead><tr>' + head.map(h => { const [t, c] = Array.isArray(h) ? h : [h, '']; return '<th class="' + c + '">' + t + '</th>'; }).join('') + '</tr></thead><tbody>' + (rows.length ? rows.join('') : '<tr><td colspan="' + head.length + '" class="sub" style="text-align:center;padding:18px">' + (empty || 'Không có dữ liệu phù hợp bộ lọc.') + '</td></tr>') + '</tbody></table></div>';
const tr = (cells, attrs, head) => '<tr ' + (attrs || '') + '>' + cells.map((c, i) => { const [v, cl] = Array.isArray(c) ? c : [c, '']; const l = head && head[i] ? (Array.isArray(head[i]) ? head[i][0] : head[i]) : ''; return '<td class="' + cl + '" data-l="' + esc(String(l).replace(/<[^>]+>/g, '')) + '">' + (v == null ? '—' : v) + '</td>'; }).join('') + '</tr>';
const sel = (name, opts, val, attrs) => '<select name="' + name + '" ' + (attrs || '') + '>' + opts.map(o => { const [v, t] = Array.isArray(o) ? o : [o, o]; return '<option value="' + esc(v) + '" ' + (String(v) === String(val) ? 'selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>';
const fld = (label, inner, req) => '<label class="f"><span>' + label + (req ? ' <b>*</b>' : '') + '</span>' + inner + '</label>';
const filterSel = (route, key, label, opts, def) => fld(label, sel('f_' + key, opts, F(route, key, def), 'data-filter="' + route + '|' + key + '"'));
const filterInput = (route, key, label, ph, type) => '<label class="f ' + (type ? '' : 'grow') + '"><span>' + label + '</span><input id="fi-' + route + '-' + key + '" type="' + (type || 'search') + '" value="' + esc(F(route, key, '')) + '" placeholder="' + esc(ph || '') + '" data-filter="' + route + '|' + key + '"></label>';
const dateIn = (ts, from, to) => { const k = E.dayKey(ts); return (!from || k >= from) && (!to || k <= to); };
const prodOptions = () => S().products.map(p => '<option value="' + esc(p.sku + ' — ' + p.name) + '">').join('');
const skuFrom = v => { const s = String(v || '').split(' — ')[0].trim().toUpperCase(); const p = E.pBySku(s) || S().products.find(x => x.name.toLowerCase() === String(v || '').trim().toLowerCase()); return p ? p.id : null; };

/* ---------- đăng nhập ---------- */
function renderLogin(err) {
  const acc = S().users.map(u => '<button type="button" data-act="quick-login" data-u="' + u.username + '" ' + (u.locked ? 'disabled title="Tài khoản đang khóa"' : '') + '><span><b>' + esc(u.name) + '</b><br><span class="sub">' + E.ROLES[u.role] + ' · <span class="mono">' + u.username + '</span></span></span>' + (u.locked ? bd('Đã khóa') : '<span class="tag">DEMO</span>') + '</button>').join('');
  app.innerHTML = '<div class="login"><section class="hero"><div class="brand" style="border:0;padding:0"><span class="logo">N8</span><div><b>Nhóm 8 WMS</b><span>Hệ thống quản lý kho</span></div></div><div><h1>Kho trung tâm, từ cửa nhập đến cửa xuất.</h1><p style="max-width:440px;opacity:.85">Tiếp nhận hàng, cất lên kệ, lấy hàng theo đợt, kiểm kê và giải thích mọi biến động tồn kho trên một màn hình.</p></div>' + mapThumb() + '</section>' +
    '<section class="formside"><form data-f="login" autocomplete="off"><h2 style="font-size:22px">Đăng nhập</h2><p class="sub">Mật khẩu mọi tài khoản demo: <b class="mono">minhphat</b></p>' + (err ? '<div class="err" role="alert">' + esc(err) + '</div>' : '') +
    '<div class="stack">' + fld('Tên đăng nhập', '<input name="u" required autocomplete="username" id="lg-u">') + fld('Mật khẩu', '<input name="p" type="password" required autocomplete="current-password">') + '<button class="btn pri lg">Đăng nhập</button></div><h3 style="margin-top:20px">Tài khoản demo theo vai trò <span class="tag">DEMO</span></h3><div class="demoacc">' + acc + '</div></form></section></div>';
}
function mapThumb() {
  let s = '<svg viewBox="0 0 220 110" role="img" aria-label="Sơ đồ kho thu nhỏ" style="width:100%;max-width:460px">';
  s += '<rect x="1" y="1" width="218" height="108" rx="6" fill="none" stroke="#7FC79A" stroke-width="1.2"/>';
  ['A', 'B', 'C', 'D'].forEach((a, i) => { for (let r = 0; r < 10; r++) { const u = E.binUse(a + '-' + String(r + 1).padStart(2, '0') + '-01-01').pct; s += '<rect x="' + (22 + i * 48) + '" y="' + (26 + r * 7.6) + '" width="20" height="6" rx="1" fill="' + (u > .9 ? '#F59E0B' : u > 0 ? '#4ADE80' : '#1F6B3E') + '"/>'; } });
  s += '<rect x="8" y="4" width="34" height="10" rx="2" fill="#ECFDF3"/><text x="25" y="11.5" font-size="6" text-anchor="middle" fill="#14532D">Cửa xuất</text><rect x="176" y="4" width="34" height="10" rx="2" fill="#ECFDF3"/><text x="193" y="11.5" font-size="6" text-anchor="middle" fill="#14532D">Cửa nhập</text></svg>';
  return s;
}

/* ---------- tổng quan ---------- */
ROUTES['tong-quan'] = { title: 'Tổng quan', perm: 'dashboard.view', view() {
  const s = S(), td = E.today();
  const inDue = s.receipts.filter(r => ['Chờ tiếp nhận', 'Đang kiểm hàng', 'Chờ cất hàng'].includes(r.status) && r.eta <= td);
  const outWait = s.orders.filter(o => ['Chờ đóng gói', 'Chờ bàn giao'].includes(o.status));
  const picks = s.tasks.filter(t => t.type === 'PICK' && t.status !== 'Hoàn tất');
  const adjP = s.adjs.filter(a => a.status === 'Chờ duyệt'), decP = s.receipts.filter(r => r.needDecision && r.needDecision.length), escP = s.orders.filter(o => o.escalated && !o.shortApproved && !['Đã hủy', 'Hoàn tất'].includes(o.status));
  const reslot = E.reslotProposals();
  const pend = adjP.length + decP.length + escP.length + reslot.length;
  const al = E.alerts();
  const kpi = (v, l, act, tone, sub) => '<button class="kpi ' + (tone || '') + '" data-act="kpi" data-k="' + act + '"><div class="l">' + l + '</div><div class="v">' + N(v) + '</div><div class="sub">' + (sub || 'Bấm để xem danh sách') + '</div></button>';
  const toDo = [];
  adjP.forEach(a => toDo.push(tr([bd('Chờ duyệt'), 'Điều chỉnh tồn <a class="mono" href="#kiem-ke' + (a.count ? '--' + a.count : '') + '">' + a.id + '</a>: ' + esc(pname(a.p)) + ' tại ' + binLink(a.bin), ['<b>' + (a.delta > 0 ? '+' : '') + N(a.delta) + '</b>', 'num'], esc(a.reason), E.can('adjust.approve') ? '<div class="row"><button class="btn sm pri" data-act="adj-ok" data-id="' + a.id + '">Duyệt</button><button class="btn sm" data-act="adj-no" data-id="' + a.id + '">Đếm lại</button></div>' : ''])));
  decP.forEach(r => toDo.push(tr([bd('Chờ quyết định', 'amber'), 'Chênh lệch nhập ở phiếu <a class="mono" href="#phieu-nhap--' + r.id + '">' + r.id + '</a>', '', r.needDecision.length + ' dòng cần quyết định', '<a class="btn sm" href="#phieu-nhap--' + r.id + '">Mở phiếu</a>'])));
  escP.forEach(o => toDo.push(tr([bd('Thiếu hàng'), 'Thiếu khi lấy hàng: <a class="mono" href="#phieu-xuat--' + o.id + '">' + o.id + '</a>', ['−' + N(o.escalated.miss), 'num'], esc(pname(o.escalated.p)), '<a class="btn sm" href="#phieu-xuat--' + o.id + '">Xử lý</a>'])));
  reslot.forEach(r => toDo.push(tr([bd('Đề xuất', 'info'), 'Sắp xếp lại ' + esc(pname(r.p)) + ': ' + binLink(r.from) + ' → ' + binLink(r.to), '', esc(r.reason), E.can('reslot.approve') ? '<button class="btn sm" data-act="reslot" data-k="' + r.key + '">Duyệt</button>' : ''])));
  const p1 = s.receipts.find(r => r.lines.some(l => l.p === 'p1') && r.status !== 'Hoàn tất') || s.receipts.find(r => r.lines.some(l => l.p === 'p1'));
  const wave2 = s.orders.filter(o => o.status === 'Đã giữ chỗ');
  const demoLinks = [
    ['Phiếu nhập đang chờ', p1 ? '<a class="mono" href="#phieu-nhap--' + p1.id + '">' + p1.id + '</a> · Nước suối 500 ml' : '—'],
    ['Hai phiếu cho đợt lấy hàng', wave2.length ? wave2.map(o => '<a class="mono" href="#phieu-xuat--' + o.id + '">' + o.id + '</a>').join(', ') + ' · <a href="#dot-lay-hang">Tạo đợt</a>' : 'Đã đưa vào đợt'],
    ['Lô cận hạn', '<a class="mono" href="#lo-hang--SCU-2610">SCU-2610</a> · Sữa chua uống'],
    ['Ô lấy hàng tồn thấp', '<a class="mono" href="#o-ke--A-01-02-01">A-01-02-01</a> · Trà chanh'],
    ['Hàng hư hỏng', '<a href="#ton-kho--MP-NM500">Nước mắm 500 ml</a> · Khu cách ly'],
    ['Sai lệch kiểm kê chờ duyệt', '<a class="mono" href="#kiem-ke--KK-0001">KK-0001</a> · Bánh quy bơ']
  ];
  const fill = E.reportFill();
  return pageHead('Việc gì cần xử lý hôm nay?', esc(fLong.format(new Date(E.now()))) + ' · Mọi số liệu tính từ dữ liệu đang có trong hệ thống.', E.can('inbound.create') ? '<a class="btn" href="#tao-phieu-nhap">Tạo phiếu nhập</a><a class="btn pri" href="#tao-phieu-xuat">Tạo phiếu xuất</a>' : '') +
    '<div class="grid g5 kpis">' + kpi(inDue.length, 'Phiếu nhập đến hạn', 'in-due', inDue.length ? 'warn' : '') + kpi(outWait.length, 'Phiếu xuất chờ đóng gói/bàn giao', 'out-wait') + kpi(picks.length, 'Nhiệm vụ lấy hàng đang mở', 'picks') + kpi(pend, 'Quyết định đang chờ', 'pend', pend ? 'warn' : '', 'Xem bên dưới') + kpi(al.length, 'Cảnh báo cần xử lý', 'alerts', al.some(a => a.sev === 'red') ? 'bad' : al.length ? 'warn' : '') + '</div>' +
    '<div class="split" style="margin-top:14px"><div class="stack"><div class="card" id="pending"><h2>Quyết định đang chờ</h2>' + table(['Loại', 'Nội dung', ['Số lượng', 'num'], 'Ghi chú', ''], toDo, 'stack-sm', 'Không có quyết định nào đang chờ.') + '</div>' +
    '<div class="card"><div class="row"><h2 style="flex:1;margin:0">Nhập – xuất 14 ngày gần nhất</h2><span class="legend"><span><i style="background:#15803D"></i>Nhập (đơn vị cơ sở)</span><span><i style="background:#D97706"></i>Xuất</span></span></div><div class="fig" id="trend" style="height:230px;position:relative;margin-top:8px"><svg id="trend-svg" style="position:absolute;inset:0;width:100%;height:100%"></svg></div></div></div>' +
    '<div class="stack"><div class="card"><div class="row"><h2 style="flex:1;margin:0">Tỷ lệ lấp đầy</h2><b style="font-size:22px">' + PCT(fill.rate) + '</b></div><p class="sub" style="margin:4px 0 10px">' + N1(fill.used) + ' / ' + N(fill.cap) + ' L trong ' + fill.bins + ' ô hợp lệ, không tính ' + fill.locked + ' ô đang khóa.</p>' + occGrid() + '<a href="#so-do-kho" class="btn sm" style="margin-top:10px">Mở sơ đồ kho</a></div>' +
    '<div class="card"><h2>Hồ sơ demo dễ tìm</h2><dl class="kv">' + demoLinks.map(([a, b]) => '<dt>' + a + '</dt><dd>' + b + '</dd>').join('') + '</dl></div>' +
    '<div class="card"><h2>Cảnh báo mới nhất</h2>' + (al.slice(0, 5).map(a => '<div style="padding:6px 0;border-bottom:1px solid var(--line)">' + bd(a.type, a.sev) + '<div>' + esc(a.obj) + ' — <b>' + esc(a.value) + '</b></div></div>').join('') || '<p class="sub">Không có cảnh báo.</p>') + '<a href="#canh-bao" class="btn sm" style="margin-top:8px">Xem tất cả cảnh báo</a></div></div></div>';
}, after() { drawTrend(); } };
function occGrid() {
  let h = '<div style="display:grid;grid-template-columns:24px repeat(10,minmax(0,1fr));gap:3px;font-size:11px;align-items:center">';
  h += '<span></span>' + Array.from({ length: 10 }, (_, i) => '<span class="sub" style="text-align:center">' + String(i + 1).padStart(2, '0') + '</span>').join('');
  E.AISLES.forEach(a => {
    h += '<b>' + a + '</b>';
    for (let r = 1; r <= 10; r++) {
      const codes = [1, 2, 3].map(l => a + '-' + String(r).padStart(2, '0') + '-0' + l + '-01');
      const pct = codes.reduce((s, c) => s + E.binUse(c).pct, 0) / 3, locked = codes.some(c => B(c).locked);
      h += '<a href="#o-ke--' + codes[0] + '" title="Dãy ' + a + ' kệ ' + r + ': ' + Math.round(pct * 100) + '%' + (locked ? ' · có ô khóa' : '') + '" style="height:22px;border-radius:3px;background:' + occColor(pct, locked) + ';border:1px solid rgba(0,0,0,.06)"></a>';
    }
  });
  return h + '</div><div class="legend" style="margin-top:8px"><span><i style="background:#F3F4F6"></i>Trống</span><span><i style="background:#A7E3BC"></i>&lt;50%</span><span><i style="background:#22A055"></i>50–90%</span><span><i style="background:#F59E0B"></i>&gt;90%</span><span><i style="background:repeating-linear-gradient(45deg,#FCA5A5 0 3px,#fff 3px 6px)"></i>Có ô khóa</span></div>';
}
const occColor = (pct, locked) => locked ? 'repeating-linear-gradient(45deg,#FCA5A5 0 3px,#fff 3px 6px)' : pct <= 0 ? '#F3F4F6' : pct < .5 ? '#A7E3BC' : pct <= .9 ? '#22A055' : '#F59E0B';
let trendRO = null;
function drawTrend() {
  const svg = document.getElementById('trend-svg'); if (!svg) return;
  const data = E.trend(14);
  const draw = () => {
    const W = svg.clientWidth, H = svg.clientHeight; if (!W) return;
    const pad = { l: 44, r: 8, t: 10, b: 26 }, max = Math.max(1, ...data.map(d => Math.max(d.in, d.out)));
    const nice = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / nice) * nice;
    const bw = (W - pad.l - pad.r) / data.length, y = v => pad.t + (H - pad.t - pad.b) * (1 - v / top);
    let s = '';
    [0, .5, 1].forEach(f => { const v = top * f; s += '<line x1="' + pad.l + '" x2="' + (W - pad.r) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#E3E8E5"/><text x="' + (pad.l - 6) + '" y="' + (y(v) + 4) + '" font-size="11" text-anchor="end" fill="#52606D">' + N(v) + '</text>'; });
    data.forEach((d, i) => {
      const x = pad.l + i * bw, w = Math.max(2, bw / 2 - 3);
      s += '<rect x="' + (x + 2) + '" y="' + y(d.in) + '" width="' + w + '" height="' + (y(0) - y(d.in)) + '" fill="#15803D" rx="1"><title>' + dk(d.day) + ' · Nhập ' + N(d.in) + '</title></rect>';
      s += '<rect x="' + (x + 2 + w + 1) + '" y="' + y(d.out) + '" width="' + w + '" height="' + (y(0) - y(d.out)) + '" fill="#D97706" rx="1"><title>' + dk(d.day) + ' · Xuất ' + N(d.out) + '</title></rect>';
      if (W > 520 || i % 2 === 0) s += '<text x="' + (x + bw / 2) + '" y="' + (H - 8) + '" font-size="10.5" text-anchor="middle" fill="#52606D">' + d.day.slice(8) + '/' + d.day.slice(5, 7) + '</text>';
    });
    svg.innerHTML = s;
  };
  draw(); if (trendRO) trendRO.disconnect(); trendRO = new ResizeObserver(draw); trendRO.observe(svg);
}
