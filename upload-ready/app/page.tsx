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
      const { data, error } = await supabase
        .from("exam_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (!error && data) {
        setSettings({
          masjidName: data.masjid_name?.trim() || DEFAULT_SETTINGS.masjidName,
          courseName: data.course_name?.trim() || DEFAULT_SETTINGS.courseName,
          heading: data.heading?.trim() || DEFAULT_SETTINGS.heading,
          totalMarks: Number(data.total_marks) || DEFAULT_SETTINGS.totalMarks,
          passingMarks:
            data.passing_marks !== null && data.passing_marks !== undefined
              ? Number(data.passing_marks)
              : DEFAULT_SETTINGS.passingMarks,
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

    try {
      const activeMasjid = settings.masjidName.trim() || DEFAULT_SETTINGS.masjidName;
      const activeCourse = settings.courseName.trim() || DEFAULT_SETTINGS.courseName;

      const { data: existingStudent, error: findError } = await supabase
        .from("students")
        .select("id")
        .eq("phone", cleanPhone)
        .maybeSingle();

      if (findError) {
        setErrorMsg(`Database lookup failed: ${findError.message}`);
        setSubmitting(false);
        return;
      }

      if (existingStudent?.id) {
        const { error: updateError } = await supabase
          .from("students")
          .update({
            full_name: cleanName,
            father_name: cleanFather,
            address: cleanAddress,
            masjid_name: activeMasjid,
            course_name: activeCourse,
            marks: null,
            total_marks: settings.totalMarks,
            test_completed: false,
          })
          .eq("id", existingStudent.id);

        if (updateError) {
          setErrorMsg(`Could not update student record: ${updateError.message}`);
          setSubmitting(false);
          return;
        }
      } else {
        const studentId = `stu_${Date.now()}`;
        const { error: insertError } = await supabase.from("students").insert({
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
        });

        if (insertError) {
          setErrorMsg(`Could not save student record: ${insertError.message}`);
          setSubmitting(false);
          return;
        }
      }

      sessionStorage.setItem("current_student_phone", cleanPhone);
      router.push("/test");
    } catch {
      setErrorMsg("Network or unexpected error occurred. Please try again.");
      setSubmitting(false);
    }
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

        <form onSubmit={handleSubmit} noValidate>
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
