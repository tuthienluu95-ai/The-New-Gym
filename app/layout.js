import './globals.css';
import { headers } from 'next/headers';
import { docKhoaWeb, getUser } from '../lib/guard';

export const metadata = {
  title: 'The New Gym — Chấm công',
  description: 'Hệ thống chấm công GROUP-X',
};

// Khoá web: trang công khai (quét QR, lịch sử, bảng hiển thị, trang chủ) hiện màn hình khoá.
// Trang /admin tự kiểm trong admin/layout (chủ hệ thống vẫn vào được để mở khoá).
async function manHinhKhoa() {
  const path = headers().get('x-tng-path') || '';
  if (path.startsWith('/admin') || path.startsWith('/api')) return null;
  const khoa = await docKhoaWeb();
  if (!khoa.bat || khoa.che_do === 'quan_tri') return null; // chỉ khoá quản trị: trang nhân viên vẫn mở
  const user = await getUser();
  if (user?.owner) return null;
  return (
    <main className="kiosk">
      <div className="card center stack">
        <img src="/logo.png" alt="THE NEW GYM" style={{ height: 44, width: 'auto', margin: '0 auto' }} />
        <h1>Hệ thống đang tạm khoá</h1>
        <p className="muted">{khoa.thong_bao || 'Vui lòng quay lại sau hoặc liên hệ quản lý club.'}</p>
      </div>
    </main>
  );
}

export default async function RootLayout({ children }) {
  const khoa = await manHinhKhoa();
  return (
    <html lang="vi">
      <body>{khoa || children}</body>
    </html>
  );
}
