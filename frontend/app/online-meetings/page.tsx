"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import Navigation from "@/components/Navigation";
import { Video, Calendar, Users, Clock, ExternalLink, Plus } from "lucide-react";
import { useAuthStore } from "@/lib/store";

export default function OnlineMeetingsPage() {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const queryClient = useQueryClient();
  const { user } = useAuthStore();

  const { data: onlineMeetings, error: meetingsError } = useQuery({
    queryKey: ["online-meetings"],
    queryFn: async () => {
      try {
        const res = await api.get("/meetings/online/my");
        return res.data;
      } catch (error: any) {
        console.error("Failed to fetch online meetings:", error);
        // Return empty array on error to prevent UI crash
        return [];
      }
    },
  });

  const { data: allUsers } = useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      try {
        // Try to get all users (for admins)
        const res = await api.get("/users");
        return res.data;
      } catch (error: any) {
        // If user doesn't have access, get government employees only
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
    enabled: showCreateForm, // Only fetch when form is open
  });

  const createMeetingMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/meetings/online", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["online-meetings"] });
      setShowCreateForm(false);
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="mb-6 sm:mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2 text-gray-900">
              Online Meetings
            </h1>
            <p className="text-sm sm:text-base text-gray-600">
              Schedule and join online video conferences
            </p>
          </div>
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            <span className="hidden sm:inline">Create Meeting</span>
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6">
              <h2 className="text-xl font-bold mb-4 text-gray-900">My Online Meetings</h2>
              {meetingsError && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                  <p className="text-yellow-800 text-sm">
                    ⚠️ Unable to load meetings. Please refresh the page or check your connection.
                  </p>
                </div>
              )}
              {!meetingsError && onlineMeetings?.length === 0 ? (
                <div className="text-center py-12">
                  <Video className="w-16 h-16 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-500 mb-4">No online meetings scheduled</p>
                  <button
                    onClick={() => setShowCreateForm(true)}
                    className="text-blue-600 hover:text-blue-700 font-medium"
                  >
                    Create your first meeting
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {onlineMeetings?.map((meeting: any) => (
                    <OnlineMeetingCard key={meeting.id} meeting={meeting} />
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 sticky top-24">
              <h2 className="text-xl font-bold mb-4 text-gray-900">Quick Info</h2>
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Video className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Google Meet Integration</p>
                    <p className="text-sm text-gray-600">
                      Create meetings with Google Meet links for seamless video conferencing
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Users className="w-5 h-5 text-green-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Invite Attendees</p>
                    <p className="text-sm text-gray-600">
                      Add government officials and team members to your meetings
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <Calendar className="w-5 h-5 text-purple-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-gray-900">Schedule Ahead</p>
                    <p className="text-sm text-gray-600">
                      Plan meetings in advance and send automatic invitations
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {showCreateForm && (
          <CreateOnlineMeetingModal
            onClose={() => setShowCreateForm(false)}
            onSubmit={(data) => createMeetingMutation.mutate(data)}
            loading={createMeetingMutation.isPending}
            users={allUsers || []}
          />
        )}
      </div>
    </div>
  );
}

function OnlineMeetingCard({ meeting }: { meeting: any }) {
  const startTime = new Date(meeting.startTime);
  const endTime = new Date(meeting.endTime);
  const isUpcoming = startTime > new Date();
  const isOngoing = startTime <= new Date() && endTime >= new Date();

  return (
    <div className="border border-gray-200 rounded-lg p-4 sm:p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <h3 className="text-lg font-bold text-gray-900 mb-1">{meeting.title}</h3>
          {meeting.description && (
            <p className="text-sm text-gray-600 mb-2">{meeting.description}</p>
          )}
        </div>
        {isOngoing && (
          <span className="bg-green-100 text-green-800 text-xs font-semibold px-2 py-1 rounded">
            Ongoing
          </span>
        )}
        {isUpcoming && (
          <span className="bg-blue-100 text-blue-800 text-xs font-semibold px-2 py-1 rounded">
            Upcoming
          </span>
        )}
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Calendar className="w-4 h-4" />
          <span>{startTime.toLocaleDateString()}</span>
        </div>
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Clock className="w-4 h-4" />
          <span>
            {startTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} -{" "}
            {endTime.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>
        {meeting.attendees && meeting.attendees.length > 0 && (
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <Users className="w-4 h-4" />
            <span>{meeting.attendees.length} attendee(s)</span>
          </div>
        )}
      </div>

      {meeting.agenda && (
        <div className="mb-4 p-3 bg-gray-50 rounded-lg">
          <p className="text-xs font-semibold text-gray-700 mb-1">Agenda:</p>
          <p className="text-sm text-gray-600 whitespace-pre-line">{meeting.agenda}</p>
        </div>
      )}

      <div className="flex gap-2">
        {meeting.googleMeetLink ? (
          <a
            href={meeting.googleMeetLink}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            <ExternalLink className="w-4 h-4" />
            Join Google Meet
          </a>
        ) : meeting.videoConferenceId ? (
          <a
            href={`/online-meetings/${meeting.id}/join`}
            className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors text-sm font-medium"
          >
            <Video className="w-4 h-4" />
            Join Video Call
          </a>
        ) : null}
      </div>
    </div>
  );
}

function CreateOnlineMeetingModal({
  onClose,
  onSubmit,
  loading,
  users,
}: {
  onClose: () => void;
  onSubmit: (data: any) => void;
  loading: boolean;
  users: any[];
}) {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    startTime: "",
    endTime: "",
    agenda: "",
    attendees: [] as string[],
    externalAttendees: [] as string[],
    useGoogleMeet: true,
  });
  const [newExternalEmail, setNewExternalEmail] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      startTime: new Date(formData.startTime).toISOString(),
      endTime: new Date(formData.endTime).toISOString(),
    });
  };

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

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
      <div className="bg-white p-6 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto my-4">
        <h2 className="text-2xl font-bold mb-6 text-gray-900">Create Online Meeting</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Title *</label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Meeting title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={3}
              placeholder="Meeting description"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">Start Time *</label>
              <input
                type="datetime-local"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1 text-gray-700">End Time *</label>
              <input
                type="datetime-local"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1 text-gray-700">Agenda</label>
            <textarea
              value={formData.agenda}
              onChange={(e) => setFormData({ ...formData, agenda: e.target.value })}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              rows={4}
              placeholder="1. First topic&#10;2. Second topic&#10;3. Third topic"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-2 text-gray-700">Attendees</label>
            
            {/* System Users */}
            <div className="mb-4">
              <p className="text-xs font-medium text-gray-600 mb-2">System Users</p>
              <div className="max-h-48 overflow-y-auto border rounded-lg p-3 space-y-2">
                {users.length === 0 ? (
                  <p className="text-sm text-gray-500">Loading users...</p>
                ) : (
                  users.map((user) => (
                    <label
                      key={user.id}
                      className="flex items-center gap-2 p-2 hover:bg-gray-50 rounded cursor-pointer"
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
                  ))
                )}
              </div>
            </div>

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
                  className="flex-1 px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
                <button
                  type="button"
                  onClick={addExternalAttendee}
                  className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium"
                >
                  Add
                </button>
              </div>
              {formData.externalAttendees.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {formData.externalAttendees.map((email) => (
                    <span
                      key={email}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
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

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="useGoogleMeet"
              checked={formData.useGoogleMeet}
              onChange={(e) => setFormData({ ...formData, useGoogleMeet: e.target.checked })}
              className="rounded"
            />
            <label htmlFor="useGoogleMeet" className="text-sm font-medium text-gray-700">
              Use Google Meet for this meeting
            </label>
          </div>

          <div className="flex gap-2 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
            >
              {loading ? "Creating..." : "Create Meeting"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

