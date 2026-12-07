'use client';
// Nút khoá/mở web có hỏi xác nhận (tránh bấm nhầm giờ nhân viên đang chấm công)
export default function NutKhoaWeb({ dangKhoa }) {
  return (
    <button className={'btn ' + (dangKhoa ? 'primary' : 'danger')}
      onClick={(e) => {
        const msg = dangKhoa ? 'Mở lại web cho mọi người?' : 'KHOÁ TOÀN BỘ WEB?\n\nNhân viên sẽ không chấm công được, mọi tài khoản trừ Chủ hệ thống đều bị chặn.';
        if (!confirm(msg)) e.preventDefault();
      }}>
      {dangKhoa ? 'Mở lại web' : 'Khoá toàn bộ web'}
    </button>
  );
}
