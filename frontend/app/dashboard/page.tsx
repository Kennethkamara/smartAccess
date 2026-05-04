"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import {
  Users,
  Building2,
  Calendar,
  BarChart3,
  Clock,
  CheckCircle2,
  AlertCircle,
  LayoutDashboard,
  CalendarCheck,
  PlusCircle,
  ShieldCheck,
  ArrowRight,
  Filter,
  XCircle,
  User,
  ArrowLeft
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (!token) {
      router.push("/login");
    }
  }, [token, router]);

  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const res = await api.get("/admin/dashboard");
      return res.data;
    },
    enabled: !!token && (user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN"),
  });

  if (!token) return null;

  // Render content based on role
  const renderDashboard = () => {
    switch (user?.role) {
      case "SUPER_ADMIN":
        return <SuperAdminView stats={stats} />;
      case "MINISTRY_ADMIN":
        return <AdminView organization={user.ministry || "Ministry"} stats={stats} />;
      case "GOVERNMENT_EMPLOYEE":
      case "STAFF":
        return <StaffView department={user.department || "General"} />;
      case "VISITOR":
      default:
        return <VisitorView />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex w-72 bg-white border-r border-gray-200 flex-col sticky top-0 h-screen">
        <div className="p-8 border-b border-gray-50">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
              <Building2 className="text-white w-6 h-6" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-gray-900">Tenacity</span>
          </div>
        </div>

        <nav className="flex-1 p-6 space-y-2">
          <SidebarItem icon={LayoutDashboard} label="Dashboard" href="/dashboard" active />
          {user?.role === "VISITOR" && (
            <>
              <SidebarItem icon={Calendar} label="My Appointments" href="/appointments" />
              <SidebarItem icon={PlusCircle} label="Book Appointment" href="/organizations" />
              <SidebarItem icon={User} label="My Profile" href="/dashboard" />
            </>
          )}
          {(user?.role === "STAFF" || user?.role === "GOVERNMENT_EMPLOYEE") && (
            <>
              <SidebarItem icon={CalendarCheck} label="Appointments" href="/appointments" />
              <SidebarItem icon={User} label="Profile" href="/dashboard" />
            </>
          )}
          {(user?.role === "SUPER_ADMIN" || user?.role === "MINISTRY_ADMIN") && (
            <>
              <SidebarItem icon={Users} label="Users" href="/admin" />
              <SidebarItem icon={ShieldCheck} label="Organizations" href="/organizations" />
              <SidebarItem icon={User} label="Profile" href="/dashboard" />
            </>
          )}

        </nav>

        <div className="p-6 border-t border-gray-50">
          <Link 
            href="/" 
            className="flex items-center space-x-3 px-4 py-3 rounded-xl text-gray-500 hover:bg-gray-50 hover:text-blue-600 transition-all font-bold mb-4"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-sm">Back to Home</span>
          </Link>
          <div className="bg-blue-50 rounded-2xl p-4 flex items-center space-x-3">
            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-bold text-blue-600 shadow-sm">
              {user?.firstName?.[0]}{user?.lastName?.[0]}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-bold text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
              <p className="text-xs text-gray-500 truncate capitalize">{user?.role?.toLowerCase().replace("_", " ")}</p>
            </div>
          </div>
        </div>

      </aside>

      {/* Main Content Area */}
      <main className="flex-1">
        <header className="bg-white/80 backdrop-blur-md border-b border-gray-200 h-20 flex items-center px-8 sticky top-0 z-40">
          <h2 className="text-xl font-bold text-gray-900">
            {user?.role === "VISITOR" ? "Visitor Portal" : 
             user?.role === "STAFF" ? "Staff Dashboard" :
             user?.role === "MINISTRY_ADMIN" ? "Admin Management" : "System Control"}
          </h2>
        </header>

        <div className="p-8">
          {renderDashboard()}
        </div>
      </main>
    </div>
  );
}

// --- SUB-VIEWS ---

function VisitorView() {
  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <SummaryCard 
          title="Upcoming Visit" 
          value="01" 
          subtitle="Confirmed for May 12" 
          icon={Calendar} 
          color="blue"
        />
        <SummaryCard 
          title="Pending Review" 
          value="02" 
          subtitle="Awaiting official approval" 
          icon={Clock} 
          color="orange"
        />
        <SummaryCard 
          title="Total History" 
          value="18" 
          subtitle="Visits since joining" 
          icon={Users} 
          color="indigo"
        />
      </div>

      {/* Main Dashboard Actions */}
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-[2.5rem] shadow-2xl shadow-blue-100/50 border border-gray-100 overflow-hidden">
          <div className="p-10 border-b border-gray-50 flex items-center justify-between">
            <div>
              <h3 className="text-2xl font-black text-gray-900 tracking-tight">Recent Appointments</h3>
              <p className="text-sm text-gray-400 font-medium">Track your latest visit requests</p>
            </div>
            <Link 
              href="/organizations" 
              className="bg-blue-600 text-white px-6 py-3 rounded-2xl text-sm font-black hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
            >
              New Appointment
            </Link>
          </div>
          <div className="p-0 overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <tr>
                  <th className="px-10 py-5">Facility</th>
                  <th className="px-10 py-5">Date</th>
                  <th className="px-10 py-5">Status</th>
                  <th className="px-10 py-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                <AppointmentRow 
                  org="Ministry of Education" 
                  dept="Higher Education" 
                  date="May 12, 10:00 AM" 
                  status="APPROVED" 
                />
                <AppointmentRow 
                  org="Ministry of Health" 
                  dept="Public Health" 
                  date="May 15, 02:00 PM" 
                  status="PENDING" 
                />
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-8">
          <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-[2.5rem] p-10 text-white shadow-2xl shadow-blue-200">
            <h4 className="text-xl font-black mb-2 tracking-tight">Need Assistance?</h4>
            <p className="text-blue-100 text-sm mb-8 leading-relaxed">
              Our facility support team is available 24/7 to help with your visit requirements.
            </p>
            <button className="w-full bg-white text-blue-600 py-4 rounded-2xl font-black text-sm hover:bg-blue-50 transition-all shadow-xl">
              Contact Support
            </button>
          </div>

          <div className="bg-white rounded-[2.5rem] p-10 border border-gray-100 shadow-xl">
            <h4 className="text-gray-900 font-black mb-4 tracking-tight">Quick Security Tips</h4>
            <ul className="space-y-4">
              <li className="flex items-start space-x-3">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2"></div>
                <p className="text-xs text-gray-500 leading-relaxed font-medium">Always bring a valid government-issued ID for verification.</p>
              </li>
              <li className="flex items-start space-x-3">
                <div className="w-1.5 h-1.5 bg-blue-600 rounded-full mt-2"></div>
                <p className="text-xs text-gray-500 leading-relaxed font-medium">Arrive 15 minutes before your scheduled time.</p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}


function StaffView({ department }: { department: string }) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard title="Pending" value="08" subtitle="Needs review" icon={Clock} color="orange" />
        <SummaryCard title="Today's Visits" value="05" subtitle="Expected today" icon={CalendarCheck} color="green" />
        <SummaryCard title="Total Visits" value="124" subtitle="All time" icon={Users} color="blue" />
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100">
        <div className="p-8 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Pending Appointments</h3>
            <p className="text-sm text-gray-500">Filtered by your department: <span className="font-bold text-blue-600">{department}</span></p>
          </div>
          <button className="flex items-center space-x-2 text-gray-600 bg-gray-50 px-4 py-2 rounded-xl text-sm font-bold">
            <Filter className="w-4 h-4" />
            <span>Filter</span>
          </button>
        </div>
        <div className="p-8">
          <div className="space-y-4">
            <StaffAppointmentItem name="Alice Kamara" time="10:00 AM Today" reason="Passport Verification" />
            <StaffAppointmentItem name="Musa Bangura" time="11:30 AM Today" reason="Meeting with Director" />
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminView({ organization, stats }: { organization: string, stats: any }) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard title="Total Visitors" value={stats?.visitors?.total || 0} subtitle={organization} icon={Users} color="blue" />
        <SummaryCard title="Pending Review" value={stats?.visitors?.pending || 0} subtitle="Awaiting approval" icon={AlertCircle} color="orange" />
        <SummaryCard title="Vehicles" value={stats?.vehicles?.total || 0} subtitle="Registered vehicles" icon={Building2} color="indigo" />
      </div>
      
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
        <h3 className="text-xl font-bold text-gray-900 mb-6">Pending Staff Approvals</h3>
        <div className="bg-gray-50 rounded-2xl p-6 text-center text-gray-500 italic">
          No pending staff registrations at the moment.
        </div>
      </div>
    </div>
  );
}

function SuperAdminView({ stats }: { stats: any }) {
  const { data: activity } = useQuery({
    queryKey: ["recent-activity"],
    queryFn: async () => {
      const res = await api.get("/admin/activity?limit=5");
      return res.data;
    },
  });

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SummaryCard title="Total Visitors" value={stats?.visitors?.total || 0} subtitle="System-wide" icon={Building2} color="blue" />
        <SummaryCard title="Total Users" value={stats?.visitors?.total + stats?.vehicles?.total || 0} subtitle="All accounts" icon={Users} color="indigo" />
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Recent System Activity</h3>
          <div className="space-y-4">
            {activity?.length > 0 ? (
              activity.map((log: any) => (
                <div key={log.id} className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between">
                  <div>
                    <p className="font-bold text-gray-900">{log.action.replace("_", " ")}</p>
                    <p className="text-xs text-gray-500">{log.user?.firstName} {log.user?.lastName} • {new Date(log.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-4 bg-gray-50 rounded-2xl text-center text-gray-400 italic text-sm">
                No recent activity recorded.
              </div>
            )}
          </div>
        </div>
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8">
          <h3 className="text-xl font-bold text-gray-900 mb-4">Facility Status</h3>
          <div className="space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500 font-medium">Meeting Rooms Available</span>
              <span className="font-black text-blue-600">{stats?.meetingRooms?.available} / {stats?.meetingRooms?.total}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-500 font-medium">Desks Available</span>
              <span className="font-black text-indigo-600">{stats?.desks?.available} / {stats?.desks?.total}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// --- UI COMPONENTS ---

function SidebarItem({ icon: Icon, label, href = "#", active = false }: { icon: any, label: string, href?: string, active?: boolean }) {
  return (
    <Link 
      href={href}
      className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all font-bold ${
        active 
          ? "bg-blue-600 text-white shadow-lg shadow-blue-100" 
          : "text-gray-500 hover:bg-gray-50 hover:text-blue-600"
      }`}
    >
      <Icon className="w-5 h-5" />
      <span className="text-sm">{label}</span>
    </Link>
  );
}

function SummaryCard({ title, value, subtitle, icon: Icon, color }: { title: string, value: string, subtitle: string, icon: any, color: string }) {
  const colors = {
    blue: "bg-blue-600 shadow-blue-100",
    indigo: "bg-indigo-600 shadow-indigo-100",
    green: "bg-green-600 shadow-green-100",
    orange: "bg-orange-600 shadow-orange-100"
  };
  
  return (
    <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 flex items-center space-x-6 hover:shadow-md transition-shadow">
      <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-xl ${colors[color as keyof typeof colors]}`}>
        <Icon className="w-8 h-8" />
      </div>
      <div>
        <p className="text-sm font-bold text-gray-500 uppercase tracking-wider">{title}</p>
        <p className="text-4xl font-black text-gray-900">{value}</p>
        <p className="text-sm text-gray-400">{subtitle}</p>
      </div>
    </div>
  );
}

function AppointmentRow({ org, dept, date, status }: { org: string, dept: string, date: string, status: string }) {
  const statusStyles = {
    APPROVED: "bg-green-50 text-green-700",
    PENDING: "bg-orange-50 text-orange-700",
    REJECTED: "bg-red-50 text-red-700",
    COMPLETED: "bg-blue-50 text-blue-700"
  };

  return (
    <tr className="hover:bg-gray-50/50 transition-colors">
      <td className="px-8 py-5 font-bold text-gray-900">{org}</td>
      <td className="px-8 py-5 text-gray-600">{dept}</td>
      <td className="px-8 py-5 text-gray-600">{date}</td>
      <td className="px-8 py-5">
        <span className={`px-3 py-1 rounded-lg text-xs font-black tracking-wider ${statusStyles[status as keyof typeof statusStyles]}`}>
          {status}
        </span>
      </td>
      <td className="px-8 py-5 text-blue-600 font-bold hover:underline cursor-pointer">Details</td>
    </tr>
  );
}

function StaffAppointmentItem({ name, time, reason }: { name: string, time: string, reason: string }) {
  return (
    <div className="p-4 bg-gray-50 rounded-2xl flex items-center justify-between border border-gray-100 hover:border-blue-200 transition-colors">
      <div className="flex items-center space-x-4">
        <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center font-bold text-gray-900 shadow-sm border border-gray-100">
          {name[0]}
        </div>
        <div>
          <p className="font-bold text-gray-900">{name}</p>
          <p className="text-xs text-gray-500">{time} • {reason}</p>
        </div>
      </div>
      <div className="flex space-x-2">
        <button className="bg-white text-green-600 p-2 rounded-lg shadow-sm hover:bg-green-50"><CheckCircle2 className="w-5 h-5" /></button>
        <button className="bg-white text-red-600 p-2 rounded-lg shadow-sm hover:bg-red-50"><XCircle className="w-5 h-5" /></button>
      </div>
    </div>
  );
}

