"use client";

import React, { useEffect, useState } from "react";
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

interface StudentRecord {
  id: string;
  fullName: string;
  fatherName: string;
  phone: string;
  address: string;
  masjidName?: string;
  courseName: string;
  marks: number | null;
  totalMarks: number | null;
  testCompleted: boolean;
}

const DEFAULT_ADMIN_USER = "admin";
const DEFAULT_ADMIN_PASS = "admin123";
const AUTH_SESSION_KEY = "exam_admin_authenticated";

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

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authChecked, setAuthChecked] = useState<boolean>(false);

  const [loginUser, setLoginUser] = useState<string>("");
  const [loginPass, setLoginPass] = useState<string>("");
  const [loginError, setLoginError] = useState<string>("");

  const [activeTab, setActiveTab] = useState<"records" | "settings" | "mcqs">(
    "records"
  );

  const [settings, setSettings] = useState<ExamSettings>(DEFAULT_SETTINGS);
  const [questions, setQuestions] = useState<MCQQuestion[]>(DEFAULT_QUESTIONS);
  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [hasLoaded, setHasLoaded] = useState<boolean>(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [qText, setQText] = useState<string>("");
  const [opt0, setOpt0] = useState<string>("");
  const [opt1, setOpt1] = useState<string>("");
  const [opt2, setOpt2] = useState<string>("");
  const [opt3, setOpt3] = useState<string>("");
  const [correctIndex, setCorrectIndex] = useState<number>(0);

  const [statusBanner, setStatusBanner] = useState<string>("");

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(""), 2400);
  };

  useEffect(() => {
    try {
      const authed = sessionStorage.getItem(AUTH_SESSION_KEY) === "true";
      setIsAuthenticated(authed);
    } catch {
      setIsAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    let cancelled = false;
    setHasLoaded(false);

    async function loadFromDatabase() {
      let nextSettings = DEFAULT_SETTINGS;
      let nextQuestions = DEFAULT_QUESTIONS;
      let nextStudents: StudentRecord[] = [];

      try {
        const localSettings = localStorage.getItem("exam_settings");
        if (localSettings) {
          const parsed = JSON.parse(localSettings);
          nextSettings = {
            masjidName: parsed.masjidName ?? DEFAULT_SETTINGS.masjidName,
            courseName: parsed.courseName ?? DEFAULT_SETTINGS.courseName,
            heading: parsed.heading ?? DEFAULT_SETTINGS.heading,
            totalMarks: Number(parsed.totalMarks) || DEFAULT_SETTINGS.totalMarks,
            passingMarks:
              Number(parsed.passingMarks) ?? DEFAULT_SETTINGS.passingMarks,
          };
        }

        const localQuestions = localStorage.getItem("exam_questions");
        if (localQuestions) {
          const parsedQ = JSON.parse(localQuestions);
          if (Array.isArray(parsedQ) && parsedQ.length > 0) {
            nextQuestions = parsedQ;
          }
        }

        const localStudents = localStorage.getItem("exam_students");
        if (localStudents) {
          const parsedS = JSON.parse(localStudents);
          if (Array.isArray(parsedS)) {
            nextStudents = parsedS;
          }
        }
      } catch {
        // Ignore local parse errors
      }

      const { data: dbSettings } = await supabase
        .from("exam_settings")
        .select("*")
        .eq("id", "default")
        .maybeSingle();

      if (dbSettings) {
        nextSettings = {
          masjidName: dbSettings.masjid_name ?? DEFAULT_SETTINGS.masjidName,
          courseName: dbSettings.course_name ?? DEFAULT_SETTINGS.courseName,
          heading: dbSettings.heading ?? DEFAULT_SETTINGS.heading,
          totalMarks:
            Number(dbSettings.total_marks) || DEFAULT_SETTINGS.totalMarks,
          passingMarks:
            Number(dbSettings.passing_marks) ?? DEFAULT_SETTINGS.passingMarks,
        };
      }

      const { data: dbQuestions } = await supabase
        .from("questions")
        .select("*");

      if (Array.isArray(dbQuestions) && dbQuestions.length > 0) {
        nextQuestions = dbQuestions.map((q) => ({
          id: q.id,
          question: q.question,
          options: Array.isArray(q.options)
            ? q.options.map((o: unknown) => String(o))
            : ["", "", "", ""],
          correctIndex: Number(q.correct_index) || 0,
        }));
      }

      const { data: dbStudents } = await supabase
        .from("students")
        .select("*")
        .order("created_at", { ascending: true });

      if (Array.isArray(dbStudents)) {
        nextStudents = dbStudents.map((s) => ({
          id: s.id,
          fullName: s.full_name,
          fatherName: s.father_name,
          phone: s.phone,
          address: s.address,
          masjidName: s.masjid_name ?? "",
          courseName: s.course_name ?? "",
          marks: s.marks,
          totalMarks: s.total_marks,
          testCompleted: Boolean(s.test_completed),
        }));
      }

      if (!cancelled) {
        setSettings(nextSettings);
        setQuestions(nextQuestions);
        setStudents(nextStudents);
        setHasLoaded(true);
      }
    }

    loadFromDatabase();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!hasLoaded || !isAuthenticated) return;

    const cleanTotal = Math.max(1, Number(settings.totalMarks) || 1);
    const cleanPassing = Math.min(
      cleanTotal,
      Math.max(0, Number(settings.passingMarks) || 0)
    );

    const payload: ExamSettings = {
      masjidName: settings.masjidName ?? "",
      courseName: settings.courseName ?? "",
      heading: settings.heading ?? "",
      totalMarks: cleanTotal,
      passingMarks: cleanPassing,
    };

    localStorage.setItem("exam_settings", JSON.stringify(payload));

    supabase
      .from("exam_settings")
      .upsert({
        id: "default",
        masjid_name: payload.masjidName,
        course_name: payload.courseName,
        heading: payload.heading,
        total_marks: payload.totalMarks,
        passing_marks: payload.passingMarks,
      })
      .then();
  }, [settings, hasLoaded, isAuthenticated]);

  const syncQuestionsToDb = async (nextList: MCQQuestion[]) => {
    localStorage.setItem("exam_questions", JSON.stringify(nextList));
    if (nextList.length > 0) {
      await supabase.from("questions").upsert(
        nextList.map((q) => ({
          id: q.id,
          question: q.question,
          options: q.options,
          correct_index: q.correctIndex,
        }))
      );
    }
  };

  const handleLoginSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      loginUser.trim() === DEFAULT_ADMIN_USER &&
      loginPass.trim() === DEFAULT_ADMIN_PASS
    ) {
      sessionStorage.setItem(AUTH_SESSION_KEY, "true");
      setIsAuthenticated(true);
      setLoginError("");
      setLoginUser("");
      setLoginPass("");
      return;
    }
    setLoginError("Invalid admin username or password.");
  };

  const handleLogout = () => {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    setIsAuthenticated(false);
    setHasLoaded(false);
  };

  const resetMcqForm = () => {
    setEditingId(null);
    setQText("");
    setOpt0("");
    setOpt1("");
    setOpt2("");
    setOpt3("");
    setCorrectIndex(0);
  };

  const handleSaveQuestion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (
      !qText.trim() ||
      !opt0.trim() ||
      !opt1.trim() ||
      !opt2.trim() ||
      !opt3.trim()
    ) {
      notify("Please enter the question and all 4 options.");
      return;
    }

    const formattedOptions = [
      opt0.trim(),
      opt1.trim(),
      opt2.trim(),
      opt3.trim(),
    ];

    if (editingId) {
      const updated = questions.map((q) =>
        q.id === editingId
          ? {
              ...q,
              question: qText.trim(),
              options: formattedOptions,
              correctIndex,
            }
          : q
      );
      setQuestions(updated);
      await syncQuestionsToDb(updated);
      resetMcqForm();
      notify("Question updated in database.");
      return;
    }

    const newQ: MCQQuestion = {
      id: `q_${Date.now()}`,
      question: qText.trim(),
      options: formattedOptions,
      correctIndex,
    };

    const updated = [...questions, newQ];
    setQuestions(updated);
    await syncQuestionsToDb(updated);
    resetMcqForm();
    notify("MCQ added to database.");
  };

  const handleEditQuestion = (q: MCQQuestion) => {
    setEditingId(q.id);
    setQText(q.question ?? "");
    setOpt0(q.options?.[0] ?? "");
    setOpt1(q.options?.[1] ?? "");
    setOpt2(q.options?.[2] ?? "");
    setOpt3(q.options?.[3] ?? "");
    setCorrectIndex(typeof q.correctIndex === "number" ? q.correctIndex : 0);
  };

  const handleDeleteQuestion = async (id: string) => {
    const updated = questions.filter((q) => q.id !== id);
    setQuestions(updated);
    localStorage.setItem("exam_questions", JSON.stringify(updated));
    await supabase.from("questions").delete().eq("id", id);
    if (editingId === id) resetMcqForm();
    notify("Question deleted from database.");
  };

  const handleDeleteStudent = async (phone: string) => {
    const nextStudents = students.filter((s) => s.phone !== phone);
    setStudents(nextStudents);
    localStorage.setItem("exam_students", JSON.stringify(nextStudents));
    await supabase.from("students").delete().eq("phone", phone);
    notify("Student record deleted.");
  };

  if (!authChecked) {
    return (
      <main className="min-h-screen bg-[#f3f6fc] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 px-6 py-4 text-sm font-medium text-slate-600 shadow-sm">
          Checking session...
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[#f3f6fc]">
        <header className="bg-[#102b55] text-white px-5 sm:px-10 py-5">
          <div className="max-w-6xl mx-auto flex justify-between items-center gap-3">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-wide">
                EXAM PORTAL
              </h1>
              <p className="text-blue-200 text-xs mt-1">
                Administrator Sign In
              </p>
            </div>
            <a
              href="/"
              className="text-xs sm:text-sm bg-[#174b91] hover:bg-[#1e5cb0] px-4 py-2 rounded-lg font-medium transition"
            >
              Student Form Link
            </a>
          </div>
        </header>

        <section className="max-w-6xl mx-auto px-4 py-12 sm:py-16">
          <div className="max-w-md mx-auto bg-white rounded-2xl overflow-hidden shadow-xl border border-slate-200">
            <div className="bg-[#153c75] text-white p-7">
              <p className="text-blue-200 text-xs font-semibold tracking-widest uppercase">
                Restricted Access
              </p>
              <h2 className="text-2xl font-bold mt-2">Admin Login</h2>
              <p className="text-blue-100 text-xs sm:text-sm mt-2 leading-relaxed">
                Sign in with your administrator credentials to manage students,
                masjid & course settings, and MCQs.
              </p>
            </div>

            <div className="p-7">
              {loginError && (
                <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {loginError}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Admin Username
                  </label>
                  <input
                    type="text"
                    value={loginUser}
                    onChange={(e) => {
                      setLoginUser(e.target.value);
                      if (loginError) setLoginError("");
                    }}
                    placeholder="Enter username"
                    required
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={loginPass}
                    onChange={(e) => {
                      setLoginPass(e.target.value);
                      if (loginError) setLoginError("");
                    }}
                    placeholder="Enter password"
                    required
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white transition"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-[#174b91] hover:bg-[#10376e] text-white font-semibold py-3.5 rounded-lg transition-colors shadow-md"
                >
                  Login to Admin Panel
                </button>
              </form>
            </div>
          </div>
        </section>
      </main>
    );
  }

  if (!hasLoaded) {
    return (
      <main className="min-h-screen bg-[#f3f6fc] flex items-center justify-center p-6">
        <div className="bg-white rounded-xl border border-slate-200 px-6 py-4 text-sm font-medium text-slate-600 shadow-sm">
          Loading database records...
        </div>
      </main>
    );
  }

  const activeMasjidLabel =
    settings.masjidName && settings.masjidName.trim()
      ? settings.masjidName.trim()
      : DEFAULT_SETTINGS.masjidName;

  const activeCourseLabel =
    settings.courseName && settings.courseName.trim()
      ? settings.courseName.trim()
      : DEFAULT_SETTINGS.courseName;

  return (
    <main className="min-h-screen bg-[#f3f6fc]">
      <header className="bg-[#102b55] text-white px-5 sm:px-10 py-5">
        <div className="max-w-6xl mx-auto flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-wide">
              EXAM PORTAL — ADMIN
            </h1>
            <p className="text-blue-200 text-xs mt-1">
              Masjid: {activeMasjidLabel} | Course: {activeCourseLabel} | Total
              Marks: {settings.totalMarks ?? DEFAULT_SETTINGS.totalMarks} | Pass
              Marks: {settings.passingMarks ?? DEFAULT_SETTINGS.passingMarks}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="text-xs sm:text-sm bg-[#174b91] hover:bg-[#1e5cb0] px-4 py-2 rounded-lg font-medium transition"
            >
              Student Form Link
            </a>
            <button
              type="button"
              onClick={handleLogout}
              className="text-xs sm:text-sm bg-white/10 hover:bg-white/20 px-4 py-2 rounded-lg font-medium transition"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      <section className="max-w-6xl mx-auto px-4 py-8">
        {statusBanner && (
          <div className="mb-6 rounded-xl border border-blue-200 bg-white px-4 py-3 text-sm text-[#153c75] font-medium shadow-sm">
            {statusBanner}
          </div>
        )}

        <div className="flex flex-wrap gap-2 mb-6">
          <button
            type="button"
            onClick={() => setActiveTab("records")}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeTab === "records"
                ? "bg-[#174b91] text-white shadow"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Students Record ({students.length})
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("settings")}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeTab === "settings"
                ? "bg-[#174b91] text-white shadow"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            Masjid, Course & Marks
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("mcqs")}
            className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition ${
              activeTab === "mcqs"
                ? "bg-[#174b91] text-white shadow"
                : "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            MCQs Questions ({questions.length})
          </button>
        </div>

        {activeTab === "records" && (
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
            <div className="flex flex-wrap justify-between items-center gap-2 pb-5 mb-6 border-b border-slate-200">
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Students & Results Record
                </h2>
                <p className="text-slate-500 text-sm mt-1">
                  Shows all registered students and their saved masjid and course
                  even after later edits.
                </p>
              </div>
              <span className="text-xs font-semibold bg-blue-50 text-[#174b91] px-3 py-1.5 rounded-full">
                Pass Mark: {settings.passingMarks} / {settings.totalMarks}
              </span>
            </div>

            {students.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-sm">
                No student records found yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-slate-700">
                      <th className="py-3 px-3 font-semibold">#</th>
                      <th className="py-3 px-3 font-semibold">Name</th>
                      <th className="py-3 px-3 font-semibold">Father Name</th>
                      <th className="py-3 px-3 font-semibold">Phone</th>
                      <th className="py-3 px-3 font-semibold">Address</th>
                      <th className="py-3 px-3 font-semibold">Masjid</th>
                      <th className="py-3 px-3 font-semibold">Course</th>
                      <th className="py-3 px-3 font-semibold">Marks</th>
                      <th className="py-3 px-3 font-semibold">Status</th>
                      <th className="py-3 px-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students.map((s, idx) => {
                      const obtained = s.marks ?? 0;
                      const outOf = s.totalMarks ?? settings.totalMarks;
                      const isPassed =
                        s.testCompleted && obtained >= settings.passingMarks;

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80">
                          <td className="py-3 px-3 text-slate-500">
                            {idx + 1}
                          </td>
                          <td className="py-3 px-3 font-semibold text-slate-900">
                            {s.fullName}
                          </td>
                          <td className="py-3 px-3 text-slate-700">
                            {s.fatherName}
                          </td>
                          <td className="py-3 px-3 text-slate-700 font-medium tabular-nums">
                            {s.phone}
                          </td>
                          <td className="py-3 px-3 text-slate-600 max-w-[180px] truncate">
                            {s.address}
                          </td>
                          <td className="py-3 px-3 text-slate-700 font-medium">
                            {s.masjidName && s.masjidName.trim()
                              ? s.masjidName
                              : "—"}
                          </td>
                          <td className="py-3 px-3">
                            <span className="inline-block bg-blue-50 text-[#153c75] font-medium px-2.5 py-1 rounded-md text-xs">
                              {s.courseName || "—"}
                            </span>
                          </td>
                          <td className="py-3 px-3 font-bold text-slate-900 tabular-nums">
                            {s.testCompleted ? `${obtained} / ${outOf}` : "—"}
                          </td>
                          <td className="py-3 px-3">
                            {!s.testCompleted ? (
                              <span className="inline-block text-xs font-semibold bg-amber-50 text-amber-700 px-2.5 py-1 rounded-full">
                                Pending
                              </span>
                            ) : isPassed ? (
                              <span className="inline-block text-xs font-semibold bg-emerald-50 text-emerald-700 px-2.5 py-1 rounded-full">
                                Pass
                              </span>
                            ) : (
                              <span className="inline-block text-xs font-semibold bg-rose-50 text-rose-700 px-2.5 py-1 rounded-full">
                                Fail
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <button
                              type="button"
                              onClick={() => handleDeleteStudent(s.phone)}
                              className="text-xs text-rose-600 hover:underline font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {activeTab === "settings" && (
          <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8 max-w-2xl">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-1">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                Masjid, Course, Heading & Marks Settings
              </h2>
              <span className="text-xs font-semibold bg-emerald-50 text-emerald-700 px-3 py-1 rounded-full">
                Auto-Saved to DB
              </span>
            </div>
            <p className="text-slate-500 text-sm mt-1 mb-6">
              Changes are saved automatically. Older student records stay
              unchanged.
            </p>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Masjid Name
                </label>
                <input
                  type="text"
                  value={settings.masjidName ?? ""}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      masjidName: e.target.value,
                    }))
                  }
                  placeholder="Enter masjid name"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Course Name
                </label>
                <input
                  type="text"
                  value={settings.courseName ?? ""}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      courseName: e.target.value,
                    }))
                  }
                  placeholder="Enter course name"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-slate-700 mb-2">
                  Test Heading
                </label>
                <input
                  type="text"
                  value={settings.heading ?? ""}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      heading: e.target.value,
                    }))
                  }
                  placeholder="Enter test heading"
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Total Marks
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={settings.totalMarks ?? 1}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        totalMarks: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-2">
                    Passing Marks
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={settings.totalMarks ?? 1}
                    value={settings.passingMarks ?? 0}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        passingMarks: Number(e.target.value),
                      }))
                    }
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "mcqs" && (
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
              <h2 className="text-xl font-bold text-slate-900 mb-1">
                {editingId ? "Edit MCQ Question" : "Add New MCQ"}
              </h2>
              <p className="text-slate-500 text-sm mb-5">
                {editingId
                  ? "Update the question, options, or correct answer below."
                  : "Create questions and select the right answer."}
              </p>

              <form onSubmit={handleSaveQuestion} className="space-y-4">
                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Question
                  </label>
                  <textarea
                    rows={2}
                    value={qText ?? ""}
                    onChange={(e) => setQText(e.target.value)}
                    placeholder="Enter question text..."
                    required
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white resize-none"
                  />
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  {[
                    { label: "Option A", val: opt0 ?? "", set: setOpt0 },
                    { label: "Option B", val: opt1 ?? "", set: setOpt1 },
                    { label: "Option C", val: opt2 ?? "", set: setOpt2 },
                    { label: "Option D", val: opt3 ?? "", set: setOpt3 },
                  ].map((item) => (
                    <div key={item.label}>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {item.label}
                      </label>
                      <input
                        type="text"
                        value={item.val}
                        onChange={(e) => item.set(e.target.value)}
                        placeholder={item.label}
                        required
                        className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                      />
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                    Correct Answer
                  </label>
                  <select
                    value={correctIndex ?? 0}
                    onChange={(e) => setCorrectIndex(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:bg-white"
                  >
                    <option value={0}>Option A</option>
                    <option value={1}>Option B</option>
                    <option value={2}>Option C</option>
                    <option value={3}>Option D</option>
                  </select>
                </div>

                <div className="flex gap-3">
                  <button
                    type="submit"
                    className="flex-1 bg-[#174b91] hover:bg-[#10376e] text-white font-semibold py-3 rounded-lg transition-colors shadow-md"
                  >
                    {editingId ? "Update Question" : "Add Question"}
                  </button>

                  {editingId && (
                    <button
                      type="button"
                      onClick={resetMcqForm}
                      className="px-4 py-3 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>

            <div className="bg-white rounded-2xl shadow-lg border border-slate-200 p-6 sm:p-8">
              <h2 className="text-xl font-bold text-slate-900 mb-4">
                Active Questions ({questions.length})
              </h2>

              <div className="space-y-3 max-h-[520px] overflow-y-auto pr-1">
                {questions.map((q, i) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                  >
                    <div className="flex justify-between items-start gap-2">
                      <p className="font-semibold text-sm text-slate-900">
                        {i + 1}. {q.question}
                      </p>
                      <div className="flex items-center gap-3 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditQuestion(q)}
                          className="text-xs text-[#174b91] hover:underline font-medium"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="text-xs text-rose-600 hover:underline font-medium"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600">
                      {q.options.map((op, idx) => (
                        <li
                          key={idx}
                          className={
                            idx === q.correctIndex
                              ? "font-semibold text-emerald-700"
                              : ""
                          }
                        >
                          • {op} {idx === q.correctIndex ? "(Correct)" : ""}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}