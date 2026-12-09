import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isFirebaseConfigured } from '../lib/firebase';
import type { Profile } from '../types/database';

interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  signInWithEmail: (email: string, password: string) => Promise<{ error: string | null }>;
  signUpWithEmail: (email: string, password: string, fullName: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadUserAndRole = async (firebaseUser: User) => {
    // Check admins/{uid} in Firestore (created manually in Firebase Console)
    let adminFlag = false;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      adminFlag = adminSnap.exists();
    } catch {
      adminFlag = false;
    }
    setIsAdmin(adminFlag);

    // Load or create users/{uid} profile
    const fallbackProfile: Profile = {
      id: firebaseUser.uid,
      email: firebaseUser.email,
      full_name: firebaseUser.displayName || '',
      role: adminFlag ? 'admin' : 'student',
      branch: null,
      skills: [],
      interests: [],
      city: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    try {
      const userRef = doc(db, 'users', firebaseUser.uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data();
        setProfile({
          ...fallbackProfile,
          full_name: data.full_name || firebaseUser.displayName || '',
          branch: data.branch || null,
          skills: data.skills || [],
          interests: data.interests || [],
          city: data.city || null,
          created_at: data.created_at || fallbackProfile.created_at,
          updated_at: data.updated_at || fallbackProfile.updated_at,
        });
      } else {
        await setDoc(userRef, {
          email: fallbackProfile.email,
          full_name: fallbackProfile.full_name,
          branch: null,
          skills: [],
          interests: [],
          city: null,
          created_at: fallbackProfile.created_at,
          updated_at: fallbackProfile.updated_at,
        });
        setProfile(fallbackProfile);
      }
    } catch {
      setProfile(fallbackProfile);
    }
  };

  const refreshProfile = async () => {
    if (user) {
      await loadUserAndRole(user);
    }
  };

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await loadUserAndRole(firebaseUser);
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
      setLoading(false);
    });

    return () => unsub();
  }, []);

  const signInWithEmail = async (email: string, password: string) => {
    if (!isFirebaseConfigured) {
      return { error: 'Firebase is not configured. Add VITE_FIREBASE_* keys to .env.' };
    }
    try {
      await signInWithEmailAndPassword(auth, email, password);
      return { error: null };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
        return { error: 'Email and password do not match.' };
      }
      return { error: msg };
    }
  };

  const signUpWithEmail = async (email: string, password: string, fullName: string) => {
    if (!isFirebaseConfigured) {
      return { error: 'Firebase is not configured. Add VITE_FIREBASE_* keys to .env.' };
    }
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      await updateProfile(cred.user, { displayName: fullName });
      await loadUserAndRole(cred.user);
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Signup failed' };
    }
  };

  const signInWithGoogle = async () => {
    if (!isFirebaseConfigured) {
      return { error: 'Firebase is not configured. Add VITE_FIREBASE_* keys to .env.' };
    }
    try {
      await signInWithPopup(auth, googleProvider);
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Google sign-in failed' };
    }
  };

  const resetPassword = async (email: string) => {
    if (!isFirebaseConfigured) {
      return { error: 'Firebase is not configured. Add VITE_FIREBASE_* keys to .env.' };
    }
    try {
      await sendPasswordResetEmail(auth, email);
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : 'Could not send reset email' };
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setProfile(null);
    setIsAdmin(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        signInWithEmail,
        signUpWithEmail,
        signInWithGoogle,
        resetPassword,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
