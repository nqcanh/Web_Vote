# 🗳️ Hệ Thống Bình Chọn Nhóm Sinh Viên (Frontend & Backend Architecture)

> **Dự án thuộc:** AI Thực Chiến 2026  
> **Kiến trúc:** Tách biệt rõ ràng **Frontend** và **Backend (MVC)**  
> **Chứng nhận:** QA & Anti-Fraud Certified

---

## 🏗️ Cấu Trúc Dự Án (Frontend & Backend)

Hệ thống được tổ chức phân tầng rõ ràng, tách biệt hoàn toàn giữa giao diện người dùng (Frontend) và logic xử lý máy chủ (Backend):

```
d:\Web\WEB_thu_nghiem/
├── backend/                             # MÁY CHỦ & DỊCH VỤ XỬ LÝ (BACKEND)
│   ├── config/
│   │   └── config.js                    # Cấu hình Port, URLs Google Sheet, đường dẫn file
│   ├── controllers/
│   │   ├── teamController.js            # Controller quản lý danh sách nhóm & đồng bộ Sheet
│   │   └── voteController.js            # Controller xử lý bình chọn & kết quả
│   ├── middlewares/
│   │   ├── rateLimiter.js               # Chặn spam request theo địa chỉ IP
│   │   └── validator.js                 # Kiểm tra định dạng Họ tên, MSSV, Gmail, TeamId
│   ├── routes/
│   │   ├── teamRoutes.js                # Định tuyến API: /api/teams, /api/teams/sync
│   │   └── voteRoutes.js                # Định tuyến API: /api/votes, /api/results
│   ├── services/
│   │   ├── sheetService.js              # Nạp và phân tích dữ liệu Google Sheets CSV
│   │   └── voteService.js               # Logic nghiệp vụ, chống gian lận & lưu trữ dữ liệu
│   ├── data/                            # Thư mục cơ sở dữ liệu JSON cục bộ
│   │   ├── teams_cache.json             # Cache danh sách nhóm từ Google Sheets
│   │   └── votes.json                   # Cơ sở dữ liệu lưu phiếu bầu
│   ├── tests/
│   │   └── test_voting.js               # Bộ 12 Kịch bản kiểm thử tự động QA
│   ├── package.json                     # Cấu hình dependency riêng của Backend
│   └── server.js                        # File khởi động máy chủ Backend Express
│
├── frontend/                            # GIAO DIỆN NGƯỜI DÙNG (FRONTEND)
│   ├── css/
│   │   └── style.css                    # Tùy biến giao diện Glassmorphism & Animations
│   ├── js/
│   │   ├── api.js                       # Module gọi HTTP API giao tiếp với Backend
│   │   ├── chart.js                     # Module trực quan hóa biểu đồ Chart.js
│   │   └── app.js                       # Controller giao diện, validate inline & xử lý modal
│   └── index.html                       # Giao diện chính Responsive (Tailwind CSS)
│
├── package.json                         # Scripts điều phối toàn dự án (Start, Test, Dev)
├── README.md                            # Hướng dẫn chi tiết dự án
└── user-story-team-voting.md            # Tài liệu phân tích nghiệp vụ BA & Kế hoạch QA
```

---

## 🌟 Tính Năng Chính

1. **Thông tin sinh viên:**
   - Họ và Tên (kiểm tra ký tự tiếng Việt hợp lệ).
   - Mã số sinh viên (MSSV: `CE200178`, `SE204238`... tự động chuyển chữ hoa).
   - Gmail cá nhân hoặc trường đại học (`@fpt.edu.vn`, `@gmail.com`).
2. **Nạp dữ liệu từ Google Sheets:**
   - Nguồn trực tiếp: [Google Spreadsheet](https://docs.google.com/spreadsheets/d/10jBJAt68jSR1cXLyDQuTV93GTu0tZ_9CfXqbzLTCAVg/edit?gid=0#gid=0).
   - Phân tích đầy đủ 7 nhóm dự thi kèm danh sách thành viên (Họ tên + MSSV).
   - Nút **"Đồng bộ"** ngay trên giao diện để cập nhật tức thì khi file Sheet thay đổi.
3. **Ràng buộc Chống Gian Lận (Anti-Fraud):**
   - **Chỉ chọn 1 nhóm duy nhất:** Giao diện thẻ đơn chọn (Single-choice card), click nhóm này sẽ tự bỏ nhóm kia.
   - **Chống trùng MSSV:** Mỗi sinh viên chỉ được vote đúng 1 lần (kiểm tra không phân biệt hoa thường).
   - **Chống trùng Gmail:** Mỗi email chỉ được vote đúng 1 lần.
   - **Chống gửi kép đồng thời (Race-condition):** Khóa nguyên tử ở tầng Service.
4. **Bảng xếp hạng & Kết quả trực quan:**
   - Bảng xếp hạng số phiếu và tỷ lệ %.
   - Biểu đồ thanh trực quan (Chart.js) cập nhật liên tục.
   - Nhật ký minh bạch (Audit Trail) đã che giấu thông tin cá nhân (`Nguyễn V*** - SE20**** - em***@fpt.edu.vn`).

---

## 🚀 Hướng Dẫn Khởi Chạy

### 1. Khởi động Web App (Chạy cả Backend & Frontend):
```bash
npm start
```
Mở trình duyệt truy cập: **`http://localhost:3001`**

### 2. Chạy Kiểm thử Đảm bảo Chất lượng QA (12 Test Cases):
```bash
npm test
```
*(Bao gồm kiểm tra định dạng, kiểm tra chống trùng lặp MSSV, Gmail, chọn nhóm, tính toán kết quả và tính minh bạch)*.

---

## 📡 Danh Sách API Endpoints

| Method | Endpoint | Nhiệm vụ |
| :--- | :--- | :--- |
| `GET` | `/api/teams` | Lấy danh sách 7 nhóm dự thi & thành viên |
| `POST` | `/api/teams/sync` | Đồng bộ cưỡng bức dữ liệu mới nhất từ Google Sheets |
| `POST` | `/api/votes` | Gửi lá phiếu bình chọn (kiểm soát chống gian lận) |
| `GET` | `/api/results` | Lấy bảng kết quả, tỷ lệ % và nhật ký minh bạch |
| `POST` | `/api/votes/reset` | Xóa dữ liệu phiếu (dùng cho test tự động QA) |
