/**
 * Owner #11777 Q7 b: the family record shows the parent's kept contact (name, phone, LINE ID) and lets the admin correct
 * it. Read through the admin-only policy on parent_contacts; written through the save-parent-contact Edge function.
 */
import { useId, useState, type FormEvent } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Pencil } from 'lucide-react';
import { WizardButton } from '@algorithmics/ui';
import { getSupabaseClient } from '../../../lib/backend-client';
import { edge } from '../useOps';
import { EMPTY_LINK_FORM, linkParentProblem } from './parentLink';
import { parentLinkEn, parentLinkTh } from './parent-link.i18n';

export type ParentContact = { display_name: string | null; phone: string | null; line_id: string | null };
const copy = {
  en: { title: 'Contact', none: 'No contact kept yet.', edit: 'Edit contact', save: 'Save contact', saving: 'Saving…', cancel: 'Cancel', saved: 'Contact saved.',
    failed: 'Could not save. Check the phone and LINE ID, then try again.', loadFailed: 'Could not load the contact.', name: 'Name', phone: 'Phone', line: 'LINE ID' },
  th: { title: 'ข้อมูลติดต่อ', none: 'ยังไม่มีข้อมูลติดต่อ', edit: 'แก้ไขข้อมูลติดต่อ', save: 'บันทึกข้อมูลติดต่อ', saving: 'กำลังบันทึก…', cancel: 'ยกเลิก', saved: 'บันทึกข้อมูลติดต่อแล้ว',
    failed: 'บันทึกไม่สำเร็จ ตรวจเบอร์โทรและ LINE ID แล้วลองใหม่', loadFailed: 'โหลดข้อมูลติดต่อไม่สำเร็จ', name: 'ชื่อ', phone: 'เบอร์โทร', line: 'LINE ID' },
};

export function ParentContactCard({ parent, org, actor, locale }: { parent: string; org: string; actor: string; locale: 'en' | 'th' }) {
  const t = copy[locale], l = locale === 'en' ? parentLinkEn : parentLinkTh, id = useId(), cache = useQueryClient();
  const key = ['parent-contact', actor, org, parent];
  const query = useQuery({ queryKey: key, retry: false, queryFn: async () => {
    const { data, error } = await (await getSupabaseClient()).from('parent_contacts').select('display_name,phone,line_id').eq('org_id', org).eq('parent_id', parent).maybeSingle();
    if (error) throw new Error('load');
    return (data ?? null) as ParentContact | null;
  } });
  const [editing, setEditing] = useState(false), [busy, setBusy] = useState(false), [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [form, setForm] = useState({ name: '', phone: '', line_id: '' });
  const start = () => { const c = query.data; setForm({ name: c?.display_name ?? '', phone: c?.phone ?? '', line_id: c?.line_id ?? '' }); setNote(null); setEditing(true); };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    const wrong = linkParentProblem({ ...EMPTY_LINK_FORM, email: 'x@x.xx', consent: true, ...form });
    if (wrong) { setNote({ ok: false, text: l.problems[wrong] }); return; }
    setBusy(true);
    try {
      await edge('save-parent-contact', { parent_id: parent, name: form.name.trim() || undefined, phone: form.phone.trim() || undefined, line_id: form.line_id.trim() || undefined });
      await cache.invalidateQueries({ queryKey: key }); await cache.invalidateQueries({ queryKey: ['admin-family-record'] });
      setEditing(false); setNote({ ok: true, text: t.saved });
    } catch { setNote({ ok: false, text: t.failed }); } finally { setBusy(false); }
  };
  const c = query.data;
  return <section className="admin-family-contact" aria-labelledby={`${id}-title`}>
    <h4 id={`${id}-title`}>{t.title}</h4>
    {query.isPending ? null : query.isError ? <p role="alert">{t.loadFailed}</p> : editing
      ? <form className="admin-parent-link-contact" onSubmit={event => void save(event)}>
        <label className="ops-field">{t.name}<input maxLength={100} value={form.name} onChange={e => setForm({ ...form, name: e.currentTarget.value })} /></label>
        <label className="ops-field">{t.phone}<input type="tel" maxLength={30} value={form.phone} onChange={e => setForm({ ...form, phone: e.currentTarget.value })} /></label>
        <label className="ops-field">{t.line}<input maxLength={50} spellCheck={false} value={form.line_id} onChange={e => setForm({ ...form, line_id: e.currentTarget.value })} /></label>
        <p className="admin-parent-link-actions"><button type="submit" className="admin-classes-primary" aria-disabled={busy || undefined}>{busy ? t.saving : t.save}</button>
          <button type="button" disabled={busy} onClick={() => setEditing(false)}>{t.cancel}</button></p>
      </form>
      : <>{c && (c.display_name || c.phone || c.line_id) ? <dl className="admin-family-contact-list">
          {c.display_name && <><dt>{t.name}</dt><dd>{c.display_name}</dd></>}
          {c.phone && <><dt>{t.phone}</dt><dd><a href={`tel:${c.phone.replace(/[^0-9+]/g, '')}`}>{c.phone}</a></dd></>}
          {c.line_id && <><dt>{t.line}</dt><dd>{c.line_id}</dd></>}
        </dl> : <p className="admin-family-note">{t.none}</p>}
        <WizardButton variant="outline" icon={<Pencil size={20} strokeWidth={1.75} aria-hidden="true" />} onClick={start}>{t.edit}</WizardButton></>}
    {note && <p role={note.ok ? 'status' : 'alert'} className={note.ok ? 'ops-muted' : 'ops-flag'}>{note.text}</p>}
  </section>;
}
