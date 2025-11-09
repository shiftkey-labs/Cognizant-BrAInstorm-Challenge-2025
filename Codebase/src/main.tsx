/**
 * Application entry point. Sets up core providers, renders the router, and
 * mounts persistent UI like the header, footer, chatbot, and scroll helpers.
 */
import '@/assets/css/index.css';
import { Chatbot, Footer, Header, PageLoader, ProtectedRoute, ScrollToTop } from '@/components';
import { AuthProvider, CalculatorProvider, HeaderProvider } from '@/contexts';
import { CalculatorsPage, CarbonFootprintCalculatorPage, ChatbotPage, DashboardPage, DonationPage, EnergySavingsCalculatorPage, HomePage, NotFoundPage, ProfilePage, WaterUsageCalculatorPage } from '@/pages';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Route, BrowserRouter as Router, Routes } from 'react-router-dom';

const root = document.getElementById('root');

createRoot(root!).render(
	<StrictMode>
		<AuthProvider>
			<HeaderProvider>
				<CalculatorProvider>
					<Router>
						<PageLoader />

						<div className='min-h-screen flex flex-col'>
							<Header />

							<div className='grow'>
								<Routes>
									<Route path='/' element={<HomePage />} />
									<Route path='/donate' element={<DonationPage />} />
									<Route path='/chatbot' element={<ChatbotPage />} />

									<Route path='/calculators' element={<CalculatorsPage />} />
									<Route path='/calculators/carbon-footprint' element={<CarbonFootprintCalculatorPage />} />
									<Route path='/calculators/water-usage' element={<WaterUsageCalculatorPage />} />
									<Route path='/calculators/energy-savings' element={<EnergySavingsCalculatorPage />} />

									{/* <Route element={<GuestRoute />}>
										<Route path='/auth/sign-in' element={<SignInPage />} />
									</Route> */}

									<Route element={<ProtectedRoute />}>
										<Route path='/dashboard' element={<DashboardPage />} />
										<Route path='/profile' element={<ProfilePage />} />
									</Route>

									<Route path='*' element={<NotFoundPage />} />
								</Routes>
							</div>

							<Footer />
						</div>

						<Chatbot />

						{/* <AccessibilityToggle /> */}

						<ScrollToTop />
					</Router>
				</CalculatorProvider>
			</HeaderProvider>
		</AuthProvider>
	</StrictMode>
);
