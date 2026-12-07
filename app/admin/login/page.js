import IntroTeaser from './IntroTeaser';
import { docKhoaWeb } from '../../../lib/guard';

export const dynamic = 'force-dynamic';

const LOI = {
  '1': 'Sai tên đăng nhập hoặc mật khẩu, vui lòng thử lại.',
  nhieu: 'Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau 15 phút.',
  khoa_tk: 'Tài khoản của bạn đang bị khoá. Liên hệ quản trị viên để được mở.',
  khoa_web: 'Hệ thống đang tạm khoá. Chỉ chủ hệ thống đăng nhập được lúc này.',
};

export default async function AdminLogin({ searchParams }) {
  const error = searchParams?.error;
  const khoa = await docKhoaWeb();
  return (
    <>
      <IntroTeaser />
      <main className="authscreen">
        <div className="logo-plate"><img src="/logo.png" alt="THE NEW GYM" /></div>
        <form className="card stack" method="post" action="/api/admin/login" style={{ width: '100%', maxWidth: 420 }}>
          <h2>Đăng nhập quản trị</h2>
          {khoa.bat && <div className="err">🔒 Hệ thống đang tạm khoá{khoa.thong_bao ? `: ${khoa.thong_bao}` : '.'}</div>}
          {searchParams?.doimk && <div className="ok">Đã đổi mật khẩu. Vui lòng đăng nhập lại.</div>}
          {error && <div className="err">{LOI[error] || LOI['1']}</div>}
          <div>
            <label>Tên đăng nhập</label>
            <input name="ten" autoComplete="username" autoCapitalize="none" autoFocus />
          </div>
          <div>
            <label>Mật khẩu</label>
            <input type="password" name="password" autoComplete="current-password" required />
          </div>
          <button className="btn primary block">Đăng nhập</button>
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Chủ hệ thống: để trống tên đăng nhập và nhập chìa khoá khẩn cấp.</p>
        </form>
      </main>
    </>
  );
}
