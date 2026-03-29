package com.findmyphone

import android.content.Context
import android.media.AudioManager
import android.media.MediaPlayer
import android.media.RingtoneManager
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * AlarmModule — 무음/진동 모드를 우회하는 알람 네이티브 모듈
 *
 * AudioManager.STREAM_ALARM을 사용하면 Android의 무음(Silent) 및
 * 진동(Vibrate) 모드에 관계없이 알람 채널 볼륨으로 소리가 재생됩니다.
 *
 * 등록: MainApplication.kt의 getPackages()에 AlarmPackage() 추가 필요
 */
class AlarmModule(private val reactContext: ReactApplicationContext) :
    ReactContextBaseJavaModule(reactContext) {

    private var mediaPlayer: MediaPlayer? = null
    private var originalAlarmVolume: Int = -1

    override fun getName(): String = "AlarmModule"

    /**
     * 알람 시작
     * - STREAM_ALARM 채널을 최대 볼륨으로 설정
     * - 시스템 기본 알람 소리 재생 (루프)
     * - 진동 패턴 시작
     */
    @ReactMethod
    fun startAlarm() {
        val audioManager =
            reactContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager

        // 현재 알람 볼륨 저장 (복원용)
        originalAlarmVolume =
            audioManager.getStreamVolume(AudioManager.STREAM_ALARM)

        // 알람 스트림을 최대 볼륨으로 설정
        // FLAG_PLAY_SOUND: 변경 시 비프음 없이 조용히 변경
        val maxVolume = audioManager.getStreamMaxVolume(AudioManager.STREAM_ALARM)
        audioManager.setStreamVolume(
            AudioManager.STREAM_ALARM,
            maxVolume,
            AudioManager.FLAG_PLAY_SOUND,
        )

        // 시스템 기본 알람 URI 가져오기
        val alarmUri = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)

        // MediaPlayer로 알람 재생
        mediaPlayer?.release()
        mediaPlayer = MediaPlayer().apply {
            @Suppress("DEPRECATION")
            setAudioStreamType(AudioManager.STREAM_ALARM)
            setDataSource(reactContext, alarmUri)
            isLooping = true
            prepare()
            start()
        }

        // 진동 시작 (패턴: 0ms 대기 → 500ms 진동 → 200ms 중단 반복)
        startVibration()
    }

    /**
     * 알람 중단
     * - 재생 중단 및 리소스 해제
     * - 볼륨 복원
     * - 진동 중단
     */
    @ReactMethod
    fun stopAlarm() {
        mediaPlayer?.apply {
            if (isPlaying) stop()
            release()
        }
        mediaPlayer = null

        // 원래 볼륨으로 복원
        if (originalAlarmVolume >= 0) {
            val audioManager =
                reactContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            audioManager.setStreamVolume(
                AudioManager.STREAM_ALARM,
                originalAlarmVolume,
                0,
            )
            originalAlarmVolume = -1
        }

        stopVibration()
    }

    private fun startVibration() {
        val pattern = longArrayOf(0, 500, 200, 500, 200, 500)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager =
                reactContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            val vibrator = vibratorManager.defaultVibrator
            vibrator.vibrate(
                VibrationEffect.createWaveform(pattern, /* repeat= */ 0),
            )
        } else {
            @Suppress("DEPRECATION")
            val vibrator =
                reactContext.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(
                    VibrationEffect.createWaveform(pattern, /* repeat= */ 0),
                )
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(pattern, /* repeat= */ 0)
            }
        }
    }

    private fun stopVibration() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val vibratorManager =
                reactContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as VibratorManager
            vibratorManager.defaultVibrator.cancel()
        } else {
            @Suppress("DEPRECATION")
            val vibrator =
                reactContext.getSystemService(Context.VIBRATOR_SERVICE) as Vibrator
            vibrator.cancel()
        }
    }
}
