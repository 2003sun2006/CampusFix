
const API_BASE_URL = "https://campusfix-backend-nine.vercel.app";

// ==========================================
// COMMON FUNCTIONS
// ==========================================

function showMessage(message, type = "success") {
    let oldMessage = document.getElementById("campusMessage");
    if (oldMessage) oldMessage.remove();

    let box = document.createElement("div");
    box.id = "campusMessage";
    box.textContent = message;
    box.style.padding = "15px";
    box.style.margin = "15px auto";
    box.style.maxWidth = "500px";
    box.style.textAlign = "center";
    box.style.borderRadius = "8px";
    box.style.backgroundColor =
        type === "success" ? "#d4edda" : "#f8d7da";
    box.style.color =
        type === "success" ? "#155724" : "#721c24";

    document.body.prepend(box);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function getStatusLabel(status) {
    if (status === "Created") return "Pending";
    return status;
}

async function readJSON(response) {
    const text = await response.text();

    try {
        return text ? JSON.parse(text) : {};
    } catch (error) {
        console.error("Invalid server response:", text);
        throw new Error(
            `Server returned an invalid response (HTTP ${response.status}).`
        );
    }
}

// Admin authentication headers
function getAdminHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("campusToken") || ""}`
    };
}

// Student authentication headers
function getStudentHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${localStorage.getItem("campusToken") || ""}`
    };
}

// ==========================================
// HOME PAGE
// ==========================================

function reportIssue() {
    showMessage("Welcome to CampusFix! Let's report your campus issue.");
}

function learnMore() {
    let section = document.querySelector(".features");

    if (section) {
        section.scrollIntoView({ behavior: "smooth" });
    }
}

// ==========================================
// STUDENT REPORT SUBMISSION - CREATE
// ==========================================

async function submitReport(event) {
    event.preventDefault();

    const title = document.getElementById("title").value;
    const category = document.getElementById("category").value;
    const location = document.getElementById("location").value;
    const description = document.getElementById("description").value;

    const token = localStorage.getItem("campusToken");

    if (!token || !localStorage.getItem("loggedInUser")) {
        showMessage("Please login before submitting a complaint.", "error");
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/reports`, {
            method: "POST",
            headers: getStudentHeaders(),
            body: JSON.stringify({
                title,
                category,
                location,
                description
            })
        });

        const data = await readJSON(response);

        if (!response.ok) {
            throw new Error(data.message || "Report submission failed.");
        }

        showMessage("Your complaint was created successfully!");

        document.querySelector("form").reset();

    } catch (error) {
        showMessage(error.message, "error");
        console.error("Submit Report Error:", error);
    }
}

// ==========================================
// STUDENT TRACK REPORTS - READ
// ==========================================

async function displayReports() {
    const reportList = document.getElementById("reportList");
    if (!reportList) return;

    const user = JSON.parse(
        localStorage.getItem("loggedInUser") || "null"
    );

    const token = localStorage.getItem("campusToken");

    if (!user || !token) {
        reportList.innerHTML = "<p>Please login to view your complaints.</p>";
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/api/reports`, {
            method: "GET",
            headers: getStudentHeaders()
        });

        const reports = await readJSON(response);

        if (!response.ok || !Array.isArray(reports)) {
            throw new Error(
                reports.message || "Could not load complaints."
            );
        }

        // Backend already returns only this student's complaints
        const myReports = reports;

        // Complaint overview counts
        const counts = {
            total: myReports.length,
            pending: myReports.filter(r => r.status === "Created").length,
            assigned: myReports.filter(r => r.status === "Assigned").length,
            fixed: myReports.filter(r => r.status === "Fixed").length,
            invalid: myReports.filter(r => r.status === "Invalid").length
        };

        const totalCount = document.getElementById("studentTotalCount");
        const pendingCount = document.getElementById("studentPendingCount");
        const assignedCount = document.getElementById("studentAssignedCount");
        const fixedCount = document.getElementById("studentFixedCount");
        const invalidCount = document.getElementById("studentInvalidCount");

        if (totalCount) totalCount.textContent = counts.total;
        if (pendingCount) pendingCount.textContent = counts.pending;
        if (assignedCount) assignedCount.textContent = counts.assigned;
        if (fixedCount) fixedCount.textContent = counts.fixed;
        if (invalidCount) invalidCount.textContent = counts.invalid;

        const searchInput = document.getElementById("complaintSearch");
        const filterInput = document.getElementById("complaintFilter");

        function renderMyReports() {
            const searchText = searchInput
                ? searchInput.value.toLowerCase().trim()
                : "";

            const selectedStatus = filterInput
                ? filterInput.value
                : "All";

            const filteredReports = myReports.filter(report => {
                const matchesSearch = [
                    report.title,
                    report.category,
                    report.location,
                    report.description
                ].some(value =>
                    String(value || "").toLowerCase().includes(searchText)
                );

                const matchesStatus =
                    selectedStatus === "All" ||
                    report.status === selectedStatus;

                return matchesSearch && matchesStatus;
            });

            reportList.innerHTML = "";

            if (filteredReports.length === 0) {
                reportList.innerHTML =
                    "<p>No matching complaints found.</p>";
                return;
            }

            filteredReports.forEach(report => {
                const card = document.createElement("div");
                card.className = "card shadow-sm p-3 mb-3";

                const submittedDate = report.createdAt
                    ? new Date(report.createdAt).toLocaleDateString()
                    : "Not available";

                card.innerHTML = `
                    <h3>${escapeHTML(report.title)}</h3>

                    <p><strong>Category:</strong>
                        ${escapeHTML(report.category)}
                    </p>

                    <p><strong>Location:</strong>
                        ${escapeHTML(report.location)}
                    </p>

                    <p><strong>Description:</strong>
                        ${escapeHTML(report.description)}
                    </p>

                    <p><strong>Priority:</strong>
                        ${escapeHTML(report.priority || "Medium")}
                    </p>

                    <p><strong>Status:</strong>
                        ${escapeHTML(getStatusLabel(report.status))}
                    </p>

                    <p><strong>Submitted:</strong>
                        ${escapeHTML(submittedDate)}
                    </p>
                `;

                reportList.appendChild(card);
            });
        }

        if (searchInput) {
            searchInput.addEventListener("input", renderMyReports);
        }

        if (filterInput) {
            filterInput.addEventListener("change", renderMyReports);
        }

        renderMyReports();

    } catch (error) {
        console.error("Student Reports Error:", error);
        reportList.innerHTML =
            `<p>${escapeHTML(error.message)}</p>`;
    }
}

// ==========================================
// ADMIN DASHBOARD - READ ALL COMPLAINTS
// ==========================================

async function displayAdminReports() {
    const list = document.getElementById("adminReportList");
    if (!list) return;

    const token = localStorage.getItem("campusToken");

    if (!token || localStorage.getItem("adminLoggedIn") !== "true") {
        list.innerHTML = "<p>Please login as admin.</p>";
        return;
    }

    list.innerHTML = "<p>Loading complaints...</p>";

    try {
        const response = await fetch(`${API_BASE_URL}/api/reports`, {
            method: "GET",
            headers: getAdminHeaders()
        });

        const reports = await readJSON(response);

        if (!response.ok || !Array.isArray(reports)) {
            throw new Error(
                reports.message || "Could not load complaints."
            );
        }

        const counts = {
            total: reports.length,
            pending: reports.filter(r => r.status === "Created").length,
            assigned: reports.filter(r => r.status === "Assigned").length,
            fixed: reports.filter(r => r.status === "Fixed").length,
            invalid: reports.filter(r => r.status === "Invalid").length
        };

        const total = document.getElementById("totalCount");
        const pending = document.getElementById("pendingCount");
        const assigned = document.getElementById("assignedCount");
        const fixed = document.getElementById("fixedCount");
        const invalid = document.getElementById("invalidCount");

        if (total) total.textContent = counts.total;
        if (pending) pending.textContent = counts.pending;
        if (assigned) assigned.textContent = counts.assigned;
        if (fixed) fixed.textContent = counts.fixed;
        if (invalid) invalid.textContent = counts.invalid;

        list.innerHTML = "";

        if (reports.length === 0) {
            list.innerHTML = "<p>No complaints submitted yet.</p>";
            return;
        }

        reports.forEach(report => {
            const id = report.id || report._id;

            const card = document.createElement("div");
            card.className = "card shadow-sm p-3 mb-3";

            let buttons = "";

            if (report.status === "Created") {
                buttons = `
                    <button onclick="assignReport('${id}')">
                        Assign
                    </button>

                    <button onclick="markInvalid('${id}')">
                        Invalid
                    </button>
                `;
            }

            else if (report.status === "Assigned") {
                buttons = `
                    <button onclick="fixReport('${id}')">
                        Mark Fixed
                    </button>

                    <button onclick="markInvalid('${id}')">
                        Invalid
                    </button>
                `;
            }

            buttons += `
                <button onclick="deleteReport('${id}')">
                    Delete
                </button>
            `;

            card.innerHTML = `
                <h3>${escapeHTML(report.title)}</h3>

                <p><strong>Category:</strong>
                    ${escapeHTML(report.category)}
                </p>

                <p><strong>Location:</strong>
                    ${escapeHTML(report.location)}
                </p>

                <p><strong>Description:</strong>
                    ${escapeHTML(report.description)}
                </p>

                <p><strong>Priority:</strong>
                    ${escapeHTML(report.priority || "Medium")}
                </p>

                <p><strong>Status:</strong>
                    ${escapeHTML(getStatusLabel(report.status))}
                </p>

                ${buttons}
            `;

            list.appendChild(card);
        });

    } catch (error) {
        console.error("Admin Dashboard Error:", error);

        list.innerHTML = `
            <p>Could not load complaints.</p>
            <p>${escapeHTML(error.message)}</p>
        `;
    }
}

// ==========================================
// ADMIN COMPLAINT ACTIONS - UPDATE
// ==========================================

function assignReport(id) {
    updateReportStatus(id, "Assigned");
}

function fixReport(id) {
    updateReportStatus(id, "Fixed");
}

function markInvalid(id) {
    updateReportStatus(id, "Invalid");
}

async function updateReportStatus(id, status) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/reports/${id}`, {
            method: "PUT",
            headers: getAdminHeaders(),
            body: JSON.stringify({ status })
        });

        const data = await readJSON(response);

        if (!response.ok) {
            throw new Error(data.message || "Could not update complaint.");
        }

        showMessage("Complaint status updated to " + status + "!");

        await displayAdminReports();

    } catch (error) {
        console.error("Update Status Error:", error);
        showMessage(error.message, "error");
    }
}

// ==========================================
// ADMIN DELETE COMPLAINT - DELETE
// ==========================================

async function deleteReport(id) {
    try {
        const response = await fetch(`${API_BASE_URL}/api/reports/${id}`, {
            method: "DELETE",
            headers: getAdminHeaders()
        });

        const data = await readJSON(response);

        if (!response.ok) {
            throw new Error(data.message || "Could not delete complaint.");
        }

        showMessage("Complaint deleted successfully!");

        await displayAdminReports();

    } catch (error) {
        console.error("Delete Complaint Error:", error);
        showMessage(error.message, "error");
    }
}

// ==========================================
// STUDENT REGISTRATION
// ==========================================

async function registerUser(event) {
    event.preventDefault();

    const name = document.getElementById("regName").value;
    const email = document.getElementById("regEmail").value;
    const password = document.getElementById("regPassword").value;

    try {
        const response = await fetch(`${API_BASE_URL}/api/register`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, email, password })
        });

        const data = await readJSON(response);

        if (!response.ok) {
            throw new Error(data.message || "Registration failed.");
        }

        showMessage("Registration successful! Please login!");

        setTimeout(() => {
            window.location.href = "login.html";
        }, 1000);

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// ==========================================
// STUDENT LOGIN
// ==========================================

async function loginUser(event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;

    try {
        const response = await fetch(`${API_BASE_URL}/api/login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await readJSON(response);

        if (!response.ok) {
            throw new Error(data.message || "Login failed.");
        }

        if (data.user.role !== "student") {
            throw new Error("Please use the admin login page.");
        }

        localStorage.removeItem("adminLoggedIn");

        localStorage.setItem("loggedInUser", JSON.stringify(data.user));
        localStorage.setItem("campusToken", data.token);

        showMessage("Login successful! Welcome " + data.user.name);

        setTimeout(() => {
            window.location.href = "index.html";
        }, 1000);

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// ==========================================
// LOGOUT
// ==========================================

function logoutUser() {
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("adminLoggedIn");
    localStorage.removeItem("campusToken");

    window.location.href = "login.html";
}

// ==========================================
// ADMIN LOGIN
// ==========================================

async function adminLogin(event) {
    event.preventDefault();

    const email = document.getElementById("adminUsername").value;
    const password = document.getElementById("adminPassword").value;

    try {
        const response = await fetch(`${API_BASE_URL}/api/admin-login`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, password })
        });

        const data = await readJSON(response);

        if (!response.ok) {
            throw new Error(data.message || "Admin login failed.");
        }

        localStorage.removeItem("loggedInUser");
        localStorage.setItem("adminLoggedIn", "true");
        localStorage.setItem("campusToken", data.token);

        showMessage("Admin Login Successful!");

        window.location.href = "admin.html";

    } catch (error) {
        showMessage(error.message, "error");
    }
}

// ==========================================
// AUTOMATIC PAGE LOADING
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    if (document.getElementById("adminReportList")) {
        displayAdminReports();
    }

    if (document.getElementById("reportList")) {
        displayReports();
    }

});
