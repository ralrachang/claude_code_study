# FindMyPhone 설정 가이드

## 1. 의존성 설치

```bash
cd FindMyPhone
npm install

# iOS
cd ios && pod install && cd ..
```

## 2. Vosk 한국어 모델 설정

### 모델 다운로드
1. https://alphacephei.com/vosk/models 접속
2. `vosk-model-small-ko-0.22` 다운로드 (~50MB)
3. 압축 해제

### Android 모델 배치
```
android/app/src/main/assets/model/
  ├── am/
  ├── conf/
  ├── graph/
  └── ivector/
```

### iOS 모델 배치
1. Xcode에서 `ios/FindMyPhone.xcworkspace` 열기
2. 모델 폴더를 Xcode 프로젝트에 드래그
3. "Create folder references" 선택
4. "Copy items if needed" 체크

## 3. AlarmPackage 등록 (Android)

`android/app/src/main/java/com/findmyphone/MainApplication.kt` 수정:

```kotlin
override fun getPackages(): List<ReactPackage> =
    PackageList(this).packages.apply {
        add(AlarmPackage())  // ← 추가
    }
```

## 4. 알람 사운드 파일 (iOS)

1. `alarm.mp3` 파일 준비 (원하는 알람 소리)
2. `ios/FindMyPhone/` 폴더에 복사
3. Xcode → Target → Build Phases → Copy Bundle Resources에 추가

## 5. 빌드 및 실행

```bash
# Android
npx react-native run-android

# iOS
npx react-native run-ios
```

## 6. 권한 설정

### Android
`AndroidManifest.xml`에 이미 포함됨:
- `RECORD_AUDIO` — 마이크 접근
- `VIBRATE` — 진동
- `FOREGROUND_SERVICE` — 백그라운드 서비스
- `POST_NOTIFICATIONS` — 알림 (Android 13+)

### iOS
`Info.plist`에 이미 포함됨:
- `NSMicrophoneUsageDescription` — 마이크 설명
- `UIBackgroundModes: audio` — 백그라운드 오디오

## 앱 사용 방법

1. 앱 최초 실행 → 마이크 권한 허용
2. **목소리 등록**: "핸드폰 어딨지?"를 3번 녹음
3. 홈 화면에서 앱이 청취 시작
4. 핸드폰을 찾을 때 **"핸드폰 어딨지?"**라고 크게 말하면
5. 무음/진동 모드에서도 전화벨 수준의 알람 울림

## 주의사항

- 조용한 환경에서 등록하면 인식률이 높아집니다
- iOS에서 백그라운드 감지는 백그라운드 오디오 모드에 의존합니다
- Android의 경우 배터리 최적화 예외 설정을 권장합니다
  (설정 → 배터리 → FindMyPhone → 배터리 최적화 안 함)
