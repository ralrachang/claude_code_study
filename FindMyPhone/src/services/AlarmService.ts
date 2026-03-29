/**
 * AlarmService — 무음/진동 모드 우회 알람 서비스
 *
 * Android: AudioManager.STREAM_ALARM 사용
 *   → 무음/진동 모드와 무관하게 최대 볼륨으로 알람 재생
 *
 * iOS: AVAudioSession.Category.playback 사용
 *   → 무음 스위치(Ring/Silent switch)를 무시하고 재생
 *
 * 네이티브 모듈은 AlarmModule.kt(Android) / AlarmModule.swift(iOS) 참고
 */

import {NativeModules, Platform} from 'react-native';

interface AlarmModuleInterface {
  startAlarm(): void;
  stopAlarm(): void;
}

class AlarmService {
  private get module(): AlarmModuleInterface | null {
    const mod = NativeModules.AlarmModule as AlarmModuleInterface | undefined;
    if (!mod) {
      console.warn('[AlarmService] AlarmModule 네이티브 모듈을 찾을 수 없습니다.');
      return null;
    }
    return mod;
  }

  /** 알람 시작 (무음/진동 모드 우회) */
  start(): void {
    try {
      this.module?.startAlarm();
      console.log(`[AlarmService] 알람 시작 (${Platform.OS})`);
    } catch (err) {
      console.error('[AlarmService] 알람 시작 실패:', err);
    }
  }

  /** 알람 중단 */
  stop(): void {
    try {
      this.module?.stopAlarm();
      console.log('[AlarmService] 알람 중단');
    } catch (err) {
      console.error('[AlarmService] 알람 중단 실패:', err);
    }
  }
}

export const alarmService = new AlarmService();
