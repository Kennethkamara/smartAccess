import { Injectable } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class AdminService {
  constructor(private supabaseService: SupabaseService) {}

  private get client() {
    return this.supabaseService.getClient();
  }

  async getDashboardStats() {
    const [
      { count: totalVisitors },
      { count: pendingVisitors },
      { count: checkedInVisitors },
      { count: totalVehicles },
      { count: approvedVehicles },
      { count: totalDesks },
      { count: availableDesks },
      { count: totalMeetingRooms },
      { count: availableMeetingRooms },
      { count: totalAppointments },
      { count: pendingAppointments },
      { count: approvedAppointments },
    ] = await Promise.all([
      this.client.from('visitor_registrations').select('*', { count: 'exact', head: true }),
      this.client.from('visitor_registrations').select('*', { count: 'exact', head: true }).eq('status', 'PENDING'),
      this.client.from('visitor_registrations').select('*', { count: 'exact', head: true }).eq('status', 'CHECKED_IN'),
      this.client.from('vehicles').select('*', { count: 'exact', head: true }),
      this.client.from('vehicles').select('*', { count: 'exact', head: true }).eq('status', 'APPROVED'),
      this.client.from('desks').select('*', { count: 'exact', head: true }),
      this.client.from('desks').select('*', { count: 'exact', head: true }).eq('isAvailable', true),
      this.client.from('meeting_rooms').select('*', { count: 'exact', head: true }),
      this.client.from('meeting_rooms').select('*', { count: 'exact', head: true }).eq('isAvailable', true),
      this.client.from('appointments').select('*', { count: 'exact', head: true }),
      this.client.from('appointments').select('*', { count: 'exact', head: true }).eq('status', 'PENDING'),
      this.client.from('appointments').select('*', { count: 'exact', head: true }).eq('status', 'APPROVED'),
    ]);

    return {
      visitors: { total: totalVisitors || 0, pending: pendingVisitors || 0, checkedIn: checkedInVisitors || 0 },
      vehicles: { total: totalVehicles || 0, approved: approvedVehicles || 0 },
      desks: { total: totalDesks || 0, available: availableDesks || 0 },
      meetingRooms: { total: totalMeetingRooms || 0, available: availableMeetingRooms || 0 },
      appointments: { total: totalAppointments || 0, pending: pendingAppointments || 0, approved: approvedAppointments || 0 },
    };
  }

  async getRecentActivity(limit = 50) {
    const { data: auditLogs, error } = await this.client
      .from('audit_logs')
      .select('*, user:users!userId(id, firstName, lastName, email, role)')
      .order('createdAt', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return auditLogs;
  }

  async getVisitorAnalytics(startDate: Date, endDate: Date) {
    const { data: visitors, error } = await this.client
      .from('visitor_registrations')
      .select('status, createdAt, ministry')
      .gte('createdAt', startDate.toISOString())
      .lte('createdAt', endDate.toISOString());

    if (error) throw error;

    const statusCounts = visitors.reduce((acc, v) => { acc[v.status] = (acc[v.status] || 0) + 1; return acc; }, {} as any);
    const ministryCounts = visitors.reduce((acc, v) => { acc[v.ministry] = (acc[v.ministry] || 0) + 1; return acc; }, {} as any);
    const dateCounts = visitors.reduce((acc, v) => { 
      const date = new Date(v.createdAt).toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {} as any);

    return { statusCounts, ministryCounts, dateCounts, total: visitors.length };
  }

  async getVehicleAnalytics(startDate: Date, endDate: Date) {
    const { data: verifications, error } = await this.client
      .from('vehicle_verifications')
      .select('*, vehicle:vehicles(ministry, vehicleType)')
      .gte('entryTime', startDate.toISOString())
      .lte('entryTime', endDate.toISOString());

    if (error) throw error;

    const ministryCounts = verifications.reduce((acc, v) => { 
      const m = v.vehicle.ministry;
      acc[m] = (acc[m] || 0) + 1;
      return acc;
    }, {} as any);

    const typeCounts = verifications.reduce((acc, v) => { 
      const t = v.vehicle.vehicleType;
      acc[t] = (acc[t] || 0) + 1;
      return acc;
    }, {} as any);

    return { ministryCounts, typeCounts, total: verifications.length };
  }

  async getOrganizations() {
    const { data: orgs, error } = await this.client
      .from('users')
      .select('id, email, firstName, lastName, ministry, isVerified, isActive, createdAt')
      .eq('role', 'MINISTRY_ADMIN')
      .order('createdAt', { ascending: false });

    if (error) throw error;
    return orgs;
  }

  async verifyOrganization(id: string, isVerified: boolean) {
    const { data, error } = await this.client
      .from('users')
      .update({ 
        isVerified,
        isActive: isVerified // Activate if verified, keep inactive if rejected (optional logic)
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    
    // Create audit log
    await this.client.from('audit_logs').insert({
      action: isVerified ? 'ORGANIZATION_APPROVED' : 'ORGANIZATION_REJECTED',
      userId: id, // Target user
      // Note: Ideally we'd pass the performer ID here too, but for simplicity we log the target
    });

    return data;
  }

  async getOrganizationById(id: string) {
    const { data: org, error } = await this.client
      .from('users')
      .select('id, email, firstName, lastName, phone, ministry, department, position, isVerified, isActive, createdAt')
      .eq('id', id)
      .single();

    if (error) throw error;
    return org;
  }

  async updateOrganization(id: string, updateData: any) {
    const { data, error } = await this.client
      .from('users')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data;
  }

  async deleteOrganization(id: string) {
    const { error } = await this.client
      .from('users')
      .delete()
      .eq('id', id);

    if (error) throw error;
    
    await this.client.from('audit_logs').insert({
      action: 'ORGANIZATION_DELETED',
      userId: id,
    });

    return { success: true };
  }
}
