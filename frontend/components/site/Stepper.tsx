'use client';

import { Minus, Plus } from 'lucide-react';

/**
 * Ô chọn số lượng (người lớn, trẻ em, số phòng): nút − / + thay cho danh sách thả xuống của trình duyệt.
 * Số ở giữa là một <input type="number"> thật nên form GET vẫn gửi được khi JavaScript chưa tải.
 */
export function Stepper({ label, name, value, min, max, onChange }: {
  label: string; name: string; value: number; min: number; max: number; onChange: (v: number) => void;
}) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Number.isFinite(v) ? Math.round(v) : min));
  return (
    <div className="field">
      <span aria-hidden>{label}</span>
      <div className="stepper" role="group" aria-label={label}>
        <button type="button" className="stepper-btn" aria-label={`Giảm ${label.toLowerCase()}`} disabled={value <= min} onClick={() => onChange(clamp(value - 1))}><Minus size={18} aria-hidden /></button>
        <input className="stepper-val" type="number" name={name} inputMode="numeric" min={min} max={max} step={1} required value={value} aria-label={label}
          onChange={e => onChange(clamp(Number(e.target.value)))} onFocus={e => e.target.select()} />
        <button type="button" className="stepper-btn" aria-label={`Tăng ${label.toLowerCase()}`} disabled={value >= max} onClick={() => onChange(clamp(value + 1))}><Plus size={18} aria-hidden /></button>
      </div>
    </div>
  );
}
