"use client";

import { useState, useEffect } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Building2, 
  Calendar as CalendarIcon, 
  Clock, 
  User, 
  Mail, 
  Phone, 
  FileText,
  ArrowLeft,
  CheckCircle2,
  ChevronRight
} from "lucide-react";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";


const ORGANIZATIONS = {
  "1": { name: "Ministry of Education", departments: ["Higher Education", "Primary Education", "HR", "Planning"] },
  "2": { name: "Ministry of Health", departments: ["Public Health", "Medical Services", "Administration", "Pharmacy"] },
  "3": { name: "Ministry of Finance", departments: ["Budget", "Revenue", "Accounts", "Internal Audit"] }
};

export default function BookAppointmentPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuthStore();
  const orgId = searchParams.get("orgId") || "1";
  const isGuest = !user;
  
  const [formData, setFormData] = useState({
    fullName: user ? `${user.firstName} ${user.lastName}` : "",
    email: user ? user.email : "",
    phone: user ? user.phone : "",
    organization: ORGANIZATIONS[orgId as keyof typeof ORGANIZATIONS]?.name || "",
    department: "",
    date: "",
    time: "",
    reason: "",
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (orgId && ORGANIZATIONS[orgId as keyof typeof ORGANIZATIONS]) {
      setFormData(prev => ({ 
        ...prev, 
        organization: ORGANIZATIONS[orgId as keyof typeof ORGANIZATIONS].name 
      }));
    }
  }, [orgId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  if (submitted) {
    return <ConfirmationScreen formData={formData} />;
  }

  return (
    <div className="min-h-screen bg-gray-50/50 py-12 px-4">
      <div className="max-w-3xl mx-auto">
        <Link href="/organizations" className="inline-flex items-center text-gray-500 font-bold mb-8 hover:text-blue-600 transition-colors group">
          <ArrowLeft className="w-5 h-5 mr-2 group-hover:-translate-x-1 transition-transform" />
          Back to Selection
        </Link>

        {isGuest && (
          <div className="bg-amber-50 border border-amber-100 p-4 rounded-2xl mb-8 flex items-center space-x-3">
            <div className="w-10 h-10 bg-amber-100 rounded-xl flex items-center justify-center text-amber-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-amber-900 font-bold text-sm">Booking as a Guest</p>
              <p className="text-amber-700 text-xs">Create an account later to track your appointments and visit history.</p>
            </div>
          </div>
        )}

        <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-blue-100/50 overflow-hidden border border-gray-100">
          <div className="bg-blue-600 p-10 text-white">
            <h1 className="text-3xl font-black mb-2 tracking-tight">Visit Details</h1>
            <p className="text-blue-100 opacity-80">Please provide accurate information for security verification.</p>
          </div>


          <form onSubmit={handleSubmit} className="p-8 space-y-8">
            {/* Personal Info */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <User className="w-5 h-5 mr-2 text-blue-600" />
                Personal Information
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={formData.fullName}
                    onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="Enter your full name"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Email Address</label>
                  <input
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="you@example.com"
                  />
                </div>
              </div>
            </section>

            {/* Visit Details */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <Building2 className="w-5 h-5 mr-2 text-blue-600" />
                Visit Details
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Organization</label>
                  <input
                    type="text"
                    readOnly
                    value={formData.organization}
                    className="w-full p-4 bg-gray-100 border border-gray-200 rounded-xl text-gray-600"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Department</label>
                  <select
                    required
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select Department</option>
                    {ORGANIZATIONS[orgId as keyof typeof ORGANIZATIONS]?.departments.map(dept => (
                      <option key={dept} value={dept}>{dept}</option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Date & Time */}
            <section>
              <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center">
                <CalendarIcon className="w-5 h-5 mr-2 text-blue-600" />
                Schedule
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Date of Visit</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700">Preferred Time</label>
                  <select
                    required
                    value={formData.time}
                    onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                    className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  >
                    <option value="">Select Time</option>
                    <option value="09:00 AM">09:00 AM</option>
                    <option value="10:00 AM">10:00 AM</option>
                    <option value="11:00 AM">11:00 AM</option>
                    <option value="01:00 PM">01:00 PM</option>
                    <option value="02:00 PM">02:00 PM</option>
                    <option value="03:00 PM">03:00 PM</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Reason */}
            <section>
              <label className="text-sm font-semibold text-gray-700 mb-2 block">Reason for Visit</label>
              <textarea
                required
                rows={4}
                value={formData.reason}
                onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                className="w-full p-4 bg-gray-50 border border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                placeholder="Briefly describe the purpose of your visit..."
              ></textarea>
            </section>

            <div className="pt-4">
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-600 to-indigo-700 text-white py-5 rounded-2xl font-bold text-xl hover:shadow-2xl hover:scale-[1.01] transition-all duration-300 shadow-lg shadow-blue-100 flex items-center justify-center space-x-2"
              >
                <span>Submit Appointment</span>
                <CheckCircle2 className="w-6 h-6" />
              </button>
              <p className="text-center text-gray-500 mt-4 text-sm">
                By submitting, you agree to follow the security protocols of the selected facility.
              </p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function ConfirmationScreen({ formData }: { formData: any }) {
  const appointmentId = `TNC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
  
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-xl w-full bg-white rounded-[3rem] shadow-2xl p-12 text-center animate-in zoom-in duration-500 border border-gray-100">
        <div className="w-24 h-24 bg-green-100 rounded-[2rem] flex items-center justify-center mx-auto mb-8 shadow-lg shadow-green-100">
          <CheckCircle2 className="w-12 h-12 text-green-600" />
        </div>
        
        <h2 className="text-4xl font-black text-gray-900 mb-2 tracking-tight">Request Received</h2>
        <p className="text-gray-500 font-medium mb-10">Your appointment is currently being reviewed.</p>

        <div className="bg-gray-50 rounded-[2rem] p-8 text-left space-y-6 mb-10 border border-gray-100">
          <div className="flex justify-between items-center border-b border-gray-200 pb-4">
            <span className="text-gray-400 font-bold text-xs uppercase tracking-widest">Appointment ID</span>
            <span className="text-blue-600 font-black tracking-wider">{appointmentId}</span>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">Organization</p>
              <p className="font-bold text-gray-900">{formData.organization}</p>
            </div>
            <div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">Department</p>
              <p className="font-bold text-gray-900">{formData.department}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8">
            <div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">Scheduled Date</p>
              <p className="font-bold text-gray-900">{formData.date}</p>
            </div>
            <div>
              <p className="text-gray-400 font-bold text-[10px] uppercase tracking-widest mb-1">Preferred Time</p>
              <p className="font-bold text-gray-900">{formData.time}</p>
            </div>
          </div>

          <div className="pt-4 flex items-center justify-between">
            <span className="text-gray-400 font-bold text-xs uppercase tracking-widest">Status</span>
            <span className="bg-orange-100 text-orange-700 px-4 py-1 rounded-full text-xs font-black uppercase tracking-tighter">
              Pending Review
            </span>
          </div>
        </div>

        <Link
          href="/"
          className="inline-flex items-center justify-center w-full bg-gray-900 text-white py-5 rounded-2xl font-black text-lg hover:bg-black transition-all shadow-xl"
        >
          Return to Home
        </Link>
      </div>
    </div>
  );
}

