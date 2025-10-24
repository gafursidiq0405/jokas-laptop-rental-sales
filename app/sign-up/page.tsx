"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { authService } from "@/lib/auth-service";
import { Loader2, Eye, EyeOff, Building2, User, Building } from "lucide-react";

const signUpSchema = z.object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Invalid email address"),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, "Password must contain at least one uppercase letter, one lowercase letter, and one number"),
    confirmPassword: z.string(),
    business_name: z.string().min(2, "Business name must be at least 2 characters").optional(),
    business_slug: z.string().min(3, "Business slug must be at least 3 characters").regex(/^[a-z0-9-]+$/, "Business slug can only contain lowercase letters, numbers, and hyphens").optional(),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
}).refine((data) => {
    // If business_name is provided, business_slug must also be provided
    if (data.business_name && !data.business_slug) {
        return false;
    }
    return true;
}, {
    message: "Business slug is required when business name is provided",
    path: ["business_slug"],
});

type SignUpForm = z.infer<typeof signUpSchema>;

export default function SignUpPage() {
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [creatingBusiness, setCreatingBusiness] = useState(false);
    const router = useRouter();
    const searchParams = useSearchParams();

    const form = useForm<SignUpForm>({
        resolver: zodResolver(signUpSchema),
        defaultValues: {
            name: "",
            email: "",
            password: "",
            confirmPassword: "",
            business_name: "",
            business_slug: "",
        },
    });

    useEffect(() => {
        // Check if user is already authenticated
        if (authService.isAuthenticated()) {
            authService.redirectToDashboard();
        }

        // Check if business slug is in URL params
        const businessSlug = searchParams.get('business');
        if (businessSlug) {
            form.setValue('business_slug', businessSlug);
        }
    }, [searchParams, form]);

    const onSubmit = async (data: SignUpForm) => {
        setIsLoading(true);
        setError("");

        try {
            const registerData: any = {
                name: data.name,
                email: data.email,
                password: data.password,
                password_confirmation: data.confirmPassword,
            };

            // Add business fields if provided
            if (data.business_name && data.business_slug) {
                registerData.business_name = data.business_name;
                registerData.business_slug = data.business_slug;
            }

            const result = await authService.register(registerData);

            if (result.user && result.token) {
                // Successful registration, redirect will be handled by auth service
                authService.redirectToDashboard();
            }
        } catch (err: any) {
            setError(err.message || "Sign up failed. Please check your information and try again.");
        } finally {
            setIsLoading(false);
        }
    };

    const generateBusinessSlug = (businessName: string) => {
        return businessName
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .trim('-');
    };

    const handleBusinessNameChange = (value: string) => {
        form.setValue('business_name', value);
        // Auto-generate slug if it's empty
        const currentSlug = form.getValues('business_slug');
        if (!currentSlug || currentSlug === generateBusinessSlug(form.getValues('business_name'))) {
            form.setValue('business_slug', generateBusinessSlug(value));
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-background px-4 py-8">
            <Card className="w-full max-w-lg">
                <CardHeader className="text-center">
                    <CardTitle className="text-2xl font-bold">Create JOKAS Account</CardTitle>
                    <CardDescription>
                        Join our platform to manage laptop sales and rentals
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                            {error && (
                                <Alert variant="destructive">
                                    <AlertDescription>{error}</AlertDescription>
                                </Alert>
                            )}

                            {/* Personal Information Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <User className="h-4 w-4" />
                                    <h3 className="text-sm font-medium">Personal Information</h3>
                                </div>

                                <FormField
                                    control={form.control}
                                    name="name"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Full Name</FormLabel>
                                            <FormControl>
                                                <Input
                                                    placeholder="Enter your full name"
                                                    {...field}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="email"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Email</FormLabel>
                                            <FormControl>
                                                <Input
                                                    type="email"
                                                    placeholder="Enter your email"
                                                    {...field}
                                                    disabled={isLoading}
                                                />
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            {/* Business Information Section */}
                            <div className="space-y-4">
                                <div className="flex items-center gap-2 mb-2">
                                    <Building className="h-4 w-4" />
                                    <h3 className="text-sm font-medium">Business Information (Optional)</h3>
                                </div>

                                <div className="bg-muted/50 p-3 rounded-md">
                                    <p className="text-xs text-muted-foreground mb-3">
                                        Create a new business if you're an owner, or leave blank if you're joining an existing business.
                                    </p>

                                    <FormField
                                        control={form.control}
                                        name="business_name"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>Business Name</FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="e.g., JOKAS Laptop Rentals"
                                                        {...field}
                                                        disabled={isLoading}
                                                        onChange={(e) => handleBusinessNameChange(e.target.value)}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                            </FormItem>
                                        )}
                                    />

                                    <FormField
                                        control={form.control}
                                        name="business_slug"
                                        render={({ field }) => (
                                            <FormItem>
                                                <FormLabel>
                                                    <Building2 className="inline mr-2 h-4 w-4" />
                                                    Business Slug
                                                </FormLabel>
                                                <FormControl>
                                                    <Input
                                                        placeholder="e.g., jokas-laptops"
                                                        {...field}
                                                        disabled={isLoading}
                                                    />
                                                </FormControl>
                                                <FormMessage />
                                                <p className="text-xs text-muted-foreground">
                                                    This will be your unique URL: domain.com/{field.value || "your-business"}
                                                </p>
                                            </FormItem>
                                        )}
                                    />
                                </div>
                            </div>

                            {/* Password Section */}
                            <div className="space-y-4">
                                <FormField
                                    control={form.control}
                                    name="password"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Password</FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <Input
                                                        type={showPassword ? "text" : "password"}
                                                        placeholder="Create a strong password"
                                                        {...field}
                                                        disabled={isLoading}
                                                        className="pr-10"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                        onClick={() => setShowPassword(!showPassword)}
                                                        disabled={isLoading}
                                                    >
                                                        {showPassword ? (
                                                            <EyeOff className="h-4 w-4" />
                                                        ) : (
                                                            <Eye className="h-4 w-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />

                                <FormField
                                    control={form.control}
                                    name="confirmPassword"
                                    render={({ field }) => (
                                        <FormItem>
                                            <FormLabel>Confirm Password</FormLabel>
                                            <FormControl>
                                                <div className="relative">
                                                    <Input
                                                        type={showConfirmPassword ? "text" : "password"}
                                                        placeholder="Confirm your password"
                                                        {...field}
                                                        disabled={isLoading}
                                                        className="pr-10"
                                                    />
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                                                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                                        disabled={isLoading}
                                                    >
                                                        {showConfirmPassword ? (
                                                            <EyeOff className="h-4 w-4" />
                                                        ) : (
                                                            <Eye className="h-4 w-4" />
                                                        )}
                                                    </Button>
                                                </div>
                                            </FormControl>
                                            <FormMessage />
                                        </FormItem>
                                    )}
                                />
                            </div>

                            <Button type="submit" className="w-full" disabled={isLoading}>
                                {isLoading ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Creating account...
                                    </>
                                ) : (
                                    "Create Account"
                                )}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
                <CardFooter className="text-center">
                    <p className="text-sm text-muted-foreground">
                        Already have an account?{" "}
                        <Link href="/sign-in" className="font-medium text-primary hover:underline">
                            Sign in
                        </Link>
                    </p>
                </CardFooter>
            </Card>
        </div>
    );
}