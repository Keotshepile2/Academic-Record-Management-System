const express = require('express');
const auth = require('../middleware/auth');
const db = require('../config/database');

const router = express.Router();

// Get all faculties
router.get('/', auth, (req, res) => {
    const query = 'SELECT * FROM Faculties ORDER BY Faculty_Name';
    
    db.query(query, (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Database error' });
        }
        res.json(results);
    });
});

// Get faculty by code
router.get('/:code', auth, (req, res) => {
    const code = req.params.code;
    const query = 'SELECT * FROM Faculties WHERE Faculty_Code = ?';
    
    db.query(query, [code], (err, results) => {
        if (err) {
            console.error('Database error:', err);
            return res.status(500).json({ message: 'Database error' });
        }
        if (results.length === 0) {
            return res.status(404).json({ message: 'Faculty not found' });
        }
        res.json(results[0]);
    });
});

module.exports = router;