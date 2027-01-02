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
