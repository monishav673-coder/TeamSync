const memberContainer = document.getElementById("memberContainer");
const availableCount = document.getElementById("availableCount");
const totalStat = document.getElementById("totalStat");
const availabilityRate = document.getElementById("availabilityRate");
const searchInput = document.getElementById("searchInput");
const emptyMessage = document.getElementById("emptyMessage");
const errorMessage = document.getElementById("errorMessage");

let members = [];
let activeFilter = "all";
const pendingIds = new Set();

async function loadMembers() {
    try {
        if (errorMessage) errorMessage.textContent = "";
        if (memberContainer) {
            memberContainer.innerHTML =
                '<p class="loading-message">Loading your team...</p>';
        }

        const response = await fetch("/members");

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data)) {
            throw new Error("Invalid API response.");
        }

        members = data;
        renderMembers();

    } catch (error) {
        console.error("Team loading error:", error);

        if (memberContainer) {
            memberContainer.innerHTML = "";
        }

        if (errorMessage) {
            errorMessage.textContent =
                "Unable to load team members. Please refresh the page.";
        }
    }
}

function updateStats() {
    const total = members.length;
    const available = members.filter(
        member => Number(member.available) === 1 ||
                  member.available === true
    ).length;

    const percentage = total
        ? Math.round((available / total) * 100)
        : 0;

    if (availableCount) availableCount.textContent = available;
    if (totalStat) totalStat.textContent = total;
    if (availabilityRate) {
        availabilityRate.textContent = percentage + "%";
    }
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function renderMembers() {
    if (!memberContainer) return;

    updateStats();

    const searchText = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const filteredMembers = members.filter(member => {
        const isAvailable =
            Number(member.available) === 1 ||
            member.available === true;

        const matchesSearch =
            String(member.name).toLowerCase().includes(searchText) ||
            String(member.role).toLowerCase().includes(searchText);

        const matchesFilter =
            activeFilter === "all" ||
            (activeFilter === "available" && isAvailable) ||
            (activeFilter === "unavailable" && !isAvailable);

        return matchesSearch && matchesFilter;
    });

    if (filteredMembers.length === 0) {
        memberContainer.innerHTML = "";
        if (emptyMessage) emptyMessage.style.display = "block";
        return;
    }

    if (emptyMessage) emptyMessage.style.display = "none";

    memberContainer.innerHTML = filteredMembers.map(member => {
        const isAvailable =
            Number(member.available) === 1 ||
            member.available === true;

        const name = escapeHTML(member.name);
        const role = escapeHTML(member.role);
        const initial = escapeHTML(
            String(member.name || "?").trim().charAt(0).toUpperCase()
        );

        return `
            <article class="member-card ${isAvailable ? "available" : ""}">
                <div class="member-top">
                    <div class="avatar">${initial}</div>
                    <span class="availability-label">
                        <span class="status-dot"></span>
                        ${isAvailable ? "Available" : "Unavailable"}
                    </span>
                </div>

                <div class="member-info">
                    <h3>${name}</h3>
                    <p>${role}</p>
                </div>

                <div class="member-bottom">
                    <span>Availability</span>
                    <label class="toggle">
                        <input
                            type="checkbox"
                            data-id="${Number(member.id)}"
                            ${isAvailable ? "checked" : ""}
                            ${pendingIds.has(Number(member.id)) ? "disabled" : ""}
                        >
                        <span class="toggle-slider"></span>
                    </label>
                </div>
            </article>
        `;
    }).join("");
}

async function updateAvailability(memberId, newValue) {
    const member = members.find(
        item => Number(item.id) === memberId
    );

    if (!member || pendingIds.has(memberId)) return;

    const oldValue = Number(member.available) === 1 ||
                     member.available === true;

    pendingIds.add(memberId);
    renderMembers();

    try {
        const response = await fetch(`/members/${memberId}`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                available: newValue
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Update failed.");
        }

        member.available = result.available;

    } catch (error) {
        console.error("Availability update error:", error);
        member.available = oldValue;

        if (errorMessage) {
            errorMessage.textContent =
                "Could not update availability. Please try again.";
        }

    } finally {
        pendingIds.delete(memberId);
        renderMembers();
    }
}

if (memberContainer) {
    memberContainer.addEventListener("change", event => {
        const checkbox = event.target;

        if (!checkbox.matches('input[type="checkbox"][data-id]')) {
            return;
        }

        const memberId = Number(checkbox.dataset.id);

        updateAvailability(memberId, checkbox.checked);
    });
}

if (searchInput) {
    searchInput.addEventListener("input", renderMembers);
}

document.querySelectorAll("[data-filter]").forEach(button => {
    button.addEventListener("click", () => {
        activeFilter = button.dataset.filter;

        document.querySelectorAll("[data-filter]").forEach(item => {
            item.classList.toggle("active", item === button);
        });

        renderMembers();
    });
});

loadMembers();