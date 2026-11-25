import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createMerchantProfile } from "../../api/merchant";
import { getErrorMessage } from "../../api/client";
import { useAuth } from "../../hooks/useAuth";
import { CheckCircle, Loader2 } from "lucide-react";

const BUSINESS_TYPES = [
  "Retail", "Restaurant", "Cafe", "Food Delivery", "Grocery", "Pharmacy",
  "Electronics", "Clothing", "Beauty & Wellness", "Automotive", "Home Services",
  "Professional Services", "Education", "Entertainment", "Travel & Tourism", "Other"
];

const STATES = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Delhi", "Jammu & Kashmir", "Ladakh",
  "Chandigarh", "Dadra & Nagar Haveli", "Daman & Diu", "Lakshadweep", "Puducherry"
];

interface FormData {
  businessName: string;
  businessType: string;
  gstin: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  email: string;
  website: string;
}

export default function MerchantOnboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState<FormData>({
    businessName: "",
    businessType: "",
    gstin: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
    phone: "",
    email: user?.email || "",
    website: "",
  });

  const [touched, setTouched] = useState<Record<string, boolean>>({
    businessName: false, businessType: false, gstin: false, address: false,
    city: false, state: false, pincode: false, phone: false, email: false, website: false,
  });

  const validateField = (name: string, value: string): string | null => {
    switch (name) {
      case "businessName":
        if (!value.trim()) return "Business name is required";
        if (value.trim().length < 2) return "At least 2 characters";
        return null;
      case "businessType":
        if (!value) return "Select a business type";
        return null;
      case "gstin":
        if (value && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(value)) {
          return "Invalid GSTIN format";
        }
        return null;
      case "address":
        if (!value.trim()) return "Address is required";
        if (value.trim().length < 5) return "At least 5 characters";
        return null;
      case "city":
        if (!value.trim()) return "City is required";
        return null;
      case "state":
        if (!value) return "Select a state";
        return null;
      case "pincode":
        if (!value) return "Pincode is required";
        if (!/^[0-9]{6}$/.test(value)) return "6-digit pincode required";
        return null;
      case "phone":
        if (!value) return "Phone is required";
        if (!/^[0-9]{10}$/.test(value)) return "10-digit phone required";
        return null;
      case "email":
        if (!value) return "Email is required";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Invalid email";
        return null;
      case "website":
        if (value && !/^https?:\/\/.+/.test(value)) return "Must start with http:// or https://";
        return null;
      default:
        return null;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    let value = e.target.value;
    if (name === "pincode" || name === "phone") value = value.replace(/\D/g, "");
    setForm(prev => ({ ...prev, [name]: value }));
    setTouched(prev => ({ ...prev, [name]: true }));
    setError("");
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    const errors: Record<string, string> = {};
    const keys = Object.keys(form) as string[];
    keys.forEach(key => {
      const err = validateField(key, form[key as keyof FormData]);
      if (err) errors[key] = err;
    });

    if (Object.keys(errors).length > 0) {
      setTouched(Object.keys(errors).reduce((acc, k) => ({ ...acc, [k]: true }), {} as Record<string, boolean>));
      setError("Please fix: " + Object.values(errors).join(". "));
      return;
    }

    setLoading(true);
    createMerchantProfile({
      businessName: form.businessName.trim(),
      businessType: form.businessType,
      gstin: form.gstin.trim() || undefined,
      address: form.address.trim(),
      city: form.city.trim(),
      state: form.state,
      pincode: form.pincode,
      phone: form.phone,
      email: form.email,
      website: form.website.trim() || undefined,
    }).then(() => {
      setSuccess(true);
      setTimeout(() => navigate("/merchant/dashboard"), 1500);
    }).catch((err) => {
      setError(getErrorMessage(err));
      setLoading(false);
    });
  };

  if (success) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
            <CheckCircle className="h-8 w-8 text-emerald-600" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile Created!</h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Your merchant profile has been set up successfully. Redirecting...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Merchant Onboarding</h1>
        <p className="mt-1 text-slate-600 dark:text-slate-400">
          Set up your merchant profile to accept payments via QR codes and payment links.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Business Details</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Business Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="businessName"
                value={form.businessName}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                  touched.businessName && validateField("businessName", form.businessName)
                    ? "border-red-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
                placeholder="My Shop"
              />
              {touched.businessName && validateField("businessName", form.businessName) && (
                <p className="mt-1 text-sm text-red-500">{validateField("businessName", form.businessName)}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Business Type <span className="text-red-500">*</span>
              </label>
              <select
                name="businessType"
                value={form.businessType}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                  touched.businessType && validateField("businessType", form.businessType)
                    ? "border-red-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
              >
                <option value="">Select business type</option>
                {BUSINESS_TYPES.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
              {touched.businessType && validateField("businessType", form.businessType) && (
                <p className="mt-1 text-sm text-red-500">{validateField("businessType", form.businessType)}</p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                name="gstin"
                value={form.gstin}
                onChange={handleChange}
                onBlur={handleBlur}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                  touched.gstin && validateField("gstin", form.gstin)
                    ? "border-red-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
                placeholder="29ABCDE1234F1Z5"
              />
              {touched.gstin && validateField("gstin", form.gstin) && (
                <p className="mt-1 text-sm text-red-500">{validateField("gstin", form.gstin)}</p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Address</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Address <span className="text-red-500">*</span>
              </label>
              <textarea
                name="address"
                value={form.address}
                onChange={handleChange}
                onBlur={handleBlur}
                rows={2}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                  touched.address && validateField("address", form.address)
                    ? "border-red-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
                placeholder="123 Main Street, Building Name"
              />
              {touched.address && validateField("address", form.address) && (
                <p className="mt-1 text-sm text-red-500">{validateField("address", form.address)}</p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  City <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="city"
                  value={form.city}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                    touched.city && validateField("city", form.city)
                      ? "border-red-500"
                      : "border-slate-300 dark:border-slate-700"
                  }`}
                  placeholder="Mumbai"
                />
                {touched.city && validateField("city", form.city) && (
                  <p className="mt-1 text-sm text-red-500">{validateField("city", form.city)}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  State <span className="text-red-500">*</span>
                </label>
                <select
                  name="state"
                  value={form.state}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                    touched.state && validateField("state", form.state)
                      ? "border-red-500"
                      : "border-slate-300 dark:border-slate-700"
                  }`}
                >
                  <option value="">Select state</option>
                  {STATES.map(s => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                {touched.state && validateField("state", form.state) && (
                  <p className="mt-1 text-sm text-red-500">{validateField("state", form.state)}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Pincode <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                name="pincode"
                value={form.pincode}
                onChange={handleChange}
                onBlur={handleBlur}
                maxLength={6}
                className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                  touched.pincode && validateField("pincode", form.pincode)
                    ? "border-red-500"
                    : "border-slate-300 dark:border-slate-700"
                }`}
                placeholder="121001"
              />
              {touched.pincode && validateField("pincode", form.pincode) && (
                <p className="mt-1 text-sm text-red-500">{validateField("pincode", form.pincode)}</p>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">Contact Information</h2>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Phone <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  maxLength={10}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                    touched.phone && validateField("phone", form.phone)
                      ? "border-red-500"
                      : "border-slate-300 dark:border-slate-700"
                  }`}
                  placeholder="9876543210"
                />
                {touched.phone && validateField("phone", form.phone) && (
                  <p className="mt-1 text-sm text-red-500">{validateField("phone", form.phone)}</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  className={`w-full rounded-lg border px-3 py-2.5 text-sm text-slate-900 dark:text-white dark:bg-slate-950 dark:border-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 ${
                    touched.email && validateField("email", form.email)
                      ? "border-red-500"
                      : "border-slate-300 dark:border-slate-700"
                  }`}
                  placeholder="business@example.com"
                />
                {touched.email && validateField("email", form.email) && (
                  <p className="mt-1 text-sm text-red-500">{validateField("email", form.email)}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-brand-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Creating Profile...
            </>
          ) : (
            "Create Merchant Profile"
          )}
        </button>
      </form>
    </div>
  );
}