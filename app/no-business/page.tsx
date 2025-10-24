"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Building2, AlertCircle, LogOut } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/contexts/auth-context";

export default function NoBusinessPage() {
  const { user, logout } = useAuth();

  const handleSignOut = async () => {
    await logout();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mb-4">
            <Building2 className="h-8 w-8 text-yellow-600" />
          </div>
          <CardTitle className="text-2xl font-bold">No Business Assigned</CardTitle>
          <CardDescription>
            Your account is not associated with any business yet
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="bg-muted/50 p-4 rounded-md">
            <p className="text-sm text-muted-foreground">
              {user ? (
                <>
                  Hello <strong>{user.name}</strong>! Your account ({user.email}) needs to be assigned to a business before you can access the dashboard.
                  Please contact your administrator or create a new business if you're an owner.
                </>
              ) : (
                "You need to be signed in to access this page."
              )}
            </p>
          </div>

          <div className="space-y-2">
            <Button asChild className="w-full">
              <Link href="/sign-up">
                Create a New Business
              </Link>
            </Button>

            <Button asChild variant="outline" className="w-full">
              <Link href="/">
                Back to Home
              </Link>
            </Button>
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