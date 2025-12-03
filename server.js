require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db.js');

const app = express();
const PORT = process.env.PORT || 3300;

app.use(cors());
app.use(express.json());

app.get('/status', (req, res) => {
    res.json({ ok: true, service: 'vendor-b-api' });
});

// GET ALL: Mendapatkan semua produk Vendor B
app.get('/vendor-b/products', async (req, res, next) => {
    const sql = 'SELECT sku, "product_name", price, "is_available" FROM products ORDER BY sku ASC';
    try {
        const result = await db.query(sql); // Menggunakan db.query dari db.js
        res.json(result.rows);
    } catch (err) {
        next(err);
    }
});

// GET BY ID: Mendapatkan produk berdasarkan SKU
app.get('/vendor-b/products/:sku', async (req, res, next) => {
    const { sku } = req.params;
    const sql = 'SELECT sku, "product_name", price, "is_available" FROM products WHERE sku = $1'; // Sintaks pg: $1
    try {
        const result = await db.query(sql, [sku]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Produk tidak ditemukan' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        next(err);
    }
});

// POST (CREATE): Menambahkan produk baru
app.post('/vendor-b/products', async (req, res, next) => {
    const { sku, product_name, price, is_available } = req.body;
    
    // Validasi tipe data sesuai kriteria ujian
    if (!sku || !product_name || typeof price !== 'number' || typeof is_available !== 'boolean') {
        return res.status(400).json({ error: 'Data tidak lengkap atau tipe data salah (price harus number, is_available harus boolean).' });
    }

    const sql = 'INSERT INTO products (sku, "product_name", price, "is_available") VALUES ($1, $2, $3, $4) RETURNING *';
    try {
        const result = await db.query(sql, [sku, product_name, price, is_available]);
        res.status(201).json(result.rows[0]);
    } catch (err) {
        if (err.code === '23505') { 
            return res.status(409).json({ error: 'SKU sudah ada' });
        }
        next(err);
    }
});

// PUT (UPDATE): Mengubah data produk
app.put('/vendor-b/products/:sku', async (req, res, next) => {
    const { sku } = req.params;
    const { product_name, price, is_available } = req.body;
    
    // Validasi data
    if (!product_name || typeof price !== 'number' || typeof is_available !== 'boolean') {
        return res.status(400).json({ error: 'Data tidak lengkap atau tipe data salah.' });
    }

    const sql = 'UPDATE products SET "product_name" = $1, price = $2, "is_available" = $3 WHERE sku = $4 RETURNING *';
    try {
        const result = await db.query(sql, [product_name, price, is_available, sku]);
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Produk tidak ditemukan' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        next(err);
    }
});

// DELETE: Menghapus produk
app.delete('/vendor-b/products/:sku', async (req, res, next) => {
    const { sku } = req.params;
    const sql = 'DELETE FROM products WHERE sku = $1 RETURNING *';
    try {
        const result = await db.query(sql, [sku]);
        if (result.rowCount === 0) {
            return res.status(404).json({ error: 'Produk tidak ditemukan' });
        }
        res.status(204).send(); // Status 204 No Content untuk penghapusan berhasil
    } catch (err) {
        next(err);
    }
});

// Rute tidak ditemukan (404)
app.use((req, res) => {
    res.status(404).json({ error: 'Rute tidak ditemukan' }); 
});

// Penanganan Error Server Internal (500)
app.use((err, req, res, next) => {
    console.error('[SERVER ERROR]', err.stack);
    res.status(500).json({ error: 'Terjadi kesalahan pada server' });
});

// 4. Jalankan Server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server aktif di http://localhost:${PORT}`); 
});