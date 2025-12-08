"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Navigation from "@/components/Navigation";
import { Building2, Calendar, X, CheckCircle2 } from "lucide-react";

export default function DesksPage() {
  const { user } = useAuthStore();
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [selectedDesk, setSelectedDesk] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: desks } = useQuery({
    queryKey: ["desks"],
    queryFn: async () => {
      const res = await api.get("/desks");
      return res.data;
    },
  });

  const { data: myBookings } = useQuery({
    queryKey: ["my-desk-bookings"],
    queryFn: async () => {
      const res = await api.get("/desks/bookings/my");
      return res.data;
    },
  });

  const bookingMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/desks/bookings", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["desks"] });
      queryClient.invalidateQueries({ queryKey: ["my-desk-bookings"] });
      setShowBookingForm(false);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      await api.delete(`/desks/bookings/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-desk-bookings"] });
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 text-gray-900">Desk Booking</h1>
          <p className="text-sm sm:text-base text-gray-600">Book and manage your workspace</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-100 p-4 sm:p-6">
              <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Available Desks</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {desks?.map((desk: any) => (
                  <div
                    key={desk.id}
                    className={`p-4 sm:p-6 border-2 rounded-lg sm:rounded-xl cursor-pointer transition-all duration-300 hover:shadow-lg hover:-translate-y-1 ${
                      desk.isAvailable
                        ? "border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 hover:border-green-300"
                        : "border-red-200 bg-red-50 opacity-75"
                    }`}
                    onClick={() => {
                      if (desk.isAvailable) {
                        setSelectedDesk(desk);
                        setShowBookingForm(true);
                      }
                    }}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-5 h-5 text-gray-600" />
                        <h3 className="text-lg font-bold text-gray-900">{desk.deskNumber}</h3>
                      </div>
                      {desk.isAvailable ? (
                        <CheckCircle2 className="w-5 h-5 text-green-600" />
                      ) : (
                        <X className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mb-1">{desk.floor}, {desk.block}</p>
                    <p className="text-sm text-gray-600 mb-3">{desk.building}</p>
                    <span
                      className={`inline-flex items-center space-x-1 text-xs px-3 py-1 rounded-full font-semibold ${
                        desk.isAvailable
                          ? "bg-green-100 text-green-800"
                          : "bg-red-100 text-red-800"
                      }`}
                    >
                      {desk.isAvailable ? "Available" : "Occupied"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-100 p-4 sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">My Bookings</h2>
              <div className="space-y-3">
                {myBookings?.map((booking: any) => (
                  <div key={booking.id} className="border border-gray-200 rounded-xl p-4 mb-3 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        <Building2 className="w-4 h-4 text-blue-600" />
                        <p className="font-bold text-gray-900">{booking.desk.deskNumber}</p>
                      </div>
                      <button
                        onClick={() => cancelMutation.mutate(booking.id)}
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                    <div className="flex items-center space-x-2 text-sm text-gray-600 mb-1">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(booking.bookingDate).toLocaleDateString()}</span>
                    </div>
                    <p className="text-sm text-gray-600">
                      {new Date(booking.startTime).toLocaleTimeString()} -{" "}
                      {new Date(booking.endTime).toLocaleTimeString()}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {showBookingForm && selectedDesk && (
          <BookingModal
            desk={selectedDesk}
            onClose={() => {
              setShowBookingForm(false);
              setSelectedDesk(null);
            }}
            onSubmit={(data) => bookingMutation.mutate(data)}
            loading={bookingMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}

function BookingModal({
  desk,
  onClose,
  onSubmit,
  loading,
}: {
  desk: any;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    deskId: desk.id,
    bookingDate: "",
    startTime: "",
    endTime: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      startTime: new Date(`${formData.bookingDate}T${formData.startTime}`).toISOString(),
      endTime: new Date(`${formData.bookingDate}T${formData.endTime}`).toISOString(),
      bookingDate: new Date(formData.bookingDate).toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white p-4 sm:p-6 lg:p-8 rounded-xl sm:rounded-2xl max-w-md w-full shadow-2xl border border-gray-100 my-4">
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900">Book Desk {desk.deskNumber}</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Date</label>
            <input
              type="date"
              required
              value={formData.bookingDate}
              onChange={(e) =>
                setFormData({ ...formData, bookingDate: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Start Time</label>
              <input
                type="time"
                required
                value={formData.startTime}
                onChange={(e) =>
                  setFormData({ ...formData, startTime: e.target.value })
                }
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">End Time</label>
              <input
                type="time"
                required
                value={formData.endTime}
                onChange={(e) =>
                  setFormData({ ...formData, endTime: e.target.value })
                }
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              {loading ? "Booking..." : "Book Desk"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

