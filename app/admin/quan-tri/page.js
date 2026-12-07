import { supabaseAdmin } from '../../../lib/supabase';
import { requirePerm, docKhoaWeb } from '../../../lib/guard';
import { TEN_QUYEN, TAT_CA_QUYEN } from '../../../lib/quyen';
import { taoTaiKhoan, suaQuyen, datMatKhau, khoaTaiKhoan, dangXuatMoiNoi, datKhoaWeb } from './actions';
import QuyenForm from './QuyenForm';
import NutKhoaWeb from './NutKhoaWeb';
import Drawer from '../_shell/Drawer';

export const dynamic = 'force-dynamic';

const OK = {
  tao: 'Đã tạo tài khoản.', sua: 'Đã lưu quyền.', mk: 'Đã đặt mật khẩu mới, các phiên cũ đã bị đăng xuất.',
  khoa: 'Đã khoá tài khoản và đăng xuất khỏi mọi thiết bị.', mo: 'Đã mở khoá tài khoản.', phien: 'Đã đăng xuất tài khoản này khỏi mọi thiết bị.',
  web_khoa: 'Đã KHOÁ toàn bộ web. Chỉ chủ hệ thống vào được.', web_khoa_qt: 'Đã khoá trang quản trị. Nhân viên vẫn chấm công bình thường.', web_mo: 'Đã mở lại web.',
};
const LOI = {
  ten: 'Tên đăng nhập chỉ gồm chữ thường không dấu, số, dấu chấm, gạch; dài 3–32 ký tự.',
  mk: 'Mật khẩu phải có ít nhất 8 ký tự.', trung: 'Tên đăng nhập này đã có.', khac: 'Không lưu được, thử lại.',
  owner: 'Chỉ chủ hệ thống mới làm được việc này.', tu_sua: 'Bạn không thể tự sửa quyền của chính mình. Nhờ chủ hệ thống.',
  tu_khoa: 'Bạn không thể tự khoá tài khoản của mình.', khong_thay: 'Không tìm thấy tài khoản.',
};
const vnTime = (ts) => new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ts));

export default async function QuanTriPage({ searchParams }) {
  const user = await requirePerm('quan_tri');
  const sb = supabaseAdmin();
  const [{ data: ds }, { data: dsClubAll }, khoa, { data: log }] = await Promise.all([
    sb.from('tai_khoan').select('id, ten_dang_nhap, ho_ten, la_owner, quyen, tat_ca_club, clubs, trang_thai, created_at').order('created_at'),
    sb.from('clubs').select('id, ten_club').order('ma_club'),
    docKhoaWeb(),
    sb.from('nhat_ky_admin').select('*').order('created_at', { ascending: false }).limit(150),
  ]);
  const dsClub = user.allClubs ? (dsClubAll || []) : (dsClubAll || []).filter((c) => user.clubs.includes(String(c.id)));
  const tenClub = Object.fromEntries((dsClubAll || []).map((c) => [String(c.id), c.ten_club]));
  const choPhep = user.owner ? null : TAT_CA_QUYEN.filter((q) => user.quyen.has(q));
  const dangSua = (ds || []).find((t) => t.id === searchParams?.id);
  const suaDuoc = (t) => (user.owner || !t.la_owner) && (user.owner || t.id !== user.id);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <h1>Quản trị tài khoản</h1>
          <p className="muted" style={{ margin: '4px 0 0' }}>Tạo tài khoản, phân quyền xem/sử dụng từng trang, giới hạn theo club, khoá web.</p>
        </div>
        <div className="actions">
          <Drawer label="+ Tạo tài khoản" title="Tạo tài khoản mới" defaultOpen={['ten', 'mk', 'trung'].includes(searchParams?.loi) && !searchParams?.id}>
            <form action={taoTaiKhoan} className="stack">
              <div className="form-grid">
                <div><label>Tên đăng nhập</label><input name="ten_dang_nhap" required pattern="[a-z0-9._\-]{3,32}" autoCapitalize="none" placeholder="vd: ql.hoangvanthu" /></div>
                <div><label>Họ tên</label><input name="ho_ten" required /></div>
                <div><label>Mật khẩu (≥ 8 ký tự)</label><input name="mat_khau" type="password" minLength={8} required autoComplete="new-password" /></div>
              </div>
              <QuyenForm dsClub={dsClub} choPhep={choPhep} choTatCaClub={user.allClubs} choOwner={user.owner} />
              <button className="btn primary">Tạo tài khoản</button>
            </form>
          </Drawer>
        </div>
      </div>

      {searchParams?.ok && <div className="ok">{OK[searchParams.ok]}</div>}
      {searchParams?.loi && <div className="err">{LOI[searchParams.loi] || 'Có lỗi.'}</div>}
      {user.khanCap && <div className="err" style={{ background: 'var(--warn-weak)', color: 'var(--warn)' }}>Bạn đang vào bằng chìa khoá khẩn cấp. Nên tạo một tài khoản <b>Chủ hệ thống</b> riêng cho mình rồi dùng tài khoản đó hằng ngày.</div>}

      {user.owner && (
        <div className="card" style={khoa.bat ? { borderColor: '#E0567A' } : undefined}>
          <h2 style={{ marginTop: 0 }}>{khoa.bat ? (khoa.che_do === 'quan_tri' ? '🔒 Đang khoá TRANG QUẢN TRỊ (chấm công vẫn chạy)' : '🔒 Web đang KHOÁ TOÀN BỘ') : 'Khoá web'}</h2>
          <p className="muted"><b>Khoá toàn bộ</b> (khi có sự cố / nghi lộ dữ liệu): trang quản trị, quét QR chấm công, lịch sử nhân viên đều dừng — chấm công trong lúc khoá KHÔNG được ghi.<br /><b>Chỉ khoá trang quản trị</b>: tài khoản quản lý không vào được, nhân viên vẫn quét QR chấm công và xem lịch sử bình thường, dữ liệu ghi đủ.<br />Chỉ chủ hệ thống đăng nhập được để mở lại.</p>
          <form action={datKhoaWeb} className="form-grid">
            <input type="hidden" name="bat" value={khoa.bat ? '0' : '1'} />
            {!khoa.bat && <div><label>Thông báo hiển thị (tuỳ chọn)</label><input name="thong_bao" maxLength={200} placeholder="vd: Bảo trì đến 14:00" /></div>}
            {khoa.bat ? <NutKhoaWeb dangKhoa /> : <div className="row-actions"><NutKhoaWeb cheDo="quan_tri" /><NutKhoaWeb cheDo="toan_bo" /></div>}
          </form>
          {khoa.bat && khoa.thong_bao && <p className="muted" style={{ marginBottom: 0 }}>Thông báo đang hiện: “{khoa.thong_bao}”</p>}
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Tài khoản ({(ds || []).length})</h2>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead><tr><th>Tên đăng nhập</th><th>Họ tên</th><th>Vai trò</th><th>Club</th><th>Trạng thái</th><th></th></tr></thead>
            <tbody>
              {(ds || []).length === 0 && <tr><td colSpan="6" className="muted">Chưa có tài khoản nào. Bấm “+ Tạo tài khoản”.</td></tr>}
              {(ds || []).map((t) => (
                <tr key={t.id} style={t.trang_thai === 'khoa' ? { opacity: 0.6 } : undefined}>
                  <td><b>{t.ten_dang_nhap}</b>{t.id === user.id && <span className="muted"> (bạn)</span>}</td>
                  <td>{t.ho_ten}</td>
                  <td>{t.la_owner ? <span className="tag green">Chủ hệ thống</span> : <span className="muted">{(t.quyen || []).length} quyền</span>}</td>
                  <td className="muted">{t.la_owner || t.tat_ca_club ? 'Tất cả' : (t.clubs || []).map((c) => tenClub[c] || '?').join(', ') || '—'}</td>
                  <td>{t.trang_thai === 'khoa' ? <span className="tag gray">Đã khoá</span> : <span className="tag green">Hoạt động</span>}</td>
                  <td>{suaDuoc(t) && <a className="btn" href={`/admin/quan-tri?id=${t.id}#sua`}>Sửa</a>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {dangSua && suaDuoc(dangSua) && (
        <div className="card" id="sua">
          <h2 style={{ marginTop: 0 }}>Sửa tài khoản · {dangSua.ten_dang_nhap}</h2>
          <form action={suaQuyen} className="stack">
            <input type="hidden" name="id" value={dangSua.id} />
            <div style={{ maxWidth: 360 }}><label>Họ tên</label><input name="ho_ten" defaultValue={dangSua.ho_ten} /></div>
            <QuyenForm key={dangSua.id} quyen={dangSua.quyen || []} tatCaClub={dangSua.tat_ca_club} clubs={(dangSua.clubs || []).map(String)}
              dsClub={dsClub} choPhep={choPhep} choTatCaClub={user.allClubs} owner={dangSua.la_owner} choOwner={user.owner && dangSua.id !== user.id} />
            <div className="row-actions"><a className="btn" href="/admin/quan-tri">Đóng</a><button className="btn primary">Lưu quyền</button></div>
          </form>
          <div className="form-grid" style={{ borderTop: '1px solid var(--border)', marginTop: 16, paddingTop: 16 }}>
            <form action={datMatKhau} className="form-grid">
              <input type="hidden" name="id" value={dangSua.id} />
              <div><label>Đặt mật khẩu mới</label><input name="mat_khau" type="password" minLength={8} required autoComplete="new-password" /></div>
              <button className="btn">Đặt mật khẩu</button>
            </form>
            <form action={dangXuatMoiNoi}><input type="hidden" name="id" value={dangSua.id} /><label>&nbsp;</label><button className="btn">Đăng xuất mọi thiết bị</button></form>
            {dangSua.id !== user.id && (
              <form action={khoaTaiKhoan}>
                <input type="hidden" name="id" value={dangSua.id} />
                <input type="hidden" name="to" value={dangSua.trang_thai === 'khoa' ? 'mo' : 'khoa'} />
                <label>&nbsp;</label>
                <button className={'btn ' + (dangSua.trang_thai === 'khoa' ? 'primary' : 'danger')}>{dangSua.trang_thai === 'khoa' ? 'Mở khoá tài khoản' : 'Khoá tài khoản'}</button>
              </form>
            )}
          </div>
          {!dangSua.la_owner && (dangSua.quyen || []).length > 0 && (
            <p className="muted" style={{ marginBottom: 0 }}>Đang có: {(dangSua.quyen || []).map((q) => TEN_QUYEN[q] || q).join(' · ')}</p>
          )}
        </div>
      )}

      <div className="card">
        <h2 style={{ marginTop: 0 }}>Nhật ký quản trị (150 dòng gần nhất)</h2>
        <div style={{ overflowX: 'auto' }}>
          <table>
            <thead><tr><th>Thời gian</th><th>Tài khoản</th><th>Hành động</th><th>Chi tiết</th><th>KQ</th><th>IP</th></tr></thead>
            <tbody>
              {(log || []).length === 0 && <tr><td colSpan="6" className="muted">Chưa có.</td></tr>}
              {(log || []).map((r) => (
                <tr key={r.id}>
                  <td style={{ whiteSpace: 'nowrap' }}>{vnTime(r.created_at)}</td>
                  <td><b>{r.ten_dang_nhap || '—'}</b></td>
                  <td className="muted">{r.hanh_dong}</td>
                  <td style={{ maxWidth: 360 }}>{r.chi_tiet || ''}</td>
                  <td>{r.ket_qua === 'thanh_cong' ? <span className="tag green">OK</span> : <span className="tag warn">Lỗi</span>}</td>
                  <td className="muted">{r.ip || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
