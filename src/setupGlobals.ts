import { isRunningInExpoGo } from 'expo';
import { NativeModules, Platform, TurboModuleRegistry } from 'react-native';

export function isLiveKitNativeAvailable(): boolean {
  if (Platform.OS === 'web') return false;
  try {
    if (isRunningInExpoGo()) return false;
    const hasTurbo =
      typeof TurboModuleRegistry?.get === 'function' &&
      Boolean(TurboModuleRegistry.get('WebRTCModule'));
    const hasLegacy = Boolean((NativeModules as Record<string, unknown>)?.WebRTCModule);
    return hasTurbo || hasLegacy;
  } catch {
    return false;
  }
}

if (isLiveKitNativeAvailable()) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { registerGlobals } = require('@livekit/react-native');
    registerGlobals();
  } catch {
    // Ignore when running in an environment without WebRTC native binaries
  }
}
