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
    <main className="page-shell">
      <section className="assessment-card">
        <div className="course-badge">
          {settings.masjidName} • {settings.courseName}
        </div>
        <h1 className="assessment-title">{settings.heading}</h1>
        <p className="meta-row">
          Total Marks: {settings.totalMarks} | Passing Marks: {settings.passingMarks}
        </p>

        <form onSubmit={handleSubmit}>
          {errorMsg && <div className="error-box">{errorMsg}</div>}

          <div className="form-group">
            <label htmlFor="fullName" className="form-label">
              Full Name
            </label>
            <input
              id="fullName"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter student full name"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="fatherName" className="form-label">
              Father Name
            </label>
            <input
              id="fatherName"
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Enter father name"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="phone" className="form-label">
              Phone Number
            </label>
            <input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="address" className="form-label">
              Address
            </label>
            <textarea
              id="address"
              rows={3}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter complete address"
              required
              className="form-textarea"
            />
          </div>

          <button type="submit" disabled={submitting} className="submit-btn">
            {submitting ? "Saving..." : "Start Test"}
          </button>
        </form>
      </section>
    </main>
  );
}
