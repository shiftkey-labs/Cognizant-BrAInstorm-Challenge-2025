import { PageHeader } from '@/components/page-header';
import { useHeader } from '@/contexts';
import { motion } from 'framer-motion';
import { ArrowLeft, Compass } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

const fadeUp = {
	hidden: { opacity: 0, y: 30 },
	visible: { opacity: 1, y: 0, transition: { duration: 0.8, ease: 'easeOut' as const } },
};

const NotFoundPage = () => {
	const { setIsInverted } = useHeader();

	useEffect(() => {
		setIsInverted(true);
	}, [setIsInverted]);

	return (
		<main className='relative min-h-screen overflow-x-hidden bg-white'>
			<motion.section className='relative z-10 w-full mt-24 mx-auto px-8' variants={fadeUp} initial='hidden' animate='visible'>
				<PageHeader title='404 – Page Not Found' description="We couldn't find the page you're looking for. Let’s guide you back home." icon={<Compass className='size-8 text-green-700' />} />

				<motion.div className='max-w-3xl mx-auto text-center bg-green-50 border border-green-100 rounded-2xl p-10 shadow-sm' variants={fadeUp}>
					<p className='text-gray-600 mb-6'>Try checking the URL for typos, or head back to the dashboard to continue exploring.</p>

					<div className='flex flex-col sm:flex-row gap-4 justify-center'>
						<Link to='/' className='btn-primary inline-flex items-center justify-center gap-2'>
							Home
						</Link>

						<Link to='/dashboard' className='btn-secondary inline-flex items-center justify-center gap-2'>
							<ArrowLeft className='size-4' />
							Back to dashboard
						</Link>
					</div>
				</motion.div>
			</motion.section>
		</main>
	);
};

export { NotFoundPage };
