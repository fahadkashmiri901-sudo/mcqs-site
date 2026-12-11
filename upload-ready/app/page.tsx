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
  heading: "Student Sign Up",
  totalMarks: 10,
  passingMarks: 5,
};

export default function StudentSignUpPage() {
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

    const cleanName = fullName.trim();
    const cleanFather = fatherName.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (!cleanName || !cleanFather || !cleanPhone || !cleanAddress) {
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
        full_name: cleanName,
        father_name: cleanFather,
        phone: cleanPhone,
        address: cleanAddress,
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
      setErrorMsg(`Could not save student record: ${error.message}`);
      return;
    }

    sessionStorage.setItem("current_student_phone", cleanPhone);
    router.push("/test");
  };

  return (
    <main className="page-shell">
      <div className="assessment-card">
        <div>
          <p className="course-badge">
            {settings.masjidName} • {settings.courseName}
          </p>
          <h1 className="assessment-title">{settings.heading}</h1>
          <p className="meta-row">
            Total Marks: {settings.totalMarks} | Passing Marks: {settings.passingMarks}
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {errorMsg && <div className="error-box">{errorMsg}</div>}

          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter student full name"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Father Name</label>
            <input
              type="text"
              value={fatherName}
              onChange={(e) => setFatherName(e.target.value)}
              placeholder="Enter father name"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03XX-XXXXXXX"
              required
              className="form-input"
            />
          </div>

          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Enter complete address"
              required
              className="form-textarea"
            />
          </div>

          <button type="submit" disabled={submitting} className="submit-btn">
            {submitting ? "Signing up..." : "Sign Up & Start Test"}
          </button>
        </form>
      </div>
    </main>
  );
}
