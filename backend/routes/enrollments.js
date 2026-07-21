
const express = require('express');
const auth = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// ============================================================
// GET ALL ENROLLMENTS - WITH FACULTY FILTERING
// ============================================================

router.get('/', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    console.log('===== GET ALL ENROLLMENTS =====');
    console.log('User:', req.user.email);
    console.log('Faculty Code from token:', req.user.facultyCode);
    
    // Build query with faculty filtering
    let query = `
        SELECT 
            e.Enrollment_ID, 
            e.Student_ID, 
            s.Student_Name, 
            e.Module_Code, 
            m.Module_Name, 
            m.Credit_Hours,
            e.Semester_Code, 
            sem.Academic_Year, 
            sem.Semester_Number,
            e.Mark_Obtained, 
            e.Grade, 
            e.Enrollment_Date, 
            e.Status,
            p.Programme_Name, 
            p.Faculty_Code
        FROM Student_Enrollments e
        JOIN Students s ON e.Student_ID = s.Student_ID
        JOIN Modules m ON e.Module_Code = m.Module_Code
        JOIN Semesters sem ON e.Semester_Code = sem.Semester_Code
        LEFT JOIN Programmes p ON s.Programme_Code = p.Programme_Code
    `;
    
    const params = [];
    
    // CRITICAL: Filter by faculty if admin has restriction
    if (req.user.facultyCode) {
        query += ` WHERE p.Faculty_Code = ?`;
        params.push(req.user.facultyCode);
        console.log('🔒 Filtering enrollments by faculty:', req.user.facultyCode);
    } else {
        console.log('⚠️ No faculty filter - showing all enrollments');
    }
    
    query += ` ORDER BY e.Enrollment_ID DESC`;
    
    try {
        const [results] = await db.promise().query(query, params);
        console.log(`✅ Found ${results.length} enrollments`);
        console.log('📊 Sample enrollment faculty:', results.length > 0 ? results[0].Faculty_Code : 'none');
        res.json(results);
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// ============================================================
// GET ENROLLMENTS FOR A SPECIFIC STUDENT - WITH FACULTY CHECK
// ============================================================

router.get('/student/:studentId', auth, async (req, res) => {
    const studentId = req.params.studentId;
    
    console.log('=== GET STUDENT ENROLLMENTS ===');
    console.log('Requested student ID:', studentId);
    console.log('User:', req.user.email);
    console.log('User Type:', req.user.userType);
    console.log('Faculty Code:', req.user.facultyCode);
    
    // Students can only access their own data
    if (req.user.userType === 'student' && parseInt(req.user.id) !== parseInt(studentId)) {
        console.log('❌ Access denied: Student trying to access other student data');
        return res.status(403).json({ message: 'Access denied' });
    }
    
    // For admins, check if student belongs to their faculty
    if (req.user.userType === 'admin' && req.user.facultyCode) {
        const [facultyCheck] = await db.promise().query(
            `SELECT p.Faculty_Code 
             FROM Students s 
             JOIN Programmes p ON s.Programme_Code = p.Programme_Code 
             WHERE s.Student_ID = ?`,
            [studentId]
        );
        
        if (facultyCheck.length === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        if (facultyCheck[0].Faculty_Code !== req.user.facultyCode) {
            console.log('❌ Access denied: Admin trying to access student from different faculty');
            return res.status(403).json({ 
                message: 'Access denied. Student belongs to a different faculty.' 
            });
        }
        console.log('✅ Faculty check passed');
    }
    
    const query = `
        SELECT 
            e.Enrollment_ID,
            e.Student_ID,
            e.Module_Code,
            m.Module_Name,
            m.Module_Description,
            m.Credit_Hours,
            e.Semester_Code,
            sem.Semester_Number,
            sem.Academic_Year,
            e.Mark_Obtained,
            e.Grade,
            e.Enrollment_Date,
            e.Status,
            p.Programme_Name
        FROM Student_Enrollments e
        LEFT JOIN Modules m ON e.Module_Code = m.Module_Code
        LEFT JOIN Semesters sem ON e.Semester_Code = sem.Semester_Code
        LEFT JOIN Students s ON e.Student_ID = s.Student_ID
        LEFT JOIN Programmes p ON s.Programme_Code = p.Programme_Code
        WHERE e.Student_ID = ?
        ORDER BY sem.Academic_Year DESC, sem.Semester_Number DESC, m.Module_Code
    `;
    
    try {
        const [results] = await db.promise().query(query, [studentId]);
        console.log(`✅ Found ${results.length} enrollments for student ${studentId}`);
        res.json(results);
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// ============================================================
// GET SEMESTERS FOR DROPDOWN
// ============================================================

router.get('/semesters', auth, (req, res) => {
    const query = 'SELECT * FROM Semesters ORDER BY Academic_Year DESC, Semester_Number DESC';
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ 
                success: false,
                message: 'Database error: ' + err.message 
            });
        }
        res.json(results);
    });
});

// ============================================================
// ADD NEW ENROLLMENT - WITH FACULTY CHECK
// ============================================================

router.post('/', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const { studentId, moduleCode, semesterCode } = req.body;
    
    if (!studentId || !moduleCode || !semesterCode) {
        return res.status(400).json({ message: 'Student, module, and semester are required' });
    }
    
    // Check if student belongs to admin's faculty
    if (req.user.facultyCode) {
        const [facultyCheck] = await db.promise().query(
            `SELECT p.Faculty_Code 
             FROM Students s 
             JOIN Programmes p ON s.Programme_Code = p.Programme_Code 
             WHERE s.Student_ID = ?`,
            [studentId]
        );
        
        if (facultyCheck.length === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        if (facultyCheck[0].Faculty_Code !== req.user.facultyCode) {
            return res.status(403).json({ 
                message: 'Access denied. Student belongs to a different faculty.' 
            });
        }
    }
    
    // Check if module exists and belongs to the student's programme
    const [moduleCheck] = await db.promise().query(
        `SELECT Programme_Code FROM Modules WHERE Module_Code = ?`,
        [moduleCode]
    );
    
    if (moduleCheck.length === 0) {
        return res.status(400).json({ message: 'Invalid module' });
    }
    
    // Check if enrollment already exists
    const [existing] = await db.promise().query(
        `SELECT * FROM Student_Enrollments WHERE Student_ID = ? AND Module_Code = ? AND Semester_Code = ?`,
        [studentId, moduleCode, semesterCode]
    );
    
    if (existing.length > 0) {
        return res.status(400).json({ message: 'Student is already enrolled in this module for the selected semester' });
    }
    
    // Insert enrollment
    const insertQuery = `
        INSERT INTO Student_Enrollments (Student_ID, Module_Code, Semester_Code, Status) 
        VALUES (?, ?, ?, 'Enrolled')
    `;
    
    try {
        const [results] = await db.promise().query(insertQuery, [studentId, moduleCode, semesterCode]);
        res.json({ 
            success: true,
            message: 'Student enrolled successfully',
            enrollmentId: results.insertId 
        });
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// ============================================================
// UPDATE MARKS - WITH FACULTY CHECK
// ============================================================

router.put('/marks', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied' });
    }
    
    const { enrollmentId, markObtained } = req.body;
    
    if (!enrollmentId || markObtained === undefined) {
        return res.status(400).json({ message: 'Enrollment ID and marks are required' });
    }
    
    if (markObtained < 0 || markObtained > 100) {
        return res.status(400).json({ message: 'Marks must be between 0 and 100' });
    }
    
    // Check if the enrollment belongs to a student in the admin's faculty
    if (req.user.facultyCode) {
        const [facultyCheck] = await db.promise().query(
            `SELECT p.Faculty_Code 
             FROM Student_Enrollments e
             JOIN Students s ON e.Student_ID = s.Student_ID
             JOIN Programmes p ON s.Programme_Code = p.Programme_Code
             WHERE e.Enrollment_ID = ?`,
            [enrollmentId]
        );
        
        if (facultyCheck.length === 0) {
            return res.status(404).json({ message: 'Enrollment not found' });
        }
        
        if (facultyCheck[0].Faculty_Code !== req.user.facultyCode) {
            return res.status(403).json({ 
                message: 'Access denied. This enrollment belongs to a different faculty.' 
            });
        }
    }
    
    // Calculate grade
    let grade = 'F';
    if (markObtained >= 80) grade = 'A';
    else if (markObtained >= 70) grade = 'B';
    else if (markObtained >= 60) grade = 'C';
    else if (markObtained >= 50) grade = 'D';
    
    const updateQuery = 'UPDATE Student_Enrollments SET Mark_Obtained = ?, Grade = ? WHERE Enrollment_ID = ?';
    
    try {
        const [results] = await db.promise().query(updateQuery, [markObtained, grade, enrollmentId]);
        
        if (results.affectedRows === 0) {
            return res.status(404).json({ message: 'Enrollment not found' });
        }
        
        res.json({ message: 'Marks updated successfully' });
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// ============================================================
// DELETE ENROLLMENT - WITH FACULTY CHECK
// ============================================================

router.delete('/:id', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ 
            success: false,
            message: 'Access denied. Admin only.' 
        });
    }
    
    const enrollmentId = req.params.id;
    
    // Check if the enrollment belongs to a student in the admin's faculty
    if (req.user.facultyCode) {
        const [facultyCheck] = await db.promise().query(
            `SELECT p.Faculty_Code 
             FROM Student_Enrollments e
             JOIN Students s ON e.Student_ID = s.Student_ID
             JOIN Programmes p ON s.Programme_Code = p.Programme_Code
             WHERE e.Enrollment_ID = ?`,
            [enrollmentId]
        );
        
        if (facultyCheck.length === 0) {
            return res.status(404).json({ 
                success: false,
                message: 'Enrollment not found' 
            });
        }
        
        if (facultyCheck[0].Faculty_Code !== req.user.facultyCode) {
            return res.status(403).json({ 
                success: false,
                message: 'Access denied. This enrollment belongs to a different faculty.' 
            });
        }
    }
    
    const deleteQuery = 'DELETE FROM Student_Enrollments WHERE Enrollment_ID = ?';
    
    try {
        const [results] = await db.promise().query(deleteQuery, [enrollmentId]);
        
        if (results.affectedRows === 0) {
            return res.status(404).json({ 
                success: false,
                message: 'Enrollment not found' 
            });
        }
        
        res.json({ 
            success: true,
            message: 'Enrollment deleted successfully' 
        });
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ 
            success: false,
            message: 'Database error: ' + error.message 
        });
    }
});

module.exports = router;