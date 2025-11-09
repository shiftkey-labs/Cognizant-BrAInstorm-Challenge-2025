/**
 * Highlights a curated list of calculators with animations and links to their
 * dedicated pages. Excludes the calculator currently in view to avoid duplicates.
 */
import { useCalculators } from '@/contexts';
import { motion } from 'framer-motion';
import type { FC } from 'react';
import { Link } from 'react-router-dom';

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

interface FeaturedCalculatorsProps {
	current: string;
}

const FeaturedCalculators: FC<FeaturedCalculatorsProps> = ({ current }) => {
	const { calculators } = useCalculators();

	return (
		<motion.section className='relative z-10 mt-20 mb-20 px-8 flex flex-col items-center justify-center' initial='hidden' animate='visible' transition={{ staggerChildren: 0.2, delayChildren: 0.3 }}>
			<motion.div className='w-full' initial='hidden' animate='visible' transition={{ staggerChildren: 0.2, delayChildren: 0.3 }}>
				<motion.div className='mb-1' variants={fadeUp}>
					<h1 className='font-bold text-xl md:text-2xl text-green-700'>Featured Calculators</h1>
				</motion.div>
				<motion.p variants={fadeUp} className='text-gray-600'>
					Discover tools to help you track your resource usage and reduce your environmental footprint
				</motion.p>
			</motion.div>

			<motion.div variants={fadeUp} className='mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-8'>
				{calculators
					.filter((calculator) => calculator.id !== (current as unknown as string))
					.map((calculator, idx: number) => (
						<div key={idx} className='p-6 bg-white rounded-xl shadow-md border border-gray-100 transition duration-300 ease-in-out hover:shadow-lg'>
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
			</motion.div>
		</motion.section>
	);
};

export { FeaturedCalculators };
