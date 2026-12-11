"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

interface MCQQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
}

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

const DEFAULT_QUESTIONS: MCQQuestion[] = [
  {
    id: "q1",
    question: "Quran-e-Pak mein kul kitni suratein hain?",
    options: ["110", "112", "114", "116"],
    correctIndex: 2,
  },
  {
    id: "q2",
    question: "Farz namazein rozana kitni hain?",
    options: ["3", "4", "5", "6"],
    correctIndex: 2,
  },
  {
    id: "q3",
    question: "Islam ke buniyadi arkan kitne hain?",
    options: ["4", "5", "6", "7"],
    correctIndex: 1,
  },
];

export default function TestPage() {
  const router = useRouter();

  const [phone, setPhone] = useState<string>("");
  const [studentName, setStudentName] = useState<string>("");
  const [settings, setSettings] = useState<ExamSettings>(DEFAULT_SETTINGS);
  const [questions, setQuestions] = useState<MCQQuestion[]>(DEFAULT_QUESTIONS);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>("");

  useEffect(() => {
    async function initTest() {
      const savedPhone = sessionStorage.getItem("current_student_phone") || "";
      if (!savedPhone) {
        router.replace("/");
        return;
      }
      setPhone(savedPhone);

      const { data: studentData } = await supabase
        .from("students")
        .select("*")
        .eq("phone", savedPhone)
        .maybeSingle();

      if (!studentData) {
        router.replace("/");
        return;
      }

      if (studentData.test_completed) {
        router.replace("/result");
        return;
      }

      setStudentName(studentData.full_name || "");

      const { data: dbSettings } = await supabase
        .from("exam_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (dbSettings) {
        setSettings({
          masjidName: dbSettings.masjid_name || DEFAULT_SETTINGS.masjidName,
          courseName: dbSettings.course_name || DEFAULT_SETTINGS.courseName,
          heading: dbSettings.heading || DEFAULT_SETTINGS.heading,
          totalMarks: Number(dbSettings.total_marks) || DEFAULT_SETTINGS.totalMarks,
          passingMarks: Number(dbSettings.passing_marks) ?? DEFAULT_SETTINGS.passingMarks,
        });
      }

      const { data: dbQuestions } = await supabase.from("questions").select("*");
      if (Array.isArray(dbQuestions) && dbQuestions.length > 0) {
        setQuestions(
          dbQuestions.map((q) => ({
            id: q.id,
            question: q.question,
            options: Array.isArray(q.options)
              ? q.options.map((o: unknown) => String(o))
              : ["", "", "", ""],
            correctIndex: Number(q.correct_index) || 0,
          }))
        );
      }

      setLoading(false);
    }

    initTest();
  }, [router]);

  const handleSelectOption = (qId: string, optionIdx: number) => {
    setAnswers((prev) => ({ ...prev, [qId]: optionIdx }));
  };

  const handleSubmitTest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (questions.length > 0 && Object.keys(answers).length < questions.length) {
      setErrorMsg("Please answer all questions before submitting.");
      return;
    }

    setErrorMsg("");
    setSubmitting(true);

    let correctCount = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctIndex) {
        correctCount += 1;
      }
    }

    const outOf = settings.totalMarks || 10;
    const obtainedMarks =
      questions.length > 0
        ? Math.round((correctCount / questions.length) * outOf)
        : 0;

    const { error } = await supabase
      .from("students")
      .update({
        marks: obtainedMarks,
        total_marks: outOf,
        test_completed: true,
      })
      .eq("phone", phone);

    setSubmitting(false);

    if (error) {
      setErrorMsg("Could not submit test result. Please try again.");
      return;
    }

    router.push("/result");
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f3f6fc] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 px-6 py-4 text-sm font-medium text-slate-600 shadow-sm">
          Loading test questions...
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f3f6fc] py-8 px-4">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        <div className="bg-[#153c75] text-white p-6 sm:p-7">
          <p className="text-blue-200 text-xs font-semibold uppercase tracking-wider">
            {settings.masjidName} • {settings.courseName}
          </p>
          <h1 className="text-2xl font-bold mt-1">{settings.heading}</h1>
          <p className="text-blue-100 text-xs mt-2">
            Student: <strong>{studentName}</strong> | Total Marks: {settings.totalMarks} | Passing Marks: {settings.passingMarks}
          </p>
        </div>

        <form onSubmit={handleSubmitTest} className="p-6 sm:p-7 space-y-6">
          {errorMsg && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {errorMsg}
            </div>
          )}

          {questions.map((q, index) => (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5"
            >
              <p className="font-semibold text-slate-900 text-sm sm:text-base mb-3">
                {index + 1}. {q.question}
              </p>

              <div className="space-y-2">
                {q.options.map((opt, optIdx) => {
                  const isSelected = answers[q.id] === optIdx;
                  return (
                    <label
                      key={optIdx}
                      className={`flex items-center gap-3 rounded-lg border px-4 py-2.5 text-sm cursor-pointer transition ${
                        isSelected
                          ? "border-[#174b91] bg-blue-50 text-[#102b55] font-semibold"
                          : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name={`q_${q.id}`}
                        checked={isSelected}
                        onChange={() => handleSelectOption(q.id, optIdx)}
                        className="accent-[#174b91]"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#174b91] hover:bg-[#10376e] disabled:opacity-60 text-white font-semibold py-3.5 rounded-lg transition shadow-md"
          >
            {submitting ? "Submitting Test..." : "Submit Test & View Result"}
          </button>
        </form>
      </div>
    </main>
  );
}