/**
 * EnrollmentService — 사용자 목소리 등록 및 관리 서비스
 *
 * 등록 과정:
 * 1. 사용자가 "핸드폰 어딨지?"를 3번 녹음
 * 2. 각 녹음 파일 경로를 저장
 * 3. AsyncStorage에 등록 완료 플래그 저장
 *
 * 등록된 목소리는 Vosk 키워드 감지 보완용으로 사용됩니다.
 * (향후 화자 검증에 활용 가능)
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import AudioRecorderPlayer from 'react-native-audio-recorder-player';
import {Platform} from 'react-native';
import RNFS from 'react-native-fs';

const STORAGE_KEY_COMPLETE = 'enrollment_complete';
const STORAGE_KEY_SAMPLES = 'enrollment_samples';

class EnrollmentService {
  private recorder = new AudioRecorderPlayer();
  private samplePaths: string[] = [];
  private isRecording = false;
  private sampleIndex = 0;

  /** 녹음 시작 */
  async startRecording(): Promise<void> {
    if (this.isRecording) return;

    const filename = `enrollment_${this.sampleIndex}_${Date.now()}.m4a`;
    const path =
      Platform.OS === 'android'
        ? `${RNFS.CachesDirectoryPath}/${filename}`
        : `${RNFS.DocumentDirectoryPath}/${filename}`;

    await this.recorder.startRecorder(path, {
      AVEncoderAudioQualityKeyIOS: 'high',
      AVNumberOfChannelsKeyIOS: 1,
      AVFormatIDKeyIOS: 'aac',
      AudioEncoderAndroid: 'aac',
      AudioSamplingRateAndroid: 44100,
      AudioChannelsAndroid: 1,
      AudioEncodingBitRateAndroid: 128000,
    });

    this.isRecording = true;
  }

  /** 녹음 중단 → 파일 경로 반환 */
  async stopRecording(): Promise<string> {
    if (!this.isRecording) throw new Error('녹음 중이 아닙니다.');

    const path = await this.recorder.stopRecorder();
    this.isRecording = false;
    this.sampleIndex++;

    if (!path) throw new Error('녹음 파일 경로를 가져올 수 없습니다.');
    return path;
  }

  /** 샘플 경로 임시 저장 */
  addSamplePath(path: string): void {
    this.samplePaths.push(path);
  }

  /** 등록 완료 저장 */
  async saveEnrollment(): Promise<void> {
    if (this.samplePaths.length === 0) {
      throw new Error('저장할 샘플이 없습니다.');
    }

    await AsyncStorage.multiSet([
      [STORAGE_KEY_COMPLETE, 'true'],
      [STORAGE_KEY_SAMPLES, JSON.stringify(this.samplePaths)],
    ]);

    // 메모리 초기화
    this.samplePaths = [];
    this.sampleIndex = 0;
  }

  /** 등록 여부 확인 */
  async isEnrolled(): Promise<boolean> {
    const value = await AsyncStorage.getItem(STORAGE_KEY_COMPLETE);
    return value === 'true';
  }

  /** 등록 데이터 초기화 (재등록용) */
  async clearEnrollment(): Promise<void> {
    // 저장된 파일 삭제
    try {
      const stored = await AsyncStorage.getItem(STORAGE_KEY_SAMPLES);
      if (stored) {
        const paths: string[] = JSON.parse(stored);
        for (const p of paths) {
          if (await RNFS.exists(p)) {
            await RNFS.unlink(p);
          }
        }
      }
    } catch {
      // 파일 삭제 실패는 무시
    }

    await AsyncStorage.multiRemove([STORAGE_KEY_COMPLETE, STORAGE_KEY_SAMPLES]);
    this.samplePaths = [];
    this.sampleIndex = 0;
  }

  /** 저장된 샘플 경로 조회 */
  async getSamplePaths(): Promise<string[]> {
    const stored = await AsyncStorage.getItem(STORAGE_KEY_SAMPLES);
    if (!stored) return [];
    return JSON.parse(stored) as string[];
  }
}

export const enrollmentService = new EnrollmentService();
