/* ---------- KIỂM KÊ ---------- */
ROUTES['kiem-ke'] = { title: 'Kiểm kê', perm: 'count.view|count.do', view(id) {
  if (id && !id.startsWith('new-')) return countView(id);
  const presetBin = id && id.startsWith('new-') ? id.slice(4) : '';
  const mgr = E.can('count.manage'), me = E.actor();
  const sessions = S().counts.filter(c => mgr || E.can('count.view') || c.assignee === me);
  const h = ['Phiên', 'Phạm vi', 'Người đếm', ['Dòng', 'num'], ['Chênh lệch', 'num'], 'Trạng thái', 'Tạo lúc'];
  const scopeTxt = c => ({ bin: 'Ô ', zone: 'Khu ', sku: 'SKU ', abc: 'Loại ' }[c.type] || '') + (c.type === 'sku' ? P(c.value).sku : c.type === 'zone' ? ({ ALL: 'toàn kho', forward: 'lấy hàng', reserve: 'dự trữ' }[c.value] || 'dãy ' + c.value) : c.value) + (c.blind ? ' · đếm mù' : '');
  const freq = S().settings.abcFreq;
  const due = ['A', 'B', 'C'].map(k => { const ps = S().products.filter(p => p.abc === k); const d = ps.filter(p => (E.now() - (p.lastCounted || 0)) / 864e5 >= freq[k]); return '<div class="kpi" style="cursor:default"><div class="l">Loại ' + k + ' · chu kỳ ' + freq[k] + ' ngày</div><div class="v">' + d.length + '/' + ps.length + '</div><div class="sub">SKU đến hạn kiểm kê vòng</div>' + (mgr && d.length ? '<button class="btn sm" data-act="count-abc" data-v="' + k + '" style="margin-top:6px">Tạo phiên loại ' + k + '</button>' : '') + '</div>'; }).join('');
  const adjs = S().adjs;
  const ah = ['Yêu cầu', 'Nguồn', 'Hàng / lô / ô', ['Sổ sách', 'num'], ['Thực tế', 'num'], ['Chênh lệch', 'num'], 'Lý do', 'Trạng thái', ''];
  const workers = S().users.filter(u => ['NVTN', 'NVLH'].includes(u.role) && !u.locked);
  return pageHead('Kiểm kê', 'Kiểm kê toàn phần và kiểm kê vòng theo khu, ô, SKU hoặc phân loại ABC. Ô đang kiểm kê bị khóa biến động để tránh sai lệch giả.') +
    (mgr ? '<div class="grid g3" style="margin-bottom:14px">' + due + '</div><form class="card" data-f="count-create"><h2>Tạo phiên kiểm kê</h2><div class="fgrid" style="align-items:end">' + fld('Phạm vi', sel('type', [['bin', 'Theo ô'], ['zone', 'Theo khu/dãy'], ['sku', 'Theo SKU'], ['abc', 'Theo loại ABC']], presetBin ? 'bin' : 'bin', 'id="cc-type"')) + fld('Giá trị', '<input name="value" id="cc-val" list="dl-scope" value="' + esc(presetBin) + '" placeholder="VD: A-02-01-01, A, forward, MP-NS500, A">', true) + fld('Người đếm', sel('assignee', workers.map(u => [u.id, u.name + ' · ' + E.ROLES[u.role]]), 'u-lh')) + '<label class="row" style="min-height:36px"><input type="checkbox" name="blind" checked> Đếm mù (ẩn số sổ sách)</label><button class="btn pri">Tạo phiên</button></div><datalist id="dl-scope">' + ['ALL', 'forward', 'reserve'].concat(E.AISLES, S().products.map(p => p.sku)).map(v => '<option value="' + v + '">').join('') + '</datalist><p class="sub">Khu: A–D, “forward” (tầng 1–2, khu lấy hàng), “reserve” (tầng 3, khu dự trữ), “ALL” (toàn phần). SKU: nhập mã SKU. ABC: A, B hoặc C.</p><div id="cc-err"></div></form>' : '') +
    '<div class="card"><h2>Phiên kiểm kê</h2>' + table(h, sessions.map(c => tr(['<a class="mono" href="#kiem-ke--' + c.id + '">' + c.id + '</a>', esc(scopeTxt(c)), esc(uname(c.assignee)), [c.lines.length, 'num'], [c.lines.filter(l => l.counted != null && l.counted !== l.ref).length, 'num'], bd(c.status), dt(c.created)], 'class="click" data-go="kiem-ke--' + c.id + '"', h)), 'stack-sm', 'Chưa có phiên kiểm kê.') + '</div>' +
    (E.can('count.view') ? '<div class="card"><h2>Yêu cầu điều chỉnh tồn kho</h2><p class="sub" style="margin-top:-6px">Chỉ khi được duyệt mới ghi biến động. Từ chối sẽ trả dòng về để đếm lại; lịch sử đếm và duyệt được giữ nguyên.</p>' + table(ah, adjs.map(a => tr(['<a class="mono" href="#' + (a.count ? 'kiem-ke--' + a.count : 'dieu-chinh--' + a.id) + '">' + a.id + '</a>', a.count ? 'Kiểm kê ' + a.count : 'Chứng từ ' + esc(a.link || '—'), esc(pname(a.p)) + '<div class="sub">' + esc(a.lot) + ' · ' + esc(a.bin) + '</div>', [N(a.ref), 'num'], [a.counted == null ? '—' : N(a.counted), 'num'], ['<b>' + (a.delta > 0 ? '+' : '') + N(a.delta) + '</b>', 'num'], esc(a.reason) + (a.rejectNote ? '<div class="sub">QL: ' + esc(a.rejectNote) + '</div>' : ''), bd(a.status) + (a.decidedBy ? '<div class="sub">' + esc(uname(a.decidedBy)) + ' · ' + dt(a.decided) + '</div>' : ''), a.status === 'Chờ duyệt' ? '<div class="row"><button class="btn sm pri" data-act="adj-ok" data-id="' + a.id + '">Duyệt</button><button class="btn sm" data-act="adj-no" data-id="' + a.id + '">Từ chối</button></div>' : ''], '', ah)), 'stack-sm') + '</div>' : '');
} };
function countView(id) {
  const c = E.C(id); if (!c) return notFound('phiên kiểm kê ' + id);
  const mgr = E.can('count.manage') || E.can('count.view'), counter = E.can('count.do') && (c.assignee === E.actor() || E.can('count.manage'));
  const hideRef = c.blind && !mgr;
  const h = ['Ô', 'Hàng / lô'].concat(hideRef ? [] : [['Sổ sách (cố định)', 'num']]).concat([['Đã đếm', 'num']]).concat(hideRef ? [] : [['Chênh lệch', 'num']]).concat(['Lịch sử đếm', 'Điều chỉnh', '']);
  const rows = c.lines.map((l, i) => {
    const a = l.adj && S().adjs.find(x => x.id === l.adj), diff = l.counted == null ? null : l.counted - l.ref;
    const open = (l.counted == null || l.recount) && c.status !== 'Hoàn tất';
    const form = open && counter ? '<form data-f="count-line" data-id="' + id + '" data-i="' + i + '" class="stack" style="min-width:220px"><input name="bin" placeholder="Quét ô ' + l.bin + '" autocomplete="off"><input name="item" placeholder="Quét SKU/lô ' + esc(l.lot) + '" autocomplete="off"><input name="qty" type="number" min="0" step="1" placeholder="Số đếm thực tế (' + esc(P(l.p).unit) + ')"><input name="reason" placeholder="Lý do nếu chênh lệch"><button class="btn sm pri">Gửi số đếm</button><div id="cl-err-' + i + '"></div></form>' : '';
    const adjCell = a ? bd(a.status) + ' <span class="mono sub">' + a.id + '</span>' + (a.status === 'Chờ duyệt' ? (E.can('adjust.approve') ? '<div class="row" style="margin-top:4px"><button class="btn sm pri" data-act="adj-ok" data-id="' + a.id + '">Duyệt</button><button class="btn sm" data-act="adj-no" data-id="' + a.id + '">Từ chối, đếm lại</button></div>' : '<div style="margin-top:4px"><button class="btn sm" data-act="adj-ok" data-id="' + a.id + '">Duyệt</button><div class="sub">Chỉ Quản lý kho được duyệt; thao tác trái quyền bị chặn và ghi nhật ký.</div></div>') : '') : l.recount ? bd('Chờ đếm lại', 'amber') : '—';
    return tr([binLink(l.bin), esc(pname(l.p)) + '<div class="sub mono">' + esc(l.lot) + '</div>'].concat(hideRef ? [] : [[N(l.ref), 'num']]).concat([[l.counted == null ? '—' : '<b>' + N(l.counted) + '</b>', 'num']]).concat(hideRef ? [] : [[diff == null ? '—' : '<b style="color:' + (diff ? 'var(--red)' : 'var(--ok)') + '">' + (diff > 0 ? '+' : '') + N(diff) + '</b>', 'num']]).concat([l.history.map(x => N(x.qty) + ' · ' + esc(uname(x.by)) + ' · ' + dt(x.ts) + (x.reason ? '<div class="sub">' + esc(x.reason) + '</div>' : '')).join('<hr style="border:0;border-top:1px dashed var(--line);margin:4px 0">') || '—', adjCell, form]), '', h);
  });
  const scope = ({ bin: 'Ô ', zone: 'Khu ', sku: 'SKU ', abc: 'Loại ' }[c.type]) + (c.type === 'sku' ? P(c.value).sku : c.value);
  return pageHead('Phiên kiểm kê <span class="mono">' + id + '</span> ' + bd(c.status), esc(scope) + (c.blind ? ' · Đếm mù' : '') + ' · Người đếm: ' + esc(uname(c.assignee)) + ' · ' + c.bins.length + ' ô đang khóa biến động', '<button class="btn" data-act="print-count" data-id="' + id + '">' + ic('print') + ' Biên bản kiểm kê</button>', '<a href="#kiem-ke">Kiểm kê</a> ›') +
    (c.status !== 'Hoàn tất' ? nextBox(c.status === 'Chờ duyệt' ? 'Quản lý kho' : uname(c.assignee), c.status === 'Chờ duyệt' ? 'Duyệt hoặc từ chối yêu cầu điều chỉnh' : 'Quét ô, quét hàng/lô, nhập số đếm và gửi', c.status === 'Chờ duyệt') : '<div class="okbox" style="margin-bottom:12px">Phiên đã hoàn tất, ô được mở khóa biến động.</div>') +
    (hideRef ? '<div class="note" style="margin-bottom:12px">Đếm mù: số sổ sách được ẩn với người đếm để kết quả khách quan.</div>' : '') + '<div class="card">' + table(h, rows, 'stack-sm') + '</div>';
}
ROUTES['dieu-chinh'] = { title: 'Điều chỉnh', perm: 'count.view|adjust.approve', view(id) {
  const a = S().adjs.find(x => x.id === id); if (!a) return notFound('yêu cầu điều chỉnh ' + id);
  return pageHead('Yêu cầu điều chỉnh <span class="mono">' + id + '</span> ' + bd(a.status), 'Liên kết chứng từ ' + esc(a.link || '—'), a.status === 'Chờ duyệt' && E.can('adjust.approve') ? '<button class="btn pri" data-act="adj-ok" data-id="' + id + '">Duyệt</button><button class="btn" data-act="adj-no" data-id="' + id + '">Từ chối</button>' : '', '<a href="#kiem-ke">Kiểm kê</a> ›') +
    '<div class="card"><dl class="kv"><dt>Hàng hóa</dt><dd>' + skuLink(a.p) + '</dd><dt>Lô · Ô · Trạng thái</dt><dd>' + lotLink(a.lot) + ' · ' + binLink(a.bin) + ' · ' + stBadge(a.st || 'AVAIL') + '</dd><dt>Chênh lệch</dt><dd><b>' + (a.delta > 0 ? '+' : '') + N(a.delta) + '</b></dd><dt>Lý do</dt><dd>' + esc(a.reason) + '</dd><dt>Người lập</dt><dd>' + esc(uname(a.by)) + ' · ' + dt(a.ts) + '</dd>' + (a.decidedBy ? '<dt>Người duyệt</dt><dd>' + esc(uname(a.decidedBy)) + ' · ' + dt(a.decided) + '</dd>' : '') + '</dl></div>' + movesCard(m => m.doc && m.doc.id === id);
} };

/* ---------- DANH MỤC ---------- */
ROUTES['danh-muc'] = { title: 'Danh mục hàng hóa', perm: 'master.view', view() {
  const r = 'danh-muc', tab = F(r, 'tab', 'hh'), edit = E.can('master.edit');
  const tabs = '<div class="tabs">' + [['hh', 'Hàng hóa'], ['ncc', 'Nhà cung cấp'], ['kh', 'Khách hàng'], ['ok', 'Khu vực và ô kệ'], ['lo', 'Lô hàng']].map(([k, t]) => '<button class="' + (tab === k ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="' + k + '">' + t + '</button>').join('') + '</div>';
  let body = '';
  const q = F(r, 'q', '').toLowerCase();
  if (tab === 'hh') {
    const cat = F(r, 'cat', '');
    const rows = S().products.filter(p => (!cat || p.cat === cat) && (!q || (p.sku + ' ' + p.name + ' ' + p.barcode).toLowerCase().includes(q)));
    const h = ['SKU', 'Tên hàng', 'Nhóm', 'Đơn vị', 'Bảo quản', 'Lô / HSD', 'Chính sách', 'ABC', ['An toàn / tối đa', 'num'], ''];
    body = '<div class="filters">' + filterInput(r, 'q', 'Tìm kiếm', 'SKU, tên, mã vạch') + filterSel(r, 'cat', 'Nhóm hàng', [['', 'Tất cả']].concat(S().categories.map(c => [c, c])), '') + '</div>' + table(h, rows.map(p => tr(['<b class="mono">' + p.sku + '</b><div class="sub mono">' + p.barcode + '</div>', '<a href="#ton-kho--' + p.sku + '">' + esc(p.name) + '</a>' + (p.fragile ? ' <span class="sub">· dễ vỡ</span>' : ''), esc(p.cat), '1 ' + p.pack + ' = ' + p.factor + ' ' + p.unit, esc(p.temp) + '<div class="sub">' + esc(p.dims) + ' · ' + N2(p.wt) + ' kg/' + p.unit + '</div>', (p.lotReq ? 'Bắt buộc lô' : 'Không') + ' / ' + (p.expReq ? 'Bắt buộc HSD' : 'Không HSD'), p.policy, p.abc, [N(p.safety) + ' / ' + N(p.max), 'num'], edit ? '<button class="btn sm" data-act="prod-edit" data-id="' + p.id + '">Sửa</button>' : ''], '', h)), 'stack-sm');
    if (edit) body = '<div class="row end" style="margin-bottom:8px"><button class="btn pri" data-act="prod-edit" data-id="">Thêm hàng hóa</button></div>' + body;
  }
  if (tab === 'ncc') body = table(['Mã', 'Tên nhà cung cấp', 'Điện thoại', 'Địa chỉ'], S().suppliers.map(s => tr(['<span class="mono">' + s.code + '</span>', esc(s.name), esc(s.phone), esc(s.addr)])));
  if (tab === 'kh') body = table(['Mã', 'Khách hàng', 'Địa chỉ giao'], S().customers.map(c => tr(['<span class="mono">' + c.code + '</span>', esc(c.name), esc(c.addr)])));
  if (tab === 'ok') {
    const ai = F(r, 'aisle', 'A');
    const zones = Object.entries(E.SPECIAL).map(([c, z]) => '<span class="bd info">' + esc(z.name) + ' · ' + c + '</span>').join(' ');
    const rows = S().bins.filter(b => !b.special && b.aisle === ai);
    const h = ['Mã ô', 'Khu', 'Nhiệt độ', ['Thể tích', 'num'], ['Tải trọng', 'num'], 'Ô cố định / mức tối thiểu', 'Trạng thái', ''];
    body = '<p>Khu chức năng: ' + zones + ' · Kho mát: D-08 đến D-10.</p><div class="filters">' + filterSel(r, 'aisle', 'Dãy', E.AISLES.map(a => [a, 'Dãy ' + a]), 'A') + '</div>' + table(h, rows.map(b => { const u = E.binUse(b.code); return tr([binLink(b.code), b.zone === 'forward' ? 'Lấy hàng (tầng ' + b.level + ')' : 'Dự trữ (tầng 3)', esc(b.temp), [N1(u.vol) + ' / ' + N(b.maxVol) + ' L', 'num'], [N1(u.wt) + ' / ' + N(b.maxLoad) + ' kg', 'num'], b.home ? esc(P(b.home).sku) + ' · min ' + N(b.min) + ' · max ' + N(b.maxQ) : '—', b.locked ? bd('Đang khóa') + '<div class="sub">' + esc(b.lockReason || '') + '</div>' : E.frozenBins().has(b.code) ? bd('Đang kiểm kê', 'amber') : bd('Hoạt động'), '<div class="row">' + (edit ? '<button class="btn sm" data-act="bin-lock" data-c="' + b.code + '">' + (b.locked ? 'Mở khóa' : 'Khóa') + '</button><button class="btn sm" data-act="bin-edit" data-c="' + b.code + '">Cấu hình</button>' : '') + '<button class="btn sm" data-act="print-bin" data-c="' + b.code + '">Nhãn</button></div>'], '', h); }), 'stack-sm') + '<div class="row end" style="margin-top:8px"><button class="btn" data-act="print-bin" data-c="ALL-' + ai + '">In nhãn cả dãy ' + ai + '</button></div>';
  }
  if (tab === 'lo') {
    const rows = S().lots.filter(l => !q || (l.code + ' ' + P(l.p).name).toLowerCase().includes(q)).slice().sort((a, b) => (a.exp || '9').localeCompare(b.exp || '9'));
    body = '<div class="filters">' + filterInput(r, 'q', 'Tìm lô', 'Mã lô hoặc tên hàng') + '</div>' + table(['Lô', 'Hàng hóa', 'Hạn dùng', ['Còn (ngày)', 'num'], 'Ngày nhận', 'Nhà cung cấp', ['Tồn hiện tại', 'num']], rows.map(l => { const s = E.stockOf(l.p, { lot: l.code }), d = l.exp ? E.daysUntil(l.exp) : null; return tr([lotLink(l.code), esc(pname(l.p)), dk(l.exp), [d == null ? '—' : d < 0 ? bd('Hết hạn', 'red') : d <= S().settings.nearExpiryDays ? bd(N(d) + ' ngày', 'amber') : N(d), 'num'], dt(l.rcv), esc((S().suppliers.find(x => x.id === l.supplier) || {}).name || '—'), [qty(l.p, s.physical), 'num']]); }), 'stack-sm');
  }
  return pageHead('Danh mục hàng hóa', 'Dữ liệu gốc: ' + S().products.length + ' SKU đang dùng trong bản demo (quy mô thực tế ~1.248 SKU), ' + S().bins.filter(b => !b.special).length + ' ô kệ, ' + S().lots.length + ' lô.') + tabs + body;
} };
function productForm(p) {
  p = p || { sku: '', name: '', cat: S().categories[0], unit: 'chai', pack: 'thùng', factor: 24, vol: 1, wt: 0.5, temp: 'Thường', lotReq: true, expReq: true, policy: 'FEFO', safety: 0, max: 1000, cost: 0, abc: 'B', fragile: false, barcode: '', dims: '' };
  return '<form data-f="prod-save" data-id="' + esc(p.id || '') + '"><div class="fgrid">' + fld('SKU', '<input name="sku" value="' + esc(p.sku) + '" required>', true) + fld('Tên tiếng Việt', '<input name="name" value="' + esc(p.name) + '" required>', true) + fld('Mã vạch / QR', '<input name="barcode" value="' + esc(p.barcode) + '">') + fld('Nhóm hàng', sel('cat', S().categories, p.cat)) + fld('Đơn vị cơ sở', '<input name="unit" value="' + esc(p.unit) + '">') + fld('Đơn vị đóng gói', '<input name="pack" value="' + esc(p.pack) + '">') + fld('Quy đổi (cơ sở / gói)', '<input name="factor" type="number" min="1" value="' + p.factor + '">') +
    fld('Kích thước', '<input name="dims" value="' + esc(p.dims) + '">') + fld('Thể tích (L / đơn vị cơ sở)', '<input name="vol" type="number" step="0.01" value="' + p.vol + '">') + fld('Khối lượng (kg / đơn vị cơ sở)', '<input name="wt" type="number" step="0.01" value="' + p.wt + '">') + fld('Điều kiện bảo quản', sel('temp', ['Thường', 'Mát'], p.temp)) + fld('Bắt buộc lô', sel('lotReq', [['1', 'Có'], ['0', 'Không']], p.lotReq ? '1' : '0')) + fld('Bắt buộc HSD', sel('expReq', [['1', 'Có'], ['0', 'Không']], p.expReq ? '1' : '0')) + fld('Chính sách xuất', sel('policy', ['FEFO', 'FIFO'], p.policy)) + fld('Phân loại ABC', sel('abc', ['A', 'B', 'C'], p.abc)) + fld('Tồn an toàn', '<input name="safety" type="number" min="0" value="' + p.safety + '">') + fld('Tồn tối đa', '<input name="max" type="number" min="0" value="' + p.max + '">') + fld('Giá vốn (₫ / đơn vị cơ sở)', '<input name="cost" type="number" min="0" value="' + p.cost + '">') + fld('Dễ vỡ', sel('fragile', [['0', 'Không'], ['1', 'Có']], p.fragile ? '1' : '0')) + '</div><div id="pf-err"></div><div class="row end" style="margin-top:12px"><button type="button" class="btn" data-act="close-modal">Hủy</button><button class="btn pri">Lưu hàng hóa</button></div></form>';
}

/* ---------- TỒN KHO ---------- */
ROUTES['ton-kho'] = { title: 'Tồn kho', perm: 'inventory.view', view(sku) {
  if (sku) return productStock(sku);
  const r = 'ton-kho', tab = F(r, 'tab', 'sp'), val = E.can('valuation.view'), q = F(r, 'q', '').toLowerCase();
  const tabs = '<div class="tabs">' + [['sp', 'Theo hàng hóa'], ['ct', 'Chi tiết hàng × lô × ô × trạng thái'], ['bd', 'Lịch sử biến động']].map(([k, t]) => '<button class="' + (tab === k ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="' + k + '">' + t + '</button>').join('') + '</div>';
  let body = '';
  if (tab === 'sp') {
    const h = ['Hàng hóa', ['Tồn thực tế', 'num'], ['Khả dụng', 'num'], ['Giữ chỗ', 'num'], ['Đã phân bổ', 'num'], ['Chờ cất', 'num'], ['Hư hỏng', 'num'], ['Cách ly', 'num']].concat(val ? [['Giá trị tồn', 'num']] : []);
    const rows = S().products.filter(p => !q || (p.sku + ' ' + p.name).toLowerCase().includes(q)).map(p => { const s = E.stockOf(p.id); return tr([skuLink(p.id), ['<b>' + N(s.physical) + '</b>', 'num'], [s.AVAIL <= p.safety ? '<b style="color:var(--red)">' + N(s.AVAIL) + '</b>' : N(s.AVAIL), 'num'], [N(s.RESERVED), 'num'], [N(s.ALLOCATED), 'num'], [N(s.STAGED), 'num'], [N(s.DAMAGED), 'num'], [N(s.QUARANTINE), 'num']].concat(val ? [[VND(s.physical * p.cost), 'num']] : []), 'class="click" data-go="ton-kho--' + p.sku + '"', h); });
    body = '<div class="filters">' + filterInput(r, 'q', 'Tìm hàng hóa', 'SKU hoặc tên') + '</div><p class="sub">Tồn thực tế = mọi đơn vị đang nằm trong kho. Khả dụng = có thể giữ chỗ cho đơn mới. Mỗi đơn vị chỉ thuộc một trạng thái tại một thời điểm.</p>' + table(h, rows, 'stack-sm');
  }
  if (tab === 'ct') {
    const st = F(r, 'st', ''), bin = F(r, 'bin', '').toUpperCase();
    let rows = E.buckets({}).filter(b => (!st || b.st === st) && (!bin || b.bin.includes(bin)) && (!q || (P(b.p).sku + ' ' + P(b.p).name + ' ' + b.lot).toLowerCase().includes(q)));
    rows.sort((a, b) => a.bin.localeCompare(b.bin));
    const pg = pager(r + '-ct', rows.length, 30);
    const h = ['Hàng hóa', 'Lô', 'HSD', 'Ô', 'Trạng thái', 'Tham chiếu', ['Số lượng', 'num'], ''];
    body = '<div class="filters">' + filterInput(r, 'q', 'Hàng hóa / lô', 'SKU, tên, mã lô') + filterInput(r, 'bin', 'Ô', 'VD: A-02') + filterSel(r, 'st', 'Trạng thái', [['', 'Tất cả']].concat(Object.entries(E.ST)), '') + '</div>' + table(h, rows.slice(pg.start, pg.end).map(b => tr([esc(pname(b.p)), lotLink(b.lot), dk((E.lotOf(b.lot) || {}).exp), binLink(b.bin), stBadge(b.st), b.ref ? '<a class="mono" href="#phieu-xuat--' + b.ref + '">' + b.ref + '</a>' : '—', [qty(b.p, b.q), 'num'], '<a class="btn sm" href="#ton-kho--' + P(b.p).sku + '">Lịch sử</a>'], '', h)), 'stack-sm') + pg.html;
  }
  if (tab === 'bd') {
    const ty = F(r, 'mt', ''), from = F(r, 'from', ''), to = F(r, 'to', '');
    let rows = S().mv.filter(m => (!ty || m.type === ty) && dateIn(m.ts, from, to) && (!q || (P(m.p).sku + ' ' + P(m.p).name + ' ' + m.lot + ' ' + (m.doc ? m.doc.id : '')).toLowerCase().includes(q))).slice().reverse();
    const pg = pager(r + '-bd', rows.length, 30);
    const h = ['Thời gian', 'Loại', 'Chứng từ', 'Hàng hóa', 'Lô', ['Số lượng', 'num'], 'Từ', 'Đến', 'Người thực hiện'];
    body = '<div class="filters">' + filterInput(r, 'q', 'Tìm kiếm', 'SKU, lô, chứng từ') + filterSel(r, 'mt', 'Loại biến động', [['', 'Tất cả']].concat(Object.entries(E.MV)), '') + filterInput(r, 'from', 'Từ ngày', '', 'date') + filterInput(r, 'to', 'Đến ngày', '', 'date') + '</div>' + table(h, rows.slice(pg.start, pg.end).map(m => tr([dt(m.ts), esc(E.MV[m.type]), docLink(m.doc), esc(pname(m.p)), lotLink(m.lot), [(E.whEffect(m) < 0 ? '−' : E.whEffect(m) > 0 ? '+' : '') + N(m.qty), 'num'], m.from ? binLink(m.from.bin) + ' ' + stBadge(m.from.st) : '<span class="sub">Ngoài kho</span>', m.to ? binLink(m.to.bin) + ' ' + stBadge(m.to.st) : '<span class="sub">Ngoài kho</span>', esc(uname(m.user))], '', h)), 'stack-sm') + pg.html;
  }
  return pageHead('Tồn kho', 'Theo dõi theo hàng × lô × ô × trạng thái. Bấm một dòng để mở lịch sử và chứng từ gốc.') + tabs + body;
} };
function productStock(sku) {
  const p = E.pBySku(sku); if (!p) return notFound('hàng hóa ' + sku);
  const s = E.stockOf(p.id);
  const tile = (l, v, tone) => '<div class="kpi" style="cursor:default"><div class="l">' + l + '</div><div class="v" style="font-size:24px;' + (tone ? 'color:' + tone : '') + '">' + N(v) + '</div><div class="sub">' + p.unit + '</div></div>';
  const bk = E.buckets({ p: p.id }).sort((a, b) => a.bin.localeCompare(b.bin));
  const h = ['Lô', 'HSD', 'Ô', 'Trạng thái', 'Tham chiếu', ['Số lượng', 'num']];
  return pageHead(esc(p.name) + ' <span class="sub mono">' + p.sku + '</span>', esc(p.cat) + ' · 1 ' + p.pack + ' = ' + p.factor + ' ' + p.unit + ' · ' + p.policy + ' · ABC ' + p.abc + ' · Bảo quản ' + p.temp.toLowerCase() + ' · An toàn ' + N(p.safety) + ' · Tối đa ' + N(p.max), '<button class="btn" data-act="print-plabel" data-id="' + p.id + '">In nhãn hàng</button>', '<a href="#ton-kho">Tồn kho</a> ›') +
    '<div class="grid g4 kpis" style="grid-template-columns:repeat(auto-fit,minmax(120px,1fr))">' + tile('Tồn thực tế', s.physical) + tile('Khả dụng', s.AVAIL, s.AVAIL <= p.safety ? 'var(--red)' : '') + tile('Giữ chỗ', s.RESERVED) + tile('Đã phân bổ', s.ALLOCATED) + tile('Chờ cất hàng', s.STAGED) + tile('Hư hỏng', s.DAMAGED) + tile('Cách ly', s.QUARANTINE) + '</div>' +
    '<div class="card"><h2>Tồn theo lô và ô</h2>' + table(h, bk.map(b => tr([lotLink(b.lot), dk((E.lotOf(b.lot) || {}).exp), binLink(b.bin), stBadge(b.st), b.ref ? '<a class="mono" href="#phieu-xuat--' + b.ref + '">' + b.ref + '</a>' : '—', [qty(p, b.q), 'num']], '', h)), 'stack-sm', 'Hàng này hiện không có tồn.') + '</div>' +
    movesCard(m => m.p === p.id, 'Lịch sử biến động (mới nhất trước) — tổng cộng dồn: ' + N(S().mv.filter(m => m.p === p.id).reduce((a, m) => a + E.whEffect(m), 0)) + ' ' + p.unit);
}
ROUTES['lo-hang'] = { title: 'Truy xuất lô', perm: 'inventory.view', view(code) {
  const l = E.lotOf(code); if (!l) return notFound('lô ' + code);
  const p = P(l.p), s = E.stockOf(l.p, { lot: code }), d = l.exp ? E.daysUntil(l.exp) : null;
  const shipped = {}; S().mv.filter(m => m.lot === code && m.type === 'XUAT').forEach(m => { const o = E.O(m.doc.id); const c = o ? S().customers.find(x => x.id === o.customer).name : '—'; shipped[m.doc.id] = shipped[m.doc.id] || { c, q: 0, ts: m.ts }; shipped[m.doc.id].q += m.qty; });
  return pageHead('Lô <span class="mono">' + esc(code) + '</span>', esc(p.name) + ' · Nhà cung cấp ' + esc((S().suppliers.find(x => x.id === l.supplier) || {}).name || '—'), '<button class="btn" data-act="print-lot" data-c="' + esc(code) + '">In nhãn lô</button>', '<a href="#ton-kho--' + p.sku + '">' + esc(p.name) + '</a> ›') +
    '<div class="grid g2"><div class="card"><dl class="kv"><dt>Hàng hóa</dt><dd>' + skuLink(p.id) + '</dd><dt>Hạn sử dụng</dt><dd>' + dk(l.exp) + (d != null ? ' · ' + (d < 0 ? bd('Đã hết hạn', 'red') : d <= S().settings.nearExpiryDays ? bd('Còn ' + d + ' ngày', 'amber') : 'còn ' + d + ' ngày') : '') + '</dd><dt>Ngày nhận</dt><dd>' + dt(l.rcv) + '</dd><dt>Phiếu nhập</dt><dd>' + (l.receipt ? '<a class="mono" href="#phieu-nhap--' + l.receipt + '">' + l.receipt + '</a>' : 'Tồn đầu kỳ') + '</dd><dt>Tồn hiện tại</dt><dd><b>' + qty(p, s.physical) + '</b> · khả dụng ' + N(s.AVAIL) + ' · cách ly ' + N(s.QUARANTINE) + ' · hư hỏng ' + N(s.DAMAGED) + '</dd></dl></div>' +
    '<div class="card"><h2>Đã giao cho khách</h2>' + table(['Phiếu xuất', 'Khách hàng', ['Số lượng', 'num'], 'Thời điểm'], Object.entries(shipped).map(([id, x]) => tr(['<a class="mono" href="#phieu-xuat--' + id + '">' + id + '</a>', esc(x.c), [qty(p, x.q), 'num'], dt(x.ts)])), '', 'Chưa xuất cho khách nào.') + '</div></div>' +
    '<div class="card"><h2>Vị trí hiện tại</h2>' + table(['Ô', 'Trạng thái', 'Tham chiếu', ['Số lượng', 'num']], E.buckets({ lot: code }).map(b => tr([binLink(b.bin), stBadge(b.st), b.ref || '—', [qty(p, b.q), 'num']]))) + '</div>' + movesCard(m => m.lot === code, 'Truy xuất biến động của lô');
} };
ROUTES['o-ke'] = { title: 'Ô kệ', perm: 'map.view|inventory.view', view(code) {
  const b = B(code); if (!b) return notFound('ô ' + code);
  return pageHead('Ô <span class="mono">' + esc(code) + '</span>', b.special ? esc(b.name) : 'Dãy ' + b.aisle + ' · kệ ' + String(b.rack).padStart(2, '0') + ' · tầng ' + String(b.level).padStart(2, '0') + ' · ' + (b.zone === 'forward' ? 'khu lấy hàng' : 'khu dự trữ'), '<button class="btn" data-act="print-bin" data-c="' + code + '">In nhãn ô</button>' + (E.can('master.edit') && !b.special ? '<button class="btn" data-act="bin-lock" data-c="' + code + '">' + (b.locked ? 'Mở khóa ô' : 'Khóa ô') + '</button>' : '') + (E.can('count.manage') && !b.special ? '<a class="btn" href="#kiem-ke--new-' + code + '">Kiểm kê ô này</a>' : ''), '<a href="#so-do-kho">Sơ đồ kho</a> ›') + binPanel(code, true);
} };
function binPanel(code, full) {
  const b = B(code), u = E.binUse(code);
  const bk = E.buckets({ bin: code });
  const mv = S().mv.filter(m => (m.from && m.from.bin === code) || (m.to && m.to.bin === code)).slice(-8).reverse();
  let h = '<div class="card"><div class="row"><h2 style="flex:1;margin:0" class="mono">' + esc(code) + '</h2>' + (b.locked ? bd('Đang khóa') : E.frozenBins().has(code) ? bd('Đang kiểm kê', 'amber') : bd('Hoạt động')) + '</div>' + (b.locked ? '<p class="sub">' + esc(b.lockReason || '') + '</p>' : '') +
    (b.special ? '' : '<div class="grid g2" style="margin:10px 0"><div><div class="sub">Thể tích đã dùng</div><div class="bar ' + (u.pct > .9 ? 'warn' : '') + '"><i style="width:' + Math.min(100, u.pct * 100) + '%"></i></div><b>' + N1(u.vol) + '</b> / ' + N(b.maxVol) + ' L · còn ' + N1(b.maxVol - u.vol) + ' L</div><div><div class="sub">Tải trọng</div><div class="bar ' + (u.wpct > .9 ? 'warn' : '') + '"><i style="width:' + Math.min(100, u.wpct * 100) + '%"></i></div><b>' + N1(u.wt) + '</b> / ' + N(b.maxLoad) + ' kg · còn ' + N1(b.maxLoad - u.wt) + ' kg</div></div><p class="sub">Nhiệt độ: ' + esc(b.temp) + (b.home ? ' · Ô lấy hàng cố định của ' + esc(P(b.home).name) + ' (tối thiểu ' + N(b.min) + ')' : '') + '</p>') +
    '<h3>Hàng trong ô</h3>' + (bk.length ? bk.map(x => '<div style="padding:6px 0;border-bottom:1px solid var(--line)"><b>' + esc(pname(x.p)) + '</b> · ' + lotLink(x.lot) + ' · HSD ' + dk((E.lotOf(x.lot) || {}).exp) + '<div>' + stBadge(x.st) + ' ' + qty(x.p, x.q) + (x.ref ? ' · ' + x.ref : '') + '</div></div>').join('') : '<p class="sub">Ô trống.</p>') +
    '<h3 style="margin-top:12px">Biến động gần đây</h3>' + (mv.map(m => '<div class="sub" style="padding:3px 0">' + dt(m.ts) + ' · ' + esc(E.MV[m.type]) + ' · ' + docLink(m.doc) + ' · ' + N(m.qty) + ' ' + esc(P(m.p).unit) + '</div>').join('') || '<p class="sub">Chưa có.</p>') + (full ? '' : '<a class="btn sm" href="#o-ke--' + code + '" style="margin-top:8px">Mở chi tiết ô</a>') + '</div>';
  return h;
}

/* ---------- SƠ ĐỒ KHO ---------- */
ROUTES['so-do-kho'] = { title: 'Sơ đồ kho', perm: 'map.view', view() {
  const m = ui.map, waves = S().tasks.filter(t => t.type === 'PICK' && t.status !== 'Hoàn tất');
  return pageHead('Sơ đồ kho', 'Bốn dãy A–D, mỗi dãy 10 kệ × 3 tầng. Cửa nhập và cửa xuất cùng một đầu kho. Tầng 1–2: khu lấy hàng; tầng 3: khu dự trữ.') +
    '<div class="filters"><div class="seg" role="group" aria-label="Chọn tầng">' + [1, 2, 3].map(l => '<button class="' + (m.level === l ? 'on' : '') + '" data-act="map-level" data-v="' + l + '">Tầng ' + l + '</button>').join('') + '</div>' +
    '<label class="f"><span>Lọc ô</span>' + sel('mf', [['all', 'Tất cả'], ['free', 'Còn trống'], ['occ', 'Đang chứa hàng'], ['full', 'Gần đầy (>90%)'], ['locked', 'Đang khóa'], ['cool', 'Kho mát']], m.filter, 'data-act-change="map-filter"') + '</label>' +
    '<label class="f grow"><span>Tìm ô</span><input id="map-q" value="' + esc(m.q) + '" placeholder="VD: A-03-02-01" data-scan="map-find"></label>' +
    '<label class="f"><span>Hiển thị tuyến</span>' + sel('mw', [['', 'Không']].concat(waves.map(t => [t.id, t.doc.id + ' · ' + uname(t.assignee)])), m.wave, 'data-act-change="map-wave"') + '</label></div>' +
    '<div class="split"><div class="mapwrap">' + mapSvg() + '</div><div>' + (m.bin ? binPanel(m.bin) : '<div class="card"><p class="sub">Chọn một ô trên sơ đồ để xem hàng, lô, hạn dùng, thể tích, tải trọng còn lại và biến động gần đây.</p></div>') + '</div></div>' +
    '<div class="legend" style="margin-top:10px"><span><i style="background:#F3F4F6"></i>Trống</span><span><i style="background:#A7E3BC"></i>Dưới 50%</span><span><i style="background:#22A055"></i>50–90%</span><span><i style="background:#F59E0B"></i>Trên 90%</span><span><i style="background:repeating-linear-gradient(45deg,#FCA5A5 0 3px,#fff 3px 6px)"></i>Đang khóa</span><span><i style="border:2px solid #D97706;background:#fff"></i>Đang kiểm kê</span><span><i style="background:#E0F2FE"></i>Kho mát</span></div>';
} };
function mapSvg() {
  const m = ui.map, sx = x => (x + 1) * 10, sy = y => (y + 13) * 10, fz = E.frozenBins();
  let s = '<svg viewBox="0 0 520 550" role="img" aria-label="Sơ đồ kho tầng ' + m.level + '"><defs><pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#fff"/><rect width="3" height="6" fill="#FCA5A5"/></pattern></defs>';
  s += '<rect x="5" y="5" width="510" height="540" fill="#fff" stroke="#9AA5A0" stroke-width="2"/>';
  s += '<rect x="' + sx(1) + '" y="0" width="70" height="12" fill="#15803D"/><text x="' + sx(4.5) + '" y="26" text-anchor="middle" font-size="12" font-weight="700" fill="#14532D">Cửa xuất</text>';
  s += '<rect x="' + sx(40) + '" y="0" width="80" height="12" fill="#15803D"/><text x="' + sx(44) + '" y="26" text-anchor="middle" font-size="12" font-weight="700" fill="#14532D">Cửa nhập</text>';
  [['DG-01', 'Khu đóng gói', 1, 9], ['CL-01', 'Khu cách ly', 11, 19], ['KIEM-01', 'Khu kiểm hàng', 21, 31], ['NHAN-01', 'Khu tiếp nhận', 33, 49]].forEach(([c, n, a, b]) => {
    const q = E.buckets({ bin: c }).reduce((t, x) => t + x.q, 0);
    s += '<g class="binc" data-act="map-bin" data-c="' + c + '"><rect x="' + sx(a) + '" y="' + sy(-9.5) + '" width="' + (b - a) * 10 + '" height="65" rx="4" fill="' + (c === 'CL-01' ? '#FEF2F2' : '#ECFDF3') + '" stroke="' + (m.bin === c ? '#14532D' : '#B7E4C7') + '" stroke-width="' + (m.bin === c ? 3 : 1) + '"/><text x="' + sx((a + b) / 2) + '" y="' + sy(-5.5) + '" text-anchor="middle" font-size="12.5" font-weight="600" fill="#14532D">' + n + '</text><text x="' + sx((a + b) / 2) + '" y="' + sy(-3.4) + '" text-anchor="middle" font-size="11" fill="#52606D">' + c + ' · ' + N(q) + ' đv</text></g>';
  });
  s += '<rect x="' + sx(0) + '" y="' + sy(0) + '" width="500" height="' + (E.GEO.front + 1) * 10 + '" fill="#F6F8F7"/><text x="' + sx(48) + '" y="' + sy(3) + '" text-anchor="end" font-size="11" fill="#52606D">Lối đi chính phía trước</text>';
  s += '<rect x="' + sx(0) + '" y="' + sy(E.GEO.back - 1) + '" width="500" height="40" fill="#F6F8F7"/><text x="' + sx(48) + '" y="' + sy(E.GEO.back + 1.6) + '" text-anchor="end" font-size="11" fill="#52606D">Lối đi phía sau</text>';
  s += '<rect x="' + sx(E.GEO.ax('D') - 5.5) + '" y="' + sy(E.GEO.ry(8) - 1.8) + '" width="80" height="' + (3 * 30 + 6) + '" fill="#E0F2FE" rx="4"/><text x="' + sx(E.GEO.ax('D') + 2.2) + '" y="' + sy(E.GEO.ry(9)) + '" font-size="10" fill="#075985" transform="rotate(90 ' + sx(E.GEO.ax('D') + 2.2) + ' ' + sy(E.GEO.ry(9)) + ')" text-anchor="middle">Kho mát</text>';
  E.AISLES.forEach(a => {
    const x = E.GEO.ax(a);
    s += '<rect x="' + sx(x - 1) + '" y="' + sy(E.GEO.front) + '" width="20" height="' + (E.GEO.back - E.GEO.front - 1) * 10 + '" fill="#F6F8F7"/><text x="' + sx(x) + '" y="' + sy(E.GEO.front + 1.3) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#14532D">' + a + '</text>';
    for (let r = 1; r <= 10; r++) {
      const code = a + '-' + String(r).padStart(2, '0') + '-0' + m.level + '-01', b = B(code), u = E.binUse(code);
      const occ = u.vol > 0, full = Math.max(u.pct, u.wpct) > .9;
      const show = m.filter === 'all' || (m.filter === 'free' && !occ && !b.locked) || (m.filter === 'occ' && occ) || (m.filter === 'full' && full) || (m.filter === 'locked' && b.locked) || (m.filter === 'cool' && b.temp === 'Mát');
      const fill = b.locked ? 'url(#hatch)' : !occ ? '#F3F4F6' : Math.max(u.pct, u.wpct) < .5 ? '#A7E3BC' : full ? '#F59E0B' : '#22A055';
      const selc = m.bin === code, hit = m.q && code.includes(m.q.toUpperCase());
      s += '<g class="binc" data-act="map-bin" data-c="' + code + '" opacity="' + (show ? 1 : .18) + '"><title>' + code + (occ ? ' · ' + Math.round(u.pct * 100) + '% thể tích' : ' · trống') + (b.locked ? ' · đang khóa' : '') + '</title><rect x="' + sx(x - 5) + '" y="' + sy(E.GEO.ry(r) - 1.35) + '' + '" width="38" height="27" rx="2" fill="' + fill + '" stroke="' + (selc || hit ? '#0B3D20' : fz.has(code) ? '#D97706' : '#CBD5D0') + '" stroke-width="' + (selc || hit ? 3 : fz.has(code) ? 2.5 : 1) + '"/><text x="' + sx(x - 3.1) + '" y="' + (sy(E.GEO.ry(r)) + 4) + '" text-anchor="middle" font-size="10.5" font-weight="600" fill="' + (full && !b.locked ? '#3b2500' : '#1F2933') + '">' + String(r).padStart(2, '0') + '</text></g>';
    }
  });
  if (m.wave) { const t = E.T(m.wave); if (t) { const inner = routeSvg(t.stops.filter(x => x.status === 'Chờ lấy')); const pl = inner.match(/<polyline[^>]+>/); if (pl) s += pl[0].replace(/(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)/g, (_, a, b) => a + ',' + (Number(b) + 10)); t.stops.filter(x => x.status === 'Chờ lấy').forEach((st, i) => { const p = E.binPos(st.bin); s += '<circle cx="' + sx(p.x) + '" cy="' + sy(p.y) + '" r="10" fill="#14532D"/><text x="' + sx(p.x) + '" y="' + (sy(p.y) + 4) + '" text-anchor="middle" font-size="11" font-weight="700" fill="#fff">' + (i + 1) + '</text>'; }); } }
  return s + '</svg>';
}

/* ---------- TRA CỨU QR ---------- */
ROUTES['tra-cuu'] = { title: 'Tra cứu QR', perm: 'qr.view', view() {
  const last = ui.qrLast;
  let res = '';
  if (last) {
    if (last.kind === 'unknown') res = '<div class="err" role="alert">Không tìm thấy mã “' + esc(last.code) + '”. Cách khắc phục: kiểm tra nhãn có bị mờ/rách, quét lại gần hơn, hoặc gõ mã in dưới nhãn. Mã hợp lệ có dạng: ô <span class="mono">A-03-02-01</span>, hàng <span class="mono">MP-NS500</span> hoặc mã vạch 13 số, lô <span class="mono">MG-2609</span>, chứng từ <span class="mono">PN-0015</span> / <span class="mono">PX-0035</span>.</div>';
  }
  return pageHead('Tra cứu QR', 'Quét bằng camera (nếu thiết bị hỗ trợ), máy quét USB hoặc gõ mã. Mã hàng mở tồn theo lô và ô; mã lô mở truy xuất; mã ô mở nội dung ô; mã chứng từ mở phiếu nhập/xuất.') +
    '<div class="card" style="max-width:720px">' + scanInput('qr-in', 'Quét hoặc nhập mã…', 'qr', '', 'autofocus') + res + '<h3 style="margin-top:16px">Thử nhanh</h3><div class="row">' + ['A-02-01-01', 'MP-NS500', '8936100500079', 'SCU-2610', S().receipts.find(r => r.status !== 'Hoàn tất') ? S().receipts.find(r => r.status !== 'Hoàn tất').id : 'PN-0015', 'KK-0001', 'XYZ-999'].map(c => '<button class="btn sm mono" data-act="qr-try" data-c="' + c + '">' + c + '</button>').join('') + '</div></div>';
} };

/* ---------- CẢNH BÁO ---------- */
ROUTES['canh-bao'] = { title: 'Cảnh báo', perm: 'alerts.view', view() {
  const r = 'canh-bao', ty = F(r, 'type', ''), al = E.alerts(), types = [...new Set(al.map(a => a.type))];
  const rows = al.filter(a => !ty || a.type === ty).sort((a, b) => (a.sev === 'red' ? 0 : 1) - (b.sev === 'red' ? 0 : 1));
  const h = ['Mức độ', 'Loại cảnh báo', 'Hàng hóa / ô', ['Giá trị ghi nhận', 'num'], 'Ngưỡng', 'Phụ trách', 'Hành động'];
  return pageHead('Cảnh báo', 'Sinh tự động từ dữ liệu và tự đóng khi điều kiện được xử lý. Hiện có ' + al.length + ' cảnh báo.', E.can('master.edit') ? '<form data-f="setting" class="row"><label class="f"><span>Ngưỡng cận hạn (ngày)</span><input name="near" type="number" min="1" value="' + S().settings.nearExpiryDays + '" style="width:100px"></label><label class="f"><span>Ngưỡng sai lệch (%)</span><input name="var" type="number" min="0" step="0.5" value="' + S().settings.varianceThreshold + '" style="width:100px"></label><button class="btn">Lưu ngưỡng</button></form>' : '') +
    '<div class="filters">' + filterSel(r, 'type', 'Loại', [['', 'Tất cả']].concat(types.map(t => [t, t])), '') + '</div>' +
    table(h, rows.map(a => tr([bd(a.sev === 'red' ? 'Nghiêm trọng' : 'Cần chú ý', a.sev), esc(a.type), esc(a.obj), [esc(a.value), 'num'], esc(a.threshold), esc(a.owner), a.act.go ? '<a class="btn sm" href="#' + esc(a.act.go) + '">' + esc(a.act.label) + '</a>' : E.can('replen.manage') ? '<button class="btn sm pri" data-act="replen" data-bin="' + esc(a.act.arg) + '">' + esc(a.act.label) + '</button>' : '<span class="sub">' + esc(a.act.label) + ' (Quản lý kho)</span>'], '', h)), 'stack-sm', 'Không có cảnh báo nào. Kho đang ổn.');
} };

/* ---------- BÁO CÁO ---------- */
function reportData(tab) {
  const r = 'bao-cao', from = F(r, 'from', E.addDays(E.today(), -29)), to = F(r, 'to', E.today()), val = E.can('valuation.view');
  if (tab === 'nxt') {
    const rows = E.reportNXT(from, to); const t = rows.reduce((s, x) => { ['open', 'rec', 'iss', 'adj', 'xfer', 'close'].forEach(k => s[k] += x[k]); return s; }, { open: 0, rec: 0, iss: 0, adj: 0, xfer: 0, close: 0 });
    return { title: 'Báo cáo Nhập – xuất – tồn', note: 'Kỳ ' + dk(from) + ' – ' + dk(to) + '. Đơn vị cơ sở. Chuyển ô, cất hàng, giữ chỗ là biến động nội bộ nên triệt tiêu ở cấp kho (cột “Nội bộ” luôn bằng 0). Tồn cuối = Đầu kỳ + Nhập − Xuất ± Điều chỉnh đã duyệt.',
      head: ['Hàng hóa', ['Đầu kỳ', 'num'], ['Nhập', 'num'], ['Xuất', 'num'], ['Điều chỉnh', 'num'], ['Nội bộ', 'num'], ['Cuối kỳ', 'num']].concat(val ? [['Giá trị cuối kỳ', 'num']] : []),
      rows: rows.map(x => [skuLink(x.p.id), [N(x.open), 'num'], [N(x.rec), 'num'], [N(x.iss), 'num'], [(x.adj > 0 ? '+' : '') + N(x.adj), 'num'], [N(x.xfer), 'num'], ['<b>' + N(x.close) + '</b>', 'num']].concat(val ? [[VND(x.close * x.cost), 'num']] : [])).concat([[['<b>Tổng cộng</b>'], ['<b>' + N(t.open) + '</b>', 'num'], ['<b>' + N(t.rec) + '</b>', 'num'], ['<b>' + N(t.iss) + '</b>', 'num'], ['<b>' + N(t.adj) + '</b>', 'num'], ['<b>' + N(t.xfer) + '</b>', 'num'], ['<b>' + N(t.close) + '</b>', 'num']].concat(val ? [['', 'num']] : [])]),
      csv: [['SKU', 'Tên hàng', 'Đơn vị', 'Đầu kỳ', 'Nhập', 'Xuất', 'Điều chỉnh', 'Nội bộ', 'Cuối kỳ', 'Giá trị cuối kỳ (VND)'], rows.map(x => [x.p.sku, x.p.name, x.p.unit, x.open, x.rec, x.iss, x.adj, x.xfer, x.close, val ? x.close * x.cost : ''])] };
  }
  if (tab === 'fill') {
    const f = E.reportFill();
    return { title: 'Báo cáo Tỷ lệ lấp đầy', note: 'Thể tích đã dùng trong các ô hợp lệ chia cho thể tích sử dụng được của chính các ô đó, không tính ' + f.locked + ' ô đang khóa. Toàn kho: ' + N1(f.used) + ' / ' + N(f.cap) + ' L = ' + PCT(f.rate) + '.',
      head: ['Dãy', ['Ô hợp lệ', 'num'], ['Ô đang chứa hàng', 'num'], ['Thể tích dùng (L)', 'num'], ['Thể tích sử dụng được (L)', 'num'], ['Tỷ lệ lấp đầy', 'num'], ''],
      rows: Object.entries(f.byAisle).map(([a, x]) => ['Dãy ' + a, [x.bins, 'num'], [x.occ, 'num'], [N1(x.used), 'num'], [N(x.cap), 'num'], ['<b>' + PCT(x.used / x.cap) + '</b>', 'num'], '<div class="bar"><i style="width:' + Math.round(x.used / x.cap * 100) + '%"></i></div>']).concat([['<b>Toàn kho</b>', [f.bins, 'num'], ['', 'num'], [N1(f.used), 'num'], [N(f.cap), 'num'], ['<b>' + PCT(f.rate) + '</b>', 'num'], '']]),
      csv: [['Dãy', 'Ô hợp lệ', 'Ô đang chứa', 'Thể tích dùng (L)', 'Thể tích sử dụng được (L)', 'Tỷ lệ'], Object.entries(f.byAisle).map(([a, x]) => [a, x.bins, x.occ, x.used.toFixed(1), x.cap, (x.used / x.cap).toFixed(4)])] };
  }
  if (tab === 'prod') {
    const unit = F(r, 'unit', 'units'), rows = E.reportProductivity(from, to, unit), ul = unit === 'lines' ? 'dòng/giờ' : 'đơn vị/giờ';
    return { title: 'Báo cáo Năng suất lấy hàng', note: 'Đơn vị hiển thị: ' + ul + '. Giờ công tính từ lúc bắt đầu đến lúc hoàn tất nhiệm vụ lấy hàng đã ghi nhận.', extra: filterSel(r, 'unit', 'Đơn vị năng suất', [['units', 'Đơn vị cơ sở đã lấy / giờ'], ['lines', 'Dòng đã lấy / giờ']], 'units'),
      head: ['Nhân viên', ['Nhiệm vụ', 'num'], ['Đơn vị đã lấy', 'num'], ['Dòng đã lấy', 'num'], ['Giờ công', 'num'], ['Năng suất (' + ul + ')', 'num']],
      rows: rows.map(x => [esc(uname(x.user)), [x.tasks, 'num'], [N(x.units), 'num'], [N(x.lines), 'num'], [N2(x.hours), 'num'], ['<b>' + (x.rate == null ? 'Chưa đủ dữ liệu' : N1(x.rate)) + '</b>', 'num']]),
      csv: [['Nhân viên', 'Nhiệm vụ', 'Đơn vị đã lấy', 'Dòng đã lấy', 'Giờ công', 'Năng suất (' + ul + ')'], rows.map(x => [uname(x.user), x.tasks, x.units, x.lines, x.hours.toFixed(2), x.rate == null ? '' : x.rate.toFixed(1)])] };
  }
  if (tab === 'turn') {
    const t = E.reportTurnover(from, to);
    return { title: 'Báo cáo Vòng quay tồn kho', note: 'Giá vốn hàng xuất chia cho giá trị tồn bình quân ((đầu kỳ + cuối kỳ)/2). Toàn kho: ' + VND(t.cogs) + ' / ' + VND(t.avg) + ' = <b>' + (t.turnover == null ? 'Chưa đủ dữ liệu' : N2(t.turnover) + ' vòng') + '</b>.',
      head: ['Hàng hóa', ['Giá vốn hàng xuất', 'num'], ['Tồn bình quân', 'num'], ['Vòng quay', 'num']],
      rows: t.rows.map(x => [skuLink(x.p.id), [VND(x.cogs), 'num'], [VND(x.avg), 'num'], [x.turn == null ? '<span class="sub">Chưa đủ dữ liệu</span>' : N2(x.turn), 'num']]),
      csv: [['SKU', 'Tên hàng', 'Giá vốn hàng xuất', 'Tồn bình quân', 'Vòng quay'], t.rows.map(x => [x.p.sku, x.p.name, x.cogs, Math.round(x.avg), x.turn == null ? 'Chưa đủ dữ liệu' : x.turn.toFixed(2)])] };
  }
  if (tab === 'exp') {
    const days = Number(F(r, 'days', '60')), rows = E.reportExpiry(days);
    const tq = rows.reduce((s, x) => s + x.q, 0), tv = rows.reduce((s, x) => s + x.value, 0);
    return { title: 'Báo cáo Hàng cận hạn', note: 'Cửa sổ hạn dùng: trong ' + days + ' ngày tới (kể cả đã hết hạn). Tổng ' + N(tq) + ' đơn vị' + (val ? ', giá trị ' + VND(tv) : '') + '.', extra: filterSel(r, 'days', 'Cửa sổ hạn dùng', [['30', '30 ngày'], ['60', '60 ngày'], ['90', '90 ngày'], ['180', '180 ngày']], '60'),
      head: ['Lô', 'Hàng hóa', 'HSD', ['Còn (ngày)', 'num'], 'Ô', 'Trạng thái', ['Số lượng', 'num']].concat(val ? [['Giá trị', 'num']] : []),
      rows: rows.map(x => [lotLink(x.lot), esc(pname(x.p)), dk(x.exp), [x.days < 0 ? bd('Hết hạn', 'red') : bd(N(x.days), x.days <= 14 ? 'red' : 'amber'), 'num'], binLink(x.bin), stBadge(x.st), [qty(x.p, x.q), 'num']].concat(val ? [[VND(x.value), 'num']] : [])),
      csv: [['Lô', 'SKU', 'Tên hàng', 'HSD', 'Còn (ngày)', 'Ô', 'Trạng thái', 'Số lượng', 'Giá trị'], rows.map(x => [x.lot, P(x.p).sku, P(x.p).name, dk(x.exp), x.days, x.bin, E.ST[x.st], x.q, val ? x.value : ''])] };
  }
  const v = E.reportVariance(from, to);
  return { title: 'Báo cáo Sai lệch kiểm kê', note: 'Dòng đã đếm: ' + v.counted + ' · dòng sai lệch: ' + v.disc + ' · tỷ lệ sai lệch: ' + (v.rate == null ? 'Chưa đủ dữ liệu' : PCT(v.rate)) + ' · điều chỉnh đã duyệt: ' + (v.approvedQty > 0 ? '+' : '') + N(v.approvedQty) + ' (tuyệt đối ' + N(v.approvedAbs) + ') đơn vị.',
    head: ['Phiên', 'Ô', 'Hàng hóa / lô', ['Sổ sách', 'num'], ['Đếm', 'num'], ['Chênh lệch', 'num'], 'Người đếm', 'Thời điểm'],
    rows: v.rows.map(x => ['<a class="mono" href="#kiem-ke--' + x.count + '">' + x.count + '</a>', binLink(x.bin), esc(pname(x.p)) + ' · ' + esc(x.lot), [N(x.ref), 'num'], [N(x.last.qty), 'num'], ['<b>' + (x.last.qty - x.ref > 0 ? '+' : '') + N(x.last.qty - x.ref) + '</b>', 'num'], esc(uname(x.last.by)), dt(x.last.ts)]),
    csv: [['Phiên', 'Ô', 'SKU', 'Lô', 'Sổ sách', 'Đếm', 'Chênh lệch', 'Người đếm', 'Thời điểm'], v.rows.map(x => [x.count, x.bin, P(x.p).sku, x.lot, x.ref, x.last.qty, x.last.qty - x.ref, uname(x.last.by), dt(x.last.ts)])] };
}
const RTABS = [['nxt', 'Nhập – xuất – tồn'], ['fill', 'Tỷ lệ lấp đầy'], ['prod', 'Năng suất lấy hàng'], ['turn', 'Vòng quay tồn kho'], ['exp', 'Hàng cận hạn'], ['var', 'Sai lệch kiểm kê']];
ROUTES['bao-cao'] = { title: 'Báo cáo', perm: 'reports.view', view() {
  const r = 'bao-cao', tab = F(r, 'tab', 'nxt'), d = reportData(tab);
  if (tab === 'turn' && !E.can('valuation.view')) return pageHead('Báo cáo') + '<div class="note">Cần quyền “Xem giá trị tồn”.</div>';
  return pageHead('Báo cáo', 'Lọc theo kỳ, in bản tiếng Việt và xuất CSV.', (E.can('reports.export') ? '<button class="btn" data-act="rep-csv">' + ic('dl') + ' Xuất CSV</button>' : '') + '<button class="btn pri" data-act="rep-print">' + ic('print') + ' In báo cáo</button>') +
    '<div class="tabs">' + RTABS.map(([k, t]) => '<button class="' + (tab === k ? 'on' : '') + '" data-act="tab" data-r="' + r + '" data-v="' + k + '">' + t + '</button>').join('') + '</div>' +
    '<div class="filters">' + (['fill', 'exp'].includes(tab) ? '' : filterInput(r, 'from', 'Từ ngày', '', 'date').replace('value=""', 'value="' + F(r, 'from', E.addDays(E.today(), -29)) + '"') + filterInput(r, 'to', 'Đến ngày', '', 'date').replace('value=""', 'value="' + F(r, 'to', E.today()) + '"')) + (d.extra || '') + '</div><p class="sub">' + d.note + '</p>' + table(d.head, d.rows.map(x => tr(x, '', d.head)), 'stack-sm');
} };

/* ---------- NGƯỜI DÙNG, NHẬT KÝ ---------- */
ROUTES['nguoi-dung'] = { title: 'Người dùng và phân quyền', perm: 'users.manage', view() {
  const h = ['Họ tên', 'Tên đăng nhập', 'Vai trò', 'Trạng thái', ''];
  const roles = Object.keys(E.ROLES);
  return pageHead('Người dùng và phân quyền', 'Quản lý tài khoản, gán vai trò, khóa/mở khóa và cấu hình quyền. Mọi thay đổi được ghi nhật ký.') +
    '<div class="card"><h2>Tài khoản</h2>' + table(h, S().users.map(u => tr([esc(u.name), '<span class="mono">' + u.username + '</span>', sel('role', roles.map(r => [r, E.ROLES[r]]), u.role, 'data-act-change="user-role" data-id="' + u.id + '" aria-label="Vai trò"'), u.locked ? bd('Đã khóa') : bd('Hoạt động'), '<button class="btn sm ' + (u.locked ? '' : 'danger') + '" data-act="user-lock" data-id="' + u.id + '">' + (u.locked ? 'Mở khóa' : 'Khóa') + '</button>'], '', h)), 'stack-sm') +
    '<form data-f="user-create" class="fgrid" style="margin-top:12px;align-items:end">' + fld('Họ tên', '<input name="name" required>', true) + fld('Tên đăng nhập', '<input name="username" required pattern="[a-z0-9]+" title="Chữ thường không dấu và số">', true) + fld('Vai trò', sel('role', roles.map(r => [r, E.ROLES[r]]), 'NVLH')) + '<button class="btn pri">Tạo tài khoản</button><div id="uc-err" style="grid-column:1/-1"></div></form><p class="sub">Mật khẩu mặc định: minhphat.</p></div>' +
    '<div class="card"><h2>Ma trận phân quyền</h2><div class="tw"><table><thead><tr><th>Quyền</th>' + roles.map(r => '<th style="text-align:center">' + E.ROLES[r] + '</th>').join('') + '</tr></thead><tbody>' + Object.entries(E.PERMS).map(([k, t]) => '<tr><td>' + esc(t) + ' <span class="sub mono">' + k + '</span></td>' + roles.map(r => '<td style="text-align:center"><input type="checkbox" data-act-change="perm" data-role="' + r + '" data-perm="' + k + '" ' + (S().perms[r].includes(k) ? 'checked' : '') + ' aria-label="' + esc(t + ' — ' + E.ROLES[r]) + '"></td>').join('') + '</tr>').join('') + '</tbody></table></div></div>';
} };
ROUTES['nhat-ky'] = { title: 'Nhật ký hoạt động', perm: 'audit.view', view() {
  const r = 'nhat-ky', q = F(r, 'q', '').toLowerCase(), who = F(r, 'who', ''), from = F(r, 'from', ''), to = F(r, 'to', '');
  const rows = S().audit.filter(a => (!who || a.user === who) && dateIn(a.ts, from, to) && (!q || (a.action + ' ' + a.target + ' ' + a.detail).toLowerCase().includes(q))).slice().reverse();
  const pg = pager(r, rows.length, 30);
  const h = ['Thời gian', 'Người dùng', 'Hành động', 'Đối tượng', 'Chi tiết'];
  return pageHead('Nhật ký hoạt động', 'Ghi lại đăng nhập, thay đổi quyền, duyệt điều chỉnh, hủy phiếu, thao tác bị từ chối và các thay đổi nhạy cảm khác.') +
    '<div class="filters">' + filterInput(r, 'q', 'Tìm kiếm', 'Hành động, đối tượng') + filterSel(r, 'who', 'Người dùng', [['', 'Tất cả'], ['system', 'Hệ thống']].concat(S().users.map(u => [u.id, u.name])), '') + filterInput(r, 'from', 'Từ ngày', '', 'date') + filterInput(r, 'to', 'Đến ngày', '', 'date') + '</div>' +
    table(h, rows.slice(pg.start, pg.end).map(a => tr([dt(a.ts), esc(uname(a.user)), /Từ chối|thất bại|Khóa/.test(a.action) ? bd(a.action, 'red') : esc(a.action), '<span class="mono">' + esc(a.target) + '</span>', esc(a.detail)], '', h)), 'stack-sm') + pg.html;
} };

/* ---------- THÔNG TIN BẢN DEMO ---------- */
ROUTES['demo'] = { title: 'Thông tin bản demo', perm: 'qr.view|dashboard.view|users.manage|task.do', view() {
  const s = E.stockOf('p1'), pn = S().receipts.find(r => r.lines.some(l => l.p === 'p1')), px = S().orders.find(o => o.lines.some(l => l.p === 'p1') && o.customer === 'c1');
  const steps = [
    ['Quản lý kho / Nhân viên tiếp nhận', 'Mở phiếu nhập Nước suối 500 ml, bắt đầu kiểm hàng. Ghi 8 thùng lô MP01 “Đạt”, 2 thùng lô MP02 “Cách ly”.', pn ? '#phieu-nhap--' + pn.id : ''],
    ['Nhân viên tiếp nhận', 'Mở nhiệm vụ cất hàng, quét MP01, quét A-02-01-01, xác nhận 192 chai. Kỳ vọng: 240 thực tế · 192 khả dụng · 48 cách ly.', '#nhiem-vu'],
    ['Quản lý kho', 'Mở phiếu xuất 3 thùng cho Siêu thị Hòa Bình Quận 3, bấm “Giữ chỗ”. Kỳ vọng: 120 khả dụng · 72 giữ chỗ.', px ? '#phieu-xuat--' + px.id : ''],
    ['Quản lý kho', 'Tạo đợt lấy hàng chỉ với phiếu này (khung giờ chiều), giao Tài Cẩm Vĩ. Tổng 240 không đổi.', '#dot-lay-hang'],
    ['Nhân viên lấy hàng', 'Quét sai A-03-01-01 để thấy hướng dẫn sửa, rồi quét A-02-01-01 và MP01, xác nhận lấy.', '#nhiem-vu'],
    ['Nhân viên lấy hàng', 'Mở phiếu xuất, quét mã phiếu, đóng gói; nhập tài xế, ký, “Hoàn tất xuất kho”. Bấm lại lần nữa để thấy chặn ghi sổ hai lần. Kỳ vọng: 168 = 120 + 48.', px ? '#phieu-xuat--' + px.id : ''],
    ['Quản lý kho → Nhân viên lấy hàng', 'Tạo phiên kiểm kê ô A-02-01-01, đếm 118. Số sổ vẫn 120 cho đến khi duyệt.', '#kiem-ke--new-A-02-01-01'],
    ['Nhân viên lấy hàng → Quản lý kho', 'Thử duyệt bằng tài khoản lấy hàng (bị chặn, ghi nhật ký), rồi duyệt bằng Quản lý kho. Kỳ vọng: 166 thực tế, gồm 48 cách ly; báo cáo N-X-T: 240 − 72 − 2 = 166.', '#bao-cao']
  ];
  return pageHead('Thông tin bản demo', 'Dành cho người thuyết trình: giới hạn kỹ thuật, tài khoản, kịch bản nghiệm thu và kiểm thử tự động.') +
    '<div class="grid g2"><div class="card"><h2>Giới hạn của bản demo</h2><ul style="margin:0;padding-left:18px"><li>Đây là bản mẫu chạy hoàn toàn trong trình duyệt. Dữ liệu được lưu trong bộ nhớ cục bộ (localStorage) của trình duyệt này' + (E.storageOk() ? ' — <b>đang lưu được</b>, giữ nguyên sau khi tải lại trang.' : ' — <b style="color:var(--red)">hiện không lưu được</b> (khung xem chặn bộ nhớ), dữ liệu chỉ tồn tại đến khi tải lại trang.') + '</li><li>Không có máy chủ: thiết bị khác hoặc trình duyệt khác sẽ thấy bộ dữ liệu riêng. Hai thẻ cùng trình duyệt được đồng bộ khi chuyển thẻ.</li><li>Mỗi thao tác kho chạy như một giao dịch: lỗi giữa chừng sẽ hoàn tác toàn bộ; thao tác lặp, bấm đúp được chặn bằng khóa chống trùng.</li><li>Quy mô thực tế ~1.248 SKU và ~200 phiếu xuất/ngày; bản demo nạp ' + S().products.length + ' SKU, ' + S().orders.length + ' phiếu xuất. Mọi số liệu tổng quan tính từ dữ liệu đã nạp.</li><li>Khoảng cách tuyến lấy hàng là ước tính trên lưới lối đi giản lược.</li><li>Camera chỉ hoạt động khi trình duyệt hỗ trợ BarcodeDetector và được cấp quyền; luôn có máy quét USB và nhập tay thay thế.</li><li>Tải tệp CSV/bản in dùng cơ chế tải của khung xem; nếu bị chặn, hệ thống hiển thị nội dung để sao chép.</li></ul>' +
    (E.can('users.manage') || E.can('count.manage') ? '<div class="row" style="margin-top:12px"><button class="btn danger" data-act="reset-demo">Khôi phục dữ liệu demo ban đầu</button></div>' : '<p class="sub" style="margin-top:12px">Khôi phục dữ liệu demo: đăng nhập Quản lý kho hoặc Quản trị hệ thống.</p>') + '</div>' +
    '<div class="card"><h2>Nước suối 500 ml — trạng thái hiện tại</h2><div class="grid g3 kpis">' + [['Thực tế', s.physical], ['Khả dụng', s.AVAIL], ['Giữ chỗ', s.RESERVED], ['Đã phân bổ', s.ALLOCATED], ['Cách ly', s.QUARANTINE], ['Chờ cất', s.STAGED]].map(([l, v]) => '<div class="kpi" style="cursor:default"><div class="l">' + l + '</div><div class="v">' + N(v) + '</div><div class="sub">chai</div></div>').join('') + '</div><p class="sub">Cộng dồn sổ biến động: <b>' + N(S().mv.filter(m => m.p === 'p1').reduce((a, m) => a + E.whEffect(m), 0)) + '</b> chai. <a href="#ton-kho--MP-NS500">Mở lịch sử</a></p></div></div>' +
    '<div class="card"><h2>Kịch bản nghiệm thu: Nước suối 500 ml</h2><ol style="margin:0;padding-left:20px">' + steps.map(x => '<li style="margin:6px 0"><b>' + x[0] + ':</b> ' + x[1] + (x[2] ? ' <a href="' + x[2] + '">Mở màn hình</a>' : '') + '</li>').join('') + '</ol><p class="sub">Muốn thấy rõ so sánh tuyến chữ S và quay đầu: tạo đợt gồm hai phiếu buổi sáng PX-0033 và PX-0034 (6 điểm dừng). Kiểm tra thêm: hủy một phiếu đã giữ chỗ (PX đang “Đã giữ chỗ”), thử cất vào ô đầy C-01-01-01, quét sai ô khi lấy hàng.</p></div>' +
    '<div class="card"><div class="row"><h2 style="flex:1;margin:0">Kiểm thử tự động</h2><button class="btn pri" data-act="run-test">Chạy kiểm thử</button></div><p class="sub">Chạy toàn bộ kịch bản trên một bản sao dữ liệu riêng, không ảnh hưởng dữ liệu đang trình diễn.</p><div id="test-out">' + (ui.testOut || '') + '</div></div>' +
    '<div class="card"><h2>Tài khoản demo</h2>' + table(['Họ tên', 'Tên đăng nhập', 'Mật khẩu', 'Vai trò', 'Màn hình đầu tiên'], S().users.map(u => tr([esc(u.name), '<span class="mono">' + u.username + '</span>', '<span class="mono">minhphat</span>', E.ROLES[u.role] + (u.locked ? ' ' + bd('Đã khóa') : ''), { QTHT: 'Người dùng và phân quyền', QLK: 'Tổng quan', NVTN: 'Nhiệm vụ của tôi', NVLH: 'Nhiệm vụ của tôi', KT: 'Báo cáo' }[u.role]]))) + '</div>';
} };
function runAcceptance() {
  const X = makeEngine({ persist: false }), out = [];
  const ok = (c, m) => out.push([!!c, m]);
  const st = () => X.stockOf('p1');
  ok(st().physical === 0, 'Bắt đầu: Nước suối 500 ml có 0 tồn');
  X.setActor('u-tn');
  const pn = X.S.receipts.find(r => r.status === 'Chờ tiếp nhận' && r.lines[0].p === 'p1').id;
  X.startReceiving(pn);
  X.addEntry(pn, 'L1', { lot: 'MP01', exp: X.addDays(X.today(), 300), qty: 8, unit: 'thùng', result: 'pass' });
  X.addEntry(pn, 'L1', { lot: 'MP02', exp: X.addDays(X.today(), 320), qty: 2, unit: 'thùng', result: 'quarantine', note: 'Thùng ướt' });
  X.finishInspection(pn, {});
  const t = X.S.tasks.find(x => x.type === 'PUTAWAY' && x.doc.id === pn);
  const full = X.confirmPutaway(t.id, 'C-01-01-01', 192, { item: 'MP01', bin: 'C-01-01-01' }, 'a');
  ok(!full.ok, 'Ô đích đầy bị chặn: ' + full.msg);
  X.confirmPutaway(t.id, 'A-02-01-01', 192, { item: 'MP01', bin: 'A-02-01-01' }, 'b');
  let s = st(); ok(s.physical === 240 && s.AVAIL === 192 && s.QUARANTINE === 48, 'Sau cất hàng: ' + s.physical + ' thực tế · ' + s.AVAIL + ' khả dụng · ' + s.QUARANTINE + ' cách ly (kỳ vọng 240 · 192 · 48)');
  X.setActor('u-ql');
  const px = X.S.orders.find(o => o.status === 'Nháp' && o.lines[0].p === 'p1').id;
  X.reserveOrder(px); s = st(); ok(s.AVAIL === 120 && s.RESERVED === 72, 'Giữ chỗ 72: khả dụng ' + s.AVAIL + ', giữ chỗ ' + s.RESERVED);
  const w = X.createWave([px], 'u-lh'); s = st(); ok(s.physical === 240 && s.ALLOCATED === 72, 'Phân bổ: tổng vẫn ' + s.physical);
  X.setActor('u-lh'); X.startTask(w.task);
  const pt = X.T(w.task), wrong = X.checkBin(pt.stops[0].bin, 'A-03-01-01'); ok(!wrong.ok && /Hãy đến ô A-02-01-01/.test(wrong.msg), 'Quét sai ô: “' + wrong.msg + '”');
  X.setScan(pt.id, { idx: 0, bin: true, item: true }); X.confirmPick(pt.id, 0, 72, 'k'); s = st(); ok(s.physical === 240, 'Lấy hàng: tổng vẫn ' + s.physical);
  X.packOrder(px, px, 3); const h1 = X.handover(px, { driver: 'Tài xế', signature: 'x' }), h2 = X.handover(px, { driver: 'Tài xế', signature: 'x' });
  s = st(); ok(h1.ok && !h2.ok && s.physical === 168 && s.AVAIL === 120 && s.QUARANTINE === 48, 'Bàn giao một lần: 168 = 120 + 48; lần hai bị chặn');
  X.setActor('u-ql'); const kk = X.createCount({ type: 'bin', value: 'A-02-01-01', assignee: 'u-lh', blind: true });
  X.setActor('u-lh'); X.submitCount(kk.id, 0, 118, 'Đếm thực tế', { bin: 'A-02-01-01', item: 'MP01' }); s = st(); ok(s.AVAIL === 120, 'Đếm 118 nhưng sổ vẫn 120 trước khi duyệt');
  const aid = X.S.adjs[0].id, deny = X.approveAdj(aid); ok(!deny.ok && deny.denied, 'Nhân viên lấy hàng duyệt điều chỉnh: bị từ chối');
  X.setActor('u-ql'); X.approveAdj(aid); s = st(); ok(s.physical === 166 && s.QUARANTINE === 48, 'Sau duyệt −2: ' + s.physical + ' thực tế, ' + s.QUARANTINE + ' cách ly');
  const n = X.reportNXT(X.addDays(X.today(), -29), X.today()).find(z => z.p.id === 'p1');
  ok(n.rec === 240 && n.iss === 72 && n.adj === -2 && n.close === 166, 'N-X-T: ' + n.open + ' + ' + n.rec + ' − ' + n.iss + ' ' + n.adj + ' = ' + n.close);
  ok(X.S.mv.filter(m => m.p === 'p1').reduce((a, m) => a + X.whEffect(m), 0) === 166, 'Lịch sử biến động cộng dồn = 166');
  const oR = X.S.orders.find(o => o.status === 'Đã giữ chỗ'); X.cancelOrder(oR.id, 'Khách đổi lịch'); ok(X.buckets({ ref: oR.id }).length === 0 && X.O(oR.id).status === 'Đã hủy', 'Hủy phiếu đã giữ chỗ ' + oR.id + ': giải phóng toàn bộ');
  return out;
}

/* ---------- XỬ LÝ SỰ KIỆN ---------- */
const nextNonce = id => { ui.nonce[id] = Math.random().toString(36).slice(2); };
const scanOf = id => Object.assign({}, (E.T(id) || {}).scan || {});
const curTaskId = () => parseHash()[1];
const SCAN = {
  'qr'(v) { const r = E.trace(v); ui.qrLast = r; beep(r.kind !== 'unknown');
    const map = { bin: 'o-ke', receipt: 'phieu-nhap', order: 'phieu-xuat', task: 'nhiem-vu', count: 'kiem-ke', lot: 'lo-hang', product: 'ton-kho', adj: 'dieu-chinh' };
    if (r.kind === 'wave') { const w = S().waves.find(x => x.id === r.code); go('nhiem-vu', w.task); return; }
    if (map[r.kind]) { ui.qrLast = null; go(map[r.kind], r.code); } else render(); },
  'map-find'(v) { ui.map.q = v.trim().toUpperCase(); const b = B(ui.map.q); if (b && !b.special) { ui.map.level = b.level; ui.map.bin = b.code; } else if (b) ui.map.bin = b.code; render(); },
  'put-item'(v) { const id = curTaskId(), t = E.T(id), c = E.checkItem(t.p, t.lot, v), sc = scanOf(id); sc.item = v; sc.itemOk = c.ok; ui.fb[id].item = c; beep(c.ok); E.setScan(id, sc); render(); if (c.ok) focusId('sc-bin'); },
  'put-bin'(v) { const id = curTaskId(), t = E.T(id), sc = scanOf(id); v = v.trim().toUpperCase(); sc.bin = v;
    const sg = E.suggestBins(t.p, t.remaining, t.lot), target = sc.target || (sg.ranked[0] && sg.ranked[0].bin);
    if (v === target) { sc.binOk = true; ui.fb[id].bin = { ok: true, msg: 'Đúng ô đích ' + v + '.' }; }
    else if (B(v) && !B(v).special) { const why = E.binCheck(v, t.p, t.remaining, t.lot).filter(w => !/^(không đủ thể tích|vượt tải trọng)/.test(w) || E.binCheck(v, t.p, 1, t.lot).length); if (!why.length) { sc.target = v; sc.alt = true; sc.binOk = true; ui.fb[id].bin = { ok: true, msg: 'Đã chọn ô thay thế ' + v + ' — đáp ứng mọi ràng buộc nhiệt độ, thể tích, tải trọng.' }; } else { sc.binOk = false; ui.fb[id].bin = { ok: false, msg: 'Bạn vừa quét ' + v + ': ' + why.join('; ') + '. Hãy đến ô ' + target + '.' }; } }
    else { sc.binOk = false; ui.fb[id].bin = { ok: false, msg: 'Mã “' + v + '” không phải mã ô kệ. Hãy quét nhãn ô ' + target + '.' }; }
    beep(sc.binOk); E.setScan(id, sc); render(); },
  'pick-bin'(v) { const id = curTaskId(), t = E.T(id), idx = t.stops.findIndex(s => s.status === 'Chờ lấy'), s = t.stops[idx]; const c = E.checkBin(s.bin, v); const sc = t.scan && t.scan.idx === idx ? scanOf(id) : { idx }; sc.binCode = v; sc.bin = c.ok; if (!c.ok) sc.item = false; ui.fb[id].bin = c; beep(c.ok); E.setScan(id, sc); render(); if (c.ok) focusId('sc-item'); },
  'pick-item'(v) { const id = curTaskId(), t = E.T(id), idx = t.stops.findIndex(s => s.status === 'Chờ lấy'), s = t.stops[idx]; const sc = scanOf(id); if (!sc.bin) { ui.fb[id].item = { ok: false, msg: 'Quét ô kệ ' + s.bin + ' trước, sau đó mới quét hàng.' }; beep(false); render(); return; } const c = E.checkItem(s.p, s.lot, v); sc.itemCode = v; sc.item = c.ok; ui.fb[id].item = c; beep(c.ok); E.setScan(id, sc); render(); },
  'xf-from'(v) { xfScan('from', v, t => t.from); }, 'xf-to'(v) { xfScan('to', v, t => t.to); },
  'xf-item'(v) { const id = curTaskId(), t = E.T(id), c = E.checkItem(t.p, t.lot, v), sc = scanOf(id); sc.itemCode = v; sc.item = c.ok; ui.fb[id].item = c; beep(c.ok); E.setScan(id, sc); render(); },
  'ret-item'(v) { const id = curTaskId(), t = E.T(id), idx = t.stops.findIndex(s => s.status === 'Chờ trả'), s = t.stops[idx], c = E.checkItem(s.p, s.lot, v); const sc = t.scan && t.scan.idx === idx ? scanOf(id) : { idx }; sc.itemCode = v; sc.item = c.ok; ui.fb[id].item = c; beep(c.ok); E.setScan(id, sc); render(); },
  'ret-bin'(v) { const id = curTaskId(), t = E.T(id), idx = t.stops.findIndex(s => s.status === 'Chờ trả'), s = t.stops[idx], c = E.checkBin(s.bin, v); const sc = t.scan && t.scan.idx === idx ? scanOf(id) : { idx }; sc.binCode = v; sc.bin = c.ok; ui.fb[id].bin = c; beep(c.ok); E.setScan(id, sc); render(); }
};
function xfScan(k, v, exp) { const id = curTaskId(), t = E.T(id), c = E.checkBin(exp(t), v), sc = scanOf(id); sc[k + 'Code'] = v; sc[k] = c.ok; ui.fb[id][k] = c; beep(c.ok); E.setScan(id, sc); render(); }
const focusId = id => setTimeout(() => { const el = document.getElementById(id); if (el) el.focus(); }, 30);
function pickShortModal(id, i) {
  const t = E.T(id), s = t.stops[i], opts = E.shortOptions(id, i);
  modal('Báo thiếu hàng tại ' + s.bin, '<form data-f="short" data-id="' + id + '" data-i="' + i + '"><p>Yêu cầu <b>' + qty(s.p, s.qty) + '</b> ' + esc(pname(s.p)) + ' lô ' + esc(s.lot) + '.</p>' + fld('Số lượng thực tế tìm thấy tại ô', '<input name="found" type="number" min="0" max="' + (s.qty - 1) + '" value="0" autofocus>', true) + '<h3 style="margin-top:12px">Phương án xử lý phần thiếu</h3>' + (opts.length ? opts.slice(0, 5).map((o, k) => '<label class="chk" style="margin:6px 0"><input type="radio" name="choice" value="' + esc(o.lot + '@' + o.bin) + '" ' + (k ? '' : 'checked') + '><div><b class="mono">' + o.bin + '</b> · lô ' + esc(o.lot) + ' · HSD ' + dk(o.exp === '9999-12-31' ? '' : o.exp) + '<div class="sub">Khả dụng ' + N(o.q) + ' · cùng chính sách ' + P(s.p).policy + '</div></div></label>').join('') : '<p class="sub">Không có lô/ô thay thế hợp lệ.</p>') + '<label class="chk" style="margin:6px 0"><input type="radio" name="choice" value="escalate" ' + (opts.length ? '' : 'checked') + '><div><b>Chuyển Quản lý kho xử lý</b><div class="sub">Ghi nhận thiếu trên phiếu, quản lý quyết định giao thiếu hoặc chờ hàng.</div></div></label><p class="sub">Phần không tìm thấy được trả về trạng thái khả dụng tại ô và tạo cảnh báo kiểm kê ô.</p><div id="sh-err"></div><div class="row end"><button type="button" class="btn" data-act="close-modal">Quay lại</button><button class="btn pri">Xác nhận</button></div></form>');
}
function adjLinkedModal(docId) {
  const r = E.R(docId) || E.O(docId);
  const pids = [...new Set(r.lines.map(l => l.p))];
  const bk = E.buckets({}).filter(b => pids.includes(b.p) && !b.ref);
  modal('Tạo điều chỉnh liên kết ' + docId, '<form data-f="adj-create" data-doc="' + docId + '"><p class="sub">Không sửa trực tiếp chứng từ đã ghi sổ. Yêu cầu điều chỉnh liên kết với ' + docId + ' và chỉ ghi biến động khi được người khác duyệt.</p>' + fld('Vị trí tồn cần điều chỉnh', sel('bucket', bk.map(b => [b.p + '|' + b.lot + '|' + b.bin + '|' + b.st, pname(b.p) + ' · ' + b.lot + ' · ' + b.bin + ' · ' + E.ST[b.st] + ' (' + b.q + ')']), ''), true) + fld('Chênh lệch (+ tăng / − giảm)', '<input name="delta" type="number" step="1" required>', true) + fld('Lý do', '<input name="reason" required placeholder="VD: Nhập nhầm lô khi tiếp nhận">', true) + '<div id="adj-err"></div><div class="row end" style="margin-top:10px"><button type="button" class="btn" data-act="close-modal">Hủy</button><button class="btn pri">Gửi yêu cầu duyệt</button></div></form>');
}
function labelHtml(lines) { return '<div class="labels">' + lines.map(l => '<div class="label"><div class="q">' + qrSvg(l.code) + '</div><div><b>' + esc(l.title) + '</b><div class="mono">' + esc(l.code) + '</div>' + l.lines.map(x => '<div>' + x + '</div>').join('') + '</div></div>').join('') + '</div>'; }
const ACT = {
  'quick-login'(el) { const r = E.login(el.dataset.u, 'minhphat'); if (r.ok) { afterLogin(); } else renderLogin(r.msg); },
  logout() { E.logout(); try { sessionStorage.removeItem('mp-actor'); } catch (e) { } location.hash = ''; renderLogin(); },
  mnav() { ui.open = !ui.open; render(); }, collapse() { ui.collapsed = !ui.collapsed; saveUI(); render(); }, sound() { ui.sound = !ui.sound; saveUI(); beep(true); render(); },
  'close-modal'() { closeModal(); },
  'copy-txt'() { const t = document.getElementById('cp-txt'); try { navigator.clipboard.writeText(t.value).then(() => toast('Đã sao chép.'), () => { t.select(); toast('Hãy nhấn Ctrl+C để sao chép.', 'warn'); }); } catch (e) { t.select(); } },
  'do-print'() { try { window.print(); } catch (e) { toast('Khung xem chặn lệnh in. Hãy dùng “Tải bản in”.', 'warn'); } },
  'dl-print'() { const p = ui.printHtml; const css = [...document.querySelectorAll('style')].map(s => s.textContent).join('\n'); saveFile(p.title.replace(/[^\p{L}\p{N}]+/gu, '-') + '.html', '<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>' + esc(p.title) + '</title><style>' + css + ' body{background:#fff;padding:20px}</style></head><body><div class="paper" style="border:0">' + p.html + '</div></body></html>'); },
  cam(el) { openCamera(el.dataset.target); },
  'scan-go'(el) { const inp = document.getElementById(el.dataset.target); if (inp && SCAN[inp.dataset.scan]) SCAN[inp.dataset.scan](inp.value); },
  page(el) { ui.pages[el.dataset.r] = (ui.pages[el.dataset.r] || 0) + Number(el.dataset.d); render(); window.scrollTo(0, 0); },
  tab(el) { setF(el.dataset.r, 'tab', el.dataset.v); render(); },
  'clear-f'(el) { ui.filters[el.dataset.r] = {}; saveUI(); render(); },
  kpi(el) { const k = el.dataset.k;
    if (k === 'in-due') { ui.filters['nhap-kho'] = { due: '1' }; go('nhap-kho'); }
    if (k === 'out-wait') { ui.filters['xuat-kho'] = { grp: 'wait' }; go('xuat-kho'); }
    if (k === 'picks') { ui.filters['nhiem-vu'] = { type: 'PICK', st: 'open' }; go('nhiem-vu'); }
    if (k === 'pend') { const p = document.getElementById('pending'); if (p) p.scrollIntoView({ behavior: 'smooth' }); }
    if (k === 'alerts') go('canh-bao'); saveUI(); },
  'adj-ok'(el) { done(E.approveAdj(el.dataset.id), 'Đã duyệt ' + el.dataset.id + ' và ghi biến động điều chỉnh.'); },
  'adj-no'(el) { modal('Từ chối ' + el.dataset.id, '<form data-f="adj-reject" data-id="' + el.dataset.id + '">' + fld('Ghi chú cho người đếm', '<input name="note" value="Đề nghị đếm lại toàn bộ ô" autofocus>') + '<div class="row end" style="margin-top:10px"><button type="button" class="btn" data-act="close-modal">Quay lại</button><button class="btn pri">Từ chối và yêu cầu đếm lại</button></div></form>'); },
  reslot(el) { done(E.approveReslot(el.dataset.k), r => 'Đã duyệt, tạo nhiệm vụ chuyển vị trí ' + r.id + '. Vị trí thay đổi khi nhiệm vụ được xác nhận.'); },
  replen(el) { done(E.createReplen(el.dataset.bin), r => 'Đã tạo nhiệm vụ bổ sung ' + r.id + '.'); },
  'line-add'(el) { const f = el.closest('form'); syncDraft(f); ui.draft[el.dataset.k].lines.push({ p: '', unit: '', qty: '' }); saveDrafts(); render(); },
  'line-del'(el) { const f = el.closest('form'); syncDraft(f); const d = ui.draft[el.dataset.k]; d.lines.splice(Number(el.dataset.i), 1); if (!d.lines.length) d.lines.push({ p: '', unit: '', qty: '' }); saveDrafts(); render(); },
  'draft-clear'(el) { delete ui.draft[el.dataset.k]; saveDrafts(); render(); },
  'rcv-submit'(el) { done(E.submitReceipt(el.dataset.id), 'Đã gửi phiếu cho bộ phận tiếp nhận.'); },
  'rcv-start'(el) { done(E.startReceiving(el.dataset.id), 'Bắt đầu kiểm hàng.'); },
  'entry-del'(el) { done(E.removeEntry(el.dataset.id, el.dataset.l, el.dataset.e), 'Đã xóa dòng ghi nhận.'); },
  'rcv-dec'(el) { done(E.decideLine(el.dataset.id, el.dataset.l, el.dataset.d), 'Đã ghi quyết định.'); },
  'print-rcv'(el) { const r = E.R(el.dataset.id), sup = S().suppliers.find(s => s.id === r.supplier);
    printDoc('Phiếu nhập kho ' + r.id, paperHead('PHIẾU NHẬP KHO', r.id, '<p>Nhà cung cấp: <b>' + esc(sup.name) + '</b> · Số giao hàng: ' + esc(r.ref || '—') + ' · Đơn mua: ' + esc(r.po || '—') + ' · Ngày dự kiến: ' + dk(r.eta) + ' · Trạng thái: ' + esc(r.status) + '</p>') + '<table><thead><tr><th>STT</th><th>Mã hàng</th><th>Tên hàng</th><th>ĐVT</th><th>Dự kiến</th><th>Thực nhận</th><th>Đạt</th><th>Cách ly/Hư hỏng</th><th>Ghi chú</th></tr></thead><tbody>' + r.lines.map((l, i) => { const s = E.receiptLineStats(l); return '<tr><td>' + (i + 1) + '</td><td>' + P(l.p).sku + '</td><td>' + esc(P(l.p).name) + '</td><td>' + P(l.p).unit + '</td><td class="num">' + N(s.expected) + '</td><td class="num">' + N(s.received) + '</td><td class="num">' + N(s.accepted) + '</td><td class="num">' + N(s.damaged + s.quarantine) + '</td><td>' + esc(l.reason || '') + ' ' + l.entries.map(e => esc(e.lot) + (e.exp ? ' (HSD ' + dk(e.exp) + ')' : '')).join(', ') + '</td></tr>'; }).join('') + '</tbody></table>' + signs('Người giao hàng', 'Nhân viên tiếp nhận', 'Quản lý kho')); },
  'print-labels'(el) { const r = E.R(el.dataset.id), L = [];
    r.lines.forEach(l => l.entries.filter(e => e.posted && e.result !== 'return' && e.result !== 'reject_over').forEach(e => { const p = P(l.p); L.push({ code: e.lot || p.sku, title: p.name, lines: ['SKU ' + p.sku, e.lot ? 'Lô ' + esc(e.lot) : '', e.exp ? 'HSD ' + dk(e.exp) : '', N(e.qty) + ' ' + e.unit + ' · ' + ({ pass: 'Đạt', quarantine: 'CÁCH LY', damaged: 'HƯ HỎNG' }[e.result]), 'Phiếu ' + r.id] }); }));
    printDoc('Nhãn hàng ' + r.id, paperHead('NHÃN HÀNG HÓA', r.id) + labelHtml(L)); },
  'print-plabel'(el) { const p = P(el.dataset.id); printDoc('Nhãn ' + p.sku, paperHead('NHÃN HÀNG HÓA', p.sku) + labelHtml([{ code: p.sku, title: p.name, lines: ['Mã vạch ' + p.barcode, '1 ' + p.pack + ' = ' + p.factor + ' ' + p.unit, 'Bảo quản: ' + p.temp] }])); },
  'print-lot'(el) { const l = E.lotOf(el.dataset.c), p = P(l.p); printDoc('Nhãn lô ' + l.code, paperHead('NHÃN LÔ HÀNG', l.code) + labelHtml([{ code: l.code, title: p.name, lines: ['SKU ' + p.sku, l.exp ? 'HSD ' + dk(l.exp) : 'Không quản lý HSD', 'Nhận ' + dt(l.rcv)] }])); },
  'print-bin'(el) { const c = el.dataset.c, codes = c.startsWith('ALL-') ? S().bins.filter(b => b.aisle === c.slice(4)).map(b => b.code) : [c];
    printDoc('Nhãn ô kệ', paperHead('NHÃN Ô KỆ', c.replace('ALL-', 'Dãy ')) + labelHtml(codes.map(x => { const b = B(x); return { code: x, title: 'Ô ' + x, lines: b.special ? [esc(b.name)] : ['Dãy ' + b.aisle + ' · Kệ ' + String(b.rack).padStart(2, '0') + ' · Tầng ' + String(b.level).padStart(2, '0'), b.zone === 'forward' ? 'Khu lấy hàng' : 'Khu dự trữ', 'Nhiệt độ: ' + b.temp] }; }))); },
  'adj-linked'(el) { adjLinkedModal(el.dataset.doc); },
  'ord-reserve'(el) { done(E.reserveOrder(el.dataset.id), 'Đã giữ chỗ theo ' + 'FEFO/FIFO. Xem lô và ô cấp hàng trong bảng.'); },
  'ord-cancel'(el) { const o = E.O(el.dataset.id), picked = E.buckets({ bin: 'DG-01', ref: o.id }).length; modal('Hủy phiếu ' + o.id, '<form data-f="cancel" data-id="' + o.id + '"><p>' + (picked ? 'Một phần hàng đã được lấy về khu đóng gói. Hệ thống sẽ tạo <b>nhiệm vụ trả hàng về ô</b>; tồn khả dụng chỉ tăng sau khi quét trả về.' : 'Toàn bộ giữ chỗ/phân bổ sẽ được giải phóng về trạng thái khả dụng.') + '</p>' + fld('Lý do hủy', '<input name="reason" required autofocus placeholder="VD: Khách hàng đổi ngày nhận">', true) + '<div id="cn-err"></div><div class="row end" style="margin-top:10px"><button type="button" class="btn" data-act="close-modal">Quay lại</button><button class="btn danger">Xác nhận hủy phiếu</button></div></form>'); },
  'print-slip'(el) { const o = E.O(el.dataset.id), c = S().customers.find(x => x.id === o.customer);
    printDoc('Phiếu giao hàng ' + o.id, paperHead('PHIẾU XUẤT KHO KIÊM GIAO HÀNG', o.id, '<p>Khách hàng: <b>' + esc(c.name) + '</b><br>Địa chỉ: ' + esc(o.dest) + '<br>Hạn giao: ' + dk(o.deadline) + ' · ' + esc(o.window) + (o.pack ? ' · Số kiện: ' + o.pack.cartons : '') + '</p>') + '<table><thead><tr><th>STT</th><th>Mã hàng</th><th>Tên hàng</th><th>Lô · HSD</th><th>SL yêu cầu</th><th>SL thực giao</th><th>ĐVT</th></tr></thead><tbody>' + o.lines.map((l, i) => '<tr><td>' + (i + 1) + '</td><td>' + P(l.p).sku + '</td><td>' + esc(P(l.p).name) + '</td><td>' + l.alloc.map(a => esc(a.lot) + ' · ' + dk((E.lotOf(a.lot) || {}).exp)).join('<br>') + '</td><td class="num">' + N(l.base) + '</td><td class="num">' + N(l.picked) + '</td><td>' + P(l.p).unit + '</td></tr>').join('') + '</tbody></table>' + (o.handover ? '<p>Bàn giao lúc ' + dt(o.handover.ts) + ' cho tài xế <b>' + esc(o.handover.driver) + '</b> ' + esc(o.handover.plate || '') + '</p>' + (o.handover.signature ? '<img src="' + esc(o.handover.signature) + '" style="height:70px" alt="Chữ ký">' : '') : '') + signs('Người lập phiếu', 'Thủ kho', 'Người nhận hàng')); },
  'print-ship'(el) { const o = E.O(el.dataset.id), c = S().customers.find(x => x.id === o.customer);
    printDoc('Nhãn vận chuyển ' + o.id, paperHead('NHÃN VẬN CHUYỂN', o.id) + labelHtml(Array.from({ length: (o.pack && o.pack.cartons) || 1 }, (_, i) => ({ code: o.id, title: c.name, lines: [esc(o.dest), 'Kiện ' + (i + 1) + '/' + ((o.pack && o.pack.cartons) || 1), 'Giao ' + dk(o.deadline) + ' · ' + esc(o.window), 'Từ: Kho Minh Phát'] })))); },
  'short-ok'(el) { done(E.approveShortShip(el.dataset.id), 'Đã duyệt giao thiếu.'); },
  'sig-clear'(el) { delete ui.sig[el.dataset.id]; render(); },
  'ho-again'(el) { done(E.handover(el.dataset.id, { driver: 'x', signature: 'x' })); },
  'wave-create'() { done(E.createWave(ui.sel.wave, ui.sel.picker), r => { ui.sel.wave = []; setTimeout(() => go('xuat-kho'), 0); setF('xuat-kho', 'tab', 'wave'); return 'Đã tạo đợt ' + r.id + ' và nhiệm vụ ' + r.task + '.'; }); },
  'put-target'(el) { const id = el.dataset.id, sc = scanOf(id); sc.target = el.dataset.bin; sc.alt = true; sc.binOk = false; sc.bin = ''; ui.fb[id].bin = null; E.setScan(id, sc); render(); },
  'put-confirm'(el) { const id = el.dataset.id, t = E.T(id), sc = t.scan || {}; const sg = E.suggestBins(t.p, t.remaining, t.lot); const target = sc.target || sg.ranked[0].bin; const q = Number(document.getElementById('put-qty').value);
    const res = E.confirmPutaway(id, target, q, { item: sc.item, bin: sc.bin }, ui.nonce[id]);
    if (res.ok) { nextNonce(id); E.setScan(id, {}); ui.fb[id] = {}; } done(res, r => 'Đã cất ' + N(q) + ' vào ' + target + (r.remaining ? '. Còn ' + N(r.remaining) + ' cần cất — quét ô tiếp theo.' : '. Nhiệm vụ hoàn tất.')); },
  'task-start'(el) { done(E.startTask(el.dataset.id), 'Bắt đầu nhiệm vụ. Đi tới điểm dừng đầu tiên.'); },
  'pick-confirm'(el) { const id = el.dataset.id, i = Number(el.dataset.i), s = E.T(id).stops[i]; const res = E.confirmPick(id, i, s.qty, ui.nonce[id] + i); if (res.ok) { ui.fb[id] = {}; } done(res, 'Đã lấy ' + N(s.qty) + ' ' + P(s.p).unit + ' tại ' + s.bin + '.'); focusId('sc-bin'); },
  'pick-short'(el) { pickShortModal(el.dataset.id, Number(el.dataset.i)); },
  'xf-confirm'(el) { const id = el.dataset.id, t = E.T(id), sc = t.scan || {}; const res = E.confirmTransfer(id, sc.fromCode, sc.itemCode, sc.toCode); if (res.ok) ui.fb[id] = {}; done(res, 'Đã chuyển hàng ' + t.from + ' → ' + t.to + '. Tổng tồn kho không đổi.'); },
  'ret-confirm'(el) { const id = el.dataset.id, i = Number(el.dataset.i), sc = E.T(id).scan || {}; const res = E.confirmReturn(id, i, sc.binCode, sc.itemCode); if (res.ok) { ui.fb[id] = {}; E.setScan(id, {}); } done(res, 'Đã trả hàng về ô, tồn khả dụng được khôi phục.'); },
  'count-abc'(el) { done(E.createCount({ type: 'abc', value: el.dataset.v, assignee: 'u-lh', blind: true }), r => 'Đã tạo phiên ' + r.id + '.'); },
  'print-count'(el) { const c = E.C(el.dataset.id); printDoc('Biên bản kiểm kê ' + c.id, paperHead('BIÊN BẢN KIỂM KÊ', c.id, '<p>Phạm vi: ' + esc(c.type) + ' ' + esc(c.type === 'sku' ? P(c.value).sku : c.value) + ' · Người đếm: ' + esc(uname(c.assignee)) + ' · Trạng thái: ' + esc(c.status) + '</p>') + '<table><thead><tr><th>Ô</th><th>Mã hàng</th><th>Tên hàng</th><th>Lô</th><th>Sổ sách</th><th>Thực tế</th><th>Chênh lệch</th><th>Ghi chú</th></tr></thead><tbody>' + c.lines.map(l => '<tr><td>' + l.bin + '</td><td>' + P(l.p).sku + '</td><td>' + esc(P(l.p).name) + '</td><td>' + esc(l.lot) + '</td><td class="num">' + (c.blind && c.status === 'Đang đếm' ? '' : N(l.ref)) + '</td><td class="num">' + (l.counted == null ? '' : N(l.counted)) + '</td><td class="num">' + (l.counted == null ? '' : N(l.counted - l.ref)) + '</td><td>' + esc((l.history[l.history.length - 1] || {}).reason || '') + '</td></tr>').join('') + '</tbody></table>' + signs('Người đếm', 'Quản lý kho', 'Kế toán kho')); },
  'prod-edit'(el) { modal(el.dataset.id ? 'Sửa hàng hóa' : 'Thêm hàng hóa', productForm(el.dataset.id ? P(el.dataset.id) : null), true); },
  'bin-lock'(el) { const b = B(el.dataset.c); if (b.locked) done(E.setBin(b.code, { locked: false, lockReason: '' }), 'Đã mở khóa ô ' + b.code + '.'); else modal('Khóa ô ' + b.code, '<form data-f="bin-lock" data-c="' + b.code + '">' + fld('Lý do khóa', '<input name="reason" required autofocus placeholder="VD: Bảo trì thanh đỡ kệ">', true) + '<p class="sub">Ô bị khóa không nhận cất hàng, không cấp hàng cho đơn mới và không tính vào tỷ lệ lấp đầy.</p><div class="row end"><button type="button" class="btn" data-act="close-modal">Quay lại</button><button class="btn danger">Khóa ô</button></div></form>'); },
  'bin-edit'(el) { const b = B(el.dataset.c); modal('Cấu hình ô ' + b.code, '<form data-f="bin-save" data-c="' + b.code + '"><div class="fgrid">' + fld('Ô lấy hàng cố định của', sel('home', [['', '— Không —']].concat(S().products.map(p => [p.id, p.sku + ' — ' + p.name])), b.home || '')) + fld('Mức tối thiểu (bổ sung)', '<input name="min" type="number" min="0" value="' + (b.min == null ? '' : b.min) + '">') + fld('Mức tối đa', '<input name="maxQ" type="number" min="0" value="' + (b.maxQ == null ? '' : b.maxQ) + '">') + fld('Thể tích (L)', '<input name="maxVol" type="number" min="1" value="' + b.maxVol + '">') + fld('Tải trọng (kg)', '<input name="maxLoad" type="number" min="1" value="' + b.maxLoad + '">') + fld('Nhiệt độ', sel('temp', ['Thường', 'Mát'], b.temp)) + '</div><div class="row end" style="margin-top:10px"><button type="button" class="btn" data-act="close-modal">Hủy</button><button class="btn pri">Lưu</button></div></form>'); },
  'user-lock'(el) { const u = U(el.dataset.id); done(E.saveUser({ id: u.id, locked: !u.locked }), (u.locked ? 'Đã khóa ' : 'Đã mở khóa ') + u.name + '.'); },
  'map-level'(el) { ui.map.level = Number(el.dataset.v); if (ui.map.bin && B(ui.map.bin).aisle) ui.map.bin = ui.map.bin.replace(/-0\d-01$/, '-0' + ui.map.level + '-01'); render(); },
  'map-bin'(el) { ui.map.bin = el.dataset.c; render(); },
  'qr-try'(el) { SCAN.qr(el.dataset.c); },
  'rep-csv'() { if (!E.can('reports.export')) return toast('Bạn không có quyền xuất CSV.', 'bad'); const tab = F('bao-cao', 'tab', 'nxt'), d = reportData(tab); saveFile('bao-cao-' + tab + '-' + E.today() + '.csv', csvOf(d.csv[0], d.csv[1])); },
  'rep-print'() { const tab = F('bao-cao', 'tab', 'nxt'), d = reportData(tab); printDoc(d.title, paperHead(d.title.toUpperCase(), E.today().split('-').reverse().join('/'), '<p>' + d.note + '</p>') + table(d.head, d.rows.map(x => tr(x))).replace(/<a [^>]*>|<\/a>/g, '') + signs('Người lập', 'Kế toán kho', 'Quản lý kho')); },
  'run-test'() { const res = runAcceptance(); const pass = res.filter(x => x[0]).length; ui.testOut = '<div class="' + (pass === res.length ? 'okbox' : 'err') + '" style="margin:8px 0"><b>' + pass + '/' + res.length + ' kiểm tra đạt</b></div><ol style="margin:0;padding-left:20px">' + res.map(x => '<li>' + (x[0] ? '<b style="color:var(--ok)">✓ Đạt</b>' : '<b style="color:var(--red)">✕ Không đạt</b>') + ' — ' + esc(x[1]) + '</li>').join('') + '</ol>'; render(); },
  'reset-demo'() { confirmBox('Khôi phục dữ liệu demo', 'Toàn bộ thao tác đã thực hiện sẽ bị xóa và dữ liệu quay về trạng thái ban đầu. Tiếp tục?', 'Khôi phục', () => { const me = E.actor(); E.reset(); ui.draft = {}; saveDrafts(); ui.fb = {}; ui.testOut = ''; E.setActor(me); toast('Đã khôi phục dữ liệu demo.'); render(); }, true); }
};
const CHANGE = {
  'switch-user'(el) { if (!el.value) return; const u = U(el.value); E.logout(); const r = E.login(u.username, u.pass); if (r.ok) { ui.fb = {}; afterLogin(); } },
  'wave-toggle'(el) { const id = el.dataset.id, s = new Set(ui.sel.wave || []); el.checked ? s.add(id) : s.delete(id); ui.sel.wave = [...s]; render(); },
  'wave-picker'(el) { ui.sel.picker = el.value; },
  reassign(el) { done(E.reassignTask(el.dataset.id, el.value), 'Đã giao lại nhiệm vụ.'); },
  'user-role'(el) { done(E.saveUser({ id: el.dataset.id, role: el.value }), 'Đã đổi vai trò.'); },
  perm(el) { done(E.setPerm(el.dataset.role, el.dataset.perm, el.checked), 'Đã cập nhật quyền.'); },
  'map-filter'(el) { ui.map.filter = el.value; render(); },
  'map-wave'(el) { ui.map.wave = el.value; render(); }
};
const FORMS = {
  login(fd) { const r = E.login(fd.get('u'), fd.get('p')); if (r.ok) afterLogin(); else renderLogin(r.msg); },
  'rcv-create'(fd, f, mode) { syncDraft(f); const d = ui.draft.rcv; const lines = draftLines(d); if (lines.some(l => !l.p)) return done({ ok: false, msg: 'Có dòng chưa chọn đúng hàng hóa trong danh mục.' }, null, 'rcv-err');
    const res = E.createReceipt({ supplier: d.supplier, po: d.po, eta: d.eta, ref: d.ref, receiver: d.receiver, note: d.note, lines, submit: mode === 'submit' });
    if (res.ok) { delete ui.draft.rcv; saveDrafts(); toast('Đã tạo phiếu ' + res.id + '.'); go('phieu-nhap', res.id); } else done(res, null, 'rcv-err'); },
  'ord-create'(fd, f, mode) { syncDraft(f); const d = ui.draft.ord; const lines = draftLines(d); if (lines.some(l => !l.p)) return done({ ok: false, msg: 'Có dòng chưa chọn đúng hàng hóa trong danh mục.' }, null, 'ord-err');
    const res = E.createOrder({ customer: d.customer, dest: d.dest, deadline: d.deadline, window: d.window, note: d.note, lines });
    if (!res.ok) return done(res, null, 'ord-err');
    delete ui.draft.ord; saveDrafts();
    if (mode === 'reserve') { const r2 = E.reserveOrder(res.id); toast(r2.warn || (r2.ok ? 'Đã tạo ' + res.id + ' và giữ chỗ.' : r2.msg), r2.ok && !r2.warn ? '' : 'warn'); } else toast('Đã lưu nháp ' + res.id + '.');
    go('phieu-xuat', res.id); },
  'rcv-entry'(fd, f) { const id = f.dataset.id, lid = f.dataset.l, ln = E.R(id).lines.find(l => l.id === lid); const scan = (fd.get('scan') || '').trim();
    if (scan) { const c = E.checkItem(ln.p, '', scan); if (!c.ok) return done({ ok: false, msg: c.msg }, null, 'ent-err-' + lid); }
    done(E.addEntry(id, lid, { lot: fd.get('lot'), exp: fd.get('exp'), qty: fd.get('qty'), unit: fd.get('unit'), pack: fd.get('pack'), result: fd.get('result'), note: fd.get('note') }), 'Đã ghi nhận.', 'ent-err-' + lid); },
  'rcv-finish'(fd, f) { const reasons = {}; for (const [k, v] of fd.entries()) if (k.startsWith('reason_') && v) reasons[k.slice(7)] = v; done(E.finishInspection(f.dataset.id, reasons), 'Đã hoàn tất kiểm hàng. Hàng đạt chờ cất, hàng không đạt ở khu cách ly.', 'fin-err'); },
  pack(fd, f) { done(E.packOrder(f.dataset.id, fd.get('scan'), fd.get('cartons')), 'Đã đóng gói. Bước tiếp theo: bàn giao vận chuyển.', 'pack-err'); },
  handover(fd, f) { const id = f.dataset.id; const res = E.handover(id, { driver: (fd.get('driver') || '').trim(), plate: fd.get('plate'), signature: ui.sig[id] }); if (res.ok) delete ui.sig[id]; done(res, 'Đã hoàn tất xuất kho. Tồn kho đã trừ đúng một lần.', 'ho-err'); },
  short(fd, f) { const res = E.reportShort(f.dataset.id, Number(f.dataset.i), fd.get('found'), fd.get('choice')); if (res.ok) { closeModal(); ui.fb[f.dataset.id] = {}; } done(res, r => r.note, 'sh-err'); },
  cancel(fd, f) { const res = E.cancelOrder(f.dataset.id, fd.get('reason')); if (res.ok) closeModal(); done(res, r => 'Đã hủy phiếu.' + (r.ret ? ' Tạo nhiệm vụ trả hàng về ô ' + r.ret + '.' : ' Đã giải phóng giữ chỗ.'), 'cn-err'); },
  'adj-reject'(fd, f) { closeModal(); done(E.rejectAdj(f.dataset.id, fd.get('note')), 'Đã từ chối; dòng được trả về để đếm lại.'); },
  'adj-create'(fd, f) { const [p, lot, bin, st] = fd.get('bucket').split('|'); const res = E.createManualAdj({ p, lot, bin, st, delta: fd.get('delta'), reason: fd.get('reason'), link: f.dataset.doc }); if (res.ok) closeModal(); done(res, r => 'Đã tạo yêu cầu ' + r.id + ', chờ duyệt.', 'adj-err'); },
  'count-create'(fd) { let type = fd.get('type'), value = (fd.get('value') || '').trim(); if (type === 'sku') { const p = E.pBySku(value.toUpperCase()); value = p ? p.id : value; } if (type === 'abc') value = value.toUpperCase(); if (type === 'zone' && value.length === 1) value = value.toUpperCase();
    const res = E.createCount({ type, value, assignee: fd.get('assignee'), blind: fd.get('blind') === 'on' }); if (res.ok) { toast('Đã tạo phiên ' + res.id + '. Các ô trong phạm vi tạm khóa biến động.'); go('kiem-ke', res.id); } else done(res, null, 'cc-err'); },
  'count-line'(fd, f) { const i = Number(f.dataset.i); done(E.submitCount(f.dataset.id, i, fd.get('qty') === '' ? NaN : fd.get('qty'), fd.get('reason'), { bin: fd.get('bin'), item: fd.get('item') }), 'Đã gửi số đếm.', 'cl-err-' + i); },
  'prod-save'(fd, f) { const d = Object.fromEntries(fd.entries()); ['factor', 'vol', 'wt', 'safety', 'max', 'cost'].forEach(k => d[k] = Number(d[k])); ['lotReq', 'expReq', 'fragile'].forEach(k => d[k] = d[k] === '1'); d.sku = d.sku.trim().toUpperCase(); if (f.dataset.id) d.id = f.dataset.id; const res = E.saveProduct(d); if (res.ok) closeModal(); done(res, 'Đã lưu hàng hóa.', 'pf-err'); },
  'bin-lock'(fd, f) { closeModal(); done(E.setBin(f.dataset.c, { locked: true, lockReason: fd.get('reason') }), 'Đã khóa ô ' + f.dataset.c + '.'); },
  'bin-save'(fd, f) { const d = { home: fd.get('home') || null, min: fd.get('min') === '' ? null : Number(fd.get('min')), maxQ: fd.get('maxQ') === '' ? null : Number(fd.get('maxQ')), maxVol: Number(fd.get('maxVol')), maxLoad: Number(fd.get('maxLoad')), temp: fd.get('temp') }; closeModal(); done(E.setBin(f.dataset.c, d), 'Đã lưu cấu hình ô.'); },
  'user-create'(fd) { done(E.saveUser({ name: fd.get('name'), username: (fd.get('username') || '').toLowerCase(), role: fd.get('role') }), 'Đã tạo tài khoản.', 'uc-err'); },
  setting(fd) { done(E.setSetting({ nearExpiryDays: Number(fd.get('near')), varianceThreshold: Number(fd.get('var')) }), 'Đã lưu ngưỡng cảnh báo.'); }
};

/* ---------- vòng đời hiển thị ---------- */
function afterLogin() { try { sessionStorage.setItem('mp-actor', E.actor()); } catch (e) { } ui.open = false; const target = landing(); if (parseHash()[0] === target) render(); else go(target); }
let lastHash = location.hash;
function render() {
  if (!E.actor()) { renderLogin(); return; }
  let [name, param] = parseHash();
  if (!name || !ROUTES[name]) { name = landing(); param = ''; history.replaceState(null, '', '#' + name); lastHash = location.hash; }
  const R = ROUTES[name];
  const ae = document.activeElement, fid = ae && ae.id && ae.matches('input,select,textarea') ? ae.id : null, caret = fid && ae.selectionStart != null ? ae.selectionStart : null;
  const y = window.scrollY;
  let body;
  try { body = canAny(R.perm) ? R.view(param) : pageHead('Không có quyền truy cập', 'Vai trò ' + E.ROLES[E.me().role] + ' không được mở màn hình “' + R.title + '”. Liên hệ Quản trị hệ thống nếu cần cấp quyền.') + '<a class="btn pri" href="#' + landing() + '">Về màn hình của tôi</a>'; }
  catch (e) { console.error(e); body = pageHead('Đã xảy ra lỗi hiển thị', esc(e.message)) + '<a class="btn" href="#' + landing() + '">Về màn hình chính</a>'; }
  app.innerHTML = shell(name, body);
  document.title = (R.title || 'Nhóm 8 WMS') + ' · Nhóm 8 WMS';
  if (R.after) try { R.after(param); } catch (e) { console.error(e); }
  window.scrollTo(0, y);
  if (fid) { const el = document.getElementById(fid); if (el) { el.focus(); try { if (caret != null) el.setSelectionRange(caret, caret); } catch (e) { } } }
  else { const af = app.querySelector('[autofocus]'); if (af && window.innerWidth > 760) af.focus(); }
  paintModal();
}
window.addEventListener('hashchange', () => {
  ui.scroll[lastHash] = window.scrollY; lastHash = location.hash; ui.open = false; closeModal();
  render(); window.scrollTo(0, ui.scroll[location.hash] || 0);
});
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act]');
  if (a && !a.matches('select,input[type=checkbox]')) { const f = ACT[a.dataset.act]; if (f) { e.preventDefault(); if (a.disabled) return; f(a); } return; }
  const g = e.target.closest('[data-go]'); if (g && !e.target.closest('a,button,input,select')) { location.hash = g.dataset.go; }
  if (ui.open && !e.target.closest('.side') && !e.target.closest('[data-act=mnav]')) { ui.open = false; render(); }
});
document.addEventListener('change', e => {
  const el = e.target;
  if (el.dataset.actChange && CHANGE[el.dataset.actChange]) return CHANGE[el.dataset.actChange](el);
  if (el.dataset.filter && el.tagName === 'SELECT' || (el.dataset.filter && el.type === 'date')) { const [r, k] = el.dataset.filter.split('|'); setF(r, k, el.value); render(); }
  const f = el.closest('form[data-draft]'); if (f) { syncDraft(f); const m = /^l(\d+)_(p|unit|qty)$/.exec(el.name || ''); if (m) refreshLine(f, Number(m[1])); }
});
let fTimer = null;
document.addEventListener('input', e => {
  const el = e.target;
  if (el.dataset.filter && el.type === 'search') { clearTimeout(fTimer); fTimer = setTimeout(() => { const [r, k] = el.dataset.filter.split('|'); setF(r, k, el.value); render(); }, 250); }
  const f = el.closest('form[data-draft]'); if (f) { syncDraft(f); const m = /^l(\d+)_qty$/.exec(el.name || ''); if (m) refreshLine(f, Number(m[1])); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.modal) closeModal();
  const el = e.target;
  if (e.key === 'Enter' && el.dataset && el.dataset.scan && SCAN[el.dataset.scan]) { e.preventDefault(); SCAN[el.dataset.scan](el.value); }
});
document.addEventListener('submit', e => {
  const f = e.target, name = f.dataset.f; if (!FORMS[name]) return;
  e.preventDefault();
  const btn = e.submitter; if (f.dataset.busy) return; f.dataset.busy = '1';
  try { FORMS[name](new FormData(f), f, btn && btn.value); } finally { delete f.dataset.busy; }
});
window.addEventListener('storage', ev => { if (ev.key === 'nhom8-wms-v2' && E.reloadFromStorage()) { if (E.actor() && !U(E.actor())) E.setActor(null); render(); } });
render();
}
