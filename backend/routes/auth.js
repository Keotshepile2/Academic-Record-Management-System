
const express = require('express');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const router = express.Router();

// ============================================================
// LOGIN - PLAIN TEXT PASSWORDS
// ============================================================

router.post('/login', async (req, res) => {
    const { email, password, userType } = req.body;

    console.log('\n=== LOGIN ATTEMPT ===');
    console.log('Email:', email);
    console.log('User Type:', userType);

    // Validate input
    if (!email || !password || !userType) {
        return res.status(400).json({ 
            success: false,
            message: 'Email, password, and user type are required' 
        });
    }

    // Determine which table to query
    const table = userType === 'admin' ? 'Admins' : 'Students';
    const emailColumn = 'Email_Address';
    const idColumn = userType === 'admin' ? 'Admin_ID' : 'Student_ID';
    const nameColumn = userType === 'admin' ? 'Admin_Name' : 'Student_Name';
    
    const query = `SELECT * FROM ${table} WHERE ${emailColumn} = ?`;
    
    try {
        const [results] = await db.promise().query(query, [email]);
        
        if (results.length === 0) {
            console.log('❌ No user found with email:', email);
            return res.status(401).json({ 
                success: false,
                message: 'Invalid credentials' 
            });
        }
        
        const user = results[0];
        console.log('✅ User found:', user[emailColumn]);
        console.log('📝 Password stored:', user.Password);
        
        // SIMPLE PLAIN TEXT PASSWORD COMPARISON
        if (user.Password !== password) {
            console.log('❌ Password mismatch');
            return res.status(401).json({ 
                success: false,
                message: 'Invalid credentials' 
            });
        }
        
        console.log('✅ Login successful!');
        
        // Create JWT token
        const tokenData = {
            id: user[idColumn], 
            email: user[emailColumn],
            userType: userType,
            name: user[nameColumn],
            facultyCode: user.Faculty_Code || null
        };
        
        const token = jwt.sign(
            tokenData,
            process.env.JWT_SECRET || 'fallback-secret-key',
            { expiresIn: '24h' }
        );
        
        // Prepare user data for frontend
        let userData = {
            id: user[idColumn],
            name: user[nameColumn],
            email: user[emailColumn],
            userType: userType,
            facultyCode: user.Faculty_Code || null
        };
        
        if (userType === 'student') {
            userData.programmeCode = user.Programme_Code;
            userData.yearEnrolled = user.Year_Enrolled;
            userData.enrollmentStatus = user.Enrollment_Status;
        }
        
        return res.json({
            success: true,
            message: 'Login successful',
            token: token,
            user: userData,
            userType: userType
        });
        
    } catch (error) {
        console.error('Login error:', error);
        return res.status(500).json({ 
            success: false,
            message: 'Database error: ' + error.message 
        });
    }
});

// ============================================================
// TOKEN VERIFICATION
// ============================================================

router.get('/verify', (req, res) => {
    const authHeader = req.header('Authorization');
    const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    
    if (!token) {
        return res.status(401).json({ valid: false, message: 'No token provided' });
    }
    
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret-key');
        console.log('✅ Token verified for user:', decoded.email);
        res.json({ valid: true, user: decoded });
    } catch (error) {
        console.error('❌ Token verification failed:', error.message);
        res.status(401).json({ valid: false, message: 'Token invalid' });
    }
});

// ============================================================
// REGISTRATION
// ============================================================

router.post('/register', async (req, res) => {
    const { accountType, email, password, ...userData } = req.body;

    console.log('\n=== REGISTRATION ATTEMPT ===');
    console.log('Account Type:', accountType);
    console.log('Email:', email);

    if (!accountType || !email || !password) {
        return res.status(400).json({ 
            success: false,
            message: 'Account type, email, and password are required' 
        });
    }

    if (password.length < 6) {
        return res.status(400).json({ 
            success: false,
            message: 'Password must be at least 6 characters long' 
        });
    }

    const table = accountType === 'admin' ? 'Admins' : 'Students';
    const emailColumn = 'Email_Address';
    
    try {
        // Check if email already exists
        const [checkResults] = await db.promise().query(
            `SELECT * FROM ${table} WHERE ${emailColumn} = ?`,
            [email]
        );
        
        if (checkResults.length > 0) {
            return res.status(400).json({ 
                success: false,
                message: 'Email already exists. Please use a different email or login.' 
            });
        }

        // Register based on account type
        if (accountType === 'student') {
            await registerStudent(req.body, res);
        } else {
            await registerAdmin(req.body, res);
        }
        
    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({ 
            success: false,
            message: 'Database error: ' + error.message 
        });
    }
});

// ============================================================
// STUDENT REGISTRATION
// ============================================================

async function registerStudent(studentData, res) {
    const { email, studentName, dateOfBirth, contactNumber, programmeCode, yearEnrolled, password } = studentData;

    if (!studentName || !programmeCode || !yearEnrolled) {
        return res.status(400).json({ 
            success: false,
            message: 'Student name, programme, and year enrolled are required' 
        });
    }

    const insertQuery = `
        INSERT INTO Students (Student_Name, Date_of_Birth, Email_Address, Contact_Number, Programme_Code, Year_Enrolled, Password, Enrollment_Status) 
        VALUES (?, ?, ?, ?, ?, ?, ?, 'Active')
    `;
    
    try {
        const [results] = await db.promise().query(
            insertQuery,
            [studentName, dateOfBirth, email, contactNumber, programmeCode, yearEnrolled, password]
        );
        
        console.log('✅ Student registered successfully. ID:', results.insertId);
        
        res.json({
            success: true,
            message: 'Student account created successfully! You can now login.',
            studentId: results.insertId
        });
        
    } catch (error) {
        console.error('Database error:', error);
        
        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ 
                success: false,
                message: 'Invalid programme selected. Please choose a valid programme.' 
            });
        }
        
        return res.status(500).json({ 
            success: false,
            message: 'Database error: ' + error.message 
        });
    }
}

// ============================================================
// ADMIN REGISTRATION
// ============================================================

async function registerAdmin(adminData, res) {
    const { email, password, adminName, faculty } = adminData;

    console.log('🔍 Admin registration data:', adminData);

    if (!adminName) {
        return res.status(400).json({ 
            success: false,
            message: 'Admin name is required' 
        });
    }

    if (!faculty) {
        return res.status(400).json({ 
            success: false,
            message: 'Please select a faculty' 
        });
    }

    // Check if faculty exists
    const checkFacultyQuery = `SELECT Faculty_Code FROM Faculties WHERE Faculty_Code = ?`;
    
    try {
        const [facultyResults] = await db.promise().query(checkFacultyQuery, [faculty]);
        
        if (facultyResults.length === 0) {
            return res.status(400).json({ 
                success: false,
                message: 'Invalid faculty selected. Please choose a valid faculty.' 
            });
        }
        
        // Insert admin
        const insertQuery = `
            INSERT INTO Admins (Admin_Name, Email_Address, Password, Faculty_Code) 
            VALUES (?, ?, ?, ?)
        `;
        
        const [results] = await db.promise().query(
            insertQuery,
            [adminName, email, password, faculty]
        );
        
        console.log('✅ Admin registered successfully. ID:', results.insertId);
        
        res.json({
            success: true,
            message: 'Admin account created successfully! You can now login.',
            adminId: results.insertId
        });
        
    } catch (error) {
        console.error('Database error:', error);
        
        if (error.code === 'ER_DUP_ENTRY') {
            return res.status(400).json({ 
                success: false,
                message: 'Email already exists. Please use a different email.' 
            });
        }

        if (error.code === 'ER_NO_REFERENCED_ROW_2') {
            return res.status(400).json({ 
                success: false,
                message: 'Invalid faculty selected. Please choose a valid faculty.' 
            });
        }
        
        return res.status(500).json({ 
            success: false,
            message: 'Database error: ' + error.message 
        });
    }
}

module.exports = router;