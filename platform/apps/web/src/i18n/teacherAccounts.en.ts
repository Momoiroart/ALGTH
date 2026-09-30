export const teacherAccountsEn = {
  title: 'Create a teacher account', name: 'Teacher name', email: 'Teacher email', create: 'Create teacher',
  help: 'New accounts only. An existing email will not be changed. Share the initial password privately; no email is sent.',
  creating: 'Creating teacher…', created: 'Teacher account created', initialPassword: 'Initial password',
  cardHelp: 'Sign in with “Parent, teacher or admin”. Save these details before clearing them. This initial password remains valid until the teacher changes it.',
  clear: 'Clear login details', print: 'Print card', failed: 'Could not create this teacher. Check the email, your admin access and whether the account already exists.',
  cleanup: 'Account setup needs administrator investigation. Do not retry until the incomplete account has been checked.',
};
export type TeacherAccountsCopy = { [K in keyof typeof teacherAccountsEn]: string };
