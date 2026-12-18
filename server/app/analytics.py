import pandas as pd
import numpy as np
from datetime import datetime, timedelta


def calculate_study_insights(sessions: list[dict]) -> dict:
    last_7 = [(datetime.now().date() - timedelta(days=i)) for i in range(6, -1, -1)]
    if not sessions:
        return {
            "total_hours": 0.0,
            "total_sessions": 0,
            "streak": 0,
            "best_hour": None,
            "avg_session": 0.0,
            "weekly_data": [{"day": d.strftime("%d/%m"), "minutes": 0} for d in last_7],
            "by_subject": [],
        }

    df = pd.DataFrame(sessions)
    df["started_at"] = pd.to_datetime(df["started_at"])
    df["date"] = df["started_at"].dt.date
    df["hour"] = df["started_at"].dt.hour

    total_minutes = float(df["duration_minutes"].sum())
    best_hour = int(df.groupby("hour")["duration_minutes"].sum().idxmax())

    unique_days = sorted(df["date"].unique(), reverse=True)
    streak = 0
    expected = datetime.now().date()
    for day in unique_days:
        if day == expected or day == expected - timedelta(days=1):
            streak += 1
            expected = day - timedelta(days=1)
        else:
            break

    grouped = df.groupby("date")["duration_minutes"].sum().to_dict()
    weekly_data = [
        {"day": d.strftime("%d/%m"), "minutes": int(grouped.get(d, 0))}
        for d in last_7
    ]

    subject_grouped = (
        df.groupby("subject")["duration_minutes"]
        .sum()
        .sort_values(ascending=False)
        .reset_index()
    )
    by_subject = [
        {"subject": str(row["subject"]), "minutes": int(row["duration_minutes"])}
        for _, row in subject_grouped.iterrows()
    ]

    return {
        "total_hours": round(total_minutes / 60, 2),
        "total_sessions": int(len(df)),
        "streak": streak,
        "best_hour": f"{best_hour:02d}:00",
        "avg_session": round(float(np.mean(df["duration_minutes"])), 1),
        "weekly_data": weekly_data,
        "by_subject": by_subject,
    }
