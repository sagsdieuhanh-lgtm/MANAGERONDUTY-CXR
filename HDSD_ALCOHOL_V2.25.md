# MANAGER V2.25 – AUTO PDF nồng độ cồn (bản chuẩn bị, chưa phát hành)

## Đã kiểm tra ngày 28/12/2026
- LIVE đang là V2.24, build #574; Supabase cron đang hoạt động ở 08:30/18:30 ICT, thêm 3 lượt cách 5 phút. Không thay cron, chính sách phân quyền hoặc dữ liệu nghiệp vụ.
- Tài khoản Apps Script đã được Google cấp quyền chạy TEST. `inspectOfficialArchiveV225()` kiểm tra đúng folder năm 2027 được cấu hình và đủ 12 thư mục tháng trực tiếp, **chỉ đọc**. Không tự chọn năm khác; không chuyển tháng hiện tại sang năm 2027.
- `testArchiveRoutingV225()` chỉ ghi dưới thư mục TEST V2.24, nhánh ROUTING_TEST_V225/2027/Tháng 01. Dùng nguyên hai PDF nháp có watermark đã được xác minh từ V2.24, giữ SHA-256; không sinh số đo, không ký. Chạy thực tế hai lần trên Apps Script; hai ID không đổi; Drive readback có đúng 2 PDF, hash trùng bản nháp V2.24, đúng thư mục tháng.
- Hai hàm chỉ dùng kiểm thử thủ công; không cài trigger mới và không bật upload sản xuất. Không thay đổi lịch, nhật ký ADMIN hiện hữu hay kho chính thức.
- Mẫu S/T gốc đã định danh trong Drive riêng, không trích chữ ký hoặc sao chép kết quả đo từ ngày cũ.

## Nguồn phải bổ sung trước khi nghiệm thu V2.25
1. Đã nhận đủ 7 ảnh nguồn, đọc tên trên ảnh và đối chiếu 7 mã lịch làm. Ảnh gốc giữ riêng tư, không commit, không tách nét để ký thay. Cần xác thực chính chủ và phạm vi ủy quyền riêng cho biên bản nồng độ cồn; chưa coi việc nhận ảnh là quyền ký tự động.
2. Nguồn dữ liệu đo thực tế theo ngày/ca, ai đo/xác nhận, giá trị/đơn vị đúng mẫu, cách phân biệt thiếu dữ liệu và kết quả bằng 0.
3. Xác nhận mẫu PDF sạch đã được duyệt, tọa độ trường/ký trên cả hai mẫu. Không tái sử dụng chữ ký từ biên bản đã ký cũ.
4. Xác nhận kho năm khác nếu cần (ID đã chốt là folder 2027). Không tạo hoặc ghi năm khác tự động.
5. Sau khi có đủ nguồn: kiểm thử ký/xuất theo dữ liệu và quyền đúng từng báo cáo, kiểm tra đích, chống trùng, retry thực tế, nhật ký ADMIN; chỉ sau khi đạt CI và xác minh LIVE mới nâng phiên bản. Không commit ảnh chữ ký hoặc dữ liệu đo lên repository công khai.

## Kiểm thử tự động
`node tests/v225-alcohol-routing.test.cjs` kiểm tra 12 tháng, ngày sai, nhầm năm/ID, trùng tên tháng, nhầm parent, thư mục đã trash và tách TEST. Giữ nguyên các bộ test V2.24. Mọi tài liệu TEST phải có chữ TEST/DRAFT, không để trong kho chính thức.


## Chốt kiểm soát hồ sơ V2.25
- Module server-only `server/manager-alcohol-evidence-v225.mjs` bổ sung tiền kiểm bắt buộc cho archive worker: lời khai boolean không đủ. Thiếu adapter bằng chứng tin cậy, hồ sơ đo đã xác minh, quyền còn hiệu lực hoặc phê duyệt chính xác ngày/ca/người ký/hash PDF thì dừng trước mọi thao tác Drive.
- Adapter phải đọc kho hạn chế truy cập từ máy chủ; không chuyển đối tượng do trình duyệt gửi thành hồ sơ đã duyệt. Bản này chưa có adapter production vì chưa có dữ liệu kiểm tra và quyền xác thực; không gọi từ cron. Việc xác thực chính chủ có thể thực hiện trên máy tính nội bộ, không cần điện thoại hoặc máy scan. Phiếu điện tử đã duyệt phải gắn nguồn đo, mã nhân sự, ngày/ca, thời gian, đơn vị đo và hash tài liệu. Không tự điền giá trị khi chưa có nguồn.
- Chữ ký được cấp phép và phê duyệt từng hồ sơ là hai việc riêng biệt. Không xác minh được một trong hai thì không ký hoặc lưu bản chính thức. Khi quyền thu hồi/hết hạn, phải dừng. Ảnh, dữ liệu đo, hash nguồn riêng tư không đưa vào trang công khai hoặc log ADMIN.
- Giao diện ADMIN/cron LIVE hiện vẫn giữ nguyên chế độ readiness/draft; adapter thật phải lưu các trạng thái tiền kiểm, mã ngày/ca và ID phê duyệt vào nhật ký ADMIN hạn chế truy cập. Lỗi ghi nhật ký phải chặn upload. Chưa tích hợp nhật ký mới vào LIVE.
- Chạy `node tests/v225-alcohol-evidence.test.cjs`: thiếu nguồn, sai ca/người/hồ sơ, hết hạn/thu hồi, sai hash PDF, lỗi audit, đảm bảo không gọi Drive. Chỉ fixture metadata trong bộ nhớ; không tạo biên bản giả và không ghi Drive thực.

## Tiếp nhận điện tử (hạ tầng thử nghiệm, chưa cài LIVE)
- `server/manager-alcohol-intake-v225.sql` là script chuẩn bị cho môi trường QA. Không tự cấp quyền: cần đối chiếu từng tài khoản Supabase của 7 cán bộ với mã nhân sự, bật mapping đã xác minh. ADMIN không được tự gửi thay cán bộ chỉ vì có quyền ADMIN.
- RPC `manager_alcohol_v225_submit_intake`: dùng phiên đăng nhập chính chủ, nhập ngày/ca, tham chiếu nguồn thực tế và từng dòng đối tượng, thời điểm, số đo, đơn vị đúng nguồn. Không tự điền 0 hay đơn vị; 0 được chấp nhận chỉ nếu người dùng nhập rõ. Request UUID ổn định khi retry, nội dung thay đổi cùng ID bị chặn. Trả về biên nhận PENDING_VERIFICATION, không phải biên bản đã ký. Chưa quy định kết luận đạt/không đạt hoặc mẫu trình bày.
- RPC `manager_alcohol_v225_intake_status`: ADMIN xem tối đa 100 biên nhận mới nhất, ngày/ca/cán bộ/trạng thái. Không trả kết quả đo, định danh người được đo, nguồn hoặc ảnh chữ ký. Chưa nối vào UI LIVE; các bảng không có quyền đọc/ghi trực tiếp từ trình duyệt.
- Chưa có quyền xác nhận số đo, duyệt hồ sơ hay ký. Việc tiếp nhận điện tử không tự mở cổng archive, không gọi Drive và không đổi lịch cron. Cần chốt quy trình duyệt, chính sách lưu giữ dữ liệu và mẫu chỉ sau khi nghiệp vụ xác nhận.
- Workflow riêng `V2.25 private intake database QA` dùng PostgreSQL riêng với tài khoản và dòng fixture TEST trong transaction rollback; không truy cập Supabase LIVE hoặc Drive.
