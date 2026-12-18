    
"use strict";

// ======================================
// SERVICE USAGE ANALYTICS DASHBOARD
// Django REST Framework API
// ======================================

const API_URL = "/api/usage/";

let allData = [];
let requestsChart = null;
let statusChart = null;

// Get HTML Elements
const getElement = (id) => document.getElementById(id);

// ======================================
// 1. LOAD DATA FROM DJANGO API
// ======================================

async function loadDashboard() {
    try {
        showLoading();

        const response = await fetch(API_URL);

        if (!response.ok) {
            throw new Error(`API Error: ${response.status}`);
        }

        const result = await response.json();

        allData = Array.isArray(result)
            ? result
            : result.results || [];

        populateServiceFilter();
        renderDashboard(allData);

    } catch (error) {
        console.error("Dashboard Error:", error);

        showError(
            "Unable to load dashboard data. Please check Django server and API."
        );
    }
}

// ======================================
// 2. LOADING MESSAGE
// ======================================

function showLoading() {
    getElement("usageTable").innerHTML = `
        <tr>
            <td colspan="6">Loading dashboard data...</td>
        </tr>
    `;

    getElement("alertMessage").textContent =
        "Loading performance information...";
}

// ======================================
// 3. ERROR MESSAGE
// ======================================

function showError(message) {
    getElement("usageTable").innerHTML = `
        <tr>
            <td colspan="6">${escapeHTML(message)}</td>
        </tr>
    `;

    getElement("alertMessage").textContent = message;
    getElement("alertMessage").className = "danger";
}

// ======================================
// 4. SERVICE FILTER
// ======================================

function populateServiceFilter() {
    const serviceFilter = getElement("serviceFilter");

    const services = [
        ...new Set(
            allData.map(item => item.service_name)
        )
    ].sort();

    serviceFilter.innerHTML =
        '<option value="all">All Services</option>';

    services.forEach(service => {
        const option = document.createElement("option");

        option.value = service;
        option.textContent = service;

        serviceFilter.appendChild(option);
    });
}

// ======================================
// 5. APPLY FILTERS
// ======================================

function applyFilters() {
    const selectedService = getElement("serviceFilter").value;
    const startDate = getElement("startDate").value;
    const endDate = getElement("endDate").value;

    if (startDate && endDate && startDate > endDate) {
        alert("Start date cannot be after end date.");
        return;
    }

    const filteredData = allData.filter(item => {

        const serviceMatch =
            selectedService === "all" ||
            item.service_name === selectedService;

        const dateMatch =
            (!startDate || item.usage_date >= startDate) &&
            (!endDate || item.usage_date <= endDate);

        return serviceMatch && dateMatch;
    });

    renderDashboard(filteredData);
}

// ======================================
// 6. RESET FILTERS
// ======================================

function resetFilters() {
    getElement("serviceFilter").value = "all";
    getElement("startDate").value = "";
    getElement("endDate").value = "";

    renderDashboard(allData);
}

// ======================================
// 7. MAIN DASHBOARD
// ======================================

function renderDashboard(data) {

    const totalRequests = data.reduce(
        (sum, item) =>
            sum + Number(item.total_requests || 0),
        0
    );

    const successfulRequests = data.reduce(
        (sum, item) =>
            sum + Number(item.successful_requests || 0),
        0
    );

    const failedRequests = data.reduce(
        (sum, item) =>
            sum + Number(item.failed_requests || 0),
        0
    );

    const successRate = totalRequests > 0
        ? (successfulRequests / totalRequests) * 100
        : 0;

    // Update Statistics

    getElement("totalRequests").textContent =
        totalRequests.toLocaleString("en-IN");

    getElement("successfulRequests").textContent =
        successfulRequests.toLocaleString("en-IN");

    getElement("failedRequests").textContent =
        failedRequests.toLocaleString("en-IN");

    getElement("successRate").textContent =
        successRate.toFixed(2) + "%";

    // Update Dashboard Components

    renderCharts(
        data,
        successfulRequests,
        failedRequests
    );

    renderTable(data);

    renderAlerts(
        successRate,
        failedRequests,
        totalRequests
    );
}

// ======================================
// 8. REQUEST ACTIVITY CHART
// ======================================

function renderCharts(data, successful, failed) {

    const dailyRequests = {};

    data.forEach(item => {

        const date = item.usage_date;

        if (!dailyRequests[date]) {
            dailyRequests[date] = 0;
        }

        dailyRequests[date] +=
            Number(item.total_requests || 0);
    });

    const dates = Object.keys(dailyRequests).sort();

    // Destroy Previous Chart

    if (requestsChart) {
        requestsChart.destroy();
    }

    requestsChart = new Chart(
        getElement("requestsChart"),
        {
            type: "line",

            data: {
                labels: dates,

                datasets: [{
                    label: "Total Requests",

                    data: dates.map(
                        date => dailyRequests[date]
                    ),

                    borderColor: "#2563eb",
                    backgroundColor: "rgba(37, 99, 235, 0.12)",

                    fill: true,
                    tension: 0.4,
                    pointRadius: 3
                }]
            },

            options: {
                responsive: true,

                plugins: {
                    legend: {
                        display: true
                    }
                },

                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        }
    );

    // ==================================
    // 9. SUCCESS VS FAILED CHART
    // ==================================

    if (statusChart) {
        statusChart.destroy();
    }

    statusChart = new Chart(
        getElement("statusChart"),
        {
            type: "doughnut",

            data: {
                labels: [
                    "Successful Requests",
                    "Failed Requests"
                ],

                datasets: [{
                    data: [successful, failed],

                    backgroundColor: [
                        "#16a34a",
                        "#ef4444"
                    ],

                    borderWidth: 0
                }]
            },

            options: {
                responsive: true,

                plugins: {
                    legend: {
                        position: "bottom"
                    }
                }
            }
        }
    );
}

// ======================================
// 10. RECENT USAGE TABLE
// ======================================

function renderTable(data) {

    const table = getElement("usageTable");

    getElement("recordCount").textContent =
        `${data.length} Records`;

    if (data.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="6">
                    No records found.
                </td>
            </tr>
        `;

        return;
    }

    const sortedData = [...data].sort(
        (a, b) =>
            b.usage_date.localeCompare(a.usage_date)
    );

    table.innerHTML = sortedData.map(item => {

        const total = Number(item.total_requests || 0);
        const success = Number(item.successful_requests || 0);
        const failed = Number(item.failed_requests || 0);

        let status = "Good";
        let statusClass = "good";

        if (total > 0 && failed / total > 0.10) {
            status = "Warning";
            statusClass = "bad";
        }

        return `
            <tr>

                <td>
                    ${escapeHTML(item.service_name)}
                </td>

                <td>
                    ${escapeHTML(item.usage_date)}
                </td>

                <td>
                    ${total.toLocaleString("en-IN")}
                </td>

                <td>
                    ${success.toLocaleString("en-IN")}
                </td>

                <td>
                    ${failed.toLocaleString("en-IN")}
                </td>

                <td>
                    <span class="status ${statusClass}">
                        ${status}
                    </span>
                </td>

            </tr>
        `;

    }).join("");
}

// ======================================
// 11. HTML ESCAPE
// ======================================

function escapeHTML(value) {

    return String(value).replace(
        /[&<>"']/g,

        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}

// ======================================
// 12. PERFORMANCE ALERTS
// ======================================

function renderAlerts(successRate, failed, total) {

    const alert = getElement("alertMessage");

    alert.className = "";

    if (total === 0) {

        alert.textContent =
            "No service usage data available.";

        alert.className = "warning";

        return;
    }

    if (successRate < 90) {

        alert.textContent =
            `Critical Alert! Success rate is ${successRate.toFixed(2)}%. Please investigate service failures.`;

        alert.className = "danger";

    } else if (successRate < 98) {

        alert.textContent =
            `Warning! ${failed.toLocaleString("en-IN")} failed requests detected.`;

        alert.className = "warning";

    } else {

        alert.textContent =
            `All services are performing well. Success rate: ${successRate.toFixed(2)}%.`;
    }
}

// ======================================
// 13. BUTTON EVENTS
// ======================================

getElement("filterBtn").addEventListener(
    "click",
    applyFilters
);

getElement("resetBtn").addEventListener(
    "click",
    resetFilters
);

// ======================================
// 14. INITIALIZE DASHBOARD
// ======================================

document.addEventListener(
    "DOMContentLoaded",
    loadDashboard
);