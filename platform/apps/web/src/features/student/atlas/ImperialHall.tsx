import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, BookOpen, X } from 'lucide-react';
import { SUPPLIED_SCRATCH_VERSION } from '@algorithmics/posn/catalog';
import { useCourseMap } from '../courseMap';
import { lessonLink } from '../courseMapModel';
import { LearnerLink } from '../LearnerLink';
import { RankBadge, RankGuide } from '../scholarsRoad/cultivation/RankBadge';
import type { Rank } from '../scholarsRoad/cultivation/rank';
import { paperTracks, type ExpansionStop } from './expansion';
import { hallEntries, personalBest, readRecord, scratchLanterns, type Entry, type RecordRow } from './hallRecords';
import './imperial-hall.css';

type Lang = 'th' | 'en';
type Props = {
  stops: ExpansionStop[];
  returned: string;
  onLocate: (slug: string, group?: string) => void;
  cardId: string;
  cardStyle: CSSProperties;
  actionStyle: CSSProperties;
  classId: string;
  rank: Rank;
  lang: Lang;
  mode: 'wide' | 'phone' | 'compact';
};

// VectorCraft master, drawn on a 32-unit grid. Reuse the same roof on the door and inside.
function HallCrest({ size }: { size: number }) {
  return <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M3 9 L16 3 L29 9 Z M6 12 L26 12 M7 12 L7 21 M12 12 L12 21 M20 12 L20 21 M25 12 L25 21 M4 22 L28 22 M2 26 L30 26 M16 25 L16 29"/>
  </svg>;
}

function Scroll({ title, lang, close, children }: {
  title: string; lang: Lang; close: () => void; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return <dialog ref={ref} lang={lang} className="hall-scroll" aria-labelledby={id}
    onCancel={event => { event.preventDefault(); close(); }}>
    <header>
      <h2 id={id}><HallCrest size={28}/>{title}</h2>
      <button type="button" aria-label={lang === 'th' ? 'ปิดและกลับแผนที่' : 'Close and return to map'} onClick={close}>
        <X aria-hidden="true"/>
      </button>
    </header>
    <div className="hall-pages" tabIndex={0}>{children}</div>
  </dialog>;
}

type SealAction = { onSeal: (slug: string) => void };

function PathPage({ name, rows, lang, onSeal }: SealAction & { name: string; rows: RecordRow[]; lang: Lang }) {
  const th = lang === 'th';
  const best = personalBest(rows);
  const partial = rows.some(row => row.unavailable && row.paper.marked);
  const setLabel = (n: number) => (th ? 'ชุด ' : 'Set ') + n;
  const sealName = (marked: boolean) => marked ? (th ? 'ตราชาด' : 'Vermilion seal') : (th ? 'ตราคราม' : 'Indigo seal');
  return <section className="hall-path">
    <h3>{name}</h3>
    <p>{best?.best
      ? <>{partial ? (th ? 'ดีที่สุดจากชุดที่โหลดได้' : 'Best loaded') : (th ? 'คะแนนดีที่สุด' : 'Personal best')}
          {' '}<strong>{best.best.score}/{best.best.total}</strong> · {setLabel(best.paper.set)}</>
      : partial ? (th ? 'ยังโหลดคะแนนได้ไม่ครบ' : 'Some scores are unavailable')
        : th ? 'ยังไม่มีคะแนน' : 'No score yet'}</p>
    <ul>
      {rows.map(({ paper, best, sealed, unavailable }) => <li key={paper.lessonId}>
        <span>{setLabel(paper.set)}{paper.contentVersion === SUPPLIED_SCRATCH_VERSION && (th ? ' พิเศษ' : ' special')}</span>
        <span>{unavailable ? (th ? 'โหลดไม่ได้' : 'Unavailable')
          : best ? best.score + '/' + best.total : !paper.marked ? (th ? 'ไม่คิดคะแนน' : 'Unscored')
            : (th ? 'ยังไม่มีผล' : 'No result')}</span>
        {sealed && <button type="button" className="hall-seal" data-seal={paper.marked ? 'vermilion' : 'indigo'} data-cue="select"
          aria-label={[sealName(paper.marked), name, setLabel(paper.set), th ? 'ดูหมุดบนแผนที่' : 'Show pin on map'].join(' · ')}
          onClick={() => onSeal(paper.slug)}>
          <img width="36" height="36" alt=""
            src={import.meta.env.BASE_URL + 'course-wallpaper/hkico-seal-' + (paper.marked ? 'pass' : 'saved') + '-icon.svg'}/>
        </button>}
      </li>)}
    </ul>
  </section>;
}

function Journal({ entries, rank, lang, onSeal }: SealAction & {
  entries: Entry[]; rank: Rank; lang: Lang;
}) {
  const th = lang === 'th';
  const [rows, setRows] = useState<RecordRow[]>();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const ctl = new AbortController();
    void Promise.all(entries.map(entry => readRecord(entry, ctl.signal))).then(results => {
      if (!ctl.signal.aborted) setRows(results);
    });
    return () => ctl.abort();
  }, [entries, attempt]);

  const earned = (marked: boolean) => rows?.filter(row => row.sealed && row.paper.marked === marked).length;
  const partial = rows?.some(row => row.unavailable);
  return <>
    <h3><BookOpen size={22} aria-hidden="true"/>{th ? 'สมุดบันทึกเซียนของฉัน' : 'My Scholar’s Journal'}</h3>
    <RankBadge placement="hub" rank={rank} locale={lang}/>
    <p>{th ? 'จบชุดหลักแต่ละชุดเพื่อจุดโคม 1 ดวง ด่านพิเศษไม่นับเพิ่ม' :
      'Light one lantern for each different official set you finish. Special sets add no lanterns.'}</p>
    <RankGuide rank={rank} locale={lang}/>
    {!rows ? <p role="status">{th ? 'กำลังเปิดสมุดบันทึก…' : 'Opening your journal…'}</p> : <>
      {partial && <div role="status">
        <p>{th ? 'แสดงเฉพาะผลและตราที่โหลดได้' : 'Only available results and seals are shown.'}</p>
        <button type="button" onClick={() => { setRows(undefined); setAttempt(n => n + 1); }}>
          {th ? 'โหลดอีกครั้ง' : 'Try again'}
        </button>
      </div>}
      <div className="hall-seals">
        <span>{th ? 'ตราชาด' : 'Vermilion'} · {earned(true)}<small>{th ? 'จบชุดคิดคะแนน' : 'Scored sets finished'}</small></span>
        <span>{th ? 'ตราคราม' : 'Indigo'} · {earned(false)}<small>{th ? 'บันทึกครบแล้ว' : 'All answers saved'}</small></span>
      </div>
      <p>{th ? 'เทียบคะแนนดีที่สุดตามสัดส่วนของข้อที่คิดคะแนนในแต่ละชุด' :
        'Your best compares scores as a share of the marked questions in each set.'}</p>
      {rows.some(row => row.sealed) && <p>{th ? 'แตะตราเพื่อดูหมุดบนแผนที่ ยังไม่เริ่มสอบ' :
        'Tap a seal to find its pin on the map. The exam won’t start.'}</p>}
      <div className="hall-tracks">
        {paperTracks.map(track => <PathPage key={track.language} lang={lang} name={track.title} onSeal={onSeal}
          rows={rows.filter(row => row.paper.language === track.language).sort((a,b) => a.paper.set - b.paper.set)}/>)}
      </div>
    </>}
  </>;
}

function Book({ stops, lanterns, rank, lang, onLocate }: Pick<Props, 'stops' | 'rank' | 'lang' | 'onLocate'> & {
  lanterns: ReturnType<typeof scratchLanterns>;
}) {
  const [picks, setPicks] = useState<Record<number, string>>({});
  const entries = useMemo(() => hallEntries(stops, lanterns.map(({ paper, classes }) => ({
    paper, classes: classes.length > 1 ? classes.filter(c => c.id === picks[paper.set]) : classes,
  }))), [stops, lanterns, picks]);
  return <>
    {lanterns.filter(item => item.classes.length > 1).map(({ paper, classes }) => (
      <label className="hall-class" key={paper.slug}>
        {lang === 'th' ? 'รวมผลด่านพิเศษ Scratch ชุด ' : 'Include special Scratch Set '}{paper.set}
        <select value={picks[paper.set] ?? ''} onChange={event => setPicks({ ...picks, [paper.set]: event.target.value })}>
          <option value="">{lang === 'th' ? 'เลือกคลาสเพื่อรวมคะแนน' : 'Choose class to include score'}</option>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </label>
    ))}
    <Journal key={JSON.stringify(entries.map(e => [e.paper.lessonId, e.classId]))}
      entries={entries} rank={rank} lang={lang}
      onSeal={slug => onLocate(slug, entries.find(entry => entry.paper.slug === slug)?.classId)}/>
  </>;
}

export function ImperialHall({ stops, returned, classId, rank, lang, mode, onLocate,
  cardId, cardStyle, actionStyle }: Props) {
  const th = lang === 'th';
  const wide = mode === 'wide';
  const [open, setOpen] = useState<number | 'hall'>();
  // Observe StudentHome's current learner-specific cache without another map request.
  const { data, isError } = useCourseMap({ enabled: false });
  const lanterns = useMemo(() => scratchLanterns(isError ? undefined : data, classId), [isError, data, classId]);
  const selected = lanterns.find(item => item.paper.slug === returned);
  const special = lanterns.find(item => item.paper.set === open);
  const hall = th ? 'หอสอบหลวง' : 'Imperial Hall';
  const label = (set: number) => th ? 'Scratch · ด่านพิเศษ ชุด ' + set : 'Scratch · Special Set ' + set;
  const close = () => setOpen(undefined);
  return <>
    {lanterns.map(({ paper, classes }) => <button key={paper.slug} type="button" className="hall-lantern"
      aria-current={returned === paper.slug ? 'location' : undefined}
      data-set={paper.set} data-cue="select" aria-haspopup="dialog" onClick={() => setOpen(paper.set)}
      aria-label={label(paper.set) + (classes.length ? '' : (th ? ' · ยังไม่เปิดในคลาส' : ' · Not open in class'))}>
      <span>{paper.set}</span>
      {wide && <small>{th ? 'ด่านพิเศษ' : 'Special'}</small>}
    </button>)}
    <button type="button" className="hall-gate" data-cue="select" aria-haspopup="dialog" onClick={() => setOpen('hall')}
      aria-label={hall + (th ? ' · เปิดสมุดบันทึกเซียน' : ' · Open my journal')}>
      <HallCrest size={wide ? 36 : 20}/>
      {wide ? <span>{hall}<small>{th ? 'เปิดสมุดบันทึกเซียน' : 'Open my journal'}</small></span> : th ? 'หอสอบ' : 'Hall'}
    </button>
    {selected && <section id={cardId} className="exp-card" style={cardStyle} aria-labelledby={cardId + '-name'}>
      <div aria-live="polite" aria-atomic="true">
        <p className="exp-status">HKICO · {th ? 'ด่านพิเศษ' : 'Special set'}</p>
        <h2 id={cardId + '-name'}>Scratch · {th ? 'ชุดที่ ' : 'Set '}{selected.paper.set}</h2>
        <p className="exp-goal">{th ? 'ดูคลาสก่อนเปิดชุดสอบ' : 'Choose a class to open this set.'}</p>
      </div>
      <button className="atlas-start" style={actionStyle} type="button" aria-haspopup="dialog"
        data-cue="select" onClick={() => setOpen(selected.paper.set)}>
        {th ? 'ดูคลาส' : 'View classes'}<ArrowRight size={18} aria-hidden="true"/>
      </button>
    </section>}
    {special && <Scroll lang={lang} title={label(special.paper.set)} close={close}>
      <p>{special.paper.set === 7
        ? (th ? 'ทำข้อ 1–16 โดยข้อ 8 และ 9 ไม่คิดคะแนน' : 'Answer questions 1–16. Questions 8 and 9 are unscored.')
        : (th ? 'ทำข้อสอบ Scratch ชุดที่ 6 ทั้งชุด' : 'Take the full Scratch Set 6 paper.')}</p>
      <p>{th ? 'บันทึกคะแนนในสมุดเซียน แต่ไม่เพิ่มโคมเลื่อนขั้น' :
        'Your score goes in the journal. This set adds no rank lanterns.'}</p>
      {special.classes.length ? <>
        <p>{th ? 'เปิดชุดสอบผ่านคลาสของฉัน' : 'Open the paper with my class'}</p>
        {special.classes.map(group => <LearnerLink className="hall-enter" key={group.id} data-cue="select"
          to={lessonLink(special.paper.lessonId, group.id)}>{group.name}</LearnerLink>)}
      </> : <p role="status">{th ? 'ยังไม่มีคลาสที่เปิดชุดนี้ ลองเลือกคลาสอื่นหรือถามคุณครู' :
        'This set is not open here. Choose another class or ask your teacher.'}</p>}
    </Scroll>}
    {open === 'hall' && <Scroll lang={lang} title={hall} close={close}>
      <Book stops={stops} lanterns={lanterns} rank={rank} lang={lang}
        onLocate={(slug, group) => { close(); onLocate(slug, group); }}/>
    </Scroll>}
  </>;
}
