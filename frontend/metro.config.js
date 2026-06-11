const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Expo SDK 54 enables experimentalImportSupport (ESM live bindings) by default.
// This breaks Firebase's internal component registration system and causes:
// "Component auth has not been registered yet"
// Disable it to restore compatibility with Firebase v10.
config.transformer = {
  ...config.transformer,
  experimentalImportSupport: false,
};

module.exports = config;
