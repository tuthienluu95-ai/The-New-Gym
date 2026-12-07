import { NextResponse } from 'next/server';
import { ADMIN_COOKIE } from '../../../../lib/auth';
import { getUser, ghiLog } from '../../../../lib/guard';

export async function POST(req) {
  const base = new URL(req.url).origin;
  const user = await getUser();
  if (user) await ghiLog(user, 'dang_xuat', '');
  const res = NextResponse.redirect(base + '/admin/login', { status: 303 });
  res.cookies.set(ADMIN_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
  return res;
}
