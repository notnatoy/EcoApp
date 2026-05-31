import React, { useState, useEffect } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts, Poppins_400Regular, Poppins_600SemiBold, Poppins_700Bold } from '@expo-google-fonts/poppins';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Import this

// Screens
import LandingScreen from './src/screens/LandingScreen';
import TutorialIntroScreen from './src/screens/TutorialIntroScreen'; 
import DashboardScreen from './src/screens/DashboardScreen';
import ScannerScreen from './src/screens/ScannerScreen';
import MapScreen from './src/screens/MapScreen';

type AppMode = 'LOADING' | 'LANDING' | 'TUTORIAL_INTRO' | 'DASHBOARD' | 'SCANNER' | 'MAP';

export default function App() {
  // Start in LOADING mode so we can check storage first
  const [currentMode, setCurrentMode] = useState<AppMode>('LOADING');
  const [lastScannedData, setLastScannedData] = useState<string | null>(null);
  const [triggerWalkthrough, setTriggerWalkthrough] = useState(false);
  const [navTarget, setNavTarget] = useState<any>(null);

  let [fontsLoaded] = useFonts({
    Poppins_400Regular,
    Poppins_600SemiBold,
    Poppins_700Bold,
  });

  // CHECK IF USER IS NEW OR RETURNING
  useEffect(() => {
    const checkFirstLaunch = async () => {
      try {
        const hasLaunched = await AsyncStorage.getItem('has_launched_app');
        if (hasLaunched === 'true') {
          // User has been here before -> Go straight to Dashboard
          setCurrentMode('DASHBOARD');
        } else {
          // New user -> Show Landing Screen
          setCurrentMode('LANDING');
        }
      } catch (e) {
        setCurrentMode('LANDING'); // Fallback
      }
    };
    checkFirstLaunch();
  }, []);

  // SAVE STATE WHEN FINISHING INTRO
  const handleIntroFinish = async () => {
    try {
      await AsyncStorage.setItem('has_launched_app', 'true');
      setTriggerWalkthrough(true); // Triggers the Spotlight in Dashboard ONE time
      setCurrentMode('DASHBOARD');
    } catch (e) {
      console.log(e);
      setCurrentMode('DASHBOARD');
    }
  };

  if (!fontsLoaded || currentMode === 'LOADING') {
    return (
      <View style={{flex:1, justifyContent:'center', alignItems:'center'}}>
        <ActivityIndicator size="large" color="#4b6b3c" />
      </View>
    );
  }

  if (currentMode === 'LANDING') {
    return <LandingScreen onStart={() => setCurrentMode('TUTORIAL_INTRO')} />;
  }

  if (currentMode === 'TUTORIAL_INTRO') {
    return (
      <TutorialIntroScreen 
        onDone={handleIntroFinish} 
      />
    );
  }

  if (currentMode === 'SCANNER') {
    return (
      <ScannerScreen 
        onCancel={() => setCurrentMode('DASHBOARD')}
        onScanDetected={(data) => setLastScannedData(data)}
        onNavigate={(item) => {
          setNavTarget(item);
          setCurrentMode('MAP');
        }}
      />
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {currentMode === 'DASHBOARD' && (
          <DashboardScreen 
            onOpenScanner={() => setCurrentMode('SCANNER')}
            onOpenMap={(target?: any) => {
              setNavTarget(target);
              setCurrentMode('MAP');
            }}
            lastScanned={lastScannedData}
            shouldStartTutorial={triggerWalkthrough}
          />
        )}
        
        {currentMode === 'MAP' && (
          <MapScreen 
            onBack={() => {
                setNavTarget(null);
                setCurrentMode('DASHBOARD');
            }}
            initialTarget={navTarget}
          />
        )}
      </View>
      <StatusBar style="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { flex: 1 },
});