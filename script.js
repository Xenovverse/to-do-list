// ============================================================
// TASKFLOW - LOCAL STORAGE VERSION
// ============================================================
// Aplikasi To-Do List dengan penyimpanan lokal di browser
// Data tersimpan di localStorage browser (tidak perlu server/database)

// ============================================================
// GLOBAL VARIABLES
// ============================================================
let tasks = [];
const STORAGE_KEY = "taskflow_tasks";

// ============================================================
// DOM ELEMENTS
// ============================================================
const taskForm = document.getElementById("taskForm");
const taskTitle = document.getElementById("taskTitle");
const taskNote = document.getElementById("taskNote");
const taskDeadline = document.getElementById("taskDeadline");
const taskPriority = document.getElementById("taskPriority");

const todoList = document.getElementById("todoList");
const progressList = document.getElementById("progressList");
const completedList = document.getElementById("completedList");

const todoCount = document.getElementById("todoCount");
const progressCount = document.getElementById("progressCount");
const completedCount = document.getElementById("completedCount");

const progressFill = document.getElementById("progressFill");
const progressPercentage = document.getElementById("progressPercentage");

const exportPdfBtn = document.getElementById("exportPdfBtn");
const clearDataBtn = document.getElementById("clearDataBtn");
const emptyState = document.getElementById("emptyState");

// Audio Element untuk Success Sound
const successSound = document.getElementById("successSound");

// ============================================================
// INITIALIZATION
// ============================================================

// Load tasks saat halaman pertama kali dibuka
document.addEventListener("DOMContentLoaded", () => {
  loadTasksFromStorage();
  renderTasks();
  updateProgress();
  console.log("TaskFlow initialized successfully! 🚀");
});

// ============================================================
// LOCAL STORAGE FUNCTIONS
// ============================================================

// Load tasks dari localStorage
function loadTasksFromStorage() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      tasks = JSON.parse(stored);
      // Convert deadline strings back to Date objects
      tasks.forEach((task) => {
        task.deadline = new Date(task.deadline);
        task.createdAt = new Date(task.createdAt);
      });
    }
  } catch (error) {
    console.error("Error loading tasks:", error);
    tasks = [];
  }
}

// Save tasks ke localStorage
function saveTasksToStorage() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error("Error saving tasks:", error);
    alert("Gagal menyimpan data. Storage browser mungkin penuh.");
  }
}

// ============================================================
// TASK MANAGEMENT
// ============================================================

// Add new task
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();

  const newTask = {
    id: Date.now().toString(), // Simple ID generation
    title: taskTitle.value.trim(),
    note: taskNote.value.trim(),
    deadline: new Date(taskDeadline.value),
    priority: taskPriority.value,
    status: "todo",
    createdAt: new Date(),
  };

  tasks.unshift(newTask); // Add to beginning
  saveTasksToStorage();
  renderTasks();
  updateProgress();

  // Reset form
  taskForm.reset();

  // Success feedback
  taskForm.style.transform = "scale(0.98)";
  setTimeout(() => {
    taskForm.style.transform = "scale(1)";
  }, 150);
});

// Render all tasks
function renderTasks() {
  // Clear lists
  todoList.innerHTML = "";
  progressList.innerHTML = "";
  completedList.innerHTML = "";

  if (tasks.length === 0) {
    emptyState.classList.remove("hidden");
    return;
  } else {
    emptyState.classList.add("hidden");
  }

  // Sort and render tasks by status
  const todoTasks = tasks.filter((t) => t.status === "todo");
  const progressTasks = tasks.filter((t) => t.status === "progress");
  const completedTasks = tasks.filter((t) => t.status === "completed");

  todoTasks.forEach((task) => renderTaskCard(task, todoList));
  progressTasks.forEach((task) => renderTaskCard(task, progressList));
  completedTasks.forEach((task) => renderTaskCard(task, completedList));

  // Update counts
  todoCount.textContent = todoTasks.length;
  progressCount.textContent = progressTasks.length;
  completedCount.textContent = completedTasks.length;

  // Re-initialize Lucide icons
  lucide.createIcons();
}

// Render individual task card
function renderTaskCard(task, container) {
  const card = document.createElement("div");
  card.className = `task-card priority-${task.priority}`;

  // Check deadline urgency
  const now = new Date();
  const deadline = new Date(task.deadline);
  const timeUntilDeadline = deadline - now;
  const hoursUntilDeadline = timeUntilDeadline / (1000 * 60 * 60);

  // Add warning classes based on deadline
  if (hoursUntilDeadline < 3 && hoursUntilDeadline > 0) {
    card.classList.add("deadline-critical");
  } else if (hoursUntilDeadline < 24 && hoursUntilDeadline > 0) {
    card.classList.add("deadline-warning");
  }

  // Format deadline
  const deadlineStr = formatDeadline(deadline);

  // Build card HTML
  card.innerHTML = `
        <div class="task-header">
            <div>
                <div class="task-title">${escapeHtml(task.title)}</div>
                ${task.note ? `<div class="task-note">${escapeHtml(task.note)}</div>` : ""}
            </div>
        </div>
        <div class="task-meta">
            <div class="task-deadline">
                <i data-lucide="clock"></i>
                <span>${deadlineStr}</span>
            </div>
            <span class="task-priority priority-${task.priority}">
                ${task.priority}
            </span>
        </div>
        <div class="task-actions">
            ${getTaskActions(task)}
        </div>
    `;

  // Add event listeners
  addTaskEventListeners(card, task);

  container.appendChild(card);
}

// Get action buttons based on task status
function getTaskActions(task) {
  switch (task.status) {
    case "todo":
      return `
                <button class="task-btn btn-start" data-action="start">
                    <i data-lucide="play"></i>
                    <span>Mulai</span>
                </button>
                <button class="task-btn btn-delete" data-action="delete">
                    <i data-lucide="trash-2"></i>
                </button>
            `;
    case "progress":
      return `
                <button class="task-btn btn-back" data-action="back">
                    <i data-lucide="arrow-left"></i>
                </button>
                <button class="task-btn btn-complete" data-action="complete">
                    <i data-lucide="check"></i>
                    <span>Selesai</span>
                </button>
            `;
    case "completed":
      return `
                <button class="task-btn btn-delete" data-action="delete">
                    <i data-lucide="trash-2"></i>
                    <span>Hapus</span>
                </button>
            `;
    default:
      return "";
  }
}

// Add event listeners to task card buttons
function addTaskEventListeners(card, task) {
  const buttons = card.querySelectorAll("[data-action]");

  buttons.forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      const action = btn.dataset.action;

      switch (action) {
        case "start":
          updateTaskStatus(task.id, "progress");
          break;
        case "complete":
          updateTaskStatus(task.id, "completed");
          playSuccessSound(); // Play sound saat tugas selesai
          break;
        case "back":
          updateTaskStatus(task.id, "todo");
          break;
        case "delete":
          deleteTask(task.id);
          break;
      }
    });
  });
}

// Update task status
function updateTaskStatus(taskId, newStatus) {
  const task = tasks.find((t) => t.id === taskId);
  if (task) {
    task.status = newStatus;
    saveTasksToStorage();
    renderTasks();
    updateProgress();
  }
}

// Delete task
function deleteTask(taskId) {
  if (!confirm("Yakin ingin menghapus tugas ini?")) return;

  tasks = tasks.filter((t) => t.id !== taskId);
  saveTasksToStorage();
  renderTasks();
  updateProgress();
}

// Clear all data
clearDataBtn.addEventListener("click", () => {
  if (
    !confirm(
      "Yakin ingin menghapus SEMUA data? Tindakan ini tidak dapat dibatalkan!",
    )
  )
    return;

  tasks = [];
  saveTasksToStorage();
  renderTasks();
  updateProgress();

  alert("Semua data telah dihapus.");
});

// ============================================================
// PROGRESS TRACKING
// ============================================================

function updateProgress() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Filter tasks created today
  const todayTasks = tasks.filter((task) => {
    const createdDate = new Date(task.createdAt);
    createdDate.setHours(0, 0, 0, 0);
    return createdDate.getTime() === today.getTime();
  });

  const completedToday = todayTasks.filter(
    (t) => t.status === "completed",
  ).length;
  const totalToday = todayTasks.length;

  const percentage =
    totalToday > 0 ? Math.round((completedToday / totalToday) * 100) : 0;

  progressPercentage.textContent = `${percentage}%`;
  progressFill.style.width = `${percentage}%`;
}

// ============================================================
// AUDIO FEEDBACK
// ============================================================

/**
 * Play success sound ketika tugas dipindahkan ke 'Completed'
 * CATATAN: File audio harus ditempatkan di folder 'assets/success.mp3'
 * Atau gunakan Web Audio API untuk generate tone sederhana (lihat di bawah)
 */
function playSuccessSound() {
  // Opsi 1: Gunakan file audio (jika tersedia)
  if (successSound && successSound.readyState >= 2) {
    successSound.currentTime = 0;
    successSound.volume = 0.3;
    successSound.play().catch(() => {
      // Fallback ke Web Audio API jika file tidak tersedia
      playToneSound();
    });
  } else {
    // Opsi 2: Generate tone menggunakan Web Audio API
    playToneSound();
  }
}

/**
 * Generate success tone menggunakan Web Audio API
 * Tidak memerlukan file audio eksternal
 */
function playToneSound() {
  try {
    const audioContext = new (
      window.AudioContext || window.webkitAudioContext
    )();
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();

    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);

    oscillator.frequency.value = 800; // Frequency in Hz
    oscillator.type = "sine";

    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.01,
      audioContext.currentTime + 0.3,
    );

    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
  } catch (error) {
    // Audio tidak berhasil - tidak masalah, aplikasi tetap jalan
  }
}

// ============================================================
// PDF EXPORT FUNCTIONALITY
// ============================================================

/**
 * Export tasks to PDF menggunakan jsPDF library
 * Menghasilkan dokumen PDF rapi dengan semua tugas
 */
exportPdfBtn.addEventListener("click", () => {
  if (tasks.length === 0) {
    alert("Tidak ada tugas untuk diekspor.");
    return;
  }

  try {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // PDF Settings
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    let yPosition = 20;

    // Title
    doc.setFontSize(20);
    doc.setFont(undefined, "bold");
    doc.text("TaskFlow - Laporan Tugas", margin, yPosition);
    yPosition += 10;

    // Date
    doc.setFontSize(10);
    doc.setFont(undefined, "normal");
    doc.setTextColor(100);
    const today = new Date().toLocaleDateString("id-ID", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
    doc.text(`Diekspor pada: ${today}`, margin, yPosition);
    yPosition += 15;

    // Summary
    doc.setFontSize(12);
    doc.setTextColor(0);
    doc.text(`Total Tugas: ${tasks.length}`, margin, yPosition);
    yPosition += 7;
    doc.text(
      `To-Do: ${tasks.filter((t) => t.status === "todo").length}`,
      margin,
      yPosition,
    );
    yPosition += 7;
    doc.text(
      `In Progress: ${tasks.filter((t) => t.status === "progress").length}`,
      margin,
      yPosition,
    );
    yPosition += 7;
    doc.text(
      `Completed: ${tasks.filter((t) => t.status === "completed").length}`,
      margin,
      yPosition,
    );
    yPosition += 15;

    // Separator line
    doc.setLineWidth(0.5);
    doc.line(margin, yPosition, pageWidth - margin, yPosition);
    yPosition += 10;

    // Tasks by status
    const statuses = [
      { key: "todo", label: "TO-DO", color: [0, 122, 255] },
      { key: "progress", label: "IN PROGRESS", color: [255, 149, 0] },
      { key: "completed", label: "COMPLETED", color: [52, 199, 89] },
    ];

    statuses.forEach((status) => {
      const statusTasks = tasks.filter((t) => t.status === status.key);

      if (statusTasks.length > 0) {
        // Status header
        doc.setFontSize(14);
        doc.setFont(undefined, "bold");
        doc.setTextColor(...status.color);
        doc.text(status.label, margin, yPosition);
        yPosition += 8;

        // Tasks
        doc.setFontSize(10);
        doc.setFont(undefined, "normal");
        doc.setTextColor(0);

        statusTasks.forEach((task, index) => {
          // Check if need new page
          if (yPosition > 270) {
            doc.addPage();
            yPosition = 20;
          }

          // Task number
          doc.setFont(undefined, "bold");
          doc.text(`${index + 1}.`, margin, yPosition);

          // Task title
          doc.setFont(undefined, "bold");
          const titleLines = doc.splitTextToSize(
            task.title,
            pageWidth - margin * 2 - 10,
          );
          doc.text(titleLines, margin + 7, yPosition);
          yPosition += titleLines.length * 5;

          // Task details
          doc.setFont(undefined, "normal");
          doc.setTextColor(100);

          if (task.note) {
            const noteLines = doc.splitTextToSize(
              `Catatan: ${task.note}`,
              pageWidth - margin * 2 - 7,
            );
            doc.text(noteLines, margin + 7, yPosition);
            yPosition += noteLines.length * 5;
          }

          const deadline = new Date(task.deadline);
          const deadlineStr =
            deadline.toLocaleDateString("id-ID") +
            " " +
            deadline.toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            });
          doc.text(`Deadline: ${deadlineStr}`, margin + 7, yPosition);
          yPosition += 5;

          doc.text(
            `Prioritas: ${task.priority.toUpperCase()}`,
            margin + 7,
            yPosition,
          );
          yPosition += 8;

          doc.setTextColor(0);
        });

        yPosition += 5;
      }
    });

    // Save PDF
    const filename = `TaskFlow_Report_${new Date().getTime()}.pdf`;
    doc.save(filename);

    // Success feedback
    exportPdfBtn.style.transform = "scale(0.9)";
    setTimeout(() => {
      exportPdfBtn.style.transform = "scale(1)";
    }, 150);
  } catch (error) {
    console.error("PDF Export Error:", error);
    alert("Gagal mengekspor PDF. Silakan coba lagi.");
  }
});

// ============================================================
// UTILITY FUNCTIONS
// ============================================================

function formatDeadline(date) {
  const now = new Date();
  const diff = date - now;
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);

  if (diff < 0) {
    return "Terlewat";
  } else if (hours < 1) {
    const minutes = Math.floor(diff / (1000 * 60));
    return `${minutes} menit lagi`;
  } else if (hours < 24) {
    return `${hours} jam lagi`;
  } else if (days === 1) {
    return "Besok";
  } else {
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  }
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// ============================================================
// UPDATE DEADLINE WARNINGS PERIODICALLY
// ============================================================

// Update deadline warnings setiap menit
setInterval(() => {
  if (tasks.length > 0) {
    renderTasks();
  }
}, 60000); // 60 detik
