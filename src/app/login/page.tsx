import { LoginView } from '@/components/login-view';
import { hasGoogleConfig, isDemoMode } from '@/lib/env';

export default function LoginPage() {
  return <LoginView demo={isDemoMode()} googleConfigured={hasGoogleConfig()} />;
}
