-- PV-261207-01 · Tài khoản, phân quyền, khoá web
-- Chỉ THÊM bảng mới, không sửa/xoá bảng cũ. Chạy được nhiều lần (if not exists).

create table if not exists tai_khoan (
  id uuid primary key default gen_random_uuid(),
  ten_dang_nhap text not null unique,
  ho_ten text not null default '',
  mat_khau_hash text not null,
  la_owner boolean not null default false,
  quyen jsonb not null default '[]'::jsonb,        -- ["cham_cong.xem", ...]
  tat_ca_club boolean not null default false,
  clubs jsonb not null default '[]'::jsonb,        -- ["<club id>", ...]
  trang_thai text not null default 'hoat_dong',    -- hoat_dong | khoa
  phien int not null default 1,                    -- tăng lên để đá mọi phiên đang đăng nhập
  ghi_chu text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists cau_hinh (
  khoa text primary key,
  gia_tri jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into cau_hinh (khoa, gia_tri) values ('khoa_web', '{"bat": false, "thong_bao": ""}')
  on conflict (khoa) do nothing;

create table if not exists nhat_ky_admin (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  tai_khoan_id uuid,
  ten_dang_nhap text,
  hanh_dong text not null,
  chi_tiet text,
  ket_qua text not null default 'thanh_cong',
  ip text,
  user_agent text
);
create index if not exists nhat_ky_admin_time on nhat_ky_admin (created_at desc);

-- Bật RLS, không tạo policy: chỉ server (service_role) đọc/ghi được, khoá anon hoàn toàn.
alter table tai_khoan enable row level security;
alter table cau_hinh enable row level security;
alter table nhat_ky_admin enable row level security;
