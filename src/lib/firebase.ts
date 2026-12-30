import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInAnonymously, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore, initializeFirestore, persistentLocalCache, persistentMultipleTabManager, type Firestore } from 'firebase/firestore';
import config from '../../firebase-applet-config.json';

const app = initializeApp(config);
function createDb(): Firestore {
  try {
    return initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }, config.firestoreDatabaseId);
  } catch {
    return getFirestore(app, config.firestoreDatabaseId);
  }
}
export const db = createDb();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
export const FIREBASE_PROJECT_ID = config.projectId;
export const FIRESTORE_DATABASE_ID = config.firestoreDatabaseId;
export enum OperationType { CREATE='create', UPDATE='update', DELETE='delete', LIST='list', GET='get', WRITE='write' }
export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null): never {
  console.error('Firestore operation failed', { operationType, path, code: (error as {code?: string})?.code });
  const code = (error as {code?: string})?.code;
  throw new Error(code === 'permission-denied'
    ? 'Firebase rechazó la operación. Revisá los permisos y la autenticación.'
    : code === 'unavailable'
      ? 'No se pudo conectar con Firebase. Revisá tu conexión.'
      : 'No se pudo completar la operación. Volvé a intentarlo.');
}
let tested = false;
export async function testConnection(): Promise<boolean> {
  if (tested) return true;
  try { await getDocFromServer(doc(db, 'test', 'connection')); tested = true; return true; }
  catch (err) { const code=(err as {code?:string})?.code; if (code==='permission-denied' || code==='not-found') { tested=true; return true; } return false; }
}
export async function checkAdminCustomClaim(user: User | null, forceRefresh = false): Promise<boolean> {
  if (!user || user.isAnonymous) return false;
  try { return (await user.getIdTokenResult(forceRefresh)).claims.admin === true; } catch { return false; }
}
export async function ensureAnonymousSession(): Promise<{disabled:boolean;error:string|null}> {
  if (auth.currentUser) return {disabled:false,error:null};
  try { await signInAnonymously(auth); return {disabled:false,error:null}; }
  catch (err) {
    const code=(err as {code?:string})?.code;
    return {disabled: code==='auth/operation-not-allowed' || code==='auth/admin-restricted-operation',
      error: code==='auth/operation-not-allowed' || code==='auth/admin-restricted-operation'
        ? 'La autenticación anónima no está habilitada en Firebase. Podés ver el mapa público o iniciar sesión con Google.'
        : 'No se pudo iniciar una sesión anónima. Revisá la configuración de Firebase.'};
  }
}
export async function signInAdminWithGoogle(): Promise<User> {
  return (await signInWithPopup(auth, googleProvider)).user;
}
export async function signOutSession(): Promise<void> { await signOut(auth); await ensureAnonymousSession(); }
export function subscribeAuthState(callback: (user: User|null)=>void): ()=>void {
  return onAuthStateChanged(auth, callback);
}
