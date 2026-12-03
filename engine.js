/* ===== Nhóm 8 WMS — lõi nghiệp vụ (không phụ thuộc DOM) ===== */
function makeEngine(opt) {
  opt = opt || {};
  const KEY = 'nhom8-wms-v2';
  const persist = opt.persist !== false;
  const TZ = 'Asia/Ho_Chi_Minh';
  const DAY = 864e5;
  let S = null, storageOk = true, clockOverride = null, actor = null;
  const now = () => (clockOverride != null ? clockOverride : Date.now());

  class WErr extends Error { constructor(m, extra) { super(m); Object.assign(this, extra || {}); } }
  const fail = (m, x) => { throw new WErr(m, x); };

  /* ---------- hằng số ---------- */
  const ST = { AVAIL: 'Khả dụng', RESERVED: 'Giữ chỗ', ALLOCATED: 'Đã phân bổ', DAMAGED: 'Hư hỏng', QUARANTINE: 'Cách ly', STAGED: 'Chờ cất hàng' };
  const MV = { MO_DAU: 'Tồn đầu kỳ', NHAP: 'Nhập kho', XUAT: 'Xuất kho', DIEU_CHINH: 'Điều chỉnh', CAT_HANG: 'Cất hàng', LAY_HANG: 'Lấy hàng', GIU_CHO: 'Giữ chỗ', PHAN_BO: 'Phân bổ', GIAI_PHONG: 'Giải phóng giữ chỗ', TRA_KE: 'Trả về ô kệ', CHUYEN: 'Chuyển ô', BO_SUNG: 'Bổ sung hàng', CHUYEN_TT: 'Đổi trạng thái' };
  const ROLES = { QTHT: 'Quản trị hệ thống', QLK: 'Quản lý kho', NVTN: 'Nhân viên tiếp nhận', NVLH: 'Nhân viên lấy hàng và đóng gói', KT: 'Kế toán kho' };
  const PERMS = {
    'dashboard.view': 'Xem tổng quan', 'inbound.view': 'Xem phiếu nhập', 'inbound.create': 'Tạo phiếu nhập', 'inbound.receive': 'Tiếp nhận, kiểm hàng', 'inbound.decide': 'Quyết định chênh lệch nhập',
    'putaway.do': 'Cất hàng', 'label.print': 'In nhãn', 'outbound.view': 'Xem phiếu xuất', 'outbound.create': 'Tạo phiếu xuất', 'outbound.reserve': 'Giữ chỗ hàng', 'order.cancel': 'Hủy phiếu xuất',
    'wave.manage': 'Tạo đợt lấy hàng', 'pick.do': 'Lấy hàng', 'pack.do': 'Đóng gói', 'handover.do': 'Bàn giao vận chuyển', 'tasks.view': 'Xem mọi nhiệm vụ', 'task.do': 'Thực hiện nhiệm vụ', 'task.assign': 'Giao nhiệm vụ',
    'count.view': 'Xem kiểm kê', 'count.manage': 'Quản lý kiểm kê', 'count.do': 'Đếm kiểm kê', 'adjust.approve': 'Duyệt điều chỉnh tồn', 'replen.manage': 'Tạo nhiệm vụ bổ sung', 'reslot.approve': 'Duyệt sắp xếp lại vị trí',
    'master.view': 'Xem danh mục', 'master.edit': 'Sửa danh mục, ô kệ', 'inventory.view': 'Xem tồn kho', 'map.view': 'Xem sơ đồ kho', 'qr.view': 'Tra cứu QR', 'alerts.view': 'Xem cảnh báo',
    'reports.view': 'Xem báo cáo', 'reports.export': 'Xuất CSV báo cáo', 'valuation.view': 'Xem giá trị tồn', 'users.manage': 'Quản lý tài khoản, phân quyền', 'audit.view': 'Xem nhật ký hoạt động'
  };
  const ROLE_PERMS = {
    QTHT: ['dashboard.view', 'users.manage', 'audit.view', 'master.view', 'inventory.view', 'map.view', 'qr.view', 'alerts.view', 'reports.view', 'inbound.view', 'outbound.view', 'tasks.view', 'count.view'],
    QLK: ['dashboard.view', 'inbound.view', 'inbound.create', 'inbound.decide', 'label.print', 'outbound.view', 'outbound.create', 'outbound.reserve', 'order.cancel', 'wave.manage', 'tasks.view', 'task.assign', 'count.view', 'count.manage', 'adjust.approve', 'replen.manage', 'reslot.approve', 'master.view', 'master.edit', 'inventory.view', 'map.view', 'qr.view', 'alerts.view', 'reports.view', 'reports.export', 'valuation.view'],
    NVTN: ['inbound.view', 'inbound.receive', 'putaway.do', 'label.print', 'task.do', 'count.do', 'inventory.view', 'map.view', 'qr.view', 'master.view'],
    NVLH: ['outbound.view', 'pick.do', 'pack.do', 'handover.do', 'task.do', 'count.do', 'inventory.view', 'map.view', 'qr.view', 'label.print'],
    KT: ['dashboard.view', 'inbound.view', 'outbound.view', 'count.view', 'inventory.view', 'master.view', 'alerts.view', 'reports.view', 'reports.export', 'valuation.view', 'audit.view', 'qr.view']
  };
  const AISLES = ['A', 'B', 'C', 'D'], RACKS = 10, LEVELS = 3;
  const GEO = { front: 4, back: 38, depot: { x: 3, y: 4 }, ax: a => 9 + AISLES.indexOf(a) * 10, ry: r => 6 + (r - 1) * 3 + 1.5 };
  const SPECIAL = {
    'NHAN-01': { name: 'Khu tiếp nhận', zone: 'receiving' }, 'KIEM-01': { name: 'Khu kiểm hàng', zone: 'inspection' },
    'CL-01': { name: 'Khu cách ly', zone: 'quarantine' }, 'DG-01': { name: 'Khu đóng gói', zone: 'packing' }
  };

  /* ---------- tiện ích thời gian ---------- */
  const dfKey = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
  const dayKey = ts => dfKey.format(new Date(ts));
  const dayStart = key => Date.parse(key + 'T00:00:00+07:00');
  const today = () => dayKey(now());
  const addDays = (key, n) => dayKey(dayStart(key) + n * DAY + 3600e3);
  const daysUntil = exp => Math.round((dayStart(exp) - dayStart(today())) / DAY);

  /* ---------- lưu trữ ---------- */
  function load() {
    if (persist) {
      try { const raw = localStorage.getItem(KEY); if (raw) { S = JSON.parse(raw); if (S && S.v === 1) return; } }
      catch (e) { storageOk = false; }
    }
    seed();
    save();
  }
  function save() {
    if (!persist) return;
    try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch (e) { storageOk = false; }
  }
  function reloadFromStorage() {
    if (!persist) return false;
    try { const raw = localStorage.getItem(KEY); if (raw) { const n = JSON.parse(raw); if (n && n.rev !== S.rev) { S = n; return true; } } } catch (e) { }
    return false;
  }

  /* ---------- tra cứu ---------- */
  const P = id => S.products.find(p => p.id === id);
  const pBySku = sku => S.products.find(p => p.sku === sku);
  const B = code => S.bins.find(b => b.code === code);
  const U = id => S.users.find(u => u.id === id);
  const lotOf = code => S.lots.find(l => l.code === code);
  const nextId = (prefix, w) => { S.seq[prefix] = (S.seq[prefix] || 0) + 1; return prefix + '-' + String(S.seq[prefix]).padStart(w || 4, '0'); };
  const me = () => actor ? U(actor) : null;
  const can = (perm, uid) => { const u = uid ? U(uid) : me(); return !!u && !u.locked && (S.perms[u.role] || []).includes(perm); };
  function need(perm, what) {
    if (!can(perm)) fail('Bạn không có quyền ' + (what || PERMS[perm] || perm).toLowerCase() + '. Cần vai trò có quyền “' + PERMS[perm] + '”.', { denied: true, perm });
  }
  function audit(action, target, detail) {
    const u = me();
    S.audit.push({ id: S.audit.length + 1, ts: now(), user: u ? u.id : 'system', action, target: target || '', detail: detail || '' });
  }

  /* ---------- tồn kho theo bucket ---------- */
  const bkey = (p, lot, bin, st, ref) => [p, lot || '-', bin, st, ref || ''].join('|');
  function bget(p, lot, bin, st, ref) { return (S.bal[bkey(p, lot, bin, st, ref)] || {}).q || 0; }
  function badd(p, lot, bin, st, ref, q) {
    const k = bkey(p, lot, bin, st, ref);
    const cur = S.bal[k] || { p, lot: lot || '-', bin, st, ref: ref || '', q: 0 };
    cur.q += q;
    if (cur.q < 0) fail('Không đủ tồn: ' + P(p).name + ' · lô ' + (lot || '-') + ' · ' + bin + ' · ' + ST[st] + ' chỉ còn ' + (cur.q - q) + ', cần ' + (-q) + '.');
    if (cur.q === 0) delete S.bal[k]; else S.bal[k] = cur;
  }
  const buckets = f => Object.values(S.bal).filter(b => (!f.p || b.p === f.p) && (!f.lot || b.lot === f.lot) && (!f.bin || b.bin === f.bin) && (!f.st || b.st === f.st) && (f.ref === undefined || b.ref === f.ref));

  /** Ghi một biến động. from/to: {bin, st, ref} hoặc null (ngoài kho). */
  function post(m) {
    if (!(m.qty > 0) || !Number.isInteger(m.qty)) fail('Số lượng phải là số nguyên dương.');
    if (m.from) badd(m.p, m.lot, m.from.bin, m.from.st, m.from.ref, -m.qty);
    if (m.to) badd(m.p, m.lot, m.to.bin, m.to.st, m.to.ref, m.qty);
    const u = me();
    const rec = {
      id: nextId('BD', 6), ts: now(), type: m.type, doc: m.doc || null, p: m.p, lot: m.lot || '-', qty: m.qty,
      unit: m.unit || P(m.p).unit, eq: m.eq != null ? m.eq : m.qty, link: m.link || null,
      from: m.from || null, to: m.to || null, user: u ? u.id : 'system', note: m.note || ''
    };
    S.mv.push(rec);
    return rec;
  }
  const whEffect = mv => (mv.from ? 0 : mv.qty) - (mv.to ? 0 : mv.qty);

  function stockOf(p, opts) {
    const r = { physical: 0, AVAIL: 0, RESERVED: 0, ALLOCATED: 0, DAMAGED: 0, QUARANTINE: 0, STAGED: 0 };
    buckets({ p }).forEach(b => { if (opts && opts.bin && b.bin !== opts.bin) return; if (opts && opts.lot && b.lot !== opts.lot) return; r[b.st] += b.q; r.physical += b.q; });
    return r;
  }
  function binUse(code) {
    let vol = 0, wt = 0; const items = {};
    buckets({ bin: code }).forEach(b => { const p = P(b.p); vol += b.q * p.vol; wt += b.q * p.wt; items[b.p] = (items[b.p] || 0) + b.q; });
    const bin = B(code);
    return { vol, wt, items, pct: bin && bin.maxVol ? vol / bin.maxVol : 0, wpct: bin && bin.maxLoad ? wt / bin.maxLoad : 0 };
  }
  const frozenBins = () => { const s = new Set(); S.counts.filter(c => c.status !== 'Hoàn tất' && c.status !== 'Đã hủy').forEach(c => c.bins.forEach(b => s.add(b))); return s; };
  const isExpired = lot => { const l = lotOf(lot); return !!(l && l.exp && daysUntil(l.exp) < 0); };

  /* ---------- SLAP: đề xuất vị trí cất hàng ---------- */
  const binPos = code => { const b = B(code); return b && b.aisle ? { x: GEO.ax(b.aisle), y: GEO.ry(b.rack) } : { x: GEO.depot.x, y: GEO.front }; };
  const distShip = code => { const p = binPos(code); return Math.round(Math.abs(p.x - GEO.depot.x) + (p.y - GEO.front) + 2); };
  function demandOf(pid, days) {
    const from = now() - (days || 28) * DAY; let lines = 0, units = 0;
    S.mv.forEach(m => { if (m.type === 'XUAT' && m.p === pid && m.ts >= from) { lines++; units += m.qty; } });
    return { lines, units };
  }
  function binCheck(code, pid, qty, lot) {
    const b = B(code), p = P(pid), why = [];
    if (!b) return ['không tồn tại mã ô này'];
    if (b.special) return ['không phải ô lưu trữ'];
    if (b.locked) why.push('đang khóa' + (b.lockReason ? ' (' + b.lockReason + ')' : ''));
    if (frozenBins().has(code)) why.push('đang kiểm kê, tạm khóa biến động');
    if (b.temp !== p.temp) why.push('nhiệt độ ' + b.temp.toLowerCase() + ' không phù hợp hàng ' + p.temp.toLowerCase());
    const u = binUse(code);
    const others = Object.keys(u.items).filter(x => x !== pid);
    if (others.length) why.push('đang chứa SKU khác (' + P(others[0]).sku + ')');
    if (b.home && b.home !== pid) why.push('là ô lấy hàng cố định của ' + P(b.home).sku);
    const needV = qty * p.vol, needW = qty * p.wt;
    if (u.vol + needV > b.maxVol + 1e-9) why.push(u.vol >= b.maxVol - 1e-9 ? 'đã đầy (còn 0 L, cần ' + fmt1(needV) + ' L)' : 'không đủ thể tích (còn ' + fmt1(b.maxVol - u.vol) + ' L, cần ' + fmt1(needV) + ' L)');
    if (u.wt + needW > b.maxLoad + 1e-9) why.push('vượt tải trọng (còn ' + fmt1(b.maxLoad - u.wt) + ' kg, cần ' + fmt1(needW) + ' kg)');
    if (lot && p.expReq) { const lots = new Set(buckets({ bin: code, p: pid }).map(x => x.lot)); lots.delete(lot); if (lots.size && b.level > 1) why.push('đã có lô khác hạn dùng, không trộn lô ở ô dự trữ'); }
    return why;
  }
  const fmt1 = x => (Math.round(x * 10) / 10).toLocaleString('vi-VN');
  function suggestBins(pid, qty, lot) {
    const p = P(pid), ranked = [], excluded = [];
    const heavyCarton = p.wt * p.factor >= 10;
    const dem = demandOf(pid);
    const coi = p.vol / Math.max(1, dem.lines); // cube-per-order index: nhỏ = nên gần cửa
    const sameCat = S.bins.filter(b => !b.special && Object.keys(binUse(b.code).items).some(x => P(x).cat === p.cat));
    S.bins.filter(b => !b.special).forEach(b => {
      const why = binCheck(b.code, pid, qty, lot);
      if (why.length) { excluded.push({ bin: b.code, why }); return; }
      const d = distShip(b.code), u = binUse(b.code);
      let score = 100, reasons = [];
      if (b.home === pid) { score += 60; reasons.push('ô lấy hàng cố định của SKU'); }
      if (u.items[pid]) { score += 20; reasons.push('gộp với hàng cùng SKU'); }
      const fast = p.abc === 'A';
      score -= d * (fast ? 1.4 : p.abc === 'B' ? 0.8 : 0.3);
      if (fast && b.level <= 2) { score += 15; }
      if (!fast && b.level === 3) { score += 10; reasons.push('khu dự trữ cho hàng luân chuyển chậm'); }
      if (heavyCarton) { score += b.level === 1 ? 25 : b.level === 2 ? 5 : -25; if (b.level === 1) reasons.push('tầng thấp'); }
      else if (b.level === 2) score += 4;
      if (coi < 0.5 && d < 20) score += 6;
      const near = sameCat.some(x => x.aisle === b.aisle && Math.abs(x.rack - b.rack) <= 2);
      if (near) { score += 8; reasons.push('gần nhóm ' + p.cat.toLowerCase()); }
      if (!b.home && !u.items[pid] && fast && b.level === 1) score -= 5; // giữ ô tầng 1 trống cho ô cố định
      reasons.push('cách cửa xuất ~' + d + ' m');
      const cartons = qty / p.factor;
      reasons.push('còn đủ tải trọng cho ' + (Number.isInteger(cartons) ? cartons + ' ' + p.pack : qty + ' ' + p.unit));
      ranked.push({ bin: b.code, score: Math.round(score), reason: reasons.join(', '), dist: d, free: b.maxVol - u.vol });
    });
    ranked.sort((a, b) => b.score - a.score || a.dist - b.dist);
    return { ranked, excluded, coi, abc: p.abc, demand: dem };
  }

  /* ---------- PRP: định tuyến lấy hàng ---------- */
  function legDist(a, b) {
    if (a.x === b.x) return Math.abs(a.y - b.y);
    return Math.abs(a.x - b.x) + Math.min((a.y - GEO.front) + (b.y - GEO.front), (GEO.back - a.y) + (GEO.back - b.y));
  }
  function seqDist(stops) {
    let d = 0, cur = { x: GEO.depot.x, y: GEO.front };
    stops.forEach(s => { const p = binPos(s.bin); d += legDist(cur, p); cur = p; });
    d += legDist(cur, { x: GEO.depot.x, y: GEO.front });
    return Math.round(d);
  }
  function routes(stops) {
    const byAisle = {};
    stops.forEach(s => { const b = B(s.bin); (byAisle[b.aisle] = byAisle[b.aisle] || []).push(s); });
    const aisles = Object.keys(byAisle).sort();
    const xmax = aisles.length ? GEO.ax(aisles[aisles.length - 1]) : GEO.depot.x;
    const horiz = 2 * (xmax - GEO.depot.x);
    const L = GEO.back - GEO.front;
    const ys = a => byAisle[a].map(s => binPos(s.bin).y);
    // S-shape
    let sOrder = [], sDist = horiz;
    aisles.forEach((a, i) => {
      const asc = byAisle[a].slice().sort((p, q) => binPos(p.bin).y - binPos(q.bin).y || p.bin.localeCompare(q.bin));
      const last = i === aisles.length - 1 && aisles.length % 2 === 1;
      if (last) { sOrder = sOrder.concat(asc); sDist += 2 * (Math.max(...ys(a)) - GEO.front); }
      else { sOrder = sOrder.concat(i % 2 === 0 ? asc : asc.reverse()); sDist += L; }
    });
    // Return
    let rOrder = [], rDist = horiz;
    aisles.forEach(a => {
      const asc = byAisle[a].slice().sort((p, q) => binPos(p.bin).y - binPos(q.bin).y || p.bin.localeCompare(q.bin));
      rOrder = rOrder.concat(asc); rDist += 2 * (Math.max(...ys(a)) - GEO.front);
    });
    const sRes = { key: 'S', name: 'Chữ S (S-shape)', dist: Math.round(sDist), order: sOrder };
    const rRes = { key: 'R', name: 'Quay đầu (Return)', dist: Math.round(rDist), order: rOrder };
    const chosen = sRes.dist <= rRes.dist ? sRes : rRes;
    // ràng buộc: hàng nặng trước, hàng dễ vỡ sau
    const heavy = s => P(s.p).wt * P(s.p).factor >= 10, fragile = s => P(s.p).fragile;
    const ordered = chosen.order.filter(s => !fragile(s) && heavy(s)).concat(chosen.order.filter(s => !fragile(s) && !heavy(s)), chosen.order.filter(fragile));
    const changed = ordered.some((s, i) => s !== chosen.order[i]);
    return { S: sRes, R: rRes, chosen: chosen.key, chosenName: chosen.name, order: ordered, dist: changed ? seqDist(ordered) : chosen.dist, adjusted: changed };
  }

  /* ---------- chính sách cấp hàng FEFO/FIFO ---------- */
  function pickCandidates(pid, excludeBin) {
    const p = P(pid), frozen = frozenBins();
    return buckets({ p: pid, st: 'AVAIL' }).filter(b => {
      const bin = B(b.bin); if (!bin || bin.special || bin.locked || frozen.has(b.bin) || b.bin === excludeBin) return false;
      return !isExpired(b.lot);
    }).map(b => ({ ...b, exp: (lotOf(b.lot) || {}).exp || '9999-12-31', rcv: (lotOf(b.lot) || {}).rcv || 0, lvl: B(b.bin).level }))
      .sort((a, b) => (p.policy === 'FEFO' ? a.exp.localeCompare(b.exp) : 0) || a.rcv - b.rcv || a.lvl - b.lvl || b.q - a.q || a.bin.localeCompare(b.bin));
  }

  /* ---------- giao dịch an toàn ---------- */
  function tx(label, fn, o) {
    o = o || {};
    if (persist) reloadFromStorage();
    if (o.key && S.idem[o.key]) return { ok: false, dup: true, msg: S.idem[o.key] };
    const backup = JSON.stringify(S);
    try {
      const r = fn() || {};
      if (Object.values(S.bal).some(b => b.q < 0)) fail('Giao dịch bị chặn vì sẽ làm tồn âm.');
      if (o.key) S.idem[o.key] = r.dupMsg || ('Thao tác “' + label + '” đã được ghi nhận trước đó, hệ thống không ghi lần hai.');
      S.rev = (S.rev || 0) + 1;
      save();
      return Object.assign({ ok: true }, r);
    } catch (e) {
      S = JSON.parse(backup);
      if (e.denied) { audit('Từ chối thao tác', label, e.message); S.rev = (S.rev || 0) + 1; save(); }
      if (!(e instanceof WErr)) console.error(e);
      return { ok: false, msg: e instanceof WErr ? e.message : 'Lỗi hệ thống: ' + e.message, denied: !!e.denied };
    }
  }

  /* ---------- nhập kho ---------- */
  const lineSum = (ln, f) => ln.entries.filter(f || (() => true)).reduce((s, e) => s + e.base, 0);
  function receiptLineStats(ln) {
    const received = lineSum(ln, e => e.result !== 'reject_over'), accepted = lineSum(ln, e => e.result === 'pass'),
      damaged = lineSum(ln, e => e.result === 'damaged'), quarantine = lineSum(ln, e => e.result === 'quarantine'),
      returned = lineSum(ln, e => e.result === 'return' || e.result === 'reject_over');
    const outstanding = ln.closedShort ? 0 : Math.max(0, ln.expBase - received);
    return { expected: ln.expBase, received, accepted, damaged, quarantine, returned, outstanding, over: Math.max(0, received - ln.expBase), short: Math.max(0, ln.expBase - received) };
  }
  function createReceipt(d) {
    return tx('Tạo phiếu nhập', () => {
      need('inbound.create', 'Tạo phiếu nhập');
      if (!d.supplier) fail('Chọn nhà cung cấp.');
      if (!d.lines || !d.lines.length) fail('Thêm ít nhất một dòng hàng.');
      const lines = d.lines.map((l, i) => {
        const p = P(l.p); if (!p) fail('Dòng ' + (i + 1) + ': chưa chọn hàng hóa.');
        const f = l.unit === p.pack ? p.factor : 1;
        if (!(l.qty > 0)) fail('Dòng ' + (i + 1) + ': số lượng dự kiến phải lớn hơn 0.');
        return { id: 'L' + (i + 1), p: p.id, unit: l.unit || p.unit, factor: f, expQty: +l.qty, expBase: +l.qty * f, entries: [] };
      });
      const r = { id: nextId('PN'), status: d.submit ? 'Chờ tiếp nhận' : 'Nháp', supplier: d.supplier, po: d.po || '', ref: d.ref || '', eta: d.eta || today(), receiver: d.receiver || 'u-tn', lines, created: now(), by: actor, decisions: {}, note: d.note || '' };
      S.receipts.unshift(r); audit('Tạo phiếu nhập', r.id, r.status);
      if (r.po) { const po = S.pos.find(x => x.id === r.po); if (po) po.receipt = r.id; }
      return { id: r.id };
    });
  }
  const R = id => S.receipts.find(r => r.id === id);
  function submitReceipt(id) {
    return tx('Gửi tiếp nhận', () => { need('inbound.create'); const r = R(id); if (r.status !== 'Nháp') fail('Chỉ gửi được phiếu ở trạng thái Nháp.'); r.status = 'Chờ tiếp nhận'; audit('Gửi phiếu nhập cho tiếp nhận', id); });
  }
  function startReceiving(id) {
    return tx('Bắt đầu kiểm hàng', () => { need('inbound.receive'); const r = R(id); if (r.status !== 'Chờ tiếp nhận') fail('Phiếu không ở trạng thái Chờ tiếp nhận.'); r.status = 'Đang kiểm hàng'; r.started = now(); audit('Bắt đầu kiểm hàng', id); });
  }
  function addEntry(id, lineId, e) {
    return tx('Ghi nhận hàng nhận', () => {
      need('inbound.receive'); const r = R(id); if (r.status !== 'Đang kiểm hàng') fail('Hãy bấm “Bắt đầu kiểm hàng” trước khi ghi nhận.');
      const ln = r.lines.find(l => l.id === lineId), p = P(ln.p);
      const qty = Number(e.qty); if (!(qty > 0) || !Number.isInteger(qty)) fail('Số lượng thực nhận phải là số nguyên dương.');
      const f = e.unit === p.pack ? p.factor : 1;
      const lot = (e.lot || '').trim().toUpperCase();
      if (p.lotReq && !lot) fail('Hàng này bắt buộc nhập mã lô.');
      if (p.expReq && !e.exp) fail('Hàng này bắt buộc nhập hạn sử dụng.');
      if (p.expReq && daysUntil(e.exp) < 0) fail('Hạn sử dụng đã qua — chọn kết quả “Trả nhà cung cấp” hoặc kiểm tra lại.');
      const ex = lot && lotOf(lot);
      if (ex && ex.p !== p.id) fail('Mã lô ' + lot + ' đã dùng cho ' + P(ex.p).name + '.');
      if (ex && p.expReq && ex.exp !== e.exp) fail('Lô ' + lot + ' đã có hạn dùng ' + ex.exp.split('-').reverse().join('/') + '. Lô khác hạn phải dùng mã lô khác.');
      if (e.result !== 'pass' && !e.note) fail('Nhập lý do khi hàng không đạt kiểm tra.');
      ln.entries.push({ id: 'E' + (ln.entries.length + 1) + '-' + now(), lot, exp: e.exp || '', qty, unit: e.unit, base: qty * f, pack: e.pack || 'Nguyên vẹn', result: e.result || 'pass', note: e.note || '', posted: false, by: actor, ts: now() });
    });
  }
  function removeEntry(id, lineId, eid) {
    return tx('Xóa dòng ghi nhận', () => { need('inbound.receive'); const r = R(id), ln = r.lines.find(l => l.id === lineId); const i = ln.entries.findIndex(x => x.id === eid && !x.posted); if (i < 0) fail('Không xóa được dòng đã ghi sổ.'); ln.entries.splice(i, 1); });
  }
  function finishInspection(id, reasons) {
    return tx('Hoàn tất kiểm hàng', () => {
      need('inbound.receive'); const r = R(id); if (r.status !== 'Đang kiểm hàng') fail('Phiếu không ở bước kiểm hàng.');
      if (!r.lines.some(l => l.entries.some(e => !e.posted))) fail('Chưa có số lượng thực nhận nào để ghi nhận.');
      r.needDecision = [];
      r.lines.forEach(ln => {
        const s = receiptLineStats(ln);
        if (s.over || s.short) {
          const rs = (reasons && reasons[ln.id]) || ln.reason;
          if (!rs) fail('Dòng ' + P(ln.p).name + ' chênh lệch ' + (s.over ? '+' + s.over : '-' + s.short) + ' ' + P(ln.p).unit + ': bắt buộc nhập lý do chênh lệch.');
          ln.reason = rs;
          if (!r.decisions[ln.id]) r.needDecision.push(ln.id);
        }
      });
      r.inspected = now(); r.inspector = actor;
      audit('Hoàn tất kiểm hàng', id, r.needDecision.length ? 'Chờ quản lý quyết định chênh lệch' : '');
      if (!r.needDecision.length) postReceipt(r);
    });
  }
  function decideLine(id, lineId, decision) {
    return tx('Quyết định chênh lệch', () => {
      need('inbound.decide', 'quyết định chênh lệch nhập'); const r = R(id);
      const ln = r.lines.find(l => l.id === lineId), s = receiptLineStats(ln);
      if (decision === 'reject_over') {
        let ex = s.over;
        for (let i = ln.entries.length - 1; i >= 0 && ex > 0; i--) {
          const e = ln.entries[i]; if (e.posted || e.result !== 'pass') continue;
          const take = Math.min(e.base, ex); e.base -= take; ex -= take; e.qty = e.base / (e.unit === P(ln.p).pack ? P(ln.p).factor : 1);
          ln.entries.push({ id: 'X' + now() + i, lot: e.lot, exp: e.exp, qty: take, unit: P(ln.p).unit, base: take, pack: e.pack, result: 'reject_over', note: 'Từ chối phần dư, trả nhà cung cấp', posted: false, by: actor, ts: now() });
        }
        ln.entries = ln.entries.filter(e => e.base > 0);
      }
      if (decision === 'close_short') ln.closedShort = true;
      r.decisions[lineId] = { d: decision, by: actor, ts: now() };
      r.needDecision = (r.needDecision || []).filter(x => x !== lineId);
      audit('Quyết định chênh lệch nhập', id, P(ln.p).sku + ': ' + { accept_over: 'Chấp nhận dư', reject_over: 'Từ chối phần dư', keep_short: 'Giữ phần thiếu mở', close_short: 'Đóng phần thiếu' }[decision]);
      if (!r.needDecision.length && r.status === 'Đang kiểm hàng') postReceipt(r);
    });
  }
  function postReceipt(r) {
    const staged = {};
    r.lines.forEach(ln => {
      const p = P(ln.p);
      ln.entries.filter(e => !e.posted).forEach(e => {
        e.posted = true;
        if (e.result === 'return' || e.result === 'reject_over') return;
        const lot = e.lot || (p.sku + '-' + r.id);
        if (!lotOf(lot)) S.lots.push({ code: lot, p: p.id, exp: e.exp || '', rcv: now(), supplier: r.supplier, receipt: r.id });
        const to = e.result === 'pass' ? { bin: 'NHAN-01', st: 'STAGED' } : { bin: 'CL-01', st: e.result === 'damaged' ? 'DAMAGED' : 'QUARANTINE' };
        post({ type: 'NHAP', doc: { t: 'PN', id: r.id }, p: p.id, lot, qty: e.base, unit: e.unit, eq: e.qty, to, note: e.result === 'pass' ? 'Đạt kiểm tra' : e.note });
        if (e.result === 'pass') { const k = p.id + '|' + lot; staged[k] = (staged[k] || 0) + e.base; }
      });
    });
    Object.entries(staged).forEach(([k, q]) => {
      const [pid, lot] = k.split('|');
      S.tasks.unshift({ id: nextId('NV'), type: 'PUTAWAY', status: 'Chờ thực hiện', assignee: r.receiver, doc: { t: 'PN', id: r.id }, p: pid, lot, qty: q, remaining: q, from: 'NHAN-01', created: now(), log: [] });
    });
    r.status = Object.keys(staged).length ? 'Chờ cất hàng' : nextReceiptStatus(r);
  }
  function nextReceiptStatus(r) {
    if (S.tasks.some(t => t.type === 'PUTAWAY' && t.doc.id === r.id && t.status !== 'Hoàn tất')) return 'Chờ cất hàng';
    const open = r.lines.some(ln => receiptLineStats(ln).outstanding > 0 && (!r.decisions[ln.id] || r.decisions[ln.id].d === 'keep_short'));
    if (open) { r.decisions = Object.fromEntries(Object.entries(r.decisions).filter(([, v]) => v.d !== 'keep_short')); return 'Chờ tiếp nhận'; }
    r.done = now(); return 'Hoàn tất';
  }

  /* ---------- cất hàng ---------- */
  const T = id => S.tasks.find(t => t.id === id);
  const codeMatchesItem = (code, pid, lot) => { const p = P(pid); code = (code || '').trim().toUpperCase(); return code === p.sku || code === p.barcode || (lot && code === lot); };
  function confirmPutaway(taskId, binCode, qty, scans, nonce) {
    return tx('Xác nhận cất hàng', () => {
      need('putaway.do'); const t = T(taskId); if (!t || t.type !== 'PUTAWAY') fail('Không tìm thấy nhiệm vụ cất hàng.');
      if (t.status === 'Hoàn tất') fail('Nhiệm vụ đã hoàn tất.');
      binCode = (binCode || '').trim().toUpperCase(); qty = Number(qty);
      if (!scans || !codeMatchesItem(scans.item, t.p, t.lot)) fail('Mã hàng vừa quét không khớp. Hãy quét mã SKU, mã vạch hoặc mã lô ' + t.lot + '.');
      if ((scans.bin || '').trim().toUpperCase() !== binCode) fail('Bạn vừa quét ' + (scans.bin || '(trống)') + '. Hãy quét đúng ô đích ' + binCode + '.');
      if (!(qty > 0) || !Number.isInteger(qty)) fail('Số lượng cất phải là số nguyên dương.');
      if (qty > t.remaining) fail('Chỉ còn ' + t.remaining + ' ' + P(t.p).unit + ' cần cất.');
      const why = binCheck(binCode, t.p, qty, t.lot);
      if (why.length) fail('Không thể cất vào ' + binCode + ': ' + why.join('; ') + '.');
      post({ type: 'CAT_HANG', doc: t.doc, link: t.id, p: t.p, lot: t.lot, qty, from: { bin: t.from, st: 'STAGED' }, to: { bin: binCode, st: 'AVAIL' } });
      t.remaining -= qty; t.log.push({ bin: binCode, qty, by: actor, ts: now() });
      if (!t.started) t.started = now();
      t.status = t.remaining ? 'Đang thực hiện' : 'Hoàn tất'; if (!t.remaining) t.done = now();
      const r = R(t.doc.id); if (r && r.status === 'Chờ cất hàng') r.status = nextReceiptStatus(r);
      return { remaining: t.remaining, dupMsg: 'Lần cất hàng này đã được ghi nhận, không cộng tồn lần hai.' };
    }, { key: nonce ? 'put:' + taskId + ':' + nonce : null });
  }

  /* ---------- xuất kho ---------- */
  const O = id => S.orders.find(o => o.id === id);
  function createOrder(d) {
    return tx('Tạo phiếu xuất', () => {
      need('outbound.create', 'Tạo phiếu xuất');
      if (!d.customer) fail('Chọn khách hàng.');
      if (!d.deadline) fail('Nhập hạn giao hàng.');
      if (!d.lines || !d.lines.length) fail('Thêm ít nhất một dòng hàng.');
      const c = S.customers.find(x => x.id === d.customer);
      const lines = d.lines.map((l, i) => {
        const p = P(l.p); if (!p) fail('Dòng ' + (i + 1) + ': chưa chọn hàng hóa.');
        if (!(l.qty > 0) || !Number.isInteger(+l.qty)) fail('Dòng ' + (i + 1) + ': số lượng phải là số nguyên dương.');
        const f = l.unit === p.pack ? p.factor : 1;
        return { id: 'L' + (i + 1), p: p.id, unit: l.unit || p.unit, factor: f, qty: +l.qty, base: +l.qty * f, alloc: [], picked: 0, short: 0 };
      });
      const o = { id: nextId('PX'), status: 'Nháp', customer: d.customer, dest: d.dest || (c && c.addr) || '', deadline: d.deadline, window: d.window || 'Sáng 07:00–11:00', lines, created: now(), by: actor, note: d.note || '' };
      S.orders.unshift(o); audit('Tạo phiếu xuất', o.id);
      return { id: o.id };
    });
  }
  function reserveOrder(id) {
    return tx('Giữ chỗ', () => {
      need('outbound.reserve', 'giữ chỗ hàng'); const o = O(id);
      if (!['Nháp', 'Thiếu hàng'].includes(o.status)) fail('Phiếu ' + id + ' đang ở trạng thái “' + o.status + '”, không giữ chỗ lại.');
      const plans = [], shorts = [];
      o.lines.forEach(ln => {
        let needQ = ln.base; const plan = [];
        const cands = pickCandidates(ln.p);
        cands.forEach(c => { if (needQ <= 0) return; const q = Math.min(c.q, needQ); plan.push({ lot: c.lot, bin: c.bin, qty: q }); needQ -= q; });
        if (needQ > 0) shorts.push({ line: ln.id, p: ln.p, need: ln.base, avail: ln.base - needQ });
        plans.push([ln, plan]);
      });
      if (shorts.length) {
        o.status = 'Thiếu hàng'; o.shortInfo = shorts;
        audit('Giữ chỗ không thành công', id, shorts.map(s => P(s.p).sku + ' cần ' + s.need + ', khả dụng ' + s.avail).join('; '));
        return { short: shorts, warn: 'Không đủ hàng khả dụng: ' + shorts.map(s => P(s.p).name + ' cần ' + s.need + ' ' + P(s.p).unit + ', chỉ có ' + s.avail).join('; ') + '. Phiếu chuyển sang “Thiếu hàng”, chưa giữ chỗ đơn vị nào.' };
      }
      plans.forEach(([ln, plan]) => {
        ln.alloc = plan;
        plan.forEach(a => post({ type: 'GIU_CHO', doc: { t: 'PX', id }, p: ln.p, lot: a.lot, qty: a.qty, from: { bin: a.bin, st: 'AVAIL' }, to: { bin: a.bin, st: 'RESERVED', ref: id } }));
      });
      o.status = 'Đã giữ chỗ'; o.reserved = now(); delete o.shortInfo;
      audit('Giữ chỗ phiếu xuất', id);
    });
  }
  function orderWeight(o) { let kg = 0, l = 0; o.lines.forEach(ln => { const p = P(ln.p); kg += ln.base * p.wt; l += ln.base * p.vol; }); return { kg, l }; }
  function orderAisles(o) { return [...new Set(o.lines.flatMap(ln => ln.alloc.map(a => (B(a.bin) || {}).aisle).filter(Boolean)))].sort(); }
  function previewWave(ids) {
    const os = ids.map(O), stops = [];
    os.forEach(o => o.lines.forEach(ln => ln.alloc.forEach(a => stops.push({ o: o.id, line: ln.id, p: ln.p, lot: a.lot, bin: a.bin, qty: a.qty }))));
    const w = os.reduce((s, o) => { const x = orderWeight(o); s.kg += x.kg; s.l += x.l; return s; }, { kg: 0, l: 0 });
    const windows = [...new Set(os.map(o => o.deadline + ' ' + o.window))];
    return { stops, weight: w, windows, route: stops.length ? routes(stops) : null, cart: S.settings.cart };
  }
  function createWave(ids, picker) {
    return tx('Tạo đợt lấy hàng', () => {
      need('wave.manage', 'tạo đợt lấy hàng');
      if (!ids.length) fail('Chọn ít nhất một phiếu xuất đã giữ chỗ.');
      if (!picker || !U(picker) || U(picker).role !== 'NVLH') fail('Chọn nhân viên lấy hàng.');
      ids.forEach(id => { const o = O(id); if (o.status !== 'Đã giữ chỗ') fail('Phiếu ' + id + ' không ở trạng thái “Đã giữ chỗ” (hiện: ' + o.status + ').'); });
      const pv = previewWave(ids);
      if (pv.windows.length > 1) fail('Các phiếu khác hạn giao/khung giờ (' + pv.windows.map(w => w.slice(0, 10).split('-').reverse().join('/') + w.slice(10)).join(' · ') + '), không gộp chung một đợt.');
      if (pv.weight.kg > pv.cart.kg) fail('Tổng khối lượng ' + fmt1(pv.weight.kg) + ' kg vượt tải xe đẩy ' + pv.cart.kg + ' kg.');
      if (pv.weight.l > pv.cart.l) fail('Tổng thể tích ' + fmt1(pv.weight.l) + ' L vượt sức chứa xe đẩy ' + pv.cart.l + ' L.');
      const frozen = frozenBins(); const fz = pv.stops.find(s => frozen.has(s.bin)); if (fz) fail('Ô ' + fz.bin + ' đang kiểm kê, chờ hoàn tất phiên kiểm kê rồi tạo đợt.');
      const wid = nextId('DLH');
      ids.forEach(id => {
        const o = O(id);
        o.lines.forEach(ln => ln.alloc.forEach(a => post({ type: 'PHAN_BO', doc: { t: 'PX', id }, link: wid, p: ln.p, lot: a.lot, qty: a.qty, from: { bin: a.bin, st: 'RESERVED', ref: id }, to: { bin: a.bin, st: 'ALLOCATED', ref: id } })));
        o.status = 'Đã phân bổ'; o.wave = wid;
      });
      const rt = pv.route;
      const stops = rt.order.map((s, i) => ({ n: i + 1, ...s, picked: 0, status: 'Chờ lấy' }));
      const tid = nextId('NV');
      S.waves.unshift({ id: wid, orders: ids, picker, created: now(), by: actor, task: tid, strategy: rt.chosenName, distS: rt.S.dist, distR: rt.R.dist, dist: rt.dist, adjusted: rt.adjusted, weight: pv.weight });
      S.tasks.unshift({ id: tid, type: 'PICK', status: 'Chờ thực hiện', assignee: picker, doc: { t: 'DLH', id: wid }, stops, cur: 0, scan: {}, created: now(), log: [] });
      audit('Tạo đợt lấy hàng', wid, ids.join(', ') + ' → ' + U(picker).name);
      return { id: wid, task: tid };
    });
  }
  function setScan(taskId, scan) { const t = T(taskId); if (!t) return; t.scan = scan; S.rev = (S.rev || 0) + 1; save(); }
  function checkBin(expected, code) {
    code = (code || '').trim().toUpperCase();
    if (code === expected) return { ok: true, msg: 'Đúng ô ' + expected + '.' };
    if (B(code) && !B(code).special) return { ok: false, msg: 'Bạn vừa quét ' + code + '. Hãy đến ô ' + expected + '.' };
    return { ok: false, msg: 'Mã “' + (code || '(trống)') + '” không phải mã ô kệ. Hãy quét nhãn ô ' + expected + '.' };
  }
  function checkItem(pid, lot, code) {
    code = (code || '').trim().toUpperCase(); const p = P(pid);
    if (codeMatchesItem(code, pid, lot)) return { ok: true, msg: 'Đúng hàng ' + p.name + (lot !== '-' ? ' · lô ' + lot : '') + '.' };
    const l = lotOf(code);
    if (l && l.p === pid) return { ok: false, msg: 'Sai lô: bạn quét lô ' + code + '. Theo FEFO cần lấy lô ' + lot + '.' };
    const o = pBySku(code) || S.products.find(x => x.barcode === code) || (l && P(l.p));
    if (o) return { ok: false, msg: 'Sai hàng: bạn quét ' + o.name + '. Cần lấy ' + p.name + ' lô ' + lot + '.' };
    return { ok: false, msg: 'Không nhận ra mã “' + (code || '(trống)') + '”. Hãy quét mã SKU, mã vạch hoặc mã lô ' + lot + '.' };
  }
  function startTask(taskId) {
    return tx('Bắt đầu nhiệm vụ', () => {
      const t = T(taskId); if (t.assignee !== actor && !can('task.assign')) fail('Nhiệm vụ này giao cho ' + U(t.assignee).name + '.');
      if (t.status === 'Chờ thực hiện') { t.status = 'Đang thực hiện'; t.started = now(); }
      if (t.type === 'PICK') S.waves.find(w => w.id === t.doc.id).orders.forEach(id => { const o = O(id); if (o.status === 'Đã phân bổ') o.status = 'Đang lấy hàng'; });
    });
  }
  function finishPickIfDone(t) {
    const pending = t.stops.filter(s => s.status === 'Chờ lấy');
    t.cur = t.stops.findIndex(s => s.status === 'Chờ lấy');
    const w = S.waves.find(x => x.id === t.doc.id);
    w.orders.forEach(id => { const o = O(id); if (['Đã phân bổ', 'Đang lấy hàng'].includes(o.status) && !t.stops.some(s => s.o === id && s.status === 'Chờ lấy')) o.status = 'Chờ đóng gói'; });
    if (!pending.length) { t.status = 'Hoàn tất'; t.done = now(); t.cur = -1; }
  }
  function confirmPick(taskId, idx, qty, nonce) {
    return tx('Xác nhận lấy hàng', () => {
      need('pick.do', 'lấy hàng'); const t = T(taskId), s = t.stops[idx];
      if (!s || s.status !== 'Chờ lấy') fail('Điểm dừng này đã xử lý.');
      if (!t.scan || t.scan.idx !== idx || !t.scan.bin || !t.scan.item) fail('Quét ô kệ rồi quét hàng/lô trước khi xác nhận.');
      if (frozenBins().has(s.bin)) fail('Ô ' + s.bin + ' đang kiểm kê. Báo Quản lý kho để mở khóa hoặc chờ hoàn tất kiểm kê.');
      qty = Number(qty); if (!Number.isInteger(qty) || qty < 0) fail('Số lượng không hợp lệ.');
      if (qty > s.qty) fail('Không lấy quá ' + s.qty + ' ' + P(s.p).unit + ' cho điểm dừng này.');
      if (qty < s.qty) fail('Số lượng lấy ít hơn yêu cầu — dùng nút “Báo thiếu hàng”.');
      if (O(s.o).status === 'Đã hủy') fail('Phiếu ' + s.o + ' đã hủy, bỏ qua điểm dừng này.');
      post({ type: 'LAY_HANG', doc: { t: 'PX', id: s.o }, link: t.doc.id, p: s.p, lot: s.lot, qty, from: { bin: s.bin, st: 'ALLOCATED', ref: s.o }, to: { bin: 'DG-01', st: 'ALLOCATED', ref: s.o } });
      s.picked = qty; s.status = 'Đã lấy'; s.ts = now(); s.by = actor;
      const ln = O(s.o).lines.find(l => l.id === s.line); ln.picked += qty;
      t.scan = {}; if (!t.started) t.started = now(); t.status = 'Đang thực hiện';
      finishPickIfDone(t);
      return { dupMsg: 'Điểm dừng này đã được xác nhận, không trừ hàng lần hai.' };
    }, { key: nonce ? 'pick:' + taskId + ':' + idx + ':' + nonce : null });
  }
  function shortOptions(taskId, idx) {
    const t = T(taskId), s = t.stops[idx];
    return pickCandidates(s.p, s.bin).filter(c => !(c.lot === s.lot && c.bin === s.bin));
  }
  function reportShort(taskId, idx, found, choice) {
    return tx('Báo thiếu hàng', () => {
      need('pick.do'); const t = T(taskId), s = t.stops[idx];
      if (s.status !== 'Chờ lấy') fail('Điểm dừng đã xử lý.');
      found = Number(found); if (!Number.isInteger(found) || found < 0 || found >= s.qty) fail('Số lượng tìm thấy phải nhỏ hơn yêu cầu.');
      const o = O(s.o), ln = o.lines.find(l => l.id === s.line);
      if (found > 0) { post({ type: 'LAY_HANG', doc: { t: 'PX', id: s.o }, link: t.doc.id, p: s.p, lot: s.lot, qty: found, from: { bin: s.bin, st: 'ALLOCATED', ref: s.o }, to: { bin: 'DG-01', st: 'ALLOCATED', ref: s.o } }); ln.picked += found; }
      const miss = s.qty - found;
      // phần phân bổ không tìm thấy trả về khả dụng tại ô và yêu cầu kiểm kê ô
      post({ type: 'GIAI_PHONG', doc: { t: 'PX', id: s.o }, link: t.doc.id, p: s.p, lot: s.lot, qty: miss, from: { bin: s.bin, st: 'ALLOCATED', ref: s.o }, to: { bin: s.bin, st: 'AVAIL' }, note: 'Không tìm thấy khi lấy hàng — cần kiểm kê ô' });
      B(s.bin).needCount = { p: s.p, lot: s.lot, miss, ts: now(), task: taskId };
      s.picked = found; s.status = found ? 'Lấy thiếu' : 'Báo thiếu'; s.ts = now(); s.by = actor;
      ln.alloc = ln.alloc.map(a => a.lot === s.lot && a.bin === s.bin ? { ...a, qty: a.qty - miss } : a).filter(a => a.qty > 0);
      let note;
      if (choice && choice !== 'escalate') {
        const [lot, bin] = choice.split('@');
        const c = pickCandidates(s.p, s.bin).find(x => x.lot === lot && x.bin === bin);
        if (!c) fail('Ô/lô thay thế không còn hợp lệ.');
        const q = Math.min(c.q, miss);
        post({ type: 'PHAN_BO', doc: { t: 'PX', id: s.o }, link: t.doc.id, p: s.p, lot, qty: q, from: { bin, st: 'AVAIL' }, to: { bin, st: 'ALLOCATED', ref: s.o }, note: 'Phân bổ thay thế do thiếu tại ' + s.bin });
        ln.alloc.push({ lot, bin, qty: q });
        t.stops.splice(idx + 1, 0, { n: 0, o: s.o, line: s.line, p: s.p, lot, bin, qty: q, picked: 0, status: 'Chờ lấy', repl: true });
        t.stops.forEach((x, i) => x.n = i + 1);
        if (q < miss) { ln.short += miss - q; }
        note = 'Đã thêm điểm dừng thay thế ' + bin + ' · lô ' + lot + ' (' + q + ' ' + P(s.p).unit + ').';
      } else {
        ln.short += miss; o.escalated = { by: actor, ts: now(), p: s.p, miss };
        note = 'Đã chuyển Quản lý kho xử lý thiếu ' + miss + ' ' + P(s.p).unit + '.';
      }
      audit('Báo thiếu hàng', s.o, P(s.p).sku + ' tại ' + s.bin + ': thiếu ' + miss + '. ' + note);
      t.scan = {}; finishPickIfDone(t);
      return { note };
    });
  }
  function approveShortShip(id) {
    return tx('Duyệt giao thiếu', () => { need('outbound.create', 'duyệt giao thiếu'); const o = O(id); o.shortApproved = { by: actor, ts: now() }; audit('Duyệt giao thiếu', id); });
  }
  function packOrder(id, scanned, cartons) {
    return tx('Đóng gói', () => {
      need('pack.do', 'đóng gói'); const o = O(id);
      if ((scanned || '').trim().toUpperCase() !== id) fail('Mã vừa quét “' + (scanned || '') + '” không phải phiếu ' + id + '. Quét mã trên phiếu lấy hàng.');
      if (o.status !== 'Chờ đóng gói') fail('Phiếu đang ở trạng thái “' + o.status + '”, chưa thể đóng gói.');
      const bad = o.lines.filter(ln => ln.picked !== ln.base);
      if (bad.length && !o.shortApproved) fail('Số đã lấy chưa khớp: ' + bad.map(ln => P(ln.p).name + ' ' + ln.picked + '/' + ln.base).join('; ') + '. Chờ Quản lý kho duyệt giao thiếu.', { who: 'Quản lý kho' });
      const inPack = o.lines.reduce((s, ln) => s + ln.picked, 0), phys = buckets({ bin: 'DG-01', st: 'ALLOCATED', ref: id }).reduce((s, b) => s + b.q, 0);
      if (inPack !== phys) fail('Hàng tại khu đóng gói (' + phys + ') không khớp số đã lấy (' + inPack + ').');
      o.status = 'Chờ bàn giao'; o.pack = { by: actor, ts: now(), cartons: +cartons || 1 };
      audit('Đóng gói phiếu xuất', id);
    });
  }
  function handover(id, h) {
    return tx('Hoàn tất xuất kho', () => {
      need('handover.do', 'bàn giao vận chuyển'); const o = O(id);
      if (o.status === 'Hoàn tất') fail('Phiếu ' + id + ' đã hoàn tất xuất kho, không ghi nhận lần hai.');
      if (o.status !== 'Chờ bàn giao') fail('Phiếu đang ở trạng thái “' + o.status + '”, cần đóng gói trước khi bàn giao.');
      if (!h || !h.driver) fail('Nhập họ tên tài xế.');
      if (!h.signature) fail('Tài xế cần ký xác nhận.');
      buckets({ bin: 'DG-01', st: 'ALLOCATED', ref: id }).forEach(b => {
        post({ type: 'XUAT', doc: { t: 'PX', id }, p: b.p, lot: b.lot, qty: b.q, from: { bin: 'DG-01', st: 'ALLOCATED', ref: id }, to: null, note: 'Bàn giao cho ' + h.driver });
      });
      o.handover = { driver: h.driver, plate: h.plate || '', signature: h.signature, ts: now(), by: actor };
      o.status = 'Hoàn tất'; o.done = now();
      audit('Hoàn tất xuất kho', id, 'Tài xế ' + h.driver);
      return { dupMsg: 'Phiếu ' + id + ' đã hoàn tất xuất kho, không ghi nhận lần hai.' };
    }, { key: 'handover:' + id });
  }
  function cancelOrder(id, reason) {
    return tx('Hủy phiếu xuất', () => {
      need('order.cancel', 'hủy phiếu xuất'); const o = O(id);
      if (o.status === 'Hoàn tất') fail('Phiếu đã xuất kho. Dùng phiếu điều chỉnh/hoàn trả liên kết để sửa.');
      if (o.status === 'Đã hủy') fail('Phiếu đã hủy trước đó.');
      if (!reason) fail('Nhập lý do hủy.');
      buckets({ ref: id }).forEach(b => {
        if (b.bin === 'DG-01') return;
        post({ type: 'GIAI_PHONG', doc: { t: 'PX', id }, p: b.p, lot: b.lot, qty: b.q, from: { bin: b.bin, st: b.st, ref: id }, to: { bin: b.bin, st: 'AVAIL' }, note: 'Hủy phiếu: ' + reason });
      });
      const picked = buckets({ bin: 'DG-01', ref: id });
      let ret = null;
      if (picked.length) {
        const srcOf = (pid, lot) => { const m = S.mv.filter(x => x.type === 'LAY_HANG' && x.doc && x.doc.id === id && x.p === pid && x.lot === lot).pop(); return m ? m.from.bin : null; };
        const stops = picked.map((b, i) => ({ n: i + 1, o: id, p: b.p, lot: b.lot, bin: srcOf(b.p, b.lot), qty: b.q, status: 'Chờ trả' }));
        ret = nextId('NV');
        S.tasks.unshift({ id: ret, type: 'RETURN', status: 'Chờ thực hiện', assignee: (S.waves.find(w => w.id === o.wave) || {}).picker || 'u-lh', doc: { t: 'PX', id }, stops, created: now(), log: [] });
      }
      if (o.wave) { const wt = T(S.waves.find(w => w.id === o.wave).task); if (wt) { wt.stops.forEach(s => { if (s.o === id && s.status === 'Chờ lấy') s.status = 'Đã hủy'; }); finishPickIfDone(wt); } }
      o.status = 'Đã hủy'; o.cancel = { by: actor, ts: now(), reason, returnTask: ret };
      audit('Hủy phiếu xuất', id, reason + (ret ? ' · tạo nhiệm vụ trả kệ ' + ret : ''));
      return { ret };
    });
  }
  function confirmReturn(taskId, idx, binScan, itemScan) {
    return tx('Xác nhận trả về ô', () => {
      need('task.do'); const t = T(taskId), s = t.stops[idx];
      if (s.status !== 'Chờ trả') fail('Dòng này đã trả về ô.');
      if (!codeMatchesItem(itemScan, s.p, s.lot)) fail('Mã hàng không khớp. Quét SKU hoặc lô ' + s.lot + '.');
      const c = checkBin(s.bin, binScan); if (!c.ok) fail(c.msg);
      post({ type: 'TRA_KE', doc: t.doc, link: t.id, p: s.p, lot: s.lot, qty: s.qty, from: { bin: 'DG-01', st: 'ALLOCATED', ref: s.o }, to: { bin: s.bin, st: 'AVAIL' }, note: 'Trả hàng đã lấy của phiếu hủy' });
      s.status = 'Đã trả'; s.ts = now();
      if (!t.started) t.started = now(); t.status = t.stops.every(x => x.status === 'Đã trả') ? 'Hoàn tất' : 'Đang thực hiện'; if (t.status === 'Hoàn tất') t.done = now();
    }, { key: 'ret:' + taskId + ':' + idx });
  }

  /* ---------- bổ sung & chuyển ô ---------- */
  function replenSuggestions() {
    const out = [];
    S.bins.filter(b => b.home && b.min != null && !b.special).forEach(b => {
      const p = P(b.home);
      const cur = buckets({ bin: b.code, p: b.home, st: 'AVAIL' }).reduce((s, x) => s + x.q, 0);
      if (cur > b.min) return;
      const open = S.tasks.find(t => t.type === 'REPLEN' && t.to === b.code && t.status !== 'Hoàn tất' && t.status !== 'Đã hủy');
      const src = pickCandidates(b.home, b.code).filter(c => B(c.bin).level === 3 || !B(c.bin).home);
      const s0 = src[0];
      const u = binUse(b.code);
      const capQ = Math.floor(Math.min((b.maxVol - u.vol) / p.vol, (b.maxLoad - u.wt) / p.wt));
      const target = (b.maxQ || capQ) - cur;
      let qty = s0 ? Math.min(s0.q, capQ, Math.max(0, target)) : 0;
      if (qty > p.factor) qty = Math.floor(qty / p.factor) * p.factor;
      out.push({ bin: b.code, p: b.home, cur, min: b.min, src: s0 ? s0.bin : null, lot: s0 ? s0.lot : null, srcQty: s0 ? s0.q : 0, capQ, qty, open: open ? open.id : null });
    });
    return out;
  }
  function createReplen(binCode) {
    return tx('Tạo nhiệm vụ bổ sung', () => {
      need('replen.manage', 'tạo nhiệm vụ bổ sung');
      const s = replenSuggestions().find(x => x.bin === binCode);
      if (!s) fail('Ô ' + binCode + ' chưa xuống mức tối thiểu.');
      if (s.open) fail('Đã có nhiệm vụ bổ sung ' + s.open + ' đang mở cho ô này.');
      if (!s.src || !s.qty) fail('Không có ô dự trữ hợp lệ còn hàng ' + P(s.p).name + '.');
      const id = nextId('NV');
      S.tasks.unshift({ id, type: 'REPLEN', status: 'Chờ thực hiện', assignee: 'u-tn', doc: null, p: s.p, lot: s.lot, from: s.src, to: s.bin, qty: s.qty, created: now(), log: [] });
      audit('Tạo nhiệm vụ bổ sung', id, s.src + ' → ' + s.bin);
      return { id };
    });
  }
  function confirmTransfer(taskId, fromScan, itemScan, toScan) {
    return tx('Xác nhận chuyển ô', () => {
      need('task.do'); const t = T(taskId);
      if (t.status === 'Hoàn tất') fail('Nhiệm vụ đã hoàn tất.');
      let c = checkBin(t.from, fromScan); if (!c.ok) fail('Ô nguồn: ' + c.msg);
      if (!codeMatchesItem(itemScan, t.p, t.lot)) fail('Mã hàng không khớp. Quét SKU hoặc lô ' + t.lot + '.');
      c = checkBin(t.to, toScan); if (!c.ok) fail('Ô đích: ' + c.msg);
      const fz = frozenBins(); if (fz.has(t.from) || fz.has(t.to)) fail('Ô đang kiểm kê, chưa thể chuyển.');
      const avail = bget(t.p, t.lot, t.from, 'AVAIL');
      const qty = t.type === 'RESLOT' ? avail : Math.min(t.qty, avail);
      if (!qty) fail('Ô nguồn ' + t.from + ' không còn hàng khả dụng lô ' + t.lot + '.');
      const why = binCheck(t.to, t.p, qty, t.lot).filter(w => !(t.type === 'RESLOT' && w.startsWith('là ô lấy hàng cố định')));
      if (why.length) fail('Không thể chuyển vào ' + t.to + ': ' + why.join('; ') + '.');
      post({ type: t.type === 'REPLEN' ? 'BO_SUNG' : 'CHUYEN', doc: t.doc || { t: 'NV', id: t.id }, link: t.id, p: t.p, lot: t.lot, qty, from: { bin: t.from, st: 'AVAIL' }, to: { bin: t.to, st: 'AVAIL' } });
      if (t.type === 'RESLOT') { const ob = B(t.from), nb = B(t.to); if (ob.home === t.p) { nb.home = t.p; nb.min = ob.min; nb.maxQ = ob.maxQ; ob.home = null; ob.min = null; ob.maxQ = null; } }
      t.moved = qty; t.status = 'Hoàn tất'; t.started = t.started || now(); t.done = now();
      audit(t.type === 'REPLEN' ? 'Hoàn tất bổ sung hàng' : 'Hoàn tất chuyển vị trí', t.id, t.from + ' → ' + t.to + ': ' + qty);
    }, { key: 'xfer:' + taskId });
  }
  function reslotProposals() {
    const out = [];
    S.products.forEach(p => {
      const home = S.bins.find(b => b.home === p.id); if (!home) return;
      const d = distShip(home.code), dem = demandOf(p.id, 28);
      if (S.tasks.some(t => t.type === 'RESLOT' && t.p === p.id && t.status !== 'Hoàn tất')) return;
      const qty = buckets({ bin: home.code, p: p.id, st: 'AVAIL' }).reduce((s, x) => s + x.q, 0);
      const lot = (buckets({ bin: home.code, p: p.id, st: 'AVAIL' })[0] || {}).lot;
      if (!lot || buckets({ bin: home.code, p: p.id }).some(x => x.st !== 'AVAIL')) return;
      const free = S.bins.filter(b => !b.special && !b.home && b.level <= 2 && !Object.keys(binUse(b.code).items).length && !binCheck(b.code, p.id, qty, lot).length);
      if (p.abc === 'A' && d > 30) {
        const best = free.sort((a, b) => distShip(a.code) - distShip(b.code))[0];
        if (best && distShip(best.code) < d - 10) out.push({ key: p.id + '>' + best.code, p: p.id, from: home.code, to: best.code, lot, qty, reason: 'Hàng loại A (' + dem.lines + ' lượt xuất/4 tuần) đang ở xa cửa xuất ' + d + ' m', saving: Math.round((d - distShip(best.code)) * 2 * Math.max(dem.lines, 4) / 4) });
      }
      if (p.abc === 'C' && d < 25) {
        const far = free.filter(b => distShip(b.code) > 40).sort((a, b) => distShip(a.code) - distShip(b.code))[0];
        if (far) out.push({ key: p.id + '>' + far.code, p: p.id, from: home.code, to: far.code, lot, qty, reason: 'Hàng loại C chiếm ô gần cửa xuất (' + d + ' m), nên nhường cho hàng bán nhanh', saving: -Math.round((distShip(far.code) - d) * 2 * Math.max(dem.lines, 1) / 4), frees: home.code });
      }
    });
    return out;
  }
  function approveReslot(key) {
    return tx('Duyệt sắp xếp lại vị trí', () => {
      need('reslot.approve', 'duyệt sắp xếp lại vị trí');
      const pr = reslotProposals().find(x => x.key === key); if (!pr) fail('Đề xuất không còn hiệu lực.');
      const id = nextId('NV');
      S.tasks.unshift({ id, type: 'RESLOT', status: 'Chờ thực hiện', assignee: 'u-tn', doc: null, p: pr.p, lot: pr.lot, from: pr.from, to: pr.to, qty: pr.qty, reason: pr.reason, created: now(), log: [] });
      audit('Duyệt sắp xếp lại vị trí', id, P(pr.p).sku + ' ' + pr.from + ' → ' + pr.to);
      return { id };
    });
  }

  /* ---------- kiểm kê ---------- */
  const C = id => S.counts.find(c => c.id === id);
  function countScopeBins(type, value) {
    const storeBins = S.bins.filter(b => !b.special);
    if (type === 'bin') return storeBins.filter(b => b.code === value.trim().toUpperCase()).map(b => b.code);
    if (type === 'zone') return storeBins.filter(b => value === 'ALL' || b.aisle === value || (value === 'forward' && b.level <= 2) || (value === 'reserve' && b.level === 3)).map(b => b.code);
    if (type === 'sku') return [...new Set(buckets({ p: value }).map(b => b.bin))].filter(c => B(c) && !B(c).special);
    if (type === 'abc') return [...new Set(Object.values(S.bal).filter(b => P(b.p).abc === value).map(b => b.bin))].filter(c => B(c) && !B(c).special);
    return [];
  }
  function createCount(d) {
    return tx('Tạo phiên kiểm kê', () => {
      need('count.manage', 'tạo phiên kiểm kê');
      const bins = countScopeBins(d.type, d.value);
      if (!bins.length) fail('Phạm vi kiểm kê không có ô nào chứa hàng.');
      const fz = frozenBins(); const clash = bins.find(b => fz.has(b)); if (clash) fail('Ô ' + clash + ' đang thuộc một phiên kiểm kê khác.');
      if (!d.assignee) fail('Chọn người đếm.');
      const lines = [];
      bins.forEach(code => {
        const g = {};
        buckets({ bin: code }).forEach(b => { if (d.type === 'sku' && b.p !== d.value) return; if (d.type === 'abc' && P(b.p).abc !== d.value) return; const k = b.p + '|' + b.lot; g[k] = (g[k] || 0) + b.q; });
        Object.entries(g).forEach(([k, q]) => { const [p, lot] = k.split('|'); lines.push({ bin: code, p, lot, ref: q, counted: null, history: [], adj: null }); });
      });
      const id = nextId('KK');
      S.counts.unshift({ id, type: d.type, value: d.value, blind: !!d.blind, assignee: d.assignee, status: 'Đang đếm', bins: [...new Set(lines.map(l => l.bin))], lines, created: now(), by: actor });
      audit('Tạo phiên kiểm kê', id, d.type + ': ' + d.value + (d.blind ? ' (đếm mù)' : ''));
      return { id };
    });
  }
  function submitCount(id, idx, qty, reason, scans) {
    return tx('Gửi số đếm', () => {
      need('count.do', 'đếm kiểm kê'); const c = C(id), ln = c.lines[idx];
      if (c.status === 'Hoàn tất') fail('Phiên kiểm kê đã đóng.');
      if (ln.counted != null && !ln.recount) fail('Dòng này đã gửi số đếm, chờ quản lý xử lý.');
      if (scans) { const b = checkBin(ln.bin, scans.bin); if (!b.ok) fail(b.msg); if (!codeMatchesItem(scans.item, ln.p, ln.lot)) fail('Mã hàng/lô không khớp với dòng kiểm kê (' + P(ln.p).sku + ' · ' + ln.lot + ').'); }
      qty = Number(qty); if (!Number.isInteger(qty) || qty < 0) fail('Số lượng đếm phải là số nguyên ≥ 0.');
      const diff = qty - ln.ref;
      if (diff && !reason) fail('Có chênh lệch ' + (diff > 0 ? '+' : '') + diff + ': nhập lý do hoặc nguyên nhân dự kiến.');
      ln.counted = qty; ln.recount = false; ln.history.push({ qty, by: actor, ts: now(), reason: reason || '' });
      if (diff) {
        const aid = nextId('DC');
        S.adjs.unshift({ id: aid, src: 'KK', count: id, idx, p: ln.p, lot: ln.lot, bin: ln.bin, ref: ln.ref, counted: qty, delta: diff, reason, status: 'Chờ duyệt', by: actor, ts: now() });
        ln.adj = aid;
      }
      refreshCount(c);
      audit('Gửi số đếm', id, ln.bin + ' ' + P(ln.p).sku + ': ' + qty + ' (sổ ' + ln.ref + ')');
    });
  }
  function refreshCount(c) {
    const allCounted = c.lines.every(l => l.counted != null && !l.recount);
    const pending = S.adjs.some(a => a.count === c.id && a.status === 'Chờ duyệt');
    if (allCounted && !pending) { c.status = 'Hoàn tất'; c.done = now(); c.lines.forEach(l => { const p = P(l.p); p.lastCounted = now(); }); }
    else if (allCounted) c.status = 'Chờ duyệt'; else c.status = 'Đang đếm';
  }
  function createManualAdj(d) {
    return tx('Tạo yêu cầu điều chỉnh', () => {
      need('count.manage', 'tạo yêu cầu điều chỉnh');
      const delta = Number(d.delta); if (!Number.isInteger(delta) || !delta) fail('Chênh lệch phải là số nguyên khác 0.');
      if (!d.reason) fail('Nhập lý do điều chỉnh.');
      if (!B(d.bin)) fail('Ô không hợp lệ.');
      const aid = nextId('DC');
      S.adjs.unshift({ id: aid, src: 'TC', link: d.link || '', p: d.p, lot: d.lot, bin: d.bin, ref: bget(d.p, d.lot, d.bin, d.st || 'AVAIL'), counted: null, delta, st: d.st || 'AVAIL', reason: d.reason, status: 'Chờ duyệt', by: actor, ts: now() });
      audit('Tạo yêu cầu điều chỉnh', aid, (d.link ? 'liên kết ' + d.link + ' · ' : '') + d.reason);
      return { id: aid };
    });
  }
  function approveAdj(aid) {
    return tx('Duyệt điều chỉnh tồn', () => {
      need('adjust.approve', 'duyệt điều chỉnh tồn kho'); const a = S.adjs.find(x => x.id === aid);
      if (a.status !== 'Chờ duyệt') fail('Yêu cầu ' + aid + ' đã được xử lý (' + a.status + ').');
      if (a.by === actor) fail('Người lập không được tự duyệt yêu cầu của mình.');
      const st = a.st || 'AVAIL';
      if (a.delta < 0) post({ type: 'DIEU_CHINH', doc: { t: 'DC', id: aid }, link: a.count || a.link, p: a.p, lot: a.lot, qty: -a.delta, from: { bin: a.bin, st }, to: null, note: a.reason });
      else post({ type: 'DIEU_CHINH', doc: { t: 'DC', id: aid }, link: a.count || a.link, p: a.p, lot: a.lot, qty: a.delta, from: null, to: { bin: a.bin, st }, note: a.reason });
      a.status = 'Đã duyệt'; a.decidedBy = actor; a.decided = now();
      if (a.count) refreshCount(C(a.count));
      audit('Duyệt điều chỉnh tồn', aid, P(a.p).sku + ' ' + a.bin + ': ' + (a.delta > 0 ? '+' : '') + a.delta);
      return { dupMsg: 'Điều chỉnh ' + aid + ' đã được ghi sổ.' };
    }, { key: 'adj:' + aid });
  }
  function rejectAdj(aid, note) {
    return tx('Từ chối điều chỉnh', () => {
      need('adjust.approve', 'từ chối điều chỉnh'); const a = S.adjs.find(x => x.id === aid);
      if (a.status !== 'Chờ duyệt') fail('Yêu cầu đã được xử lý.');
      a.status = 'Từ chối'; a.decidedBy = actor; a.decided = now(); a.rejectNote = note || 'Yêu cầu đếm lại';
      if (a.count) { const c = C(a.count), ln = c.lines[a.idx]; ln.recount = true; ln.adj = null; c.status = 'Đang đếm'; }
      audit('Từ chối điều chỉnh, yêu cầu đếm lại', aid, a.rejectNote);
    });
  }

  /* ---------- danh mục, người dùng ---------- */
  function saveProduct(d) {
    return tx('Lưu hàng hóa', () => {
      need('master.edit', 'sửa danh mục hàng hóa');
      if (!d.sku || !d.name) fail('Nhập SKU và tên hàng.');
      const ex = S.products.find(p => p.sku === d.sku && p.id !== d.id); if (ex) fail('SKU ' + d.sku + ' đã tồn tại.');
      if (d.id) { const p = P(d.id); const before = JSON.stringify(p); Object.assign(p, d); audit('Sửa hàng hóa', p.sku, before.length + ' → cập nhật'); }
      else { d.id = 'p' + (S.products.length + 1) + '-' + now(); S.products.push(d); audit('Thêm hàng hóa', d.sku); }
      return { id: d.id };
    });
  }
  function setBin(code, d) {
    return tx('Cập nhật ô kệ', () => {
      need('master.edit', 'cập nhật ô kệ'); const b = B(code);
      if ('locked' in d && d.locked !== b.locked) audit(d.locked ? 'Khóa ô kệ' : 'Mở khóa ô kệ', code, d.lockReason || '');
      Object.assign(b, d);
    });
  }
  function saveUser(d) {
    return tx('Lưu tài khoản', () => {
      need('users.manage', 'quản lý tài khoản');
      if (d.id) { const u = U(d.id); if (d.role && d.role !== u.role) audit('Đổi vai trò', u.username, ROLES[u.role] + ' → ' + ROLES[d.role]); if ('locked' in d && d.locked !== u.locked) { if (u.id === actor) fail('Không thể tự khóa tài khoản đang đăng nhập.'); audit(d.locked ? 'Khóa tài khoản' : 'Mở khóa tài khoản', u.username); } Object.assign(u, d); }
      else { if (!d.username || !d.name) fail('Nhập tên đăng nhập và họ tên.'); if (S.users.some(u => u.username === d.username)) fail('Tên đăng nhập đã tồn tại.'); d.id = 'u-' + d.username; d.pass = d.pass || 'minhphat'; d.locked = false; S.users.push(d); audit('Tạo tài khoản', d.username, ROLES[d.role]); }
    });
  }
  function setPerm(role, perm, on) {
    return tx('Cấu hình quyền', () => {
      need('users.manage', 'cấu hình phân quyền');
      if (role === 'QTHT' && perm === 'users.manage' && !on) fail('Không thể gỡ quyền quản trị khỏi vai trò Quản trị hệ thống.');
      const l = S.perms[role]; const i = l.indexOf(perm);
      if (on && i < 0) l.push(perm); if (!on && i >= 0) l.splice(i, 1);
      audit(on ? 'Cấp quyền' : 'Gỡ quyền', ROLES[role], PERMS[perm]);
    });
  }
  function setSetting(d) {
    return tx('Lưu ngưỡng cảnh báo', () => { need('master.edit', 'đổi ngưỡng cảnh báo'); if (!(d.nearExpiryDays > 0)) fail('Ngưỡng cận hạn phải lớn hơn 0.'); if (!(d.varianceThreshold >= 0)) fail('Ngưỡng sai lệch không hợp lệ.'); audit('Đổi ngưỡng cảnh báo', 'Cài đặt', JSON.stringify(d)); Object.assign(S.settings, d); });
  }
  function reassignTask(taskId, uid) {
    return tx('Giao nhiệm vụ', () => { need('task.assign', 'giao nhiệm vụ'); const t = T(taskId); if (t.status === 'Hoàn tất') fail('Nhiệm vụ đã hoàn tất.'); audit('Giao lại nhiệm vụ', taskId, U(t.assignee).name + ' → ' + U(uid).name); t.assignee = uid; if (t.type === 'PICK') S.waves.find(w => w.id === t.doc.id).picker = uid; });
  }
  function login(username, pass) {
    const u = S.users.find(x => x.username === (username || '').trim().toLowerCase());
    if (!u || u.pass !== pass) { S.audit.push({ id: S.audit.length + 1, ts: now(), user: 'system', action: 'Đăng nhập thất bại', target: username, detail: '' }); save(); return { ok: false, msg: 'Sai tên đăng nhập hoặc mật khẩu.' }; }
    if (u.locked) return { ok: false, msg: 'Tài khoản ' + u.username + ' đang bị khóa. Liên hệ Quản trị hệ thống.' };
    actor = u.id; audit('Đăng nhập', u.username); S.rev++; save();
    return { ok: true, user: u };
  }
  function logout() { if (actor) { audit('Đăng xuất', U(actor).username); save(); } actor = null; }

  /* ---------- cảnh báo ---------- */
  function alerts() {
    const out = [], st = S.settings;
    S.products.forEach(p => {
      const s = stockOf(p.id);
      if (s.AVAIL <= p.safety) {
        const inbound = S.receipts.find(r => r.status !== 'Hoàn tất' && r.status !== 'Nháp' && r.lines.some(l => l.p === p.id));
        out.push({ key: 'low-' + p.id, type: 'Tồn khả dụng dưới mức an toàn', sev: s.AVAIL === 0 ? 'red' : 'amber', obj: p.name, objCode: p.sku, value: s.AVAIL + ' ' + p.unit, threshold: '≤ ' + p.safety + ' ' + p.unit, owner: 'Quản lý kho', act: inbound ? { label: 'Xem phiếu nhập ' + inbound.id, go: 'phieu-nhap--' + inbound.id } : { label: 'Xem tồn kho', go: 'ton-kho--' + p.sku } });
      }
      if (s.physical > p.max) out.push({ key: 'max-' + p.id, type: 'Tồn vượt mức tối đa', sev: 'amber', obj: p.name, objCode: p.sku, value: s.physical + ' ' + p.unit, threshold: '> ' + p.max + ' ' + p.unit, owner: 'Quản lý kho', act: { label: 'Xem tồn kho', go: 'ton-kho--' + p.sku } });
    });
    const lotQ = {};
    Object.values(S.bal).forEach(b => { if (b.st === 'DAMAGED') return; lotQ[b.lot] = (lotQ[b.lot] || 0) + b.q; });
    Object.entries(lotQ).forEach(([lot, q]) => {
      const l = lotOf(lot); if (!l || !l.exp) return; const d = daysUntil(l.exp), p = P(l.p);
      if (d < 0) out.push({ key: 'exp-' + lot, type: 'Lô đã hết hạn', sev: 'red', obj: p.name + ' · lô ' + lot, objCode: lot, value: 'Hết hạn ' + (-d) + ' ngày', threshold: 'HSD ' + l.exp.split('-').reverse().join('/'), owner: 'Quản lý kho', act: { label: 'Xem lô hàng', go: 'lo-hang--' + lot } });
      else if (d <= st.nearExpiryDays) out.push({ key: 'near-' + lot, type: 'Lô cận hạn', sev: d <= 14 ? 'red' : 'amber', obj: p.name + ' · lô ' + lot, objCode: lot, value: 'Còn ' + d + ' ngày · ' + q + ' ' + p.unit, threshold: '≤ ' + st.nearExpiryDays + ' ngày', owner: 'Quản lý kho', act: { label: 'Xem lô hàng', go: 'lo-hang--' + lot } });
    });
    S.bins.filter(b => !b.special).forEach(b => {
      const u = binUse(b.code);
      if (u.pct >= 0.95 || u.wpct >= 0.95) out.push({ key: 'cap-' + b.code, type: 'Nguy cơ quá tải ô kệ', sev: u.pct > 1 || u.wpct > 1 ? 'red' : 'amber', obj: 'Ô ' + b.code, objCode: b.code, value: Math.round(u.pct * 100) + '% thể tích · ' + Math.round(u.wpct * 100) + '% tải', threshold: '≥ 95%', owner: 'Quản lý kho', act: { label: 'Xem ô kệ', go: 'o-ke--' + b.code } });
      Object.keys(u.items).forEach(pid => { const p = P(pid); if (p.temp !== b.temp) out.push({ key: 'temp-' + b.code + pid, type: 'Nhiệt độ bảo quản không phù hợp', sev: 'red', obj: p.name + ' tại ' + b.code, objCode: b.code, value: 'Ô ' + b.temp.toLowerCase(), threshold: 'Yêu cầu ' + p.temp.toLowerCase(), owner: 'Quản lý kho', act: { label: 'Xem ô kệ', go: 'o-ke--' + b.code } }); });
      if (b.needCount) out.push({ key: 'nc-' + b.code, type: 'Thiếu hàng khi lấy — cần kiểm kê ô', sev: 'amber', obj: 'Ô ' + b.code + ' · ' + P(b.needCount.p).name, objCode: b.code, value: 'Thiếu ' + b.needCount.miss + ' ' + P(b.needCount.p).unit, threshold: 'Tồn sổ ≠ thực tế', owner: 'Quản lý kho', act: { label: 'Tạo phiên kiểm kê', go: 'kiem-ke--new-' + b.code } });
    });
    replenSuggestions().forEach(r => { const p = P(r.p); out.push({ key: 'rep-' + r.bin, type: 'Ô lấy hàng xuống mức tối thiểu', sev: r.cur === 0 ? 'red' : 'amber', obj: p.name + ' tại ' + r.bin, objCode: r.bin, value: r.cur + ' ' + p.unit, threshold: '≤ ' + r.min + ' ' + p.unit, owner: 'Quản lý kho', act: r.open ? { label: 'Xem nhiệm vụ ' + r.open, go: 'nhiem-vu--' + r.open } : r.src ? { label: 'Tạo nhiệm vụ bổ sung', act: 'replen', arg: r.bin } : { label: 'Không có hàng dự trữ — xem tồn kho', go: 'ton-kho--' + p.sku } }); });
    S.adjs.filter(a => a.status === 'Chờ duyệt').forEach(a => {
      const rate = a.ref ? Math.abs(a.delta) / a.ref * 100 : 100;
      if (rate >= st.varianceThreshold) out.push({ key: 'var-' + a.id, type: 'Sai lệch kiểm kê vượt ngưỡng', sev: 'amber', obj: P(a.p).name + ' tại ' + a.bin, objCode: a.id, value: (a.delta > 0 ? '+' : '') + a.delta + ' (' + fmt1(rate) + '%)', threshold: '≥ ' + st.varianceThreshold + '%', owner: 'Quản lý kho', act: { label: 'Duyệt ' + a.id, go: 'kiem-ke' + (a.count ? '--' + a.count : '') } });
    });
    S.orders.filter(o => o.escalated && !o.shortApproved && o.status !== 'Đã hủy' && o.status !== 'Hoàn tất').forEach(o => out.push({ key: 'esc-' + o.id, type: 'Thiếu hàng khi lấy — chờ quyết định', sev: 'red', obj: 'Phiếu ' + o.id, objCode: o.id, value: 'Thiếu ' + o.escalated.miss + ' ' + P(o.escalated.p).unit, threshold: 'Đủ theo phiếu', owner: 'Quản lý kho', act: { label: 'Xem phiếu xuất', go: 'phieu-xuat--' + o.id } }));
    return out;
  }

  /* ---------- báo cáo ---------- */
  function reportNXT(from, to) {
    const t0 = dayStart(from), t1 = dayStart(to) + DAY;
    return S.products.map(p => {
      let open = 0, rec = 0, iss = 0, adj = 0, xfer = 0;
      S.mv.forEach(m => {
        if (m.p !== p.id || m.ts >= t1) return; const e = whEffect(m);
        if (m.ts < t0) { open += e; return; }
        if (m.type === 'NHAP' || m.type === 'MO_DAU') rec += m.qty; else if (m.type === 'XUAT') iss += m.qty; else if (m.type === 'DIEU_CHINH') adj += e; else xfer += e;
      });
      return { p, open, rec, iss, adj, xfer, close: open + rec - iss + adj, cost: p.cost };
    });
  }
  function reportFill() {
    const bins = S.bins.filter(b => !b.special && !b.locked);
    let used = 0, cap = 0; const byAisle = {};
    bins.forEach(b => { const u = binUse(b.code); used += u.vol; cap += b.maxVol; const a = byAisle[b.aisle] = byAisle[b.aisle] || { used: 0, cap: 0, bins: 0, occ: 0 }; a.used += u.vol; a.cap += b.maxVol; a.bins++; if (u.vol > 0) a.occ++; });
    return { used, cap, rate: cap ? used / cap : 0, byAisle, locked: S.bins.filter(b => b.locked).length, bins: bins.length };
  }
  function reportProductivity(from, to, unit) {
    const t0 = dayStart(from), t1 = dayStart(to) + DAY; const rows = {};
    S.tasks.filter(t => t.type === 'PICK' && t.status === 'Hoàn tất' && t.done >= t0 && t.done < t1 && t.started).forEach(t => {
      const r = rows[t.assignee] = rows[t.assignee] || { user: t.assignee, units: 0, lines: 0, ms: 0, tasks: 0 };
      t.stops.forEach(s => { if (s.picked) { r.units += s.picked; r.lines++; } });
      r.ms += t.done - t.started; r.tasks++;
    });
    return Object.values(rows).map(r => ({ ...r, hours: r.ms / 3600e3, rate: r.ms ? (unit === 'lines' ? r.lines : r.units) / (r.ms / 3600e3) : null }));
  }
  function reportTurnover(from, to) {
    const rows = reportNXT(from, to); let cogs = 0, openV = 0, closeV = 0;
    rows.forEach(r => { cogs += r.iss * r.cost; openV += r.open * r.cost; closeV += r.close * r.cost; });
    const avg = (openV + closeV) / 2;
    return { cogs, openV, closeV, avg, turnover: avg > 0 && cogs > 0 ? cogs / avg : null, rows: rows.map(r => { const a = (r.open + r.close) / 2 * r.cost; return { ...r, cogs: r.iss * r.cost, avg: a, turn: a > 0 && r.iss ? r.iss * r.cost / a : null }; }) };
  }
  function reportExpiry(days) {
    const out = [];
    Object.values(S.bal).forEach(b => { const l = lotOf(b.lot); if (!l || !l.exp) return; const d = daysUntil(l.exp); if (d <= days) out.push({ ...b, exp: l.exp, days: d, value: b.q * P(b.p).cost }); });
    return out.sort((a, b) => a.days - b.days);
  }
  function reportVariance(from, to) {
    const t0 = dayStart(from), t1 = dayStart(to) + DAY; let counted = 0, disc = 0; const rows = [];
    S.counts.forEach(c => c.lines.forEach(l => { const h = l.history[l.history.length - 1]; if (!h || h.ts < t0 || h.ts >= t1) return; counted++; if (h.qty !== l.ref) disc++; rows.push({ count: c.id, ...l, last: h }); }));
    const approved = S.adjs.filter(a => a.status === 'Đã duyệt' && a.decided >= t0 && a.decided < t1);
    return { counted, disc, rate: counted ? disc / counted : null, approvedQty: approved.reduce((s, a) => s + a.delta, 0), approvedAbs: approved.reduce((s, a) => s + Math.abs(a.delta), 0), approved, rows };
  }
  function trend(days) {
    const out = []; const t = today();
    for (let i = days - 1; i >= 0; i--) { const k = addDays(t, -i); out.push({ day: k, in: 0, out: 0 }); }
    const idx = Object.fromEntries(out.map((x, i) => [x.day, i]));
    S.mv.forEach(m => { const k = dayKey(m.ts); if (!(k in idx)) return; if (m.type === 'NHAP') out[idx[k]].in += m.qty; if (m.type === 'XUAT') out[idx[k]].out += m.qty; });
    return out;
  }
  function trace(code) {
    code = (code || '').trim().toUpperCase();
    if (!code) return { kind: 'none' };
    if (B(code)) return { kind: 'bin', code };
    if (R(code)) return { kind: 'receipt', code };
    if (O(code)) return { kind: 'order', code };
    if (T(code)) return { kind: 'task', code };
    if (S.waves.find(w => w.id === code)) return { kind: 'wave', code };
    if (C(code)) return { kind: 'count', code };
    if (S.adjs.find(a => a.id === code)) return { kind: 'adj', code };
    if (lotOf(code)) return { kind: 'lot', code };
    const p = pBySku(code) || S.products.find(x => x.barcode === code);
    if (p) return { kind: 'product', code: p.sku };
    return { kind: 'unknown', code };
  }

  /* ---------- DỮ LIỆU DEMO ---------- */
  function seed() {
    const t0 = Date.now();
    S = { v: 1, rev: 1, seededAt: t0, seq: {}, idem: {}, lots: [], bal: {}, mv: [], receipts: [], orders: [], waves: [], tasks: [], counts: [], adjs: [], audit: [], pos: [], settings: { nearExpiryDays: 30, varianceThreshold: 1, cart: { kg: 350, l: 900 }, abcFreq: { A: 7, B: 30, C: 90 } } };
    S.perms = JSON.parse(JSON.stringify(ROLE_PERMS));
    S.users = [
      { id: 'u-admin', username: 'quantri', pass: 'minhphat', name: 'Võ Văn Tài Nguyên', role: 'QTHT', locked: false },
      { id: 'u-ql', username: 'quanly', pass: 'minhphat', name: 'Phạm Đình Chương', role: 'QLK', locked: false },
      { id: 'u-tn', username: 'tiepnhan', pass: 'minhphat', name: 'Ngô Hoàng Thiện', role: 'NVTN', locked: false },
      { id: 'u-lh', username: 'layhang', pass: 'minhphat', name: 'Tài Cẩm Vĩ', role: 'NVLH', locked: false },
      { id: 'u-lh2', username: 'layhang2', pass: 'minhphat', name: 'Nguyễn Trung Tín', role: 'NVLH', locked: false },
      { id: 'u-kt', username: 'ketoan', pass: 'minhphat', name: 'Chu Minh Nghĩa', role: 'KT', locked: false },
      { id: 'u-tn2', username: 'tiepnhan2', pass: 'minhphat', name: 'Huỳnh Gia Khang', role: 'NVTN', locked: true }
    ];
    S.categories = ['Nước uống', 'Đồ uống', 'Thực phẩm đóng gói', 'Hàng gia dụng'];
    S.suppliers = [
      { id: 's1', code: 'NCC-SM', name: 'Công ty TNHH Nước uống Suối Mát', phone: '028 3811 2468', addr: 'KCN Tân Tạo, Bình Tân' },
      { id: 's2', code: 'NCC-PN', name: 'Công ty CP Đồ uống Phương Nam', phone: '028 3756 1122', addr: 'KCN Vĩnh Lộc, Bình Chánh' },
      { id: 's3', code: 'NCC-SGX', name: 'Công ty CP Thực phẩm Sài Gòn Xanh', phone: '028 3620 7788', addr: 'Quận 12, TP.HCM' },
      { id: 's4', code: 'NCC-HS', name: 'Công ty TNHH Hóa mỹ phẩm Hoa Sen', phone: '0274 3555 901', addr: 'Thuận An, Bình Dương' }
    ];
    S.customers = [
      { id: 'c1', code: 'KH-HB3', name: 'Siêu thị Hòa Bình Quận 3', addr: '125 Nguyễn Đình Chiểu, P. Võ Thị Sáu, Q.3' },
      { id: 'c2', code: 'KH-SV01', name: 'Cửa hàng tiện lợi Sao Việt – Nguyễn Trãi', addr: '402 Nguyễn Trãi, P.8, Q.5' },
      { id: 'c3', code: 'KH-PTH', name: 'Siêu thị Phú Thọ Hòa', addr: '88 Phú Thọ Hòa, Tân Phú' },
      { id: 'c4', code: 'KH-MC24', name: 'Chuỗi tiện lợi 24h Minh Châu – Thủ Đức', addr: '15 Võ Văn Ngân, Thủ Đức' },
      { id: 'c5', code: 'KH-AK', name: 'Tạp hóa An Khang', addr: '27 Lê Văn Sỹ, Phú Nhuận' },
      { id: 'c6', code: 'KH-GV', name: 'Siêu thị mini Gia Việt – Gò Vấp', addr: '310 Quang Trung, Gò Vấp' }
    ];
    const pr = (id, sku, name, cat, unit, pack, factor, vol, wt, temp, expReq, policy, safety, max, cost, abc, fragile, barcode, dims, sup) =>
      ({ id, sku, name, cat, unit, pack, factor, vol, wt, temp, lotReq: true, expReq, policy, safety, max, cost, abc, fragile, barcode, dims, supplier: sup, lastCounted: t0 - (abc === 'A' ? 9 : 20) * DAY });
    S.products = [
      pr('p1', 'MP-NS500', 'Nước suối 500 ml', 'Nước uống', 'chai', 'thùng', 24, 1.0, 0.53, 'Thường', true, 'FEFO', 96, 2400, 4200, 'A', false, '8936100500017', '40×27×22 cm/thùng', 's1'),
      pr('p2', 'MP-NS1500', 'Nước suối 1,5 lít', 'Nước uống', 'chai', 'thùng', 12, 2.6, 1.56, 'Thường', true, 'FEFO', 72, 2500, 8500, 'A', false, '8936100500024', '36×27×33 cm/thùng', 's1'),
      pr('p3', 'MP-TC350', 'Trà chanh đóng chai 350 ml', 'Đồ uống', 'chai', 'thùng', 24, 0.55, 0.38, 'Thường', true, 'FEFO', 120, 1500, 7000, 'A', false, '8936100500031', '38×25×20 cm/thùng', 's2'),
      pr('p4', 'MP-NNG330', 'Nước ngọt có ga lon 330 ml', 'Đồ uống', 'lon', 'thùng', 24, 0.45, 0.35, 'Thường', true, 'FEFO', 144, 8000, 7800, 'A', false, '8936100500048', '40×27×12 cm/thùng', 's2'),
      pr('p5', 'MP-CF235', 'Cà phê sữa lon 235 ml', 'Đồ uống', 'lon', 'thùng', 24, 0.35, 0.27, 'Thường', true, 'FEFO', 96, 1500, 9500, 'B', false, '8936100500055', '32×22×12 cm/thùng', 's2'),
      pr('p6', 'MP-SCU180', 'Sữa chua uống 180 ml', 'Đồ uống', 'chai', 'thùng', 48, 0.25, 0.2, 'Mát', true, 'FEFO', 96, 800, 6500, 'B', false, '8936100500062', '42×28×18 cm/thùng', 's3'),
      pr('p7', 'MP-MG75', 'Mì gói tôm chua cay 75 g', 'Thực phẩm đóng gói', 'gói', 'thùng', 30, 0.55, 0.085, 'Thường', true, 'FEFO', 150, 12000, 3600, 'A', false, '8936100500079', '48×32×25 cm/thùng', 's3'),
      pr('p8', 'MP-BQ200', 'Bánh quy bơ 200 g', 'Thực phẩm đóng gói', 'hộp', 'thùng', 20, 0.9, 0.23, 'Thường', true, 'FEFO', 40, 600, 32000, 'B', true, '8936100500086', '45×30×30 cm/thùng', 's3'),
      pr('p9', 'MP-SN150', 'Snack khoai tây 150 g', 'Thực phẩm đóng gói', 'gói', 'thùng', 24, 1.5, 0.16, 'Thường', true, 'FEFO', 48, 600, 18000, 'B', true, '8936100500093', '50×40×36 cm/thùng', 's3'),
      pr('p10', 'MP-DA1L', 'Dầu ăn 1 lít', 'Thực phẩm đóng gói', 'chai', 'thùng', 12, 1.25, 0.95, 'Thường', true, 'FEFO', 48, 900, 42000, 'B', false, '8936100500109', '33×25×30 cm/thùng', 's3'),
      pr('p11', 'MP-NM500', 'Nước mắm 500 ml chai thủy tinh', 'Thực phẩm đóng gói', 'chai', 'thùng', 12, 0.7, 0.85, 'Thường', true, 'FEFO', 36, 600, 28000, 'C', true, '8936100500116', '30×23×28 cm/thùng', 's3'),
      pr('p12', 'MP-BTV200', 'Bơ thực vật 200 g', 'Thực phẩm đóng gói', 'hộp', 'thùng', 36, 0.3, 0.21, 'Mát', true, 'FEFO', 36, 500, 24000, 'C', false, '8936100500123', '36×24×18 cm/thùng', 's3'),
      pr('p13', 'MP-NRC750', 'Nước rửa chén 750 ml', 'Hàng gia dụng', 'chai', 'thùng', 12, 0.95, 0.8, 'Thường', false, 'FIFO', 48, 2500, 26000, 'B', false, '8936100500130', '32×24×28 cm/thùng', 's4'),
      pr('p14', 'MP-GV10', 'Giấy vệ sinh 10 cuộn', 'Hàng gia dụng', 'lốc', 'bao', 6, 12, 1.1, 'Thường', false, 'FIFO', 30, 1500, 52000, 'C', false, '8936100500147', '60×40×50 cm/bao', 's4'),
      pr('p15', 'MP-KDR180', 'Kem đánh răng 180 g', 'Hàng gia dụng', 'tuýp', 'thùng', 72, 0.3, 0.2, 'Thường', false, 'FIFO', 72, 1000, 29000, 'C', false, '8936100500154', '40×30×25 cm/thùng', 's4'),
      pr('p16', 'MP-BG3', 'Bột giặt 3 kg', 'Hàng gia dụng', 'túi', 'thùng', 4, 4.5, 3.05, 'Thường', false, 'FIFO', 24, 200, 115000, 'B', false, '8936100500161', '45×30×35 cm/thùng', 's4'),
      pr('p17', 'MP-KHT180', 'Khăn giấy hộp 180 tờ', 'Hàng gia dụng', 'hộp', 'thùng', 30, 1.3, 0.25, 'Thường', false, 'FIFO', 60, 8000, 21000, 'C', false, '8936100500178', '55×40×35 cm/thùng', 's4'),
      pr('p18', 'MP-NTL250', 'Nước tăng lực lon 250 ml', 'Đồ uống', 'lon', 'thùng', 24, 0.38, 0.29, 'Thường', true, 'FEFO', 96, 1500, 10500, 'A', false, '8936100500185', '35×24×12 cm/thùng', 's2')
    ];
    S.products.forEach(p => { if (!p.expReq) p.lotReq = true; });
    // ô kệ
    S.bins = [];
    AISLES.forEach(a => { for (let r = 1; r <= RACKS; r++) for (let l = 1; l <= LEVELS; l++) {
      const code = a + '-' + String(r).padStart(2, '0') + '-' + String(l).padStart(2, '0') + '-01';
      S.bins.push({ code, aisle: a, rack: r, level: l, slot: 1, zone: l <= 2 ? 'forward' : 'reserve', temp: a === 'D' && r >= 8 ? 'Mát' : 'Thường', maxVol: 1200, maxLoad: l === 1 ? 800 : l === 2 ? 500 : 400, locked: false, home: null, min: null, maxQ: null });
    } });
    Object.entries(SPECIAL).forEach(([code, v]) => S.bins.push({ code, special: true, zone: v.zone, name: v.name, temp: 'Thường', maxVol: 99999, maxLoad: 99999 }));
    const home = (code, p, min, maxQ) => Object.assign(B(code), { home: p, min, maxQ });
    home('A-01-01-01', 'p2', 60, 420); home('A-01-02-01', 'p3', 48, 720); home('A-02-01-01', 'p1', 48, 1000); home('A-02-02-01', 'p4', 96, 1200);
    home('A-03-01-01', 'p10', 36, 480); home('A-03-02-01', 'p5', 72, 960); home('B-01-01-01', 'p15', 72, 1440); home('B-02-01-01', 'p7', 120, 1500);
    home('B-03-01-01', 'p9', 24, 400); home('B-04-01-01', 'p8', 20, 300); home('B-05-01-01', 'p11', 24, 360); home('C-01-01-01', 'p14', 20, 100);
    home('C-02-01-01', 'p13', 48, 480); home('C-03-01-01', 'p16', 24, 150); home('C-04-01-01', 'p17', 60, 600); home('C-09-01-01', 'p18', 72, 960);
    home('D-08-01-01', 'p6', 96, 1200); home('D-08-02-01', 'p12', 36, 400);
    Object.assign(B('C-10-01-01'), { locked: true, lockReason: 'Bảo trì thanh đỡ kệ' });
    Object.assign(B('D-02-03-01'), { locked: true, lockReason: 'Chờ sửa đèn chiếu sáng' });
    // lô và tồn đầu kỳ
    const TD = today(), d = n => addDays(TD, n);
    const lots = [
      ['NS15-2609', 'p2', d(230), -60, 's1'], ['NS15-2610', 'p2', d(260), -35, 's1'], ['TC-2609', 'p3', d(150), -50, 's2'], ['NNG-2609', 'p4', d(200), -55, 's2'], ['NNG-2610', 'p4', d(240), -40, 's2'],
      ['CF-2609', 'p5', d(180), -52, 's2'], ['SCU-2610', 'p6', d(12), -30, 's3'], ['SCU-2611', 'p6', d(40), -20, 's3'], ['MG-2609', 'p7', d(120), -50, 's3'], ['MG-2610', 'p7', d(150), -38, 's3'],
      ['BQ-2609', 'p8', d(170), -48, 's3'], ['SN-2610', 'p9', d(95), -36, 's3'], ['DA-2609', 'p10', d(320), -58, 's3'], ['NM-2609', 'p11', d(500), -57, 's3'], ['BTV-2610', 'p12', d(75), -33, 's3'], ['BTV-2611', 'p12', d(110), -22, 's3'],
      ['NRC-2609', 'p13', '', -56, 's4'], ['GV-2609', 'p14', '', -54, 's4'], ['KDR-2608', 'p15', '', -80, 's4'], ['BG-2609', 'p16', '', -53, 's4'], ['BG-2610', 'p16', '', -41, 's4'], ['KHT-2609', 'p17', '', -51, 's4'], ['NTL-2610', 'p18', d(210), -39, 's2'],
      ['GV-2610', 'p14', '', -25, 's4'], ['KHT-2610', 'p17', '', -24, 's4'], ['MG-2611', 'p7', d(180), -23, 's3'], ['NS15-2611', 'p2', d(290), -22, 's1'], ['NRC-2610', 'p13', '', -26, 's4'], ['NNG-2611', 'p4', d(270), -21, 's2']
    ];
    lots.forEach(([code, p, exp, rc, sup]) => S.lots.push({ code, p, exp, rcv: dayStart(d(rc)) + 9 * 3600e3, supplier: sup, receipt: null }));
    const opening = [
      ['A-01-01-01', 'NS15-2609', 300], ['A-02-03-01', 'NS15-2610', 240], ['A-01-02-01', 'TC-2609', 30], ['A-01-03-01', 'TC-2609', 480], ['A-02-02-01', 'NNG-2609', 480], ['A-03-03-01', 'NNG-2610', 720],
      ['A-03-02-01', 'CF-2609', 360], ['A-05-03-01', 'CF-2609', 480], ['D-09-01-01', 'SCU-2610', 96], ['D-08-01-01', 'SCU-2611', 288], ['B-02-01-01', 'MG-2609', 600], ['B-02-03-01', 'MG-2610', 900],
      ['B-04-01-01', 'BQ-2609', 60], ['B-04-03-01', 'BQ-2609', 200], ['B-03-01-01', 'SN-2610', 40], ['A-03-01-01', 'DA-2609', 240], ['A-04-03-01', 'DA-2609', 216], ['B-05-01-01', 'NM-2609', 120],
      ['D-08-02-01', 'BTV-2611', 144], ['C-05-03-01', 'BTV-2610', 72], ['C-02-01-01', 'NRC-2609', 240], ['C-01-01-01', 'GV-2609', 100], ['B-01-01-01', 'KDR-2608', 144], ['B-06-03-01', 'KDR-2608', 288],
      ['C-03-01-01', 'BG-2609', 130], ['C-03-03-01', 'BG-2610', 100], ['C-04-01-01', 'KHT-2609', 300], ['C-09-01-01', 'NTL-2610', 480],
      ['B-07-02-01', 'GV-2610', 80], ['B-07-03-01', 'GV-2610', 80], ['B-08-02-01', 'GV-2610', 80], ['B-08-03-01', 'GV-2610', 80], ['B-09-02-01', 'GV-2610', 80], ['B-09-03-01', 'GV-2610', 80], ['B-10-02-01', 'GV-2610', 80], ['B-10-03-01', 'GV-2610', 80], ['C-06-02-01', 'GV-2610', 80], ['C-06-03-01', 'GV-2610', 80], ['C-07-02-01', 'GV-2610', 80], ['C-07-03-01', 'GV-2610', 80], ['C-08-02-01', 'GV-2610', 80], ['C-08-03-01', 'GV-2610', 80], ['D-01-02-01', 'KHT-2610', 700], ['D-01-03-01', 'KHT-2610', 700], ['D-02-02-01', 'KHT-2610', 700], ['D-03-02-01', 'KHT-2610', 700], ['D-03-03-01', 'KHT-2610', 700], ['D-04-02-01', 'KHT-2610', 700], ['D-04-03-01', 'KHT-2610', 700], ['D-05-02-01', 'KHT-2610', 700], ['D-05-03-01', 'KHT-2610', 700], ['D-06-03-01', 'KHT-2610', 700], ['B-03-03-01', 'MG-2611', 1600], ['B-05-02-01', 'MG-2611', 1600], ['B-05-03-01', 'MG-2611', 1600], ['B-06-02-01', 'MG-2611', 1600], ['B-09-01-01', 'MG-2611', 1600], ['B-10-01-01', 'MG-2611', 1600], ['A-06-03-01', 'NS15-2611', 240], ['A-07-03-01', 'NS15-2611', 240], ['A-08-03-01', 'NS15-2611', 240], ['A-09-03-01', 'NS15-2611', 240], ['A-10-03-01', 'NS15-2611', 240], ['A-06-02-01', 'NS15-2611', 240], ['C-02-03-01', 'NRC-2610', 420], ['C-04-03-01', 'NRC-2610', 420], ['C-05-02-01', 'NRC-2610', 420], ['C-06-01-01', 'NRC-2610', 420], ['A-07-02-01', 'NNG-2611', 1000], ['A-08-02-01', 'NNG-2611', 1000], ['A-09-02-01', 'NNG-2611', 1000], ['A-10-02-01', 'NNG-2611', 1000], ['A-05-02-01', 'NNG-2611', 1000], ['A-04-02-01', 'NNG-2611', 1000]
    ];
    actor = 'u-ql';
    const at = (dd, h) => dayStart(d(dd)) + h * 3600e3;
    clockOverride = at(-45, 8);
    opening.forEach(([bin, lot, q]) => post({ type: 'MO_DAU', doc: { t: 'TDK', id: 'TDK-2026' }, p: lotOf(lot).p, lot, qty: q, to: { bin, st: 'AVAIL' }, note: 'Số dư đầu kỳ chuyển từ hệ thống cũ' }));
    post({ type: 'MO_DAU', doc: { t: 'TDK', id: 'TDK-2026' }, p: 'p11', lot: 'NM-2609', qty: 6, to: { bin: 'CL-01', st: 'DAMAGED' }, note: 'Chai vỡ khi dỡ hàng, chờ trả nhà cung cấp' });
    // lịch sử 14 ngày: nhập vào ô dự trữ sẵn có rồi xuất từ ô lấy hàng
    let rnd = 7; const rand = () => (rnd = (rnd * 9301 + 49297) % 233280) / 233280;
    const histP = [['p2', 'A-01-01-01', 'NS15-2609', 's1'], ['p4', 'A-02-02-01', 'NNG-2609', 's2'], ['p7', 'B-02-01-01', 'MG-2609', 's3'], ['p10', 'A-03-01-01', 'DA-2609', 's3'], ['p13', 'C-02-01-01', 'NRC-2609', 's4'], ['p5', 'A-03-02-01', 'CF-2609', 's2'], ['p17', 'C-04-01-01', 'KHT-2609', 's4'], ['p18', 'C-09-01-01', 'NTL-2610', 's2']];
    for (let day = -14; day <= -1; day++) {
      // phiếu nhập trong ngày
      const [pid, bin, lot, sup] = histP[(day + 14) % histP.length];
      const p = P(pid), qty = p.factor * (4 + Math.floor(rand() * 5));
      clockOverride = at(day, 8 + rand());
      const rid = nextId('PN');
      const r = { id: rid, status: 'Hoàn tất', supplier: sup, po: '', ref: 'GH-' + (5100 + day + 14), eta: d(day), receiver: 'u-tn', created: clockOverride - 86400e3, by: 'u-ql', decisions: {}, lines: [{ id: 'L1', p: pid, unit: p.pack, factor: p.factor, expQty: qty / p.factor, expBase: qty, entries: [{ id: 'E1', lot, exp: lotOf(lot).exp, qty: qty / p.factor, unit: p.pack, base: qty, pack: 'Nguyên vẹn', result: 'pass', note: '', posted: true, by: 'u-tn', ts: clockOverride }] }] };
      r.done = clockOverride + 5400e3; S.receipts.unshift(r);
      post({ type: 'NHAP', doc: { t: 'PN', id: rid }, p: pid, lot, qty, unit: p.pack, eq: qty / p.factor, to: { bin: 'NHAN-01', st: 'STAGED' }, note: 'Đạt kiểm tra' });
      clockOverride += 3600e3;
      const tid = nextId('NV');
      S.tasks.push({ id: tid, type: 'PUTAWAY', status: 'Hoàn tất', assignee: 'u-tn', doc: { t: 'PN', id: rid }, p: pid, lot, qty, remaining: 0, from: 'NHAN-01', created: clockOverride - 1800e3, started: clockOverride - 900e3, done: clockOverride, log: [{ bin, qty, by: 'u-tn', ts: clockOverride }] });
      post({ type: 'CAT_HANG', doc: { t: 'PN', id: rid }, link: tid, p: pid, lot, qty, from: { bin: 'NHAN-01', st: 'STAGED' }, to: { bin, st: 'AVAIL' } });
      // 2–3 phiếu xuất trong ngày
      const n = 2 + Math.floor(rand() * 2);
      for (let k = 0; k < n; k++) {
        clockOverride = at(day, 13 + k * 1.2 + rand() * 0.5);
        const cust = S.customers[Math.floor(rand() * S.customers.length)];
        const items = [histP[Math.floor(rand() * histP.length)], histP[Math.floor(rand() * histP.length)]].filter((x, i, a) => a.findIndex(y => y[0] === x[0]) === i);
        const oid = nextId('PX'); const lines = []; const stops = [];
        items.forEach(([pid2, bin2, lot2], li) => {
          const p2 = P(pid2); let q = p2.factor * (1 + Math.floor(rand() * 3));
          q = Math.min(q, bget(pid2, lot2, bin2, 'AVAIL')); if (q <= 0) return;
          lines.push({ id: 'L' + (li + 1), p: pid2, unit: p2.pack, factor: p2.factor, qty: q / p2.factor, base: q, alloc: [{ lot: lot2, bin: bin2, qty: q }], picked: q, short: 0 });
          post({ type: 'XUAT', doc: { t: 'PX', id: oid }, p: pid2, lot: lot2, qty: q, unit: p2.pack, eq: q / p2.factor, from: { bin: bin2, st: 'AVAIL' }, to: null, note: 'Đã giao ' + cust.name });
          stops.push({ n: stops.length + 1, o: oid, line: 'L' + (li + 1), p: pid2, lot: lot2, bin: bin2, qty: q, picked: q, status: 'Đã lấy' });
        });
        if (!lines.length) continue;
        const picker = k % 2 ? 'u-lh2' : 'u-lh';
        S.orders.unshift({ id: oid, status: 'Hoàn tất', customer: cust.id, dest: cust.addr, deadline: d(day), window: 'Chiều 13:00–17:00', lines, created: clockOverride - 86400e3, by: 'u-ql', done: clockOverride, handover: { driver: ['Trương Văn Phúc', 'Ngô Thành Long', 'Lý Minh Đức'][k % 3], plate: '51C-' + (20000 + Math.floor(rand() * 9999)), signature: '', ts: clockOverride, by: picker } });
        S.tasks.push({ id: nextId('NV'), type: 'PICK', status: 'Hoàn tất', assignee: picker, doc: { t: 'PX', id: oid }, stops, created: clockOverride - 5400e3, started: clockOverride - 3600e3, done: clockOverride - 3600e3 + (12 + rand() * 18) * 60e3, log: [] });
      }
    }
    // đơn mua hàng & phiếu nhập đang chờ (Nước suối 500 ml)
    clockOverride = at(-1, 15);
    S.pos = [
      { id: 'PO-0007', supplier: 's1', date: d(-3), eta: d(0), lines: [{ p: 'p1', unit: 'thùng', qty: 10 }], receipt: null },
      { id: 'PO-0008', supplier: 's3', date: d(-2), eta: d(2), lines: [{ p: 'p9', unit: 'thùng', qty: 12 }, { p: 'p8', unit: 'thùng', qty: 6 }], receipt: null }
    ];
    const pn = createReceiptRaw({ supplier: 's1', po: 'PO-0007', ref: 'GH-SM-88412', eta: d(0), status: 'Chờ tiếp nhận', lines: [{ p: 'p1', unit: 'thùng', qty: 10 }], note: 'Xe tải 51D-338.12, dự kiến 09:30 tại cửa nhập số 2' });
    S.pos[0].receipt = pn;
    // phiếu xuất: 2 phiếu cho đợt lấy hàng + 1 phiếu nháp cho kịch bản
    const oA = createOrderRaw({ customer: 'c2', deadline: d(1), window: 'Sáng 07:00–11:00', lines: [{ p: 'p7', unit: 'thùng', qty: 2 }, { p: 'p4', unit: 'thùng', qty: 1 }, { p: 'p10', unit: 'chai', qty: 6 }] });
    const oB = createOrderRaw({ customer: 'c3', deadline: d(1), window: 'Sáng 07:00–11:00', lines: [{ p: 'p2', unit: 'thùng', qty: 2 }, { p: 'p5', unit: 'thùng', qty: 1 }, { p: 'p7', unit: 'thùng', qty: 1 }] });
    [oA, oB].forEach(id => { const o = O(id); o.lines.forEach(ln => { let needQ = ln.base; pickCandidates(ln.p).forEach(c => { if (needQ <= 0) return; const q = Math.min(c.q, needQ); ln.alloc.push({ lot: c.lot, bin: c.bin, qty: q }); post({ type: 'GIU_CHO', doc: { t: 'PX', id }, p: ln.p, lot: c.lot, qty: q, from: { bin: c.bin, st: 'AVAIL' }, to: { bin: c.bin, st: 'RESERVED', ref: id } }); needQ -= q; }); }); o.status = 'Đã giữ chỗ'; o.reserved = clockOverride; });
    createOrderRaw({ customer: 'c1', deadline: d(1), window: 'Chiều 13:00–17:00', lines: [{ p: 'p1', unit: 'thùng', qty: 3 }], note: 'Kịch bản demo: giữ chỗ 72 chai Nước suối 500 ml' });
    // phiên kiểm kê có chênh lệch chờ duyệt
    clockOverride = at(-1, 16);
    S.counts.unshift({ id: nextId('KK'), type: 'bin', value: 'B-04-01-01', blind: true, assignee: 'u-lh', status: 'Chờ duyệt', bins: ['B-04-01-01'], lines: [{ bin: 'B-04-01-01', p: 'p8', lot: 'BQ-2609', ref: 60, counted: 57, history: [{ qty: 57, by: 'u-lh', ts: clockOverride + 1800e3, reason: 'Ba hộp móp đã bị loại khỏi kệ nhưng chưa ghi nhận' }], adj: 'DC-0001' }], created: clockOverride, by: 'u-ql' });
    S.seq.DC = 1;
    S.adjs.unshift({ id: 'DC-0001', src: 'KK', count: 'KK-0001', idx: 0, p: 'p8', lot: 'BQ-2609', bin: 'B-04-01-01', ref: 60, counted: 57, delta: -3, reason: 'Ba hộp móp đã bị loại khỏi kệ nhưng chưa ghi nhận', status: 'Chờ duyệt', by: 'u-lh', ts: clockOverride + 1800e3 });
    clockOverride = null; actor = null;
    S.audit = [{ id: 1, ts: t0, user: 'system', action: 'Khởi tạo dữ liệu demo', target: 'Nhóm 8 WMS', detail: S.products.length + ' SKU, ' + S.bins.length + ' vị trí' }];
  }
  function createReceiptRaw(d) {
    const lines = d.lines.map((l, i) => { const p = P(l.p), f = l.unit === p.pack ? p.factor : 1; return { id: 'L' + (i + 1), p: p.id, unit: l.unit, factor: f, expQty: l.qty, expBase: l.qty * f, entries: [] }; });
    const r = { id: nextId('PN'), status: d.status, supplier: d.supplier, po: d.po, ref: d.ref, eta: d.eta, receiver: 'u-tn', lines, created: now(), by: 'u-ql', decisions: {}, note: d.note || '' };
    S.receipts.unshift(r); return r.id;
  }
  function createOrderRaw(d) {
    const c = S.customers.find(x => x.id === d.customer);
    const lines = d.lines.map((l, i) => { const p = P(l.p), f = l.unit === p.pack ? p.factor : 1; return { id: 'L' + (i + 1), p: p.id, unit: l.unit, factor: f, qty: l.qty, base: l.qty * f, alloc: [], picked: 0, short: 0 }; });
    const o = { id: nextId('PX'), status: 'Nháp', customer: d.customer, dest: c.addr, deadline: d.deadline, window: d.window, lines, created: now(), by: 'u-ql', note: d.note || '' };
    S.orders.unshift(o); return o.id;
  }

  function reset() { seed(); S.rev = Date.now(); save(); actor = null; }
  load();

  return {
    get S() { return S; }, ST, MV, ROLES, PERMS, GEO, AISLES, RACKS, LEVELS, SPECIAL, TZ,
    P, B, U, R, O, T, C, lotOf, pBySku, can, me: () => me(), setActor: id => { actor = id; }, actor: () => actor,
    now, today, dayKey, dayStart, addDays, daysUntil, storageOk: () => storageOk && persist, reloadFromStorage, setClock: t => { clockOverride = t; },
    buckets, stockOf, binUse, frozenBins, isExpired, receiptLineStats, distShip, binPos, binCheck, suggestBins, routes, seqDist, pickCandidates, demandOf, whEffect,
    login, logout, createReceipt, submitReceipt, startReceiving, addEntry, removeEntry, finishInspection, decideLine, confirmPutaway,
    createOrder, reserveOrder, previewWave, createWave, orderWeight, orderAisles, setScan, checkBin, checkItem, startTask, confirmPick, shortOptions, reportShort, approveShortShip, packOrder, handover, cancelOrder, confirmReturn,
    replenSuggestions, createReplen, confirmTransfer, reslotProposals, approveReslot,
    countScopeBins, createCount, submitCount, createManualAdj, approveAdj, rejectAdj,
    saveProduct, setBin, saveUser, setPerm, setSetting, reassignTask, alerts, reportNXT, reportFill, reportProductivity, reportTurnover, reportExpiry, reportVariance, trend, trace, reset
  };
}
if (typeof module !== 'undefined') module.exports = { makeEngine };
