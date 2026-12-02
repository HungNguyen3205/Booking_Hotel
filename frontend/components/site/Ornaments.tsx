/**
 * Họa tiết trang trí của giao diện "Bưu thiếp nhiệt đới" — đều là SVG thuần, aria-hidden.
 * Mặt trời lấy cảm hứng từ ngọn đuốc–mặt trời trong logo GLG; sóng và nét vẽ tay gợi biển Đà Nẵng.
 */

export function Sun({ className = '', rays = 18 }: { className?: string; rays?: number }) {
  const r = Array.from({ length: rays }, (_, i) => (360 / rays) * i);
  return (
    <svg className={`orn-sun ${className}`} viewBox="0 0 200 200" aria-hidden focusable="false">
      <g className="orn-sun-rays">
        {r.map(a => <path key={a} d="M100 6 L108 46 L92 46 Z" transform={`rotate(${a} 100 100)`} />)}
      </g>
      <circle cx="100" cy="100" r="46" className="orn-sun-core" />
    </svg>
  );
}

/** Vòng chữ xoay quanh một tâm (logo, ảnh, số…). `id` phải duy nhất trên trang. */
export function CircleText({ id, text, className = '', children }: { id: string; text: string; className?: string; children?: React.ReactNode }) {
  return (
    <div className={`circle-text ${className}`} aria-hidden>
      <svg viewBox="0 0 200 200" focusable="false">
        <defs><path id={id} d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
        <text><textPath href={`#${id}`} textLength="486" lengthAdjust="spacing">{text}</textPath></text>
      </svg>
      {children && <div className="circle-text-core">{children}</div>}
    </div>
  );
}

export function Squiggle({ className = '' }: { className?: string }) {
  return (
    <svg className={`orn-squiggle ${className}`} viewBox="0 0 240 24" preserveAspectRatio="none" aria-hidden focusable="false">
      <path d="M2 14 C 22 2, 38 2, 58 12 S 98 24, 118 12 S 158 0, 178 12 S 218 24, 238 10" />
    </svg>
  );
}

/** Mép sóng nối hai khối màu. `flip` để úp ngược (dùng ở mép dưới). */
export function Wave({ className = '', flip = false }: { className?: string; flip?: boolean }) {
  return (
    <svg className={`orn-wave ${flip ? 'flip' : ''} ${className}`} viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden focusable="false">
      <path d="M0 48 C 120 8, 240 8, 360 40 S 600 80, 720 44 S 960 0, 1080 36 S 1320 76, 1440 30 L1440 80 L0 80 Z" />
    </svg>
  );
}

export function Spark({ className = '' }: { className?: string }) {
  return (
    <svg className={`orn-spark ${className}`} viewBox="0 0 40 40" aria-hidden focusable="false">
      <path d="M20 0 C 22 14, 26 18, 40 20 C 26 22, 22 26, 20 40 C 18 26, 14 22, 0 20 C 14 18, 18 14, 20 0 Z" />
    </svg>
  );
}
