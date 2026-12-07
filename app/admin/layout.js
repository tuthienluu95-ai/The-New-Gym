import { headers } from 'next/headers';
import { requirePerm, can, clubFilter, applyClub } from '../../lib/guard';
import { QUYEN_TRANG } from '../../lib/quyen';
import { supabaseAdmin } from '../../lib/supabase';
import { vnParts } from '../../lib/time';
import { Icon } from './_shell/icons';
import Topbar from './_shell/Topbar';

export const dynamic = 'force-dynamic';

const NAV = [
  { group: 'Vận hành', items: [
    { t: 'Bảng điều khiển', href: '/admin', icon: 'dashboard' },
    { t: 'Chấm công', href: '/admin/cham-cong', icon: 'clock', badge: true },
    { t: 'Lịch lớp', href: '/admin/lich', icon: 'calendar' },
    { t: 'Thời khoá biểu', href: '/admin/tkb', icon: 'grid' },
  ] },
  { group: 'Danh mục', items: [
    { t: 'Club', href: '/admin/clubs', icon: 'store' },
    { t: 'Nhân viên', href: '/admin/nhan-vien', icon: 'users' },
  ] },
  { group: 'Hệ thống', items: [
    { t: 'Nhật ký', href: '/admin/nhat-ky', icon: 'log' },
    { t: 'Sao lưu', href: '/api/admin/backup', icon: 'save' },
    { t: 'Quản trị tài khoản', href: '/admin/quan-tri', icon: 'shield' },
  ] },
];

export default async function AdminLayout({ children }) {
  const path = headers().get('x-tng-path') || '';
  if (path.startsWith('/admin/login')) return children;
  const user = await requirePerm(null);
  const nav = NAV.map((g) => ({ ...g, items: g.items.filter((it) => can(user, QUYEN_TRANG[it.href])) })).filter((g) => g.items.length);

  // badge "cần xử lý" = buổi hôm nay chưa chấm giờ ra
  let canXuLy = 0;
  try {
    const sb = supabaseAdmin();
    const { dateStr } = vnParts();
    const { count } = can(user, 'cham_cong.xem') ? await applyClub(sb.from('cham_cong').select('id', { count: 'exact', head: true }).eq('ngay', dateStr).is('gio_ra', null), 'club_id', clubFilter(user, null)) : { count: 0 };
    canXuLy = count || 0;
  } catch {}

  const isActive = (href) => href === '/admin' ? path === '/admin' : path.startsWith(href);

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="sb-brand">
          <img className="sb-logo-img" src="/logo.png" alt="The New Gym" />
          <span className="sb-sub">Admin Console</span>
        </div>
        {nav.map((g) => (
          <div key={g.group}>
            <div className="sb-group">{g.group}</div>
            {g.items.map((it) => (
              <a key={it.href} href={it.href} className={'sb-link' + (isActive(it.href) ? ' active' : '')}>
                <Icon name={it.icon} /><span>{it.t}</span>
                {it.badge && canXuLy > 0 && <span className="sb-badge">{canXuLy}</span>}
              </a>
            ))}
          </div>
        ))}
        <div className="sb-foot">Đồng bộ dữ liệu<br />Tự sao lưu mỗi ngày</div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <Topbar initialCount={canXuLy} who={{ ho_ten: user.ho_ten, ten: user.ten, owner: user.owner }} />
        </header>
        <main className="wrap2">{children}</main>
      </div>
    </div>
  );
}
