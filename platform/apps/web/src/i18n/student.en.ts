export const studentEn = {
  loading: 'Opening your space…', loadError: 'We could not load this yet.', tryAgain: 'Try again',
  explorer: 'Your explorer', nextDiscovery: 'Your next discovery', hello: (name: string) => `Hello, ${name}`,
  letsLearn: 'Let’s learn', myWorld: 'My world', myLessons: 'My lessons', explore: 'Explore',
  noLessons: 'Your teacher will open a lesson for your class soon.', makeItYours: 'Make it yours',
  onboardingTitles: ['Make your explorer', 'A face like you', 'Pick an outfit', 'Your favorite color', 'Name your world'],
  yourSpace: 'This is your space', step: (current: number, total: number) => `Step ${current} of ${total}`,
  preview: 'Your explorer preview', shape: 'Shape', bodies: ['Classic', 'Round'], skinTone: 'Skin tone',
  faces: ['Smile', 'Happy', 'Glasses'], hairs: ['Swoop', 'Spiky', 'Curly'],
  colors: ['Purple', 'Ocean', 'Berry', 'Forest', 'Sunshine'], ownColor: 'Make your own color',
  worldQuestion: 'What will you call your world?', worldPlaceholder: 'My wonder garden',
  saveFailed: 'We could not save yet. Please try again.', back: 'Back', next: 'Next', saving: 'Saving…', finish: 'Let’s explore',
};
export type StudentCopy = typeof studentEn;
