import {Platform, Alert, Linking} from 'react-native';
import {
  check,
  request,
  PERMISSIONS,
  RESULTS,
  Permission,
} from 'react-native-permissions';

/** 마이크 권한 요청 → 승인 여부 반환 */
export async function requestMicrophonePermission(): Promise<boolean> {
  const permission: Permission =
    Platform.OS === 'ios'
      ? PERMISSIONS.IOS.MICROPHONE
      : PERMISSIONS.ANDROID.RECORD_AUDIO;

  const status = await check(permission);

  if (status === RESULTS.GRANTED) {
    return true;
  }

  if (status === RESULTS.DENIED) {
    const result = await request(permission);
    return result === RESULTS.GRANTED;
  }

  if (status === RESULTS.BLOCKED) {
    Alert.alert(
      '마이크 권한 필요',
      '음성 감지를 위해 마이크 권한이 필요합니다. 설정에서 권한을 허용해주세요.',
      [
        {text: '취소', style: 'cancel'},
        {
          text: '설정으로 이동',
          onPress: () => Linking.openSettings(),
        },
      ],
    );
    return false;
  }

  return false;
}

/** Android 알림 권한 요청 (API 33+) */
export async function requestNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;

  // Android 13 미만은 권한 불필요
  if (Platform.Version < 33) return true;

  const status = await check(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
  if (status === RESULTS.GRANTED) return true;

  const result = await request(PERMISSIONS.ANDROID.POST_NOTIFICATIONS);
  return result === RESULTS.GRANTED;
}
