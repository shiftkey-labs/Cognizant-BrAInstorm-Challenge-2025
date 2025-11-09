/**
 * Minimal Firestore helpers for creating and updating user profile documents.
 */
import { db } from '@/lib';
import { type User as UserType } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

const ensureUserDoc = async (user: UserType) => {
        const ref = doc(db, 'users', user.uid);
        const snap = await getDoc(ref);

        if (!snap.exists()) {
                await setDoc(ref, {
			uid: user.uid,
			email: user.email,
			displayName: user.displayName || '',
			photoURL: user.photoURL || '',
			createdAt: serverTimestamp(),
			updatedAt: serverTimestamp(),
		});
	}
};

const updateUserDoc = async (uid: string, data: Record<string, unknown>) => {
        const ref = doc(db, 'users', uid);

        await updateDoc(ref, {
                ...data,
                updatedAt: serverTimestamp(),
	});
};

export { ensureUserDoc, updateUserDoc };
