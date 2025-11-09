import { PageHeader } from '@/components';
import { useCalculators, useHeader } from '@/contexts';
import { motion } from 'framer-motion';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

// <main className='relative min-h-screen overflow-x-hidden bg-gradient-to-b from-green-50 to-white'>
// 	<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
// 		{/* ───── Page Header ───── */}
// 		<PageHeader title='Environmental Calculators 🌿' description='Discover interactive tools to measure your footprint and make sustainable lifestyle choices.' />

// 		{/* ───── Calculator Grid ───── */}
// 		<motion.div variants={fadeUp} className='grid sm:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto my-16'>
// 			{calculators.map((calc, idx: number) => (
// 				<motion.div key={idx} variants={fadeUp} className='p-6 bg-white rounded-2xl shadow-sm border border-green-100 transition-all duration-300 hover:shadow-md hover:-translate-y-1'>
// 					<div className='flex items-center gap-2 mb-3'>
// 						{calc.icon}
// 						<h3 className='text-lg font-semibold text-green-700'>{calc.title}</h3>
// 					</div>

// 					<p className='text-sm text-gray-600 leading-relaxed mb-5'>{calc.description}</p>

// 					<Link to={calc.link} className={`inline-flex items-center justify-center w-full rounded-lg px-4 py-3 font-medium transition-colors ${calc.link === '#' ? 'bg-green-200 text-green-700 cursor-not-allowed opacity-70' : 'bg-green-700 text-white hover:bg-green-800 focus:ring-2 focus:ring-green-400'}`}>
// 						Open Calculator
// 					</Link>
// 				</motion.div>
// 			))}
// 		</motion.div>
// 	</motion.section>
// </main>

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

const CalculatorsPage = () => {
	const { setIsInverted } = useHeader();
	const { calculators } = useCalculators();

	useEffect(() => {
		setIsInverted(true);
	}, [setIsInverted]);

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='Environmental Calculators 🌿' description='Discover interactive tools to measure your footprint and make sustainable lifestyle choices.' />

				<motion.div variants={fadeUp} className='grid sm:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto mb-20'>
					{calculators.map((calculator, idx: number) => (
						<div key={idx} className='p-6 bg-white rounded-xl shadow-sm border border-green-100 transition duration-300 ease-in-out hover:shadow-md'>
							<div className='mb-2 flex items-center gap-2'>
								{calculator.icon}
								<h3 className='font-semibold text-lg text-green-700'>{calculator.title}</h3>
							</div>

							<p className='mb-4 text-sm text-gray-600 leading-relaxed'>{calculator.description}</p>

							<Link to={calculator.link} className={`btn-primary w-full ${calculator.link === '#' ? 'opacity-60 pointer-events-none' : ''}`}>
								Open Calculator
							</Link>
						</div>
					))}

					<motion.div variants={fadeUp} className='col-span-full rounded-2xl border-2 border-dashed border-green-200 bg-gradient-to-r from-green-50 to-white p-6 md:p-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between'>
						<div>
							<p className='text-sm font-semibold uppercase tracking-widest text-green-600 mb-2'>New</p>
							<h3 className='text-2xl font-bold text-green-800 mb-2'>Meet the Full-Screen GreenMirror AI</h3>
							<p className='text-gray-600 max-w-2xl'>
								Soon you can open a distraction-free chatbot workspace for live sustainability coaching, calculator walk-throughs, and donation planning. Preview the experience and share your wish list for launch.
							</p>
						</div>

						<Link to='/chatbot' className='inline-flex items-center justify-center rounded-xl bg-green-600 px-6 py-3 font-semibold text-white shadow-lg shadow-green-200 transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600'>
							Launch Preview
						</Link>
					</motion.div>
				</motion.div>
			</motion.section>
		</main>
	);
};

export { CalculatorsPage };
