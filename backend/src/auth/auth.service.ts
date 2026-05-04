import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { SupabaseService } from '../supabase/supabase.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';

@Injectable()
export class AuthService {
  constructor(
    private supabaseService: SupabaseService,
    private jwtService: JwtService,
  ) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async validateUser(email: string, password: string): Promise<any> {
    const { data: user, error } = await this.client
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (error || !user || !user.isActive) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const { password: _, ...result } = user;
    return result;
  }

  async login(loginDto: LoginDto) {
    const user = await this.validateUser(loginDto.email, loginDto.password);

    // Update last login
    await this.client
      .from('users')
      .update({ lastLogin: new Date() })
      .eq('id', user.id);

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

  async register(registerDto: RegisterDto) {
    // Check if user exists
    const { data: existingUser } = await this.client
      .from('users')
      .select('id')
      .eq('email', registerDto.email)
      .single();

    if (existingUser) {
      throw new BadRequestException('User with this email already exists');
    }

    const hashedPassword = await bcrypt.hash(registerDto.password, 10);

    const { data: user, error } = await this.client
      .from('users')
      .insert({
        email: registerDto.email,
        password: hashedPassword,
        firstName: registerDto.firstName,
        lastName: registerDto.lastName,
        phone: registerDto.phone,
        nin: registerDto.nin,
        passport: registerDto.passport,
        role: registerDto.role || 'CITIZEN',
        ministry: registerDto.ministry,
        department: registerDto.department,
        position: registerDto.position,
        isVerified: false,
        isActive: true,
      })
      .select()
      .single();

    if (error) {
      throw new BadRequestException(error.message);
    }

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

  async verifyToken(token: string) {
    try {
      return this.jwtService.verify(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }
}
