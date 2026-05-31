import React from 'react';
import { View, TouchableOpacity, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type Props = {
  currentTab: 'DASHBOARD' | 'MAP';
  onTabChange: (tab: 'DASHBOARD' | 'SCANNER' | 'MAP') => void;
};

export default function BottomTabs({ currentTab, onTabChange }: Props) {
  return (
    <View style={styles.container}>
      
      {/* Dashboard Tab */}
      <TouchableOpacity 
        style={styles.tab} 
        onPress={() => onTabChange('DASHBOARD')}
      >
        <Ionicons 
          name={currentTab === 'DASHBOARD' ? "home" : "home-outline"} 
          size={24} 
          color={currentTab === 'DASHBOARD' ? "#4b6b3c" : "#888"} 
        />
        <Text style={[styles.label, currentTab === 'DASHBOARD' && styles.activeLabel]}>
          Home
        </Text>
      </TouchableOpacity>

      {/* Scan Tab (Big Button in Middle) */}
      <TouchableOpacity 
        style={styles.scanTab} 
        onPress={() => onTabChange('SCANNER')}
      >
        <View style={styles.scanButtonCircle}>
          <Ionicons name="scan" size={30} color="#fff" />
        </View>
        <Text style={styles.label}>Scan</Text>
      </TouchableOpacity>

      {/* Map Tab */}
      <TouchableOpacity 
        style={styles.tab} 
        onPress={() => onTabChange('MAP')}
      >
        <Ionicons 
          name={currentTab === 'MAP' ? "map" : "map-outline"} 
          size={24} 
          color={currentTab === 'MAP' ? "#4b6b3c" : "#888"} 
        />
        <Text style={[styles.label, currentTab === 'MAP' && styles.activeLabel]}>
          Map
        </Text>
      </TouchableOpacity>

    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    height: 80,
    borderTopWidth: 1,
    borderTopColor: '#ddd',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingBottom: 10,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  scanTab: {
    alignItems: 'center',
    justifyContent: 'center',
    top: -15, 
  },
  scanButtonCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#2ecc71',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 5,
    elevation: 5,
    shadowColor: '#2ecc71',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  label: {
    fontSize: 10,
    color: '#888',
    marginTop: 2,
  },
  activeLabel: {
    color: '#4b6b3c',
    fontWeight: 'bold',
  },
});