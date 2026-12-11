"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface ExamSettings {
  masjidName: string;
  courseName: string;
  heading: string;
  totalMarks: number;
  passingMarks: number;
}

const DEFAULT_SETTINGS: ExamSettings = {
  masjidName: "Jamia Masjid Al-Noor",
  courseName: "Tajweed Course",
  heading: "Final Course Assessment",
  totalMarks: 10,
  passingMarks: 5,
};

export default function HomePage() {
  const router = useRouter();

  const [settings, setSettings] = useState<ExamSettings>(DEFAULT_SETTINGS);
  const [fullName, setFullName] = useState("");
  const [fatherName, setFatherName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      const { data } = await supabase
        .from("exam_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (data) {
        setSettings({
          masjidName: data.masjid_name || DEFAULT_SETTINGS.masjidName,
          courseName: data.course_name || DEFAULT_SETTINGS.courseName,
          heading: data.heading || DEFAULT_SETTINGS.heading,
          totalMarks: Number(data.total_marks) || DEFAULT_SETTINGS.totalMarks,
          passingMarks: Number(data.passing_marks) ?? DEFAULT_SETTINGS.passingMarks,
        });
      }
    }
    loadSettings();
  }, []);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg("");

    const cleanPhone = phone.trim();
    if (!fullName.trim() || !fatherName.trim() || !cleanPhone || !address.trim()) {
      setErrorMsg("Please fill out all required fields.");
      return;
    }

    setSubmitting(true);

    const studentId = `stu_${Date.now()}`;
    const activeMasjid = settings.masjidName.trim() || DEFAULT_SETTINGS.masjidName;
    const activeCourse = settings.courseName.trim() || DEFAULT_SETTINGS.courseName;

    const { error } = await supabase.from("students").upsert(
      {
        id: studentId,
        full_name: fullName.trim(),
        father_name: fatherName.trim(),
        phone: cleanPhone,
        address: address.trim(),
        masjid_name: activeMasjid,
        course_name: activeCourse,
        marks: null,
        total_marks: settings.totalMarks,
        test_completed: false,
      },
      { onConflict: "phone" }
    );

    setSubmitting(false);

    if (error) {
      setErrorMsg("Could not save student record. Please try again.");
      return;
    }

    sessionStorage.setItem("current_student_phone", cleanPhone);
    router.push("/test");
  };

  return (
    <main className="min-h-screen bg-[#f3f6fc] py-10 px-4 flex items-center justify-center">
      <div className="w-full max-w-xl mx-auto bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-[#153c75] text-white p-7">
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">
            {settings.masjidName} • {settings.courseName}
          </p>
          <h1 className="text-2xl font-bold mt-1">{settings.heading}</h1>
          <p className="text-blue-100 text-xs mt-2">
            Total Marks: {settings.totalMarks} | Passing Marks: {settings.passingMarks}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-7 space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          <div>
            <label
              htmlFor="fullName"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter student full name"
              required
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition"
            />
          </div>

          <div>
            <label
              htmlFor="fatherName"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Father Name
            </label>
            <input
              id="fatherName"
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Enter father name"
              required
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition"
            />
          </div>

          <div>
            <label
              htmlFor="phone"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              required
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition"
            />
          </div>

          <div>
            <label
              htmlFor="address"
              className="block text-sm font-semibold text-slate-700 mb-1"
            >
              Address
            </label>
            <textarea
              id="address"
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter complete address"
              required
              className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white resize-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#174b91] hover:bg-[#10376e] disabled:opacity-60 text-white font-semibold py-3 rounded-lg transition shadow-md cursor-pointer"
          >
            {submitting ? "Saving..." : "Start Test"}
          </button>
        </form>
      </div>
    </main>
  );
}
