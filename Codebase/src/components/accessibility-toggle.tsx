import { AnimatePresence, motion } from 'framer-motion';
import { Accessibility, Droplet, Pause, Play, Type } from 'lucide-react';
import { useEffect, useState, type ButtonHTMLAttributes } from 'react';

type AccessibilityToggleProps = {
	className?: string;
	buttonProps?: ButtonHTMLAttributes<HTMLButtonElement>;
};

type AccessibilityPreferences = {
	grayscale: boolean;
	largeText: boolean;
	reducedMotion: boolean;
};

const STORAGE_KEY = 'greenmirror-accessibility';

const defaultPreferences: AccessibilityPreferences = {
	grayscale: false,
	largeText: false,
	reducedMotion: false,
};

const loadPreferences = (): AccessibilityPreferences => {
	if (typeof window === 'undefined') {
		return defaultPreferences;
	}

	try {
		const stored = window.localStorage.getItem(STORAGE_KEY);
		if (stored) {
			return { ...defaultPreferences, ...JSON.parse(stored) };
		}
	} catch {
		/* noop */
	}

	return defaultPreferences;
};

const broadcastMotionPreference = (reducedMotion: boolean) => {
	if (typeof window === 'undefined') {
		return;
	}

	window.dispatchEvent(
		new CustomEvent('greenmirror:motion-preference', {
			detail: { reducedMotion },
		})
	);
};

const applyPreferences = (prefs: AccessibilityPreferences) => {
	if (typeof document === 'undefined') {
		return;
	}

	const root = document.documentElement;
	root.classList.toggle('grayscale', prefs.grayscale);
	root.classList.toggle('text-scale-large', prefs.largeText);
	root.classList.toggle('reduce-motion', prefs.reducedMotion);
	broadcastMotionPreference(prefs.reducedMotion);
};

const AccessibilityToggle = ({ className = '', buttonProps }: AccessibilityToggleProps) => {
	const [preferences, setPreferences] = useState<AccessibilityPreferences>(loadPreferences);
	const [menuOpen, setMenuOpen] = useState<boolean>(false);

	useEffect(() => {
		applyPreferences(preferences);
		if (typeof window !== 'undefined') {
			window.localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
		}
	}, [preferences]);

	const togglePreference = (key: keyof AccessibilityPreferences) => {
		setPreferences((prev) => ({
			...prev,
			[key]: !prev[key],
		}));
	};

	const resetPreferences = () => setPreferences(defaultPreferences);

	const MotionIcon = preferences.reducedMotion ? Play : Pause;

	return (
		<div
			className={`relative ${className}`}
			onMouseEnter={() => setMenuOpen(true)}
			onMouseLeave={() => setMenuOpen(false)}
			onFocus={() => setMenuOpen(true)}
			onBlur={(event) => {
				if (!event.currentTarget.contains(event.relatedTarget)) {
					setMenuOpen(false);
				}
			}}
		>
			<button
				type='button'
				onClick={() => setMenuOpen((prev) => !prev)}
				aria-label='Accessibility preferences'
				aria-expanded={menuOpen}
				className='select-none cursor-pointer rounded-full bg-blue-600 p-4 shadow-lg transition-all duration-300 ease-in-out hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400'
				{...buttonProps}
			>
				<Accessibility className='size-6 text-white' aria-hidden='true' />
			</button>

			<AnimatePresence>
				{menuOpen && (
					<motion.div
						key='accessibility-menu'
						initial={{ opacity: 0, x: 8, scale: 0.98 }}
						animate={{ opacity: 1, x: 0, scale: 1 }}
						exit={{ opacity: 0, x: 4, scale: 0.98 }}
						transition={{ duration: 0.2, ease: 'easeOut' }}
						className='absolute left-full ml-3 bottom-0 w-60 rounded-2xl border border-blue-100 bg-white p-4 shadow-lg focus-within:ring-2 focus-within:ring-blue-200'
					>
						<p className='text-xs font-semibold uppercase tracking-wide text-blue-500 mb-3'>Accessibility</p>

						<div className='space-y-2 text-sm'>
							<button
								type='button'
								onClick={() => togglePreference('grayscale')}
								className='w-full rounded-lg border border-gray-200 px-3 py-2 text-left font-medium text-gray-700 transition hover:border-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-200 flex items-center gap-2'
							>
								<Droplet className='size-4 text-blue-500' aria-hidden='true' />
								<span>{preferences.grayscale ? 'Restore color' : 'Grayscale mode'}</span>
							</button>

							<button
								type='button'
								onClick={() => togglePreference('largeText')}
								className='w-full rounded-lg border border-gray-200 px-3 py-2 text-left font-medium text-gray-700 transition hover:border-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-200 flex items-center gap-2'
							>
								<Type className='size-4 text-blue-500' aria-hidden='true' />
								<span>{preferences.largeText ? 'Default text size' : 'Larger text'}</span>
							</button>

							<button
								type='button'
								onClick={() => togglePreference('reducedMotion')}
								className='w-full rounded-lg border border-gray-200 px-3 py-2 text-left font-medium text-gray-700 transition hover:border-blue-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-200 flex items-center gap-2'
							>
								<MotionIcon className='size-4 text-blue-500' aria-hidden='true' />
								<span>{preferences.reducedMotion ? 'Enable animations' : 'Reduce motion'}</span>
							</button>

							<button
								type='button'
								onClick={resetPreferences}
								className='w-full rounded-lg border border-transparent px-3 py-2 text-left text-xs font-medium text-blue-600 hover:text-blue-700'
							>
								Reset preferences
							</button>
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</div>
	);
};

export { AccessibilityToggle };
