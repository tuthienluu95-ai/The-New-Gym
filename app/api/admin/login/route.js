import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { adminToken, taiKhoanToken, ADMIN_COOKIE, PHIEN_GIAY } from '../../../../lib/auth';
import { supabaseAdmin } from '../../../../lib/supabase';
import { ghiLog, docKhoaWeb } from '../../../../lib/guard';
import { reqMeta } from '../../../../lib/chamlog';

export const dynamic = 'force-dynamic';
const GIOI_HAN = 5;       // số lần sai tối đa cho 1 cặp (IP + tên đăng nhập)
const GIOI_HAN_IP = 30;   // trần chung cho cả 1 IP (cả văn phòng dùng chung Wi-Fi)
const KHUNG_PHUT = 15;    // trong bao nhiêu phút

export async function POST(req) {
  const form = await req.formData();
  const ten = String(form.get('ten') || '').trim().toLowerCase();
  const password = String(form.get('password') || '');
  const base = new URL(req.url).origin;
  const meta = reqMeta(req);
  const sb = supabaseAdmin();
  const back = (code) => NextResponse.redirect(base + '/admin/login?error=' + code, { status: 303 });
  const fail = async (ly_do, code = '1') => {
    await ghiLog(null, 'dang_nhap', ly_do, 'that_bai', { ...meta, ten: ten || 'khan-cap' });
    return back(code);
  };

  // chống dò mật khẩu: khoá theo cặp (IP + tên) để 1 người gõ sai không khoá lây cả Wi-Fi;
  // thêm trần chung cao hơn cho cả IP để chặn dò nhiều tên một lúc
  if (meta.ip) {
    const since = new Date(Date.now() - KHUNG_PHUT * 60000).toISOString();
    const dem = (q) => q.eq('hanh_dong', 'dang_nhap').eq('ket_qua', 'that_bai').eq('ip', meta.ip).gte('created_at', since);
    const tat = () => sb.from('nhat_ky_admin').select('id', { count: 'exact', head: true });
    const [{ count: cTen }, { count: cIp }] = await Promise.all([
      dem(tat()).eq('ten_dang_nhap', ten || 'khan-cap'),
      dem(tat()),
    ]);
    if ((cTen || 0) >= GIOI_HAN || (cIp || 0) >= GIOI_HAN_IP) return back('nhieu');
  }
  if (!password) return fail('Thiếu mật khẩu');

  let token, user;
  if (!ten) {
    // chìa khoá khẩn cấp
    const a = crypto.createHash('sha256').update(password).digest(), b = crypto.createHash('sha256').update(process.env.ADMIN_PASSWORD || '').digest();
    if (!process.env.ADMIN_PASSWORD || !crypto.timingSafeEqual(a, b)) return fail('[KHẨN CẤP] Sai chìa khoá khẩn cấp');
    token = adminToken();
    user = { id: null, ten: 'khan-cap' };
  } else {
    const { data: tk } = await sb.from('tai_khoan').select('id, ten_dang_nhap, mat_khau_hash, la_owner, trang_thai, phien').eq('ten_dang_nhap', ten).maybeSingle();
    if (!tk || !(await bcrypt.compare(password, tk.mat_khau_hash))) return fail('Sai tên đăng nhập hoặc mật khẩu');
    if (tk.trang_thai !== 'hoat_dong') return fail('Tài khoản đang bị khoá', 'khoa_tk');
    if (!tk.la_owner && (await docKhoaWeb()).bat) return fail('Web đang khoá', 'khoa_web');
    token = taiKhoanToken(tk.id, tk.phien);
    user = { id: tk.id, ten: tk.ten_dang_nhap };
  }

  await ghiLog(user, 'dang_nhap', user.id ? 'Đăng nhập thành công' : '[KHẨN CẤP] Đăng nhập bằng chìa khoá khẩn cấp', 'thanh_cong', meta);
  const res = NextResponse.redirect(base + '/admin', { status: 303 });
  res.cookies.set(ADMIN_COOKIE, token, { httpOnly: true, secure: true, sameSite: 'lax', path: '/', maxAge: PHIEN_GIAY });
  return res;
}
