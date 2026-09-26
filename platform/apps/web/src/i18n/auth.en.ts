export const authEn = {
  login: 'Welcome back', intro: 'Your next discovery starts here.', student: 'Student', adult: 'Parent, teacher or admin',
  username: 'Username', email: 'Email', password: 'Password', show: 'Show password', hide: 'Hide password', signIn: 'Sign in', signingIn: 'Signing in…',
  accountHelp: 'Ask your teacher if you need an account or forgot your password.', adultHelp: 'Use the account provided by your school.',
  loading: 'Opening your learning space…', retry: 'Try again', signOut: 'Sign out', accessTitle: 'This space is not available', accessBody: 'Your account does not have this role. Choose one of your available spaces.',
  frozenTitle: 'Your account is paused', frozenBody: 'Please ask your school for help. Your work has not been removed.',
  setupTitle: 'Your account is not available yet', setupBody: 'Please ask your school to check your account and access.',
  firstTitle: 'Make this password yours', firstBody: 'Choose a password you can remember. Keep it private.', newPassword: 'Your new password', confirm: 'Type it again', savePassword: 'Save my password', saving: 'Saving…',
  passwordHint: 'Use at least 6 characters. A few words together can help.', mismatch: 'The two passwords do not match yet.', short: 'Use at least 6 characters.',
  invalid: 'That sign-in did not work. Check your username or email and password.', network: 'We could not connect. Please try again.', failed: 'Something went wrong. Please try again.', passwordPending: 'Your password change has not been confirmed. Please try again.',
  switchRole: 'Your spaces', roles: { student: 'My learning', parent: 'My family', teacher: 'Teaching', admin: 'School admin' },
  theme: 'Your colors', themeHint: 'Choose a color for your learning space.', saveTheme: 'Save colors', saved: 'Saved', color: 'Favorite color', mode: 'Appearance', light: 'Light', dark: 'Dark', system: 'Match my device', purple: 'Purple', ocean: 'Ocean', berry: 'Berry', forest: 'Forest',
  strength: ['Add a few more characters', 'A good start', 'Longer and easier to remember'],
} as const;
