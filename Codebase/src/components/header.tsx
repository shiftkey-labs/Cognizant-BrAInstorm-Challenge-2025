/**
 * Global navigation component that adapts its appearance based on scroll
 * position, header context, and authentication state. Handles responsive
 * behaviour for desktop and mobile menus and provides Google sign-in/out
 * actions.
 */
import { useAuth, useHeader } from '@/contexts';
import { auth, googleProvider } from '@/lib';
import { signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, Sprout, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';

type LocationState = {
	from?: {
		pathname?: string;
	};
};

const fadeUp = {
	hidden: {
		opacity: 0,
		y: 30,
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.6,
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

const mobileMenuAnim = {
	hidden: {
		opacity: 0,
		y: -20,
	},
	visible: {
		opacity: 1,
		y: 0,
		transition: {
			duration: 0.3,
			ease: 'easeOut' as const,
		},
	},
	exit: {
		opacity: 0,
		y: -10,
		transition: {
			duration: 0.2,
			ease: 'easeIn' as const,
		},
	},
};

const navLinks = ['/', '/calculators', '/chatbot', '/donate'];

const Header = () => {
        const { user, signOutUser } = useAuth();
        const { isInverted, isMenuOpen, toggleMenu, closeMenu, isScrolled } = useHeader();
        const navigate = useNavigate();
        const location = useLocation();

        const [busy, setBusy] = useState<boolean>(false);
        const firstMobileLinkRef = useRef<HTMLAnchorElement | null>(null);
        const from = (location.state as LocationState)?.from?.pathname || '/dashboard';

        useEffect(() => {
                if (!isMenuOpen) {
                        return;
                }

                // When the mobile menu opens, move focus to the first link to
                // improve keyboard navigation and accessibility.
                const timeout = window.setTimeout(() => {
                        firstMobileLinkRef.current?.focus();
                }, 0);

                return () => window.clearTimeout(timeout);
        }, [isMenuOpen]);

        const handleSignIn = async () => {
                setBusy(true);

                try {
                        await signInWithPopup(auth, googleProvider);

                        navigate(from, {
                                replace: true,
                        });
                } catch (error: unknown) {
			const e = error as {
				code?: string;
				message?: string;
			};

                        if (e.code?.includes('popup')) {
                                // Some browsers block pop-ups; fall back to a
                                // redirect-based flow so sign-in still works.
                                await signInWithRedirect(auth, googleProvider);
                        }

                        console.error(error);
                } finally {
			setBusy(false);
			closeMenu();
		}
	};

        // The header is transparent on hero sections but switches to a solid
        // background when scrolling past the fold for readability.
        const shouldUseSolidBackground = !isInverted && isScrolled;
        const headerBackgroundClass = isInverted ? 'bg-white' : shouldUseSolidBackground ? 'bg-green-800/90' : 'bg-transparent';

	return (
		<div className='fixed top-0 left-0 w-full z-30 flex justify-center pointer-events-none'>
			<motion.header variants={staggerContainer} initial='hidden' animate='visible' className={`pointer-events-auto h-20 w-full max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8 transition-all duration-300 ${headerBackgroundClass}`}>
				<motion.div variants={fadeUp}>
					<Link to='/' onClick={closeMenu} className='select-none cursor-pointer inline-flex items-center justify-center gap-2'>
						<Sprout className={`size-8 ${isInverted ? 'text-green-700' : 'text-white'}`} />
						<span className={`font-semibold text-xl lg:text-2xl ${isInverted ? 'text-green-700' : 'text-white drop-shadow-lg'}`}>GreenMirror</span>
					</Link>
				</motion.div>

				<div className='flex flex-1 items-center justify-end md:justify-between'>
					<motion.nav variants={fadeUp} className='hidden md:block'>
						<ul className='flex items-center justify-end gap-6'>
							{navLinks.map((path, idx) => (
								<motion.li key={idx} variants={fadeUp}>
									<NavLink to={path} className={isInverted ? 'nav-link-inverted' : 'nav-link'}>
										{path === '/'
											? 'Home'
											: path
													.replace('/', '')
													.replace('-', ' ')
													.replace(/\b\w/g, (char) => char.toUpperCase())}
									</NavLink>
								</motion.li>
							))}
						</ul>
					</motion.nav>

					<motion.div variants={fadeUp} className='flex items-center justify-end gap-4'>
						<div className='pb-1 hidden md:flex items-center justify-end gap-4'>
							{user ? (
								<>
									<NavLink to='/dashboard' className={isInverted ? 'nav-link-inverted' : 'nav-link'}>
										Dashboard
									</NavLink>

									<NavLink to='/profile' className={isInverted ? 'nav-link-inverted' : 'nav-link'}>
										Profile
									</NavLink>

									<button type='button' onClick={signOutUser} className='btn-primary'>
										Logout
									</button>
								</>
							) : (
								<button type='button' onClick={handleSignIn} className='btn-primary'>
									{busy ? 'Processing…' : 'Sign in with Google'}
								</button>
							)}
						</div>

						<motion.button
							type='button'
							onClick={toggleMenu}
							whileHover={{ scale: 1.1 }}
							whileTap={{ scale: 0.95 }}
							className='select-none cursor-pointer block md:hidden p-2 bg-white rounded-full transition-all duration-300 ease-in-out hover:bg-gray-200'
							aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
							aria-expanded={isMenuOpen}
							aria-controls='mobile-navigation'>
							{isMenuOpen ? <X className='size-6 text-green-700' /> : <Menu className='size-6 text-green-700' />}
						</motion.button>
					</motion.div>
				</div>

				<AnimatePresence>
					{isMenuOpen && (
						<>
							<motion.div className='fixed inset-0 bg-black/40 backdrop-blur-sm z-20 md:hidden' initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeMenu} />

							<motion.div variants={mobileMenuAnim} initial='hidden' animate='visible' exit='exit' className='fixed top-0 left-0 right-0 z-30 bg-white shadow-md md:hidden rounded-b-2xl p-6'>
								<nav id='mobile-navigation' aria-label='Primary'>
									<ul className='flex flex-col gap-4'>
										{navLinks.map((path, idx) => (
											<motion.li key={idx} variants={fadeUp}>
												<NavLink to={path} onClick={closeMenu} className='text-green-700 font-semibold' ref={idx === 0 ? firstMobileLinkRef : undefined}>
													{path === '/'
														? 'Home'
														: path
																.replace('/', '')
																.replace('-', ' ')
																.replace(/\b\w/g, (char) => char.toUpperCase())}
												</NavLink>
											</motion.li>
										))}

										{user && (
											<>
												<motion.li variants={fadeUp}>
													<NavLink to='/dashboard' onClick={closeMenu} className='text-green-700 font-semibold'>
														Dashboard
													</NavLink>
												</motion.li>

												<motion.li variants={fadeUp}>
													<NavLink to='/profile' onClick={closeMenu} className='text-green-700 font-semibold'>
														Profile
													</NavLink>
												</motion.li>
											</>
										)}
									</ul>
								</nav>

								{user ? (
									<button type='button' onClick={signOutUser} className='btn-primary w-full mt-6'>
										Logout
									</button>
								) : (
									<button type='button' onClick={handleSignIn} className='btn-primary w-full mt-6'>
										{busy ? 'Processing…' : 'Sign in with Google'}
									</button>
								)}
							</motion.div>
						</>
					)}
				</AnimatePresence>
			</motion.header>
		</div>
	);
};

export { Header };
