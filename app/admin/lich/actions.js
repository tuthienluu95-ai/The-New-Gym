'use server';
import { supabaseAdmin } from '../../../lib/supabase';
import { requirePerm, requireScope, ghiLog } from '../../../lib/guard';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

function payload(formData) {
  return {
    club_id: formData.get('club_id'),
    thu: parseInt(formData.get('thu'), 10),
    gio_bat_dau: formData.get('gio_bat_dau'),
    gio_ket_thuc: formData.get('gio_ket_thuc'),
    ten_lop: String(formData.get('ten_lop') || '').trim(),
    nv_id: formData.get('nv_id') || null,
  };
}

async function lopCu(sb, id) {
  const { data } = await sb.from('lich_lop').select('club_id, ten_lop, thu, gio_bat_dau').eq('id', id).maybeSingle();
  return data;
}
const moTa = (l) => `${l.ten_lop} · thứ ${l.thu} · ${String(l.gio_bat_dau || '').slice(0, 5)}`;

export async function themLich(formData) {
  const user = await requirePerm('lich.sua');
  const sb = supabaseAdmin();
  const p = payload(formData);
  requireScope(user, p.club_id);
  await sb.from('lich_lop').insert(p);
  await ghiLog(user, 'lich.them', moTa(p));
  revalidatePath('/admin/lich');
}

export async function suaLich(formData) {
  const user = await requirePerm('lich.sua');
  const sb = supabaseAdmin();
  const cu = await lopCu(sb, formData.get('id'));
  if (!cu) redirect('/admin/lich');
  const p = payload(formData);
  requireScope(user, cu.club_id);
  requireScope(user, p.club_id);
  await sb.from('lich_lop').update(p).eq('id', formData.get('id'));
  await ghiLog(user, 'lich.sua', moTa(cu) + ' → ' + moTa(p));
  revalidatePath('/admin/lich');
  redirect('/admin/lich');
}

export async function xoaLich(formData) {
  const user = await requirePerm('lich.xoa');
  const sb = supabaseAdmin();
  const cu = await lopCu(sb, formData.get('id'));
  if (!cu) return;
  requireScope(user, cu.club_id);
  await sb.from('lich_lop').delete().eq('id', formData.get('id'));
  await ghiLog(user, 'lich.xoa', moTa(cu));
  revalidatePath('/admin/lich');
}

export async function khoaLich(formData) {
  const user = await requirePerm('lich.sua');
  const sb = supabaseAdmin();
  const cu = await lopCu(sb, formData.get('id'));
  if (!cu) return;
  requireScope(user, cu.club_id);
  const to = formData.get('to') === 'true';
  await sb.from('lich_lop').update({ dang_ap_dung: to }).eq('id', formData.get('id'));
  await ghiLog(user, to ? 'lich.mo_khoa' : 'lich.khoa', moTa(cu));
  revalidatePath('/admin/lich');
}
