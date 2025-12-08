import Link from "next/link";
import {
  Users,
  Building2,
  Calendar,
  Car,
  CalendarCheck,
  BarChart3,
  Shield,
  Clock,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";

export default function Home() {
  return (
    <div className="min-h-screen bg-white">
      {/* Hero Section */}
      <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 via-indigo-600 to-purple-700">
        <div className="absolute inset-0 bg-grid-white/[0.05] bg-[size:20px_20px]" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-32">
          <div className="text-center">
            <div className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-sm rounded-full px-4 py-2 mb-8">
              <Shield className="w-4 h-4 text-white" />
              <span className="text-sm font-medium text-white">
                TheTenacity
              </span>
            </div>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-bold text-white mb-6 leading-tight">
              Smart Facility Access
              <br />
              <span className="bg-gradient-to-r from-blue-200 to-purple-200 bg-clip-text text-transparent">
              And Scheduling System
              </span>
            </h1>
            <p className="text-xl md:text-2xl text-blue-100 mb-10 max-w-3xl mx-auto">
              A comprehensive platform for managing government facility access,
              bookings, and appointments with blockchain-backed security
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
              <Link
                href="/login"
                className="group inline-flex items-center space-x-2 bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
              >
                <span>Get Started</span>
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/register"
                className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-sm text-white border-2 border-white/30 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-white/20 transition-all duration-200"
              >
                <span>Create Account</span>
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-gray-900 mb-4">
            Everything You Need to Manage Facilities
          </h2>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Streamline operations with our comprehensive suite of tools designed
            for government facilities
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          <FeatureCard
            icon={Users}
            title="Visitor Management"
            description="Digital pre-registration, QR code check-in, and real-time visitor tracking with blockchain audit trails"
            href="/visitors"
            gradient="from-blue-500 to-cyan-500"
          />
          <FeatureCard
            icon={Building2}
            title="Desk Booking"
            description="Book workspaces and desks with real-time availability, conflict detection, and usage analytics"
            href="/desks"
            gradient="from-purple-500 to-pink-500"
          />
          <FeatureCard
            icon={Calendar}
            title="Meeting Rooms"
            description="Book meeting rooms with integrated video conferencing, agenda management, and attendance tracking"
            href="/meetings"
            gradient="from-indigo-500 to-blue-500"
          />
          <FeatureCard
            icon={Car}
            title="Vehicle Verification"
            description="QR code and license plate scanning for secure vehicle entry verification and tracking"
            href="/vehicles"
            gradient="from-green-500 to-emerald-500"
          />
          <FeatureCard
            icon={CalendarCheck}
            title="Appointments"
            description="Schedule appointments with government officials, automated reminders, and approval workflows"
            href="/appointments"
            gradient="from-orange-500 to-red-500"
          />
          <FeatureCard
            icon={BarChart3}
            title="Admin Dashboard"
            description="Real-time analytics, comprehensive reporting, and system management tools"
            href="/admin"
            gradient="from-violet-500 to-purple-500"
          />
        </div>
      </div>

      {/* Benefits Section */}
      <div className="bg-gradient-to-br from-gray-50 to-blue-50 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 mb-4">
              Why Choose Our Platform
            </h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            <BenefitCard
              icon={Shield}
              title="Secure & Compliant"
              description="Blockchain-backed audit trails and government-grade security"
            />
            <BenefitCard
              icon={Clock}
              title="Real-Time Updates"
              description="Live availability and instant notifications for all bookings"
            />
            <BenefitCard
              icon={CheckCircle2}
              title="Easy to Use"
              description="Intuitive interface designed for all user levels"
            />
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-600 py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Get Started?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join thousands of government employees using our platform
          </p>
          <Link
            href="/register"
            className="inline-flex items-center space-x-2 bg-white text-blue-600 px-8 py-4 rounded-xl font-semibold text-lg hover:bg-blue-50 transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <span>Create Your Account</span>
            <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

function FeatureCard({
  icon: Icon,
  title,
  description,
  href,
  gradient,
}: {
  icon: any;
  title: string;
  description: string;
  href: string;
  gradient: string;
}) {
  return (
    <Link href={href}>
      <div className="group relative bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all duration-300 border border-gray-100 hover:border-transparent hover:-translate-y-2">
        <div
          className={`w-14 h-14 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}
        >
          <Icon className="w-7 h-7 text-white" />
        </div>
        <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-blue-600 transition-colors">
          {title}
        </h3>
        <p className="text-gray-600 leading-relaxed mb-4">{description}</p>
        <div className="flex items-center text-blue-600 font-semibold group-hover:translate-x-2 transition-transform">
          <span>Learn more</span>
          <ArrowRight className="w-4 h-4 ml-2" />
        </div>
      </div>
    </Link>
  );
}

function BenefitCard({
  icon: Icon,
  title,
  description,
}: {
  icon: any;
  title: string;
  description: string;
}) {
  return (
    <div className="bg-white rounded-xl p-6 shadow-md hover:shadow-lg transition-shadow">
      <div className="w-12 h-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 text-blue-600" />
      </div>
      <h3 className="text-xl font-bold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  );
}
