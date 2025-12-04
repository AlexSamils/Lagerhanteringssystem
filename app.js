require("dotenv").config();
const express = require("express");
const { Pool } = require("pg");
const app = express();

const db = new Pool({
    host: "localhost",
    port: 5432,
    database: process.env.DATABASE_NAME,
    user: process.env.DATABASE_USER,
    password: process.env.DATABASE_PASSWORD,
});

async function createTables() {
    await db.query(
        `CREATE TABLE IF NOT EXISTS products (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        quantity INT NOT NULL,
        price NUMERIC(10,2) NOT NULL,
        category TEXT NOT NULL
      )`
    );
}

createTables();

app.use(express.json());

app.get("/products", async (req, res) => {
    try {
        const result = await db.query("SELECT * FROM products ORDER BY id ASC");
        res.json(result.rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Något gick fel" });
    }
});

app.get("/products/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Id måste vara ett nummer" });

    try {
        const result = await db.query("SELECT * FROM products WHERE id=$1", [id]);
        if (result.rows.length === 0) return res.status(404).json({ error: "Produkt ej hittad" });

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Något gick fel" });
    }
});

app.post("/products", async (req, res) => {
    const { name, quantity, price, category } = req.body;

    if (!name || !quantity || !price || !category) {
        return res.status(400).json({ error: "Alla fält måste fyllas i" });
    }

    try {
        const result = await db.query(
            "INSERT INTO products (name, quantity, price, category) VALUES ($1,$2,$3,$4) RETURNING *",
            [name, quantity, price, category]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Något gick fel" });
    }
});

app.put("/products/:id", async (req, res) => {
    const id = Number(req.params.id);
    const { name, quantity, price, category } = req.body;

    if (isNaN(id)) return res.status(400).json({ error: "Id måste vara ett nummer" });

    if (!name || !quantity || !price || !category) {
        return res.status(400).json({ error: "Alla fält måste fyllas i" });
    }

    try {
        const result = await db.query(
            "UPDATE products SET name=$1, quantity=$2, price=$3, category=$4 WHERE id=$5 RETURNING *",
            [name, quantity, price, category, id]
        );
        if (result.rowCount === 0) return res.status(404).json({ error: "Produkt ej hittad" });

        res.json(result.rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Något gick fel" });
    }
});

app.delete("/products/:id", async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) return res.status(400).json({ error: "Id måste vara ett nummer" });

    try {
        const result = await db.query("DELETE FROM products WHERE id=$1", [id]);
        if (result.rowCount === 0) return res.status(404).json({ error: "Produkt ej hittad" });

        res.status(204).send();
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Något gick fel" });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(process.env.PORT, () => {
    console.log("Server kör på port", process.env.PORT);
});