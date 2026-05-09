'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Dashboard from '@/components/Dashboard';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    if (!sessionStorage.getItem('vcreation_auth')) {
      router.replace('/login');
    }
  }, [router]);

  if (typeof window !== 'undefined' && !sessionStorage.getItem('vcreation_auth')) {
    return null; // render nothing while redirecting
  }

  return (
    <main>
      <Dashboard />
    </main>
  );
}
