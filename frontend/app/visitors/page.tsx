"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Navigation from "@/components/Navigation";
import { Plus, Search, CheckCircle2, Clock, XCircle, QrCode } from "lucide-react";

export default function VisitorsPage() {
  const { user } = useAuthStore();
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: visitors } = useQuery({
    queryKey: ["visitors", user?.role],
    queryFn: async () => {
      // Admins and security personnel can see all visitors
      // Regular users can only see their own registrations
      if (
        user?.role === "SUPER_ADMIN" ||
        user?.role === "MINISTRY_ADMIN" ||
        user?.role === "SECURITY_PERSONNEL"
      ) {
        try {
          const res = await api.get("/visitors");
          return res.data;
        } catch (error: any) {
          // If 403, user doesn't have permission, return empty array
          if (error?.response?.status === 403) {
            return [];
          }
          throw error;
        }
      } else {
        try {
          const res = await api.get("/visitors/my");
          return res.data;
        } catch (error: any) {
          // If 404, endpoint might not be available yet (backend not restarted)
          // Return empty array to prevent UI errors
          if (error?.response?.status === 404) {
            console.warn("⚠️ /visitors/my endpoint not found. Please restart the backend server.");
            return [];
          }
          throw error;
        }
      }
    },
    enabled: !!user, // Only fetch when user is available
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/visitors", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
      setShowForm(false);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, qrCode }: any) => {
      const res = await api.patch(`/visitors/${id}/status`, { status, qrCode });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["visitors"] });
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-2">Visitor Management</h1>
            <p className="text-sm sm:text-base text-gray-600">Manage visitor registrations and check-ins</p>
          </div>
          <button
            onClick={() => setShowForm(!showForm)}
            className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
          >
            <Plus className="w-4 h-4 sm:w-5 sm:h-5" />
            <span className="text-sm sm:text-base">{showForm ? "Cancel" : "Register Visitor"}</span>
          </button>
        </div>

        {showForm && (
          <div className="mb-8">
            <VisitorForm
              onSubmit={(data) => createMutation.mutate(data)}
              loading={createMutation.isPending}
            />
          </div>
        )}

        {/* Desktop Table View */}
        <div className="hidden lg:block bg-white rounded-2xl shadow-lg border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Visitor
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Purpose
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Expected Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {visitors?.map((visitor: any) => (
                  <tr key={visitor.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {visitor.visitor?.firstName} {visitor.visitor?.lastName}
                    </td>
                    <td className="px-6 py-4">{visitor.purpose}</td>
                    <td className="px-6 py-4">
                      {new Date(visitor.expectedDate).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center space-x-1 px-3 py-1 rounded-full text-xs font-semibold ${
                          visitor.status === "APPROVED"
                            ? "bg-green-100 text-green-800"
                            : visitor.status === "CHECKED_IN"
                            ? "bg-blue-100 text-blue-800"
                            : visitor.status === "REJECTED"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {visitor.status === "APPROVED" && <CheckCircle2 className="w-3 h-3" />}
                        {visitor.status === "PENDING" && <Clock className="w-3 h-3" />}
                        {visitor.status === "REJECTED" && <XCircle className="w-3 h-3" />}
                        <span>{visitor.status.replace("_", " ")}</span>
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {(user?.role === "SECURITY_PERSONNEL" ||
                        user?.role === "MINISTRY_ADMIN") &&
                        visitor.status === "APPROVED" && (
                          <button
                            onClick={() =>
                              updateStatusMutation.mutate({
                                id: visitor.id,
                                status: "CHECKED_IN",
                              })
                            }
                            className="inline-flex items-center space-x-1 px-4 py-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors font-medium text-sm"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            <span>Check In</span>
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-4">
          {visitors?.map((visitor: any) => (
            <div key={visitor.id} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-900">
                    {visitor.visitor?.firstName} {visitor.visitor?.lastName}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">{visitor.purpose}</p>
                </div>
                <span
                  className={`inline-flex items-center space-x-1 px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-2 ${
                    visitor.status === "APPROVED"
                      ? "bg-green-100 text-green-800"
                      : visitor.status === "CHECKED_IN"
                      ? "bg-blue-100 text-blue-800"
                      : visitor.status === "REJECTED"
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  {visitor.status === "APPROVED" && <CheckCircle2 className="w-3 h-3" />}
                  {visitor.status === "PENDING" && <Clock className="w-3 h-3" />}
                  {visitor.status === "REJECTED" && <XCircle className="w-3 h-3" />}
                  <span className="hidden sm:inline">{visitor.status.replace("_", " ")}</span>
                </span>
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-gray-500">
                  {new Date(visitor.expectedDate).toLocaleDateString()}
                </p>
                {(user?.role === "SECURITY_PERSONNEL" ||
                  user?.role === "MINISTRY_ADMIN") &&
                  visitor.status === "APPROVED" && (
                    <button
                      onClick={() =>
                        updateStatusMutation.mutate({
                          id: visitor.id,
                          status: "CHECKED_IN",
                        })
                      }
                      className="inline-flex items-center space-x-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors font-medium text-xs"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Check In</span>
                    </button>
                  )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function VisitorForm({
  onSubmit,
  loading,
}: {
  onSubmit: (data: any) => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    email: "",
    firstName: "",
    lastName: "",
    phone: "",
    purpose: "",
    hostName: "",
    hostEmail: "",
    hostPhone: "",
    ministry: "",
    expectedDate: "",
    expectedTime: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl shadow-lg border border-gray-100">
      <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Register New Visitor</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">First Name</label>
            <input
              type="text"
              required
              value={formData.firstName}
              onChange={(e) =>
                setFormData({ ...formData, firstName: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Last Name</label>
            <input
              type="text"
              required
              value={formData.lastName}
              onChange={(e) =>
                setFormData({ ...formData, lastName: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Email</label>
          <input
            type="email"
            required
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Phone</label>
          <input
            type="tel"
            required
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Purpose</label>
          <input
            type="text"
            required
            value={formData.purpose}
            onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Host Name</label>
            <input
              type="text"
              required
              value={formData.hostName}
              onChange={(e) =>
                setFormData({ ...formData, hostName: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Host Email</label>
            <input
              type="email"
              required
              value={formData.hostEmail}
              onChange={(e) =>
                setFormData({ ...formData, hostEmail: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Ministry</label>
          <input
            type="text"
            required
            value={formData.ministry}
            onChange={(e) => setFormData({ ...formData, ministry: e.target.value })}
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Expected Date</label>
            <input
              type="date"
              required
              value={formData.expectedDate}
              onChange={(e) =>
                setFormData({ ...formData, expectedDate: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Expected Time</label>
            <input
              type="time"
              required
              value={formData.expectedTime}
              onChange={(e) =>
                setFormData({ ...formData, expectedTime: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
        >
          {loading ? "Registering..." : "Register Visitor"}
        </button>
      </form>
    </div>
  );
}

