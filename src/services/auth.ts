import argon2 from 'argon2';
import { AdminModel } from '../models/admin';
import { mongo } from 'mongoose';
import { AdminAlreadyExistsError } from '../apperrors/apperror';

export interface PublicAdmin {
  _id: string;
  name: string;
  email: string;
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
}