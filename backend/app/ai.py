import os
import json
import time
import requests


def ask_gemini(prompt):
    key = os.getenv("GEMINI_API_KEY", "").strip()
    if not key:
        raise RuntimeError(
            "Gemini API key missing. Add GEMINI_API_KEY to backend/.env and restart backend."
        )

    primary = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip()
    if primary == "gemini-2.5-flash":
        primary = "gemini-3.5-flash-lite"

    # High demand (503) hoy to aa order ma retry karse
    models_to_try = list(
        dict.fromkeys([primary, "gemini-3.5-flash-lite", "gemini-2.5-flash-lite"])
    )

    last_error = ""
    for model in models_to_try:
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={key}"
        for attempt in range(2):
            r = requests.post(
                url,
                json={
                    "contents": [{"parts": [{"text": prompt}]}],
                    "generationConfig": {
                        "temperature": 0.35,
                        "responseMimeType": "application/json",
                    },
                },
                timeout=60,
            )

            if r.ok:
                try:
                    text = r.json()["candidates"][0]["content"]["parts"][0]["text"]
                    return json.loads(text)
                except Exception as e:
                    raise RuntimeError(
                        "AI returned an unexpected response; please retry."
                    ) from e

            last_error = f"Gemini API error {r.status_code}: {r.text[:400]}"

            # 503 (busy) hoy to 2 second wait kari ne retry karo
            if r.status_code == 503:
                time.sleep(2)
                continue
            else:
                break

    raise RuntimeError(last_error)


def resume_analysis(t):
    return ask_gemini(
        "Analyze this student resume. Return JSON: resume_score integer 0-100, "
        "summary string, strengths array, missing_skills array, improvements array, "
        "extracted_skills array, suggested_roles array. Do not invent experience. "
        "Resume:\n" + t[:18000]
    )


def roadmap(skills, target):
    return ask_gemini(
        f"Create a practical 4-6 week learning roadmap. Return JSON with target_role string, "
        f"skill_gaps array, weeks array of objects "
        f'{{"week":number,"topic":string,"tasks":array,"outcome":string}}. '
        f"Current skills: {skills}. Target: {target}."
    )


def questions(role, level):
    return ask_gemini(
        f"Return JSON with questions array of 6 interview objects: "
        f"question, type, what_good_answer_covers. Role: {role}; level: {level}."
    )


def feedback(q, a):
    return ask_gemini(
        f"Evaluate this interview answer. Return JSON with score integer 0-100, "
        f"strengths array, improvements array, sample_answer string, concise_feedback string. "
        f"Question: {q}\nAnswer: {a}"
    )
