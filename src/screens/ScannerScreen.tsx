import React, { useState, useRef, useEffect } from 'react';
import { 
  StyleSheet, Text, View, TouchableOpacity, Modal, Image, ScrollView, 
  ActivityIndicator, Alert, Vibration, Dimensions, StatusBar 
} from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Speech from 'expo-speech'; 
import { supabase } from '../../lib/supabase'; 

const { width } = Dimensions.get('window');
const SCAN_SIZE = width * 0.7; 
const STORAGE_URL = "https://ztnxzxiwywocesmgzkum.supabase.co/storage/v1/object/public/trees"; 

type Props = {
  onScanDetected: (data: string) => void; 
  onCancel: () => void;
  onNavigate: (item: any) => void; 
};

export default function ScannerScreen({ onScanDetected, onCancel, onNavigate }: Props) {
  const [permission, requestPermission] = useCameraPermissions();
  const [torchOn, setTorchOn] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [scannedItem, setScannedItem] = useState<any>(null);
  const [itemType, setItemType] = useState<'TREE' | 'POI'>('TREE');
  const [isSpeaking, setIsSpeaking] = useState(false); 
  const [isPaused, setIsPaused] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showFullScreenImage, setShowFullScreenImage] = useState(false);
  const lastScanTime = useRef<number>(Date.now()); 
  const SCAN_DELAY_MS = 2000; 

  useEffect(() => {
    if (!modalVisible) {
      Speech.stop();
      setIsSpeaking(false);
    }
  }, [modalVisible]);

  if (!permission) return <View style={styles.container} />;
  if (!permission.granted) {
    return (
      <View style={styles.container}><Text style={styles.message}>Camera permission needed.</Text><TouchableOpacity style={styles.permBtn} onPress={requestPermission}><Text style={styles.permText}>Grant</Text></TouchableOpacity></View>
    );
  }

  const getImageUrl = (path: string) => {
    if (!path) return "https://via.placeholder.com/300?text=No+Image";
    if (path.startsWith('http')) return path;
    return `${STORAGE_URL}/${path}`;
  };

  const saveToHistory = async (item: any, type: 'TREE' | 'POI') => {
    try {
        const history = await AsyncStorage.getItem('scan_history');
        let list = history ? JSON.parse(history) : [];
        
        // Remove old version if it exists
        const filteredList = list.filter((saved: any) => !(String(saved.id) === String(item.id) && saved.type === type));
        
        const newEntry = {
            id: item.id,
            common_name: type === 'TREE' ? item.common_name : item.name,
            scientific_name: item.scientific_name, 
            image_url: getImageUrl(type === 'TREE' ? item.image_path : item.image),
            latitude: item.latitude || item.lat,
            longitude: item.longitude || item.lng,
            description: item.description, 
            harvest_season: item.harvest_season,
            flowering_season: item.flowering_season,
            type: type,
            scanned_at: Date.now()
        };
        
        list = [newEntry, ...filteredList]; 
        await AsyncStorage.setItem('scan_history', JSON.stringify(list));
    } catch (e) { console.log("Error saving history:", e); }
  };

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned) return;
    const now = Date.now();
    if (now - lastScanTime.current < SCAN_DELAY_MS) return;

    Vibration.vibrate(50);
    setScanned(true);
    setIsPaused(true); 
    lastScanTime.current = now;
    setLoading(true); 
    
    let id = data;
    let type: 'TREE' | 'POI' = 'TREE'; 

    if (data.includes('/poi/')) {
        type = 'POI';
        const parts = data.split('/poi/');
        if (parts.length > 1) id = parts[1].split('?')[0];
    } else if (data.includes('/tree/')) {
        type = 'TREE';
        const parts = data.split('/tree/');
        if (parts.length > 1) id = parts[1].split('?')[0];
    }
    setItemType(type);

    try {
      let foundItem = null;
      const offlineKey = type === 'TREE' ? 'offline_trees' : 'offline_pois';
      const offlineData = await AsyncStorage.getItem(offlineKey);
      
      // 1. Try Offline Search
      if (offlineData) {
        const items = JSON.parse(offlineData);
        // Loose equality for ID matching
        foundItem = items.find((item: any) => String(item.id) == String(id));
      }

      // 2. Fallback to Online Fetch
      if (!foundItem) {
          const tableName = type === 'TREE' ? 'trees' : 'points_of_interest';
          const { data: onlineData } = await supabase.from(tableName).select('*').eq('id', id).maybeSingle();
          foundItem = onlineData;
      }

      if (foundItem) {
        // FORCE RELOAD: Ensure we have the latest fields even if cached
        if (type === 'TREE' && (!foundItem.harvest_season && !foundItem.flowering_season)) {
            // Attempt one last online fetch to verify if new columns exist
            const { data: refresh } = await supabase.from('trees').select('harvest_season, flowering_season').eq('id', id).single();
            if (refresh) foundItem = { ...foundItem, ...refresh };
        }

        setScannedItem(foundItem);
        setModalVisible(true);
        await saveToHistory(foundItem, type);
        onScanDetected(data); 
      } else {
        Alert.alert("Not Found", "Item not in database.", [{ text: "OK", onPress: handleScanAgain }]);
      }
    } catch (e) {
      Alert.alert("Error", "Could not scan code.");
      handleScanAgain();
    } finally {
      setLoading(false);
    }
  };

  const handleScanAgain = () => {
    setModalVisible(false);
    setScannedItem(null);
    setScanned(false);
    setIsPaused(false); 
    lastScanTime.current = Date.now(); 
  };

  const handleNavigate = () => {
    if (isSpeaking) { Speech.stop(); setIsSpeaking(false); }
    setModalVisible(false); 
    if (scannedItem) {
        // Check for single coordinates (lat/lng) OR an array of locations
        const hasCoords = (scannedItem.latitude || scannedItem.lat) && (scannedItem.longitude || scannedItem.lng);
        const hasLocationArray = scannedItem.locations && Array.isArray(scannedItem.locations) && scannedItem.locations.length > 0;

        if (!hasCoords && !hasLocationArray) {
            // Close the Detail Card
            setModalVisible(false);
            // Show the Error Modal (with a slight delay for smooth animation)
            setTimeout(() => setShowErrorModal(true), 500);
            return;
        }

        // 3. If Valid, Proceed to Map
        setModalVisible(false); 
        onNavigate(scannedItem);
    }
  };

  const handleSpeak = () => {
    if (isSpeaking) {
        Speech.stop();
        setIsSpeaking(false);
    } else {
        const name = itemType === 'TREE' ? scannedItem.common_name : scannedItem.name;
        const sciName = (itemType === 'TREE' && scannedItem.scientific_name) ? `, also known as ${scannedItem.scientific_name}` : '';
        let seasonText = "";
        if (scannedItem.harvest_season) seasonText += ` It is harvested during ${scannedItem.harvest_season}.`;
        const desc = scannedItem.description || "No description available.";
        Speech.speak(`${name}${sciName}.${seasonText} ${desc}`, {
            onDone: () => setIsSpeaking(false),
            onStopped: () => setIsSpeaking(false),
        });
        setIsSpeaking(true);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      {!isPaused && <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={torchOn} barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={scanned ? undefined : handleBarCodeScanned} />}
      {isPaused && <View style={[StyleSheet.absoluteFill, {backgroundColor: '#000'}]} />}

      <View style={styles.overlayContainer}>
        <View style={styles.topBar}>
           <TouchableOpacity style={styles.iconBtn} onPress={onCancel}><Ionicons name="close" size={28} color="#fff" /></TouchableOpacity>
           <Text style={styles.headerTitle}>Scan QR Code</Text>
           <TouchableOpacity style={styles.iconBtn} onPress={() => setTorchOn(!torchOn)}><Ionicons name={torchOn ? "flash" : "flash-off"} size={24} color={torchOn ? "#FFD700" : "#fff"} /></TouchableOpacity>
        </View>
        <View style={styles.centerRow}>
           {!isPaused && <View style={styles.viewfinder}><View style={[styles.corner, styles.tl]} /><View style={[styles.corner, styles.tr]} /><View style={[styles.corner, styles.bl]} /><View style={[styles.corner, styles.br]} />{loading && <ActivityIndicator size="large" color="#10b981" style={{marginTop: 40}} />}</View>}
        </View>
        <View style={styles.bottomBar}><Text style={styles.instruction}>{isPaused ? "Processing..." : "Align the QR code within the frame to scan."}</Text></View>
      </View>

      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={handleScanAgain}>
        <View style={styles.modalOverlay}>
            <TouchableOpacity style={StyleSheet.absoluteFill} onPress={handleScanAgain} />
            
            {scannedItem && (
                <View style={styles.cardContainer}>
                    <View style={styles.cardImageWrapper}>
                        {/* WRAPPED IN TOUCHABLE OPACITY */}
                        <TouchableOpacity onPress={() => setShowFullScreenImage(true)} activeOpacity={0.8}>
                            <Image source={{ uri: getImageUrl(itemType === 'TREE' ? scannedItem.image_path : scannedItem.image) }} style={styles.cardImage} />
                        </TouchableOpacity>
                        <View style={styles.cardIconBadge}><Ionicons name={itemType === 'TREE' ? "leaf" : "location"} size={20} color="#fff" /></View>
                    </View>

                    <View style={styles.cardBody}>
                        {/* HEADER */}
                        <View style={styles.headerSection}>
                            <Text style={styles.cardTitle}>{itemType === 'TREE' ? scannedItem.common_name : scannedItem.name}</Text>
                            <Text style={styles.cardSubtitle}>{itemType === 'TREE' ? scannedItem.scientific_name : 'Point of Interest'}</Text>
                        </View>

                        {/* --- NEW LAYOUT: SEASONAL GUIDE --- */}
                        {itemType === 'TREE' && (
                            <View style={styles.seasonContainer}>
                                <Text style={styles.seasonHeader}>SEASONAL GUIDE</Text>
                                <View style={styles.seasonRow}>
                                    {/* Flowering */}
                                    <View style={[styles.seasonBox, { backgroundColor: '#fdf2f8', borderColor: '#fbcfe8' }]}>
                                        <Ionicons name="rose" size={18} color="#db2777" />
                                        <View style={{marginLeft: 8, flex: 1}}>
                                            <Text style={styles.seasonLabel}>FLOWERING</Text>
                                            <Text style={styles.seasonValue}>{scannedItem.flowering_season || "N/A"}</Text>
                                        </View>
                                    </View>
                                    
                                    {/* Harvest */}
                                    <View style={[styles.seasonBox, { marginTop: 8, backgroundColor: '#fff7ed', borderColor: '#fed7aa' }]}>
                                        <Ionicons name="basket" size={18} color="#ea580c" />
                                        <View style={{marginLeft: 8, flex: 1}}>
                                            <Text style={styles.seasonLabel}>HARVEST</Text>
                                            <Text style={styles.seasonValue}>{scannedItem.harvest_season || "N/A"}</Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        )}

                        <ScrollView style={styles.descContainer} showsVerticalScrollIndicator={true}>
                            <Text style={styles.cardDesc}>{scannedItem.description || "No description available."}</Text>
                        </ScrollView>

                        <View style={styles.cardActions}>
                            <TouchableOpacity style={styles.navButton} onPress={handleNavigate}>
                                <Ionicons name="navigate" size={20} color="#fff" />
                                <Text style={styles.navButtonText}>Go There</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.iconButton, isSpeaking && styles.activeSpeaking]} onPress={handleSpeak}>
                                <Ionicons name={isSpeaking ? "stop" : "volume-high"} size={22} color="#1B3124" />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.iconButton} onPress={handleScanAgain}>
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </View>
      </Modal>

      {/* --- NEW: CUSTOM ERROR ALERT --- */}
      <Modal 
        animationType="fade" 
        transparent={true} 
        visible={showErrorModal} 
        onRequestClose={() => setShowErrorModal(false)}
      >
        <View style={styles.alertOverlay}>
          <View style={styles.alertCard}>
            <View style={styles.alertIconContainer}>
              <Ionicons name="location-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.alertTitle}>Location Not Available</Text>
            <Text style={styles.alertMessage}>
              We don't have GPS coordinates for this item yet. Please try exploring the map manually!
            </Text>
            <TouchableOpacity 
              style={styles.alertButton} 
              onPress={() => setShowErrorModal(false)}
            >
              <Text style={styles.alertButtonText}>Understood</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* --- NEW: FULL SCREEN IMAGE MODAL --- */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={showFullScreenImage}
        onRequestClose={() => setShowFullScreenImage(false)}
      >
        <View style={styles.fullScreenOverlay}>
          <TouchableOpacity 
            style={styles.fullScreenCloseBtn} 
            onPress={() => setShowFullScreenImage(false)}
          >
            <Ionicons name="close-circle" size={40} color="#fff" />
          </TouchableOpacity>
          
          {scannedItem && (
            <Image 
              source={{ uri: getImageUrl(itemType === 'TREE' ? scannedItem.image_path : scannedItem.image) }} 
              style={styles.fullScreenImage} 
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  message: { color: 'white', textAlign: 'center', marginTop: 100 },
  permBtn: { marginTop: 20, alignSelf: 'center', backgroundColor: '#10b981', padding: 10, borderRadius: 8 },
  permText: { color: 'white', fontWeight: 'bold' },
  overlayContainer: { flex: 1, justifyContent: 'space-between' },
  topBar: { paddingTop: 50, paddingHorizontal: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)', zIndex: 10 },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: '600' },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: 22 },
  centerRow: { alignItems: 'center', justifyContent: 'center', flex: 1 },
  viewfinder: { width: SCAN_SIZE, height: SCAN_SIZE, justifyContent: 'center', alignItems: 'center' },
  corner: { position: 'absolute', width: 40, height: 40, borderColor: '#fff', borderWidth: 4 },
  tl: { top: 0, left: 0, borderRightWidth: 0, borderBottomWidth: 0, borderTopLeftRadius: 16 },
  tr: { top: 0, right: 0, borderLeftWidth: 0, borderBottomWidth: 0, borderTopRightRadius: 16 },
  bl: { bottom: 0, left: 0, borderRightWidth: 0, borderTopWidth: 0, borderBottomLeftRadius: 16 },
  br: { bottom: 0, right: 0, borderLeftWidth: 0, borderTopWidth: 0, borderBottomRightRadius: 16 },
  bottomBar: { padding: 40, alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.3)' },
  instruction: { color: '#eee', fontSize: 14, textAlign: 'center' },
  
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: 20 },
  cardContainer: { width: '100%', height: '70%', backgroundColor: '#fff', borderRadius: 24, paddingTop: 60, paddingHorizontal: 20, paddingBottom: 24, elevation: 10 },
  cardImageWrapper: { position: 'absolute', top: -50, alignSelf: 'center', zIndex: 10, elevation: 5 },
  cardImage: { width: 110, height: 110, borderRadius: 55, borderWidth: 4, borderColor: '#fff', backgroundColor: '#eee' },
  cardIconBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#10b981', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  cardBody: { flex: 1, width: '100%', alignItems: 'center' },
  headerSection: { alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 22, fontWeight: '800', color: '#1B3124', textAlign: 'center' },
  cardSubtitle: { fontSize: 14, fontStyle: 'italic', color: '#6b7280', marginTop: 2 },
  
  // --- NEW SEASON STYLES ---
  seasonContainer: { width: '100%', marginTop: 5, marginBottom: 15 },
  seasonHeader: { fontSize: 10, fontWeight: 'bold', color: '#9ca3af', marginBottom: 6, letterSpacing: 1 },
  seasonRow: { flexDirection: 'column' },
  seasonBox: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1 },
  seasonLabel: { fontSize: 10, fontWeight: '700', color: '#666', marginBottom: 2 },
  seasonValue: { fontSize: 13, fontWeight: '600', color: '#333' },

  descContainer: { flex: 1, width: '100%', backgroundColor: '#fafafa', borderRadius: 12, padding: 12, marginBottom: 20, borderWidth: 1, borderColor: '#f0f0f0' },
  cardDesc: { fontSize: 15, color: '#4b5563', lineHeight: 22, textAlign: 'justify' },
  cardActions: { flexDirection: 'row', width: '100%', gap: 12, justifyContent: 'center', alignItems: 'center' },
  navButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1B3124', paddingVertical: 14, borderRadius: 14, gap: 8, elevation: 2 },
  navButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  iconButton: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  activeSpeaking: { backgroundColor: '#ffeeba', borderColor: '#ffc107' },

  // --- ERROR MODAL STYLES ---
  alertOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 20,
  },
  alertCard: {
    backgroundColor: '#fff',
    width: '85%',
    maxWidth: 320,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  alertIconContainer: {
    backgroundColor: '#F59E0B',
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 4,
    borderColor: '#fef3c7',
  },
  alertTitle: {
    fontSize: 20,
    fontWeight: '700', 
    color: '#1B3124',
    textAlign: 'center',
    marginBottom: 8,
  },
  alertMessage: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  alertButton: {
    backgroundColor: '#1B3124',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 30,
    width: '100%',
    alignItems: 'center',
  },
  alertButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },

  // --- FULL SCREEN IMAGE STYLES ---
  fullScreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullScreenCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 10,
  },
  fullScreenImage: {
    width: '100%',
    height: '80%',
  },
});