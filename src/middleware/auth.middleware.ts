import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth';
import { UnauthorizedError } from '../apperrors/apperror';

const authService = new AuthService();

// API key authentication
export const authenticateKey = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  const apiKey = req.headers['x-api-key'];
  if (!apiKey) {
    res.status(401).json({
      status: 'fail',
      message: 'Unauthorized: Missing api-key header'
    });
    return;
  }
  next();
};

// JWT authentication
export const authenticateJWT = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;
  // Check that the Authorization header contains a Bearer token
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new UnauthorizedError('Missing or invalid Authorization header'));
  }
  // Extract the JWT from the Authorization header
  const token = authHeader.split(' ')[1];
  try {
    // Verify the token using the authentication service
    authService.verifyToken(token);
  } catch (error) {
    return next(new UnauthorizedError('Invalid or expired token'));
  }
  // Token is valid, continue to the controller
  next();
};