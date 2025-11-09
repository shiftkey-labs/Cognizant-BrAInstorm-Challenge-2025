import { PageHeader } from '@/components';
import { useAuth, useHeader } from '@/contexts';
import { auth } from '@/lib';
import { ensureUserDoc, updateUserDoc } from '@/services';
import { deleteUser, updateProfile } from 'firebase/auth';
import { motion } from 'framer-motion';
import { Trash2, User } from 'lucide-react';
import { useEffect, useState } from 'react';

const fadeUp = {
	hidden: {
		opacity: 0,
		y: 30,
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.8,
			ease: 'easeOut' as const,
		},
	},
};

const staggerContainer = {
	hidden: {},
	visible: {
		transition: {
			staggerChildren: 0.15,
			delayChildren: 0.3,
		},
	},
};

const ProfilePage = () => {
	const { user, signOutUser } = useAuth();
	const { setIsInverted } = useHeader();

	const [displayName, setDisplayName] = useState(user?.displayName || '');
	const [photoURL, setPhotoURL] = useState(user?.photoURL || '');
	const [avatarSrc, setAvatarSrc] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [message, setMessage] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => setIsInverted(true), [setIsInverted]);

	useEffect(() => {
		if (!photoURL) {
			setAvatarSrc(null);
			return;
		}

		let cancelled = false;
		const img = new Image();

		img.onload = () => {
			if (!cancelled) {
				setAvatarSrc(photoURL);
			}
		};

		img.onerror = () => {
			if (!cancelled) {
				setAvatarSrc(null);
			}
		};

		img.src = photoURL;

		return () => {
			cancelled = true;
		};
	}, [photoURL]);

	if (!user) {
		return null;
	}

	const handleSave = async (e: React.FormEvent) => {
		e.preventDefault();

		setSaving(true);
		setMessage(null);
		setError(null);

		try {
			await updateProfile(auth.currentUser!, {
				displayName,
				photoURL,
			});

			await ensureUserDoc(user);

			await updateUserDoc(user.uid, {
				displayName,
				photoURL,
			});

			setMessage('✅ Profile updated successfully.');
		} catch (err) {
			console.error(err);
			setError('Failed to update profile. Please try again.');
		} finally {
			setSaving(false);
		}
	};

	const handleDelete = async () => {
		if (!window.confirm('⚠️ Are you sure you want to permanently delete your account? This action cannot be undone.')) {
			return;
		}

		try {
			setDeleting(true);
			await deleteUser(auth.currentUser!);
			setMessage('Account deleted successfully.');
			signOutUser();
		} catch (err) {
			console.error(err);
			setError('Error deleting account. You may need to reauthenticate.');
			setDeleting(false);
		}
	};

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='My Profile 👤' description='Manage your account details, photo, and preferences. You can also delete your account here.' />

				<motion.div variants={fadeUp} className='max-w-3xl mx-auto my-12'>
					<div className='bg-white border border-green-100 rounded-2xl shadow-sm p-8'>
						{/* Avatar Preview */}
						<div className='flex flex-col items-center mb-8'>
							<div className='relative'>
								{avatarSrc ? (
									<img src={avatarSrc} alt='Profile avatar' className='w-24 h-24 rounded-full object-cover border-4 border-green-100 shadow-sm' />
								) : (
									<div className='w-24 h-24 rounded-full bg-green-100 flex items-center justify-center'>
										<User className='text-green-600 size-10' />
									</div>
								)}
							</div>
							<p className='mt-3 text-sm text-gray-500'>{user.email}</p>
						</div>

						{/* Edit Form */}
						<form onSubmit={handleSave} className='space-y-6'>
							<div>
								<label htmlFor='displayName' className='block mb-2 text-sm font-semibold text-green-800'>
									Display Name
								</label>
								<input id='displayName' type='text' className='text-input' value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder='Enter your display name' />
							</div>

							<div>
								<label htmlFor='photoURL' className='block mb-2 text-sm font-semibold text-green-800'>
									Photo URL
								</label>
								<input id='photoURL' type='url' className='text-input' value={photoURL} onChange={(e) => setPhotoURL(e.target.value)} placeholder='Paste a valid image URL' />
							</div>

							<div className='flex gap-4 items-center pt-4'>
								<button type='submit' className='btn-primary flex items-center gap-2' disabled={saving}>
									{saving ? 'Saving…' : 'Save Changes'}
								</button>
							</div>
						</form>

						{/* Messages */}
						{message && <p className='mt-4 text-sm font-medium text-green-700'>{message}</p>}
						{error && <p className='mt-4 text-sm font-medium text-red-600'>{error}</p>}

						<hr className='my-8 border-green-100' />

						{/* Delete Account */}
						<div>
							<h3 className='text-lg font-semibold text-red-700 mb-3'>Delete Account</h3>
							<p className='text-sm text-gray-600 mb-4'>This action will permanently remove your profile, data, and activity. You will need to re-register to use your account again.</p>

							<button type='button' onClick={handleDelete} className='btn-red w-full sm:w-auto' disabled={deleting}>
								<Trash2 className='size-5' />
								{deleting ? 'Deleting…' : 'Delete Account'}
							</button>
						</div>
					</div>
				</motion.div>
			</motion.section>
		</main>
	);
};

export { ProfilePage };
