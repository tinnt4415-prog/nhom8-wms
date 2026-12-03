/* ---------- NHẬP KHO ---------- */
const RSTEPS = ['Nháp', 'Chờ tiếp nhận', 'Đang kiểm hàng', 'Chờ cất hàng', 'Hoàn tất'];
function receiptNext(r) {
  if (r.status === 'Nháp') return ['Quản lý kho', 'Gửi phiếu cho bộ phận tiếp nhận'];
  if (r.status === 'Chờ tiếp nhận') return [uname(r.receiver), 'Bắt đầu kiểm hàng khi xe đến cửa nhập' + (r.lines.some(l => l.entries.length) ? ' (nhận đợt tiếp theo cho phần còn thiếu)' : '')];
  if (r.status === 'Đang kiểm hàng') return r.needDecision && r.needDecision.length ? ['Quản lý kho', 'Quyết định chênh lệch số lượng (' + r.needDecision.length + ' dòng)', true] : [uname(r.receiver), 'Ghi nhận số thực nhận, lô, hạn dùng, kết quả kiểm tra rồi bấm “Hoàn tất kiểm hàng”'];
  if (r.status === 'Chờ cất hàng') return [uname(r.receiver), 'Thực hiện nhiệm vụ cất hàng lên ô kệ'];
  return null;
}
const rcvProgress = r => { let e = 0, g = 0; r.lines.forEach(l => { const s = E.receiptLineStats(l); e += s.expected; g += Math.min(s.received, s.expected); }); return e ? g / e : 0; };
ROUTES['nhap-kho'] = { title: 'Nhập kho', perm: 'inbound.view', view() {
  const r = 'nhap-kho', tab = F(r, 'tab', 'pn');
  const tabs = '<div class="tabs"><button class="' + (tab === 'pn' ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="pn">Phiếu nhập</button><button class="' + (tab === 'po' ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="po">Đơn mua hàng</button></div>';
  const head = pageHead('Nhập kho', 'Nháp → Chờ tiếp nhận → Đang kiểm hàng → Chờ cất hàng → Hoàn tất', E.can('inbound.create') ? '<a class="btn pri" href="#tao-phieu-nhap">Tạo phiếu nhập</a>' : '');
  if (tab === 'po') {
    const h = ['Đơn mua', 'Nhà cung cấp', 'Ngày đặt', 'Dự kiến giao', 'Hàng hóa', 'Phiếu nhập', ''];
    return head + tabs + table(h, S().pos.map(po => tr(['<b class="mono">' + po.id + '</b>', esc(S().suppliers.find(x => x.id === po.supplier).name), dk(po.date), dk(po.eta), po.lines.map(l => esc(pname(l.p)) + ' × ' + l.qty + ' ' + l.unit).join('<br>'), po.receipt ? '<a class="mono" href="#phieu-nhap--' + po.receipt + '">' + po.receipt + '</a>' : '—', !po.receipt && E.can('inbound.create') ? '<a class="btn sm pri" href="#tao-phieu-nhap--' + po.id + '">Tạo phiếu nhập</a>' : ''], '', h)), 'stack-sm');
  }
  const st = F(r, 'st', ''), q = F(r, 'q', '').toLowerCase(), from = F(r, 'from', ''), to = F(r, 'to', ''), due = F(r, 'due', '');
  let rows = S().receipts.filter(x => (!st || x.status === st) && (!from || x.eta >= from) && (!to || x.eta <= to) && (!due || (['Chờ tiếp nhận', 'Đang kiểm hàng', 'Chờ cất hàng'].includes(x.status) && x.eta <= E.today())));
  if (q) rows = rows.filter(x => (x.id + ' ' + x.ref + ' ' + x.po + ' ' + S().suppliers.find(s => s.id === x.supplier).name + ' ' + x.lines.map(l => P(l.p).name + ' ' + P(l.p).sku).join(' ')).toLowerCase().includes(q));
  const pg = pager(r, rows.length);
  const h = ['Mã phiếu', 'Nhà cung cấp', 'Tham chiếu', 'Ngày dự kiến', 'Tiến độ nhận', 'Trạng thái', 'Người xử lý tiếp'];
  return head + tabs + '<div class="filters">' + filterInput(r, 'q', 'Tìm kiếm', 'Mã phiếu, NCC, hàng hóa, số giao hàng') + filterSel(r, 'st', 'Trạng thái', [['', 'Tất cả']].concat(RSTEPS.map(x => [x, x])), '') + filterInput(r, 'from', 'Dự kiến từ', '', 'date') + filterInput(r, 'to', 'đến', '', 'date') + (due ? '<button class="btn" data-act="clear-f" data-r="' + r + '">Bỏ lọc “đến hạn” ✕</button>' : '') + '</div>' +
    table(h, rows.slice(pg.start, pg.end).map(x => { const n = receiptNext(x), p = rcvProgress(x); return tr(['<b class="mono">' + x.id + '</b>', esc(S().suppliers.find(s => s.id === x.supplier).name), '<span class="mono">' + esc(x.ref || '—') + '</span>' + (x.po ? '<div class="sub">' + x.po + '</div>' : ''), dk(x.eta) + (x.eta <= E.today() && n ? ' <span class="sub">(đến hạn)</span>' : ''), '<div class="bar ' + (p < 1 && x.status === 'Hoàn tất' ? 'warn' : '') + '"><i style="width:' + Math.round(p * 100) + '%"></i></div><span class="sub">' + Math.round(p * 100) + '%</span>', bd(x.status), n ? esc(n[0]) : '—'], 'class="click" data-go="phieu-nhap--' + x.id + '"', h); }), 'stack-sm') + pg.html;
} };

/* --- biểu mẫu dòng hàng dùng chung --- */
function linesEditor(kind, d) {
  return '<div class="tw"><table><thead><tr><th>#</th><th style="min-width:240px">Hàng hóa <b style="color:var(--red)">*</b></th><th>Đơn vị nhập</th><th class="num">Số lượng <b style="color:var(--red)">*</b></th><th class="num">Quy đổi</th>' + (kind === 'order' ? '<th class="num">Khả dụng</th>' : '') + '<th></th></tr></thead><tbody>' +
    d.lines.map((l, i) => { const c = lineCells(kind, l, i);
      return '<tr><td>' + (i + 1) + '</td><td><input name="l' + i + '_p" list="dl-prod" value="' + esc(l.p) + '" placeholder="Gõ SKU hoặc tên hàng"></td><td id="lu-' + kind + i + '">' + c[0] + '</td><td><input name="l' + i + '_qty" type="number" min="1" step="1" value="' + esc(l.qty) + '" style="text-align:right;max-width:110px;margin-left:auto"></td><td class="num" id="lc-' + kind + i + '">' + c[1] + '</td>' + (kind === 'ord' ? '<td class="num" id="la-' + kind + i + '">' + c[2] + '</td>' : '') + '<td><button type="button" class="btn sm danger" data-act="line-del" data-k="' + kind + '" data-i="' + i + '" aria-label="Xóa dòng">✕</button></td></tr>';
    }).join('') + '</tbody></table></div><datalist id="dl-prod">' + prodOptions() + '</datalist><button type="button" class="btn sm" data-act="line-add" data-k="' + kind + '" style="margin-top:8px">+ Thêm dòng</button>';
}
function lineCells(kind, l, i) {
  const pid = skuFrom(l.p), p = pid && P(pid);
  if (p && l.unit !== p.pack && l.unit !== p.unit) l.unit = p.pack;
  const f = p && l.unit === p.pack ? p.factor : 1;
  const avail = p ? E.pickCandidates(pid).reduce((s, c) => s + c.q, 0) : null;
  return [p ? sel('l' + i + '_unit', [[p.pack, p.pack + ' (' + p.factor + ' ' + p.unit + ')'], [p.unit, p.unit]], l.unit || p.pack) : '<span class="sub">Chọn hàng</span>', p && l.qty ? qty(p, l.qty * f) : '—', p ? qty(p, avail) : '—'];
}
/** Cập nhật ô đơn vị/quy đổi của một dòng mà không vẽ lại cả biểu mẫu (tránh mất cú bấm nút Lưu). */
function refreshLine(form, i) {
  const kind = form.dataset.draft, l = ui.draft[kind].lines[i]; if (!l) return;
  const c = lineCells(kind, l, i), u = document.getElementById('lu-' + kind + i);
  if (u && !u.contains(document.activeElement)) u.innerHTML = c[0];
  const cv = document.getElementById('lc-' + kind + i); if (cv) cv.innerHTML = c[1];
  const av = document.getElementById('la-' + kind + i); if (av) av.innerHTML = c[2];
  saveDrafts();
}
function syncDraft(form) {
  const kind = form.dataset.draft, d = ui.draft[kind]; if (!d) return;
  const fd = new FormData(form);
  Object.keys(d).forEach(k => { if (k !== 'lines' && fd.has(k)) d[k] = fd.get(k); });
  d.lines.forEach((l, i) => { if (fd.has('l' + i + '_p')) l.p = fd.get('l' + i + '_p'); if (fd.has('l' + i + '_unit')) l.unit = fd.get('l' + i + '_unit'); if (fd.has('l' + i + '_qty')) l.qty = fd.get('l' + i + '_qty'); });
  saveDrafts();
}
const draftLines = d => d.lines.filter(l => l.p || l.qty).map(l => { const p = skuFrom(l.p); return { p, unit: l.unit || (p && P(p).pack), qty: Number(l.qty) }; });
ROUTES['tao-phieu-nhap'] = { title: 'Tạo phiếu nhập', perm: 'inbound.create', view(po) {
  if (!ui.draft.rcv || (po && ui.draft.rcv.po !== po)) {
    const o = po && S().pos.find(x => x.id === po);
    ui.draft.rcv = { supplier: o ? o.supplier : '', po: o ? o.id : '', eta: o ? o.eta : E.today(), ref: '', receiver: 'u-tn', note: '', lines: o ? o.lines.map(l => ({ p: P(l.p).sku + ' — ' + P(l.p).name, unit: l.unit, qty: l.qty })) : [{ p: '', unit: '', qty: '' }] };
    saveDrafts();
  }
  const d = ui.draft.rcv;
  return pageHead('Tạo phiếu nhập', 'Nhập thủ công hoặc từ đơn mua hàng. Đơn vị nhập được giữ trên chứng từ; tồn kho tính theo đơn vị cơ sở.', '', '<a href="#nhap-kho">Nhập kho</a> ›') +
    '<form class="card" data-f="rcv-create" data-draft="rcv"><div class="fgrid">' + fld('Nhà cung cấp', sel('supplier', [['', '— Chọn —']].concat(S().suppliers.map(s => [s.id, s.name])), d.supplier), true) + fld('Từ đơn mua hàng', sel('po', [['', 'Không (nhập thủ công)']].concat(S().pos.filter(p => !p.receipt || p.id === d.po).map(p => [p.id, p.id])), d.po)) +
    fld('Ngày dự kiến đến', '<input type="date" name="eta" value="' + esc(d.eta) + '">', true) + fld('Số phiếu giao hàng', '<input name="ref" value="' + esc(d.ref) + '" placeholder="VD: GH-SM-88412">') + fld('Nhân viên tiếp nhận', sel('receiver', S().users.filter(u => u.role === 'NVTN' && !u.locked).map(u => [u.id, u.name]), d.receiver)) + fld('Ghi chú', '<input name="note" value="' + esc(d.note) + '">') + '</div><h3 style="margin-top:14px">Dòng hàng</h3>' + linesEditor('rcv', d) +
    '<div id="rcv-err"></div><div class="row end" style="margin-top:12px"><button type="button" class="btn" data-act="draft-clear" data-k="rcv">Xóa biểu mẫu</button><button class="btn" name="mode" value="draft">Lưu nháp</button><button class="btn pri" name="mode" value="submit">Lưu và gửi tiếp nhận</button></div><p class="sub">Biểu mẫu được tự lưu trên thiết bị này cho đến khi tạo phiếu.</p></form>';
} };

ROUTES['phieu-nhap'] = { title: 'Phiếu nhập', perm: 'inbound.view', view(id) {
  const r = E.R(id); if (!r) return notFound('phiếu nhập ' + id);
  const sup = S().suppliers.find(s => s.id === r.supplier), n = receiptNext(r);
  const canRcv = E.can('inbound.receive'), canMgr = E.can('inbound.create');
  let act = '';
  if (r.status === 'Nháp' && canMgr) act += '<button class="btn pri" data-act="rcv-submit" data-id="' + id + '">Gửi tiếp nhận</button>';
  if (r.status === 'Chờ tiếp nhận' && canRcv) act += '<button class="btn pri" data-act="rcv-start" data-id="' + id + '">Bắt đầu kiểm hàng</button>';
  act += '<button class="btn" data-act="print-rcv" data-id="' + id + '">' + ic('print') + ' In phiếu nhập</button>';
  if (E.can('label.print') && r.lines.some(l => l.entries.some(e => e.posted))) act += '<button class="btn" data-act="print-labels" data-id="' + id + '">In nhãn hàng</button>';
  if (r.status === 'Hoàn tất' && E.can('count.manage')) act += '<button class="btn" data-act="adj-linked" data-doc="' + id + '">Tạo điều chỉnh liên kết</button>';
  const h = ['Hàng hóa', ['Dự kiến', 'num'], ['Đã nhận', 'num'], ['Đạt', 'num'], ['Hư hỏng / cách ly', 'num'], ['Trả NCC', 'num'], ['Còn thiếu', 'num'], 'Tiến độ', 'Chênh lệch'];
  const rows = r.lines.map(l => { const s = E.receiptLineStats(l), p = P(l.p), pr = s.expected ? Math.min(1, s.received / s.expected) : 0; const dec = r.decisions[l.id];
    return tr([skuLink(l.p) + '<div class="sub">Đơn vị nhập: ' + l.unit + (l.factor > 1 ? ' = ' + l.factor + ' ' + p.unit : '') + '</div>', ['<b>' + N(l.expQty) + ' ' + l.unit + '</b><div class="sub">' + N(s.expected) + ' ' + p.unit + '</div>', 'num'], [qty(p, s.received), 'num'], [qty(p, s.accepted), 'num'], [qty(p, s.damaged + s.quarantine), 'num'], [qty(p, s.returned), 'num'], [s.outstanding ? '<b style="color:var(--amber)">' + qty(p, s.outstanding) + '</b>' : '0', 'num'], '<div class="bar"><i style="width:' + Math.round(pr * 100) + '%"></i></div>', (s.over ? bd('Dư +' + N(s.over), 'amber') : s.short ? bd('Thiếu −' + N(s.short), 'amber') : s.received ? bd('Khớp', 'ok') : '—') + (l.reason ? '<div class="sub">Lý do: ' + esc(l.reason) + '</div>' : '') + (dec ? '<div class="sub">QL: ' + { accept_over: 'Chấp nhận dư', reject_over: 'Từ chối phần dư', keep_short: 'Giữ phần thiếu mở', close_short: 'Đóng phần thiếu' }[dec.d] + '</div>' : '')], '', h); });
  let work = '';
  if (r.status === 'Đang kiểm hàng' && canRcv && !(r.needDecision && r.needDecision.length)) {
    work = '<div class="card"><h2>Ghi nhận hàng thực nhận</h2><p class="sub">Mỗi lô/hạn dùng ghi một dòng. Hàng không đạt chuyển khu cách ly hoặc trả nhà cung cấp.</p>' + r.lines.map(l => { const p = P(l.p);
      return '<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:10px"><h3>' + esc(p.name) + ' <span class="sub mono">' + p.sku + ' · ' + p.barcode + '</span></h3>' +
        (l.entries.length ? table(['Lô', 'HSD', ['SL', 'num'], 'Bao bì', 'Kết quả', 'Ghi chú', ''], l.entries.map(e => tr(['<span class="mono">' + esc(e.lot || '—') + '</span>', dk(e.exp), [N(e.qty) + ' ' + e.unit, 'num'], esc(e.pack), bd({ pass: 'Đạt', quarantine: 'Cách ly', damaged: 'Hư hỏng', return: 'Trả NCC', reject_over: 'Trả NCC' }[e.result]), esc(e.note), e.posted ? '<span class="sub">Đã ghi sổ</span>' : '<button class="btn sm danger" data-act="entry-del" data-id="' + id + '" data-l="' + l.id + '" data-e="' + e.id + '">Xóa</button>']))) : '') +
        '<form data-f="rcv-entry" data-id="' + id + '" data-l="' + l.id + '" class="fgrid" style="margin-top:8px;align-items:end">' + fld('Quét mã hàng (kiểm tra)', '<input name="scan" placeholder="SKU / mã vạch" autocomplete="off">') + fld('Mã lô', '<input name="lot" placeholder="VD: MP01" style="text-transform:uppercase">', p.lotReq) + (p.expReq ? fld('Hạn sử dụng', '<input type="date" name="exp">', true) : '') + fld('Số lượng', '<input type="number" name="qty" min="1" step="1">', true) + fld('Đơn vị', sel('unit', [[p.pack, p.pack], [p.unit, p.unit]], l.unit)) + fld('Tình trạng bao bì', sel('pack', ['Nguyên vẹn', 'Móp méo', 'Rách/ướt', 'Không có mã vạch'], 'Nguyên vẹn')) + fld('Kết quả kiểm tra', sel('result', [['pass', 'Đạt — chờ cất hàng'], ['quarantine', 'Cách ly'], ['damaged', 'Hư hỏng'], ['return', 'Trả nhà cung cấp']], 'pass')) + fld('Lý do / ghi chú', '<input name="note" placeholder="Bắt buộc nếu không đạt">') + '<button class="btn pri">Ghi nhận</button><div id="ent-err-' + l.id + '" style="grid-column:1/-1"></div></form></div>'; }).join('') +
      '<form data-f="rcv-finish" data-id="' + id + '" style="border-top:1px solid var(--line);margin-top:14px;padding-top:12px">' + r.lines.map(l => { const s = E.receiptLineStats(l); return s.over || s.short ? fld('Lý do chênh lệch — ' + esc(P(l.p).name) + ' (' + (s.over ? '+' + s.over : '−' + s.short) + ' ' + P(l.p).unit + ')', '<input name="reason_' + l.id + '" value="' + esc(l.reason || '') + '" placeholder="VD: NCC giao thiếu, xe đến hai chuyến">', true) : ''; }).join('') + '<div id="fin-err"></div><div class="row end" style="margin-top:8px"><button class="btn pri">Hoàn tất kiểm hàng</button></div></form></div>';
  }
  if (r.needDecision && r.needDecision.length) {
    work = '<div class="card"><h2>Quyết định chênh lệch</h2>' + r.needDecision.map(lid => { const l = r.lines.find(x => x.id === lid), s = E.receiptLineStats(l); return '<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>' + esc(P(l.p).name) + '</b>: ' + (s.over ? 'nhận dư ' + qty(l.p, s.over) : 'nhận thiếu ' + qty(l.p, s.short)) + ' · lý do: ' + esc(l.reason) + (E.can('inbound.decide') ? '<div class="row" style="margin-top:6px">' + (s.over ? '<button class="btn sm pri" data-act="rcv-dec" data-id="' + id + '" data-l="' + lid + '" data-d="accept_over">Chấp nhận phần dư</button><button class="btn sm" data-act="rcv-dec" data-id="' + id + '" data-l="' + lid + '" data-d="reject_over">Từ chối phần dư (trả NCC)</button>' : '<button class="btn sm pri" data-act="rcv-dec" data-id="' + id + '" data-l="' + lid + '" data-d="keep_short">Giữ phần thiếu mở</button><button class="btn sm" data-act="rcv-dec" data-id="' + id + '" data-l="' + lid + '" data-d="close_short">Đóng phần thiếu</button>') + '</div>' : '') + '</div>'; }).join('') + '</div>';
  }
  const tasks = S().tasks.filter(t => t.type === 'PUTAWAY' && t.doc && t.doc.id === id);
  return pageHead('Phiếu nhập <span class="mono">' + id + '</span> ' + bd(r.status), esc(sup.name) + (r.note ? ' · ' + esc(r.note) : ''), act, '<a href="#nhap-kho">Nhập kho</a> ›') + stepper(RSTEPS, r.status) + (n ? nextBox(n[0], n[1], n[2]) : '') +
    '<div class="card"><dl class="kv" style="grid-template-columns:max-content 1fr max-content 1fr">' + '<dt>Nhà cung cấp</dt><dd>' + esc(sup.name) + '</dd><dt>Đơn mua hàng</dt><dd class="mono">' + esc(r.po || '—') + '</dd><dt>Số giao hàng</dt><dd class="mono">' + esc(r.ref || '—') + '</dd><dt>Dự kiến đến</dt><dd>' + dk(r.eta) + '</dd><dt>Nhân viên tiếp nhận</dt><dd>' + esc(uname(r.receiver)) + '</dd><dt>Người lập</dt><dd>' + esc(uname(r.by)) + ' · ' + dt(r.created) + '</dd></dl></div>' +
    '<div class="card"><h2>Tiến độ theo dòng</h2>' + table(h, rows, 'stack-sm') + '</div>' + work +
    (tasks.length ? '<div class="card"><h2>Nhiệm vụ cất hàng</h2>' + table(['Nhiệm vụ', 'Hàng / lô', ['Tổng', 'num'], ['Còn lại', 'num'], 'Đã cất vào', 'Trạng thái'], tasks.map(t => tr(['<a class="mono" href="#nhiem-vu--' + t.id + '">' + t.id + '</a>', esc(pname(t.p)) + ' · ' + lotLink(t.lot), [qty(t.p, t.qty), 'num'], [qty(t.p, t.remaining), 'num'], t.log.map(x => binLink(x.bin) + ' ' + N(x.qty)).join('<br>') || '—', bd(t.status)]))) + '</div>' : '') +
    movesCard(m => m.doc && m.doc.id === id);
} };
function movesCard(filter, title, limit) {
  const mv = S().mv.filter(filter).slice().reverse();
  const h = ['Thời gian', 'Loại', 'Chứng từ', 'Hàng hóa', 'Lô', ['Số lượng', 'num'], 'Từ', 'Đến', 'Người thực hiện'];
  return '<div class="card"><h2>' + (title || 'Biến động tồn kho của chứng từ') + '</h2>' + table(h, mv.slice(0, limit || 200).map(m => tr([dt(m.ts), esc(E.MV[m.type]), docLink(m.doc) + (m.link && m.link !== (m.doc || {}).id ? '<div class="sub mono">' + esc(m.link) + '</div>' : ''), esc(pname(m.p)), lotLink(m.lot), [(E.whEffect(m) < 0 ? '−' : E.whEffect(m) > 0 ? '+' : '') + N(m.qty) + ' ' + esc(P(m.p).unit) + (m.unit !== P(m.p).unit ? '<div class="sub">nhập ' + N(m.eq) + ' ' + esc(m.unit) + '</div>' : ''), 'num'], m.from ? binLink(m.from.bin) + '<div>' + stBadge(m.from.st) + '</div>' : '<span class="sub">Ngoài kho</span>', m.to ? binLink(m.to.bin) + '<div>' + stBadge(m.to.st) + '</div>' : '<span class="sub">Ngoài kho</span>', esc(uname(m.user)) + (m.note ? '<div class="sub">' + esc(m.note) + '</div>' : '')], '', h)), 'stack-sm', 'Chưa có biến động.') + (limit && mv.length > limit ? '<p class="sub" style="margin:8px 0 0">Đang hiện ' + limit + '/' + mv.length + ' dòng mới nhất. <a href="#ton-kho">Xem toàn bộ lịch sử ở mục Tồn kho</a></p>' : '') + '</div>';
}
const notFound = what => pageHead('Không tìm thấy', 'Không có ' + esc(what) + ' trong hệ thống. Kiểm tra lại mã hoặc dùng Tra cứu QR.') + '<a class="btn" href="#tra-cuu">Mở Tra cứu QR</a>';

/* ---------- XUẤT KHO ---------- */
const OSTEPS = ['Nháp', 'Đã giữ chỗ', 'Đã phân bổ', 'Đang lấy hàng', 'Chờ đóng gói', 'Chờ bàn giao', 'Hoàn tất'];
function orderNext(o) {
  const w = o.wave && S().waves.find(x => x.id === o.wave);
  return {
    'Nháp': ['Quản lý kho', 'Kiểm tra khả dụng và giữ chỗ'], 'Thiếu hàng': ['Quản lý kho', 'Chờ hàng về rồi giữ chỗ lại, hoặc sửa/hủy phiếu', true], 'Đã giữ chỗ': ['Quản lý kho', 'Gộp vào đợt lấy hàng và giao nhân viên lấy hàng'],
    'Đã phân bổ': [w ? uname(w.picker) : 'Nhân viên lấy hàng', 'Bắt đầu nhiệm vụ lấy hàng ' + (w ? w.task : '')], 'Đang lấy hàng': [w ? uname(w.picker) : 'Nhân viên lấy hàng', 'Hoàn tất các điểm dừng của đợt ' + (o.wave || '')],
    'Chờ đóng gói': o.lines.some(l => l.picked !== l.base) && !o.shortApproved ? ['Quản lý kho', 'Duyệt giao thiếu trước khi đóng gói', true] : ['Nhân viên đóng gói', 'Quét phiếu, đối chiếu số đã lấy và đóng gói'], 'Chờ bàn giao': ['Nhân viên đóng gói', 'Ghi nhận tài xế, chữ ký và hoàn tất xuất kho']
  }[o.status] || null;
}
ROUTES['xuat-kho'] = { title: 'Xuất kho', perm: 'outbound.view', view() {
  const r = 'xuat-kho', tab = F(r, 'tab', 'px');
  const tabs = '<div class="tabs"><button class="' + (tab === 'px' ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="px">Phiếu xuất</button><button class="' + (tab === 'wave' ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="wave">Đợt lấy hàng</button></div>';
  const head = pageHead('Xuất kho', 'Nháp → Đã giữ chỗ → Đã phân bổ → Đang lấy hàng → Chờ đóng gói → Chờ bàn giao → Hoàn tất', (E.can('wave.manage') ? '<a class="btn" href="#dot-lay-hang">Tạo đợt lấy hàng</a>' : '') + (E.can('outbound.create') ? '<a class="btn pri" href="#tao-phieu-xuat">Tạo phiếu xuất</a>' : ''));
  if (tab === 'wave') {
    const h = ['Đợt', 'Phiếu xuất', 'Nhân viên', 'Chiến lược tuyến', ['Ước tính S / Return', 'num'], ['Khối lượng', 'num'], 'Nhiệm vụ', 'Tạo lúc'];
    return head + tabs + table(h, S().waves.map(w => { const t = E.T(w.task); return tr(['<b class="mono">' + w.id + '</b>', w.orders.map(o => '<a class="mono" href="#phieu-xuat--' + o + '">' + o + '</a>').join(', '), esc(uname(w.picker)), esc(w.strategy) + (w.adjusted ? '<div class="sub">đã đổi thứ tự: nặng trước, dễ vỡ sau</div>' : ''), [N(w.distS) + ' m / ' + N(w.distR) + ' m', 'num'], [N1(w.weight.kg) + ' kg', 'num'], '<a class="mono" href="#nhiem-vu--' + w.task + '">' + w.task + '</a> ' + bd(t.status), dt(w.created)], '', h); }), 'stack-sm', 'Chưa có đợt lấy hàng.');
  }
  const st = F(r, 'st', ''), q = F(r, 'q', '').toLowerCase(), from = F(r, 'from', ''), to = F(r, 'to', ''), grp = F(r, 'grp', '');
  let rows = S().orders.filter(o => (!st || o.status === st) && (!grp || (grp === 'wait' && ['Chờ đóng gói', 'Chờ bàn giao'].includes(o.status))) && (!from || o.deadline >= from) && (!to || o.deadline <= to));
  if (q) rows = rows.filter(o => (o.id + ' ' + S().customers.find(c => c.id === o.customer).name + ' ' + o.lines.map(l => P(l.p).name + ' ' + P(l.p).sku).join(' ')).toLowerCase().includes(q));
  const pg = pager(r, rows.length);
  const h = ['Mã phiếu', 'Khách hàng', 'Hạn giao', ['Dòng', 'num'], ['Khối lượng', 'num'], 'Đợt', 'Trạng thái', 'Người xử lý tiếp'];
  return head + tabs + '<div class="filters">' + filterInput(r, 'q', 'Tìm kiếm', 'Mã phiếu, khách hàng, hàng hóa') + filterSel(r, 'st', 'Trạng thái', [['', 'Tất cả']].concat(OSTEPS.concat(['Thiếu hàng', 'Đã hủy']).map(x => [x, x])), '') + filterInput(r, 'from', 'Hạn giao từ', '', 'date') + filterInput(r, 'to', 'đến', '', 'date') + (grp ? '<button class="btn" data-act="clear-f" data-r="' + r + '">Bỏ lọc “chờ bàn giao” ✕</button>' : '') + '</div>' +
    table(h, rows.slice(pg.start, pg.end).map(o => { const n = orderNext(o); return tr(['<b class="mono">' + o.id + '</b>', esc(S().customers.find(c => c.id === o.customer).name), dk(o.deadline) + '<div class="sub">' + esc(o.window) + '</div>', [o.lines.length, 'num'], [N1(E.orderWeight(o).kg) + ' kg', 'num'], o.wave ? '<span class="mono">' + o.wave + '</span>' : '—', bd(o.status), n ? esc(n[0]) : '—'], 'class="click" data-go="phieu-xuat--' + o.id + '"', h); }), 'stack-sm') + pg.html;
} };
ROUTES['tao-phieu-xuat'] = { title: 'Tạo phiếu xuất', perm: 'outbound.create', view() {
  if (!ui.draft.ord) { ui.draft.ord = { customer: '', dest: '', deadline: E.addDays(E.today(), 1), window: 'Sáng 07:00–11:00', note: '', lines: [{ p: '', unit: '', qty: '' }] }; saveDrafts(); }
  const d = ui.draft.ord;
  return pageHead('Tạo phiếu xuất', 'Hệ thống kiểm tra khả dụng trước khi giữ chỗ, theo FEFO với hàng có hạn dùng và FIFO với hàng còn lại.', '', '<a href="#xuat-kho">Xuất kho</a> ›') +
    '<form class="card" data-f="ord-create" data-draft="ord"><div class="fgrid">' + fld('Khách hàng', sel('customer', [['', '— Chọn —']].concat(S().customers.map(c => [c.id, c.name])), d.customer), true) + fld('Địa chỉ giao', '<input name="dest" value="' + esc(d.dest) + '" placeholder="Mặc định theo khách hàng">') + fld('Hạn giao', '<input type="date" name="deadline" value="' + esc(d.deadline) + '">', true) + fld('Khung giờ giao', sel('window', ['Sáng 07:00–11:00', 'Chiều 13:00–17:00', 'Tối 18:00–21:00'], d.window)) + fld('Ghi chú', '<input name="note" value="' + esc(d.note) + '">') + '</div><h3 style="margin-top:14px">Dòng hàng</h3>' + linesEditor('ord', d) +
    '<div id="ord-err"></div><div class="row end" style="margin-top:12px"><button type="button" class="btn" data-act="draft-clear" data-k="ord">Xóa biểu mẫu</button><button class="btn" name="mode" value="draft">Lưu nháp</button>' + (E.can('outbound.reserve') ? '<button class="btn pri" name="mode" value="reserve">Lưu và giữ chỗ</button>' : '') + '</div></form>';
} };
ROUTES['phieu-xuat'] = { title: 'Phiếu xuất', perm: 'outbound.view', view(id) {
  const o = E.O(id); if (!o) return notFound('phiếu xuất ' + id);
  const c = S().customers.find(x => x.id === o.customer), n = orderNext(o), w = o.wave && S().waves.find(x => x.id === o.wave);
  let act = '';
  if (['Nháp', 'Thiếu hàng'].includes(o.status) && E.can('outbound.reserve')) act += '<button class="btn pri" data-act="ord-reserve" data-id="' + id + '">' + (o.status === 'Thiếu hàng' ? 'Kiểm tra và giữ chỗ lại' : 'Giữ chỗ') + '</button>';
  if (o.status === 'Đã giữ chỗ' && E.can('wave.manage')) act += '<a class="btn pri" href="#dot-lay-hang">Đưa vào đợt lấy hàng</a>';
  if (!['Hoàn tất', 'Đã hủy'].includes(o.status) && E.can('order.cancel')) act += '<button class="btn danger" data-act="ord-cancel" data-id="' + id + '">Hủy phiếu</button>';
  act += '<button class="btn" data-act="print-slip" data-id="' + id + '">' + ic('print') + ' Phiếu giao hàng</button>';
  if (['Chờ bàn giao', 'Hoàn tất'].includes(o.status)) act += '<button class="btn" data-act="print-ship" data-id="' + id + '">Nhãn vận chuyển</button>';
  const h = ['Hàng hóa', ['Yêu cầu', 'num'], 'Nguồn cấp (lô · HSD · ô)', ['Đã lấy', 'num'], 'Khả dụng hiện tại'];
  const rows = o.lines.map(l => { const p = P(l.p), av = E.pickCandidates(l.p).reduce((s, x) => s + x.q, 0);
    return tr([skuLink(l.p) + '<div class="sub">' + p.policy + (p.policy === 'FEFO' ? ' · hết hạn trước xuất trước' : ' · nhập trước xuất trước') + '</div>', ['<b>' + N(l.qty) + ' ' + l.unit + '</b><div class="sub">' + qty(p, l.base) + '</div>', 'num'], l.alloc.length ? l.alloc.map(a => lotLink(a.lot) + ' · HSD ' + dk((E.lotOf(a.lot) || {}).exp) + ' · ' + binLink(a.bin) + ' · <b>' + N(a.qty) + '</b>').join('<br>') + (l.alloc.length > 1 ? '<div class="sub">Cấp từ ' + l.alloc.length + ' lô/ô</div>' : '') : '<span class="sub">Chưa giữ chỗ</span>', [qty(p, l.picked) + (l.short ? '<div style="color:var(--red)">thiếu ' + N(l.short) + '</div>' : ''), 'num'], ['Nháp', 'Thiếu hàng'].includes(o.status) ? (av >= l.base ? bd('Đủ: ' + N(av), 'ok') : bd('Thiếu: có ' + N(av) + '/' + N(l.base), 'red')) : '—'], '', h); });
  let work = '';
  if (o.status === 'Thiếu hàng' && o.shortInfo) work += '<div class="err">Không đủ hàng khả dụng: ' + o.shortInfo.map(s => esc(pname(s.p)) + ' cần ' + N(s.need) + ', có ' + N(s.avail)).join('; ') + '. Chưa giữ chỗ đơn vị nào.</div>';
  if (o.status === 'Chờ đóng gói') {
    const bad = o.lines.filter(l => l.picked !== l.base);
    work += '<div class="card"><h2>Đóng gói</h2>' + table(['Hàng hóa', ['Yêu cầu', 'num'], ['Đã lấy tại khu đóng gói', 'num'], 'Đối chiếu'], o.lines.map(l => tr([esc(pname(l.p)), [qty(l.p, l.base), 'num'], [qty(l.p, l.picked), 'num'], l.picked === l.base ? bd('Khớp', 'ok') : bd('Lệch ' + N(l.picked - l.base), 'red')]))) +
      (bad.length && !o.shortApproved ? '<div class="next block" style="margin-top:10px">Số đã lấy chưa đủ. Quản lý kho cần duyệt giao thiếu. ' + (E.can('outbound.create') ? '<button class="btn sm pri" data-act="short-ok" data-id="' + id + '">Duyệt giao thiếu</button>' : '') + '</div>' : '') +
      (E.can('pack.do') ? '<form data-f="pack" data-id="' + id + '" style="margin-top:12px"><div class="fgrid" style="align-items:end">' + fld('Quét mã phiếu xuất', '<input name="scan" id="pack-scan" placeholder="' + id + '" autocomplete="off">', true) + fld('Số kiện', '<input name="cartons" type="number" min="1" value="' + Math.max(1, Math.ceil(o.lines.reduce((s, l) => s + l.picked / P(l.p).factor, 0))) + '">') + '<button class="btn pri">Xác nhận đóng gói</button></div><div id="pack-err"></div></form>' : '') + '</div>';
  }
  if (o.status === 'Chờ bàn giao' && E.can('handover.do')) {
    work += '<div class="card"><h2>Bàn giao vận chuyển</h2><form data-f="handover" data-id="' + id + '"><div class="fgrid">' + fld('Họ tên tài xế', '<input name="driver" required>', true) + fld('Biển số xe', '<input name="plate" placeholder="51C-123.45">') + fld('Thời điểm bàn giao', '<input value="' + dt(E.now()) + '" disabled>') + '</div><div style="margin-top:10px">' + fld('Chữ ký tài xế', '<canvas class="sig" id="sig-' + id + '" aria-label="Khung ký tên"></canvas>', true) + '<button type="button" class="btn sm" data-act="sig-clear" data-id="' + id + '" style="margin-top:6px">Ký lại</button></div><div id="ho-err"></div><div class="sticky-act"><button class="btn pri lg">Hoàn tất xuất kho</button></div></form></div>';
  }
  if (o.status === 'Hoàn tất' && o.handover) work += '<div class="card"><h2>Đã bàn giao</h2><dl class="kv"><dt>Tài xế</dt><dd>' + esc(o.handover.driver) + ' ' + esc(o.handover.plate || '') + '</dd><dt>Thời điểm</dt><dd>' + dt(o.handover.ts) + '</dd><dt>Người bàn giao</dt><dd>' + esc(uname(o.handover.by)) + '</dd></dl>' + (o.handover.signature ? '<img alt="Chữ ký tài xế" src="' + esc(o.handover.signature) + '" style="max-width:280px;border:1px solid var(--line);border-radius:6px;margin-top:8px">' : '') + (E.can('handover.do') ? '<div style="margin-top:10px"><button class="btn" data-act="ho-again" data-id="' + id + '">Thử xác nhận bàn giao lần nữa</button> <span class="sub">(minh họa chống ghi sổ hai lần)</span></div>' : '') + '</div>';
  if (o.status === 'Đã hủy') work += '<div class="note">Đã hủy lúc ' + dt(o.cancel.ts) + ' bởi ' + esc(uname(o.cancel.by)) + ': ' + esc(o.cancel.reason) + (o.cancel.returnTask ? ' · Hàng đã lấy được trả về ô qua nhiệm vụ <a class="mono" href="#nhiem-vu--' + o.cancel.returnTask + '">' + o.cancel.returnTask + '</a> ' + bd(E.T(o.cancel.returnTask).status) : '') + '</div>';
  const steps = o.status === 'Thiếu hàng' || o.status === 'Đã hủy' ? stepper(OSTEPS, 'Nháp', o.status) : stepper(OSTEPS, o.status);
  return pageHead('Phiếu xuất <span class="mono">' + id + '</span> ' + bd(o.status), esc(c.name) + ' · Hạn giao ' + dk(o.deadline) + ' · ' + esc(o.window), act, '<a href="#xuat-kho">Xuất kho</a> ›') + steps + (n ? nextBox(n[0], n[1], n[2]) : '') +
    '<div class="card"><dl class="kv" style="grid-template-columns:max-content 1fr max-content 1fr"><dt>Khách hàng</dt><dd>' + esc(c.name) + '</dd><dt>Địa chỉ giao</dt><dd>' + esc(o.dest) + '</dd><dt>Đợt lấy hàng</dt><dd>' + (w ? '<span class="mono">' + w.id + '</span> · <a href="#nhiem-vu--' + w.task + '">' + w.task + '</a> · ' + esc(uname(w.picker)) : '—') + '</dd><dt>Khối lượng ước tính</dt><dd>' + N1(E.orderWeight(o).kg) + ' kg · ' + N1(E.orderWeight(o).l) + ' L</dd><dt>Người lập</dt><dd>' + esc(uname(o.by)) + ' · ' + dt(o.created) + '</dd><dt>Ghi chú</dt><dd>' + esc(o.note || '—') + '</dd></dl></div>' +
    '<div class="card"><h2>Dòng hàng và phân bổ lô/ô</h2>' + table(h, rows, 'stack-sm') + '</div>' + work + movesCard(m => m.doc && m.doc.id === id);
}, after(id) { setupSig(id); } };
function setupSig(id) {
  const cv = document.getElementById('sig-' + id); if (!cv) return;
  const r = cv.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2;
  const g = cv.getContext('2d'); g.scale(2, 2); g.lineWidth = 2.2; g.lineCap = 'round'; g.strokeStyle = '#102A1B';
  let drawing = false, any = false;
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
  cv.onpointerdown = e => { drawing = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); g.beginPath(); g.moveTo(x, y); };
  cv.onpointermove = e => { if (!drawing) return; const [x, y] = pt(e); g.lineTo(x, y); g.stroke(); any = true; };
  cv.onpointerup = () => { drawing = false; if (any) ui.sig[id] = cv.toDataURL('image/png'); };
}

/* --- đợt lấy hàng --- */
ROUTES['dot-lay-hang'] = { title: 'Tạo đợt lấy hàng', perm: 'wave.manage', view() {
  const cand = S().orders.filter(o => o.status === 'Đã giữ chỗ');
  ui.sel.wave = (ui.sel.wave || []).filter(id => cand.some(o => o.id === id));
  const ids = ui.sel.wave, pv = ids.length ? E.previewWave(ids) : null;
  const pickers = S().users.filter(u => u.role === 'NVLH' && !u.locked);
  ui.sel.picker = ui.sel.picker || pickers[0].id;
  const h = ['', 'Phiếu', 'Khách hàng', 'Hạn giao / khung giờ', 'Dãy kệ', ['Khối lượng', 'num'], ['Thể tích', 'num']];
  const rows = cand.map(o => { const w = E.orderWeight(o); return tr(['<input type="checkbox" data-act-change="wave-toggle" data-id="' + o.id + '" ' + (ids.includes(o.id) ? 'checked' : '') + ' aria-label="Chọn ' + o.id + '">', '<a class="mono" href="#phieu-xuat--' + o.id + '">' + o.id + '</a>', esc(S().customers.find(c => c.id === o.customer).name), dk(o.deadline) + ' · ' + esc(o.window), E.orderAisles(o).join(', '), [N1(w.kg) + ' kg', 'num'], [N1(w.l) + ' L', 'num']], ids.includes(o.id) ? 'class="sel"' : '', h); });
  let prev = '';
  if (pv) {
    const ok = pv.windows.length === 1 && pv.weight.kg <= pv.cart.kg && pv.weight.l <= pv.cart.l;
    prev = '<div class="card"><h2>Xem trước tuyến lấy hàng</h2><div class="grid g3"><div class="kpi" style="cursor:default"><div class="l">Chữ S (S-shape)</div><div class="v">' + N(pv.route.S.dist) + ' m</div><div class="sub">ước tính</div></div><div class="kpi" style="cursor:default"><div class="l">Quay đầu (Return)</div><div class="v">' + N(pv.route.R.dist) + ' m</div><div class="sub">ước tính</div></div><div class="kpi" style="cursor:default"><div class="l">Chọn</div><div class="v" style="font-size:18px">' + esc(pv.route.chosenName) + '</div><div class="sub">' + (pv.route.adjusted ? 'Đổi thứ tự nặng trước, dễ vỡ sau → ' + N(pv.route.dist) + ' m' : 'Quãng đường ngắn hơn') + '</div></div></div>' +
      '<p class="sub">Xe đẩy: ' + N1(pv.weight.kg) + '/' + pv.cart.kg + ' kg · ' + N1(pv.weight.l) + '/' + pv.cart.l + ' L · ' + pv.stops.length + ' điểm dừng · Khung giao: ' + esc(pv.windows.map(x => dk(x.slice(0, 10)) + x.slice(10)).join(' | ')) + '</p>' +
      (ok ? '' : '<div class="err">' + (pv.windows.length > 1 ? 'Các phiếu khác hạn giao/khung giờ — không tương thích để gộp. ' : '') + (pv.weight.kg > pv.cart.kg || pv.weight.l > pv.cart.l ? 'Vượt giới hạn xe đẩy.' : '') + '</div>') +
      '<div class="grid g2"><div>' + routeSvg(pv.route.order) + '</div><ol class="stoplist">' + pv.route.order.map((s, i) => '<li><span class="n">' + (i + 1) + '</span><div><b class="mono">' + s.bin + '</b> · ' + esc(pname(s.p)) + ' · lô ' + esc(s.lot) + '<div class="sub">' + qty(s.p, s.qty) + ' · ' + s.o + (P(s.p).fragile ? ' · dễ vỡ' : '') + '</div></div></li>').join('') + '</ol></div></div>';
  }
  return pageHead('Tạo đợt lấy hàng', 'Gộp phiếu cùng hạn giao/khung giờ, trong giới hạn xe đẩy. Giữ chỗ chuyển sang “Đã phân bổ” đúng một lần.', '', '<a href="#xuat-kho">Xuất kho</a> ›') +
    '<div class="card">' + table(h, rows, 'stack-sm', 'Không có phiếu nào ở trạng thái “Đã giữ chỗ”.') + '<div class="row" style="margin-top:12px;align-items:end">' + fld('Nhân viên lấy hàng', sel('picker', pickers.map(u => [u.id, u.name]), ui.sel.picker, 'data-act-change="wave-picker"')) + '<button class="btn pri" data-act="wave-create" ' + (ids.length ? '' : 'disabled') + '>Tạo đợt và giao nhiệm vụ</button></div></div>' + prev;
} };
function routeSvg(order, curIdx) {
  const sx = x => (x + 1) * 10, sy = y => (y + 12) * 10;
  let s = '<svg viewBox="0 0 520 540" role="img" aria-label="Tuyến lấy hàng trên sơ đồ"><rect x="0" y="0" width="520" height="540" fill="#FAFCFB"/>';
  E.AISLES.forEach(a => { const x = E.GEO.ax(a); s += '<rect x="' + sx(x - 1) + '" y="' + sy(E.GEO.front) + '" width="20" height="' + (E.GEO.back - E.GEO.front) * 10 + '" fill="#EEF2EF"/>'; for (let r = 1; r <= 10; r++) s += '<rect x="' + sx(x - 4.5) + '" y="' + sy(E.GEO.ry(r) - 1.3) + '" width="34" height="26" fill="#fff" stroke="#CBD5D0"/>'; s += '<text x="' + sx(x) + '" y="' + (sy(E.GEO.front) - 6) + '" text-anchor="middle" font-size="16" font-weight="700" fill="#14532D">' + a + '</text>'; });
  s += '<rect x="' + sx(1) + '" y="' + sy(-10) + '" width="70" height="50" fill="#ECFDF3" stroke="#15803D"/><text x="' + sx(4.5) + '" y="' + sy(-4.5) + '" text-anchor="middle" font-size="13" fill="#14532D">Đóng gói</text>';
  let pts = [[E.GEO.depot.x, -5], [E.GEO.depot.x, E.GEO.front]];
  order.forEach(st => { const p = E.binPos(st.bin), last = pts[pts.length - 1]; if (last[0] !== p.x) { const via = (last[1] - E.GEO.front) + (p.y - E.GEO.front) <= (E.GEO.back - last[1]) + (E.GEO.back - p.y) ? E.GEO.front : E.GEO.back; pts.push([last[0], via], [p.x, via]); } pts.push([p.x, p.y]); });
  const lp = pts[pts.length - 1]; pts.push([lp[0], E.GEO.front], [E.GEO.depot.x, E.GEO.front], [E.GEO.depot.x, -5]);
  s += '<polyline points="' + pts.map(p => sx(p[0]) + ',' + sy(p[1])).join(' ') + '" fill="none" stroke="#15803D" stroke-width="3" stroke-dasharray="6 4"/>';
  order.forEach((st, i) => { const p = E.binPos(st.bin); s += '<circle cx="' + sx(p.x) + '" cy="' + sy(p.y) + '" r="11" fill="' + (i === curIdx ? '#D97706' : '#14532D') + '"/><text x="' + sx(p.x) + '" y="' + (sy(p.y) + 4) + '" text-anchor="middle" font-size="12" font-weight="700" fill="#fff">' + (i + 1) + '</text>'; });
  return s + '<text x="10" y="532" font-size="12" fill="#52606D">Đường nét đứt: tuyến ước tính theo lối đi chính (trước/sau)</text></svg>';
}

/* ---------- NHIỆM VỤ ---------- */
function myWork() {
  const me = E.actor(), cards = [];
  S().tasks.filter(t => t.assignee === me && !['Hoàn tất', 'Đã hủy'].includes(t.status)).forEach(t => {
    let code = '', what = '';
    if (t.type === 'PUTAWAY') { code = 'NHAN-01 → ô kệ'; what = qty(t.p, t.remaining) + ' · ' + esc(pname(t.p)) + ' · lô ' + esc(t.lot); }
    if (t.type === 'PICK') { const left = t.stops.filter(s => s.status === 'Chờ lấy'); code = left[0] ? left[0].bin : '—'; what = left.length + ' điểm dừng còn lại · đợt ' + t.doc.id; }
    if (t.type === 'REPLEN' || t.type === 'RESLOT') { code = t.from + ' → ' + t.to; what = esc(pname(t.p)) + ' · lô ' + esc(t.lot); }
    if (t.type === 'RETURN') { code = 'DG-01 → ô kệ'; what = t.stops.filter(s => s.status === 'Chờ trả').length + ' dòng trả về · phiếu ' + t.doc.id; }
    cards.push('<a class="taskcard" href="#nhiem-vu--' + t.id + '"><div style="flex:1"><div class="sub">' + TASKT[t.type] + ' · <span class="mono">' + t.id + '</span></div><div class="code mono">' + esc(code) + '</div><div>' + what + '</div></div>' + bd(t.status) + '</a>');
  });
  S().counts.filter(c => c.assignee === me && c.status === 'Đang đếm').forEach(c => cards.push('<a class="taskcard amber" href="#kiem-ke--' + c.id + '"><div style="flex:1"><div class="sub">Kiểm kê · <span class="mono">' + c.id + '</span>' + (c.blind ? ' · đếm mù' : '') + '</div><div class="code mono">' + esc(c.bins.slice(0, 3).join(', ')) + (c.bins.length > 3 ? '…' : '') + '</div><div>' + c.lines.filter(l => l.counted == null || l.recount).length + ' dòng cần đếm</div></div>' + bd(c.status) + '</a>'));
  if (E.can('inbound.receive')) S().receipts.filter(r => r.receiver === me && ['Chờ tiếp nhận', 'Đang kiểm hàng'].includes(r.status)).forEach(r => cards.push('<a class="taskcard amber" href="#phieu-nhap--' + r.id + '"><div style="flex:1"><div class="sub">Tiếp nhận · <span class="mono">' + r.id + '</span> · dự kiến ' + dk(r.eta) + '</div><div class="code">' + esc(S().suppliers.find(s => s.id === r.supplier).name) + '</div><div>' + r.lines.map(l => esc(pname(l.p)) + ' × ' + l.expQty + ' ' + l.unit).join(', ') + '</div></div>' + bd(r.status) + '</a>'));
  if (E.can('pack.do')) S().orders.filter(o => ['Chờ đóng gói', 'Chờ bàn giao'].includes(o.status)).forEach(o => cards.push('<a class="taskcard" href="#phieu-xuat--' + o.id + '"><div style="flex:1"><div class="sub">' + (o.status === 'Chờ đóng gói' ? 'Đóng gói' : 'Bàn giao') + ' · <span class="mono">' + o.id + '</span></div><div class="code">' + esc(S().customers.find(c => c.id === o.customer).name) + '</div><div>Hạn giao ' + dk(o.deadline) + ' · ' + esc(o.window) + '</div></div>' + bd(o.status) + '</a>'));
  return cards;
}
ROUTES['nhiem-vu'] = { title: 'Nhiệm vụ kho', perm: 'tasks.view|task.do', view(id) {
  if (id) return taskView(id);
  const mine = myWork();
  const mineHtml = '<div class="grid g2">' + (mine.join('') || '<div class="card"><p class="sub">Bạn không có nhiệm vụ đang mở. Quản lý kho sẽ giao nhiệm vụ khi có hàng đến hoặc đơn cần lấy.</p></div>') + '</div>';
  if (!E.can('tasks.view')) return pageHead('Nhiệm vụ của tôi', 'Chạm vào một nhiệm vụ để bắt đầu. Tiến độ quét được lưu, có thể làm tiếp sau khi tải lại trang.') + mineHtml;
  const r = 'nhiem-vu', ty = F(r, 'type', ''), st = F(r, 'st', 'open'), who = F(r, 'who', '');
  const rows = S().tasks.filter(t => (!ty || t.type === ty) && (st === 'all' || (st === 'open' ? !['Hoàn tất', 'Đã hủy'].includes(t.status) : t.status === st)) && (!who || t.assignee === who));
  const pg = pager(r, rows.length);
  const workers = S().users.filter(u => ['NVTN', 'NVLH'].includes(u.role));
  const h = ['Nhiệm vụ', 'Loại', 'Nội dung', 'Người thực hiện', 'Trạng thái', 'Tạo lúc'];
  const rep = E.replenSuggestions(), rs = E.reslotProposals();
  return pageHead('Nhiệm vụ kho', 'Giao, theo dõi và thực hiện nhiệm vụ cất hàng, lấy hàng, bổ sung, trả kệ và sắp xếp lại vị trí.') +
    '<div class="grid g2"><div class="card"><h2>Đề xuất bổ sung ô lấy hàng</h2>' + table(['Ô lấy hàng', 'Hàng hóa', ['Hiện có / tối thiểu', 'num'], 'Nguồn dự trữ', ['Đề xuất', 'num'], ''], rep.map(x => tr([binLink(x.bin), esc(pname(x.p)), [N(x.cur) + ' / ' + N(x.min), 'num'], x.src ? binLink(x.src) + ' · lô ' + esc(x.lot) + '<div class="sub">nguồn có ' + N(x.srcQty) + ' · ô đích chứa thêm ' + N(x.capQ) + '</div>' : '<span class="sub">Không có hàng dự trữ</span>', [x.qty ? qty(x.p, x.qty) : '—', 'num'], x.open ? '<a class="mono" href="#nhiem-vu--' + x.open + '">' + x.open + '</a>' : x.src && E.can('replen.manage') ? '<button class="btn sm pri" data-act="replen" data-bin="' + x.bin + '">Tạo nhiệm vụ bổ sung</button>' : ''])), 'stack-sm', 'Không có ô nào dưới mức tối thiểu.') + '</div>' +
    '<div class="card"><h2>Đề xuất sắp xếp lại vị trí</h2><p class="sub" style="margin-top:-6px">Dựa trên nhu cầu 4 tuần, phân loại ABC và khoảng cách tới cửa xuất.</p>' + table(['Hàng hóa', 'Hiện tại → đề xuất', 'Lý do', ['Ảnh hưởng quãng đường/tuần', 'num'], ''], rs.map(x => tr([esc(pname(x.p)) + ' <span class="sub">(' + P(x.p).abc + ')</span>', binLink(x.from) + ' → ' + binLink(x.to), esc(x.reason), [(x.saving >= 0 ? '−' + N(x.saving) : '+' + N(-x.saving)) + ' m' + (x.frees ? '<div class="sub">giải phóng ô gần cửa</div>' : ''), 'num'], E.can('reslot.approve') ? '<button class="btn sm" data-act="reslot" data-k="' + x.key + '">Duyệt</button>' : ''])), 'stack-sm', 'Không có đề xuất.') + '</div></div>' +
    '<div class="card"><h2>Tất cả nhiệm vụ</h2><div class="filters">' + filterSel(r, 'type', 'Loại', [['', 'Tất cả']].concat(Object.entries(TASKT).filter(x => x[0] !== 'COUNT')), '') + filterSel(r, 'st', 'Trạng thái', [['open', 'Đang mở'], ['all', 'Tất cả'], ['Hoàn tất', 'Hoàn tất']], 'open') + filterSel(r, 'who', 'Người thực hiện', [['', 'Tất cả']].concat(workers.map(u => [u.id, u.name])), '') + '</div>' +
    table(h, rows.slice(pg.start, pg.end).map(t => tr(['<a class="mono" href="#nhiem-vu--' + t.id + '">' + t.id + '</a>', TASKT[t.type], taskSummary(t), E.can('task.assign') && !['Hoàn tất', 'Đã hủy'].includes(t.status) ? sel('as', workers.filter(u => !u.locked && (t.type === 'PICK' ? u.role === 'NVLH' : true)).map(u => [u.id, u.name]), t.assignee, 'data-act-change="reassign" data-id="' + t.id + '" aria-label="Giao cho"') : esc(uname(t.assignee)), bd(t.status), dt(t.created)], '', h)), 'stack-sm') + pg.html + '</div>';
} };
function taskSummary(t) {
  if (t.type === 'PUTAWAY') return esc(pname(t.p)) + ' · lô ' + esc(t.lot) + ' · còn ' + qty(t.p, t.remaining) + ' · ' + docLink(t.doc);
  if (t.type === 'PICK') return t.stops.length + ' điểm dừng · đợt <span class="mono">' + t.doc.id + '</span>';
  if (t.type === 'RETURN') return t.stops.length + ' dòng trả về · ' + docLink(t.doc);
  return esc(pname(t.p)) + ' · ' + t.from + ' → ' + t.to + (t.moved ? ' · đã chuyển ' + N(t.moved) : '');
}
const fbBox = f => f ? '<div class="fb ' + (f.ok ? 'ok' : 'bad') + '" role="status">' + (f.ok ? '✓ ' : '✕ ') + esc(f.msg) + '</div>' : '';
ui.fb = {};
function taskView(id) {
  const t = E.T(id); if (!t) return notFound('nhiệm vụ ' + id);
  const fb = ui.fb[id] = ui.fb[id] || {};
  const head = '<div class="crumb"><a href="#nhiem-vu">' + (E.can('tasks.view') ? 'Nhiệm vụ kho' : 'Nhiệm vụ của tôi') + '</a> › <span class="mono">' + id + '</span></div><div class="row" style="margin-bottom:10px"><h1 style="flex:1">' + TASKT[t.type] + ' <span class="mono">' + id + '</span></h1>' + bd(t.status) + '</div>';
  const mine = t.assignee === E.actor();
  const notMine = !mine ? '<div class="note" style="margin-bottom:10px">Nhiệm vụ giao cho <b>' + esc(uname(t.assignee)) + '</b>. ' + (E.can('task.do') ? '' : 'Bạn chỉ xem được tiến độ.') + '</div>' : '';
  if (!ui.nonce[id]) ui.nonce[id] = Math.random().toString(36).slice(2);
  const canDo = E.can('task.do') && (mine || E.can('task.assign'));
  if (t.status === 'Hoàn tất') {
    let body = '<div class="okbox">Nhiệm vụ hoàn tất lúc ' + dt(t.done) + '.</div>';
    if (t.type === 'PICK') body += '<ol class="stoplist" style="margin-top:10px">' + t.stops.map(s => '<li class="done"><span class="n">' + s.n + '</span><div><b class="mono">' + s.bin + '</b> · ' + esc(pname(s.p)) + ' · lô ' + esc(s.lot) + '<div class="sub">' + N(s.picked) + '/' + N(s.qty) + ' · ' + s.o + '</div></div>' + bd(s.status) + '</li>').join('') + '</ol>' + (() => { const w = S().waves.find(x => x.id === t.doc.id); return w ? '<div class="card"><h3>Tuyến đã đi: ' + esc(w.strategy) + '</h3><p class="sub">Ước tính: chữ S ' + N(w.distS) + ' m · quay đầu ' + N(w.distR) + ' m' + (w.adjusted ? ' · đã ưu tiên hàng nặng trước, dễ vỡ sau (' + N(w.dist) + ' m)' : '') + '</p>' + routeSvg(t.stops.filter(x => x.status !== 'Đã hủy')) + '</div>' : ''; })();
    return '<div class="task">' + head + body + movesCard(m => m.link === id || (t.type === 'PICK' && m.link === t.doc.id), 'Biến động do nhiệm vụ', 6) + '</div>';
  }
  if (t.type === 'PUTAWAY') {
    const p = P(t.p), sg = E.suggestBins(t.p, t.remaining, t.lot), sc = t.scan || {};
    const target = sc.target || (sg.ranked[0] && sg.ranked[0].bin);
    const cap = target ? (() => { const b = B(target), u = E.binUse(target); return Math.max(0, Math.floor(Math.min((b.maxVol - u.vol) / p.vol, (b.maxLoad - u.wt) / p.wt))); })() : 0;
    const q = Math.min(t.remaining, cap);
    const top = sg.ranked.find(x => x.bin === target);
    return '<div class="task">' + head + notMine + '<div class="stop"><div class="sub">Còn cần cất</div><div class="bigqty">' + qty(p, t.remaining) + '</div><div><b>' + esc(p.name) + '</b> · lô <b class="mono">' + esc(t.lot) + '</b>' + (E.lotOf(t.lot) && E.lotOf(t.lot).exp ? ' · HSD ' + dk(E.lotOf(t.lot).exp) : '') + '</div><div class="sub">Từ Khu tiếp nhận (NHAN-01) · ' + docLink(t.doc) + '</div><hr style="border:0;border-top:1px solid var(--line);margin:12px 0"><div class="sub">Ô đề xuất</div><div class="bigcode mono">' + esc(target || '—') + '</div>' + (top ? '<div>' + esc(target) + ' · ' + esc(top.reason) + '</div>' : sc.alt ? '<div>Ô thay thế đã chọn, đáp ứng mọi ràng buộc.</div>' : '') + '</div>' +
      '<details style="margin-top:10px"><summary>Ô thay thế hợp lệ (' + sg.ranked.length + ') · ô bị loại (' + sg.excluded.length + ')</summary><div class="tw" style="margin-top:8px">' + '<table><thead><tr><th>Ô</th><th class="num">Điểm</th><th>Lý do</th><th></th></tr></thead><tbody>' + sg.ranked.slice(0, 6).map(x => '<tr><td class="mono">' + x.bin + '</td><td class="num">' + x.score + '</td><td>' + esc(x.reason) + '</td><td>' + (x.bin !== target ? '<button class="btn sm" data-act="put-target" data-id="' + id + '" data-bin="' + x.bin + '">Chọn</button>' : bd('Đang chọn', 'ok')) + '</td></tr>').join('') + '</tbody></table></div><p class="sub">Ví dụ ô bị loại: ' + sg.excluded.filter(x => !B(x.bin).special).slice(0, 5).map(x => '<span class="mono">' + x.bin + '</span> (' + esc(x.why.join('; ')) + ')').join(' · ') + '</p></details>' +
      (canDo ? '<div class="checks"><div class="chk ' + (sc.itemOk ? 'done' : '') + '"><span class="dot">1</span><div style="flex:1"><b>Quét hàng hoặc lô</b>' + scanInput('sc-item', 'SKU, mã vạch hoặc lô ' + t.lot, 'put-item', sc.item) + fbBox(fb.item) + '</div></div><div class="chk ' + (sc.binOk ? 'done' : '') + '"><span class="dot">2</span><div style="flex:1"><b>Di chuyển hàng, quét ô đích</b>' + scanInput('sc-bin', 'Quét nhãn ô ' + (target || ''), 'put-bin', sc.bin) + fbBox(fb.bin) + '</div></div></div><div class="sticky-act"><div class="sub" style="margin-bottom:4px">Số lượng cất vào ô này · ô chứa thêm tối đa ' + N(cap) + ' ' + p.unit + ' · có thể tách sang nhiều ô</div><div class="row" style="flex-wrap:nowrap"><input id="put-qty" aria-label="Số lượng cất" type="number" min="1" max="' + t.remaining + '" value="' + q + '" style="width:110px;flex:none;font-size:18px;min-height:52px;text-align:right"><span style="flex:none">' + p.unit + '</span><button class="btn pri lg" style="flex:1" data-act="put-confirm" data-id="' + id + '" ' + (sc.itemOk && sc.binOk ? '' : 'disabled') + '>Xác nhận cất hàng</button></div></div>' : '') +
      (t.log.length ? '<div class="card"><h3>Đã cất</h3>' + t.log.map(x => binLink(x.bin) + ' · ' + qty(p, x.qty) + ' · ' + dt(x.ts)).join('<br>') + '</div>' : '') + '</div>';
  }
  if (t.type === 'PICK') {
    const w = S().waves.find(x => x.id === t.doc.id);
    const idx = t.stops.findIndex(s => s.status === 'Chờ lấy'), s = t.stops[idx], sc = t.scan && t.scan.idx === idx ? t.scan : {};
    const list = '<div class="card"><div class="row"><h3 style="flex:1;margin:0">Tuyến ' + esc(w.strategy) + '</h3><span class="sub">Ước tính: S-shape ' + N(w.distS) + ' m · Return ' + N(w.distR) + ' m' + (w.adjusted ? ' · đã ưu tiên nặng trước, dễ vỡ sau (' + N(w.dist) + ' m)' : '') + '</span></div><ol class="stoplist">' + t.stops.map((x, i) => '<li class="' + (i === idx ? 'cur' : x.status !== 'Chờ lấy' ? 'done' : '') + '"><span class="n">' + x.n + '</span><div style="flex:1"><b class="mono">' + x.bin + '</b> · ' + esc(pname(x.p)) + '<div class="sub">lô ' + esc(x.lot) + ' · ' + qty(x.p, x.qty) + ' · ' + x.o + (x.repl ? ' · thay thế' : '') + '</div></div>' + (x.status !== 'Chờ lấy' ? bd(x.status) : '') + '</li>').join('') + '</ol><details><summary>Xem tuyến trên sơ đồ</summary>' + routeSvg(t.stops, idx) + '</details></div>';
    if (t.status === 'Chờ thực hiện') return '<div class="task">' + head + notMine + '<div class="stop"><div class="sub">Đợt ' + w.id + ' · ' + w.orders.join(', ') + '</div><div class="bigqty">' + t.stops.length + ' điểm dừng</div><div>Xe đẩy ' + N1(w.weight.kg) + ' kg · tuyến ' + esc(w.strategy) + '</div></div>' + (canDo ? '<div class="sticky-act"><button class="btn pri lg" data-act="task-start" data-id="' + id + '">Bắt đầu lấy hàng</button></div>' : '') + list + '</div>';
    if (!s) return '<div class="task">' + head + list + '</div>';
    const p = P(s.p), lot = E.lotOf(s.lot);
    return '<div class="task">' + head + notMine + '<div class="stop"><div class="sub">Điểm dừng ' + (idx + 1) + '/' + t.stops.length + ' · còn ' + t.stops.filter(x => x.status === 'Chờ lấy').length + ' điểm · phiếu ' + s.o + '</div><div class="bigcode mono">' + s.bin + '</div><div style="font-size:17px"><b>' + esc(p.name) + '</b></div><div>Lô <b class="mono">' + esc(s.lot) + '</b>' + (lot && lot.exp ? ' · HSD ' + dk(lot.exp) : '') + (p.fragile ? ' · <b style="color:var(--amber)">Dễ vỡ</b>' : '') + '</div><div class="bigqty" style="margin-top:6px">' + qty(p, s.qty) + '</div></div>' +
      (canDo ? '<div class="checks"><div class="chk ' + (sc.bin ? 'done' : '') + '"><span class="dot">1</span><div style="flex:1"><b>Quét ô kệ trước</b>' + scanInput('sc-bin', 'Quét nhãn ô ' + s.bin, 'pick-bin', sc.binCode) + fbBox(fb.bin) + '</div></div><div class="chk ' + (sc.item ? 'done' : '') + '"><span class="dot">2</span><div style="flex:1"><b>Quét hàng hoặc lô</b>' + scanInput('sc-item', 'SKU, mã vạch hoặc lô ' + s.lot, 'pick-item', sc.itemCode, sc.bin ? '' : 'disabled') + fbBox(fb.item) + '</div></div></div><div class="sticky-act"><div class="row" style="flex-wrap:nowrap"><button class="btn lg" style="flex:1" data-act="pick-short" data-id="' + id + '" data-i="' + idx + '">Báo thiếu hàng</button><button class="btn pri lg" style="flex:2" data-act="pick-confirm" data-id="' + id + '" data-i="' + idx + '" ' + (sc.bin && sc.item ? '' : 'disabled') + '>Đã lấy ' + N(s.qty) + ' ' + p.unit + '</button></div></div>' : '') + list + '</div>';
  }
  if (t.type === 'REPLEN' || t.type === 'RESLOT') {
    const sc = t.scan || {}, p = P(t.p);
    return '<div class="task">' + head + notMine + (t.reason ? '<div class="note" style="margin-bottom:10px">Lý do: ' + esc(t.reason) + '</div>' : '') + '<div class="stop"><div class="sub">' + (t.type === 'REPLEN' ? 'Bổ sung từ ô dự trữ lên ô lấy hàng' : 'Chuyển toàn bộ hàng khả dụng sang ô mới') + '</div><div class="bigcode mono" style="font-size:clamp(26px,7vw,40px)">' + t.from + ' → ' + t.to + '</div><div><b>' + esc(p.name) + '</b> · lô <b class="mono">' + esc(t.lot) + '</b></div><div class="bigqty">' + (t.type === 'REPLEN' ? qty(p, t.qty) : 'Toàn bộ ' + qty(p, E.buckets({ bin: t.from, p: t.p, st: 'AVAIL', lot: t.lot }).reduce((a, b) => a + b.q, 0))) + '</div><div class="sub">Nguồn khả dụng ' + qty(p, E.buckets({ bin: t.from, p: t.p, st: 'AVAIL', lot: t.lot }).reduce((a, b) => a + b.q, 0), true) + ' · Tổng tồn kho không đổi, chỉ đổi vị trí.</div></div>' +
      (canDo ? '<div class="checks"><div class="chk ' + (sc.from ? 'done' : '') + '"><span class="dot">1</span><div style="flex:1"><b>Quét ô nguồn</b>' + scanInput('sc-from', 'Ô ' + t.from, 'xf-from', sc.fromCode) + fbBox(fb.from) + '</div></div><div class="chk ' + (sc.item ? 'done' : '') + '"><span class="dot">2</span><div style="flex:1"><b>Quét hàng/lô</b>' + scanInput('sc-item', 'Lô ' + t.lot, 'xf-item', sc.itemCode) + fbBox(fb.item) + '</div></div><div class="chk ' + (sc.to ? 'done' : '') + '"><span class="dot">3</span><div style="flex:1"><b>Quét ô đích</b>' + scanInput('sc-to', 'Ô ' + t.to, 'xf-to', sc.toCode) + fbBox(fb.to) + '</div></div></div><div class="sticky-act"><button class="btn pri lg" data-act="xf-confirm" data-id="' + id + '" ' + (sc.from && sc.item && sc.to ? '' : 'disabled') + '>Xác nhận chuyển</button></div>' : '') + '</div>';
  }
  if (t.type === 'RETURN') {
    const idx = t.stops.findIndex(s => s.status === 'Chờ trả'), s = t.stops[idx], sc = t.scan && t.scan.idx === idx ? t.scan : {};
    return '<div class="task">' + head + notMine + '<div class="stop"><div class="sub">Trả hàng đã lấy của phiếu hủy ' + docLink(t.doc) + ' · dòng ' + (idx + 1) + '/' + t.stops.length + '</div><div class="bigcode mono">' + esc(s.bin) + '</div><div><b>' + esc(pname(s.p)) + '</b> · lô ' + esc(s.lot) + '</div><div class="bigqty">' + qty(s.p, s.qty) + '</div><div class="sub">Từ Khu đóng gói (DG-01). Tồn khả dụng chỉ tăng sau khi quét trả về ô.</div></div>' +
      (canDo ? '<div class="checks"><div class="chk ' + (sc.item ? 'done' : '') + '"><span class="dot">1</span><div style="flex:1"><b>Quét hàng/lô</b>' + scanInput('sc-item', 'Lô ' + s.lot, 'ret-item', sc.itemCode) + fbBox(fb.item) + '</div></div><div class="chk ' + (sc.bin ? 'done' : '') + '"><span class="dot">2</span><div style="flex:1"><b>Quét ô trả về</b>' + scanInput('sc-bin', 'Ô ' + s.bin, 'ret-bin', sc.binCode) + fbBox(fb.bin) + '</div></div></div><div class="sticky-act"><button class="btn pri lg" data-act="ret-confirm" data-id="' + id + '" data-i="' + idx + '" ' + (sc.item && sc.bin ? '' : 'disabled') + '>Xác nhận trả về ô</button></div>' : '') + '</div>';
  }
  return '<div class="task">' + head + '</div>';
}
