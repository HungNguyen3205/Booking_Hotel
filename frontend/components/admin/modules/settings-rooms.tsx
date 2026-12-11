'use client';

import { PointerEvent as RPointerEvent, useMemo, useRef, useState } from 'react';
import { Archive, ArchiveRestore, ImagePlus, LayoutGrid, Pencil, Plus, Save, Trash2, Undo2, Wrench, X } from 'lucide-react';
import { useSession } from '@/components/admin/session';
import { AvailabilityBadge } from '@/components/admin/badges';
import { Empty, ErrorState, Loading, Notice, useAction, useLoad } from '@/components/ui';
import { api, del, get, post, put } from '@/lib/api';
import { addDays, dateVN, money, todayISO } from '@/lib/format';
import { ReasonForm, formValues } from './common';

type Landmark = { type: string; label: string; x: number; y: number; w: number; h: number };
type Floor = { id: number; name: string; level: number; map_width: number; map_height: number; landmarks: Landmark[] | null; layout_confirmed: boolean };
type RoomType = { id: number; code: string; slug: string; name: string; short_description: string | null; description: string | null; area: number; bed: string | null;
  base_adults: number; max_adults: number; max_children: number; max_occupancy: number; max_extra_beds: number; base_rate: number; hourly_rate: number | null;
  amenities: string[] | null; images: { url: string; alt: string }[] | null; seo_title: string | null; seo_description: string | null; active: boolean; public: boolean; sort: number; rooms_count: number };
type Room = { id: number; number: string; floor_id: number; room_type_id: number; wing: string | null; map_x: number; map_y: number; map_w: number; map_h: number;
  door_side: string; sort: number; notes: string | null; archived_at: string | null; type: { name: string; code: string } };
type Block = { id: number; room_id: number; type: string; start_date: string; end_date: string; reason: string; room: { number: string } };
type Data = { floors: Floor[]; room_types: RoomType[]; rooms: Room[]; blocks: Block[] };

const LANDMARK_TYPES: Record<string, string> = { stairs: 'Cầu thang', elevator: 'Thang máy', entrance: 'Lối vào', facade: 'Mặt tiền', courtyard: 'Sân trong/khoảng giữa',
  corridor: 'Hành lang', reception: 'Lễ tân', service: 'Khu phục vụ', other: 'Khác' };
const LANDMARK_FILL: Record<string, string> = { corridor: '#efece5', courtyard: '#f4f6f2', stairs: '#e8e4da', elevator: '#e8e4da', entrance: '#e2ecf5', facade: '#f3ebdc', reception: '#e2ecf5', service: '#ece9e3', other: '#efece5' };
const WINGS: Record<string, string> = { left: 'Cánh trái', base: 'Đáy chữ U', right: 'Cánh phải' };
const DOORS: Record<string, string> = { n: 'Bắc (trên)', s: 'Nam (dưới)', e: 'Đông (phải)', w: 'Tây (trái)' };

export function RoomsSetup() {
  const { can } = useSession();
  const d = useLoad(() => get<Data>('/admin/setup/rooms'), []);
  if (d.loading) return <Loading />;
  if (d.error || !d.data) return <ErrorState error={d.error} onRetry={d.reload} />;
  const reload = () => d.reload(true);
  return (
    <div className="mod-section">
      <FloorRooms data={d.data} reload={reload} canManage={can('rooms.manage')} />
      <RoomTypes types={d.data.room_types} reload={reload} canManage={can('rooms.manage')} />
      <Blocks data={d.data} reload={reload} canManage={can('maintenance.manage')} />
    </div>
  );
}

// ---------------- Tầng, sơ đồ và phòng của tầng ----------------
/** Chỗ trống đầu tiên trên sơ đồ cho một ô phòng mới (không đè lên phòng khác; tránh mốc nếu được). */
function freeSpot(floor: Floor, rooms: Room[], w = 120, h = 90): { x: number; y: number } | null {
  const hit = (x: number, y: number, b: { x: number; y: number; w: number; h: number }) => x < b.x + b.w + 10 && x + w + 10 > b.x && y < b.y + b.h + 10 && y + h + 10 > b.y;
  const roomBoxes = rooms.map(r => ({ x: r.map_x, y: r.map_y, w: r.map_w, h: r.map_h }));
  for (const boxes of [[...roomBoxes, ...(floor.landmarks ?? [])], roomBoxes]) {
    for (let y = 20; y + h <= floor.map_height - 10; y += 10) for (let x = 20; x + w <= floor.map_width - 10; x += 10) {
      if (!boxes.some(b => hit(x, y, b))) return { x, y };
    }
  }
  return null;
}

/**
 * Xếp lại cả tầng thành hình chữ U gọn: cánh trái (cửa quay vào trong), đáy, cánh phải — mọi ô phòng bằng nhau,
 * không ô nào đè lên nhau hay lên hành lang; sơ đồ tự rộng/cao thêm khi tầng có nhiều phòng.
 */
const RW = 190, RH = 110, GAP = 10, PAD = 40, COR = 60;
function autoLayout(floor: Floor, rooms: Room[]) {
  const byNo = (a: Room, b: Room) => a.number.localeCompare(b.number, 'vi', { numeric: true });
  const left = rooms.filter(r => r.wing === 'left').sort(byNo);
  const right = rooms.filter(r => r.wing === 'right').sort(byNo).reverse();   // số phòng chạy vòng theo chữ U
  const base = rooms.filter(r => r.wing !== 'left' && r.wing !== 'right').sort(byNo);
  const n = Math.max(left.length, right.length, 2);
  const colW = PAD + RW + GAP;
  const baseW = base.length ? base.length * (RW + GAP) - GAP : 0;
  const inner = Math.max(baseW, 520);
  const width = colW * 2 + inner;
  const yCor = PAD + n * (RH + GAP);
  const yBase = yCor + COR + GAP;
  const height = yBase + RH + PAD;
  const box = { map_w: RW, map_h: RH };
  const baseX = Math.round(colW + (inner - baseW) / 2);
  const out = [
    ...left.map((r, i) => ({ id: r.id, floor_id: floor.id, map_x: PAD, map_y: PAD + i * (RH + GAP), ...box, door_side: 'e', wing: 'left' })),
    ...right.map((r, i) => ({ id: r.id, floor_id: floor.id, map_x: width - PAD - RW, map_y: PAD + i * (RH + GAP), ...box, door_side: 'w', wing: 'right' })),
    ...base.map((r, i) => ({ id: r.id, floor_id: floor.id, map_x: baseX + i * (RW + GAP), map_y: yBase, ...box, door_side: 'n', wing: 'base' })),
  ];
  const old = floor.landmarks ?? [];
  const others = old.filter(m => m.type !== 'corridor' && m.type !== 'courtyard');
  const landmarks: Landmark[] = [
    { type: 'corridor', label: 'Hành lang', x: colW, y: PAD, w: COR, h: yCor - PAD },
    { type: 'corridor', label: 'Hành lang', x: width - colW - COR, y: PAD, w: COR, h: yCor - PAD },
    { type: 'corridor', label: 'Hành lang', x: colW, y: yCor, w: inner, h: COR },
    { type: 'courtyard', label: old.find(m => m.type === 'courtyard')?.label ?? 'Khoảng giữa', x: colW + COR + GAP, y: PAD + 10, w: inner - 2 * (COR + GAP), h: yCor - PAD - 20 },
    // Hai mốc khác đầu tiên (cầu thang, kho…) nằm ở hai góc dưới; các mốc còn lại giữ nguyên vị trí
    ...others.map((m, i) => i === 0 ? { ...m, x: PAD, y: yBase, w: RW, h: RH } : i === 1 ? { ...m, x: width - PAD - RW, y: yBase, w: RW, h: RH } : m),
  ];
  return { rooms: out, width, height, landmarks };
}

function FloorRooms({ data, reload, canManage }: { data: Data; reload: () => void; canManage: boolean }) {
  const { busy, run } = useAction();
  const [floorId, setFloorId] = useState<number | null>(data.floors[0]?.id ?? null);
  const floor = data.floors.find(f => f.id === floorId) ?? data.floors[0] ?? null;
  const [editFloor, setEditFloor] = useState<Floor | 'new' | null>(null);
  const [marks, setMarks] = useState<Landmark[]>([]);
  const [draft, setDraft] = useState<Record<number, Partial<Room>>>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [roomForm, setRoomForm] = useState<Room | 'new' | null>(null);
  const [archiving, setArchiving] = useState<Room | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: number; dx: number; dy: number } | null>(null);

  const floorRooms = useMemo(() => data.rooms.filter(r => r.floor_id === floor?.id), [data.rooms, floor?.id]);
  const rooms = useMemo(() => floorRooms.filter(r => !r.archived_at).map(r => ({ ...r, ...draft[r.id] })), [floorRooms, draft]);
  const archivedCount = floorRooms.length - rooms.length;
  const sel = rooms.find(r => r.id === selected);
  const dirty = Object.keys(draft).length > 0;
  const setRoom = (id: number, patch: Partial<Room>) => setDraft(d => ({ ...d, [id]: { ...d[id], ...patch } }));
  const countOn = (id: number) => data.rooms.filter(r => r.floor_id === id && !r.archived_at).length;

  const toSvg = (e: RPointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    const p = pt.matrixTransform(svg.getScreenCTM()!.inverse());
    return { x: p.x, y: p.y };
  };
  const snap = (v: number) => Math.max(0, Math.round(v / 10) * 10);

  function pickFloor(id: number) { setFloorId(id); setSelected(null); setRoomForm(null); setArchiving(null); setEditFloor(null); }
  function openFloorEditor(f: Floor | 'new') { setRoomForm(null); setArchiving(null); setEditFloor(f); setMarks(f === 'new' ? [] : (f.landmarks ?? []).map(m => ({ ...m }))); }
  function openRoomForm(r: Room | 'new') { setEditFloor(null); setArchiving(null); setRoomForm(r); }

  async function deleteFloor(f: Floor) {
    if (!window.confirm(`Xóa ${f.name}? Chỉ xóa được khi tầng không còn phòng nào (kể cả phòng đã ngừng sử dụng).`)) return;
    const ok = await run(() => del(`/admin/setup/floors/${f.id}`).then(() => true), 'Đã xóa tầng');
    if (ok) { setEditFloor(null); setSelected(null); setFloorId(data.floors.find(x => x.id !== f.id)?.id ?? null); reload(); }
  }
  async function deleteRoom(r: Room) {
    if (!window.confirm(`Xóa phòng ${r.number}? Chỉ xóa được khi phòng chưa có bất kỳ giao dịch nào.`)) return;
    const ok = await run(async () => { await del(`/admin/setup/rooms/${r.id}`); await tidy(r.floor_id, data.rooms.filter(x => x.id !== r.id)); return true; }, 'Đã xóa phòng');
    if (ok) { setSelected(null); setDraft({}); reload(); }
  }

  /** Lưu bố cục chữ U tự xếp cho một tầng (vị trí phòng + hành lang + kích thước sơ đồ). */
  async function saveAuto(target: Floor, list: Room[]) {
    const plan = autoLayout(target, list);
    if (plan.rooms.length) await put('/admin/setup/layout', { rooms: plan.rooms });
    await put(`/admin/setup/floors/${target.id}`, { name: target.name, level: target.level, map_width: plan.width, map_height: plan.height,
      landmarks: plan.landmarks, layout_confirmed: target.layout_confirmed });
    return true;
  }
  /** Sau khi thêm/xóa/ngừng/chuyển phòng: tầng còn là sơ đồ minh họa thì tự xếp lại cho kín, không để ô trống. */
  async function tidy(floorIdToTidy: number, list: Room[]) {
    const target = data.floors.find(x => x.id === floorIdToTidy);
    if (target && !target.layout_confirmed) await saveAuto(target, list.filter(x => x.floor_id === target.id && !x.archived_at));
  }
  async function arrange(target: Floor) {
    if (!window.confirm(`Tự sắp xếp lại ${target.name} theo hình chữ U (cánh trái · đáy · cánh phải), các ô phòng bằng nhau?\nVị trí đang kéo tay và hành lang hiện tại của tầng này sẽ được thay bằng bố cục mới.`)) return;
    const ok = await run(() => saveAuto(target, data.rooms.filter(r => r.floor_id === target.id && !r.archived_at)), 'Đã sắp xếp lại sơ đồ');
    if (ok) { setDraft({}); reload(); }
  }

  const floorForm = editFloor && canManage && (
    <form className="inline-form" key={editFloor === 'new' ? 'new' : editFloor.id} onSubmit={async e => {
      e.preventDefault();
      const body = { ...formValues(e.currentTarget, ['level', 'map_width', 'map_height'], ['layout_confirmed']), landmarks: marks };
      const saved = await run(() => editFloor === 'new' ? post<Floor>('/admin/setup/floors', body) : put<Floor>(`/admin/setup/floors/${editFloor.id}`, body), 'Đã lưu tầng');
      if (saved !== undefined) { setEditFloor(null); if (saved?.id) setFloorId(saved.id); reload(); }
    }}>
      <h4>{editFloor === 'new' ? 'Tầng mới' : `Sửa ${editFloor.name}`}</h4>
      <div className="form-grid">
        <label className="field"><span>Tên</span><input className="input" name="name" placeholder="Ví dụ: Tầng 5" defaultValue={editFloor === 'new' ? '' : editFloor.name} required /></label>
        <label className="field"><span>Số tầng</span><input className="input" type="number" name="level" defaultValue={editFloor === 'new' ? '' : editFloor.level} required /></label>
        <label className="field"><span>Chiều rộng sơ đồ</span><input className="input" type="number" name="map_width" defaultValue={editFloor === 'new' ? 1000 : editFloor.map_width} required /></label>
        <label className="field"><span>Chiều cao sơ đồ</span><input className="input" type="number" name="map_height" defaultValue={editFloor === 'new' ? 640 : editFloor.map_height} required /></label>
      </div>
      <label className="check"><input type="checkbox" name="layout_confirmed" defaultChecked={editFloor !== 'new' && editFloor.layout_confirmed} /> Đã khớp mặt bằng thực tế (bỏ nhãn “minh họa”)</label>
      <details className="fold" open={marks.length > 0 && editFloor !== 'new'}>
        <summary>Mốc định hướng trên sơ đồ ({marks.length}) — cầu thang, thang máy, lối vào, hành lang…</summary>
        <div className="stack-sm">
          {marks.length > 0 && <div className="mark-row mark-head" aria-hidden><span>Loại</span><span>Nhãn</span><span>X</span><span>Y</span><span>Rộng</span><span>Cao</span><span /></div>}
          {marks.map((m, i) => (
            <div key={i} className="mark-row">
              <select className="select" value={m.type} aria-label="Loại mốc" onChange={e => setMarks(l => l.map((x, j) => j === i ? { ...x, type: e.target.value } : x))}>
                {Object.entries(LANDMARK_TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <input className="input" value={m.label} placeholder="Nhãn" aria-label="Nhãn" onChange={e => setMarks(l => l.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} />
              {(['x', 'y', 'w', 'h'] as const).map(k => <input key={k} className="input" type="number" aria-label={{ x: 'X', y: 'Y', w: 'Rộng', h: 'Cao' }[k]} value={m[k]}
                onChange={e => setMarks(l => l.map((x, j) => j === i ? { ...x, [k]: Number(e.target.value) } : x))} />)}
              <button type="button" className="btn btn-sm btn-ghost" aria-label="Xóa mốc" onClick={() => setMarks(l => l.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>
          ))}
          <div><button type="button" className="btn btn-sm" onClick={() => setMarks(l => [...l, { type: 'stairs', label: 'Cầu thang', x: 20, y: 20, w: 100, h: 80 }])}><Plus size={14} /> Thêm mốc</button></div>
        </div>
      </details>
      <div className="row"><button className="btn btn-primary btn-sm" disabled={busy}>Lưu tầng</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditFloor(null)}>Hủy</button></div>
    </form>
  );

  const roomFormEl = roomForm && canManage && floor && (() => {
    const r = roomForm === 'new' ? null : roomForm;
    return (
      <form className="inline-form form-dense" key={r ? r.id : `new-${floor.id}`} onSubmit={async e => {
        e.preventDefault();
        const body: Record<string, unknown> = formValues(e.currentTarget, ['floor_id', 'room_type_id']);
        if (r) {
          const saved = await run(async () => {
            const room = await put<Room>(`/admin/setup/rooms/${r.id}`, body);
            if (room.floor_id !== r.floor_id) {
              const list = data.rooms.map(x => x.id === r.id ? { ...x, ...room } : x);
              await tidy(r.floor_id, list); await tidy(room.floor_id, list);
            }
            return room;
          }, 'Đã lưu phòng');
          if (saved !== undefined) { setDraft({}); setRoomForm(null); if (saved?.id) { setFloorId(saved.floor_id); setSelected(saved.id); } reload(); }
          return;
        }
        const peers = data.rooms.filter(x => x.floor_id === body.floor_id && !x.archived_at);
        const target = data.floors.find(x => x.id === body.floor_id) ?? floor;
        const auto = !target.layout_confirmed;   // sơ đồ chưa khớp mặt bằng thực tế: hệ thống tự xếp cho gọn
        const like = peers.find(x => x.room_type_id === body.room_type_id) ?? peers[0];
        const fewest = (['left', 'right', 'base'] as const).map(w => ({ w, n: peers.filter(x => (x.wing ?? 'base') === w).length })).sort((p, q) => p.n - q.n)[0].w;
        const w = auto ? RW : like?.map_w ?? 120, h = auto ? RH : like?.map_h ?? 90;
        const spot = freeSpot(target, peers, w, h) ?? (like ? { x: like.map_x + 30, y: like.map_y + 30 } : { x: 20, y: 20 });
        Object.assign(body, { map_x: spot.x, map_y: spot.y, map_w: w, map_h: h, door_side: like?.door_side ?? 's', wing: auto ? fewest : like?.wing ?? null,
          sort: Math.max(0, ...peers.map(x => x.sort ?? 0)) + 1 });
        const saved = await run(async () => {
          const room = await post<Room>('/admin/setup/rooms', body);
          if (auto) await saveAuto(target, [...peers, room]);
          return room;
        }, auto ? 'Đã thêm phòng và xếp lại sơ đồ cho gọn' : 'Đã thêm phòng — kéo ô phòng trên sơ đồ để đặt đúng vị trí');
        if (saved !== undefined) { setRoomForm(null); setDraft({}); if (saved?.id) { setFloorId(saved.floor_id); setSelected(saved.id); } reload(); }
      }}>
        <div className="room-add">
          <strong className="small">{r ? `Sửa phòng ${r.number}` : 'Phòng mới'}</strong>
          <label className="field"><span>Số phòng</span><input className="input" name="number" defaultValue={r?.number} required autoFocus={!r} /></label>
          <label className="field"><span>Loại phòng</span><select className="select" name="room_type_id" defaultValue={r?.room_type_id}>{data.room_types.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
          <label className="field"><span>Tầng</span><select className="select" name="floor_id" defaultValue={r?.floor_id ?? floor.id}>{data.floors.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
          <label className="field room-add-note"><span>Ghi chú</span><input className="input" name="notes" defaultValue={r?.notes ?? ''} placeholder="Không bắt buộc" /></label>
          <span className="row" style={{ gap: 6 }}><button className="btn btn-primary btn-sm" disabled={busy || !data.room_types.length}>{r ? 'Lưu' : 'Thêm'}</button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRoomForm(null)}>Hủy</button></span>
        </div>
        {!r && <p className="tiny muted">{floor.layout_confirmed
          ? 'Ô phòng mới có cùng kích thước với phòng cùng loại và tự nằm vào chỗ trống — kéo tới đúng vị trí rồi bấm “Lưu bố cục”.'
          : 'Sơ đồ tự xếp lại theo hình chữ U sau khi thêm: phòng mới vào dãy đang ít phòng nhất, các ô bằng nhau, không đè lên nhau. Muốn đổi dãy: bấm ô phòng → chọn “Dãy” → “Tự sắp xếp”.'}</p>}
        {!data.room_types.length && <p className="small" style={{ color: 'var(--red-ink)' }}>Chưa có loại phòng — thêm loại phòng ở khung bên dưới trước.</p>}
      </form>
    );
  })();

  return (
    <div className="card">
      <div className="card-head">
        <h2>Tầng & phòng</h2>
        <div className="row">
          <div className="tabs">{data.floors.map(f => <button key={f.id} className="tab" aria-selected={f.id === floor?.id} onClick={() => pickFloor(f.id)}>{f.name}<span className="tab-count">{countOn(f.id)}</span></button>)}</div>
          {canManage && <button className="btn btn-sm" onClick={() => openFloorEditor('new')}><Plus size={14} /> Thêm tầng</button>}
        </div>
      </div>
      <div className="card-pad stack">
        {!floor ? <>{floorForm}{!editFloor && <Empty title="Chưa có tầng" />}</> : <>
          <div className="floor-bar">
            <div className="row" style={{ gap: 8 }}>
              <strong>{floor.name}</strong>
              <span className="small muted">{rooms.length} phòng{archivedCount > 0 && ` · ${archivedCount} ngừng sử dụng`}</span>
              {!floor.layout_confirmed && <span className="badge b-amber" title="Vị trí phòng, cầu thang, lối vào chỉ là giả định. Khi có bản vẽ, chỉnh lại rồi đánh dấu “Đã khớp mặt bằng thực tế” trong Sửa tầng.">Sơ đồ minh họa</span>}
            </div>
            {canManage && <div className="row" style={{ gap: 6 }}>
              <button className="btn btn-primary btn-sm" onClick={() => openRoomForm('new')}><Plus size={14} /> Thêm phòng</button>
              <button className="btn btn-sm" onClick={() => openFloorEditor(floor)}><Pencil size={14} /> Sửa tầng</button>
              <button className="btn btn-sm btn-ghost btn-danger" disabled={busy} onClick={() => deleteFloor(floor)}><Trash2 size={14} /> Xóa tầng</button>
            </div>}
          </div>
          {floorForm}
          {roomFormEl}
          {archiving && <ReasonForm label={archiving.archived_at ? `Sử dụng lại phòng ${archiving.number}` : `Ngừng sử dụng phòng ${archiving.number}`}
            confirm={archiving.archived_at ? 'Sử dụng lại' : 'Ngừng sử dụng'} danger={!archiving.archived_at} busy={busy} onCancel={() => setArchiving(null)}
            extra={!archiving.archived_at ? <p className="small muted">Phòng đã có giao dịch không bị xóa; chỉ ẩn khỏi bán hàng và sơ đồ. Phòng còn đặt phòng từ hôm nay sẽ bị từ chối.</p> : undefined}
            onSubmit={async reason => {
              const a = archiving, off = !a.archived_at;
              const ok = await run(async () => {
                await post(`/admin/setup/rooms/${a.id}/archive`, { archived: off, reason });
                await tidy(a.floor_id, data.rooms.map(x => x.id === a.id ? { ...x, archived_at: off ? 'now' : null } : x));
                return true;
              }, 'Đã cập nhật');
              if (ok) { setArchiving(null); setSelected(null); setDraft({}); reload(); }
            }} />}

          <div className="mod-split is-floor">
            <div className="stack-sm">
              <svg ref={svgRef} className="mod-svg" viewBox={`0 0 ${floor.map_width} ${floor.map_height}`} role="img" aria-label={`Sơ đồ ${floor.name}`}
                onPointerMove={e => { if (!drag.current) return; const p = toSvg(e); setRoom(drag.current.id, { map_x: snap(p.x - drag.current.dx), map_y: snap(p.y - drag.current.dy) }); }}
                onPointerUp={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}>
                {(floor.landmarks ?? []).map((m, i) => (
                  <g key={i}><rect x={m.x} y={m.y} width={m.w} height={m.h} fill={LANDMARK_FILL[m.type] ?? '#efece5'} stroke="#d8d2c4" strokeDasharray={m.type === 'courtyard' ? '6 4' : undefined} rx={4} />
                    <text x={m.x + m.w / 2} y={m.y + m.h / 2} textAnchor="middle" dominantBaseline="middle" fontSize={13} fill="#6b7a74">{m.label}</text></g>
                ))}
                {rooms.map(r => (
                  <g key={r.id} className="room" onPointerDown={e => {
                    setSelected(r.id);
                    if (!canManage) return;
                    const p = toSvg(e); drag.current = { id: r.id, dx: p.x - r.map_x, dy: p.y - r.map_y };
                    (e.target as Element).setPointerCapture?.(e.pointerId);
                  }}>
                    <rect x={r.map_x} y={r.map_y} width={r.map_w} height={r.map_h} rx={5} fill={r.id === selected ? '#e3ebe1' : '#fffdf9'}
                      stroke={r.id === selected ? '#233d35' : draft[r.id] ? '#b49563' : '#cfc8b9'} strokeWidth={r.id === selected ? 2.5 : 1.5} />
                    <DoorMark r={r} />
                    <text x={r.map_x + r.map_w / 2} y={r.map_y + r.map_h / 2 - 6} textAnchor="middle" fontSize={20} fontWeight={700} fill="#233d35">{r.number}</text>
                    <text x={r.map_x + r.map_w / 2} y={r.map_y + r.map_h / 2 + 16} textAnchor="middle" fontSize={12} fill="#6b7a74">{r.type.name}</text>
                  </g>
                ))}
              </svg>
              <div className="floor-bar">
                <span className="row" style={{ gap: 10 }}>
                  {canManage && <button type="button" className="btn btn-sm" disabled={busy} onClick={() => arrange(floor)} title="Xếp lại cả tầng thành hình chữ U gọn, các ô phòng bằng nhau"><LayoutGrid size={14} /> Tự sắp xếp</button>}
                  <span className="tiny muted">{canManage ? 'Kéo ô phòng để di chuyển · viền đồng = chưa lưu · vạch đậm = cửa phòng' : 'Chỉ xem.'}</span>
                </span>
                {canManage && dirty && <div className="row" style={{ gap: 6 }}>
                  <button className="btn btn-primary btn-sm" disabled={busy} onClick={async () => {
                    const rows = Object.entries(draft).map(([id, p]) => { const r = data.rooms.find(x => x.id === Number(id))!; const m = { ...r, ...p };
                      return { id: m.id, map_x: m.map_x, map_y: m.map_y, map_w: m.map_w, map_h: m.map_h, door_side: m.door_side, wing: m.wing, floor_id: m.floor_id }; });
                    const ok = await run(() => put('/admin/setup/layout', { rooms: rows }).then(() => true), 'Đã lưu bố cục');
                    if (ok) { setDraft({}); reload(); }
                  }}><Save size={14} /> Lưu bố cục ({Object.keys(draft).length} phòng)</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => setDraft({})}><Undo2 size={14} /> Bỏ thay đổi</button>
                </div>}
              </div>
            </div>

            <div className="stack">
              {sel ? (
                <div className="inline-form">
                  <div className="row-between"><h4>Phòng {sel.number} · {sel.type.name}</h4>
                    <button type="button" className="btn btn-sm btn-ghost" aria-label="Bỏ chọn phòng" onClick={() => setSelected(null)}><X size={14} /></button></div>
                  <div className="room-panel-grid">
                    {(['map_x', 'map_y', 'map_w', 'map_h'] as const).map(k => (
                      <label key={k} className="field"><span>{{ map_x: 'X', map_y: 'Y', map_w: 'Rộng', map_h: 'Cao' }[k]}</span>
                        <input className="input" type="number" step={10} min={k === 'map_w' ? 40 : k === 'map_h' ? 30 : 0} value={sel[k]} disabled={!canManage}
                          onChange={e => setRoom(sel.id, { [k]: Number(e.target.value) })} /></label>))}
                    <label className="field"><span>Hướng cửa</span><select className="select" value={sel.door_side} disabled={!canManage} onChange={e => setRoom(sel.id, { door_side: e.target.value })}>
                      {Object.entries(DOORS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                    <label className="field"><span>Dãy</span><select className="select" value={sel.wing ?? ''} disabled={!canManage} onChange={e => setRoom(sel.id, { wing: e.target.value || null })}>
                      <option value="">—</option>{Object.entries(WINGS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
                  </div>
                  {canManage && <div className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>
                    <button type="button" className="btn btn-sm" onClick={() => openRoomForm(data.rooms.find(x => x.id === sel.id)!)}><Pencil size={14} /> Sửa</button>
                    <button type="button" className="btn btn-sm btn-ghost" onClick={() => { setRoomForm(null); setEditFloor(null); setArchiving(data.rooms.find(x => x.id === sel.id)!); }}><Archive size={14} /> Ngừng</button>
                    <button type="button" className="btn btn-sm btn-ghost btn-danger" aria-label={`Xóa phòng ${sel.number}`} onClick={() => deleteRoom(sel)}><Trash2 size={14} /></button>
                  </div>}
                </div>
              ) : <p className="small muted floor-hint">Bấm một ô phòng trên sơ đồ (hoặc một dòng bên dưới) để chỉnh vị trí, kích thước, hướng cửa.</p>}
            </div>
          </div>

          {floorRooms.length === 0 ? <p className="small muted">Tầng này chưa có phòng. Bấm “Thêm phòng” để tạo.</p> : (
            <div className="table-wrap"><table className="table table-compact">
              <thead><tr><th>Phòng</th><th>Loại</th><th>Dãy</th><th>Trạng thái</th><th /></tr></thead>
              <tbody>{floorRooms.map(r => (
                <tr key={r.id} className={`is-clickable ${r.id === selected ? 'is-selected' : ''}`} style={r.archived_at ? { opacity: .6 } : undefined} onClick={() => setSelected(r.archived_at ? null : r.id)}>
                  <td><strong>{r.number}</strong></td><td>{r.type.name}</td><td>{r.wing ? WINGS[r.wing] : '—'}</td>
                  <td>{r.archived_at ? <span className="badge b-neutral"><Archive aria-hidden />Ngừng sử dụng</span> : <span className="badge b-sage">Đang sử dụng</span>}</td>
                  <td className="right">{canManage && <div className="mod-actions" onClick={e => e.stopPropagation()}>
                    <button className="btn btn-sm btn-ghost" onClick={() => openRoomForm(r)}><Pencil size={14} /> Sửa</button>
                    <button className="btn btn-sm btn-ghost" onClick={() => { setRoomForm(null); setEditFloor(null); setArchiving(r); }}>{r.archived_at ? <><ArchiveRestore size={14} /> Dùng lại</> : <><Archive size={14} /> Ngừng</>}</button>
                    <button className="btn btn-sm btn-ghost btn-danger" aria-label={`Xóa phòng ${r.number}`} onClick={() => deleteRoom(r)}><Trash2 size={14} /></button></div>}</td>
                </tr>))}</tbody>
            </table></div>
          )}
        </>}
      </div>
    </div>
  );
}

function DoorMark({ r }: { r: Room }) {
  const len = Math.min(36, Math.min(r.map_w, r.map_h) * 0.4);
  const cx = r.map_x + r.map_w / 2, cy = r.map_y + r.map_h / 2;
  const [x1, y1, x2, y2] = r.door_side === 'n' ? [cx - len / 2, r.map_y, cx + len / 2, r.map_y]
    : r.door_side === 's' ? [cx - len / 2, r.map_y + r.map_h, cx + len / 2, r.map_y + r.map_h]
    : r.door_side === 'e' ? [r.map_x + r.map_w, cy - len / 2, r.map_x + r.map_w, cy + len / 2]
    : [r.map_x, cy - len / 2, r.map_x, cy + len / 2];
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#b49563" strokeWidth={6} strokeLinecap="round" />;
}

// ---------------- Loại phòng ----------------
function RoomTypes({ types, reload, canManage }: { types: RoomType[]; reload: () => void; canManage: boolean }) {
  const { busy, run } = useAction();
  const [edit, setEdit] = useState<RoomType | 'new' | null>(null);
  const [images, setImages] = useState<{ url: string; alt: string }[]>([]);
  const [uploading, setUploading] = useState(false);

  async function upload(file: File) {
    setUploading(true);
    const fd = new FormData(); fd.append('file', file);
    const res = await run(() => api<{ url: string }>('/admin/setup/upload', 'POST', fd), 'Đã tải ảnh — nhập mô tả (alt) cho ảnh');
    if (res) setImages(l => [...l, { url: res.url, alt: '' }]);
    setUploading(false);
  }

  const form = (t: RoomType | null) => (
    <form className="inline-form form-dense" onSubmit={async e => {
      e.preventDefault();
      const v = formValues(e.currentTarget, ['area', 'base_adults', 'max_adults', 'max_children', 'max_occupancy', 'max_extra_beds', 'base_rate', 'hourly_rate', 'sort'], ['active', 'public']);
      const body = { ...v, amenities: String(v.amenities ?? '').split(',').map(s => s.trim()).filter(Boolean), images: images.filter(i => i.url) };
      const ok = await run(() => t ? put(`/admin/setup/room-types/${t.id}`, body) : post('/admin/setup/room-types', body), 'Đã lưu loại phòng');
      if (ok !== undefined) { setEdit(null); reload(); }
    }}>
      <h4>{t ? `Sửa: ${t.name}` : 'Loại phòng mới'}</h4>
      <div className="form-grid">
        <label className="field"><span>Mã</span><input className="input" name="code" defaultValue={t?.code} required /></label>
        <label className="field span-2"><span>Tên</span><input className="input" name="name" defaultValue={t?.name} required /></label>
        <label className="field span-2"><span>Đường dẫn (slug)</span><input className="input" name="slug" defaultValue={t?.slug} pattern="[a-z0-9-]+" required /></label>
        <label className="field"><span>Diện tích (m²)</span><input className="input" type="number" name="area" defaultValue={t?.area} required /></label>
        <label className="field span-2"><span>Giường</span><input className="input" name="bed" defaultValue={t?.bed ?? ''} placeholder="VD: 1 giường đôi" /></label>
        <label className="field"><span>Giá/đêm (đ)</span><input className="input" type="number" step={1000} name="base_rate" defaultValue={t?.base_rate} required /></label>
        <label className="field"><span>Giá theo giờ (đ)</span><input className="input" type="number" step={1000} name="hourly_rate" defaultValue={t?.hourly_rate ?? ''} /></label>
        <label className="field"><span>NL trong giá</span><input className="input" type="number" name="base_adults" title="Số người lớn đã gồm trong giá" defaultValue={t?.base_adults ?? 1} required /></label>
        <label className="field"><span>NL tối đa</span><input className="input" type="number" name="max_adults" title="Người lớn tối đa" defaultValue={t?.max_adults ?? 2} required /></label>
        <label className="field"><span>Trẻ em tối đa</span><input className="input" type="number" name="max_children" defaultValue={t?.max_children ?? 0} required /></label>
        <label className="field"><span>Khách tối đa</span><input className="input" type="number" name="max_occupancy" title="Tổng khách tối đa" defaultValue={t?.max_occupancy ?? 2} required /></label>
        <label className="field"><span>Giường phụ</span><input className="input" type="number" name="max_extra_beds" title="Giường phụ tối đa" defaultValue={t?.max_extra_beds ?? 0} required /></label>
        <label className="field"><span>Thứ tự</span><input className="input" type="number" name="sort" defaultValue={t?.sort ?? 0} /></label>
      </div>
      <div className="web-2col" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <label className="field"><span>Mô tả ngắn</span><input className="input" name="short_description" defaultValue={t?.short_description ?? ''} maxLength={300} /></label>
        <label className="field"><span>Tiện nghi (cách nhau bằng dấu phẩy)</span><input className="input" name="amenities" defaultValue={(t?.amenities ?? []).join(', ')} /></label>
      </div>
      <label className="field"><span>Mô tả chi tiết</span><textarea className="textarea" rows={2} name="description" defaultValue={t?.description ?? ''} /></label>
      <details className="fold" open={!!(t?.seo_title || t?.seo_description)}>
        <summary>SEO (tiêu đề & mô tả cho Google) — không bắt buộc</summary>
        <div className="web-2col">
          <label className="field"><span>SEO title</span><input className="input" name="seo_title" defaultValue={t?.seo_title ?? ''} /></label>
          <label className="field"><span>SEO description</span><input className="input" name="seo_description" defaultValue={t?.seo_description ?? ''} maxLength={300} /></label>
        </div>
      </details>
      <div className="stack-sm">
        <div className="row"><strong className="small">Ảnh phòng ({images.length})</strong>
          <label className="btn btn-sm"><ImagePlus size={14} /> {uploading ? 'Đang tải…' : 'Tải ảnh'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden disabled={uploading} onChange={e => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ''; }} /></label>
          <span className="tiny muted">JPG/PNG/WebP ≤ 6MB · mỗi ảnh cần mô tả · ảnh đầu là ảnh đại diện</span></div>
        {images.length > 0 && <div className="rt-images">{images.map((im, i) => (
          <div key={i} className="rt-image">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={im.url} alt={im.alt || 'Ảnh chưa có mô tả'} className="mod-thumb" />
            <input className="input" value={im.alt} required placeholder="Mô tả ảnh" aria-label={`Mô tả ảnh ${i + 1}`} onChange={e => setImages(l => l.map((x, j) => j === i ? { ...x, alt: e.target.value } : x))} />
            <button type="button" className="btn btn-sm btn-ghost" aria-label={`Xóa ảnh ${i + 1}`} onClick={() => setImages(l => l.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
          </div>
        ))}</div>}
      </div>
      <div className="row">
        <label className="check"><input type="checkbox" name="active" defaultChecked={t?.active ?? true} /> Đang kinh doanh</label>
        <label className="check"><input type="checkbox" name="public" defaultChecked={t?.public ?? true} /> Hiện trên website</label>
        {t && <input className="input grow" style={{ width: 'auto', minWidth: 220 }} name="reason" aria-label="Lý do đổi giá" placeholder="Lý do (nếu đổi giá/đêm) — VD: giá mùa thấp điểm" />}
        <span className="row" style={{ marginLeft: 'auto', gap: 6 }}><button type="button" className="btn btn-ghost btn-sm" onClick={() => setEdit(null)}>Hủy</button>
          <button className="btn btn-primary btn-sm" disabled={busy || uploading || images.some(i => !i.alt.trim())}>Lưu</button></span>
      </div>
    </form>
  );

  return (
    <div className="card">
      <div className="card-head"><h2>Loại phòng</h2>{canManage && <button className="btn btn-sm" onClick={() => { setEdit('new'); setImages([]); }}><Plus size={14} /> Thêm</button>}</div>
      {edit === 'new' && <div className="card-pad">{form(null)}</div>}
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Loại</th><th className="right">Diện tích</th><th>Giường</th><th>Sức chứa</th><th className="right">Giá cơ sở</th><th className="right">Số phòng</th><th>Ảnh</th><th>Website</th><th /></tr></thead>
        <tbody>{types.map(t => edit !== 'new' && edit?.id === t.id ? <tr key={t.id}><td colSpan={9}>{form(t)}</td></tr> : (
          <tr key={t.id}>
            <td><strong>{t.name}</strong> <span className="tiny muted">{t.code}</span></td><td className="right num">{t.area} m²</td><td>{t.bed ?? <span className="muted small">Chưa cập nhật</span>}</td>
            <td className="small">{t.max_adults} NL + {t.max_children} TE (tối đa {t.max_occupancy})</td><td className="right num">{money(t.base_rate)}</td><td className="right num">{t.rooms_count}</td>
            <td>{t.images?.length ? `${t.images.length} ảnh` : <span className="badge b-amber">Chưa có ảnh</span>}</td>
            <td>{t.public && t.active ? <span className="badge b-sage">Hiển thị</span> : <span className="badge b-neutral">Ẩn</span>}</td>
            <td className="right">{canManage && <button className="btn btn-sm btn-ghost" onClick={() => { setEdit(t); setImages(t.images ?? []); }}><Pencil size={14} /> Sửa</button>}</td>
          </tr>))}</tbody>
      </table></div>
    </div>
  );
}

// ---------------- Chặn bảo trì / ngừng bán ----------------
function Blocks({ data, reload, canManage }: { data: Data; reload: () => void; canManage: boolean }) {
  const { busy, run } = useAction();
  const [adding, setAdding] = useState(false);
  const [releasing, setReleasing] = useState<number | null>(null);
  return (
    <div className="card">
      <div className="card-head"><h2><Wrench size={15} /> Bảo trì / ngừng bán theo khoảng ngày</h2>{canManage && <button className="btn btn-sm" onClick={() => setAdding(v => !v)}><Plus size={14} /> Chặn phòng</button>}</div>
      {adding && canManage && (
        <div className="card-pad"><form className="inline-form" onSubmit={async e => {
          e.preventDefault();
          const v = formValues(e.currentTarget, ['room_id']);
          const ok = await run(() => post(`/admin/rooms/${v.room_id}/blocks`, v), 'Đã chặn phòng');
          if (ok !== undefined) { setAdding(false); reload(); }
        }}>
          <div className="form-grid">
            <label className="field"><span>Phòng</span><select className="select" name="room_id">{data.rooms.filter(r => !r.archived_at).map(r => <option key={r.id} value={r.id}>{r.number}</option>)}</select></label>
            <label className="field"><span>Loại</span><select className="select" name="type"><option value="maintenance">Bảo trì</option><option value="out_of_service">Ngừng bán</option></select></label>
            <label className="field"><span>Từ ngày</span><input className="input" type="date" name="start_date" defaultValue={todayISO()} required /></label>
            <label className="field"><span>Đến ngày (không gồm)</span><input className="input" type="date" name="end_date" defaultValue={addDays(todayISO(), 1)} required /></label>
          </div>
          <input className="input" name="reason" required minLength={3} placeholder="Lý do" />
          <div className="row"><button className="btn btn-primary btn-sm" disabled={busy}>Chặn</button><button type="button" className="btn btn-ghost btn-sm" onClick={() => setAdding(false)}>Hủy</button></div>
        </form></div>
      )}
      {!data.blocks.length ? <Empty title="Không có phòng đang bị chặn" /> : (
        <div className="list">{data.blocks.map(b => (
          <div key={b.id} className="list-item is-stack">
            <div className="row-between"><div className="row"><strong>Phòng {b.room.number}</strong><AvailabilityBadge status={b.type} /><span className="small">{dateVN(b.start_date)} → {dateVN(b.end_date)}</span></div>
              {canManage && releasing !== b.id && <button className="btn btn-sm" onClick={() => setReleasing(b.id)}>Mở bán lại</button>}</div>
            <span className="small muted">{b.reason}</span>
            {releasing === b.id && <ReasonForm label="Mở bán lại từ hôm nay" confirm="Mở bán" busy={busy} onCancel={() => setReleasing(null)}
              onSubmit={async reason => { const ok = await run(() => post(`/admin/room-blocks/${b.id}/release`, { reason }), 'Đã mở bán lại'); if (ok !== undefined) { setReleasing(null); reload(); } }} />}
          </div>))}</div>
      )}
    </div>
  );
}
