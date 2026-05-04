"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Navigation from "@/components/Navigation";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
} from "recharts";
import { ArrowLeft } from "lucide-react";

export default function AdminPage() {
  const router = useRouter();
  const { user, token } = useAuthStore();

  useEffect(() => {
    if (!token) {
      router.push("/login");
      return;
    }
    
    // Check if user has admin role
    if (user?.role !== "SUPER_ADMIN" && user?.role !== "MINISTRY_ADMIN") {
      router.push("/dashboard");
    }
  }, [token, user, router]);

  const { data: stats } = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: async () => {
      const res = await api.get("/admin/dashboard");
      return res.data;
    },
    enabled: !!token && (user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN"),
  });

  const { data: activity } = useQuery({
    queryKey: ["admin-activity"],
    queryFn: async () => {
      const res = await api.get("/admin/activity?limit=20");
      return res.data;
    },
    enabled: !!token && (user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN"),
  });

  if (!token || (user?.role !== "SUPER_ADMIN" && user?.role !== "MINISTRY_ADMIN")) {
    return null;
  }

  const visitorData = stats?.visitors
    ? [
        { name: "Total", value: stats.visitors.total },
        { name: "Pending", value: stats.visitors.pending },
        { name: "Checked In", value: stats.visitors.checkedIn },
      ]
    : [];

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042"];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="mb-8">
          <Link 
            href="/dashboard" 
            className="inline-flex items-center space-x-2 text-blue-600 hover:text-blue-700 font-bold mb-4 bg-white px-4 py-2 rounded-xl shadow-sm border border-blue-50 transition-all hover:translate-x-[-4px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Dashboard</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">Admin Dashboard</h1>
          <p className="text-sm sm:text-base text-gray-600 mt-1">System analytics and management</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <StatCard
            title="Total Visitors"
            value={stats?.visitors?.total || 0}
            color="blue"
          />
          <StatCard
            title="Total Vehicles"
            value={stats?.vehicles?.total || 0}
            color="green"
          />
          <StatCard
            title="Available Desks"
            value={stats?.desks?.available || 0}
            color="purple"
          />
          <StatCard
            title="Pending Appointments"
            value={stats?.appointments?.pending || 0}
            color="orange"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-lg border border-gray-100">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Visitor Statistics</h2>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={visitorData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name} ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {visitorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-lg border border-gray-100">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">System Overview</h2>
            <div className="space-y-4">
              <div className="flex justify-between">
                <span>Meeting Rooms</span>
                <span className="font-semibold">
                  {stats?.meetingRooms?.available || 0} /{" "}
                  {stats?.meetingRooms?.total || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Desks</span>
                <span className="font-semibold">
                  {stats?.desks?.available || 0} / {stats?.desks?.total || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Vehicles Approved</span>
                <span className="font-semibold">
                  {stats?.vehicles?.approved || 0} / {stats?.vehicles?.total || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Appointments Approved</span>
                <span className="font-semibold">
                  {stats?.appointments?.approved || 0} /{" "}
                  {stats?.appointments?.total || 0}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="p-4 sm:p-6">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Recent Activity</h2>
            <div className="space-y-3 sm:space-y-4">
              {activity?.slice(0, 10).map((log: any) => (
                <div key={log.id} className="border-b border-gray-200 pb-3 sm:pb-4 last:border-0">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                    <span className="font-semibold text-gray-900 text-sm sm:text-base">{log.action}</span>
                    <span className="text-xs sm:text-sm text-gray-500">
                      {new Date(log.createdAt).toLocaleString()}
                    </span>
                  </div>
                  {log.user && (
                    <p className="text-xs sm:text-sm text-gray-600 mt-1">
                      {log.user.firstName} {log.user.lastName}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  color,
}: {
  title: string;
  value: number;
  color: string;
}) {
  const colorClasses: Record<string, string> = {
    blue: "bg-blue-100 text-blue-800",
    green: "bg-green-100 text-green-800",
    purple: "bg-purple-100 text-purple-800",
    orange: "bg-orange-100 text-orange-800",
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-lg border border-gray-100 hover:shadow-xl transition-all duration-300">
      <h3 className="text-xs sm:text-sm font-medium text-gray-600 mb-2">{title}</h3>
      <p className={`text-2xl sm:text-3xl font-bold ${colorClasses[color] || colorClasses.blue}`}>
        {value.toLocaleString()}
      </p>
    </div>
  );
}

