import express from 'express';
import mysql from 'mysql2';
import cors from 'cors';
import Midtrans from 'midtrans-client'; 

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());

// --- 1. SETUP MIDTRANS (SUDAH BENAR & AMAN) ---
let snap = new Midtrans.Snap({
    isProduction: false, 
    serverKey: 'SB-Mid-server-7jQRy65XL4M8EWQ8WArBmKua', 
    clientKey: 'SB-Mid-client-rPXu1N75VvuwmdvF'
});

// --- 2. KONEKSI DATABASE ---
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',      
    password: '',      
    database: 'cheatcode_db' 
});

db.connect(err => {
    if (err) console.error('❌ Error Database:', err);
    else console.log('✅ Terhubung ke Database MySQL');
});

// --- 3. ENDPOINT BUAT TOKEN TRANSAKSI (Midtrans) ---
app.post('/create-transaction', async (req, res) => {
    try {
        const { id, customer_name, price, service_name } = req.body;
        console.log("🔔 Request Token untuk:", { id, price });

        let parameter = {
            transaction_details: {
                order_id: id,
                gross_amount: parseInt(price)
            },
            customer_details: {
                first_name: customer_name
            },
            item_details: [{
                id: 'ITEM1',
                price: parseInt(price),
                quantity: 1,
                name: service_name.substring(0, 50)
            }]
        };

        const transaction = await snap.createTransaction(parameter);
        console.log("✅ Token Berhasil:", transaction.token);
        res.json({ token: transaction.token });

    } catch (error) {
        console.error("❌ Error Midtrans:", error.message);
        res.status(500).json({ error: error.message });
    }
});

// --- 4. ENDPOINT SIMPAN ORDER BARU (Client Submit) ---
app.post('/orders', (req, res) => {
    console.log("📝 New order request:", req.body);
    const sql = "INSERT INTO orders (`customer_name`, `whatsapp`, `email`, `service_name`, `price`, `notes`, `is_turbo`, `status`) VALUES (?)";
    const values = [
        req.body.customer_name,
        req.body.whatsapp,
        req.body.email,
        req.body.service_name,
        req.body.price,
        req.body.notes,
        req.body.is_turbo,
        'Belum Bayar'
    ];

    db.query(sql, [values], (err, data) => {
        if(err) {
            console.error("❌ Gagal Simpan DB:", err);
            return res.status(500).json(err);
        }
        console.log("✅ Order saved with ID:", data.insertId);
        return res.json({ message: "Order Masuk", orderId: data.insertId });
    });
});

// ==========================================================
// 👇 TAMBAHAN PENTING UNTUK ADMIN DASHBOARD 👇
// ==========================================================

// --- 5. ENDPOINT AMBIL SEMUA DATA (Untuk Tabel Admin) ---
app.get('/orders', (req, res) => {
    // Mengambil data urut dari yang paling baru (DESC)
    const sql = "SELECT * FROM orders ORDER BY id DESC";
    
    db.query(sql, (err, data) => {
        if(err) return res.status(500).json(err);
        return res.json(data);
    });
});

// --- 6. ENDPOINT HAPUS DATA (Untuk Tombol Sampah) ---
app.delete('/orders/:id', (req, res) => {
    const sql = "DELETE FROM orders WHERE id = ?";
    const id = req.params.id;

    db.query(sql, [id], (err, data) => {
        if(err) return res.status(500).json(err);
        return res.json("Data berhasil dihapus");
    });
});

// --- 7. ENDPOINT UPDATE STATUS (Untuk Tombol Ganti Status) ---
app.put('/orders/:id', (req, res) => {
    const sql = "UPDATE orders SET `status` = ? WHERE id = ?";
    const values = [req.body.status, req.params.id];

    db.query(sql, values, (err, data) => {
        if(err) return res.status(500).json(err);
        return res.json("Status berhasil diupdate");
    });
});

// --- 8. ENDPOINT UPDATE STATUS BY ORDER ID (Untuk Payment Success) ---
app.put('/orders/update-status', (req, res) => {
    const sql = "UPDATE orders SET `status` = ? WHERE id = ?";
    const values = [req.body.status, req.body.orderId];

    db.query(sql, values, (err, data) => {
        if(err) {
            console.error("❌ Error updating status:", err);
            return res.status(500).json(err);
        }
        console.log("✅ Status updated to:", req.body.status);
        return res.json("Status berhasil diupdate");
    });
});

// ==========================================================

app.listen(PORT, () => {
    console.log(`🚀 Server berjalan di http://localhost:${PORT}`);
});