/**
 * Animated hero/banner used at the top of inner pages. Builds breadcrumb links
 * from the current URL and renders a title, description, and optional icon with
 * framer-motion transitions.
 */
import { motion } from 'framer-motion';
import type { FC, ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';

const fadeUp = {
	hidden: { opacity: 0, y: 30 },
	visible: {
		opacity: 1,
		y: 0,
		transition: { duration: 0.8, ease: 'easeOut' as const },
	},
};

interface PageHeaderProps {
	title: string;
	description: string;
	icon?: ReactNode;
}

const PageHeader: FC<PageHeaderProps> = ({ title, description, icon }) => {
	const { pathname } = useLocation();
	const segments = pathname.split('/').filter(Boolean);

        const buildPath = (index: number) => '/' + segments.slice(0, index + 1).join('/');

        const capitalizeWords = (text: string): string => {
                return text
			.replace(/-/g, ' ')
			.split(' ')
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(' ');
	};

	return (
		<div className='w-full flex flex-col items-center justify-center'>
			<motion.div variants={fadeUp} className='w-full max-w-7xl mb-10 2xl:px-8 inline-flex items-center text-sm text-gray-500'>
				<Link to='/' className='hover:text-green-600'>
					Home
				</Link>

				{segments.map((segment, index) => {
					const path = buildPath(index);
					const formatted = capitalizeWords(segment);
					const isLast = index === segments.length - 1;

					return (
						<span key={path} className='inline-flex items-center'>
							<span className='mx-2 text-gray-400'>/</span>
							{isLast ? (
								<span className='font-medium text-green-700'>{formatted}</span>
							) : (
								<Link to={path} className='hover:text-green-600'>
									{formatted}
								</Link>
							)}
						</span>
					);
				})}
			</motion.div>

			<motion.div variants={fadeUp} className='text-center mb-16'>
				<motion.h1 variants={fadeUp} className='font-bold text-4xl md:text-5xl text-green-700 flex items-center justify-center gap-2'>
					{icon} {title}
				</motion.h1>

				<motion.p variants={fadeUp} className='max-w-2xl mx-auto mt-4 text-lg text-gray-600'>
					{description}
				</motion.p>
			</motion.div>
		</div>
	);
};

export { PageHeader };
