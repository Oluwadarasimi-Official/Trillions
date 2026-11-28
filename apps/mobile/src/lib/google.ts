import { GoogleSignin, isErrorWithCode, isSuccessResponse, statusCodes } from '@react-native-google-signin/google-signin';
import { supabase } from './supabase';

export const GOOGLE_WEB_CLIENT_ID = '160713321951-3m81u5gkpsc6c12fhqn57gb0o4qb7cl5.apps.googleusercontent.com';

let configured = false;
function configure() {
  if (configured) return;
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, scopes: ['email', 'profile'] });
  configured = true;
}

/** Native Google account picker -> ID token -> Supabase session. Returns false if the user cancelled. */
export async function signInWithGoogle(): Promise<boolean> {
  configure();
  // The step label is attached to unexpected errors so the auth screen can say
  // exactly where sign-in failed (Play services / account picker / ID token / TRILLION).
  let step = 'Starting Google sign-in';
  try {
    step = 'Checking Google Play services';
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    step = 'Choosing a Google account';
    const res = await GoogleSignin.signIn();
    if (!isSuccessResponse(res)) return false;
    step = 'Getting the Google ID token';
    const idToken = res.data.idToken ?? (await GoogleSignin.getTokens()).idToken;
    if (!idToken) throw new Error('Google did not return an ID token.');
    step = 'Signing in to TRILLION';
    const { error } = await supabase.auth.signInWithIdToken({ provider: 'google', token: idToken });
    if (error) throw error;
    return true;
  } catch (e) {
    if (isErrorWithCode(e)) {
      if (e.code === statusCodes.SIGN_IN_CANCELLED) return false;
      if (e.code === statusCodes.IN_PROGRESS) return false;
      if (e.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) throw new Error('Google Play services are not available on this device.');
      if (String(e.code) === '10' || /DEVELOPER_ERROR/i.test(e.message)) {
        throw new Error('Google sign-in is not configured for this app build (DEVELOPER_ERROR). Check the Android OAuth client SHA-1.');
      }
    }
    const msg = (e as Error).message || 'Google sign-in failed.';
    // Known messages already say what went wrong; only label the step for the rest.
    if (/DEVELOPER_ERROR|Play services|ID token/i.test(msg)) throw e as Error;
    throw new Error(`Google sign-in failed at "${step}": ${msg}`);
  }
}

/** Clears the native Google session so the account picker shows next time. Never throws. */
export async function signOutGoogle() {
  try {
    configure();
    await GoogleSignin.signOut();
  } catch {}
}
