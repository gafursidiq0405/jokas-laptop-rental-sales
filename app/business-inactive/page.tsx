"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, Home, LogOut, Mail } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";
import { useBusiness } from "@/contexts/business-context";

export default function BusinessInactivePage() {
  const { user, logout } = useAuth();
  const { business } = useBusiness();

  const handleSignOut = async () => {
    await logout();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="h-8 w-8 text-yellow-600" />
          </div>
          <CardTitle className="text-2xl font-bold">Business Inactive</CardTitle>
          <CardDescription>
            This business account is currently not active
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/50 p-4 rounded-md">
            <p className="text-sm text-muted-foreground">
              {user && business ? (
                <>
                  The business <strong>{business.name}</strong> is currently inactive.
                  Please contact the business owner or support team to reactivate your account.
                  <br /><br />
                  You can reach out to <strong>{business.email || 'support@jokas.com'}</strong> for assistance.
                </>
              ) : (
                "The business you are trying to access is currently inactive."
              )}
            </p>
          </div>

          <div className="space-y-2">
            <Button asChild className="w-full">
              <Link href="/">
                <Home className="mr-2 h-4 w-4" />
                Back to Home
              </Link>
            </Button>

            {user && business?.email && (
              <Button asChild variant="outline" className="w-full">
                <a href={`mailto:${business.email}?subject=Business Account Reactivation Request`}>
                  <Mail className="mr-2 h-4 w-4" />
                  Contact Support
                </a>
              </Button>
            )}
          </div>

          {user && (
            <div className="pt-4 border-t">
              <Button
                onClick={handleSignOut}
                variant="destructive"
                className="w-full"
              >
                <LogOut className="mr-2 h-4 w-4" />
                Sign Out
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}