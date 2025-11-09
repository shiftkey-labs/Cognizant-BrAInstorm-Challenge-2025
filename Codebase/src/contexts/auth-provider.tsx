/**
 * React context that exposes Firebase authentication state across the app.
 * Handles subscription to auth changes and ensures a Firestore user document
 * exists for each signed-in account.
 */
import { auth } from '@/lib/firebase';
import { ensureUserDoc } from '@/services/user';
import type { User as UserType } from 'firebase/auth';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import type { ReactNode } from 'react';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

type AuthContextType = {
	user: UserType | null;
	loading: boolean;
	signOutUser: () => Promise<void>;
};

interface AuthProviderProps {
	children: ReactNode;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const AuthProvider = ({ children }: AuthProviderProps) => {
	const [user, setUser] = useState<UserType | null>(null);
	const [loading, setLoading] = useState<boolean>(true);

        useEffect(() => {
                const unSub = onAuthStateChanged(auth, async (user) => {
                        setUser(user);
                        setLoading(false);

                        if (user) {
                                try {
                                        // Guarantee that the Firestore document is created so
                                        // other services can safely write calculator history.
                                        await ensureUserDoc(user);
                                } catch {
                                        /* empty */
				}
			}
		});

		return () => unSub();
	}, []);

	const signOutUser = async () => {
		await signOut(auth);
	};

	const value = useMemo(
		() => ({
			user,
			loading,
			signOutUser,
		}),
		[user, loading]
	);

	return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

const useAuth = () => {
	const context = useContext(AuthContext);

	if (!context) {
		throw new Error('useAuth must be used within AuthProvider');
	}

	return context;
};

// eslint-disable-next-line react-refresh/only-export-components
export { AuthProvider, useAuth };
