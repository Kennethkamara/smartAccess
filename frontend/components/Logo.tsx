"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export function Logo() {
  return (
    <Link href="/" className="flex items-center space-x-2 group">
      <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200 group-hover:scale-110 transition-transform">
        <ShieldCheck className="text-white w-6 h-6" />
      </div>
      <div className="flex flex-col">
        <span className="text-lg font-black text-gray-900 leading-none tracking-tight">TENACITY</span>
        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Smart Access</span>
      </div>
    </Link>
  );
}
