import React, { useEffect, useState } from 'react';
import { ShieldCheck, UserCog } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { UserProfile } from '../types';
import { subscribeToUsers, updateUserRole } from '../services/userService';

export const Users: React.FC = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToUsers((items) => {
      setUsers(items);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleRoleChange = async (
    userId: string,
    role: 'admin' | 'staff' | 'customer'
  ) => {
    setUpdatingUserId(userId);
    try {
      await updateUserRole(userId, role);
    } catch (error) {
      console.error('Failed to update role:', error);
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <UserCog className="w-7 h-7 mr-2 text-blue-600" />
            User & Staff Management
          </h1>
          <p className="text-gray-600">Manage system roles for customers, staff, and admins.</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">All Users</h2>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-gray-500">Loading users...</p>
            ) : users.length === 0 ? (
              <p className="text-gray-500">No users found.</p>
            ) : (
              <div className="space-y-3">
                {users.map((user) => (
                  <div key={user.id} className="border border-gray-200 rounded-lg p-4">
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <p className="font-medium text-gray-900">{user.name}</p>
                        <p className="text-sm text-gray-600">{user.email}</p>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-700 capitalize">
                          {user.role}
                        </span>

                        <select
                          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
                          value={user.role}
                          disabled={updatingUserId === user.id}
                          onChange={(e) =>
                            handleRoleChange(
                              user.id,
                              e.target.value as 'admin' | 'staff' | 'customer'
                            )
                          }
                        >
                          <option value="customer">Customer</option>
                          <option value="staff">Staff</option>
                          <option value="admin">Admin</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex items-start">
          <ShieldCheck className="w-5 h-5 text-amber-600 mr-3 mt-0.5" />
          <p className="text-sm text-amber-800">
            Role changes affect access immediately after the user logs in again.
          </p>
        </div>
      </div>
    </Layout>
  );
};