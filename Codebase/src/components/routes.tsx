/**
 * Wrapper route components that gate access based on authentication state.
 * ProtectedRoute requires a signed-in user, while GuestRoute redirects users who
 * are already authenticated away from public-only pages.
 */
import { PageLoader } from '@/components';
import { useAuth } from '@/contexts';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

const ProtectedRoute = () => {
	const { user, loading } = useAuth();
	const location = useLocation();

	if (loading) {
		return <PageLoader />;
	}

        if (!user) {
                return (
                        <Navigate
                                to='/'
				replace
				state={{
					from: location,
				}}
			/>
		);
	}

	return <Outlet />;
};

const GuestRoute = () => {
	const { user, loading } = useAuth();

	if (loading) {
		return <PageLoader />;
	}

        if (user) {
                return <Navigate to='/dashboard' replace />;
        }

	return <Outlet />;
};

export { GuestRoute, ProtectedRoute };
