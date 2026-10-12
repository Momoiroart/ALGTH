import { ArrowRight, Compass } from 'lucide-react';
import type { StudentCopy } from '../../../i18n/student.en';
import { RevisedFriendArt } from '../../auth/journey/RevisedFriendArt';
import { LearnerLink } from '../LearnerLink';
import { lessonLink, nextLesson, type MapLesson } from '../courseMapModel';
import { getCompanionProgress } from './companionProgress';
import { companionStoryArt, moduleNarrativeKey, moduleStoryArt } from './storyArt';

export function ModuleStory({ lessons, classId, locale, t, kind }: {
  lessons: MapLesson[]; classId: string; locale: string; t: StudentCopy; kind: (courseId: string) => string | undefined;
}) {
  const moduleId = lessons[0]?.moduleId ?? '';
  const slugs = lessons.map(lesson => lesson.slug);
  const copy = t.moduleStories[moduleNarrativeKey(moduleId, slugs)];
  const art = moduleStoryArt(moduleId, slugs);
  const progress = getCompanionProgress({ moduleId, lessons });
  const next = nextLesson(lessons);
  const destination = next ?? lessons.find(lesson => lesson.state !== 'locked');
  const started = lessons.some(lesson => ['current', 'completed', 'mastered'].includes(lesson.state));
  return <header className="module-story" data-scene={progress.scene} data-form={progress.form}>
    <div className="module-story-illustration" aria-hidden="true">{art ? <img src={art} alt="" width={1200} height={900} fetchPriority="high"/> : <Compass size={100} strokeWidth={1}/>}</div>
    <div className="module-story-copy">
      <h3>{copy.title}</h3>
      <p>{copy.story}</p>
      <p className="module-story-purpose"><strong>{t.storyMission}:</strong> {copy.purpose}</p>
      {progress.eligible && <div className="companion-growth" data-form={progress.form}>
        <div className="companion-growth-friends">{progress.companions.map(friend => <figure key={friend}>
          {companionStoryArt(friend, progress.form) ? <img src={companionStoryArt(friend, progress.form)} width={128} height={128} alt=""/> : <RevisedFriendArt friend={friend}/>}
          <figcaption>{t.companionNames[friend]}</figcaption>
        </figure>)}</div>
        <div><p>{progress.form === 'evolved' ? t.companionEvolved : t.companionGrowth}</p><span>{t.companionProgress(progress.completed, progress.total)}</span></div>
      </div>}
      {destination ? <LearnerLink className="module-story-start" data-next={!!next || undefined} lessonKind={kind(destination.courseId)} to={lessonLink(destination.id, classId)}>
        {next ? started ? t.storyContinue : t.storyStart : t.storyReview}<ArrowRight size={19} aria-hidden="true"/>
      </LearnerLink> : <p className="module-story-waiting">{t.nextWaiting}</p>}
      {destination && <span className="module-story-next">{destination.title[locale] || destination.title.en || destination.slug}</span>}
    </div>
  </header>;
}
