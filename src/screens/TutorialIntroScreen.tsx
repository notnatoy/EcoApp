import React, { useRef, useEffect } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, Animated 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

type Props = {
  onDone: () => void;
};

export default function TutorialIntroScreen({ onDone }: Props) {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#f8f9fa', '#e9ecef']}
        style={StyleSheet.absoluteFill}
      />

      <Animated.View style={[styles.content, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
        
        {/* Logo Image */}
        <View style={styles.iconContainer}>
          <Image 
            source={require('../../assets/LOGO_border.png')} 
            style={styles.logo}
          />
        </View>

        <Text style={styles.title}>Welcome to EcoLocate</Text>
        
        <Text style={styles.description}>
          Your digital companion for exploring our Agri-Eco Tourism Park.
        </Text>

        <TouchableOpacity 
          style={styles.button} 
          onPress={onDone}
          activeOpacity={0.8}
        >
          <LinearGradient
            colors={['#4b6b3c', '#2e4a25']}
            start={{x: 0, y: 0}} end={{x: 1, y: 0}}
            style={styles.buttonGradient}
          >
            <Text style={styles.buttonText}>Show Me Around</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>

      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  content: { width: width * 0.85, alignItems: 'center', padding: 20 },
  
  iconContainer: {
    width: 120, 
    height: 120, 
    borderRadius: 60, 
    backgroundColor: '#fff',
    alignItems: 'center', 
    justifyContent: 'center', 
    marginBottom: 30, 
    elevation: 10, 
    shadowColor: '#4b6b3c', 
    shadowOpacity: 0.3, 
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 }
  },
  logo: {
    width: 100, 
    height: 100,
    resizeMode: 'contain' 
  },

  title: { 
    fontSize: 28, 
    fontFamily: 'Poppins_700Bold', 
    color: '#1B3124', 
    textAlign: 'center', 
    marginBottom: 15 
  },
  description: { 
    fontSize: 16, 
    fontFamily: 'Poppins_400Regular', 
    color: '#555', 
    textAlign: 'center', 
    marginBottom: 50,
    lineHeight: 24,
    paddingHorizontal: 10
  },
  
  button: { width: '100%', elevation: 5, borderRadius: 30 },
  buttonGradient: { 
    flexDirection: 'row', 
    paddingVertical: 16, 
    borderRadius: 30, 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: 10 
  },
  buttonText: { 
    color: '#fff', 
    fontSize: 16, 
    fontFamily: 'Poppins_700Bold', 
    textTransform: 'uppercase' 
  },
});