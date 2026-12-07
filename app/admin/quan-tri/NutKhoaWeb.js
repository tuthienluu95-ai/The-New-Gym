'use client';
// Nút khoá/mở web có hỏi xác nhận (tránh bấm nhầm giờ nhân viên đang chấm công)
export default function NutKhoaWeb({ dangKhoa, cheDo = 'toan_bo' }) {
  const qt = cheDo === 'quan_tri';
  const msg = dangKhoa ? 'Mở lại web cho mọi người?'
    : qt ? 'CHỈ KHOÁ TRANG QUẢN TRỊ?\n\nCác tài khoản quản lý bị chặn (trừ Chủ hệ thống). Nhân viên VẪN quét QR chấm công và xem lịch sử bình thường.'
    : 'KHOÁ TOÀN BỘ WEB?\n\nNhân viên sẽ KHÔNG chấm công được, dữ liệu chấm công trong lúc khoá không được ghi. Mọi tài khoản trừ Chủ hệ thống đều bị chặn.';
  return (
    <button className={'btn ' + (dangKhoa ? 'primary' : qt ? '' : 'danger')} name={dangKhoa ? undefined : 'che_do'} value={dangKhoa ? undefined : cheDo}
      onClick={(e) => { if (!confirm(msg)) e.preventDefault(); }}>
      {dangKhoa ? 'Mở lại web' : qt ? 'Chỉ khoá trang quản trị' : 'Khoá toàn bộ web'}
    </button>
  );
}
