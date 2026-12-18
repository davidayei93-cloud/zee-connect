import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  sendEmailVerification,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider, BOOTSTRAPPED_ADMIN_EMAIL } from '../firebase/config';
import {
  getUserDoc,
  checkIsAdminRecord,
  getTalentProfile,
  getOrganisationByOwner,
  getMentorProfile,
  getUserNotifications,
} from '../firebase/services';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null);
  const [userDoc, setUserDoc] = useState(null);
  const [talentProfile, setTalentProfile] = useState(null);
  const [organisationProfile, setOrganisationProfile] = useState(null);
  const [mentorProfile, setMentorProfile] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadAccountContext = useCallback(async (user) => {
    if (!user) {
      setUserDoc(null);
      setTalentProfile(null);
      setOrganisationProfile(null);
      setMentorProfile(null);
      setNotifications([]);
      setIsAdmin(false);
      return;
    }

    setProfileLoading(true);
    try {
      const [docData, adminRecord] = await Promise.all([
        getUserDoc(user.uid),
        checkIsAdminRecord(user.uid),
      ]);

      const bootstrappedAdmin =
        user.emailVerified &&
        user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase();

      setIsAdmin(Boolean(adminRecord || bootstrappedAdmin));
      setUserDoc(docData);

      if (docData?.role === 'talent') {
        const tp = await getTalentProfile(user.uid);
        setTalentProfile(tp);
      } else {
        setTalentProfile(null);
      }

      if (docData?.role === 'organisation') {
        const op = await getOrganisationByOwner(user.uid);
        setOrganisationProfile(op);
      } else {
        setOrganisationProfile(null);
      }

      if (docData?.role === 'mentor') {
        const mp = await getMentorProfile(user.uid);
        setMentorProfile(mp);
      } else {
        setMentorProfile(null);
      }

      if (user.emailVerified) {
        const notifs = await getUserNotifications(user.uid);
        setNotifications(notifs || []);
      }
    } catch (err) {
      console.error('Failed to load user context:', err);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadAccountContext(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadAccountContext]);

  const refreshProfile = useCallback(async () => {
    if (auth.currentUser) {
      await auth.currentUser.reload();
      setFirebaseUser({ ...auth.currentUser });
      await loadAccountContext(auth.currentUser);
    }
  }, [loadAccountContext]);

  const refreshNotifications = useCallback(async () => {
    if (auth.currentUser && auth.currentUser.emailVerified) {
      const notifs = await getUserNotifications(auth.currentUser.uid);
      setNotifications(notifs || []);
    }
  }, []);

  const signInWithGoogle = async () => {
    const result = await signInWithPopup(auth, googleProvider);
    await loadAccountContext(result.user);
    return result.user;
  };

  const loginWithEmail = async (email, password) => {
    const result = await signInWithEmailAndPassword(auth, email, password);
    await loadAccountContext(result.user);
    return result.user;
  };

  const registerWithEmail = async (email, password, fullName) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    if (fullName) {
      await updateProfile(result.user, { displayName: fullName });
    }
    await sendEmailVerification(result.user);
    await loadAccountContext(result.user);
    return result.user;
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) throw new Error('No signed-in user.');
    await sendEmailVerification(auth.currentUser);
  };

  const sendResetPasswordEmail = async (email) => {
    await sendPasswordResetEmail(auth, email);
  };

  const confirmResetPassword = async (oobCode, newPassword) => {
    await confirmPasswordReset(auth, oobCode, newPassword);
  };

  const logout = async () => {
    await signOut(auth);
    setUserDoc(null);
    setTalentProfile(null);
    setOrganisationProfile(null);
    setMentorProfile(null);
    setNotifications([]);
    setIsAdmin(false);
  };

  const value = {
    firebaseUser,
    userDoc,
    talentProfile,
    organisationProfile,
    mentorProfile,
    notifications,
    isAdmin,
    authReady,
    profileLoading,
    signInWithGoogle,
    loginWithEmail,
    registerWithEmail,
    resendVerificationEmail,
    sendResetPasswordEmail,
    confirmResetPassword,
    logout,
    refreshProfile,
    refreshNotifications,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
