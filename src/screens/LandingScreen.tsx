import React, { useEffect, useRef, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  Animated, 
  Dimensions, 
  Easing 
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { LinearGradient } from 'expo-linear-gradient';

const { width, height } = Dimensions.get('window');

type Props = {
  onStart: () => void;
};

export default function LandingScreen({ onStart }: Props) {
  const [isExiting, setIsExiting] = useState(false);

  // --- ANIMATION VALUES ---
  const backgroundScale = useRef(new Animated.Value(1)).current;
  const contentOpacity = useRef(new Animated.Value(0)).current;
  const contentTranslateY = useRef(new Animated.Value(50)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current; 

  useEffect(() => {
    if (!isExiting) {
        Animated.loop(
          Animated.sequence([
              Animated.timing(backgroundScale, {
                toValue: 1.1,
                duration: 10000, 
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
              }),
              Animated.timing(backgroundScale, {
                toValue: 1,
                duration: 10000,
                useNativeDriver: true,
                easing: Easing.inOut(Easing.ease),
              }),
          ])
        ).start();
    }

    Animated.parallel([
      Animated.timing(contentOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        delay: 200,
      }),
      Animated.spring(contentTranslateY, {
        toValue: 0,
        friction: 6,
        tension: 40,
        useNativeDriver: true,
        delay: 200,
      }),
    ]).start();
  }, [isExiting]);

  const handleStart = () => {
    setIsExiting(true); 

    Animated.timing(contentOpacity, {
        toValue: 0,
        duration: 200, 
        useNativeDriver: true,
    }).start();

    Animated.parallel([
      Animated.timing(backgroundScale, {
        toValue: 5, 
        duration: 800, 
        useNativeDriver: true,
        easing: Easing.in(Easing.exp), 
      }),
      Animated.timing(overlayOpacity, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
        easing: Easing.in(Easing.exp), 
      })
    ]).start(() => {
      onStart();
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      
      {/* 1. ANIMATED BACKGROUND (LOCAL) */}
      <View style={styles.backgroundContainer}>
        <Animated.Image 
          source={require('../../assets/forestbg.jpg')} 
          style={[
            styles.backgroundImage,
            { transform: [{ scale: backgroundScale }] }
          ]}
          resizeMode="cover"
        />
        
        <LinearGradient
          colors={['transparent', 'rgba(10, 35, 20, 0.4)', '#0a2314']}
          style={styles.gradient}
        />

        <Animated.View 
          style={[
            StyleSheet.absoluteFillObject, 
            { backgroundColor: '#000', opacity: overlayOpacity }
          ]} 
        />
      </View>

      {/* 3. CONTENT LAYER */}
      <View style={styles.overlay}>
        <Animated.View 
          style={[
            styles.contentContainer, 
            { 
              opacity: contentOpacity, 
              transform: [{ translateY: contentTranslateY }] 
            }
          ]}
        >

          <Text style={styles.title}>Welcome to the Agri-Eco Tourism Park</Text>

          <TouchableOpacity 
            style={styles.button} 
            onPress={handleStart}
            activeOpacity={0.9}
            disabled={isExiting}
          >
            <LinearGradient
              colors={['#4b6b3c', '#2e4a25']}
              start={{x: 0, y: 0}}
              end={{x: 1, y: 0}}
              style={styles.buttonGradient}
            >
              <Text style={styles.buttonText}>
                {isExiting ? "Entering..." : "Begin Journey"}
              </Text>
            </LinearGradient>
          </TouchableOpacity>
          
          <Text style={styles.footerText}>Version 1.0 • EcoApp</Text>

        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a2314', 
  },
  backgroundContainer: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden', 
  },
  backgroundImage: {
    width: width,
    height: height,
    opacity: 0.9,
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
    top: '20%', 
  },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 60,
  },
  contentContainer: {
    paddingHorizontal: 35,
    alignItems: 'center',
  },
  title: {
    fontSize: 48,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 12,
    letterSpacing: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 10,
  },
  button: {
    width: '100%',
    shadowColor: '#4b6b3c',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.4,
    shadowRadius: 20,
    elevation: 10,
  },
  buttonGradient: {
    paddingVertical: 18,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  buttonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  footerText: {
    marginTop: 30,
    color: 'rgba(255,255,255,0.3)',
    fontSize: 12,
  }
});