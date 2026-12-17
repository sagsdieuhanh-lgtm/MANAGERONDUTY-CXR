# Release workflow — MANAGERONDUTY-CXR

Quy tắc phát hành theo yêu cầu chủ dự án (15/12/2026):
- Khi đã được yêu cầu triển khai/deploy, tiếp tục kiểm tra kết quả CI, đọc log lỗi, sửa nguyên nhân, chạy lại và kiểm tra đến khi thành công trong khả năng thực thi của phiên hiện tại. Không dừng chỉ vì một lần CI thất bại và không yêu cầu chủ dự án duyệt lại từng sửa lỗi kỹ thuật trong cùng phạm vi đã chốt.
- Không bỏ/giảm kiểm thử hoặc merge khi CI chưa đạt. Sau khi CI của PR đạt, merge MAIN và kiểm tra workflow phát hành GitHub Pages cùng xác minh phiên bản live.
- Chỉ báo "deploy thành công" khi workflow production thành công và phiên bản live đã được xác minh. Nếu bị giới hạn thời gian, công cụ, quyền hoặc lỗi chưa xử lý được, báo rõ trạng thái thực tế và blocker, không tuyên bố thành công hoặc hứa thực hiện nền.
- Giữ nguyên nghiệp vụ ngoài phạm vi, cập nhật HDSD, version và cache khi phát hành. Không ghi đè bản nháp người dùng hoặc tự ép reload đang thao tác.

- Theo yêu cầu chủ dự án 15/12/2026: ưu tiên thông báo ngắn gọn khi deploy đã hoàn tất và xác minh LIVE; chỉ báo giữa chừng nếu có blocker thật sự cần xử lý. Không yêu cầu duyệt lại các bước kỹ thuật trong phạm vi đã giao.

- Chủ dự án chốt ngày 17/12/2026: phiên bản đã chốt và CI đạt thì chủ động merge MAIN, publish/deploy LIVE và xác minh, không yêu cầu duyệt lại merge/deploy.
