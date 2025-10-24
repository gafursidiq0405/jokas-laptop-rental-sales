"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/auth-context';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, ArrowRight } from 'lucide-react';

export default function DashboardRedirect() {
  const { isAuthenticated, user, getBusinessSlug } = useAuth();
  const router = useRouter();

  useEffect(() => {
    // If user is authenticated and has a business, redirect to their dashboard
    if (isAuthenticated) {
      const businessSlug = getBusinessSlug();

      if (businessSlug) {
        router.push(`/${businessSlug}/dashboard`);
      } else if (user?.role === 'super_admin') {
        router.push('/admin/dashboard');
      } else {
        // User has no business associated
        router.push('/no-business');
      }
    } else {
      // User not authenticated, redirect to sign-in
      router.push('/sign-in');
    }
  }, [isAuthenticated, user, router, getBusinessSlug]);

  // Show a loading/message page while redirecting
  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <ArrowRight className="h-8 w-8 text-blue-600" />
          </div>
          <CardTitle className="text-2xl font-bold">Redirecting to Dashboard</CardTitle>
        </CardHeader>
        <CardContent className="text-center">
          <p className="text-muted-foreground mb-6">
            {isAuthenticated ? (
              <>
                Welcome back{user ? `, ${user.name}` : ''}!
                Redirecting you to your business dashboard...
              </>
            ) : (
              "Please sign in to access your dashboard."
            )}
          </p>
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}