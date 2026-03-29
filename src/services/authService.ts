// Authentication service functions
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut,
  updateProfile,
  deleteUser,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { FirebaseError } from 'firebase/app';
import { auth, db } from '../lib/firebase';

type AppRole = 'admin' | 'staff' | 'customer';

const normalizeRole = (role: unknown): AppRole | undefined => {
  if (typeof role !== 'string') {
    return undefined;
  }

  const normalized = role.toLowerCase();
  if (normalized === 'admin' || normalized === 'staff' || normalized === 'customer') {
    return normalized;
  }

  return undefined;
};

const getFirebaseErrorMessage = (error: unknown) => {
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case 'auth/invalid-credential':
        return 'Invalid email or password.';
      case 'auth/user-not-found':
        return 'No account found for this email.';
      case 'auth/wrong-password':
        return 'Invalid email or password.';
      case 'auth/invalid-login-credentials':
        return 'Invalid email or password.';
      case 'auth/user-disabled':
        return 'This account has been disabled.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      case 'auth/email-already-in-use':
        return 'This email is already registered. Try signing in instead.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/weak-password':
        return 'Password is too weak. Use at least 6 characters.';
      case 'auth/operation-not-allowed':
        return 'Email/password sign-up is disabled in Firebase Authentication.';
      case 'permission-denied':
        return 'Firestore denied access while creating your profile. Check Firestore rules.';
      case 'unavailable':
        return 'Firebase service is currently unavailable. Please try again.';
      default:
        return error.message;
    }
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Something went wrong. Please try again.';
};

export const signIn = async (
  email: string,
  password: string,
  expectedRole?: 'admin' | 'customer'
) => {
  try {
    const result = await signInWithEmailAndPassword(auth, email, password);
    const userDoc = await getDoc(doc(db, 'users', result.user.uid));
    const role = userDoc.exists() ? normalizeRole(userDoc.data().role) : undefined;

    if (!role) {
      await firebaseSignOut(auth);
      return {
        success: false,
        error: 'Could not verify your account role. Please contact support.',
      };
    }

    if (expectedRole) {
      const hasRoleMismatch = expectedRole === 'customer'
        ? role !== 'customer'
        : role === 'customer';

      if (hasRoleMismatch) {
        await firebaseSignOut(auth);

        return {
          success: false,
          error: `This account is registered as ${role}. Please select the matching account type and try again.`,
        };
      }
    }

    return { success: true, user: result.user, role };
  } catch (error) {
    return { success: false, error: getFirebaseErrorMessage(error) };
  }
};

export const signUp = async (
  email: string, 
  password: string, 
  name: string
) => {
  let user: FirebaseUser | null = null;

  try {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    user = result.user;

    // Update the user's display name
    await updateProfile(user, { displayName: name });

    // Save additional user data to Firestore
    // Security note: self-registration is customer-only.
    // Admin/staff roles must be assigned via trusted server/admin workflows.
    await setDoc(doc(db, 'users', user.uid), {
      name,
      email,
      role: 'customer',
      createdAt: serverTimestamp(),
    });

    return { success: true, user };
  } catch (error) {
    if (user) {
      try {
        await deleteUser(user);
      } catch {
        // Best-effort rollback; keep original error message.
      }
    }

    return { success: false, error: getFirebaseErrorMessage(error) };
  }
};

export const signOut = async () => {
  try {
    await firebaseSignOut(auth);
    return { success: true };
  } catch (error) {
    return { success: false, error: getFirebaseErrorMessage(error) };
  }
};