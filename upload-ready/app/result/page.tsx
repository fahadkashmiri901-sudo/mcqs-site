"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

interface StudentResult {
  fullName: string;
  fatherName: string;
  phone: string;
  masjidName: string;
  courseName: string;
  marks: number;
  totalMarks: number;
  testCompleted: boolean;
}

export default function ResultPage() {
  const [result, setResult] = useState<StudentResult | null>(null);
  const [passingMarks, setPassingMarks] = useState<number>(5);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    async function loadResult() {
      const savedPhone = sessionStorage.getItem("current_student_phone") || "";

      const { data: dbSettings } = await supabase
        .from("exam_settings")
        .select("passing_marks, total_marks")
        .eq("id", "default")
        .maybeSingle();

      if (dbSettings && typeof dbSettings.passing_marks === "number") {
        setPassingMarks(dbSettings.passing_marks);
      }

      if (savedPhone) {
        const { data: student } = await supabase
          .from("students")
          .select("*")
          .eq("phone", savedPhone)
          .maybeSingle();

        if (student) {
          setResult({
            fullName: student.full_name,
            fatherName: student.father_name,
            phone: student.phone,
            masjidName: student.masjid_name || "—",
            courseName: student.course_name || "—",
            marks: Number(student.marks ?? 0),
            totalMarks: Number(student.total_marks ?? dbSettings?.total_marks ?? 10),
            testCompleted: Boolean(student.test_completed),
          });
        }
      }

      setLoading(false);
    }

    loadResult();
  }, []);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f6fc] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 px-6 py-4 text-sm font-medium text-slate-600 shadow-sm">
          Loading result...
        </div>
      </main>
    );
  }

  const isPassed = Boolean(result?.testCompleted && result.marks >= passingMarks);

  return (
    <main className="min-h-screen bg-[#f3f6fc] py-10 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-[#153c75] text-white p-7">
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">
            Exam Result Card
          </p>
          <h1 className="text-2xl font-bold mt-1">Assessment Result</h1>
        </div>

        <div className="p-7">
          {!result ? (
            <div className="text-center py-6 space-y-4">
              <p className="text-slate-600 text-sm">
                No recent result found. Please register and complete the test first.
              </p>
              <a
                href="/"
                className="inline-block bg-[#174b91] hover:bg-[#10376e] text-white text-sm font-semibold px-5 py-2.5 rounded-lg"
              >
                Go to Registration Form
              </a>
            </div>
          ) : (
            <div className="space-y-4 text-sm">
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Student Name</span>
                <span className="font-semibold text-slate-900">{result.fullName}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Father Name</span>
                <span className="font-medium text-slate-800">{result.fatherName}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Phone</span>
                <span className="font-medium text-slate-800">{result.phone}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Masjid & Course</span>
                <span className="font-medium text-slate-800">
                  {result.masjidName} • {result.courseName}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-slate-100">
                <span className="text-slate-500">Obtained Marks</span>
                <span className="font-bold text-lg text-slate-900">
                  {result.marks} / {result.totalMarks}
                </span>
              </div>
              <div className="flex justify-between items-center py-2">
                <span className="text-slate-500">Status</span>
                {isPassed ? (
                  <span className="bg-emerald-50 text-emerald-700 font-semibold px-3 py-1 rounded-full text-xs">
                    Passed (Pass Mark: {passingMarks})
                  </span>
                ) : (
                  <span className="bg-rose-50 text-rose-700 font-semibold px-3 py-1 rounded-full text-xs">
                    Needs Improvement (Pass Mark: {passingMarks})
                  </span>
                )}
              </div>

              <div className="pt-4 flex gap-3">
                <a
                  href="/"
                  className="flex-1 text-center bg-[#174b91] hover:bg-[#10376e] text-white font-semibold py-2.5 rounded-lg transition"
                >
                  Back to Form
                </a>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}