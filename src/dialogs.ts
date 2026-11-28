import { ActionSheetIOS, Alert, Platform } from 'react-native';

const isWeb = Platform.OS === 'web';

/** Shows a simple message. Alert.alert does nothing in the browser, so use window.alert there. */
export function notify(title: string, message?: string) {
  if (isWeb) window.alert(message ? `${title}\n\n${message}` : title);
  else Alert.alert(title, message);
}

/** iOS: native action sheet. Web: there's no camera sheet, so go straight to the file picker. */
export function chooseImageSource(title: string, onChoose: (source: 'camera' | 'library') => void) {
  if (isWeb) return onChoose('library');
  ActionSheetIOS.showActionSheetWithOptions(
    { title, options: ['Cancel', 'Take Photo', 'Choose from Library'], cancelButtonIndex: 0 },
    (i) => {
      if (i === 1) onChoose('camera');
      if (i === 2) onChoose('library');
    },
  );
}

/** iOS: destructive action sheet. Web: confirm() dialog. */
export function confirmDestructive(question: string, actionLabel: string, onConfirm: () => void) {
  if (isWeb) {
    if (window.confirm(question)) onConfirm();
    return;
  }
  ActionSheetIOS.showActionSheetWithOptions(
    { title: question, options: ['Cancel', actionLabel], cancelButtonIndex: 0, destructiveButtonIndex: 1 },
    (i) => i === 1 && onConfirm(),
  );
}

export function confirmRemove(onConfirm: () => void) {
  confirmDestructive('Remove this item from your closet?', 'Remove from Closet', onConfirm);
}
