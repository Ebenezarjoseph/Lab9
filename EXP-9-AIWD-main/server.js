const express = require('express');
const { MongoClient } = require('mongodb');
const bodyParser = require('body-parser');
const path = require('path');

const app = express();
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

const url = 'mongodb://localhost:27017';
const dbName = 'eventdb';
const client = new MongoClient(url);
let db, registrations;

async function connectDB() {
    try {
        await client.connect();
        console.log('Connected correctly to MongoDB server');
        db = client.db(dbName);
        registrations = db.collection('registrations');
        // create unique index on regno to prevent duplicates natively at database level
        await registrations.createIndex({ regno: 1 }, { unique: true });
    } catch (err) {
        console.error('Database connection failed', err);
    }
}
connectDB();

function renderResponse(title, messageHtml, linkHref, linkText) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${title} | Project Nexus</title>
      <link rel="stylesheet" href="/style.css">
    </head>
    <body>
      <div class="container" style="text-align: center;">
        <h2>${title}</h2>
        ${messageHtml}
        <div class="links" style="margin-top: 2rem;">
          <a href="${linkHref}">${linkText}</a>
        </div>
      </div>
    </body>
    </html>
    `;
}

app.post('/register', async (req, res) => {
    let { regno, name, events } = req.body;
    
    if (!events) {
        return res.send(renderResponse("Error", `<div class="message-box message-error">Please select at least one event.</div>`, "/registration.html", "&larr; Back to Form"));
    }
    
    if (typeof events === 'string') {
        events = [events]; // Normalize to an array
    }
    
    if (events.length > 3) {
         return res.send(renderResponse("Error", `<div class="message-box message-error">Validation Error: Maximum 3 events allowed.</div>`, "/registration.html", "&larr; Back to Form"));
    }
    
    try {
        // Prevent duplicate registrations
        const existing = await registrations.findOne({ regno });
        if (existing) {
             return res.send(renderResponse("Registration Failed", `<div class="message-box message-error">Participant with Register Number <strong>${regno}</strong> is already registered!</div>`, "/registration.html", "&larr; Back via Registration"));
        }
        
        // Insert as a document according to the schema
        await registrations.insertOne({ regno, name, events });
        
        const successHtml = `
            <div class="message-box message-success">Registration Successful!</div>
            <div class="result-card">
            <div class="result-row"><span class="result-label">Reg Number:</span><span class="result-value">${regno}</span></div>
            <div class="result-row"><span class="result-label">Name:</span><span class="result-value">${name}</span></div>
            <div class="result-row"><span class="result-label">Events Booked:</span><span class="result-value" style="color: var(--primary)">${events.length}</span></div>
            </div>
        `;
        res.send(renderResponse("Success", successHtml, "/registration.html", "Register Another &rarr;"));
        
    } catch (err) {
        console.error(err);
        if (err.code === 11000) { // Duplicate key error from MongoDB Index
            res.send(renderResponse("Registration Failed", `<div class="message-box message-error">Participant with Register Number <strong>${regno}</strong> is already registered!</div>`, "/registration.html", "&larr; Try Again"));
        } else {
            res.send(renderResponse("Error", `<div class="message-box message-error">Database error occurred.</div>`, "/registration.html", "&larr; Try Again"));
        }
    }
});

app.get('/search', async (req, res) => {
    const { regno } = req.query;
    
    if (!regno) {
        return res.send(renderResponse("Error", `<div class="message-box message-error">Please provide a register number.</div>`, "/admin.html", "&larr; Back to Search"));
    }
    
    try {
        const user = await registrations.findOne({ regno });
        
        if (!user) {
             return res.send(renderResponse("Not Found", `<div class="message-box message-error">Register Number <strong>${regno}</strong> does not exist in the system.</div>`, "/admin.html", "&larr; Search Again"));
        }
        
        // Output formatting: Convert events array back to a comma-separated list
        const eventsStr = user.events.join(", ");
        
        const resultHtml = `
            <div class="message-box message-success">Participant Found</div>
            <div class="result-card">
            <div class="result-row"><span class="result-label">Register Number</span><span class="result-value">${user.regno}</span></div>
            <div class="result-row"><span class="result-label">Full Name</span><span class="result-value">${user.name}</span></div>
            <div class="result-row" style="flex-direction: column; text-align: left; gap: 0.5rem; margin-top: 10px;">
                <span class="result-label" style="text-align: left;">Registered Events</span>
                <span class="result-value" style="text-align: left; max-width: 100%; color: var(--primary);">${eventsStr}</span>
            </div>
            </div>
        `;
        res.send(renderResponse("Search Result", resultHtml, "/admin.html", "&larr; Search Again"));
        
    } catch (err) {
         console.error(err);
         res.send(renderResponse("Error", `<div class="message-box message-error">Database error occurred.</div>`, "/admin.html", "&larr; Try Again"));
    }
});

app.get('/', (req, res) => {
    res.redirect('/registration.html');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log("=======================================");
    console.log(\`Nexus Server Running on port \${PORT}\`);
    console.log(\`Access it at: http://localhost:\${PORT}\`);
    console.log("=======================================");
});
