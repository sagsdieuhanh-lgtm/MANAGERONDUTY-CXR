# MANAGER V2.25 – AUTO PDF nồng độ cồn (bản chuẩn bị, chưa phát hành)

## Đã kiểm tra ngày 28/12/2026
- LIVE đang là V2.24, build #574; Supabase cron đang hoạt động ở 08:30/18:30 ICT, thêm 3 lượt cách 5 phút. Không thay cron, chính sách phân quyền hoặc dữ liệu nghiệp vụ.
- Tài khoản Apps Script đã được Google cấp quyền chạy TEST. `inspectOfficialArchiveV225()` kiểm tra đúng folder năm 2027 được cấu hình và đủ 12 thư mục tháng trực tiếp, **chỉ đọc**. Không tự chọn năm khác; không chuyển tháng hiện tại sang năm 2027.
- `testArchiveRoutingV225()` chỉ ghi dưới thư mục TEST V2.24, nhánh ROUTING_TEST_V225/2027/Tháng 01. Dùng nguyên hai PDF nháp có watermark đã được xác minh từ V2.24, giữ SHA-256; không sinh số đo, không ký. Chạy thực tế hai lần trên Apps Script; hai ID không đổi; Drive readback có đúng 2 PDF, hash trùng bản nháp V2.24, đúng thư mục tháng.
- Hai hàm chỉ dùng kiểm thử thủ công; không cài trigger mới và không bật upload sản xuất. Không thay đổi lịch, nhật ký ADMIN hiện hữu hay kho chính thức.
- Mẫu S/T gốc đã định danh trong Drive riêng, không trích chữ ký hoặc sao chép kết quả đo từ ngày cũ.

## Nguồn phải bổ sung trước khi nghiệm thu V2.25
1. Bộ chữ ký được chính chủ cho phép dùng **riêng cho biên bản nồng độ cồn**, mã người ký đối chiếu lịch làm (NGHIACD, KIENNT, LONGNG, HUYND, THANGDT, DUCHM, CUONGNV). Xác nhận ánh xạ mã/tên và phạm vi ủy quyền.
2. Nguồn dữ liệu đo thực tế theo ngày/ca, ai đo/xác nhận, giá trị/đơn vị đúng mẫu, cách phân biệt thiếu dữ liệu và kết quả bằng 0.
3. Xác nhận mẫu PDF sạch đã được duyệt, tọa độ trường/ký trên cả hai mẫu. Không tái sử dụng chữ ký từ biên bản đã ký cũ.
4. Xác nhận kho năm khác nếu cần (ID đã chốt là folder 2027). Không tạo hoặc ghi năm khác tự động.
5. Sau khi có đủ nguồn: kiểm thử ký/xuất theo dữ liệu và quyền đúng từng báo cáo, kiểm tra đích, chống trùng, retry thực tế, nhật ký ADMIN; chỉ sau khi đạt CI và xác minh LIVE mới nâng phiên bản. Không commit ảnh chữ ký hoặc dữ liệu đo lên repository công khai.

## Kiểm thử tự động
`node tests/v225-alcohol-routing.test.cjs` kiểm tra 12 tháng, ngày sai, nhầm năm/ID, trùng tên tháng, nhầm parent, thư mục đã trash và tách TEST. Giữ nguyên các bộ test V2.24. Mọi tài liệu TEST phải có chữ TEST/DRAFT, không để trong kho chính thức.
