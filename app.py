from threading import Thread

from flask import Flask, jsonify, render_template

from database import get_today, get_weekly, initialize
from monitor import start_monitor

app = Flask(__name__)

initialize()

# Start one background monitor for this Flask process.
monitor_thread = Thread(
    target=start_monitor,
    name="productivity-monitor",
    daemon=True,
)
monitor_thread.start()

PRODUCTIVE_APPS = {
    "code.exe",
    "pycharm64.exe",
    "notepad.exe",
    "notepad++.exe",
    "winword.exe",
}


def calculate_totals(records):
    total = sum(item["seconds"] for item in records)
    productive = sum(
        item["seconds"]
        for item in records
        if item["app"].lower() in PRODUCTIVE_APPS
    )
    return {
        "total": total,
        "productive": productive,
        "unproductive": max(0, total - productive),
        "percentage": round((productive / total) * 100, 1) if total else 0,
    }


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/status")
def status():
    return jsonify({
        "status": "running",
        "message": "Smart Productivity Monitor is working!",
    })


@app.route("/api/usage")
def usage():
    records = get_today()
    return jsonify({
        "records": records,
        **calculate_totals(records),
    })


@app.route("/api/weekly")
def weekly():
    days = get_weekly()
    for day in days:
        day["productive"] = sum(
            item["seconds"]
            for item in day["records"]
            if item["app"].lower() in PRODUCTIVE_APPS
        )
        day["total"] = sum(item["seconds"] for item in day["records"])
        day["unproductive"] = max(0, day["total"] - day["productive"])
        day["percentage"] = (
            round(day["productive"] / day["total"] * 100, 1)
            if day["total"] else 0
        )
    return jsonify({"days": days})


if __name__ == "__main__":
    # debug=False prevents the Flask reloader from starting a second monitor.
    app.run(host="127.0.0.1", port=5000, debug=False)
