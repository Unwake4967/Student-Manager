const sqlite3 = require("sqlite3").verbose();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json()); //essential for parsing JSON request bodies
app.use(express.static(path.join(__dirname, "public"))) 

const PORT = 3000;

//connecting to sqlite database (it will create file if it doesnt exist)
const db = new sqlite3.Database("./student.db", (err) => {
    if (err) {
        console.error("Database connection error:", err.message);
        return; // stop if database connection fails
    }
    console.log("connected to the sqlite3 database.");

    // create students table if it doesnt exist
    // added unique constraint to S_EMAIL for better data integrity
    db.run(`
        CREATE TABLE IF NOT EXISTS STUDENTS(
            ID INTEGER PRIMARY KEY AUTOINCREMENT,
            S_NAME TEXT NOT NULL,
            S_SURNAME TEXT NOT NULL,
            S_EMAIL TEXT NOT NULL UNIQUE
        )
    `, (createErr) => {
        if (createErr) {
            console.error("error creating table:", createErr.message);
        } else {
            console.log("STUDENTS table checked/created.");
            // optional: insert some dummy data if the table is empty for easy testing
            db.get("SELECT COUNT (*) FROM STUDENTS", (countErr, result) => {
                if (countErr) {
                        console.error("error checking student count:", countErr.message);
                        return;
                }
                if (result.count === 0) {
                    db.run(`INSERT INTO STUDENTS (S_NAME, S_SURNAME, S_EMAIL) VALUES (?, ?, ?)`,
                        ["John", "Doe", "john.doe@example.com"], (insertErr) => {
                            if (insertErr) console.error("error inserting sample data 1:", insertErr.message);
                            else console.log ("sample data 1 inserted");
                        });
                    db.run(`INSERT INTO STUDENTS (S_NAME, S_SURNAME, S_EMAIL) VALUES (?, ?, ?)`,
                        ["Jane", "Smith", "Jane.Smith@example.com"], (insertErr) => {
                            if (insertErr) console.error("error inserting sample data 2:", insertErr.message);
                            else console.log ("sample data 2 inserted");
                        });
                        
                }
            });
        }
    });
});
app.listen(PORT, () => {
    console.log(`API server running on http://localhost:${PORT}`);
});

// create - add student
app.post("/students", (req, res) => {
    // console.log ("received POST request to /students. req.body", reqbody); //uncomment for debugging req.body

    const { S_NAME, S_SURNAME, S_EMAIL } = req.body;

    //server side validation
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        return res.status(400).json({
            error: "bad request",
            message: "all fields are required."
        });
    }

    const query = ` INSERT INTO STUDENTS (S_NAME, S_SURNAME, S_EMAIL) VALUES (?, ?, ?)`;
    db.run(query, [S_NAME, S_SURNAME, S_EMAIL], function (err) {
        if (err) {
            console.error("error adding student:", err.message);
            //check for unique constraint violation
            if (err.message.includes("SQLITE_CONSTRAINT")) {
                return res.status(409).json({ // 409 conflict status
                    error: "constraint violation",
                    message:" and entry with this email already exists. please be unique"
                });
            }
            return res.status(500).json({ error: "failed to add student", message: err.message }); //send json error
        }
        //send a 201 created status and json response
        res.status(201).json ({
            message:" student successfully added",
            id: this.lastID, //sqlite provides the ID of the last inserted row
            student: { S_NAME, S_SURNAME, S_EMAIL}
        });
    });
});

// read - get all students
app.get("/students", (req, res) => {
    const query = `select * from students`;
    db.all(query, [], (err, rows) => {
        if (err) {
            console.error ("error fetching students:", err.message);
            return res.status(500).json({ error: "failed to fetch tudents", message: err.message}); // send json error   
        }
        res.json(rows); // already sends json
    });
});

// update - update student by ID
app.put("/students/:id", (req, res) => {
    const {id} = req.params;
    // console.log (`received PUT request for ID ${id}. req.body:`, req.body); // uncomment for debugging req.body

    const {S_NAME, S_SURNAME, S_EMAIL} = req.body;

    // server side validation for update
    if (!S_NAME || !S_SURNAME || !S_EMAIL) {
        return res.status(400).json({
            error:"bad request", 
            message: "all fields (S_NAME, S_SURNAME, S_EMAIL) are required for update."
        });
    }

    const query = `UPDATE STUDENTS SET S_NAME = ?, S_SURNAME = ?, S_EMAIL = ? WHERE ID = ?`;
    db.run(query, [S_NAME, S_SURNAME, S_EMAIL, id], function (err) {
        if (err) {
            console.error("error updating student", err.message);
            if (err.message.includes("SQLITE_CONSTRAINT")) {
                return res.status(409).json({
                    error: "constraint violation", 
                    message: "email already exists, please use a unique email"
                });
            }
            return res.status(500).json({error: "failed to update student", message: err.message}); //send json error
        }
        if (this.changes === 0) { //check if any rows were affected (0 means id not found)
            return res.status(404).json({ message: `student with ID ${id} not found`});
        }
        res.json({ message: "student successfully updated!"}); //send json success
    });
});

// delete - delete student by ID
app.delete("/students/:id", (req, res) => {
    const {id} = req.params;
    const query = `delete from students where id = ?`;
    db.run(query, [id], function (err) {
        if (err) {
            console.error("error deleting student: ", err.message);
            return res.status(500).json({ error:" failed to delete", message: err.message}); //send json error
        }
        if (this.changes === 0) { //check if any rows were affected
            return res.status(404).json ({ message: `student with id ${id} not found`});    
        }
        res.json({ message: "student deleted successfully!"}); //send json success
    });
});