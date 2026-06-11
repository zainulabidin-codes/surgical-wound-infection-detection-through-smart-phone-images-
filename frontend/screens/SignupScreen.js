import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { auth, db } from '../config/firebase';
import { COLORS, TYPOGRAPHY } from '../config/theme';

export default function SignupScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSignup = async () => {
    setError('');
    setSuccess('');
    const trimmedEmail = email.trim();

    if (!name || !trimmedEmail || !password || !confirmPassword) {
      setError('Please fill in all fields');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmedEmail)) {
      setError('Please enter a valid email address');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('Creating your account...');

    try {
      const userCredential = await auth.createUserWithEmailAndPassword(trimmedEmail, password);
      const user = userCredential.user;

      setSuccess('Account created successfully! Redirecting...');
      setLoading(false);

      navigation.reset({
        index: 0,
        routes: [{ name: 'Main' }],
      });

      db.collection('users').doc(user.uid).set({
        name: name,
        email: trimmedEmail,
        createdAt: new Date().toISOString(),
      }).catch((firestoreError) => {
        console.error('Error saving user to Firestore:', firestoreError);
      });
    } catch (error) {
      setLoading(false);
      setSuccess('');

      let errorMessage = 'Signup failed. Please try again.';

      if (error.code) {
        switch (error.code) {
          case 'auth/email-already-in-use':
            errorMessage = 'An account with this email already exists. Please use a different email or sign in.';
            break;
          case 'auth/invalid-email':
            errorMessage = 'Invalid email address. Please check your email and try again.';
            break;
          case 'auth/weak-password':
            errorMessage = 'Password is too weak. Please use a stronger password (at least 6 characters).';
            break;
          case 'auth/network-request-failed':
            errorMessage = 'Network error. Please check your internet connection and try again.';
            break;
          case 'auth/operation-not-allowed':
            errorMessage = 'Email/password signup is not enabled. Please contact support.';
            break;
          case 'auth/invalid-api-key':
            errorMessage = 'Configuration error. Please contact support.';
            break;
          default:
            errorMessage = error.message || 'An unexpected error occurred. Please try again.';
        }
      } else {
        errorMessage = error.message || 'An unexpected error occurred. Please try again.';
      }

      setError(errorMessage);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.blobPrimary} pointerEvents="none" />
      <View style={styles.blobSecondary} pointerEvents="none" />

      <View style={styles.navbar}>
        <View style={styles.brand}>
          <View style={styles.brandIcon}>
            <Ionicons name="medical-outline" size={18} color={COLORS.lime} />
          </View>
          <Text style={styles.brandText}>Clinical Curator</Text>
        </View>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.navLink}>Login</Text>
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : null}
        style={styles.keyboardView}
        enabled={Platform.OS === 'ios'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.eyebrow}>Wound Detection System</Text>
              <Text style={styles.title}>Create Account</Text>
              <Text style={styles.subtitle}>Sign up to get started</Text>
            </View>

            <View style={styles.formCard}>
              <View style={styles.inputContainer}>
                <Text style={styles.label}>Full Name</Text>
                <View style={styles.inputShell}>
                  <MaterialCommunityIcons name="account-outline" size={18} color={COLORS.lime} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your full name"
                    placeholderTextColor={COLORS.textSoft}
                    value={name}
                    onChangeText={(text) => {
                      setName(text);
                      if (error) setError('');
                    }}
                    autoCapitalize="words"
                  />
                </View>
              </View>

              <View style={styles.inputContainer}>
                <Text style={styles.label}>Email Address</Text>
                <View style={styles.inputShell}>
                  <MaterialCommunityIcons name="email-outline" size={18} color={COLORS.lime} />
                  <TextInput
                    style={styles.input}
                    placeholder="Enter your email"
                    placeholderTextColor={COLORS.textSoft}
                    value={email}
                    onChangeText={(text) => {
                      setEmail(text);
                      if (error) setError('');
                    }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                  />
                </View>
              </View>

              <View style={styles.passwordGrid}>
                <View style={[styles.passwordColumn, styles.passwordColumnLeft]}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.inputShell}>
                    <MaterialCommunityIcons name="lock-outline" size={18} color={COLORS.lime} />
                    <TextInput
                      style={styles.input}
                      placeholder="Create a password"
                      placeholderTextColor={COLORS.textSoft}
                      value={password}
                      onChangeText={(text) => {
                        setPassword(text);
                        if (error) setError('');
                      }}
                      secureTextEntry={true}
                      autoCapitalize="none"
                      autoComplete="password-new"
                    />
                  </View>
                </View>

                <View style={styles.passwordColumn}>
                  <Text style={styles.label}>Confirm Password</Text>
                  <View style={styles.inputShell}>
                    <MaterialCommunityIcons name="lock-check-outline" size={18} color={COLORS.lime} />
                    <TextInput
                      style={styles.input}
                      placeholder="Confirm your password"
                      placeholderTextColor={COLORS.textSoft}
                      value={confirmPassword}
                      onChangeText={(text) => {
                        setConfirmPassword(text);
                        if (error) setError('');
                      }}
                      secureTextEntry={true}
                      autoCapitalize="none"
                      autoComplete="password-new"
                    />
                  </View>
                </View>
              </View>

              {error ? (
                <View style={styles.errorContainer}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {success ? (
                <View style={styles.successContainer}>
                  <Text style={styles.successText}>{success}</Text>
                </View>
              ) : null}

              <TouchableOpacity
                style={[styles.button, styles.primaryButton]}
                onPress={handleSignup}
                disabled={!!loading}
                activeOpacity={0.9}
              >
                <View style={styles.buttonHighlight} pointerEvents="none" />
                {loading ? (
                  <ActivityIndicator color={COLORS.black} />
                ) : (
                  <View style={styles.buttonContent}>
                    <Text style={styles.buttonText}>Create Account</Text>
                    <MaterialIcons name="arrow-forward" size={18} color={COLORS.black} style={styles.buttonIcon} />
                  </View>
                )}
              </TouchableOpacity>
            </View>

            <View style={styles.footer}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.linkText}>Log in here</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.badgeRow}>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>HIPAA Compliant</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>256-bit Encryption</Text>
              </View>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>Secure Hosting</Text>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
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
    top: -72,
    right: -56,
    width: 220,
    height: 220,
    borderRadius: 999,
    backgroundColor: 'rgba(168, 230, 60, 0.05)',
  },
  blobSecondary: {
    position: 'absolute',
    bottom: 60,
    left: -72,
    width: 260,
    height: 260,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 130, 31, 0.05)',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  navbar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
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
  navLink: {
    color: COLORS.lime,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.bold,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 14,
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
  title: {
    fontSize: TYPOGRAPHY.size.title,
    fontFamily: TYPOGRAPHY.font.display,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    color: COLORS.text,
    letterSpacing: TYPOGRAPHY.tracking.tight,
  },
  subtitle: {
    marginTop: 10,
    fontSize: TYPOGRAPHY.size.xl,
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.body,
    fontWeight: TYPOGRAPHY.weight.regular,
  },
  formCard: {
    width: '100%',
    backgroundColor: COLORS.surface,
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: COLORS.ghost,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 8,
  },
  inputContainer: {
    marginBottom: 18,
  },
  label: {
    fontSize: TYPOGRAPHY.size.xs,
    fontFamily: TYPOGRAPHY.font.body,
    fontWeight: TYPOGRAPHY.weight.bold,
    color: COLORS.lime,
    letterSpacing: TYPOGRAPHY.tracking.wider,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceAlt,
    borderRadius: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  input: {
    flex: 1,
    paddingVertical: 16,
    paddingLeft: 12,
    fontSize: TYPOGRAPHY.size.xl,
    fontFamily: TYPOGRAPHY.font.body,
    color: COLORS.text,
  },
  button: {
    borderRadius: 12,
    minHeight: 54,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 8,
  },
  primaryButton: {
    backgroundColor: COLORS.limeDim,
    shadowColor: COLORS.lime,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 6,
  },
  buttonHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '44%',
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonIcon: {
    marginLeft: 10,
  },
  buttonText: {
    color: COLORS.black,
    fontSize: TYPOGRAPHY.size.base,
    fontFamily: TYPOGRAPHY.font.display,
    fontWeight: TYPOGRAPHY.weight.extrabold,
    letterSpacing: TYPOGRAPHY.tracking.button,
    textTransform: 'uppercase',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  footerText: {
    color: COLORS.textMuted,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
  },
  linkText: {
    color: COLORS.lime,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.bold,
  },
  errorContainer: {
    backgroundColor: COLORS.alertBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: 'rgba(245, 130, 31, 0.18)',
  },
  errorText: {
    color: COLORS.orange,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.medium,
  },
  successContainer: {
    backgroundColor: COLORS.limeMutedBg,
    borderRadius: 12,
    padding: 12,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
  },
  successText: {
    color: COLORS.lime,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.base,
    fontWeight: TYPOGRAPHY.weight.medium,
  },
  passwordGrid: {
    flexDirection: 'row',
    marginBottom: 2,
  },
  passwordColumn: {
    flex: 1,
  },
  passwordColumnLeft: {
    marginRight: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 10,
    opacity: 0.4,
    marginTop: 8,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(38, 38, 38, 0.96)',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  badgeText: {
    color: COLORS.text,
    fontFamily: TYPOGRAPHY.font.body,
    fontSize: TYPOGRAPHY.size.sm,
    fontWeight: TYPOGRAPHY.weight.semibold,
    letterSpacing: 0.2,
  },
});

