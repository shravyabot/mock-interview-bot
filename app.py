"""Flask web app for the Mock Interview Bot."""

from flask import Flask, render_template, request, jsonify
from interviewer import evaluate_answer, generate_questions, generate_summary

app = Flask(__name__)


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/start", methods=["POST"])
def start_interview():
    """Generate interview questions for the given job type and interview type."""
    data = request.json
    job_type = data.get("job_type", "Software Engineer")
    interview_type = data.get("interview_type", "behavioral")
    experience_level = data.get("experience_level", "mid")

    try:
        questions = generate_questions(job_type, interview_type, experience_level)
        return jsonify({"success": True, "questions": questions})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/evaluate", methods=["POST"])
def evaluate():
    """Evaluate a single answer and return detailed feedback."""
    data = request.json
    job_type = data.get("job_type")
    interview_type = data.get("interview_type")
    question = data.get("question")
    answer = data.get("answer")
    experience_level = data.get("experience_level", "mid")

    if not all([job_type, interview_type, question, answer]):
        return jsonify({"success": False, "error": "Missing required fields."}), 400

    try:
        feedback = evaluate_answer(job_type, interview_type, question, answer, experience_level)
        return jsonify({"success": True, "feedback": feedback})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


@app.route("/api/summary", methods=["POST"])
def summary():
    """Generate an overall interview summary."""
    data = request.json
    job_type = data.get("job_type")
    interview_type = data.get("interview_type")
    results = data.get("results", [])
    experience_level = data.get("experience_level", "mid")

    if not all([job_type, interview_type, results]):
        return jsonify({"success": False, "error": "Missing required fields."}), 400

    try:
        summary_data = generate_summary(job_type, interview_type, results, experience_level)
        return jsonify({"success": True, "summary": summary_data})
    except Exception as e:
        return jsonify({"success": False, "error": str(e)}), 500


if __name__ == "__main__":
    app.run(debug=True, port=5050)
