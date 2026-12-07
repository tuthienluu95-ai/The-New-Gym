import { NextResponse } from 'next/server';
import { apiPerm, ghiLog } from '../../../../lib/guard';
import { supabaseAdmin } from '../../../../lib/supabase';
export const dynamic = 'force-dynamic';

export async function POST(req) {
  const { user, res } = await apiPerm('nhat_ky.xoa');
  if (res) return res;
  if (!user.allClubs) return new Response('Forbidden', { status: 403 });
  const form = await req.formData();
  const all = form.get('all');
  const truoc = form.get('truoc');
  const sb = supabaseAdmin();
  await ghiLog(user, 'nhat_ky.xoa', all ? 'Xoá toàn bộ nhật ký chấm công' : 'Xoá nhật ký trước ' + truoc);
  if (all) {
    await sb.from('cham_cong_log').delete().not('id', 'is', null);
  } else if (truoc) {
    await sb.from('cham_cong_log').delete().lt('created_at', truoc + 'T00:00:00+07:00');
  }
  return NextResponse.redirect(new URL('/admin/nhat-ky', new URL(req.url)), { status: 303 });
}
