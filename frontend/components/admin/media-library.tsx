'use client';

import { createPortal } from 'react-dom';
import { DragEvent, KeyboardEvent, ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Check, CheckSquare, Copy, Film, Image as ImageIcon, Images, Loader2, Pencil, Play, Plus, Search, Square, Tag, Trash2, Upload, X } from 'lucide-react';
import { Empty, ErrorState, Loading, useAction, useToast } from '@/components/ui';
import { useSession } from '@/components/admin/session';
import { ApiError, api, del, get, post, put, qs } from '@/lib/api';
import { dateVN, errorText } from '@/lib/format';
import '@/app/admin/modules.css';

export type MediaItem = {
  id: number; url: string; file: string; kind: 'image' | 'video'; mime: string; size: number;
  original_name: string | null; alt: string | null; created_at: string | null; tags: string[];
};
type ListRes = { data: MediaItem[]; current_page: number; last_page: number; total: number;
  counts: { all: number; image: number; video: number }; all_tags: { tag: string; n: number }[]; limits: { image_mb: number; video_mb: number } };
type Kind = 'all' | 'image' | 'video';
export type MediaAccept = 'image' | 'video' | 'all';

/** Quyền dùng thư viện: người sửa được phòng, dịch vụ hoặc website. */
export const MEDIA_PERMS = ['rooms.manage', 'services.manage', 'settings.manage'];
export function useCanUseMedia() {
  const { can } = useSession();
  return MEDIA_PERMS.some(p => can(p));
}

const IMAGE_TYPES = 'image/jpeg,image/png,image/webp';
const VIDEO_TYPES = 'video/mp4,video/webm';

function sizeText(b: number) {
  if (b >= 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(b / 1024))} KB`;
}
const displayName = (m: MediaItem) => m.original_name || m.alt || m.file;

/**
 * Thư viện ảnh & video: lọc theo loại và thẻ, tìm theo tên, tải từ máy lên (nhiều file, kéo thả), gắn thẻ, xóa.
 * mode="pick": bấm để chọn rồi trả về qua onPick (dùng trong hộp chọn ảnh ở các form).
 */
export function MediaLibrary({ mode = 'manage', accept = 'all', multiple = false, onPick, onCancel }: {
  mode?: 'manage' | 'pick'; accept?: MediaAccept; multiple?: boolean;
  onPick?: (items: MediaItem[]) => void; onCancel?: () => void;
}) {
  const toast = useToast();
  const [kind, setKind] = useState<Kind>(mode === 'pick' && accept !== 'all' ? accept : 'all');
  const [tags, setTags] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [query, setQuery] = useState('');
  const [res, setRes] = useState<ListRes | null>(null);
  const [items, setItems] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [picked, setPicked] = useState<MediaItem[]>([]);
  const [detail, setDetail] = useState<MediaItem | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const seq = useRef(0);
  const lastClicked = useRef<number | null>(null);   // để Shift + bấm chọn cả dải

  // Gõ tìm kiếm: chờ người dùng ngừng gõ một chút mới gọi máy chủ
  useEffect(() => { const t = setTimeout(() => setQuery(q.trim()), 300); return () => clearTimeout(t); }, [q]);

  const load = useCallback(async (page = 1) => {
    const id = ++seq.current;
    if (page === 1) setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams(qs({ kind: kind === 'all' ? null : kind, q: query || null, page }).slice(1));
      tags.forEach(t => params.append('tags[]', t));
      const r = await get<ListRes>(`/admin/media?${params}`);
      if (id !== seq.current) return;
      setRes(r);
      setItems(list => page === 1 ? r.data : [...list, ...r.data.filter(x => !list.some(y => y.id === x.id))]);
    } catch (e) {
      if (id === seq.current) setError(e);
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, [kind, tags, query]);
  useEffect(() => { load(1); }, [load]);

  const selectable = (m: MediaItem) => accept === 'all' || m.kind === accept;
  const isPicked = (m: MediaItem) => picked.some(p => p.id === m.id);
  function toggle(m: MediaItem) {
    if (!selectable(m)) { toast('warn', accept === 'image' ? 'Chỗ này chỉ dùng ảnh, không dùng video.' : 'Chỗ này chỉ dùng video.'); return; }
    if (!multiple) { setPicked(isPicked(m) ? [] : [m]); return; }
    setPicked(l => isPicked(m) ? l.filter(p => p.id !== m.id) : [...l, m]);
  }
  // Trang quản lý: chọn nhiều file để gắn/bỏ thẻ hoặc xóa hàng loạt. Shift + bấm chọn liền một dải.
  function toggleSel(m: MediaItem, index: number, shift: boolean) {
    if (shift && lastClicked.current !== null) {
      const [a, b] = [Math.min(lastClicked.current, index), Math.max(lastClicked.current, index)];
      const range = items.slice(a, b + 1);
      setPicked(l => [...l, ...range.filter(x => !l.some(y => y.id === x.id))]);
    } else {
      setPicked(l => l.some(p => p.id === m.id) ? l.filter(p => p.id !== m.id) : [...l, m]);
    }
    lastClicked.current = index;
  }
  const selecting = mode === 'manage' && picked.length > 0;
  const toggleTag = (t: string) => setTags(l => l.includes(t) ? l.filter(x => x !== t) : [...l, t]);

  async function uploadFiles(list: FileList | File[]) {
    const files = Array.from(list);
    if (!files.length) return;
    const limits = res?.limits ?? { image_mb: 6, video_mb: 50 };
    setProgress({ done: 0, total: files.length });
    const added: MediaItem[] = [];
    const failed: string[] = [];
    for (const [i, f] of files.entries()) {
      const isVideo = f.type.startsWith('video/');
      const isImage = f.type.startsWith('image/');
      const maxMb = isVideo ? limits.video_mb : limits.image_mb;
      if (!isVideo && !isImage) failed.push(`${f.name}: không phải ảnh/video`);
      else if (f.size > maxMb * 1024 * 1024) failed.push(`${f.name}: lớn hơn ${maxMb}MB`);
      else {
        const fd = new FormData();
        fd.append('file', f);
        tags.forEach(t => fd.append('tags[]', t));   // gắn sẵn các thẻ đang lọc để file mới hiện ngay trong danh sách
        try { added.push(await api<MediaItem>('/admin/media', 'POST', fd)); }
        catch (e) { failed.push(`${f.name}: ${errorText(e)}`); }
      }
      setProgress({ done: i + 1, total: files.length });
    }
    setProgress(null);
    if (added.length) {
      toast('ok', mode === 'manage' ? `Đã tải lên ${added.length} file — đã chọn sẵn, gắn thẻ ở thanh phía dưới.` : `Đã tải lên ${added.length} file vào thư viện.`);
      await load(1);
      if (mode === 'pick') {
        const ok = added.filter(selectable);
        if (ok.length) setPicked(l => multiple ? [...l, ...ok] : [ok[0]]);
      } else {
        // Chọn sẵn các file vừa tải để gắn thẻ ngay ở thanh phía dưới
        setPicked(added);
        lastClicked.current = null;
      }
    }
    if (failed.length) toast('error', `Không tải được: ${failed.join(' · ')}`);
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (e.dataTransfer.files?.length) uploadFiles(e.dataTransfer.files);
  }

  const mergeItems = (updated: MediaItem[]) => {
    const byId = new Map(updated.map(m => [m.id, m]));
    setItems(l => l.map(x => byId.get(x.id) ?? x));
    setPicked(l => l.map(x => byId.get(x.id) ?? x));
    setDetail(d => d ? byId.get(d.id) ?? d : d);
  };
  const replaceItem = (m: MediaItem) => { setItems(l => l.map(x => x.id === m.id ? m : x)); setPicked(l => l.map(x => x.id === m.id ? m : x)); setDetail(m); };
  const removeItem = (id: number) => { setItems(l => l.filter(x => x.id !== id)); setPicked(l => l.filter(x => x.id !== id)); setDetail(null); load(1); };

  const uploadAccept = accept === 'image' ? IMAGE_TYPES : accept === 'video' ? VIDEO_TYPES : `${IMAGE_TYPES},${VIDEO_TYPES}`;
  const counts = res?.counts;
  const allTags = res?.all_tags ?? [];

  return (
    <div className={`ml ${mode === 'pick' ? 'ml-pick' : ''}`}>
      <div className="ml-toolbar">
        <div className="ml-seg" role="radiogroup" aria-label="Lọc theo loại">
          {([['all', 'Tất cả', Images], ['image', 'Ảnh', ImageIcon], ['video', 'Video', Film]] as const).map(([k, label, Icon]) => (
            <button key={k} type="button" role="radio" aria-checked={kind === k} className={kind === k ? 'on' : ''} onClick={() => setKind(k)}>
              <Icon size={14} /> {label}{counts && <span className="ml-count">{counts[k]}</span>}
            </button>
          ))}
        </div>
        <label className="search ml-search"><Search size={15} />
          <input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Tìm theo tên file, mô tả" aria-label="Tìm trong thư viện" /></label>
        <button type="button" className="btn btn-primary btn-sm" disabled={!!progress} onClick={() => fileInput.current?.click()}>
          {progress ? <><Loader2 size={14} className="spin" /> Đang tải {progress.done}/{progress.total}…</> : <><Upload size={14} /> Tải từ máy lên</>}
        </button>
        <input ref={fileInput} type="file" hidden multiple accept={uploadAccept} onChange={e => { if (e.target.files) uploadFiles(e.target.files); e.target.value = ''; }} />
      </div>

      <div className="ml-tags" aria-label="Lọc theo thẻ">
        <Tag size={14} className="muted" aria-hidden />
        {allTags.length === 0 && <span className="tiny muted">Chưa có thẻ nào — tích ô vuông ở góc ảnh để chọn nhiều ảnh rồi gắn thẻ một lần.</span>}
        {allTags.map(t => (
          <button key={t.tag} type="button" className={`ml-chip ${tags.includes(t.tag) ? 'on' : ''}`} aria-pressed={tags.includes(t.tag)} onClick={() => toggleTag(t.tag)}>
            {t.tag} <span className="ml-count">{t.n}</span>
          </button>
        ))}
        {tags.length > 0 && <button type="button" className="btn btn-sm btn-ghost" onClick={() => setTags([])}><X size={13} /> Bỏ lọc thẻ</button>}
      </div>
      {tags.length > 0 && <p className="tiny muted ml-hint">File tải lên lúc này sẽ được gắn sẵn thẻ: {tags.join(', ')}.</p>}

      <div className={`ml-body ${detail ? 'with-detail' : ''}`}>
        <div className={`ml-drop ${dragging ? 'dragging' : ''}`} onDragOver={e => { e.preventDefault(); setDragging(true); }} onDragLeave={() => setDragging(false)} onDrop={onDrop}>
          {loading && !items.length ? <Loading /> : error ? <ErrorState error={error} onRetry={() => load(1)} /> : !items.length ? (
            <Empty title={tags.length || query || kind !== 'all' ? 'Không có file phù hợp bộ lọc' : 'Thư viện còn trống'}>
              Kéo thả ảnh/video vào đây hoặc bấm “Tải từ máy lên”. Ảnh JPG/PNG/WebP ≤ {res?.limits.image_mb ?? 6}MB · video MP4/WebM ≤ {res?.limits.video_mb ?? 50}MB.
            </Empty>
          ) : (
            <>
              <div className="ml-grid">
                {items.map((m, index) => {
                  const on = isPicked(m);
                  const off = mode === 'pick' && !selectable(m);
                  return (
                    <div key={m.id} className={`ml-card ${on ? 'picked' : ''} ${off ? 'disabled' : ''} ${detail?.id === m.id ? 'active' : ''}`}>
                      <button type="button" className="ml-thumb" title={displayName(m)} aria-pressed={mode === 'pick' || selecting ? on : undefined}
                        onClick={e => mode === 'pick' ? toggle(m) : selecting ? toggleSel(m, index, e.shiftKey) : setDetail(m)}>
                        <Thumb m={m} />
                        {m.kind === 'video' && <span className="ml-play" aria-label="Video"><Play size={14} /></span>}
                        {on && mode === 'pick' && <span className="ml-check"><Check size={14} /></span>}
                      </button>
                      {mode === 'manage' && (
                        <button type="button" className={`ml-select ${on ? 'on' : ''}`} aria-pressed={on} title="Chọn nhiều (Shift + bấm để chọn cả dải)"
                          aria-label={`Chọn ${displayName(m)}`} onClick={e => toggleSel(m, index, e.shiftKey)}>
                          {on ? <CheckSquare size={16} /> : <Square size={16} />}</button>
                      )}
                      <div className="ml-meta">
                        <span className="ml-name" title={displayName(m)}>{displayName(m)}</span>
                        <button type="button" className="btn btn-sm btn-ghost ml-edit" title="Sửa thẻ, mô tả, xóa" aria-label={`Sửa ${displayName(m)}`} onClick={() => setDetail(m)}><Pencil size={13} /></button>
                      </div>
                      {m.tags.length > 0 && <div className="ml-card-tags">{m.tags.map(t => <span key={t} className="ml-chip ml-chip-sm">{t}</span>)}</div>}
                    </div>
                  );
                })}
              </div>
              {res && res.current_page < res.last_page && (
                <div className="ml-more"><button type="button" className="btn btn-sm" disabled={loading} onClick={() => load(res.current_page + 1)}>Xem thêm ({res.total - items.length} file)</button></div>
              )}
            </>
          )}
          {dragging && <div className="ml-drop-hint"><Upload size={22} /> Thả file để tải lên thư viện</div>}
        </div>

        {detail && <MediaDetail key={detail.id} item={detail} allTags={allTags.map(t => t.tag)} onSaved={m => { replaceItem(m); load(1); }}
          onDeleted={removeItem} onClose={() => setDetail(null)} />}
      </div>

      {selecting && (
        <BulkBar selected={picked} allTags={allTags.map(t => t.tag)} visibleCount={items.length}
          onSelectAll={() => setPicked(items)} onClear={() => { setPicked([]); lastClicked.current = null; }}
          onUpdated={updated => { mergeItems(updated); load(1); }}
          onDeleted={ids => { setItems(l => l.filter(x => !ids.includes(x.id))); setPicked(l => l.filter(x => !ids.includes(x.id))); setDetail(d => d && ids.includes(d.id) ? null : d); load(1); }} />
      )}

      {mode === 'pick' && (
        <div className="ml-footer">
          <span className="small muted">{picked.length ? `Đã chọn ${picked.length} ${accept === 'video' ? 'video' : accept === 'image' ? 'ảnh' : 'file'}` : multiple ? 'Bấm vào ảnh để chọn (chọn được nhiều)' : 'Bấm vào một ảnh để chọn'}</span>
          <span className="row" style={{ gap: 6 }}>
            <button type="button" className="btn btn-sm btn-ghost" onClick={onCancel}>Hủy</button>
            <button type="button" className="btn btn-sm btn-primary" disabled={!picked.length} onClick={() => onPick?.(picked)}>
              <Check size={14} /> {multiple && picked.length > 1 ? `Chọn ${picked.length} file` : 'Chọn'}</button>
          </span>
        </div>
      )}
    </div>
  );
}

function Thumb({ m }: { m: MediaItem }) {
  // eslint-disable-next-line @next/next/no-img-element
  if (m.kind === 'image') return <img src={m.url} alt={m.alt ?? ''} loading="lazy" />;
  return <video src={`${m.url}#t=0.5`} muted preload="metadata" playsInline aria-label={m.alt ?? 'Video'} />;
}

function MediaDetail({ item, allTags, onSaved, onDeleted, onClose }: {
  item: MediaItem; allTags: string[]; onSaved: (m: MediaItem) => void; onDeleted: (id: number) => void; onClose: () => void;
}) {
  const { busy, run } = useAction();
  const toast = useToast();
  const [alt, setAlt] = useState(item.alt ?? '');
  const [tags, setTags] = useState<string[]>(item.tags);
  const [confirmDel, setConfirmDel] = useState(false);
  const dirty = alt.trim() !== (item.alt ?? '') || tags.join('|') !== item.tags.join('|');

  async function save() {
    const m = await run(() => put<MediaItem>(`/admin/media/${item.id}`, { alt: alt.trim() || null, tags }), 'Đã lưu thẻ và mô tả.');
    if (m) onSaved(m);
  }
  async function remove() {
    const ok = await run(() => del(`/admin/media/${item.id}`), item.kind === 'video' ? 'Đã xóa video.' : 'Đã xóa ảnh.');
    setConfirmDel(false);
    if (ok !== undefined) onDeleted(item.id);
  }
  async function copy() {
    try { await navigator.clipboard.writeText(item.url); toast('ok', 'Đã chép đường dẫn.'); }
    catch { toast('error', 'Trình duyệt không cho chép — đường dẫn: ' + item.url); }
  }

  return (
    <aside className="card ml-detail" aria-label="Chi tiết file">
      <div className="card-head"><h2 className="ml-detail-title">{item.kind === 'video' ? <Film size={15} /> : <ImageIcon size={15} />} Chi tiết</h2>
        <button type="button" className="btn btn-sm btn-ghost" aria-label="Đóng" onClick={onClose}><X size={15} /></button></div>
      <div className="card-pad stack-sm">
        <div className="ml-preview">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.kind === 'image' ? <img src={item.url} alt={item.alt ?? ''} /> : <video src={item.url} controls preload="metadata" playsInline />}
        </div>
        <dl className="ml-info tiny">
          <dt>Tên gốc</dt><dd title={item.original_name ?? ''}>{item.original_name ?? '—'}</dd>
          <dt>Dung lượng</dt><dd>{sizeText(item.size)} · {item.mime}</dd>
          <dt>Ngày tải</dt><dd>{dateVN(item.created_at)}</dd>
        </dl>
        <label className="field"><span>Mô tả (gợi ý sẵn khi chọn ảnh)</span>
          <input className="input" value={alt} maxLength={300} placeholder="Tả đúng những gì có trong ảnh" onChange={e => setAlt(e.target.value)} /></label>
        <div className="field"><span>Thẻ</span><TagEditor value={tags} onChange={setTags} suggestions={allTags} /></div>
        <div className="row" style={{ gap: 6 }}>
          <button type="button" className="btn btn-primary btn-sm" disabled={busy || !dirty} onClick={save}>Lưu</button>
          <button type="button" className="btn btn-sm" onClick={copy}><Copy size={13} /> Chép đường dẫn</button>
        </div>
        {!confirmDel ? (
          <button type="button" className="btn btn-sm btn-ghost ml-del" onClick={() => setConfirmDel(true)}><Trash2 size={13} /> Xóa khỏi thư viện</button>
        ) : (
          <div className="inline-form">
            <p className="small">Xóa hẳn file này? Không khôi phục được. File đang dùng trên website/phòng/dịch vụ sẽ không xóa được.</p>
            <div className="row" style={{ gap: 6 }}>
              <button type="button" className="btn btn-sm btn-danger" disabled={busy} onClick={remove}><Trash2 size={13} /> Xóa</button>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmDel(false)}>Không xóa</button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

/** Thanh thao tác hàng loạt cho các file đang chọn: gắn thẻ, bỏ thẻ, xóa. */
function BulkBar({ selected, allTags, visibleCount, onSelectAll, onClear, onUpdated, onDeleted }: {
  selected: MediaItem[]; allTags: string[]; visibleCount: number; onSelectAll: () => void; onClear: () => void;
  onUpdated: (items: MediaItem[]) => void; onDeleted: (ids: number[]) => void;
}) {
  const { busy, run } = useAction();
  const toast = useToast();
  const [add, setAdd] = useState<string[]>([]);
  const [confirmDel, setConfirmDel] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const ids = selected.map(m => m.id);
  // Thẻ đang có trên các file đã chọn (kèm số file có thẻ đó) để bỏ nhanh
  const present = Object.entries(selected.reduce<Record<string, number>>((acc, m) => { m.tags.forEach(t => { acc[t] = (acc[t] ?? 0) + 1; }); return acc; }, {}))
    .sort((a, b) => b[1] - a[1]);

  async function apply(body: { add?: string[]; remove?: string[] }, msg: string) {
    const r = await run(() => post<MediaItem[]>('/admin/media/bulk-tags', { ids, ...body }), msg);
    if (r) { onUpdated(r); setAdd([]); }
  }
  async function removeAll() {
    setDeleting(true);
    const done: number[] = [];
    const blocked: string[] = [];
    for (const m of selected) {
      try { await del(`/admin/media/${m.id}`); done.push(m.id); }
      catch (e) { blocked.push(`${displayName(m)}${e instanceof ApiError && e.status === 409 ? ' (đang dùng)' : `: ${errorText(e)}`}`); }
    }
    setDeleting(false);
    setConfirmDel(false);
    if (done.length) { toast('ok', `Đã xóa ${done.length} file.`); onDeleted(done); }
    if (blocked.length) toast('error', `Không xóa được ${blocked.length} file: ${blocked.join(' · ')}`);
  }

  return (
    <div className="ml-bulk" role="region" aria-label="Thao tác với các file đã chọn">
      <div className="ml-bulk-head">
        <strong className="small">Đã chọn {selected.length} file</strong>
        {selected.length < visibleCount && <button type="button" className="btn btn-sm btn-ghost" onClick={onSelectAll}>Chọn tất cả đang hiện ({visibleCount})</button>}
        <button type="button" className="btn btn-sm btn-ghost" onClick={onClear}><X size={13} /> Bỏ chọn</button>
        <span className="tiny muted ml-bulk-tip">Mẹo: Shift + bấm ô vuông để chọn cả dải</span>
      </div>
      <div className="ml-bulk-row">
        <span className="small ml-bulk-label">Gắn thẻ</span>
        <div className="grow"><TagEditor value={add} onChange={setAdd} suggestions={allTags} placeholder="Gõ hoặc bấm thẻ gợi ý bên dưới…" /></div>
        <button type="button" className="btn btn-primary btn-sm" disabled={busy || !add.length}
          onClick={() => apply({ add }, `Đã gắn ${add.length} thẻ cho ${selected.length} file.`)}><Tag size={13} /> Gắn cho {selected.length} file</button>
      </div>
      {present.length > 0 && (
        <div className="ml-bulk-row">
          <span className="small ml-bulk-label">Bỏ thẻ</span>
          <div className="ml-tags">{present.map(([t, n]) => (
            <button key={t} type="button" className="ml-chip" disabled={busy} title={`Bỏ thẻ “${t}” khỏi ${n} file đang chọn`}
              onClick={() => apply({ remove: [t] }, `Đã bỏ thẻ “${t}” khỏi ${n} file.`)}>{t} <span className="ml-count">{n}</span> <X size={11} /></button>
          ))}</div>
        </div>
      )}
      <div className="ml-bulk-row">
        {!confirmDel ? (
          <button type="button" className="btn btn-sm btn-ghost ml-del" onClick={() => setConfirmDel(true)}><Trash2 size={13} /> Xóa {selected.length} file</button>
        ) : (
          <>
            <span className="small">Xóa hẳn {selected.length} file? Không khôi phục được; file đang dùng sẽ được giữ lại.</span>
            <button type="button" className="btn btn-sm btn-danger" disabled={deleting} onClick={removeAll}>{deleting ? 'Đang xóa…' : 'Xóa'}</button>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => setConfirmDel(false)}>Không xóa</button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * Ô nhập thẻ: Enter hoặc dấu phẩy để thêm, Backspace ở ô trống để xóa thẻ cuối.
 * Dưới ô luôn hiện các thẻ đã dùng nhiều nhất (lọc theo chữ đang gõ) — bấm một lần là gắn.
 */
export function TagEditor({ value, onChange, suggestions = [], placeholder }: { value: string[]; onChange: (v: string[]) => void; suggestions?: string[]; placeholder?: string }) {
  const [text, setText] = useState('');
  const add = (raw: string) => {
    const t = raw.trim().replace(/\s+/g, ' ').toLowerCase().slice(0, 40);
    if (t && !value.includes(t) && value.length < 20) onChange([...value, t]);
    setText('');
  };
  const needle = text.trim().toLowerCase();
  const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  const shown = suggestions.filter(s => !value.includes(s) && (!needle || fold(s).includes(fold(needle)))).slice(0, needle ? 10 : 14);
  function onKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(text); }
    else if (e.key === 'Tab' && needle && shown[0]) { e.preventDefault(); add(shown[0]); }   // Tab: nhận gợi ý đầu tiên
    else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
  }
  return (
    <div className="stack-sm">
      <div className="ml-tag-editor">
        {value.map(t => (
          <span key={t} className="ml-chip on">{t}
            <button type="button" aria-label={`Bỏ thẻ ${t}`} onClick={() => onChange(value.filter(x => x !== t))}><X size={11} /></button></span>
        ))}
        <input className="ml-tag-input" value={text} placeholder={placeholder ?? (value.length ? 'Thêm thẻ…' : 'VD: phòng đôi, sảnh, spa')} aria-label="Thêm thẻ"
          onChange={e => { const v = e.target.value; if (v.endsWith(',')) add(v.slice(0, -1)); else setText(v); }} onKeyDown={onKey} />
      </div>
      {(shown.length > 0 || needle) && (
        <div className="ml-suggest" aria-label="Thẻ gợi ý">
          {shown.map(s => <button key={s} type="button" className="ml-chip ml-chip-add" onClick={() => add(s)}><Plus size={11} /> {s}</button>)}
          {needle && !suggestions.includes(needle) && !value.includes(needle) && (
            <button type="button" className="ml-chip ml-chip-new" onClick={() => add(text)}><Plus size={11} /> Thẻ mới “{text.trim()}”</button>
          )}
        </div>
      )}
    </div>
  );
}

/** Hộp chọn ảnh/video từ thư viện (có tải lên ngay trong hộp). */
export function MediaPicker({ open, onClose, onPick, accept = 'image', multiple = false, title }: {
  open: boolean; onClose: () => void; onPick: (items: MediaItem[]) => void; accept?: MediaAccept; multiple?: boolean; title?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onEsc = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onEsc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onEsc); document.body.style.overflow = prev; };
  }, [open, onClose]);
  if (!open) return null;
  // Portal ra body: hộp chọn thường mở từ trong một <form>, tránh Enter ở ô tìm kiếm gửi luôn form đó
  return createPortal(
    <div className="ml-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ml-modal" role="dialog" aria-modal="true" aria-label={title ?? 'Thư viện ảnh & video'}>
        <div className="ml-modal-head">
          <h2><Images size={16} /> {title ?? (accept === 'video' ? 'Chọn video' : multiple ? 'Chọn ảnh (được chọn nhiều)' : 'Chọn ảnh')}</h2>
          <button type="button" className="btn btn-sm btn-ghost" aria-label="Đóng" onClick={onClose}><X size={16} /></button>
        </div>
        <MediaLibrary mode="pick" accept={accept} multiple={multiple} onCancel={onClose} onPick={items => { onPick(items); onClose(); }} />
      </div>
    </div>,
    document.querySelector('.admin') ?? document.body,   // trong .admin để giữ biến màu/kiểu của trang quản trị
  );
}

/** Nút mở hộp chọn ảnh — thay cho nút "Tải ảnh" ở các form. */
export function MediaPickButton({ children, onPick, accept = 'image', multiple = false, title, disabled, className = 'btn btn-sm' }: {
  children: ReactNode; onPick: (items: MediaItem[]) => void; accept?: MediaAccept; multiple?: boolean; title?: string; disabled?: boolean; className?: string;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  return (
    <>
      <button type="button" className={className} disabled={disabled} onClick={() => setOpen(true)}>{children}</button>
      <MediaPicker open={open} onClose={close} onPick={onPick} accept={accept} multiple={multiple} title={title} />
    </>
  );
}
