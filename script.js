
/* ==========================================
   CAMPUSVOICE - SMART STUDENT ASSISTANT
   FULL JAVASCRIPT REPLACEMENT - FIXED
   ========================================== */

/* ---------- ELEMENTS ---------- */

const taskInput = document.getElementById("taskInput");
const addTaskBtn = document.getElementById("addTaskBtn");
const taskList = document.getElementById("taskList");

const totalTasks = document.getElementById("totalTasks");
const completedTasks = document.getElementById("completedTasks");
const taskCount = document.getElementById("taskCount");

const notesInput = document.getElementById("notesInput");
const saveNotesBtn = document.getElementById("saveNotesBtn");
const notesStatus = document.getElementById("notesStatus");
const micStatus = document.getElementById("micStatus");

const micBtn = document.querySelector(
  "#micButton, #micBtn, .mic-button, .voice-btn"
);

const todaySchedule = document.getElementById("todaySchedule");
const tomorrowSchedule = document.getElementById("tomorrowSchedule");


/* ---------- STORAGE ---------- */

let tasks = [];

try {
  tasks = JSON.parse(
    localStorage.getItem("campusvoice_tasks") || "[]"
  );

  if (!Array.isArray(tasks)) tasks = [];
} catch (error) {
  tasks = [];
}

function saveTasks() {
  localStorage.setItem("campusvoice_tasks", JSON.stringify(tasks));
}

function getNotes() {
  return localStorage.getItem("campusvoice_notes") || "";
}

function saveNotes(text) {
  localStorage.setItem("campusvoice_notes", text);
}


/* ---------- MESSAGES ---------- */

function showMessage(message) {
  if (notesStatus) notesStatus.textContent = message;
}

function setMicMessage(message) {
  if (micStatus) micStatus.textContent = message;
}


/* ---------- SPEECH OUTPUT ---------- */

let speechQueue = [];
let speaking = false;

function speak(message) {
  if (!message || !("speechSynthesis" in window)) return;

  speechQueue.push(String(message));
  processSpeech();
}

function processSpeech() {
  if (speaking || speechQueue.length === 0) return;

  const message = speechQueue.shift();
  speaking = true;

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = "en-IN";
  speech.rate = 0.95;
  speech.pitch = 1;
  speech.volume = 1;

  speech.onstart = function () {
    showMessage("Speaking: " + message);
  };

  speech.onend = function () {
    speaking = false;
    setTimeout(processSpeech, 250);
  };

  speech.onerror = function (event) {
    console.log("Speech error:", event.error);
    speaking = false;
    setTimeout(processSpeech, 250);
  };

  try {
    window.speechSynthesis.speak(speech);
  } catch (error) {
    console.error(error);
    speaking = false;
    setTimeout(processSpeech, 250);
  }
}

function stopSpeaking() {
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }

  speechQueue = [];
  speaking = false;
}


/* ---------- HELPERS ---------- */

function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, function (character) {
    return {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[character];
  });
}

function removeWakeWords(text) {
  return String(text || "")
    .replace(/^(hello\s+)?(hey\s+)?campusvoice\s*/i, "")
    .replace(/^hey\s+/i, "")
    .trim();
}


/* ---------- STATISTICS ---------- */

function updateStats() {
  if (totalTasks) totalTasks.textContent = tasks.length;

  if (completedTasks) {
    completedTasks.textContent =
      tasks.filter(task => task.completed).length;
  }

  if (taskCount) {
    taskCount.textContent =
      tasks.length + (tasks.length === 1 ? " task" : " tasks");
  }
}


/* ---------- NOTES ---------- */

function getNoteLines() {
  return getNotes()
    .split("\n")
    .map(line => line.trim())
    .filter(Boolean);
}

function getTodayNotes() {
  return getNoteLines().filter(note =>
    normalize(note).includes("today")
  );
}

function getTomorrowNotes() {
  return getNoteLines().filter(note =>
    normalize(note).includes("tomorrow")
  );
}


/* ---------- SCHEDULE ---------- */

function renderSchedule() {
  const todayNotes = getTodayNotes();
  const tomorrowNotes = getTomorrowNotes();

  if (todaySchedule) {
    todaySchedule.innerHTML = todayNotes.length
      ? todayNotes.map(note => `<p>${escapeHTML(note)}</p>`).join("")
      : "<p>No plans for today.</p>";
  }

  if (tomorrowSchedule) {
    tomorrowSchedule.innerHTML = tomorrowNotes.length
      ? tomorrowNotes.map(note => `<p>${escapeHTML(note)}</p>`).join("")
      : "<p>No plans for tomorrow.</p>";
  }
}


/* ---------- TASK DISPLAY ---------- */

function renderTasks() {
  if (!taskList) {
    updateStats();
    renderSchedule();
    return;
  }

  taskList.innerHTML = "";

  if (tasks.length === 0) {
    taskList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📝</div>
        <h3>No tasks yet</h3>
        <p>Add your first task and start being productive.</p>
      </div>
    `;

    updateStats();
    renderSchedule();
    return;
  }

  tasks.forEach((task, index) => {
    const item = document.createElement("div");
    item.className = "task-item";

    const taskText = document.createElement("span");
    taskText.textContent = task.text;
    taskText.className = task.completed ? "completed" : "";

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const completeBtn = document.createElement("button");
    completeBtn.className = "complete-btn";
    completeBtn.textContent = task.completed ? "Undo" : "Complete";

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.textContent = "Delete";

    completeBtn.onclick = function () {
      tasks[index].completed = !tasks[index].completed;

      saveTasks();
      renderTasks();

      showMessage(
        tasks[index]?.completed
          ? "Task completed!"
          : "Task moved to pending."
      );
    };

    deleteBtn.onclick = function () {
      const deletedName = tasks[index].text;

      tasks.splice(index, 1);

      saveTasks();
      renderTasks();

      showMessage("Deleted: " + deletedName);
    };

    actions.appendChild(completeBtn);
    actions.appendChild(deleteBtn);

    item.appendChild(taskText);
    item.appendChild(actions);

    taskList.appendChild(item);
  });

  updateStats();
  renderSchedule();
}


/* ---------- ADD TASK ---------- */

function addTask(text = "") {
  const value = String(text || taskInput?.value || "").trim();

  if (!value) {
    showMessage("Please enter a task.");
    return false;
  }

  tasks.push({
    text: value,
    completed: false
  });

  saveTasks();
  renderTasks();

  if (taskInput) taskInput.value = "";

  return true;
}

if (addTaskBtn) {
  addTaskBtn.addEventListener("click", function () {
    if (addTask()) showMessage("Task added successfully!");
  });
}

if (taskInput) {
  taskInput.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && addTask()) {
      showMessage("Task added successfully!");
    }
  });
}


/* ---------- QUICK NOTES ---------- */

if (notesInput) {
  notesInput.value = getNotes();
}

if (saveNotesBtn) {
  saveNotesBtn.addEventListener("click", function () {
    saveNotes(notesInput ? notesInput.value : "");
    renderSchedule();
    showMessage("Notes saved successfully!");
  });
}


/* ---------- READ NOTES ---------- */

function readMyNotes() {
  const notes = getNoteLines();

  if (!notes.length) {
    showMessage("You have no saved notes.");
    speak("You have no saved notes.");
    return;
  }

  showMessage("Reading your notes...");
  speak("Here are your notes. " + notes.join(". "));

  document.querySelector(".notes-section")?.scrollIntoView({
    behavior: "smooth"
  });
}

function readLastNote() {
  const notes = getNoteLines();

  if (!notes.length) {
    showMessage("You have no saved notes.");
    speak("You have no saved notes.");
    return;
  }

  const lastNote = notes[notes.length - 1];

  showMessage("Your last note: " + lastNote);
  speak("Your last note is. " + lastNote);
}


/* ---------- TODAY ---------- */

function showTodayPlan() {
  const notes = getTodayNotes();
  const pending = tasks.filter(task => !task.completed);

  const parts = [];

  if (notes.length) parts.push(...notes);

  if (pending.length) {
    parts.push(
      "Your pending tasks are " +
      pending.map(task => task.text).join(", ")
    );
  }

  if (!parts.length) {
    showMessage("Nothing planned for today.");
    speak("You have nothing planned for today.");
    return;
  }

  showMessage("Today: " + parts.join(" | "));
  speak("Here is your plan for today. " + parts.join(". "));

  document.querySelector(".tasks-section")?.scrollIntoView({
    behavior: "smooth"
  });
}


/* ---------- TOMORROW ---------- */

function showTomorrowPlan() {
  const notes = getTomorrowNotes();

  if (!notes.length) {
    showMessage("No notes found for tomorrow.");
    speak("You have no notes for tomorrow.");
    return;
  }

  showMessage("Tomorrow: " + notes.join(" | "));
  speak("Your plan for tomorrow is. " + notes.join(". "));

  document.querySelector(".notes-section")?.scrollIntoView({
    behavior: "smooth"
  });
}


/* ---------- EXAM NOTES ---------- */

function showExamNotes() {
  const notes = getNoteLines().filter(note =>
    normalize(note).includes("exam")
  );

  if (!notes.length) {
    showMessage("No exam notes found.");
    speak("I couldn't find any exam notes.");
    return;
  }

  showMessage("Exam notes: " + notes.join(" | "));
  speak("Here are your exam notes. " + notes.join(". "));
}


/* ---------- SEARCH NOTES ---------- */

function searchNotes(keyword) {
  const notes = getNoteLines().filter(note =>
    normalize(note).includes(normalize(keyword))
  );

  if (!notes.length) {
    showMessage("No matching notes found.");
    speak("No matching notes found.");
    return;
  }

  showMessage("Found: " + notes.join(" | "));
  speak("Here is what I found. " + notes.join(". "));
}


/* ---------- FIND TASK ---------- */

function findMatchingTask(command) {
  const cleanedCommand = normalize(command);

  return tasks.findIndex(task => {
    const taskName = normalize(task.text);

    return (
      cleanedCommand.includes(taskName) ||
      taskName.split(" ")
        .filter(word => word.length > 2)
        .some(word => cleanedCommand.includes(word))
    );
  });
}


/* ---------- COMPLETE TASK ---------- */

function completeTask(command) {
  const index = findMatchingTask(command);

  if (index === -1) {
    showMessage("Task not found.");
    speak("I couldn't find that task.");
    return;
  }

  if (tasks[index].completed) {
    showMessage("This task is already completed.");
    speak("This task is already completed.");
    return;
  }

  const name = tasks[index].text;

  tasks[index].completed = true;

  saveTasks();
  renderTasks();

  showMessage("Completed: " + name);
  speak(name + " completed successfully.");
}


/* ---------- DELETE TASK ---------- */

function deleteTask(command) {
  const index = findMatchingTask(command);

  if (index === -1) {
    showMessage("Task not found.");
    speak("I couldn't find that task.");
    return;
  }

  const name = tasks[index].text;

  tasks.splice(index, 1);

  saveTasks();
  renderTasks();

  showMessage("Deleted: " + name);
  speak(name + " deleted successfully.");
}


/* ---------- SAVE VOICE NOTE ---------- */

function saveVoiceNote(transcript) {
  let note = transcript
    .replace(/^(hello\s+)?(hey\s+)?campusvoice\s*/i, "")
    .replace(/^save\s+(a\s+)?note\s*/i, "")
    .replace(/^remember\s+that\s*/i, "")
    .replace(/^take\s+(a\s+)?note\s*/i, "")
    .replace(/^write\s+(a\s+)?note\s*/i, "")
    .replace(/^note\s*/i, "")
    .trim();

  if (!note) {
    showMessage("Please tell me what note to save.");
    speak("Please tell me what note to save.");
    return;
  }

  const existing = getNotes();
  const updated = existing ? existing + "\n" + note : note;

  saveNotes(updated);

  if (notesInput) notesInput.value = updated;

  renderSchedule();

  showMessage("Note saved: " + note);
  speak("Your note has been saved.");

  document.querySelector(".notes-section")?.scrollIntoView({
    behavior: "smooth"
  });
}




/* ---------- GREETING - FIXED ---------- */

function handleGreeting(original) {
  const text = normalize(original);

  const hasAssistantName = /\bcampus\s*voice\b/i.test(text);

  const isGreeting =
    /\b(hello|hi|hey|good morning|good afternoon|good evening|how are you)\b/i.test(text);

  if (hasAssistantName && isGreeting) {
    showMessage("Hello! I'm CampusVoice. How can I help you?");
    speak("Hello! I'm CampusVoice. How can I help you?");
    return true;
  }

  return false;
}

/* ---------- VOICE COMMAND HANDLER ---------- */

function handleVoiceCommand(originalTranscript) {

  showMessage("Heard: " + originalTranscript);

  const original = normalize(originalTranscript);

  if (!original) return;

  /* GREETING - FIRST */

  if (handleGreeting(originalTranscript)) {
    return;
  }

  /* REMOVE WAKE WORD */

  const transcript = removeWakeWords(originalTranscript);
  const command = normalize(transcript);

  if (!command) {
    showMessage("Hello! I'm CampusVoice. How can I help you?");
    speak("Hello! I'm CampusVoice. How can I help you?");
    return;
  }


  /* READ LAST NOTE */

  if (
    command.includes("read my last note") ||
    command.includes("read last note") ||
    command.includes("tell me my last note") ||
    command === "last note"
  ) {
    readLastNote();
    return;
  }


  /* READ ALL NOTES */

  if (
    command.includes("read my notes") ||
    command.includes("read notes") ||
    command.includes("show my notes") ||
    command.includes("show notes") ||
    command.includes("tell me my notes")
  ) {
    readMyNotes();
    return;
  }


  /* TOMORROW */

  if (
    command.includes("tomorrow") &&
    (
      command.includes("plan") ||
      command.includes("schedule") ||
      command.includes("show") ||
      command.includes("what") ||
      command.includes("happening") ||
      command.includes("have")
    )
  ) {
    showTomorrowPlan();
    return;
  }


  /* TODAY */

  if (
    command.includes("today") &&
    (
      command.includes("plan") ||
      command.includes("schedule") ||
      command.includes("show") ||
      command.includes("what") ||
      command.includes("should") ||
      command.includes("need") ||
      command.includes("have")
    )
  ) {
    showTodayPlan();
    return;
  }


  /* EXAMS */

  if (
    command.includes("exam schedule") ||
    command.includes("my next exam") ||
    command.includes("next exam") ||
    command.includes("exam notes") ||
    command === "exams" ||
    command === "exam"
  ) {
    showExamNotes();
    return;
  }


  /* WEEKDAY SEARCH */

  const days = [
    "monday", "tuesday", "wednesday",
    "thursday", "friday", "saturday", "sunday"
  ];

  for (const day of days) {
    if (command.includes(day)) {
      searchNotes(day);
      return;
    }
  }


  /* SHOW ALL TASKS */

  if (
    command.includes("show all tasks") ||
    command.includes("list all tasks") ||
    command.includes("read all tasks")
  ) {
    if (!tasks.length) {
      showMessage("You have no tasks.");
      speak("You have no tasks.");
    } else {
      const names = tasks.map(task =>
        task.text + (task.completed ? " completed" : " pending")
      );

      showMessage("All tasks: " + names.join(" | "));
      speak("Here are all your tasks. " + names.join(". "));
    }

    document.querySelector(".tasks-section")?.scrollIntoView({
      behavior: "smooth"
    });

    return;
  }


  /* SHOW PENDING TASKS */

  if (
    command.includes("show my tasks") ||
    command.includes("list my tasks") ||
    command.includes("what are my tasks") ||
    command.includes("show tasks") ||
    command.includes("my pending tasks") ||
    command.includes("read my tasks") ||
    command.includes("pending tasks")
  ) {
    const pending = tasks.filter(task => !task.completed);

    if (!pending.length) {
      showMessage("No pending tasks.");
      speak("You have no pending tasks.");
    } else {
      const names = pending.map(task => task.text);

      showMessage("Pending tasks: " + names.join(", "));
      speak("Here are your pending tasks. " + names.join(". "));
    }

    document.querySelector(".tasks-section")?.scrollIntoView({
      behavior: "smooth"
    });

    return;
  }


  /* COMPLETE TASK */

  if (
    command.startsWith("complete ") ||
    command.startsWith("mark ") ||
    command.startsWith("finish ") ||
    command.startsWith("i finished ") ||
    command.startsWith("completed ") ||
    command.includes("mark task as complete")
  ) {
    completeTask(command);
    return;
  }


  /* DELETE TASK */

  if (
    command.startsWith("delete ") ||
    command.startsWith("remove ") ||
    command.includes("delete task")
  ) {
    deleteTask(command);
    return;
  }


  /* SAVE NOTE */

  if (
    command.startsWith("save a note ") ||
    command.startsWith("save note ") ||
    command.startsWith("remember that ") ||
    command.startsWith("take a note ") ||
    command.startsWith("take note ") ||
    command.startsWith("write a note ") ||
    command.startsWith("write note ")
  ) {
    saveVoiceNote(transcript);
    return;
  }


  /* ADD TASK - ONLY EXPLICIT INTENT */

  let taskText = "";

  if (command.startsWith("add ")) {
    taskText = transcript.replace(/^add\s+/i, "").trim();
  } else if (
    command.startsWith("create task ") ||
    command.startsWith("create a task ")
  ) {
    taskText = transcript
      .replace(/^create\s+(a\s+)?task\s*/i, "")
      .trim();
  } else if (command.startsWith("remind me to ")) {
    taskText = transcript
      .replace(/^remind\s+me\s+to\s*/i, "")
      .trim();
  } else if (command.startsWith("remember to ")) {
    taskText = transcript
      .replace(/^remember\s+to\s*/i, "")
      .trim();
  } else if (command.startsWith("task ")) {
    taskText = transcript
      .replace(/^task\s*/i, "")
      .trim();
  }

  if (taskText) {
    if (addTask(taskText)) {
      showMessage("Added task: " + taskText);
      speak(taskText + " added successfully.");
    }
    return;
  }


  /* UNKNOWN COMMAND - DO NOT CREATE TASK */

  showMessage("I didn't understand that command. Try adding a task, saving a note, or asking for your tasks.");

  speak("Sorry, I didn't understand. You can say, add study Java today, show my tasks, or save a note.");
}


/* ---------- SPEECH RECOGNITION ---------- */

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

let recognition = null;
let isListening = false;

if (SpeechRecognition && micBtn) {
  recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;


  recognition.onstart = function () {
    isListening = true;

    micBtn.classList.add("listening");

    setMicMessage("Listening... speak now");
    showMessage("Listening...");
  };


  recognition.onresult = function (event) {
    const result = event.results[event.results.length - 1];
    const transcript = result[0].transcript.trim();

    if (!transcript) {
      setMicMessage("No speech detected.");
      return;
    }

    console.log("Recognized:", transcript);

    setMicMessage("You said: " + transcript);

    handleVoiceCommand(transcript);
  };


  recognition.onerror = function (event) {
    isListening = false;

    micBtn.classList.remove("listening");

    console.error("Recognition error:", event.error);

    if (
      event.error === "not-allowed" ||
      event.error === "service-not-allowed"
    ) {
      setMicMessage("Microphone permission denied.");
      showMessage("Allow microphone access.");
    } else if (event.error === "no-speech") {
      setMicMessage("No speech detected. Try again.");
    } else if (event.error === "network") {
      setMicMessage("Internet is required for voice recognition.");
    } else {
      setMicMessage("Voice error: " + event.error);
    }
  };


  recognition.onend = function () {
    isListening = false;
    micBtn.classList.remove("listening");
  };


  micBtn.addEventListener("click", function () {
    if (isListening) {
      recognition.stop();
      return;
    }

    stopSpeaking();

    try {
      recognition.start();
    } catch (error) {
      console.error("Mic start error:", error);
      setMicMessage("Please wait and try again.");
    }
  });

} else {
  setMicMessage("Voice recognition is unavailable in this browser.");
}


/* ---------- STARTUP ---------- */

renderTasks();
renderSchedule();

setMicMessage("Tap the microphone to start");

console.log("CampusVoice Assistant Ready");
