import React, { useEffect, useState } from "react";
import { api, post, put } from "./api";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  FileText,
  Sparkles,
  LogOut,
  Users,
  Bookmark,
  Search,
  ArrowRight,
} from "lucide-react";

const empty = { name: "", email: "", password: "", role: "student" };

export default function App() {
  const [user, setUser] = useState(() => {
    const savedToken = localStorage.getItem("sb_token");
    const savedUser = localStorage.getItem("sb_user");
    if (!savedToken || !savedUser) return null;
    try {
      return JSON.parse(savedUser);
    } catch {
      return null;
    }
  });

  const [auth, setAuth] = useState("login");
  const [form, setForm] = useState(empty);
  const [page, setPage] = useState("dashboard");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const changePage = (nextPage) => {
    if (nextPage !== page) {
      setData(null);
      setError("");
      setNotice("");
      setPage(nextPage);
    }
  };

  const logout = () => {
    localStorage.removeItem("sb_token");
    localStorage.removeItem("sb_user");
    setUser(null);
    setData(null);
    setError("");
    setNotice("");
  };

  const load = async () => {
    if (!user) return;
    try {
      setError("");
      if (page === "dashboard") {
        if (user.role === "admin") {
          setData(await api("/admin/overview"));
        } else {
          setData({
            me: await api("/me"),
            apps: await api("/applications"),
          });
        }
      } else if (page === "internships") {
        setData(await api("/internships"));
      } else if (page === "applications") {
        setData(await api("/applications"));
      } else if (page === "saved") {
        setData(await api("/saved"));
      } else if (page === "admin") {
        setData({
          overview: await api("/admin/overview"),
          users: await api("/admin/users"),
        });
      }
    } catch (e) {
      if (
        e.message.includes("401") ||
        e.message.toLowerCase().includes("token") ||
        e.message.toLowerCase().includes("authorization")
      ) {
        logout();
        setError("Session expired. Please sign in again.");
      } else {
        setError(e.message);
      }
    }
  };

  useEffect(() => {
    if (user) load();
  }, [page, user?.id]);

  const act = async (fn) => {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await fn();
      if (typeof r === "string") setNotice(r);
      await load();
    } catch (e) {
      if (
        e.message.includes("401") ||
        e.message.toLowerCase().includes("token")
      ) {
        logout();
        setError("Session expired. Please sign in again.");
      } else {
        setError(e.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const login = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const d = await post(
        auth === "login" ? "/auth/login" : "/auth/register",
        form
      );
      const token = d.token || d.access_token;
      if (!token) {
        throw new Error(
          "Login token not received from backend. Please check server response."
        );
      }
      localStorage.setItem("sb_token", token);
      localStorage.setItem("sb_user", JSON.stringify(d.user));
      setUser(d.user);
      setData(null);
      setPage("dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const nav = [
    ["dashboard", "Overview", LayoutDashboard],
    ["internships", "Internships", BriefcaseBusiness],
    ["applications", "Applications", FileText],
    ...(user?.role === "student"
      ? [
          ["saved", "Saved", Bookmark],
          ["ai", "AI Career Studio", Sparkles],
        ]
      : []),
    ...(user?.role === "company"
      ? [["post", "Post internship", BriefcaseBusiness]]
      : []),
    ...(user?.role === "admin" ? [["admin", "Administration", Users]] : []),
  ];

  if (!user) {
    return (
      <div className="min-h-screen grid lg:grid-cols-2">
        <section className="bg-brand-900 text-white p-12 flex flex-col justify-between">
          <b className="text-2xl">
            Skill<span className="text-lime-300">Bridge</span>
          </b>
          <div>
            <span className="tag">AI-POWERED CAREER PLATFORM</span>
            <h1 className="text-5xl font-extrabold leading-tight mt-6">
              Your skills.
              <br />
              Your next opportunity.
            </h1>
            <p className="text-emerald-100/70 mt-5 max-w-md">
              Analyze your resume, close skill gaps and find internships that
              move your career forward.
            </p>
          </div>
          <small className="text-emerald-100/50">
            Learn • Build • Apply • Grow
          </small>
        </section>

        <section className="p-7 flex items-center justify-center">
          <form onSubmit={login} className="w-full max-w-md space-y-4">
            <h2 className="text-3xl font-bold">
              {auth === "login" ? "Welcome back" : "Create your account"}
            </h2>
            <p className="muted">Sign in to your SkillBridge workspace.</p>

            {auth === "register" && (
              <>
                <input
                  className="field"
                  placeholder="Full name"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
                <select
                  className="field"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="student">Student</option>
                  <option value="company">Company</option>
                </select>
              </>
            )}

            <input
              className="field"
              type="email"
              placeholder="Email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              className="field"
              type="password"
              placeholder="Password (8+ characters)"
              required
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            {error && <p className="text-red-600 text-sm">{error}</p>}

            <button className="btn w-full" disabled={busy}>
              {busy
                ? "Please wait…"
                : auth === "login"
                ? "Sign in"
                : "Create account"}
            </button>

            <button
              type="button"
              className="text-brand-700 text-sm"
              onClick={() => {
                setAuth(auth === "login" ? "register" : "login");
                setError("");
              }}
            >
              {auth === "login" ? "Create account" : "Back to login"}
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 w-64 bg-brand-900 text-white p-5 hidden md:flex flex-col">
        <b className="text-2xl mb-10">
          Skill<span className="text-lime-300">Bridge</span>
        </b>
        <small className="text-emerald-100/50 mb-3">WORKSPACE</small>
        {nav.map(([id, label, Icon]) => (
          <button
            key={id}
            onClick={() => changePage(id)}
            className={`flex gap-3 items-center text-left px-3 py-3 rounded-xl mb-1 ${
              page === id
                ? "bg-white/15 text-lime-200"
                : "text-emerald-100/75"
            }`}
          >
            <Icon size={18} />
            {label}
          </button>
        ))}
        <div className="mt-auto">
          <b>{user.name}</b>
          <small className="block text-emerald-100/60 capitalize">
            {user.role}
          </small>
          <button onClick={logout} className="mt-4 flex gap-2 text-sm">
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="md:ml-64 p-5 md:p-10 max-w-7xl">
        <header className="flex justify-between mb-8">
          <div>
            <small className="text-brand-600 font-bold tracking-widest">
              SKILLBRIDGE WORKSPACE
            </small>
            <h1 className="text-3xl font-extrabold">
              {nav.find((x) => x[0] === page)?.[1] || "AI Career Studio"}
            </h1>
          </div>
          <span className="tag capitalize">{user.role}</span>
        </header>

        {error && (
          <p className="bg-red-50 text-red-700 p-3 rounded-xl mb-4">{error}</p>
        )}
        {notice && (
          <p className="bg-green-50 text-green-700 p-3 rounded-xl mb-4">
            {notice}
          </p>
        )}

        {page === "dashboard" && (
          <Dashboard user={user} data={data} go={changePage} />
        )}
        {page === "internships" && (
          <Internships
            rows={Array.isArray(data) ? data : []}
            user={user}
            act={act}
          />
        )}
        {page === "applications" && (
          <Applications
            rows={Array.isArray(data) ? data : []}
            user={user}
            act={act}
          />
        )}
        {page === "saved" && (
          <Internships
            rows={Array.isArray(data) ? data : []}
            user={user}
            act={act}
          />
        )}
        {page === "post" && <Post act={act} />}
        {page === "ai" && <AI busy={busy} />}
        {page === "admin" && <Admin data={data} />}
      </main>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <div className="card">
      <small className="muted">{label}</small>
      <div className="text-3xl font-extrabold mt-2">{value ?? "—"}</div>
    </div>
  );
}

function Dashboard({ user, data, go }) {
  return (
    <>
      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <Stat
          label={user.role === "admin" ? "Users" : "Applications"}
          value={user.role === "admin" ? data?.users : data?.apps?.length}
        />
        <Stat label="Internships" value={data?.internships ?? "Explore"} />
        <Stat label="Companies" value={data?.companies ?? "Discover"} />
      </div>
      <div className="grid lg:grid-cols-2 gap-5">
        <div className="card bg-brand-900 text-white">
          <span className="tag !bg-white/10 !text-lime-200">CAREER GROWTH</span>
          <h2 className="text-2xl font-bold mt-4">
            Turn your potential into progress.
          </h2>
          <p className="text-emerald-100/70 my-3">
            Find opportunities, strengthen your skills and prepare with AI.
          </p>
          <button
            className="btn-light"
            onClick={() => go(user.role === "student" ? "ai" : "internships")}
          >
            Explore workspace <ArrowRight className="inline" size={16} />
          </button>
        </div>
        <div className="card">
          <h3 className="font-bold text-xl mb-3">Quick actions</h3>
          {(user.role === "student"
            ? [
                ["Browse internships", "internships"],
                ["AI Career Studio", "ai"],
                ["My applications", "applications"],
              ]
            : user.role === "company"
            ? [
                ["Post internship", "post"],
                ["Review applicants", "applications"],
              ]
            : [["Administration", "admin"]]
          ).map(([t, p]) => (
            <button
              key={p}
              onClick={() => go(p)}
              className="block w-full text-left border-b py-3"
            >
              {t} →
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function Internships({ rows, user, act }) {
  const [q, setQ] = useState("");
  const [loc, setLoc] = useState("");
  const [list, setList] = useState(rows);

  useEffect(() => {
    setList(rows);
  }, [rows]);

  const search = async () => {
    const p = new URLSearchParams({ q, location: loc });
    try {
      setList(await api("/internships?" + p));
    } catch {
      // handled silently in search
    }
  };

  return (
    <>
      <div className="card flex flex-col md:flex-row gap-3 mb-5">
        <input
          className="field"
          placeholder="Search role or skill"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <input
          className="field"
          placeholder="Location"
          value={loc}
          onChange={(e) => setLoc(e.target.value)}
        />
        <button className="btn" onClick={search}>
          <Search className="inline" size={16} /> Search
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {list.map((x) => (
          <div className="card" key={x.id}>
            <span className="tag">{x.mode}</span>
            <h3 className="text-xl font-bold mt-3">{x.title}</h3>
            <p className="muted text-sm">
              {x.company} · {x.location} · {x.stipend}
            </p>
            <p className="my-3 text-sm">{x.description}</p>
            <p className="text-brand-700 text-sm mb-4">{x.skills}</p>
            {user.role === "student" && (
              <div className="flex gap-2">
                <button
                  className="btn"
                  onClick={() =>
                    act(() =>
                      post(`/internships/${x.id}/apply`, {
                        cover_note: "I am interested in this opportunity.",
                      }).then(() => "Application submitted.")
                    )
                  }
                >
                  Apply
                </button>
                <button
                  className="btn-light"
                  onClick={() =>
                    act(() =>
                      post(`/internships/${x.id}/save`, {}).then(
                        () => "Saved status updated."
                      )
                    )
                  }
                >
                  Save
                </button>
              </div>
            )}
            {user.role === "admin" && (
              <button
                className="btn-light"
                onClick={() =>
                  act(() =>
                    put(`/admin/internships/${x.id}`, { status: "Closed" })
                  )
                }
              >
                Close listing
              </button>
            )}
          </div>
        ))}
      </div>

      {!list.length && (
        <div className="card muted">No internships found.</div>
      )}
    </>
  );
}

function Applications({ rows, user, act }) {
  const safeRows = Array.isArray(rows) ? rows : [];

  return (
    <div className="space-y-3">
      {safeRows.map((a) => (
        <div
          className="card flex flex-col md:flex-row justify-between gap-3"
          key={a.id}
        >
          <div>
            <b>{a.internship?.title || "Internship Listing"}</b>
            <p className="muted text-sm">
              {a.internship?.company || "Company"} · {a.student?.name || "Student"}
            </p>
            <p className="text-sm mt-2">{a.cover_note || ""}</p>
          </div>
          <div className="flex gap-2 items-center">
            <span className="tag">{a.status || "Pending"}</span>
            {user.role === "company" && (
              <select
                className="field !w-40"
                defaultValue={a.status}
                onChange={(e) =>
                  act(() =>
                    put(`/applications/${a.id}`, { status: e.target.value })
                  )
                }
              >
                <option>Under Review</option>
                <option>Shortlisted</option>
                <option>Rejected</option>
                <option>Selected</option>
              </select>
            )}
          </div>
        </div>
      ))}
      {!safeRows.length && (
        <div className="card muted">No applications yet.</div>
      )}
    </div>
  );
}

function Post({ act }) {
  const [f, setF] = useState({
    title: "",
    description: "",
    skills: "",
    location: "Remote",
    stipend: "",
    duration: "3 months",
    mode: "Remote",
  });

  return (
    <form
      className="card max-w-2xl space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        act(() =>
          post("/internships", f).then(() => "Internship published.")
        );
      }}
    >
      <h2 className="text-xl font-bold">Publish internship</h2>
      {[
        ["title", "Role title"],
        ["description", "Description"],
        ["skills", "Required skills"],
        ["location", "Location"],
        ["stipend", "Stipend"],
        ["duration", "Duration"],
      ].map(([k, p]) => (
        <input
          key={k}
          className="field"
          placeholder={p}
          required={["title", "description"].includes(k)}
          value={f[k]}
          onChange={(e) => setF({ ...f, [k]: e.target.value })}
        />
      ))}
      <select
        className="field"
        value={f.mode}
        onChange={(e) => setF({ ...f, mode: e.target.value })}
      >
        <option>Remote</option>
        <option>Hybrid</option>
        <option>On-site</option>
      </select>
      <button className="btn">Publish</button>
    </form>
  );
}

function AI({ busy }) {
  const [tab, setTab] = useState("resume");
  const [file, setFile] = useState(null);
  const [skills, setSkills] = useState("Python, HTML, CSS");
  const [target, setTarget] = useState("Python Developer");
  const [role, setRole] = useState("Python Developer");
  const [qs, setQs] = useState([]);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const call = async (p) => {
    setLoading(true);
    setResult(null);
    try {
      const d = await p;
      setResult(d);
    } catch (e) {
      setResult({ error: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {[
          ["resume", "Resume analyzer"],
          ["roadmap", "Skill roadmap"],
          ["interview", "Mock interview"],
        ].map(([v, t]) => (
          <button
            key={v}
            className={tab === v ? "btn" : "btn-light"}
            onClick={() => {
              setTab(v);
              setResult(null);
            }}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="card max-w-3xl space-y-4">
        <div className="flex gap-2 text-brand-700 font-bold">
          <Sparkles /> AI Career Studio
        </div>

        {tab === "resume" && (
          <>
            <h2 className="text-xl font-bold">Analyze your PDF resume</h2>
            <input
              type="file"
              accept="application/pdf"
              className="field"
              onChange={(e) => setFile(e.target.files[0])}
            />
            <button
              disabled={!file || busy || loading}
              className="btn"
              onClick={() => {
                const fd = new FormData();
                fd.append("resume", file);
                call(post("/ai/resume", fd));
              }}
            >
              {loading ? "Analyzing..." : "Analyze resume"}
            </button>
          </>
        )}

        {tab === "roadmap" && (
          <>
            <h2 className="text-xl font-bold">Personalized skill roadmap</h2>
            <input
              className="field"
              value={skills}
              onChange={(e) => setSkills(e.target.value)}
              placeholder="Current skills"
            />
            <input
              className="field"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              placeholder="Target role"
            />
            <button
              className="btn"
              disabled={busy || loading}
              onClick={() =>
                call(post("/ai/roadmap", { skills, target_role: target }))
              }
            >
              {loading ? "Generating..." : "Generate roadmap"}
            </button>
          </>
        )}

        {tab === "interview" && (
          <>
            <h2 className="text-xl font-bold">Mock interview practice</h2>
            <input
              className="field"
              value={role}
              onChange={(e) => setRole(e.target.value)}
            />
            <button
              className="btn"
              disabled={busy || loading}
              onClick={async () => {
                setLoading(true);
                setResult(null);
                try {
                  const d = await post("/ai/interview/questions", {
                    role,
                    level: "Beginner",
                  });
                  setQs(d.questions || []);
                  setResult(d);
                } catch (e) {
                  setResult({ error: e.message });
                } finally {
                  setLoading(false);
                }
              }}
            >
              {loading ? "Generating..." : "Generate questions"}
            </button>

            {qs.map((x, i) => (
              <div className="border-t pt-3" key={i}>
                <b>{x.question}</b>
                <textarea
                  className="field mt-2"
                  rows="3"
                  placeholder="Write your answer"
                  value={answers[i] || ""}
                  onChange={(e) =>
                    setAnswers({ ...answers, [i]: e.target.value })
                  }
                />
                <button
                  className="btn-light mt-2"
                  disabled={loading}
                  onClick={() =>
                    call(
                      post("/ai/interview/evaluate", {
                        question: x.question,
                        answer: answers[i] || "",
                      })
                    )
                  }
                >
                  Evaluate answer
                </button>
              </div>
            ))}
          </>
        )}
      </div>

      {result && (
        <div className="card max-w-3xl mt-4">
          <h3 className="font-bold mb-2">AI result</h3>
          <pre className="whitespace-pre-wrap text-sm">
            {JSON.stringify(result, null, 2)}
          </pre>
        </div>
      )}
    </>
  );
}

function Admin({ data }) {
  return (
    <>
      <div className="grid sm:grid-cols-3 gap-4">
        <Stat label="All users" value={data?.overview?.users} />
        <Stat label="Companies" value={data?.overview?.companies} />
        <Stat label="Applications" value={data?.overview?.applications} />
      </div>
      <div className="card mt-5">
        <h3 className="font-bold mb-3">User directory</h3>
        {(data?.users || []).map((u) => (
          <div key={u.id} className="border-b py-3 flex justify-between">
            {u.name} <span className="tag">{u.role}</span>
          </div>
        ))}
      </div>
    </>
  );
}
