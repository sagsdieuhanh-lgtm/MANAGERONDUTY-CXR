# Nghiệm thu AUTO FDS trên PC

Trạng thái hiện tại chưa nghiệm thu. Chỉ dùng một cặp chuyến được chỉ định và PDF CR hợp lệ. Giữ nguyên ZIP đang phát hành.

1. Dùng hồ sơ thử nghiệm Cốc Cốc hoặc Chrome có đúng một bản tiện ích, nạp thư mục fds-extension từ nhánh sửa lỗi. Kiểm tra phiên đăng nhập FDS, ngày của từng chiều (kể cả qua đêm), số chuyến, chặng, đăng bạ, ID hồ sơ và CR trống trên cả hai chiều. Dừng nếu thông tin khác nhau hoặc có tệp sẵn.
2. Bật Preserve log trong Network và tự mở DevTools cho popup. Xuất PDF chính thức hai chiều một lần từ EREPORT. Không bấm Upload, Refresh hoặc xuất lại. Kiểm tra cửa sổ Manager giữ nguyên và popup CR 700 × 700.
3. Với từng chiều, ghi nhận lựa chọn ARR/DEP, giá trị Date và FlightNo, postback khi lọc, dòng được chọn, ID DisplayPage, input CR, onchange, form action/target, enctype và thứ tự mở/đóng popup. Đối chiếu POST chứa PDF với đúng ID và trường CR. Phân biệt POST lọc với POST gửi file.
4. Ghi mã HTTP, chuyển hướng, cảnh báo, phản hồi nghiệp vụ và kết quả đọc lại CR từ máy chủ. Không lưu cookie, token, nội dung PDF, dữ liệu hành khách hay HAR thô vào Git. Nếu mất phản hồi, chỉ đọc lại hồ sơ. Không gửi lại để thử.
5. Mở độc lập từng hồ sơ, kiểm tra đúng một tệp CR mới và đối chiếu SHA-256 tệp tải về với PDF đã xuất. Nếu FDS biến đổi tệp, ghi nhận khác biệt và kiểm tra nội dung trước khi kết luận. Kiểm tra các loại tài liệu khác giữ nguyên.

| Chiều | Ngày, chuyến, chặng, đăng bạ | ID | Số POST có PDF | Phản hồi | CR đọc lại | Kết quả |
|---|---|---|---|---|---|---|
| ARR | | | | | | Chưa thử |
| DEP | | | | | | Chưa thử |

Chỉ phát hành khi cả hai chiều đạt, đúng thứ tự và không cần thao tác bổ sung. Cập nhật đồng bộ manifest, ping, nhận diện trong Manager, ZIP, HDSD và cache. Kiểm tra lại bản đóng gói trước triển khai.
