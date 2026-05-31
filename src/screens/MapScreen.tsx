import React, { useEffect, useState, useRef } from 'react';
import { 
  StyleSheet, 
  View, 
  ActivityIndicator, 
  TouchableOpacity, 
  SafeAreaView, 
  Platform, 
  Text 
} from 'react-native';
import { WebView } from 'react-native-webview';
import * as Location from 'expo-location'; 
import { Ionicons } from '@expo/vector-icons';

// IMPORTANT: Using legacy as requested to prevent errors
import * as FileSystem from 'expo-file-system/legacy';

// Import our new refactored helpers
import { ensureMapImageExists, fetchMapData } from '../utils/mapHelpers';
import { generateMapHtml } from '../utils/mapHtml';

type Props = {
  onBack?: () => void;
  initialTarget?: any; // The tree or POI passed from Dashboard/Scanner
};

export default function MapScreen({ onBack, initialTarget }: Props) {
  const [htmlContent, setHtmlContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const webViewRef = useRef<WebView>(null); 

  useEffect(() => {
    initializeMap();
    setupLocationTracking(); 
  }, []);

  // 1. SETUP MAP (OFFLINE FIRST)
  const initializeMap = async () => {
    try {
      setLoading(true);
      
      // A. Get the offline map image path (file://...)
      const mapUri = await ensureMapImageExists();
      
      // B. Get the Data (Trees + POIs) from storage
      const { trees, pois } = await fetchMapData();

      // C. Generate the HTML string
      const html = generateMapHtml(trees, pois, mapUri);
      setHtmlContent(html);

    } catch (e) {
      console.error("Map Init Error:", e);
    } finally {
      setLoading(false);
    }
  };

  // 2. USER TRACKING (GPS + COMPASS)
  const setupLocationTracking = async () => {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return;

    // Track Position
    await Location.watchPositionAsync(
      {
        accuracy: Location.Accuracy.High,
        timeInterval: 500, 
        distanceInterval: 0.5, 
      },
      (location) => {
        const { latitude, longitude } = location.coords;
        webViewRef.current?.injectJavaScript(`
            if (window.updateUserLocation) {
                window.updateUserLocation(${latitude}, ${longitude});
            }
            true; 
        `);
      }
    );

    // Track Heading (Compass)
    await Location.watchHeadingAsync((obj) => {
        const { magHeading, trueHeading } = obj;
        const heading = trueHeading !== -1 ? trueHeading : magHeading;
        webViewRef.current?.injectJavaScript(`
            if (window.updateUserHeading) {
                window.updateUserHeading(${heading});
            }
            true;
        `);
    });
  };

  // 3. NAVIGATION LOGIC

  const handleMapLoadEnd = () => {
    if (initialTarget) {
        console.log("Navigating to target:", initialTarget.common_name || initialTarget.name);

        // Normalize Coordinates (Handle mismatch between 'lat' vs 'latitude')
        let lat = initialTarget.latitude || initialTarget.lat;
        let lng = initialTarget.longitude || initialTarget.lng;
        
        // Handle Array Locations (Trees might have multiple spots, pick the first)
        if (!lat && !lng && initialTarget.locations && Array.isArray(initialTarget.locations) && initialTarget.locations.length > 0) {
            lat = initialTarget.locations[0].lat;
            lng = initialTarget.locations[0].lng;
        }
        
        const name = initialTarget.common_name || initialTarget.name || "Target";

        if (lat && lng) {
            const script = `
                (function() {
                    if (typeof map !== 'undefined') {
                        // 1. Lock map so it doesn't snap back to user immediately
                        window.__lockMapToTarget = true;
                        
                        // 2. Fly to target
                        map.flyTo([${lat}, ${lng}], 18);
                        
                        // 3. Draw the Golden Guide Line
                        // We use a small timeout to ensure map layers are ready
                        setTimeout(function() {
                            if (typeof drawGuideLine === 'function') {
                                drawGuideLine(${lat}, ${lng}, "${name}");
                                window.__guidelineDrawn = true;
                                window.__lockMapToTarget = false; // Release lock
                            }
                        }, 500);
                    }
                })();
                true;
            `;
            webViewRef.current?.injectJavaScript(script);
        }
    }
  };

  const handleWebViewMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      console.log("WebView Message:", data);
    } catch (e) {
    }
  };

  if (loading || !htmlContent) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#4b6b3c" />
        <Text style={styles.loadingText}>
          Loading Map...
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <WebView 
        ref={webViewRef} 
        originWhitelist={['*']}
        source={{ 
            html: htmlContent, 
            // Fix for FileSystem: Convert null to undefined
            baseUrl: FileSystem.documentDirectory ?? undefined
        }}
        style={styles.webview}
        javaScriptEnabled={true}
        domStorageEnabled={true}
        
        // CRITICAL FOR OFFLINE IMAGES ON ANDROID
        allowFileAccess={true}
        allowUniversalAccessFromFileURLs={true}
        allowingReadAccessToURL={FileSystem.documentDirectory ?? undefined}
        
        onMessage={handleWebViewMessage}
        // CRITICAL FOR NAVIGATION ("Go There" Button)
        onLoadEnd={handleMapLoadEnd}
      />

      {/* Back Button */}
      <SafeAreaView style={styles.backButtonSafe}>
        <TouchableOpacity style={styles.backButton} onPress={onBack}>
          <Ionicons name="arrow-back" size={24} color="#1B3124" />
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1B3124' }, 
  webview: { flex: 1, backgroundColor: '#1B3124' },   
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1B3124' },
  loadingText: { color: '#fff', marginTop: 15, fontSize: 16, fontWeight: '500' },
  
  backButtonSafe: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 50 : 40,
    left: 20,
    zIndex: 9999,
  },
  backButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.9)', 
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.5)',
  },
});