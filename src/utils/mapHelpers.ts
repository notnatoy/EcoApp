import * as FileSystem from 'expo-file-system/legacy';
import { Asset } from 'expo-asset';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../../lib/supabase'; 

const MAP_FILENAME = 'Map_Offline.png';

// 1. Ensure Map Image Exists Locally (OFFLINE-FIRST)
export const ensureMapImageExists = async (): Promise<string> => {
  const localUri = `${FileSystem.documentDirectory}${MAP_FILENAME}`;
  try {
    const fileInfo = await FileSystem.getInfoAsync(localUri);
    if (!fileInfo.exists) {
      const asset = Asset.fromModule(require('../../assets/Map.png'));
      await asset.downloadAsync();
      if (asset.localUri) {
        await FileSystem.copyAsync({ from: asset.localUri, to: localUri });
      }
    }
    return localUri;
  } catch (error) {
    console.error('Error preparing offline map:', error);
    return '';
  }
};

// 2. Fetch Data (UPDATED WITH FALLBACK)
export const fetchMapData = async () => {
  let trees = [];
  let pois = [];

  try {
    // --- TREES STRATEGY ---
    const offlineTrees = await AsyncStorage.getItem('offline_trees');
    if (offlineTrees) {
      trees = JSON.parse(offlineTrees);
    } else {
      // Fallback: If no offline data, try online
      console.log("No offline trees found, fetching online...");
      const { data } = await supabase.from('trees').select('*');
      if (data) trees = data;
    }

    // --- POIS STRATEGY  ---
    const offlinePois = await AsyncStorage.getItem('offline_pois');
    if (offlinePois) {
      pois = JSON.parse(offlinePois);
    } else {
      // Fallback: If no offline data, try online
      console.log("No offline POIs found, fetching online...");
      const { data } = await supabase.from('points_of_interest').select('*');
      if (data) {
        pois = data;
        // Optional: Save it for next time so it becomes offline-ready
        await AsyncStorage.setItem('offline_pois', JSON.stringify(data));
      }
    }

  } catch (e) {
    console.log("Error loading map data:", e);
  }

  return { trees, pois };
};