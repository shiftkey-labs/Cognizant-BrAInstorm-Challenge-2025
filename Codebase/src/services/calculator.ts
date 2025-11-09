/**
 * Firestore data helpers for storing and retrieving calculator results. Handles
 * migrating legacy sub-collection data into the new embedded array format and
 * enforces a rolling storage limit per user.
 */
import { db } from '@/lib';
import { collection, doc, getDocs, limit, onSnapshot, orderBy, query, runTransaction, type DocumentData, type FirestoreError, type QueryDocumentSnapshot, type Unsubscribe } from 'firebase/firestore';

type CalculatorId = 'carbon-footprint' | 'water-usage' | 'energy-savings';

interface SaveCalculatorResultInput {
	calculatorId: CalculatorId;
	result: number;
	unit: string;
	summary: string;
	inputs?: Record<string, unknown>;
	metadata?: Record<string, unknown>;
	createdAt?: Date;
}

interface CalculatorResult extends Omit<SaveCalculatorResultInput, 'createdAt'> {
	id: string;
	createdAt: Date | null;
}

interface StoredCalculatorResult extends Omit<SaveCalculatorResultInput, 'createdAt'> {
	id: string;
	createdAt: number;
}

const STORAGE_LIMIT = 50;

// Fall back to a timestamp-based id if the Web Crypto API is unavailable (for
// example during server-side rendering or unsupported browsers).
const generateId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

const serializeResult = (result: CalculatorResult): StoredCalculatorResult => ({
	...result,
	createdAt: result.createdAt?.getTime() ?? Date.now(),
});

const deserializeResult = (record: StoredCalculatorResult): CalculatorResult => ({
	...record,
	createdAt: Number.isFinite(record.createdAt) ? new Date(record.createdAt) : null,
});

const mapLegacySnapshot = (snapshot: QueryDocumentSnapshot<DocumentData>): CalculatorResult => {
	const data = snapshot.data() as SaveCalculatorResultInput & { createdAt?: { toDate: () => Date } };

	return {
		id: snapshot.id,
		calculatorId: data.calculatorId,
		result: data.result,
		unit: data.unit,
		summary: data.summary,
		inputs: data.inputs,
		metadata: data.metadata,
		createdAt: data.createdAt?.toDate?.() ?? null,
	};
};

// Always sort by newest first and enforce the per-user history limit.
const sortAndTrim = (entries: StoredCalculatorResult[]): StoredCalculatorResult[] =>
        entries
                .filter(Boolean)
                .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0))
                .slice(0, STORAGE_LIMIT);

const saveCalculatorResult = async (uid: string, payload: SaveCalculatorResultInput): Promise<CalculatorResult> => {
        if (!uid) {
                throw new Error('A valid user id is required to save calculator results.');
        }

        const userDocRef = doc(db, 'users', uid);
        const record: CalculatorResult = {
		id: generateId(),
		calculatorId: payload.calculatorId,
		result: payload.result,
		unit: payload.unit,
		summary: payload.summary,
		inputs: payload.inputs,
		metadata: payload.metadata,
		createdAt: payload.createdAt ?? new Date(),
	};

	const serialized = serializeResult(record);

        await runTransaction(db, async (transaction) => {
                const snapshot = await transaction.get(userDocRef);
                const existing = (snapshot.data()?.calculations as StoredCalculatorResult[] | undefined) ?? [];
                const updated = sortAndTrim([serialized, ...existing]);

                transaction.set(
			userDocRef,
			{
				calculations: updated,
			},
			{ merge: true }
		);
	});

	return record;
};

const listenToCalculatorResults = (uid: string, onData: (results: CalculatorResult[]) => void, onError?: (error: FirestoreError) => void): Unsubscribe => {
        const userDocRef = doc(db, 'users', uid);
        let fetchedLegacy = false;

        return onSnapshot(
                userDocRef,
                async (snapshot) => {
                        const history = (snapshot.data()?.calculations as StoredCalculatorResult[] | undefined) ?? [];

                        if (history.length) {
                                const parsed = sortAndTrim(history).map(deserializeResult);
                                onData(parsed);
                                return;
                        }

                        if (!fetchedLegacy) {
                                fetchedLegacy = true;
                                try {
                                        // Pull data from the legacy sub-collection so long-time
                                        // users do not lose their previously saved calculations.
                                        const legacy = await fetchLegacyCalculations(uid);
                                        onData(legacy);
                                } catch (error) {
                                        onError?.(error as FirestoreError);
                                }
				return;
			}

			if (!snapshot.exists()) {
				onData([]);
			}
		},
		(error) => {
			onError?.(error);
		}
	);
};

const fetchLegacyCalculations = async (uid: string): Promise<CalculatorResult[]> => {
        const calculationsRef = collection(db, 'users', uid, 'calculations');
        const calculationsQuery = query(calculationsRef, orderBy('createdAt', 'desc'), limit(STORAGE_LIMIT));
        const snapshot = await getDocs(calculationsQuery);

        return snapshot.docs.map(mapLegacySnapshot);
};

export type { CalculatorId, CalculatorResult, SaveCalculatorResultInput };
export { listenToCalculatorResults, saveCalculatorResult };
