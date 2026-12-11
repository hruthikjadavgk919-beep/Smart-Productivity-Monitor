SMART PRODUCTIVITY MONITOR — WINDOWS

SETUP
1. Extract this ZIP file.
2. Open the extracted folder in VS Code.
3. Open Terminal > New Terminal.
4. Optional virtual environment:
   py -m venv .venv
   .venv\Scripts\activate
5. Install packages:
   py -m pip install -r requirements.txt
6. Start:
   py app.py
7. Keep the terminal open and visit:
   http://127.0.0.1:5000/

API endpoints:
   http://127.0.0.1:5000/api/status
   http://127.0.0.1:5000/api/usage
   http://127.0.0.1:5000/api/weekly

FEATURES
- Live daily usage dashboard
- Productive-time estimate and percentage
- Daily productivity donut chart
- Application usage bars
- Last-seven-days activity chart
- Dark/light mode
- Daily and weekly CSV exports

NOTES
- Intended for Windows.
- Tracks foreground application names and usage time only.
- Does not record keystrokes, screenshots, window text, or website contents.
- Existing usage.db is retained; no database deletion is required.
- Stop the app with Ctrl+C in the terminal.
- Run only one app.py instance at a time.
- Productivity is based on the editable app-name list in app.py.
