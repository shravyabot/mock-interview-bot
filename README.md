# Mock Interview Bot

An AI-powered CLI tool that simulates behavioral and technical interviews for any job type, then gives detailed feedback on your answers.

## Features

- **8 built-in job types** (Software Engineer, Data Scientist, PM, etc.) or enter your own
- **Behavioral & Technical** interview modes
- **5 tailored questions** per session, progressing in difficulty
- **Per-answer feedback** with score, strengths, improvements, and tips
- **End-of-interview summary** with overall score and actionable advice

## Setup

```bash
# 1. Install dependencies
pip install -r requirements.txt

# 2. Set your OpenAI API key
export OPENAI_API_KEY='your-key-here'

# 3. Run the bot
python main.py
```

## How It Works

1. Pick a job type and interview style (behavioral or technical)
2. The bot generates 5 interview questions using GPT
3. Answer each question (type your response, press Enter twice to submit)
4. Get immediate feedback with a score (1-10), strengths, and areas to improve
5. After all questions, receive an overall interview summary

## Configuration

The bot uses `gpt-4o-mini` by default. To change the model, edit the `model` parameter in `interviewer.py`.

## Cost

Each full interview session makes ~7 API calls (1 for questions + 5 for evaluations + 1 for summary). With `gpt-4o-mini`, this typically costs less than $0.01 per session.
