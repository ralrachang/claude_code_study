import React, {useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Animated,
  Vibration,
} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';
import {RootStackParamList} from '../navigation/AppNavigator';
import {alarmService} from '../services/AlarmService';

type AlarmScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Alarm'
>;

interface Props {
  navigation: AlarmScreenNavigationProp;
}

// 진동 패턴: 500ms 진동, 200ms 대기, 반복
const VIBRATION_PATTERN = [0, 500, 200, 500, 200, 500];

export default function AlarmScreen({navigation}: Props) {
  const flashAnim = useRef(new Animated.Value(1)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;

  useEffect(() => {
    alarmService.start();
    startAnimations();
    startVibration();

    return () => {
      alarmService.stop();
      Vibration.cancel();
    };
  }, []);

  const startAnimations = () => {
    // 배경 깜빡임
    Animated.loop(
      Animated.sequence([
        Animated.timing(flashAnim, {
          toValue: 0.6,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(flashAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ]),
    ).start();

    // 아이콘 등장 애니메이션
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 50,
      friction: 6,
      useNativeDriver: true,
    }).start();
  };

  const startVibration = () => {
    Vibration.vibrate(VIBRATION_PATTERN, true);
  };

  const handleStop = () => {
    alarmService.stop();
    Vibration.cancel();
    navigation.replace('Home');
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#C0392B" />
      <Animated.View style={[styles.content, {opacity: flashAnim}]}>
        <Animated.Text
          style={[styles.bellIcon, {transform: [{scale: scaleAnim}]}]}>
          🔔
        </Animated.Text>

        <Text style={styles.title}>여기있어요!</Text>
        <Text style={styles.subtitle}>핸드폰을 찾았습니다</Text>

        <TouchableOpacity style={styles.stopButton} onPress={handleStop}>
          <Text style={styles.stopButtonText}>알람 끄기</Text>
        </TouchableOpacity>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#C0392B',
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 24,
    paddingHorizontal: 32,
  },
  bellIcon: {
    fontSize: 100,
    marginBottom: 8,
  },
  title: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  subtitle: {
    fontSize: 20,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 32,
  },
  stopButton: {
    backgroundColor: '#FFFFFF',
    paddingVertical: 20,
    paddingHorizontal: 64,
    borderRadius: 40,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  stopButtonText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#C0392B',
  },
});
