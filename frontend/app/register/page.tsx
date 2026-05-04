"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { 
  Mail, 
  Lock, 
  User as UserIcon, 
  Phone, 
  CreditCard, 
  ArrowRight, 
  ArrowLeft,
  Building2, 
  Users,
  ShieldCheck,
  ChevronRight,
  Globe,
  Briefcase
} from "lucide-react";


export default function RegisterPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { register, token } = useAuthStore();
  
  const initialRole = searchParams.get("role")?.toUpperCase() || "VISITOR";

  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    phone: "",
    nin: "",
    passport: "",
    role: initialRole === "STAFF" || initialRole === "GOVERNMENT_EMPLOYEE" ? "STAFF" : "VISITOR",
    ministry: "",
    department: "",
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token) {
      router.push("/dashboard");
    }
  }, [token, router]);

  useEffect(() => {
    const roleParam = searchParams.get("role")?.toUpperCase();
    if (roleParam) {
      setFormData(prev => ({ 
        ...prev, 
        role: roleParam === "STAFF" || roleParam === "GOVERNMENT_EMPLOYEE" ? "STAFF" : "VISITOR" 
      }));
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register(formData);
      router.push("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const isStaff = formData.role === "STAFF";

  return (
    <div className={`min-h-screen flex flex-col items-center justify-center p-4 py-12 transition-colors duration-500 ${isStaff ? 'bg-slate-900' : 'bg-indigo-900'}`}>
      {/* Background Decorative Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-20 ${isStaff ? 'bg-blue-500' : 'bg-purple-500'}`}></div>
        <div className={`absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-20 ${isStaff ? 'bg-cyan-500' : 'bg-pink-500'}`}></div>
      </div>

      <div className="max-w-2xl w-full relative z-10">
        {/* Back Link in Body */}
        <div className="mb-8">
          <Link href="/" className="inline-flex items-center space-x-2 text-white/60 hover:text-white transition-all group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-black uppercase tracking-widest">Back to Tenacity</span>
          </Link>
        </div>

        {/* Header Section */}
        <div className="text-center mb-10">

          <h1 className="text-4xl md:text-5xl font-black text-white mb-3 tracking-tight">
            {isStaff ? "Staff Portal Registration" : "Visitor Access Signup"}
          </h1>
          <p className="text-white/50 font-medium max-w-md mx-auto">
            {isStaff 
              ? "Register as an official staff member to manage facility access and internal bookings." 
              : "Create a personal account to track your visits and schedule appointments easily."}
          </p>
        </div>


        {/* Main Form Card */}
        <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-white/10">
          <div className="bg-gray-50/80 px-10 py-5 border-b border-gray-100 flex justify-between items-center">
            <span className={`text-xs font-black uppercase tracking-widest ${isStaff ? 'text-blue-600' : 'text-indigo-600'}`}>
              Account Verification
            </span>
            <div className="flex space-x-1.5">
              <div className={`w-8 h-2 rounded-full ${isStaff ? 'bg-blue-600' : 'bg-indigo-600'}`}></div>
              <div className="w-2 h-2 bg-gray-200 rounded-full"></div>
              <div className="w-2 h-2 bg-gray-200 rounded-full"></div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="p-10 space-y-8">
            {error && (
              <div className="p-4 bg-red-50 text-red-600 rounded-2xl flex items-center space-x-3 text-sm font-bold border border-red-100">
                <div className="w-6 h-6 bg-red-100 rounded-lg flex items-center justify-center">!</div>
                <span>{error}</span>
              </div>
            )}


            {/* Common Fields */}
            <div className="grid md:grid-cols-2 gap-6">
              <FormField 
                label="First Name" 
                icon={UserIcon} 
                placeholder="John" 
                value={formData.firstName}
                onChange={(val) => setFormData({...formData, firstName: val})}
              />
              <FormField 
                label="Last Name" 
                icon={UserIcon} 
                placeholder="Doe" 
                value={formData.lastName}
                onChange={(val) => setFormData({...formData, lastName: val})}
              />
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <FormField 
                label="Email Address" 
                type="email" 
                icon={Mail} 
                placeholder="you@organization.gov" 
                value={formData.email}
                onChange={(val) => setFormData({...formData, email: val})}
              />
              <FormField 
                label="Phone Number" 
                icon={Phone} 
                placeholder="+232 00 000 000" 
                value={formData.phone}
                onChange={(val) => setFormData({...formData, phone: val})}
              />
            </div>

            {/* Conditional Staff Fields */}
            {isStaff && (
              <div className="grid md:grid-cols-2 gap-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1">Ministry / Organization</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                      <Building2 className="h-5 w-5 text-gray-400" />
                    </div>
                    <select
                      required
                      className="w-full pl-14 pr-5 py-5 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-gray-900 font-bold appearance-none"
                      value={formData.ministry}
                      onChange={(e) => setFormData({ ...formData, ministry: e.target.value })}
                    >
                      <option value="">Select Organization</option>
                      <option value="Ministry of Education">Ministry of Education</option>
                      <option value="Ministry of Health">Ministry of Health</option>
                      <option value="Ministry of Finance">Ministry of Finance</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1">Work Department</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                      <Briefcase className="h-5 w-5 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      required
                      className="w-full pl-14 pr-5 py-5 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-gray-900 font-bold"
                      placeholder="e.g. Human Resources"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1">Account Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  type="password"
                  required
                  className="w-full pl-14 pr-5 py-5 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-gray-900 font-bold"
                  placeholder="••••••••"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-6 rounded-[1.5rem] font-black text-lg text-white shadow-2xl transition-all duration-300 flex items-center justify-center space-x-3 group ${
                isStaff 
                  ? 'bg-blue-600 shadow-blue-200 hover:bg-blue-700 hover:-translate-y-1' 
                  : 'bg-indigo-600 shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1'
              }`}
            >
              {loading ? (
                <div className="w-6 h-6 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Initialize Account</span>
                  <ArrowRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="bg-gray-50 px-10 py-6 text-center">
            <p className="text-gray-500 text-sm font-bold">
              Already have an account?{" "}
              <Link href="/login" className={`${isStaff ? 'text-blue-600' : 'text-indigo-600'} hover:underline ml-1`}>
                Sign in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function FormField({ label, icon: Icon, type = "text", placeholder, value, onChange }: any) {
  return (
    <div className="space-y-2">
      <label className="text-xs font-black text-gray-500 uppercase tracking-widest ml-1">{label}</label>
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
          <Icon className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type={type}
          required
          className="w-full pl-14 pr-5 py-5 bg-gray-50 border-none rounded-2xl focus:ring-2 focus:ring-blue-500 transition-all text-gray-900 font-bold"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
    </div>
  );
}
