"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Navigation from "@/components/Navigation";

export default function AppointmentsPage() {
  const { user } = useAuthStore();
  const [showForm, setShowForm] = useState(false);
  const queryClient = useQueryClient();

  const { data: appointments } = useQuery({
    queryKey: ["appointments", "my"],
    queryFn: async () => {
      const res = await api.get("/appointments/my");
      return res.data;
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/appointments", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      setShowForm(false);
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ id, status, rejectionReason }: any) => {
      const res = await api.patch(`/appointments/${id}/status`, {
        status,
        rejectionReason,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">Appointments</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Schedule and manage appointments</p>
          </div>
          {(user?.role === "CITIZEN" || user?.role === "VISITOR") && (
            <button
              onClick={() => setShowForm(!showForm)}
              className="w-full sm:w-auto inline-flex items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {showForm ? "Cancel" : "Request Appointment"}
            </button>
          )}
        </div>

        {showForm && (user?.role === "CITIZEN" || user?.role === "VISITOR") && (
          <div className="mb-6">
            <AppointmentForm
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
                    {user?.role === "CITIZEN" || user?.role === "VISITOR"
                      ? "Official"
                      : "Citizen"}
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Purpose
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Date & Time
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
                {appointments?.map((appointment: any) => (
                  <tr key={appointment.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {user?.role === "CITIZEN" || user?.role === "VISITOR"
                        ? `${appointment.official?.firstName} ${appointment.official?.lastName}`
                        : `${appointment.citizen?.firstName} ${appointment.citizen?.lastName}`}
                    </td>
                    <td className="px-6 py-4">{appointment.purpose}</td>
                    <td className="px-6 py-4">
                      {new Date(appointment.appointmentDate).toLocaleDateString()} at{" "}
                      {appointment.appointmentTime}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          appointment.status === "APPROVED"
                            ? "bg-green-100 text-green-800"
                            : appointment.status === "REJECTED"
                            ? "bg-red-100 text-red-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {appointment.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      {user?.role !== "CITIZEN" &&
                        user?.role !== "VISITOR" &&
                        appointment.status === "PENDING" && (
                          <div className="flex gap-2">
                            <button
                              onClick={() =>
                                updateStatusMutation.mutate({
                                  id: appointment.id,
                                  status: "APPROVED",
                                })
                              }
                              className="text-green-600 hover:underline text-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => {
                                const reason = prompt("Rejection reason:");
                                if (reason) {
                                  updateStatusMutation.mutate({
                                    id: appointment.id,
                                    status: "REJECTED",
                                    rejectionReason: reason,
                                  });
                                }
                              }}
                              className="text-red-600 hover:underline text-sm"
                            >
                              Reject
                            </button>
                          </div>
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
          {appointments?.map((appointment: any) => (
            <div key={appointment.id} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">
                    {user?.role === "CITIZEN" || user?.role === "VISITOR"
                      ? `${appointment.official?.firstName} ${appointment.official?.lastName}`
                      : `${appointment.citizen?.firstName} ${appointment.citizen?.lastName}`}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">{appointment.purpose}</p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-2 ${
                    appointment.status === "APPROVED"
                      ? "bg-green-100 text-green-800"
                      : appointment.status === "REJECTED"
                      ? "bg-red-100 text-red-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  {appointment.status}
                </span>
              </div>
              <div className="space-y-2">
                <p className="text-xs sm:text-sm text-gray-600">
                  {new Date(appointment.appointmentDate).toLocaleDateString()} at{" "}
                  {appointment.appointmentTime}
                </p>
                {user?.role !== "CITIZEN" &&
                  user?.role !== "VISITOR" &&
                  appointment.status === "PENDING" && (
                    <div className="flex gap-2 pt-2">
                      <button
                        onClick={() =>
                          updateStatusMutation.mutate({
                            id: appointment.id,
                            status: "APPROVED",
                          })
                        }
                        className="flex-1 px-3 py-1.5 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors font-medium text-xs"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => {
                          const reason = prompt("Rejection reason:");
                          if (reason) {
                            updateStatusMutation.mutate({
                              id: appointment.id,
                              status: "REJECTED",
                              rejectionReason: reason,
                            });
                          }
                        }}
                        className="flex-1 px-3 py-1.5 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors font-medium text-xs"
                      >
                        Reject
                      </button>
                    </div>
                  )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function AppointmentForm({
  onSubmit,
  loading,
}: {
  onSubmit: (data: any) => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    officialId: "",
    ministry: "",
    purpose: "",
    description: "",
    appointmentDate: "",
    appointmentTime: "",
    duration: 30,
  });

  const { data: officials } = useQuery({
    queryKey: ["officials"],
    queryFn: async () => {
      const res = await api.get("/users/officials");
      return res.data;
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      appointmentDate: new Date(formData.appointmentDate).toISOString(),
    });
  };

  return (
    <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl shadow-lg border border-gray-100">
      <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Request Appointment</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Official</label>
          <select
            required
            value={formData.officialId}
            onChange={(e) => setFormData({ ...formData, officialId: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select an official</option>
            {officials?.map((official: any) => (
              <option key={official.id} value={official.id}>
                {official.firstName} {official.lastName} - {official.ministry}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Ministry</label>
          <input
            type="text"
            required
            value={formData.ministry}
            onChange={(e) => setFormData({ ...formData, ministry: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Purpose</label>
          <input
            type="text"
            required
            value={formData.purpose}
            onChange={(e) => setFormData({ ...formData, purpose: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 text-gray-700">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows={3}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Date</label>
            <input
              type="date"
              required
              value={formData.appointmentDate}
              onChange={(e) =>
                setFormData({ ...formData, appointmentDate: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Time</label>
            <input
              type="time"
              required
              value={formData.appointmentTime}
              onChange={(e) =>
                setFormData({ ...formData, appointmentTime: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-2.5 rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 font-semibold transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
        >
          {loading ? "Submitting..." : "Request Appointment"}
        </button>
      </form>
    </div>
  );
}

