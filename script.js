const API_BASE_URL = "https://campusfix-backend-nine.vercel.app";
function showMessage(message, type = "success") {
    let oldMessage = document.getElementById("campusMessage");

    if (oldMessage) {
        oldMessage.remove();
    }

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
function reportIssue() {
    showMessage("Welcome to CampusFix! Let's report your campus issue.");
}

function learnMore() {
    document.querySelector(".features").scrollIntoView({
        behavior: "smooth"
    });
}

async function submitReport(event) {
    event.preventDefault();

    let title = document.getElementById("title").value;
    let category = document.getElementById("category").value;
    let location = document.getElementById("location").value;
    let description = document.getElementById("description").value;

    let user = JSON.parse(localStorage.getItem("loggedInUser"));

    try {
        let response = await fetch(`${API_BASE_URL}/api/reports`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                user_id: user ? user.id : null,
                title,
                category,
                location,
                description
            })
        });

        let data = await response.json();

        if (response.ok) {
            showMessage("Your report has been submitted successfully!");
            document.querySelector("form").reset();
        } else {
            showMessage(data.message, "error");
        }

    } catch (error) {
        showMessage("Cannot connect to server!", "error");
    }
}



async function displayReports() {
    let reportList = document.getElementById("reportList");

    if (!reportList) return;

    try {
        let response = await fetch("const API_BASE_URL = "https://campusfix-backend-nine.vercel.app";/api/reports");
        let reports = await response.json();

        if (!response.ok) {
            throw new Error("Could not fetch reports");
        }

        if (reports.length === 0) {
            reportList.innerHTML = "<p>No reports submitted yet.</p>";
            return;
        }

        reportList.innerHTML = "";

        reports.forEach(function(report) {
            let card = document.createElement("div");
            card.className = "card shadow-sm p-3 mb-3";

            card.innerHTML = `
                <h3>${report.title}</h3>
                <p><strong>Category:</strong> ${report.category}</p>
                <p><strong>Location:</strong> ${report.location}</p>
                <p><strong>Description:</strong> ${report.description}</p>
                <p><strong>Status:</strong> ${report.status}</p>
            `;

            reportList.appendChild(card);
        });

    } catch (error) {
        reportList.innerHTML = "<p>Could not load reports. Please try again.</p>";
    }
}


async function displayAdminReports() {
    let list = document.getElementById("adminReportList");

    if (!list) return;

    try {
        let response = await fetch(`${API_BASE_URL}/api/admin/reports`, {
            headers: {
                "Authorization": `Bearer ${localStorage.getItem("campusToken")}`
            }
        });

        let reports = await response.json();

        if (!response.ok) {
            throw new Error("Could not fetch reports");
        }

        let pendingReports = reports.filter(
            report => report.status !== "Resolved"
        );

        if (pendingReports.length === 0) {
            list.innerHTML = "<p>All complaints are resolved!</p>";
            return;
        }

        list.innerHTML = "";

        pendingReports.forEach(function(report) {
            let card = document.createElement("div");
            card.className = "card shadow-sm p-3 mb-3";

            card.innerHTML = `
                <h3>${report.title}</h3>
                <p>Category: ${report.category}</p>
                <p>Location: ${report.location}</p>
                <p>Description: ${report.description}</p>
                <p>Status: ${report.status}</p>
                <button onclick="resolveReport('${report.id}')">
                    Mark as Resolved
                </button>
            `;

            list.appendChild(card);
        });

    } catch (error) {
        list.innerHTML = "<p>Could not load reports.</p>";
    }
}

async function resolveReport(id) {
    try {
        let response = await fetch(`${API_BASE_URL}/api/reports/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${localStorage.getItem("campusToken")}`
            },
            body: JSON.stringify({
                status: "Resolved"
            })
        });

        let data = await response.json();

        if (response.ok) {
            showMessage("Report marked as Resolved!");
            displayAdminReports();
        } else {
            showMessage(data.message, "error");
        }

    } catch (error) {
        showMessage("Could not update report status.", "error");
    }
}

if (document.getElementById("adminReportList")) {
    displayAdminReports();
}    

async function registerUser(event) {
    event.preventDefault();

    let name = document.getElementById("regName").value;
    let email = document.getElementById("regEmail").value;
    let password = document.getElementById("regPassword").value;

    try {
        let response = await fetch("https://campusfix-backend-nine.vercel.app/api/register", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                name: name,
                email: email,
                password: password
            })
        });

        let data = await response.json();

        if (response.ok) {
            showMessage("Registration successful! Please login!");
            setTimeout(() => {
                window.location.href = "login.html";
            }, 1000);
        } else {
            showMessage(data.message, "error");
        }

    } catch (error) {
        showMessage("Cannot connect to server. Please try again.", "error");
    }
}



async function loginUser(event) {
    event.preventDefault();

    let email = document.getElementById("loginEmail").value;
    let password = document.getElementById("loginPassword").value;

    try {
        let response = await fetch("https://campusfix-backend-nine.vercel.app/api/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                email: email,
                password: password
            })
        });

        let data = await response.json();

        if (response.ok) {
            localStorage.removeItem("adminLoggedIn");
            localStorage.setItem("loggedInUser", JSON.stringify(data.user));
            localStorage.setItem("campusToken", data.token);

            showMessage("Login successful! Welcome " + data.user.name);

            setTimeout(() => {
                window.location.href = "index.html";
            }, 1000);

        } else {
            showMessage(data.message, "error");
        }

    } catch (error) {
        showMessage("Cannot connect to server. Please try again.", "error");
    }
}

function logoutUser() {
    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("adminLoggedIn");

    showMessage("You have logged out successfully!");

    window.location.href = "login.html";
}


async function adminLogin(event) {
    event.preventDefault();

    let email = document.getElementById("adminUsername").value;
    let password = document.getElementById("adminPassword").value;

    try {
        let response = await fetch(`${API_BASE_URL}/api/admin-login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ email, password })
        });

        let data = await response.json();

        if (response.ok) {
            localStorage.setItem("adminLoggedIn", "true");
            localStorage.setItem("campusToken", data.token);

            showMessage("Admin Login Successful!");
            window.location.href = "admin.html";
        } else {
            showMessage(data.message, "error");
        }
    } catch (error) {
        showMessage("Cannot connect to server!", "error");
    }
}
