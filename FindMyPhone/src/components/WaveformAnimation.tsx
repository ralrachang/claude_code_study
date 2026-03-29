import React, {useEffect, useRef} from 'react';
import {View, Animated, StyleSheet} from 'react-native';

const BAR_COUNT = 20;
const BAR_HEIGHTS = [20, 35, 50, 65, 45, 70, 30, 55, 40, 75,
                     75, 40, 55, 30, 70, 45, 65, 50, 35, 20];

export default function WaveformAnimation() {
  const animations = useRef(
    BAR_HEIGHTS.map(() => new Animated.Value(0.3)),
  ).current;

  useEffect(() => {
    const anims = animations.map((anim, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 40),
          Animated.timing(anim, {
            toValue: 1,
            duration: 500 + Math.random() * 300,
            useNativeDriver: true,
          }),
          Animated.timing(anim, {
            toValue: 0.2,
            duration: 500 + Math.random() * 300,
            useNativeDriver: true,
          }),
        ]),
      ),
    );

    Animated.parallel(anims).start();

    return () => anims.forEach(a => a.stop());
  }, [animations]);

  return (
    <View style={styles.container}>
      {animations.map((anim, i) => (
        <Animated.View
          key={i}
          style={[
            styles.bar,
            {
              height: BAR_HEIGHTS[i],
              transform: [{scaleY: anim}],
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 80,
    gap: 3,
  },
  bar: {
    width: 5,
    borderRadius: 3,
    backgroundColor: '#4A90E2',
  },
});
