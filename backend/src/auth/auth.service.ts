import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { UserRole } from '@prisma/client';

/**
 * Authentication service handling user authentication, registration, and JWT token management.
 */
@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  /**
   * Validate user credentials.
   * Checks if user exists, is active, and password matches.
   * 
   * @param email - User email address
   * @param password - Plain text password
   * @returns User object without password field
   * @throws UnauthorizedException if credentials are invalid
   */
  async validateUser(email: string, password: string): Promise<any> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Remove password from returned user object
    const { password: _, ...result } = user;
    return result;
  }

  /**
   * Authenticate user and generate JWT access token.
   * Updates user's last login timestamp.
   * 
   * @param loginDto - Login credentials (email and password)
   * @returns Access token and user information
   */
  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);

    // Update last login timestamp
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Create JWT payload
    const payload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        ministry: user.ministry,
        department: user.department,
      },
    };
  }

  /**
   * Register a new user account.
   * Validates email uniqueness and hashes password before storage.
   * 
   * @param registerDto - User registration data
   * @returns Created user object without password
   * @throws BadRequestException if email already exists
   */
  async register(registerDto: RegisterDto) {
    // Check if user with this email already exists
    const existingUser = await this.prisma.user.findUnique({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    // Hash password with bcrypt (10 rounds)
    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    // Create new user account
    const user = await this.prisma.user.create({
      data: {
        email: registerDto.email,
        password: hashedPassword,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        phone: registerDto.phone,
        nin: registerDto.nin,
        passport: registerDto.passport,
        role: registerDto.role || UserRole.CITIZEN,
        ministry: registerDto.ministry,
        department: registerDto.department,
        position: registerDto.position,
      },
    });

    // Return user without password
    const { password: _, ...result } = user;
    return result;
  }

  /**
   * Verify and decode JWT token.
   * 
   * @param token - JWT token string
   * @returns Decoded token payload
   * @throws UnauthorizedException if token is invalid or expired
   */
  async verifyToken(token: string) {
    try {
      const payload = this.jwtService.verify(token);
      return payload;
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}

