// Permission tests need the hosted Supabase project, so they run apart from `npm test`.
module.exports = {
  preset: 'jest-expo/node',
  testMatch: ['<rootDir>/supabase/tests/**/*.test.ts'],
  testTimeout: 30000,
};
