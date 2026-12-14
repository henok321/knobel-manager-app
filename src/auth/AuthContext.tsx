import { FirebaseError } from 'firebase/app';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from 'firebase/auth';
import {
  createContext,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';

import { api } from '../store/api.ts';
import store from '../store/store.ts';
import { auth as firebaseAuth } from './firebaseConfig.ts';

type LoginData = {
  email: string;
  password: string;
};

type AuthErrorCode = 'UNKNOWN_ERROR' | 'INVALID_CREDENTIALS';

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  loginAction: (loginData: LoginData) => Promise<AuthErrorCode | null>;
  logOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: false,
  loginAction: () => Promise.resolve(null),
  logOut: () => Promise.resolve(),
});

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const previousUid = useRef<string | null>(null);

  useEffect(
    () =>
      onAuthStateChanged(firebaseAuth, (currentUser) => {
        const uid = currentUser?.uid ?? null;
        if (uid !== previousUid.current) {
          previousUid.current = uid;
          store.dispatch(api.util.resetApiState());
        }
        setUser(currentUser);
        setLoading(false);
      }),
    [],
  );

  const loginAction = async ({
    email,
    password,
  }: LoginData): Promise<AuthErrorCode | null> => {
    try {
      await signInWithEmailAndPassword(firebaseAuth, email, password);
    } catch (error: unknown) {
      if (
        error instanceof FirebaseError &&
        error.code === 'auth/invalid-credential'
      ) {
        return 'INVALID_CREDENTIALS';
      }
      return 'UNKNOWN_ERROR';
    }
    return null;
  };

  const logOut = async () => {
    try {
      await signOut(firebaseAuth);
    } finally {
      localStorage.clear();
      store.dispatch(api.util.resetApiState());
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, loginAction, logOut }}>
      {children}
    </AuthContext.Provider>
  );
};

export { AuthContext, type LoginData };
