"use client";

import { useEffect } from 'react';
import { ChartAreaInteractive } from "@/components/chart-area-interactive";
import { DataTable } from "@/components/data-table";
import { SectionCards } from "@/components/section-cards";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { useAuth } from "@/contexts/auth-context";
import { useBusiness } from "@/contexts/business-context";
import { useTenantApi } from "@/lib/tenant-api";
import { DashboardMetrics } from "@/lib/api-types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, TrendingUp, Users, Package, DollarSign } from "lucide-react";

// Mock data for now (will be replaced with real API calls)
const mockData = [
  { id: 1, name: "MacBook Pro 14", category: "Laptops", price: 1999, stock: 5, status: "active" },
  { id: 2, name: "Dell XPS 13", category: "Laptops", price: 1299, stock: 12, status: "active" },
  { id: 3, name: "ThinkPad X1 Carbon", category: "Laptops", price: 1599, stock: 8, status: "active" },
];

export default function BusinessDashboard() {
  const { user, isAuthenticated, canAccessAdminPanel } = useAuth();
  const { business, businessSlug, isLoading: businessLoading, error: businessError } = useBusiness();
  const tenantApi = useTenantApi();

  // Fetch dashboard metrics
  const { data: metrics, isLoading: metricsLoading, error: metricsError } = useBusinessQuery(
    ['dashboard-metrics', businessSlug!],
    async (business, slug) => {
      if (!slug) throw new Error('Business slug is required');
      return await tenantApi.getDashboardMetrics();
    },
    { enabled: !!businessSlug && business?.is_active }
  );

  if (!isAuthenticated) {
    return null; // Will be handled by ProtectedRoute
  }

  return (
    <ProtectedRoute>
      <div className="@container/main flex flex-1 flex-col gap-2">
        {/* Business Header */}
        <div className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container flex h-16 items-center px-4 lg:px-6">
            <div className="flex items-center gap-4">
              <h1 className="text-lg font-semibold">
                {businessLoading ? (
                  <Skeleton className="h-6 w-32" />
                ) : businessError ? (
                  <span className="text-destructive">Error loading business</span>
                ) : business ? (
                  `${business.name} Dashboard`
                ) : (
                  'Dashboard'
                )}
              </h1>
              {business && !business.is_active && (
                <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded-full">
                  Inactive
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
          {/* Business Error */}
          {businessError && (
            <div className="px-4 lg:px-6">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{businessError}</AlertDescription>
              </Alert>
            </div>
          )}

          {/* Metrics Cards */}
          <div className="px-4 lg:px-6">
            {metricsLoading ? (
              <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
                {[...Array(4)].map((_, i) => (
                  <Card key={i}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-4 w-4" />
                    </CardHeader>
                    <CardContent>
                      <Skeleton className="h-8 w-24" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : metricsError ? (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>Failed to load dashboard metrics: {metricsError}</AlertDescription>
              </Alert>
            ) : metrics ? (
              <div className="grid gap-4 md:grid-cols-2 md:gap-8 lg:grid-cols-4">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">${metrics.total_revenue.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground">
                      +{metrics.monthly_revenue > 0 ? '+' : ''}{metrics.monthly_revenue}% from last month
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Rentals</CardTitle>
                    <Package className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.active_rentals}</div>
                    <p className="text-xs text-muted-foreground">
                      {metrics.pending_returns} pending returns
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
                    <TrendingUp className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.total_sales}</div>
                    <p className="text-xs text-muted-foreground">
                      +12% from last month
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Low Stock Alert</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{metrics.low_stock_products}</div>
                    <p className="text-xs text-muted-foreground">
                      Items need restocking
                    </p>
                  </CardContent>
                </Card>
              </div>
            ) : null}
          </div>

          {/* Charts and Data Tables */}
          <div className="px-4 lg:px-6">
            <ChartAreaInteractive />
          </div>

          <div className="px-4 lg:px-6">
            <DataTable data={mockData} />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}

// Import useBusinessQuery from business context
import { useBusinessQuery } from "@/contexts/business-context";
import { Skeleton } from "@/components/ui/skeleton";