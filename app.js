const sql = require('mssql');

// 1. Cấu hình kết nối
const config = {
    user: 'sa', // Tên đăng nhập SQL của bạn
    password: '10052005', 
    server: 'localhost', // Địa chỉ server và instance name
    database: 'ComputerManagement', // Tên DB bạn đã tạo ở mục 1 
    options: {
        encrypt: true, 
        trustServerCertificate: true 
    },
    port: 1433
};

async function runApp() {
    try {
        let pool = await sql.connect(config);
        console.log("Kết nối SQL Server thành công!");

        // 2. Chức năng Thêm dữ liệu (Insert) [cite: 24]
        await pool.request()
            .query("INSERT INTO Manufacturer VALUES ('APPLE01', 'Apple', 'USA')");
        console.log("Đã thêm nhà sản xuất Apple.");

        // 3. Chức năng Tìm kiếm (Search) [cite: 25]
        let result = await pool.request()
            .input('name', sql.VarChar, 'Dell')
            .query("SELECT * FROM Manufacturer WHERE TenNSX = @name");
        console.table(result.recordset);

        // 4. Thực thi truy vấn tối ưu (Ví dụ câu 1 - Phần B) [cite: 20, 26]
        let optimizedQuery = await pool.request().query(`
            SELECT TenNSX FROM Manufacturer 
            WHERE MaNSX IN (
                SELECT MaNSX FROM Product WHERE loai = 'PC'
                EXCEPT
                SELECT MaNSX FROM Product WHERE loai = 'Laptop'
            )
        `);
        console.log("Kết quả truy vấn tối ưu:");
        console.table(optimizedQuery.recordset);

    } catch (err) {
        console.error("Lỗi: ", err);
    } finally {
        sql.close();
    }
}

runApp();