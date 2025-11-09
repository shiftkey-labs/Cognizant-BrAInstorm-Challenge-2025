/**
 * Displays a floating button for quickly returning to the top of the page once
 * the user has scrolled past a threshold. Also resets scroll position on route
 * changes to mimic traditional page loads.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

const ScrollToTop = () => {
	const { pathname } = useLocation();

	const [visible, setVisible] = useState<boolean>(false);

	const scrollToTop = () => {
		window.scrollTo({
			top: 0,
			behavior: 'smooth',
		});
	};

	useEffect(() => {
		window.scrollTo({
			top: 0,
			behavior: 'smooth',
		});
	}, [pathname]);

	useEffect(() => {
		const handleScroll = () => {
			setVisible(window.scrollY > 300);
		};

		window.addEventListener('scroll', handleScroll);
		return () => window.removeEventListener('scroll', handleScroll);
	}, []);

	return (
		<AnimatePresence>
			{visible && (
				<motion.button
					key='scroll-top'
					initial={{ opacity: 0, y: 40 }}
					animate={{ opacity: 1, y: 0 }}
					exit={{ opacity: 0, y: 40 }}
					transition={{ duration: 0.3, ease: 'easeOut' }}
					onClick={scrollToTop}
					className='select-none cursor-pointer fixed bottom-6 right-6 z-50 p-3 flex items-center justify-center rounded-full bg-green-700 text-white shadow-lg transition-all duration-300 ease-in-out hover:bg-green-800'>
					<ArrowUp className='size-5' />
				</motion.button>
			)}
		</AnimatePresence>
	);
};

export { ScrollToTop };
