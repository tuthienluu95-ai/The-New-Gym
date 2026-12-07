import { TEN_QUYEN } from '../../../lib/quyen';
import { requirePerm } from '../../../lib/guard';

export const dynamic = 'force-dynamic';

export default async function KhongQuyen({ searchParams }) {
  await requirePerm(null);
  const q = searchParams?.q;
  return (
    <div className="card stack" style={{ maxWidth: 560 }}>
      <h1 style={{ margin: 0 }}>Bạn chưa có quyền truy cập</h1>
      {searchParams?.club
        ? <p className="muted" style={{ margin: 0 }}>Dữ liệu này thuộc club bạn không phụ trách.</p>
        : <p className="muted" style={{ margin: 0 }}>Tài khoản của bạn chưa được cấp quyền{q && TEN_QUYEN[q] ? <> “<b>{TEN_QUYEN[q]}</b>”</> : ''}.</p>}
      <p className="muted" style={{ margin: 0 }}>Nếu cần, hãy liên hệ quản trị viên để được cấp thêm quyền.</p>
      <div className="row-actions"><a className="btn" href="/admin">Về trang chính</a>
        <form method="post" action="/api/admin/logout" style={{ margin: 0 }}><button className="btn">Đăng xuất</button></form></div>
    </div>
  );
}
