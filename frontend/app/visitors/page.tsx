"use client";

import Link from "next/link";
import { UserPlus, UserCheck, LogIn, Calendar, ArrowRight, Shield, ArrowLeft } from "lucide-react";

export default function VisitorWelcomePage() {
  return (
    <div className="min-h-screen bg-white flex flex-col items-center justify-center p-6 relative">
      <div className="max-w-xl w-full relative z-10">
        {/* Back Link in Body */}
        <div className="mb-12 text-left">
          <Link href="/" className="inline-flex items-center space-x-2 text-gray-400 hover:text-gray-900 transition-all group">
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-xs font-black uppercase tracking-widest">Back to Tenacity</span>
          </Link>
        </div>

        {/* Government/Corporate Style Badge */}
        <div className="text-center">
          <div className="inline-flex items-center space-x-2 bg-blue-50 px-4 py-2 rounded-full mb-8">
            <Shield className="w-4 h-4 text-blue-600" />
            <span className="text-xs font-black text-blue-700 uppercase tracking-widest">Official Facility Access</span>
          </div>
        </div>

        <h1 className="text-5xl font-black text-gray-900 mb-6 tracking-tight text-center">
          Book an Appointment
        </h1>

        
        <p className="text-lg text-gray-500 mb-12 leading-relaxed font-medium">
          Choose how you would like to proceed. Creating an account allows you to track your appointments and view visit history.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12 max-w-2xl mx-auto">
          {/* Primary Action: Create Account */}
          <Link
            href="/register?role=VISITOR"
            className="flex flex-col items-center justify-center bg-blue-600 text-white p-8 rounded-[2rem] shadow-xl shadow-blue-100 hover:bg-blue-700 hover:-translate-y-1 transition-all duration-300 group"
          >
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <UserPlus className="w-6 h-6" />
            </div>
            <p className="font-bold text-xl tracking-tight">Create Account</p>
            <p className="text-blue-100 text-[10px] mt-1 font-bold uppercase tracking-widest opacity-60">Track visits & history</p>
          </Link>

          {/* Secondary Action: Guest Booking */}
          <Link
            href="/organizations"
            className="flex flex-col items-center justify-center bg-white text-gray-900 border border-gray-100 p-8 rounded-[2rem] hover:border-blue-100 hover:bg-blue-50/50 transition-all duration-300 group"
          >
            <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-4 group-hover:bg-blue-100 transition-colors group-hover:scale-110">
              <Calendar className="w-6 h-6 text-gray-600 group-hover:text-blue-600" />
            </div>
            <p className="font-bold text-xl tracking-tight">Continue as Guest</p>
            <p className="text-gray-400 text-[10px] mt-1 font-bold uppercase tracking-widest opacity-60">Fast one-time booking</p>
          </Link>
        </div>



        {/* Login Link */}
        <div className="mt-12 pt-8 border-t border-gray-50">
          <p className="text-gray-500 font-bold">
            Already have an account? 
            <Link href="/login" className="text-blue-600 hover:underline ml-2 inline-flex items-center">
              Login here <LogIn className="w-4 h-4 ml-1" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
