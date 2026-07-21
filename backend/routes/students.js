
const express = require('express');
const auth = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// Helper function to check faculty access
async function checkFacultyAccess(studentId, adminFacultyCode) {
    if (!adminFacultyCode) return true;
    
    const query = `
        SELECT p.Faculty_Code 
        FROM Students s 
        JOIN Programmes p ON s.Programme_Code = p.Programme_Code 
        WHERE s.Student_ID = ?
    `;
    
    const [results] = await db.promise().query(query, [studentId]);
    
    if (results.length === 0) {
        throw new Error('Student not found');
    }
    
    return results[0].Faculty_Code === adminFacultyCode;
}

// Get all students with faculty filtering
router.get('/', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    console.log('===== STUDENTS API CALLED =====');
    console.log('Faculty Code from token:', req.user.facultyCode);
    
    let query = `
        SELECT s.*, p.Programme_Name, p.Faculty_Code, f.Faculty_Name 
        FROM Students s 
        LEFT JOIN Programmes p ON s.Programme_Code = p.Programme_Code 
        LEFT JOIN Faculties f ON p.Faculty_Code = f.Faculty_Code 
    `;
    
    const params = [];
    
    if (req.user.facultyCode) {
        console.log('🔒 Filtering by faculty:', req.user.facultyCode);
        query += ` WHERE p.Faculty_Code = ?`;
        params.push(req.user.facultyCode);
    } else {
        console.log('⚠️ No faculty filter - showing all students');
    }
    
    query += ` ORDER BY s.Student_ID`;
    
    try {
        const [results] = await db.promise().query(query, params);
        console.log(`✅ Found ${results.length} students`);
        res.json(results);
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// Get student by ID
router.get('/:id', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const studentId = req.params.id;
    
    try {
        if (req.user.facultyCode) {
            const hasAccess = await checkFacultyAccess(studentId, req.user.facultyCode);
            if (!hasAccess) {
                return res.status(403).json({ 
                    message: 'Access denied. Student belongs to a different faculty.' 
                });
            }
        }
        
        const query = `
            SELECT s.*, p.Programme_Name, f.Faculty_Name 
            FROM Students s 
            LEFT JOIN Programmes p ON s.Programme_Code = p.Programme_Code 
            LEFT JOIN Faculties f ON p.Faculty_Code = f.Faculty_Code 
            WHERE s.Student_ID = ?
        `;
        
        const [results] = await db.promise().query(query, [studentId]);
        
        if (results.length === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        res.json(results[0]);
        
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// Add new student
router.post('/', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const { studentName, dateOfBirth, emailAddress, contactNumber, programmeCode, yearEnrolled, password } = req.body;
    
    if (!studentName || !emailAddress || !programmeCode || !yearEnrolled || !password) {
        return res.status(400).json({ message: 'All required fields must be filled' });
    }
    
    try {
        const [programmeCheck] = await db.promise().query(
            `SELECT Faculty_Code FROM Programmes WHERE Programme_Code = ?`,
            [programmeCode]
        );
        
        if (programmeCheck.length === 0) {
            return res.status(400).json({ message: 'Invalid programme' });
        }
        
        if (req.user.facultyCode && programmeCheck[0].Faculty_Code !== req.user.facultyCode) {
            return res.status(403).json({ 
                message: 'Access denied. Programme belongs to a different faculty.' 
            });
        }
        
        const query = `
            INSERT INTO Students (Student_Name, Date_of_Birth, Email_Address, Contact_Number, Programme_Code, Year_Enrolled, Password) 
            VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        
        const [results] = await db.promise().query(
            query,
            [studentName, dateOfBirth, emailAddress, contactNumber, programmeCode, yearEnrolled, password]
        );
        
        res.json({ 
            success: true,
            message: 'Student added successfully',
            studentId: results.insertId 
        });
        
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// Update student
router.put('/:id', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const studentId = req.params.id;
    const { studentName, dateOfBirth, emailAddress, contactNumber, programmeCode, yearEnrolled, enrollmentStatus } = req.body;
    
    try {
        if (req.user.facultyCode) {
            const hasAccess = await checkFacultyAccess(studentId, req.user.facultyCode);
            if (!hasAccess) {
                return res.status(403).json({ 
                    message: 'Access denied. Student belongs to a different faculty.' 
                });
            }
        }
        
        if (programmeCode) {
            const [programmeCheck] = await db.promise().query(
                `SELECT Faculty_Code FROM Programmes WHERE Programme_Code = ?`,
                [programmeCode]
            );
            
            if (programmeCheck.length === 0) {
                return res.status(400).json({ message: 'Invalid programme' });
            }
            
            if (req.user.facultyCode && programmeCheck[0].Faculty_Code !== req.user.facultyCode) {
                return res.status(403).json({ 
                    message: 'Access denied. Programme belongs to a different faculty.' 
                });
            }
        }
        
        const query = `
            UPDATE Students 
            SET Student_Name = ?, Date_of_Birth = ?, Email_Address = ?, Contact_Number = ?, 
                Programme_Code = ?, Year_Enrolled = ?, Enrollment_Status = ?
            WHERE Student_ID = ?
        `;
        
        const [results] = await db.promise().query(
            query,
            [studentName, dateOfBirth, emailAddress, contactNumber, programmeCode, yearEnrolled, enrollmentStatus, studentId]
        );
        
        if (results.affectedRows === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        res.json({ 
            success: true,
            message: 'Student updated successfully' 
        });
        
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// Delete student
router.delete('/:id', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    const studentId = req.params.id;
    
    try {
        if (req.user.facultyCode) {
            const hasAccess = await checkFacultyAccess(studentId, req.user.facultyCode);
            if (!hasAccess) {
                return res.status(403).json({ 
                    message: 'Access denied. Student belongs to a different faculty.' 
                });
            }
        }
        
        const [enrollmentCheck] = await db.promise().query(
            `SELECT * FROM Student_Enrollments WHERE Student_ID = ?`,
            [studentId]
        );
        
        if (enrollmentCheck.length > 0) {
            return res.status(400).json({ message: 'Cannot delete student with existing enrollments' });
        }
        
        const deleteQuery = 'DELETE FROM Students WHERE Student_ID = ?';
        const [results] = await db.promise().query(deleteQuery, [studentId]);
        
        if (results.affectedRows === 0) {
            return res.status(404).json({ message: 'Student not found' });
        }
        
        res.json({ 
            success: true,
            message: 'Student deleted successfully' 
        });
        
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

// Get programmes for dropdown
router.get('/programmes', auth, async (req, res) => {
    if (req.user.userType !== 'admin') {
        return res.status(403).json({ message: 'Access denied. Admin only.' });
    }
    
    let query = `
        SELECT p.Programme_Code, p.Programme_Name, f.Faculty_Name 
        FROM Programmes p 
        JOIN Faculties f ON p.Faculty_Code = f.Faculty_Code 
    `;
    
    const params = [];
    
    if (req.user.facultyCode) {
        query += ` WHERE p.Faculty_Code = ?`;
        params.push(req.user.facultyCode);
    }
    
    query += ` ORDER BY p.Programme_Name`;
    
    try {
        const [results] = await db.promise().query(query, params);
        res.json(results);
    } catch (error) {
        console.error('Database error:', error);
        return res.status(500).json({ message: 'Database error: ' + error.message });
    }
});

module.exports = router;