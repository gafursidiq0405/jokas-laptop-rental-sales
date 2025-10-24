"use client";

import { useBusiness } from "@/contexts/business-context";
import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, Home } from "lucide-react";
import Link from "next/link";

export default function BusinessLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { businessSlug: string };
}) {
  const { business, isLoading, error, isValidBusiness } = useBusiness();

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  // Show error state
  if (error || !isValidBusiness) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <AlertCircle className="h-12 w-12 text-destructive" />
              <div>
                <h3 className="text-lg font-semibold">Business Not Found</h3>
                <p className="text-muted-foreground">
                  {error || "The business you're looking for doesn't exist or you don't have access to it."}
                </p>
              </div>
              <Link href="/">
                <button className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
                  <Home className="h-4 w-4" />
                  Back to Home
                </button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Show inactive business message
  if (business && !business.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex flex-col items-center text-center space-y-4">
              <AlertCircle className="h-12 w-12 text-yellow-600" />
              <div>
                <h3 className="text-lg font-semibold">Business Inactive</h3>
                <p className="text-muted-foreground">
                  The business "{business.name}" is currently inactive. Please contact the business owner for assistance.
                </p>
              </div>
              <Link href="/">
                <button className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90">
                  <Home className="h-4 w-4" />
                  Back to Home
                </button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // Render children if business is valid and active
  return <>{children}</>;
}