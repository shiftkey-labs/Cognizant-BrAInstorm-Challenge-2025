/**
 * Simple full-screen loading overlay used while the app resolves auth state or
 * performs high-latency tasks. Automatically hides itself after a short delay
 * to prevent trapping keyboard focus.
 */
import { AnimatePresence, motion } from 'framer-motion';
import { Leaf } from 'lucide-react';
import { useEffect, useState } from 'react';

const PageLoader = () => {
	const [isVisible, setIsVisible] = useState(true);

        useEffect(() => {
                const timer = setTimeout(() => setIsVisible(false), 2000);
                return () => clearTimeout(timer);
        }, []);

        useEffect(() => {
                if (isVisible) {
                        // Prevent background scrolling while the loader is in view.
                        document.body.style.overflow = 'hidden';
                } else {
                        document.body.style.overflow = '';
		}

		return () => {
			document.body.style.overflow = '';
		};
	}, [isVisible]);

	return (
		<AnimatePresence>
			{isVisible && (
				<motion.div key='page-loader' initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: 'easeOut' }} className='fixed inset-0 z-[9999] flex items-center justify-center bg-green-700'>
					<motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.4, ease: 'easeOut', repeat: Infinity, repeatType: 'mirror' }} className='flex flex-col items-center text-white'>
						<Leaf className='size-10 mb-3 text-white animate-pulse' />
					</motion.div>
				</motion.div>
			)}
		</AnimatePresence>
	);
};

export { PageLoader };
