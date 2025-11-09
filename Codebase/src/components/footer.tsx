/**
 * Site-wide footer that mirrors key navigation links and displays a
 * sustainability-themed brand mark.
 */
import { Leaf } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
        const year = new Date().getFullYear();

        return (
		<footer className='h-40 w-full mt-auto flex flex-col items-center justify-center bg-green-700 text-white'>
			<div className='w-full max-w-7xl mx-auto px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-6'>
				<div className='flex items-center gap-2'>
					<Leaf className='size-6 text-green-300' />
					<span className='font-semibold text-lg'>GreenMirror</span>
				</div>

				<nav className='flex flex-wrap items-center justify-center gap-6'>
					<Link to='/' className='select-none cursor-pointer text-sm transition-all duration-300 ease-in-out hover:text-green-200'>
						Home
					</Link>

					<Link to='/calculators' className='select-none cursor-pointer text-sm transition-all duration-300 ease-in-out hover:text-green-200'>
						Calculators
					</Link>

					<Link to='/dashboard' className='select-none cursor-pointer text-sm transition-all duration-300 ease-in-out hover:text-green-200'>
						Dashboard
					</Link>

					<Link to='/donate' className='select-none cursor-pointer text-sm transition-all duration-300 ease-in-out hover:text-green-200'>
						Donate
					</Link>

					<Link to='/chatbot' className='select-none cursor-pointer text-sm transition-all duration-300 ease-in-out hover:text-green-200'>
						Assistant
					</Link>

					<Link to='/profile' className='select-none cursor-pointer text-sm transition-all duration-300 ease-in-out hover:text-green-200'>
						Profile
					</Link>
				</nav>
			</div>

			<div className='w-full border-t border-green-600'>
				<p className='py-4 text-sm text-center text-green-200'>© {year} GreenMirror. All rights reserved.</p>
			</div>
		</footer>
	);
};

export { Footer };
