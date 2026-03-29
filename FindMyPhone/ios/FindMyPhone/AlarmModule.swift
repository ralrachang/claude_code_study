import AVFoundation
import AudioToolbox

/**
 * AlarmModule (iOS) — 무음 스위치를 우회하는 알람 네이티브 모듈
 *
 * AVAudioSession.Category.playback 카테고리를 사용하면
 * iOS의 무음 스위치(Ring/Silent switch)가 활성화되어 있어도
 * 소리가 재생됩니다. (음악 앱, 동영상 앱과 동일한 동작)
 *
 * 알람 사운드 파일: ios/FindMyPhone/alarm.mp3
 * (Xcode에서 번들 리소스로 추가 필요)
 */
@objc(AlarmModule)
class AlarmModule: NSObject {

    private var audioPlayer: AVAudioPlayer?

    /**
     * 알람 시작
     * - AVAudioSession을 .playback 카테고리로 설정 (무음 스위치 무시)
     * - alarm.mp3를 최대 볼륨으로 루프 재생
     */
    @objc
    func startAlarm() {
        DispatchQueue.main.async {
            do {
                // 무음 스위치 우회를 위한 오디오 세션 설정
                let session = AVAudioSession.sharedInstance()
                try session.setCategory(
                    .playback,
                    mode: .default,
                    options: [.defaultToSpeaker]
                )
                try session.setActive(true)

                // 번들에서 alarm.mp3 로드
                guard let soundURL = Bundle.main.url(
                    forResource: "alarm",
                    withExtension: "mp3"
                ) else {
                    // alarm.mp3가 없으면 시스템 알람 진동으로 대체
                    AudioServicesPlaySystemSound(kSystemSoundID_Vibrate)
                    print("[AlarmModule] alarm.mp3 파일을 찾을 수 없습니다.")
                    return
                }

                self.audioPlayer = try AVAudioPlayer(contentsOf: soundURL)
                self.audioPlayer?.volume = 1.0
                self.audioPlayer?.numberOfLoops = -1 // 무한 반복
                self.audioPlayer?.play()

                print("[AlarmModule] 알람 시작")
            } catch {
                print("[AlarmModule] 알람 시작 실패: \(error.localizedDescription)")
            }
        }
    }

    /**
     * 알람 중단
     * - 재생 중단
     * - 오디오 세션 비활성화
     */
    @objc
    func stopAlarm() {
        DispatchQueue.main.async {
            self.audioPlayer?.stop()
            self.audioPlayer = nil

            do {
                try AVAudioSession.sharedInstance().setActive(
                    false,
                    options: .notifyOthersOnDeactivation
                )
                print("[AlarmModule] 알람 중단")
            } catch {
                print("[AlarmModule] 오디오 세션 비활성화 실패: \(error.localizedDescription)")
            }
        }
    }

    // React Native 브리지에서 메인 큐를 요구하지 않음
    @objc
    static func requiresMainQueueSetup() -> Bool {
        return false
    }
}
