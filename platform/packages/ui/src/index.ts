/** Shared visual primitives will be exported here as the platform develops. */
export { ActionDock, DockButton, Phrases, StepHeading, TaskBrief, TaskParts } from './lessonFlow';
export type { ActionDockProps, DockButtonProps, PhrasesProps, StepHeadingProps, TaskBriefPart, TaskBriefProps, TaskPartsProps } from './lessonFlow';
export { BadgeTile, ProgressRoute } from './progress';
export type { BadgeTileProps, ProgressRouteProps, RouteStop, StopState } from './progress';
// Lantern Isles kit (PLAN_NOW sec 8): S + P1 pieces. Each piece imports its own sheet; tokens.css comes from the app.
export { IslandBadge, LessonStepper, LessonTopBar, LessonWorkspace, SaveState, SideTray, ZonePanel, useKeepInView } from './lessonShell';
export type { IslandBadgeProps, IslandName, LessonStep, LessonStepperProps, LessonTopBarProps, LessonWorkspaceProps, SaveStateProps, SaveStatus, SideTrayProps, StepState, ZonePanelProps } from './lessonShell';
export { CodeLines, VariableWatch, trackLine } from './trace';
export type { CodeLinesProps, LineTrack, VariableWatchProps, WatchedVariable } from './trace';
export { TaskCard } from './taskCard';
export type { TaskCardProps, TaskPart, TaskPartKind } from './taskCard';
export { FaceCard, StageFrame, createReaction, reactionHold, useGuideReaction } from './stage';
export type { FaceCardProps, FaceMood, GuideReaction, StageFrameProps } from './stage';
export { LessonSkeleton, OrbitalLoader, SandBoatScene, Skeleton, StageLoading, formatElapsed, toyDelay } from './loaders';
export type { LessonSkeletonProps, OrbitalLoaderProps, SandBoatSceneProps, SkeletonProps, SkeletonShape, StageLoadingProps } from './loaders';
export { DoorChoice, IslandSceneFrame, PauseMotionButton, ShowPasswordButton, SignInField } from './signIn';
export type { Door, DoorChoiceProps, IslandSceneFrameProps, PauseMotionButtonProps, SceneState, ShowPasswordButtonProps, SignInFieldProps } from './signIn';
export { createMotion, motionTokens, prefersCalm } from './motion';
export type { GsapLike, KitMotion } from './motion';
export { LookupGame, lookedIn, lookupReactHold, lookupHold, lookupSide, lookupStand, lookupSwapGuard, lookupTapHeld, lookupTimeline, lookupTiming, lookupValue } from './game';
export { MapFrame, MapStop, MapTrail, PIN_STAGE, PIN_WIDTH, PlaceCard, PlaceCardRow, SetOffBar, YouAreHere, clearMarker, coversAny, nudgeClear, shortStops, stopAlign, trailDots, useShortStops } from './map';
export type { KeepClear, MapFrameProps, MapPoint, MapSign, ShortStop, SignBox, MapStopProps, MapStopState, MapTrailProps, PlaceCardProps, PlaceCardRowProps, SetOffBarProps, TrailDot, YouAreHereProps } from './map';
export type { LookupCard, LookupCopy, LookupGameProps, LookupPhase, LookupReact, LookupRound, LookupRow, LookupSide, SpriteClip, SpriteSheet } from './game';
export { CourseCard, DetailRow, PupilRow, SectionCard, StatusBand } from './classPage';
export type { BandState, BandStep, CourseCardProps, DetailRowProps, PupilRowProps, PupilTone, SectionCardProps, StatusBandProps } from './classPage';
export { ChoiceCard, ChoiceChip, ChoiceGroup, ClashWarning, CodeField, Confirmation, DateField, formatKitDate, formatKitTime, kitTimes, MeetingList, ModeCard, NumberField, PayPreview, SelectField, StepRail, SummaryPanel, TextField, TimeField, WizardButton, WizardFrame, WizardNav } from './wizard';
export type { ChoiceCardProps, ChoiceChipProps, ChoiceGroupProps, ChoiceLayout, ClashWarningProps, CodeFieldProps, ConfirmationProps, DateFieldProps, KickerTone, MeetingListProps, MeetingRow, NumberFieldProps, SelectFieldProps, SelectOption, TextFieldProps, TimeFieldProps, ModeCardProps, PayLine, PayPreviewProps, ScheduleMode, StepRailProps, SummaryPanelProps, SummaryRow, WizardButtonProps, WizardButtonVariant, WizardFrameProps, WizardNavProps, WizardStep, WizardStepState } from './wizard';
