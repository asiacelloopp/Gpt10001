let employees = [];
let isClockedIn = false;
let currentUser = null; // لتخزين الموظف الحالي
const OPENAI_KEY = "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";

// استرجاع الموظفين من LocalStorage عند التحميل
window.onload = function() {
  const savedEmployees = JSON.parse(localStorage.getItem('employees') || "[]");
  employees = savedEmployees;
  renderEmployeeTable();
};

// تسجيل الدخول
function login() {
  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value.trim();
  const role = document.getElementById('role').value;

  if (!username || !password) { alert("أدخل اسم المستخدم وكلمة المرور"); return; }

  if (role === "employee") {
    const user = employees.find(e => e.username === username && e.password === password);
    if (!user) { alert("بيانات الموظف غير صحيحة"); return; }

    currentUser = user;
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('employeeDashboard').style.display = 'flex';
    startCamera();

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(pos => {
        user.lastLocation = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        alert(`تم تسجيل الدخول، موقعك: ${pos.coords.latitude}, ${pos.coords.longitude}`);
        renderEmployeeTable(); // تحديث بيانات المدير مع الموقع
      }, () => { alert("تعذر الحصول على موقعك"); });
    }

  } else {
    document.getElementById('loginPage').style.display = 'none';
    document.getElementById('adminDashboard').style.display = 'flex';
    renderEmployeeTable();
  }
}

// تسجيل الخروج
function logout() {
  document.getElementById('employeeDashboard').style.display = 'none';
  document.getElementById('adminDashboard').style.display = 'none';
  document.getElementById('loginPage').style.display = 'flex';

  document.getElementById('username').value = '';
  document.getElementById('password').value = '';
  document.getElementById('role').value = 'employee';
  isClockedIn = false;
  currentUser = null;
}

// الكاميرا
function startCamera() {
  const video = document.getElementById('video');
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: true })
      .then(stream => { video.srcObject = stream; })
      .catch(() => alert("لا يمكن الوصول للكاميرا"));
  }
}

// التقاط صورة
function takePhoto() {
  if (!currentUser) { alert("لم يتم تسجيل الدخول"); return; }
  const canvas = document.getElementById('canvas');
  const video = document.getElementById('video');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
  const imageData = canvas.toDataURL('image/png');
  alert("تم التقاط الصورة");
  currentUser.imageData = imageData;
  localStorage.setItem('employees', JSON.stringify(employees));
  checkEmployeeFace("وصف عام لصورة الموظف"); // إرسال وصف وليس الصورة مباشرة
  renderEmployeeTable();
}

// التحقق من الموظف عبر AI (وصف الصورة)
async function checkEmployeeFace(imageDescription) {
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-5",
        messages: [{ role: "user", content: "تحقق من الموظف بناءً على الوصف: " + imageDescription }]
      })
    });
    const data = await res.json();
    alert("نتيجة التحقق: " + data.choices[0].message.content);
  } catch (e) { alert("حدث خطأ أثناء التحقق بالـ AI"); console.error(e); }
}

// تسجيل حضور وخروج الموظف
function clockIn() {
  if (!currentUser) { alert("لم يتم تسجيل الدخول"); return; }
  if (!isClockedIn) {
    isClockedIn = true;
    currentUser.present += 1;
    alert("تم تسجيل حضورك");
    updateManagerTable();
  } else alert("لقد سجلت حضورك مسبقًا");
}

function clockOut() {
  if (!currentUser) { alert("لم يتم تسجيل الدخول"); return; }
  if (isClockedIn) {
    isClockedIn = false;
    alert("تم تسجيل خروجك");
    updateManagerTable();
  } else alert("لم تسجل حضورك بعد");
}

// تحديث جدول المدير وحفظ البيانات
function updateManagerTable() {
  renderEmployeeTable();
  localStorage.setItem('employees', JSON.stringify(employees));
}

// تغيير الأقسام
function showSection(sectionId) {
  document.getElementById("dashboard").style.display = "none";
  document.getElementById("records").style.display = "none";
  document.getElementById(sectionId).style.display = "block";
}

function showSectionAdmin(sectionId) {
  document.getElementById("employeeList").style.display = "none";
  document.getElementById("addEmployee").style.display = "none";
  document.getElementById("reports").style.display = "none";
  document.getElementById(sectionId).style.display = "block";
}

// إضافة موظف جديد
function addEmployee() {
  const name = document.getElementById("newEmployeeName").value.trim();
  const username = document.getElementById("newEmployeeUsername").value.trim();
  const password = document.getElementById("newEmployeePassword").value.trim();
  const imageFile = document.getElementById("newEmployeeImage").files[0];

  if (!name || !username || !password || !imageFile) { alert("الرجاء إدخال جميع الحقول واختيار صورة"); return; }
  if (employees.some(emp => emp.username === username)) { alert("اسم المستخدم موجود"); return; }

  const reader = new FileReader();
  reader.onload = function (e) {
    const newEmp = { name, username, password, imageData: e.target.result, present: 0, absent: 0, rating: "جديد", lastLocation: null };
    employees.push(newEmp);
    localStorage.setItem('employees', JSON.stringify(employees));

    document.getElementById("newEmployeeName").value = "";
    document.getElementById("newEmployeeUsername").value = "";
    document.getElementById("newEmployeePassword").value = "";
    document.getElementById("newEmployeeImage").value = "";
    alert("تم إضافة الموظف!");
    renderEmployeeTable();
  };
  reader.readAsDataURL(imageFile);
}

// عرض قائمة الموظفين
function renderEmployeeTable() {
  const tbody = document.getElementById("employeeTable");
  tbody.innerHTML = "";
  employees.forEach((emp, index) => {
    const locationText = emp.lastLocation ? `(${emp.lastLocation.latitude}, ${emp.lastLocation.longitude})` : "-";
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${emp.name}</td><td>${emp.username}</td><td>${emp.present}</td><td>${emp.absent}</td><td>${emp.rating}</td><td>${locationText}</td><td><button class="btn-primary" onclick="viewEmployee(${index})">عرض</button></td>`;
    tbody.appendChild(tr);
  });
}

// عرض موظف
function viewEmployee(index) {
  const emp = employees[index];
  let info = `اسم الموظف: ${emp.name}\nالحضور: ${emp.present}\nالغياب: ${emp.absent}\nالتقييم: ${emp.rating}`;
  if (emp.imageData) {
    const win = window.open("");
    win.document.write(`<h3>${info}</h3><img src="${emp.imageData}" style="max-width:300px;"><p>آخر موقع: ${emp.lastLocation ? emp.lastLocation.latitude + ", " + emp.lastLocation.longitude : "-"}</p>`);
  } else { alert(info); }
}

// التقارير
function generateReport() {
  let content = "";
  employees.forEach(emp => {
    content += `<p>${emp.name}: حضور ${emp.present}, غياب ${emp.absent}, تقييم ${emp.rating}, آخر موقع: ${emp.lastLocation ? emp.lastLocation.latitude + ", " + emp.lastLocation.longitude : "-"}</p>`;
  });
  document.getElementById("reportContent").innerHTML = content;
}