// Single source of truth for the app version is package.json ("x.y.z-SNAPSHOT").
// A build uses it without the -SNAPSHOT suffix. Only the web deploy bumps the patch
// number (CI "bump" job, see scripts/bump-version.mjs); the APK workflow just builds
// the current version, so an APK's version tells which deploy it was built from.
const pkg = require('./package.json');

module.exports = ({ config }) => ({
  ...config,
  version: pkg.version.replace(/-SNAPSHOT$/, ''),
  // The unstripped version; the dev server shows it so a -SNAPSHOT is recognisable.
  extra: { ...config.extra, fullVersion: pkg.version },
});
