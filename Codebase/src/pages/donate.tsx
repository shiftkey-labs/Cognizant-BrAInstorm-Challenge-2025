import { PageHeader } from '@/components';
import { useHeader } from '@/contexts';
import { AnimatePresence, motion } from 'framer-motion';
import { DollarSign, HeartHandshake, Leaf, Users } from 'lucide-react';
import { useEffect, useState, type FC } from 'react';
import CountUp from 'react-countup';

/* ─────────────────────────────── Animations ─────────────────────────────── */

const fadeUp = {
	hidden: { opacity: 0, y: 30 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.8, ease: 'easeOut' as const },
	},
};

const staggerContainer = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.15, delayChildren: 0.3 } },
};

/* ─────────────────────────────── Constants ─────────────────────────────── */

const GOAL = 30000; // e.g. 30,000 trees or tons offset

/* ─────────────────────────────── RollingNumber ─────────────────────────────── */

interface RollingNumberProps {
	value: number;
	className?: string;
}

const RollingNumber: FC<RollingNumberProps> = ({ value, className }) => {
	const digits = value.toLocaleString().split('');

	return (
		<div className={`inline-flex gap-[2px] font-mono ${className ?? ''}`}>
			{digits.map((char, idx) =>
				isNaN(Number(char)) ? (
					<span key={idx} className='text-green-700'>
						{char}
					</span>
				) : (
					<AnimatePresence mode='popLayout' key={`${idx}-${char}`}>
						<motion.span initial={{ y: '100%', opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: '-100%', opacity: 0 }} transition={{ duration: 0.25 }} className='inline-block text-green-700'>
							{char}
						</motion.span>
					</AnimatePresence>
				)
			)}
		</div>
	);
};

/* ─────────────────────────────── DonationPage ─────────────────────────────── */

const DonationPage = () => {
	const { setIsInverted } = useHeader();
	const [donations, setDonations] = useState<number>(12879);
	const [donors, setDonors] = useState<number>(847);
	const [amount, setAmount] = useState<string>('');
	const [custom, setCustom] = useState<boolean>(false);
	const [message, setMessage] = useState<string>('');
	const [submitted, setSubmitted] = useState<boolean>(false);

	const presetAmounts = ['10', '25', '50', '100'];

	/* ─────────────────────────── Lifecycle ─────────────────────────── */

	useEffect(() => setIsInverted(true), [setIsInverted]);

	// Simulated live counter (only last digits roll)
	useEffect(() => {
		const interval = setInterval(() => {
			setDonations((prev) => {
				const base = Math.floor(prev / 100) * 100;
				const lastTwo = prev % 100;
				const increment = Math.floor(Math.random() * 3) + 1;
				const newLast = (lastTwo + increment) % 100;
				let newTotal = base + newLast;
				if (newLast < lastTwo) newTotal += 100;
				return newTotal;
			});

			setDonors((prev) => (Math.random() < 0.3 ? prev + 1 : prev));
		}, 4000);

		return () => clearInterval(interval);
	}, []);

	/* ─────────────────────────── Handlers ─────────────────────────── */

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();

		const amt = parseFloat(amount || '0');
		if (amt <= 0) return;

		setSubmitted(true);

		// Animate live counters locally
		setDonations((prev) => prev + amt * 10); // each $1 plants 10 trees
		setDonors((prev) => prev + 1);

		// Optional: subtle rolling increment effect after donate
		const interval = setInterval(() => {
			setDonations((prev) => prev + Math.floor(Math.random() * 2)); // adds +0–1 extra trees
		}, 200);

		setTimeout(() => {
			clearInterval(interval);
			setSubmitted(false);
		}, 1200);

		setAmount('');
		setMessage('');
	};

	const progress = Math.min((donations / GOAL) * 100, 100);

	/* ─────────────────────────── Render ─────────────────────────── */

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='#ActForEarth 🌍' description='Join us in planting trees and reducing global carbon emissions, one donation at a time.' />

				{/* ───── Live Counter ───── */}
				<motion.div variants={fadeUp} className='max-w-6xl mx-auto bg-white border border-green-100 rounded-xl shadow-sm text-center p-8 mb-16'>
					<h2 className='text-xl font-semibold text-green-700 mb-3'>Help us reach {GOAL.toLocaleString()} trees planted!</h2>

					<div className='text-5xl font-extrabold text-green-700 mb-2'>
						<RollingNumber value={donations} />
					</div>

					<p className='text-gray-600 text-sm'>Trees planted worldwide 🌳</p>

					<div className='w-full bg-green-100 h-3 rounded-full mt-6 overflow-hidden'>
						<div className='h-full bg-green-600 transition-all duration-700 ease-out' style={{ width: `${progress}%` }} />
					</div>

					<p className='text-sm text-gray-500 mt-2'>{progress.toFixed(1)}% of goal reached</p>

					<div className='flex items-center justify-center gap-3 mt-6 text-green-700 font-medium'>
						<Users className='size-5' />
						<CountUp end={donors} duration={1.5} separator=',' /> people donated
					</div>
				</motion.div>

				{/* ───── Donation Form ───── */}
				<motion.form onSubmit={handleSubmit} variants={fadeUp} className='max-w-6xl mx-auto bg-green-50 border border-green-100 p-8 rounded-xl shadow-sm mb-16'>
					<h2 className='text-green-700 font-semibold text-lg mb-4'>💚 Choose an Amount</h2>

					<div className='grid grid-cols-2 md:grid-cols-4 gap-4 mb-6'>
						{presetAmounts.map((amt) => (
							<button
								key={amt}
								type='button'
								onClick={() => {
									setCustom(false);
									setAmount(amt);
								}}
								className={`px-4 py-3 border rounded-lg font-semibold transition ${amount === amt ? 'bg-green-700 text-white border-green-700' : 'bg-white text-green-700 border-green-300 hover:border-green-500'}`}>
								${amt}
							</button>
						))}

						<button
							type='button'
							onClick={() => {
								setCustom(true);
								setAmount('');
							}}
							className={`px-4 py-3 border rounded-lg font-semibold transition ${custom ? 'bg-green-700 text-white border-green-700' : 'bg-white text-green-700 border-green-300 hover:border-green-500'}`}>
							Custom
						</button>
					</div>

					{custom && (
						<div className='mb-6'>
							<label htmlFor='customAmount' className='block mb-2 text-sm font-semibold text-green-800'>
								Enter Custom Amount
							</label>
							<input type='number' id='customAmount' min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className='text-input' placeholder='e.g. 15' />
						</div>
					)}

					<div className='mb-6'>
						<label htmlFor='message' className='block mb-2 text-sm font-semibold text-green-800'>
							Optional Message
						</label>
						<textarea id='message' rows={3} value={message} onChange={(e) => setMessage(e.target.value)} className='text-input resize-none' placeholder='Leave a message of support 💬' />
					</div>

					<button type='submit' className='btn-primary w-full'>
						<DollarSign className='size-5' /> Donate
					</button>

					{submitted && (
						<motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className='mt-4 text-center text-green-700 font-medium'>
							Thank you! You’ve helped plant trees and offset your carbon footprint 🌍💚
						</motion.p>
					)}
				</motion.form>

				{/* ───── Info Cards ───── */}
				<motion.div variants={fadeUp} className='max-w-6xl mx-auto mb-20 grid md:grid-cols-3 gap-8 text-center'>
					{[
						{
							icon: <HeartHandshake className='mx-auto mb-3 text-green-700 size-8' />,
							title: 'Global Community',
							text: 'Join thousands of others supporting sustainability projects around the world.',
						},
						{
							icon: <Leaf className='mx-auto mb-3 text-green-700 size-8' />,
							title: 'Impact Tracker',
							text: 'Every $1 removes 10 lbs of carbon and plants one tree. Watch your impact grow in real time.',
						},
						{
							icon: <DollarSign className='mx-auto mb-3 text-green-700 size-8' />,
							title: 'Transparency',
							text: 'All donations are fully tracked and publicly visible for transparency and accountability.',
						},
					].map(({ icon, title, text }) => (
						<div key={title} className='p-6 bg-white rounded-xl shadow-sm border border-green-100'>
							{icon}
							<h3 className='font-semibold text-lg text-green-700 mb-2'>{title}</h3>
							<p className='text-gray-600 text-sm'>{text}</p>
						</div>
					))}
				</motion.div>
			</motion.section>
		</main>
	);
};

export { DonationPage };
