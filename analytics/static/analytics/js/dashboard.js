"use strict";

// ==========================================
// ServiceFlow Analytics Dashboard
// ==========================================

const API_URL = "/api/usage/";
const SUMMARY_URL = "/api/usage/summary/";

const $ = id => document.getElementById(id);

const state = {
    records: [],
    charts: {},
    page: 1,
    pageSize: 10,
    threshold: 5,
    controller: null,
    requestId: 0,
    loading: false
};

const colors = {
    blue: "#2563eb",
    green: "#059669",
    red: "#dc2626",
    orange: "#d97706",
    purple: "#7c3aed",
    grid: "#e2e8f0"
};

// ==========================================
// Formatting Utilities
// ==========================================

function formatNumber(value) {
    return Number(value || 0).toLocaleString("en-US");
}

function formatPercent(value) {
    return `${Number(value || 0).toFixed(2)}%`;
}

function failureRate(record) {
    const total = Number(record.total_requests);

    return total > 0
        ? Number(record.failed_requests) / total * 100
        : 0;
}

function setStatus(message, error = false) {
    $("dashboardStatus").textContent = message;
    $("dashboardStatus").classList.toggle("error", error);
}

function createElement(tag, text, className) {
    const element = document.createElement(tag);

    if (text !== undefined) {
        element.textContent = text;
    }

    if (className) {
        element.className = className;
    }

    return element;
}

function tableMessage(id, message, columns) {
    const row = document.createElement("tr");
    const cell = createElement("td", message);

    cell.colSpan = columns;
    row.appendChild(cell);

    $(id).replaceChildren(row);
}

function appendRow(body, values) {
    const row = document.createElement("tr");

    values.forEach(value => {
        const cell = document.createElement("td");

        if (value instanceof HTMLElement) {
            cell.appendChild(value);
        } else {
            cell.textContent = value;
        }

        row.appendChild(cell);
    });

    body.appendChild(row);
}

// ==========================================
// API Communication
// ==========================================

async function fetchJSON(url, signal) {
    const response = await fetch(url, {
        method: "GET",
        headers: {
            Accept: "application/json"
        },
        signal,
        cache: "no-store"
    });

    if (!response.ok) {
        throw new Error(`API request failed: HTTP ${response.status}`);
    }

    return response.json();
}

async function fetchRecords(url, signal) {
    const records = [];
    const visited = new Set();

    let next = url;

    while (next) {
        const absoluteURL = new URL(next, window.location.origin);

        if (absoluteURL.origin !== window.location.origin) {
            throw new Error("Invalid API pagination URL.");
        }

        if (visited.has(absoluteURL.href)) {
            throw new Error("Repeated API pagination URL.");
        }

        visited.add(absoluteURL.href);

        const result = await fetchJSON(absoluteURL.href, signal);

        if (Array.isArray(result)) {
            records.push(...result);
            break;
        }

        if (!Array.isArray(result.results)) {
            throw new Error("Invalid records response.");
        }

        records.push(...result.results);
        next = result.next || null;
    }

    return records;
}

// ==========================================
// Filter Management
// ==========================================

function getFilters() {
    return {
        service: $("serviceFilter").value,
        start_date: $("startDate").value,
        end_date: $("endDate").value,
        search: $("searchFilter").value.trim()
    };
}

function buildQuery(filters) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(([key, value]) => {
        if (value) {
            params.set(key, value);
        }
    });

    return params.toString();
}

function populateServices(services) {
    const select = $("serviceFilter");
    const selected = select.value;

    const names = new Set([
        ...Array.from(select.options)
            .map(option => option.value)
            .filter(Boolean),
        ...services
    ]);

    select.replaceChildren(
        new Option("All Services", "")
    );

    [...names].sort().forEach(service => {
        select.add(new Option(service, service));
    });

    select.value = names.has(selected) ? selected : "";
}

function resetFilters() {
    $("filterForm").reset();
    loadDashboard();
}

// ==========================================
// Loading and Error States
// ==========================================

function setLoading(loading) {
    state.loading = loading;

    $("filterBtn").disabled = loading;
    $("exportBtn").disabled = loading || !state.records.length;

    $("filterBtn").textContent = loading
        ? "Loading..."
        : "Apply Filters";

    $("prevBtn").disabled = loading || state.page <= 1;

    $("nextBtn").disabled = loading ||
        state.page >= Math.max(
            1,
            Math.ceil(state.records.length / state.pageSize)
        );
}

function clearDashboard(message) {
    state.records = [];
    state.page = 1;

    [
        "totalRequests",
        "successfulRequests",
        "failedRequests",
        "successRate",
        "failureRate",
        "serviceCount"
    ].forEach(id => {
        $(id).textContent = "—";
    });

    Object.values(state.charts).forEach(chart => chart.destroy());
    state.charts = {};

    $("dateRange").textContent = "No reporting period";
    $("thresholdInfo").textContent = "";
    $("chartNotice").textContent = message;
    $("insightList").replaceChildren(
        createElement("p", message)
    );

    tableMessage("comparisonTable", message, 6);
    tableMessage("usageTable", message, 7);

    $("recordCount").textContent = "0 records";
    $("pageInfo").textContent = "Page 1 of 1";
}

// ==========================================
// Main Dashboard Loader
// ==========================================

async function loadDashboard() {
    const filters = getFilters();

    if (
        filters.start_date &&
        filters.end_date &&
        filters.start_date > filters.end_date
    ) {
        setStatus("Start date cannot be after end date.", true);
        return;
    }

    if (state.controller) {
        state.controller.abort();
    }

    state.controller = new AbortController();

    const signal = state.controller.signal;
    const requestId = ++state.requestId;

    const query = buildQuery(filters);
    const suffix = query ? `?${query}` : "";

    setLoading(true);
    clearDashboard("Loading dashboard data...");
    setStatus("Loading service analytics...");

    try {
        const [summary, records] = await Promise.all([
            fetchJSON(SUMMARY_URL + suffix, signal),
            fetchRecords(API_URL + suffix, signal)
        ]);

        if (requestId !== state.requestId) {
            return;
        }

        if (
            !summary.kpis ||
            !Array.isArray(summary.daily_trends) ||
            !Array.isArray(summary.services) ||
            !Array.isArray(summary.insights)
        ) {
            throw new Error("Invalid summary API response.");
        }

        // Verify that the records and summary use the same filters.
        const matchingRecords = records.every(record => {
            return (
                (!filters.service ||
                    record.service_name === filters.service) &&
                (!filters.start_date ||
                    record.usage_date >= filters.start_date) &&
                (!filters.end_date ||
                    record.usage_date <= filters.end_date) &&
                (!filters.search ||
                    record.service_name.toLowerCase()
                        .includes(filters.search.toLowerCase()))
            );
        });

        const totalsMatch = [
            "total_requests",
            "successful_requests",
            "failed_requests"
        ].every(key => {
            const total = records.reduce(
                (sum, record) => sum + Number(record[key] || 0),
                0
            );

            return total === Number(summary.kpis[key]);
        });

        if (
            !matchingRecords ||
            !totalsMatch ||
            Number(summary.kpis.record_count) !== records.length
        ) {
            throw new Error(
                "API filters or summary totals do not match. " +
                "Please verify backend query parameters."
            );
        }

        state.records = records;
        state.page = 1;

        const threshold = Number(summary.failure_warning_threshold);

        state.threshold = Number.isFinite(threshold) &&
            summary.failure_warning_threshold != null
            ? threshold
            : 5;

        populateServices(summary.available_services || []);

        renderKPIs(summary.kpis);
        renderInsights(summary.insights);
        renderComparison(summary.services);
        renderRecords();

        try {
            renderCharts(summary);
        } catch (chartError) {
            console.error("Chart error:", chartError);

            $("chartNotice").textContent =
                "Charts could not be rendered. Other analytics remain available.";
        }

        setStatus(
            records.length
                ? `${formatNumber(records.length)} records loaded successfully.`
                : "No records match the selected filters."
        );

    } catch (error) {
        if (
            error.name === "AbortError" ||
            requestId !== state.requestId
        ) {
            return;
        }

        console.error("Dashboard error:", error);

        clearDashboard("Unable to load dashboard data.");
        setStatus(error.message, true);

    } finally {
        if (requestId === state.requestId) {
            setLoading(false);
        }
    }
}

// ==========================================
// KPI Cards
// ==========================================

function renderKPIs(kpis) {
    $("totalRequests").textContent =
        formatNumber(kpis.total_requests);

    $("successfulRequests").textContent =
        formatNumber(kpis.successful_requests);

    $("failedRequests").textContent =
        formatNumber(kpis.failed_requests);

    $("successRate").textContent =
        Number(kpis.total_requests) > 0
            ? formatPercent(kpis.success_rate)
            : "N/A";

    $("failureRate").textContent =
        Number(kpis.total_requests) > 0
            ? formatPercent(kpis.failure_rate)
            : "N/A";

    $("serviceCount").textContent =
        formatNumber(kpis.service_count);

    $("dateRange").textContent =
        kpis.start_date && kpis.end_date
            ? `${kpis.start_date} to ${kpis.end_date}`
            : "No records in selected period";

    $("thresholdInfo").textContent =
        `Configured failure warning threshold: ${state.threshold}%.`;
}

// ==========================================
// Chart Utilities
// ==========================================

function drawChart(id, config) {
    if (state.charts[id]) {
        state.charts[id].destroy();
    }

    state.charts[id] = new Chart($(id), config);
}

function chartOptions() {
    return {
        responsive: true,
        maintainAspectRatio: false,
        animation: false,
        interaction: {
            mode: "index",
            intersect: false
        },
        plugins: {
            legend: {
                position: "bottom",
                labels: {
                    usePointStyle: true,
                    padding: 18
                }
            }
        }
    };
}

function lineDataset(label, data, color) {
    return {
        label,
        data,
        borderColor: color,
        backgroundColor: color,
        borderWidth: 2,
        pointRadius: 2,
        pointHoverRadius: 5,
        tension: 0.25,
        fill: false
    };
}

// ==========================================
// Analytics Charts
// ==========================================

function renderCharts(summary) {
    $("chartNotice").textContent = "";

    if (!window.Chart) {
        $("chartNotice").textContent =
            "Chart.js is unavailable. Check your internet connection.";
        return;
    }

    if (!summary.kpis.record_count) {
        $("chartNotice").textContent =
            "No chart data for the selected filters.";
        return;
    }

    const daily = [...summary.daily_trends].sort(
        (a, b) => a.usage_date.localeCompare(b.usage_date)
    );

    const services = [...summary.services].sort(
        (a, b) => b.total_requests - a.total_requests
    );

    const dates = daily.map(item => item.usage_date);

    // 1. Daily Request Activity

    drawChart("requestsChart", {
        type: "line",
        data: {
            labels: dates,
            datasets: [
                lineDataset(
                    "Total Requests",
                    daily.map(item => item.total_requests),
                    colors.blue
                ),
                lineDataset(
                    "Successful Requests",
                    daily.map(item => item.successful_requests),
                    colors.green
                )
            ]
        },
        options: {
            ...chartOptions(),
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { maxTicksLimit: 8 }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: colors.grid }
                }
            }
        }
    });

    // 2. Request Distribution

    drawChart("statusChart", {
        type: "doughnut",
        data: {
            labels: ["Successful", "Failed"],
            datasets: [{
                data: [
                    summary.kpis.successful_requests,
                    summary.kpis.failed_requests
                ],
                backgroundColor: [
                    colors.green,
                    colors.red
                ],
                borderWidth: 3,
                borderColor: "#ffffff",
                hoverOffset: 5
            }]
        },
        options: {
            ...chartOptions(),
            cutout: "72%",
            interaction: {
                mode: "nearest",
                intersect: true
            }
        }
    });

    // 3. Service-wise Request Comparison

    drawChart("servicesChart", {
        type: "bar",
        data: {
            labels: services.map(item => item.service_name),
            datasets: [
                {
                    label: "Successful",
                    data: services.map(
                        item => item.successful_requests
                    ),
                    backgroundColor: colors.green,
                    borderRadius: 4
                },
                {
                    label: "Failed",
                    data: services.map(
                        item => item.failed_requests
                    ),
                    backgroundColor: colors.red,
                    borderRadius: 4
                }
            ]
        },
        options: {
            ...chartOptions(),
            indexAxis: "y",
            scales: {
                x: {
                    stacked: true,
                    beginAtZero: true
                },
                y: {
                    stacked: true,
                    grid: { display: false }
                }
            }
        }
    });

    // 4. Daily Failure Rate

    drawChart("failureChart", {
        type: "line",
        data: {
            labels: dates,
            datasets: [
                lineDataset(
                    "Failure Rate",
                    daily.map(item =>
                        Number(item.total_requests) > 0
                            ? item.failure_rate
                            : null
                    ),
                    colors.red
                ),
                {
                    ...lineDataset(
                        "Warning Threshold",
                        daily.map(() => state.threshold),
                        colors.orange
                    ),
                    borderDash: [6, 5],
                    pointRadius: 0,
                    tension: 0
                }
            ]
        },
        options: {
            ...chartOptions(),
            scales: {
                x: {
                    grid: { display: false },
                    ticks: { maxTicksLimit: 8 }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: value => `${value}%`
                    }
                }
            }
        }
    });
}

// ==========================================
// Actionable Insights
// ==========================================

function renderInsights(insights) {
    const container = $("insightList");

    container.replaceChildren();

    if (!insights.length) {
        container.appendChild(
            createElement("p", "No insights available.")
        );
        return;
    }

    const allowed = [
        "info",
        "warning",
        "success",
        "danger"
    ];

    insights.forEach(insight => {
        const severity = allowed.includes(insight.severity)
            ? insight.severity
            : "info";

        const card = createElement(
            "article",
            undefined,
            `insight ${severity}`
        );

        card.appendChild(
            createElement("h3", insight.title)
        );

        card.appendChild(
            createElement("p", insight.message)
        );

        card.appendChild(
            createElement(
                "small",
                `Recommended action: ${insight.recommendation}`
            )
        );

        container.appendChild(card);
    });
}

// ==========================================
// Service Performance Comparison
// ==========================================

function renderComparison(services) {
    const body = $("comparisonTable");

    body.replaceChildren();

    if (!services.length) {
        tableMessage(
            "comparisonTable",
            "No matching services.",
            6
        );
        return;
    }

    [...services]
        .sort((a, b) => b.failure_rate - a.failure_rate)
        .forEach(service => {
            const hasRequests = Number(service.total_requests) > 0;

            appendRow(body, [
                service.service_name,
                formatNumber(service.total_requests),
                formatNumber(service.successful_requests),
                formatNumber(service.failed_requests),
                hasRequests
                    ? formatPercent(service.success_rate)
                    : "N/A",
                hasRequests
                    ? formatPercent(service.failure_rate)
                    : "N/A"
            ]);
        });
}

// ==========================================
// Sorting
// ==========================================

function getSortedRecords() {
    const records = [...state.records];

    switch ($("sortBy").value) {
        case "requests":
            return records.sort(
                (a, b) => b.total_requests - a.total_requests
            );

        case "failures":
            return records.sort(
                (a, b) => b.failed_requests - a.failed_requests
            );

        case "rate":
            return records.sort(
                (a, b) => failureRate(b) - failureRate(a)
            );

        case "name":
            return records.sort(
                (a, b) => a.service_name.localeCompare(b.service_name)
            );

        default:
            return records.sort(
                (a, b) =>
                    b.usage_date.localeCompare(a.usage_date) ||
                    a.service_name.localeCompare(b.service_name)
            );
    }
}

// ==========================================
// Records Table and Pagination
// ==========================================

function renderRecords() {
    const body = $("usageTable");
    const records = getSortedRecords();

    const totalPages = Math.max(
        1,
        Math.ceil(records.length / state.pageSize)
    );

    state.page = Math.max(
        1,
        Math.min(state.page, totalPages)
    );

    const start = (state.page - 1) * state.pageSize;
    const end = Math.min(start + state.pageSize, records.length);

    body.replaceChildren();

    $("recordCount").textContent = records.length
        ? `Showing ${start + 1}–${end} of ${formatNumber(records.length)} records`
        : "0 records";

    if (!records.length) {
        tableMessage(
            "usageTable",
            "No records match the selected filters.",
            7
        );
    }

    records.slice(start, end).forEach(record => {
        const rate = failureRate(record);
        const hasRequests = Number(record.total_requests) > 0;
        const warning = rate >= state.threshold;

        const status = createElement(
            "span",
            !hasRequests
                ? "No traffic"
                : warning
                    ? "Warning"
                    : "Below threshold",
            `status ${
                !hasRequests
                    ? "neutral"
                    : warning
                        ? "bad"
                        : "good"
            }`
        );

        appendRow(body, [
            record.service_name,
            record.usage_date,
            formatNumber(record.total_requests),
            formatNumber(record.successful_requests),
            formatNumber(record.failed_requests),
            hasRequests ? formatPercent(rate) : "N/A",
            status
        ]);
    });

    $("pageInfo").textContent =
        `Page ${state.page} of ${totalPages}`;

    $("prevBtn").disabled =
        state.loading || state.page <= 1;

    $("nextBtn").disabled =
        state.loading || state.page >= totalPages;

    $("exportBtn").disabled =
        state.loading || !records.length;
}

// ==========================================
// CSV Export
// ==========================================

function csvCell(value) {
    let text = String(value ?? "");

    // Prevent spreadsheet formula injection.
    if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(text)) {
        text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
}

function exportCSV() {
    if (!state.records.length || state.loading) {
        return;
    }

    const headers = [
        "Service Name",
        "Date",
        "Total Requests",
        "Successful Requests",
        "Failed Requests",
        "Failure Rate (%)"
    ];

    const rows = getSortedRecords().map(record => [
        record.service_name,
        record.usage_date,
        record.total_requests,
        record.successful_requests,
        record.failed_requests,
        Number(record.total_requests) > 0
            ? failureRate(record).toFixed(2)
            : ""
    ]);

    const csv = [headers, ...rows]
        .map(row => row.map(csvCell).join(","))
        .join("\r\n");

    const blob = new Blob(
        ["\uFEFF", csv],
        { type: "text/csv;charset=utf-8;" }
    );

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "serviceflow-analytics.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// ==========================================
// Event Listeners
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
    $("filterForm").addEventListener("submit", event => {
        event.preventDefault();
        loadDashboard();
    });

    $("resetBtn").addEventListener("click", resetFilters);

    $("sortBy").addEventListener("change", () => {
        state.page = 1;
        renderRecords();
    });

    $("pageSize").addEventListener("change", event => {
        state.pageSize = Number(event.target.value);
        state.page = 1;
        renderRecords();
    });

    $("prevBtn").addEventListener("click", () => {
        state.page--;
        renderRecords();
    });

    $("nextBtn").addEventListener("click", () => {
        state.page++;
        renderRecords();
    });

    $("exportBtn").addEventListener("click", exportCSV);

    loadDashboard();
});