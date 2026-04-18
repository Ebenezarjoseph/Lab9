# Comparison of Event Registration System Implementations: MySQL vs. MongoDB

This document summarizes the differences in implementation for the Event Registration Web Application built using Express/Node.js, contrasting the use of a traditional Relational Database (MySQL) against a NoSQL Document Database (MongoDB).

## 1. Data Storage Structure

**MySQL (Relational Database)**:
- Stores data in a tabular format (rows and columns).
- Registration records are stored with a predefined schema consisting of columns like `regno` (VARCHAR), `name` (VARCHAR), and `events` (TEXT or JSON).
- The array of selected events typically either needs to be serialized into a single string (e.g., `"Coding Challenge, Web Design"`) or separated into normalized relational tables (e.g., a `registrations` table and a `registered_events` mapping table).

**MongoDB (Document Database)**:
- Stores data as flexible JSON-like documents (BSON).
- Registration records perfectly map to the application's natural JavaScript objects.
- The `events` array can be stored directly as a native array without any complex string parsing, joining, or manual serialization (e.g., `["Coding Challenge", "Web Design"]`).

## 2. Query Simplicity

**MySQL**:
- Relies on structured SQL queries like `INSERT INTO registrations (regno, name, events) VALUES (?, ?, ?)` and `SELECT * FROM registrations WHERE regno = ?`.
- Queries are executed using connection pools or individual connections, and query results map back to objects implicitly. Often requires boiler-plate string parsing if events are mapped into a single text column.

**MongoDB**:
- The Node.js driver natively accepts objects resulting in much simpler collection-based operations: `collection.insertOne({ regno, name, events })`.
- Fetching data utilizes direct object queries: `collection.findOne({ regno })`. This approach feels seamless since data sent from the backend logic translates directly to the database driver with zero structural impedance.

## 3. Schema Flexibility

**MySQL**:
- A rigid schema must be established via `CREATE TABLE` prior to data insertion.
- Any attempt to add new unmapped fields (e.g., `email` or `phone_number`) would require explicit `ALTER TABLE` schema migrations before the application can utilize them.

**MongoDB**:
- Inherently schema-less. Documents in the `registrations` collection can vary in structure.
- If we later decide to collect a student's `email`, we can simply pass it to `insertOne` alongside existing fields without needing to modify the database structure or perform migrations.

## 4. Ease of Development

**MySQL**:
- Developers must design the schema carefully upfront and set up constraints inside the database configuration script/queries.
- The cognitive load splits between writing backend logic and managing SQL commands across differing data representations.

**MongoDB**:
- Enables rapid prototyping and seamless development flow because the JSON data generated from the Express router naturally translates into BSON for the database.
- Reduces boilerplate code, bridging the frontend JSON responses directly to the database's document structure.
- Simplifies validation natively integrated in the same functional environment.

## Conclusion

While MySQL provides robust relational integrity suitable for systems with heavily mapped interconnecting entities, MongoDB offers superior ergonomics in this scenario. Storing, parsing, and retrieving form data (specifically an array of multiple choices) shines gracefully through a document-based structure, accelerating development.
