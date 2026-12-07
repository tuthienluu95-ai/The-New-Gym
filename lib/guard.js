import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { verifyToken, ADMIN_COOKIE, khanCapHopLe } from './auth';
import { supabaseAdmin } from './supabase';
import { TAT_CA_QUYEN } from './quyen';

const KHONG_CLUB = '00000000-0000-0000-0000-000000000000'; // dùng khi tài khoản chưa được giao club nào

// ---------------- Khoá web ----------------
let lockCache = { t: 0, v: null };
export async function docKhoaWeb() {
  if (Date.now() - lockCache.t < 5000 && lockCache.v) return lockCache.v;
  let v = { bat: false, che_do: 'toan_bo', thong_bao: '' };
  try {
    const { data } = await supabaseAdmin().from('cau_hinh').select('gia_tri').eq('khoa', 'khoa_web').maybeSingle();
    if (data?.gia_tri) v = { bat: !!data.gia_tri.bat, che_do: data.gia_tri.che_do === 'quan_tri' ? 'quan_tri' : 'toan_bo', thong_bao: data.gia_tri.thong_bao || '' };
  } catch {}
  lockCache = { t: Date.now(), v };
  return v;
}
export function xoaCacheKhoa() { lockCache = { t: 0, v: null }; }

// ---------------- Người dùng hiện tại ----------------
async function taiNguoiDung(token) {
  const p = verifyToken(token);
  if (!p) return null;
  if (p.role === 'admin') {
    if (!khanCapHopLe(p)) return null; // chìa khoá khẩn cấp đã đổi -> phiên cũ bị đá
    return { id: null, ten: 'khan-cap', ho_ten: 'Chủ hệ thống (chìa khoá khẩn cấp)', owner: true, khanCap: true, quyen: new Set(TAT_CA_QUYEN), allClubs: true, clubs: [] };
  }
  if (p.kind !== 'tk' || !p.id) return null;
  const { data: tk } = await supabaseAdmin().from('tai_khoan')
    .select('id, ten_dang_nhap, ho_ten, la_owner, quyen, tat_ca_club, clubs, trang_thai, phien').eq('id', p.id).maybeSingle();
  if (!tk || tk.trang_thai !== 'hoat_dong' || tk.phien !== p.p) return null;
  const owner = !!tk.la_owner;
  return {
    id: tk.id, ten: tk.ten_dang_nhap, ho_ten: tk.ho_ten || tk.ten_dang_nhap, owner, khanCap: false,
    quyen: new Set(owner ? TAT_CA_QUYEN : (tk.quyen || [])),
    allClubs: owner || !!tk.tat_ca_club,
    clubs: (tk.clubs || []).map(String),
  };
}

export const getUser = cache(async () => taiNguoiDung(cookies().get(ADMIN_COOKIE)?.value));

export function can(user, quyen) {
  if (!user) return false;
  if (user.owner) return true;
  return user.quyen.has(quyen);
}

// Trang / server action: chưa đăng nhập -> login; web khoá -> trang khoá; thiếu quyền -> trang báo
export async function requirePerm(quyen) {
  const user = await getUser();
  if (!user) redirect('/admin/login');
  if (!user.owner && (await docKhoaWeb()).bat) redirect('/admin/login?khoa=1');
  if (quyen && !can(user, quyen)) redirect('/admin/khong-quyen?q=' + encodeURIComponent(quyen));
  return user;
}
// giữ tên cũ: chỉ cần đăng nhập
export const requireAdmin = () => requirePerm(null);

// API route: trả { user } hoặc { res } (401/403/423)
export async function apiPerm(quyen) {
  const user = await getUser();
  if (!user) return { res: new Response('Unauthorized', { status: 401 }) };
  if (!user.owner && (await docKhoaWeb()).bat) return { res: new Response('Web đang tạm khoá', { status: 423 }) };
  if (quyen && !can(user, quyen)) return { res: new Response('Forbidden', { status: 403 }) };
  return { user };
}

// ---------------- Giới hạn theo club ----------------
export function inScope(user, clubId) {
  if (!user) return false;
  if (user.allClubs) return true;
  return !!clubId && user.clubs.includes(String(clubId));
}
// Club được chọn trên bộ lọc -> giá trị lọc: null (tất cả) | 'id' | ['id', ...]
export function clubFilter(user, chosen) {
  if (chosen && inScope(user, chosen)) return String(chosen);
  if (user.allClubs) return null;
  return user.clubs.length ? user.clubs : [KHONG_CLUB];
}
export function applyClub(q, col, f) {
  if (!f) return q;
  return Array.isArray(f) ? q.in(col, f) : q.eq(col, f);
}
export function locClubs(user, clubs) {
  return user.allClubs ? (clubs || []) : (clubs || []).filter((c) => user.clubs.includes(String(c.id)));
}
// chặn khi bản ghi không thuộc club của tài khoản
export function requireScope(user, clubId) {
  if (!inScope(user, clubId)) redirect('/admin/khong-quyen?club=1');
}

// ---------------- Nhật ký quản trị ----------------
export async function ghiLog(user, hanh_dong, chi_tiet = '', ket_qua = 'thanh_cong', extra = {}) {
  try {
    let ip = extra.ip, ua = extra.user_agent;
    if (ip === undefined) {
      try { const h = headers(); ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || null; ua = h.get('user-agent') || null; } catch {}
    }
    await supabaseAdmin().from('nhat_ky_admin').insert({
      tai_khoan_id: user?.id || null, ten_dang_nhap: user?.ten || extra.ten || null,
      hanh_dong, chi_tiet: String(chi_tiet || '').slice(0, 1000), ket_qua, ip: ip || null, user_agent: ua || null,
    });
  } catch {}
}

// API công khai (quét QR, lịch sử NV): web khoá thì trả 423, trừ chủ hệ thống
export async function chanKhiKhoa() {
  const khoa = await docKhoaWeb();
  if (!khoa.bat || khoa.che_do === 'quan_tri') return null; // chỉ khoá quản trị: chấm công vẫn chạy
  const user = await getUser();
  if (user?.owner) return null;
  return Response.json({ ok: false, error: 'Hệ thống đang tạm khoá' + (khoa.thong_bao ? ': ' + khoa.thong_bao : '') }, { status: 423 });
}
