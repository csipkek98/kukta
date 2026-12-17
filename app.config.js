// Single source of truth for the app version is package.json ("1.71.3-SNAPSHOT").
// The build uses it without the -SNAPSHOT suffix; the APK workflow bumps the
// patch number afterwards (see scripts/bump-version.mjs).
const pkg = require('./package.json');

module.exports = ({ config }) => ({
  ...config,
  version: pkg.version.replace(/-SNAPSHOT$/, ''),
});
