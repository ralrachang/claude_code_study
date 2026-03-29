import React, {useState, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Alert,
} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';
import {RootStackParamList} from '../navigation/AppNavigator';
import {enrollmentService} from '../services/EnrollmentService';

type EnrollmentScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Enrollment'
>;

interface Props {
  navigation: EnrollmentScreenNavigationProp;
}

const TOTAL_SAMPLES = 3;

type RecordingState = 'idle' | 'recording' | 'done';

export default function EnrollmentScreen({navigation}: Props) {
  const [currentSample, setCurrentSample] = useState(0); // 0-indexed
  const [sampleStates, setSampleStates] = useState<RecordingState[]>([
    'idle',
    'idle',
    'idle',
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const recordingRef = useRef(false);

  const startPulse = () => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.4,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  };

  const stopPulse = () => {
    pulseAnim.stopAnimation();
    Animated.timing(pulseAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const handleRecord = async () => {
    if (recordingRef.current) {
      // 녹음 중이면 중단
      await stopRecording();
    } else {
      // 녹음 시작
      await startRecording();
    }
  };

  const startRecording = async () => {
    try {
      recordingRef.current = true;
      updateSampleState(currentSample, 'recording');
      startPulse();
      await enrollmentService.startRecording();

      // 최대 5초 후 자동 중단
      setTimeout(() => {
        if (recordingRef.current) {
          stopRecording();
        }
      }, 5000);
    } catch (err) {
      recordingRef.current = false;
      updateSampleState(currentSample, 'idle');
      stopPulse();
      Alert.alert('오류', '녹음을 시작할 수 없습니다. 마이크 권한을 확인해주세요.');
    }
  };

  const stopRecording = async () => {
    if (!recordingRef.current) return;
    recordingRef.current = false;
    stopPulse();

    try {
      const filePath = await enrollmentService.stopRecording();
      updateSampleState(currentSample, 'done');
      enrollmentService.addSamplePath(filePath);

      if (currentSample < TOTAL_SAMPLES - 1) {
        setCurrentSample(prev => prev + 1);
      }
    } catch {
      updateSampleState(currentSample, 'idle');
      Alert.alert('오류', '녹음 저장에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const updateSampleState = (index: number, state: RecordingState) => {
    setSampleStates(prev => {
      const next = [...prev];
      next[index] = state;
      return next;
    });
  };

  const allDone = sampleStates.every(s => s === 'done');

  const handleComplete = async () => {
    setIsProcessing(true);
    try {
      await enrollmentService.saveEnrollment();
      navigation.replace('Home');
    } catch {
      setIsProcessing(false);
      Alert.alert('오류', '등록에 실패했습니다. 다시 시도해주세요.');
    }
  };

  const isRecordingCurrent =
    sampleStates[currentSample] === 'recording';
  const isCurrentDone = sampleStates[currentSample] === 'done';
  const canRecord = !isCurrentDone && !isProcessing;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F0F23" />
      <View style={styles.content}>
        <Text style={styles.title}>목소리 등록</Text>
        <Text style={styles.subtitle}>
          아래 문장을 {TOTAL_SAMPLES}번 말해주세요
        </Text>

        <View style={styles.phraseBox}>
          <Text style={styles.phrase}>"핸드폰 어딨지?"</Text>
        </View>

        {/* 샘플 진행 표시 */}
        <View style={styles.samplesRow}>
          {sampleStates.map((state, i) => (
            <SampleDot
              key={i}
              index={i}
              state={state}
              isCurrent={i === currentSample}
            />
          ))}
        </View>

        <Text style={styles.sampleProgress}>
          {allDone
            ? '모든 샘플 녹음 완료!'
            : `${currentSample + 1} / ${TOTAL_SAMPLES} 번째 녹음`}
        </Text>

        {/* 녹음 버튼 */}
        {!allDone && (
          <Animated.View
            style={[
              styles.recordButtonOuter,
              isRecordingCurrent && {
                transform: [{scale: pulseAnim}],
                borderColor: '#FF4757',
              },
            ]}>
            <TouchableOpacity
              style={[
                styles.recordButton,
                isRecordingCurrent && styles.recordButtonActive,
              ]}
              onPress={handleRecord}
              disabled={!canRecord && !isRecordingCurrent}>
              <Text style={styles.recordIcon}>
                {isRecordingCurrent ? '⏹️' : '🎙️'}
              </Text>
              <Text style={styles.recordLabel}>
                {isRecordingCurrent ? '녹음 중단' : '녹음 시작'}
              </Text>
            </TouchableOpacity>
          </Animated.View>
        )}

        {isRecordingCurrent && (
          <Text style={styles.recordingHint}>
            말씀하신 후 버튼을 누르거나 5초 후 자동 완료됩니다
          </Text>
        )}

        {/* 등록 완료 버튼 */}
        {allDone && (
          <TouchableOpacity
            style={[styles.completeButton, isProcessing && styles.disabledButton]}
            onPress={handleComplete}
            disabled={isProcessing}>
            <Text style={styles.completeButtonText}>
              {isProcessing ? '등록 중...' : '등록 완료'}
            </Text>
          </TouchableOpacity>
        )}

        <Text style={styles.tip}>
          💡 조용한 곳에서 자연스럽게 말해주세요
        </Text>
      </View>
    </SafeAreaView>
  );
}

function SampleDot({
  index,
  state,
  isCurrent,
}: {
  index: number;
  state: RecordingState;
  isCurrent: boolean;
}) {
  const bgColor =
    state === 'done'
      ? '#2ECC71'
      : state === 'recording'
      ? '#FF4757'
      : isCurrent
      ? '#4A90E2'
      : '#1A1A35';

  return (
    <View style={[styles.dot, {backgroundColor: bgColor}]}>
      <Text style={styles.dotText}>
        {state === 'done' ? '✓' : String(index + 1)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F23',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 15,
    color: '#8892B0',
    textAlign: 'center',
  },
  phraseBox: {
    backgroundColor: '#1A1A35',
    paddingVertical: 20,
    paddingHorizontal: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#4A90E2',
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  phrase: {
    fontSize: 22,
    fontWeight: '700',
    color: '#4A90E2',
    textAlign: 'center',
  },
  samplesRow: {
    flexDirection: 'row',
    gap: 16,
  },
  dot: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dotText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
  },
  sampleProgress: {
    fontSize: 14,
    color: '#CCD6F6',
  },
  recordButtonOuter: {
    borderWidth: 3,
    borderColor: '#4A90E2',
    borderRadius: 60,
    padding: 4,
  },
  recordButton: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#1A1A35',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  recordButtonActive: {
    backgroundColor: '#2D0B0B',
  },
  recordIcon: {
    fontSize: 32,
  },
  recordLabel: {
    fontSize: 11,
    color: '#CCD6F6',
  },
  recordingHint: {
    fontSize: 12,
    color: '#FF4757',
    textAlign: 'center',
  },
  completeButton: {
    backgroundColor: '#2ECC71',
    paddingVertical: 16,
    paddingHorizontal: 48,
    borderRadius: 30,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  disabledButton: {
    opacity: 0.5,
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  tip: {
    fontSize: 13,
    color: '#8892B0',
    textAlign: 'center',
  },
});
