import { FeaturedCalculators } from '@/components/featured-calculators';
import { PageHeader } from '@/components/page-header';
import { useAuth, useHeader } from '@/contexts';
import { saveCalculatorResult } from '@/services';
import { motion } from 'framer-motion';
import { AlertTriangle, BatteryCharging, Leaf, SunMedium, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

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
	visible: {
		transition: { staggerChildren: 0.15, delayChildren: 0.3 },
	},
};

const EnergySavingsCalculatorPage = () => {
	const { user } = useAuth();
	const { setIsInverted } = useHeader();

	const [electricity, setElectricity] = useState<string>('');
	const [heatingSource, setHeatingSource] = useState<string>('');
	const [monthlyBill, setMonthlyBill] = useState<string>('');
	const [footprint, setFootprint] = useState<number | null>(null);
	const [savedEmissions, setSavedEmissions] = useState<number | null>(null);
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [saving, setSaving] = useState(false);
	const [saveMessage, setSaveMessage] = useState<string | null>(null);
	const [saveError, setSaveError] = useState<string | null>(null);

	const persistResult = async (value: number, savings: number, payload: { inputs: Record<string, unknown>; metadata?: Record<string, unknown> }) => {
		if (!user) {
			setSaveError(null);
			setSaveMessage('Sign in to save your results to the dashboard.');
			return;
		}

		try {
			setSaving(true);
			setSaveMessage(null);
			setSaveError(null);

			const mergedMetadata = {
				savedEmissions: savings,
				...(payload.metadata ?? {}),
			};

			await saveCalculatorResult(user.uid, {
				calculatorId: 'energy-savings',
				result: value,
				unit: 'tons CO₂/year',
				summary: 'Calculated potential energy savings',
				inputs: payload.inputs,
				metadata: mergedMetadata,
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

		if (!electricity) newErrors.electricity = 'Enter your yearly electricity usage.';
		if (!heatingSource) newErrors.heatingSource = 'Select your heating source.';
		if (!monthlyBill) newErrors.monthlyBill = 'Enter your average monthly energy bill.';

		setErrors(newErrors);
		return Object.keys(newErrors).length === 0;
	};

	const handleCalculate = () => {
		setSaveMessage(null);
		setSaveError(null);

		if (!validateInputs()) {
			setFootprint(null);
			setSavedEmissions(null);
			return;
		}

		const kWh = parseFloat(electricity) || 0;

		// Emission factors (tons of CO₂ per kWh)
		const heatingFactor = heatingSource === 'gas' ? 0.2 : heatingSource === 'oil' ? 0.3 : heatingSource === 'heatpump' ? -0.05 : 0;

		const baseEmissions = kWh * 0.000707 + heatingFactor;
		const renewableEmissions = baseEmissions * 0.25; // assuming 75% reduction
		const saved = baseEmissions - renewableEmissions;

		const roundedFootprint = Number(baseEmissions.toFixed(2));
		const roundedSavings = Number(saved.toFixed(2));

		setFootprint(roundedFootprint);
		setSavedEmissions(roundedSavings);

		void persistResult(roundedFootprint, roundedSavings, {
			inputs: {
				electricity,
				heatingSource,
				monthlyBill,
			},
			metadata: {
				heatingFactor,
				renewableProjection: roundedSavings,
			},
		});
	};

	useEffect(() => {
		setIsInverted(true);
	}, [setIsInverted]);

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='Energy Savings Tracker ⚡' description='See how switching to renewables can lower your household emissions.' />

				{/* --- Input Section --- */}
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='mb-10 max-w-6xl mx-auto bg-green-50 p-6 rounded-xl border border-green-100'>
					<h2 className='mb-4 font-semibold text-green-700'>🏠 Household Energy Data</h2>

					<div className='grid gap-6 md:grid-cols-2'>
						{/* Electricity Usage */}
						<motion.div variants={fadeUp}>
							<label htmlFor='electricity' className='mb-2 block font-semibold text-sm text-green-800'>
								Electricity Usage (kWh/year)
							</label>
							<input type='number' id='electricity' min={0} value={electricity} onChange={(e) => setElectricity(e.target.value)} className={`text-input ${errors.electricity ? 'border-red-500' : ''}`} placeholder='e.g. 4200' />
							{errors.electricity && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.electricity}
								</p>
							)}
						</motion.div>

						{/* Heating Source */}
						<motion.div variants={fadeUp}>
							<label htmlFor='heatingSource' className='mb-2 block font-semibold text-sm text-green-800'>
								Primary Heating Source
							</label>
							<div className='relative'>
								<select value={heatingSource} id='heatingSource' onChange={(e) => setHeatingSource(e.target.value)} className={`select-input ${errors.heatingSource ? 'border-red-500' : ''}`}>
									<option value=''>Select heating type</option>
									<option value='gas'>Natural Gas</option>
									<option value='oil'>Oil</option>
									<option value='electric'>Electric</option>
									<option value='heatpump'>Heat Pump</option>
								</select>
							</div>
							{errors.heatingSource && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.heatingSource}
								</p>
							)}
						</motion.div>

						{/* Monthly Bill */}
						<motion.div variants={fadeUp}>
							<label htmlFor='monthlyBill' className='mb-2 block font-semibold text-sm text-green-800'>
								Average Monthly Energy Bill ($)
							</label>
							<input type='number' id='monthlyBill' min={0} value={monthlyBill} onChange={(e) => setMonthlyBill(e.target.value)} className={`text-input ${errors.monthlyBill ? 'border-red-500' : ''}`} placeholder='e.g. 150' />
							{errors.monthlyBill && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.monthlyBill}
								</p>
							)}
						</motion.div>

						{/* Submit */}
						<motion.div variants={fadeUp} className='flex items-end justify-start md:justify-end'>
							<button onClick={handleCalculate} className='btn-primary'>
								Calculate Savings
							</button>
						</motion.div>
					</div>
				</motion.div>

				{/* --- Results Section --- */}
				{footprint !== null && savedEmissions !== null && (
					<motion.div variants={fadeUp} initial='hidden' animate='visible' className='max-w-6xl mx-auto mb-20 p-8 rounded-xl bg-green-700 text-center text-white'>
						<div className='mb-2 flex items-center justify-center gap-3'>
							<Zap className='size-6' />
							<BatteryCharging className='size-6' />
							<SunMedium className='size-6' />
							<Leaf className='size-6' />
						</div>

						<h2 className='mb-3 font-bold text-2xl'>Your Current Energy Emissions</h2>
						<div className='text-4xl font-extrabold mb-4'>
							{footprint} <span className='text-xl font-medium'>tons CO₂/year</span>
						</div>

						<hr className='border-white/30 my-6' />

						<h3 className='font-semibold text-lg mb-2'>If you switch to renewables...</h3>
						<p className='text-lg'>
							🌎 You could cut your emissions by <b className='text-white font-bold'>{savedEmissions} tons CO₂/year</b> — about <b>75%</b> of your current footprint.
						</p>
						<p className='mt-1 text-sm opacity-90'>
							and save approximately <b>${(parseFloat(monthlyBill) * 0.25 * 12).toFixed(0)}</b> per year on energy costs.
						</p>

						<div className='mt-6 w-full bg-white/20 h-3 rounded-full overflow-hidden'>
							<div className='bg-white h-full transition-all duration-700' style={{ width: '75%' }} />
						</div>
						<p className='text-xs opacity-80 mt-2'>Renewables can reduce up to 75% of emissions</p>

						<p className='mt-6 text-sm opacity-80'>Consider rooftop solar, green energy plans, or community solar programs to achieve this reduction.</p>
						{saving && <p className='mt-4 text-sm text-white/80'>Saving to your dashboard…</p>}
						{saveMessage && <p className='mt-3 text-sm text-emerald-100'>{saveMessage}</p>}
						{saveError && <p className='mt-3 text-sm text-red-100'>{saveError}</p>}
					</motion.div>
				)}
			</motion.section>

			<FeaturedCalculators current='energy-savings' />
		</main>
	);
};

export { EnergySavingsCalculatorPage };
