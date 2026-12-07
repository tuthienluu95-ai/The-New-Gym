import { matchQ } from '../../../lib/search';
import { supabaseAdmin } from '../../../lib/supabase';
import { requirePerm, can, clubFilter, applyClub, locClubs } from '../../../lib/guard';
import { vnParts, fmtTime, vnNowMinutes, hmToMin } from '../../../lib/time';

export const dynamic = 'force-dynamic';

const DAYS = [2, 3, 4, 5, 6, 7];
const DLABEL = { 2: 'Thứ 2', 3: 'Thứ 3', 4: 'Thứ 4', 5: 'Thứ 5', 6: 'Thứ 6', 7: 'Thứ 7', 8: 'Chủ nhật' };
const hhmm = (t) => (t || '').slice(0, 5);
const ddmm = (s) => s.slice(8, 10) + '/' + s.slice(5, 7);

function thuFromDate(s) { const w = new Date(s + 'T12:00:00Z').getUTCDay(); return w === 0 ? 8 : w + 1; }
function dateList(tu, den) {
  const out = []; let d = new Date(tu + 'T00:00:00Z'); const end = new Date(den + 'T00:00:00Z'); let g = 0;
  while (d <= end && g < 62) { out.push(d.toISOString().slice(0, 10)); d.setUTCDate(d.getUTCDate() + 1); g++; }
  return out;
}
// loại lớp -> class màu thẻ (khớp chú thích màu trên đầu lưới)
function lopKind(name) {
  const s = (name || '').toLowerCase();
  if (s.includes('yoga')) return 'k-yoga';
  if (s.includes('pump')) return 'k-pump';
  if (s.includes('zumba')) return 'k-zumba';
  if (s.includes('combat')) return 'k-combat';
  if (s.includes('dance') || s.includes('tiktok')) return 'k-dance';
  return 'k-khac';
}
const KINDS = [['k-yoga', 'Yoga'], ['k-pump', 'Pump'], ['k-zumba', 'Zumba'], ['k-combat', 'Combat'], ['k-dance', 'Dance'], ['k-khac', 'Khác']];
function badge(tt) {
  if (tt === 'hoan_thanh') return <span className="tag green">Đã hoàn thành</span>;
  if (tt === 'dang_lam') return <span className="tag" style={{ background: 'var(--accent-weak)', color: 'var(--accent-dark)' }}>Đang dạy</span>;
  if (tt === 'quen_ra') return <span className="tag warn">Quên chấm ra</span>;
  if (tt === 'trong') return <span className="tag warn">⚠ Trống (GV không đến)</span>;
  if (tt === 'cho') return <span className="tag gray">Chưa tới giờ</span>;
  return <span className="tag gray">Chưa dạy</span>;
}

export default async function TkbPage({ searchParams }) {
  const user = await requirePerm('lich.xem');
  const sb = supabaseAdmin();
  const cf = clubFilter(user, searchParams?.club || '');
  const { dateStr } = vnParts();
  const che_do = ['ngay', 'khoang'].includes(searchParams?.che_do) ? searchParams.che_do : 'tuan';
  const ngay = searchParams?.ngay || dateStr;
  const tu = searchParams?.tu || dateStr;
  const den = searchParams?.den || dateStr;
  const fClub = typeof cf === 'string' ? cf : '';
  const fLop = searchParams?.lop || '';
  const fHlv = searchParams?.hlv || '';
  const an = searchParams?.an === '1';
  const timkiem = searchParams?.q || '';

  const [{ data: clubs }, { data: nvList }, { data: allLop }] = await Promise.all([
    sb.from('clubs').select('id, ten_club').order('ma_club').then((r) => ({ data: locClubs(user, r.data) })),
    applyClub(sb.from('nhan_vien').select('id, ma_nv, ho_ten').eq('trang_thai', 'dang_lam').order('ma_nv'), 'club_chinh_id', user.allClubs ? null : clubFilter(user, null)),
    sb.from('lich_lop').select('ten_lop'),
  ]);
  const lopList = Array.from(new Set((allLop || []).map((x) => x.ten_lop).filter(Boolean))).sort();

  const exportHref = `/api/admin/export?type=tkb&che_do=${che_do}&ngay=${ngay}&tu=${tu}&den=${den}&club=${fClub}&lop=${encodeURIComponent(fLop)}&hlv=${fHlv}&an=${an ? "1" : ""}&q=${encodeURIComponent(timkiem)}`;
  const modeHref = (m) => '?' + new URLSearchParams({ che_do: m, ngay, tu, den, club: fClub, lop: fLop, hlv: fHlv, q: timkiem }).toString();
  const MODES = [{ k: 'tuan', t: 'Theo tuần' }, { k: 'ngay', t: 'Theo ngày' }, { k: 'khoang', t: 'Theo khoảng ngày' }];
  const head = (
    <>
      <div className="page-head">
        <h1>Thời khoá biểu</h1>
        <div className="actions">{can(user, 'lich.xuat') && <><a className="btn" href={exportHref}>Xuất Excel</a><a className="btn" target="_blank" rel="noopener" href={exportHref + '&format=html'}>PDF / HTML</a></>}</div>
      </div>
      <div className="tabs" style={{ marginBottom: 0 }}>
        {MODES.map((m) => <a key={m.k} href={modeHref(m.k)} className={'tab' + (che_do === m.k ? ' active' : '')}>{m.t}</a>)}
      </div>
    </>
  );

  const filterBar = (
    <form className="filters">
      <input type="hidden" name="che_do" value={che_do} />
      <div><label>Tìm kiếm</label><input name="q" defaultValue={timkiem} autoComplete="off" placeholder="Lớp, HLV, club..." /></div>
      {che_do === 'ngay' && <div><label>Ngày</label><input type="date" name="ngay" defaultValue={ngay} /></div>}
      {che_do === 'khoang' && <div><label>Từ ngày</label><input type="date" name="tu" defaultValue={tu} /></div>}
      {che_do === 'khoang' && <div><label>Đến ngày</label><input type="date" name="den" defaultValue={den} /></div>}
      <div><label>Club</label>
        <select name="club" defaultValue={fClub}><option value="">{user.allClubs ? 'Tất cả club' : 'Tất cả club phụ trách'}</option>
          {(clubs || []).map((c) => <option key={c.id} value={c.id}>{c.ten_club}</option>)}
        </select>
      </div>
      <div><label>Lớp</label>
        <select name="lop" defaultValue={fLop}><option value="">Tất cả lớp</option>
          {lopList.map((l) => <option key={l} value={l}>{l}</option>)}
        </select>
      </div>
      <div><label>Giáo viên</label>
        <select name="hlv" defaultValue={fHlv}><option value="">Tất cả giáo viên</option>
          {(nvList || []).map((n) => <option key={n.id} value={n.id}>{n.ma_nv} · {n.ho_ten}</option>)}
        </select>
      </div>
      {che_do !== 'tuan' && (
        <div><label>Hiển thị</label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, height: 42 }}>
            <input type="checkbox" name="an" value="1" defaultChecked={an} style={{ width: 18, height: 18 }} /> Ẩn lớp đã hoàn thành
          </label>
        </div>
      )}
      <button className="btn primary">Xem</button>
    </form>
  );

  // ---- TUẦN: lưới ----
  if (che_do === 'tuan') {
    let q = sb.from('lich_lop')
      .select('id, thu, gio_bat_dau, gio_ket_thuc, ten_lop, club_id, clubs!club_id ( ten_club ), nhan_vien!nv_id ( ho_ten, sdt )')
      .eq('dang_ap_dung', true).order('thu').order('gio_bat_dau');
    q = applyClub(q, 'club_id', cf);
    if (fLop) q = q.eq('ten_lop', fLop);
    if (fHlv) q = q.eq('nv_id', fHlv);
    const { data: lich } = await q;
    const lichF = (lich || []).filter((l) => matchQ(`${l.clubs?.ten_club || ''} ${l.ten_lop} ${l.nhan_vien?.ho_ten || ''}`, timkiem));
    const groups = new Map();
    for (const l of lichF) {
      if (!groups.has(l.club_id)) groups.set(l.club_id, { ten_club: l.clubs?.ten_club || '', days: {} });
      (groups.get(l.club_id).days[l.thu] ||= []).push(l);
    }
    const clubGroups = Array.from(groups.values()).sort((a, b) => a.ten_club.localeCompare(b.ten_club));
    const chuaXep = lichF.filter((l) => !l.nhan_vien).length;
    return (
      <div className="stack">
        {head}
        <div className="card">{filterBar}
          {chuaXep > 0 && <div className="err">Có {chuaXep} lớp chưa xếp HLV (được tô cảnh báo bên dưới).</div>}
        </div>
        {clubGroups.length > 0 && (
          <div className="tkb-legend">{KINDS.map(([k, t]) => <span key={k} className={k}><i />{t}</span>)}</div>
        )}
        {clubGroups.length === 0 && <div className="card muted">Không có lớp phù hợp.</div>}
        {clubGroups.map((g) => (
          <div className="card tkb-club" key={g.ten_club}>
            <h2>{g.ten_club}</h2>
            <div className="tkb-grid">
              {DAYS.map((d) => (
                <div className="tkb-col" key={d}>
                  <div className="tkb-day-head">{DLABEL[d]}</div>
                  {(g.days[d] || []).length === 0 && <div className="tkb-empty">—</div>}
                  {(g.days[d] || []).map((c) => (
                    <div className={'tkb-cell ' + lopKind(c.ten_lop) + (c.nhan_vien ? '' : ' warn')} key={c.id}>
                      {can(user, 'lich.sua') && <a className="tkb-edit" href={`/admin/lich/${c.id}`} title="Sửa lớp / đổi HLV" aria-label="Sửa">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg>
                      </a>}
                      <div className="gio">{hhmm(c.gio_bat_dau)} – {hhmm(c.gio_ket_thuc)}</div>
                      <div className="lop">{c.ten_lop}</div>
                      <div className="hlv">{c.nhan_vien ? c.nhan_vien.ho_ten : '⚠ Chưa xếp HLV'}</div>
                      {c.nhan_vien?.sdt && <div className="sdt">{c.nhan_vien.sdt}</div>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // ---- NGÀY và KHOẢNG: dùng chung truy vấn lịch + chấm công ----
  const dates = che_do === 'khoang' ? dateList(tu, den) : [ngay];
  let q = sb.from('lich_lop')
    .select('id, thu, gio_bat_dau, gio_ket_thuc, ten_lop, clubs!club_id ( ten_club ), nhan_vien!nv_id ( ma_nv, ho_ten )')
    .eq('dang_ap_dung', true).order('gio_bat_dau');
  q = applyClub(q, 'club_id', cf);
  if (fLop) q = q.eq('ten_lop', fLop);
  if (fHlv) q = q.eq('nv_id', fHlv);
  const { data: lich } = await q;
    const lichF = (lich || []).filter((l) => matchQ(`${l.clubs?.ten_club || ''} ${l.ten_lop} ${l.nhan_vien?.ho_ten || ''}`, timkiem));
  const byThu = {};
  for (const l of lichF) (byThu[l.thu] ||= []).push(l);

  const { data: cc } = await sb.from('cham_cong')
    .select('lich_lop_id, ngay, trang_thai, gio_vao, gio_ra')
    .gte('ngay', dates[0]).lte('ngay', dates[dates.length - 1]);
  const map = new Map();
  for (const r of (cc || [])) if (r.lich_lop_id) map.set(r.lich_lop_id + '|' + r.ngay, r);

  const today = dateStr;
  const nowMin = vnNowMinutes();
  const rows = [];
  for (const d of dates) {
    const thu = thuFromDate(d);
    for (const l of (byThu[thu] || [])) {
      const a = map.get(l.id + '|' + d);
      let tt;
      if (a) tt = a.trang_thai;
      else { const past = d < today || (d === today && nowMin > hmToMin(l.gio_bat_dau) + 15); tt = past ? 'trong' : 'cho'; }
      if (an && tt === 'hoan_thanh') continue;
      rows.push({ d, thu, l, tt, gio_vao: a?.gio_vao, gio_ra: a?.gio_ra });
    }
  }

  const title = che_do === 'khoang' ? `Từ ${ddmm(tu)} đến ${ddmm(den)}` : `${DLABEL[thuFromDate(ngay)]} · ${ngay}`;

  return (
    <div className="stack">
      {head}
      <div className="card">{filterBar}
        <p className="muted">{title} · {rows.length} buổi</p>
        {rows.filter((r) => r.tt === 'trong').length > 0 && <div className="err">Có {rows.filter((r) => r.tt === 'trong').length} lớp trống (GV không đến) — xem cột Trạng thái.</div>}
        <table>
          <thead><tr>{che_do === 'khoang' && <th>Ngày</th>}<th>Club</th><th>Giờ</th><th>Lớp</th><th>HLV</th><th>Vào</th><th>Ra</th><th>Trạng thái</th></tr></thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={che_do === 'khoang' ? 8 : 7} className="muted">Không có buổi phù hợp.</td></tr>}
            {rows.map((r, i) => (
              <tr key={r.l.id + r.d}>
                {che_do === 'khoang' && <td>{ddmm(r.d)}</td>}
                <td className="muted">{r.l.clubs?.ten_club}</td>
                <td>{hhmm(r.l.gio_bat_dau)}–{hhmm(r.l.gio_ket_thuc)}</td>
                <td><b>{r.l.ten_lop}</b></td>
                <td className="muted">{r.l.nhan_vien ? `${r.l.nhan_vien.ma_nv} · ${r.l.nhan_vien.ho_ten}` : <span className="warn-text">⚠ Chưa xếp HLV</span>}</td>
                <td>{r.gio_vao ? fmtTime(r.gio_vao) : '—'}</td>
                <td>{r.gio_ra ? fmtTime(r.gio_ra) : '—'}</td>
                <td>{badge(r.tt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
