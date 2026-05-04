"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { 
  Search, 
  Building2, 
  ArrowRight, 
  MapPin, 
  Users, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  ShieldCheck,
  Eye,
  ArrowLeft,
  Plus,
  Trash2,
  Edit,
  X
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";

export default function OrganizationsPage() {
  const { user } = useAuthStore();
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"approved" | "pending">("approved");
  const [selectedOrg, setSelectedOrg] = useState<any>(null);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  
  const queryClient = useQueryClient();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isMinistryAdmin = user?.role === "MINISTRY_ADMIN";
  const canManage = isSuperAdmin || isMinistryAdmin;

  const { data: organizations, isLoading } = useQuery({
    queryKey: ["organizations"],
    queryFn: async () => {
      if (canManage) {
        const res = await api.get("/admin/organizations");
        return res.data;
      }
      return [];
    },
    enabled: canManage
  });

  const pendingCount = organizations?.filter((org: any) => !org.isVerified).length || 0;

  // Set default tab to pending if there are pending orgs and we are super admin
  useEffect(() => {
    if (isSuperAdmin && pendingCount > 0 && activeTab === "approved") {
      setActiveTab("pending");
    }
  }, [isSuperAdmin, pendingCount]);

  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
  };

  const createMutation = useMutation({
    mutationFn: async (data: any) => {
      return api.post("/auth/register", {
        ...data,
        role: "MINISTRY_ADMIN"
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      setIsCreateModalOpen(false);
      showNotification("Organization created and awaiting verification");
    },
    onError: () => showNotification("Failed to create organization", "error")
  });

  const verifyMutation = useMutation({
    mutationFn: async ({ id, isVerified }: { id: string, isVerified: boolean }) => {
      return api.patch(`/admin/organizations/${id}/verify`, { isVerified });
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      showNotification(`Organization ${variables.isVerified ? 'Approved' : 'Rejected'} Successfully`);
    },
    onError: () => showNotification("Failed to update status", "error")
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      return api.delete(`/admin/organizations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
    }
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: string, data: any }) => {
      return api.patch(`/admin/organizations/${id}`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["organizations"] });
      setIsEditModalOpen(false);
    }
  });

  const filteredOrgs = organizations?.filter((org: any) => {
    const matchesSearch = org.ministry?.toLowerCase().includes(search.toLowerCase()) || 
                          org.email?.toLowerCase().includes(search.toLowerCase());
    if (isSuperAdmin) {
      return matchesSearch && (activeTab === "approved" ? org.isVerified : !org.isVerified);
    }
    return matchesSearch;
  }) || [];

  if (!canManage) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white p-12 rounded-[2.5rem] shadow-xl text-center max-w-lg border border-gray-100">
          <ShieldCheck className="w-20 h-20 text-blue-600 mx-auto mb-6" />
          <h2 className="text-3xl font-black text-gray-900 mb-2">Access Restricted</h2>
          <p className="text-gray-500 font-medium mb-8">This management area is only accessible to Administrators.</p>
          <Link href="/dashboard" className="inline-flex items-center space-x-2 bg-blue-600 text-white px-8 py-4 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100">
            <ArrowLeft className="w-5 h-5" />
            <span>Return to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <Link href="/dashboard" className="inline-flex items-center space-x-2 text-blue-600 font-bold mb-4 hover:underline">
                <ArrowLeft className="w-4 h-4" />
                <span>Back to Dashboard</span>
              </Link>
              <h1 className="text-3xl font-black text-gray-900 tracking-tight">Organization Management</h1>
              <p className="text-gray-500 font-medium">{isSuperAdmin ? "Verify and manage system ministries" : "Onboard new organizations"}</p>
            </div>
            
            <div className="flex items-center space-x-4">
              {isSuperAdmin && (
                <div className="flex bg-gray-100 p-1 rounded-2xl">
                  <button 
                    onClick={() => setActiveTab("approved")}
                    className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all ${activeTab === "approved" ? "bg-white text-blue-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    Approved
                  </button>
                  <button 
                    onClick={() => setActiveTab("pending")}
                    className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all flex items-center space-x-2 ${activeTab === "pending" ? "bg-white text-orange-600 shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                  >
                    <span>Pending</span>
                    {pendingCount > 0 && (
                      <span className="bg-orange-100 text-orange-600 px-2 py-0.5 rounded-full text-[10px] font-black">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                </div>
              )}
              
              <button 
                onClick={() => setIsCreateModalOpen(true)}
                className="flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100"
              >
                <Plus className="w-5 h-5" />
                <span>Add Organization</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-[2rem] shadow-xl shadow-blue-100/20 border border-gray-100 overflow-hidden">
          <div className="p-8 border-b border-gray-50 bg-gray-50/30">
            <div className="relative max-w-md">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input 
                type="text" 
                placeholder="Search organizations..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-12 pr-4 py-3 rounded-xl border-none bg-white shadow-sm focus:ring-2 focus:ring-blue-500/20 transition-all font-medium"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-gray-50 text-gray-400 text-[10px] font-black uppercase tracking-widest">
                <tr>
                  <th className="px-8 py-5">Organization Name</th>
                  <th className="px-8 py-5">Admin Email</th>
                  <th className="px-8 py-5">Created Date</th>
                  <th className="px-8 py-5">Status</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filteredOrgs.map((org: any) => (
                  <tr key={org.id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="px-8 py-6">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center text-blue-600 font-black">
                          {org.ministry?.[0]}
                        </div>
                        <span className="font-bold text-gray-900">{org.ministry}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-gray-500 font-medium">{org.email}</td>
                    <td className="px-8 py-6 text-gray-500 text-sm">{new Date(org.createdAt).toLocaleDateString()}</td>
                    <td className="px-8 py-6">
                      {org.isVerified ? (
                        <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-green-50 text-green-700 rounded-lg text-xs font-black">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>APPROVED</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center space-x-1.5 px-3 py-1 bg-orange-50 text-orange-700 rounded-lg text-xs font-black">
                          <Clock className="w-3 h-3" />
                          <span>PENDING</span>
                        </span>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex items-center justify-end space-x-2">
                        <button 
                          onClick={() => { setSelectedOrg(org); setIsViewModalOpen(true); }}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                        >
                          <Eye className="w-5 h-5" />
                        </button>
                        <button 
                          onClick={() => { setSelectedOrg(org); setIsEditModalOpen(true); }}
                          className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                        >
                          <Edit className="w-5 h-5" />
                        </button>
                        {isSuperAdmin && (
                          org.isVerified ? (
                            <button 
                              onClick={() => verifyMutation.mutate({ id: org.id, isVerified: false })}
                              className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-all"
                            >
                              <XCircle className="w-5 h-5" />
                            </button>
                          ) : (
                            <button 
                              onClick={() => verifyMutation.mutate({ id: org.id, isVerified: true })}
                              className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-all"
                            >
                              <CheckCircle2 className="w-5 h-5" />
                            </button>
                          )
                        )}
                        <button 
                          onClick={() => {
                            if (confirm("Are you sure?")) deleteMutation.mutate(org.id);
                          }}
                          className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* View Modal */}
      {isViewModalOpen && selectedOrg && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 px-8 py-10 text-white relative">
              <button onClick={() => setIsViewModalOpen(false)} className="absolute top-6 right-6 p-2 hover:bg-white/20 rounded-full"><X /></button>
              <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center mb-4 backdrop-blur-md">
                <Building2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-black">{selectedOrg.ministry}</h2>
              <p className="opacity-80 font-medium">{selectedOrg.email}</p>
            </div>
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Admin</p>
                  <p className="text-gray-900 font-bold">{selectedOrg.firstName} {selectedOrg.lastName}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Status</p>
                  <p className="text-gray-900 font-bold">{selectedOrg.isVerified ? 'Verified' : 'Pending'}</p>
                </div>
              </div>
              <button onClick={() => setIsViewModalOpen(false)} className="w-full py-4 bg-gray-900 text-white rounded-2xl font-bold">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {isEditModalOpen && selectedOrg && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-2xl font-black text-gray-900">Edit Organization</h2>
              <button onClick={() => setIsEditModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full"><X /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              updateMutation.mutate({
                id: selectedOrg.id,
                data: {
                  ministry: formData.get("ministry"),
                  email: formData.get("email"),
                }
              });
            }} className="p-8 space-y-6">
              <div>
                <label className="text-xs font-black text-gray-400 uppercase mb-1 block">Ministry Name</label>
                <input name="ministry" defaultValue={selectedOrg.ministry} className="w-full px-4 py-3 rounded-xl border border-gray-200 font-bold" required />
              </div>
              <div>
                <label className="text-xs font-black text-gray-400 uppercase mb-1 block">Admin Email</label>
                <input name="email" defaultValue={selectedOrg.email} className="w-full px-4 py-3 rounded-xl border border-gray-200 font-bold" required />
              </div>
              <button type="submit" className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold shadow-lg shadow-blue-100">Save Changes</button>
            </form>
          </div>
        </div>
      )}

      {/* Create Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg overflow-hidden shadow-2xl">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h2 className="text-2xl font-black text-gray-900">Add New Ministry</h2>
              <button onClick={() => setIsCreateModalOpen(false)} className="p-2 hover:bg-gray-100 rounded-full transition-colors"><X /></button>
            </div>
            <form onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              createMutation.mutate({
                ministry: formData.get("ministry"),
                email: formData.get("email"),
                firstName: formData.get("firstName"),
                lastName: formData.get("lastName"),
                password: "Password123!",
              });
            }} className="p-8 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 block">Ministry Name</label>
                  <input name="ministry" placeholder="e.g. Ministry of Agriculture" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 font-bold" required />
                </div>
                <div>
                  <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 block">Admin Email</label>
                  <input name="email" type="email" placeholder="admin@ministry.gov.sl" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 font-bold" required />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 block">Admin First Name</label>
                    <input name="firstName" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 font-bold" required />
                  </div>
                  <div>
                    <label className="text-xs font-black text-gray-400 uppercase tracking-widest mb-1 block">Admin Last Name</label>
                    <input name="lastName" className="w-full px-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-blue-500/20 font-bold" required />
                  </div>
                </div>
              </div>
              <button 
                type="submit" 
                disabled={createMutation.isPending}
                className="w-full py-4 bg-blue-600 text-white rounded-2xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 disabled:opacity-50"
              >
                {createMutation.isPending ? "Creating..." : "Onboard Organization"}
              </button>
            </form>
          </div>
        </div>
      )}
      {/* Notifications */}
      {notification && (
        <div className={`fixed bottom-8 right-8 z-[100] animate-in slide-in-from-right duration-300`}>
          <div className={`px-6 py-4 rounded-2xl shadow-2xl flex items-center space-x-3 border ${
            notification.type === 'success' 
              ? 'bg-green-600 text-white border-green-500' 
              : 'bg-red-600 text-white border-red-500'
          }`}>
            {notification.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
            <p className="font-bold">{notification.message}</p>
          </div>
        </div>
      )}
    </div>
  );
}