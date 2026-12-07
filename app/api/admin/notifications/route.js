import { apiPerm, clubFilter, applyClub } from '../../../../lib/guard';
import { supabaseAdmin } from '../../../../lib/supabase';
import { vnParts } from '../../../../lib/time';
export const dynamic = 'force-dynamic';
export async function GET() {
  const { user, res } = await apiPerm('cham_cong.xem');
  if (res) return Response.json({ count: 0, items: [] }, { status: res.status });
  const sb = supabaseAdmin();
  const { dateStr } = vnParts();
  const { data } = await applyClub(sb.from('cham_cong')
    .select('id, gio_vao, nhan_vien!nv_id ( ho_ten ), lich_lop!lich_lop_id ( ten_lop )')
    .eq('ngay', dateStr).is('gio_ra', null)
    .order('gio_vao', { ascending: true }), 'club_id', clubFilter(user, null));
  const items = (data || []).map((r) => ({ id: r.id, ho_ten: r.nhan_vien?.ho_ten || 'NV', lop: r.lich_lop?.ten_lop || 'Lớp khác' }));
  return Response.json({ count: items.length, items });
}
