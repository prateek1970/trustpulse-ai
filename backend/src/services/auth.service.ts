import { query } from '../config/db';
import { hashPassword, comparePassword, generateToken } from '../utils/auth.util';
import { BadRequestError, UnauthorizedError, ConflictError } from '../errors/app-error';
import { RegisterInput, LoginInput } from '../validation/auth.validation';

export class AuthService {
  public static async register(data: RegisterInput) {
    const existing = await query('SELECT * FROM users WHERE email = $1', [data.email]);
    if (existing.rowCount > 0) {
      throw new ConflictError('User with this email already exists');
    }

    const passwordHash = await hashPassword(data.password);
    const result = await query(
      'INSERT INTO users (email, password_hash, full_name, phone, role) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, full_name, phone, role, created_at',
      [data.email, passwordHash, data.fullName, data.phone || null, data.role || 'CARDHOLDER']
    );

    const user = result.rows[0];
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        role: user.role,
        createdAt: user.created_at
      },
      token
    };
  }

  public static async login(data: LoginInput) {
    const result = await query('SELECT * FROM users WHERE email = $1', [data.email]);
    if (result.rowCount === 0) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const user = result.rows[0];
    const isValid = await comparePassword(data.password, user.password_hash);
    if (!isValid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role
    });

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.full_name,
        phone: user.phone,
        role: user.role,
        createdAt: user.created_at
      },
      token
    };
  }

  public static async getUserProfile(userId: string) {
    const result = await query('SELECT id, email, full_name, phone, role, created_at FROM users WHERE id = $1', [userId]);
    if (result.rowCount === 0) {
      throw new BadRequestError('User profile not found');
    }
    const u = result.rows[0];
    return {
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      phone: u.phone,
      role: u.role,
      createdAt: u.created_at
    };
  }
}
