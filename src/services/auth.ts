import argon2 from 'argon2';
import { AdminModel } from '../models/admin';
import { mongo } from 'mongoose';
import { AdminAlreadyExistsError, UnauthorizedError } from '../apperrors/apperror';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import crypto from 'node:crypto';
import { Types } from 'mongoose';
import { RefreshTokenModel } from '../models/refreshToken';

// What we put inside the token. Remember: anyone can read the payload,
// so never put anything secret (like the password hash) in here.
export interface TokenPayload {
  sub: string;
  email: string;
  name: string;
}

export interface PublicAdmin {
  _id: string;
  name: string;
  email: string;
}

// What login hands back to the controller
export interface AuthResponse {
  token: string;
  user: PublicAdmin;
}

// OWASP minimum settings for Argon2id: 19 MiB memory, 2 iterations, 1 thread
const hashOptions = {
  type: argon2.argon2id,
  memoryCost: 19456,
  timeCost: 2, //number of iterations, meaning how many times the hashing algorithm is applied
  parallelism: 1, //number of threads, meaning how many threads will be used to compute the hash
} as const;

export class AuthService {
  async register(name: string, email: string, password: string): Promise<PublicAdmin> {
    const passwordHash = await argon2.hash(password, hashOptions);
    try {
      const admin = await AdminModel.create({ name, email, passwordHash });
      // Build the response by hand so the hash never leaves the server
      return { _id: admin._id.toString(), name: admin.name, email: admin.email };
    } catch (error) {
      // 11000 = duplicate key, i.e. the unique index on email
      if (error instanceof mongo.MongoServerError && error.code === 11000) {
        throw new AdminAlreadyExistsError();
      }
      throw error;
    }
  }

  // Retrieve an admin using their ID
  async getUserById(id: string): Promise<PublicAdmin> {
    const admin = await AdminModel.findById(id).lean();
    if (!admin) throw new UnauthorizedError('Admin not found');
    return { _id: admin._id.toString(), name: admin.name, email: admin.email };
  }

  // Create a signed JWT using the secret and expiry from the environment file
  createToken(payload: TokenPayload): string {
    return jwt.sign(payload, env.jwtSecret, {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }

  verifyToken(token: string): TokenPayload {
    // Pin the algorithm so a token can't choose its own (e.g. "none")
    return jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256']
    }) as TokenPayload;
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    // Find the admin and explicitly include their password hash
    const admin = await AdminModel.findOne({ email }).select('+passwordHash');
    if (!admin) {
      throw new UnauthorizedError('Invalid email or password');
    }

    // Verify the entered password against the stored password hash
    const valid = await argon2.verify(admin.passwordHash, password);
    if (!valid) throw new UnauthorizedError('Invalid email or password');

    // If we've raised the hash settings since this admin registered,
    // re-hash now while we have their plain-text password.
    if (argon2.needsRehash(admin.passwordHash, hashOptions)) {
      admin.passwordHash = await argon2.hash(password, hashOptions);
      await admin.save();
    }

    return this.issueTokens(admin); //returns an object containing the access token and refresh token
  }
  // Hashes the refresh token before storing it in MongoDB
  private hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

  // Creates a new access token and refresh token pair
  private async issueTokens(admin: { _id: Types.ObjectId; email: string; name: string }): Promise<AuthTokens> {
    // Generate 32 random bytes
    const refreshToken = crypto.randomBytes(32).toString('base64url');
    await RefreshTokenModel.create({
        tokenHash: this.hashRefreshToken(refreshToken),
        userId: admin._id,
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_MS),
    });
    const accessToken = this.createToken({
        sub: admin._id.toString(),
        email: admin.email,
        name: admin.name,
    });
    return { accessToken, refreshToken };
  }

  // Swap a refresh token for a new access token AND a new refresh token.
  // The old refresh token is deleted, so each one can only be used once (rotation).
  async refresh(refreshToken: string): Promise<AuthTokens> {
    const stored = await RefreshTokenModel.findOneAndDelete({
        tokenHash: this.hashRefreshToken(refreshToken),
    });
    // The TTL index removes expired tokens, but we also check the date ourselves.
    if (!stored || stored.expiresAt < new Date()) {
        throw new UnauthorizedError('Invalid or expired refresh token');
    }
    const admin = await AdminModel.findById(stored.userId);
    if (!admin) throw new UnauthorizedError('Admin not found');
    return this.issueTokens(admin);
  }

  // Deleting the stored refresh token means it can never be used again,
  // even if someone copied the cookie.
  async logout(refreshToken: string): Promise<void> {
    await RefreshTokenModel.deleteOne({
        tokenHash: this.hashRefreshToken(refreshToken)
    });
  }
}

export interface AuthTokens {
  accessToken: string; // Short-lived JWT, sent in the JSON body
  refreshToken: string; // Long-lived random string, sent as an httpOnly cookie
}
export const REFRESH_TOKEN_MS = 7 * 24 * 60 * 60 * 1000;
//this reprents 7 days in miliseconds