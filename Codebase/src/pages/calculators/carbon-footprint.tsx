import { FeaturedCalculators } from '@/components/featured-calculators';
import { PageHeader } from '@/components/page-header';
import { useAuth, useHeader } from '@/contexts';
import { saveCalculatorResult } from '@/services';
import { motion } from 'framer-motion';
import { AlertTriangle, ChevronDown, Footprints, Leaf, Zap } from 'lucide-react';
import { useEffect, useState } from 'react';

const fadeUp = {
	hidden: { opacity: 0, y: 30 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' as const } },
};

const staggerContainer = {
	hidden: {},
	visible: { transition: { staggerChildren: 0.15, delayChildren: 0.3 } },
};

const CarbonFootprintCalculatorPage = () => {
	const { user } = useAuth();
	const { setIsInverted } = useHeader();

	const [milesDriven, setMilesDriven] = useState<string>('');
	const [vehicleType, setVehicleType] = useState<string>('');
	const [milesFlown, setMilesFlown] = useState<string>('');
	const [electricity, setElectricity] = useState<string>('');
	const [heatingSource, setHeatingSource] = useState<string>('');
	const [renewable, setRenewable] = useState<boolean>(false);
	const [diet, setDiet] = useState<string>('');
	const [recycling, setRecycling] = useState<string>('');
	const [clothing, setClothing] = useState<string>('');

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
				calculatorId: 'carbon-footprint',
				result: value,
				unit: 'tons CO₂/year',
				summary: 'Calculated carbon footprint',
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

		// Transportation optional — no validation here
		if (!electricity) newErrors.electricity = 'Enter your electricity usage.';
		if (!heatingSource) newErrors.heatingSource = 'Select your home heating source.';
		if (!diet) newErrors.diet = 'Select your diet type.';
		if (!recycling) newErrors.recycling = 'Select your recycling habits.';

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

		// Convert safely
		const miles = parseFloat(milesDriven) || 0;
		const flown = parseFloat(milesFlown) || 0;
		const power = parseFloat(electricity) || 0;
		const clothes = parseFloat(clothing) || 0;

		// Emission factors
		const vehicleFactor = vehicleType === 'hybrid' ? 0.6 : vehicleType === 'electric' ? 0.1 : 1;
		const heatingFactor = heatingSource === 'gas' ? 0.2 : heatingSource === 'oil' ? 0.3 : heatingSource === 'heatpump' ? -0.1 : 0;
		const recyclingFactor = recycling === 'always' ? -0.2 : recycling === 'sometimes' ? -0.1 : 0;

		// Only include transport if user entered something
		const carEmissions = miles > 0 ? miles * 0.000404 * vehicleFactor : 0;
		const flightEmissions = flown > 0 ? flown * 0.000254 : 0;
		const electricityEmissions = power * 0.000707 + heatingFactor;
		const dietFactor = diet === 'meat-heavy' ? 3.3 : diet === 'vegetarian' ? 1.7 : 2.5;
		const clothingImpact = clothes * 0.05;

		let total = carEmissions + flightEmissions + electricityEmissions + dietFactor + clothingImpact + recyclingFactor;

		if (renewable) total *= 0.75;

		const rounded = Number(total.toFixed(2));

		setFootprint(rounded);

		void persistResult(rounded, {
			inputs: {
				milesDriven: miles,
				vehicleType,
				milesFlown: flown,
				electricity: power,
				heatingSource,
				renewable,
				diet,
				recycling,
				clothing: clothes,
			},
			metadata: {
				carEmissions,
				flightEmissions,
				electricityEmissions,
				dietFactor,
				clothingImpact,
				recyclingFactor,
			},
		});
	};

	useEffect(() => setIsInverted(true), [setIsInverted]);

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='Carbon Footprint Calculator' description='Estimate your yearly carbon footprint and discover ways to live more sustainably.' />

				{/* --- Optional Transportation Section --- */}
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='mb-10 max-w-6xl mx-auto bg-green-50 p-6 rounded-xl border border-green-100'>
					<h2 className='mb-4 font-semibold text-green-700'>🚗 Transportation (Optional)</h2>

					<p className='text-sm text-gray-600 mb-6'>If you don’t drive or fly regularly, you can skip this section.</p>

					<div className='grid gap-6 md:grid-cols-2'>
						{/* Miles Driven */}
						<motion.div variants={fadeUp}>
							<label htmlFor='milesDriven' className='mb-2 block font-semibold text-sm text-green-800'>
								Miles Driven per Year
							</label>
							<input type='number' id='milesDriven' min={0} value={milesDriven} onChange={(e) => setMilesDriven(e.target.value)} className='text-input' placeholder='e.g. 12000' />
						</motion.div>

						{/* Vehicle Type */}
						<motion.div variants={fadeUp}>
							<label htmlFor='vehicleType' className='mb-2 block font-semibold text-sm text-green-800'>
								Vehicle Type
							</label>
							<div className='relative'>
								<select value={vehicleType} id='vehicleType' onChange={(e) => setVehicleType(e.target.value)} className='select-input'>
									<option value=''>Select vehicle type</option>
									<option value='gasoline'>Gasoline</option>
									<option value='hybrid'>Hybrid</option>
									<option value='electric'>Electric</option>
								</select>
								<ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 text-green-700 pointer-events-none size-5' />
							</div>
						</motion.div>

						{/* Miles Flown */}
						<motion.div variants={fadeUp}>
							<label htmlFor='milesFlown' className='mb-2 block font-semibold text-sm text-green-800'>
								Miles Flown per Year
							</label>
							<input type='number' id='milesFlown' min={0} value={milesFlown} onChange={(e) => setMilesFlown(e.target.value)} className='text-input' placeholder='e.g. 5000' />
							<p className='text-xs text-gray-500 mt-1'>Includes both short and long-haul flights.</p>
						</motion.div>
					</div>
				</motion.div>

				{/* --- Home Energy --- */}
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='mb-10 max-w-6xl mx-auto bg-green-50 p-6 rounded-xl border border-green-100'>
					<h2 className='mb-4 font-semibold text-green-700'>🏠 Home Energy</h2>

					<div className='grid gap-6 md:grid-cols-2'>
						{/* Electricity */}
						<motion.div variants={fadeUp}>
							<label htmlFor='electricity' className='mb-2 block font-semibold text-sm text-green-800'>
								Electricity Usage (kWh/year)
							</label>
							<input type='number' id='electricity' min={0} value={electricity} onChange={(e) => setElectricity(e.target.value)} className={`text-input ${errors.electricity ? 'border-red-500' : ''}`} placeholder='e.g. 3500' />
							{errors.electricity && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.electricity}
								</p>
							)}
						</motion.div>

						{/* Heating Source */}
						<motion.div variants={fadeUp}>
							<label htmlFor='heatingSource' className='mb-2 block font-semibold text-sm text-green-800'>
								Heating Source
							</label>
							<div className='relative'>
								<select value={heatingSource} id='heatingSource' onChange={(e) => setHeatingSource(e.target.value)} className={`select-input ${errors.heatingSource ? 'border-red-500' : ''}`}>
									<option value=''>Select heating type</option>
									<option value='gas'>Natural Gas</option>
									<option value='oil'>Oil</option>
									<option value='electric'>Electric</option>
									<option value='heatpump'>Heat Pump</option>
								</select>
								<ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 text-green-700 pointer-events-none size-5' />
							</div>
							{errors.heatingSource && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.heatingSource}
								</p>
							)}
						</motion.div>
					</div>

					{/* Renewable */}
					<motion.div variants={fadeUp} className='mt-4 flex items-center gap-2'>
						<input type='checkbox' id='renewable' checked={renewable} onChange={(e) => setRenewable(e.target.checked)} className='size-4 accent-green-700' />
						<label htmlFor='renewable' className='text-sm text-green-800'>
							I use renewable energy (solar, wind, etc.)
						</label>
					</motion.div>
				</motion.div>

				{/* --- Lifestyle --- */}
				<motion.div variants={staggerContainer} initial='hidden' animate='visible' className='mb-10 max-w-6xl mx-auto bg-green-50 p-6 rounded-xl border border-green-100'>
					<h2 className='mb-4 font-semibold text-green-700'>🌿 Lifestyle</h2>

					<div className='grid gap-6 md:grid-cols-2'>
						{/* Diet */}
						<motion.div variants={fadeUp}>
							<label htmlFor='diet' className='mb-2 block font-semibold text-sm text-green-800'>
								Diet Type
							</label>
							<div className='relative'>
								<select value={diet} id='diet' onChange={(e) => setDiet(e.target.value)} className={`select-input ${errors.diet ? 'border-red-500' : ''}`}>
									<option value=''>Select diet type</option>
									<option value='meat-heavy'>Meat-Heavy</option>
									<option value='average'>Average</option>
									<option value='vegetarian'>Vegetarian</option>
								</select>
								<ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 text-green-700 pointer-events-none size-5' />
							</div>
							{errors.diet && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.diet}
								</p>
							)}
						</motion.div>

						{/* Recycling */}
						<motion.div variants={fadeUp}>
							<label htmlFor='recycling' className='mb-2 block font-semibold text-sm text-green-800'>
								Recycling Habits
							</label>
							<div className='relative'>
								<select value={recycling} id='recycling' onChange={(e) => setRecycling(e.target.value)} className={`select-input ${errors.recycling ? 'border-red-500' : ''}`}>
									<option value=''>Select frequency</option>
									<option value='always'>Always</option>
									<option value='sometimes'>Sometimes</option>
									<option value='never'>Never</option>
								</select>
								<ChevronDown className='absolute right-3 top-1/2 -translate-y-1/2 text-green-700 pointer-events-none size-5' />
							</div>
							{errors.recycling && (
								<p className='text-xs text-red-600 mt-1 flex items-center gap-1'>
									<AlertTriangle className='size-3' /> {errors.recycling}
								</p>
							)}
						</motion.div>

						{/* Clothing */}
						<motion.div variants={fadeUp}>
							<label htmlFor='clothing' className='mb-2 block font-semibold text-sm text-green-800'>
								New Clothing Purchases per Year (Optional)
							</label>
							<input type='number' id='clothing' min={0} value={clothing} onChange={(e) => setClothing(e.target.value)} className='text-input' placeholder='e.g. 20' />
						</motion.div>

						{/* Submit */}
						<motion.div variants={fadeUp} className='flex items-end justify-start md:justify-end'>
							<button onClick={handleCalculate} className='btn-primary'>
								Calculate
							</button>
						</motion.div>
					</div>
				</motion.div>

				{/* --- Result --- */}
				{footprint !== null && (
					<motion.div variants={fadeUp} initial='hidden' animate='visible' className='max-w-6xl mx-auto mb-20 p-6 rounded-xl bg-green-700 text-center text-white'>
						<div className='mb-2 flex items-center justify-center gap-2'>
							<Footprints className='size-6' />
							<Zap className='size-6' />
							<Leaf className='size-6' />
						</div>
						<h2 className='mb-2 font-bold text-2xl'>Your Estimated Annual Footprint</h2>
						<div className='flex items-center justify-center gap-2 font-extrabold text-4xl'>
							{footprint} <span className='text-xl font-medium'>tons CO₂</span>
						</div>
						<p className='mt-2 text-sm opacity-90'>
							The global average is around <b>4 tons</b> per person per year. Try reducing energy usage, switching to renewables, or limiting flights and car trips.
						</p>
						{saving && <p className='mt-3 text-sm text-white/80'>Saving to your dashboard…</p>}
						{saveMessage && <p className='mt-3 text-sm text-emerald-100'>{saveMessage}</p>}
						{saveError && <p className='mt-3 text-sm text-red-100'>{saveError}</p>}
					</motion.div>
				)}
			</motion.section>

			<FeaturedCalculators current='carbon-footprint' />
		</main>
	);
};

export { CarbonFootprintCalculatorPage };
