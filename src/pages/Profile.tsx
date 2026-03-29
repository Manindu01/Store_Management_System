import React, { useEffect, useState } from 'react';
import { Plus, Trash2, UserRound } from 'lucide-react';
import { Layout } from '../components/layout/Layout';
import { Button } from '../components/ui/Button';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useAuthStore } from '../store/authStore';
import { UserProfile } from '../types';
import {
  addUserAddress,
  removeUserAddress,
  subscribeToUsers,
  updateUserProfile,
} from '../services/userService';

export const Profile: React.FC = () => {
  const { user, setUser } = useAuthStore();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');

  const [label, setLabel] = useState('Home');
  const [line1, setLine1] = useState('');
  const [city, setCity] = useState('');
  const [province, setProvince] = useState('');
  const [postalCode, setPostalCode] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const unsubscribe = subscribeToUsers((items) => {
      const current = items.find((item) => item.id === user.id) || null;
      setProfile(current);
      setName(current?.name || user.name);
      setPhone(current?.phone || '');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleSaveProfile = async () => {
    if (!user) return;

    const trimmedName = name.trim();
    if (!trimmedName) {
      setSaveError('Name is required.');
      setSaveMessage(null);
      return;
    }

    setIsSavingProfile(true);
    setSaveError(null);
    setSaveMessage(null);

    try {
      await updateUserProfile(user.id, {
        name: trimmedName,
        phone: phone.trim() || undefined,
      });

      setProfile((prev) =>
        prev
          ? {
              ...prev,
              name: trimmedName,
              phone: phone.trim() || undefined,
            }
          : prev
      );

      setUser({
        ...user,
        name: trimmedName,
      });

      setSaveMessage('Profile saved successfully.');
    } catch (error) {
      console.error('Failed to update profile:', error);
      setSaveError('Failed to save profile. Please try again.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleAddAddress = async () => {
    if (!user || !line1.trim() || !city.trim()) return;

    try {
      await addUserAddress(user.id, {
        label: label.trim() || 'Address',
        line1: line1.trim(),
        city: city.trim(),
        province: province.trim() || undefined,
        postalCode: postalCode.trim() || undefined,
        isDefault: !profile?.addresses?.length,
      });

      setLabel('Home');
      setLine1('');
      setCity('');
      setProvince('');
      setPostalCode('');
    } catch (error) {
      console.error('Failed to add address:', error);
    }
  };

  const handleRemoveAddress = async (addressId: string) => {
    if (!user) return;

    try {
      await removeUserAddress(user.id, addressId);
    } catch (error) {
      console.error('Failed to remove address:', error);
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center">
            <UserRound className="w-7 h-7 mr-2 text-blue-600" />
            My Profile
          </h1>
          <p className="text-gray-600">Manage your account details and delivery addresses.</p>
        </div>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Account Details</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} />
            <Input label="Email" value={profile?.email || user?.email || ''} disabled />
            <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
            {saveMessage && (
              <p className="text-sm text-emerald-600">{saveMessage}</p>
            )}
            {saveError && (
              <p className="text-sm text-red-600">{saveError}</p>
            )}
            <Button onClick={handleSaveProfile} disabled={isSavingProfile}>
              {isSavingProfile ? 'Saving...' : 'Save Profile'}
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-lg font-semibold">Delivery Addresses</h2>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Label" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Home / Shop" />
              <Input label="Address Line" value={line1} onChange={(e) => setLine1(e.target.value)} />
              <Input label="City" value={city} onChange={(e) => setCity(e.target.value)} />
              <Input label="Province" value={province} onChange={(e) => setProvince(e.target.value)} />
              <Input label="Postal Code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} />
            </div>

            <Button onClick={handleAddAddress}>
              <Plus className="w-4 h-4 mr-2" />
              Add Address
            </Button>

            <div className="space-y-2">
              {(profile?.addresses || []).length === 0 ? (
                <p className="text-sm text-gray-500">No addresses added yet.</p>
              ) : (
                (profile?.addresses || []).map((address) => (
                  <div key={address.id} className="border border-gray-200 rounded-lg p-3 flex justify-between items-start">
                    <div>
                      <p className="font-medium text-gray-900">
                        {address.label} {address.isDefault ? '(Default)' : ''}
                      </p>
                      <p className="text-sm text-gray-600">
                        {address.line1}, {address.city}
                        {address.province ? `, ${address.province}` : ''}
                        {address.postalCode ? ` ${address.postalCode}` : ''}
                      </p>
                    </div>
                    <button
                      className="text-red-600 hover:text-red-700"
                      onClick={() => handleRemoveAddress(address.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {loading && <p className="text-sm text-gray-500">Loading profile...</p>}
      </div>
    </Layout>
  );
};