import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { Minus, Plus, Calendar, Sparkles, Layers, DollarSign } from 'lucide-react';
import { useAuth } from '../../auth/AuthProvider';
import { meetingSpan, useBookingRoomUse } from '../bookingRoomUse';
import type { OpsData } from '../useOps';
import { guidedSetupScheduleEn, guidedSetupScheduleTh } from '../../../i18n/guided-setup-schedule';
import {
  calculateSetupPayEstimate,
  generateSetupDates,
  generateSetupMeetings,
  MAX_SETUP_MEETINGS,
  setupAvailability,
  setupDayAvailability,
  setupMeetingsValid,
  setupDateGroups,
  type PlannedMeeting,
  type GuidedSetupScheduleValue,
  type ScheduleMode,
} from './guidedSetupScheduleModel';
import './guided-setup-schedule.css';
export {
  calculateEstimatedPay,
  calculateSetupPayEstimate,
  defaultGuidedSetupSchedule,
  generateSetupDates,
  generateSetupMeetings,
} from './guidedSetupScheduleModel';
export type { GuidedSetupScheduleValue, PlannedMeeting, ScheduleMode } from './guidedSetupScheduleModel';
type Copy = typeof guidedSetupScheduleEn;
const withNextDay = (dates: string[]) => dates.length ? [...dates, new Date(Date.parse(`${dates.at(-1)}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10)] : [];
const dateLabel = (day: string, locale: string) => new Intl.DateTimeFormat(locale === 'th' ? 'th-TH' : 'en-GB', { day: 'numeric', month: 'short', weekday: 'short', timeZone: 'Asia/Bangkok' }).format(new Date(`${day}T12:00:00+07:00`));
function DateGroup({ dates, meetings, planKey, teacherId, selected, onSelect, onReport, copy, locale, disabled }: { dates: string[]; meetings: PlannedMeeting[]; planKey: string; teacherId: string; selected: string; onSelect: (day: string) => void; onReport: (key: string, clear: boolean) => void; copy: Copy; locale: string; disabled?: boolean }) {
  const query = useBookingRoomUse(withNextDay(dates));
  const states = dates.map(day => setupDayAvailability(query.data, day, meetings, teacherId, query.isSuccess && !query.isFetching, query.isError));
  const key = `${planKey}:${dates.join()}`, clear = states.every(availability => availability.state === 'clear');
  useEffect(() => { onReport(key, clear); return () => onReport(key, false); }, [key, clear, onReport]);
  return <>{dates.map((day, index) => {
    const availability = states[index];
    return <button type="button" key={day} disabled={disabled} aria-pressed={day === selected} onClick={() => onSelect(day)} data-status={availability.state}><span>{dateLabel(day, locale)}</span><small>{copy[availability.state]}</small></button>;
  })}{query.isError && <button type="button" disabled={disabled || query.isFetching} onClick={() => void query.refetch()}>{copy.retry}</button>}</>;
}
export function GuidedSetupSchedule({ data, teacherId, value, onChange, onReadyChange, disabled = false }: { data: OpsData; teacherId: string; value: GuidedSetupScheduleValue; onChange: (value: GuidedSetupScheduleValue) => void; onReadyChange?: (ready: boolean) => void; disabled?: boolean }) {
  const { locale } = useAuth();
  const copy = locale === 'th' ? guidedSetupScheduleTh : guidedSetupScheduleEn;
  const id = useId();
  const mode: ScheduleMode = value.mode || 'routine';
  const dates = useMemo(() => generateSetupDates(value), [value.startDate, value.weeks, value.weekdays, value.mode, value.intensiveDays, value.customSlots]);
  const meetings = useMemo(() => generateSetupMeetings(value, teacherId), [value, teacherId]);
  const groups = useMemo(() => setupDateGroups(dates), [dates]);
  const [selection, setSelection] = useState('');
  const [groupClear, setGroupClear] = useState<Record<string, boolean>>({});
  const report = useCallback((key: string, clear: boolean) => setGroupClear(state => state[key] === clear ? state : { ...state, [key]: clear }), []);
  // Bind coverage to the exact plan so changing a time/teacher/room cannot reuse old clearance.
  const planKey = JSON.stringify(meetings);
  const valid = setupMeetingsValid(meetings);
  const allReady = valid && groups.every(group => groupClear[`${planKey}:${group.join()}`] === true);
  useEffect(() => onReadyChange?.(allReady), [allReady, onReadyChange]);
  const selected = dates.includes(selection) ? selection : dates[0] ?? '';
  const query = useBookingRoomUse(selected ? withNextDay([selected]) : []);
  const ready = query.isSuccess && !query.isFetching && !!meetingSpan({ day: selected, time: value.time, minutes: value.minutes });
  const availability = setupDayAvailability(query.data, selected, meetings, teacherId, query.isSuccess && !query.isFetching, query.isError);
  const change = (patch: Partial<GuidedSetupScheduleValue>) => { if (!disabled) onChange({ ...value, ...patch }); };
  const customSlots = value.customSlots ?? [];
  const updateSlot = (index: number, patch: Partial<NonNullable<GuidedSetupScheduleValue['customSlots']>[number]>) => change({ customSlots: customSlots.map((slot, i) => i === index ? { ...slot, ...patch } : slot) });
  const rooms = data.rooms.filter(room => room.active !== false);
  const timeOptions = Array.from({ length: 23 }, (_, i) => `${String(8 + Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}`);

  // Dynamic SalaryRevision pay rate calculation
  const payEstimate = useMemo(() => calculateSetupPayEstimate(data.pay_rates, meetings), [data.pay_rates, meetings]);

  return <section className="guided-schedule" aria-labelledby={`${id}-title`}>
    <header><h3 id={`${id}-title`}>{copy.title}</h3><strong>{copy.count(meetings.length)}</strong></header>

    {/* Flexible Schedule Pattern Mode Selector (Routine, Single Date, Intensive Camp) */}
    <div className="guided-schedule-modes" role="group" aria-label={copy.scheduleMode}>
      <button type="button" disabled={disabled} className={`guided-mode-btn ${mode === 'routine' ? 'active' : ''}`} aria-pressed={mode === 'routine'} onClick={() => change({ mode: 'routine' })}>
        <span className="guided-mode-title"><Layers size={16} aria-hidden="true" /><strong>{copy.modeRoutine}</strong></span>
        <small>{copy.modeRoutineHelp}</small>
      </button>
      <button type="button" disabled={disabled} className={`guided-mode-btn ${mode === 'single' ? 'active' : ''}`} aria-pressed={mode === 'single'} onClick={() => change({ mode: 'single' })}>
        <span className="guided-mode-title"><Calendar size={16} aria-hidden="true" /><strong>{copy.modeSingle}</strong></span>
        <small>{copy.modeSingleHelp}</small>
      </button>
      <button type="button" disabled={disabled} className={`guided-mode-btn ${mode === 'intensive' ? 'active' : ''}`} aria-pressed={mode === 'intensive'} onClick={() => change({ mode: 'intensive' })}>
        <span className="guided-mode-title"><Sparkles size={16} aria-hidden="true" /><strong>{copy.modeIntensive}</strong></span>
        <small>{copy.modeIntensiveHelp}</small>
      </button>
      <button type="button" disabled={disabled} className={`guided-mode-btn ${mode === 'custom' ? 'active' : ''}`} aria-pressed={mode === 'custom'} onClick={() => change({ mode: 'custom', customSlots: value.customSlots ?? [{ day: value.startDate, time: value.time, minutes: value.minutes }] })}>
        <span className="guided-mode-title"><Calendar size={16} aria-hidden="true" /><strong>{copy.modeCustom}</strong></span>
        <small>{copy.modeCustomHelp}</small>
      </button>
    </div>

    {/* Schedule Mode Specific Inputs */}
    {mode === 'routine' && (
      <fieldset disabled={disabled} className="guided-schedule-pattern">
        <label>{copy.weeklyStart}<input type="date" value={value.startDate} onChange={event => change({ startDate: event.target.value })} aria-describedby={`${id}-weekly-help`} /><small id={`${id}-weekly-help`}>{copy.weeklyStartHelp}</small></label>
        <div><span id={`${id}-weeks`}>{copy.weeks}</span><div className="guided-schedule-counter"><button type="button" aria-label={copy.fewer} disabled={disabled || value.weeks <= 1} onClick={() => change({ weeks: value.weeks - 1 })}><Minus size={16} aria-hidden="true" /></button><input aria-labelledby={`${id}-weeks`} type="number" min="1" max="52" value={value.weeks} onChange={event => change({ weeks: Number(event.target.value) })} /><button type="button" aria-label={copy.more} disabled={disabled || value.weeks >= 52} onClick={() => change({ weeks: value.weeks + 1 })}><Plus size={16} aria-hidden="true" /></button></div></div>
        <label>{copy.time}<input type="time" value={value.time} onChange={event => change({ time: event.target.value })} /></label>
        <label>{copy.minutes}<input type="number" min="15" max="480" value={value.minutes} onChange={event => change({ minutes: Number(event.target.value) })} /></label>
        <div className="guided-schedule-weekdays"><span id={`${id}-weekdays`}>{copy.weekdays}</span><div role="group" aria-labelledby={`${id}-weekdays`}>{[1, 2, 3, 4, 5, 6, 0].map(day => <button type="button" key={day} aria-label={copy.weekdaysLong[day]} aria-pressed={value.weekdays.includes(day)} onClick={() => change({ weekdays: value.weekdays.includes(day) ? value.weekdays.filter(d => d !== day) : [...value.weekdays, day] })}>{copy.weekdaysShort[day]}</button>)}</div></div>
      </fieldset>
    )}

    {mode === 'single' && (
      <fieldset disabled={disabled} className="guided-schedule-pattern guided-pattern-single">
        <label>{copy.singleDate}<input type="date" value={value.startDate} onChange={event => change({ startDate: event.target.value })} /></label>
        <label>{copy.time}<input type="time" value={value.time} onChange={event => change({ time: event.target.value })} /></label>
        <label>{copy.minutes}<input type="number" min="15" max="480" value={value.minutes} onChange={event => change({ minutes: Number(event.target.value) })} /></label>
      </fieldset>
    )}

    {mode === 'intensive' && (
      <fieldset disabled={disabled} className="guided-schedule-pattern guided-pattern-intensive">
        <label>{copy.campStart}<input type="date" value={value.startDate} onChange={event => change({ startDate: event.target.value })} /></label>
        <div>
          <span id={`${id}-camp-days`}>{copy.intensiveDays}</span>
          <div className="guided-schedule-counter">
            <button type="button" aria-label={copy.fewer} disabled={disabled || (value.intensiveDays ?? 5) <= 1} onClick={() => change({ intensiveDays: Math.max((value.intensiveDays ?? 5) - 1, 1) })}><Minus size={16} aria-hidden="true" /></button>
            <input aria-labelledby={`${id}-camp-days`} type="number" min="1" max="30" value={value.intensiveDays ?? 5} onChange={event => change({ intensiveDays: Number(event.target.value) })} />
            <button type="button" aria-label={copy.more} disabled={disabled || (value.intensiveDays ?? 5) >= 30} onClick={() => change({ intensiveDays: Math.min((value.intensiveDays ?? 5) + 1, 30) })}><Plus size={16} aria-hidden="true" /></button>
          </div>
        </div>
        <label>{copy.intensivePreset}
          <select value={(value.sessionsPerDay ?? 2) === 1 && value.minutes === 180 ? 'single-180' : (value.sessionsPerDay ?? 2) === 2 && value.minutes === 90 ? 'split-180' : 'custom'} onChange={e => {
            if (e.target.value === 'single-180') change({ sessionsPerDay: 1, minutes: 180 });
            else if (e.target.value === 'split-180') change({ sessionsPerDay: 2, minutes: 90, secondTime: value.secondTime ?? '13:30' });
          }}>
            <option value="split-180">{copy.presetSplit180}</option>
            <option value="single-180">{copy.presetSingle180}</option>
            <option value="custom">{copy.presetCustom}</option>
          </select>
        </label>
        <label>{copy.sessionsPerDay}
          <select value={value.sessionsPerDay ?? 2} onChange={e => change({ sessionsPerDay: Number(e.target.value) })}>
            <option value={1}>{copy.onePerDay}</option>
            <option value={2}>{copy.twoPerDay}</option>
          </select>
        </label>
        <label>{copy.minutes}<input type="number" min="15" max="480" value={value.minutes} onChange={event => change({ minutes: Number(event.target.value) })} /></label>
        <label>{copy.time}<input type="time" value={value.time} onChange={event => change({ time: event.target.value })} /></label>
        {(value.sessionsPerDay ?? 2) === 2 && (
          <label>{copy.secondTime}<input type="time" value={value.secondTime ?? '13:30'} onChange={event => change({ secondTime: event.target.value })} /></label>
        )}
      </fieldset>
    )}

    {mode === 'custom' && (
      <fieldset disabled={disabled} className="guided-schedule-pattern guided-pattern-custom">
        <legend>{copy.customScheduleTitle}</legend>
        <p className="guided-custom-help">{copy.customScheduleHelp}</p>
        <div className="guided-custom-slots">
          {customSlots.map((slot, index) => (
            <div key={index} className="guided-custom-slot-row">
              <label><span>{copy.customDate}</span><input type="date" value={slot.day} disabled={disabled} onChange={e => updateSlot(index, { day: e.target.value })} /></label>
              <label><span>{copy.time}</span><input type="time" value={slot.time} disabled={disabled} onChange={e => updateSlot(index, { time: e.target.value })} /></label>
              <label><span>{copy.minutes}</span><input type="number" min="15" max="480" value={slot.minutes} disabled={disabled} onChange={e => updateSlot(index, { minutes: Number(e.target.value) })} /></label>
              <button type="button" className="guided-slot-delete-btn" disabled={disabled || customSlots.length <= 1} aria-label={copy.deleteSlot(index + 1)} onClick={() => change({ customSlots: customSlots.filter((_, i) => i !== index) })}>
                <Minus size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
        <button type="button" className="guided-slot-add-btn" disabled={disabled || customSlots.length >= MAX_SETUP_MEETINGS} onClick={() => {
          const last = customSlots.at(-1);
          const nextDay = last ? new Date(Date.parse(`${last.day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10) : value.startDate;
          change({ customSlots: [...customSlots, { day: nextDay, time: last?.time ?? value.time, minutes: last?.minutes ?? value.minutes }] });
        }}>
          <Plus size={16} aria-hidden="true" />
          <span>{copy.addCustomSlot}</span>
        </button>
      </fieldset>
    )}

    {/* Dynamic SalaryRevision Pay Rate Preview */}
    <div className="guided-schedule-pay-estimate" role="region" aria-label={copy.payEstimate}>
      <div className="guided-pay-head">
        <div className="guided-pay-title"><DollarSign size={16} aria-hidden="true" /><strong>{copy.payEstimate}</strong></div>
        <span className="guided-pay-count">{copy.count(meetings.length)}</span>
      </div>
      {payEstimate ? (
        <div className="guided-pay-values">
          <span className="guided-pay-rate">{copy.payRateInfo(payEstimate.amount, payEstimate.perMinutes)}</span>
          <strong className="guided-pay-total">{copy.payEstimatedTotal(payEstimate.total)}</strong>
        </div>
      ) : (
        <p className="guided-pay-pending">{copy.payRatePending}</p>
      )}
    </div>

    <div className="guided-schedule-dates"><h4>{copy.dates}</h4>{dates.length > MAX_SETUP_MEETINGS && <p className="guided-schedule-warning" role="alert">{copy.tooMany}</p>}{!dates.length ? <p>{copy.noDates}</p> : <div className="guided-schedule-date-grid">{groups.map(group => <DateGroup key={group[0]} dates={group} meetings={meetings} planKey={planKey} teacherId={teacherId} selected={selected} onSelect={setSelection} onReport={report} copy={copy} locale={locale} disabled={disabled} />)}</div>}</div>
    {selected && <div className="guided-schedule-inspector"><h4>{dateLabel(selected, locale)}</h4>
      <div className="guided-schedule-teacher" role="status"><strong>{copy.teacher}</strong><span data-status={availability.teacher}>{!teacherId ? copy.chooseTeacher : query.isError ? copy.unavailable : copy[availability.teacher]}</span></div>
      <div className="guided-schedule-times" role="group" aria-label={copy.time}>{timeOptions.map(time => {
        const slot = setupAvailability(query.data, selected, { ...value, time }, teacherId, ready, query.isError);
        return <button type="button" key={time} disabled={disabled} aria-pressed={value.time === time} onClick={() => change({ time })} data-status={slot.teacher}><span>{time}</span><small>{query.isError ? copy.unavailable : slot.teacher === 'clear' ? copy.free : slot.teacher === 'clash' ? copy.busy : copy.checking}</small></button>;
      })}</div>
      {availability.teacher === 'clash' && <p className="guided-schedule-warning">{copy.teacherBusy}</p>}
      {query.isError && <button type="button" disabled={disabled || query.isFetching} onClick={() => void query.refetch()}>{copy.retry}</button>}
    </div>}
    <fieldset disabled={disabled} className="guided-schedule-rooms"><legend>{copy.room}</legend><div className="guided-schedule-room-grid"><button type="button" aria-pressed={!value.roomId} onClick={() => change({ roomId: '' })}>{copy.later}</button>{rooms.map(room => <button type="button" key={room.id} aria-pressed={value.roomId === room.id} onClick={() => change({ roomId: room.id })}><strong>{room.name}</strong><small>{room.branch} · {!selected || !ready ? query.isError ? copy.unavailable : copy.checking : availability.busyRoomIds.has(room.id) ? copy.busy : copy.free}</small></button>)}</div>
      {selected && ready && availability.state === 'clash' && availability.teacher === 'clear' && <div className="guided-schedule-suggestions"><strong>{copy.suggestion}</strong>{rooms.filter(room => !availability.busyRoomIds.has(room.id)).length ? <div>{rooms.filter(room => !availability.busyRoomIds.has(room.id)).map(room => <button type="button" key={room.id} onClick={() => change({ roomId: room.id })}>{room.name}</button>)}</div> : <p>{copy.noFree}</p>}</div>}
      <p>{copy.allDates}</p>
    </fieldset><p className="guided-schedule-note">{copy.timezone}</p>
  </section>;
}

