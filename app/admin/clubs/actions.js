'use server';
import { supabaseAdmin } from '../../../lib/supabase';
import { requirePerm, requireScope, ghiLog } from '../../../lib/guard';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

function num(v) {
  const s = String(v || '').trim();
  if (s === '') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export async function themClub(formData) {
  const user = await requirePerm('club.sua');
  if (!user.allClubs) redirect('/admin/khong-quyen?club=1'); // tài khoản giới hạn club không tạo club mới
  const sb = supabaseAdmin();
  await ghiLog(user, 'club.them', String(formData.get('ma_club') || '') + ' · ' + String(formData.get('ten_club') || ''));
  await sb.from('clubs').insert({
    ma_club: String(formData.get('ma_club') || '').trim(),
    ten_club: String(formData.get('ten_club') || '').trim(),
    dia_chi: String(formData.get('dia_chi') || '').trim() || null,
  });
  revalidatePath('/admin/clubs');
}

export async function suaClub(formData) {
  const user = await requirePerm('club.sua');
  const sb = supabaseAdmin();
  const id = formData.get('id');
  requireScope(user, id);
  await ghiLog(user, 'club.sua', String(formData.get('ma_club') || '') + ' · ' + String(formData.get('ten_club') || '') + ` · GPS ${formData.get('lat') || '-'},${formData.get('lng') || '-'} r=${formData.get('ban_kinh_m') || ''}`);
  const banKinh = num(formData.get('ban_kinh_m'));
  await sb.from('clubs').update({
    ma_club: String(formData.get('ma_club') || '').trim(),
    ten_club: String(formData.get('ten_club') || '').trim(),
    dia_chi: String(formData.get('dia_chi') || '').trim() || null,
    lat: num(formData.get('lat')),
    lng: num(formData.get('lng')),
    ban_kinh_m: banKinh == null ? 200 : Math.round(banKinh),
  }).eq('id', id);
  revalidatePath('/admin/clubs');
  redirect('/admin/clubs');
}

export async function xoaClub(formData) {
  const user = await requirePerm('club.xoa');
  requireScope(user, formData.get('id'));
  const sb = supabaseAdmin();
  const { data: c } = await sb.from('clubs').select('ma_club, ten_club').eq('id', formData.get('id')).maybeSingle();
  await ghiLog(user, 'club.xoa', c ? c.ma_club + ' · ' + c.ten_club : String(formData.get('id')));
  await sb.from('clubs').delete().eq('id', formData.get('id'));
  revalidatePath('/admin/clubs');
}
