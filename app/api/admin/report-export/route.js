import { withHtmlExport, overviewHtml } from '../../../../lib/export-html';
import * as XLSX from 'xlsx';
import { apiPerm, clubFilter, applyClub, ghiLog } from '../../../../lib/guard';
import { supabaseAdmin } from '../../../../lib/supabase';
import { buildReport } from '../../../../lib/report';
import { vnParts } from '../../../../lib/time';

export const dynamic = 'force-dynamic';

async function xuat(req) {
  const sp = new URL(req.url).searchParams;
  const { user, res: chan } = await apiPerm(sp.get('nguon') === 'cc' ? 'cham_cong.xuat' : 'dashboard.xuat');
  if (chan) return chan;
  const cf = clubFilter(user, sp.get('club') || '');
  const { dateStr } = vnParts();
  const tu = sp.get('tu') || (dateStr.slice(0, 7) + '-01');
  const den = sp.get('den') || dateStr;

  const sb = supabaseAdmin();
  const rep = await buildReport(sb, tu, den, cf);
  await ghiLog(user, 'xuat.bao_cao', `${tu} → ${den}`);

  const aoa = [[`Báo cáo công GROUP-X · ${tu} đến ${den}`], [], ['Mã NV', 'Giáo viên', 'Số ca', 'Số ca trễ', 'Ngày trễ', 'Số ca ra sớm', 'Ngày ra sớm', 'Thù lao/ca (đ)', 'Tổng tiền (đ)']];
  for (const r of rep.list) aoa.push([r.ma_nv, r.ho_ten, r.so_ca, r.so_tre, r.ngay_tre.join(', '), r.so_som, r.ngay_som.join(', '), r.thu_lao, r.tong_tien]);
  aoa.push([]);
  aoa.push(['TỔNG', '', rep.totals.so_ca, rep.totals.so_tre, '', rep.totals.so_som, '', '', rep.totals.tong_tien]);

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws['!cols'] = [{ wch: 8 }, { wch: 26 }, { wch: 8 }, { wch: 9 }, { wch: 40 }, { wch: 14 }, { wch: 16 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Bao cao');
  const aoa2 = [['Ngày', 'Club', 'Giờ', 'Lớp', 'HLV phụ trách']];
  for (const m of rep.missedList) aoa2.push([m.ngay, m.club, m.gio, m.lop, m.hlv]);
  const ws2 = XLSX.utils.aoa_to_sheet(aoa2);
  ws2['!cols'] = [{ wch: 12 }, { wch: 22 }, { wch: 14 }, { wch: 18 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, ws2, 'Lop trong');
  const aoa3 = [['Số HV', 'Ngày', 'Khung giờ', 'Club', 'Lớp', 'HLV']];
  for (const h of rep.hvList) aoa3.push([h.so_hoc_vien, h.ngay, h.gio, h.club, h.lop, h.hlv]);
  const ws3 = XLSX.utils.aoa_to_sheet(aoa3);
  ws3['!cols'] = [{ wch: 7 }, { wch: 12 }, { wch: 14 }, { wch: 22 }, { wch: 18 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, ws3, 'So hoc vien');
  const aoa4 = [['Ngày', 'Club', 'Lớp', 'HLV', 'Vào', 'Ra', 'Số HV', 'Ghi chú']];
  for (const m of rep.manualList) aoa4.push([m.ngay, m.club, m.lop, m.hlv, m.vao, m.ra, m.hv, m.ghi_chu]);
  const ws4 = XLSX.utils.aoa_to_sheet(aoa4);
  ws4['!cols'] = [{ wch: 12 }, { wch: 20 }, { wch: 16 }, { wch: 24 }, { wch: 8 }, { wch: 8 }, { wch: 7 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, ws4, 'Cham cong thu cong');
  const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  const res = new Response(buf, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="bao-cao-${tu}_den_${den}.xlsx"`,
    },
  });
  res.baoCao = { rep, tu, den, cf, allClubs: user.allClubs };
  return res;
}

const SHEET_TITLES = { 'Bao cao': 'Bảng công theo giáo viên', 'Lop trong': 'Lớp trống', 'So hoc vien': 'Lớp ít học viên', 'Cham cong thu cong': 'Chấm công thủ công' };

export async function GET(req) {
  const res = await xuat(req);
  const sp = new URL(req.url).searchParams;
  if (sp.get('format') !== 'html' || !res.baoCao) return res;
  if (sp.get('overview') !== '1') return withHtmlExport(req, res, { sheetTitles: SHEET_TITLES, title: 'Báo cáo công' });
  // xuất từ Bảng điều khiển: trang tổng quan trước, các bảng chi tiết ở các trang sau
  const { rep, tu, den, cf, allClubs } = res.baoCao;
  const sb = supabaseAdmin();
  const { dateStr } = vnParts();
  const club = typeof cf === 'string' ? cf : null;
  const [c, homNay, dangDay] = await Promise.all([
    club ? sb.from('clubs').select('ten_club').eq('id', club).maybeSingle() : { data: null },
    applyClub(sb.from('cham_cong').select('id', { count: 'exact', head: true }).eq('ngay', dateStr), 'club_id', cf),
    applyClub(sb.from('cham_cong').select('id', { count: 'exact', head: true }).eq('trang_thai', 'dang_lam').eq('ngay', dateStr), 'club_id', cf),
  ]);
  const intro = overviewHtml(rep, { tenClub: c.data?.ten_club || (allClubs ? 'Tất cả club' : 'Các club phụ trách'), tu, den, homNay: homNay.count || 0, dangDay: dangDay.count || 0 });
  return withHtmlExport(req, res, { intro, sheetTitles: SHEET_TITLES, title: 'Báo cáo vận hành' });
}
