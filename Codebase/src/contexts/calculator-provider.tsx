/**
 * Holds metadata for the available sustainability calculators and tracks which
 * calculator is currently active in the UI.
 */
import { Droplets, Footprints, Lightbulb } from 'lucide-react';
import { createContext, useContext, useMemo, useState, type JSX, type ReactNode } from 'react';

interface CalculatorType {
	id: string;
	title: string;
	description: string;
	link: string;
	icon: JSX.Element;
	isActive?: boolean;
}

interface CalculatorContextType {
	calculators: CalculatorType[];
	activeCalculator: CalculatorType | null;
	setActiveCalculator: (calculator: CalculatorType | null) => void;
}

const CalculatorContext = createContext<CalculatorContextType | undefined>(undefined);

const CalculatorProvider = ({ children }: { children: ReactNode }) => {
	const [activeCalculator, setActiveCalculator] = useState<CalculatorType | null>(null);

        const calculators: CalculatorType[] = useMemo(
                () => [
			{
				id: 'carbon-footprint',
				icon: <Footprints className='size-6 text-green-600' />,
				title: 'Carbon Footprint Calculator',
				description: 'Estimate your yearly CO₂ emissions and learn how to reduce them.',
				link: '/calculators/carbon-footprint',
				isActive: true,
			},
			{
				id: 'water-usage',
				icon: <Droplets className='size-6 text-blue-500' />,
				title: 'Water Usage Estimator',
				description: 'Track your daily and monthly water usage to conserve more effectively.',
				link: '/calculators/water-usage',
				isActive: false,
			},
			{
				id: 'energy-savings',
				icon: <Lightbulb className='size-6 text-yellow-500' />,
				title: 'Energy Savings Tracker',
				description: 'See how switching to renewables can lower your household emissions.',
				link: '/calculators/energy-savings',
				isActive: false,
			},
		],
		[]
	);

	const value = useMemo(
		() => ({
			calculators,
			activeCalculator,
			setActiveCalculator,
		}),
		[calculators, activeCalculator]
	);

	return <CalculatorContext.Provider value={value}>{children}</CalculatorContext.Provider>;
};

const useCalculators = (): CalculatorContextType => {
	const context = useContext(CalculatorContext);

	if (!context) {
		throw new Error('useCalculators must be used within a CalculatorProvider');
	}

	return context;
};

// eslint-disable-next-line react-refresh/only-export-components
export { CalculatorProvider, useCalculators };
export type { CalculatorType };
