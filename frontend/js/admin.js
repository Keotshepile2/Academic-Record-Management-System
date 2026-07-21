
// ============================================================
// ADMIN DASHBOARD - COMPLETE WORKING VERSION
// ============================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Admin dashboard loaded');
    initializeAdminDashboard();
});

// ============================================================
// INITIALIZATION
// ============================================================

async function initializeAdminDashboard() {
    console.log('🔄 Initializing admin dashboard...');
    
    const authCheck = await checkAdminAuth();
    if (!authCheck.isAuthenticated) {
        console.log('❌ Authentication failed:', authCheck.reason);
        showAuthError(authCheck.reason);
        return;
    }
    
    console.log('✅ Authentication successful, setting up dashboard...');
    
    setupEventListeners();
    initializeStudentSearchAndFilter();
    initializeModuleSearch();
    initializeEnrollmentSearch();
    initializeMarksSearch();
    initializeReports();
    loadInitialData();
}

async function checkAdminAuth() {
    const token = localStorage.getItem('token');
    const userType = localStorage.getItem('userType');
    const userData = localStorage.getItem('user');
    
    console.log('🔐 Admin auth check:', { 
        hasToken: !!token, 
        userType: userType, 
        hasUserData: !!userData 
    });
    
    if (!token) {
        return { isAuthenticated: false, reason: 'No authentication token found' };
    }
    
    if (!userType || userType !== 'admin') {
        return { isAuthenticated: false, reason: 'Not logged in as admin' };
    }
    
    if (!userData) {
        return { isAuthenticated: false, reason: 'No user data found' };
    }
    
    try {
        const response = await fetch('http://localhost:3000/api/auth/verify', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        
        if (!response.ok) {
            throw new Error('Token verification failed');
        }
        
        const data = await response.json();
        
        if (!data.valid) {
            return { isAuthenticated: false, reason: 'Token is invalid' };
        }
        
        console.log('✅ Admin authentication successful');
        const user = JSON.parse(userData);
        
        const nameElement = document.getElementById('admin-name');
        if (nameElement) {
            nameElement.textContent = user.name || 'Admin';
        }
        
           // Show faculty information
        if (user.facultyCode) {
            const facultyDisplay = document.getElementById('admin-faculty-display');
            if (facultyDisplay) {
                // Fetch faculty name from database
                fetch(`http://localhost:3000/api/faculties/${user.facultyCode}`, {
                    headers: getAuthHeaders()
                })
                .then(res => res.json())
                .then(faculty => {
                    facultyDisplay.textContent = `(Faculty: ${faculty.Faculty_Name || user.facultyCode})`;
                })
                .catch(() => {
                    facultyDisplay.textContent = `(Faculty: ${user.facultyCode})`;
                });
            }
            
            // Show faculty filter message on students tab
            const facultyMsg = document.getElementById('faculty-filter-msg');
            const facultyName = document.getElementById('faculty-name-display');
            if (facultyMsg && facultyName) {
                facultyMsg.style.display = 'block';
                // Try to get faculty name
                fetch(`http://localhost:3000/api/faculties/${user.facultyCode}`, {
                    headers: getAuthHeaders()
                })
                .then(res => res.json())
                .then(faculty => {
                    facultyName.textContent = faculty.Faculty_Name || user.facultyCode;
                })
                .catch(() => {
                    facultyName.textContent = user.facultyCode;
                });
            }
        }
        
        return { isAuthenticated: true, user: user };
        
    } catch (error) {
        console.error('Auth check error:', error);
        return { isAuthenticated: false, reason: 'Authentication check failed: ' + error.message };
    }
}

function showAuthError(reason) {
    console.error('Authentication error:', reason);
    const mainContent = document.querySelector('main');
    if (mainContent) {
        mainContent.innerHTML = `
            <div class="error-container" style="text-align: center; padding: 2rem;">
                <h2>Authentication Required</h2>
                <p>You need to be logged in as an administrator to access this page.</p>
                <p><small>Error: ${reason}</small></p>
                <div style="margin-top: 2rem;">
                    <button onclick="window.location.href='login.html?type=admin'" class="btn btn-primary">Login as Admin</button>
                    <button onclick="window.location.href='index.html'" class="btn btn-secondary">Go Home</button>
                </div>
            </div>
        `;
    }
}

function getAuthHeaders() {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
}

// ============================================================
// EVENT LISTENERS
// ============================================================

function setupEventListeners() {
    console.log('🔧 Setting up event listeners...');
    
    const tabBtns = document.querySelectorAll('.tab-btn');
    console.log('Found tab buttons:', tabBtns.length);
    
    tabBtns.forEach(btn => {
        btn.addEventListener('click', function(e) {
            console.log('Tab clicked:', this.getAttribute('data-tab'));
            
            tabBtns.forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(pane => pane.classList.remove('active'));
            
            this.classList.add('active');
            const tabId = this.getAttribute('data-tab') + '-tab';
            const tabPane = document.getElementById(tabId);
            if (tabPane) {
                tabPane.classList.add('active');
                console.log('Showing tab:', tabId);
            } else {
                console.error('Tab pane not found:', tabId);
            }
            
            const activeTab = this.getAttribute('data-tab');
            loadTabData(activeTab);
        });
    });
    
    // STUDENT MANAGEMENT
    const addStudentBtn = document.getElementById('add-student-btn');
    if (addStudentBtn) addStudentBtn.addEventListener('click', showStudentForm);
    
    const cancelStudentBtn = document.getElementById('cancel-student-btn');
    if (cancelStudentBtn) cancelStudentBtn.addEventListener('click', hideStudentForm);
    
    const studentForm = document.getElementById('student-form');
    if (studentForm) studentForm.addEventListener('submit', handleStudentSubmit);
    
    // MODULE MANAGEMENT
    const addModuleBtn = document.getElementById('add-module-btn');
    if (addModuleBtn) addModuleBtn.addEventListener('click', showModuleForm);
    
    const cancelModuleBtn = document.getElementById('cancel-module-btn');
    if (cancelModuleBtn) cancelModuleBtn.addEventListener('click', hideModuleForm);
    
    const moduleForm = document.getElementById('module-form');
    if (moduleForm) moduleForm.addEventListener('submit', handleModuleSubmit);
    
    // ENROLLMENT MANAGEMENT
    const addEnrollmentBtn = document.getElementById('add-enrollment-btn');
    if (addEnrollmentBtn) addEnrollmentBtn.addEventListener('click', showEnrollmentForm);
    
    const cancelEnrollmentBtn = document.getElementById('cancel-enrollment-btn');
    if (cancelEnrollmentBtn) cancelEnrollmentBtn.addEventListener('click', hideEnrollmentForm);
    
    const enrollmentForm = document.getElementById('enrollment-form');
    if (enrollmentForm) enrollmentForm.addEventListener('submit', handleEnrollmentSubmit);
    
    // MARKS MANAGEMENT
    const addMarkBtn = document.getElementById('add-mark-btn');
    if (addMarkBtn) addMarkBtn.addEventListener('click', showMarkForm);
    
    const cancelMarkBtn = document.getElementById('cancel-mark-btn');
    if (cancelMarkBtn) cancelMarkBtn.addEventListener('click', hideMarkForm);
    
    const markForm = document.getElementById('mark-form');
    if (markForm) markForm.addEventListener('submit', handleMarkSubmit);
    
    // LOGOUT
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
        console.log('✅ Logout button found');
    }
    
    console.log('✅ Event listeners setup complete');
}

// ============================================================
// TAB DATA LOADING
// ============================================================

function loadTabData(tabName) {
    console.log('Loading tab data:', tabName);
    
    switch(tabName) {
        case 'students':
            loadStudents();
            break;
        case 'modules':
            loadModulesWithPagination();
            break;
        case 'enrollments':
            loadEnrollments();
            break;
        case 'marks':
            loadMarks();
            break;
        case 'reports':
            if (allReportStudents.length === 0) {
                loadReportStudents();
            } else {
                renderDropdownItems(allReportStudents);
                console.log('📄 Reports data already loaded, refreshing dropdown...');
            }
            break;
        default:
            console.warn('Unknown tab:', tabName);
    }
}

async function loadInitialData() {
    console.log('Loading initial data...');
    await loadStudents();
    await loadModulesWithPagination();
    await loadEnrollments();
    await loadMarks();
    await loadProgrammes();
    await populateDropdowns();
}

// ============================================================
// LOGOUT
// ============================================================

function logout() {
    console.log('🚪 Logging out...');
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('userType');
        localStorage.removeItem('user');
        window.location.href = 'index.html';
    }
}

// ============================================================
// STUDENT MANAGEMENT
// ============================================================

let allStudents = [];
let filteredStudents = [];
let currentStudentPage = 1;
const studentsPerPage = 20;
let studentSearchTimeout = null;
let currentEditingStudentId = null;

async function loadStudents() {
    console.log('📚 Loading students...');
    try {
        const response = await fetch('http://localhost:3000/api/students', {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const students = await response.json();
            allStudents = students;
            filteredStudents = [...students];
            currentStudentPage = 1;
            displayStudentsWithPagination(students);
            updateStudentResultsInfo(students.length);
            populateStudentFilterDropdowns(students);
            console.log('✅ Loaded', students.length, 'students');
        } else {
            console.error('Failed to load students:', response.status);
        }
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

function displayStudentsWithPagination(students) {
    const container = document.getElementById('students-list');
    if (!container) return;
    
    if (!students || students.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <div class="icon">👤</div>
                <h3>No students found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }
    
    const totalPages = Math.ceil(students.length / studentsPerPage);
    const startIndex = (currentStudentPage - 1) * studentsPerPage;
    const endIndex = Math.min(startIndex + studentsPerPage, students.length);
    const pageStudents = students.slice(startIndex, endIndex);
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>Student ID</th>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Programme</th>
                    <th>Faculty</th>
                    <th>Year</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    pageStudents.forEach(student => {
        const statusClass = student.Enrollment_Status?.toLowerCase() || 'active';
        html += `
            <tr>
                <td><strong>${student.Student_ID}</strong></td>
                <td>${student.Student_Name || 'N/A'}</td>
                <td>${student.Email_Address || 'N/A'}</td>
                <td>${student.Programme_Name || 'N/A'}</td>
                <td>${student.Faculty_Name || 'N/A'}</td>
                <td>${student.Year_Enrolled || 'N/A'}</td>
                <td><span class="status-badge status-${statusClass}">${student.Enrollment_Status || 'Active'}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editStudent(${student.Student_ID})">✏️ Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteStudent(${student.Student_ID})">🗑️</button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table>`;
    
    if (totalPages > 1) {
        html += `
            <div class="pagination-controls">
                <div class="pagination-info">Showing ${startIndex + 1}-${endIndex} of ${students.length} students</div>
                <div class="pagination-buttons">
                    <button class="btn btn-secondary" onclick="goToStudentPage(${currentStudentPage - 1})" ${currentStudentPage <= 1 ? 'disabled' : ''}>← Previous</button>
                    <span class="page-info">Page ${currentStudentPage} of ${totalPages}</span>
                    <button class="btn btn-secondary" onclick="goToStudentPage(${currentStudentPage + 1})" ${currentStudentPage >= totalPages ? 'disabled' : ''}>Next →</button>
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

function goToStudentPage(page) {
    const totalPages = Math.ceil(filteredStudents.length / studentsPerPage);
    if (page < 1 || page > totalPages) return;
    currentStudentPage = page;
    displayStudentsWithPagination(filteredStudents);
}

function updateStudentResultsInfo(count) {
    const element = document.getElementById('students-count');
    if (element) {
        element.innerHTML = `Showing <strong>${count}</strong> of <strong>${allStudents.length}</strong> students`;
    }
}

function initializeStudentSearchAndFilter() {
    console.log('🔍 Initializing student search and filter...');
    
    const searchInput = document.getElementById('student-search');
    const searchBtn = document.getElementById('student-search-btn');
    const clearBtn = document.getElementById('clear-search-btn');
    
    if (searchBtn) {
        searchBtn.addEventListener('click', performStudentSearch);
    }
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(studentSearchTimeout);
            studentSearchTimeout = setTimeout(performStudentSearch, 300);
        });
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); performStudentSearch(); }
        });
    }
    
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            if (searchInput) searchInput.value = '';
            resetStudentFilters();
            performStudentSearch();
        });
    }
    
    ['filter-faculty', 'filter-programme', 'filter-year', 'filter-status', 'sort-students'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', performStudentSearch);
    });
}

function resetStudentFilters() {
    ['filter-faculty', 'filter-programme', 'filter-year', 'filter-status'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const sortEl = document.getElementById('sort-students');
    if (sortEl) sortEl.value = 'Student_ID ASC';
}

function performStudentSearch() {
    const searchTerm = document.getElementById('student-search')?.value?.toLowerCase() || '';
    const facultyFilter = document.getElementById('filter-faculty')?.value || '';
    const programmeFilter = document.getElementById('filter-programme')?.value || '';
    const yearFilter = document.getElementById('filter-year')?.value || '';
    const statusFilter = document.getElementById('filter-status')?.value || '';
    const sortBy = document.getElementById('sort-students')?.value || 'Student_ID ASC';
    
    let results = [...allStudents];
    
    if (searchTerm) {
        results = results.filter(s => {
            const id = String(s.Student_ID || '').toLowerCase();
            const name = String(s.Student_Name || '').toLowerCase();
            const email = String(s.Email_Address || '').toLowerCase();
            const contact = String(s.Contact_Number || '').toLowerCase();
            return id.includes(searchTerm) || name.includes(searchTerm) || email.includes(searchTerm) || contact.includes(searchTerm);
        });
    }
    
    if (facultyFilter) results = results.filter(s => s.Faculty_Code === facultyFilter);
    if (programmeFilter) results = results.filter(s => s.Programme_Code === programmeFilter);
    if (yearFilter) results = results.filter(s => String(s.Year_Enrolled) === yearFilter);
    if (statusFilter) results = results.filter(s => s.Enrollment_Status === statusFilter);
    
    const [field, direction] = sortBy.split(' ');
    const isAsc = direction === 'ASC';
    results.sort((a, b) => {
        let valA = a[field] || '', valB = b[field] || '';
        if (field === 'Student_ID' || field === 'Year_Enrolled') {
            valA = parseInt(valA) || 0; valB = parseInt(valB) || 0;
            return isAsc ? valA - valB : valB - valA;
        }
        valA = String(valA).toLowerCase(); valB = String(valB).toLowerCase();
        return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    
    filteredStudents = results;
    currentStudentPage = 1;
    displayStudentsWithPagination(results);
    updateStudentResultsInfo(results.length);
}

function populateStudentFilterDropdowns(students) {
    const faculties = [...new Set(students.map(s => s.Faculty_Code).filter(Boolean))];
    const facultyDropdown = document.getElementById('filter-faculty');
    if (facultyDropdown) {
        const currentValue = facultyDropdown.value;
        facultyDropdown.innerHTML = '<option value="">All Faculties</option>';
        faculties.forEach(code => {
            const name = students.find(s => s.Faculty_Code === code)?.Faculty_Name || code;
            facultyDropdown.innerHTML += `<option value="${code}">${name}</option>`;
        });
        if ([...facultyDropdown.options].some(opt => opt.value === currentValue)) {
            facultyDropdown.value = currentValue;
        }
    }
    
    const programmes = [...new Set(students.map(s => s.Programme_Code).filter(Boolean))];
    const programmeDropdown = document.getElementById('filter-programme');
    if (programmeDropdown) {
        const currentValue = programmeDropdown.value;
        programmeDropdown.innerHTML = '<option value="">All Programmes</option>';
        programmes.forEach(code => {
            const name = students.find(s => s.Programme_Code === code)?.Programme_Name || code;
            programmeDropdown.innerHTML += `<option value="${code}">${name}</option>`;
        });
        if ([...programmeDropdown.options].some(opt => opt.value === currentValue)) {
            programmeDropdown.value = currentValue;
        }
    }
}

function showStudentForm() {
    const form = document.getElementById('add-student-form');
    if (form) {
        form.style.display = 'block';
        currentEditingStudentId = null;
        document.getElementById('student-form').reset();
        document.querySelector('#add-student-form h4').textContent = 'Add New Student';
    }
}

function hideStudentForm() {
    const form = document.getElementById('add-student-form');
    if (form) {
        form.style.display = 'none';
        document.getElementById('student-form').reset();
        currentEditingStudentId = null;
    }
}

async function handleStudentSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const studentData = {
        studentName: formData.get('name'),
        dateOfBirth: formData.get('dateOfBirth'),
        emailAddress: formData.get('email'),
        contactNumber: formData.get('contactNumber'),
        programmeCode: formData.get('programme'),
        yearEnrolled: parseInt(formData.get('yearEnrolled')),
        password: formData.get('password')
    };
    
    try {
        const url = currentEditingStudentId ? `http://localhost:3000/api/students/${currentEditingStudentId}` : 'http://localhost:3000/api/students';
        const method = currentEditingStudentId ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(studentData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert(currentEditingStudentId ? '✅ Student updated successfully!' : '✅ Student added successfully!');
            hideStudentForm();
            loadStudents();
        } else {
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

async function editStudent(studentId) {
    try {
        const response = await fetch(`http://localhost:3000/api/students/${studentId}`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const student = await response.json();
            const form = document.getElementById('add-student-form');
            if (form) form.style.display = 'block';
            currentEditingStudentId = studentId;
            
            document.getElementById('student-name').value = student.Student_Name || '';
            document.getElementById('student-dob').value = student.Date_of_Birth || '';
            document.getElementById('student-email').value = student.Email_Address || '';
            document.getElementById('student-contact').value = student.Contact_Number || '';
            document.getElementById('student-programme').value = student.Programme_Code || '';
            document.getElementById('student-year').value = student.Year_Enrolled || '';
            document.getElementById('student-password').value = '';
            
            document.querySelector('#add-student-form h4').textContent = 'Edit Student';
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

async function deleteStudent(studentId) {
    if (!confirm('Are you sure you want to delete this student?')) return;
    
    try {
        const response = await fetch(`http://localhost:3000/api/students/${studentId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            alert('✅ Student deleted successfully!');
            loadStudents();
        } else {
            const data = await response.json();
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

// ============================================================
// MODULES MANAGEMENT
// ============================================================

let allModules = [];
let filteredModules = [];
let modulePage = 1;
const moduleItemsPerPage = 20;
let moduleSearchTimeout = null;
let currentEditingModuleCode = null;

function initializeModuleSearch() {
    console.log('📚 Initializing module search...');
    
    const searchInput = document.getElementById('module-search');
    const searchBtn = document.getElementById('module-search-btn');
    const clearBtn = document.getElementById('clear-module-search');
    
    if (searchBtn) searchBtn.addEventListener('click', performModuleSearch);
    if (clearBtn) clearBtn.addEventListener('click', function() {
        if (searchInput) searchInput.value = '';
        resetModuleFilters();
        performModuleSearch();
    });
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(moduleSearchTimeout);
            moduleSearchTimeout = setTimeout(performModuleSearch, 300);
        });
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); performModuleSearch(); }
        });
    }
    
    ['filter-module-programme', 'filter-module-year', 'filter-module-semester', 'sort-modules'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', performModuleSearch);
    });
}

function resetModuleFilters() {
    ['filter-module-programme', 'filter-module-year', 'filter-module-semester'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const sortEl = document.getElementById('sort-modules');
    if (sortEl) sortEl.value = 'Module_Code ASC';
}

function performModuleSearch() {
    const searchTerm = document.getElementById('module-search')?.value?.toLowerCase() || '';
    const programmeFilter = document.getElementById('filter-module-programme')?.value || '';
    const yearFilter = document.getElementById('filter-module-year')?.value || '';
    const semesterFilter = document.getElementById('filter-module-semester')?.value || '';
    const sortBy = document.getElementById('sort-modules')?.value || 'Module_Code ASC';
    
    let results = [...allModules];
    
    if (searchTerm) {
        results = results.filter(m => {
            const code = String(m.Module_Code || '').toLowerCase();
            const name = String(m.Module_Name || '').toLowerCase();
            const desc = String(m.Module_Description || '').toLowerCase();
            return code.includes(searchTerm) || name.includes(searchTerm) || desc.includes(searchTerm);
        });
    }
    
    if (programmeFilter) results = results.filter(m => m.Programme_Code === programmeFilter);
    if (yearFilter) results = results.filter(m => String(m.Year_Level) === yearFilter);
    if (semesterFilter) results = results.filter(m => String(m.Semester_Offered) === semesterFilter);
    
    const [field, direction] = sortBy.split(' ');
    const isAsc = direction === 'ASC';
    results.sort((a, b) => {
        let valA = a[field] || '', valB = b[field] || '';
        if (field === 'Credit_Hours' || field === 'Year_Level') {
            valA = Number(valA) || 0; valB = Number(valB) || 0;
            return isAsc ? valA - valB : valB - valA;
        }
        valA = String(valA).toLowerCase(); valB = String(valB).toLowerCase();
        return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    
    filteredModules = results;
    modulePage = 1;
    displayModulesWithPagination(results);
    updateModuleCount(results.length);
}

function displayModulesWithPagination(modules) {
    const container = document.getElementById('modules-list');
    if (!container) return;
    
    if (!modules || modules.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <div class="icon">📚</div>
                <h3>No modules found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }
    
    const totalPages = Math.ceil(modules.length / moduleItemsPerPage);
    const startIndex = (modulePage - 1) * moduleItemsPerPage;
    const endIndex = Math.min(startIndex + moduleItemsPerPage, modules.length);
    const pageModules = modules.slice(startIndex, endIndex);
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>Code</th>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Credits</th>
                    <th>Year</th>
                    <th>Semester</th>
                    <th>Programme</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    pageModules.forEach(module => {
        html += `
            <tr>
                <td><strong>${module.Module_Code || 'N/A'}</strong></td>
                <td>${module.Module_Name || 'N/A'}</td>
                <td>${module.Module_Description ? module.Module_Description.substring(0, 50) + '...' : 'N/A'}</td>
                <td>${module.Credit_Hours || 'N/A'}</td>
                <td>Year ${module.Year_Level || 'N/A'}</td>
                <td>${module.Semester_Offered ? 'Sem ' + module.Semester_Offered : 'N/A'}</td>
                <td>${module.Programme_Name || 'N/A'}</td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editModule('${module.Module_Code}')">✏️ Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteModule('${module.Module_Code}')">🗑️</button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table>`;
    
    if (totalPages > 1) {
        html += `
            <div class="pagination-controls">
                <div class="pagination-info">Showing ${startIndex + 1}-${endIndex} of ${modules.length} modules</div>
                <div class="pagination-buttons">
                    <button class="btn btn-secondary" onclick="goToModulePage(${modulePage - 1})" ${modulePage <= 1 ? 'disabled' : ''}>← Previous</button>
                    <span class="page-info">Page ${modulePage} of ${totalPages}</span>
                    <button class="btn btn-secondary" onclick="goToModulePage(${modulePage + 1})" ${modulePage >= totalPages ? 'disabled' : ''}>Next →</button>
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

function goToModulePage(page) {
    const totalPages = Math.ceil(filteredModules.length / moduleItemsPerPage);
    if (page < 1 || page > totalPages) return;
    modulePage = page;
    displayModulesWithPagination(filteredModules);
}

function updateModuleCount(count) {
    const element = document.getElementById('modules-count');
    if (element) {
        if (allModules.length === 0) {
            element.innerHTML = 'Loading modules...';
        } else {
            element.innerHTML = `Showing <strong>${count}</strong> of <strong>${allModules.length}</strong> modules`;
        }
    }
}

async function loadModulesWithPagination() {
    console.log('📚 Loading modules...');
    try {
        const response = await fetch('http://localhost:3000/api/modules', {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const modules = await response.json();
            allModules = modules;
            filteredModules = [...modules];
            modulePage = 1;
            
            populateModuleFilterDropdowns(modules);
            displayModulesWithPagination(modules);
            updateModuleCount(modules.length);
            console.log('✅ Loaded', modules.length, 'modules');
        }
    } catch (error) {
        console.error('Error loading modules:', error);
    }
}

function populateModuleFilterDropdowns(modules) {
    const programmeDropdown = document.getElementById('filter-module-programme');
    if (programmeDropdown) {
        const programmes = [...new Set(modules.map(m => m.Programme_Code).filter(Boolean))];
        const currentValue = programmeDropdown.value;
        programmeDropdown.innerHTML = '<option value="">All Programmes</option>';
        programmes.forEach(code => {
            const name = modules.find(m => m.Programme_Code === code)?.Programme_Name || code;
            programmeDropdown.innerHTML += `<option value="${code}">${name}</option>`;
        });
        if ([...programmeDropdown.options].some(opt => opt.value === currentValue)) {
            programmeDropdown.value = currentValue;
        }
    }
}

function showModuleForm() {
    const form = document.getElementById('add-module-form');
    if (form) {
        form.style.display = 'block';
        document.getElementById('module-form').reset();
        document.getElementById('module-code').readOnly = false;
        currentEditingModuleCode = null;
        document.getElementById('module-form-title').textContent = 'Add New Module';
        document.getElementById('module-submit-btn').textContent = 'Add Module';
    }
}

function hideModuleForm() {
    const form = document.getElementById('add-module-form');
    if (form) {
        form.style.display = 'none';
        document.getElementById('module-form').reset();
        currentEditingModuleCode = null;
    }
}

async function handleModuleSubmit(e) {
    e.preventDefault();
    const formData = new FormData(e.target);
    const moduleData = {
        moduleCode: formData.get('moduleCode'),
        moduleName: formData.get('moduleName'),
        moduleDescription: formData.get('description'),
        creditHours: parseInt(formData.get('creditHours')),
        yearLevel: parseInt(formData.get('yearLevel')),
        semesterOffered: formData.get('semester') ? parseInt(formData.get('semester')) : null,
        programmeCode: formData.get('programme')
    };
    
    try {
        const url = currentEditingModuleCode ? `http://localhost:3000/api/modules/${currentEditingModuleCode}` : 'http://localhost:3000/api/modules';
        const method = currentEditingModuleCode ? 'PUT' : 'POST';
        
        const response = await fetch(url, {
            method: method,
            headers: getAuthHeaders(),
            body: JSON.stringify(moduleData)
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert(currentEditingModuleCode ? '✅ Module updated successfully!' : '✅ Module added successfully!');
            hideModuleForm();
            loadModulesWithPagination();
        } else {
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

async function editModule(moduleCode) {
    try {
        const response = await fetch(`http://localhost:3000/api/modules/${moduleCode}`, {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const module = await response.json();
            const form = document.getElementById('add-module-form');
            if (form) form.style.display = 'block';
            currentEditingModuleCode = moduleCode;
            
            document.getElementById('module-code').value = module.Module_Code;
            document.getElementById('module-code').readOnly = true;
            document.getElementById('module-name').value = module.Module_Name;
            document.getElementById('module-description').value = module.Module_Description || '';
            document.getElementById('module-credits').value = module.Credit_Hours;
            document.getElementById('module-year').value = module.Year_Level;
            document.getElementById('module-semester').value = module.Semester_Offered || '';
            document.getElementById('module-programme').value = module.Programme_Code;
            
            document.getElementById('module-form-title').textContent = 'Edit Module';
            document.getElementById('module-submit-btn').textContent = 'Update Module';
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

async function deleteModule(moduleCode) {
    if (!confirm(`Are you sure you want to delete module ${moduleCode}?`)) return;
    
    try {
        const response = await fetch(`http://localhost:3000/api/modules/${moduleCode}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            alert('✅ Module deleted successfully!');
            loadModulesWithPagination();
        } else {
            const data = await response.json();
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

// ============================================================
// ENROLLMENTS MANAGEMENT
// ============================================================

let allEnrollments = [];
let filteredEnrollments = [];
let enrollmentPage = 1;
const enrollmentItemsPerPage = 20;
let enrollmentSearchTimeout = null;
let selectedEnrollments = [];

function initializeEnrollmentSearch() {
    console.log('📋 Initializing enrollment search...');
    
    const searchInput = document.getElementById('enrollment-search');
    const searchBtn = document.getElementById('enrollment-search-btn');
    const clearBtn = document.getElementById('clear-enrollment-search');
    
    if (searchBtn) searchBtn.addEventListener('click', performEnrollmentSearch);
    if (clearBtn) clearBtn.addEventListener('click', function() {
        if (searchInput) searchInput.value = '';
        resetEnrollmentFilters();
        performEnrollmentSearch();
    });
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(enrollmentSearchTimeout);
            enrollmentSearchTimeout = setTimeout(performEnrollmentSearch, 300);
        });
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); performEnrollmentSearch(); }
        });
    }
    
    ['filter-enrollment-programme', 'filter-enrollment-semester', 'filter-enrollment-status', 
     'filter-enrollment-grade', 'sort-enrollments'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', performEnrollmentSearch);
    });
    
    document.getElementById('bulk-delete-btn')?.addEventListener('click', bulkDeleteEnrollments);
    document.getElementById('clear-selection-btn')?.addEventListener('click', clearEnrollmentSelection);
    document.getElementById('export-enrollments-btn')?.addEventListener('click', exportEnrollmentsToCSV);
}

function resetEnrollmentFilters() {
    ['filter-enrollment-programme', 'filter-enrollment-semester', 'filter-enrollment-status', 'filter-enrollment-grade'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const sortEl = document.getElementById('sort-enrollments');
    if (sortEl) sortEl.value = 'Enrollment_ID DESC';
}

function performEnrollmentSearch() {
    const searchTerm = document.getElementById('enrollment-search')?.value?.toLowerCase() || '';
    const programmeFilter = document.getElementById('filter-enrollment-programme')?.value || '';
    const semesterFilter = document.getElementById('filter-enrollment-semester')?.value || '';
    const statusFilter = document.getElementById('filter-enrollment-status')?.value || '';
    const gradeFilter = document.getElementById('filter-enrollment-grade')?.value || '';
    const sortBy = document.getElementById('sort-enrollments')?.value || 'Enrollment_ID DESC';
    
    let results = [...allEnrollments];
    
    if (searchTerm) {
        results = results.filter(e => {
            const studentName = String(e.Student_Name || '').toLowerCase();
            const moduleName = String(e.Module_Name || '').toLowerCase();
            const studentId = String(e.Student_ID || '').toLowerCase();
            const enrollmentId = String(e.Enrollment_ID || '').toLowerCase();
            return studentName.includes(searchTerm) || moduleName.includes(searchTerm) || 
                   studentId.includes(searchTerm) || enrollmentId.includes(searchTerm);
        });
    }
    
    if (programmeFilter) results = results.filter(e => e.Programme_Code === programmeFilter);
    if (semesterFilter) results = results.filter(e => e.Semester_Code === semesterFilter);
    if (statusFilter) results = results.filter(e => e.Status === statusFilter);
    if (gradeFilter) results = results.filter(e => e.Grade === gradeFilter);
    
    const [field, direction] = sortBy.split(' ');
    const isAsc = direction === 'ASC';
    results.sort((a, b) => {
        let valA = a[field] || '', valB = b[field] || '';
        if (field === 'Enrollment_ID' || field === 'Student_ID' || field === 'Mark_Obtained') {
            valA = Number(valA) || 0; valB = Number(valB) || 0;
            return isAsc ? valA - valB : valB - valA;
        }
        if (field === 'Status') {
            const order = { 'Enrolled': 0, 'Completed': 1, 'Withdrawn': 2 };
            valA = order[valA] || 99; valB = order[valB] || 99;
            return isAsc ? valA - valB : valB - valA;
        }
        valA = String(valA).toLowerCase(); valB = String(valB).toLowerCase();
        return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    
    filteredEnrollments = results;
    enrollmentPage = 1;
    displayEnrollmentsWithPagination(results);
    updateEnrollmentCount(results.length);
    updateEnrollmentStats(results);
}

function displayEnrollmentsWithPagination(enrollments) {
    const container = document.getElementById('enrollments-list');
    if (!container) return;
    
    if (!enrollments || enrollments.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <div class="icon">📋</div>
                <h3>No enrollments found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }
    
    const totalPages = Math.ceil(enrollments.length / enrollmentItemsPerPage);
    const startIndex = (enrollmentPage - 1) * enrollmentItemsPerPage;
    const endIndex = Math.min(startIndex + enrollmentItemsPerPage, enrollments.length);
    const pageEnrollments = enrollments.slice(startIndex, endIndex);
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th class="checkbox-column">
                        <input type="checkbox" id="select-all-enrollments" onchange="toggleAllEnrollments()">
                    </th>
                    <th>ID</th>
                    <th>Student</th>
                    <th>Module</th>
                    <th>Semester</th>
                    <th>Marks</th>
                    <th>Grade</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    pageEnrollments.forEach(enrollment => {
        const marks = enrollment.Mark_Obtained !== null ? enrollment.Mark_Obtained : 'Not entered';
        const grade = enrollment.Grade || '-';
        const gradeClass = grade !== '-' ? 'grade-' + grade.toLowerCase() : '';
        const statusClass = enrollment.Status?.toLowerCase() || 'enrolled';
        const isChecked = selectedEnrollments.includes(enrollment.Enrollment_ID) ? 'checked' : '';
        
        html += `
            <tr>
                <td class="checkbox-column">
                    <input type="checkbox" class="enrollment-checkbox" 
                           data-id="${enrollment.Enrollment_ID}" 
                           ${isChecked}
                           onchange="toggleEnrollmentSelection(${enrollment.Enrollment_ID})">
                </td>
                <td><strong>${enrollment.Enrollment_ID}</strong></td>
                <td>
                    <strong>${enrollment.Student_Name || 'N/A'}</strong>
                    <br><small style="color:#999;">ID: ${enrollment.Student_ID}</small>
                </td>
                <td>
                    <strong>${enrollment.Module_Name || 'N/A'}</strong>
                    <br><small style="color:#999;">${enrollment.Module_Code || 'N/A'}</small>
                </td>
                <td>${enrollment.Academic_Year || 'N/A'} - Sem ${enrollment.Semester_Number || 'N/A'}</td>
                <td class="marks-value">${marks}</td>
                <td class="${gradeClass}">${grade}</td>
                <td><span class="status-badge status-${statusClass}">${enrollment.Status || 'Enrolled'}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editEnrollmentMarks(${enrollment.Enrollment_ID})">✏️ Marks</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteEnrollment(${enrollment.Enrollment_ID})">🗑️</button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table>`;
    
    if (totalPages > 1) {
        html += `
            <div class="pagination-controls">
                <div class="pagination-info">Showing ${startIndex + 1}-${endIndex} of ${enrollments.length} enrollments</div>
                <div class="pagination-buttons">
                    <button class="btn btn-secondary" onclick="goToEnrollmentPage(${enrollmentPage - 1})" ${enrollmentPage <= 1 ? 'disabled' : ''}>← Previous</button>
                    <span class="page-info">Page ${enrollmentPage} of ${totalPages}</span>
                    <button class="btn btn-secondary" onclick="goToEnrollmentPage(${enrollmentPage + 1})" ${enrollmentPage >= totalPages ? 'disabled' : ''}>Next →</button>
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
    updateBulkActionsVisibility();
}

function goToEnrollmentPage(page) {
    const totalPages = Math.ceil(filteredEnrollments.length / enrollmentItemsPerPage);
    if (page < 1 || page > totalPages) return;
    enrollmentPage = page;
    displayEnrollmentsWithPagination(filteredEnrollments);
}

function updateEnrollmentCount(count) {
    const element = document.getElementById('enrollments-count');
    if (element) {
        if (allEnrollments.length === 0) {
            element.innerHTML = 'Loading enrollments...';
        } else {
            element.innerHTML = `Showing <strong>${count}</strong> of <strong>${allEnrollments.length}</strong> enrollments`;
        }
    }
}

function updateEnrollmentStats(enrollments) {
    const total = enrollments.length;
    const enrolled = enrollments.filter(e => e.Status === 'Enrolled').length;
    const completed = enrollments.filter(e => e.Status === 'Completed').length;
    const withdrawn = enrollments.filter(e => e.Status === 'Withdrawn').length;
    
    const marks = enrollments.filter(e => e.Mark_Obtained !== null).map(e => e.Mark_Obtained);
    const avgMarks = marks.length > 0 ? (marks.reduce((a, b) => a + b, 0) / marks.length).toFixed(1) : 'N/A';
    const passed = marks.filter(m => m >= 50).length;
    const passRate = marks.length > 0 ? Math.round((passed / marks.length) * 100) : 0;
    
    document.getElementById('total-enrollments').textContent = total;
    document.getElementById('enrolled-count').textContent = enrolled;
    document.getElementById('completed-count').textContent = completed;
    document.getElementById('withdrawn-count').textContent = withdrawn;
    document.getElementById('avg-marks').textContent = avgMarks;
    document.getElementById('pass-rate').textContent = passRate + '%';
}

async function loadEnrollments() {
    console.log('📋 Loading enrollments...');
    try {
        const response = await fetch('http://localhost:3000/api/enrollments', {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const enrollments = await response.json();
            allEnrollments = enrollments;
            filteredEnrollments = [...enrollments];
            enrollmentPage = 1;
            
            populateEnrollmentFilterDropdowns(enrollments);
            displayEnrollmentsWithPagination(enrollments);
            updateEnrollmentCount(enrollments.length);
            updateEnrollmentStats(enrollments);
            console.log('✅ Loaded', enrollments.length, 'enrollments');
        }
    } catch (error) {
        console.error('Error loading enrollments:', error);
    }
}

function populateEnrollmentFilterDropdowns(enrollments) {
    const programmeDropdown = document.getElementById('filter-enrollment-programme');
    if (programmeDropdown) {
        const programmes = [...new Set(enrollments.map(e => e.Programme_Code).filter(Boolean))];
        const currentValue = programmeDropdown.value;
        programmeDropdown.innerHTML = '<option value="">All Programmes</option>';
        programmes.forEach(code => {
            const name = enrollments.find(e => e.Programme_Code === code)?.Programme_Name || code;
            programmeDropdown.innerHTML += `<option value="${code}">${name}</option>`;
        });
        if ([...programmeDropdown.options].some(opt => opt.value === currentValue)) {
            programmeDropdown.value = currentValue;
        }
    }
    
    const semesterDropdown = document.getElementById('filter-enrollment-semester');
    if (semesterDropdown) {
        const semesters = [...new Set(enrollments.map(e => e.Semester_Code).filter(Boolean))];
        const currentValue = semesterDropdown.value;
        semesterDropdown.innerHTML = '<option value="">All Semesters</option>';
        semesters.forEach(code => {
            const semester = enrollments.find(e => e.Semester_Code === code);
            const display = semester ? `${semester.Academic_Year} - Sem ${semester.Semester_Number}` : code;
            semesterDropdown.innerHTML += `<option value="${code}">${display}</option>`;
        });
        if ([...semesterDropdown.options].some(opt => opt.value === currentValue)) {
            semesterDropdown.value = currentValue;
        }
    }
}

// ENROLLMENT SELECTION & BULK ACTIONS
function toggleEnrollmentSelection(enrollmentId) {
    const index = selectedEnrollments.indexOf(enrollmentId);
    if (index > -1) {
        selectedEnrollments.splice(index, 1);
    } else {
        selectedEnrollments.push(enrollmentId);
    }
    updateBulkActionsVisibility();
}

function toggleAllEnrollments() {
    const checkbox = document.getElementById('select-all-enrollments');
    const allCheckboxes = document.querySelectorAll('.enrollment-checkbox');
    
    allCheckboxes.forEach(cb => {
        cb.checked = checkbox.checked;
        const id = parseInt(cb.dataset.id);
        if (checkbox.checked) {
            if (!selectedEnrollments.includes(id)) selectedEnrollments.push(id);
        } else {
            const index = selectedEnrollments.indexOf(id);
            if (index > -1) selectedEnrollments.splice(index, 1);
        }
    });
    updateBulkActionsVisibility();
}

function clearEnrollmentSelection() {
    selectedEnrollments = [];
    document.querySelectorAll('.enrollment-checkbox').forEach(cb => cb.checked = false);
    document.getElementById('select-all-enrollments').checked = false;
    updateBulkActionsVisibility();
}

function updateBulkActionsVisibility() {
    const bulkActions = document.getElementById('bulk-actions');
    const selectedCount = document.getElementById('selected-count');
    if (bulkActions && selectedCount) {
        if (selectedEnrollments.length > 0) {
            bulkActions.style.display = 'flex';
            selectedCount.textContent = `${selectedEnrollments.length} selected`;
        } else {
            bulkActions.style.display = 'none';
        }
    }
}

async function bulkDeleteEnrollments() {
    if (selectedEnrollments.length === 0) {
        alert('Please select enrollments to delete');
        return;
    }
    
    if (!confirm(`Are you sure you want to delete ${selectedEnrollments.length} enrollment(s)?`)) return;
    
    try {
        let successCount = 0;
        for (const id of selectedEnrollments) {
            const response = await fetch(`http://localhost:3000/api/enrollments/${id}`, {
                method: 'DELETE',
                headers: getAuthHeaders()
            });
            if (response.ok) successCount++;
        }
        
        alert(`✅ ${successCount} enrollment(s) deleted successfully!`);
        clearEnrollmentSelection();
        loadEnrollments();
    } catch (error) {
        alert('❌ Error deleting enrollments: ' + error.message);
    }
}

function exportEnrollmentsToCSV() {
    if (!filteredEnrollments || filteredEnrollments.length === 0) {
        alert('No enrollments to export');
        return;
    }
    
    const headers = ['Enrollment ID', 'Student', 'Module', 'Semester', 'Marks', 'Grade', 'Status'];
    const rows = filteredEnrollments.map(e => [
        e.Enrollment_ID,
        e.Student_Name || 'N/A',
        e.Module_Name || 'N/A',
        `${e.Academic_Year || 'N/A'} - Sem ${e.Semester_Number || 'N/A'}`,
        e.Mark_Obtained !== null ? e.Mark_Obtained : 'Not entered',
        e.Grade || '-',
        e.Status || 'Enrolled'
    ]);
    
    const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `enrollments_${new Date().toISOString().slice(0,10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function showEnrollmentForm() {
    const form = document.getElementById('add-enrollment-form');
    if (form) {
        form.style.display = 'block';
        document.getElementById('enrollment-form').reset();
        populateEnrollmentDropdowns();
    }
}

function hideEnrollmentForm() {
    const form = document.getElementById('add-enrollment-form');
    if (form) {
        form.style.display = 'none';
        document.getElementById('enrollment-form').reset();
    }
}

async function handleEnrollmentSubmit(e) {
    e.preventDefault();
    const studentId = document.getElementById('enrollment-student').value;
    const moduleCode = document.getElementById('enrollment-module').value;
    const semesterCode = document.getElementById('enrollment-semester').value;
    
    if (!studentId || !moduleCode || !semesterCode) {
        alert('Please select student, module, and semester');
        return;
    }
    
    try {
        const response = await fetch('http://localhost:3000/api/enrollments', {
            method: 'POST',
            headers: getAuthHeaders(),
            body: JSON.stringify({ studentId, moduleCode, semesterCode })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('✅ Enrollment added successfully!');
            hideEnrollmentForm();
            loadEnrollments();
        } else {
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

async function deleteEnrollment(enrollmentId) {
    if (!confirm('Are you sure you want to delete this enrollment?')) return;
    
    try {
        const response = await fetch(`http://localhost:3000/api/enrollments/${enrollmentId}`, {
            method: 'DELETE',
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            alert('✅ Enrollment deleted successfully!');
            loadEnrollments();
        } else {
            const data = await response.json();
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

function editEnrollmentMarks(enrollmentId) {
    const enrollment = allEnrollments.find(e => e.Enrollment_ID === enrollmentId);
    if (!enrollment) return;
    
    const currentMarks = enrollment.Mark_Obtained !== null ? enrollment.Mark_Obtained : '';
    const markObtained = prompt(`Enter marks (0-100) for ${enrollment.Student_Name} - ${enrollment.Module_Name}:`, currentMarks);
    
    if (markObtained === null) return;
    
    const marks = parseFloat(markObtained);
    if (isNaN(marks) || marks < 0 || marks > 100) {
        alert('Please enter valid marks between 0 and 100');
        return;
    }
    
    fetch('http://localhost:3000/api/enrollments/marks', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ enrollmentId, markObtained: marks })
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            alert('✅ Marks updated successfully');
            loadEnrollments();
            loadMarks();
        } else {
            alert('❌ Error: ' + data.message);
        }
    })
    .catch(error => {
        alert('❌ Error: ' + error.message);
    });
}

function populateEnrollmentDropdowns() {
    const studentDropdown = document.getElementById('enrollment-student');
    if (studentDropdown) {
        fetch('http://localhost:3000/api/students', { headers: getAuthHeaders() })
            .then(r => r.json())
            .then(students => {
                studentDropdown.innerHTML = '<option value="">Select Student</option>';
                students.forEach(s => {
                    studentDropdown.innerHTML += `<option value="${s.Student_ID}">${s.Student_Name} (${s.Student_ID})</option>`;
                });
            })
            .catch(err => console.error('Error loading students:', err));
    }
    
    const moduleDropdown = document.getElementById('enrollment-module');
    if (moduleDropdown) {
        fetch('http://localhost:3000/api/modules', { headers: getAuthHeaders() })
            .then(r => r.json())
            .then(modules => {
                moduleDropdown.innerHTML = '<option value="">Select Module</option>';
                modules.forEach(m => {
                    moduleDropdown.innerHTML += `<option value="${m.Module_Code}">${m.Module_Name} (${m.Module_Code})</option>`;
                });
            })
            .catch(err => console.error('Error loading modules:', err));
    }
    
    const semesterDropdown = document.getElementById('enrollment-semester');
    if (semesterDropdown) {
        fetch('http://localhost:3000/api/enrollments/semesters', { headers: getAuthHeaders() })
            .then(r => r.json())
            .then(semesters => {
                semesterDropdown.innerHTML = '<option value="">Select Semester</option>';
                semesters.forEach(s => {
                    semesterDropdown.innerHTML += `<option value="${s.Semester_Code}">${s.Academic_Year} - Semester ${s.Semester_Number}</option>`;
                });
            })
            .catch(err => console.error('Error loading semesters:', err));
    }
}

// ============================================================
// MARKS MANAGEMENT
// ============================================================

let allMarks = [];
let filteredMarks = [];
let marksPage = 1;
const marksItemsPerPage = 20;
let marksSearchTimeout = null;

function initializeMarksSearch() {
    console.log('📊 Initializing marks search...');
    
    const searchInput = document.getElementById('marks-search');
    const searchBtn = document.getElementById('marks-search-btn');
    const clearBtn = document.getElementById('clear-marks-search');
    
    if (searchBtn) searchBtn.addEventListener('click', performMarksSearch);
    if (clearBtn) clearBtn.addEventListener('click', function() {
        if (searchInput) searchInput.value = '';
        resetMarksFilters();
        performMarksSearch();
    });
    
    if (searchInput) {
        searchInput.addEventListener('input', function() {
            clearTimeout(marksSearchTimeout);
            marksSearchTimeout = setTimeout(performMarksSearch, 300);
        });
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') { e.preventDefault(); performMarksSearch(); }
        });
    }
    
    ['filter-marks-programme', 'filter-marks-semester', 'filter-marks-grade', 'filter-marks-range', 'sort-marks'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('change', performMarksSearch);
    });
}

function resetMarksFilters() {
    ['filter-marks-programme', 'filter-marks-semester', 'filter-marks-grade', 'filter-marks-range'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.value = '';
    });
    const sortEl = document.getElementById('sort-marks');
    if (sortEl) sortEl.value = 'Student_Name ASC';
}

function performMarksSearch() {
    const searchTerm = document.getElementById('marks-search')?.value?.toLowerCase() || '';
    const programmeFilter = document.getElementById('filter-marks-programme')?.value || '';
    const semesterFilter = document.getElementById('filter-marks-semester')?.value || '';
    const gradeFilter = document.getElementById('filter-marks-grade')?.value || '';
    const rangeFilter = document.getElementById('filter-marks-range')?.value || '';
    const sortBy = document.getElementById('sort-marks')?.value || 'Student_Name ASC';
    
    let results = [...allMarks];
    
    if (searchTerm) {
        results = results.filter(e => {
            const studentName = String(e.Student_Name || '').toLowerCase();
            const moduleName = String(e.Module_Name || '').toLowerCase();
            return studentName.includes(searchTerm) || moduleName.includes(searchTerm);
        });
    }
    
    if (programmeFilter) results = results.filter(e => e.Programme_Code === programmeFilter);
    if (semesterFilter) results = results.filter(e => e.Semester_Code === semesterFilter);
    if (gradeFilter) results = results.filter(e => e.Grade === gradeFilter);
    
    if (rangeFilter) {
        const [min, max] = rangeFilter.split('-').map(Number);
        results = results.filter(e => {
            const mark = Number(e.Mark_Obtained);
            return mark >= min && mark <= max;
        });
    }
    
    const [field, direction] = sortBy.split(' ');
    const isAsc = direction === 'ASC';
    results.sort((a, b) => {
        let valA = a[field] || '', valB = b[field] || '';
        if (field === 'Mark_Obtained') {
            valA = Number(valA) || 0; valB = Number(valB) || 0;
            return isAsc ? valA - valB : valB - valA;
        }
        valA = String(valA).toLowerCase(); valB = String(valB).toLowerCase();
        return isAsc ? valA.localeCompare(valB) : valB.localeCompare(valA);
    });
    
    filteredMarks = results;
    marksPage = 1;
    displayMarksWithPagination(results);
    updateMarksCount(results.length);
}

function displayMarksWithPagination(marks) {
    const container = document.getElementById('marks-list');
    if (!container) return;
    
    if (!marks || marks.length === 0) {
        container.innerHTML = `
            <div class="no-results">
                <div class="icon">📊</div>
                <h3>No marks found</h3>
                <p>Try adjusting your search or filters</p>
            </div>
        `;
        return;
    }
    
    const totalPages = Math.ceil(marks.length / marksItemsPerPage);
    const startIndex = (marksPage - 1) * marksItemsPerPage;
    const endIndex = Math.min(startIndex + marksItemsPerPage, marks.length);
    const pageMarks = marks.slice(startIndex, endIndex);
    
    let html = `
        <table>
            <thead>
                <tr>
                    <th>Student</th>
                    <th>Module</th>
                    <th>Semester</th>
                    <th>Marks</th>
                    <th>Grade</th>
                    <th>Status</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;
    
    pageMarks.forEach(enrollment => {
        const marksValue = enrollment.Mark_Obtained !== null ? enrollment.Mark_Obtained : 'Not entered';
        const grade = enrollment.Grade || '-';
        const gradeClass = grade !== '-' ? 'grade-' + grade.toLowerCase() : '';
        const statusClass = enrollment.Status?.toLowerCase() || 'enrolled';
        
        html += `
            <tr>
                <td><strong>${enrollment.Student_Name || 'N/A'}</strong></td>
                <td>${enrollment.Module_Name || 'N/A'}</td>
                <td>${enrollment.Academic_Year || 'N/A'} - Sem ${enrollment.Semester_Number || 'N/A'}</td>
                <td class="marks-value">${marksValue}</td>
                <td class="${gradeClass}">${grade}</td>
                <td><span class="status-badge status-${statusClass}">${enrollment.Status || 'Enrolled'}</span></td>
                <td>
                    <button class="btn btn-secondary btn-sm" onclick="editMarksFromTable(${enrollment.Enrollment_ID})">✏️ Edit</button>
                </td>
            </tr>
        `;
    });
    
    html += `</tbody></table>`;
    
    if (totalPages > 1) {
        html += `
            <div class="pagination-controls">
                <div class="pagination-info">Showing ${startIndex + 1}-${endIndex} of ${marks.length} marks</div>
                <div class="pagination-buttons">
                    <button class="btn btn-secondary" onclick="goToMarksPage(${marksPage - 1})" ${marksPage <= 1 ? 'disabled' : ''}>← Previous</button>
                    <span class="page-info">Page ${marksPage} of ${totalPages}</span>
                    <button class="btn btn-secondary" onclick="goToMarksPage(${marksPage + 1})" ${marksPage >= totalPages ? 'disabled' : ''}>Next →</button>
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

function goToMarksPage(page) {
    const totalPages = Math.ceil(filteredMarks.length / marksItemsPerPage);
    if (page < 1 || page > totalPages) return;
    marksPage = page;
    displayMarksWithPagination(filteredMarks);
}

function updateMarksCount(count) {
    const element = document.getElementById('marks-count');
    if (element) {
        if (allMarks.length === 0) {
            element.innerHTML = 'Loading marks...';
        } else {
            element.innerHTML = `Showing <strong>${count}</strong> of <strong>${allMarks.length}</strong> records`;
        }
    }
}

async function loadMarks() {
    console.log('📊 Loading marks...');
    try {
        const response = await fetch('http://localhost:3000/api/enrollments', {
            headers: getAuthHeaders()
        });
        
        if (response.ok) {
            const marks = await response.json();
            allMarks = marks;
            filteredMarks = [...marks];
            marksPage = 1;
            
            populateMarksFilterDropdowns(marks);
            displayMarksWithPagination(marks);
            updateMarksCount(marks.length);
            console.log('✅ Loaded', marks.length, 'marks');
        }
    } catch (error) {
        console.error('Error loading marks:', error);
    }
}

function populateMarksFilterDropdowns(marks) {
    const programmeDropdown = document.getElementById('filter-marks-programme');
    if (programmeDropdown) {
        const programmes = [...new Set(marks.map(e => e.Programme_Code).filter(Boolean))];
        const currentValue = programmeDropdown.value;
        programmeDropdown.innerHTML = '<option value="">All Programmes</option>';
        programmes.forEach(code => {
            const name = marks.find(e => e.Programme_Code === code)?.Programme_Name || code;
            programmeDropdown.innerHTML += `<option value="${code}">${name}</option>`;
        });
        if ([...programmeDropdown.options].some(opt => opt.value === currentValue)) {
            programmeDropdown.value = currentValue;
        }
    }
    
    const semesterDropdown = document.getElementById('filter-marks-semester');
    if (semesterDropdown) {
        const semesters = [...new Set(marks.map(e => e.Semester_Code).filter(Boolean))];
        const currentValue = semesterDropdown.value;
        semesterDropdown.innerHTML = '<option value="">All Semesters</option>';
        semesters.forEach(code => {
            const semester = marks.find(e => e.Semester_Code === code);
            const display = semester ? `${semester.Academic_Year} - Sem ${semester.Semester_Number}` : code;
            semesterDropdown.innerHTML += `<option value="${code}">${display}</option>`;
        });
        if ([...semesterDropdown.options].some(opt => opt.value === currentValue)) {
            semesterDropdown.value = currentValue;
        }
    }
}

function showMarkForm() {
    const form = document.getElementById('add-mark-form');
    if (form) {
        form.style.display = 'block';
        document.getElementById('mark-form').reset();
        populateMarkDropdowns();
    }
}

function hideMarkForm() {
    const form = document.getElementById('add-mark-form');
    if (form) {
        form.style.display = 'none';
        document.getElementById('mark-form').reset();
    }
}

async function handleMarkSubmit(e) {
    e.preventDefault();
    const enrollmentId = document.getElementById('mark-enrollment').value;
    const markObtained = document.getElementById('mark-value').value;
    
    if (!enrollmentId || !markObtained) {
        alert('Please select enrollment and enter marks');
        return;
    }
    
    const marks = parseFloat(markObtained);
    if (isNaN(marks) || marks < 0 || marks > 100) {
        alert('Please enter valid marks between 0 and 100');
        return;
    }
    
    try {
        const response = await fetch('http://localhost:3000/api/enrollments/marks', {
            method: 'PUT',
            headers: getAuthHeaders(),
            body: JSON.stringify({ enrollmentId: parseInt(enrollmentId), markObtained: marks })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            alert('✅ Marks saved successfully!');
            hideMarkForm();
            loadMarks();
            loadEnrollments();
        } else {
            alert('❌ Error: ' + (data.message || 'Unknown error'));
        }
    } catch (error) {
        alert('❌ Error: ' + error.message);
    }
}

function editMarksFromTable(enrollmentId) {
    const enrollment = allMarks.find(e => e.Enrollment_ID === enrollmentId);
    if (!enrollment) return;
    
    const currentMarks = enrollment.Mark_Obtained !== null ? enrollment.Mark_Obtained : '';
    const markObtained = prompt(`Enter marks (0-100) for ${enrollment.Student_Name} - ${enrollment.Module_Name}:`, currentMarks);
    
    if (markObtained === null) return;
    
    const marks = parseFloat(markObtained);
    if (isNaN(marks) || marks < 0 || marks > 100) {
        alert('Please enter valid marks between 0 and 100');
        return;
    }
    
    fetch('http://localhost:3000/api/enrollments/marks', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ enrollmentId, markObtained: marks })
    })
    .then(response => response.json())
    .then(data => {
        if (data.message) {
            alert('✅ Marks updated successfully');
            loadMarks();
            loadEnrollments();
        } else {
            alert('❌ Error: ' + data.message);
        }
    })
    .catch(error => {
        alert('❌ Error: ' + error.message);
    });
}

function populateMarkDropdowns() {
    const dropdown = document.getElementById('mark-enrollment');
    if (!dropdown) return;
    
    fetch('http://localhost:3000/api/enrollments', { headers: getAuthHeaders() })
        .then(r => r.json())
        .then(enrollments => {
            dropdown.innerHTML = '<option value="">Select Enrollment</option>';
            enrollments.forEach(e => {
                const displayText = `${e.Student_Name} - ${e.Module_Name} (${e.Semester_Code})`;
                dropdown.innerHTML += `<option value="${e.Enrollment_ID}">${displayText}</option>`;
            });
        })
        .catch(err => console.error('Error loading enrollments:', err));
}

// ============================================================
// REPORTS - SEARCHABLE STUDENT DROPDOWN
// ============================================================

let allReportStudents = [];
let selectedReportStudent = null;

function initializeReports() {
    console.log('📄 Initializing reports...');
    
    const searchInput = document.getElementById('report-student-search');
    const dropdown = document.getElementById('report-student-dropdown');
    const clearBtn = document.getElementById('clear-selected-student');
    
    // Semester dropdown
    const semesterDropdown = document.getElementById('report-semester');
    if (semesterDropdown) {
        fetch('http://localhost:3000/api/enrollments/semesters', { headers: getAuthHeaders() })
            .then(r => r.json())
            .then(semesters => {
                semesterDropdown.innerHTML = '<option value="">Select Semester</option>';
                semesters.forEach(s => {
                    semesterDropdown.innerHTML += `<option value="${s.Semester_Code}">${s.Academic_Year} - Semester ${s.Semester_Number}</option>`;
                });
            })
            .catch(err => console.error('Error loading semesters:', err));
    }
    
    loadReportStudents();
    
    if (searchInput) {
        searchInput.addEventListener('focus', function() {
            if (allReportStudents.length > 0) showDropdown();
        });
        searchInput.addEventListener('input', function() {
            filterDropdownItems(this.value.toLowerCase().trim());
        });
        searchInput.addEventListener('blur', function() {
            setTimeout(hideDropdown, 200);
        });
        searchInput.addEventListener('keydown', function(e) {
            const items = dropdown.querySelectorAll('.dropdown-item');
            const activeIndex = Array.from(items).findIndex(item => item.classList.contains('active'));
            
            if (e.key === 'ArrowDown') {
                e.preventDefault();
                const nextIndex = Math.min(activeIndex + 1, items.length - 1);
                setActiveItem(items, nextIndex);
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                const prevIndex = Math.max(activeIndex - 1, 0);
                setActiveItem(items, prevIndex);
            } else if (e.key === 'Enter') {
                e.preventDefault();
                const activeItem = dropdown.querySelector('.dropdown-item.active');
                if (activeItem) {
                    const studentId = activeItem.dataset.studentId;
                    const student = allReportStudents.find(s => s.Student_ID == studentId);
                    if (student) selectStudent(student);
                }
            } else if (e.key === 'Escape') {
                hideDropdown();
                searchInput.blur();
            }
        });
    }
    
    if (clearBtn) clearBtn.addEventListener('click', clearStudentSelection);
    
    document.getElementById('semester-report-btn').disabled = true;
    document.getElementById('academic-record-btn').disabled = true;
    document.getElementById('transcript-btn').disabled = true;
    
    document.getElementById('semester-report-btn').addEventListener('click', generateSemesterReport);
    document.getElementById('academic-record-btn').addEventListener('click', generateAcademicRecord);
    document.getElementById('transcript-btn').addEventListener('click', generateTranscript);
    
    console.log('✅ Reports initialized');
}

function setActiveItem(items, index) {
    items.forEach(item => item.classList.remove('active'));
    if (items[index]) {
        items[index].classList.add('active');
        items[index].scrollIntoView({ block: 'nearest' });
    }
}

async function loadReportStudents() {
    try {
        const response = await fetch('http://localhost:3000/api/students', { headers: getAuthHeaders() });
        if (response.ok) {
            allReportStudents = await response.json();
            renderDropdownItems(allReportStudents);
        }
    } catch (error) {
        console.error('Error loading students:', error);
    }
}

function renderDropdownItems(students) {
    const dropdown = document.getElementById('report-student-dropdown');
    if (!dropdown) return;
    
    if (!students || students.length === 0) {
        dropdown.innerHTML = `<div class="dropdown-no-results">No students found</div>`;
        return;
    }
    
    let html = '';
    students.forEach(student => {
        html += `
            <div class="dropdown-item" data-student-id="${student.Student_ID}">
                <span class="student-name">${student.Student_Name}</span>
                <span class="student-id">ID: ${student.Student_ID}</span>
                <span class="student-programme">${student.Programme_Name || 'N/A'}</span>
            </div>
        `;
    });
    
    dropdown.innerHTML = html;
    
    dropdown.querySelectorAll('.dropdown-item').forEach(item => {
        item.addEventListener('mousedown', function(e) {
            e.preventDefault();
            const studentId = this.dataset.studentId;
            const student = allReportStudents.find(s => s.Student_ID == studentId);
            if (student) selectStudent(student);
        });
    });
}

function filterDropdownItems(searchTerm) {
    const dropdown = document.getElementById('report-student-dropdown');
    if (!dropdown) return;
    
    const items = dropdown.querySelectorAll('.dropdown-item');
    let hasVisible = false;
    
    items.forEach(item => {
        const studentId = item.dataset.studentId;
        const student = allReportStudents.find(s => s.Student_ID == studentId);
        if (!student) return;
        
        const name = student.Student_Name.toLowerCase();
        const id = String(student.Student_ID);
        const programme = (student.Programme_Name || '').toLowerCase();
        
        const matches = name.includes(searchTerm) || id.includes(searchTerm) || programme.includes(searchTerm);
        item.style.display = matches ? '' : 'none';
        if (matches) hasVisible = true;
    });
    
    let noResults = dropdown.querySelector('.dropdown-no-results');
    if (!hasVisible) {
        if (!noResults) {
            noResults = document.createElement('div');
            noResults.className = 'dropdown-no-results';
            noResults.textContent = `No students found matching "${searchTerm}"`;
            dropdown.appendChild(noResults);
        }
        noResults.style.display = '';
    } else if (noResults) {
        noResults.style.display = 'none';
    }
    
    showDropdown();
}

function selectStudent(student) {
    selectedReportStudent = student;
    
    const searchInput = document.getElementById('report-student-search');
    const hiddenInput = document.getElementById('report-student-id');
    const selectedDisplay = document.getElementById('selected-student-display');
    const selectedName = document.getElementById('selected-student-name');
    const selectedId = document.getElementById('selected-student-id');
    
    if (searchInput) {
        searchInput.value = student.Student_Name;
        searchInput.disabled = true;
    }
    if (hiddenInput) hiddenInput.value = student.Student_ID;
    if (selectedDisplay) {
        selectedDisplay.style.display = 'flex';
        if (selectedName) selectedName.textContent = student.Student_Name;
        if (selectedId) selectedId.textContent = `ID: ${student.Student_ID}`;
    }
    
    document.getElementById('semester-report-btn').disabled = false;
    document.getElementById('academic-record-btn').disabled = false;
    document.getElementById('transcript-btn').disabled = false;
    
    hideDropdown();
    console.log('✅ Student selected:', student.Student_Name);
}

function clearStudentSelection() {
    selectedReportStudent = null;
    
    const searchInput = document.getElementById('report-student-search');
    const hiddenInput = document.getElementById('report-student-id');
    const selectedDisplay = document.getElementById('selected-student-display');
    
    if (searchInput) {
        searchInput.value = '';
        searchInput.disabled = false;
        searchInput.focus();
    }
    if (hiddenInput) hiddenInput.value = '';
    if (selectedDisplay) selectedDisplay.style.display = 'none';
    
    document.getElementById('semester-report-btn').disabled = true;
    document.getElementById('academic-record-btn').disabled = true;
    document.getElementById('transcript-btn').disabled = true;
    
    showDropdown();
    console.log('✅ Student selection cleared');
}

function showDropdown() {
    const dropdown = document.getElementById('report-student-dropdown');
    if (dropdown) dropdown.classList.add('show');
}

function hideDropdown() {
    const dropdown = document.getElementById('report-student-dropdown');
    if (dropdown) dropdown.classList.remove('show');
}

async function generateSemesterReport() {
    if (!selectedReportStudent) {
        alert('Please select a student first');
        return;
    }
    const studentId = selectedReportStudent.Student_ID;
    const semesterCode = document.getElementById('report-semester')?.value;
    if (!semesterCode) {
        alert('Please select a semester');
        return;
    }
    
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = `http://localhost:3000/api/reports/semester/${studentId}/${semesterCode}`;
    document.body.appendChild(iframe);
    setTimeout(() => document.body.removeChild(iframe), 5000);
    showReportMessage('Generating semester result slip...', 'success');
}

async function generateAcademicRecord() {
    if (!selectedReportStudent) {
        alert('Please select a student first');
        return;
    }
    const studentId = selectedReportStudent.Student_ID;
    const academicYear = document.getElementById('report-year')?.value;
    if (!academicYear) {
        alert('Please enter an academic year');
        return;
    }
    
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = `http://localhost:3000/api/reports/academic/${studentId}/${academicYear}`;
    document.body.appendChild(iframe);
    setTimeout(() => document.body.removeChild(iframe), 5000);
    showReportMessage('Generating academic record...', 'success');
}

async function generateTranscript() {
    if (!selectedReportStudent) {
        alert('Please select a student first');
        return;
    }
    const studentId = selectedReportStudent.Student_ID;
    
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    iframe.src = `http://localhost:3000/api/reports/transcript/${studentId}`;
    document.body.appendChild(iframe);
    setTimeout(() => document.body.removeChild(iframe), 5000);
    showReportMessage('Generating full transcript...', 'success');
}

function showReportMessage(message, type) {
    const reportResult = document.getElementById('report-result');
    if (!reportResult) return;
    const messageClass = type === 'success' ? 'success-message' : 'error-message';
    reportResult.innerHTML = `<div class="${messageClass}"><p>${message}</p></div>`;
    setTimeout(() => reportResult.innerHTML = '', 5000);
}

// ============================================================
// DROPDOWN POPULATION
// ============================================================

async function populateDropdowns() {
    try {
        const [programmesResponse] = await Promise.all([
            fetch('http://localhost:3000/api/students/programmes', { headers: getAuthHeaders() })
        ]);
        
        if (programmesResponse.ok) {
            const programmes = await programmesResponse.json();
            ['student-programme', 'module-programme'].forEach(id => {
                const dropdown = document.getElementById(id);
                if (dropdown) {
                    dropdown.innerHTML = '<option value="">Select Programme</option>';
                    programmes.forEach(p => {
                        dropdown.innerHTML += `<option value="${p.Programme_Code}">${p.Programme_Name} (${p.Faculty_Name})</option>`;
                    });
                }
            });
        }
    } catch (error) {
        console.error('Error populating dropdowns:', error);
    }
}

async function loadProgrammes() {
    // Already handled in populateDropdowns
}

// ============================================================
// MAKE FUNCTIONS GLOBALLY ACCESSIBLE
// ============================================================

window.editStudent = editStudent;
window.deleteStudent = deleteStudent;
window.goToStudentPage = goToStudentPage;
window.performStudentSearch = performStudentSearch;

window.editModule = editModule;
window.deleteModule = deleteModule;
window.goToModulePage = goToModulePage;
window.performModuleSearch = performModuleSearch;

window.deleteEnrollment = deleteEnrollment;
window.goToEnrollmentPage = goToEnrollmentPage;
window.performEnrollmentSearch = performEnrollmentSearch;
window.toggleEnrollmentSelection = toggleEnrollmentSelection;
window.toggleAllEnrollments = toggleAllEnrollments;
window.clearEnrollmentSelection = clearEnrollmentSelection;
window.exportEnrollmentsToCSV = exportEnrollmentsToCSV;
window.editEnrollmentMarks = editEnrollmentMarks;

window.goToMarksPage = goToMarksPage;
window.performMarksSearch = performMarksSearch;
window.editMarksFromTable = editMarksFromTable;

window.generateSemesterReport = generateSemesterReport;
window.generateAcademicRecord = generateAcademicRecord;
window.generateTranscript = generateTranscript;
window.clearStudentSelection = clearStudentSelection;

window.logout = logout;

console.log('✅ Admin.js loaded successfully!');