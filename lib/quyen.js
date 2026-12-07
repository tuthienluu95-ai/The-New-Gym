// Danh mục quyền — dùng chung cho server và giao diện (không import gì của server).

export const NHOM_QUYEN = [
  { nhom: 'Bảng điều khiển', ds: [
    ['dashboard.xem', 'Xem bảng điều khiển'],
    ['dashboard.xuat', 'Xuất báo cáo (Excel / PDF)'],
  ] },
  { nhom: 'Chấm công', ds: [
    ['cham_cong.xem', 'Xem chấm công, bảng công, thù lao'],
    ['cham_cong.sua', 'Thêm / sửa chấm công thủ công'],
    ['cham_cong.xoa', 'Xoá lượt chấm công'],
    ['cham_cong.xuat', 'Xuất Excel / PDF chấm công'],
  ] },
  { nhom: 'Lịch lớp & Thời khoá biểu', ds: [
    ['lich.xem', 'Xem lịch lớp, lịch ngày, thời khoá biểu'],
    ['lich.sua', 'Thêm / sửa / khoá lịch lớp'],
    ['lich.xoa', 'Xoá lịch lớp'],
    ['lich.xuat', 'Xuất Excel / PDF lịch'],
  ] },
  { nhom: 'Club', ds: [
    ['club.xem', 'Xem club và mã QR'],
    ['club.sua', 'Thêm / sửa club, toạ độ GPS'],
    ['club.xoa', 'Xoá club'],
    ['club.xuat', 'Xuất Excel / PDF club'],
  ] },
  { nhom: 'Nhân viên', ds: [
    ['nhan_vien.xem', 'Xem danh sách nhân viên'],
    ['nhan_vien.sua', 'Thêm / sửa nhân viên'],
    ['nhan_vien.pin', 'Đặt lại mã PIN chấm công'],
    ['nhan_vien.xoa', 'Xoá nhân viên'],
    ['nhan_vien.xuat', 'Xuất Excel / PDF nhân viên'],
  ] },
  { nhom: 'Hệ thống', ds: [
    ['nhat_ky.xem', 'Xem nhật ký chấm công'],
    ['nhat_ky.xoa', 'Xoá nhật ký chấm công'],
    ['sao_luu.tai', 'Tải bản sao lưu toàn bộ dữ liệu'],
    ['quan_tri', 'Quản trị tài khoản, phân quyền, khoá web'],
  ] },
];

export const TAT_CA_QUYEN = NHOM_QUYEN.flatMap((g) => g.ds.map(([k]) => k));
export const TEN_QUYEN = Object.fromEntries(NHOM_QUYEN.flatMap((g) => g.ds));

const XEM = ['dashboard.xem', 'cham_cong.xem', 'lich.xem', 'club.xem', 'nhan_vien.xem'];
export const MAU_VAI_TRO = [
  { k: 'admin', t: 'Admin (toàn quyền dữ liệu)', quyen: TAT_CA_QUYEN.filter((q) => q !== 'quan_tri') },
  { k: 'admin_qt', t: 'Admin + quản trị tài khoản', quyen: TAT_CA_QUYEN },
  { k: 'quan_ly_club', t: 'Quản lý club', quyen: [...XEM, 'dashboard.xuat', 'cham_cong.sua', 'cham_cong.xuat', 'lich.sua', 'lich.xuat', 'nhan_vien.pin', 'nhat_ky.xem'] },
  { k: 'chi_xem', t: 'Nhân viên chỉ xem', quyen: XEM },
];

// Trang trong menu -> quyền cần để thấy
export const QUYEN_TRANG = {
  '/admin': 'dashboard.xem',
  '/admin/cham-cong': 'cham_cong.xem',
  '/admin/lich': 'lich.xem',
  '/admin/tkb': 'lich.xem',
  '/admin/clubs': 'club.xem',
  '/admin/nhan-vien': 'nhan_vien.xem',
  '/admin/nhat-ky': 'nhat_ky.xem',
  '/api/admin/backup': 'sao_luu.tai',
  '/admin/quan-tri': 'quan_tri',
};

export function sachQuyen(arr) {
  const s = new Set(TAT_CA_QUYEN);
  return Array.from(new Set((arr || []).filter((x) => s.has(x))));
}
