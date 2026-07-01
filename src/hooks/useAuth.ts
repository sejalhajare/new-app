import { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import {
  doc, getDoc, setDoc, serverTimestamp,
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuthStore } from '@/stores';
import type { UserProfile } from '@/types';

export function useAuth() {
  const { user, profile, loading, setUser, setProfile, setLoading, setInitialized } = useAuthStore();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const profileRef = doc(db, 'users', firebaseUser.uid);
          const snap       = await getDoc(profileRef);
          if (snap.exists()) {
            setProfile(snap.data() as UserProfile);
          } else {
            // First login — create minimal profile
            const newProfile: Partial<UserProfile> = {
              uid:         firebaseUser.uid,
              email:       firebaseUser.email || '',
              displayName: firebaseUser.displayName || 'Student',
              photoURL:    firebaseUser.photoURL || undefined,
              subjects:    [],
              xp:          0,
              level:       1,
              streak:      0,
              theme:       'light',
              notifications: true,
              createdAt:   new Date(),
              updatedAt:   new Date(),
            };
            await setDoc(profileRef, { ...newProfile, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
            setProfile(newProfile as UserProfile);
          }
        } catch (err) {
          console.error('Error loading profile:', err);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoading(false);
      setInitialized(true);
    });
    return unsub;
  }, []);

  return { user, profile, loading };
}
