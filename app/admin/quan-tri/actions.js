'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseAdmin } from '../../../lib/supabase';
import { requirePerm, getUser, ghiLog, xoaCacheKhoa } from '../../../lib/guard';
import { sachQuyen, TAT_CA_QUYEN } from '../../../lib/quyen';

const TEN_HOP_LE = /^[a-z0-9._-]{3,32}$/;
const back = (q) => { revalidatePath('/admin/quan-tri'); redirect('/admin/quan-tri' + q); };

// Người quản trị không phải chủ hệ thống chỉ cấp được quyền/club mình đang có
function gioiHan(user, quyen, tatCaClub, clubs) {
  let q = sachQuyen(quyen);
  let all = !!tatCaClub;
  let cl = Array.from(new Set((clubs || []).map(String).filter(Boolean)));
  if (!user.owner) {
    q = q.filter((x) => user.quyen.has(x));
    if (!user.allClubs) { all = false; cl = cl.filter((c) => user.clubs.includes(c)); }
  }
  return { quyen: q, tat_ca_club: all, clubs: all ? [] : cl };
}

function docForm(fd) {
  return {
    quyen: fd.getAll('quyen').map(String),
    tat_ca_club: fd.get('tat_ca_club') === '1',
    clubs: fd.getAll('clubs').map(String),
  };
}

async function taiKhoanDich(sb, user, id) {
  const { data: tk } = await sb.from('tai_khoan').select('id, ten_dang_nhap, la_owner, phien, trang_thai, quyen, clubs, tat_ca_club').eq('id', id).maybeSingle();
  if (!tk) back('?loi=khong_thay');
  if (tk.la_owner && !user.owner) back('?loi=owner');   // chỉ chủ hệ thống sửa được chủ hệ thống
  if (!user.owner && user.id === tk.id) back('?loi=tu_sua'); // không tự nâng quyền cho mình
  return tk;
}

export async function taoTaiKhoan(fd) {
  const user = await requirePerm('quan_tri');
  const sb = supabaseAdmin();
  const ten = String(fd.get('ten_dang_nhap') || '').trim().toLowerCase();
  const ho_ten = String(fd.get('ho_ten') || '').trim();
  const mk = String(fd.get('mat_khau') || '');
  const la_owner = user.owner && fd.get('la_owner') === '1';
  if (!TEN_HOP_LE.test(ten)) back('?loi=ten');
  if (mk.length < 8) back('?loi=mk');
  const { data: trung } = await sb.from('tai_khoan').select('id').eq('ten_dang_nhap', ten).maybeSingle();
  if (trung) back('?loi=trung');
  const g = gioiHan(user, docForm(fd).quyen, docForm(fd).tat_ca_club, docForm(fd).clubs);
  const { error } = await sb.from('tai_khoan').insert({
    ten_dang_nhap: ten, ho_ten, mat_khau_hash: await bcrypt.hash(mk, 10), la_owner,
    quyen: la_owner ? TAT_CA_QUYEN : g.quyen, tat_ca_club: la_owner || g.tat_ca_club, clubs: la_owner ? [] : g.clubs,
  });
  if (error) back('?loi=khac');
  await ghiLog(user, 'tai_khoan.tao', `${ten}${la_owner ? ' (chủ hệ thống)' : ''} · ${g.quyen.length} quyền · ${g.tat_ca_club ? 'tất cả club' : g.clubs.length + ' club'}`);
  back('?ok=tao');
}

export async function suaQuyen(fd) {
  const user = await requirePerm('quan_tri');
  const sb = supabaseAdmin();
  const tk = await taiKhoanDich(sb, user, fd.get('id'));
  const ho_ten = String(fd.get('ho_ten') || '').trim();
  let la_owner = tk.la_owner;
  if (user.owner && user.id !== tk.id) la_owner = fd.get('la_owner') === '1'; // không tự bỏ quyền chủ của mình
  const f = docForm(fd);
  const g = gioiHan(user, f.quyen, f.tat_ca_club, f.clubs);
  if (!user.owner) {
    // giữ nguyên các quyền / club mà người sửa không quản được
    g.quyen = Array.from(new Set([...g.quyen, ...(tk.quyen || []).filter((x) => !user.quyen.has(x))]));
    if (!user.allClubs) {
      if (tk.tat_ca_club) { g.tat_ca_club = true; g.clubs = []; }
      else g.clubs = Array.from(new Set([...g.clubs, ...(tk.clubs || []).map(String).filter((c) => !user.clubs.includes(c))]));
    }
  }
  await sb.from('tai_khoan').update({
    ho_ten, la_owner,
    quyen: la_owner ? TAT_CA_QUYEN : g.quyen, tat_ca_club: la_owner || g.tat_ca_club, clubs: la_owner ? [] : g.clubs,
    updated_at: new Date().toISOString(),
  }).eq('id', tk.id);
  await ghiLog(user, 'tai_khoan.sua_quyen', `${tk.ten_dang_nhap}${la_owner ? ' (chủ hệ thống)' : ''} · ${g.quyen.join(', ')} · ${g.tat_ca_club ? 'tất cả club' : g.clubs.length + ' club'}`);
  back('?ok=sua&id=' + tk.id);
}

export async function datMatKhau(fd) {
  const user = await requirePerm('quan_tri');
  const sb = supabaseAdmin();
  const tk = await taiKhoanDich(sb, user, fd.get('id'));
  const mk = String(fd.get('mat_khau') || '');
  if (mk.length < 8) back('?loi=mk&id=' + tk.id);
  await sb.from('tai_khoan').update({ mat_khau_hash: await bcrypt.hash(mk, 10), phien: tk.phien + 1, updated_at: new Date().toISOString() }).eq('id', tk.id);
  await ghiLog(user, 'tai_khoan.dat_mat_khau', tk.ten_dang_nhap);
  back('?ok=mk&id=' + tk.id);
}

export async function khoaTaiKhoan(fd) {
  const user = await requirePerm('quan_tri');
  const sb = supabaseAdmin();
  const tk = await taiKhoanDich(sb, user, fd.get('id'));
  if (user.id === tk.id) back('?loi=tu_khoa');
  const khoa = fd.get('to') === 'khoa';
  await sb.from('tai_khoan').update({ trang_thai: khoa ? 'khoa' : 'hoat_dong', phien: tk.phien + 1, updated_at: new Date().toISOString() }).eq('id', tk.id);
  await ghiLog(user, khoa ? 'tai_khoan.khoa' : 'tai_khoan.mo', tk.ten_dang_nhap);
  back('?ok=' + (khoa ? 'khoa' : 'mo') + '&id=' + tk.id);
}

export async function dangXuatMoiNoi(fd) {
  const user = await requirePerm('quan_tri');
  const sb = supabaseAdmin();
  const tk = await taiKhoanDich(sb, user, fd.get('id'));
  await sb.from('tai_khoan').update({ phien: tk.phien + 1 }).eq('id', tk.id);
  await ghiLog(user, 'tai_khoan.da_phien', tk.ten_dang_nhap);
  back('?ok=phien&id=' + tk.id);
}

// Khoá toàn bộ web — chỉ chủ hệ thống
export async function datKhoaWeb(fd) {
  const user = await requirePerm('quan_tri');
  if (!user.owner) back('?loi=owner');
  const bat = fd.get('bat') === '1';
  const thong_bao = String(fd.get('thong_bao') || '').trim().slice(0, 200);
  const che_do = fd.get('che_do') === 'quan_tri' ? 'quan_tri' : 'toan_bo';
  await supabaseAdmin().from('cau_hinh').upsert({ khoa: 'khoa_web', gia_tri: { bat, che_do, thong_bao }, updated_at: new Date().toISOString() });
  xoaCacheKhoa();
  await ghiLog(user, bat ? 'web.khoa' : 'web.mo', bat ? `${che_do === 'quan_tri' ? 'Chỉ khoá trang quản trị' : 'Khoá toàn bộ'}${thong_bao ? ' · ' + thong_bao : ''}` : '');
  back('?ok=' + (bat ? (che_do === 'quan_tri' ? 'web_khoa_qt' : 'web_khoa') : 'web_mo'));
}

// Tự đổi mật khẩu (mọi tài khoản)
export async function doiMatKhau(fd) {
  const user = await getUser();
  if (!user) redirect('/admin/login');
  if (user.khanCap) redirect('/admin/doi-mat-khau?loi=khan_cap');
  const sb = supabaseAdmin();
  const cu = String(fd.get('cu') || ''), moi = String(fd.get('moi') || ''), lai = String(fd.get('lai') || '');
  const { data: tk } = await sb.from('tai_khoan').select('mat_khau_hash, phien').eq('id', user.id).maybeSingle();
  if (!tk || !(await bcrypt.compare(cu, tk.mat_khau_hash))) redirect('/admin/doi-mat-khau?loi=cu');
  if (moi.length < 8) redirect('/admin/doi-mat-khau?loi=ngan');
  if (moi !== lai) redirect('/admin/doi-mat-khau?loi=khop');
  await sb.from('tai_khoan').update({ mat_khau_hash: await bcrypt.hash(moi, 10), phien: tk.phien + 1, updated_at: new Date().toISOString() }).eq('id', user.id);
  await ghiLog(user, 'tai_khoan.doi_mat_khau', user.ten);
  redirect('/admin/login?doimk=1');
}
