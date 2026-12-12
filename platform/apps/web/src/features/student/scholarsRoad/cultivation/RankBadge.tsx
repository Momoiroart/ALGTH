import { tiers, type Rank } from './rank';
import './rank.css';

const emblems = import.meta.glob<string>('./hkico-rank-*.svg', { eager: true, query: '?url', import: 'default' });

export function RankBadge({ rank, locale, placement }: {
  rank: Rank; locale: 'en' | 'th'; placement: 'hub' | 'header' | 'summary';
}) {
  const { tier, next, count } = rank;
  const en = locale === 'en';
  const up = placement === 'summary';
  const title = up ? (en ? 'Rank up · ' : 'เลื่อนขั้น · ') + tier[locale] : tier[locale];
  const lamps = en ? `${count}/9 lanterns` : `โคม ${count}/9`;
  const remaining = next ? next.threshold - count : 0;
  const detail = placement === 'header' ? '' : up
    ? (en ? 'One more official set completed' : 'จบชุดสอบทางการเพิ่มอีก 1 ชุด')
    : next ? (en ? `${remaining} more set${remaining === 1 ? '' : 's'} to reach ${next.en}` : `อีก ${remaining} ชุดถึงขั้น${next.th}`)
    : (en ? 'Highest rank reached' : 'ถึงขั้นสูงสุดแล้ว');
  return <div className="hk-rank" data-placement={placement} data-tier={tier.id}
    role={up ? 'status' : 'img'} aria-label={[title, lamps, detail].filter(Boolean).join(', ')} lang={locale}>
    <img src={emblems[`./hkico-rank-${tier.id}.svg`]} width="46" height="46" alt=""/>
    <strong aria-hidden="true">{title}</strong>
    <span className="hk-lamps" aria-hidden="true">
      {Array.from({length:9}, (_,i) => <i key={i} data-lit={i < count || undefined}/>)}
    </span>
    <span className="hk-count" aria-hidden="true">{lamps}</span>
    {detail && <span className="hk-progress-hint" aria-hidden="true">{detail}</span>}
  </div>;
}

export function RankGuide({ rank, locale }: { rank: Rank; locale: 'th' | 'en' }) {
  return <details className="hk-guide">
    <summary>{locale === 'th' ? 'เกณฑ์เลื่อนขั้น' : 'Rank guide'}</summary>
    <p>{locale === 'th' ? 'นับชุดทางการที่จบแล้ว ชุดละหนึ่งครั้ง รวมทุกภาษา' :
      'Each completed official set counts once, across all languages.'}</p>
    <ol>
      {tiers.map((tier, i) => {
        const end = (tiers[i + 1]?.threshold ?? 10) - 1;
        const range = end === tier.threshold ? String(end) : `${tier.threshold}–${end}`;
        return <li key={tier.id} aria-current={tier.id === rank.tier.id ? 'step' : undefined}>
          <span>{tier[locale]}</span>
          <span>{range} {locale === 'th' ? 'ชุด' : 'sets'}</span>
        </li>;
      })}
    </ol>
  </details>;
}
