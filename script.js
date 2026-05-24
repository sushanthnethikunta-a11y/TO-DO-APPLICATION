Notification.requestPermission();

function addTask(){
    let input = document.getElementById("taskInput");
    let task = input.value.trim();
    let priority = document.getElementById("priority").value;
    let dueDate = document.getElementById("duedate").value;
    let dueTime = document.getElementById("duetime").value;

    if(task === ""){
        alert("Please enter a task");
        return;
    }

    let li = document.createElement("li");
    li.className = priority.toLowerCase();
    li.innerHTML = `
        <span onclick="completeTask(this)" class="${priority.toLowerCase()}">
            ${task} - ${priority} -${dueDate} -${dueTime}
        </span>
        <button class="edit-btn" onclick="editTask(this)">✏️</button>
        <button class="delete-btn" onclick="deleteTask(this)">🗑️</button>
    `;

    document.getElementById("taskList").appendChild(li);
    addDoc(collection(db, "tasks"), {
    task: task,
    priority: priority,
    dueDate: dueDate,
    dueTime: dueTime,
    completed: false
});
    saveTasks();
    updateTaskCounter();
    showAISuggestion();
    input.value = "";
}

function deleteTask(button){
    button.parentElement.remove();
    saveTasks();
    updateTaskCounter();
    showAISuggestion();
}

function editTask(button){
    let li = button.parentElement;
    let span = li.querySelector("span");
    let updatedTask = prompt("Edit your task:", span.innerText);
    if(updatedTask !== null){
        span.innerText = updatedTask;
        saveTasks();
        updateTaskCounter();
    }
}

function completeTask(task){
    let li = task.parentElement;
    li.classList.toggle("completed");
    saveTasks();
    updateTaskCounter();
    showAISuggestion();
}

function updateTaskCounter(){
    let total = document.querySelectorAll("#taskList li").length;
    let completed = document.querySelectorAll("#taskList li.completed").length;
    let pending = total - completed;

    document.getElementById("totalTasks").innerText = total;
    document.getElementById("CompletedTasks").innerText = completed;
    document.getElementById("pendingTasks").innerText = pending;
}

async function showAISuggestion(){
    let tasks = document.querySelectorAll("#taskList li");
    let total = tasks.length;
    let completed = document.querySelectorAll("#taskList li.completed").length;
    let pending = total - completed;

    let taskNames = [];
    tasks.forEach(li => {
        let span = li.querySelector("span");
        if(span) taskNames.push(span.innerText.trim());
    });

    let aiBox = document.getElementById("aiSuggestion");

    if(total === 0){
        aiBox.innerText = "🤖 Add a task to get AI suggestions!";
        return;
    }

    aiBox.innerText = "🤖 Thinking...";

    try {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                model: "claude-sonnet-4-20250514",
                max_tokens: 1000,
                messages: [{
                    role: "user",
                    content: `You are a productivity assistant. The user has ${total} tasks (${completed} completed, ${pending} pending): ${taskNames.join(", ")}. Give ONE short encouraging suggestion (max 2 sentences) to help them be productive. No bullet points.`
                }]
            })
        });

        const data = await response.json();
        aiBox.innerText = "🤖 " + (data.content?.[0]?.text || "Keep going, you're doing great!");

    } catch(err) {
        if(pending >= 3){
            aiBox.innerText = "🤖 You have " + pending + " pending tasks. Try tackling high priority ones first!";
        } else if(completed > 0){
            aiBox.innerText = "🤖 Great job completing " + completed + " task(s)! Keep the momentum going.";
        } else {
            aiBox.innerText = "🤖 You have " + total + " task(s). Start with the most important one!";
        }
    }
}

function saveTasks(){
    localStorage.setItem("tasks", document.getElementById("taskList").innerHTML);
}

window.onload = function(){
    document.getElementById("taskList").innerHTML = localStorage.getItem("tasks") || "";
    updateTaskCounter();
    showAISuggestion();
};

function searchTask(){
    let input = document.getElementById("searchInput").value.toLowerCase();
    let taskList = document.getElementById("taskList");
    let tasks = document.querySelectorAll("#taskList li");

    tasks.forEach(function(task){
        let span = task.querySelector("span");
        let originalText = span.getAttribute("data-text");
        if(!originalText){
            originalText = span.innerText;
            span.setAttribute("data-text", originalText);
        }
        let fullText = originalText.toLowerCase();
        if(fullText.includes(input) && input !== ""){
            span.innerHTML = originalText.replace(
                new RegExp(input, "gi"),
                match => `<mark>${match}</mark>`
            );
            taskList.prepend(task);
        } else {
            span.innerHTML = originalText;
        }
    });
}

setInterval(checkReminder, 1000);

function checkReminder(){
    let tasks = document.querySelectorAll("#taskList li");
    let now = new Date();
    let currentDate = now.toISOString().split("T")[0];
    let currentTime = now.toTimeString().slice(0,5);

    tasks.forEach(function(task){
        let text = task.innerText;
        if(
            text.includes(currentDate) &&
            text.includes(currentTime) &&
            !task.classList.contains("reminded")
        ){
            new Notification("🔔 Task Reminder", { body: text });
            task.classList.add("reminded");
        }
    });
}