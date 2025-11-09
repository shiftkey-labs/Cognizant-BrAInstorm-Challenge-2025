import backgroundImage from '@/assets/img/background.png';
import { useAuth, useHeader } from '@/contexts';
import { auth, googleProvider } from '@/lib';
import { signInWithPopup, signInWithRedirect } from 'firebase/auth';
import { motion } from 'framer-motion';
import { ArrowDown, Calculator, Globe2, HandCoins, HeartHandshake, Sparkles, Target, Users } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

type LocationState = {
	from?: {
		pathname?: string;
	};
};

const VIDEO_SPEED = 0.4;
const VIDEO_AUTO_PLAY = true;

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

const impactStats = [
	{ value: '28,400', label: 'kg CO₂ offset', detail: 'measured through user actions' },
	{ value: '9.2M', label: 'liters of water saved', detail: 'tracked via calculator logs' },
	{ value: '$182K', label: 'donations routed', detail: 'supporting verified partners' },
];

const actionSteps = [
	{
		title: 'Measure what matters',
		description: 'Use our calculators to understand your carbon, water, and energy footprint.',
		icon: <Target className='size-6 text-green-700' />,
	},
	{
		title: 'Find smarter habits',
		description: 'Get science-backed recommendations tailored to your lifestyle and home.',
		icon: <Sparkles className='size-6 text-green-700' />,
	},
	{
		title: 'Track your wins',
		description: 'Watch progress pile up on your dashboard and share milestones with friends.',
		icon: <Users className='size-6 text-green-700' />,
	},
];

const communityHighlights = [
	{
		city: 'Boulder, CO',
		impact: '213 households logged energy savings this season — enough to power 18 homes for a year.',
	},
	{
		city: 'Savannah, GA',
		impact: 'Local volunteers used GreenMirror data to justify installing 42 rain barrels community-wide.',
	},
	{
		city: 'Brooklyn, NY',
		impact: 'Families cut food waste by 27% after joining our carbon + diet challenges.',
	},
];

const learningMoments = [
	{ title: 'Host a zero-waste dinner night', readingTime: '5 min read', link: '/blog/zero-waste-dinner' },
	{ title: 'Choose a heat pump that fits your space', readingTime: '8 min read', link: '/blog/heat-pump-guide' },
	{ title: 'How to talk climate wins with your neighbors', readingTime: '6 min read', link: '/blog/community-convos' },
];

const HomePage = () => {
	const { user } = useAuth();
	const { setIsInverted } = useHeader();
	const navigate = useNavigate();
	const location = useLocation();
	const videoRef = useRef<HTMLVideoElement | null>(null);
	const infoSectionRef = useRef<HTMLElement | null>(null);

	const [busy, setBusy] = useState<boolean>(false);
	const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(false);
	const from = (location.state as LocationState)?.from?.pathname || '/dashboard';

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
				await signInWithRedirect(auth, googleProvider);
			}

			console.error(error);
		} finally {
			setBusy(false);
		}
	};

	const handleScrollDown = () => {
		infoSectionRef.current?.scrollIntoView({
			behavior: 'smooth',
			block: 'start',
		});
	};

	useEffect(() => {
		setIsInverted(false);

		if (videoRef.current) {
			videoRef.current.playbackRate = VIDEO_SPEED;
		}
	}, [setIsInverted]);

	useEffect(() => {
		if (typeof window === 'undefined') {
			return;
		}

		const applyMotionPreference = (shouldReduce: boolean) => {
			const video = videoRef.current;

			if (!video) {
				return;
			}

			if (shouldReduce) {
				video.pause();
			} else if (VIDEO_AUTO_PLAY) {
				void video.play().catch(() => {});
			}
		};

		const storedPrefs = window.localStorage.getItem('greenmirror-accessibility');
		if (storedPrefs) {
			try {
				const parsed = JSON.parse(storedPrefs) as { reducedMotion?: boolean };
				applyMotionPreference(Boolean(parsed.reducedMotion));
			} catch {
				applyMotionPreference(false);
			}
		}

		const handler = (event: Event) => {
			const customEvent = event as CustomEvent<{ reducedMotion: boolean }>;
			applyMotionPreference(Boolean(customEvent.detail?.reducedMotion));
		};

		window.addEventListener('greenmirror:motion-preference', handler);

		return () => {
			window.removeEventListener('greenmirror:motion-preference', handler);
		};
	}, []);

	useEffect(() => {
		if (typeof window === 'undefined') {
			return;
		}

		const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		const updatePreference = () => {
			setPrefersReducedMotion(mediaQuery.matches);
		};

		updatePreference();

		if (typeof mediaQuery.addEventListener === 'function') {
			mediaQuery.addEventListener('change', updatePreference);
			return () => mediaQuery.removeEventListener('change', updatePreference);
		}

		mediaQuery.addListener(updatePreference);

		return () => mediaQuery.removeListener(updatePreference);
	}, []);

	useEffect(() => {
		if (!videoRef.current) {
			return;
		}

		if (prefersReducedMotion) {
			videoRef.current.pause();
			return;
		}

		if (VIDEO_AUTO_PLAY) {
			void videoRef.current.play().catch(() => {
				// Ignore playback promise rejection (e.g., autoplay restrictions)
			});
		}
	}, [prefersReducedMotion]);

	return (
		<main className='relative min-h-screen overflow-x-hidden'>
			<div className='fixed top-0 left-0 w-full h-full overflow-hidden -z-10'>
				<video ref={videoRef} className='hidden md:block w-full h-full object-cover' src='https://www.pexels.com/download/video/2491282/' autoPlay={!prefersReducedMotion && VIDEO_AUTO_PLAY} loop={!prefersReducedMotion} muted playsInline preload='auto' disablePictureInPicture controls={prefersReducedMotion} />
				<img className='block md:hidden w-full h-full object-cover' src={backgroundImage} alt='Forest background' draggable={false} />
			</div>

			<div className='fixed inset-0 bg-black/60 pointer-events-none -z-10' />

			<section className='relative z-10 h-screen px-4 flex items-center justify-center'>
				<motion.div className='max-w-4xl flex flex-col items-center justify-center text-center' initial='hidden' animate='visible' transition={{ staggerChildren: 0.2, delayChildren: 0.3 }}>
					<motion.p variants={fadeUp} className='uppercase tracking-widest font-medium text-sm text-green-400'>
						Sustainability Starts With Us
					</motion.p>

					<motion.h1 variants={fadeUp} className='mt-2 font-bold text-4xl md:text-6xl text-white drop-shadow-lg'>
						{/* Together for a Greener Future 🌍 */}
						Join Us In Reflecting Change 🌍
					</motion.h1>

					<motion.p variants={fadeUp} className='max-w-xl mx-auto mt-4 text-lg text-white/90'>
						Join us in taking action against climate change — every step counts.
					</motion.p>

					<motion.div variants={fadeUp} className='w-full mt-8 mb-2 flex flex-col md:flex-row items-center justify-center gap-4'>
						{user ? (
							<Link to='/calculators' className='btn-primary w-full md:w-auto'>
								<Calculator className='size-6' />
								Explore Calculators
							</Link>
						) : (
							<button type='button' onClick={handleSignIn} className='btn-primary w-full md:w-auto'>
								{busy ? (
									'Processing…'
								) : (
									<>
										<HeartHandshake className='size-6' />
										Get Involved
									</>
								)}
							</button>
						)}

						<div className='hidden md:block h-6 w-[0.5px] rounded-full bg-white' />

						<Link to='/donate' className='btn-white w-full md:w-auto'>
							<HandCoins className='size-6' />
							Donate Now
						</Link>
					</motion.div>

					<motion.p
						variants={fadeUp}
						className='mt-6 text-sm text-white/90'
						transition={{
							duration: 0.8,
							ease: [0.4, 0.0, 0.2, 1],
						}}>
						Together, we can protect the planet and build a sustainable tomorrow.
					</motion.p>

					<motion.button
						type='button'
						onClick={handleScrollDown}
						initial={{ opacity: 0 }}
						animate={{ opacity: 1 }}
						transition={{ delay: 1.5, duration: 1 }}
						className={`select-none cursor-pointer absolute bottom-6 left-1/2 -translate-x-1/2 p-2 bg-white rounded-full transition-all duration-300 ease-in-out hover:bg-gray-200 ${prefersReducedMotion ? '' : 'animate-bounce'}`}
						aria-label='Scroll to featured calculators'>
						<ArrowDown className='size-6 text-green-700' aria-hidden='true' />
						<span className='sr-only'>Scroll to featured calculators</span>
					</motion.button>
				</motion.div>
			</section>

			<section className='bg-green-700 text-white py-16 px-6'>
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='max-w-6xl mx-auto'>
					<motion.h2 variants={fadeUp} className='text-3xl font-bold mb-6 text-center'>
						What the GreenMirror community already saved
					</motion.h2>
					<div className='grid gap-8 sm:grid-cols-3'>
						{impactStats.map((stat) => (
							<motion.div key={stat.label} variants={fadeUp} className='bg-white/10 rounded-2xl p-6 text-center shadow-lg shadow-black/10'>
								<p className='text-4xl font-extrabold tracking-tight'>{stat.value}</p>
								<p className='uppercase text-sm tracking-wide text-green-100 mt-2'>{stat.label}</p>
								<p className='text-xs text-green-100/80 mt-3'>{stat.detail}</p>
							</motion.div>
						))}
					</div>
				</motion.div>
			</section>

			<section className='bg-white py-20 px-6'>
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='max-w-6xl mx-auto grid gap-12 lg:grid-cols-[3fr_2fr]'>
					<div>
						<motion.h2 variants={fadeUp} className='text-3xl font-bold text-green-700 mb-4'>
							How GreenMirror keeps you accountable
						</motion.h2>
						<motion.p variants={fadeUp} className='text-gray-600 mb-8'>
							We combine behavioral nudges, calculators, and local programming so every action feels rewarding and trackable.
						</motion.p>
						<div className='space-y-4'>
							{actionSteps.map((step) => (
								<motion.div key={step.title} variants={fadeUp} className='flex gap-4 border border-green-100 rounded-2xl p-4 hover:border-green-300 transition-colors'>
									<div className='shrink-0 rounded-full bg-green-50 p-3'>{step.icon}</div>
									<div>
										<h3 className='font-semibold text-green-800'>{step.title}</h3>
										<p className='text-sm text-gray-600 mt-1'>{step.description}</p>
									</div>
								</motion.div>
							))}
						</div>
					</div>

					<motion.div variants={fadeUp} className='rounded-3xl border border-green-100 bg-green-50 p-6 shadow-sm flex flex-col gap-6'>
						<div>
							<p className='text-sm uppercase tracking-wide text-green-500 mb-1'>Spotlight</p>
							<h3 className='text-2xl font-bold text-green-700'>Community highlights</h3>
						</div>
						<div className='space-y-5'>
							{communityHighlights.map((highlight) => (
								<div key={highlight.city} className='border-l-4 border-green-400 pl-4'>
									<p className='text-sm font-semibold text-green-800 flex items-center gap-2'>
										<Globe2 className='size-4' />
										{highlight.city}
									</p>
									<p className='text-sm text-gray-700 mt-1'>{highlight.impact}</p>
								</div>
							))}
						</div>
					</motion.div>
				</motion.div>
			</section>

			<section className='bg-green-50 py-20 px-6'>
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='max-w-6xl mx-auto'>
					<div className='flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-10'>
						<div>
							<motion.h2 variants={fadeUp} className='text-3xl font-bold text-green-700'>
								Curious where to start this week?
							</motion.h2>
							<p className='text-gray-600 mt-2'>Pick a micro-challenge, log it in a calculator, then watch your dashboard celebrate.</p>
						</div>

						{user && (
							<Link to='/dashboard' className='btn-primary self-start md:self-auto'>
								Go to dashboard
							</Link>
						)}
					</div>

					<div className='grid gap-6 lg:grid-cols-2'>
						<motion.div variants={fadeUp} className='bg-white rounded-3xl border border-green-100 p-6 shadow-sm'>
							<p className='text-sm uppercase tracking-wide text-green-500 mb-3'>Weekly actions</p>
							<ul className='space-y-4 text-sm text-gray-700'>
								<li className='flex items-start gap-3'>
									<span className='mt-1 h-2 w-2 rounded-full bg-green-500' />
									Run the water calculator after your next laundry day.
								</li>
								<li className='flex items-start gap-3'>
									<span className='mt-1 h-2 w-2 rounded-full bg-green-500' />
									Share your carbon tips in our community channel.
								</li>
								<li className='flex items-start gap-3'>
									<span className='mt-1 h-2 w-2 rounded-full bg-green-500' />
									Schedule a 15-minute appliance audit with our guide.
								</li>
							</ul>
						</motion.div>

						<motion.div variants={fadeUp} className='bg-green-700 text-white rounded-3xl p-6 shadow-lg'>
							<p className='text-sm uppercase tracking-wide text-green-200 mb-3'>Learning bites</p>
							<ul className='space-y-4'>
								{learningMoments.map((moment) => (
									<li key={moment.title} className='flex flex-col gap-1'>
										<span className='text-base font-semibold'>{moment.title}</span>
										<span className='text-sm text-green-100'>{moment.readingTime}</span>
									</li>
								))}
							</ul>
							<Link to='/donate' className='mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white'>
								Explore resources →
							</Link>
						</motion.div>
					</div>
				</motion.div>
			</section>

			<section className='bg-white py-20 px-6'>
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='max-w-5xl mx-auto text-center'>
					<motion.h2 variants={fadeUp} className='text-3xl font-bold text-green-700'>
						Ready to make a measurable impact?
					</motion.h2>
					<motion.p variants={fadeUp} className='text-gray-600 mt-4 mb-8'>
						Every calculator run feeds real projects, policy briefs, and funding requests. Your dashboard data matters beyond your household.
					</motion.p>
					<div className='flex flex-col md:flex-row items-center justify-center gap-4'>
						<Link to='/calculators' className='btn-primary'>
							Launch a calculator
						</Link>
						<Link to='/donate' className='btn-secondary'>
							Fund climate solutions
						</Link>
					</div>
				</motion.div>
			</section>
		</main>
	);
};

export { HomePage };
