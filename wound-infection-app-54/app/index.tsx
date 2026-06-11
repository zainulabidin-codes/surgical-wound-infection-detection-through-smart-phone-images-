import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';

import { Fonts } from '@/constants/theme';
import { APP_ENDPOINTS, getBackendBaseUrl, getMlBaseUrl, loadPredictions, loadUsers, probeService, submitImageRequest } from '@/lib/dashboard-api';
import { auth, db } from '@/lib/firebase';

const ADMIN_EMAILS: string[] = [];

function readError(error: unknown) {
  if (error instanceof Error) {
    return error.message;
  }

  return String(error);
}

function formatDate(value?: string) {
  if (!value) {
    return 'Unknown';
  }

  const time = new Date(value).getTime();
  if (Number.isNaN(time)) {
    return value;
  }

  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(time);
}

function formatPercent(value?: number) {
  if (typeof value !== 'number' || Number.isNaN(value)) {
    return '—';
  }

  return `${(value * 100).toFixed(1)}%`;
}

export default function AdminDashboard() {
  const router = useRouter();

  const [authReady, setAuthReady] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [profileName, setProfileName] = useState('Admin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [accessDenied, setAccessDenied] = useState(false);

  const [users, setUsers] = useState<any[]>([]);
  const [predictions, setPredictions] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState('');

  const [backendProbe, setBackendProbe] = useState({ ok: false, detail: 'Checking...', loading: true });
  const [mlProbe, setMlProbe] = useState({ ok: false, detail: 'Checking...', loading: true });

  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [analysisMode, setAnalysisMode] = useState<'predict' | 'quality-check'>('predict');
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  useEffect(() => {
    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      setCurrentUser(user);
      setAuthReady(true);
      setAuthError('');
      setAccessDenied(false);

      if (!user) {
        setProfileName('Admin');
        setUsers([]);
        setPredictions([]);
        setDataLoading(false);
        return;
      }

      const allowed = ADMIN_EMAILS.length === 0 || ADMIN_EMAILS.includes((user.email || '').toLowerCase());
      if (!allowed) {
        setAccessDenied(true);
        setDataLoading(false);
        return;
      }

      const profileDoc = await db.collection('users').doc(user.uid).get();
      const profileData = profileDoc.exists ? profileDoc.data() : null;
      setProfileName((profileData?.name as string) || user.displayName || user.email || 'Admin');
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const loadDashboard = async () => {
      if (!currentUser) {
        setDataLoading(false);
        return;
      }

      const allowed = ADMIN_EMAILS.length === 0 || ADMIN_EMAILS.includes((currentUser.email || '').toLowerCase());
      if (!allowed) {
        setAccessDenied(true);
        setDataLoading(false);
        return;
      }

      setDataLoading(true);
      setDataError('');

      const [usersResult, predictionsResult, backendResult, mlResult] = await Promise.allSettled([
        loadUsers(),
        loadPredictions(),
        probeService(`${getBackendBaseUrl()}/health`, 'Node backend'),
        probeService(`${getMlBaseUrl()}/health`, 'ML service'),
      ]);

      setUsers(usersResult.status === 'fulfilled' ? usersResult.value : []);
      setPredictions(predictionsResult.status === 'fulfilled' ? predictionsResult.value : []);

      setBackendProbe(
        backendResult.status === 'fulfilled'
          ? { ok: backendResult.value.ok, detail: backendResult.value.detail, loading: false }
          : { ok: false, detail: readError(backendResult.reason), loading: false },
      );
      setMlProbe(
        mlResult.status === 'fulfilled'
          ? { ok: mlResult.value.ok, detail: mlResult.value.detail, loading: false }
          : { ok: false, detail: readError(mlResult.reason), loading: false },
      );

      const messages = [usersResult, predictionsResult, backendResult, mlResult]
        .filter((result) => result.status === 'rejected')
        .map((result: any) => readError(result.reason));

      setDataError(messages.join(' · '));
      setDataLoading(false);
    };

    void loadDashboard();
  }, [currentUser]);

  const metrics = useMemo(() => {
    const infected = predictions.filter((prediction) => prediction.riskLevel === 'infected').length;
    const healthy = predictions.filter((prediction) => prediction.riskLevel === 'healthy').length;
    const flagged = predictions.filter((prediction) => prediction.quality?.pass === false).length;

    return {
      users: users.length,
      predictions: predictions.length,
      infected,
      healthy,
      flagged,
      infectionRate: predictions.length ? infected / predictions.length : 0,
      latestPrediction: predictions[0],
      latestUser: users[0],
    };
  }, [predictions, users]);

  const handleSignIn = async () => {
    setAuthError('');

    if (!email || !password) {
      setAuthError('Enter email and password to continue.');
      return;
    }

    setAuthLoading(true);

    try {
      await auth.signInWithEmailAndPassword(email.trim(), password);
    } catch (error) {
      setAuthError(readError(error));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await auth.signOut();
    setSelectedImage(null);
    setAnalysisResult(null);
  };

  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.9,
      });

      if (!result.canceled) {
        setSelectedImage(result.assets[0]);
        setAnalysisError('');
        setAnalysisResult(null);
      }
    } catch (error) {
      setAnalysisError(readError(error));
    }
  };

  const handleRunTest = async () => {
    if (!selectedImage) {
      setAnalysisError('Pick an image before running the endpoint test.');
      return;
    }

    setAnalysisLoading(true);
    setAnalysisError('');
    setAnalysisResult(null);

    try {
      const endpoint = analysisMode === 'predict' ? '/image/predict' : '/image/quality-check';
      const backendResult = await submitImageRequest(getBackendBaseUrl(), endpoint, selectedImage);
      const directResult = await submitImageRequest(
        getMlBaseUrl(),
        analysisMode === 'predict' ? '/predict' : '/quality-check',
        selectedImage,
      );

      setAnalysisResult({ backend: backendResult, ml: directResult });
    } catch (error) {
      setAnalysisError(readError(error));
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!currentUser) {
      return;
    }

    setDataLoading(true);
    setDataError('');

    try {
      const [usersResult, predictionsResult, backendResult, mlResult] = await Promise.allSettled([
        loadUsers(),
        loadPredictions(),
        probeService(`${getBackendBaseUrl()}/health`, 'Node backend'),
        probeService(`${getMlBaseUrl()}/health`, 'ML service'),
      ]);

      setUsers(usersResult.status === 'fulfilled' ? usersResult.value : []);
      setPredictions(predictionsResult.status === 'fulfilled' ? predictionsResult.value : []);
      setBackendProbe(
        backendResult.status === 'fulfilled'
          ? { ok: backendResult.value.ok, detail: backendResult.value.detail, loading: false }
          : { ok: false, detail: readError(backendResult.reason), loading: false },
      );
      setMlProbe(
        mlResult.status === 'fulfilled'
          ? { ok: mlResult.value.ok, detail: mlResult.value.detail, loading: false }
          : { ok: false, detail: readError(mlResult.reason), loading: false },
      );

      const messages = [usersResult, predictionsResult, backendResult, mlResult]
        .filter((result) => result.status === 'rejected')
        .map((result: any) => readError(result.reason));

      setDataError(messages.join(' · '));
    } catch (error) {
      setDataError(readError(error));
    } finally {
      setDataLoading(false);
    }
  };

  if (!authReady) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <ActivityIndicator size="large" color="#b7ff4a" />
        <Text style={styles.helperText}>Preparing dashboard...</Text>
      </SafeAreaView>
    );
  }

  if (!currentUser) {
    return (
      <SafeAreaView style={styles.screen}>
        <View style={styles.bgGlowA} pointerEvents="none" />
        <View style={styles.bgGlowB} pointerEvents="none" />

        <ScrollView contentContainerStyle={styles.authContent} showsVerticalScrollIndicator={false}>
          <View style={styles.authHero}>
            <Text style={styles.kicker}>Clinical operations</Text>
            <Text style={styles.authTitle}>Admin dashboard</Text>
            <Text style={styles.authSubtitle}>
              Sign in to view Firestore data, service health, and the backend endpoints used by the app.
            </Text>

            <View style={styles.endpointPreviewGrid}>
              {APP_ENDPOINTS.map((group) => (
                <View key={group.title} style={styles.endpointPreviewCard}>
                  <Text style={styles.endpointPreviewTitle}>{group.title}</Text>
                  {group.items.map((item) => (
                    <View key={item} style={styles.endpointRow}>
                      <View style={styles.endpointDot} />
                      <Text style={styles.endpointText}>{item}</Text>
                    </View>
                  ))}
                </View>
              ))}
            </View>
          </View>

          <View style={styles.loginCard}>
            <Text style={styles.sectionLabel}>Firebase sign-in</Text>
            <Text style={styles.loginTitle}>Access the dashboard</Text>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Email</Text>
              <View style={styles.inputShell}>
                <MaterialCommunityIcons name="email-outline" size={18} color="#b7ff4a" />
                <TextInput
                  style={styles.input}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  placeholder="admin@clinic.com"
                  placeholderTextColor="#7f8ea3"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.inputShell}>
                <MaterialCommunityIcons name="lock-outline" size={18} color="#b7ff4a" />
                <TextInput
                  style={styles.input}
                  secureTextEntry
                  autoCapitalize="none"
                  autoComplete="password"
                  placeholder="••••••••"
                  placeholderTextColor="#7f8ea3"
                  value={password}
                  onChangeText={setPassword}
                />
              </View>
            </View>

            {authError ? <Text style={styles.errorText}>{authError}</Text> : null}

            <TouchableOpacity style={styles.primaryButton} onPress={handleSignIn} activeOpacity={0.9}>
              {authLoading ? <ActivityIndicator color="#07111f" /> : <Text style={styles.primaryButtonText}>Sign in</Text>}
            </TouchableOpacity>

            <Text style={styles.helperText}>
              The initial frontend allows any authenticated Firebase account. Add role claims after the dashboard shell is in place.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (accessDenied) {
    return (
      <SafeAreaView style={styles.centerScreen}>
        <Ionicons name="lock-closed-outline" size={40} color="#b7ff4a" />
        <Text style={styles.sectionTitle}>Access denied</Text>
        <Text style={styles.helperText}>This account is not allowed to use the admin dashboard yet.</Text>
        <TouchableOpacity style={styles.secondaryButton} onPress={handleSignOut} activeOpacity={0.9}>
          <Text style={styles.secondaryButtonText}>Sign out</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const recentPredictions = predictions.slice(0, 6);
  const recentUsers = users.slice(0, 6);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.bgGlowA} pointerEvents="none" />
      <View style={styles.bgGlowB} pointerEvents="none" />

      <ScrollView contentContainerStyle={styles.pageContent} showsVerticalScrollIndicator={false}>
        <View style={styles.pageShell}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.kicker}>Connected to the app</Text>
              <Text style={styles.pageTitle}>Admin dashboard</Text>
              <Text style={styles.pageSubtitle}>Signed in as {currentUser.email || profileName}</Text>
            </View>

            <View style={styles.headerActions}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => router.push('/(tabs)')} activeOpacity={0.9}>
                <MaterialIcons name="open-in-new" size={16} color="#dbe7f2" />
                <Text style={styles.secondaryButtonText}>Open app</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleRefresh} activeOpacity={0.9}>
                <MaterialIcons name="refresh" size={16} color="#dbe7f2" />
                <Text style={styles.secondaryButtonText}>Refresh</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.secondaryButton} onPress={handleSignOut} activeOpacity={0.9}>
                <MaterialIcons name="logout" size={16} color="#dbe7f2" />
                <Text style={styles.secondaryButtonText}>Sign out</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.heroPanel}>
            <View style={styles.heroLeft}>
              <Text style={styles.heroLabel}>Clinical operations center</Text>
              <Text style={styles.heroTitle}>Frontend first, wired to the real services.</Text>
              <Text style={styles.heroBody}>
                This dashboard reads the same Firebase project as the app, checks backend and ML health, and exercises the image analysis endpoints used in production.
              </Text>
            </View>

            <View style={styles.heroStats}>
              <View style={styles.heroStatCard}>
                <Text style={styles.heroStatValue}>{metrics.users}</Text>
                <Text style={styles.heroStatLabel}>Users</Text>
              </View>
              <View style={styles.heroStatCard}>
                <Text style={styles.heroStatValue}>{metrics.predictions}</Text>
                <Text style={styles.heroStatLabel}>Predictions</Text>
              </View>
              <View style={styles.heroStatCard}>
                <Text style={styles.heroStatValue}>{Math.round(metrics.infectionRate * 100)}%</Text>
                <Text style={styles.heroStatLabel}>Infected rate</Text>
              </View>
            </View>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>Endpoint map</Text>
            <Text style={styles.sectionHint}>These are the application touch points the dashboard currently depends on.</Text>
          </View>

          <View style={styles.endpointGrid}>
            {APP_ENDPOINTS.map((group) => (
              <View key={group.title} style={styles.endpointCard}>
                <Text style={styles.endpointTitle}>{group.title}</Text>
                {group.items.map((item) => (
                  <View key={item} style={styles.endpointRow}>
                    <View style={styles.endpointDot} />
                    <Text style={styles.endpointText}>{item}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>Service health</Text>
            <Text style={styles.sectionHint}>The dashboard checks backend and ML reachability directly.</Text>
          </View>

          <View style={styles.healthGrid}>
            <View style={styles.healthCard}>
              <View style={styles.healthHeader}>
                <Text style={styles.healthTitle}>Node backend</Text>
                <View style={[styles.statusPill, backendProbe.loading ? styles.statusLoading : backendProbe.ok ? styles.statusHealthy : styles.statusDown]}>
                  <Text style={styles.statusText}>{backendProbe.loading ? 'checking' : backendProbe.ok ? 'healthy' : 'down'}</Text>
                </View>
              </View>
              <Text style={styles.healthText}>{getBackendBaseUrl()}/health</Text>
              <Text style={styles.healthText}>{backendProbe.detail}</Text>
            </View>

            <View style={styles.healthCard}>
              <View style={styles.healthHeader}>
                <Text style={styles.healthTitle}>ML service</Text>
                <View style={[styles.statusPill, mlProbe.loading ? styles.statusLoading : mlProbe.ok ? styles.statusHealthy : styles.statusDown]}>
                  <Text style={styles.statusText}>{mlProbe.loading ? 'checking' : mlProbe.ok ? 'healthy' : 'down'}</Text>
                </View>
              </View>
              <Text style={styles.healthText}>{getMlBaseUrl()}/health</Text>
              <Text style={styles.healthText}>{mlProbe.detail}</Text>
            </View>

            <View style={styles.healthCard}>
              <View style={styles.healthHeader}>
                <Text style={styles.healthTitle}>Firestore sync</Text>
                <View style={[styles.statusPill, styles.statusHealthy]}>
                  <Text style={styles.statusText}>connected</Text>
                </View>
              </View>
              <Text style={styles.healthText}>users: {metrics.users}</Text>
              <Text style={styles.healthText}>predictions: {metrics.predictions}</Text>
              <Text style={styles.healthText}>quality flags: {metrics.flagged}</Text>
            </View>
          </View>

          <View style={styles.grid}>
            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Analysis console</Text>
                  <Text style={styles.panelTitle}>Test the live endpoints</Text>
                </View>

                <View style={styles.modeRow}>
                  <TouchableOpacity style={[styles.modeButton, analysisMode === 'predict' && styles.modeButtonActive]} onPress={() => setAnalysisMode('predict')} activeOpacity={0.9}>
                    <Text style={[styles.modeButtonText, analysisMode === 'predict' && styles.modeButtonTextActive]}>Predict</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.modeButton, analysisMode === 'quality-check' && styles.modeButtonActive]} onPress={() => setAnalysisMode('quality-check')} activeOpacity={0.9}>
                    <Text style={[styles.modeButtonText, analysisMode === 'quality-check' && styles.modeButtonTextActive]}>Quality</Text>
                  </TouchableOpacity>
                </View>
              </View>

              {selectedImage ? (
                <View style={styles.previewWrap}>
                  <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
                  <TouchableOpacity style={styles.previewClear} onPress={() => setSelectedImage(null)} activeOpacity={0.85}>
                    <MaterialIcons name="close" size={18} color="#07111f" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.previewEmpty}>
                  <MaterialCommunityIcons name="image-plus" size={34} color="#7f8ea3" />
                  <Text style={styles.previewTitle}>Choose one image</Text>
                  <Text style={styles.previewText}>Use the same file against the backend prediction and quality endpoints.</Text>
                </View>
              )}

              <View style={styles.analysisActions}>
                <TouchableOpacity style={styles.secondaryButton} onPress={handlePickImage} activeOpacity={0.9}>
                  <MaterialIcons name="photo-library" size={16} color="#dbe7f2" />
                  <Text style={styles.secondaryButtonText}>{selectedImage ? 'Replace image' : 'Choose image'}</Text>
                </TouchableOpacity>

                <TouchableOpacity style={styles.primaryButton} onPress={handleRunTest} activeOpacity={0.9}>
                  {analysisLoading ? <ActivityIndicator color="#07111f" /> : <Text style={styles.primaryButtonText}>Run endpoint test</Text>}
                </TouchableOpacity>
              </View>

              {analysisError ? <Text style={styles.errorText}>{analysisError}</Text> : null}

              {analysisResult ? (
                <View style={styles.jsonCard}>
                  <Text style={styles.jsonTitle}>Response</Text>
                  <Text style={styles.jsonText}>{JSON.stringify(analysisResult, null, 2)}</Text>
                </View>
              ) : null}
            </View>

            <View style={styles.panel}>
              <View style={styles.panelHeader}>
                <View>
                  <Text style={styles.sectionLabel}>Overview</Text>
                  <Text style={styles.panelTitle}>Firestore metrics</Text>
                </View>
                {dataLoading ? <ActivityIndicator color="#b7ff4a" /> : null}
              </View>

              {dataError ? <Text style={styles.sectionHint}>{dataError}</Text> : null}

              <View style={styles.metricGrid}>
                <View style={styles.metricCard}>
                  <Text style={styles.metricValue}>{metrics.users}</Text>
                  <Text style={styles.metricLabel}>Users</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricValue}>{metrics.predictions}</Text>
                  <Text style={styles.metricLabel}>Predictions</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricValue}>{metrics.infected}</Text>
                  <Text style={styles.metricLabel}>Infected</Text>
                </View>
                <View style={styles.metricCard}>
                  <Text style={styles.metricValue}>{metrics.healthy}</Text>
                  <Text style={styles.metricLabel}>Healthy</Text>
                </View>
              </View>

              <View style={styles.listCard}>
                <Text style={styles.listTitle}>Recent predictions</Text>
                {recentPredictions.length ? (
                  recentPredictions.map((prediction) => (
                    <View key={prediction.id} style={styles.listRow}>
                      <View style={styles.listMain}>
                        <View style={[styles.badge, prediction.riskLevel === 'infected' ? styles.badgeDanger : prediction.riskLevel === 'healthy' ? styles.badgeSafe : styles.badgeNeutral]}>
                          <Text style={styles.badgeText}>{prediction.riskLevel || 'unknown'}</Text>
                        </View>
                        <Text style={styles.listTitleText}>{prediction.userId || 'anonymous'}</Text>
                        <Text style={styles.listSubtitle}>{formatDate(prediction.timestamp)}</Text>
                      </View>
                      <Text style={styles.listMeta}>H {formatPercent(prediction.probabilities?.healthy)} · I {formatPercent(prediction.probabilities?.infected)}</Text>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>No predictions loaded yet.</Text>
                )}
              </View>
            </View>
          </View>

          <View style={styles.grid}>
            <View style={styles.panel}>
              <Text style={styles.panelTitle}>User directory</Text>
              {recentUsers.length ? (
                recentUsers.map((user) => (
                  <View key={user.id} style={styles.userRowCard}>
                    <View>
                      <Text style={styles.listTitleText}>{user.name || 'Unnamed user'}</Text>
                      <Text style={styles.listSubtitle}>{user.email}</Text>
                    </View>
                    <Text style={styles.listMeta}>{formatDate(user.createdAt)}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.emptyText}>No users loaded yet.</Text>
              )}
            </View>

            <View style={styles.panel}>
              <Text style={styles.panelTitle}>Live context</Text>
              <Text style={styles.contextText}>
                This frontend already connects to the same surfaces the app uses: Firebase auth, Firestore users and predictions, backend uploads, backend health, and the ML service health endpoint.
              </Text>

              <View style={styles.contextList}>
                <View style={styles.contextRow}>
                  <Text style={styles.contextLabel}>Backend health</Text>
                  <Text style={styles.contextValue}>{backendProbe.ok ? 'healthy' : 'down'}</Text>
                </View>
                <View style={styles.contextRow}>
                  <Text style={styles.contextLabel}>ML health</Text>
                  <Text style={styles.contextValue}>{mlProbe.ok ? 'healthy' : 'down'}</Text>
                </View>
                <View style={styles.contextRow}>
                  <Text style={styles.contextLabel}>Latest prediction</Text>
                  <Text style={styles.contextValue}>{metrics.latestPrediction ? formatDate(metrics.latestPrediction.timestamp) : 'None'}</Text>
                </View>
                <View style={styles.contextRow}>
                  <Text style={styles.contextLabel}>Latest user</Text>
                  <Text style={styles.contextValue}>{metrics.latestUser?.email || 'None'}</Text>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#07111f',
  },
  bgGlowA: {
    position: 'absolute',
    top: -120,
    right: -80,
    width: 260,
    height: 260,
    borderRadius: 999,
    backgroundColor: 'rgba(183, 255, 74, 0.12)',
  },
  bgGlowB: {
    position: 'absolute',
    bottom: -140,
    left: -100,
    width: 300,
    height: 300,
    borderRadius: 999,
    backgroundColor: 'rgba(27, 195, 255, 0.09)',
  },
  centerScreen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
    padding: 24,
    backgroundColor: '#07111f',
  },
  helperText: {
    color: '#b4c2d3',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    fontFamily: Fonts.sans,
  },
  authContent: {
    flexGrow: 1,
    padding: 24,
    gap: 22,
    justifyContent: 'center',
  },
  authHero: {
    gap: 14,
    maxWidth: 1200,
    width: '100%',
    alignSelf: 'center',
  },
  kicker: {
    color: '#b7ff4a',
    textTransform: 'uppercase',
    letterSpacing: 1.8,
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  authTitle: {
    color: '#f4f8fb',
    fontSize: 52,
    lineHeight: 58,
    fontFamily: Fonts.rounded,
    fontWeight: '800',
    maxWidth: 700,
  },
  authSubtitle: {
    color: '#b4c2d3',
    fontSize: 16,
    lineHeight: 24,
    fontFamily: Fonts.sans,
    maxWidth: 620,
  },
  endpointPreviewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  endpointPreviewCard: {
    minWidth: 240,
    flex: 1,
    padding: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(9, 18, 32, 0.8)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 8,
  },
  endpointPreviewTitle: {
    color: '#f4f8fb',
    fontSize: 15,
    fontWeight: '800',
    fontFamily: Fonts.sans,
  },
  endpointRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  endpointDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#b7ff4a',
  },
  endpointText: {
    color: '#dbe7f2',
    fontSize: 13,
    fontFamily: Fonts.mono,
  },
  loginCard: {
    maxWidth: 520,
    width: '100%',
    padding: 24,
    borderRadius: 28,
    backgroundColor: 'rgba(9, 18, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 18,
    alignSelf: 'center',
  },
  sectionLabel: {
    color: '#b7ff4a',
    textTransform: 'uppercase',
    letterSpacing: 1.3,
    fontSize: 11,
    fontFamily: Fonts.mono,
  },
  loginTitle: {
    color: '#f4f8fb',
    fontSize: 28,
    fontFamily: Fonts.rounded,
    fontWeight: '800',
  },
  inputGroup: {
    gap: 8,
  },
  inputLabel: {
    color: '#dbe7f2',
    fontSize: 14,
    fontFamily: Fonts.sans,
  },
  inputShell: {
    minHeight: 52,
    borderRadius: 16,
    paddingHorizontal: 14,
    gap: 10,
    alignItems: 'center',
    flexDirection: 'row',
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
  },
  input: {
    flex: 1,
    color: '#f4f8fb',
    fontSize: 15,
    fontFamily: Fonts.sans,
  },
  primaryButton: {
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 16,
    backgroundColor: '#b7ff4a',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  primaryButtonText: {
    color: '#07111f',
    fontSize: 15,
    fontWeight: '800',
    fontFamily: Fonts.sans,
  },
  secondaryButton: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: 'rgba(14, 25, 41, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButtonText: {
    color: '#dbe7f2',
    fontSize: 14,
    fontFamily: Fonts.sans,
    fontWeight: '700',
  },
  errorText: {
    color: '#ffb4b4',
    fontSize: 13,
    fontFamily: Fonts.sans,
  },
  pageContent: {
    padding: 24,
    paddingBottom: 40,
  },
  pageShell: {
    maxWidth: 1440,
    width: '100%',
    alignSelf: 'center',
    gap: 22,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  pageTitle: {
    color: '#f4f8fb',
    fontSize: 46,
    lineHeight: 52,
    fontFamily: Fonts.rounded,
    fontWeight: '800',
    marginTop: 4,
  },
  pageSubtitle: {
    color: '#9db0c2',
    fontSize: 15,
    fontFamily: Fonts.sans,
    marginTop: 4,
  },
  heroPanel: {
    padding: 24,
    borderRadius: 28,
    backgroundColor: 'rgba(9, 18, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 20,
    flexWrap: 'wrap',
  },
  heroLeft: {
    flex: 1,
    minWidth: 280,
    gap: 12,
  },
  heroLabel: {
    color: '#b7ff4a',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 1.3,
    fontFamily: Fonts.mono,
  },
  heroTitle: {
    color: '#f4f8fb',
    fontSize: 24,
    lineHeight: 34,
    fontFamily: Fonts.rounded,
    fontWeight: '800',
  },
  heroBody: {
    color: '#b4c2d3',
    fontSize: 15,
    lineHeight: 22,
    fontFamily: Fonts.sans,
    maxWidth: 760,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  heroStatCard: {
    minWidth: 120,
    borderRadius: 18,
    paddingVertical: 16,
    paddingHorizontal: 18,
    backgroundColor: 'rgba(14, 25, 41, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
  },
  heroStatValue: {
    color: '#f4f8fb',
    fontSize: 28,
    fontWeight: '800',
    fontFamily: Fonts.rounded,
  },
  heroStatLabel: {
    color: '#9db0c2',
    marginTop: 4,
    fontSize: 13,
    fontFamily: Fonts.sans,
  },
  sectionHeader: {
    gap: 6,
  },
  sectionHint: {
    color: '#9db0c2',
    fontSize: 14,
    lineHeight: 20,
    fontFamily: Fonts.sans,
  },
  endpointGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  endpointCard: {
    flex: 1,
    minWidth: 240,
    padding: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(9, 18, 32, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 10,
  },
  endpointTitle: {
    color: '#f4f8fb',
    fontSize: 16,
    fontFamily: Fonts.sans,
    fontWeight: '800',
  },
  healthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  healthCard: {
    flex: 1,
    minWidth: 240,
    padding: 18,
    borderRadius: 22,
    backgroundColor: 'rgba(9, 18, 32, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 6,
  },
  healthHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'center',
  },
  healthTitle: {
    color: '#f4f8fb',
    fontSize: 16,
    fontFamily: Fonts.sans,
    fontWeight: '800',
  },
  healthText: {
    color: '#9db0c2',
    fontSize: 13,
    lineHeight: 18,
    fontFamily: Fonts.mono,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusHealthy: {
    backgroundColor: 'rgba(183, 255, 74, 0.18)',
  },
  statusDown: {
    backgroundColor: 'rgba(255, 138, 138, 0.18)',
  },
  statusLoading: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  statusText: {
    color: '#f4f8fb',
    fontSize: 11,
    fontFamily: Fonts.mono,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  panel: {
    flex: 1,
    minWidth: 320,
    padding: 20,
    borderRadius: 24,
    backgroundColor: 'rgba(9, 18, 32, 0.92)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 16,
  },
  panelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 14,
    flexWrap: 'wrap',
  },
  panelTitle: {
    color: '#f4f8fb',
    fontSize: 24,
    fontFamily: Fonts.rounded,
    fontWeight: '800',
    marginTop: 4,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
  },
  modeButtonActive: {
    backgroundColor: '#b7ff4a',
    borderColor: '#b7ff4a',
  },
  modeButtonText: {
    color: '#dbe7f2',
    fontSize: 12,
    fontFamily: Fonts.sans,
    fontWeight: '700',
  },
  modeButtonTextActive: {
    color: '#07111f',
  },
  previewWrap: {
    position: 'relative',
    width: '100%',
    aspectRatio: 1.35,
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
  },
  previewImage: {
    width: '100%',
    height: '100%',
  },
  previewClear: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 34,
    height: 34,
    borderRadius: 999,
    backgroundColor: '#b7ff4a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewEmpty: {
    minHeight: 260,
    padding: 20,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(157, 179, 198, 0.28)',
  },
  previewTitle: {
    color: '#f4f8fb',
    fontSize: 18,
    fontFamily: Fonts.sans,
    fontWeight: '800',
  },
  previewText: {
    color: '#9db0c2',
    fontSize: 13,
    lineHeight: 19,
    fontFamily: Fonts.sans,
    textAlign: 'center',
    maxWidth: 420,
  },
  analysisActions: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
  },
  jsonCard: {
    gap: 10,
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
  },
  jsonTitle: {
    color: '#f4f8fb',
    fontSize: 14,
    fontFamily: Fonts.sans,
    fontWeight: '800',
  },
  jsonText: {
    color: '#dbe7f2',
    fontSize: 12,
    lineHeight: 18,
    fontFamily: Fonts.mono,
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  metricCard: {
    flex: 1,
    minWidth: 120,
    padding: 16,
    borderRadius: 18,
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 4,
  },
  metricValue: {
    color: '#f4f8fb',
    fontSize: 28,
    fontFamily: Fonts.rounded,
    fontWeight: '800',
  },
  metricLabel: {
    color: '#9db0c2',
    fontSize: 13,
    fontFamily: Fonts.sans,
  },
  listCard: {
    gap: 10,
  },
  listTitle: {
    color: '#f4f8fb',
    fontSize: 16,
    fontFamily: Fonts.sans,
    fontWeight: '800',
  },
  listRow: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    gap: 8,
  },
  listMain: {
    gap: 6,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  badgeDanger: {
    backgroundColor: 'rgba(255, 138, 138, 0.18)',
  },
  badgeSafe: {
    backgroundColor: 'rgba(183, 255, 74, 0.18)',
  },
  badgeNeutral: {
    backgroundColor: 'rgba(157, 179, 198, 0.18)',
  },
  badgeText: {
    color: '#f4f8fb',
    fontSize: 11,
    fontFamily: Fonts.mono,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  listTitleText: {
    color: '#f4f8fb',
    fontSize: 15,
    fontFamily: Fonts.sans,
    fontWeight: '700',
  },
  listSubtitle: {
    color: '#9db0c2',
    fontSize: 12,
    fontFamily: Fonts.sans,
  },
  listMeta: {
    color: '#dbe7f2',
    fontSize: 12,
    fontFamily: Fonts.mono,
  },
  userRowCard: {
    padding: 14,
    borderRadius: 16,
    backgroundColor: 'rgba(14, 25, 41, 0.95)',
    borderWidth: 1,
    borderColor: 'rgba(157, 179, 198, 0.18)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    alignItems: 'flex-start',
  },
  contextText: {
    color: '#b4c2d3',
    fontSize: 14,
    lineHeight: 21,
    fontFamily: Fonts.sans,
  },
  contextList: {
    gap: 12,
  },
  contextRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(157, 179, 198, 0.12)',
  },
  contextLabel: {
    color: '#9db0c2',
    fontSize: 13,
    fontFamily: Fonts.sans,
  },
  contextValue: {
    color: '#f4f8fb',
    fontSize: 13,
    fontFamily: Fonts.mono,
    textAlign: 'right',
  },
  emptyText: {
    color: '#9db0c2',
    fontSize: 13,
    fontFamily: Fonts.sans,
  },
});
