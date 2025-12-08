"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import Navigation from "@/components/Navigation";

export default function MeetingsPage() {
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState<any>(null);
  const queryClient = useQueryClient();

  const { data: rooms } = useQuery({
    queryKey: ["meeting-rooms"],
    queryFn: async () => {
      const res = await api.get("/meetings/rooms");
      return res.data;
    },
  });

  const { data: myBookings } = useQuery({
    queryKey: ["my-meeting-bookings"],
    queryFn: async () => {
      const res = await api.get("/meetings/bookings/my");
      return res.data;
    },
  });

  const bookingMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/meetings/bookings", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["meeting-rooms"] });
      queryClient.invalidateQueries({ queryKey: ["my-meeting-bookings"] });
      setShowBookingForm(false);
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 text-gray-900">Meeting Rooms</h1>
          <p className="text-sm sm:text-base text-gray-600">Book meeting rooms for your sessions</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-100 p-4 sm:p-6">
              <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Available Rooms</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {rooms?.map((room: any) => (
                  <div
                    key={room.id}
                    className={`p-4 border rounded-lg cursor-pointer transition ${
                      room.isAvailable
                        ? "border-green-300 bg-green-50 hover:bg-green-100"
                        : "border-red-300 bg-red-50"
                    }`}
                    onClick={() => {
                      if (room.isAvailable) {
                        setSelectedRoom(room);
                        setShowBookingForm(true);
                      }
                    }}
                  >
                    <h3 className="font-semibold">{room.name}</h3>
                    <p className="text-sm text-gray-600">
                      {room.building}, {room.floor}
                    </p>
                    <p className="text-sm text-gray-600">Capacity: {room.capacity}</p>
                    {room.videoEnabled && (
                      <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded mt-2 inline-block">
                        Video Enabled
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg border border-gray-100 p-4 sm:p-6 lg:sticky lg:top-24">
              <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">My Bookings</h2>
              <div className="space-y-3">
                {myBookings?.length === 0 ? (
                  <p className="text-sm text-gray-500 text-center py-4">No bookings yet</p>
                ) : (
                  myBookings?.map((booking: any) => (
                    <div key={booking.id} className="border border-gray-200 rounded-lg p-3 sm:p-4 hover:shadow-md transition-shadow">
                      <p className="font-semibold text-gray-900">
                        {booking.room ? booking.room.name : booking.isOnline ? 'Online Meeting' : 'Meeting'}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">{booking.title}</p>
                      <p className="text-xs sm:text-sm text-gray-500 mt-2">
                        {new Date(booking.startTime).toLocaleString()} -{" "}
                        {new Date(booking.endTime).toLocaleString()}
                      </p>
                      {booking.googleMeetLink ? (
                        <a
                          href={booking.googleMeetLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 text-xs sm:text-sm hover:underline mt-2 inline-block"
                        >
                          Join Google Meet
                        </a>
                      ) : booking.videoConferenceId && !booking.isOnline ? (
                        <a
                          href={`/meetings/${booking.id}/video`}
                          className="text-blue-600 text-xs sm:text-sm hover:underline mt-2 inline-block"
                        >
                          Join Video Call
                        </a>
                      ) : null}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        {showBookingForm && selectedRoom && (
          <MeetingBookingModal
            room={selectedRoom}
            onClose={() => {
              setShowBookingForm(false);
              setSelectedRoom(null);
            }}
            onSubmit={(data) => bookingMutation.mutate(data)}
            loading={bookingMutation.isPending}
          />
        )}
      </div>
    </div>
  );
}

function MeetingBookingModal({
  room,
  onClose,
  onSubmit,
  loading,
}: {
  room: any;
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading: boolean;
}) {
  const [formData, setFormData] = useState({
    roomId: room.id,
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    agenda: "",
    attendees: [] as string[],
    externalAttendees: [] as string[],
  });
  const [newExternalEmail, setNewExternalEmail] = useState("");
  
  // Fetch users for attendee selection
  const { data: users } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      try {
        const res = await api.get("/users");
        return res.data;
      } catch (error: any) {
        if (error?.response?.status === 403) {
          try {
            const res = await api.get("/users/officials");
            return res.data;
          } catch {
            return [];
          }
        }
        return [];
      }
    },
  });

  const toggleAttendee = (userId: string) => {
    setFormData((prev) => ({
      ...prev,
      attendees: prev.attendees.includes(userId)
        ? prev.attendees.filter((id) => id !== userId)
        : [...prev.attendees, userId],
    }));
  };

  const addExternalAttendee = () => {
    const email = newExternalEmail.trim();
    if (email && email.includes('@') && !formData.externalAttendees.includes(email)) {
      setFormData((prev) => ({
        ...prev,
        externalAttendees: [...prev.externalAttendees, email],
      }));
      setNewExternalEmail("");
    }
  };

  const removeExternalAttendee = (email: string) => {
    setFormData((prev) => ({
      ...prev,
      externalAttendees: prev.externalAttendees.filter((e) => e !== email),
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      startTime: new Date(formData.startTime).toISOString(),
      endTime: new Date(formData.endTime).toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto my-4">
        <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Book {room.name}</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
              rows={3}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Start Time</label>
            <input
              type="datetime-local"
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
              type="datetime-local"
              required
              value={formData.endTime}
              onChange={(e) =>
                setFormData({ ...formData, endTime: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Agenda</label>
            <textarea
              value={formData.agenda}
              onChange={(e) =>
                setFormData({ ...formData, agenda: e.target.value })
              }
              className="w-full px-4 py-2 border rounded-lg"
              rows={3}
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2">Attendees</label>
            
            {/* System Users */}
            {users && users.length > 0 && (
              <div className="mb-4">
                <p className="text-xs font-medium text-gray-600 mb-2">System Users</p>
                <div className="max-h-32 overflow-y-auto border rounded-lg p-2 space-y-1">
                  {users.map((user: any) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2 p-1 hover:bg-gray-50 rounded cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.attendees.includes(user.id)}
                        onChange={() => toggleAttendee(user.id)}
                        className="rounded"
                      />
                      <span className="text-sm text-gray-700">
                        {user.firstName} {user.lastName} ({user.email})
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            {/* External Attendees by Email */}
            <div>
              <p className="text-xs font-medium text-gray-600 mb-2">External Attendees (by Email)</p>
              <div className="flex gap-2 mb-2">
                <input
                  type="email"
                  value={newExternalEmail}
                  onChange={(e) => setNewExternalEmail(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addExternalAttendee();
                    }
                  }}
                  placeholder="Enter email address"
                  className="flex-1 px-3 py-1.5 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                <button
                  type="button"
                  onClick={addExternalAttendee}
                  className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                  Add
                </button>
              </div>
              {formData.externalAttendees.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.externalAttendees.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs"
                    >
                      {email}
                      <button
                        type="button"
                        onClick={() => removeExternalAttendee(email)}
                        className="hover:text-blue-900 font-bold"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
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
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? "Booking..." : "Book Room"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

