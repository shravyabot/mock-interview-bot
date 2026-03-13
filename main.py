#!/usr/bin/env python3
"""Mock Interview Bot — practice behavioral & technical interviews with AI feedback."""

from rich.console import Console
from rich.panel import Panel
from rich.prompt import Prompt, IntPrompt
from rich.table import Table
from rich.text import Text
from rich import box

from interviewer import evaluate_answer, generate_questions, generate_summary

console = Console()

JOB_TYPES = [
    "Software Engineer",
    "Data Scientist",
    "Product Manager",
    "DevOps Engineer",
    "UX Designer",
    "Frontend Developer",
    "Backend Developer",
    "Machine Learning Engineer",
]


def show_welcome():
    console.print()
    console.print(
        Panel(
            "[bold cyan]Mock Interview Bot[/bold cyan]\n"
            "[dim]Practice behavioral & technical interviews with AI-powered feedback.[/dim]",
            box=box.DOUBLE,
            expand=False,
            padding=(1, 4),
        )
    )
    console.print()


def choose_job_type() -> str:
    console.print("[bold]Select a job type:[/bold]")
    for i, job in enumerate(JOB_TYPES, 1):
        console.print(f"  [cyan]{i}[/cyan]. {job}")
    console.print(f"  [cyan]{len(JOB_TYPES) + 1}[/cyan]. Other (type your own)")
    console.print()

    choice = IntPrompt.ask(
        "Enter number",
        choices=[str(i) for i in range(1, len(JOB_TYPES) + 2)],
        show_choices=False,
    )
    if choice == len(JOB_TYPES) + 1:
        return Prompt.ask("[bold]Enter your job type[/bold]")
    return JOB_TYPES[choice - 1]


def choose_interview_type() -> str:
    console.print()
    console.print("[bold]Select interview type:[/bold]")
    console.print("  [cyan]1[/cyan]. Behavioral")
    console.print("  [cyan]2[/cyan]. Technical")
    console.print()
    choice = IntPrompt.ask("Enter number", choices=["1", "2"], show_choices=False)
    return "behavioral" if choice == 1 else "technical"


def get_multiline_answer() -> str:
    """Read a multi-line answer. User presses Enter twice (blank line) to submit."""
    console.print("[dim](Type your answer. Press Enter twice to submit.)[/dim]")
    lines = []
    while True:
        line = input()
        if line == "" and lines:
            break
        lines.append(line)
    return "\n".join(lines).strip()


def display_feedback(feedback: dict, question_num: int):
    score = feedback.get("score", 0)

    # Color the score based on value
    if score >= 8:
        score_color = "green"
    elif score >= 5:
        score_color = "yellow"
    else:
        score_color = "red"

    # Build feedback panel
    content = Text()
    content.append(f"Score: {score}/10", style=f"bold {score_color}")
    content.append("\n\n")

    content.append("Strengths:\n", style="bold green")
    for s in feedback.get("strengths", []):
        content.append(f"  + {s}\n", style="green")

    content.append("\n")
    content.append("Areas to improve:\n", style="bold yellow")
    for imp in feedback.get("improvements", []):
        content.append(f"  - {imp}\n", style="yellow")

    content.append("\n")
    content.append("Tip: ", style="bold cyan")
    content.append(feedback.get("tip", ""), style="cyan")

    console.print()
    console.print(
        Panel(
            content,
            title=f"[bold]Feedback — Question {question_num}[/bold]",
            box=box.ROUNDED,
            expand=False,
            padding=(1, 2),
        )
    )
    console.print()


def display_summary(summary: dict):
    overall = summary.get("overall_score", 0)

    if overall >= 8:
        score_style = "bold green"
    elif overall >= 5:
        score_style = "bold yellow"
    else:
        score_style = "bold red"

    console.print()
    console.rule("[bold cyan]Interview Complete[/bold cyan]")
    console.print()

    # Score table
    table = Table(box=box.SIMPLE, show_header=False, expand=False)
    table.add_column(style="bold")
    table.add_column()
    table.add_row("Overall Score", Text(f"{overall}/10", style=score_style))
    console.print(table)
    console.print()

    # Feedback
    console.print(
        Panel(
            summary.get("overall_feedback", ""),
            title="[bold]Overall Feedback[/bold]",
            box=box.ROUNDED,
            expand=False,
            padding=(1, 2),
        )
    )
    console.print()

    # Strengths
    console.print("[bold green]Key Strengths:[/bold green]")
    for s in summary.get("key_strengths", []):
        console.print(f"  [green]+[/green] {s}")
    console.print()

    # Improvements
    console.print("[bold yellow]Areas for Improvement:[/bold yellow]")
    for a in summary.get("areas_for_improvement", []):
        console.print(f"  [yellow]-[/yellow] {a}")
    console.print()

    # Tips
    console.print("[bold cyan]Tips for Next Time:[/bold cyan]")
    for t in summary.get("tips", []):
        console.print(f"  [cyan]>[/cyan] {t}")
    console.print()


def run_interview():
    show_welcome()

    job_type = choose_job_type()
    interview_type = choose_interview_type()

    console.print()
    console.rule(
        f"[bold]{interview_type.title()} Interview — {job_type}[/bold]"
    )
    console.print()

    # Generate questions
    with console.status("[bold cyan]Generating interview questions..."):
        questions = generate_questions(job_type, interview_type)

    results = []

    for i, question in enumerate(questions, 1):
        console.print(
            Panel(
                f"[bold]{question}[/bold]",
                title=f"[cyan]Question {i}/{len(questions)}[/cyan]",
                box=box.ROUNDED,
                expand=False,
                padding=(1, 2),
            )
        )
        console.print()

        answer = get_multiline_answer()

        if not answer:
            console.print("[dim]Skipped.[/dim]")
            results.append(
                {
                    "question": question,
                    "answer": "(skipped)",
                    "feedback": {"score": 0, "strengths": [], "improvements": ["No answer provided."], "tip": "Try to give at least a brief answer."},
                }
            )
            continue

        # Evaluate
        with console.status("[bold cyan]Evaluating your answer..."):
            feedback = evaluate_answer(job_type, interview_type, question, answer)

        results.append(
            {"question": question, "answer": answer, "feedback": feedback}
        )
        display_feedback(feedback, i)

    # Generate summary
    with console.status("[bold cyan]Generating interview summary..."):
        summary = generate_summary(job_type, interview_type, results)

    display_summary(summary)


if __name__ == "__main__":
    try:
        run_interview()
    except KeyboardInterrupt:
        console.print("\n[dim]Interview ended early. Goodbye![/dim]")
