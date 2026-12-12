import { useState, type FormEvent } from 'react';
import { AlertTriangle, Check, PhoneCall, ShieldAlert, UserCheck } from 'lucide-react';
import { api } from '../lib/api.ts';
import type { EmergencyDirectoryItem, PublicUser } from '../types.ts';

interface EmergencyViewProps {
  user: PublicUser;
  directory: EmergencyDirectoryItem[];
  onUserUpdated: (user: PublicUser) => void;
}

const RED_FLAG_CHECKLIST = [
  'Chest pain, pressure, tightness, or pain radiating to arm, jaw, or back',
  'Severe shortness of breath, blue lips, or inability to speak full sentences',
  'Sudden facial drooping, arm weakness, slurred speech, or confusion',
  'Uncontrolled bleeding, severe head trauma, or loss of consciousness',
  'Severe allergic reaction (swelling of throat/tongue, hives with breathing trouble)',
];

export function EmergencyView({ user, directory, onUserUpdated }: EmergencyViewProps) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [bloodGroup, setBloodGroup] = useState(user.bloodGroup);
  const [allergies, setAllergies] = useState(user.allergies);
  const [ecName, setEcName] = useState(user.emergencyContactName);
  const [ecPhone, setEcPhone] = useState(user.emergencyContactPhone);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(false);
    try {
      const res = await api.updateMe({
        fullName,
        phone,
        bloodGroup,
        allergies,
        emergencyContactName: ecName,
        emergencyContactPhone: ecPhone,
      });
      onUserUpdated(res.user);
      setEditing(false);
      setSavedMsg(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Critical Warning Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-red-200 bg-red-50 p-6 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
          <div>
            <h2 className="font-display text-lg font-bold text-red-950">
              Immediate Medical Emergency Support
            </h2>
            <p className="mt-1 text-sm text-red-900">
              Do not wait for an AI symptom summary or scheduled appointment if you are experiencing
              life-threatening symptoms.
            </p>
          </div>
        </div>
        <a
          href="tel:911"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700 whitespace-nowrap shrink-0"
        >
          <PhoneCall className="h-4 w-4" />
          Call 911 Now
        </a>
      </div>

      {/* Emergency Helplines Grid */}
      <section>
        <h3 className="font-display text-base font-semibold text-slate-900">
          Verified Emergency & Crisis Helplines
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          {directory.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{item.availability}</span>
                  <span className="font-mono font-semibold text-slate-900 tabular-nums">
                    {item.phone}
                  </span>
                </div>
                <h4 className="mt-1.5 font-display text-base font-semibold text-slate-900">
                  {item.service}
                </h4>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100">
                <a
                  href={`tel:${item.phone.replace(/[^0-9+]/g, '')}`}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium tabular-nums transition-colors ${
                    item.priority === 'critical'
                      ? 'bg-red-600 text-white hover:bg-red-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <PhoneCall className="h-4 w-4" />
                  Dial {item.phone}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Personal Emergency Card & Profile Settings */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <UserCheck className="h-5 w-5 text-teal-700" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                Personal Medical ID & Emergency Contact
              </h3>
            </div>
            {!editing && (
              <button
                type="button"
                onClick={() => {
                  setEditing(true);
                  setSavedMsg(false);
                }}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                Edit Profile
              </button>
            )}
          </div>

          {savedMsg && (
            <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800">
              <Check className="h-4 w-4" />
              Profile and emergency contact updated.
            </div>
          )}

          {error && (
            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800">
              {error}
            </div>
          )}

          {!editing ? (
            <dl className="mt-5 grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Full Name</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">{user.fullName}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Phone Number</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900 tabular-nums">{user.phone}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Blood Group</dt>
                <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                  {user.bloodGroup}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Known Allergies</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">{user.allergies}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Emergency Contact</dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {user.emergencyContactName}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Emergency Contact Phone</dt>
                <dd className="mt-0.5 text-sm font-medium text-teal-700 tabular-nums">
                  <a
                    href={`tel:${user.emergencyContactPhone.replace(/[^0-9+]/g, '')}`}
                    className="hover:underline"
                  >
                    {user.emergencyContactPhone}
                  </a>
                </dd>
              </div>
            </dl>
          ) : (
            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Phone</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Blood Group</label>
                  <select
                    value={bloodGroup}
                    onChange={(e) => setBloodGroup(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  >
                    {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                      <option key={bg} value={bg}>
                        {bg}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Allergies</label>
                  <input
                    type="text"
                    value={allergies}
                    onChange={(e) => setAllergies(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Emergency Contact Name
                  </label>
                  <input
                    type="text"
                    value={ecName}
                    onChange={(e) => setEcName(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Emergency Contact Phone
                  </label>
                  <input
                    type="tel"
                    value={ecPhone}
                    onChange={(e) => setEcPhone(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </section>

        {/* When to Seek Emergency Care */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              Red-Flag Warning Signs
            </h3>
          </div>
          <ul className="mt-4 space-y-3">
            {RED_FLAG_CHECKLIST.map((sign) => (
              <li key={sign} className="flex items-start gap-2.5 text-sm text-slate-700">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-600" />
                <span>{sign}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
