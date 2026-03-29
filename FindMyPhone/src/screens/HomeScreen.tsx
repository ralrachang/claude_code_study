import React, {useEffect, useRef, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Alert,
  AppState,
  AppStateStatus,
} from 'react-native';
import {StackNavigationProp} from '@react-navigation/stack';
import {useFocusEffect} from '@react-navigation/native';
import {RootStackParamList} from '../navigation/AppNavigator';
import {voskService} from '../services/VoskService';
import {enrollmentService} from '../services/EnrollmentService';
import WaveformAnimation from '../components/WaveformAnimation';
import ListeningIndicator from '../components/ListeningIndicator';

type HomeScreenNavigationProp = StackNavigationProp<
  RootStackParamList,
  'Home'
>;

interface Props {
  navigation: HomeScreenNavigationProp;
}

export default function HomeScreen({navigation}: Props) {
  const appStateRef = useRef(AppState.currentState);

  // 화면에 포커스될 때마다 Vosk 시작
  useFocusEffect(
    useCallback(() => {
      startListening();

      return () => {
        voskService.stopListening();
      };
    }, []),
  );

  // 앱이 백그라운드로 가도 Vosk 계속 실행
  useEffect(() => {
    const subscription = AppState.addEventListener(
      'change',
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, []);

  const handleAppStateChange = (nextState: AppStateStatus) => {
    if (
      appStateRef.current === 'active' &&
      (nextState === 'background' || nextState === 'inactive')
    ) {
      // 백그라운드: 계속 청취 유지 (Vosk 중단 안 함)
    } else if (nextState === 'active') {
      startListening();
    }
    appStateRef.current = nextState;
  };

  const startListening = async () => {
    try {
      await voskService.initialize();
      voskService.startListening(() => {
        // 키워드 감지됨 → 알람 화면으로 이동
        navigation.navigate('Alarm');
      });
    } catch (err) {
      console.error('Vosk 시작 실패:', err);
    }
  };

  const handleReEnroll = () => {
    Alert.alert(
      '목소리 재등록',
      '기존 등록된 목소리를 삭제하고 다시 등록하시겠습니까?',
      [
        {text: '취소', style: 'cancel'},
        {
          text: '재등록',
          style: 'destructive',
          onPress: async () => {
            voskService.stopListening();
            await enrollmentService.clearEnrollment();
            navigation.replace('Welcome');
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0F0F23" />
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.appName}>핸드폰 어딨지?</Text>
          <TouchableOpacity onPress={handleReEnroll} style={styles.settingsBtn}>
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.listeningArea}>
          <WaveformAnimation />
          <ListeningIndicator />
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>이렇게 사용하세요</Text>
          <Text style={styles.infoText}>
            📢 큰 소리로 말해주세요
          </Text>
          <Text style={styles.infoText}>
            🔕 무음·진동 모드에서도 작동합니다
          </Text>
          <Text style={styles.infoText}>
            📱 앱을 닫아도 백그라운드에서 감지합니다
          </Text>
        </View>

        <View style={styles.statusBox}>
          <View style={styles.statusDot} />
          <Text style={styles.statusText}>
            "핸드폰 어딨지?" 를 기다리는 중
          </Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F0F23',
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  appName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  settingsBtn: {
    padding: 8,
  },
  settingsIcon: {
    fontSize: 24,
  },
  listeningArea: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 24,
  },
  infoBox: {
    backgroundColor: '#1A1A35',
    padding: 20,
    borderRadius: 16,
    gap: 10,
    marginBottom: 16,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#8892B0',
    marginBottom: 4,
  },
  infoText: {
    fontSize: 14,
    color: '#CCD6F6',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingBottom: 24,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#2ECC71',
  },
  statusText: {
    fontSize: 14,
    color: '#8892B0',
  },
});
