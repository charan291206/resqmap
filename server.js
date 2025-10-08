const express = require('express');
const path = require('path');
const db = require('./db');
const app = express();
const port = 8080;

// Print all data from residences, schools, hospitals on server start
function printAllTables() {
  const tables = ['residences', 'schools', 'hospitals'];
  tables.forEach(table => {
    db.query(`SELECT * FROM ${table}`, (err, results) => {
      if (err) {
        console.error(`❌ Error fetching ${table}:`, err);
      } else {
        console.log(`\n=== ${table.toUpperCase()} ===`);
        console.table(results);
      }
    });
  });
}

app.use(express.static(path.join(__dirname, 'src')));
app.use(express.json());

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "src", "index.html"));
});

app.get('/api/all-markers', async (req, res) => {
    try {
        const tables = ['residences', 'schools', 'hospitals'];
        let allMarkers = [];
        let pending = tables.length;
        tables.forEach(table => {
            db.query(`SELECT *, '${table}' as source FROM ${table}`, (err, results) => {
                if (!err && results) {
                    allMarkers = allMarkers.concat(results);
                }
                pending--;
                if (pending === 0) {
                    res.json(allMarkers);
                }
            });
        });
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch markers' });
    }
});

app.post('/api/markers-in-radius', async (req, res) => {
    try {
        const { lat, lng, radius } = req.body;
        if (!lat || !lng || !radius) {
            return res.status(400).json({ error: 'Missing lat, lng, or radius' });
        }
        const tables = ['residences', 'schools', 'hospitals'];
        let allMarkers = [];
        let pending = tables.length;

        // Haversine formula for distance calculation in MySQL
        const haversine = `
            (6371 * acos(
                cos(radians(?)) * cos(radians(latitude)) * 
                cos(radians(longitude) - radians(?)) + 
                sin(radians(?)) * sin(radians(latitude))
            ))
        `;

        tables.forEach(table => {
            const query = `
                SELECT *, '${table}' as source 
                FROM ${table} 
                WHERE ${haversine} <= ?
            `;
            db.query(query, [lat, lng, lat, radius], (err, results) => {
                if (!err && results) {
                    allMarkers = allMarkers.concat(results);
                }
                pending--;
                if (pending === 0) {
                    res.json(allMarkers);
                }
            });
        });
    } catch (e) {
        res.status(500).json({ error: 'Failed to fetch markers in radius' });
    }
});

app.listen(port, () => {
    //printAllTables(); 
    console.log(`Server running at http://localhost:${port}`);
});