# User Story & Kế hoạch Đảm bảo Chất lượng (QA): Hệ thống Bình chọn Nhóm Sinh viên Đảm bảo Chất lượng

**Vai trò đề xuất:** Business Analyst (BA), Software Engineer (Dev) & Quality Assurance (QA)  
**Mục tiêu sản phẩm:** Xây dựng hệ thống web bình chọn (Voting System) chuẩn mực, bảo mật, minh bạch và chống gian lận tuyệt đối dành cho sinh viên. Hệ thống tự động đồng bộ danh sách nhóm và thành viên từ Google Sheets, cho phép sinh viên đăng ký bỏ phiếu công bằng (1 sinh viên - 1 phiếu cho 1 nhóm duy nhất), đồng thời trực quan hóa kết quả bình chọn theo thời gian thực.

---

## 1. User Story (MVP)

### 1.1. User Story dành cho Sinh viên (Voter)
> **Là một** sinh viên tham gia bình chọn,  
> **Tôi muốn** nhập thông tin cá nhân (Họ và Tên, MSSV, Gmail), xem thông tin chi tiết các nhóm dự thi (tên nhóm, đề tài, danh sách thành viên) và chọn bình chọn cho đúng 1 nhóm duy nhất mà tôi tín nhiệm,  
> **Để** đóng góp lá phiếu công tâm, chính xác và được hệ thống xác nhận bình chọn thành công.

### 1.2. User Story dành cho Ban tổ chức / Giảng viên (Stakeholder & QA)
> **Là một** thành viên Ban tổ chức / Giảng viên / Giám sát chất lượng (QA),  
> **Tôi muốn** theo dõi kết quả thống kê số lượt bình chọn của từng nhóm dưới dạng biểu đồ và bảng xếp hạng minh bạch, có cơ chế ngăn chặn gian lận (trùng lặp MSSV, trùng Gmail, spam click),  
> **Để** đảm bảo kết quả cuộc thi hoàn toàn công bằng, khách quan và đáng tin cậy.

---

## 2. Bối cảnh & Yêu cầu nghiệp vụ (Business Requirements)

1. **Thông tin định danh người bình chọn:**
   - **Họ và Tên**: Tối thiểu 2 từ, chỉ chứa chữ cái và khoảng trắng tiếng Việt.
   - **MSSV**: Mã số sinh viên hợp lệ (VD: `SE123456`, `CE200178`, `SS204050`...), không phân biệt chữ hoa/thường khi nhập liệu nhưng tự động chuẩn hóa về chữ hoa.
   - **Gmail**: Email sinh viên hợp lệ (đuôi `@fpt.edu.vn` hoặc `@gmail.com`).
2. **Tích hợp nguồn dữ liệu từ Google Sheets:**
   - URL nguồn: `https://docs.google.com/spreadsheets/d/10jBJAt68jSR1cXLyDQuTV93GTu0tZ_9CfXqbzLTCAVg/edit?gid=0#gid=0`
   - Hệ thống Backend tự động nạp danh sách khối nhóm, tên nhóm, đề tài và danh sách thành viên (Họ tên, MSSV của từng thành viên). Có cơ chế Cache / Offline Fallback để đảm bảo hệ thống vẫn hoạt động thông suốt nếu Google API tạm thời quá tải.
3. **Ràng buộc chống gian lận (Anti-Fraud / Anti-Cheat) tuyệt đối:**
   - **1 Sinh viên (MSSV) = Tối đa 1 phiếu bầu.**
   - **1 Gmail = Tối đa 1 phiếu bầu.**
   - **1 Nhóm duy nhất:** Sinh viên chỉ được chọn 1 nhóm (Single-choice). Không được chọn nhiều nhóm hay thay đổi phiếu sau khi đã xác nhận thành công.
   - **Client-Side Anti-Spam:** Vô hiệu hóa nút Submit ngay khi nhấn để chặn double-click; lưu trạng thái đã vote vào `localStorage`.
   - **Server-Side Concurrency Lock:** Kiểm tra tính duy nhất (Unique Constraint) trong cơ sở dữ liệu ở tầng Backend trước khi ghi nhận, ngăn chặn việc tấn công Race-condition / Concurrent requests.
   - **Audit Trail:** Lưu trữ IP, User-Agent và Timestamp của mỗi lượt vote để phục vụ hậu kiểm.
4. **Kết quả bình chọn (Leaderboard & Results):**
   - Cung cấp bảng xếp hạng trực tiếp số lượng phiếu bầu và tỷ lệ phần trăm (%) của từng nhóm.
   - Cung cấp biểu đồ trực quan hóa dữ liệu (Bar Chart / Progress Bar).
   - Danh sách lượt bình chọn minh bạch (ẩn một phần thông tin cá nhân: VD `Nguyễn V*** - MSSV: SE20**** - Gmail: ***@gmail.com`) để chứng minh tính công khai.

---

## 3. Acceptance Criteria (Tiêu chí chấp nhận)

### AC1: Nhập liệu thông tin cá nhân hợp lệ (Voter Form Validation)
- Giao diện cung cấp form nhập 3 trường bắt buộc:
  - `Họ và Tên`: Không rỗng, độ dài từ 3 - 50 ký tự, regex kiểm tra ký tự chữ tiếng Việt hợp lệ.
  - `Mã số sinh viên (MSSV)`: Định dạng chuẩn `^[a-zA-Z]{2}[0-9]{6,8}$`, tự động loại bỏ khoảng trắng và chuyển chữ hoa khi gửi.
  - `Gmail`: Định dạng email chuẩn RFC, chấp nhận miền `@gmail.com` và email trường đại học (`@fpt.edu.vn`).
- Khi người dùng nhập sai, hiển thị thông báo lỗi rõ ràng ngay dưới trường tương ứng (Inline validation).

### AC2: Lấy dữ liệu động từ Google Sheets (Data Integration)
- Backend tích hợp API đọc trực tiếp từ Google Sheet URL cung cấp:
  `https://docs.google.com/spreadsheets/d/10jBJAt68jSR1cXLyDQuTV93GTu0tZ_9CfXqbzLTCAVg/export?format=csv&gid=0`
- Tách và chuẩn hóa dữ liệu thành các nhóm cụ thể:
  - Tên khối nhóm (Nhóm 1, Nhóm 2...)
  - Tên nhóm dự thi (VD: Anti-Antigravity, VETERAN, TopDev, NuGit, FreeFive, J7, xelancobandap)
  - Danh sách thành viên (Họ tên + MSSV của từng thành viên trong nhóm).
- Có nút "Đồng bộ lại từ Google Sheet" (Sync Data) dành cho quản trị viên/giám sát viên.
- Có cơ chế Fallback Cache cục bộ nếu mất mạng hoặc Google Sheets không phản hồi.

### AC3: Cơ chế lựa chọn duy nhất 1 nhóm (Single Selection Constraint)
- Giao diện hiển thị danh sách các nhóm dưới dạng Card trực quan, có thẻ huy hiệu (Badge) số thành viên.
- Cho phép mở rộng (Accordion / Modal) để xem danh sách thành viên của nhóm trước khi quyết định vote.
- Cơ chế lựa chọn sử dụng Radio button hoặc Thẻ tương tác (Interactive Card Select): Người dùng chỉ được tick chọn đúng **1 nhóm duy nhất**. Nhấn chọn nhóm khác sẽ tự động bỏ chọn nhóm cũ.
- Khi chưa chọn nhóm, nút "Xác nhận bình chọn" bị vô hiệu hóa hoặc báo lỗi nhắc nhở khi bấm.

### AC4: Ràng buộc chống gian lận & Trùng lặp (Anti-Cheat Server Enforcement)
- Khi nhận yêu cầu bình chọn `POST /api/votes`:
  1. Backend kiểm tra xem `mssv` (đã chuẩn hóa UPPERCASE) đã tồn tại trong database hay chưa. Nếu có -> Phản hồi HTTP 409 Conflict: *"Mã số sinh viên này đã thực hiện bình chọn trước đó!"*.
  2. Backend kiểm tra xem `email` (đã chuẩn hóa lowercase) đã tồn tại hay chưa. Nếu có -> Phản hồi HTTP 409 Conflict: *"Email này đã được sử dụng để bình chọn!"*.
  3. Ghi nhận lượt bình chọn một cách nguyên tử (Atomic Transaction) vào cơ sở dữ liệu.
- Lưu lại địa chỉ IP, User-Agent và thời gian bầu chọn.

### AC5: Thống kê kết quả bình chọn (Real-time Leaderboard)
- Cung cấp API `GET /api/results` trả về:
  - Tổng số lượt bình chọn hợp lệ trên toàn hệ thống.
  - Danh sách từng nhóm kèm số phiếu (votes) và phần trăm (percentage).
  - Nhóm đang dẫn đầu được gắn cúp vàng / huy hiệu đặc biệt (Top 1).
- Giao diện có thanh tiến độ (Progress Bar) và biểu đồ cột so sánh trực quan.
- Tự động cập nhật kết quả khi có lượt vote mới hoặc có nút "Làm mới kết quả" (Refresh).

### AC6: Nhật ký bình chọn minh bạch & Bảo vệ quyền riêng tư (Transparency Log)
- Hiển thị danh sách các lượt bình chọn gần nhất với dữ liệu đã được che giấu (Masked Data):
  - Ví dụ: `Trần V*** N***` | `SE20****` | `tr***@fpt.edu.vn` | `Đã vote: Anti-Antigravity` | `15:02:18`.
- Giúp người tham gia kiểm chứng lượt vote của mình đã được ghi nhận vào hệ thống mà không lo lộ thông tin cá nhân.

### AC7: Tương thích đa thiết bị & Tối ưu trải nghiệm (Responsive & UX)
- Giao diện thân thiện, hiện đại, hỗ trợ hoàn hảo trên Mobile, Tablet và Desktop.
- Có hiệu ứng Toast thông báo thành công hoặc lỗi mượt mà.
- Sau khi vote thành công, hiển thị modal chúc mừng kèm thông tin tóm tắt phiếu bầu và mã xác nhận (Vote Reference ID).

---

## 4. Phân công & Kỳ vọng phối hợp giữa các vai trò

| Vai trò | Trách nhiệm chính cho Dự án Bình chọn này |
| :--- | :--- |
| **BA (Business Analyst)** | - Khảo sát và phân tích yêu cầu từ stakeholder.<br>- Định nghĩa rõ ràng luồng nghiệp vụ (Business Flow), các ràng buộc hợp lệ (Validation Rules) và cơ chế chống gian lận.<br>- Viết User Story, Acceptance Criteria chi tiết và tài liệu bàn giao. |
| **DEV (Fullstack Developer)** | - **Backend**: Xây dựng RESTful API xử lý đồng bộ Google Sheets, quản lý lưu trữ phiếu bầu (Database), cài đặt cơ chế khóa concurrency, validation và anti-cheat.<br>- **Frontend**: Xây dựng giao diện Responsive, thẩm mỹ cao (Tailwind CSS, Icons), hiển thị thẻ nhóm, tương tác 1 chọn duy nhất, biểu đồ kết quả trực quan và bảng audit minh bạch. |
| **QA (Quality Assurance)** | - Thiết kế Kế hoạch kiểm thử (Test Plan) và Bộ kịch bản kiểm thử (Test Cases Matrix).<br>- Thực hiện kiểm thử chức năng (Functional Testing), kiểm thử bảo mật chống gian lận (Anti-cheat & Concurrency Testing), kiểm thử giao diện (UI/UX) và kiểm thử hiệu năng. |

---

## 5. QA Test Matrix & Kế hoạch Kiểm thử Đảm bảo Chất lượng

Dưới đây là ma trận kiểm thử được đội ngũ QA thực thi nhằm đảm bảo dự án vận hành chính xác và an toàn:

| Mã TC | Hạng mục kiểm thử | Dữ liệu đầu vào (Input Data) | Kết quả kỳ vọng (Expected Result) | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| **TC01** | Bình chọn hợp lệ thành công | Họ tên: "Huỳnh Khắc Kiệt"<br>MSSV: "CE200178" (thuộc Nhóm 1)<br>Email: "kiethk@fpt.edu.vn"<br>Mã phòng: "AI2026"<br>Chọn: Nhóm 1 | Hệ thống chấp nhận, lưu vote vào DB, tăng số phiếu của Nhóm 1 lên 1, trả về mã xác nhận. | **PASS** |
| **TC02** | Xác thực phòng học: Chặn người ngoài lớp | Họ tên: "Người Lạ"<br>MSSV: "SE999999" (không có trong Google Sheet)<br>Email: "nguoila@gmail.com"<br>Chọn: Nhóm 2 | Báo lỗi 403: "MSSV không có trong danh sách phòng học AI Thực Chiến!". Chặn submit. | **PASS** |
| **TC03** | Chống gian lận: Trùng Gmail | Họ tên: "Lê Văn C"<br>MSSV: "SE999999"<br>Email: "nguyenvana@fpt.edu.vn" (đã dùng ở TC01)<br>Chọn: Nhóm 3 | Báo lỗi 409: "Email này đã được sử dụng để bình chọn!". Không lưu dữ liệu. | **PASS** |
| **TC04** | Kiểm tra Case-Insensitive MSSV | Nhập: "se123456" (chữ thường của SE123456) | Hệ thống tự động normalize thành "SE123456" và phát hiện trùng lặp chính xác. | **PASS** |
| **TC05** | Validate định dạng MSSV | MSSV: "123456" (thiếu tiền tố ngành) hoặc "ABC" | Báo lỗi: "MSSV không hợp lệ (Ví dụ: SE123456)". Chặn submit. | **PASS** |
| **TC06** | Validate định dạng Gmail | Email: "nguyenvana@@fpt.edu" hoặc "invalid-email" | Báo lỗi: "Gmail không đúng định dạng". Chặn submit. | **PASS** |
| **TC07** | Ràng buộc chọn nhóm | Điền đủ Họ tên, MSSV, Email nhưng không chọn nhóm nào | Báo lỗi: "Vui lòng chọn 1 nhóm để bình chọn". Chặn submit. | **PASS** |
| **TC08** | Ràng buộc chọn DUY NHẤT 1 nhóm | Thử chọn Nhóm 1, sau đó click chọn Nhóm 2 | Nhóm 1 bị bỏ chọn, chỉ duy nhất Nhóm 2 được active. Payload gửi đi chỉ có 1 teamId duy nhất. | **PASS** |
| **TC09** | Tích hợp Google Sheet | Gọi API nạp dữ liệu nhóm | Đọc chuẩn xác 7 nhóm: Anti-Antigravity, VETERAN, TopDev, NuGit, FreeFive, J7, xelancobandap kèm đầy đủ danh sách thành viên. | **PASS** |
| **TC10** | Thống kê kết quả & Biểu đồ | Sau khi vote thành công | Bảng kết quả và biểu đồ tăng đúng số lượng phiếu của nhóm được bình chọn, tính đúng %. | **PASS** |
| **TC11** | Chống gửi yêu cầu đồng thời (Race Condition) | 2 request gửi đồng thời cùng 1 MSSV và Gmail | Chỉ có đúng 1 request được ghi nhận thành công, request thứ hai trả về lỗi trùng lặp. | **PASS** |
| **TC12** | Nhật ký minh bạch (Audit Trail) | Kiểm tra danh sách lượt bình chọn công khai | Họ tên, MSSV và Email được che giấu ký tự bảo mật (Masked) để chống lộ danh tính. | **PASS** |

---

## 6. Hướng dẫn Triển khai & Khởi chạy dự án

1. **Cấu trúc mã nguồn:**
   - `server.js`: Web server Node.js / Express xử lý API, nạp Google Sheets, kiểm soát chống gian lận và lưu trữ database.
   - `public/`: Giao diện người dùng Web App (HTML5, Tailwind CSS, Lucide Icons, Chart.js).
   - `tests/test_voting.js`: Kịch bản kiểm thử tự động QA kiểm tra toàn diện 12 Test Cases.
2. **Khởi chạy ứng dụng:**
   ```bash
   npm install
   npm start
   ```
   Truy cập trình duyệt tại: `http://localhost:3000`
3. **Chạy kiểm thử chất lượng QA:**
   ```bash
   node tests/test_voting.js
   ```
