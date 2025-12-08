"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import Navigation from "@/components/Navigation";

export default function VehiclesPage() {
  const { user } = useAuthStore();
  const [showScanner, setShowScanner] = useState(false);
  const queryClient = useQueryClient();

  const { data: vehicles } = useQuery({
    queryKey: ["vehicles"],
    queryFn: async () => {
      const res = await api.get("/vehicles");
      return res.data;
    },
  });

  const verifyMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await api.post("/vehicles/verify-entry", data);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vehicles"] });
      setShowScanner(false);
    },
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50 to-indigo-50">
      <Navigation />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 lg:py-8">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 sm:mb-8 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">Vehicle Verification</h1>
            <p className="text-sm sm:text-base text-gray-600 mt-1">Verify and track vehicle access</p>
          </div>
          {user?.role === "SECURITY_PERSONNEL" && (
            <button
              onClick={() => setShowScanner(!showScanner)}
              className="w-full sm:w-auto inline-flex items-center justify-center bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 sm:px-6 py-2.5 sm:py-3 rounded-lg sm:rounded-xl font-semibold hover:from-blue-700 hover:to-indigo-700 transition-all duration-200 shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
            >
              {showScanner ? "Close Scanner" : "Scan QR Code"}
            </button>
          )}
        </div>

        {showScanner && user?.role === "SECURITY_PERSONNEL" && (
          <div className="mb-6">
            <VehicleScanner
              onVerify={(data) => verifyMutation.mutate(data)}
              loading={verifyMutation.isPending}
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
                    License Plate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Vehicle
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Owner
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Ministry
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {vehicles?.map((vehicle: any) => (
                  <tr key={vehicle.id}>
                    <td className="px-6 py-4 whitespace-nowrap font-medium">
                      {vehicle.licensePlate}
                    </td>
                    <td className="px-6 py-4">
                      {vehicle.make} {vehicle.model} ({vehicle.year})
                    </td>
                    <td className="px-6 py-4">{vehicle.ownerName}</td>
                    <td className="px-6 py-4">{vehicle.ministry}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-semibold ${
                          vehicle.status === "APPROVED"
                            ? "bg-green-100 text-green-800"
                            : "bg-yellow-100 text-yellow-800"
                        }`}
                      >
                        {vehicle.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Mobile Card View */}
        <div className="lg:hidden space-y-4">
          {vehicles?.map((vehicle: any) => (
            <div key={vehicle.id} className="bg-white rounded-xl shadow-md border border-gray-100 p-4">
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <h3 className="font-semibold text-gray-900">{vehicle.licensePlate}</h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {vehicle.make} {vehicle.model} ({vehicle.year})
                  </p>
                </div>
                <span
                  className={`px-2 py-1 rounded-full text-xs font-semibold flex-shrink-0 ml-2 ${
                    vehicle.status === "APPROVED"
                      ? "bg-green-100 text-green-800"
                      : "bg-yellow-100 text-yellow-800"
                  }`}
                >
                  {vehicle.status}
                </span>
              </div>
              <div className="space-y-1 text-sm">
                <p className="text-gray-600">
                  <span className="font-medium">Owner:</span> {vehicle.ownerName}
                </p>
                <p className="text-gray-600">
                  <span className="font-medium">Ministry:</span> {vehicle.ministry}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function VehicleScanner({
  onVerify,
  loading,
}: {
  onVerify: (data: any) => void;
  loading: boolean;
}) {
  const [licensePlate, setLicensePlate] = useState("");
  const [qrCode, setQrCode] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onVerify({ licensePlate: licensePlate || undefined, qrCode: qrCode || undefined });
  };

  return (
    <div className="bg-white p-4 sm:p-6 rounded-xl sm:rounded-2xl shadow-lg border border-gray-100">
      <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-6 text-gray-900">Verify Vehicle Entry</h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">License Plate</label>
          <input
            type="text"
            value={licensePlate}
            onChange={(e) => setLicensePlate(e.target.value)}
            placeholder="ABC-1234"
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <div className="text-center text-gray-500">OR</div>
        <div>
          <label className="block text-sm font-medium mb-1">QR Code</label>
          <input
            type="text"
            value={qrCode}
            onChange={(e) => setQrCode(e.target.value)}
            placeholder="Paste QR code data"
            className="w-full px-4 py-2 border rounded-lg"
          />
        </div>
        <button
          type="submit"
          disabled={loading || (!licensePlate && !qrCode)}
          className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? "Verifying..." : "Verify Entry"}
        </button>
      </form>
    </div>
  );
}

