// Sign-in kit (S): the two doors (Student | Parent, teacher or admin), the labelled field with its own error line,
// the password field with a show button, and the pause button for the moving island scene.
// Every word comes in as a prop and every picture as a node; the kit holds no copy and no icon set.
import { Fragment, forwardRef } from 'react';
import type { InputHTMLAttributes, ReactNode } from 'react';
import './sign-in.css';

export interface Door { id: string; title: ReactNode; hint?: ReactNode; icon?: ReactNode }
export interface DoorChoiceProps {
  /** The group's name ("Who is signing in?"). */
  legend: ReactNode;
  doors: readonly Door[];
  /** The door that is open now. */
  current: string;
  onSelect: (id: string) => void;
  /** One line under the doors that says what the open door asks for; it changes with the choice. */
  note?: ReactNode;
  /** 'tiles' = two big doors (default); 'pills' = one row of rounded pills, as on the sign-in card (login-old). */
  look?: 'tiles' | 'pills';
  /** Keep the legend for screen readers only (the pills sit right under the heading that already asks). */
  legendHidden?: boolean;
}
/** Thai has no spaces between words, so a narrow door could break "ผู้ดูแล" in the middle. A text title breaks
 *  only at its spaces: each space-separated phrase stays whole on one line. */
function phrases(title: ReactNode): ReactNode {
  if (typeof title !== 'string' || !title.includes(' ')) return title;
  return title.split(' ').map((phrase, index, all) => <Fragment key={index}><span className="kit-door-phrase">{phrase}</span>{index < all.length - 1 ? ' ' : null}</Fragment>);
}
/** Two big doors: full width on a phone, side by side from 768 px. The open door is pressed, grows a little,
 *  and the note under them says what it asks for, so the child always knows what the choice did. */
export function DoorChoice({ legend, doors, current, onSelect, note, look = 'tiles', legendHidden = false }: DoorChoiceProps) {
  return <fieldset className="kit-doors" data-look={look}>
    <legend className={legendHidden ? 'kit-doors-legend kit-sr-only' : 'kit-doors-legend'}>{legend}</legend>
    <div className="kit-doors-row">
      {doors.map(door => <button type="button" className="kit-door" aria-pressed={door.id === current} onClick={() => onSelect(door.id)} key={door.id}>
        {door.icon && <span className="kit-door-icon" aria-hidden="true">{door.icon}</span>}
        <span className="kit-door-title">{phrases(door.title)}</span>
        {door.hint && <span className="kit-door-hint">{door.hint}</span>}
      </button>)}
    </div>
    {/* One live region that stays mounted: a remounted region can drop its announcement. */}
    {note && <p className="kit-doors-note" aria-live="polite">{note}</p>}
  </fieldset>;
}

export interface SignInFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  id: string;
  label: ReactNode;
  /** Shown under the box before anything is typed. */
  hint?: ReactNode;
  /** Shown under the box, read out at once, and the box is marked wrong. */
  error?: ReactNode;
  /** Something inside the right end of the box (the show-password button). */
  end?: ReactNode;
  /** This box never has a note of its own (its error is read from another box), so no empty line is kept under it. */
  noNote?: boolean;
}
/** A 48 px box with its label above it and one note line under it: the error when there is one, else the hint.
 *  The note line keeps its space, so an error never moves the form. */
export const SignInField = forwardRef<HTMLInputElement, SignInFieldProps>(function SignInField({ id, label, hint, error, end, noNote = false, className, ...input }, ref) {
  const note = noNote ? undefined : error ?? hint;
  return <div className="kit-field" data-invalid={error ? '' : undefined}>
    <label className="kit-field-label" htmlFor={id}>{label}</label>
    <div className="kit-field-box">
      <input ref={ref} id={id} className={className ? `kit-field-input ${className}` : 'kit-field-input'} aria-invalid={error ? true : undefined} aria-describedby={note ? `${id}-note` : undefined} {...input} />
      {end && <span className="kit-field-end">{end}</span>}
    </div>
    {!noNote && <p className="kit-field-note" id={`${id}-note`} role={error ? 'alert' : undefined} key={error ? 'error' : 'hint'}>{note}</p>}
  </div>;
});

export interface ShowPasswordButtonProps {
  shown: boolean;
  /** One fixed name ("Show password"); the pressed state says whether it shows. */
  label: string;
  icon: ReactNode;
  onToggle: () => void;
}
/** A 48 px toggle inside the password box. Its name never changes; aria-pressed and the icon carry the state. */
export function ShowPasswordButton({ shown, label, icon, onToggle }: ShowPasswordButtonProps) {
  return <button type="button" className="kit-show" aria-label={label} aria-pressed={shown} onClick={onToggle}>
    <span aria-hidden="true">{icon}</span>
  </button>;
}

export interface PauseMotionButtonProps {
  /** True while motion is paused (the app's one motion store, html[data-motion=calm]). */
  paused: boolean;
  /** One fixed name ("Pause motion" / "หยุดภาพเคลื่อนไหว"); aria-pressed and the switch say whether it is on. */
  label: string;
  onToggle: () => void;
}
export type SceneState = 'loading' | 'live' | 'paused' | 'still';
export interface IslandSceneFrameProps {
  /** The scene's name for a screen reader ("The boat sails to the island"). */
  label: string;
  state: SceneState;
  /** The moving scene (3D or SVG). Not drawn while it is still. */
  scene?: ReactNode;
  /** The picture shown while it loads and when the device asks for calm motion; keeps the same space. */
  still: ReactNode;
  /** Corner controls (the pause button, the sound toggle). */
  controls?: ReactNode;
  /** The sign-in card that sits over the scene. */
  children?: ReactNode;
  /** A layer that fills its positioned parent (the page owns the layout): no own height, no paper behind, and the
   *  scene keeps its own size and place inside, so a page can still put the island beside its form. */
  layer?: boolean;
}
/** The sign-in backdrop. The still picture holds the space so the card never jumps when the scene arrives. */
export function IslandSceneFrame({ label, state, scene, still, controls, children, layer = false }: IslandSceneFrameProps) {
  const showScene = state === 'live' || state === 'paused';
  return <div className="kit-scene" data-state={state} data-layer={layer ? '' : undefined}>
    <div className="kit-scene-art" role="img" aria-label={label}>
      <div className="kit-scene-still">{still}</div>
      {showScene && <div className="kit-scene-live">{scene}</div>}
      <svg className="kit-scene-grain" aria-hidden="true" focusable="false"><filter id="kit-grain"><feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="2" stitchTiles="stitch" /></filter><rect width="100%" height="100%" filter="url(#kit-grain)" /></svg>
    </div>
    {controls && <div className="kit-scene-controls">{controls}</div>}
    {children && <div className="kit-scene-card">{children}</div>}
  </div>;
}

/** WCAG 2.2.2: anything that moves for more than five seconds gets a visible pause. A switch with a squish
 *  (03 #12 Elastic Toggle Squeeze, React Bits SquishSwitch idea), rebuilt in CSS. */
export function PauseMotionButton({ paused, label, onToggle }: PauseMotionButtonProps) {
  return <button type="button" className="kit-pause" aria-pressed={paused} onClick={onToggle}>
    <span className="kit-pause-track" aria-hidden="true"><span className="kit-pause-thumb" /></span>
    <span>{label}</span>
  </button>;
}
