/**
 * VoskService — 오프라인 한국어 키워드 감지 서비스
 *
 * 사용 모델: vosk-model-small-ko-0.22 (~50MB)
 * 다운로드: https://alphacephei.com/vosk/models
 *
 * 모델 배치 위치:
 *   - Android: android/app/src/main/assets/model/
 *   - iOS: Xcode 프로젝트에 번들 리소스로 추가 후 경로 지정
 *
 * react-native-vosk 설치:
 *   npm install react-native-vosk
 *   (Android: 자동 링크, iOS: pod install)
 */

import {NativeModules, NativeEventEmitter, Platform} from 'react-native';

// react-native-vosk 타입 선언
interface VoskModule {
  loadModel(path: string): Promise<void>;
  start(grammar: string): void;
  stop(): void;
}

// TARGET_KEYWORD: Vosk에서 인식할 키워드 (한국어 로마자 근사값도 허용)
const TARGET_KEYWORDS = ['핸드폰 어딨지', '핸드폰 어디 있지', '핸드폰어딨지'];
// Android assets 경로 (react-native-vosk 컨벤션)
const MODEL_PATH_ANDROID = 'model';
// iOS bundle resource 경로
const MODEL_PATH_IOS = 'model';

class VoskService {
  private initialized = false;
  private listening = false;
  private keywordCallback: (() => void) | null = null;
  private eventEmitter: NativeEventEmitter | null = null;
  private resultSubscription: ReturnType<
    NativeEventEmitter['addListener']
  > | null = null;

  async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      const VoskModule = NativeModules.RNVosk as VoskModule | undefined;
      if (!VoskModule) {
        console.warn('react-native-vosk 모듈을 찾을 수 없습니다.');
        return;
      }

      const modelPath =
        Platform.OS === 'android' ? MODEL_PATH_ANDROID : MODEL_PATH_IOS;

      await VoskModule.loadModel(modelPath);

      // 이벤트 에미터 설정
      this.eventEmitter = new NativeEventEmitter(
        NativeModules.RNVosk,
      );

      this.initialized = true;
      console.log('[VoskService] 모델 로드 완료');
    } catch (err) {
      console.error('[VoskService] 초기화 실패:', err);
      throw err;
    }
  }

  startListening(onKeywordDetected: () => void): void {
    if (this.listening) return;

    const VoskModule = NativeModules.RNVosk as VoskModule | undefined;
    if (!VoskModule || !this.eventEmitter) {
      console.warn('[VoskService] 모듈이 초기화되지 않았습니다.');
      return;
    }

    this.keywordCallback = onKeywordDetected;
    this.listening = true;

    // 인식 결과 이벤트 리스너 등록
    // react-native-vosk는 'onResult' 이벤트로 최종 결과를 전달
    this.resultSubscription = this.eventEmitter.addListener(
      'onResult',
      (data: {text: string}) => {
        this.handleResult(data.text);
      },
    );

    // 부분 인식 결과도 처리 (더 빠른 감지)
    this.eventEmitter.addListener(
      'onPartialResult',
      (data: {text: string}) => {
        this.handleResult(data.text);
      },
    );

    // grammar: 인식할 단어/구문 목록 (JSON 문자열)
    // '[unk]'는 목록 외 발화를 처리하기 위한 특수 토큰
    const grammar = JSON.stringify([...TARGET_KEYWORDS, '[unk]']);
    VoskModule.start(grammar);

    console.log('[VoskService] 청취 시작');
  }

  stopListening(): void {
    if (!this.listening) return;

    const VoskModule = NativeModules.RNVosk as VoskModule | undefined;
    VoskModule?.stop();

    this.resultSubscription?.remove();
    this.resultSubscription = null;
    this.keywordCallback = null;
    this.listening = false;

    console.log('[VoskService] 청취 중단');
  }

  private handleResult(text: string): void {
    if (!text || !this.keywordCallback) return;

    const normalized = text.trim().toLowerCase();
    const isMatch = TARGET_KEYWORDS.some(kw =>
      normalized.includes(kw.toLowerCase()),
    );

    if (isMatch) {
      console.log('[VoskService] 키워드 감지됨:', text);
      this.keywordCallback();
    }
  }

  isListening(): boolean {
    return this.listening;
  }
}

export const voskService = new VoskService();
