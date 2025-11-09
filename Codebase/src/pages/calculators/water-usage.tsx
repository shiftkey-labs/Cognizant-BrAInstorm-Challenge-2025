import { FeaturedCalculators } from '@/components/featured-calculators';
import { PageHeader } from '@/components/page-header';
import { useAuth, useHeader } from '@/contexts';
import { saveCalculatorResult } from '@/services';
import { motion } from 'framer-motion';
import { AlertTriangle, ChevronDown, Droplets, GlassWater, ShowerHead } from 'lucide-react';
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

const WaterUsageCalculatorPage = () => {
	const { user } = useAuth();
	const { setIsInverted } = useHeader();

	const [showersPerWeek, setShowersPerWeek] = useState<string>('');
	const [showerDuration, setShowerDuration] = useState<string>('');
	const [toiletFlushes, setToiletFlushes] = useState<string>('');
	const [washingLoads, setWashingLoads] = useState<string>('');
	const [dishwashingLoads, setDishwashingLoads] = useState<string>('');
	const [gardenUse, setGardenUse] = useState<string>('');
	const [leaks, setLeaks] = useState<string>('');
	const [footprint, setFootprint] = useState<number | null>(null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);
	const [saveError, setSaveError] = useState<string | null>(null);

	const persistResult = async (value: number, payload: { inputs: Record<string, unknown>; metadata: Record<string, unknown> }) => {
		if (!user) {
			setSaveError(null);
			setSaveMessage('Sign in to save your results to the dashboard.');
			return;
		}

		try {
			setSaving(true);
			setSaveMessage(null);
			setSaveError(null);

			await saveCalculatorResult(user.uid, {
				calculatorId: 'water-usage',
				result: value,
				unit: 'gallons/year',
				summary: 'Logged a water usage run',
				...payload,
			});

			setSaveMessage('Saved to your dashboard ✅');
		} catch (error) {
			console.error(error);
			setSaveError('Unable to save this run. Please try again.');
		} finally {
			setSaving(false);
		}
	};

	const validateInputs = (): boolean => {
		const newErrors: Record<string, string> = {};

		if (!showersPerWeek) newErrors.showersPerWeek = 'Enter your average showers per week.';
		if (!showerDuration) newErrors.showerDuration = 'Enter your average shower duration.';
		if (!toiletFlushes) newErrors.toiletFlushes = 'Enter toilet flushes per day.';
		if (!washingLoads) newErrors.washingLoads = 'Enter laundry loads per week.';
		if (!dishwashingLoads) newErrors.dishwashingLoads = 'Enter dishwashing loads per week.';
		if (!gardenUse) newErrors.gardenUse = 'Select your garden watering frequency.';
		if (!leaks) newErrors.leaks = 'Select if you have household leaks.';

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleCalculate = () => {
		setSaveMessage(null);
		setSaveError(null);

		if (!validateInputs()) {
			setFootprint(null);
			return;
		}

		const showers = (parseFloat(showersPerWeek) || 0) * (parseFloat(showerDuration) || 0) * 2.1; // gallons per minute
		const toilets = (parseFloat(toiletFlushes) || 0) * 3.1 * 365;
		const laundry = (parseFloat(washingLoads) || 0) * 25;
		const dishes = (parseFloat(dishwashingLoads) || 0) * 6;
		const gardenFactor = gardenUse === 'often' ? 200 : gardenUse === 'sometimes' ? 100 : 0;
		const leakFactor = leaks === 'yes' ? 500 : 0;

		const total = showers + toilets + laundry + dishes + gardenFactor + leakFactor;
		const rounded = Number(total.toFixed(2));

		setFootprint(rounded);

		void persistResult(rounded, {
			inputs: {
				showersPerWeek,
				showerDuration,
				toiletFlushes,
				washingLoads,
				dishwashingLoads,
				gardenUse,
				leaks,
			},
			metadata: {
				showers,
				toilets,
				laundry,
				dishes,
				gardenFactor,
				leakFactor,
			},
		});
	};

	useEffect(() => {
		setIsInverted(true);
	}, [setIsInverted]);

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='Water Usage Estimator' description="Estimate your household's water consumption and identify ways to save water." />

				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='mb-10 max-w-6xl mx-auto bg-green-50 p-6 rounded-xl border border-green-100'>
					<h2 className='mb-4 font-semibold text-green-700'>🚿 Daily Usage</h2>
					<div className='grid gap-6 md:grid-cols-2'>
						{/* Showers */}
						<motion.div variants={fadeUp}>
							<label htmlFor='showersPerWeek' className='mb-2 block font-semibold text-sm text-green-800'>
								Showers per Week
							</label>
							<input type='number' id='showersPerWeek' min={0} value={showersPerWeek} onChange={(e) => setShowersPerWeek(e.target.value)} className={`text-input ${errors.showersPerWeek ? 'border-red-500' : ''}`} placeholder='e.g. 10' />
							{errors.showersPerWeek && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.showersPerWeek}
								</p>
							)}
						</motion.div>

						{/* Shower Duration */}
						<motion.div variants={fadeUp}>
							<label htmlFor='showerDuration' className='mb-2 block font-semibold text-sm text-green-800'>
								Average Shower Duration (minutes)
							</label>
							<input type='number' id='showerDuration' min={0} value={showerDuration} onChange={(e) => setShowerDuration(e.target.value)} className={`text-input ${errors.showerDuration ? 'border-red-500' : ''}`} placeholder='e.g. 8' />
							{errors.showerDuration && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.showerDuration}
								</p>
							)}
						</motion.div>

						{/* Toilet Flushes */}
						<motion.div variants={fadeUp}>
							<label htmlFor='toiletFlushes' className='mb-2 block font-semibold text-sm text-green-800'>
								Toilet Flushes per Day
							</label>
							<input type='number' id='toiletFlushes' min={0} value={toiletFlushes} onChange={(e) => setToiletFlushes(e.target.value)} className={`text-input ${errors.toiletFlushes ? 'border-red-500' : ''}`} placeholder='e.g. 5' />
							{errors.toiletFlushes && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.toiletFlushes}
								</p>
							)}
						</motion.div>
					</div>
				</motion.div>

				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='mb-10 max-w-6xl mx-auto bg-green-50 p-6 rounded-xl border border-green-100'>
					<h2 className='mb-4 font-semibold text-green-700'>🏡 Household Use</h2>
					<div className='grid gap-6 md:grid-cols-2'>
						{/* Laundry */}
						<motion.div variants={fadeUp}>
							<label htmlFor='washingLoads' className='mb-2 block font-semibold text-sm text-green-800'>
								Laundry Loads per Week
							</label>
							<input type='number' id='washingLoads' min={0} value={washingLoads} onChange={(e) => setWashingLoads(e.target.value)} className={`text-input ${errors.washingLoads ? 'border-red-500' : ''}`} placeholder='e.g. 4' />
							{errors.washingLoads && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.washingLoads}
								</p>
							)}
						</motion.div>

						{/* Dishwashing */}
						<motion.div variants={fadeUp}>
							<label htmlFor='dishwashingLoads' className='mb-2 block font-semibold text-sm text-green-800'>
								Dishwashing Loads per Week
							</label>
							<input type='number' id='dishwashingLoads' min={0} value={dishwashingLoads} onChange={(e) => setDishwashingLoads(e.target.value)} className={`text-input ${errors.dishwashingLoads ? 'border-red-500' : ''}`} placeholder='e.g. 7' />
							{errors.dishwashingLoads && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.dishwashingLoads}
								</p>
							)}
						</motion.div>

						{/* Garden Watering */}
						{/* Garden Watering */}
						<motion.div variants={fadeUp}>
							<label htmlFor='gardenUse' className='mb-2 block font-semibold text-sm text-green-800'>
								Garden Watering Frequency
							</label>
							<div className='relative'>
								<select value={gardenUse} id='gardenUse' onChange={(e) => setGardenUse(e.target.value)} className={`select-input ${errors.gardenUse ? 'border-red-500' : ''}`}>
									<option value='' disabled>
										Select frequency
									</option>
									<option value='often'>Often</option>
									<option value='sometimes'>Sometimes</option>
									<option value='rarely'>Rarely</option>
									<option value='never'>Never</option>
								</select>
								<ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 text-green-700 pointer-events-none size-5' />
							</div>
							{errors.gardenUse && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.gardenUse}
								</p>
							)}
						</motion.div>

						{/* Leaks */}
						<motion.div variants={fadeUp}>
							<label htmlFor='leaks' className='mb-2 block font-semibold text-sm text-green-800'>
								Household Leaks
							</label>
							<div className='relative'>
								<select value={leaks} id='leaks' onChange={(e) => setLeaks(e.target.value)} className={`select-input ${errors.leaks ? 'border-red-500' : ''}`}>
									<option value='' disabled>
										Select one
									</option>
									<option value='yes'>Yes</option>
									<option value='no'>No</option>
								</select>
								<ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 text-green-700 pointer-events-none size-5' />
							</div>

							{errors.leaks && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.leaks}
								</p>
							)}
						</motion.div>

						{/* Submit */}
						<motion.div variants={fadeUp} className='col-span-2 flex items-end justify-start md:justify-end'>
							<button onClick={handleCalculate} className='btn-primary'>
								Calculate
							</button>
						</motion.div>
					</div>
				</motion.div>

				{footprint !== null && (
					<motion.div variants={fadeUp} initial='hidden' animate='visible' className='max-w-6xl mx-auto mb-20 p-6 rounded-xl bg-green-700 text-center text-white'>
						<div className='mb-2 flex items-center justify-center gap-2'>
							<Droplets className='size-6' />
							<ShowerHead className='size-6' />
							<GlassWater className='size-6' />
						</div>
						<h2 className='mb-2 font-bold text-2xl'>Your Estimated Annual Water Usage</h2>
						<div className='flex items-center justify-center gap-2 font-extrabold text-4xl'>
							{footprint} <span className='text-xl font-medium'>gallons/year</span>
						</div>
						<p className='mt-2 text-sm opacity-90'>
							The average person uses around <b>30,000–40,000 gallons</b> per year. Try shorter showers, efficient appliances, and fixing leaks to conserve more.
						</p>
						{saving && <p className='mt-3 text-sm text-white/80'>Saving to your dashboard…</p>}
						{saveMessage && <p className='mt-3 text-sm text-emerald-100'>{saveMessage}</p>}
						{saveError && <p className='mt-3 text-sm text-red-100'>{saveError}</p>}
					</motion.div>
				)}
			</motion.section>

			<FeaturedCalculators current='water-usage' />
		</main>
	);
};

export { WaterUsageCalculatorPage };
