import React, { useState, useEffect, useRef } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, ScrollView, 
  Dimensions, RefreshControl, Animated, Modal, StatusBar, TextInput 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient'; 
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase';
import * as Speech from 'expo-speech'; 

// Components
import CachedImage from '../components/CachedImage'; 
import SpotlightOverlay from '../components/SpotlightOverlay';

// EXPANDED TRIVIA DATA (Kept as fallback if offline data is missing)
const TRIVIA_DATA = [
  { id: '1', text: "Trees communicate via an underground fungal network called the 'Wood Wide Web'." },
  { id: '2', text: "The Philippines has over 3,600 identified native tree species." },
  { id: '3', text: "A single mature tree can absorb up to 48 pounds of CO2 per year." },
  { id: '4', text: "Narra (Pterocarpus indicus) is the national tree of the Philippines and is known for its durability." },
  { id: '5', text: "Spending time in forests is proven to lower blood pressure and reduce stress hormones." },
  { id: '6', text: "Some trees can live for thousands of years, holding history within their rings." },
  { id: '7', text: "Mangroves are the only trees that can tolerate saltwater and protect coastlines from erosion." },
];

const { width } = Dimensions.get('window');

type Props = {
  onOpenScanner: () => void;
  onOpenMap: (target?: any) => void; 
  lastScanned: string | null;
  shouldStartTutorial?: boolean; 
};

export default function DashboardScreen({ onOpenScanner, onOpenMap, lastScanned, shouldStartTutorial }: Props) {
  // --- STATE ---
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);
  const [spotlightTarget, setSpotlightTarget] = useState<any>(null);

  const statsRef = useRef<any>(null);
  const scannerRef = useRef<any>(null);
  const mapRef = useRef<any>(null);

  const [scannedCount, setScannedCount] = useState(0); 
  const [totalTrees, setTotalTrees] = useState(0); 
  const [recentTrees, setRecentTrees] = useState<any[]>([]); 
  const [refreshing, setRefreshing] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [greeting, setGreeting] = useState("Hello Explorer");

  // NEW: Dynamic Username State
  const [username, setUsername] = useState("Nature Ranger");
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState("");
  
  const [modalVisible, setModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const [showErrorModal, setShowErrorModal] = useState(false);

  // NEW: Daily Trivia State
  const [dailyTrivia, setDailyTrivia] = useState<any>({ 
      id: 0, 
      content: "Nature does not hurry, yet everything is accomplished." 
  });

  // Colors
  const colors = {
    bg: darkMode ? '#121212' : '#f4f6f8',
    text: darkMode ? '#ffffff' : '#1B3124',
    textSub: darkMode ? '#aaaaaa' : '#636e72',
    cardBg: darkMode ? '#1e1e1e' : '#ffffff',
    primary: '#4b6b3c',
    secondary: '#3b82f6',
  };

  useEffect(() => {
    loadSettings();
    determineGreeting();
    
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    const checkAndStartTutorial = async () => {
      if (shouldStartTutorial) {
        try {
           const hasSeen = await AsyncStorage.getItem('has_seen_dashboard_tutorial');
           if (hasSeen !== 'true') {
             await AsyncStorage.setItem('has_seen_dashboard_tutorial', 'true');
             setTimeout(() => startCustomTutorial(), 800);
           }
        } catch (e) {
           setTimeout(() => startCustomTutorial(), 800);
        }
      }
    };
    checkAndStartTutorial();
    performFullSync();
  }, [lastScanned, shouldStartTutorial]);

  useEffect(() => {
    if (!modalVisible) {
      Speech.stop();
      setIsSpeaking(false);
    }
  }, [modalVisible]);

  // --- LOGIC: RANDOM LOCAL TRIVIA (NEW) ---
  useEffect(() => {
    const loadLocalTrivia = async () => {
      try {
        // 1. Try to get list from phone storage (downloaded via Sync)
        const savedTrivia = await AsyncStorage.getItem('offline_trivia');
        
        if (savedTrivia) {
          const parsedList = JSON.parse(savedTrivia);
          
          if (parsedList.length > 0) {
            // 2. Pick a random index from the Database list
            const randomIndex = Math.floor(Math.random() * parsedList.length);
            setDailyTrivia(parsedList[randomIndex]);
            return;
          }
        }
        
        // 3. Fallback: If no downloaded data, use the hardcoded list
        const randomIndex = Math.floor(Math.random() * TRIVIA_DATA.length);
        const fallbackItem = TRIVIA_DATA[randomIndex];
        // Map .text to .content to match DB structure
        setDailyTrivia({ ...fallbackItem, content: fallbackItem.text });

      } catch (e) {
        console.log("Error loading local trivia", e);
      }
    };

    loadLocalTrivia();
  }, []);

  // --- LOGIC: DYNAMIC BADGE ---
  const progressPercent = totalTrees > 0 ? (scannedCount / totalTrees) * 100 : 0;
  
  const getBadgeDetails = (percent: number) => {
    if (percent === 0) return { icon: "leaf-outline", color: "#95a5a6", label: "Novice" };
    if (percent < 30) return { icon: "leaf", color: "#2ecc71", label: "Sprout" };
    if (percent < 60) return { icon: "flower", color: "#e91e63", label: "Bloomer" };
    if (percent < 90) return { icon: "trophy", color: "#f1c40f", label: "Expert" };
    return { icon: "medal", color: "#3498db", label: "Master" };
  };

  const badge = getBadgeDetails(progressPercent);

  // --- LOGIC: USERNAME ---
  const saveUsername = async () => {
    if (tempName.trim().length > 0) {
      setUsername(tempName);
      await AsyncStorage.setItem('user_name', tempName);
    }
    setIsEditingName(false);
  };

  const loadSettings = async () => { 
      const savedTheme = await AsyncStorage.getItem('app_theme'); 
      if (savedTheme === 'dark') setDarkMode(true); 
      
      const savedName = await AsyncStorage.getItem('user_name');
      if (savedName) setUsername(savedName);
  };

  // --- DATA SYNC (UPDATED) ---
  const fetchTreesFromSupabase = async () => {
    console.log("🔄 [Sync] Starting sync check..."); 
    try {
        const savedTrees = await AsyncStorage.getItem('offline_trees');
        const lastSyncTime = await AsyncStorage.getItem('last_sync_time');
        const hasLocalData = savedTrees !== null;

        if (hasLocalData && lastSyncTime) {
            console.log(`ℹ️ [Sync] Local data found. Last sync: ${new Date(parseInt(lastSyncTime)).toLocaleTimeString()}`);
            
            // 1. Check Server Time
            const { data: latestRecord, error: checkError } = await supabase
                .from('trees')
                .select('updated_at')
                .order('updated_at', { ascending: false })
                .limit(1)
                .single();

            if (checkError && checkError.code !== 'PGRST116') throw checkError;

            if (latestRecord) {
                const serverTime = new Date(latestRecord.updated_at).getTime();
                const localTime = parseInt(lastSyncTime);
                
                // 2. Compare Times (Simple version)
                if (serverTime <= localTime) {
                    console.log("✅ [Sync] Trees up to date.");
                } else {
                     console.log("⬇️ [Sync] New tree data detected.");
                }
            }
        } else {
            console.log("⚠️ [Sync] No local data found. Performing initial download...");
        }

        // 3. Download Trees
        const { data: treeData, error: treeError } = await supabase
        .from('trees')
        .select('id, common_name, scientific_name, description, flowering_season, harvest_season, latitude, longitude, locations, image_path, native_to_ph, updated_at'); 
        
        if (treeError) throw treeError;

        if (treeData) {
            await AsyncStorage.setItem('offline_trees', JSON.stringify(treeData));
            await AsyncStorage.setItem('last_sync_time', Date.now().toString());
            setTotalTrees(treeData.length);
            console.log(`🎉 [Sync] Trees Downloaded: ${treeData.length}`); 
        }

        // 4. NEW: Download Trivia
        console.log("🔄 [Sync] Checking for new trivia...");
        const { data: triviaData, error: triviaError } = await supabase
            .from('trivia')
            .select('*');

        if (triviaError) console.log("Trivia sync error:", triviaError);

        if (triviaData) {
            await AsyncStorage.setItem('offline_trivia', JSON.stringify(triviaData));
            console.log(`🧠 [Sync] Saved ${triviaData.length} trivia facts.`);
        }

    } catch (err) { 
        console.log("❌ [Sync] Error:", err); 
    }
  };

  const loadData = async () => {
    try {
      const savedTrees = await AsyncStorage.getItem('offline_trees');
      if (savedTrees) setTotalTrees(JSON.parse(savedTrees).length);
      
      const history = await AsyncStorage.getItem('scan_history');
      if (history) {
        const parsedHistory = JSON.parse(history);
        const uniqueTrees = parsedHistory
            .filter((item: any) => item.type === 'TREE')
            .filter((item: any, index: number, self: any[]) => 
                index === self.findIndex((t) => String(t.id) === String(item.id))
            );
        setScannedCount(uniqueTrees.length);
        setRecentTrees(parsedHistory.slice(0, 5)); 
      }
    } catch (e) {}
  };

  const performFullSync = async () => { await loadData(); await fetchTreesFromSupabase(); await loadData(); };
  const onRefresh = async () => { setRefreshing(true); await fetchTreesFromSupabase(); setRefreshing(false); };

  const handleRecentClick = (item: any) => { setSelectedItem(item); setModalVisible(true); };

  const handleNavigate = async () => {
    Speech.stop(); setIsSpeaking(false); setModalVisible(false);
    let target = { ...selectedItem };
    if (!target.latitude && !target.lat) {
        try {
            const treeData = await AsyncStorage.getItem('offline_trees');
            const poiData = await AsyncStorage.getItem('offline_pois');
            let fullItem = null;
            if (treeData) fullItem = JSON.parse(treeData).find((i: any) => String(i.id) === String(target.id));
            if (!fullItem && poiData) fullItem = JSON.parse(poiData).find((i: any) => String(i.id) === String(target.id));
            if (fullItem) {
                target = { ...target, ...fullItem };
                target.latitude = fullItem.latitude || fullItem.lat;
                target.longitude = fullItem.longitude || fullItem.lng;
            }
        } catch(e) {}
    }
    if (!target.latitude && !target.lat) { setShowErrorModal(true); return; }
    onOpenMap(target);
  };

  const handleSpeak = () => {
    if (isSpeaking) { Speech.stop(); setIsSpeaking(false); } else {
        if (!selectedItem) return;
        const name = selectedItem.common_name || selectedItem.name;
        let sciNameText = "";
        if (selectedItem.scientific_name) sciNameText = `, also known as ${selectedItem.scientific_name}`;
        
        let seasonInfo = "";
        if (selectedItem.flowering_season) seasonInfo += ` It flowers during ${selectedItem.flowering_season}.`;
        if (selectedItem.harvest_season) seasonInfo += ` Its harvest season is ${selectedItem.harvest_season}.`;
        
        const desc = selectedItem.description || "Description unavailable offline.";
        Speech.speak(`${name}${sciNameText}. ${seasonInfo} ${desc}`, {
            onDone: () => setIsSpeaking(false), onStopped: () => setIsSpeaking(false),
        });
        setIsSpeaking(true);
    }
  };

  const getImageUrl = (item: any) => {
    const path = item.image_path || item.image_url || item.image;
    if (!path) return 'https://via.placeholder.com/100';
    if (path.startsWith('http')) return path;
    return `https://ztnxzxiwywocesmgzkum.supabase.co/storage/v1/object/public/trees/${path}`;
  };

  const startCustomTutorial = () => { setShowTutorial(true); setTutorialStep(0); measureStep(0); };
  const measureStep = (index: number) => {
    if (index >= tutorialSteps.length) { setShowTutorial(false); return; }
    const step = tutorialSteps[index];
    step.ref.current?.measureInWindow((x: number, y: number, w: number, h: number) => {
      setSpotlightTarget({ x, y, width: w, height: h, shape: step.shape });
    });
  };
  const handleNextStep = async () => { 
    const next = tutorialStep + 1;
    if (next < tutorialSteps.length) { setTutorialStep(next); measureStep(next); } 
    else { setShowTutorial(false); }
  };
  const tutorialSteps = [
    { ref: scannerRef, text: "Tap here to scan a QR code.", shape: 'rect' },
    { ref: mapRef, text: "Navigate the park using the Map.", shape: 'rect' },
    { ref: statsRef, text: "Track your Eco-Dex progress.", shape: 'rect' }
  ];
  const determineGreeting = () => {
    const hour = new Date().getHours();
    setGreeting(hour < 12 ? "Good Morning" : hour < 18 ? "Good Afternoon" : "Good Evening");
  };

  return (
    <>
      <SpotlightOverlay visible={showTutorial} target={spotlightTarget} text={tutorialSteps[tutorialStep]?.text || ''} onNext={handleNextStep} onSkip={() => setShowTutorial(false)} isLast={tutorialStep === tutorialSteps.length - 1} />

      <ScrollView 
        style={[styles.container, { backgroundColor: colors.bg }]} 
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
      >
        <StatusBar barStyle={darkMode ? 'light-content' : 'dark-content'} />
        <View style={styles.headerContainer}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSub }]}>{greeting},</Text>
            {/* UPDATED: Clickable Username */}
            <TouchableOpacity onPress={() => { setTempName(username); setIsEditingName(true); }}>
                <Text style={[styles.username, { color: colors.text, textDecorationLine: 'underline' }]}>
                    {username} ✎
                </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity onPress={() => setDarkMode(!darkMode)} style={[styles.iconButton, { backgroundColor: colors.cardBg }]}>
            <Ionicons name={darkMode ? "moon" : "sunny"} size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        <Animated.View style={{ opacity: fadeAnim, paddingHorizontal: 20 }}>
          
          {/* --- SECTION 1: EXPLORATION TOOLS --- */}
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Exploration Tools</Text>
          <View style={styles.toolsGrid}>
            <TouchableOpacity ref={scannerRef} style={[styles.toolCard, { backgroundColor: colors.cardBg }]} onPress={onOpenScanner} activeOpacity={0.9}>
              <View style={[styles.iconCircle, { backgroundColor: '#e8f5e9' }]}><Ionicons name="scan" size={28} color={colors.primary} /></View>
              <Text style={[styles.toolTitle, { color: colors.text }]}>Scan Tree</Text>
              <Text style={[styles.toolDesc, { color: colors.textSub }]}>Identify species</Text>
            </TouchableOpacity>

            <TouchableOpacity ref={mapRef} style={[styles.toolCard, { backgroundColor: colors.cardBg }]} onPress={() => onOpenMap()} activeOpacity={0.9}>
              <View style={[styles.iconCircle, { backgroundColor: '#e3f2fd' }]}><Ionicons name="map" size={28} color={colors.secondary} /></View>
              <Text style={[styles.toolTitle, { color: colors.text }]}>Park Map</Text>
              <Text style={[styles.toolDesc, { color: colors.textSub }]}>Navigate & Find</Text>
            </TouchableOpacity>
          </View>

          {/* --- SECTION 2: MY JOURNEY --- */}
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 25 }]}>My Journey</Text>
          <View ref={statsRef} collapsable={false}>
            <LinearGradient
              colors={darkMode ? ['#2c3e50', '#000000'] : ['#4b6b3c', '#2e4a25']}
              start={{x: 0, y: 0}} end={{x: 1, y: 1}}
              style={styles.statsCard}
            >
              <View style={styles.statsRow}>
                <View>
                  <Text style={styles.statsLabel}>Eco-Dex Status</Text>
                  <Text style={styles.statsValue}>
                    {Math.round(progressPercent)}% 
                    <Text style={{fontSize: 14, fontWeight:'400'}}></Text>
                  </Text>
                </View>
                <View style={[styles.badgeContainer, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Ionicons name={badge.icon as any} size={32} color={badge.color} />
                </View>
              </View>
                <View style={styles.progressBarBg}><View style={[styles.progressBarFill, { width: `${progressPercent}%` }]} /></View>
                <Text style={styles.statsFooter}>{scannedCount} of {totalTrees} Native Species Discovered</Text>
              </LinearGradient>
          </View>

          {/* --- SECTION 3: RECENT DISCOVERIES --- */}
          <View style={styles.flexRowBetween}>
              <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 25 }]}>Recent Discoveries</Text>
          </View>

          {recentTrees.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.cardBg }]}>
              <Text style={{color: colors.textSub}}>No discoveries yet. Start scanning!</Text>
            </View>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingVertical: 5 }}>
              {recentTrees.map((item, index) => (
                <TouchableOpacity 
                  key={index} 
                  style={[styles.recentCard, { backgroundColor: colors.cardBg }]}
                  onPress={() => handleRecentClick(item)}
                  activeOpacity={0.8}
                >
                  <CachedImage uri={getImageUrl(item)} style={styles.recentImage} />
                  <View style={styles.recentInfo}>
                    <Text style={[styles.recentName, { color: colors.text }]} numberOfLines={1}>{item.common_name}</Text>
                    <Text style={styles.recentType}>{item.type}</Text>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* --- SECTION 4: DAILY WISDOM --- */}
          <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 25 }]}>Daily Wisdom</Text>
          <View style={[styles.triviaCard, { backgroundColor: colors.cardBg }]}>
            <View style={styles.triviaHeader}>
              <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
              <Text style={styles.triviaLabel}>DID YOU KNOW?</Text>
            </View>
            <Text style={[styles.triviaContent, { color: colors.text }]}>
                {/* Fallback to .text if .content is missing (for the old hardcoded array) */}
                "{dailyTrivia.content || dailyTrivia.text}"
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* --- MODAL 1: EDIT USERNAME --- */}
      <Modal animationType="slide" transparent={true} visible={isEditingName} onRequestClose={() => setIsEditingName(false)}>
        <View style={styles.alertOverlay}>
            <View style={styles.alertCard}>
                <Text style={styles.alertTitle}>Change Name</Text>
                <TextInput 
                    style={styles.nameInput} 
                    value={tempName} 
                    onChangeText={setTempName} 
                    placeholder="Enter your name" 
                    autoFocus 
                    maxLength={15}
                />
                <View style={{flexDirection: 'row', gap: 10, marginTop: 15, width: '100%'}}>
                    <TouchableOpacity style={[styles.alertButton, {backgroundColor: '#ccc', flex: 1}]} onPress={() => setIsEditingName(false)}>
                        <Text style={styles.alertButtonText}>Cancel</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={[styles.alertButton, {flex: 1}]} onPress={saveUsername}>
                        <Text style={styles.alertButtonText}>Save</Text>
                    </TouchableOpacity>
                </View>
                
            </View>
        </View>
      </Modal>

      {/* --- MODAL 2: ITEM DETAILS (Eco-Card) --- */}
      <Modal animationType="fade" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
            <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setModalVisible(false)} />
            {selectedItem && (
                <View style={styles.cardContainer}>
                    <View style={styles.cardImageWrapper}>
                        <CachedImage uri={getImageUrl(selectedItem)} style={styles.cardImage} />
                        <View style={styles.cardIconBadge}><Ionicons name={selectedItem.type === 'TREE' ? "leaf" : "location"} size={20} color="#fff" /></View>
                    </View>
                    <View style={styles.cardBody}>
                        <View style={styles.headerSection}>
                            <Text style={styles.cardTitle}>{selectedItem.common_name || selectedItem.name}</Text>
                            <Text style={styles.cardSubtitle}>{selectedItem.scientific_name || (selectedItem.type === 'TREE' ? 'Native Species' : 'Point of Interest')}</Text>
                        </View>
                        <View style={styles.tagsRow}>
                            <View style={styles.tagPill}><Text style={styles.tagPillText}>{selectedItem.type}</Text></View>
                        </View>
                        {selectedItem.type === 'TREE' && (
                            <View style={styles.seasonContainer}>
                                <Text style={styles.seasonHeader}>SEASONAL GUIDE</Text>
                                <View style={styles.seasonRow}>
                                    <View style={[styles.seasonBox, { backgroundColor: '#fdf2f8', borderColor: '#fbcfe8' }]}>
                                        <Ionicons name="rose" size={18} color="#db2777" />
                                        <View style={{marginLeft: 8, flex: 1}}>
                                            <Text style={styles.seasonLabel}>FLOWERING</Text>
                                            <Text style={styles.seasonValue}>{selectedItem.flowering_season || "N/A"}</Text>
                                        </View>
                                    </View>
                                    <View style={[styles.seasonBox, { marginTop: 8, backgroundColor: '#fff7ed', borderColor: '#fed7aa' }]}>
                                        <Ionicons name="basket" size={18} color="#ea580c" />
                                        <View style={{marginLeft: 8, flex: 1}}>
                                            <Text style={styles.seasonLabel}>HARVEST</Text>
                                            <Text style={styles.seasonValue}>{selectedItem.harvest_season || "N/A"}</Text>
                                        </View>
                                    </View>
                                </View>
                            </View>
                        )}
                        <ScrollView style={styles.descContainer} showsVerticalScrollIndicator={true}>
                            <Text style={styles.cardDesc}>{selectedItem.description || selectedItem.desc || "Description not available in offline history. Rescan to fetch latest details."}</Text>
                        </ScrollView>
                        <View style={styles.cardActions}>
                            <TouchableOpacity style={styles.navButton} onPress={handleNavigate}>
                                <Ionicons name="navigate" size={20} color="#fff" /><Text style={styles.navButtonText}>Go There</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={[styles.iconButtons, isSpeaking && styles.activeSpeaking]} onPress={handleSpeak}>
                                <Ionicons name={isSpeaking ? "stop" : "volume-high"} size={22} color="#1B3124" />
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.iconButtons} onPress={() => setModalVisible(false)}>
                                <Ionicons name="close" size={24} color="#666" />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>
            )}
        </View>
      </Modal>

      {/* --- MODAL 3: CUSTOM ERROR ALERT --- */}
      <Modal animationType="fade" transparent={true} visible={showErrorModal} onRequestClose={() => setShowErrorModal(false)}>
        <View style={styles.alertOverlay}>
          <View style={styles.alertCard}>
            <View style={styles.alertIconContainer}>
              <Ionicons name="location-outline" size={32} color="#fff" />
            </View>
            <Text style={styles.alertTitle}>Location Not Available</Text>
            <Text style={styles.alertMessage}>We don't have GPS coordinates for this item yet. Please try exploring the map manually!</Text>
            <TouchableOpacity style={styles.alertButton} onPress={() => setShowErrorModal(false)}>
              <Text style={styles.alertButtonText}>Understood</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  headerContainer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 60, paddingBottom: 10 },
  greeting: { fontSize: 14, fontFamily: 'Poppins_400Regular' },
  username: { fontSize: 22, fontFamily: 'Poppins_700Bold' },
  iconButton: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', elevation: 2 },
  sectionTitle: { fontSize: 16, fontFamily: 'Poppins_600SemiBold', marginBottom: 12 },
  statsCard: { borderRadius: 24, padding: 16, elevation: 8, shadowColor: '#4b6b3c', shadowOpacity: 0.3, shadowOffset: {width:0, height:10} },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 2 },
  statsLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  statsValue: { color: '#fff', fontSize: 28, fontFamily: 'Poppins_700Bold' },
  badgeContainer: { padding: 5, borderRadius: 50, borderWidth: 1, borderColor: 'rgba(255,255,255,0.3)' },
  progressBarBg: { height: 6, backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 10, overflow: 'hidden', marginBottom: 5 },
  progressBarFill: { height: '100%', backgroundColor: '#fff', borderRadius: 10 },
  statsFooter: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  toolsGrid: { flexDirection: 'row', gap: 15 },
  toolCard: { flex: 1, padding: 20, borderRadius: 20, alignItems: 'flex-start', justifyContent: 'space-between', height: 140, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10 },
  iconCircle: { width: 45, height: 45, borderRadius: 15, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  toolTitle: { fontSize: 16, fontFamily: 'Poppins_700Bold' },
  toolDesc: { fontSize: 12, fontFamily: 'Poppins_400Regular' },
  triviaCard: { padding: 20, borderRadius: 20, borderLeftWidth: 4, borderLeftColor: '#F59E0B', elevation: 2 },
  triviaHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 8, gap: 6 },
  triviaLabel: { color: '#F59E0B', fontWeight: 'bold', fontSize: 12 },
  triviaContent: { fontSize: 14, fontStyle: 'italic', lineHeight: 22 },
  flexRowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 25 },
  recentCard: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 16, marginRight: 12, width: 160, elevation: 2 },
  recentImage: { width: 40, height: 40, borderRadius: 10, marginRight: 10 },
  recentInfo: { flex: 1 },
  recentName: { fontSize: 13, fontFamily: 'Poppins_600SemiBold' },
  recentType: { fontSize: 10, color: '#888' },
  emptyState: { padding: 20, borderRadius: 16, alignItems: 'center' },
  
  modalOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.7)', padding: 20 },
  cardContainer: { width: '100%', height: '70%', backgroundColor: '#fff', borderRadius: 24, paddingTop: 60, paddingHorizontal: 20, paddingBottom: 24, shadowColor: "#000", shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.3, shadowRadius: 20, elevation: 10, position: 'relative' },
  cardImageWrapper: { position: 'absolute', top: -50, alignSelf: 'center', zIndex: 10, shadowColor: "#000", shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.2, shadowRadius: 5, elevation: 5 },
  cardImage: { width: 110, height: 110, borderRadius: 55, borderWidth: 4, borderColor: '#fff', backgroundColor: '#eee' },
  cardIconBadge: { position: 'absolute', bottom: 0, right: 0, backgroundColor: '#10b981', width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  cardBody: { flex: 1, width: '100%', alignItems: 'center' },
  headerSection: { alignItems: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 22, fontWeight: '800', color: '#1B3124', textAlign: 'center' },
  cardSubtitle: { fontSize: 14, fontStyle: 'italic', color: '#6b7280', marginTop: 2 },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, marginBottom: 10 },
  tagPill: { backgroundColor: '#f3f4f6', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12 },
  tagPillText: { fontSize: 11, fontWeight: '700', color: '#374151', textTransform: 'uppercase' },
  seasonContainer: { width: '100%', marginTop: 5, marginBottom: 15 },
  seasonHeader: { fontSize: 10, fontWeight: 'bold', color: '#9ca3af', marginBottom: 6, letterSpacing: 1 },
  seasonRow: { flexDirection: 'column' },
  seasonBox: { flexDirection: 'row', alignItems: 'center', padding: 10, borderRadius: 12, borderWidth: 1 },
  seasonLabel: { fontSize: 10, fontWeight: '700', color: '#666', marginBottom: 2 },
  seasonValue: { fontSize: 13, fontWeight: '600', color: '#333' },
  descContainer: { flex: 1, width: '100%', backgroundColor: '#fafafa', borderRadius: 12, padding: 12, marginBottom: 20, borderWidth: 1, borderColor: '#f0f0f0' },
  cardDesc: { fontSize: 14, color: '#4b5563', lineHeight: 22, textAlign: 'justify' },
  cardActions: { flexDirection: 'row', width: '100%', gap: 12, justifyContent: 'center', alignItems: 'center' },
  navButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: '#1B3124', paddingVertical: 14, borderRadius: 14, gap: 8, elevation: 2 },
  navButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  iconButtons: { width: 50, height: 50, borderRadius: 14, backgroundColor: '#f3f4f6', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#e5e7eb' },
  activeSpeaking: { backgroundColor: '#ffeeba', borderColor: '#ffc107' },
  alertOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0, 0, 0, 0.6)', padding: 20 },
  alertCard: { backgroundColor: '#fff', width: '85%', maxWidth: 320, borderRadius: 24, padding: 24, alignItems: 'center', elevation: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.25, shadowRadius: 8 },
  alertIconContainer: { backgroundColor: '#F59E0B', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', marginBottom: 16, borderWidth: 4, borderColor: '#fef3c7' },
  alertTitle: { fontSize: 20, fontFamily: 'Poppins_700Bold', color: '#1B3124', textAlign: 'center', marginBottom: 8 },
  alertMessage: { fontSize: 14, fontFamily: 'Poppins_400Regular', color: '#6b7280', textAlign: 'center', marginBottom: 24, lineHeight: 22 },
  alertButton: { backgroundColor: '#1B3124', paddingVertical: 12, paddingHorizontal: 32, borderRadius: 30, width: '100%', alignItems: 'center' },
  alertButtonText: { color: '#fff', fontFamily: 'Poppins_600SemiBold', fontSize: 16 },
  nameInput: { width: '100%', borderBottomWidth: 1, borderBottomColor: '#1B3124', padding: 8, fontSize: 18, marginTop: 10, textAlign: 'center' },
});