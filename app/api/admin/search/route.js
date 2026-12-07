import { apiPerm, can, clubFilter, applyClub } from '../../../../lib/guard';
import { supabaseAdmin } from '../../../../lib/supabase';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const { user, res } = await apiPerm(null);
  if (res) return res;
  const cf = clubFilter(user, null);
  const rong = Promise.resolve({ data: [] });
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (!q) return Response.json({ nhanVien: [], clubs: [], lop: [] });
  const sb = supabaseAdmin();
  const like = `%${q.replace(/[%,()*]/g, ' ')}%`;
  const [{ data: nv }, { data: cl }, { data: ll }] = await Promise.all([
    can(user, 'nhan_vien.xem') ? applyClub(sb.from('nhan_vien').select('id, ma_nv, ho_ten').or(`ma_nv.ilike.${like},ho_ten.ilike.${like}`), 'club_chinh_id', cf).limit(6) : rong,
    can(user, 'club.xem') ? applyClub(sb.from('clubs').select('id, ten_club').ilike('ten_club', like), 'id', cf).limit(5) : rong,
    can(user, 'lich.xem') ? applyClub(sb.from('lich_lop').select('ten_lop').ilike('ten_lop', like), 'club_id', cf).limit(30) : rong,
  ]);
  const seen = new Set(); const lop = [];
  for (const r of ll || []) { const t = (r.ten_lop || '').trim(); if (t && !seen.has(t.toLowerCase())) { seen.add(t.toLowerCase()); lop.push(t); } if (lop.length >= 5) break; }
  return Response.json({ nhanVien: nv || [], clubs: cl || [], lop });
}
