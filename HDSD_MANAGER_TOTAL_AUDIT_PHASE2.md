# TOTAL SYSTEM AUDIT — Giai đoạn 2, đợt 1 (bản kiểm thử)
Base: Build #626, commit 8426681e3df6acb070a62066b5f4912d4d27ac17.
Bản này không kích hoạt quyền mới, không ghi dữ liệu LIVE, không gửi ảnh Zalo và không thay đổi quy trình biểu mẫu.

## Đã xử lý trong nhánh thử
- Quản trị: mục phân quyền chỉ hiển thị tài khoản, quyền và thao tác liên quan. AUTO ZALO và AUTO PDF nồng độ cồn ở mục **Cấu hình & hệ thống**; tác vụ kiểm tra nền không tự mở lại phần AUTO trên màn hình phân quyền. Bỏ tiêu đề trùng; thống kê tài khoản gấp gọn trên mobile, mở khi cần. Bộ lọc nâng cao và cấp hàng loạt gấp gọn; chọn tài khoản sẽ mở cấp hàng loạt. PC vẫn có ma trận cuộn ngang, nút trái/phải và chọn chức năng; mobile giữ danh sách tài khoản dọc. Không thay đổi API cấp quyền gốc hoặc mức quyền.
- Báo cáo nhanh, xem kho JSON: ưu tiên ngày có báo cáo nhanh mới nhất, đánh dấu ngày có báo cáo, vẫn giữ ngày được chọn thủ công và ngày cố định của hồ sơ ngày. Cơ chế chọn ngày lấy đúng thay đổi tương ứng từ PR145; không chỉnh PR145 hoặc đưa dữ liệu backup lên GitHub. Import để chỉnh sửa/khôi phục đầy đủ vẫn thuộc phạm vi PR145.
- Sửa bốn cặp màu tĩnh thiếu tương phản từ audit (6,38–6,60:1 sau sửa) và placeholder đăng nhập (6,04:1). Chưa khẳng định mọi trạng thái, chế độ hoặc màn hình đạt WCAG; kiểm thử browser phải đối chiếu màu computed.
- Copyright trang chủ PC ở trong luồng bố cục, không phủ thẻ dashboard. Giữ nguyên mobile và đăng nhập.
- CSV quản trị: giữ nguyên ký tự nguồn khi thêm dấu nháy chống công thức và xử lý xuống dòng.
- Không đụng template PDF, chữ ký, local draft, PR144/145, logic FC/LE, cron hay cơ chế gửi Zalo.

## Kiểm thử và điều kiện phát hành
- `node tests/audit-phase2-ui.test.cjs`: tỷ lệ màu CSS, CSV, cấu hình tab và các guard.
- `node tests/audit-phase2-archive.test.cjs`: ngày mặc định, ngày cố định, không có báo cáo và nhãn ngày. Có thể truyền file riêng tư trên máy được cấp quyền; CI dùng fixture tổng hợp, không thêm backup thật vào repository.
- `tests/v339-browser-ui.test.cjs`: bổ sung kiểm tra tab hệ thống, background bind, footer PC và khối cấp quyền/rà soát bộ lọc đóng mặc định; không bỏ bài kiểm thử cap, batch, dialog, scroll.
- SQL chỉ đọc `server/permission-phase2-readonly-preflight.sql` dùng kiểm tra dependencies của migration nháp: 47 bảng, 12 hàm. Kết quả 02/01/2027 LIVE: không thiếu các dependency kiểm tra; không thấy thiếu RLS theo danh mục; caps chưa tồn tại, write RPC chưa tồn tại, 0 trigger cap. Đây không phải chứng nhận migration. Không chạy migration trên LIVE khi chưa kiểm thử staging với schema/RLS thật và các vai trò.
- `node scripts/audit-zalo-preflight.cjs`: chỉ OPTIONS, kiểm tra lỗi CORS Edge LIVE A02, không tham gia gate Pages cho đến khi backend được triển khai an toàn; hiện Edge cũ và write RPC thiếu. Không triển khai Edge mới trước khi quyết định/kiểm tra tương thích RPC, không gửi nhóm thật.
- A04 offline: chưa chọn thời gian lease; không thể biết thu hồi ngay khi mất mạng. Giữ dữ liệu nháp. Cần quyết định chính sách thời gian offline và thử bằng thiết bị thật.
- A05 AUTO PDF: giữ khóa xuất chính thức; không tự điền kết quả đo/chữ ký.
- A06 backup quyền xem/quản lý: đòi hỏi kiểm thử RPC đối với quyền gốc/cap và dữ liệu nhiều đơn vị ở staging; không mở rộng quyền.
- A10–A18: còn rà soát CSS toàn hệ thống, bảng Công & Phép, hiệu năng, Edge drift, RLS/advisors, bảo vệ nhánh, version và e2e. Không xem các kiểm tra tĩnh là chứng nhận toàn bộ.
- Không merge/deploy bản thử khi chưa có CI đầy đủ và phê duyệt phù hợp. Không cấp tài nguyên trả phí, không kích hoạt tier.

## Đợt 2 — bảo vệ backend (SQL ứng viên, chưa kích hoạt)
- Preflight đọc metadata LIVE: 55 bảng public, 25 có quyền TRUNCATE cho authenticated và 22 cho anon. Đây là quyền SQL catalog, không chứng minh có endpoint khai thác từ web. Không tìm thấy RPC hiện hành có lệnh TRUNCATE trong các schema khảo sát. Trong 41 đối tượng thuộc phạm vi cap, 21 có quyền TRUNCATE cho authenticated và 21 cho anon. Bản nháp V407 thu hồi quyền TRUNCATE và gắn trigger vào 38 bảng nghiệp vụ public + 3 bảng private; các tài khoản người dùng không được xóa toàn bảng, kể cả ADMIN module. Tác vụ bảo trì tin cậy không mang danh tính người dùng được giữ nguyên.
- Chính sách LIVE `ops_ereport_roster.roster_read` cho phép DH đọc trực tiếp. Bản nháp bổ sung restrictive SELECT để mức KHÔNG CẤP E-REPORT có hiệu lực ngay khi online; giữ đường đọc DH cũ nếu không có cap. Thêm restrictive SELECT vào bucket `ereport-handover`, không ảnh hưởng bucket khác.
- Kho backup toàn bộ chứa 29 bảng thuộc nhiều phân hệ. Giữ nguyên quyền cũ không cap; khi đặt mới mức CHỈ XEM/QUẢN LÝ/ADMIN MODULE của kho, phải có quyền gốc cả Báo cáo, Xe giao ca, Báo cáo nhanh, E-REPORT. Chặn cấp mới không đủ quyền; nếu quyền gốc bị thu hồi sau đó, chặn đọc archive/export. Mức KHÔNG CẤP của một trong bốn phân hệ luôn chặn full backup, không tự tạo file thiếu dữ liệu. ADMIN hệ thống vẫn theo quyền bảo vệ hiện có. Đối chiếu aggregate LIVE: 8 tài khoản có quyền kho, cả 8 đủ bốn quyền nguồn; không công khai danh sách cá nhân.
- Bổ sung thu hồi EXECUTE trực tiếp từ service_role đối với ba hàm legacy nội bộ đã được bọc; không đổi wrapper nghiệp vụ hiện hành. 
- Kiểm thử PGlite cô lập: role cũ, 38 bảng, deny TRUNCATE trực tiếp/SECURITY DEFINER (kể cả ADMIN), dọn gói bàn giao đúng chủ, read roster DH trước/sau thu hồi, bucket khác, quyền backup cũ và cap mới, quyền gốc bị thu hồi, rollback, kiểm toán, quyền hệ thống. Không chạy DDL/DML trên LIVE.
- Preflight mở rộng kiểm tra 47 bảng, 13 hàm (thêm my_unit cho SQL tương thích), trả số lượng 41 đối tượng guard, quyền TRUNCATE và hai policy đọc đã có/chưa có. Sau staging, yêu cầu 41 guard TRUNCATE, 0 quyền TRUNCATE của authenticated/anon trên 41 bảng và cả hai policy đọc hiện diện; sau đó kiểm thử CORS Edge, RLS/Storage/RPC với tài khoản thử độc lập. Không coi preflight metadata là nghiệm thu toàn bộ quyền.
- RNS/CBTT là quyền gốc độc lập, chưa chuyển thành ma trận bốn cấp; chưa quyết định thời hạn offline, chưa kích hoạt Edge Zalo mới, chưa xuất báo cáo nồng độ cồn chính thức. Chưa tạo môi trường staging Supabase trả phí; chỉ kiểm thử PostgreSQL mô phỏng trong CI.

- A02 Edge bot Zalo: chuẩn bị SQL tương thích tùy chọn `server/v407-zalo-permission-compat.sql` để có thể kiểm thử bản Edge CORS mới trước khi kích hoạt cap đầy đủ. Chỉ cho DH/ADMIN hoạt động có quyền gốc shuttle, mọi key khác từ chối; không cấp quyền mới, không gửi, không sửa cấu hình. Script từ chối chạy khi cap hoặc RPC đã tồn tại; bản cap đầy đủ thay RPC tương thích nguyên tử. Test có quyền/không quyền/khóa/anon và từ chối ghi đè. Đây là luồng Edge bot, không phải luồng extension Zalo Web PNG. Chưa chạy SQL hoặc Edge mới trên LIVE.

## Đợt 3 — giao diện phép và nhận diện build
- Chi tiết Công & Phép: PC giữ bảng 7 cột; mobile <=600px dùng thẻ tháng riêng, hiển thị loại F/FC, HC, Đã nghỉ, Dự kiến, ngày nghỉ/kế hoạch và trạng thái đối chiếu. Hai giao diện sử dụng chung danh sách kết quả đã tính, không thay đổi mã, công thức, lịch Google, nguồn HC hoặc quyền. Tiêu đề/nút Đóng cố định trong vùng cuộn dialog, ngày dài tự xuống dòng.
- Kiểm thử browser bổ sung kiểm tra chế độ PC/mobile, các trường chính, không tràn ngang trong dialog/thẻ và nút đóng vẫn nhìn thấy khi cuộn xuống. Kiểm thử nghiệp vụ roster giữ nguyên.
- Header phiên bản: hiển thị V2.24 cùng số build cục bộ lấy từ meta được CI đóng gói, không lấy số build LIVE để gán nhầm cho bản cũ. Dialog phân biệt build đang dùng và LIVE, kể cả khi cùng V2.24. Kiểm tra phát hành xác minh meta build khớp version.json. Không tự ép reload khi đang nhập liệu.
- Build #629 của đợt 2 đã đạt CI gồm kiểm thử PostgreSQL cô lập và 11 bộ browser. Đợt 3 cần CI mới; không kích hoạt migration/Edge từ GitHub Pages. Không tuyên bố đã hoàn tất thu hồi quyền ngoại tuyến từ xa, audit toàn bộ CSS hoặc E2E tài khoản thật.
