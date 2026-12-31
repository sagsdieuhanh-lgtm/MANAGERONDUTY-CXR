# MANAGER — phân quyền tập trung (giai đoạn 1, nhánh thử nghiệm)
 
## Sử dụng
- ADMIN → Quản lý phân quyền. Chọn nhân viên (trên PC dùng bảng; mobile dùng thẻ); cấp từng quyền theo cơ chế cũ. Có thể chọn nhiều tài khoản đang có hồ sơ Manager để cấp/thu hồi **Quản lý bộ đàm**. Xem danh sách mục tiêu trước khi xác nhận.
- Hàng loạt dùng RPC hiện có, mỗi bản ghi được máy chủ kiểm tra ADMIN và ghi audit khi thực sự thay đổi. Đọc lại quyền để xác minh. Có thể thành công một phần; tài khoản lỗi/không xác minh được hiển thị rõ, không coi là đã lưu. Không tự thay đổi quyền khi mở trang.
- Nhật ký → Nhật ký phân quyền bộ đàm (tối đa 200 sự kiện mới nhất). Không tạo nhật ký giả hoặc công khai thông tin nhân sự.
- Bộ đàm: PC có điều hướng trực tiếp và danh sách thao tác / khối máy chưa trả cạnh nhau; mobile hiển thị thẻ và điều hướng thu gọn. Quy trình nhận, trả, đổi, trả thay, cảnh báo cùng ca và ảnh camera giữ nguyên. ADMIN mở quyền từ liên kết về MANAGER; không còn trình cấp quyền riêng ở module bộ đàm.

## Giới hạn và điều kiện phát hành
Đây là giai đoạn 1, **không phải hệ thống phân quyền 3 cấp hoàn chỉnh**. Không chạy migration hoặc sửa quyền tài khoản LIVE. Không thay đổi RLS/RPC đang vận hành. Kiểm tra schema LIVE (chỉ đọc): 55 bảng public có RLS; 218 policy public, gồm 102 permissive và 116 restrictive v406. Các ví dụ ops_flights, ops_shift_transport_v2, ops_staff_capacity có policy vai trò cũ permissive và v406 restrictive kết hợp AND, không phải OR giữa hai nhóm. Tuy nhiên v406 kiểm tra quyền báo cáo dạng có/không, chưa phân biệt đọc và quản lý; các bảng dùng chung cho nhiều báo cáo. Chỉ đổi menu sẽ không tạo quyền chỉ xem ở máy chủ. Radio dùng các RPC ký nhận/quản lý độc lập; phải kiểm soát view riêng ở RLS và các RPC đọc/ghi. E-REPORT offline và các Edge Functions cần kiểm soát riêng. Không mở quyền mặc định cho các tài khoản mới/cũ.

Giai đoạn tiếp theo trước khi merge: 
1. Xây inventory đầy đủ các route, API, RPC, Storage, thao tác local/offline và dependency đọc dùng chung. Tách quyền cấp module khỏi phòng; giữ giới hạn theo phòng và bản ghi.
2. Thiết kế cấp ADMIN (module, không phải ADMIN toàn hệ thống), QUẢN LÝ, CHỈ XEM, KHÔNG CẤP; giữ nghiệp vụ ký cá nhân, tự phục vụ và hệ thống tự động. Migrate không tăng quyền; phân loại trường hợp không ánh xạ được, không tự suy diễn.
3. RLS/RPC: phân tách đọc/ghi/xóa, bảo toàn các ràng buộc restrictive v406 và tránh bypass do các policy permissive mới, xác thực trực tiếp trong Edge Function và các hàm definer, kiểm tra quyền Storage và offline; bảo toàn quyền đọc dependency tối thiểu.
4. Xây API bulk transaction và audit cho tất cả module; UI PC/mobile riêng từng phân hệ; kiểm thử vai trò, dữ liệu phạm vi phòng, yêu cầu trực tiếp qua API, phiên cũ, reload, thiết bị, và rollback trước khi publish.
5. Không merge nếu còn thiếu kiểm thử bảo mật và hồi quy. Giữ PR #144, #145 và EREPORT PDF build 586. 
