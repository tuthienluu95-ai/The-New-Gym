import { requirePerm } from '../../../lib/guard';
import { doiMatKhau } from '../quan-tri/actions';

export const dynamic = 'force-dynamic';
const LOI = { cu: 'Mật khẩu hiện tại không đúng.', ngan: 'Mật khẩu mới phải có ít nhất 8 ký tự.', khop: 'Hai lần nhập mật khẩu mới không khớp.', khan_cap: 'Chìa khoá khẩn cấp đổi trên Vercel (biến ADMIN_PASSWORD), không đổi ở đây.' };

export default async function DoiMatKhau({ searchParams }) {
  const user = await requirePerm(null);
  return (
    <div className="card stack" style={{ maxWidth: 420 }}>
      <h1 style={{ margin: 0 }}>Đổi mật khẩu</h1>
      <p className="muted" style={{ margin: 0 }}>Tài khoản: <b>{user.ten}</b>. Đổi xong sẽ phải đăng nhập lại trên mọi thiết bị.</p>
      {searchParams?.loi && <div className="err">{LOI[searchParams.loi]}</div>}
      {user.khanCap ? <div className="err">{LOI.khan_cap}</div> : (
        <form action={doiMatKhau} className="stack">
          <div><label>Mật khẩu hiện tại</label><input type="password" name="cu" required autoComplete="current-password" /></div>
          <div><label>Mật khẩu mới (≥ 8 ký tự)</label><input type="password" name="moi" minLength={8} required autoComplete="new-password" /></div>
          <div><label>Nhập lại mật khẩu mới</label><input type="password" name="lai" minLength={8} required autoComplete="new-password" /></div>
          <button className="btn primary">Đổi mật khẩu</button>
        </form>
      )}
    </div>
  );
}
