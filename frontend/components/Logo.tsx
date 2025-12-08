import Link from "next/link";
import { Building2 } from "lucide-react";

export function Logo() {
  return (
    <Link href="/dashboard" className="flex items-center space-x-2 group">
      <div className="w-9 h-9 sm:w-10 sm:h-10 bg-gradient-to-br from-blue-600 to-indigo-600 rounded-xl flex items-center justify-center shadow-sm group-hover:shadow-md transition-shadow">
        <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
      </div>
      <div className="flex flex-col leading-tight">
        <span className="text-sm sm:text-base font-extrabold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
          TheTenacity
        </span>
        <span className="text-[11px] sm:text-xs font-medium text-gray-500">
          Smart Access & Scheduling
        </span>
      </div>
    </Link>
  );
}


