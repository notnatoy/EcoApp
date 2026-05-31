import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Animated, Dimensions } from 'react-native';
import Svg, { Defs, Rect, Mask, Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

const { width, height } = Dimensions.get('window');

type Target = {
  x: number;
  y: number;
  width: number;
  height: number;
  shape?: 'circle' | 'rect';
};

type Props = {
  visible: boolean;
  target: Target | null;
  text: string;
  onNext: () => void;
  onSkip: () => void;
  isLast: boolean;
};

export default function SpotlightOverlay({ visible, target, text, onNext, onSkip, isLast }: Props) {
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: visible ? 1 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  }, [visible, target]);

  if (!visible || !target) return null;

  // Center of the target
  const cx = target.x + target.width / 2;
  const cy = target.y + target.height / 2;
  const rx = target.width / 2 + 10; // Add padding
  const ry = target.height / 2 + 10; // Add padding

  // Determine where to put text (above or below the target)
  const isTargetInTopHalf = cy < height / 2;
  const textContainerStyle = isTargetInTopHalf 
    ? { top: target.y + target.height + 40 } 
    : { bottom: height - target.y + 40 };

  return (
    <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* 1. The Dark Overlay with a Hole */}
      <Svg height="100%" width="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <Mask id="mask" x="0" y="0" height="100%" width="100%">
            {/* White Rect = Visible (The dark background) */}
            <Rect height="100%" width="100%" fill="#fff" />
            {/* Black Shape = Invisible (The Hole) */}
            {target.shape === 'circle' ? (
               <Circle cx={cx} cy={cy} r={Math.max(rx, ry)} fill="#000" />
            ) : (
               <Rect 
                 x={target.x - 10} 
                 y={target.y - -30} 
                 width={target.width + 20} 
                 height={target.height + 20} 
                 rx={15} 
                 ry={15} 
                 fill="#000" 
               />
            )}
          </Mask>
        </Defs>
        <Rect height="100%" width="100%" fill="rgba(0,0,0,0.8)" mask="url(#mask)" />
      </Svg>

      {/* 2. The Explanation Text & Arrow */}
      <View style={[styles.textContainer, textContainerStyle]}>
        <View style={styles.card}>
          <Text style={styles.text}>{text}</Text>
          <View style={styles.footer}>
            <TouchableOpacity onPress={onSkip}>
              <Text style={styles.skipText}>Skip</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={onNext} style={styles.nextBtn}>
              <Text style={styles.nextText}>{isLast ? 'Finish' : 'Next'}</Text>
              <Ionicons name="arrow-forward" size={16} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>
        
        {/* Simple Arrow pointing to target */}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999, elevation: 9999 },
  textContainer: { position: 'absolute', left: 20, right: 20, alignItems: 'center', paddingVertical: 25 },
  card: { backgroundColor: '#fff', padding: 20, borderRadius: 16, width: '100%', elevation: 5 },
  text: { fontSize: 16, color: '#333', marginBottom: 20, lineHeight: 24, fontWeight: '500' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  skipText: { color: '#888', fontWeight: '600' },
  nextBtn: { backgroundColor: '#4b6b3c', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 25, flexDirection: 'row', alignItems: 'center', gap: 5 },
  nextText: { color: '#fff', fontWeight: 'bold' },
});