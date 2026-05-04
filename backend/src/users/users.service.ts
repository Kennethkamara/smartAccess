import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class UsersService {
  constructor(private supabaseService: SupabaseService) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async findOne(id: string) {
    const { data: user, error } = await this.client
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async findByEmail(email: string) {
    const { data: user } = await this.client
      .from('users')
      .select('*')
      .eq('email', email)
      .single();
    
    return user;
  }

  async findAll(role?: string, ministry?: string) {
    let query = this.client.from('users').select('*').eq('isActive', true);
    
    if (role) query = query.eq('role', role);
    if (ministry) query = query.eq('ministry', ministry);

    const { data: users, error } = await query;
    
    if (error) throw error;
    return users;
  }

  async findGovernmentEmployees(ministry?: string) {
    let query = this.client
      .from('users')
      .select('*')
      .eq('role', 'GOVERNMENT_EMPLOYEE')
      .eq('isActive', true);

    if (ministry) query = query.eq('ministry', ministry);

    const { data: users, error } = await query;
    
    if (error) throw error;
    return users;
  }
}
