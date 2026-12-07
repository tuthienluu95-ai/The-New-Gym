'use client';
import { useState } from 'react';
import { NHOM_QUYEN, MAU_VAI_TRO, TAT_CA_QUYEN } from '../../../lib/quyen';

// Ô tick quyền + chọn club. `choPhep` = quyền người đang thao tác được cấp (null = tất cả).
export default function QuyenForm({ quyen = [], tatCaClub = false, clubs = [], dsClub = [], choPhep = null, choTatCaClub = true, owner = false, choOwner = false }) {
  const [sel, setSel] = useState(new Set(quyen));
  const [all, setAll] = useState(!!tatCaClub);
  const [laOwner, setLaOwner] = useState(!!owner);
  const [soClub, setSoClub] = useState(clubs.length);
  const duoc = (k) => !choPhep || choPhep.includes(k);
  // tick quyền thao tác -> tự tick "xem" cùng mục; bỏ "xem" -> bỏ các quyền thao tác của mục đó
  const bat = (k, v) => {
    const s = new Set(sel); const muc = k.split('.')[0];
    if (v) { s.add(k); if (k.includes('.') && !k.endsWith('.xem') && TAT_CA_QUYEN.includes(muc + '.xem')) s.add(muc + '.xem'); }
    else { s.delete(k); if (k.endsWith('.xem')) for (const x of Array.from(s)) if (x.startsWith(muc + '.')) s.delete(x); }
    setSel(s);
  };
  const apMau = (m) => setSel(new Set(m.quyen.filter(duoc)));

  return (
    <div className="stack">
      {choOwner && (
        <label className="qt-check" style={{ fontWeight: 600 }}>
          <input type="checkbox" name="la_owner" value="1" checked={laOwner} onChange={(e) => setLaOwner(e.target.checked)} />
          Chủ hệ thống (toàn quyền, thấy mọi club, quản lý được cả chủ hệ thống khác)
        </label>
      )}
      {laOwner ? <p className="muted" style={{ margin: 0 }}>Chủ hệ thống có mọi quyền, không cần tick.</p> : (
        <>
          <div>
            <label>Mẫu vai trò (bấm để tick nhanh, sau đó vẫn chỉnh được)</label>
            <div className="chips">{MAU_VAI_TRO.map((m) => <button type="button" key={m.k} className="chip" onClick={() => apMau(m)}>{m.t}</button>)}
              <button type="button" className="chip" onClick={() => setSel(new Set())}>Bỏ hết</button></div>
          </div>
          <div className="qt-grid">
            {NHOM_QUYEN.map((g) => (
              <fieldset key={g.nhom} className="qt-group">
                <legend>{g.nhom}</legend>
                {g.ds.map(([k, t]) => (
                  <label key={k} className="qt-check" style={duoc(k) ? undefined : { opacity: 0.45 }}>
                    <input type="checkbox" name="quyen" value={k} checked={sel.has(k)} disabled={!duoc(k)} onChange={(e) => bat(k, e.target.checked)} />
                    {t}
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
          <fieldset className="qt-group">
            <legend>Phạm vi club</legend>
            {choTatCaClub && (
              <label className="qt-check"><input type="checkbox" name="tat_ca_club" value="1" checked={all} onChange={(e) => setAll(e.target.checked)} /> <b>Tất cả club</b> (kể cả club tạo sau này)</label>
            )}
            {!all && (
              <div className="qt-clubs">
                {dsClub.length === 0 && <span className="muted">Chưa có club nào.</span>}
                {dsClub.map((c) => (
                  <label key={c.id} className="qt-check"><input type="checkbox" name="clubs" value={c.id} defaultChecked={clubs.includes(String(c.id))} onChange={(e) => setSoClub((n) => n + (e.target.checked ? 1 : -1))} /> {c.ten_club}</label>
                ))}
              </div>
            )}
            {(sel.size === 0 || (!all && soClub === 0)) && (
              <p className="warn-text" style={{ margin: '6px 0 0', fontSize: 13 }}>⚠ {sel.size === 0 ? 'Chưa tick quyền nào' : 'Chưa chọn club nào'} — tài khoản này đăng nhập sẽ không xem được gì.</p>
            )}
            {!all && <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>Chỉ thấy chấm công, lịch, nhân viên, nhật ký của các club được tick.</p>}
          </fieldset>
        </>
      )}
    </div>
  );
}
