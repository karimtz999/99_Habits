import * as Haptics from 'expo-haptics';

/** Haptics are a nice-to-have: silently ignore failures on unsupported devices. */
function run(action: () => Promise<void>) {
  action().catch(() => {});
}

export function hapticSelect() {
  run(() => Haptics.selectionAsync());
}

export function hapticLight() {
  run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

export function hapticSuccess() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function hapticError() {
  run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
}
