import { ChatbotFullScreen, PageHeader } from '@/components';
import { useHeader } from '@/contexts';
import { motion } from 'framer-motion';
import { BookMarked, Maximize2, Route } from 'lucide-react';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';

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
		transition: {
			staggerChildren: 0.15,
			delayChildren: 0.2,
		},
	},
};

const highlights = [
	{
		title: 'Roomy canvas',
		description: 'Hold longer, more nuanced conversations with GreenMirror AI without juggling cramped windows.',
		icon: <Maximize2 className='size-6 text-green-600' />,
	},
	{
		title: 'Action shortcuts',
		description: 'Jump directly into calculators, pledges, and donation flows suggested by the assistant.',
		icon: <Route className='size-6 text-green-600' />,
	},
	{
		title: 'Session memory',
		description: 'Save and revisit your sustainability chats so recommendations stay contextual.',
		icon: <BookMarked className='size-6 text-green-600' />,
	},
];

const ChatbotPage = () => {
	const { setIsInverted } = useHeader();

	useEffect(() => {
		setIsInverted(true);
	}, [setIsInverted]);

	return (
		<main className='relative min-h-screen bg-gradient-to-b from-green-50 to-white pt-24 pb-16'>
			<motion.section className='relative z-10 w-full mx-auto px-6 sm:px-8 max-w-6xl' initial='hidden' animate='visible' variants={staggerContainer}>
				<PageHeader title='GreenMirror AI Companion' description='Enjoy the full WebLLM-powered assistant in a distraction-free canvas with more space for follow-ups, context, and sustainable planning.' />

				<div className='grid gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] items-start'>
					<motion.div variants={fadeUp} className='w-full'>
						<ChatbotFullScreen className='min-h-[36rem]' />
					</motion.div>

					<motion.div variants={fadeUp} className='space-y-6 rounded-3xl border border-green-100 bg-white/80 p-6 backdrop-blur'>
						<div className='space-y-4 text-gray-700'>
							<p>
								Conversations here stay open so you can review tips, try calculator walk-throughs, and capture donation ideas without juggling pop-ups. The floating mini assistant is still available on every page when you just need a quick nudge.
							</p>

							<div className='flex flex-wrap gap-3'>
								<Link to='/calculators' className='inline-flex items-center justify-center rounded-lg border border-green-600 px-5 py-3 font-semibold text-green-700 transition hover:bg-green-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500'>
									Open Calculators
								</Link>

								<Link to='/donate' className='inline-flex items-center justify-center rounded-lg bg-green-600 px-5 py-3 font-semibold text-white shadow-sm transition hover:bg-green-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-500'>
									Support Projects
								</Link>
							</div>
						</div>

						<div className='grid gap-4'>
							{highlights.map((item) => (
								<div key={item.title} className='rounded-2xl border border-green-100 bg-green-50/60 p-4'>
									<div className='mb-3 inline-flex items-center gap-2 text-green-700 font-semibold'>
										{item.icon}
										<span>{item.title}</span>
									</div>
									<p className='text-sm text-gray-600 leading-relaxed'>{item.description}</p>
								</div>
							))}
						</div>
					</motion.div>
				</div>
			</motion.section>
		</main>
	);
};

export { ChatbotPage };
