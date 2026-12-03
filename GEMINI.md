# GEMINI AGENT RULES & ARCHITECTURE CONSTITUTION
> **Bộ quy chuẩn bắt buộc (Rules of Engagement)** cho mọi AI Agent và Kỹ sư phần mềm khi khởi tạo, phát triển và bảo trì dự án.
> Tài liệu này được thiết kế để **tái sử dụng cho mọi dự án Web App (React + TypeScript + PHP/REST API + MySQL)**: chỉ cần copy file `gemini.md` (kèm thư mục `.agents/`) sang thư mục gốc của dự án mới, mọi prompt tiếp theo sẽ tuân thủ đúng phong cách kiến trúc, phân tách API và tiêu chuẩn an toàn thông tin này.

---

## 0. QUY TẮC KÍCH HOẠT & ÁP DỤNG (MANDATORY BOOTSTRAP)
1. **Đọc trước khi làm:** Trước khi đề xuất kiến trúc, viết code hoặc chỉnh sửa file, AI Agent PHẢI đọc toàn bộ file `gemini.md` này và đối chiếu từng yêu cầu với các điều khoản bên dưới.
2. **Không thỏa hiệp bảo mật để làm nhanh:** Tuyệt đối không tạo nút đăng nhập nhanh, không nhúng mật khẩu mẫu lên Frontend, không gom toàn bộ dữ liệu vào 1 API `get_all`, và không dồn mọi màn hình vào 1 URL `/`.
3. **Thông tin dự án hiện tại (Project Profile):**
   - **Tên dự án:** Atelier Noir — Freelance Showcase & Admin Portal
   - **Thư mục gốc:** `/home/pc/Documents/sources/thaidv/portal`
   - **Domain Production:** `https://portal.blueflare.site`
   - **Build Check bắt buộc:** `tsc --noEmit && vite build`

---

## 1. TECH STACK CHUẨN & HẠ TẦNG
- **Frontend Core:** React 19 (`react`, `react-dom`) + TypeScript (`strict`, kiểm tra type bằng `tsc --noEmit` trước khi build).
- **Routing:** `react-router-dom` (`BrowserRouter`, `Routes`, `Route`, `Navigate`, `Outlet`) — **bắt buộc dùng URL Routing thật**, cấm chuyển trang bằng state nội bộ trên `/`.
- **Bundler:** Vite (`@vitejs/plugin-react`), cấu hình `base: '/'` (hoặc đúng subpath nếu deploy thư mục con).
- **Styling & Interaction:** Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React (`lucide-react`), Motion (`motion/react`), Lenis (`lenis`).
- **Backend API:** PHP 8+ REST API (`public/api.php` hoặc tách controller theo module), kết nối MySQL 8+ / MariaDB qua PDO.
- **Web Server / SPA Fallback:** Apache/LiteSpeed `public/.htaccess` chuyển hướng mọi route Frontend về `index.html` (trừ file tĩnh và `/api*`) để **F5 / Reload ở bất kỳ đường dẫn nào đều hoạt động bình thường, không bị 404 hay mất trang**.

---

## 2. LUẬT KIẾN TRÚC MULTI-ROUTE (CẤM SINGLE-URL `/` STATE-ONLY)
1. **Mỗi trang chức năng PHẢI có đường dẫn (URL) riêng biệt:**
   - **Public Pages:**
     - `/` — Trang chủ giới thiệu & Showcase công khai.
     - *(Nếu có trang chi tiết / form riêng)* `/projects/:slug` hoặc `/proposal`, v.v.
   - **Authentication Pages (tách riêng khỏi modal trang chủ đối với Admin):**
     - `/admin/login` — Trang đăng nhập quản trị riêng biệt.
     - `/portal/login` (hoặc `/tra-cuu`) — Trang tra cứu/đăng nhập cổng khách hàng.
   - **Client Portal (Protected):**
     - `/portal` — Cổng theo dõi tiến độ & thanh toán của khách hàng đã xác thực.
   - **Admin Console (Protected — `/admin/*`):**
     - `/admin` -> tự động redirect sang `/admin/dashboard`.
     - `/admin/dashboard` — Tổng quan & thống kê.
     - `/admin/projects` — Quản lý dự án mẫu.
     - `/admin/inquiries` — Quản lý đơn hàng / báo giá.
     - `/admin/services` — Quản lý gói dịch vụ & bảng giá.
     - `/admin/users` — Quản trị nhân sự & phân quyền RBAC (**chỉ `super_admin`**).
     - `/admin/settings` — Cài đặt hệ thống & thông tin studio (**chỉ `super_admin`**).
     - `/admin/audit-logs` — Nhật ký bảo mật & thao tác hệ thống (**chỉ `super_admin`**).
2. **Route Guard & Session Persistence:**
   - Mọi route `/admin/*` phải đi qua `AdminRouteGuard` (kiểm tra session thực từ server qua `GET /api/auth/me` hoặc `action=me` kèm loading state khi F5).
   - Nếu chưa đăng nhập -> redirect về `/admin/login` (lưu `location.state.from` để quay lại đúng trang vừa reload sau khi đăng nhập thành công).
   - Nếu đăng nhập sai quyền (ví dụ `editor` vào `/admin/users` hoặc `client` vào `/admin/*`) -> chặn truy cập (403 Forbidden view hoặc redirect an toàn).
3. **Reload Preservation:**
   - Bấm `F5` / `Ctrl+R` tại `/admin/inquiries` hoặc `/admin/projects` PHẢI giữ nguyên đúng trang đó sau khi xác thực phiên, tuyệt đối không bị reset về `/`.

---

## 3. LUẬT PHÂN TÁCH API & LAZY DATA FETCHING (CẤM MONOLITHIC `get_all`)
1. **Cấm tuyệt đối API gộp `get_all`:**
   - Không được tạo 1 endpoint duy nhất trả về tất cả các bảng (`profile`, `projects`, `packages`, `addons`, `inquiries`, `users`...) khi người dùng vào trang chủ.
2. **Nguyên tắc "Trang nào — API đó — Vào trang mới gọi" (On-Demand Per-Route Fetching):**
   - **Public `/`:** Chỉ gọi API dữ liệu công khai cần thiết để hiển thị landing page (`public_showcase` hoặc tách `public_profile`, `public_projects`, `public_pricing`).
     - Chỉ trả dự án có `is_published = 1`.
     - **Không trả** `inquiries`, `users`, `audit_logs`, `internal_notes`, hay thông tin tài khoản ngân hàng nhạy cảm nếu chưa cần thiết.
   - **Admin Overview (`/admin/dashboard`):** Chỉ gọi API thống kê tổng quan (`admin_overview`) + số liệu tóm tắt.
   - **Admin Projects (`/admin/projects`):** Chỉ gọi `admin_projects` khi người dùng mở route `/admin/projects`.
   - **Admin Inquiries (`/admin/inquiries`):** Chỉ gọi `admin_inquiries` (hỗ trợ phân trang/lọc server-side) khi mở route `/admin/inquiries`.
   - **Admin Services (`/admin/services`):** Chỉ gọi `admin_services` khi mở `/admin/services`.
   - **Admin Users (`/admin/users`):** Chỉ gọi `get_users` khi `super_admin` mở `/admin/users`.
   - **Admin Settings (`/admin/settings`):** Chỉ gọi `admin_settings` khi mở `/admin/settings`.
   - **Admin Audit Logs (`/admin/audit-logs`):** Chỉ gọi `admin_audit_logs` khi `super_admin` mở `/admin/audit-logs`.
   - **Client Portal (`/portal`):** Chỉ gọi `client_inquiry` cho đúng hồ sơ thuộc session khách hàng đang đăng nhập.
3. **Cấm rò rỉ dữ liệu mẫu nhạy cảm trong Frontend Bundle:**
   - Không lưu mock `inquiries` (họ tên, email, SĐT, ghi chú nội bộ khách hàng) trong `src/data/*` để fallback vào state khi chưa đăng nhập. Dữ liệu nghiệp vụ nhạy cảm phải luôn đến từ API đã xác thực.

---

## 4. LUẬT BẢO MẬT TÀI KHOẢN & AN TOÀN THÔNG TIN MỚI NHẤT
*(Tuân thủ OWASP Top 10, OWASP ASVS Level 2 & NIST SP 800-63B)*

### 4.1. Tuyệt đối không Quick-Login / Hardcode Credentials
- **Cấm tuyệt đối** tạo nút "Quick Fill", "Demo Login 1-click", hoặc nhúng tài khoản/mật khẩu/mã PIN mẫu (kể cả tài khoản demo) trong mã nguồn Frontend (`src/`).
- Tài khoản quản trị ban đầu chỉ được khởi tạo qua CLI/setup script phía server hoặc biến môi trường khi cài đặt, không xuất hiện trong bundle JS gửi xuống trình duyệt.

### 4.2. Quản lý Bí mật & Cấu hình Môi trường (Zero Secrets in Code)
- **Cấm tuyệt đối** hardcode DB password, FTP secret, JWT key trong `public/api.php` hoặc bất kỳ file code nào.
- Tất cả secrets phải đọc từ `.env` (hoặc biến môi trường server).
- File `.env`, `.secret_key.php`, `*.sql`, `composer.*` phải được chặn truy cập HTTP trực tiếp bằng `.htaccess` (`Require all denied` / `Deny from all`) và loại trừ trong `.gitignore`.

### 4.3. Mật khẩu & Xác thực Mạnh (Password & Client Verification)
- **Password Hashing:** Dùng **Argon2id** (`PASSWORD_ARGON2ID`, ưu tiên hàng đầu nếu PHP hỗ trợ) hoặc **Bcrypt** (`PASSWORD_BCRYPT`, `cost >= 12`). Cấm MD5, SHA1, SHA256 thô hoặc plaintext.
- **Password Policy (NIST SP 800-63B):**
  - Tài khoản Admin/Editor: tối thiểu **12 ký tự**, khuyến khích passphrase mạnh, kiểm tra chống mật khẩu phổ biến/yếu, không dùng mật khẩu mặc định dễ đoán.
- **Xác thực Khách hàng (Client Portal):**
  - **Cấm dùng 4 số cuối số điện thoại (`RIGHT(phone, 4)`)** làm yếu tố xác thực độc lập (quá dễ bị brute-force vì chỉ có 10.000 tổ hợp).
  - Bắt buộc dùng **Access Token ngẫu nhiên tối thiểu 128-bit** (Magic Link / Token dài) hoặc **Mã PIN >= 6–8 ký tự được băm (`password_hash`)** kết hợp mã hồ sơ + khóa tài khoản theo hồ sơ khi sai quá 5 lần.

### 4.4. Quản lý Phiên, Token & CSRF (Session & Token Security)
- **HttpOnly Cookie là kênh lưu phiên duy nhất:**
  - JWT / Session token sau khi đăng nhập **chỉ được set qua `HttpOnly; Secure; SameSite=Strict` Cookie**.
  - **Cấm tuyệt đối** lưu auth token trong `localStorage` hoặc `sessionStorage`, và **cấm** trả token nhạy cảm trong JSON response cho JS giữ.
- **Short-lived Token + Server-side Revocation:**
  - Access session có thời hạn hợp lý (ví dụ 30 phút – 2 giờ cho Admin, hoặc sliding session tối đa 8–24 giờ).
  - Có cơ chế **thu hồi phiên phía server** (bảng `user_sessions` hoặc `revoked_tokens` theo `jti`): khi user bấm Đăng xuất, đổi mật khẩu, hoặc bị Admin khóa/xóa tài khoản, phiên cũ lập tức vô hiệu trên server.
- **Bảo vệ CSRF (Cross-Site Request Forgery):**
  - Mọi request làm thay đổi dữ liệu (`POST`, `PUT`, `PATCH`, `DELETE`) dùng Cookie Auth phải kiểm tra **CSRF Token** (Double-Submit Cookie hoặc Synchronizer Token gửi qua header `X-CSRF-Token`) kết hợp kiểm tra `Origin` / `Referer`.

### 4.5. Chống Brute-Force & Rate Limiting Chống Giả Mạo
- **Không tin tưởng mù quáng IP từ Header:** Không tự ý lấy `HTTP_X_FORWARDED_FOR` hoặc `HTTP_CF_CONNECTING_IP` làm IP rate-limit nếu không kiểm tra request đến từ Trusted Proxy hợp lệ (tránh attacker fake header để vượt rate limit). Mặc định dùng `$_SERVER['REMOTE_ADDR']`.
- **Dual Rate Limiting:** Khóa theo cả **IP** VÀ **định danh tài khoản (email / inquiry_code)** sau tối đa **5 lần sai liên tiếp trong 15 phút**, kèm độ trễ tăng dần.
- **Chống Account Enumeration:** Mọi lỗi đăng nhập đều trả về 1 thông báo đồng nhất (`"Email hoặc mật khẩu không chính xác"`), **không tiết lộ** email có tồn tại hay không hoặc còn bao nhiêu lần thử đối với tài khoản chưa xác thực.

### 4.6. Phân quyền RBAC & Chống IDOR / BOLA
- Áp dụng 3 vai trò chuẩn: `super_admin`, `editor`, `client`.
- Kiểm tra `requireAuth()` + vai trò + quyền sở hữu dữ liệu (Object-level authorization) ở **100% API endpoints** trên Backend.
- `get_users` tuyệt đối không trả về `password_hash`, `pin_code` hay token bí mật.

### 4.7. SQL Injection, XSS, CORS, Security Headers & Upload
- **SQLi:** 100% PDO Prepared Statements (`PDO::ATTR_EMULATE_PREPARES => false`), cấm nối chuỗi SQL.
- **XSS & Data Integrity:** Validate & sanitize kiểu dữ liệu đúng ngữ cảnh; không chạy `htmlspecialchars()` làm biến dạng dữ liệu gốc trước khi lưu JSON/DB (tận dụng JSX escaping của React + `Content-Security-Policy` chặt chẽ).
- **CORS:** Whitelist domain chính xác (`https://portal.blueflare.site`, dev origin khi `APP_ENV=local`). **Tuyệt đối cấm** rơi về `Access-Control-Allow-Origin: *` khi `Access-Control-Allow-Credentials: true`.
- **Security Headers:** `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY` (hoặc `SAMEORIGIN`), `Referrer-Policy: strict-origin-when-cross-origin`, `Content-Security-Policy`, `Permissions-Policy`.
- **File Upload:** Kiểm tra `finfo` MIME type + magic bytes + giới hạn dung lượng + random filename (`bin2hex(random_bytes(16))`) + `.htaccess` chặn thực thi script. File nhạy cảm của khách hàng phải phục vụ qua endpoint có kiểm tra quyền thay vì public direct URL.
- **Audit Logging:** Ghi log mọi sự kiện bảo mật (login thành công/thất bại, logout, khóa IP/tài khoản, tạo/sửa/xóa user, đổi giá, đổi trạng thái đơn hàng, tải file) vào bảng `audit_logs`.

---

## 5. QUY CHUẨN CODE, BUILD & UI/UX
- **TypeScript Strict & Build Gate:** Luôn kiểm tra `npm run lint` (`tsc --noEmit`) trước `npm run build` để không bao giờ xảy ra lỗi thiếu import (`useState`, `useEffect`...) khiến production bị trắng trang.
- **Error Boundary & Loading State:** Luôn có React `ErrorBoundary` bọc root app để tránh crash trắng trang không rõ nguyên nhân, và có Skeleton/Spinner khi route đang tải dữ liệu API.
- **Aesthetic & Responsive:** Giữ phong cách tối giản sang trọng (`#F9F8F6`, `#E2DFD8`, `#1A1A18`, Accent `#D4AF37`), font chữ phân cấp rõ ràng (`Cormorant Garamond`, `Plus Jakarta Sans`, `JetBrains Mono`), responsive hoàn hảo trên Mobile (`360px–480px`), Tablet (`768px–1024px`) và Desktop (`1280px+`).
- **Clean Architecture:** Tách rõ `src/pages/*`, `src/layouts/*`, `src/components/*`, `src/services/*`, `src/hooks/*`, `src/types/*`. Mỗi file giữ trách nhiệm đơn lẻ, hàm ngắn gọn, không trùng lặp logic.

---

## 6. QUY CHUẨN GIAO DIỆN NGƯỜI DÙNG, COMPONENT BẢNG & TÌM KIẾM DÙNG CHUNG, SẮP XẾP BACKEND

### 6.1. CẤM HIỂN THỊ TỪ KHÓA LẬP TRÌNH VIÊN CHO NGƯỜI DÙNG
- **Tuyệt đối không hiển thị** bất kỳ thuật ngữ kỹ thuật, từ khóa lập trình viên, tên hàm/endpoint, cơ chế bảo mật hay nhãn trạng thái dev nào lên giao diện người dùng (UI copy, badge, subtitle, placeholder, thông báo lỗi).
- Ví dụ **CẤM hiển thị** trên UI: `HttpOnly`, `CSRF`, `CSRF Active`, `JWT`, `RBAC`, `Argon2id`, `Bcrypt`, `OWASP`, `API`, `endpoint`, `Audit Log`, `get_all`, `admin_overview`, `Tech Stack` (nếu không cần thiết cho người dùng phổ thông -> đổi thành ngôn ngữ nghiệp vụ tự nhiên như `Công nghệ sử dụng` hoặc `Nhật ký hoạt động`).
- Giao diện phải hoàn toàn thân thiện, dùng ngôn ngữ nghiệp vụ tự nhiên (tiếng Việt rõ ràng cho người dùng/quản trị viên). Các nhãn hệ thống chỉ được diễn đạt theo nghĩa nghiệp vụ (ví dụ: `"Phiên đăng nhập đang hoạt động"`, `"Kết nối được bảo vệ"`, `"Phân quyền nhân sự"`, `"Nhật ký hoạt động hệ thống"`).

### 6.2. COMPONENT DÙNG CHUNG CHO BẢNG (`DataTable`) & TÌM KIẾM (`SearchFilterBar`)
- **Không viết lặp lại** markup `<table>` hoặc thanh tìm kiếm riêng lẻ trên từng trang quản trị.
- Mọi dự án đều phải tạo và sử dụng 2 component dùng chung trong `src/components/common/`:
  1. `SearchFilterBar`: Component khung tìm kiếm & bộ lọc chuẩn hóa (ô tìm kiếm, slot bộ lọc tùy chọn, slot thống kê/chế độ xem/hành động bên phải).
  2. `DataTable`: Component bảng dữ liệu tái sử dụng hỗ trợ generic type, cột cấu hình qua mảng `columns`, trạng thái đang tải (`isLoading`), trạng thái rỗng (`emptyMessage`), và click tiêu đề cột để sắp xếp (`sortable`, `sortBy`, `sortDir`, `onSort`).
- Áp dụng đồng nhất `SearchFilterBar` và `DataTable` cho **tất cả** các trang danh sách/quản trị (`Dự án`, `Đơn hàng / Báo giá`, `Dịch vụ & Add-on`, `Nhân sự`, `Nhật ký hoạt động`...).

### 6.3. BỐ CỤC FULL-WIDTH TRONG KHUNG NỘI DUNG
- Khung nội dung chính (`<main>` trong `AdminLayout`), thanh tìm kiếm (`SearchFilterBar`), và bảng dữ liệu (`DataTable`) phải **giãn full-width (`w-full`)** theo chiều ngang khả dụng của khung nội dung.
- **Cấm** đặt `max-w-7xl mx-auto` bóp hẹp khung nội dung quản trị hoặc `max-w-md` bóp hẹp ô tìm kiếm khiến giao diện bị thu hẹp thừa khoảng trống hai bên. Ô tìm kiếm phải dùng `flex-1 w-full` để giãn hết chiều ngang còn lại của thanh công cụ; `<table>` luôn dùng `w-full`.

### 6.4. SẮP XẾP (`ORDER BY`) & TÌM KIẾM PHÍA BACKEND TRÊN TOÀN BỘ BẢN GHI
- **Click tiêu đề cột để sắp xếp:** Mọi cột dữ liệu phù hợp trong `DataTable` phải cho phép người dùng bấm vào tiêu đề cột để chuyển đổi chiều sắp xếp (`ASC` ↔ `DESC`) kèm biểu tượng mũi tên chỉ hướng rõ ràng.
- **Xử lý hoàn toàn ở Backend:** Tham số `sortBy`, `sortDir` (`asc`/`desc`), và từ khóa tìm kiếm `q` (cùng các bộ lọc nếu có) phải được gửi lên Backend qua query params và thực thi trực tiếp trong câu truy vấn SQL (`WHERE ... ORDER BY ...`) để đảm bảo sắp xếp và tìm kiếm chính xác trên **toàn bộ bản ghi trong CSDL**, không được sort/filter giả trên mảng dữ liệu cắt ngọn ở Frontend.
- **Bảo mật SQL Sort Whitelist:** Backend **bắt buộc** ánh xạ `sortBy` qua một bảng whitelist cột hợp lệ (`buildSortSql($whitelist, $defaultCol, $defaultDir)`) và chỉ chấp nhận `ASC` hoặc `DESC` trước khi ghép vào `ORDER BY`. Tuyệt đối không đưa trực tiếp input của client vào tên cột SQL.

### 6.5. CẤU HÌNH ĐẦY ĐỦ DỮ LIỆU DỊCH VỤ & BẢNG GIÁ (FULL CRUD)
- Trang quản lý Dịch vụ & Bảng giá **không chỉ dừng ở việc đổi giá**, mà phải hỗ trợ **toàn bộ thao tác cấu hình (Thêm mới, Chỉnh sửa đầy đủ thông tin, Xóa)** cho cả **Gói dịch vụ chính** (tên, mô tả ngắn, phân nhóm, giá cơ sở, thời gian hoàn thiện, danh sách quyền lợi/tính năng, đánh dấu phổ biến) và **Tính năng bổ sung** (tên, mô tả chức năng, đơn giá).
- Mọi thao tác thêm/sửa/xóa phải xử lý qua Backend được phân quyền, ghi `audit_logs` và đồng bộ tức thì với trang công khai.

### 6.6. COMPONENT QUẢN LÝ TẬP TIN DẠNG DRAWER (`FileManagerDrawer`) & TÍCH HỢP CHỌN ẢNH
- **Không bắt người dùng tự nhập tay đường dẫn ảnh URL:** Mọi trường nhập ảnh trong hệ thống quản trị (ảnh dự án, ảnh đại diện, banner, gallery...) đều phải dùng component chọn tệp dùng chung (`MediaPickerField`) kết nối trực tiếp tới **Drawer Quản lý tập tin (`FileManagerDrawer`)**.
- **Tính năng bắt buộc của `FileManagerDrawer`:**
  - Mở dạng ngăn kéo (Drawer) từ bên phải, hỗ trợ nút truy cập nhanh trên thanh điều hướng quản trị và từ các form nhập liệu.
  - **Quản lý thư mục phân cấp:** Tạo thư mục (`media_create_folder`), di chuyển vào thư mục con, breadcrumb (`Root / ...`), nút quay lại thư mục cha (`←`), đếm số lượng phần tử (`Hiển thị X / Y phần tử`), tìm kiếm theo tên thư mục/tệp ở Backend (`media_list`).
  - **Tải lên đa dạng:** Hỗ trợ tải lên nhiều tệp cùng lúc / kéo thả (`Tải lên`) VÀ tích hợp trình **Chỉnh sửa & Cắt ảnh (`ImageCropperModal`)** ngay trên trình duyệt (`Tải lên & cắt` với tỉ lệ khung Tự do / 16:9 / 4:3 / 1:1 / 3:4 và xoay ảnh).
  - **Chế độ chọn nhiều (`Chọn nhiều`):** Cho phép chọn nhiều thư mục/tệp để thao tác hàng loạt (Di chuyển thư mục, Xóa).
  - **Menu chuột phải (Context Menu) đầy đủ thao tác** trên cả Tập tin và Thư mục:
    - Tập tin: `Chọn tệp này` (khi mở để chọn ảnh), `Mở` (xem phóng to), `Đổi tên`, `Tải xuống`, `Sửa` (cắt/xoay & cập nhật ảnh), `Di chuyển thư mục`, `Sao chép đường dẫn`, `Xem thông tin` (dung lượng, kích thước px, ngày tải), `Xóa`.
    - Thư mục: `Mở`, `Đổi tên`, `Xóa` (dọn sạch tệp con và file vật lý trên server).
- **An toàn Upload & Lưu trữ:** Backend bắt buộc kiểm tra MIME thực bằng `finfo`, kiểm tra kích thước ảnh thật bằng `getimagesize()`, giới hạn dung lượng, lưu bằng tên ngẫu nhiên (`random_bytes`), bảo vệ thư mục `/uploads/` bằng `.htaccess` cấm thực thi `.php/.phtml/.sh`.

---
*Cập nhật lần cuối: 2026-11-12 — Mọi AI Agent làm việc trên dự án này hoặc dự án mới được sao chép rule từ đây đều phải tuân thủ tuyệt đối.*
