const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Intercept module resolution to route react-native-track-player to our web mock on Web platform
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (platform === 'web' && moduleName === 'react-native-track-player') {
    return {
      type: 'sourceFile',
      filePath: path.resolve(__dirname, 'src/mocks/react-native-track-player.web.js'),
    };
  }
  
  // Fall back to default Metro resolver
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
