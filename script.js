
// ==================================================
// SMART TRAFFIC MANAGEMENT SYSTEM
// Lesson 10: Traffic Analytics using Chart.js
// ==================================================

console.log("Smart Traffic Management System Started!");


// ==================================================
// 1. GLOBAL CONFIGURATION
// ==================================================

const directions = ["north", "south", "east", "west"];

const initialTrafficCounts = {
    north: 4,
    south: 8,
    east: 20,
    west: 12
};

const trafficCounts = {
    ...initialTrafficCounts
};


// ==================================================
// 2. TRAFFIC SIGNAL STAGES
// ==================================================

const stages = [

    {
        name: "North-South Green",
        message: "North and South traffic can move.",
        green: ["north", "south"]
    },

    {
        name: "North-South Yellow",
        message: "North and South traffic prepare to stop.",
        duration: 3,
        yellow: ["north", "south"]
    },

    {
        name: "All Red",
        message: "All directions must stop. Clearing junction.",
        duration: 2
    },

    {
        name: "East-West Green",
        message: "East and West traffic can move.",
        green: ["east", "west"]
    },

    {
        name: "East-West Yellow",
        message: "East and West traffic prepare to stop.",
        duration: 3,
        yellow: ["east", "west"]
    },

    {
        name: "All Red",
        message: "All directions must stop. Clearing junction.",
        duration: 2
    }

];


// ==================================================
// 3. SYSTEM VARIABLES
// ==================================================

let currentStage = 2;
let remainingTime = 2;

let timer = null;
let isRunning = false;
let hasStarted = false;

let emergencyMode = null;
let emergencyDirection = null;
let emergencyVehicle = null;

let emergencyAlertCount = 0;
let resumeStage = 0;

let automaticUpdateCounter = 0;

const AUTO_UPDATE_INTERVAL = 3;


// ==================================================
// 4. LESSON 10 - ANALYTICS VARIABLES
// ==================================================

let trafficTrendChart = null;
let trafficComparisonChart = null;

// Store the latest 20 traffic readings.
const trafficHistory = [];

const MAX_HISTORY_POINTS = 20;


// ==================================================
// 5. ACTIVITY HISTORY
// ==================================================

function addActivity(message) {

    const activityList = document.getElementById("activity-list");

    const emptyMessage =
        activityList.querySelector(".empty-history");

    if (emptyMessage) {
        emptyMessage.remove();
    }

    const item = document.createElement("div");

    item.className = "activity-item";

    const description = document.createElement("span");
    description.textContent = message;

    const time = document.createElement("span");

    time.className = "activity-time";

    time.textContent = new Date().toLocaleTimeString();

    item.appendChild(description);
    item.appendChild(time);

    activityList.prepend(item);

    while (activityList.children.length > 10) {
        activityList.lastElementChild.remove();
    }

}


// ==================================================
// 6. TRAFFIC DENSITY CLASSIFICATION
// ==================================================

function getDensity(count) {

    if (count <= 5) {
        return "LOW";
    }

    if (count <= 15) {
        return "MEDIUM";
    }

    return "HIGH";

}


// ==================================================
// 7. DYNAMIC GREEN TIME CALCULATION
// ==================================================

function getGreenDuration(roads) {

    let totalVehicles = 0;

    roads.forEach(road => {
        totalVehicles += trafficCounts[road];
    });

    if (totalVehicles <= 10) {
        return 5;
    }

    if (totalVehicles <= 30) {
        return 10;
    }

    return 15;

}


// ==================================================
// 8. UPDATE DENSITY DISPLAY
// ==================================================

function updateDensityDisplay() {

    directions.forEach(direction => {

        const density = getDensity(
            trafficCounts[direction]
        );

        const element = document.getElementById(
            direction + "-density"
        );

        element.textContent =
            density + " (" +
            trafficCounts[direction] +
            " vehicles)";

        element.className = density.toLowerCase();

        const input = document.getElementById(
            direction + "-count"
        );

        if (input) {
            input.value = trafficCounts[direction];
        }

    });

    updateStatistics();

    // Lesson 10: Refresh analytics whenever counts change.
    updateAnalytics();

}


// ==================================================
// 9. MANUAL TRAFFIC DENSITY UPDATE
// ==================================================

function updateDensity() {

    const newCounts = {};

    for (const direction of directions) {

        const input = document.getElementById(
            direction + "-count"
        );

        const count = Number(input.value);

        if (
            input.value.trim() === "" ||
            !Number.isInteger(count) ||
            count < 0 ||
            count > 100
        ) {

            alert(
                "Please enter a whole number between 0 and 100 for all roads."
            );

            return;

        }

        newCounts[direction] = count;

    }

    Object.assign(trafficCounts, newCounts);

    updateDensityDisplay();
    updateRouteRecommendations();

    // Save a reading for the traffic trend chart.
    recordTrafficSnapshot();

    let busiestRoad = directions[0];

    directions.forEach(direction => {

        if (
            trafficCounts[direction] >
            trafficCounts[busiestRoad]
        ) {

            busiestRoad = direction;

        }

    });

    const result = document.getElementById("density-result");

    result.textContent =
        busiestRoad.toUpperCase() +
        " road has the highest traffic with " +
        trafficCounts[busiestRoad] +
        " vehicles. Green timing will adjust when its phase begins.";

    addActivity("Traffic density information manually updated.");

}


// ==================================================
// 10. SMART ROUTE RECOMMENDATION
// ==================================================

function updateRouteRecommendations() {

    const routeOptions = directions.map(direction => ({
        direction: direction,
        count: trafficCounts[direction]
    }));

    const lowestCount = Math.min(
        ...routeOptions.map(route => route.count)
    );

    const bestRoutes = routeOptions.filter(
        route => route.count === lowestCount
    );

    const recommendedElement =
        document.getElementById("recommended-route");

    const countElement =
        document.getElementById("recommended-count");

    const reasonElement =
        document.getElementById("route-reason");

    const routeList =
        document.getElementById("route-list");

    if (
        !recommendedElement ||
        !countElement ||
        !reasonElement ||
        !routeList
    ) {
        return;
    }

    const bestNames = bestRoutes.map(
        route => route.direction.toUpperCase()
    );

    recommendedElement.textContent = bestNames.join(" / ");
    countElement.textContent = lowestCount;

    if (bestRoutes.length === 1) {

        reasonElement.textContent =
            bestNames[0] + " has the lowest traffic count.";

    } else {

        reasonElement.textContent =
            "There is a tie. These directions share the lowest traffic count.";

    }

    routeList.innerHTML = "";

    const maximumCount = Math.max(
        1,
        ...routeOptions.map(item => item.count)
    );

    routeOptions.forEach(route => {

        const row = document.createElement("div");
        row.className = "route-row";

        const name = document.createElement("span");
        name.className = "route-name";
        name.textContent = route.direction;

        const track = document.createElement("div");
        track.className = "route-bar-track";

        const fill = document.createElement("div");
        fill.className = "route-bar-fill";

        fill.style.width =
            (route.count / maximumCount * 100) + "%";

        const isBest = route.count === lowestCount;

        if (isBest) {
            fill.classList.add("best-route");
        }

        track.appendChild(fill);

        const value = document.createElement("span");
        value.className = "route-value";
        value.textContent = route.count + " vehicles";

        if (isBest) {

            const marker = document.createElement("small");
            marker.textContent = "BEST";

            value.appendChild(marker);

        }

        row.appendChild(name);
        row.appendChild(track);
        row.appendChild(value);

        routeList.appendChild(row);

    });

}


// ==================================================
// 11. UPDATE DASHBOARD STATISTICS
// ==================================================

function updateStatistics() {

    let congested = 0;

    directions.forEach(direction => {

        if (getDensity(trafficCounts[direction]) === "HIGH") {
            congested++;
        }

    });

    document.getElementById("congested-roads")
        .textContent = congested;

    document.getElementById("active-signals")
        .textContent = "4";

    document.getElementById("emergency-alerts")
        .textContent = emergencyAlertCount;

}


// ==================================================
// 12. LESSON 10 - INITIALIZE CHARTS
// ==================================================

function initializeAnalytics() {

    // Check whether Chart.js has loaded.
    if (typeof Chart === "undefined") {

        console.error(
            "Chart.js could not be loaded. Check your internet connection."
        );

        return;

    }


    // ----------------------------------------------
    // LINE CHART: LIVE TRAFFIC TRENDS
    // ----------------------------------------------

    const trendCanvas = document.getElementById(
        "traffic-trend-chart"
    );

    trafficTrendChart = new Chart(trendCanvas, {

        type: "line",

        data: {

            labels: [],

            datasets: [

                {
                    label: "North",
                    data: [],
                    borderColor: "#38bdf8",
                    backgroundColor: "rgba(56,189,248,0.15)",
                    tension: 0.3,
                    borderWidth: 2
                },

                {
                    label: "South",
                    data: [],
                    borderColor: "#4ade80",
                    backgroundColor: "rgba(74,222,128,0.15)",
                    tension: 0.3,
                    borderWidth: 2
                },

                {
                    label: "East",
                    data: [],
                    borderColor: "#facc15",
                    backgroundColor: "rgba(250,204,21,0.15)",
                    tension: 0.3,
                    borderWidth: 2
                },

                {
                    label: "West",
                    data: [],
                    borderColor: "#f87171",
                    backgroundColor: "rgba(248,113,113,0.15)",
                    tension: 0.3,
                    borderWidth: 2
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            animation: {
                duration: 300
            },

            plugins: {

                legend: {
                    labels: {
                        color: "#cbd5e1"
                    }
                }

            },

            scales: {

                x: {
                    ticks: {
                        color: "#94a3b8"
                    },
                    grid: {
                        color: "rgba(148,163,184,0.12)"
                    }
                },

                y: {
                    beginAtZero: true,
                    suggestedMax: 25,

                    ticks: {
                        color: "#94a3b8",
                        precision: 0
                    },

                    grid: {
                        color: "rgba(148,163,184,0.12)"
                    }

                }

            }

        }

    });


    // ----------------------------------------------
    // BAR CHART: ROAD TRAFFIC COMPARISON
    // ----------------------------------------------

    const comparisonCanvas = document.getElementById(
        "traffic-comparison-chart"
    );

    trafficComparisonChart = new Chart(comparisonCanvas, {

        type: "bar",

        data: {

            labels: ["North", "South", "East", "West"],

            datasets: [

                {
                    label: "Vehicles",
                    data: [4, 8, 20, 12],

                    backgroundColor: [
                        "#38bdf8",
                        "#4ade80",
                        "#facc15",
                        "#f87171"
                    ],

                    borderRadius: 7,
                    borderWidth: 0
                }

            ]

        },

        options: {

            responsive: true,
            maintainAspectRatio: false,

            animation: {
                duration: 300
            },

            plugins: {

                legend: {
                    labels: {
                        color: "#cbd5e1"
                    }
                }

            },

            scales: {

                x: {
                    ticks: {
                        color: "#94a3b8"
                    },

                    grid: {
                        display: false
                    }
                },

                y: {
                    beginAtZero: true,

                    ticks: {
                        color: "#94a3b8",
                        precision: 0
                    },

                    grid: {
                        color: "rgba(148,163,184,0.12)"
                    }

                }

            }

        }

    });

}


// ==================================================
// 13. LESSON 10 - UPDATE ANALYTICS FIGURES
// ==================================================

function updateAnalytics() {

    const totalVehicles = directions.reduce(
        (total, direction) => {
            return total + trafficCounts[direction];
        },
        0
    );


    // Find busiest road.
    const highestCount = Math.max(
        ...directions.map(direction => trafficCounts[direction])
    );

    const busiestRoads = directions.filter(
        direction => trafficCounts[direction] === highestCount
    );


    // Find least congested road.
    const lowestCount = Math.min(
        ...directions.map(direction => trafficCounts[direction])
    );

    const leastBusyRoads = directions.filter(
        direction => trafficCounts[direction] === lowestCount
    );


    // Calculate average traffic per road.
    const averageTraffic = Math.round(
        totalVehicles / directions.length
    );


    // Update analytics cards.
    document.getElementById("analytics-total")
        .textContent = totalVehicles;

    document.getElementById("analytics-busiest")
        .textContent = busiestRoads
            .map(road => road.toUpperCase())
            .join(" / ");

    document.getElementById("analytics-busiest-count")
        .textContent = highestCount + " vehicles";

    document.getElementById("analytics-least")
        .textContent = leastBusyRoads
            .map(road => road.toUpperCase())
            .join(" / ");

    document.getElementById("analytics-least-count")
        .textContent = lowestCount + " vehicles";

    document.getElementById("analytics-average")
        .textContent = averageTraffic;


    // Update bar chart if it has been initialized.
    if (trafficComparisonChart) {

        trafficComparisonChart.data.datasets[0].data =
            directions.map(direction => trafficCounts[direction]);

        trafficComparisonChart.update("none");

    }

}


// ==================================================
// 14. LESSON 10 - RECORD TRAFFIC HISTORY
// ==================================================

function recordTrafficSnapshot() {

    const timeLabel = new Date().toLocaleTimeString();

    const snapshot = {
        time: timeLabel,
        north: trafficCounts.north,
        south: trafficCounts.south,
        east: trafficCounts.east,
        west: trafficCounts.west
    };

    trafficHistory.push(snapshot);


    // Keep only the latest 20 readings.
    if (trafficHistory.length > MAX_HISTORY_POINTS) {
        trafficHistory.shift();
    }


    // Update the line chart.
    if (trafficTrendChart) {

        trafficTrendChart.data.labels =
            trafficHistory.map(item => item.time);

        trafficTrendChart.data.datasets[0].data =
            trafficHistory.map(item => item.north);

        trafficTrendChart.data.datasets[1].data =
            trafficHistory.map(item => item.south);

        trafficTrendChart.data.datasets[2].data =
            trafficHistory.map(item => item.east);

        trafficTrendChart.data.datasets[3].data =
            trafficHistory.map(item => item.west);

        trafficTrendChart.update("none");

    }

}


// ==================================================
// 15. UPDATE TRAFFIC SIGNAL LIGHTS
// ==================================================

function updateSignals() {

    directions.forEach(direction => {

        const signal = document.querySelector(
            ".signal-" + direction
        );

        signal.querySelectorAll(".light").forEach(light => {
            light.classList.remove("active");
        });

        let activeColor = "red";

        if (emergencyMode === "active") {

            if (direction === emergencyDirection) {
                activeColor = "green";
            }

        } else {

            const stage = stages[currentStage];

            if (
                stage.green &&
                stage.green.includes(direction)
            ) {
                activeColor = "green";
            }

            if (
                stage.yellow &&
                stage.yellow.includes(direction)
            ) {
                activeColor = "yellow";
            }

        }

        signal.querySelector("." + activeColor)
            .classList.add("active");

    });

}


// ==================================================
// 16. CONTROL VEHICLE MOVEMENT
// ==================================================

function updateVehicleMovement() {

    directions.forEach(direction => {

        const vehicle = document.querySelector(
            ".vehicle-" + direction
        );

        let shouldMove = false;

        if (isRunning) {

            if (emergencyMode === "active") {

                shouldMove = direction === emergencyDirection;

            } else {

                const stage = stages[currentStage];

                shouldMove = Boolean(
                    stage.green &&
                    stage.green.includes(direction)
                );

            }

        }

        vehicle.classList.toggle("moving", shouldMove);

    });

}


// ==================================================
// 17. UPDATE DASHBOARD
// ==================================================

function updateDashboard() {

    const phase = document.getElementById("current-phase");

    const countdown = document.getElementById("countdown");

    const message = document.getElementById("signal-message");


    if (emergencyMode === "active") {

        phase.textContent =
            "EMERGENCY: " + emergencyDirection.toUpperCase();

        message.textContent =
            emergencyVehicle + " priority signal active.";

    }

    else if (emergencyMode === "pending") {

        phase.textContent = "Emergency Transition";

        message.textContent =
            "Preparing safe signal transition for emergency vehicle.";

    }

    else if (emergencyMode === "clearance") {

        phase.textContent = "Emergency Clearance";

        message.textContent =
            "All signals red. Preparing to resume normal traffic.";

    }

    else {

        phase.textContent = stages[currentStage].name;

        message.textContent = stages[currentStage].message;

    }

    countdown.textContent = remainingTime;

    updateSignals();
    updateVehicleMovement();

}


// ==================================================
// 18. START A NORMAL TRAFFIC STAGE
// ==================================================

function startStage(index) {

    currentStage = index;

    const stage = stages[currentStage];

    if (stage.green) {

        remainingTime = getGreenDuration(stage.green);

    } else {

        remainingTime = stage.duration;

    }

    updateDashboard();

    if (stage.green) {

        addActivity(
            stage.name +
            " signal activated for " +
            remainingTime +
            " seconds."
        );

    }

}


// ==================================================
// 19. EMERGENCY STATUS MESSAGE
// ==================================================

function updateEmergencyMessage(message) {

    document.getElementById("emergency-message")
        .textContent = message;

}


// ==================================================
// 20. ACTIVATE EMERGENCY
// ==================================================

function activateEmergency() {

    if (emergencyMode !== null) {

        updateEmergencyMessage(
            "An emergency request is already pending or active."
        );

        return;

    }

    emergencyVehicle =
        document.getElementById("emergency-type").value;

    emergencyDirection =
        document.getElementById("emergency-direction").value;

    emergencyMode = "pending";

    emergencyAlertCount++;

    updateStatistics();

    updateEmergencyMessage(
        emergencyVehicle +
        " requested priority from " +
        emergencyDirection.toUpperCase() + " direction."
    );

    addActivity(
        emergencyVehicle +
        " emergency requested from " +
        emergencyDirection.toUpperCase() + "."
    );


    if (!isRunning) {

        currentStage = 2;

        remainingTime = 2;

        updateDashboard();

        updateEmergencyMessage(
            "Emergency request pending. Start traffic to begin safe clearance."
        );

        return;

    }


    if (stages[currentStage].green) {

        if (currentStage === 0) {
            startStage(1);
        }

        else if (currentStage === 3) {
            startStage(4);
        }

    }

    updateDashboard();

}


// ==================================================
// 21. START EMERGENCY GREEN
// ==================================================

function startEmergency() {

    emergencyMode = "active";

    remainingTime = 10;

    updateEmergencyMessage(
        emergencyVehicle +
        " has received green signal from " +
        emergencyDirection.toUpperCase() + "."
    );

    updateDashboard();

    addActivity(
        emergencyVehicle +
        " received emergency green priority."
    );

}


// ==================================================
// 22. FINISH EMERGENCY
// ==================================================

function finishEmergency() {

    emergencyMode = "clearance";

    currentStage = 2;

    remainingTime = 2;

    updateEmergencyMessage(
        "Emergency phase completed. All signals are red for clearance."
    );

    updateDashboard();

    addActivity(
        "Emergency phase completed. Junction clearance started."
    );

}


// ==================================================
// 23. NEXT TRAFFIC STAGE
// ==================================================

function nextStage() {

    if (emergencyMode === "active") {

        finishEmergency();

        return;

    }


    if (emergencyMode === "clearance") {

        emergencyMode = null;

        emergencyDirection = null;

        emergencyVehicle = null;

        updateEmergencyMessage(
            "Emergency completed. Normal traffic resumed."
        );

        addActivity("Normal traffic cycle resumed.");

        startStage(resumeStage);

        return;

    }


    if (
        emergencyMode === "pending" &&
        (currentStage === 2 || currentStage === 5)
    ) {

        startEmergency();

        return;

    }


    const next = (currentStage + 1) % stages.length;

    if (next === 2) {
        resumeStage = 3;
    }

    else if (next === 5) {
        resumeStage = 0;
    }

    startStage(next);

}


// ==================================================
// 24. LESSON 9 - AUTOMATIC TRAFFIC SIMULATION
// ==================================================

function randomNumber(min, max) {

    return Math.floor(
        Math.random() * (max - min + 1)
    ) + min;

}


function simulateTrafficFlow() {

    // Step 1: Random vehicles arrive on all roads.

    directions.forEach(direction => {

        const arrivingVehicles = randomNumber(0, 2);

        trafficCounts[direction] += arrivingVehicles;

    });


    // Step 2: Find roads with green signals.

    let movingDirections = [];

    if (emergencyMode === "active") {

        movingDirections = [emergencyDirection];

    } else {

        const stage = stages[currentStage];

        if (stage.green) {
            movingDirections = stage.green;
        }

    }


    // Step 3: Vehicles leave roads with green signals.

    movingDirections.forEach(direction => {

        const leavingVehicles = randomNumber(1, 3);

        trafficCounts[direction] -= leavingVehicles;

        if (trafficCounts[direction] < 0) {
            trafficCounts[direction] = 0;
        }

    });


    // Step 4: Keep counts within 0 to 100.

    directions.forEach(direction => {

        if (trafficCounts[direction] > 100) {
            trafficCounts[direction] = 100;
        }

    });


    // Step 5: Refresh dashboard information.

    updateDensityDisplay();

    updateRouteRecommendations();


    // Step 6: Record this reading for analytics.
    recordTrafficSnapshot();


    automaticUpdateCounter++;

    if (automaticUpdateCounter % 5 === 0) {

        addActivity(
            "Automatic traffic simulation updated vehicle counts."
        );

    }

}


// ==================================================
// 25. TIMER FUNCTION
// ==================================================

function tick() {

    remainingTime--;

    if (remainingTime <= 0) {

        nextStage();

    } else {

        updateDashboard();

    }


    // Update traffic every three timer ticks.

    tick.trafficCounter = (tick.trafficCounter || 0) + 1;

    if (tick.trafficCounter >= AUTO_UPDATE_INTERVAL) {

        tick.trafficCounter = 0;

        simulateTrafficFlow();

    }

}


// ==================================================
// 26. START TRAFFIC
// ==================================================

function startTraffic() {

    if (isRunning) return;

    isRunning = true;


    if (!hasStarted && emergencyMode === null) {

        hasStarted = true;

        startStage(0);

    }

    else if (!hasStarted && emergencyMode === "pending") {

        hasStarted = true;

        currentStage = 2;

        remainingTime = 2;

        updateDashboard();

    }

    else {

        hasStarted = true;

        updateDashboard();

    }


    timer = setInterval(tick, 1000);

    addActivity("Traffic simulation started.");

}


// ==================================================
// 27. PAUSE TRAFFIC
// ==================================================

function pauseTraffic() {

    if (!isRunning) return;

    clearInterval(timer);

    timer = null;

    isRunning = false;

    updateVehicleMovement();

    document.getElementById("signal-message")
        .textContent = "Traffic simulation paused.";

    addActivity("Traffic simulation paused.");

}


// ==================================================
// 28. RESET TRAFFIC
// ==================================================

function resetTraffic() {

    clearInterval(timer);

    timer = null;

    isRunning = false;

    hasStarted = false;

    currentStage = 2;

    remainingTime = 2;

    emergencyMode = null;

    emergencyDirection = null;

    emergencyVehicle = null;

    emergencyAlertCount = 0;

    resumeStage = 0;

    automaticUpdateCounter = 0;

    tick.trafficCounter = 0;


    // Restore original traffic counts.

    Object.assign(trafficCounts, initialTrafficCounts);


    // Update all displays.

    updateDensityDisplay();

    updateRouteRecommendations();

    updateDashboard();


    document.getElementById("current-phase")
        .textContent = "System Stopped";

    document.getElementById("signal-message")
        .textContent =
            "Press Start to begin traffic control.";

    updateEmergencyMessage("No active emergency.");

    updateStatistics();


    // Record reset values in analytics.
    recordTrafficSnapshot();

    addActivity("System reset. Original traffic counts restored.");

}


// ==================================================
// 29. BUTTON EVENT LISTENERS
// ==================================================

document.getElementById("start-btn")
    .addEventListener("click", startTraffic);

document.getElementById("pause-btn")
    .addEventListener("click", pauseTraffic);

document.getElementById("reset-btn")
    .addEventListener("click", resetTraffic);

document.getElementById("update-density")
    .addEventListener("click", updateDensity);

document.getElementById("emergency-btn")
    .addEventListener("click", activateEmergency);


// ==================================================
// 30. INITIAL APPLICATION SETUP
// ==================================================

// Initialize Chart.js before recording traffic readings.
initializeAnalytics();

updateDensityDisplay();

updateRouteRecommendations();

recordTrafficSnapshot();

resetTraffic();


console.log("All traffic management modules initialized.");

console.log("Lesson 10: Traffic Analytics Ready.");


// ==================================================
// END OF APPLICATION
// ==================================================
