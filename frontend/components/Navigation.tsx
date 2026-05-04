"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/lib/store";
import {
  LayoutDashboard,
  Users,
  Calendar,
  Building2,
  Car,
  CalendarCheck,
  BarChart3,
  LogOut,
  Menu,
  X,
  Search,
  Bell,
  HelpCircle,
  PlusCircle,
} from "lucide-react";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";

export default function Navigation() {
  const { user, token, logout } = useAuthStore();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {

    logout();
    router.push("/login");
  };

  return (
    <nav className="bg-white/80 backdrop-blur-md border-b border-gray-200 sticky top-0 z-50 h-20 flex items-center">
      <div className="max-w-7xl mx-auto px-8 w-full flex items-center justify-between">
        {/* Logo - Always on the Left */}
        <div className="flex items-center">
          <Logo />
        </div>

        {/* Navigation Content Area */}
        <div className="flex-1 flex items-center justify-end space-x-6">
          {!token ? (
            /* Guest Links - Pushed to the Far Right */
            <div className="hidden lg:flex items-center space-x-8">
              <Link href="/visitors" className="text-sm font-extrabold text-gray-700 hover:text-blue-600 transition-all">Visitor</Link>
              <Link href="/register?role=STAFF" className="text-sm font-extrabold text-gray-700 hover:text-blue-600 transition-all">Staff</Link>
              <Link href="/login" className="text-sm font-extrabold text-gray-700 hover:text-blue-600 transition-all">Admin</Link>

              <Link href="/register" className="bg-blue-600 text-white px-8 py-3 rounded-2xl text-sm font-black hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 hover:scale-105 active:scale-95">
                Create Account
              </Link>
            </div>
          ) : (
            /* Search Bar & Profile - Only for logged in users */
            <>
              <div className="hidden md:flex flex-1 max-w-md relative group mx-8">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Search className="h-4 w-4 text-gray-400 group-focus-within:text-blue-600 transition-colors" />
                </div>
                <input
                  type="text"
                  placeholder="Search records..."
                  className="block w-full pl-11 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="flex items-center space-x-4">
                {/* Notifications */}
                <button className="p-2.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all relative">
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                </button>

                <div className="h-8 w-px bg-gray-200 mx-2"></div>

                <div className="flex items-center space-x-3">
                  <div className="hidden sm:flex flex-col items-end">
                    <span className="text-sm font-bold text-gray-900 leading-tight">{user?.firstName} {user?.lastName}</span>
                    <span className="text-[10px] font-black text-blue-600 uppercase tracking-tighter">{user?.role?.replace("_", " ")}</span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-gray-600 hover:text-red-600 hover:bg-red-50 transition-all"
                  >
                    <LogOut className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </>
          )}

          {!token && (
            <Link href="/login" className="lg:hidden text-sm font-bold text-blue-600 px-4 py-2 bg-blue-50 rounded-lg">
              Login
            </Link>
          )}

          {/* Mobile menu button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden p-2.5 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>


      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-[60] bg-white animate-in fade-in duration-300">
          <div className="p-8">
            <div className="flex justify-between items-center mb-12">
              <Logo />
              <button onClick={() => setMobileMenuOpen(false)} className="p-2 bg-gray-100 rounded-xl">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="space-y-4">
              <MobileNavLink icon={LayoutDashboard} label="Dashboard" active />
              {user?.role === "VISITOR" && (
                <MobileNavLink icon={PlusCircle} label="Book Appointment" />
              )}
              <MobileNavLink icon={Users} label="Profile" />
              <div className="pt-8 mt-8 border-t border-gray-100">
                <button 
                  onClick={handleLogout}
                  className="w-full flex items-center space-x-4 p-4 text-red-600 font-bold bg-red-50 rounded-2xl"
                >
                  <LogOut className="w-6 h-6" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

function MobileNavLink({ icon: Icon, label, active = false }: { icon: any, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center space-x-4 p-4 rounded-2xl transition-all ${active ? "bg-blue-600 text-white shadow-xl shadow-blue-100" : "text-gray-600"}`}>
      <Icon className="w-6 h-6" />
      <span className="text-lg font-bold">{label}</span>
    </div>
  );
}
