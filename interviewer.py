"""OpenAI-powered interviewer: generates questions, evaluates answers, summarizes."""

import json
import os

from openai import OpenAI

from prompts import (
    BEHAVIORAL_SYSTEM_PROMPT,
    EVALUATE_ANSWER_PROMPT,
    EXPERIENCE_LEVELS,
    GENERATE_QUESTIONS_PROMPT,
    SUMMARY_PROMPT,
    TECHNICAL_SYSTEM_PROMPT,
)


def _get_client() -> OpenAI:
    api_key = os.environ.get("OPENAI_API_KEY")
    if not api_key:
        raise SystemExit(
            "Error: OPENAI_API_KEY environment variable is not set.\n"
            "Export it with:  export OPENAI_API_KEY='your-key-here'"
        )
    return OpenAI(api_key=api_key)


def _chat(system: str, user: str, model: str = "gpt-4o-mini") -> str:
    """Send a single chat completion request and return the response text."""
    client = _get_client()
    response = client.chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        temperature=0.7,
    )
    return response.choices[0].message.content.strip()


def _parse_json(text: str):
    """Extract and parse JSON from a response that might contain markdown fences."""
    text = text.strip()
    if text.startswith("```"):
        # Remove ```json or ``` fences
        lines = text.split("\n")
        lines = [l for l in lines if not l.strip().startswith("```")]
        text = "\n".join(lines)
    return json.loads(text)


def generate_questions(
    job_type: str, interview_type: str, experience_level: str = "mid", count: int = 5
) -> list[str]:
    """Generate interview questions tailored to job type, interview style, and experience."""
    experience_desc = EXPERIENCE_LEVELS.get(experience_level, EXPERIENCE_LEVELS["mid"])
    system = (
        BEHAVIORAL_SYSTEM_PROMPT
        if interview_type == "behavioral"
        else TECHNICAL_SYSTEM_PROMPT
    )
    user_msg = GENERATE_QUESTIONS_PROMPT.format(
        count=count, interview_type=interview_type, job_type=job_type,
        experience_desc=experience_desc,
    )
    raw = _chat(system, user_msg)
    questions = _parse_json(raw)
    if not isinstance(questions, list) or len(questions) < 1:
        raise ValueError("Failed to generate questions. Please try again.")
    return questions[:count]


def evaluate_answer(
    job_type: str, interview_type: str, question: str, answer: str,
    experience_level: str = "mid",
) -> dict:
    """Evaluate a candidate's answer and return structured feedback."""
    experience_desc = EXPERIENCE_LEVELS.get(experience_level, EXPERIENCE_LEVELS["mid"])
    system = (
        BEHAVIORAL_SYSTEM_PROMPT
        if interview_type == "behavioral"
        else TECHNICAL_SYSTEM_PROMPT
    )
    user_msg = EVALUATE_ANSWER_PROMPT.format(
        interview_type=interview_type,
        job_type=job_type,
        question=question,
        answer=answer,
        experience_desc=experience_desc,
    )
    raw = _chat(system, user_msg)
    return _parse_json(raw)


def generate_summary(
    job_type: str,
    interview_type: str,
    results: list[dict],
    experience_level: str = "mid",
) -> dict:
    """Generate an overall interview summary from all Q&A results."""
    experience_desc = EXPERIENCE_LEVELS.get(experience_level, EXPERIENCE_LEVELS["mid"])
    qa_details = ""
    for i, r in enumerate(results, 1):
        qa_details += (
            f"Q{i}: {r['question']}\n"
            f"Answer: {r['answer']}\n"
            f"Score: {r['feedback']['score']}/10\n\n"
        )

    system = (
        BEHAVIORAL_SYSTEM_PROMPT
        if interview_type == "behavioral"
        else TECHNICAL_SYSTEM_PROMPT
    )
    user_msg = SUMMARY_PROMPT.format(
        interview_type=interview_type,
        job_type=job_type,
        qa_details=qa_details,
        experience_desc=experience_desc,
    )
    raw = _chat(system, user_msg)
    return _parse_json(raw)
