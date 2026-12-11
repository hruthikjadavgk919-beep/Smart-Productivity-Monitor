const PRODUCTIVE_APPS = new Set([
    "code.exe", "pycharm64.exe", "notepad.exe",
    "notepad++.exe", "winword.exe"
]);

let latestDailyRecords = [];
let latestWeeklyDays = [];

function formatDuration(totalSeconds) {
    const seconds = Math.max(0, Number(totalSeconds) || 0);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    if (hours > 0) return `${hours}h ${minutes}m`;
    if (minutes > 0) return `${minutes}m ${remainingSeconds}s`;
    return `${remainingSeconds}s`;
}

function isProductive(appName) {
    return PRODUCTIVE_APPS.has(String(appName).toLowerCase());
}

function renderDonut(productive, total, percentage) {
    const safeTotal = Math.max(0, total);
    const productivePercent = safeTotal ? (productive / safeTotal) * 100 : 0;
    const donut = document.getElementById("productivity-donut");

    donut.style.background = `conic-gradient(
        var(--productive) 0% ${productivePercent}%,
        var(--other) ${productivePercent}% 100%
    )`;

    document.getElementById("donut-percent").textContent = `${percentage}%`;
}

function renderAppChart(records) {
    const container = document.getElementById("app-chart");
    container.replaceChildren();

    if (!records.length) {
        const message = document.createElement("p");
        message.className = "empty";
        message.textContent = "No application usage recorded yet.";
        container.appendChild(message);
        return;
    }

    const maxSeconds = Math.max(...records.map(item => item.seconds), 1);

    records.forEach(record => {
        const row = document.createElement("div");
        row.className = "bar-row";

        const label = document.createElement("div");
        label.className = "bar-label";
        label.textContent = record.app;

        const track = document.createElement("div");
        track.className = "bar-track";

        const fill = document.createElement("div");
        fill.className = `bar-fill ${isProductive(record.app) ? "bar-productive" : ""}`;
        fill.style.width = `${(record.seconds / maxSeconds) * 100}%`;
        track.appendChild(fill);

        const value = document.createElement("span");
        value.className = "bar-value";
        value.textContent = formatDuration(record.seconds);

        row.append(label, track, value);
        container.appendChild(row);
    });
}

function renderWeeklyChart(days) {
    const container = document.getElementById("weekly-chart");
    container.replaceChildren();

    const maxSeconds = Math.max(...days.map(day => day.total), 1);

    days.forEach(day => {
        const column = document.createElement("div");
        column.className = "week-column";

        const value = document.createElement("span");
        value.className = "week-value";
        value.textContent = formatDuration(day.total);

        const track = document.createElement("div");
        track.className = "week-track";

        const fill = document.createElement("div");
        fill.className = "week-fill";
        fill.style.height = `${(day.total / maxSeconds) * 100}%`;
        track.appendChild(fill);

        const label = document.createElement("span");
        label.className = "week-label";
        label.textContent = day.label;

        column.append(value, track, label);
        container.appendChild(column);
    });
}

function renderUsageTable(records) {
    const tableBody = document.getElementById("usage-table");
    tableBody.replaceChildren();

    if (!records.length) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 2;
        cell.className = "empty";
        cell.textContent = "No application usage recorded yet.";
        row.appendChild(cell);
        tableBody.appendChild(row);
        return;
    }

    records.forEach(record => {
        const row = document.createElement("tr");
        const appCell = document.createElement("td");
        const timeCell = document.createElement("td");
        appCell.textContent = record.app;
        timeCell.textContent = formatDuration(record.seconds);
        row.append(appCell, timeCell);
        tableBody.appendChild(row);
    });
}

async function refreshUsage() {
    const statusElement = document.getElementById("status");
    const errorElement = document.getElementById("error-message");

    try {
        const [statusResponse, usageResponse, weeklyResponse] = await Promise.all([
            fetch("/api/status"),
            fetch("/api/usage"),
            fetch("/api/weekly")
        ]);

        if (!statusResponse.ok || !usageResponse.ok || !weeklyResponse.ok) {
            throw new Error("One or more API requests failed.");
        }

        const statusData = await statusResponse.json();
        const usageData = await usageResponse.json();
        const weeklyData = await weeklyResponse.json();

        latestDailyRecords = usageData.records || [];
        latestWeeklyDays = weeklyData.days || [];

        statusElement.textContent =
            statusData.status === "running" ? "● Monitoring active" : "● Offline";
        statusElement.classList.toggle("offline", statusData.status !== "running");

        document.getElementById("total-time").textContent =
            formatDuration(usageData.total);
        document.getElementById("productive-time").textContent =
            formatDuration(usageData.productive);
        document.getElementById("productivity-score").textContent =
            `${usageData.percentage}%`;

        document.getElementById("donut-percent").textContent =
            `${usageData.percentage}%`;

        renderDonut(
            usageData.productive,
            usageData.total,
            usageData.percentage
        );
        renderAppChart(latestDailyRecords);
        renderWeeklyChart(latestWeeklyDays);
        renderUsageTable(latestDailyRecords);

        errorElement.textContent = "";
    } catch (error) {
        statusElement.textContent = "● Not connected";
        statusElement.classList.add("offline");
        errorElement.textContent =
            "Could not load dashboard data. Check that app.py is running.";
        console.error("Dashboard error:", error);
    }
}

function downloadCsv(filename, rows) {
    const csv = rows.map(row =>
        row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")
    ).join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
}

function setTheme(isDark) {
    document.body.classList.toggle("dark", isDark);
    document.getElementById("theme-button").textContent =
        isDark ? "☀️ Light mode" : "🌙 Dark mode";
    try {
        localStorage.setItem("spm-theme", isDark ? "dark" : "light");
    } catch (_) {
        // Theme still works for this page even if storage is unavailable.
    }
}

document.addEventListener("DOMContentLoaded", () => {
    let savedTheme = "light";
    try {
        savedTheme = localStorage.getItem("spm-theme") || "light";
    } catch (_) {}
    setTheme(savedTheme === "dark");

    document.getElementById("theme-button").addEventListener("click", () => {
        setTheme(!document.body.classList.contains("dark"));
    });

    document.getElementById("refresh-button").addEventListener("click", refreshUsage);

    document.getElementById("daily-csv-button").addEventListener("click", () => {
        const rows = [["Application", "Seconds", "Formatted time"]];
        latestDailyRecords.forEach(item =>
            rows.push([item.app, item.seconds, formatDuration(item.seconds)])
        );
        downloadCsv("daily-productivity-report.csv", rows);
    });

    document.getElementById("weekly-csv-button").addEventListener("click", () => {
        const rows = [["Date", "Day", "Total seconds", "Productive seconds", "Productivity percent"]];
        latestWeeklyDays.forEach(day =>
            rows.push([day.date, day.label, day.total, day.productive, day.percentage])
        );
        downloadCsv("weekly-productivity-report.csv", rows);
    });

    refreshUsage();
    window.setInterval(refreshUsage, 3000);
});
