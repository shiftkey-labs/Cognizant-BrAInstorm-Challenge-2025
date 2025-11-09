/**
 * Provides UI state for the application header, including whether the mobile
 * menu is open, if the header should invert its colours, and whether the page
 * has scrolled beyond the hero threshold.
 */
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type HeaderContextType = {
	isMenuOpen: boolean;
	toggleMenu: () => void;
	closeMenu: () => void;
	isScrolled: boolean;
	isInverted: boolean;
	setIsInverted: (state: boolean) => void;
};

interface HeaderProviderProps {
	children: ReactNode;
}

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

const HeaderProvider = ({ children }: HeaderProviderProps) => {
	const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
	const [isScrolled, setIsScrolled] = useState<boolean>(false);
	const [isInverted, setIsInverted] = useState<boolean>(false);

	const closeMenu = () => {
		setIsMenuOpen(false);
	};

	const toggleMenu = () => {
		setIsMenuOpen((prev) => !prev);
	};

        useEffect(() => {
                const updateScrollState = () => {
                        const heroThreshold = window.innerHeight * 0.75;
                        setIsScrolled(window.scrollY > heroThreshold);
                };

                updateScrollState();
                window.addEventListener('scroll', updateScrollState);
                window.addEventListener('resize', updateScrollState);

                return () => {
                        window.removeEventListener('scroll', updateScrollState);
                        window.removeEventListener('resize', updateScrollState);
                };
        }, []);

        useEffect(() => {
                // Auto-close the mobile menu when resizing back to desktop
                // widths so hidden content does not remain focusable.
                const handleResize = () => window.innerWidth > 768 && setIsMenuOpen(false);
                window.addEventListener('resize', handleResize);
                return () => window.removeEventListener('resize', handleResize);
        }, []);

	const value = useMemo(
		() => ({
			isMenuOpen,
			toggleMenu,
			closeMenu,
			isScrolled,
			isInverted,
			setIsInverted,
		}),
		[isMenuOpen, isScrolled, isInverted]
	);

	return <HeaderContext.Provider value={value}>{children}</HeaderContext.Provider>;
};

const useHeader = (): HeaderContextType => {
	const context = useContext(HeaderContext);

	if (!context) {
		throw new Error('useHeader must be used within a HeaderProvider');
	}

	return context;
};

// eslint-disable-next-line react-refresh/only-export-components
export { HeaderProvider, useHeader };
