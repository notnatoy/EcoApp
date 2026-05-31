import React, { useEffect, useState } from 'react';
import { View, Image, ActivityIndicator } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';

type Props = {
  uri: string;
  style: any;
};

export default function CachedImage({ uri, style }: Props) {
  const [localUri, setLocalUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkCache = async () => {
      try {
        if (!uri || uri.includes('placeholder')) {
            setLoading(false);
            return;
        }

        // Generate a unique filename based on the URL
        const fileName = uri.split('/').pop();
        const fileUri = `${FileSystem.documentDirectory}${fileName}`;

        const info = await FileSystem.getInfoAsync(fileUri);
        
        if (info.exists) {
          // 1. If exists locally, use it (OFFLINE MODE)
          setLocalUri(fileUri);
        } else {
          // 2. If not, download it (ONLINE MODE)
          await FileSystem.downloadAsync(uri, fileUri);
          setLocalUri(fileUri);
        }
      } catch (e) {
        console.log("Image caching error:", e);
      } finally {
        setLoading(false);
      }
    };

    checkCache();
  }, [uri]);

  if (loading) return <View style={[style, {justifyContent:'center', alignItems:'center', backgroundColor:'#eee'}]}><ActivityIndicator size="small" color="#4b6b3c"/></View>;
  
  if (localUri) return <Image source={{ uri: localUri }} style={style} />;
  
  // Fallback
  return <View style={[style, {justifyContent:'center', alignItems:'center', backgroundColor:'#eee'}]}><Ionicons name="leaf" size={24} color="#ccc"/></View>;
}