import React, { useState, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { auth, db } from '../config/firebase';
import { COLORS, TYPOGRAPHY } from '../config/theme';

const getBackendUrl = () => {
  const hostUri = Constants.expoConfig?.hostUri ?? Constants.manifest?.debuggerHost;
  const host = hostUri ? hostUri.split(':')[0] : 'localhost';
  return `http://${host}:3000`;
};

const BACKEND_URL = getBackendUrl();

export default function MainScreen({ navigation }) {
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [galleryHovered, setGalleryHovered] = useState(false);
  const [cameraHovered, setCameraHovered] = useState(false);
  const pickerInProgress = useRef(false);

  const pickImage = async () => {
    if (pickerInProgress.current) return;
    setError(null);
    pickerInProgress.current = true;
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Required', 'Permission to access gallery is required.');
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!pickerResult.canceled) {
        setImage(pickerResult.assets[0]);
        setResult(null);
      }
    } catch (err) {
      console.error('Gallery error:', err);
      const message = err?.message || String(err);
      setError(message);
      Alert.alert('Gallery Error', message);
    } finally {
      pickerInProgress.current = false;
    }
  };

  const cameraInProgress = useRef(false);

  const takePhoto = async () => {
    if (cameraInProgress.current) return;
    setError(null);
    cameraInProgress.current = true;
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is required.');
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
      const cameraResult = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });
      if (!cameraResult.canceled) {
        setImage(cameraResult.assets[0]);
        setResult(null);
      }
    } finally {
      cameraInProgress.current = false;
    }
  };

  const uploadAndPredict = async () => {
    if (!image) {
      Alert.alert('No Image', 'Please select or capture an image first.');
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const formData = new FormData();

      if (Platform.OS === 'web') {
        const response = await fetch(image.uri);
        const blob = await response.blob();
        formData.append('file', blob, 'wound.jpg');
      } else {
        formData.append('file', {
          uri: image.uri,
          name: 'wound.jpg',
          type: 'image/jpeg',
        });
      }

      const res = await fetch(`${BACKEND_URL}/image/predict`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const txt = await res.text();
        let message = `Request failed (${res.status})`;
        try {
          const errData = JSON.parse(txt);
          message = errData.error || errData.detail || message;
        } catch (_) {}
        throw new Error(message);
      }

      const data = await res.json();
      setResult(data);

      if (auth.currentUser) {
        try {
          await db.collection('predictions').add({
            userId: auth.currentUser.uid,
            imageUri: image.uri,
            riskLevel: data.riskLevel,
            probabilities: data.probabilities,
            timestamp: new Date().toISOString(),
          });
        } catch (firestoreError) {
          console.error('Error saving prediction to Firestore:', firestoreError);
        }
      }
    } catch (err) {
      setError(err.message);
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await auth.signOut();
      navigation.replace('Login');
    } catch (logoutError) {
      Alert.alert('Error', 'Failed to logout. Please try again.');
    }
  };

  const clearImage = () => {
    setImage(null);
    setResult(null);
    setError(null);
    setLoading(false);
  };

  const isHighRisk = result?.riskLevel === 'infected';
  const qualitySummary = result?.quality?.pass
    ? 'Image is suitable for analysis.'
    : (result?.quality?.issues?.[0] || 'Review the image before running another analysis.');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.blobPrimary} pointerEvents="none" />
      <View style={styles.blobSecondary} pointerEvents="none" />

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandIcon}>
              <Ionicons name="medical-outline" size={18} color={COLORS.lime} />
            </View>
            <Text style={styles.brandText}>Clinical Curator</Text>
          </View>

          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.8}>
            <Ionicons name="log-out-outline" size={20} color={COLORS.textMuted} />
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.hero}>
          <Text style={styles.eyebrow}>AI-Powered Clinical Analysis</Text>
          <Text style={styles.heroTitle}>Wound Infection</Text>
          <Text style={styles.heroSubtitle}>Detection System</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Upload Wound Image</Text>
          <Text style={styles.cardDescription}>
            Capture or select an image to analyze for infection risk.
          </Text>

          <Pressable
            style={({ hovered, pressed }) => [
              styles.uploadZone,
              (hovered || pressed) ? styles.uploadZoneActive : null,
            ]}
          >
            {image && image.uri ? (
              <View style={styles.previewWrap}>
                <Image
                  source={{ uri: String(image.uri) }}
                  style={styles.preview}
                  resizeMode="cover"
                />
                <View style={styles.previewTag}>
                  <Ionicons name="image-outline" size={14} color={COLORS.lime} />
                  <Text style={styles.previewTagText}>Selected image</Text>
                </View>
              </View>
            ) : (
              <View style={styles.placeholderContainer}>
                <View style={styles.placeholderIconWrap}>
                  <Ionicons name="camera-outline" size={42} color={COLORS.lime} />
                </View>
                <Text style={styles.placeholderText}>No image selected</Text>
                <Text style={styles.placeholderSubtext}>
                  Use the buttons below to capture or upload a wound photo.
                </Text>
              </View>
            )}
          </Pressable>

          <View style={styles.buttonRow}>
            <Pressable
              style={({ hovered, pressed }) => [
                styles.actionButton,
                styles.secondaryButton,
                (hovered || pressed) ? styles.secondaryButtonActive : null,
                { marginRight: 6 },
              ]}
              onPress={pickImage}
              disabled={!!loading}
              onHoverIn={() => setGalleryHovered(true)}
              onHoverOut={() => setGalleryHovered(false)}
            >
              <Ionicons
                name="images-outline"
                size={20}
                color={galleryHovered ? COLORS.lime : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.secondaryButtonText,
                  { marginLeft: 8, color: galleryHovered ? COLORS.lime : COLORS.textMuted },
                ]}
              >
                Gallery
              </Text>
            </Pressable>

            <Pressable
              style={({ hovered, pressed }) => [
                styles.actionButton,
                styles.secondaryButton,
                (hovered || pressed) ? styles.secondaryButtonActive : null,
                { marginLeft: 6 },
              ]}
              onPress={takePhoto}
              disabled={!!loading}
              onHoverIn={() => setCameraHovered(true)}
              onHoverOut={() => setCameraHovered(false)}
            >
              <Ionicons
                name="camera-outline"
                size={20}
                color={cameraHovered ? COLORS.lime : COLORS.textMuted}
              />
              <Text
                style={[
                  styles.secondaryButtonText,
                  { marginLeft: 8, color: cameraHovered ? COLORS.lime : COLORS.textMuted },
                ]}
              >
                Camera
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={({ hovered, pressed }) => [
              styles.primaryButton,
              (!image || loading) ? styles.disabledButton : null,
              (hovered || pressed) ? styles.primaryButtonHover : null,
            ]}
            onPress={uploadAndPredict}
            disabled={!image || !!loading}
          >
            <View style={styles.primaryButtonOverlay} pointerEvents="none" />
            {loading ? (
              <ActivityIndicator color={COLORS.black} />
            ) : (
              <>
                <Ionicons name="analytics-outline" size={20} color={COLORS.black} />
                <Text style={[styles.primaryButtonText, { marginLeft: 8 }]}>Analyze Image</Text>
              </>
            )}
          </Pressable>
        </View>

        {result && (
          <View style={styles.resultCard}>
            <View style={styles.resultHeader}>
              <Text style={styles.resultHeaderText}>Analysis Result</Text>
            </View>

            <View style={styles.resultBody}>
              {image && image.uri ? (
                <Image
                  source={{ uri: String(image.uri) }}
                  style={styles.resultThumbnail}
                  resizeMode="cover"
                />
              ) : null}

              <View style={[styles.resultBadge, isHighRisk ? styles.highRiskBadge : styles.safeBadge]}>
                <Text style={[styles.resultBadgeText, isHighRisk ? styles.highRiskText : styles.safeText]}>
                  {isHighRisk ? 'High Risk' : 'Safe Finding'}
                </Text>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Wound Type</Text>
                <Text style={styles.infoValue}>{isHighRisk ? 'Infected wound' : 'Healthy wound'}</Text>
              </View>

              <View style={styles.infoCard}>
                <Text style={styles.infoLabel}>Recommended Action</Text>
                <Text style={styles.infoValue}>
                  {result.recommendation || 'Review the image and consult a clinician if symptoms worsen.'}
                </Text>
              </View>

              <Pressable style={styles.newButton} onPress={clearImage}>
                <Text style={styles.newButtonText}>New Analysis</Text>
              </Pressable>
            </View>
          </View>
        )}

        <View style={styles.bentoRow}>
          <View style={styles.bentoCard}>
            <View style={styles.bentoIconLime}>
              <Ionicons name="camera-outline" size={18} color={COLORS.lime} />
            </View>
            <Text style={styles.bentoTitle}>Capture Quality</Text>
            <Text style={styles.bentoText}>{qualitySummary}</Text>
          </View>

          <View style={styles.bentoCard}>
            <View style={styles.bentoIconOrange}>
              <Ionicons name="shield-checkmark-outline" size={18} color={COLORS.orange} />
            </View>
            <Text style={styles.bentoTitle}>Data Privacy</Text>
            <Text style={styles.bentoText}>Encrypted transfer and account-scoped storage.</Text>
          </View>
        </View>

        {error && (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle" size={24} color={COLORS.orange} />
            <Text style={[styles.errorText, { marginLeft: 12 }]}>{error}</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  blobPrimary: {
    position: 'absolute',
    top: -70,
    right: -56,
    width: 230,
    height: 230,
    borderRadius: 999,
    backgroundColor: 'rgba(168, 230, 60, 0.05)',
  },
  blobSecondary: {
    position: 'absolute',
    bottom: 140,
    left: -90,
    width: 280,
    height: 280,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 130, 31, 0.05)',
  },
  scrollContent: {
    padding: 20,
    paddingBottom: 44,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 22,
    paddingTop: 8,
    paddingBottom: 14,
    backgroundColor: 'rgba(28,28,28,0.80)',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.border,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    backgroundColor: 'rgba(168, 230, 60, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
    borderWidth: 1,
    borderColor: COLORS.ghost,
  },
  brandText: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: 17,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: 0.34,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  logoutText: {
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.md,
    fontWeight: TYPOGRAPHY.weight.semibold,
  },
  hero: {
    marginBottom: 18,
    paddingHorizontal: 4,
  },
  eyebrow: {
    color: COLORS.lime,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.sm,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: TYPOGRAPHY.tracking.wide,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  heroTitle: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: TYPOGRAPHY.size.hero,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: TYPOGRAPHY.tracking.tight,
  },
  heroSubtitle: {
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: TYPOGRAPHY.size.hero,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: TYPOGRAPHY.tracking.tight,
    marginTop: -2,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.ghost,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  cardTitle: {
    fontSize: TYPOGRAPHY.size.xxl,
    fontFamily: TYPOGRAPHY.font.display,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    color: COLORS.text,
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: TYPOGRAPHY.size.xl,
    color: COLORS.textMuted,
    marginBottom: 18,
    fontFamily: TYPOGRAPHY.font.body,
    lineHeight: 22,
  },
  uploadZone: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(168, 230, 60, 0.20)',
    borderStyle: 'dashed',
    padding: 14,
    marginBottom: 16,
  },
  uploadZoneActive: {
    borderColor: 'rgba(168, 230, 60, 0.45)',
    shadowColor: COLORS.lime,
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  previewWrap: {
    position: 'relative',
  },
  preview: {
    width: '100%',
    height: 240,
    borderRadius: 16,
    backgroundColor: COLORS.surface,
  },
  previewTag: {
    position: 'absolute',
    left: 12,
    bottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(28, 28, 28, 0.82)',
    borderWidth: 1,
    borderColor: COLORS.ghost,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  previewTagText: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.sm,
    fontWeight: TYPOGRAPHY.weight.semibold,
  },
  placeholderContainer: {
    minHeight: 240,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  placeholderIconWrap: {
    width: 84,
    height: 84,
    borderRadius: 28,
    backgroundColor: 'rgba(168, 230, 60, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(168, 230, 60, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  placeholderText: {
    marginTop: 4,
    fontSize: TYPOGRAPHY.size.lg,
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.body,
    fontWeight: TYPOGRAPHY.weight.semibold,
  },
  placeholderSubtext: {
    marginTop: 8,
    fontSize: TYPOGRAPHY.size.md,
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.body,
    textAlign: 'center',
    lineHeight: 19,
  },
  buttonRow: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    borderRadius: 14,
  },
  secondaryButton: {
    backgroundColor: COLORS.surfaceAlt,
    borderWidth: 1,
    borderColor: 'rgba(168, 230, 60, 0.25)',
  },
  secondaryButtonActive: {
    backgroundColor: 'rgba(46, 46, 46, 0.96)',
    borderColor: 'rgba(168, 230, 60, 0.45)',
  },
  secondaryButtonText: {
    fontSize: TYPOGRAPHY.size.base,
    fontFamily: TYPOGRAPHY.font.body,
    fontWeight: TYPOGRAPHY.weight.bold,
  },
  primaryButton: {
    backgroundColor: COLORS.limeDim,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 14,
    minHeight: 56,
    overflow: 'hidden',
    shadowColor: COLORS.lime,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 6,
  },
  primaryButtonHover: {
    shadowOpacity: 0.28,
  },
  primaryButtonOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '40%',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  primaryButtonText: {
    color: COLORS.black,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: TYPOGRAPHY.tracking.button,
    textTransform: 'uppercase',
  },
  disabledButton: {
    opacity: 0.5,
  },
  resultCard: {
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: COLORS.ghost,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  resultHeader: {
    backgroundColor: COLORS.orange,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  resultHeaderText: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: TYPOGRAPHY.tracking.caps,
    textTransform: 'uppercase',
  },
  resultBody: {
    padding: 18,
  },
  resultThumbnail: {
    width: '100%',
    height: 180,
    borderRadius: 16,
    marginBottom: 14,
    backgroundColor: COLORS.surfaceAlt,
  },
  resultBadge: {
    alignSelf: 'flex-start',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 7,
    marginBottom: 14,
  },
  highRiskBadge: {
    backgroundColor: COLORS.orangeMutedBg,
    borderColor: COLORS.orange,
  },
  safeBadge: {
    backgroundColor: COLORS.limeMutedBg,
    borderColor: COLORS.lime,
  },
  resultBadgeText: {
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.sm,
    fontWeight: TYPOGRAPHY.weight.bold,
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  highRiskText: {
    color: COLORS.orange,
  },
  safeText: {
    color: COLORS.lime,
  },
  infoCard: {
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },
  infoLabel: {
    color: COLORS.lime,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.xs,
    fontWeight: TYPOGRAPHY.weight.bold,
    letterSpacing: TYPOGRAPHY.tracking.wider,
    textTransform: 'uppercase',
    marginBottom: 8,
  },
  infoValue: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
    lineHeight: 20,
  },
  newButton: {
    marginTop: 6,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: COLORS.surfaceAlt,
    alignItems: 'center',
  },
  newButtonText: {
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: TYPOGRAPHY.size.md,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 18,
  },
  bentoCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.ghost,
  },
  bentoIconLime: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(168, 230, 60, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(168, 230, 60, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  bentoIconOrange: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(245, 130, 31, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(245, 130, 31, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  bentoTitle: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.display,
    fontSize: TYPOGRAPHY.size.lg,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    marginBottom: 8,
  },
  bentoText: {
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.md,
    lineHeight: 19,
  },
  errorCard: {
    backgroundColor: 'rgba(42, 21, 0, 0.96)',
    borderRadius: 18,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(245, 130, 31, 0.18)',
  },
  errorText: {
    flex: 1,
    color: COLORS.orange,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
  },
});

