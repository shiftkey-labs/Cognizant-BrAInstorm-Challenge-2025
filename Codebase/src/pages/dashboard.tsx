import { PageHeader } from '@/components/page-header';
import { useAuth, useHeader } from '@/contexts';
import { listenToCalculatorResults, saveCalculatorResult, type CalculatorId, type CalculatorResult, type SaveCalculatorResultInput } from '@/services';
import { motion } from 'framer-motion';
import { Droplets, Leaf, Zap } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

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

const shortDateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
const longDateFormatter = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const formatShortDate = (date: Date | null) => (date ? shortDateFormatter.format(date) : '--');
const formatLongDate = (date: Date | null) => (date ? longDateFormatter.format(date) : '--');

const formatNumber = (value: number | null, options?: Intl.NumberFormatOptions) => {
	if (value === null || Number.isNaN(value)) {
		return '--';
	}

	return new Intl.NumberFormat('en-US', { maximumFractionDigits: 2, ...options }).format(value);
};

const ChartEmpty = ({ message }: { message: string }) => <div className='h-full flex items-center justify-center text-sm text-gray-500'>{message}</div>;

const DashboardPage = () => {
	const { user } = useAuth();
	const { setIsInverted } = useHeader();
	const [calculations, setCalculations] = useState<CalculatorResult[]>([]);
	const [loadingCalculations, setLoadingCalculations] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [seeding, setSeeding] = useState(false);
	const [seeded, setSeeded] = useState(false);
	const [seedMessage, setSeedMessage] = useState<string | null>(null);
	const [seedError, setSeedError] = useState<string | null>(null);

	useEffect(() => {
		setIsInverted(true);
	}, [setIsInverted]);

	useEffect(() => {
		if (!user?.uid) {
			setCalculations([]);
			setLoadingCalculations(false);
			setLoadError(null);
			return;
		}

		setLoadingCalculations(true);
		setLoadError(null);
		const unsubscribe = listenToCalculatorResults(
			user.uid,
			(records) => {
				setCalculations(records);
				setLoadingCalculations(false);
			},
			(error) => {
				console.error('[dashboard] failed to load calculator results', error);
				setLoadError('Unable to load your calculator history right now. Please refresh.');
				setLoadingCalculations(false);
			}
		);

		return () => unsubscribe();
	}, [user?.uid]);

	const groupedByCalculator = useMemo<Record<CalculatorId, CalculatorResult[]>>(() => {
		const base: Record<CalculatorId, CalculatorResult[]> = {
			'carbon-footprint': [],
			'water-usage': [],
			'energy-savings': [],
		};

		return calculations.reduce((acc, calculation) => {
			acc[calculation.calculatorId].push(calculation);
			return acc;
		}, base);
	}, [calculations]);

	const latestCarbon = groupedByCalculator['carbon-footprint'][0] ?? null;
	const latestWater = groupedByCalculator['water-usage'][0] ?? null;
	const latestEnergy = groupedByCalculator['energy-savings'][0] ?? null;

	const carbonChartData = useMemo(
		() =>
			groupedByCalculator['carbon-footprint']
				.slice()
				.reverse()
				.map((entry) => ({
					label: formatShortDate(entry.createdAt),
					value: entry.result,
				})),
		[groupedByCalculator]
	);

	const waterChartData = useMemo(
		() =>
			groupedByCalculator['water-usage']
				.slice()
				.reverse()
				.map((entry) => ({
					label: formatShortDate(entry.createdAt),
					value: entry.result,
				})),
		[groupedByCalculator]
	);

	const coverage = useMemo(
		() => ({
			carbon: groupedByCalculator['carbon-footprint'].length,
			water: groupedByCalculator['water-usage'].length,
			energy: groupedByCalculator['energy-savings'].length,
		}),
		[groupedByCalculator]
	);

	const hasData = calculations.length > 0;
	const lastSynced = hasData ? formatLongDate(calculations[0].createdAt) : null;
	const savedEmissions = typeof latestEnergy?.metadata?.savedEmissions === 'number' ? latestEnergy.metadata.savedEmissions : null;
	const energySavingsPercent = latestEnergy && savedEmissions !== null && latestEnergy.result > 0 ? Math.min(100, Math.round((savedEmissions / latestEnergy.result) * 100)) : null;
	const carbonDelta = latestCarbon ? 4 - latestCarbon.result : null;
	const activityRows = calculations.slice(0, 6);

	const heatingSource = (latestEnergy?.inputs?.heatingSource as string | undefined) ?? '--';
	const electricityInput = (latestEnergy?.inputs?.electricity as string | undefined) ?? '--';
	const monthlyBill = (latestEnergy?.inputs?.monthlyBill as string | undefined) ?? '--';
	const viewStateKey = loadError ? 'error' : loadingCalculations && !hasData ? 'loading' : hasData ? 'data' : 'empty';
	const canSeedSampleData = Boolean(user && !hasData && !seeded);

	const daysAgo = (days: number) => {
		const date = new Date();
		date.setDate(date.getDate() - days);
		return date;
	};

	const handleSeedDummyData = async () => {
		if (!user || seeding || seeded) {
			return;
		}

		setSeeding(true);
		setSeedMessage(null);
		setSeedError(null);

		const samples: Array<SaveCalculatorResultInput> = [
			{
				calculatorId: 'carbon-footprint',
				result: 3.2,
				unit: 'tons CO₂/year',
				summary: 'Sample carbon footprint run',
				inputs: { electricity: 4200, heatingSource: 'gas' },
				createdAt: daysAgo(120),
			},
			{
				calculatorId: 'water-usage',
				result: 38000,
				unit: 'gallons/year',
				summary: 'Sample water usage run',
				inputs: { showersPerWeek: 9, gardenUse: 'sometimes' },
				createdAt: daysAgo(90),
			},
			{
				calculatorId: 'energy-savings',
				result: 4.5,
				unit: 'tons CO₂/year',
				summary: 'Sample energy savings run',
				inputs: { electricity: 5000, heatingSource: 'electric', monthlyBill: 160 },
				metadata: { savedEmissions: 2.1 },
				createdAt: daysAgo(30),
			},
		];

		try {
			for (const sample of samples) {
				await saveCalculatorResult(user.uid, sample);
			}
			setSeeded(true);
			setSeedMessage('Sample data added. Refresh if you do not see it immediately.');
		} catch (error) {
			console.error('[dashboard] failed to seed sample data', error);
			setSeedError('Unable to add sample data. Please try again.');
		} finally {
			setSeeding(false);
		}
	};
	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section key={viewStateKey} className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='Dashboard 📊' description='Track your personal sustainability data, derived directly from your calculator runs.' />

				<motion.div variants={fadeUp} className='max-w-6xl mx-auto mb-12'>
					<p className='text-gray-600'>
						Welcome back, <span className='font-semibold text-green-700'>{user?.displayName || user?.email}</span> 🌱
					</p>
					<p className='text-sm text-gray-500 mt-2'>{hasData ? `Last synced: ${lastSynced}` : 'Your dashboard updates automatically after each calculator run.'}</p>
				</motion.div>

				{loadError ? (
					<motion.div variants={fadeUp} className='max-w-4xl mx-auto mb-20 text-center border border-red-100 bg-red-50/70 rounded-2xl p-8 text-red-700'>
						<p className='font-semibold mb-2'>We hit a snag loading your data.</p>
						<p className='text-sm text-red-600'>{loadError}</p>
					</motion.div>
				) : loadingCalculations && !hasData ? (
					<motion.div variants={fadeUp} className='max-w-4xl mx-auto mb-20 text-center text-gray-500'>
						<p>Loading your personalized insights…</p>
					</motion.div>
				) : !hasData ? (
					<motion.div variants={fadeUp} className='max-w-4xl mx-auto mb-20 text-center border border-dashed border-green-200 rounded-2xl p-10 bg-green-50/40'>
						<p className='text-lg text-green-800 font-semibold mb-3'>No data yet</p>
						<p className='text-sm text-gray-600 mb-6'>Run any calculator to start building your sustainability history.</p>
						<Link to='/calculators' className='btn-primary inline-flex'>
							Open Calculators
						</Link>
						{canSeedSampleData && (
							<div className='mt-6 space-y-2 text-sm'>
								<button type='button' className='btn-secondary inline-flex items-center justify-center' onClick={handleSeedDummyData} disabled={seeding}>
									{seeding ? 'Adding sample data…' : 'Add sample data'}
								</button>
								{seedMessage && <p className='text-green-700'>{seedMessage}</p>}
								{seedError && <p className='text-red-600'>{seedError}</p>}
							</div>
						)}
					</motion.div>
				) : (
					<>
						<motion.div variants={fadeUp} className='grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-6xl mx-auto mb-16'>
							<div className='bg-green-50 border border-green-100 rounded-xl p-6 flex flex-col gap-2 shadow-sm'>
								<div className='flex items-center gap-3'>
									<Leaf className='text-green-700 size-6' />
									<h3 className='font-semibold text-green-700'>Carbon Footprint</h3>
								</div>
								<p className='text-3xl font-bold text-green-900'>{formatNumber(latestCarbon?.result)} tons</p>
								<span className='text-xs text-green-600'>{carbonDelta !== null ? `${carbonDelta >= 0 ? 'Below' : 'Above'} global avg (4 t/yr)` : 'Run the Carbon calculator to unlock insights.'}</span>
							</div>

							<div className='bg-green-50 border border-green-100 rounded-xl p-6 flex flex-col gap-2 shadow-sm'>
								<div className='flex items-center gap-3'>
									<Droplets className='text-blue-600 size-6' />
									<h3 className='font-semibold text-green-700'>Water Usage</h3>
								</div>
								<p className='text-3xl font-bold text-green-900'>{formatNumber(latestWater?.result, { maximumFractionDigits: 0 })} gal</p>
								<span className='text-xs text-green-600'>{latestWater ? `Logged ${formatLongDate(latestWater.createdAt)}` : 'No water entries yet.'}</span>
							</div>

							<div className='bg-green-50 border border-green-100 rounded-xl p-6 flex flex-col gap-2 shadow-sm'>
								<div className='flex items-center gap-3'>
									<Zap className='text-yellow-500 size-6' />
									<h3 className='font-semibold text-green-700'>Energy Impact</h3>
								</div>
								<p className='text-3xl font-bold text-green-900'>{formatNumber(savedEmissions)} tons saved</p>
								<span className='text-xs text-green-600'>{energySavingsPercent !== null ? `${energySavingsPercent}% of your current emissions` : 'Run the energy calculator to project savings.'}</span>
							</div>
						</motion.div>

						<div className='max-w-6xl mx-auto grid gap-8 md:grid-cols-2'>
							<motion.div variants={fadeUp} className='bg-white border border-green-100 rounded-xl p-6 shadow-sm min-w-0'>
								<h3 className='text-lg font-semibold text-green-700 mb-4'>Carbon Trend</h3>
								<div className='h-64'>
									{carbonChartData.length ? (
										<ResponsiveContainer width='100%' height='100%'>
											<AreaChart data={carbonChartData}>
												<CartesianGrid strokeDasharray='3 3' />
												<XAxis dataKey='label' stroke='#9ca3af' />
												<YAxis />
												<Tooltip />
												<Area type='monotone' dataKey='value' stroke='#16a34a' strokeWidth={2} fill='#bbf7d0' />
											</AreaChart>
										</ResponsiveContainer>
									) : (
										<ChartEmpty message='No carbon data yet.' />
									)}
								</div>
							</motion.div>

							<motion.div variants={fadeUp} className='bg-white border border-green-100 rounded-xl p-6 shadow-sm min-w-0'>
								<h3 className='text-lg font-semibold text-green-700 mb-4'>Water Usage History</h3>
								<div className='h-64'>
									{waterChartData.length ? (
										<ResponsiveContainer width='100%' height='100%'>
											<BarChart data={waterChartData}>
												<CartesianGrid strokeDasharray='3 3' />
												<XAxis dataKey='label' />
												<YAxis />
												<Tooltip />
												<Bar dataKey='value' fill='#0ea5e9' radius={[4, 4, 0, 0]} />
											</BarChart>
										</ResponsiveContainer>
									) : (
										<ChartEmpty message='No water data yet.' />
									)}
								</div>
							</motion.div>
						</div>

						<div className='max-w-6xl mx-auto grid gap-8 md:grid-cols-2 mt-12'>
							<motion.div variants={fadeUp} className='bg-green-50 border border-green-100 rounded-xl p-6 shadow-sm'>
								<h3 className='text-lg font-semibold text-green-700 mb-4'>Energy Savings Snapshot</h3>
								{latestEnergy ? (
									<>
										<p className='text-sm text-gray-600 mb-4'>Based on your latest energy calculator run.</p>
										<div className='grid grid-cols-2 gap-4'>
											<div>
												<p className='text-xs uppercase tracking-wide text-gray-500'>Current footprint</p>
												<p className='text-2xl font-bold text-green-800'>{formatNumber(latestEnergy.result)} tons/yr</p>
											</div>
											<div>
												<p className='text-xs uppercase tracking-wide text-gray-500'>Potential savings</p>
												<p className='text-2xl font-bold text-green-800'>{formatNumber(savedEmissions)} tons/yr</p>
											</div>
										</div>
										<div className='mt-6 w-full bg-white h-3 rounded-full overflow-hidden'>
											<div className='bg-green-600 h-full transition-all duration-700' style={{ width: `${energySavingsPercent ?? 0}%` }} />
										</div>
										<p className='text-xs text-gray-600 mt-2'>{energySavingsPercent !== null ? `Renewables could trim ${energySavingsPercent}% of your current emissions.` : 'Add another run to measure your savings.'}</p>
										<ul className='mt-6 text-sm text-gray-600 space-y-2'>
											<li>
												<span className='font-medium text-green-800'>Heating:</span> {heatingSource}
											</li>
											<li>
												<span className='font-medium text-green-800'>Electricity:</span> {electricityInput} kWh/yr
											</li>
											<li>
												<span className='font-medium text-green-800'>Avg bill:</span> ${monthlyBill}/mo
											</li>
										</ul>
									</>
								) : (
									<p className='text-sm text-gray-600'>Run the energy calculator to unlock personalized savings.</p>
								)}
							</motion.div>

							<motion.div variants={fadeUp} className='bg-green-50 border border-green-100 rounded-xl p-6 shadow-sm'>
								<h3 className='text-lg font-semibold text-green-700 mb-4'>Data Coverage</h3>
								<ul className='divide-y divide-green-100 text-sm text-gray-700'>
									<li className='py-3 flex justify-between'>
										<span>Carbon entries</span>
										<span className='font-semibold text-green-900'>{coverage.carbon}</span>
									</li>
									<li className='py-3 flex justify-between'>
										<span>Water entries</span>
										<span className='font-semibold text-green-900'>{coverage.water}</span>
									</li>
									<li className='py-3 flex justify-between'>
										<span>Energy entries</span>
										<span className='font-semibold text-green-900'>{coverage.energy}</span>
									</li>
								</ul>
								<p className='mt-4 text-xs text-gray-500'>Tip: re-run calculators monthly to keep these insights current. Each run is captured instantly for your dashboard.</p>
							</motion.div>
						</div>

						<div className='max-w-6xl mx-auto mt-12 mb-20'>
							<motion.div variants={fadeUp} className='bg-white border border-green-100 rounded-xl p-6 shadow-sm overflow-x-auto'>
								<h3 className='text-lg font-semibold text-green-700 mb-4'>Recent Activity</h3>
								{activityRows.length ? (
									<table className='w-full text-sm text-left border-collapse'>
										<thead>
											<tr className='text-green-800 border-b border-green-100'>
												<th className='py-2 px-4'>Date</th>
												<th className='py-2 px-4'>Action</th>
												<th className='py-2 px-4 text-right'>Value</th>
											</tr>
										</thead>
										<tbody>
											{activityRows.map((item) => (
												<tr key={item.id} className='border-b border-green-50 hover:bg-green-50/30'>
													<td className='py-2 px-4 text-gray-600'>{formatLongDate(item.createdAt)}</td>
													<td className='py-2 px-4 text-gray-800'>{item.summary}</td>
													<td className='py-2 px-4 text-right text-green-700 font-medium'>
														{formatNumber(item.result)} {item.unit}
													</td>
												</tr>
											))}
										</tbody>
									</table>
								) : (
									<p className='text-sm text-gray-500'>Complete another calculator run to populate your history.</p>
								)}
							</motion.div>
						</div>
					</>
				)}
			</motion.section>
		</main>
	);
};

export { DashboardPage };
