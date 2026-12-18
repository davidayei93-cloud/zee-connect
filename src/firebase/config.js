import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, doc, getDocFromServer } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const BOOTSTRAPPED_ADMIN_EMAIL = 'davidayei93@gmail.com';

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
};

export function handleFirestoreError(error, operationType, path) {
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified ?? null,
      isAnonymous: auth.currentUser?.isAnonymous ?? null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo: (auth.currentUser?.providerData || []).map((provider) => ({
        providerId: provider.providerId || null,
        email: provider.email || null,
      })),
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration: Firestore client is offline.');
    }
  }
}

testConnection();

export const FIREBASE_CONSOLE_GUIDE = {
  projectId: firebaseConfig.projectId,
  emailPasswordSteps: [
    'Open Firebase Console and select project ' + firebaseConfig.projectId + '.',
    'Go to Build -> Authentication -> Sign-in method.',
    'Click Email/Password, enable the first toggle (Email/Password), and click Save.',
  ],
  storageSteps: [
    'Open Firebase Console -> Build -> Storage and click Get started.',
    'Choose your region and create the default storage bucket.',
    'Copy the rules from storage.rules in this repository into Storage -> Rules and click Publish.',
  ],
  adminSetupSteps: [
    'Sign in with the bootstrapped administrator email (' + BOOTSTRAPPED_ADMIN_EMAIL + ') using Google Sign-In or verified Email/Password.',
    'Open Admin Dashboard -> Settings -> Administrator Access to grant admin privileges to additional verified user UIDs via the admins collection.',
    'Never grant admin access by modifying a user profile role field directly in the client.',
  ],
};
