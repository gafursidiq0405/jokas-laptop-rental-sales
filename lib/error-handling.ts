/**
 * Centralized error handling utilities
 */

export class AuthError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class ValidationError extends AuthError {
  constructor(message: string, public field?: string) {
    super(message, 'VALIDATION_ERROR', 400);
    this.name = 'ValidationError';
  }
}

export class NetworkError extends AuthError {
  constructor(message: string = 'Network error. Please check your connection.') {
    super(message, 'NETWORK_ERROR', 0);
    this.name = 'NetworkError';
  }
}

export class UnauthorizedError extends AuthError {
  constructor(message: string = 'You are not authorized to perform this action.') {
    super(message, 'UNAUTHORIZED', 401);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends AuthError {
  constructor(message: string = 'Access forbidden. You do not have the required permissions.') {
    super(message, 'FORBIDDEN', 403);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends AuthError {
  constructor(message: string = 'The requested resource was not found.') {
    super(message, 'NOT_FOUND', 404);
    this.name = 'NotFoundError';
  }
}

export class ServerError extends AuthError {
  constructor(message: string = 'An unexpected server error occurred.') {
    super(message, 'SERVER_ERROR', 500);
    this.name = 'ServerError';
  }
}

// API error parsing utilities
export function parseApiError(error: any): AuthError {
  if (error instanceof AuthError) {
    return error;
  }

  // Handle fetch/axios error responses
  if (error.response) {
    const { status, data } = error.response;
    const message = data?.message || error.message || 'An error occurred';

    switch (status) {
      case 400:
        return new ValidationError(message);
      case 401:
        return new UnauthorizedError(message);
      case 403:
        return new ForbiddenError(message);
      case 404:
        return new NotFoundError(message);
      case 422:
        // Laravel validation errors
        if (data?.errors) {
          const errorMessages = Object.values(data.errors).flat().join(', ');
          return new ValidationError(errorMessages || message);
        }
        return new ValidationError(message);
      case 429:
        return new AuthError('Too many requests. Please try again later.', 'RATE_LIMIT', 429);
      case 500:
        return new ServerError(message);
      default:
        return new AuthError(message, 'API_ERROR', status);
    }
  }

  // Handle network errors
  if (!error.response && (error.code === 'NETWORK_ERROR' || error.code === 'ECONNREFUSED')) {
    return new NetworkError();
  }

  // Handle timeout errors
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return new NetworkError('Request timeout. Please try again.');
  }

  // Default error handling
  return new AuthError(
    error.message || 'An unexpected error occurred',
    'UNKNOWN_ERROR'
  );
}

// User-friendly error messages
export function getUserFriendlyErrorMessage(error: AuthError): string {
  switch (error.code) {
    case 'VALIDATION_ERROR':
      return error.message;

    case 'UNAUTHORIZED':
      if (error.message.includes('Invalid credentials') || error.message.includes('email or password')) {
        return 'Invalid email or password. Please check your credentials and try again.';
      }
      return 'Please sign in to continue.';

    case 'FORBIDDEN':
      return 'You do not have permission to perform this action.';

    case 'NOT_FOUND':
      return 'The page or resource you are looking for could not be found.';

    case 'NETWORK_ERROR':
      return 'Unable to connect to the server. Please check your internet connection and try again.';

    case 'RATE_LIMIT':
      return 'Too many attempts. Please wait a moment before trying again.';

    case 'SERVER_ERROR':
      return 'Server is currently experiencing issues. Please try again later.';

    default:
      return error.message || 'An unexpected error occurred. Please try again.';
  }
}

// Error reporting utilities
export function reportError(error: Error, context?: any) {
  // In production, you might want to send errors to a service like Sentry
  console.error('Application Error:', {
    message: error.message,
    stack: error.stack,
    context,
    timestamp: new Date().toISOString(),
  });

  // You could also send to analytics or error tracking service here
}

// Toast notification utilities
export function showErrorToast(message: string, duration: number = 5000) {
  // This would integrate with your toast system
  console.error('Toast Error:', message);

  // If you have a toast system like sonner, you could use:
  // toast.error(message, { duration });
}

export function showSuccessToast(message: string, duration: number = 3000) {
  console.log('Toast Success:', message);

  // If you have a toast system:
  // toast.success(message, { duration });
}

export function showInfoToast(message: string, duration: number = 3000) {
  console.info('Toast Info:', message);

  // If you have a toast system:
  // toast.info(message, { duration });
}

// Error boundary utilities
export function handleComponentError(error: Error, errorInfo: any) {
  reportError(error, {
    componentStack: errorInfo.componentStack,
    type: 'react-component-error',
  });
}

// Retry utilities
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000,
  backoff: number = 2
): Promise<T> {
  let lastError: Error;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = parseApiError(error);

      // Don't retry on certain errors
      if (lastError instanceof ValidationError ||
          lastError instanceof ForbiddenError ||
          lastError instanceof NotFoundError) {
        throw lastError;
      }

      // Don't retry on last attempt
      if (attempt === maxRetries) {
        throw lastError;
      }

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay * Math.pow(backoff, attempt - 1)));
    }
  }

  throw lastError!;
}