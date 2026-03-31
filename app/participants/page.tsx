"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type User = {
  id: string;
  email: string;
  role: string;
  createdAt: string;
  profile?: {
    designation?: string;
    department?: string;
    office?: string;
  };
};

export default function ParticipantsPage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Current logged in user
  const [sessionUser, setSessionUser] = useState<any>(null);

  // Search states
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [designationFilter, setDesignationFilter] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    try {
      const storedUser = localStorage.getItem("user");
      if (storedUser) setSessionUser(JSON.parse(storedUser));
    } catch {}

    fetchParticipants();
  }, [router]);

  const fetchParticipants = async () => {
    try {
      setLoading(true);
      setError("");

      // Build the search query string
      const params = new URLSearchParams();
      if (departmentFilter) params.append("department", departmentFilter);
      if (designationFilter) params.append("designation", designationFilter);

      const queryString = params.toString() ? `?${params.toString()}` : "";

      // Assuming the token was saved in localStorage during login
      const token = localStorage.getItem("token");

      const res = await fetch(`/api/participants${queryString}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!res.ok) {
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        throw new Error("Failed to fetch participants");
      }

      const data = await res.json();
      setUsers(data.users || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    router.push("/login");
  };

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Participants Directory
            </h1>
            {sessionUser && (
              <p className="text-sm text-gray-500 mt-1">
                Logged in as {sessionUser.email} ({sessionUser.role})
              </p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="px-4 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition">
            Sign out
          </button>
        </header>

        {/* Filters */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex gap-4">
          <input
            type="text"
            placeholder="Search by Department..."
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="text"
            placeholder="Search by Designation..."
            value={designationFilter}
            onChange={(e) => setDesignationFilter(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={fetchParticipants}
            className="px-6 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition">
            Search
          </button>
        </div>

        {/* Content */}
        {error ? (
          <div className="bg-red-50 text-red-600 p-4 rounded-xl border border-red-100">
            {error}
          </div>
        ) : loading ? (
          <div className="text-center py-12 text-gray-500">
            Loading participants...
          </div>
        ) : (
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="p-4 font-semibold text-gray-600">Email</th>
                  <th className="p-4 font-semibold text-gray-600">Role</th>
                  <th className="p-4 font-semibold text-gray-600">
                    Designation
                  </th>
                  <th className="p-4 font-semibold text-gray-600">
                    Department
                  </th>
                  <th className="p-4 font-semibold text-gray-600">Office</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-gray-500">
                      No participants found.
                    </td>
                  </tr>
                ) : (
                  users.map((user) => (
                    <tr
                      key={user.id}
                      className="border-b border-gray-50 hover:bg-gray-50 transition">
                      <td className="p-4 font-medium text-gray-900">
                        {user.email}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2 py-1 text-xs font-semibold rounded-full ${
                            user.role === "ADMIN"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-blue-100 text-blue-700"
                          }`}>
                          {user.role}
                        </span>
                      </td>
                      <td className="p-4 text-gray-600">
                        {user.profile?.designation || "-"}
                      </td>
                      <td className="p-4 text-gray-600">
                        {user.profile?.department || "-"}
                      </td>
                      <td className="p-4 text-gray-600">
                        {user.profile?.office || "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
