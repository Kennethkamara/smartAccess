"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import Navigation from "@/components/Navigation";
import {
  Users,
  Building2,
  Calendar,
  Car,
  CalendarCheck,
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  Video,
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, token } = useAuthStore();

  useEffect(() => {
    if (!token) {
      router.push("/login");
    }
  }, [token, router]);

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      if (user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN") {
        const res = await api.get("/admin/dashboard");
        return res.data;
      }
      return null;
    },
    enabled: !!token && (user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN"),
  });

  if (!token) return null;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        {/* Welcome Section */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">
            Welcome back, {user?.firstName}! 👋
          </h1>
          <p className="text-base sm:text-lg text-gray-600">
            Here's what's happening with your facilities today
          </p>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard
              title="Total Visitors"
              value={stats.visitors?.total || 0}
              subtitle={`${stats.visitors?.checkedIn || 0} checked in`}
              icon={Users}
              gradient="from-blue-500 to-cyan-500"
              trend="+12%"
            />
            <StatCard
              title="Total Vehicles"
              value={stats.vehicles?.total || 0}
              subtitle={`${stats.vehicles?.approved || 0} approved`}
              icon={Car}
              gradient="from-green-500 to-emerald-500"
              trend="+5%"
            />
            <StatCard
              title="Available Desks"
              value={stats.desks?.available || 0}
              subtitle={`of ${stats.desks?.total || 0} total`}
              icon={Building2}
              gradient="from-purple-500 to-pink-500"
              trend="+8%"
            />
            <StatCard
              title="Appointments"
              value={stats.appointments?.total || 0}
              subtitle={`${stats.appointments?.pending || 0} pending`}
              icon={CalendarCheck}
              gradient="from-orange-500 to-red-500"
              trend="+15%"
            />
          </div>
        )}

        {/* Quick Actions */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            <FeatureCard
              title="Visitor Management"
              description="Register and manage visitors"
              href="/visitors"
              icon={Users}
              gradient="from-blue-500 to-cyan-500"
            />
            <FeatureCard
              title="Desk Booking"
              description="Book workspaces and desks"
              href="/desks"
              icon={Building2}
              gradient="from-purple-500 to-pink-500"
            />
            <FeatureCard
              title="Meeting Rooms"
              description="Book meeting rooms"
              href="/meetings"
              icon={Calendar}
              gradient="from-indigo-500 to-blue-500"
            />
            <FeatureCard
              title="Online Meetings"
              description="Schedule and join video conferences"
              href="/online-meetings"
              icon={Video}
              gradient="from-pink-500 to-rose-500"
            />
            <FeatureCard
              title="Vehicle Verification"
              description="Verify vehicle entry"
              href="/vehicles"
              icon={Car}
              gradient="from-green-500 to-emerald-500"
            />
            <FeatureCard
              title="Appointments"
              description="Schedule appointments"
              href="/appointments"
              icon={CalendarCheck}
              gradient="from-orange-500 to-red-500"
            />
            {(user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN") && (
              <FeatureCard
                title="Admin Dashboard"
                description="System analytics and management"
                href="/admin"
                icon={BarChart3}
                gradient="from-violet-500 to-purple-500"
              />
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg p-4 sm:p-6 border border-gray-100">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">Recent Activity</h2>
          <div className="space-y-4">
            <ActivityItem
              icon={CheckCircle2}
              title="Visitor checked in"
              description="John Doe checked in at 10:30 AM"
              time="2 hours ago"
              color="text-green-600"
            />
            <ActivityItem
              icon={Building2}
              title="Desk booked"
              description="Desk D-101 booked for today"
              time="3 hours ago"
              color="text-blue-600"
            />
            <ActivityItem
              icon={Calendar}
              title="Meeting scheduled"
              description="Conference Room A booked for tomorrow"
              time="5 hours ago"
              color="text-purple-600"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  gradient,
  trend,
}: {
  title: string;
  value: number;
  subtitle: string;
  icon: any;
  gradient: string;
  trend?: string;
}) {
  return (
    <div className="bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300 hover:-translate-y-1">
      <div className="flex items-start justify-between mb-3 sm:mb-4">
        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg sm:rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center`}>
          <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
        </div>
        {trend && (
          <div className="flex items-center space-x-1 text-green-600 bg-green-50 px-2 py-1 rounded-lg">
            <TrendingUp className="w-3 h-3 sm:w-4 sm:h-4" />
            <span className="text-xs sm:text-sm font-semibold">{trend}</span>
          </div>
        )}
      </div>
      <h3 className="text-xs sm:text-sm font-medium text-gray-600 mb-1">{title}</h3>
      <p className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{value.toLocaleString()}</p>
      <p className="text-xs sm:text-sm text-gray-500">{subtitle}</p>
    </div>
  );
}

function FeatureCard({
  title,
  description,
  href,
  icon: Icon,
  gradient,
}: {
  title: string;
  description: string;
  href: string;
  icon: any;
  gradient: string;
}) {
  return (
    <Link href={href}>
      <div className="group bg-white rounded-lg sm:rounded-xl p-4 sm:p-6 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-transparent hover:-translate-y-1">
        <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg bg-gradient-to-br ${gradient} flex items-center justify-center mb-3 sm:mb-4 group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
        </div>
        <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors">
          {title}
        </h3>
        <p className="text-xs sm:text-sm text-gray-600">{description}</p>
      </div>
    </Link>
  );
}

function ActivityItem({
  icon: Icon,
  title,
  description,
  time,
  color,
}: {
  icon: any;
  title: string;
  description: string;
  time: string;
  color: string;
}) {
  return (
    <div className="flex items-start space-x-3 sm:space-x-4 p-3 sm:p-4 rounded-lg hover:bg-gray-50 transition-colors">
      <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="text-sm sm:text-base font-semibold text-gray-900">{title}</h4>
        <p className="text-xs sm:text-sm text-gray-600 truncate">{description}</p>
        <p className="text-xs text-gray-500 mt-1">{time}</p>
      </div>
    </div>
  );
}
