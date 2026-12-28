## V2.24 · Google Apps Script — kết nối TEST đã xác minh

- Google Apps Script chạy bằng tài khoản chủ kho, không dùng Service Account để ghi. Hai PDF nháp TEST từ Supabase (ca S/T, dữ liệu ngày thử 01/01/2027) đã upload thật vào thư mục TEST riêng, xác minh SHA-256, MIME, kích cỡ, đúng thư mục, ghi nhận ID vào sổ máy chủ. Chạy lại không còn việc, không tạo trùng. Hai mẫu TEST trước đó vẫn riêng trong thư mục TEST.
- ADMIN → Quản trị hệ thống → AUTO PDF NỒNG ĐỘ CỒN: hiển thị nhật ký TEST tách riêng, trạng thái từng ca và lượt. Kết quả TEST không xác nhận đã lưu biên bản chính thức.
- Giữ lịch đọc nguồn 08:30 / 18:30 ICT và 3 lượt bổ sung cách 5 phút. Ngày 28/12/2026, cả hai ca đã chạy đủ bốn lượt, tạo nháp, không ghi vào kho chính thức. Luồng upload TEST có giới hạn bốn lần claim (5 phút/lượt); chưa chạy thử lỗi thực tế/trigger tự động. Không bật trigger TEST vô hạn sau khi hết việc.
- Chính thức vẫn bị khóa do thiếu nguồn kết quả đo thật, quyền chữ ký theo ca, phê duyệt mẫu và xác minh đường dẫn kho chính thức. Không thay đổi quyền Drive, không dùng mẫu nháp thay báo cáo thật. Chưa có worker upload chính thức. Xem `apps-script/alcohol/README.md` và SQL `server/manager-alcohol-admin-test-v224.sql`.

## V2.23 · AUTO NỒNG ĐỘ CỒN (kiểm tra lịch thật và mẫu nháp)

- Supabase chạy 08:30 S và 18:30 C/T, kiểm tra lại 5/10/15 phút; mỗi ngày/ca/lượt có khóa duy nhất. Edge Function chỉ đọc lịch Drive trực tiếp, chọn mã đầu tiên S hoặc C/T trong 7 mã cán bộ, không chọn từ cache. Bỏ qua phát hành thật khi ngày/cột/nhân sự chưa xác minh; ô trống trước người dự kiến thì báo thiếu lịch. Mã dự kiến không phải xác nhận người đã kiểm tra hoặc ký.
- ADMIN xem nhật ký đọc nguồn, mã dự kiến, quyền truy cập thư mục năm/tháng và trạng thái. Hai mẫu PDF nháp S/T 2 trang được làm sạch từ hai bản nguồn: xóa ngày/giờ, tên, chữ ký, dấu Đạt; có banner CHƯA KIỂM TRA / CHƯA KÝ trên mỗi trang. Không đưa PDF gốc có chữ ký lên Pages.
- Thư mục đích là năm 2027, có đủ 12 thư mục tháng. Tài khoản máy chủ đọc lịch hiện không có quyền truy cập nơi lưu; không mở chia sẻ công khai hoặc cấp quyền writer cho tài khoản chỉ đọc lịch. Cần cấu hình tài khoản ghi Drive được chủ sở hữu cho phép, và kiểm tra khả năng ghi/lưu trữ (My Drive hoặc Shared Drive).
- **Chưa kích hoạt tạo/ký/upload báo cáo chính thức.** Cần nguồn số đo thật, xác nhận của người kiểm tra có quyền sử dụng chữ ký và mẫu chính thức đã duyệt. Máy chủ tạo bản nháp riêng theo ngày/ca và mã dự kiến, ghi rõ PLAN / DRAFT ONLY trên cả hai trang, không điền các trường đo hoặc chữ ký. ADMIN có thể tải bản nháp được kiểm tra hash; cache riêng tư tối đa 7 ngày (TEST tách riêng, không ghi nhật ký thật). Không tự đưa nháp vào thư mục chính thức. Core archive `server/manager-alcohol-archive-v223.mjs` kiểm tra điều kiện phê duyệt, hash của PDF, khóa ID bất biến, đúng thư mục, chống trùng và readback; hiện chỉ kiểm thử mô phỏng, chưa nối kho phê duyệt/Drive writer. Không coi thử mô phỏng là upload thật.
- SQL `server/manager-alcohol-readiness-v223.sql` và `server/manager-alcohol-drafts-v223.sql` thay đúng một cron cũ, giữ log readiness V2.21 tương thích. pg_net gọi Edge bằng token ngẫu nhiên một lần hết hạn, chỉ service_role được claim/finish, không ghi token vào nhật ký ADMIN. TEST server tách riêng, không tính báo cáo thật. Schema net do Supabase quản lý; quyền mặc định của extension không thể đổi từ postgres, đã kiểm tra REST chỉ expose public/graphql_public (net HTTP 406). Không expose net hoặc cấp quyền đăng nhập DB trực tiếp cho anon/authenticated; token một lần chỉ cho kiểm tra đọc, không phải khóa writer. Xác minh kết quả TEST trên Supabase: 2 ca đọc lịch Drive có ứng viên, Drive lưu trữ chưa có quyền.

## V2.22 · Lịch làm việc Google Drive

### AUTO ZALO V1.3.5 · Khắc phục ảnh nằm trong ô soạn

- Sau khi dán và xác minh đúng PNG, chờ tối đa 15 giây để ảnh, caption và nút Gửi ổn định; không dừng chỉ vì Zalo dựng lại nút hoặc ảnh cùng nguồn. Vẫn giữ một lần click/Enter, xác minh tin đi, không tự gửi lại khi chưa xác minh.
- Cài `SAGS-ZALO-WEB-V1.3.5.zip`, tắt bản cũ/bản TEST, reload extension và tab Zalo Web. Bản cũ phía dưới chỉ là lịch sử. Khi lỗi, đọc trạng thái trong popup tiện ích; nếu ảnh vẫn ở ô soạn, kiểm tra nhóm trực tiếp. Không tự mở khóa ngày chưa xác minh.
- Trong popup có THỬ ẢNH XE GIAO CA (NHÓM TEST): dùng bộ xuất PNG xe giao ca thật, dữ liệu trống và banner GỬI THỬ, không gọi claim nghiệp vụ. Chỉ gửi tới nhóm TEST/THỬ sau xác nhận.
- Kiểm thử DOM mô phỏng và lịch chạy nền không gửi nhóm thật; cần nghiệm thu trên Zalo Web thực tế tại TEST MANAGER.

- Phân biệt lỗi quyền đọc, lỗi tạm thời và lỗi xử lý; trạng thái nguồn lịch hiển thị rõ thời điểm đọc Drive thành công hoặc thời điểm lịch công bố. Tự kiểm tra lại khi trở vào LỊCH LÀM. Giữ nguyên FC, ngày lễ và dữ liệu đã chốt.
- Google Drive nguồn phải được cấp Viewer cho đúng Google Service Account; không mở chia sẻ công khai. Xem HDSD.

## V2.21 · Viber D+1 và theo dõi AUTO PDF nồng độ cồn

- Viber mặc định ngày mai (giờ Việt Nam) mỗi lần mở tab; có thể chọn ngày khác riêng cho Viber. Không khôi phục dòng QH.
- ADMIN: theo dõi điều kiện AUTO PDF 08:30 S / 18:30 T; tối đa ba lượt kiểm tra bổ sung cách 5 phút. **Chỉ theo dõi điều kiện, chưa tự xuất/ký/upload PDF.** Xem HDSD và `server/manager-alcohol-readiness-v221.sql`.

## V2.20 · Kho báo cáo, lịch làm việc và tra cứu văn bản

Bản sửa V2.20: tích hợp AUTO ZALO V1.3.4; xem HDSD.md để biết cách cài, điều kiện triển khai và các phần chưa xác minh.

- **AUTO ZALO V1.3.4:** bản TEST V1.3.3 đã được chủ dự án xác nhận tự gửi ảnh thật vào TEST MANAGER sau khi tải lại Chrome extension và Zalo Web. V1.3.4 giữ adapter gửi đã thử, thêm ping phiên bản, nạp lại content script vào duy nhất một tab Zalo khi thiếu receiver, khóa một lượt gửi, chỉ xác nhận khi thấy tin đi kèm ảnh/caption trong đúng nhóm và không đang gửi/lỗi. Không thử lại sau claim hoặc mất phản hồi; kiểm tra thủ công, không gửi trùng.
- Cài mới: tải `SAGS-ZALO-WEB-V1.3.4.zip`, giải nén, tắt/gỡ bản TEST V1.3.3 (và tránh chạy đồng thời bản cũ), vào chrome://extensions, bật chế độ nhà phát triển, tải thư mục giải nén; cấp quyền scripting cho chat.zalo.me. Mở duy nhất một tab Zalo Web đã đăng nhập. Thử 1 ảnh ở nhóm có chữ TEST/THỬ sau khi ghim, xác nhận. Nếu thấy ảnh trong cuộc trò chuyện mới coi là đạt. Không gửi ảnh mẫu vào nhóm nghiệp vụ.
- Để chạy chính thức: mở đúng nhóm nhận đã được quản lý phê duyệt, ghim, ADMIN vào MANAGER lưu cấu hình/cấp thiết bị. Chrome và máy PC phải bật, có Internet, không cần mở MANAGER. Alarm kiểm tra khoảng 30 giây/lần; chỉ gửi khi đủ các đơn vị theo cấu hình hiện hành và qua thời gian ổn định. Không đánh dấu SENT nếu chưa xác minh. Nếu DELIVERY_UNKNOWN kiểm tra cuộc trò chuyện trước, không tự gửi lại. V1.3.4 cần nghiệm thu alarm/nhận ảnh trên PC thật; CI dùng mô phỏng, không nhắn nhóm thật.


## V2.19 · Nhập lịch ARRIVAL/DEPARTURE và chuẩn hóa ảnh Tết

- **E-REPORT – Đổ ROSTER:** nhận DAILY_ROSTER hoặc báo cáo Excel ARRIVAL / DEPARTURE theo cấu trúc cột, kể cả sheet được đổi tên. Kiểm tra ngày khai thác, giữ chuyến có ## (kể cả số hiệu dạng đăng bạ) và giờ cộng ngày. File lịch một hướng không có ĐH/LD/LS: chỉ bổ sung chuyến và ô kế hoạch trống, giữ nguyên phân công, cặp chuyến, mã hồ sơ và các chuyến có sẵn; không đổi lịch gốc. Nếu chưa có phân công, hiển thị tất cả chuyến; không tự gán người. Nhập đúng ngày trên file và bấm LƯU ROSTER.
- **Ảnh xe giao ca Tết:** logo SAGS có tên **SAI GON CAM RANH GROUND SERVICES**; bỏ cụm CAM RANH CXR và đường phân cách bên cạnh, giữ ảnh sân bay và bố cục lịch.

## V2.18 · Chuẩn hóa thương hiệu trên ảnh xe giao ca Tết

- Sửa dòng chữ dưới logo SAGS thành **SAI GON CAM RANH** trên mẫu xuất ảnh Tết Đinh Mùi 2027 (PNG/PDF và Auto Zalo). Giữ nguyên cấu trúc lịch xe, dữ liệu và phần chữ CAM RANH CXR.

## V2.17 · Tết Đinh Mùi 2027 – tự lưu & đồng bộ

- **Xe giao ca:** mở tab tự chọn ngày mai theo giờ Việt Nam; đổi ngày riêng không đổi ngày khai thác của các tab khác. Giữ mốc giờ qua đêm, QA/IT mặc định và phân quyền cột. Giao diện gọn hơn.
- Số người/lý do được giữ cục bộ ngay khi nhập, gửi máy chủ sau khoảng 1 giây; thử lại mỗi 30 giây và khi có mạng. Ô trống khác số 0. Nếu có người khác thay đổi cùng ô, giữ nháp và yêu cầu kiểm tra/nhập lại; không ép ghi đè. Nút LƯU / ĐỒNG BỘ là tùy chọn, popup thành công chỉ sau khi máy chủ phản hồi. Auto Zalo vẫn dùng xác nhận bộ phận; tự xác nhận sau khi đủ toàn bộ giờ xe của bộ phận.
- Ảnh PNG/PDF và Auto Zalo dùng mẫu đỏ–vàng từ ảnh Tết đã duyệt, số liệu thực tế. Mẫu Tết áp dụng từ 27/12/2026 đến 14/02/2027; đếm ngược tính theo ngày trên ảnh đến 06/02/2027, trên tab tính từ hôm nay. Bỏ nhạc, hiệu ứng và giao diện lễ hội cũ khỏi bản triển khai.
- ROSTER: nhận dấu ## trước/sau số hiệu hoặc giữa cặp, giữ giờ/chặng/đăng bạ; không nhận chuyến sai cấu trúc. Nhập nhanh iOS/Android dùng chung ô số và thứ tự Next/Enter.
- TVJ: TÍCH BOX tích dòng xác nhận yêu cầu báo cáo hư hỏng khi đã kiểm tra thực tế và NIL thời gian, không ghi đè dữ liệu bất thường. Báo cáo nhanh tự đồng bộ nháp riêng theo tài khoản/ngày/ca; Lưu chính thức vẫn tạo phiên bản và popup xác nhận.

## V2.16 · Rà soát tận gốc – ổn định dữ liệu, offline và UI
- Lịch làm tự đọc lại bản công bố mỗi 30 giây khi đang xem, không cập nhật đè lên nội dung đang sửa hoặc đối chiếu. Ngày hôm nay được tính lại khi qua ngày. Nút điều hướng được khóa trong lúc tải/lưu.
- ERP: mở đường dẫn offline khi có mạng sẽ thử tải trang trước, chỉ dùng bản đã chuẩn bị khi mạng lỗi; giữ nguyên dữ liệu nháp, quyền, PDF.
- Báo cáo đêm: cô lập yêu cầu ảnh Viber và lịch bay khi đổi ngày, tránh ghi kết quả cũ vào màn hình mới; giải phóng tham chiếu các ô tra cứu khi dựng lại.
- Bộ đàm: dùng nền thẻ rõ chữ, bỏ blur lặp trên từng máy để giảm chi phí cuộn.
- Đồng bộ lịch làm ở đây là bản đã công bố trong MANAGER, không thay thế bước nhập/sync Drive tự động phía máy chủ. Không gửi tin Zalo hoặc ghi dữ liệu khai thác thật để kiểm thử.
- Giữ nguyên thanh nghiệp vụ bên trái và thao tác hiện có trên PC/mobile.

## V2.15 · Nhận tiếp bộ đàm – xác nhận bàn giao

Máy đang có người giữ được tách khỏi danh sách máy sẵn sàng; máy mình giữ chỉ hiện luồng ký trả/đổi. Mở nhóm Máy đang có người giữ để nhận tiếp khi thực sự được bàn giao. Trước khi chụp ảnh và xác nhận, xem tên người giữ, ca và giờ nhận. Chọn ca của mình; nếu cùng ca và cùng ngày ca (ca tối trước 08:00 thuộc ngày hôm trước), cảnh báo đỏ. Tích xác nhận đã được bàn giao trực tiếp đúng máy thì nút xác nhận mới mở. Đổi ca phải xác nhận lại. Nếu không tải được thông tin người giữ, làm mới rồi nhận. Máy chưa ký trả vẫn được nhận tiếp và lượt trước giữ nguyên dấu thiếu ký trả; không tạo giờ trả giả. Không liên kết lịch làm. Máy sẵn sàng và ký trả vẫn như cũ.

## V2.14 · Auto Zalo 1.3.2

Đã kiểm tra gửi ảnh mẫu trên Zalo Web với ảnh xem trước JPEG 800×300. Ảnh thử thành công chưa xác nhận lịch xe đã gửi. Trên đúng trình duyệt ghim nhóm, mở Quản trị hệ thống → Quản lý Auto Zalo · Xe giao ca. Nếu chưa cấp thiết bị, chọn đúng nhóm, bật tự động và lưu cấu hình. Giữ trình duyệt và Zalo Web mở, ô soạn trống. Sau khi đủ ĐH, PVHK và PVSĐ, hệ thống chờ hết khoảng thời gian đã cài đặt. Nếu chưa xác minh gửi, kiểm tra lịch sử nhóm trước khi xử lý thủ công để tránh trùng.

## V2.13 · Bộ đàm

Thiết bị → tìm mã hoặc người giữ → ký nhận, trả bằng ảnh trực tiếp. Mở Thêm thao tác để đổi máy, báo mất hoặc xem hồ sơ theo quyền. Quản lý và kho nằm trong •••. Truy soát ghép từng lượt nhận với lượt trả. Nhận tiếp vẫn lưu dấu thiếu ký trả của người trước.

Báo cáo → chọn ngày, tuần, tháng hoặc khoảng ngày và tất cả máy hoặc một máy → In / Lưu PDF → chọn Lưu dưới dạng PDF. Tổng quan bao gồm máy không phát sinh. Tên và bộ lọc ngoại lệ chỉ áp dụng cho phần chi tiết. Có thể kèm ảnh. Ngày tính theo GMT+7, gồm lượt giữ từ trước kỳ. Dấu — ở đầu/cuối kỳ nghĩa là không có người giữ được ghi nhận. Giờ báo mất là giờ khai báo. Không liên kết lịch làm hoặc tự trừ điểm.

## V2.12 – Hiển thị theo chiều rộng
Trong Hồ sơ & báo cáo, bộ lọc và nút xuất tự xuống hàng khi thiếu chỗ. Trên điện thoại, chọn khoảng ngày trực tiếp trong bộ lọc bộ đàm. Dùng Làm mới trong bộ đàm. Thanh công cụ Báo cáo nhanh, Xe giao ca và Phân quyền tự sắp xếp theo chiều rộng.

## V2.11 – Sổ bộ đàm độc lập
Chọn máy và ca sáng hoặc tối, chụp ảnh và xác nhận. Người giữ và ca lấy từ giao dịch. Không dùng lịch làm. Mở Hồ sơ để xem mọi ngày hoặc chọn khoảng ngày trong Hồ sơ & báo cáo. Báo mất ghi thông tin phát hiện và giờ báo. Quản lý xác nhận Đã tìm thấy, sau đó ký trả riêng. Quá ca không tự báo mất.

## V2.10 – Xác nhận ảnh bộ đàm trên điện thoại
Khi ký nhận, trả, trả thay hoặc đổi máy, thanh điều hướng tạm ẩn. Cuộn ảnh và ghi chú trong biểu mẫu. Nút Xác nhận ở cuối màn hình. Đóng hộp thoại để quay về điều hướng MANAGER.

## V2.9 – Sổ bộ đàm
- Ký nhận bộ đàm → chọn máy, chọn ca và chụp ảnh rõ mã máy. Trả cũng cần ảnh trực tiếp. Khi chưa ký trả vẫn có thể nhận máy khác. Nếu đang cầm máy còn lượt cũ, mở Nhận tiếp máy chưa ký trả, xác nhận và chụp ảnh mới. Không tự tạo giờ trả cũ.
- Quản lý → Hồ sơ máy để xem toàn bộ lịch sử và ảnh từng lượt. Hồ sơ & báo cáo → chọn ngày trong Bộ lọc rồi bấm Tuần (thứ hai đến chủ nhật) hoặc Tháng. Hôm nay đặt lại bộ lọc. Kỳ tính theo ngày ca nhận, giữ cả giờ trả sau kỳ. Máy đang giữ từ kỳ trước vẫn nằm ở Quản lý.
- Giữ mốc cảnh báo hiện hành 19h01 ca sáng, 08h30 ca tối. Trả trễ nằm trong tự trả. Thiếu ký cá nhân gồm trả thay và không ký trước lượt nhận tiếp. Không tự trừ điểm.

- Xuất Excel XML 4 trang tính và ảnh PNG tổng hợp. PDF kèm ảnh vẫn ở nhật ký, bộ lọc loại giao dịch chỉ áp dụng cho nhật ký. Ảnh lưu với sự kiện trong Supabase, chỉ tải khi xem hoặc in.
- Cơ sở dữ liệu hiện hữu áp dụng radio/ledger-v29.sql một lần sau các bản cập nhật bộ đàm trước đó.

## V2.8 – Đồng bộ Báo cáo nhanh và giảm tải khi cuộn
- Mở Báo cáo nhanh, chọn đúng ngày và ca. Nháp tự lưu sau khi dừng nhập. Chờ “Nháp đã đồng bộ” rồi mở cùng tài khoản trên máy khác. Khi đang mở, bấm Đồng bộ hoặc đợi 30 giây.
- LƯU ONLINE lưu nháp riêng nếu còn thiếu dữ liệu. Khi đủ, nút này lưu vào lịch sử chung theo phiên bản. Xuất PNG và JSON vẫn hoạt động như trước.
- Khi mất mạng, giữ nguyên dữ liệu trình duyệt, mở lại ca để thử đồng bộ. Khi có xung đột, xuất JSON trước khi chọn MỞ BẢN ONLINE. Báo cáo chung mới hơn được ưu tiên so với nháp cũ.
- Nền cuộn cùng trang và giảm hiệu ứng mờ ở các màn hình nghiệp vụ. Không cần cài thêm tiện ích.

## V2.7 – Báo cáo đêm
- Nhập bốn số thực tế QN đến, QN đi, QT đến, QT đi. Enter chuyển ô. Có phát sinh thì mở mục tương ứng và quay lại nhập nhanh.
- Chỉ xác nhận phần còn lại khi đã kiểm tra thực tế. Hệ thống chỉ điền ô trống theo nội dung xác nhận, giữ nguyên số đã nhập. Kiểm tra ảnh ngày mai trước khi xuất Word.
- Dùng Đến mục còn thiếu để bổ sung. Nháp, lịch sử và mẫu Word giữ nguyên.

## V2.6 – Quản lý AUTO ZALO
- ADMIN vào Quản trị hệ thống → Quản lý AUTO ZALO · Xe giao ca ngay dưới Phân quyền Cán bộ. Mở mục này để kiểm tra nhóm và cấu hình máy gửi. Mở nhóm muốn nhận trên Zalo Web, nhập tên và ghim trong tiện ích. Nhập cùng tên ở Quản lý AUTO ZALO, lưu cấu hình để đổi nhóm tự động. THỬ GỬI ẢNH gửi một ảnh mẫu sau khi xác nhận, không tính là gửi lịch xe. Máy chủ cũng nhận đơn vị khi đủ bảy ô xe cố định do đúng đơn vị lưu. Hỗ trợ ảnh chờ ngay trong vùng soạn và trong hộp thoại. Nếu còn ảnh nháp, kiểm tra đúng nhóm, ngày và ảnh trước khi gửi thủ công. Tiện ích không tự gửi lại nháp cũ. Tiện ích có thể chuyển từ cuộc trò chuyện khác có ô soạn trống chưa kích hoạt. Nếu có bản nháp hoặc ảnh đang chờ, tiện ích dừng để giữ nội dung. Nếu Zalo tạo lại nút Gửi sau khi nhập chú thích, tiện ích kiểm tra lại nhóm, ảnh và nút hiện tại. Lỗi sau khi dán sẽ hiện số ảnh và nút nhận diện được. Khi Zalo tạm khóa ô nhập sau khi dán, kiểm tra khay độc lập rồi kích hoạt lại ô nhập trước khi ghi chú thích. Bản 1.3.2 chỉ thực hiện một thao tác gửi. Khi khay có đúng một ảnh đã xác minh và không nhận được nút Gửi, tiện ích dùng Enter trong ô nhập đã xác nhận. Kết quả lần thử gần nhất được lưu trên máy gửi. Cập nhật tiện ích 1.3.2 và tải lại Zalo Web. Kiểm tra nhóm sẽ thử kích hoạt dòng nhập trống nếu nhóm đang chọn có đúng tên và ID. Không dán ảnh khi kiểm tra.

## V2.5 – AUTO ZALO 1.2.3
- Cập nhật tiện ích trên máy gửi, tải lại cả Zalo Web và MANAGER. Mở nhóm và giữ dòng nhóm hiển thị trong danh sách. Trong tiện ích chọn GHIM NHÓM ĐANG MỞ. ADMIN kiểm tra nhóm không gửi trước khi bật tự động.
- Hỗ trợ ô soạn trực tiếp trên chatInput và danh sách có cấu trúc mới. Thiếu ID nhóm, sai tên, có bản nháp hoặc chưa xác minh được ô soạn sẽ dừng.

## V2.4 – Công & Phép
- Vào Lịch làm việc → Công & Phép. Chọn tháng, tìm mã, bấm tên để xem phép cả năm. F là phép năm hiện tại, FC là phép cũ. NT không trừ phép. Số dư tạm tính bao gồm kế hoạch. HÙNG ADMIN không tính phép.
- ADMIN chọn tháng đã kết thúc → Đối chiếu Excel → kiểm tra tên, năm đã chọn và các ngày lệch → Chốt theo Excel. Dùng trang Đội ĐH-HDCX, ngày từ cột C. X và X8 so với S/C và ca COOR theo ngày làm, không quy đổi giờ. CT, ĐT, HO theo quy tắc công hiện có.
- Chỉ chốt người có đủ mã hợp lệ, tên khớp duy nhất. Người còn thiếu tiếp tục theo lịch. Muốn sửa, mở lại tháng và nhập lại bảng đầy đủ. Lịch gốc giữ nguyên.

## V2.3 – Lịch cập nhật và xe giao ca
Trên iPhone/iPad, chạm ô giờ 42.1 hoặc 42.3 để nhập 4 số bằng bàn phím trong biểu mẫu. Chạm đồng hồ để lấy giờ hiện tại. Tiếp chuyển sang ô kế.
Chọn lại file LB cùng ngày kể cả khi trùng tên. Bản mới cập nhật Lần 1, giữ lịch sử nhập. Nếu đã duyệt Lần 2, xác nhận riêng để sửa mốc so sánh Lần 1. Để cập nhật lịch có bãi đang sử dụng, nhập ARRIVAL + DEPARTURE và duyệt lại Lần 2. File cũ trong lịch sử không tự ghi đè.
Trên điện thoại, mỗi giờ xe có bốn ô đơn vị và tổng. Nhấn Tiếp để di chuyển giữa các ô được phép nhập. Lưu một lần cho cả hai chiều.

## V2.2 – Roster và giao diện
Thẻ chuyến hiển thị ETA có trong dữ liệu chuyến hoặc roster. Đổ lại roster để ẩn chuyến có giờ ChockOn hoặc ChockOff. Tìm số hiệu hoặc bấm Xem chuyến đã chèn / rút chèn để mở lại. Không điền các giờ chèn vào biểu mẫu.

DAILY_ROSTER đọc VJ775. như VJ775 trên từng chặng. Dấu chấm giữa mã vẫn báo sai. Tra cứu văn bản dùng màu theo nền. Trên điện thoại mở Thêm và cuộn trong bảng công cụ để xem các mục còn lại.

## V2.1 – Quyền CBTT
ADMIN vào Quản trị hệ thống → Tài khoản → Cấp CBTT hoặc Thu hồi CBTT. Cấp E-REPORT trước. Mẫu 54 và 94 yêu cầu cả hai quyền, kể cả ADMIN. Đăng nhập lại khi có mạng trên từng máy để cập nhật quyền. Máy offline dùng quyền đã lưu gần nhất. Thu hồi không xóa hồ sơ. Gói nhận có mẫu hạn chế cần quyền CBTT.

## V2.0 – ERP MY FLIGHT · MỞ MẪU TRỰC TIẾP

- Hiện ROSTER trên máy trước, kiểm tra khi vào màn hình và chuẩn bị ngày mai lúc rảnh (gộp yêu cầu, cửa sổ 5 phút, không polling). Hôm nay/ngày mai/ngày khác cùng ngày khai thác Manager. ↻ làm mới, ADMIN có ĐỔ ROSTER ngay trên danh sách.
- Mỗi thẻ chuyến có 7 nút theo trạng thái hồ sơ local; tìm trực tiếp số chuyến/đăng bạ trong tất cả ROSTER. Ưu tiên bản nháp, giờ kế hoạch; tiếp tục bản nháp gần nhất và hồ sơ hôm qua đúng ngày khai thác. Không suy diễn toàn chuyến hoàn tất.
- AC REG / AC REG NO / A/C REG tự điền vào 7 mẫu; bổ sung ô trống bản nháp chưa ký, không ghi đè đăng bạ đã nhập hoặc hồ sơ hoàn tất, cảnh báo khác đăng bạ. Không sao chép giờ thực tế/chữ ký giữa các mẫu.
- PDF GỘP: chọn mẫu đã có hồ sơ local của một chuyến và xuất PDF tham khảo, không FDS, không đổi trạng thái. Xuất riêng chính thức giữ kiểm tra hiện có.
- THÊM chứa tạo thủ công, nhận dữ liệu, lưu trữ, dọn dữ liệu, quyền offline, SERI. Giữ dữ liệu local, QR, phân quyền, PDF, tự co chữ, tối ưu PC. Nhớ vị trí/zoom khi đổi mẫu trong phiên hiện tại.

## V1.9 – ERP TỰ CO CHỮ TRONG Ô BIỂU MẪU

- Chung cho 7 mẫu ERP: nội dung dài tự giảm cỡ chữ để vừa ô; ô ghi chú giữ xuống dòng, nội dung ngắn trở lại cỡ chữ gốc khi đủ chỗ. Dữ liệu lưu giữ nguyên, xuất PDF dùng cùng bố cục; không thêm xử lý khi cuộn hoặc zoom, dùng được offline. Nội dung quá dài có thể rất nhỏ: nên dùng phần ghi chú/phụ lục thích hợp để dễ đọc.

## V1.8 – THEO DÕI PHÉP F / FC

- Trong Lịch làm việc, chọn THEO DÕI PHÉP; xem quỹ F năm hiện tại, FC năm trước, hành chính, lịch đến hôm nay, kế hoạch và số còn tạm tính; bấm chi tiết để xem từng tháng và ngày nghỉ. F và FC không trừ lẫn nhau. Chưa có quỹ/dữ liệu hiển thị —; không tự động hết hạn hoặc chuyển mã FC.
- ADMIN cập nhật từ file Drive phép đã cấu hình riêng hoặc chọn Nhập Excel phép (tab PHÉP YYYY); đối chiếu mã nhân viên với họ tên theo quy tắc tên + chữ cái đầu, xác nhận trước khi lưu. Chỉ lưu số phép của danh sách lịch làm; mã không rõ để trống. HÙNG ADMIN chỉ xuất hiện ở lịch làm, không theo dõi phép theo xác nhận của chủ dự án. Nguồn hành chính ưu tiên quỹ F; nếu chưa có nguồn, dùng hạn mức trong Công & phép. FC đầu năm được cấp riêng hoặc tạm tính từ số dư năm trước.
- Số dư tạm tính lấy số lớn hơn giữa hành chính và số mã lịch (đã qua + kế hoạch) ở từng tháng, không cộng hai nguồn. Chênh lệch/thiếu lịch được ghi rõ; lịch đến hôm nay không thay thế xác nhận chấm công. Các ngày FC năm sau được so sánh với cột chuyển năm của nguồn trước. Giữ nguyên phạm vi xem cán bộ/nhân viên và quyền chỉnh lịch; chỉ ADMIN nhập nguồn hành chính. Không ghi ngược file Drive. Nếu Drive service account thiếu quyền, dùng Excel.
- Cần migration server/v18-roster-leave.sql và Edge Function cxr-roster-drive; ID file và dữ liệu phép lưu riêng tại Supabase, không đưa lên GitHub.

## V1.7 – ERP PC cuộn tự nhiên

- Riêng ERP trên máy dùng chuột: bỏ nền gradient cố định toàn màn hình, blur, bóng đổ và chuyển động trang trí gây repaint; giữ màu sáng/tối, trạng thái nút và bố cục nghiệp vụ.
- PC từ 1024px có vùng cuộn biểu mẫu độc lập, cuộn tự nhiên của trình duyệt; thanh công cụ bên ngoài, giữ zoom và vị trí cuộn. Không chặn sự kiện wheel; không chỉnh tọa độ trên giấy, PDF, dữ liệu offline hoặc Mobile.

## V1.6 – ERP PC: cuộn, zoom và nhập liệu

- PC sử dụng biểu mẫu DOM trực tiếp, chỉ dựng bitmap độ phân giải gốc khi xuất PDF; zoom cập nhật theo khung hình. Tự lưu cục bộ gom thao tác nhập liên tiếp, giữ checkpoint và cảnh báo nếu lưu lỗi.
- ĐIỀN DẤU: ✓ TÍCH BOX, NIL, N/A. Chỉ áp dụng ô trống phù hợp; xác nhận checklist thực tế trước khi tích. Không ghi đè dữ liệu, tên, chữ ký hoặc PCS/KG nhập dở.
- ADMIN thấy ĐỔ ROSTER ở màn hình chọn chuyến kể cả khi đã chọn chuyến nhưng chưa mở biểu mẫu. Giữ nguyên quyền và dữ liệu offline.

## V1.5 – Lịch làm việc theo tuần

Cập nhật lịch từ Drive hoặc Excel. Quản lý quyền CÁN BỘ trong Quản lý tài khoản. Xem HDSD.md để nhập phép, kiểm tra lịch lễ và thống kê.

## V1.4 – ETA ADS-B theo số hiệu ROSTER

- Bảng điều hành PC vẫn ưu tiên DAILY_ROSTER đúng ngày và không ghi đè ETA đã nhập. Khi thiếu ETA, tra cứu theo callsign ICAO (AK204 → AXM204) theo nhóm tối đa 50 số hiệu, không còn giới hạn bán kính 500 km quanh CXR.
- Kiểm tra chuyến đến phù hợp trong cửa sổ giờ dự kiến, nguồn ADS-B mới, trạng thái trên không, hướng bay, đăng bạ nếu có và không trùng số hiệu. ETA có dấu ~ là ước tính theo khoảng cách đường chim bay và tốc độ mặt đất, không phải ETA chính thức của hãng hoặc Flightradar24.
- Chỉ PC dùng nguồn vị trí chung theo từng khung 20 phút; khóa API lưu server, không đưa vào trình duyệt. Hiển thị rõ thiếu khóa API, mất kết nối hoặc chưa có tín hiệu. Không tự tạo ETA nếu thiếu dữ liệu. Dùng thông tin chính thức khi điều phối khai thác.
- Nguồn FlyItalyADSB (CC BY-SA 4.0) cần cấu hình Edge Function Secret `FLYITALYADSB_API_KEY` hoặc Vault `cxr_flyitalyadsb_free`. Không cần nâng gói trả phí.

## V1.3 – E-REPORT PC / mobile, ngày khai thác đồng nhất

- Một ngày khai thác hiển thị trong E-REPORT, đồng bộ với MANAGER, lấy đúng ngày đang chọn khi mở module; giữ bản nháp trên máy theo từng ngày. Hôm nay/ngày mai theo giờ Việt Nam.
- MY FLIGHT tải ROSTER; TẤT CẢ CHUYẾN BAY / CHUYẾN CỦA TÔI lọc danh sách. PC căn hàng ngày và nút, 7 mẫu nằm ngang khi chưa mở biểu mẫu; toolbar gọn khi nhập liệu. Mobile có HOÀN TẤT trực tiếp trên thanh công cụ, vẫn chọn offline/online như cũ.
- Không đổi nghiệp vụ, PDF, FDS, dữ liệu và phân quyền; cache offline mới giữ bản trước.

## V1.2 – FDS V2.0.15 – Thu gọn mặc định

- Khi mở FDS, chỉ hiển thị nút FDS nhỏ; hàng đợi, trạng thái, chi tiết PDF và các nút xác nhận ẩn mặc định. Bấm nút FDS để mở lại, dấu − để thu gọn. FDS ! báo có nội dung cần kiểm tra. AUTO FDS vẫn chạy, giữ nguyên xác minh CR, cảnh báo đăng bạ và kết quả hoàn tất.
- Tải/cài đè ZIP V2.0.15 rồi tải lại trang FDS; bản 2.0.14 vẫn tương thích AUTO FDS trong thời gian cập nhật.

## V1.2 – Báo cáo Viber LO/JG, bổ sung hãng và chuyến phát sinh

- LO thuộc nhóm khách quốc tế; JG (Jiangsu Jingdong Cargo Airlines) vào Freighter/Cargo tự động. Hãng mới có thể thêm nhóm PAX quốc tế, CGO hoặc dòng riêng.
- Nhập chuyến phát sinh bằng số hiệu, chiều, sân bay, loại tàu, STA/STD giờ địa phương, tính chất và PAX tùy chọn. Dữ liệu bổ sung chỉ dùng cho ảnh Viber, lưu cục bộ theo tài khoản/ngày; lịch đã lưu luôn ưu tiên và loại trùng. Tổng số, so sánh và giờ đầu/cuối ngày tính lại tự động.
- Đưa Lịch bay lên đầu nhóm BTGĐ; sửa tương phản nút chọn Excel trong cả hai theme.

## V1.1 – Ưu tiên ROSTER trên trang chủ PC

- Chọn ngày khai thác tại trang chủ. Dashboard đọc bản DAILY_ROSTER đã lưu gần nhất đúng ngày và theo quyền tài khoản. Nhãn ROSTER hiển thị thời điểm cập nhật theo giờ Việt Nam. Danh sách, logo, số lượt, chặng và các mốc giờ lấy từ cùng một bản. Mỗi phút trang chủ kiểm tra lại lịch.
- Khi chưa có ROSTER khả dụng cho ngày đã chọn, nhãn Lịch MANAGER cho biết đang dùng lịch dự phòng. Nếu đọc lỗi, trang báo lỗi để tránh nhầm với lịch mới. Không ghép thêm chuyến từ lịch cũ khi đã có ROSTER.
- Giữ ETA và ETD trong lịch được chọn. Chỉ bổ sung ETA có dấu ~ nếu thiếu ETA và có tín hiệu ADS-B phù hợp. Khi đã kết nối nguồn, các PC dùng chung dữ liệu vị trí trong mỗi khung 20 phút. Bộ lọc quyền và đối chiếu chuyến chạy riêng cho từng yêu cầu. Không ghi đè ROSTER hay biểu mẫu E-REPORT.
- Dấu + là giờ ngày tiếp theo. Nút ↻ cạnh ngày cập nhật lịch ngay, vẫn dùng chung dữ liệu vị trí còn hạn.

## V1.0 – Trang chủ điều hành Cam Ranh

V1.0 tiếp nối V5.98. Giữ nguyên tài khoản, dữ liệu, bộ nhớ E-REPORT offline và quy tắc cập nhật khi an toàn.

- Trên PC, radar mặc định dùng ảnh vệ tinh. Chọn Bản đồ sáng để đổi nền, Vệ tinh để trở lại. Dùng ↻ trong khung radar để tải lại và ⛶ để phóng to. Biểu tượng và đường bay do PlaneTrack cung cấp. Radar gồm cả các chuyến bay ngang CXR.
- Chọn logo để lọc bảng đến và đi. Chọn Tất cả để bỏ lọc. JG hiện biểu tượng JDL. Điện thoại, máy tính bảng không tải radar hoặc chạy tính ETA.
- STA/STD, ETA/ETD đã nhập vẫn thuộc lịch MANAGER. Dấu ~ ở bảng đến là giờ ước tính từ khoảng cách thẳng và tốc độ mặt đất, tính theo giờ Việt Nam. Di chuột lên giờ để xem ETA trong lịch. Dấu + chỉ ngày hôm sau.
- Khi nguồn ADS-B đã được kết nối và có PC mở trang chủ, lần kiểm tra đầu tiên trong mỗi khung 20 phút dùng chung kết quả cho các máy. Lịch MANAGER vẫn làm mới mỗi phút. Không ghi ETA ước tính vào hồ sơ khai thác.
- Hệ thống chỉ tính cho chuyến trong lịch đến CXR có vị trí trên không phù hợp trong vùng thu gần sân bay, đối chiếu số hiệu, đăng bạ nếu có, hướng và thời gian. Không đảm bảo nhận được tín hiệu ngay khi cất cánh. Khi không đủ căn cứ, hết hạn ước tính hoặc mất nguồn, dùng lại ETA trong lịch. Dấu — là thiếu dữ liệu. Không suy ra đã phục vụ từ vị trí tàu.
- Xanh là sớm hoặc đúng giờ, cam là trễ dưới 30 phút và đỏ là từ 30 phút. Thông tin tham khảo, cần kiểm tra nguồn khai thác chính thức trước khi điều phối.
- Nguồn vị trí và giờ tính từ vị trí [FlyItalyADSB](https://flyitalyadsb.com/) theo [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Bản đồ dùng widget PlaneTrack. Logo thuộc từng hãng.

## V5.98 – Bảng điều hành CXR trên PC

- Trang chủ PC tự mở radar PlaneTrack tại Cam Ranh, có cả máy bay bay ngang. Dùng nút toàn màn hình để xem bản đồ lớn. Đến CXR mở danh sách chuyến đến trên Flightradar24. Radar luôn theo thời gian hiện tại, kể cả khi xem lịch ngày khác. Chuyển mục sẽ dừng radar.
- Lịch MANAGER mở theo ngày hôm nay tại Cam Ranh. Đổi ngày tại ô lịch riêng hoặc bấm Hôm nay. Lịch được đọc lại mỗi phút khi trang đang hiển thị, khi quay lại thẻ hoặc khi bấm ↻ cạnh ngày.
- Đếm từng lượt đến và đi. Bấm logo để lọc cả hai bảng, bấm lại hoặc chọn Tất cả để bỏ lọc. Các ô tổng hợp vẫn tính cả ngày. Dấu + là giờ ngày kế tiếp. Dấu — là chưa có thông tin xác nhận. Trễ tính theo chênh lệch giờ dự tính và giờ kế hoạch, không suy đoán đã phục vụ từ giờ hệ thống.
- Chỉ tài khoản có quyền nghiệp vụ lịch bay liên quan mới đọc lịch theo phân quyền hiện có. Điện thoại và máy tính bảng giữ giao diện V5.97.
- Logo dùng để nhận diện hãng, thuộc chủ sở hữu tương ứng. Nguồn gồm Soaring Symbols 0.6.6, E-REPORT-SAGS, JD Logistics (JG/JDL) và Kiwi (SU). Dùng mã hãng nếu chưa có logo.

## V5.97 – Radar Cam Ranh và đăng nhập kính xanh

- Trên PC có chuột hoặc bàn di và cửa sổ rộng từ 1024 px, vào Trang chủ → Radar Cam Ranh → Mở radar. Đồng hồ CXR dùng giờ Việt Nam, UTC dùng giờ quốc tế.
- Bản đồ PlaneTrack đặt tâm tại Cam Ranh và hiển thị cả chuyến bay ngang. Trong bảng VVCR, chọn Arrivals để xem chuyến đến, Departures để xem chuyến đi. Bấm số hiệu để mở thông tin chuyến trên PlaneTrack. Nút Chuyến đến CXR mở Flightradar24 ở thẻ riêng.
- Dữ liệu tham khảo có thể trễ hoặc thiếu. Dùng Tải lại nếu mất kết nối. Đóng radar hoặc chuyển mục để ngừng tải. Chỉ khi mở radar, trình duyệt mới kết nối tới PlaneTrack qua hai widget miễn phí, không dùng khóa API.
- Màn hình đăng nhập dùng kính xanh trong và ô nhập màu trắng. Điện thoại và máy tính bảng giữ giao diện nghiệp vụ cũ, không tải radar.

## V5.96 – Mystic Sapphire và độ tương phản
- Màn hình ROSTER, thông tin chuyến, Tiện ích, thanh công cụ và cửa sổ nhập liệu dùng chung màu giao diện. Nền tối chuyển sang xanh chàm. Nhãn và giờ nhập nhanh dùng màu chữ tương ứng với nền.
- Đổi chế độ trong Tài khoản. Với E-REPORT offline, chuẩn bị lại tài nguyên khi có mạng để nhận giao diện mới. Giữ nguyên biểu mẫu giấy và dữ liệu đã lưu.
- Báo cáo nhanh trên điện thoại dành khoảng trống cho thanh điều hướng bên dưới.

## V5.95 – Sapphire Crystal Glass
- Mở Tài khoản → Chuyển sang nền sáng hoặc Chuyển sang nền tối. Lựa chọn được lưu trên trình duyệt nếu bộ nhớ cục bộ khả dụng. Mặc định dùng nền xanh sapphire.
- Trang chủ hiển thị ảnh sân bay minh họa và các nghiệp vụ theo quyền hiện có. Ảnh nền chỉ dùng trên màn hình, không đưa vào biểu mẫu và báo cáo xuất file.

## V5.94 – Điều hướng và nhập liệu trên điện thoại, PC
- Bấm Nghiệp vụ để mở danh sách. Nhấn Esc để đóng và quay lại nút Nghiệp vụ. Có thể bấm ra ngoài hoặc chuyển thẳng sang Tài khoản.
- Xe giao ca hiển thị bảng gọn hơn trên điện thoại. Vuốt ngang trong bảng để xem các cột còn lại. Ngày và tên trực ban ở Báo cáo đêm tách dòng trên màn hình nhỏ.
- Tăng độ tương phản của nút, tiêu đề, trạng thái đồng bộ và các mục mở rộng trên nền tối. Giữ nguyên dữ liệu, quyền và mẫu xuất.

## V5.93 – BÁO CÁO NHANH / XE GIAO CA
- Bỏ tiêu đề và câu mặc định rút kinh nghiệm trong báo cáo nhanh; giữ nhận xét đã nhập và tương thích lịch sử cũ. Xuất xe giao ca bằng PNG tĩnh đúng ảnh xem trước, không xuất GIF; giữ PDF và Auto Zalo.

## V5.92 – BÁO CÁO NHANH CA TRỰC GỌN MỘT MÀN HÌNH
- Chọn ngoại lệ, kiểm tra mục còn lại và xuất ảnh nhanh/đầy đủ ngay màn hình nhập. Xác nhận hàng loạt chỉ khi người dùng đồng ý sau kiểm tra; giữ nguyên ghi chú, 9+10 nội dung và PNG chuẩn. Nút đã chọn xanh (bình thường) hoặc đỏ (ngoại lệ), có dấu ✓ ở cả theme sáng/tối; xuất tự đồng bộ như trước.

## V5.91 – AUTO ZALO THEO LƯỢT LƯU XE GIAO CA
- Người có quyền nhập xe ĐH (kể cả ADMIN), PVHK, PVSĐ bấm LƯU TẤT CẢ THAY ĐỔI theo ngày xe; không yêu cầu xác nhận dự báo. Đủ ba lượt lưu, giữ thời gian chờ và khóa chống gửi trùng; cấu hình máy gửi vẫn do ADMIN. Cần lưu lại một lần sau cập nhật.

## V5.90 – AUTO FDS V2.0.14 · KHÔNG GỬI LẠI BIỂU MẪU
- Bỏ reload sau POST xóa/upload CR hoặc trở về danh sách. Điều hướng GET mới sau khi trang trung gian about:blank đã commit; fallback dùng form GET, không tự xác nhận resubmit. Giữ khóa cấp PDF một lần, kiểm tra đúng ARR/DEP, xác nhận thay file và trạng thái chưa xác minh. Cập nhật tiện ích V2.0.14; giữ EREPORT offline, tài liệu và AUTO ZALO. Kiểm thử mô phỏng, cần nghiệm thu FDS thật.

## V5.89 – AUTO ZALO V1.2.2 · NHẬN DIỆN ZALO WEB HIỆN TẠI
- Tương thích DOM từ DevTools: #header, .header-title, .threadChat.group, danh sách hội thoại với anim-data-id nhóm g..., .conv-item.selected và ô nhập #chatInput/#input_line_0. Giữ kiểm tra tên/ID chính xác, ô trống, xem trước PNG và chống gửi trùng. Cập nhật tiện ích V1.2.2, tải lại Zalo Web, ghim và kiểm tra lại. Chưa nghiệm thu hộp thoại gửi ảnh hoặc tin đi trên Zalo thật.

## V5.88 – AUTO ZALO V1.2.1 – 3 ĐƠN VỊ XE GIAO CA
- Chỉ chờ ĐH, PVHK, PVSĐ (KTS) xác nhận D+1; không chờ Kho hàng hoặc QA/IT. QA/IT vẫn theo quy tắc tự tính/hiển thị hiện có. Chờ dữ liệu ổn định mặc định 5 phút, chống gửi trùng theo ngày/nhóm. Cập nhật tiện ích V1.2.1 trên PC gửi; migration `server/v588-zalo-three-units.sql` cập nhật RPC và trigger hiện hữu. Chưa nghiệm thu gửi Zalo thật.

## V5.87 – EREPORT COMPACT MOBILE
- Bố cục theo ảnh duyệt: header gọn, thông tin chuyến và trạng thái lưu trong một card, nhóm Tiện ích thu gọn chứa kế hoạch ROSTER, nhận đồng bộ, ảnh mạc ULD (nếu có) và zoom. Thanh 5 nút dùng cùng màu nền, không đổi chức năng.
- ROSTER: hàng ngày khai thác gọn, hôm nay/ngày mai, tải thủ công; nhận đồng bộ/nhận biểu mẫu đặt trong Bộ nhớ & sao lưu khi mobile. Đồng nhất màu nền sáng/tối, trạng thái lỗi và thành công dễ đọc. Giữ nguyên 7 mẫu và PDF gốc, quy trình FDS, AUTO ZALO, Supabase và dữ liệu offline.
- Dòng cố định “Copyright by Nguyễn Trung Kiên” chỉ ở đăng nhập và trang chủ MANAGER; không hiện trong các module, EREPORT offline hoặc PDF/báo cáo xuất ra.

## V5.86 – EREPORT MOBILE UI
- Mobile tối đa 767px: chọn ngày/ROSTER/chuyến/mẫu ở màn hình riêng; ROSTER vẫn tải thủ công. Khi mở mẫu, dock dưới gồm Nhập nhanh, Điền dấu (khi mẫu hỗ trợ), Chữ ký, PDF, Thêm. Dùng đúng handler hiện có, không đổi dữ liệu hoặc PDF. Thêm gồm BBBT/Về mẫu, máy tính, lưu trữ, hoàn tất, QR, toàn màn hình; toàn màn hình ẩn dock, nút Hiện công cụ phục hồi. Mũi tên VỀ ROSTER chờ lưu local thành công, giữ ngày và chuyến; chọn mẫu để mở lại. Nếu lưu lỗi, giữ nguyên màn hình để xử lý.
- Giữ nguyên 7 lựa chọn thực tế của bản V5.85 (42.1, 42.3, 55.1, 54, 94, TVJ, BBBT); không thêm 208 hoặc đổi tên mẫu. Màn hình chỉ đọc giao ca, desktop/tablet, quy trình FDS, AUTO ZALO, Supabase, biểu mẫu và hình học PDF giữ nguyên. Cache offline V5.86.

## V5.85 – AUTO ZALO BACKGROUND / không cần mở MANAGER
- Gỡ hoặc cập nhật tiện ích V1.1.0 thành V1.2.0 trên đúng một PC gửi. Chrome 120+, mở Zalo Web và đăng nhập, ghim chính xác nhóm. ADMIN mở MANAGER một lần, vào AUTO ZALO cấu hình tên nhóm và 1–120 phút, lưu để cấp mã thiết bị riêng. Không gửi mật khẩu, không lưu session ADMIN, không dùng service-role key. Sau khi cấp thành công có thể đóng MANAGER, chỉ giữ PC, Chrome, một tab Zalo Web và mạng hoạt động.
- Supabase là nguồn duy nhất: 4 phòng ĐH/PVHK/PVSĐ/Kho xác nhận, QA/IT không tính. Dữ liệu thay đổi đã lưu làm reset đồng hồ trên server. Tiện ích đánh thức bằng Chrome alarms (khoảng 30 giây, có thể chậm hơn tùy trình duyệt), dựng PNG ở offscreen document bằng đúng renderer và asset đóng gói, kiểm tra lại dữ liệu/nhóm và claim theo ngày+nhóm trước khi gửi. Khóa SENDING/SENT/DELIVERY_UNKNOWN không tự cấp lại; không gửi trùng. Chỉ ADMIN được thay đổi cấu hình Supabase; mã thiết bị chỉ truy cập snapshot xe D+1 và trạng thái gửi, có thể thu hồi bằng lưu lại/tắt. BỎ GHIM dừng máy gửi. 
- Cần cài migration server/v585-zalo-background.sql trước bản web; migration tạo schema riêng, RPC và trigger, mặc định không có thiết bị. Hạn chế: cần nghiệm thu Zalo thật, ảnh chụp không đủ xác nhận DOM thực tế; CI dùng mô phỏng, không gửi tin thật. Không cần duy trì phiên ADMIN trên MANAGER sau cấp thiết bị.

## V5.84 – AUTO ZALO PNG / cấu hình ADMIN
- Trong QUẢN TRỊ HỆ THỐNG, ADMIN trên PC gửi chọn tên nhóm Zalo bất kỳ (mặc định Phối hợp phục vụ), thời gian chờ 1–120 phút (mặc định 5), bật/tắt. Cấu hình lưu cục bộ trên PC gửi duy nhất; không đồng bộ cấu hình sang máy khác. Cài tiện ích V1.1.0, mở nhóm đúng tên trong một tab Zalo Web, ghim nhóm bằng ID và kiểm tra kết nối không gửi. Gửi thật mặc định tắt, chỉ bật sau nghiệm thu.
- ĐH, PVHK, PVSĐ, Kho hàng LƯU & XÁC NHẬN PHÒNG thành công trên máy chủ thì hoàn thành dù ô trống; IT/QA không tính. Không tự biến trống thành 0. Chờ đủ 4 xác nhận D+1 và dữ liệu đã lưu ổn định đủ thời gian; thay đổi xác nhận/giá trị xe đã lưu sẽ khởi động lại bộ đếm. Lần đầu quan sát đủ xác nhận, mở lại trang/mất kết nối/cấu hình thay đổi thì đếm lại để an toàn. Không theo dõi ô chưa lưu ở máy khác.
- Tự xuất PNG từ bộ render hiện có; không dùng GIF cho AUTO ZALO. Kiểm tra lại nguồn và nhóm trước gửi, không đè bản nháp, giữ chống gửi trùng theo ngày và ID nhóm trên PC gửi. Nếu không chắc đã gửi thì không tự gửi lại. Sau gửi, cập nhật thủ công.
- Giao diện Zalo thực tế cần nghiệm thu trên PC: ảnh chụp không xác định được DOM hoặc hành vi preview, nên adapter chỉ gửi khi xác minh đúng nhóm, ảnh/nội dung và nút gửi. CI mô phỏng không gửi thật. 

## V5.83 – EREPORT gọn và ROSTER cá nhân
- ĐIỀN DẤU có thêm ✓ TÍCH BOX: chỉ tích các ô checklist trống trong danh sách hợp lệ, xác nhận đã kiểm tra thực tế, giữ nguyên N/A/NIL và nội dung khác; lưu local, hiển thị và xuất PDF theo cơ chế dấu tích hiện có. Không tự tích ô lựa chọn loại trừ nhau.
- Sau TẢI ROSTER, mặc định lọc phần đầu mã tài khoản (ví dụ KIENNT), so khớp chính xác không phân biệt hoa/thường với LD/COR/LS. Nếu thiếu mã tài khoản, thông báo và hiển thị toàn bộ. SHOW THÊM hiển thị toàn bộ; CHUYẾN CỦA TÔI thu gọn, giữ chuyến đang chọn để không gián đoạn. Không đổi ROSTER gốc hoặc quyền; dữ liệu đầy đủ vẫn lưu offline.
- Gọn khối ngày và tải roster, tìm/chọn chuyến, mẫu ngay sát nhau, giữ thao tác nhận biểu mẫu, đồng bộ, tạo thủ công và công cụ lưu trữ. Không đổi mẫu/PDF hay dữ liệu nghiệp vụ.
- Phát hành sau khi đã chốt: CI đạt thì merge MAIN, publish/deploy và kiểm tra LIVE, không hỏi lại từng bước kỹ thuật.

## V5.82 – Chuẩn hóa nội dung hiển thị
- Mỗi màn hình dùng một tiêu đề chức năng ngắn, bỏ kicker lặp, banner khẩu hiệu/lễ hội và dòng nhắc chung ở footer. EREPORT, báo cáo nhanh, bộ đàm, kho dữ liệu và các màn hình dự báo dùng chung quy tắc này. Không thay nội dung ảnh, PDF, Word, mẫu giấy và báo cáo xuất.
- Chỉ giữ mô tả ngắn liên quan thao tác hoặc trạng thái; hướng dẫn dài không khẩn cấp đặt trong mục Hướng dẫn có thể mở. Không ẩn cảnh báo nghiệp vụ, xác nhận xóa/bàn giao, trạng thái dữ liệu, quyền, số liệu chưa xác nhận hay thông tin lỗi.
- Cập nhật cache EREPORT offline, giữ cache phiên bản trước; không thay đổi nghiệp vụ/dữ liệu hoặc AUTO ZALO đang nghiệm thu.

## V5.81 – Compact Dark Glass (giao diện MANAGER)
- Theo mẫu giao diện mobile đã duyệt: nền xanh đen/than chì, viền kính nhẹ, thanh điều hướng nổi bo tròn ở dưới với icon 18px, chữ 11px, vùng chạm 46px. Giữ đúng 3 mục Trang chủ/Nghiệp vụ/Tài khoản và quyền hiện có.
- Thẻ chức năng đều chiều cao, các nút và trường nhập cùng hệ Dark Glass; EREPORT toolbar đồng kích thước, chuyển/nhận QR không còn chiếm hai cột riêng trên mobile. Giữ phân biệt nút đang chọn, trạng thái cảnh báo, disabled và khả năng đọc; giữ nguyên ô trên giấy, mẫu in/PDF/Word, dữ liệu, phân quyền, radio, FDS, offline-first. Tài nguyên offline version mới, giữ cache liền trước. Không gộp AUTO ZALO V5.80 đang nghiệm thu riêng.

## V5.79 – Hiện chuyến đồng bộ trong Chuyến đã làm

Trên máy nhận, mở **E-REPORT → CHUYẾN ĐÃ LÀM HÔM NAY** cùng tài khoản. Chuyến vừa hoàn tất online hiện ở đầu danh sách trong thời hạn 5 phút. Bấm **NHẬN VÀ MỞ** để lưu biểu mẫu trên máy.

## V5.78 – Xuất PDF khi hồ sơ đang giao ca

Trong màn hình **Chờ nhận · Chỉ đọc**, chọn biểu mẫu và bản đã lưu rồi bấm **XUẤT PDF**. Trên iPhone/iPad, chọn **MỞ PDF** hoặc **CHIA SẺ / LƯU TỆP**. Thao tác xuất dùng bản đang xem và giữ nguyên trạng thái giao ca.

## V5.77 – Đồng bộ online EREPORT

Đăng nhập cùng tài khoản MANAGER trên PC và điện thoại. Mở biểu mẫu, bấm **HOÀN TẤT → HOÀN TẤT ONLINE (ĐỒNG BỘ PC)**, rồi chọn **NHẬN ĐỒNG BỘ** ở máy kia. **HOÀN TẤT OFFLINE** lưu vào thiết bị đang dùng. Gói chỉ chứa biểu mẫu đang mở, hết hiệu lực sau 5 phút và được xóa khi máy kia đã lưu thành công hoặc theo lịch dọn tự động. Chỉnh sửa riêng trên máy nhận được bảo vệ khi có xung đột.

## V5.76 – PDF trên iOS và ARR Delay

Sau khi tạo PDF trên iPhone hoặc iPad, chọn **CHIA SẺ / LƯU TỆP** hoặc **MỞ PDF**. Với FSAGS 42.1 và 42.3, EREPORT so sánh STA với CHOCK ON, hoặc ETA nếu chưa có CHOCK ON, để đánh dấu ARR Delay Yes và điền lý do TÀU VỀ TRỄ khi ô lý do còn trống.

## V5.75 – Giao diện glass đồng nhất

Dùng nền chuyển sắc và bề mặt bán trong suốt cho màn hình đăng nhập, thanh điều hướng và các phân hệ. Bản xem trước, nội dung in và biểu mẫu xuất giữ màu gốc.

## V5.74 – Ký trả thay và truy tìm bộ đàm

Quản lý bộ đàm mở **Quản lý → Ký trả thay** tại máy đang có người giữ, rồi chụp ảnh và xác nhận. Lịch sử lưu cả hai tên và ghi chú “Trả thay vì người nhận quên trả”. **Truy tìm** mở ngay lịch sử hôm nay. Chọn mã máy để tải lịch sử máy đó; mở **Bộ lọc** khi cần.

## V5.73 – Gọn nhãn giao diện Manager

Các nút trên trang chủ và menu bên trái chỉ hiện tên chức năng. Bỏ phụ đề lặp lại ở đầu phân hệ và trong các nhóm nhập Báo cáo đêm.

## V5.72 – Điền dấu trên thanh công cụ EREPORT

Bấm **ĐIỀN DẤU** cạnh **NHẬP NHANH**. Chọn **N/A** hoặc **NIL** cho các ô nhập trống và xác nhận các mục checklist đã kiểm tra để tự tích các ô vuông còn trống.

## V5.69 – Ảnh mạc ULD

Mở **Ảnh mạc ULD** trong mẫu 42.1, 42.3 hoặc 55.1. Chụp trực tiếp trên điện thoại hoặc chọn ảnh đã có. Tối đa 12 ảnh mỗi biểu mẫu, lưu trên thiết bị và tự đưa vào phụ lục trắng cuối PDF khi có ảnh.

## V5.68 – Nhập nhanh EREPORT

Mở thẳng bảng giờ trên mẫu 42.1 và 42.3. Thông tin bổ sung nằm dưới bảng và mở theo tiêu đề. Bỏ bộ lọc ARR/DEP và thanh điền dấu. Checklist chọn từng dòng trong một ô.

## V5.67 – Nhập nhanh EREPORT

Bỏ các nút tích và điền dấu hàng loạt trong Nhập nhanh. Các mục checklist vẫn có thể nhập riêng từng dòng. Nhãn, hướng dẫn và thông báo trong Nhập nhanh dùng màu tương phản theo giao diện sáng và tối. Trang chủ và Báo cáo đêm dùng nền phù hợp với màu chữ của từng chế độ.

## V5.66 – Quyền ĐỔ ROSTER
- Chỉ tài khoản ADMIN đang hoạt động, có quyền EREPORT được đổ/lưu DAILY_ROSTER online. ĐH và các tài khoản được cấp EREPORT vẫn tải và sử dụng ROSTER, không được ghi hoặc thay thế ROSTER chung. RLS máy chủ kiểm tra ADMIN và updated_by; không thay đổi dữ liệu ROSTER đã có. Áp dụng server/v566-roster-admin-only.sql.

## V5.66 – Bộ đàm: xác nhận bằng ảnh
- Nhận/trả/đổi bộ đàm không cần ký tay. Chụp ảnh trực tiếp, đóng dấu ngày giờ máy theo GMT+7, mã máy và thao tác; đổi máy vẫn cần 2 ảnh. Xác nhận theo tài khoản và lưu giờ giao dịch máy chủ. Chữ ký lịch sử giữ nguyên, giao dịch mới lưu NULL chữ ký; không dùng ảnh giả chữ ký. Migration `radio/photo-only-v566.sql` cần áp dụng trước khi phát hành giao diện.

## V5.66 – Nhắc cấp dải SERI BBBT theo thiết bị
- Ngay khi đăng nhập Manager online bằng tài khoản được cấp quyền EREPORT, hệ thống kiểm tra dải SERI đã lưu trong IndexedDB của trình duyệt này. Nếu chưa có hoặc đã sử dụng hết thì hỏi cấp dải, nhân viên chỉ cần chọn OK. Còn số thì không hỏi và không gọi RPC cấp dải mới, kể cả đổi tài khoản cùng trình duyệt.
- Nếu chọn Hủy, không nhắc lặp trong phiên với cùng dải; khi đăng nhập lần sau, hoặc chủ động bấm CẤP DẢI SERI CHO MÁY / CẤP SERI BBBT, có thể cấp lại. Hết dải thì hỏi khi cần số mới hoặc đăng nhập lại. Cần Internet để cấp dải, vẫn dùng số còn lại offline; không cấp số giả. Mỗi trình duyệt/hồ sơ trình duyệt có vùng lưu riêng, không đồng bộ dải qua sao lưu. Giữ nguyên RPC, bộ đếm nguyên tử, định dạng số và các biểu mẫu đã cấp.

## V5.65 – AVIATION LIQUID GLASS

- Giao diện điều hành thống nhất với nền navy, mặt kính và điểm nhấn cyan. Áp dụng tự động khi mở ứng dụng.

## V5.63 – BLACK DIAMOND
- Giao diện tối mặc định Black Diamond theo preview: obsidian, kính khói, viền vàng, độ bóng và chiều sâu; ảnh sân đỗ có sẵn ở trang chủ PC, không tạo dữ liệu minh họa. Giữ bố cục và nút nghiệp vụ, menu, báo cáo Viber/đêm, EREPORT shell và popup; giữ nguyên form giấy, PDF, PNG và Word. Mobile dùng gradient nhẹ, không blur diện rộng. Nút Sáng/Tối vẫn chuyển được và ghi nhớ lựa chọn sau khi nâng cấp lần đầu. Login giữ nguyên form trắng đã duyệt.
- Hoàn tất yêu cầu bổ sung LO vào PAX quốc tế: lịch 17/12/2026 xác nhận LO6107 WAW–CXR và LO6108 CXR–WAW, không charter theo nguồn, PAX TBA. LO mặc định không tính thêm chuyến ngoài lịch; cấu hình LO cũ tự được bỏ trùng, giữ các hãng tùy chỉnh khác.

## V5.62 – Ảnh Viber và bổ sung hãng hàng không
- Bỏ dấu * trên ảnh, vẫn báo rõ chuyến chưa phân loại và các ô chưa đủ dữ liệu. Mở BÁO CÁO VIBER → Bổ sung hãng hàng không, nhập mã 2 ký tự IATA, tên và nhóm (dòng hãng riêng hoặc PAX quốc tế); thêm/sửa/xóa, lưu theo tài khoản trên trình duyệt để dùng ngày sau. Mã hãng mặc định không được sửa/xóa. Hệ thống phân loại các chuyến theo mã và chặng thực tế, giữ ưu tiên CGO/CHT, không tạo hoặc cộng thêm chuyến thủ công. Hãng quốc tế bổ sung vào dòng PAXQT, hãng dòng riêng có dòng sản lượng và so sánh riêng. Áp dụng cùng cấu hình cho ảnh Viber trong báo cáo đêm. Giữ nguyên bố cục gốc nếu không cần thêm dòng; tự tăng chiều cao khi có hãng dòng riêng.

## V5.61 – BBBT tự điền FULL NAME
- Tự điền Người liên quan dòng 1 khi tạo hoặc mở lại bản nháp BBBT mới nhất chưa ký. Ưu tiên FULL NAME tài khoản đã xác nhận; nếu thiếu, chỉ dùng họ tên hợp lệ của mẫu chữ ký cá nhân đã lưu cùng tài khoản (không dùng mã nhân viên). Không tự chèn chữ ký, không ghi đè tên người khác, không sửa bản hoàn tất/PDF, bản lịch sử cũ hoặc hồ sơ khóa giao ca. Giữ nguyên SERI, nhập nhanh, dữ liệu IndexedDB và chế độ offline.

## V5.60 — EREPORT Desktop
- PC từ 1024px với chuột: thông tin chuyến ở trên, 7 mẫu bên trái, workspace bên phải; thanh nghiệp vụ NHẬP NHANH / CHỮ KÍ / HOÀN TẤT / XUẤT PDF / LƯU TRỮ / GIAO CA / THÊM. Máy tính, điền dấu và lối tắt BBBT nằm trong THÊM; GIAO CA chứa chuyển/nhận QR. LƯU TRỮ chứa bộ nhớ, sao lưu, dọn dữ liệu và lịch sử.
- Mobile, tablet cảm ứng, dữ liệu biểu mẫu IndexedDB, ảnh mẫu, PDF, chữ ký, SERI và quy tắc FDS giữ nguyên. Cơ chế phát hành sinh version.json từ APP_VERSION và giữ cache bản liền trước.

## V5.59 – Kiểm soát ảnh bộ đàm
- Ký nhận, ký trả và đổi máy chỉ chụp bằng camera trực tiếp trong MANAGER (getUserMedia), không mở thư viện ảnh hoặc chọn file. Ảnh được đóng dấu ngày giờ thiết bị tại lúc chụp, múi giờ Việt Nam GMT+7, kèm mã máy và NHẬN/TRẢ, lưu trực tiếp trong JPEG và hiện khi truy vết/PDF. Nếu không cấp quyền camera thì không thể chụp; không có fallback ảnh thư viện. Giờ giao dịch chính thức vẫn là signed_at do Supabase ghi. Đồng hồ thiết bị và nguồn camera có thể bị can thiệp trên thiết bị không tin cậy; không tuyên bố đây là chứng thực chống giả tuyệt đối. Đổi mã máy nhận phải chụp lại ảnh máy nhận.

## V5.59 – BÁO CÁO ĐÊM Compact UI
- Sáu mục thu gọn mặc định, mở một mục mỗi lần; xem trạng thái trên từng tiêu đề. Bảng sản lượng 2 hàng × 4 ô. DELAY ưu tiên số hiệu, phút trễ và lý do; mở GIỜ BAY / THÔNG TIN CHI TIẾT khi cần nhập giờ hoặc chỉnh nguồn. Ảnh Viber tự lấy nếu chưa có, không ghi đè ảnh đã lưu; thu gọn xem ảnh. LƯU TRỮ gom UPDATE, lịch sử, sao lưu/khôi phục JSON. Các xác nhận NIL/00 và kiểm tra trước khi xuất vẫn giữ nguyên; mẫu DOCX và engine xuất không đổi.

## V5.58 – Nhập DELAY theo số chuyến
- BÁO CÁO ĐÊM tự tải lịch đúng ngày chiều đêm. Nhập 774 hoặc VJ774 trong ô NHẬP NHANH SỐ CHUYẾN; Enter khi khớp duy nhất hoặc bấm chọn chuyến. Ô số hiệu trong dòng nhập tay cũng hỗ trợ tra cứu. Nếu nhiều hãng trùng phần số phải chọn đúng; không khớp vẫn nhập thủ công. Tự điền chiều, khu vực, chặng, STA/STD. Nguồn lịch hiện tại chưa có ETA/ETD/ATA/ATD; giữ trống để trực ban xác nhận, không lấy giờ dự kiến thay thực tế. Khi đủ giờ, tính phút trễ; cập nhật số delay dương vào ô trống hoặc ô đang khớp số cũ, không tự xác nhận NIL/00 hay ghi đè số nhập khác. Giữ nguyên Word và dữ liệu đã lưu.

## V5.57 – BÁO CÁO ĐÊM
- Mục riêng tại Trang chủ/Nghiệp vụ, dành cho DH được cấp quyền Báo cáo nhanh và ADMIN. Không thay đổi phân quyền báo cáo khác.
- Chọn ngày chiều đêm, tự tính ngày rạng sáng, lấy FULL NAME đã xác nhận (nhập tay nếu nguồn chưa có). Mục 1–3 và 4.1–4.3 yêu cầu xác nhận NIL hoặc nội dung phát sinh. Không mặc định NIL/00.
- Nhập sản lượng thực tế 1400–hết chuyến và 0400–0730; tự cộng tổng. Tải lịch dự kiến để chọn nhanh chuyến/chặng/STA/STD và tham chiếu, không tự gán lịch dự kiến thành sản lượng thực tế. Nhập ETA/ETD, ATA/ATD hoặc phút trễ đã xác nhận; chọn mốc STA/STD/ETD và thêm dấu + cho giờ ngày kế tiếp. So khớp số delay với danh sách từng chuyến, không xuất khi thiếu hoặc lệch.
- Mục 5 lấy đúng ngày kế tiếp từ bộ tạo ảnh Viber, dùng lựa chọn booking đã lưu nếu có; hiển thị chú ý khi nguồn thiếu/ước lượng. Có thể thay bằng PNG đúng ngày do trực ban xác nhận.
- Xuất DOCX bằng chính cấu trúc mẫu 15–16/12/2026 đã cung cấp: giữ quốc hiệu, tiêu ngữ, tên đơn vị, font, căn lề, bảng, mục 4.1–4.3, ảnh và chữ ký. Mẫu sạch tích hợp sẵn, bỏ số liệu/tên cá nhân cũ, chỉ chèn dữ liệu ca hiện tại. Mục 5 bắt đầu trang mới; báo cáo dài có thể phát sinh thêm trang để không cắt nội dung. PDF: mở DOCX bằng Word và Lưu thành PDF, không dùng bộ PDF chung làm đổi bố cục.
- Tự lưu nháp/lịch sử theo UID/ngày bằng IndexedDB trên thiết bị, không ghi dữ liệu báo cáo đêm lên Supabase; chỉ đọc lịch. Mở bản cũ tạo UPDATE, xuất Word phiên bản mới, sao lưu/khôi phục JSON cùng tài khoản, không ghi đè lịch sử/bản đang nhập; sao lưu khi đổi máy. Kiểm tra và tải file thực tế từ thư mục tải xuống.

## V5.56 – FULL NAME và thứ tự nhập giờ theo mẫu

- Email/mã đăng nhập và FULL NAME là hai dữ liệu riêng; ADMIN cập nhật họ và tên đầy đủ qua Quản lý tài khoản → Họ và tên. Không dùng mã tài khoản để tự điền. Tên đã xác nhận được lưu offline theo UID, viết in hoa khi đưa vào biểu mẫu. Bản nháp chưa ký có đúng mã tài khoản cũ sẽ được sửa khi mở lại; giữ nguyên tên người khác, chữ ký, hồ sơ đã hoàn tất, xuất PDF hoặc khóa bàn giao.
- Nhập trực tiếp trên biểu mẫu: thứ tự theo trang, hàng từ trên xuống và cột từ trái sang phải; riêng bảng chính 42.1/42.3 theo mục 5, 6, 7, 8 START–FINISH, 9 START–FINISH… 24; bảng giờ phụ đi sau bảng chính. Nhập nhanh cùng thứ tự trong bảng/nhóm được chọn; TIẾP, ENTER, TAB và SHIFT+TAB nhất quán. Không đổi tọa độ, mẫu PDF, giá trị giờ hoặc tự ký.

## V5.55 – Báo cáo Viber
- Bổ sung UQ (Urumqi Air) theo mã IATA, kiểm tra chuyến UQ2655/UQ2656 từ lịch 16/12/2026. Thống kê độc lập từng nhóm; không xóa số đã xác nhận khi nhóm khác chưa phân loại. Dấu * là số đã xác nhận nhưng còn chuyến có thể thuộc nhóm; dấu — là chưa đủ căn cứ. Liệt kê chuyến chưa phân loại, giữ bố cục ảnh và biểu đồ, không thay đổi dữ liệu nguồn.

## V5.55 – Xem lại biểu mẫu và QR sau bàn giao

- Sau khi CHUYỂN BIỂU MẪU, máy giao vẫn xem được tất cả mẫu đã lưu của chuyến, bản tự lưu và lịch sử phiên bản; có thể phóng to/thu nhỏ. Chỉ đọc, không nhập nhanh, ký, lưu, khôi phục ghi đè, hoàn tất hay xuất PDF ghi phiên bản mới. Không tạo mẫu chưa tồn tại hoặc cấp SERI mới trong chuyến bị khóa.
- Bấm XEM LẠI QR / TRẠNG THÁI để mở đúng giao dịch đã tạo trong thời hạn 24 giờ. Đóng popup để xem hồ sơ. Sau khi nhận thành công vẫn xem bản lưu, không phát QR để nhận lần nữa. Nếu chưa nhận và hủy được giao dịch, mở lại bản làm việc để tiếp tục sửa. QR/trạng thái cần MANAGER online, xem bản lưu hỗ trợ offline.
- Giữ nguyên checksum, quyền, RPC và khóa IndexedDB; không ghi đè dữ liệu người nhận. Cache V5.55 giữ phiên trước.

## V5.54 – THỬ NGHIỆM Mobile First · Soft Color UI

- Phạm vi: giao diện EREPORT; không thay đổi quy trình, dữ liệu, phân quyền, PDF, ảnh mẫu, tọa độ trường, QR hoặc logic offline. Nhánh thử nghiệm riêng, chưa phát hành MAIN.
- Mobile: 4 cột công cụ, icon đồng nhất và màu pastel dịu; CHUYỂN/NHẬN BIỂU MẪU nằm cạnh nhau mỗi nút nửa hàng. THÊM ở khối thông tin chuyến; LƯU TRỮ giữ các chức năng V5.53. Mốc chạm tối thiểu 44px, nút HOÀN TẤT riêng, hỗ trợ safe area hiện có.
- PC/tablet: 6 cột tự co; bảng màu sáng/tối, kiểm tra tương phản chữ 4.5:1; giữ trắng biểu mẫu gốc, không đưa màu giao diện vào PDF. Cache riêng V5.54 giữ phiên trước; không ép tải lại khi đang làm.

## V5.53 – Thanh công cụ EREPORT và chuyển biểu mẫu trực tiếp

- Mở chuyến và mẫu cần làm: các nút Máy tính, LƯU TRỮ, CHUYỂN BIỂU MẪU và NHẬN BIỂU MẪU nằm trực tiếp trên thanh công cụ. Bấm LƯU TRỮ để chọn LƯU NHÁP, LƯU DỮ LIỆU (JSON/chia sẻ), KHÔI PHỤC, Hồ sơ đã lưu hoặc Tạo nháp. Tự lưu không thay đổi. Nút HOÀN TẤT riêng; mục THÊM giữ FDS và dọn dữ liệu.
- Máy giao chọn CHUYỂN BIỂU MẪU, xác nhận khóa hồ sơ chuyến và tạo QR. Máy nhận vào EREPORT online, chọn NHẬN BIỂU MẪU rồi quét QR hoặc dán mã. Mã vẫn hạn 24 giờ, giữ nguyên phân quyền, checksum và xác nhận nhận hồ sơ. Offline chỉ nhập/lưu/xuất PDF; chuyển/nhận QR yêu cầu online.
- Thanh công cụ tự chia 4, 5 hoặc 6 cột theo chiều rộng, mục tiêu chạm tối thiểu 44px, không che biểu mẫu; giữ cache phiên trước, không đổi schema hoặc quy trình lưu cục bộ.

## V5.52 – Sửa nguồn FULL NAME tài khoản MANAGER thực tế

### V5.52 – Sửa kết nối Ký nhận bộ đàm

- Trong MANAGER, dùng trực tiếp Supabase client đang đăng nhập của đúng tài khoản và đúng iframe có quyền bộ đàm; không tải/khởi tạo SDK riêng. Vẫn xác thực tài khoản và kiểm tra quyền ký/quản lý bằng RPC hiện có.
- Mở trang bộ đàm độc lập: tự thử thư viện local, tải lại và bản dự phòng local; nếu lỗi, Làm mới thử lại. Không báo ký thành công khi chưa xác nhận máy chủ. Không thay đổi dữ liệu kho hoặc giao dịch ký nhận.


- Lấy FULL NAME từ ops_members.display_name đã đọc lúc đăng nhập (cùng tên hiển thị tài khoản), không phụ thuộc mẫu chữ ký; fallback metadata full_name/display_name nếu thiếu. Cache riêng theo UID để tiếp tục offline. Không lấy email làm họ tên.
- Khi mở biểu mẫu mới hoặc mở lại bản nháp chưa xuất/hoàn tất, tự bổ sung ô tên còn trống và chưa ký; không ghi đè tên đã có, hồ sơ đã ký ở ô tương ứng, hồ sơ giao ca/đang khóa. BBBT tiếp tục lấy Duty đúng mẫu nguồn.
- Sửa kiểm thử render SERI theo DOM hiện tại, tránh thao tác trên trang đã bị thay thế trong lúc tự lưu. Kiểm tra cả nguồn tên tài khoản thực tế của giao diện MANAGER.

## V5.51 – Tự điền FULL NAME tài khoản và sửa hiển thị SERI BBBT

- Ngày trên biểu mẫu và PDF hiển thị DD/MM/YYYY, kể cả Flight No./Date và BBBT. Giữ nguyên ngày ISO YYYY-MM-DD dùng trong hồ sơ, ROSTER, lưu trữ và truy vấn.

- Tạo biểu mẫu mới: lấy FULL NAME của tài khoản đang đăng nhập, lưu riêng theo UID để dùng offline; viết IN HOA giữ dấu. Không dùng tên mẫu chữ ký đã chỉnh để thay họ tên tài khoản, không tự ký, không ghi đè hồ sơ cũ. 42.1/42.3 điền cả ARR và DEP; 55.1 Loading Staff Full Name; 94 Checked by; 208 Name. Mẫu 54 chỉ điền đúng vị trí Load Planner/Supervisor khi ROSTER hoặc vai trò xác định được; không đoán.
- BBBT dòng 1: FULL NAME và Duty theo mẫu nguồn: 42.1/42.3 = Co-ordinator; 55.1 = Loading Supervisor. Mở độc lập không xác định được mẫu nguồn thì để Duty trống cho nhân viên điền. Giữ nguyên dữ liệu BBBT đã lưu.
- SERI giữ nguyên nội dung 6 chữ số và số đã cấp. Tăng vùng hiển thị theo chiều dọc, căn theo kích thước nét chữ thực tế, thu nhỏ vừa ô nếu cần; hiển thị và PDF dùng chung bitmap, không cắt phần trên chữ.

## V5.50 – Lưu trữ chủ động và SERI BBBT 6 chữ số

### V5.50 bổ sung – tự chuẩn bị offline và dọn dữ liệu

- Mở EREPORT hoặc tải ROSTER: nếu có dữ liệu đã tải thì sử dụng trên máy; tự chuẩn bị tài nguyên và quyền mở lại offline (hỏi cho phép một lần trên trình duyệt tin cậy). Không còn nút MỞ E-REPORT OFFLINE; không tự chuyển URL hoặc tải lại giao diện. Khi mất mạng, tiếp tục làm; mở lại URL Manager thường dùng sẽ vào shell offline. TẢI ROSTER/cấp dải/QR/FDS khi cần có mạng. Nếu đang ở shell dự phòng, KẾT NỐI MANAGER là thao tác chủ động quay lại hệ thống online. Sao lưu đã cấu hình vẫn hoạt động theo lịch.
- Bộ nhớ & sao lưu hoặc THÊM → DỌN DỮ LIỆU BIỂU MẪU: thống kê số biểu mẫu, bản ghi, dung lượng JSON ước tính; cho phép sao lưu JSON local trước khi xóa; nhập XÓA và xác nhận lần cuối. Xóa docs/working/recovery và phiên mở gần nhất chỉ của tài khoản hiện tại. Giữ ROSTER, chữ ký, tài khoản, SERI và tài nguyên offline. Bảo vệ khóa giao ca chưa xác nhận nhận; giữ metadata FDS/giao ca. Tạm dừng LAN để không tự nhập lại hồ sơ đã dọn; có thể chủ động chọn lại thư mục. Không xóa file đã tải ngoài ứng dụng. Không tự tải JSON khi dọn nếu không chọn sao lưu.


- LƯU NHÁP, HOÀN TẤT và XUẤT PDF không tự tải JSON. Bản nháp và lịch sử vẫn lưu cục bộ. THÊM → LƯU TRỮ DỮ LIỆU để chủ động tải JSON/chia sẻ; sau khi xuất PDF có nút lưu trữ hồ sơ vừa lưu. Sao lưu theo lịch đã thiết lập không thay đổi.
- SERI mới: SAGS CXR XXXXXX, 2 số đầu là dải thiết bị (01–99), 4 số cuối tăng từ 0001–9999. Máy dùng quyền EREPORT được cấp tự động khi chuẩn bị offline hoặc bấm Bộ nhớ & sao lưu → CẤP DẢI SERI CHO MÁY khi có mạng. Cùng trình duyệt dùng chung dải; không reset khi đổi ngày/tài khoản.
- Máy chưa có dải hoặc hết số phải kết nối Manager online để cấp thêm; không tạo số ngẫu nhiên. Máy mất dữ liệu/cài lại phải nhận dải mới. Không sao chép hồ sơ trình duyệt hoặc dải số giữa thiết bị. JSON chỉ sao lưu biểu mẫu, không sao chép bộ đếm. SERI cũ giữ nguyên; máy chủ chỉ lưu thông tin cấp dải, không đồng bộ nội dung EREPORT.
- Backend triển khai trước frontend: server/v550-bbbt-device-ranges.sql. Tổng tối đa 99 dải, mỗi dải 9.999 số. Dải cũ không tái sử dụng.

## V5.49 – Điền toàn bộ ô trống và nhập giờ liên tục

- ĐIỀN DẤU áp dụng trên toàn bộ các trang của biểu mẫu đang mở. Giữ nguyên ô đã nhập, chữ ký, ảnh, thông tin nhận dạng chuyến, ô tính tự động và PCS/KG đang nhập dở. Các ô lựa chọn loại trừ nhau vẫn nhập riêng.
- NHẬP NHANH GIỜ: bàn phím số, Next/Tab/Enter hoặc TIẾP → chuyển ô giờ kế tiếp trong danh sách đang hiển thị, tự chọn nội dung và cuộn đến ô. Giờ chưa hợp lệ không chuyển; ô cuối có XONG GIỜ. Tự lưu cục bộ, không đổi nghiệp vụ.
- Đồng bộ cache EREPORT offline V5.49; giữ V5.48 cho phiên cũ. Không đổi schema hay dữ liệu Supabase.

## V5.48 – EREPORT gọn trên Mobile và PC

- Thanh công cụ: NHẬP NHANH, CHỮ KÍ, BBBT, TOÀN MÀN / THU NHỎ, XUẤT PDF, LƯU NHÁP, THÊM. Mobile 4 cột, PC 8 cột; chức năng không áp dụng cho mẫu hiện tại không hiển thị. Khi cuộn xuống ở chế độ toàn màn, thanh công cụ thu gọn icon; cuộn lên để hiện lại.
- THÊM mở hộp công cụ nổi (bottom sheet trên Mobile): Khôi phục, Máy tính, Giao ca QR, JSON / Zalo, Hồ sơ đã lưu, Tạo nháp và FDS trên PC. Chọn thao tác hoặc Đóng để trở về biểu mẫu.
- HOÀN TẤT nằm ở thanh dưới; vẫn xác nhận trước khi lưu hoàn tất. Trạng thái tự lưu một dòng, giữ cảnh báo lỗi. Bỏ nút In / PDF bản nháp trùng lặp; dùng XUẤT PDF và chọn PDF nháp không FDS trong hộp kiểm tra khi có.
- Đồng bộ cache offline V5.48, giữ cache V5.45 cho phiên đang mở. Không đổi schema, dữ liệu, chữ ký, giao ca QR, cơ chế tự lưu/JSON hay FDS.

## V5.47 – Bộ đàm trong MANAGER, truy vết và tài khoản Mobile

- Mở Ký nhận bộ đàm ngay trong giao diện MANAGER, không tạo tab trình duyệt mới. Giữ nguyên quyền EREPORT và quyền QUẢN LÝ BỘ ĐÀM độc lập; không tự cấp quyền. Trở về Trang chủ từ thanh điều hướng; đóng biểu mẫu ký hoặc hoàn tất giao dịch trước khi chuyển.
- Người được cấp quyền quản lý chọn **Truy vết**; lọc ngày/khoảng ngày, ca, mã máy, họ tên hoặc loại giao dịch. Trong Quản lý bộ đàm, nút Truy tìm mở lịch sử mọi ngày của máy được chọn. Kết quả có phân trang; bấm Tải thêm đến hết trước khi xuất.
- Mỗi giao dịch có nút Ảnh / chữ ký để xem và tải từng ảnh gốc đang lưu trong Supabase. Chọn PDF không ảnh hoặc PDF kèm ảnh ký nhận (tối đa 60 giao dịch mỗi lượt để tránh quá tải thiết bị; chia nhỏ phạm vi nếu cần). Xuất qua hộp thoại In/Lưu PDF của trình duyệt. Không suy diễn ảnh thiếu và không chuyển dữ liệu lịch sử Firebase cũ sang Supabase.
- Quản trị hệ thống trên Mobile: thẻ tài khoản xếp dọc, nút quản lý 2 cột, tìm tên/email không dấu, giữ bộ lọc và thao tác cũ. PC giữ bảng. Không thay đổi schema, RLS, quyền, danh mục hoặc dữ liệu vận hành.

## V5.45 – Cập nhật phân quyền bộ đàm

Tất cả tài khoản MANAGER đang hoạt động có quyền EREPORT được ký nhận, trả, đổi máy và báo lỗi, không giới hạn phòng ban. Quyền QUẢN LÝ BỘ ĐÀM độc lập (ADMIN mặc định; cấp/thu hồi trong Quản lý bộ đàm > Phân quyền quản lý bộ đàm) mở giám sát, lịch sử, xử lý sự cố, xuất kho/cất kho; không tự cấp quyền EREPORT. Chỉ có quyền quản lý thì không ký nhận/trả/đổi. Tài khoản chỉ tra cứu văn bản RNS_ONLY không mở nghiệp vụ bộ đàm. Menu và trang chủ cập nhật sau khi nhận quyền từ máy chủ; RLS/RPC vẫn là nguồn quyết định. Giữ nguyên 17 mã máy, dữ liệu và quy trình EREPORT; không cấp quyền quản lý tự động cho nhân viên. Sửa kiểm thử trình duyệt theo ma trận quyền mới, giữ tất cả cổng CI trước deploy.

## V5.45 – QR giao ca, JSON/Zalo và thanh công cụ EREPORT

Mobile theo ảnh 2: icon nhỏ, nhãn phía dưới; 7 nút Nhập nhanh, Chữ ký, BBBT, Điền dấu, Thu nhỏ/Toàn màn hình, Xuất PDF, Thêm; màn hình rất hẹp tự xuống hàng. BBBT và điền dấu hiện trực tiếp, không đổi biểu mẫu PDF. Giao ca: trong Thêm chọn HOÀN TẤT TẠM THỜI · QR; lưu toàn bộ hồ sơ chuyến (các biểu mẫu đã làm, ảnh, chữ ký, revision, bản nháp và ghi nhận FDS), khóa hồ sơ trên trình duyệt giao, tải JSON tạm lên bucket riêng tư ereport-handover, mã QR hạn 24 giờ. Ca nhận đăng nhập MANAGER có quyền EREPORT, chọn NHẬN GIAO CA, quét camera hoặc dán mã. Chỉ một lượt claim; kiểm tra checksum, lưu nguyên gói trong transaction IndexedDB, không ghi đè hồ sơ khác, xác nhận máy chủ sau khi lưu thành công. QR cần Internet và mở MANAGER trực tuyến; nhập liệu bình thường vẫn offline. Ca giao kiểm tra trạng thái; hủy khi chưa claim, không tự mở khóa sau khi nhận. Xóa gói Storage sau xác nhận/hủy khi kết nối thành công; nếu lỗi thì ca giao kiểm tra lại để dọn. Chưa có tác vụ nền dọn file hết hạn, không coi hết hạn là đã xóa vật lý. Giữ UID người tạo gốc trong metadata giao ca; revision cục bộ thuộc tài khoản nhận để tiếp tục. Chỉ khóa thiết bị giao và chống ghi đè cục bộ, không phải khóa tập trung toàn bộ thiết bị offline. FDS: chuyển thông tin đã vào hàng đợi nếu có, không chuyển hàng đợi PDF, ca nhận xác nhận kiểm tra FDS thực tế trước khi upload lại. Tự yêu cầu tải JSON cùng tài khoản khi lưu revision hoặc xuất PDF; nút LƯU JSON / ZALO mở chia sẻ file trên thiết bị hỗ trợ, người dùng chọn Cloud của tôi và xác nhận. Không tự gửi Zalo; nếu không hỗ trợ thì tải JSON rồi gửi thủ công. Chỉ chia sẻ dữ liệu nghiệp vụ khi được công ty cho phép. Không xóa bản nháp IndexedDB. Đã kiểm thử SQL giao ca với upload mô phỏng, rollback, chưa nghiệm thu truyền file/camera hai thiết bị thật. Giữ nguyên bộ đàm V5.44, FDS V2.0.13, các nghiệp vụ khác.

## V5.44 – Quản lý bộ đàm và phân quyền riêng

Ký nhận bộ đàm có 3 mục: Ký nhận, Quản lý bộ đàm, Quản lý kho. ADMIN có quyền mặc định; trong Quản lý bộ đàm > Phân quyền quản lý bộ đàm, ADMIN tìm tài khoản đang hoạt động thuộc DH/KHO/KTS/PVHK và cấp/thu hồi một quyền duy nhất cho cả giám sát và kho, không cấp quyền ADMIN hoặc quyền báo cáo khác. Người được cấp quyền xem người giữ, giờ nhận, ca, quá ca (mốc 19:01/08:30 theo giờ VN và ca đã chọn), lịch sử nhận/trả/đổi theo ngày/ca hoặc mã máy, ảnh/chữ ký tải khi mở, in/lưu PDF các giao dịch đã tải, sự cố và xác nhận xử lý. Báo lỗi không tự cất kho; nếu cần ngừng dùng, thực hiện cất kho sau khi ký trả. Ca tối báo cáo theo ngày khai thác từ 08:00 đến trước 08:00 hôm sau, lọc ca đã ký; ca sáng theo ngày lịch. Tra cứu phân trang, tải thêm trước khi in nếu còn dữ liệu. Quyền và giao dịch kiểm tra trên Supabase bằng RLS và RPC; thu hồi quyền có hiệu lực ở máy chủ ngay. Giao diện làm mới khi mở lại/hiển thị hoặc bấm Làm mới, không có thông báo nền tự động. Đã kiểm thử SQL cấp/thu hồi, kiểm soát kho, sự cố, xem chứng từ và rollback. Chưa nghiệm thu giao diện trên thiết bị. Giữ nguyên EREPORT offline, FDS V2.0.13 và các nghiệp vụ khác; không Firebase.

## V5.43 – Danh mục 17 bộ đàm và Quản lý kho

Danh mục cố định ĐH01–ĐH15, TBĐH 01–02 (mã DB DH01–DH15, TBDH01–TBDH02). Tất cả mã được tạo sẵn trên Supabase với available=false, không tự mở ký nhận. ADMIN xem toàn bộ danh mục, trạng thái trong kho/chờ đối soát/sẵn sàng/đang sử dụng, điều chuyển Cất kho hoặc Xuất kho với lý do bắt buộc, xem 50 sự kiện điều chuyển gần nhất. Nhân viên chỉ thấy máy đã xuất kho còn trống hoặc máy mình đang giữ. Máy đang sử dụng phải ký trả trước khi cất kho. Nếu chưa kích hoạt, ADMIN xác nhận đối soát đủ 17 máy và ngừng ký tại hệ thống cũ trước khi xuất kho. Giao dịch kho khóa hàng cùng cơ chế nhận/trả/đổi, RLS và RPC giới hạn ADMIN, không thay dữ liệu thật khi kiểm thử rollback. Không thay EREPORT hoặc FDS; không dùng Firebase.

## V5.42 – Ký nhận bộ đàm thiết kế lại trên Supabase

Mục Ký nhận bộ đàm mở trang riêng, dùng tài khoản MANAGER hiện tại và dự án Supabase SAGSCXR-RNS, không còn Firebase SDK/cấu hình/module cũ. Nhận, trả, đổi máy, chọn ca, chụp ảnh và ký trực tiếp. Dữ liệu tách riêng manager_radio_config, manager_radio_devices, manager_radio_events; ảnh JPEG nén và chữ ký PNG lưu cùng giao dịch, không tải khi chỉ xem danh sách máy. RLS kiểm tra tài khoản hoạt động đúng đơn vị; máy chủ khóa giao dịch, một người một máy, chống gửi lặp bằng request UUID. ADMIN đối soát mã máy và xác nhận toàn bộ máy đã trả ở hệ thống cũ, ngừng ký ở đó trước khi mở lần đầu. Không tự chuyển lịch sử cũ, không tự coi máy đang giữ là trống. Giữ nguyên ERP cũ, EREPORT offline, các báo cáo khác và AUTO FDS V2.0.13. Đã kiểm thử SQL trong transaction rollback; chưa nghiệm thu camera/đăng nhập thực tế.

## V5.41 – Ký nhận bộ đàm riêng

Trang chủ > Ký nhận bộ đàm mở trang riêng trong tab mới, không thay đổi trạng thái biểu mẫu đang mở. Đăng nhập bằng tài khoản Firebase ERP cũ (không dùng mật khẩu Manager); kiểm tra hồ sơ active và quyền trên máy chủ. Chỉ nhận/trả/đổi máy, camera và chữ ký theo nguồn E-REPORT-SAGS V1.67 commit bd4e3a0f3ac8bdbed29a6159b6aff4cc1b5aeabe. Giữ nguyên module giao dịch gốc, kho Firebase và kho ảnh gốc hiện có; giao diện không hiện các mục quản trị/kho/báo cáo. Không thay Firebase Rules, Supabase Manager, EREPORT offline, PDF hoặc AUTO FDS V2.0.13. Menu riêng xuất hiện với tài khoản Manager trừ RNS-only; quyền ký thực tế do Firebase cũ kiểm soát. Cần nghiệm thu đăng nhập, camera và giao dịch thực tế từ tên miền Manager; chưa xác minh cấu hình CORS/API key cho tên miền mới.

## V5.40 – Giao diện tinh gọn và popup kết quả FDS V2.0.13

EREPORT: 4 thao tác chính Nhập nhanh, Chữ ký, Xuất PDF, Thêm; nút Điền dấu và Toàn màn hình/Thu nhỏ cùng nhóm điều khiển xem biểu mẫu, thông tin bộ nhớ & sao lưu thu gọn trong mục mở rộng. PC dùng hàng ngang; mobile dùng lưới 2 cột với chữ dễ đọc. Icon SVG nét đồng nhất theo chức năng, có nhãn truy cập, không đổi quyền hoặc quy trình nghiệp vụ. Không thay mẫu/PDF. AUTO FDS tự mở popup kết quả nổi sau khi xử lý ARR/DEP, liệt kê từng đầu chuyến, nút ĐÃ BIẾT; chỉ báo UPLOAD HOÀN THÀNH khi xác minh chính xác tất cả file, phân biệt CR có tài liệu nhưng chưa thấy tên và trường hợp cần kiểm tra. Giữ cơ chế an toàn không gửi lại, không tự ghi đè. Cập nhật tiện ích V2.0.13 và cache offline V5.40.

## V5.39 – AUTO FDS V2.0.12: mở hồ sơ DEP bằng Icon-PDF.gif

Nút File trong danh sách có thể là selection_up.png hoặc Icon-PDF.gif gọi openWin('DisplayPage.aspx?id=…','700','700'). Cả hai được nhận diện là nút mở hồ sơ, lấy ID động từ đúng dòng chuyến đã đối chiếu. Không suy ra CR đã có file từ icon PDF; mở popup rồi kiểm tra CR. CR trống tự upload; CR đã có đúng file không gửi trùng, thay file cũ vẫn cần xác nhận. Chờ đúng chế độ ARR/DEP trước lọc và chỉ điều hướng/reload danh sách một lần khi chuyển đầu chuyến. Giữ giao diện V5.38 và các chức năng khác.

## V5.38 – Giao diện hiện đại, chữ lớn dễ đọc

Nâng typography màn hình Manager và EREPORT online/offline: Segoe UI Variable/Segoe UI/system-ui hỗ trợ tiếng Việt, chữ nội dung 16 px, tiêu đề 24–36 px, menu 17 px trên PC, ô nhập giờ 36 px, chỉ số 30 px; tối ưu tương phản sáng/tối, bo góc và khoảng cách, giữ giao diện mobile gọn. Chỉ thay giao diện màn hình, không thay logic nghiệp vụ, dữ liệu, hình học biểu mẫu/PDF hoặc AUTO FDS V2.0.11. Cache offline theo phiên bản.

## V5.37 – AUTO FDS V2.0.11: đóng ARR và chuyển DEP khi CR có Download

Sau khi FDS tải lại đúng hồ sơ, nếu CR hiện Download và nút xóa CR đã nhận diện, không chờ tên PDF vô thời hạn; ghi nhận CR có tài liệu nhưng chưa xác minh chính xác tên PDF, đóng đúng popup 700 × 700 và tiếp tục đầu chuyến còn lại. Nếu tên PDF khớp thì ghi nhận đã xác minh. Worker hoàn tất và chuyển đích trong cùng luồng; khôi phục khi popup tự đóng, không gửi lại PDF đã cấp. Không tự xóa CR có sẵn. Cập nhật tiện ích V2.0.11, giữ nguyên nhập giờ Tab và chức năng khác. Chưa nghiệm thu FDS thật cho bản mới.

## V5.36 – Nhập giờ bằng Tab, nút điền dấu riêng

Nhập HHMM, Tab/Enter sang ô giờ tiếp, Shift+Tab về ô trước, Xong đóng; giữ kiểm tra giờ và lưu cục bộ. Nút ✓ / N/A / ╱ riêng theo nhóm, chỉ điền ô trống phù hợp, xác nhận trước khi điền. AUTO FDS giữ V2.0.10. Bộ nhớ offline cập nhật theo phiên bản.

## V5.35 – Tối ưu chữ ký và xuất PDF

Ký ARR/DEP/cả hai cập nhật trực tiếp ô chữ ký/họ tên, không dựng lại toàn bộ editor. Cache tối đa 8 ảnh chữ ký PNG đã giải mã trong phiên, giữ nguyên ảnh nguồn và hồ sơ offline, không đổi schema. Canvas trang có ảnh chuẩn bị JPEG .98 sau 350 ms ổn định, dùng lại đúng bitmap khi xuất; thay đổi nội dung/kích thước hủy cache, kiểm tra generation trước trả JPEG. Khi xuất PDF chính, không dựng lại editor giữa bước lưu revision và quay về danh sách. Hiển thị riêng thời gian tạo PDF trước bước chuyển FDS; PDF vẫn được tải trước FDS, luồng hàng đợi/kiểm tra đích giữ nguyên. Không giảm kích thước trang/độ phân giải hay chất lượng ảnh; không tự ký. Kiểm thử ảnh JPEG trùng byte và ký không thay DOM, giữ các test hồi quy. Không cam kết thời gian tuyệt đối nếu chưa đo trên thiết bị thật.

## V5.34 – Giao diện sáng/tối và PDF chỉ cảnh báo

Smart Form Check hiển thị toàn bộ lỗi/điểm cần kiểm tra, cho sửa tại chỗ hoặc VẪN XUẤT PDF, không bắt ghi lý do. PDF có cảnh báo mang hậu tố CANH_BAO và metadata EXPORTED_WITH_WARNINGS, không coi là đạt chuẩn. PDF nháp không FDS vẫn có; AUTO FDS theo cấu hình và đúng đích như trước. PCS/KG đang nhập dở vẫn cần hoàn tất hoặc bỏ phần dở để tránh mất dữ liệu; thiếu ô nghiệp vụ không chặn PDF. Hệ thống thiết kế screen-only dùng navy/teal, nền sáng/tối, đồng bộ shell, thẻ, nút, popup, nhập nhanh và màn hình offline, lưu lựa chọn trên trình duyệt. Giữ mẫu in/canvas gốc, không đảo màu giấy. Giao diện mặc định sáng, nút Sáng/Tối ở header và offline. FDS giữ 2.0.10; không thay dữ liệu Supabase hay quy trình nghiệp vụ khác. Kiểm thử desktop/tablet/mobile và PDF byte regression được duy trì.

## V5.33 – AUTO FDS V2.0.10: popup nhỏ riêng ARR/DEP

Sau đối chiếu đúng hàng và URL, worker tạo cửa sổ popup 700×700, chuyển quyền cấp file đúng tác vụ sang tab popup, giữ tab Flight Data làm danh sách cha. Không maximize hoặc resize cửa sổ chính. Xác minh tên PDF như cũ; nếu không có tên thì giữ submitted/chưa xác minh, không gửi lại. Khi chuyển đích, điều hướng tab danh sách cha và đóng đúng tab popup đã ghi nhận; không đóng cửa sổ khác. Kết quả cuối hiển thị tại danh sách cha. Trình duyệt có thể cho phép người dùng tự maximize; extension không khóa thao tác hệ điều hành. Cập nhật ZIP 2.0.10. Sửa smoke test điện thoại còn tìm nút tạo thủ công cũ. Chưa nghiệm thu FDS thật.

## V5.32 – Một nút TẠO BIỂU MẪU THỦ CÔNG

Đổi nhãn MANUAL thành TẠO BIỂU MẪU THỦ CÔNG, bấm mở ngay bảng nhập chuyến và chọn mẫu. Đồng bộ tiêu đề, hướng dẫn và kiểm thử; bỏ các nút tạo chuyến thủ công trùng lặp trong EREPORT. THEO ROSTER giữ nguyên, không đổi dữ liệu, lịch sử, tạo revision nháp của hồ sơ đang mở hoặc chức năng các module khác. FDS giữ V2.0.9.

## V5.31 – MANUAL mở thẳng bảng nhập chuyến

Bấm MANUAL mở trực tiếp bảng tạo chuyến thủ công, kể cả khi đang chọn nguồn MANUAL. Bỏ nút TẠO CHUYẾN THỦ CÔNG trùng chức năng ở màn hình chọn chuyến. Hủy bảng nhập không đổi hồ sơ/nguồn đang chọn. Khi tạo thành công giữ luồng mở biểu mẫu người dùng chọn; dữ liệu vẫn lưu offline. Sửa smoke test Manager theo nút TẢI ROSTER mới; giữ nguyên kiểm thử hồi quy. FDS V2.0.9 không thay đổi.

## V5.30 – EREPORT chỉ nhận chuyến ROSTER hoặc MANUAL

Bỏ nguồn LỊCH BAY và nút Tải lịch bay trong EREPORT. Mặc định THEO ROSTER; TẢI ROSTER chỉ đọc ops_ereport_roster theo ngày, lưu offline. MANUAL lọc chuyến thủ công, nút TẠO CHUYẾN THỦ CÔNG vẫn mở nhập tay. ROSTER chọn chuyến rồi tự chọn mẫu, không tạo sẵn. Các hồ sơ đã lưu theo nguồn lịch cũ vẫn mở lại từ lịch sử hoặc phiên đang làm, không cung cấp danh sách lịch cũ để nhận chuyến mới. Không xóa hồ sơ, không đổi lịch bay hay báo cáo các module khác. Giữ FDS V2.0.9, Smart Form Check và các quy tắc tự điền kế hoạch V5.26.

## V5.29 – AUTO FDS V2.0.9: không mở popup thừa, đóng đúng cửa sổ

Sau khi xác minh đúng hàng ARR/DEP và URL chi tiết, AUTO FDS điều hướng trực tiếp trong tab tác vụ, không bấm handler openWin của FDS, không resize/maximize cửa sổ. Nếu FDS vẫn tạo tab kết quả, cơ chế theo dõi và đóng tab liên quan V2.0.8 giữ nguyên. Với CR đã cấp PDF mà chưa xác minh tên, có nút XÁC NHẬN CR & ĐÓNG · TIẾP CHUYẾN (chỉ xác nhận sau đối chiếu đúng PDF), ĐÓNG · TIẾP CHUYẾN (CHƯA XÁC MINH), CHỈ ĐÓNG CỬA SỔ. Đóng đúng chi tiết đang hiển thị, giữ trạng thái submitted nếu chưa xác minh, không gửi lại ARR. Chỉ tiếp DEP còn chờ cùng hash/tên PDF/ngày, ưu tiên tab danh sách cha; không thay batch khác. CR màu vàng/Download không đủ chứng minh đúng tên PDF. Không bấm dấu X xóa CR. Cập nhật ZIP V2.0.9, Reload tiện ích, giữ nguyên hàng đợi. Chưa nghiệm thu FDS thật.

## V5.28 – Giữ nguyên vị trí nhập và làm rõ nguồn ROSTER

Khi lưu ô, ký, lưu nháp, Xong nhập nhanh hoặc render lại cùng hồ sơ, giữ vị trí cuộn thực tế của editor toàn màn hình, cuộn ngang biểu mẫu và mức zoom; chỉ phục hồi khi cùng tài khoản/ngày/chuyến/mẫu/document. Nhập hàng loạt giữ vị trí trong danh sách, nhóm ARR/DEP/KHÁC đang mở không bị reset khi render lại. Xuất PDF chính vẫn chuyển về chọn chuyến theo V5.24. THEO ROSTER hiện số chuyến lưu trên máy và hướng dẫn nếu chưa có dữ liệu. Nguồn ROSTER: ADMIN/ĐH lưu DAILY_ROSTER vào ops_ereport_roster theo ngày, tải lịch một lần để nhận dữ liệu; không tạo biểu mẫu tự động, không đổi nguồn lịch gốc, không thêm dữ liệu thực tế. FDS giữ V2.0.8.

## V5.27 – N/A / NIL / gạch chéo nhập nhanh

Bảng NHẬP NHANH có thanh ô đang chọn: chạm ô giờ/số/chữ rồi bấm N/A, NIL hoặc ╱ để lưu ngay. Nhập theo nhóm có N/A · NHÓM, NIL · NHÓM, ╱ · NHÓM, chỉ ô phù hợp còn trống, xác nhận số ô, giữ dữ liệu đã nhập kể cả 0, false và PCS/KG đang nhập dở; nhóm giờ theo ARR/DEP/KHÁC đang hiển thị. Popup từng ô và sửa lỗi SMART CHECK có ba nút lưu trực tiếp; wizard số có N/A, NIL, ╱ và giữ nút / kg để chuyển PCS sang KG. Checklist 54/94 có NIL hàng loạt và hiển thị NIL đúng. BBBT giữ chip nghiệp vụ riêng, popup ô phù hợp có dấu; không tự điền hàng loạt biên bản sự vụ. Không đánh đồng NIL với 0 hoặc ô trống, không bỏ qua Smart Form Check, không điền chữ ký/nhận diện. Giữ FDS V2.0.8 và offline.

## V5.26 – Tự điền thông tin kế hoạch từ ROSTER

Chỉ lấy ACRegNo, ACType, Route, STA, STD, ETA, ETD, ParkingBay, FlightType, Booking cùng số hiệu, ngày và tên phân công đã có từ V5.25. Mẫu mới tự điền đúng các ô có sẵn. Booking dạng ba số F/C/Y đi vào 42.1/42.3; không phải PAX thực tế. FlightType giữ nguyên để xem, không suy diễn thành TURNAROUND/NIGHT STOP. 55.1 giữ giờ HH:MM theo kiểu ô hiện có; ngày ARR/DEP riêng xem trong thông tin kế hoạch. 54/94 dùng ngày DEP theo lịch ROSTER, kể cả +1. Không nhập ChockOn/Off, ACDoorClose, PushBackTime, TotalPax, Baggage, Cargo, BookingCargo, LIRCargo hay thông tin khác ngoài whitelist. Không ký/tick tự động; không ghi đè hồ sơ cũ. Nút bổ sung ô trống chỉ áp dụng khi người dùng xác nhận. Đổ lại file ROSTER, tải lại lịch để lấy các cột mới. Không thay schema DB, không thay FDS V2.0.8, không đồng bộ biểu mẫu lên máy chủ.

## V5.25 – ROSTER là nguồn chọn chuyến thứ hai

E-REPORT có LỊCH BAY (mặc định) và THEO ROSTER. ADMIN/ĐH chọn ngày, ĐỔ ROSTER file DAILY_ROSTER, kiểm tra preview rồi LƯU ROSTER; nhân viên tải lịch đầu ngày để nhận cả hai danh sách trên máy. ROSTER giữ đúng cặp chuyến, ngày ARR/DEP, chặng, giờ, đăng bạ, bãi đỗ và nguyên chuỗi Grnd_Cor/Grnd_Ld/Grnd_Ls (không suy diễn dấu /). Không sửa ops_flights, không khớp ép vòng quay, không tạo hồ sơ khi đổ roster hoặc khi mới chọn chuyến ROSTER; chọn mẫu sau. Dữ liệu phân công/lịch ROSTER chung lưu trong ops_ereport_roster, RLS giới hạn quyền ghi ADMIN/ĐH, quyền đọc EREPORT; biểu mẫu vẫn lưu offline. ID nguồn ROSTER độc lập lịch gốc, hồ sơ cũ vẫn mở được từ lịch sử. File mẫu 13/12 không tự đưa lên dữ liệu thật. Không đổi FDS V2.0.8. Nếu file lỗi/trùng/ngày không khớp phải sửa trước khi lưu.

## V5.24 – Xuất PDF xong chọn chuyến tiếp và CHUYẾN ĐÃ LÀM HÔM NAY

Nút XUẤT PDF chính (kể cả chọn PDF NHÁP trong cửa sổ kiểm tra) chỉ trở về CHỌN CHUYẾN BAY sau khi đã tạo PDF, lưu revision cục bộ và yêu cầu trình duyệt tải file; nếu có FDS thì chờ phản hồi bàn giao hàng đợi, không chờ upload hoàn tất. Giữ nguyên ngày khai thác/lịch đã tải, bỏ chọn chuyến và xóa phiên mở lại cũ; không mất dữ liệu. Nếu chưa lưu/tạo PDF được, giữ nguyên biểu mẫu. Nút In / PDF bản nháp trong THÊM vẫn ở lại hồ sơ để xem bản nháp hoặc quay lại biểu mẫu trước khi làm BBBT. Tab CHUYẾN ĐÃ LÀM HÔM NAY gộp các mẫu theo ID chuyến + ngày khai thác, mặc định lọc hoạt động hôm nay theo giờ Việt Nam, hỗ trợ tất cả ngày/tìm kiếm/ngày khai thác/trạng thái. Mỗi mẫu mở lại đúng hồ sơ, tiếp tục sửa, lưu phiên bản mới; nhãn PDF nháp/đã kiểm tra, phạm vi ARR/DEP và số revision nếu có. Không coi tải PDF là đã xác minh FDS. Không đổi giao diện tổng thể, không đổi extension V2.0.8, dữ liệu EREPORT vẫn offline.

## V5.23 – AUTO FDS V2.0.8 và sửa lỗi ngay trong SMART FORM CHECK

Sửa kiểm thử quyền extension: whitelist chính xác storage + webNavigation, hai host hiện có; không mở quyền toàn bộ URL. Mô phỏng đóng tab phải xóa tab khỏi dữ liệu mock để không tính lại cùng tab.

Theo dõi tab kết quả FDS do tab tự động tạo qua browser webNavigation (kể cả noopener); chỉ xác nhận đúng URL hồ sơ, đúng tiêu đề và đúng tên PDF. Tab kết quả được xác minh có thể hoàn tất đích và chuyển sang DEP trực tiếp; nếu chưa thấy tên PDF, quay lại tab chính để đối chiếu, không gửi lại. Đóng tab kết quả thuộc tác vụ đã xác minh nguồn mở và URL, không đóng tab người dùng mở riêng hoặc URL không khớp. Thêm quyền webNavigation để nhận diện nguồn mở tab. Sửa lỗi ngay từ bảng kiểm tra: mở popup đúng ô trên danh sách còn mở, lưu xong tự đóng popup, kiểm tra lại và bỏ lỗi đã khắc phục; Enter lưu ô nhập một dòng, giữ phạm vi ARR/DEP. Không cần bấm xuất PDF lại giữa các lần sửa. Không sửa quy tắc nghiệp vụ, giữ offline; chưa nghiệm thu FDS thật. Cập nhật ZIP V2.0.8 và Reload tiện ích.

## V5.22 – SMART FORM CHECK offline (giai đoạn 1)

Sửa regression test lưu PDF để kiểm tra metadata form_check và đảm bảo PDF nháp không gọi FDS; giữ nguyên bộ kiểm tra nghiệp vụ.

Bấm XUẤT PDF để kiểm tra đúng phạm vi ARR/DEP; chuyến có cả hai đầu hiển thị chọn ARR, DEP, ARR + DEP, gợi ý theo phạm vi phục vụ/chữ ký. Kiểm tra 7 mẫu đang dùng, gom lỗi theo nhóm và mở thẳng ô cần sửa. Rule cục bộ không gọi AI, không gửi dữ liệu biểu mẫu lên Supabase, không tự tick, ký hoặc thay dữ liệu. Lỗi thiếu dữ liệu cốt lõi (ví dụ PAX đi + bag nhưng thiếu LIR/BAG MATCHED, ARR PAX có nhưng 42.3 thiếu hành lý), sai số liệu có thể xác định và các cặp giờ bắt buộc chặn xuất PDF đã kiểm tra; tình huống hiếm, checklist chưa đủ căn cứ SOP, sự khác biệt lịch, giờ/ngoại lệ và điều kiện hãng là cảnh báo có lý do xác nhận. Không buộc công đoạn DEP khi kiểm tra ARR; qua 00:00 xử lý cặp giờ rõ ràng, cảnh báo trình tự nghi vấn. PDF NHÁP luôn được tải cục bộ, tên _NHAP, không đưa vào FDS. Lưu kết quả check (mã rule, trường, phạm vi, lý do, thời điểm) trong revision cục bộ. PDF đã kiểm tra chỉ đưa vào CR cho mẫu 42.1/42.3, đúng đích đã chọn; 55.1/54/94/TVJ/BBBT chưa xác nhận ánh xạ loại chứng từ trên FDS nên chỉ xuất PDF cục bộ, tránh thay nhầm CR. Mục checklist upload FDS chưa được coi là đã thực hiện chỉ vì xuất PDF. Bản này là triển khai theo nhóm quy tắc ưu tiên, không tuyên bố đủ 192 rule đã phê duyệt; chưa tích hợp đối chiếu chéo nhiều hồ sơ/AI, chưa nghiệm thu WI/SOP hoặc FDS thật. Extension V2.0.7 không đổi.

## V5.21 – Chọn ký ARR / DEP / cả hai

Trên mẫu 42.1 và 42.3, nút CHỮ KÍ mở ba lựa chọn KÝ ARR, KÝ DEP, KÝ CẢ 2. Mỗi lựa chọn chỉ điền họ tên và mẫu chữ ký đã lưu vào đúng vùng được chọn, không phụ thuộc tự động vào TURNAROUND/DEPARTURE/NIGHT STOP, không sửa loại phục vụ và không thay chữ ký phía còn lại. Khi ô đã có nội dung khác, xác nhận thay thế; khi chưa có mẫu thì thiết lập một lần. Chữ ký được lưu trên thiết bị, dùng offline. Các mẫu khác giữ cách ký riêng hiện có. AUTO FDS V2.0.7 không thay đổi, không cần cài lại nếu đang dùng đúng V2.0.7.

## V5.20 – AUTO FDS V2.0.7: nhiều lần xuất PDF và thay CR

Mỗi phiên bản tên PDF mới được đưa vào hàng đợi riêng kể cả nội dung giống bản cũ; chống gửi lại cùng tên và hash. AUTO FDS tìm đúng ARR/DEP như trước. Nếu CR đã có file, nhận diện đúng input image ctl22_ImageButton1 / ctl22$ImageButton1 / del.gif (title Delele) trong vùng CR duy nhất, hiện xác nhận từng đích với tên file cũ nếu FDS hiển thị, tên file mới và thông tin chuyến. Chỉ sau khi đồng ý mới bấm xóa một lần, kiểm tra lại CR trống rồi upload. Nếu không xác minh được nút xóa/trang/CR trống thì giữ trạng thái chờ kiểm tra, không tự xóa lại, chuyển đích còn lại. Không tự xóa các chứng từ khác. Cập nhật extension V2.0.7, không gỡ bản cũ. Chưa kiểm thử trên FDS thật; selector do người dùng cung cấp. Các tính năng offline, chữ ký và mobile giữ nguyên.

## V5.19 – AUTO FDS V2.0.6: tiếp tục sau cảnh báo thiếu dữ liệu

Sau khi đã cấp PDF vào đúng CR, chỉ xử lý popup thông tin thiếu dữ liệu nhận diện được (alert gốc hoặc hộp thoại DOM chỉ có một nút đóng); lưu nội dung cảnh báo và tiếp tục xác minh CR rồi chuyển đích ARR/DEP còn chờ. Không xác nhận hộp thoại xóa/ghi đè/confirm, không sửa dữ liệu thiếu, không upload lại ARR đã cấp, không ghi đè CR. Nếu chưa xác minh được tên PDF thì giữ trạng thái đã cấp/chưa xác minh và vẫn chuyển DEP độc lập. Không thêm quyền extension. Cài đè V2.0.6 và Reload tiện ích, không gỡ cài đặt để giữ hàng đợi. Kiểm thử mô phỏng cảnh báo thiếu dữ liệu; chưa có nguyên văn popup hoặc kiểm thử FDS thật. Sửa kiểm thử cache V5.18 bị lệch phiên bản. Giữ trạng thái menu THÊM khi tải lại cùng màn hình hồ sơ; mặc định thu gọn khi chuyển biểu mẫu/chuyến hoặc đổi chế độ toàn màn hình. Kiểm thử chờ màn hình hồ sơ mới dựng xong trước khi thao tác tiếp.

## V5.18 – Chữ ký tự lưu và màn hình nhập gọn

Họ tên và mẫu chữ ký hợp lệ tự lưu cục bộ theo UID khi hoàn tất ký/vẽ hoặc chọn ảnh, hoặc đổi họ tên; sử dụng lại sau reload và khi offline. Chỉ chèn chữ ký vào biểu mẫu khi nhân viên xác nhận ký; dùng Đổi mẫu để thay hoặc chức năng Xóa sạch mẫu đã lưu để xóa. Không đồng bộ chữ ký EREPORT lên Supabase. Thanh nhập chỉ còn Nhập nhanh, Chữ kí, Xuất PDF, Thu nhỏ/Toàn màn hình, Thêm; Lưu nháp, Hoàn tất, BBBT, máy tính, hồ sơ đã lưu, khôi phục, in bản nháp và cấu hình FDS nằm trong Thêm, mặc định thu gọn. AUTO FDS vẫn chỉ dành cho PC. Chữ ký và hồ sơ chỉ được lưu trên thiết bị/trình duyệt đang dùng; không tự chuyển sang thiết bị khác.

## V5.17 – AUTO FDS chỉ dành cho PC

Ẩn toàn bộ khối FDS ARR / DEP / CR trên điện thoại và tablet, kể cả khi kết nối chuột hoặc dùng chế độ desktop nếu trình duyệt còn cung cấp dấu hiệu nhận diện thiết bị. Mobile không gửi PDF vào hàng đợi FDS; xuất PDF, lưu nháp và EREPORT offline giữ nguyên. PC tiếp tục sử dụng tiện ích FDS V2.0.5 hiện có, không cần cài lại.

## V5.16 – Hybrid EREPORT UI/UX thống nhất

Kết hợp cách nhập tuần tự theo vùng V1.67 với bảng nhập nhanh Manager: cùng palette trắng/xanh teal, nút chính/phụ, font, trạng thái tự lưu; giữ biểu mẫu/PDF gốc. Bộ applyFormPatch dùng chung cho nhập nhanh, wizard, popup trực tiếp và checklist; tính TOTAL khi đủ ADL/CHD/INF, không quy ô chưa biết thành 0. PCS/KG nhập dở lưu riêng trong bản nháp IndexedDB và khôi phục; không hoàn tất/xuất PDF khi còn số liệu nhập dở; có nút bỏ phần nhập dở. Lọc mốc giờ TẤT CẢ/ARR/DEP/KHÁC, giữ Start/Finish và nút lấy giờ. Checklist 54/94 tùy chỉnh trường hiển thị theo UID trên thiết bị, tác vụ ALL chỉ trên mục hiển thị. Cơ chế offline, mẫu chữ ký, FDS, báo cáo Manager giữ nguyên. Kiểm thử unit và browser; chưa đo thao tác thực tế. 

## V5.16 – Kế thừa trực tiếp giao diện E-REPORT-SAGS V1.67

Nguồn đối chiếu: https://github.com/sagsdieuhanh-gif/E-REPORT-SAGS (version.json V1.67). Chuyển CSS/markup gốc của quick-entry.v1.js và fsags54-94.v622.js, nhóm trường Trước/Tiếp và phép tính nguyên không âm vào lớp nhập cục bộ Manager; 54 checklist √/X/N/A, 94 checklist tick, N/A/gạch chéo bổ sung theo yêu cầu, xóa toàn bộ dấu có xác nhận. Không thay dữ liệu đã có khi điền hàng loạt. Nút CHỮ KÍ → Lấy mẫu / Kí tên theo bản cũ; tái dùng xử lý ảnh chữ ký gốc, đọc alias signatureTemplateFullName/signatureTemplateData từ metadata Manager nếu đã có. Kí tên điền cặp tên/chữ ký theo turnaround/departure/night stop của 42.1/42.3, Loading Staff 55.1 và Agent1 BBBT, chỉ trong hồ sơ hiện hành. Không thay đại diện hãng hoặc kỹ sư. Không đọc trực tiếp Firebase hoặc localStorage khác origin; mẫu cũ chưa chuyển thì tải lại ảnh vào Manager. Mẫu chữ ký lưu theo UID và dùng offline. Lớp render PDF/IndexedDB, phân quyền Manager, FDS V2.0.5 và báo cáo nhanh ca trực giữ nguyên. Chưa chuyển toàn bộ engine SVG, 208, các tính năng AI/CROSSCHECK hoặc workflow Firebase; cần đối chiếu từng phần trước khi tuyên bố tương đương. Chưa nghiệm thu thực tế.

## V5.15 – FDS V2.0.5: Giữ một tab điều phối ARR → DEP

AUTO FDS dùng tab do worker sở hữu, đặt target form upload về _self. Nếu FDS mở tab Document kết quả, chỉ nhận diện popup có opener là tab AUTO, URL đúng hồ sơ đã cấp PDF và tiêu đề đúng chuyến/ngày. Popup không được cấp PDF hoặc xác nhận thay tab chính; chuyển focus về tab chính để xác minh và chỉ đóng popup đã xác minh thuộc phiên. Worker điều hướng tab chính về danh sách khi sang DEP, kể cả ARR đã cấp PDF nhưng chưa xác minh. Không gửi lại ARR hoặc ghi đè CR. Đăng bạ vẫn chỉ cảnh báo. Giữ bản offline V5.14 và cơ chế PNG/đồng bộ V5.13. Cài đè thư mục extension V2.0.5 và Reload trong Cốc Cốc, không gỡ tiện ích để giữ hàng đợi. Không tự đóng tab khác; nếu popup không có opener/URL khớp, để nguyên. Chưa kiểm thử FDS thật.

## V5.14 – EREPORT offline mở lại từ link Manager

Sửa lỗi Build #160: root Service Worker trả trực tiếp trang EREPORT offline từ Cache Storage khi không có mạng hoặc máy chủ lỗi 5xx, không phụ thuộc chuyển hướng sang phạm vi Service Worker khác. Tài nguyên biểu mẫu được tải khi tải lịch; lần đầu cấp quyền offline trên thiết bị kiểm soát. Không cache API/xác thực, không đưa dữ liệu EREPORT lên Supabase. Khi mở lại offline, nhập và xuất PDF bằng IndexedDB và tài nguyên cục bộ. Đăng xuất khóa quyền offline, không xóa dữ liệu. Chỉ EREPORT offline; các báo cáo khác giữ nguyên. Kiểm thử mở tab mới và reload khi ngắt mạng trình duyệt + máy chủ ngắt kết nối. Chưa nghiệm thu trên máy thực tế.

## V5.13 – Tự đồng bộ báo cáo nhanh ca trực V1.5

Sau khi xuất PNG thành công, tự lưu báo cáo đầy đủ vào kho Supabase hiện có; cùng nội dung không tạo revision trùng, khác phiên bản từ máy khác không ghi đè. Nếu lỗi mạng hoặc xung đột, vẫn giữ PNG và JSON, báo rõ CHƯA ĐỒNG BỘ; không báo đã lưu máy chủ. Máy đang mở module tự tải dữ liệu mới mỗi 30 giây (tải gia tăng theo saved_at, tải đầy đủ khi mở/đồng bộ tay), không thay bản đang nhập, cảnh báo nếu có revision mới. Trạng thái đồng bộ hiển thị ở cả nhập liệu và Lịch sử. Chỉ áp dụng báo cáo nhanh ca trực; EREPORT offline và LAN giữ nguyên, không đưa biểu mẫu EREPORT lên Supabase. V5.11 offline vẫn chưa tích hợp.

## V5.12 – Báo cáo nhanh ca trực chỉ xuất PNG V1.4

Dùng duy nhất bộ dựng Canvas theo mẫu ảnh số 2: logo trái, tiêu đề phải, font Arial, 4 cột cố định, màu tình trạng xanh/đỏ, nền xen kẽ. Xem trước và xuất PNG dùng chung hàm reportPNG; Ảnh nhanh 9 mục và ảnh đầy đủ 9+10 chỉ khác phạm vi dữ liệu. Bỏ xuất Word/CSV của module ca trực; JSON chỉ giữ trong Lịch sử / IMPORT để sao lưu, tự sao lưu JSON vẫn giữ nguyên. Không thay đổi nghiệp vụ hoặc dữ liệu Supabase, FDS hay EREPORT. V5.11 offline là nhánh riêng chưa phát hành.

## V5.10 – Tự cập nhật Manager và đồng bộ LAN nhiều máy

Manager tự kiểm tra bản phát hành mỗi 60 giây, khi focus hoặc kết nối lại. Chỉ tự tải lại khi ở Trang chủ, không nhập liệu/không lưu/không có popup, nghỉ 60 giây, đã xác minh HTML đúng commit. Chặn vòng lặp reload. Không tự cài ZIP FDS; V2.0.4 giữ nguyên. EREPORT offline tiếp tục chạy cục bộ. GitHub Pages tự triển khai khi main thay đổi, qua kiểm thử và xác minh live.

Trong KHO DỮ LIỆU chọn cùng thư mục LAN một lần trên từng máy (cùng tài khoản và quyền truy cập thư mục), cấp quyền read/write của Chrome/Cốc Cốc/Edge. Sau đó tự đồng bộ mỗi 30 giây khi web mở. Chỉ ghi các bản ghi có thay đổi, file JSON bất biến theo hash và thiết bị, không dùng Supabase cho biểu mẫu EREPORT. Không ghi đè file hoặc truyền thao tác xóa. Hợp nhất revision khác nhau và hồ sơ mới, giữ bản cục bộ khi trùng revision khác nội dung hoặc bản nháp khác; lưu nguyên bản xung đột và cho xuất JSON. Nhận dữ liệu khi không mở biểu mẫu, không tự thay dữ liệu đang nhập. Mất quyền/mạng: giữ hàng chờ cục bộ. Chưa nghiệm thu hai máy LAN thật, không đồng bộ lúc trình duyệt đóng, chưa hỗ trợ hợp nhất giữa tài khoản khác nhau. Các module Supabase giữ nguyên.

## V5.9 – AUTO FDS V2.0.4: rà soát toàn luồng và cảnh báo đăng bạ

Đăng bạ chỉ là cảnh báo: nếu khác hoặc thiếu, popup đỏ lớn giữa màn hình hiển thị EREPORT và FDS trong 4 giây rồi tự tiếp tục, không yêu cầu xác nhận. Không dùng đăng bạ để loại đích hoặc chọn giữa nhiều dòng trùng. Vẫn bắt buộc đúng duy nhất số hiệu, ngày, chiều ARR/DEP và chặng. Nếu sai chặng/ngày, không upload đích đó. Chỉ bỏ qua đầu chuyến không xác minh được (giữ CHƯA UPLOAD), rồi tiếp tục đối chiếu độc lập đầu còn lại; lỗi chung kết nối/đăng nhập/trình tự vẫn dừng cả phiên. Kiểm tra lại CR trống ngay trước và sau cấp file cả chế độ thủ công; worker kiểm tra đúng tác vụ và bước trước khi review/claim. Không tự sửa đăng bạ, không ghi đè PDF và không báo thành công khi chưa xác minh. Tổng kết mỗi đầu chuyến kèm lý do. Kiểm thử mô phỏng cả ARR/DEP; FDS thật cần nghiệm thu.

### Xử lý độc lập ARR/DEP

Sau khi đã cấp PDF, FDS có thể tải lại hoặc không hiện đúng tên file. Hệ thống kiểm tra lại đúng trang chi tiết; nếu chưa xác minh được, giữ trạng thái ĐÃ CẤP PDF / CHƯA XÁC MINH, không gửi lại đích đó. Tiếp tục đích ARR/DEP còn chờ độc lập, vẫn đối chiếu số hiệu đầy đủ, ngày, chặng, CR trống; đăng bạ chỉ cảnh báo. Không coi chưa xác minh là thành công. Cuối hàng đợi hiển thị kết quả theo từng đích. Lỗi riêng đích trước khi cấp PDF giữ CHƯA UPLOAD, tiếp tục đích còn lại; lỗi chung dừng an toàn. Không thay đổi dữ liệu EREPORT offline/Supabase. Chưa nghiệm thu FDS thật.

## V5.8 – AUTO FDS theo HTML thực tế (V2.0.3)

Nhận diện ImageButton1/arr.png/dep.png; phân biệt chế độ bằng tiêu đề bảng C.ON/C.OFF, không suy diễn từ ID chung. Ô Date GMDatePicker1 và FlightNo txtFlightNo, Refresh Button1. FDS FlightNo lọc phần số (ví dụ 5200) nhưng đối chiếu toàn bộ số hiệu, chặng, đăng bạ và ngày trước khi mở hồ sơ. Gán hai trường rồi Refresh một lần, tránh onchange tự postback gây đua; không lấy bảng cũ khi Refresh không tải lại. Nút Upload dạng selection_up.png, trích đúng URL DisplayPage.aspx?id từ onclick openWin trong dòng đã khớp; mở URL đã kiểm chứng ở cùng tab để giữ phiên tự động, không chạy JavaScript tùy ý. CR: td UpLoad gọi đúng input ctlXX_FileUploadControl được liên kết từ vùng CR, không hardcode ctl22 cho mọi chuyến. Chỉ cấp file một lần khi vùng CR không có dấu hiệu đã có file; xác minh tên file sau tải lại, không tự gửi lại nếu không rõ. Popup FDS hiển thị V2.0.3. Chưa nghiệm thu trên FDS thật; phần phản hồi sau khi cấp file có thể cần HTML thực tế bổ sung. Không đổi dữ liệu Supabase hay EREPORT offline.

## V5.7 – Kiểm tra phiên bản và xác minh deploy thật

Nhãn V5.7 trên header luôn thể hiện phiên bản ứng dụng đang chạy; bấm vào để kiểm tra bản trên Pages, commit/build, thời gian tạo bản và phiên bản tiện ích FDS đang phản hồi. Dấu ✓ chỉ khi khớp cả phiên bản và commit từ metadata đang phục vụ, ↑ nếu khác, ? khi chưa xác minh. Không tự reload; lưu hồ sơ rồi bấm CẬP NHẬT TRANG. Trang release.html xem bản đang phục vụ và link tải ZIP có tên phiên bản riêng (SAGS-FDS-UPLOAD-V2.0.2.zip); tiện ích vẫn V2.0.2, không thay đổi logic nghiệp vụ. Sau khi Pages deploy, CI tải lại HTML, version.json và ZIP theo tên riêng + alias, kiểm tra commit, phiên bản manifest, SHA-256 trước khi báo Success. Nếu kiểm tra mạng/cache không khớp, CI không báo thành công. Không thay đổi dữ liệu EREPORT/Supabase.

## V5.6 – AUTO FDS: nút hình ảnh ARRIVAL/DEPARTURE và Upload theo dòng

Tiện ích V2.0.2 nhận diện thêm nút hình ảnh ARRIVAL/DEPARTURE theo nhãn hoặc tên ảnh chính xác; đối chiếu Date, FlightNo, chặng, đăng bạ và ngày; nhấn Upload trong đúng dòng chuyến để mở hồ sơ. Nếu Status trống, chỉ cho mở hồ sơ khi có đúng một liên kết Upload hợp lệ, không coi Status trống là bằng chứng CR chưa có file. Vẫn kiểm tra CR tại trang chi tiết trước khi cấp PDF; không tự gửi lại hoặc ghi đè. Nếu nút thực tế là JavaScript không có liên kết hồ sơ xác minh được, hoặc DOM khác mô phỏng, dừng có thông báo. Chưa nghiệm thu FDS thật. Cập nhật ZIP, Reload tiện ích, Ctrl+F5 Manager; giữ cài đặt AUTO FDS.

## V5.5 – AUTO FDS: khắc phục xuất lại PDF và trạng thái kết nối

Tiện ích V2.0.1. Mở sẵn mục FDS trên PC. Bật AUTO FDS một lần (giữ lựa chọn V5.4). Cập nhật ZIP và Reload tiện ích, sau đó Ctrl+F5 Manager. Khi xuất lại đúng PDF đang CHỜ, tự khởi động lại đích chưa gửi; không gửi lại đích đã cấp file hoặc đã xác minh. Nếu đang chạy, đưa tab FDS lên trước, không tạo đích trùng. Hiển thị lý do khi FDS tắt, tiện ích cũ, chưa kết nối hoặc thiếu đích đủ dữ liệu. Không thay đổi biểu mẫu offline hay các báo cáo khác. Chưa nghiệm thu Cốc Cốc/FDS thực tế.

## V5.4 – AUTO FDS trên PC (tiện ích V2.0.0)

Cập nhật tiện ích ZIP: tải lại, giải nén, thay thư mục cũ và bấm Reload trong trang Extensions (Chrome/Edge/Cốc Cốc). Dùng cùng profile đã đăng nhập FDS; trong biểu mẫu EREPORT mở FDS · ARR / DEP · CR và bật AUTO FDS một lần. Bấm xuất PDF: vẫn tải file về máy; tiện ích tự mở FDS, chọn ARRIVAL/DEPARTURE, điền Date/FlightNo, Refresh, đối chiếu đúng chặng, đăng bạ, ngày thực tế và CR thiếu; gửi đúng PDF vào CR, kiểm tra tên file sau khi tải lại, rồi chuyển đích tiếp theo. Không yêu cầu xác nhận từng bước khi DOM nhận diện đầy đủ. Nếu mất phiên đăng nhập, cần đăng nhập FDS; nếu DOM/CR không khớp, thiếu dữ liệu, không xác minh được file hoặc CR đã có file, dừng và thông báo; không ghi đè hoặc tự thử lại sau khi cấp PDF. Không lưu mật khẩu, không lưu PDF lên Supabase. Kiểm thử mô phỏng không thay thế nghiệm thu DOM FDS thật; chưa xác nhận upload thực tế.

## V5.3 – Ảnh Viber gọn đúng mẫu

Giữ nguyên câu trên mẫu ảnh: “- Booking các chuyến bay QN đi trung bình 214 khách/chuyến, tương ứng load khách khoảng 93% config.” Chỉ thay hai số theo dữ liệu/tùy chọn hiện tại; không thêm dấu ~, chữ tham chiếu hoặc ghi chú trên ảnh. Nếu load không tính được, hiển thị dấu — thay số, không suy đoán. Công thức, dữ liệu và tùy chọn nhập tay giữ nguyên.

## V5.3 – Seri BBBT ngắn

Biên bản mới dùng `SAGS-CXR 123456789` (9 chữ số), cấp offline và kiểm tra trùng trong cùng kho dữ liệu trình duyệt, giữ nguyên seri của hồ sơ đã lưu. Chưa có bộ cấp seri tập trung, vì vậy không thể bảo đảm không trùng giữa các thiết bị độc lập. Không dùng seri ngắn làm khóa hồ sơ; định danh nội bộ UUID giữ nguyên.

## V5.3 – EREPORT chữ IN HOA

Mọi nội dung chữ nhập mới trên biểu mẫu, nhập nhanh, BBBT và tạo chuyến thủ công được chuyển thành chữ hoa có dấu ngay khi nhập hoặc dán, lưu đúng chữ hoa và xuất PDF như hiển thị. Không đổi giờ, số, ảnh, chữ ký, dấu kiểm hay dữ liệu hồ sơ đã lưu trước đó. Hỗ trợ nhập tiếng Việt qua IME; không chuyển đổi trong lúc đang ghép ký tự. Bản cộng dồn gồm Viber V5.2 và tiện ích FDS V5.1 có xác nhận, chưa kiểm chứng FDS thật.

## V5.2 – Báo cáo Viber: khách trung bình / load

- Hai ô tùy chọn, theo tài khoản và ngày khai thác trên thiết bị. Nhập tay thì dùng đúng số nhập; bỏ trống thì tự tính. Khi thiếu PAX nguồn, phần thiếu lấy tham chiếu theo chu kỳ 21 ngày (190–210 khách/chuyến, tương ứng khoảng 80–90% trên mốc 235 ghế/chuyến), ổn định khi xuất lại cùng ngày; dữ liệu nguồn vẫn được ưu tiên. Không tính CGO/FERRY. Mốc 235 chỉ là giả định kế hoạch, không phải config thực tế; từ V5.3 ảnh dùng nguyên mẫu câu, không thêm dòng thuyết minh. Load nhập tay từ 0–100% và khách nhập tay không bị ép vào khoảng tham chiếu.
- Giữ nguyên bố cục và các phần so sánh lịch bay, không sửa Supabase hoặc EREPORT. Được tích hợp cùng FDS thử nghiệm trong V5.3.

## V5.1 – FDS ARR / DEP · bản tích hợp thử nghiệm trên PC

- PDF xuất từ EREPORT vẫn tải xuống bình thường. Người dùng PC có thể bật FDS trong biểu mẫu, cài tiện ích Chrome/Edge và đưa cùng PDF vào hai đích ARR/DEP nếu chuyến có đủ dữ liệu. Dùng ngày khai thác để lọc, ngày thực tế theo STA/STD và +1 để đối chiếu tiêu đề; không suy đoán ngày chuyến thủ công qua đêm.
- Tiện ích lưu PDF và tác vụ trên trình duyệt PC, không lưu mật khẩu, không gửi PDF qua Supabase. Chỉ hoạt động trên hai đường dẫn Manager và FDS đã cấu hình; chỉ dùng profile Chrome/Edge do nhân viên kiểm soát.
- Vì FDS nội bộ chưa kiểm chứng HTML thực tế, bản này là chế độ hỗ trợ có xác nhận: chọn ARRIVAL/DEPARTURE và ngày trên FDS, lọc số chuyến, bấm đối chiếu trong tiện ích; xác nhận đúng hồ sơ và gửi vào CR nếu trường file được nhận diện duy nhất và CR đang thiếu. Sau khi gửi, kiểm tra file thực tế rồi xác nhận. Không tự ghi đè CR, không tự thử lại nếu kết quả chưa rõ. Nếu giao diện FDS không khớp, dừng và tiếp tục upload thủ công bằng PDF đã tải.
- Hàng đợi độc lập ARR/DEP, khử trùng theo SHA-256 và định danh đích, file tối đa 24 MB. Không tự động ghi nhận thành công chỉ vì đã kích hoạt trường file. Tiện ích và các bài kiểm thử mô phỏng không chứng minh việc upload trên FDS thật đã thành công.

## V5.0 – EREPORT chống mất dữ liệu

- Tự lưu khi nhập nhanh và nhập trên popup biểu mẫu (chữ ký lưu sau mỗi nét hoàn tất). Chỉ báo ĐÃ LƯU TRÊN MÁY khi giao dịch IndexedDB hoàn tất; lỗi lưu có nút thử lại. Hủy popup khôi phục giá trị trước khi mở.
- Khi mở lại EREPORT, khôi phục ngày/chuyến/mẫu và bản nháp gần nhất của đúng tài khoản. Khi chuyển nền/đóng trang, cố hoàn tất dữ liệu đang chờ. Không thể bảo đảm phần chưa ghi xong khi hệ điều hành tắt đột ngột.
- Điểm khôi phục lưu cục bộ, tối đa 3 điểm của bản đang sửa; không sửa phiên bản chính thức đã lưu. Điểm phụ không nằm trong JSON xuất; JSON vẫn bao gồm lịch, bản nháp và lịch sử chính thức. Dùng Bảo vệ bộ nhớ nếu trình duyệt hỗ trợ; không thay thế sao lưu JSON.
- Giữ nguyên kiến trúc EREPORT offline, không gửi dữ liệu biểu mẫu lên Supabase.

**Quy tắc phát hành BÁO CÁO MANAGER:** Mọi yêu cầu chỉnh sửa/hoàn thiện phiên bản mặc định gồm cập nhật HDSD, kiểm thử, merge nhánh chính và deploy GitHub Pages khi đạt yêu cầu; xác nhận trạng thái deploy thực tế. Không phát hành nếu còn lỗi chặn; không chỉ dừng ở nhánh mã nguồn.

## V4.9 – Giao diện nghiệp vụ gọn hơn

- BTGĐ: điều hướng theo bước, thu gọn nhập liệu các phòng và định mức; cập nhật, Word/PDF là thao tác chính; tùy chọn PDF và lịch sử mở khi cần.
- Viber: xuất ảnh PNG và sao chép nội dung cạnh nhau, không thay đổi mẫu ảnh/nội dung. Radar và xe giao ca: thẻ, nút và khoảng cách đồng nhất; giữ cảnh báo, bảng nhập và xuất.
- Ca trực: nhập 8 mục trực tiếp + mục 8 tổng hợp từ 10 tiêu chí; lưu, Word, ảnh nhanh ở cuối; Xem & xuất thêm mở đầy đủ Word/PNG/JSON. Không lặp thanh xuất trên đầu màn hình khi nhập; không tự xác nhận.
- EREPORT: ưu tiên tải lịch, tìm/chọn chuyến, chọn mẫu; tạo thủ công là thao tác phụ. Giữ Route tự điền V4.8; thao tác offline, biểu mẫu và dữ liệu không đổi. Kho dữ liệu làm nổi bật xuất JSON. Không sửa Supabase/phân quyền.

## V4.8 – Route tự điền EREPORT

- Chọn chuyến đã tải, tự điền Route từ chặng đến/đi (ví dụ HAN–CXR–SGN). 42.1/42.3 điền 3 ô; 55.1 điền 2 đầu chặng; các mẫu 54, 94, TVJ và BBBT giữ định dạng Sector/Routing/Route hiện hành.
- Chỉ điền từ lịch bay hoặc chuyến thủ công đã lưu trên thiết bị. Thiếu chặng để trống; không đoán. Khi mở nháp chưa hoàn tất/chưa xuất PDF, chỉ bổ sung ô Route chưa từng có giá trị; giữ nguyên nội dung đã chỉnh, kể cả ô đã xóa. Không sửa các phiên bản lưu trước đó.
- Dữ liệu biểu mẫu và lịch đã tải vẫn lưu IndexedDB; không đồng bộ biểu mẫu lên Supabase. Cache EREPORT V4.8.

## V4.7 – Mobile UI Unified

- Trang chủ chung cho mọi tài khoản, thẻ chức năng chỉ xuất hiện nếu đã được cấp quyền (kể cả chỉ TRA CỨU VĂN BẢN). Menu bên trái trên PC, thanh Trang chủ / Nghiệp vụ / Tài khoản cố định dưới màn hình điện thoại. Chọn thẻ để mở nghiệp vụ, quay Trang chủ khi cần.
- Header nhỏ gọn. Bấm biểu tượng tài khoản để mở Sinh trắc học / Passkey, Đăng xuất, giao diện lễ hội và phiên bản. Chức năng khôi phục/đổi mật khẩu hiện có ở màn hình đăng nhập không thay đổi. Passkey vẫn phụ thuộc cấu hình Supabase; bản này không bật Passkey trên máy chủ.
- Không thay đổi dữ liệu, phân quyền V4.6, biểu mẫu, tính toán và PDF/PNG. EREPORT offline cập nhật cache V4.7, giữ nguyên dữ liệu IndexedDB; trạng thái lưu nháp được xóa khi chuyển mẫu để tránh nhầm xác nhận của mẫu trước.

## V4.6 – Phân quyền báo cáo

ADMIN chọn PHÂN QUYỀN để cấp riêng từng mục bên trái. Quyền XUẤT – LƯU DỮ LIỆU cho phép sao lưu toàn bộ báo cáo đám mây. RNS được cấp riêng. Tài khoản cũ giữ quyền mặc định theo vai trò đến khi ADMIN lưu lựa chọn.

## V4.4 – Sửa lưu JSON vào thư mục đã chọn

Công thức ảnh Viber (so sánh chuyến đi quốc tế): ΔPAX = ΔQuốc tế − ΔCHT − ΔCGO. Dùng chênh lệch giữa hai ngày, không trừ số CHT tuyệt đối của ngày mai; giữ nguyên quy tắc nhận diện CHT. Thiếu tổng hoặc thiếu nguồn CHT/CGO thì không suy đoán. Không đổi bố cục ảnh.

- Tự xuất ưu tiên ghi trực tiếp vào thư mục đã chọn (Chrome/Edge hỗ trợ File System Access). Nhận lại lựa chọn cũ từ lịch sử máy chủ nếu chưa đặt đích FULL. Hiển thị trạng thái quyền ghi và nút CẤP LẠI QUYỀN GHI / LƯU BÙ. Khi mất quyền hoặc lỗi ghi, tải file dự phòng một lần, giữ đúng JSON trong hàng đợi local cùng tài khoản, tự lưu bù khi quyền ghi trở lại. Không ghi đè file khác. Không thay đổi schema/Supabase. Quyền ghi và lịch chạy phụ thuộc trình duyệt; không thể ghi khi trình duyệt đóng.

## V4.3 – Xuất – lưu dữ liệu

- Mục độc lập **XUẤT – LƯU DỮ LIỆU** trên sidebar bên trái (ADMIN/DH), gồm xuất/lưu JSON, chọn thư mục, lịch sao lưu, mở báo cáo theo ngày và lịch sử máy chủ. EREPORT online chỉ giữ biểu mẫu và chuyến bay của tôi; EREPORT offline vẫn giữ sao lưu local. Không thay đổi schema, Supabase, quyền hoặc nghiệp vụ.

## V4.2 – Kho báo cáo theo ngày

- Mở JSON FULL/ngày/local ở chế độ chỉ đọc, chọn ngày và mở các báo cáo, không cập nhật Supabase hoặc IndexedDB. Hiển thị bản BTGĐ đã lưu, dự báo L1/L2 và Radar tái dựng từ nguồn, ảnh Viber, xe giao ca, 9+10 ca trực, báo cáo đơn vị và biểu mẫu EREPORT/BBBT có trong file. Giữ nguyên cấu trúc JSON và phân biệt bản lịch sử với bản tái dựng; thiếu nguồn hiển thị rõ. Tải PNG Viber/xe giao ca. Không gồm file RNS, local máy khác hoặc dữ liệu chưa lưu.

## V4.1

- Mobile-first: thống nhất layout và cỡ chữ/nút trên điện thoại, menu gọn có tên module, ngày và đồng bộ cùng hàng; EREPORT dùng ngày riêng (không lặp ngày forecast), tab 2×2, tạo chuyến nổi bật, mẫu 4 cột, toolbar 2 hàng. Shared stylesheet Manager + offline. BTGĐ, Viber, xe giao ca, quản trị, RNS và báo cáo nhanh ca trực áp dụng layout responsive; bảng rộng cuộn trong vùng riêng. Giữ nghiệp vụ, phân quyền, local và xuất báo cáo. QA Chromium kiểm tra các route thực tế và màn hình 320/390/768 px; kiểm tra desktop giữ nguyên.

## V4.0

- EREPORT: duy nhất một nút NHẬP NHANH trong mỗi biểu mẫu. Mốc giờ và toàn bộ nhóm số liệu dùng chung bảng nhập, đổi nhóm tại danh sách Chọn nhóm nghiệp vụ. Giữ Start/Finish, nút giờ hiện tại, các trường, BBBT, máy tính, offline và PDF. Thanh thao tác điện thoại gọn hai hàng, ưu tiên nhập nhanh, BBBT và máy tính.

## V3.99

- Nút BBBT trực tiếp trên thanh thao tác, quay lại biểu mẫu trước và giữ bản nháp. BBBT tự lấy chuyến đến/đi, seri cục bộ theo ngày, tài khoản, mã thiết bị ngẫu nhiên 48-bit và số thứ tự cấp bằng giao dịch IndexedDB. Tạo chuyến phát sinh offline, không đổi lịch bay chung. Chuẩn hóa nguồn mã tại Manager, thêm 2 Edge Functions còn thiếu từ bản đang chạy; không thay đổi backend. Xem docs/REPOSITORY-MANAGEMENT.md.

## V3.98

- Sửa nền ô tích trên giấy EREPORT khi chạy trong Manager: loại bỏ ô giấy khỏi CSS nút đang chọn toàn hệ thống; ưu tiên nền trong suốt, dấu ✓ đậm, giữ màu xanh và bitmap PDF. Không thay đổi nền đen có sẵn của biểu mẫu.

## V3.97

- Nhập nhanh BBBT dạng một bảng, nhóm checkbox tiếng Việt, ba dòng tên/chức vụ, chi tiết, bổ sung và chữ ký. Máy tính nổi kéo di chuyển cho các mẫu, sao chép kết quả theo yêu cầu. Dấu tích trên giấy đậm, nền trong suốt. Giữ local/PDF.

## V3.96

- Viber: CHT +/- tính riêng theo ký hiệu ##/cờ charter và QN/QT của chuyến đi, không để hãng chưa phân loại làm mất số CHT đã xác nhận; thiếu căn cứ vẫn hiển thị —.

- EREPORT PDF: lấy tọa độ, font, màu, xuống dòng và vị trí chữ ký từ layout biểu mẫu thực tế trên màn hình; dùng cùng đường xuất cho nút in/PDF. Không thêm watermark không có trên bản hiển thị; tên file vẫn phân biệt NHÁP/HOÀN TẤT. Giữ đủ trang, ảnh mẫu, dữ liệu offline, sidebar bên trái và backend.

## V3.95 — Full Manager backup

- SAO LƯU TOÀN BỘ: JSON mọi lịch sử và nguồn nghiệp vụ hiện có (29 bảng, gồm archive), EREPORT local của UID hiện tại. Đặt lịch riêng, xem JSON chỉ đọc để truy soát. Cần triển khai `server/v395-manager-full-backup.sql` trước frontend; không xuất FULL nếu thiếu nhóm nguồn. Không gồm Auth/token, RNS file, thiết bị khác hoặc ảnh/tin gửi ngoài hệ thống không lưu. Không thay đổi sidebar bên trái.

## V3.95

- Sao lưu EREPORT LOCAL theo lịch đặt hằng ngày, tách riêng UID, chọn thư mục hoặc tải JSON, sao lưu bù khi mở lại; không tự xuất theo từng lần lưu/PDF. Khôi phục cùng tài khoản, không ghi đè dữ liệu hiện có. Sidebar bên trái và backend giữ nguyên.

## V3.94

- CHUYẾN BAY CỦA TÔI: hồ sơ IndexedDB theo UID, xem tất cả ngày, mở lại nháp/hoàn tất/đã xuất PDF. Lưu snapshot chuyến để mở lại nếu lịch bay thay đổi; sửa sau hoàn tất trở về nháp, xuất PDF lưu revision và không khóa hồ sơ. Không đổi backend, sidebar bên trái giữ nguyên.

## V3.93

- Tham khảo trực tiếp mobile.js/mobile.css của CXR Report (manhcuong140595-a11y/cxr-report): bảng nhập giờ riêng 42.1/42.3, không có bộ chọn nhóm, rộng toàn màn hình, đúng thứ tự ARR/DEP trên giấy, tự sang ô tiếp khi nhập đủ 4 số. Nhập số liệu là nút riêng; giữ sidebar bên trái, dữ liệu IndexedDB và backend.

## V3.92

- Nhập nhanh giờ 42.1/42.3 dạng bottom sheet, ARR/DEP cùng bảng, Start/Finish thẳng hàng, nút giờ hiện tại và tự lưu IndexedDB; giữ các nhóm nghiệp vụ khác. Sidebar bên trái, chức năng quản trị và EREPORT offline giữ nguyên.

## V3.91

- Quản trị tài khoản: XÓA TÀI KHOẢN ngay cửa sổ phân quyền, tách khỏi thu hồi quyền. Xóa Auth theo chế độ giữ UUID lịch sử, khóa quyền cả hai ứng dụng, loại tài khoản đã xóa khỏi danh sách. Bảo vệ ADMIN và xác nhận email. Sidebar bên trái và EREPORT giữ nguyên.

## V3.90

- Nhập nhanh EREPORT theo nhóm nghiệp vụ bản cũ, đồng hồ giờ hiện tại, checklist và bảng nhập liên quan; giữ sidebar bên trái và tài nguyên offline.

## V3.88 – TVJ thay mẫu 208

Bổ sung TVJ-GOF-035 · VZ RAMP CHECKLIST từ registry và ảnh gốc E-REPORT-SAGS V1.67, commit bd4e3a0f3ac8bdbed29a6159b6aff4cc1b5aeabe (132 trường; hash ảnh Git khớp nguồn). Danh sách đang sử dụng: 42.1, 42.3, 55.1, 54, 94, TVJ, BBBT. Bỏ 208 khỏi danh sách tạo/sửa hồ sơ mới; không xóa dữ liệu IndexedDB cũ, giữ registry và ảnh 208 cho lịch sử lưu trữ trên máy chủ trước đây. Hồ sơ 208 cục bộ cũ không còn nút mở trực tiếp. TVJ dùng engine nhập offline chung, chưa chuyển đầy đủ logic chuyên biệt TVJ từ bản độc lập. Cache offline V3.88 tải ảnh TVJ. Không thay đổi module khác.

## V3.87 – Thiết kế lại đăng nhập

Form đăng nhập màu trắng thống nhất thường/lễ hội, logo căn giữa, icon email/mật khẩu, khoảng cách và cỡ chữ đồng bộ, nút đăng nhập và sinh trắc học rõ cấp độ. Giao diện mobile co vừa màn hình; nền lễ hội giữ riêng, không đổi màu form. Giữ nguyên xác thực, quyền, đăng ký, reset email và Passkey. Không đổi các module nghiệp vụ.

## V3.86 – Mobile, tương phản màu và E-REPORT

- Header nền tối/chữ sáng, sidebar và nút được ghép màu theo nền, vùng thao tác nền sáng/chữ tối ở cả hai chế độ. Khung đăng nhập nền trắng ổn định; mobile header xuống dòng và tôn trọng safe area. Tách CSS màn hình khỏi nội dung báo cáo in/xuất.
- EREPORT: tìm chuyến theo số hiệu, đăng bạ, chặng, bãi; chọn chuyến một lần, tự mở bản lưu mới nhất hoặc bản mới của mẫu; chuyển 7 mẫu nhanh; nhập theo danh sách trường hoặc chạm trực tiếp lên biểu mẫu; lưu ô và mở ô tiếp; phóng to mẫu. Không thay đổi tọa độ ảnh mẫu, dữ liệu IndexedDB hay xác thực. Chưa chuyển nguyên vẹn engine tính toán, CROSSCHECK hoặc AI của EREPORT độc lập. Cache offline V3.86 gồm CSS mới. Lịch bay vẫn đọc từ Supabase, hồ sơ biểu mẫu chỉ lưu trên thiết bị.
- QA: kiểm thử màu chữ/nền và tràn ngang trên giao diện thật khi đổi theme; kiểm thử mở mẫu tự động, tìm trường và offline. Không tuyên bố đã kiểm thử trực tiếp trên iPhone/Android thực tế.

## V3.85 – Mẫu câu gửi lịch bay thống nhất

BÁO CÁO BAN TỔNG GIÁM ĐỐC VÀ THỦ TRƯỞNG CÁC ĐƠN VỊ, TRỰC BAN ĐIỀU HÀNH SAGS CXR XIN GỬI LỊCH BAY DỰ KIẾN NGÀY MAI 12/12/2026 (THỨ BẢY), SO SÁNH VỚI HÔM NAY 11/12/2026 (THỨ SÁU) VÀ CÙNG KỲ TUẦN TRƯỚC NGÀY 05/12/2026 (THỨ BẢY):

Ngày, thứ và mốc cùng kỳ tuần trước được tính tự động từ ngày dự kiến (D−1 và D−7). Không thay đổi nội dung số liệu hoặc chức năng khác.

## V3.84 – Đăng nhập mới và Passkey

- Thiết kế màn hình đăng nhập một logo, nút hiện/ẩn mật khẩu, nút đăng nhập sinh trắc học, đăng ký và quên mật khẩu. Cả giao diện thường và lễ hội giữ tương phản chữ/nền rõ ràng.
- Passkey dùng Supabase Auth chính thức: signInWithPasskey(), registerPasskey(), auth.passkey.list/update/delete. SDK 2.105.0 được đóng gói tại bước publish. Không tự lưu mật khẩu, dữ liệu khuôn mặt/vân tay hoặc khóa riêng. Mật khẩu và quyền nghiệp vụ vẫn được giữ nguyên; việc đăng nhập tiếp tục qua init() và kiểm tra membership. Thiết bị có thể dùng PIN thay cho sinh trắc học tùy hệ điều hành.
- Sau đăng nhập, mở Sinh trắc học trên header để thêm, đổi tên, thu hồi Passkey. Đăng nhập thường luôn khả dụng nếu thiết bị/SDK/máy chủ không hỗ trợ. Không tự tạo Passkey hoặc tự thu hồi khi cập nhật.
- Cần bật Authentication → Passkeys tại Supabase Dashboard. Relying Party ID: sagsdieuhanh-lgtm.github.io; origin: https://sagsdieuhanh-lgtm.github.io (không có path). Nếu đã có RP ID/Passkey của ứng dụng khác, phải kiểm tra trước vì đổi RP ID làm mất hiệu lực khóa đã đăng ký. Passkey đang experimental; chưa xác thực thực tế trên thiết bị nhân viên. Không tự thay đổi cấu hình Auth của dự án chung.

## V3.83 – Giao diện gọn

Loại bỏ lời giải thích lặp lại về đăng nhập chung, Radar/RnS và cấp quyền độc lập tại đăng nhập, đăng ký, quản trị tài khoản, hộp thoại phân quyền. Dùng nhãn Manager và Tra cứu văn bản; giữ thông báo lỗi, trạng thái, xác nhận thao tác và cảnh báo bảo mật cần thiết. Không đổi dữ liệu, quyền, cơ chế xác thực hay nghiệp vụ báo cáo.

## V3.82 – Câu gửi báo cáo lịch bay

Tự thêm thứ của ngày dự kiến, ngày hôm nay và mốc cùng thứ tuần trước. Mốc hôm nay = ngày dự kiến − 1 ngày; mốc tuần trước = ngày dự kiến − 7 ngày (tính ngày lịch, gồm đổi tháng/năm). Ví dụ 12/12/2026 (THỨ BẢY), 11/12/2026 (THỨ SÁU), 05/12/2026 (THỨ BẢY). Không thay đổi số liệu nguồn hoặc tự tạo dữ liệu so sánh thiếu. Giữ sidebar tối giản V3.81.

## V3.81 – Sidebar tối giản

Bỏ tiêu đề điều hướng, nhóm nghiệp vụ và khẩu hiệu trong sidebar. Chỉ giữ các mục chức năng, nút MENU trên thiết bị nhỏ và số phiên bản. Đồng bộ trang kiểm thử lễ hội với selector Tổng quan V3.80. Không thay đổi EREPORT, dữ liệu hay quyền.

## V3.80 – EREPORT và giao diện thống nhất

- EREPORT mở ngày khai thác hiện tại theo giờ Việt Nam, có nút HÔM NAY / NGÀY MAI; không dùng ngày dự báo Manager thay thế ngày đã chọn. Lấy lịch trực tiếp từ ops_flights đúng ngày, tự thử lại lịch lưu rỗng khi online, thông báo rõ không có chuyến hoặc lỗi bộ nhớ. Lưu hồ sơ và lịch trên IndexedDB như trước, không xóa dữ liệu thiết bị. Bộ offline cache V3.80 thêm mẫu 94, 208.
- Bổ sung hai mẫu 94 và 208: ảnh PNG và tọa độ gốc từ E-REPORT-SAGS V1.67 commit bd4e3a0f3ac8bdbed29a6159b6aff4cc1b5aeabe; kiểm tra hash ảnh khớp. 7 mẫu nháp gồm 42.1, 42.3, 55.1, 54, 94, 208, BBBT. Mẫu 208 in ngang theo ảnh gốc. Các chức năng nghiệp vụ phức tạp của EREPORT gốc (CROSSCHECK, AI, tính toán và luồng xác nhận) chưa được chuyển nguyên vẹn; không tuyên bố thay thế hệ thống gốc.
- Header giữ logo duy nhất; sidebar chỉ điều hướng. Theme lễ hội giới hạn phần trang trí ở header, sidebar, login và hero Tổng quan; vùng nghiệp vụ màu sáng, chữ tối, không đổi màu các ô nhập theo theme, khắc phục màu chữ kế thừa khó đọc, kể cả ADMIN. Các module khác không đổi nghiệp vụ.
- Supabase chỉ đọc lịch trong EREPORT; không ghi dữ liệu biểu mẫu. Phiên bản công khai V1.0 giữ nguyên.

## V3.79 – Tra cứu văn bản và giao diện gọn hơn

- Bỏ nút XEM MẪU ẢNH XE trên giao diện lễ hội Manager, vẫn giữ chức năng xuất/xem trước báo cáo xe giao ca từ dữ liệu thực tế và các hình minh họa loại xe trong bảng điều phối.
- Đổi menu READ & SIGN thành TRA CỨU VĂN BẢN. Không còn chức năng giao văn bản, xác nhận đọc, theo dõi tiến độ trong Manager. Không xóa dữ liệu lịch sử hoặc thay đổi ứng dụng RnS cũ. Route cũ #read-sign vẫn tương thích với bookmark, mở thư viện.
- Thư viện giao diện native đồng bộ Manager: tìm kiếm đầu trang, từ khóa không dấu/có dấu, lọc nhóm/hãng, năm, định dạng PDF/Word/Excel, sắp xếp tên hoặc mới cập nhật, xóa lọc, mở tài liệu ngay, xem chi tiết và tệp đính kèm theo yêu cầu. Bố cục desktop 2 cột và mobile 1 cột. ADMIN vẫn có thể đồng bộ nguồn và quản lý tệp. Quyền truy cập thư viện vẫn dùng sags_docs_members; không tự cấp quyền.
- Không thay đổi nghiệp vụ báo cáo, EREPORT offline, tài khoản hoặc dữ liệu Supabase. Phiên bản hiển thị công khai V1.0 giữ nguyên.

## V3.78 – Quản trị tập trung và sửa CORS RnS

- Quản trị hệ thống là menu chính chỉ ADMIN thấy. Tài khoản và phân quyền: thống kê tổng, đang cấp quyền, chờ ADMIN, chờ xác minh, đã thu hồi; tìm/lọc theo phòng và trạng thái; tạo hoặc cấp quyền hai hệ thống độc lập; xuất CSV mở bằng Excel không chứa mật khẩu; hiển thị lần đăng nhập gần nhất khi nguồn có dữ liệu. ADMIN được bảo vệ; xóa kiểm tra tham chiếu nghiệp vụ; thu hồi quyền là phương án giữ lịch sử. Quyền cấp RnS vẫn yêu cầu dual ADMIN theo máy chủ.
- Nhật ký đọc tối đa 200 sự kiện thực tế từ sags_rns_credential_events, thêm ghi nhật ký cập nhật hồ sơ/cấp hoặc thu hồi quyền. Không suy diễn lịch sử cũ. Tab cấu hình/hệ thống kiểm tra API tài khoản và mở cấu hình định mức hiện có. Chưa bổ sung CRUD cấu hình module/ngưỡng động, sao lưu/khôi phục tập trung, ma trận quyền độc lập từng module; không tạo nút giả có vẻ lưu quyền.
- Sửa Edge Function RnS readsign, attachments, sync, radar-register: allowlist hai origin GitHub Pages chính thức, giữ nguyên JWT/kiểm tra membership. Nguồn backend tại server/; không đổi bảng nghiệp vụ. API radar-register phiên bản 9 hỗ trợ nhật ký và danh sách trạng thái, không đặt cờ đổi mật khẩu bắt buộc khi tạo/reset qua Manager. UI reset chấp nhận must_change_password=false. Cơ chế đổi mật khẩu cũ vẫn giữ nếu tài khoản đã có cờ trước đây; API password/RNS cũ chưa đồng bộ vì bước cập nhật bị chặn. Không tự reset tài khoản hiện hữu.
- Tự đăng ký và khôi phục qua email ở màn hình chung; cấu hình SMTP, redirect URLs và thư nhận thực tế chưa được xác minh. Dữ liệu EREPORT vẫn local, không chuyển lên Supabase.

## V3.77 – Tự đăng ký và khôi phục mật khẩu qua email

Màn hình đăng nhập chung bổ sung ĐĂNG KÝ TÀI KHOẢN và QUÊN MẬT KHẨU. Người dùng nhập họ tên, email, mật khẩu cá nhân; đăng ký qua Supabase Auth, xác minh email nếu cấu hình yêu cầu, chờ ADMIN cấp quyền ops_members / sags_docs_members. Tự đăng ký không tạo quyền nghiệp vụ và không đặt cờ đổi mật khẩu tạm. Không dùng metadata tự nhập làm quyền. ADMIN tra danh sách tài khoản chung để duyệt/cấp quyền như trước.

Quên mật khẩu: gửi yêu cầu resetPasswordForEmail, mở liên kết mới nhất từ email, đặt mật khẩu mới tại Manager bằng phiên PASSWORD_RECOVERY và đăng nhập lại. Không gửi mật khẩu qua email. Thông báo không tiết lộ email có tồn tại hay không; xác nhận tiếp nhận không phải xác nhận thư đến. Cấu hình cần kiểm tra tại Supabase Auth: bật Email signup, email confirmations, Redirect URLs có https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/ và SMTP gửi tới email nhân viên. Chưa kiểm thử gửi thư thật. Không sửa quyền, dữ liệu nghiệp vụ hoặc cơ chế EREPORT offline. Cơ chế bắt buộc đổi mật khẩu tạm của tài khoản cũ do ADMIN cấp/reset chưa được thay đổi trong đợt này.

## V3.76 – RnS giao diện native, chỉ nghiệp vụ

- RnS nằm trực tiếp trong vùng nội dung Manager, không còn iframe, header/banner, điều hướng ứng dụng riêng, trang quản lý tài khoản RnS hay đăng xuất riêng. Hai tab nghiệp vụ: TRA CỨU VĂN BẢN và READ & SIGN. Màu, card, nút và bố cục PC/điện thoại đồng bộ Manager. Tài khoản chỉ có RnS vào cùng đường dẫn và chỉ thấy nghiệp vụ RnS.
- Giữ nguyên module tra cứu, tệp đính kèm, đồng bộ Drive, giao văn bản, xác nhận đã đọc, theo dõi tiến độ theo quyền RnS. Quản lý tài khoản chỉ ở chức năng quản trị tập trung Manager, giữ nguyên quyền sags_docs_members/ops_members và RLS. Không sửa dữ liệu Supabase. Các link cũ rns/ nội bộ chuyển về Manager; link RnS ngoài phục vụ xác thực cũ không bị thay đổi.
- EREPORT offline V3.74 và các báo cáo khác không thay đổi. Nhãn công khai V1.0 giữ nguyên.

## V3.75 – Một địa chỉ và một phiên đăng nhập Manager / READ & SIGN

- Tích hợp module RNS (thư viện, Read & Sign, quản trị) từ repo SAGSCXR-RNS commit fed2ff549c68d4eec15ece665c892b039c0b6e82 vào thư mục rns/ cùng Manager. Mở menu READ & SIGN ngay trong trang Manager, không chuyển sang website khác. Văn bản gốc/Google Drive và luồng OAuth bên ngoài vẫn có thể mở trang ngoài.
- RNS dùng phiên Supabase Auth của Manager qua cầu nối cùng origin, không lưu/refresh token riêng, không gửi token qua URL. Tài khoản chỉ có quyền RNS đăng nhập ở địa chỉ Manager và chỉ thấy RNS; tài khoản Manager không có RNS không được cấp thêm quyền. Quyền kiểm tra bằng sags_docs_members/RLS; ops_members giữ nguyên. Đăng xuất RNS gọi đăng xuất Manager. Giữ nguyên link RNS cũ cho liên kết email xác thực/khôi phục đã phát hành; không thay đổi cấu hình Supabase hay xóa dữ liệu.
- Giữ EREPORT lưu offline riêng (cache V3.74) và các báo cáo khác. Nhãn công khai V1.0 giữ nguyên. Một repo Manager là nguồn phát triển giao diện chung; bản RNS cũ không bị ghi đè.

## V3.74 – READ & SIGN trong Manager

- Thêm nhóm READ & SIGN ở menu bên trái và đường dẫn ở màn hình đăng nhập (dành cả cho người chỉ được cấp RNS). Link trực tiếp tới https://sagsdieuhanh-gif.github.io/SAGSCXR-RNS/read-sign.html; mở ứng dụng RNS hiện có ở thẻ riêng.
- Cùng một tài khoản Supabase Auth, email/mật khẩu dùng chung. Quyền Manager theo ops_members và quyền RNS theo sags_docs_members (active, role). ADMIN sử dụng chức năng PHÂN QUYỀN 2 ỨNG DỤNG hiện có; không tự cấp quyền chéo. RNS tự kiểm tra quyền và RLS trước khi đọc/ghi tài liệu. Menu chỉ là lối vào, không phải quyền. RNS có thể yêu cầu đăng nhập lại do phiên riêng; không chuyển token hay mật khẩu qua URL.
- EREPORT giữ lưu cục bộ, chỉ tải lịch, sửa nhãn trường chọn chuyến/hồ sơ và kiểm thử mở lại offline; không xóa IndexedDB. Các báo cáo và sao lưu chung không đổi. Nhãn công khai V1.0 giữ nguyên.

## V3.73 – Sửa lỗi mở E-REPORT và tải lịch

E-REPORT lấy ngày khai thác đang chọn trong Manager. Khi chưa có lịch cục bộ, tự lấy lịch bay đã đồng bộ của Manager nếu đúng ngày, hoặc tải từ nguồn ops_flights; lưu lại theo ngày trên thiết bị. Nút Đồng bộ trong Manager gọi đúng luồng lịch E-REPORT. Các biểu mẫu mới chỉ lưu cục bộ; không ghi bảng ops_ereport_revisions. Menu bên trái, các module khác và nhãn công khai V1.0 giữ nguyên. Cập nhật cache offline riêng. Dữ liệu cục bộ phiên bản trước được giữ nguyên.

Lưu ý: hiện module có 5 mẫu nháp, không phải toàn bộ quy trình E-REPORT gốc. Chọn chuyến, chọn mẫu, tạo hồ sơ nháp, nhập và lưu; bấm MỞ E-REPORT OFFLINE khi có mạng để chuẩn bị tài nguyên cho lần mở không Internet. Không xóa dữ liệu trình duyệt.

## V3.72 – E-REPORT OFFLINE

Chỉ thay đổi E-REPORT. Tải lịch bay từ Supabase, lưu lịch theo tài khoản/ngày và lưu biểu mẫu trên thiết bị bằng IndexedDB. Menu bên trái (sidebar) và các chức năng báo cáo khác giữ nguyên. Không xóa lịch sử Supabase cũ. MỞ E-REPORT OFFLINE chuẩn bị trang riêng có Service Worker giới hạn phạm vi; lưu địa chỉ để mở lại offline. Hướng dẫn: [E-REPORT OFFLINE](docs/V372_EREPORT_OFFLINE.md). Build nội bộ V3.72; nhãn công khai V1.0 giữ nguyên.

## V3.71 PREVIEW – E-REPORT và sao lưu nguồn
- Giữ nguyên 4 nghiệp vụ Manager, thêm E-REPORT cho DH/ADMIN. Dùng chung tài khoản Supabase. 5 mẫu 42.1, 42.3, 55.1, 54, BBBT: sử dụng nền và registry gốc, nhập ô, ký nháp, lưu từng lần và in bản nháp. 94/208 không có trong module.
- Đây là bản thử nghiệm hồ sơ nháp, chưa thay thế luồng E-REPORT đang khai thác: chưa triển khai đầy đủ tính tự động, crosscheck, xác nhận nghiệp vụ và phân quyền riêng từng chức danh.
- Sao lưu / Xem lịch sử: chọn ngày khai thác, tạo snapshot dữ liệu nguồn 27 nhóm, xuất JSON hoặc nhập lại chỉ đọc. Không ghi đè cơ sở dữ liệu. AD chỉnh giờ tự động (mặc định 08:15 giờ Việt Nam của ngày hôm sau). Cron Supabase lưu phiên bản ngay cả khi web đóng. Không xuất thông tin xác thực.
- Chrome/Edge PC: chọn thư mục bằng hộp thoại, cấp quyền đọc/ghi. Khi mở web và đăng nhập DH/ADMIN, tự đồng bộ bản sao lưu đã có về thư mục này. Tắt máy/trình duyệt thì không ghi trực tiếp ổ D; lần mở sau đồng bộ lại nếu còn quyền. Tệp đính kèm ngoài DB chỉ được lưu tham chiếu nếu có trong dữ liệu nguồn. 
- Build nội bộ V3.71; nhãn công khai V1.0 giữ nguyên theo quy ước hiện tại.

## V3.70 – 4 nhóm nghiệp vụ MANAGER

Menu bên trái chỉ còn 4 nhóm nghiệp vụ chính theo quyền: Báo cáo BTGĐ, Báo cáo Viber, Báo cáo nhanh, Xe giao ca. Trong Báo cáo BTGĐ có điều hướng nội bộ Tổng quan, Lịch bay, Nhập liệu từng phòng (hiện trạng xác nhận), Phân tích, Báo cáo và Cài đặt/quản trị theo quyền. Form nhập được thu gọn khoảng cách, giữ trường, quy trình lưu và nguồn dữ liệu. Không nhập trùng lịch bay; không thay đổi mẫu xuất hoặc Supabase. Báo cáo Viber giữ ảnh PNG và câu gửi kèm; Báo cáo nhanh và Xe giao ca giữ nghiệp vụ hiện có.

## V3.69 – Báo cáo Viber riêng

Báo cáo Viber là mục riêng trên menu bên trái MANAGER, dành cho DH/ADMIN. Chọn ngày lịch bay, xuất ảnh kế hoạch sản lượng PNG và sao chép câu gửi kèm để gửi Viber. Hai chức năng được chuyển khỏi Báo cáo TGĐ; không thay đổi mẫu ảnh, câu báo cáo, nguồn lịch bay hay dữ liệu Supabase. Báo cáo TGĐ Word/PDF và Báo cáo nhanh ca trực giữ nguyên.

## V3.68 – Báo cáo nhanh ca trực dùng chung kho dữ liệu

Mở MANAGER, đăng nhập một lần; chọn Báo cáo TGĐ hoặc Báo cáo nhanh ca trực từ menu bên trái. Báo cáo nhanh V1.2 lưu lên cùng dự án Supabase, bảng riêng theo ngày/ca/phiên bản, chỉ DH và ADMIN được đọc/lưu. Bản hoàn chỉnh đã lưu có thể xem từ máy khác; Đồng bộ/Lịch sử để tải mới nhất. Xung đột phiên bản không tự ghi đè; giữ Word, PNG, JSON và IMPORT. Dữ liệu cũ ở máy cá nhân cần IMPORT JSON.

## V3.67 – Nội dung gửi kèm ảnh kế hoạch sản lượng

Tự tạo câu gửi Ban TGĐ và thủ trưởng các đơn vị theo đúng mẫu, ngày mai là ngày lịch bay đang chọn, hôm nay là ngày trước đó, xử lý giao tháng/năm. Hiển thị riêng cạnh nút xuất PNG, có nút sao chép để gửi Zalo. Không ghép câu vào ảnh, không gửi tự động.

## V3.66 – Cộng quân số theo nhóm trong báo cáo TGĐ

Bảng ca sáng/ca tối giữ nguyên chi tiết và thêm tổng theo nhóm cho PVHK, PVSĐ. Số thiếu ghi rõ số ô chưa xác nhận, không coi trống là 0; PVSĐ cộng lượt phân bổ nhóm gồm TC/SKO, không khẳng định là số người duy nhất, không cộng trùng tổng/nhóm SKYONE cũ. ĐH giữ tổng xác nhận riêng, Kho hàng giữ nguồn quân số. Word/PDF và bản lịch sử dùng cùng cấu trúc. Giữ nguyên câu mẫu và ghi chú mức load dự kiến V3.65.

## V3.65 – Khôi phục nguyên văn thuyết minh ảnh sản lượng

Dùng câu thuyết minh của ảnh mẫu, chỉ cập nhật ngày, số chuyến, số hiệu, giờ và số khách từ nguồn. Tỷ lệ load 75–85% theo ngày vẫn là mức dự kiến, ghi chú riêng ngoài câu mẫu; không dùng từ “giả định” trong ảnh. Thiếu số khách thì hiện —, không tạo số khách giả. Giữ Word/PDF và sửa đăng nhập V3.63.

## V3.64 – Booking giả định lập kế hoạch 75–85%

Ảnh sản lượng riêng có mức giả định booking quốc nội đi 75–85%, thay đổi theo ngày bằng chu kỳ xáo trộn 11 mức, cùng ngày xuất lại giữ nguyên. Ghi rõ giả định kế hoạch/chưa xác nhận; không ghi vào dữ liệu nguồn hoặc báo cáo TGĐ Word/PDF, không thay thế số khách nguồn. Không tính giả định nếu không có chuyến quốc nội đi hoặc chưa xác định được số chuyến. Giữ bản sửa đăng nhập V3.63.

## V3.63 – Khôi phục thư viện đăng nhập tự động

Giữ Supabase SDK 2.50.0; nếu thư viện chính lỗi, thử lại URL cục bộ mới, dùng bản sao cục bộ và cuối cùng CDN đúng phiên bản. Chỉ tạo một client, không thay đổi quyền, mật khẩu hay dữ liệu. Nút ĐĂNG NHẬP thử lại khi lỗi tải thư viện. Workflow kiểm tra hai bản SDK giống hệt và kiểm thử lỗi tải giả lập trên tablet. Giữ chức năng ảnh sản lượng V3.62.

## V3.62 – Ảnh kế hoạch sản lượng CXR riêng

Trong Báo cáo TGĐ thêm nút XUẤT ẢNH KẾ HOẠCH SẢN LƯỢNG (PNG), dùng chung lịch bay đã lưu. Đọc đúng ngày chọn, D-1 và D-7; ưu tiên Lần 2 nếu có, không xóa lịch sử. Mẫu ảnh bảng hãng, tàu thân rộng, biểu đồ 8 ngày chỉ vẽ mốc có nguồn, thuyết minh giờ đầu/cuối và booking đủ dữ liệu. Giữ dấu ## trong source_detail khi nhập LB mới; dữ liệu cũ mất dấu đánh dấu thiếu căn cứ, không tự suy diễn. Word/PDF không thay đổi.

## V3.61 – Chữ lớn, rõ và tương phản trên toàn bộ MANAGER

Tăng chữ đăng nhập 18px, menu 16px, nhãn/bảng 15px, ô nhập 17px, nút 16px; quân số và giờ xe 24px, tổng 32px. Ô nhập nền trắng/chữ xanh đậm, kể cả Chrome autofill, hỗ trợ chế độ lễ hội và thường. CSS tải cuối, chỉ áp dụng màn hình; không đổi template Word/PDF/GIF. Giữ nguyên V3.60 không hiện giao diện cũ.

## V3.60 – Một giao diện MANAGER duy nhất

Gỡ module điều hướng V2.20 khỏi trang chạy thật, không tạo hub cũ. Các DOM phụ trợ còn cần cho engine nhập lịch/xuất báo cáo nằm trong vùng inert riêng, không thể hiển thị hoặc nhận thao tác; chỉ chuyển đúng công cụ còn dùng sang workspace. Khởi động xác thực sau khi tải đủ module; dựng workspace trước khi mở app, không fallback sang giao diện cũ nếu thiếu module hoặc mạng lỗi. Giữ sidebar, các phòng, phân tích, báo cáo, xe giao ca, dữ liệu và quyền hiện hành.

## V3.59 – Lý do xe bổ sung bắt buộc và truy vết

Mỗi giờ xe bổ sung phải có lý do thực tế, lưu cùng mốc giờ trong một RPC. Hiển thị lý do trực tiếp trên bảng và từng thẻ GIF/PDF, tự tăng chiều cao để không cắt chữ. Cảnh báo đỏ nếu dữ liệu cũ thiếu lý do. Audit CREATE/UPDATE/DELETE lưu lý do trước/sau, tài khoản, đơn vị, thời điểm, chỉ ĐH/ADMIN được đọc; không tự tạo lý do. Giữ quy trình xác nhận xóa và chức năng khác.

## V3.58 – TẢI ẢNH GIF, gửi Zalo thủ công

Khôi phục luồng tải file đơn giản: nút TẢI ẢNH xuất nguyên GIF Giáng sinh, đúng ngày khai thác; bỏ nút và luồng gửi/chia sẻ Zalo trên giao diện, không mở bảng Share hay tab Zalo. Giữ nguyên thiết kế, tốc độ hiệu ứng V3.56, PDF và quyền xuất ĐH/ADMIN. Hạ tầng bot được giữ nguyên nhưng không được gọi từ luồng xuất ảnh.

## V3.57 – Xuất ảnh và mở Zalo trong cùng thao tác

Nút chính XUẤT ẢNH & GỬI ZALO ưu tiên gửi qua bot đã cấu hình, vẫn xác nhận đúng nhóm/ngày; nếu bot chưa sẵn sàng, dùng Web Share API gửi nguyên file GIF tới ứng dụng người dùng chọn. Nếu trình duyệt yêu cầu thao tác chạm mới, hiện CHIA SẺ FILE GIF. PC không hỗ trợ chia sẻ tệp: tải GIF và thử mở Zalo Web, có liên kết mở lại và nút tải. Không tự thao tác tài khoản Zalo cá nhân, không báo đã gửi nếu chỉ mở bảng chia sẻ. Không fallback sau khi bot đã bắt đầu gửi để tránh trùng. CHỈ TẢI GIF và PDF vẫn giữ.

## V3.56 – Thiệp Noel xe giao ca / GIF chậm

Áp dụng cây thông, nơ đỏ, hộp quà từ mẫu duyệt; header xanh thông ánh vàng, logo SAGS gốc, ngày khai thác và quân số động theo dữ liệu thật. Tuyết nhẹ và đèn thở chậm, 40 khung × 220ms, chu kỳ khoảng 9 giây, không nhấp nháy nhanh. Giữ chức năng GIF/PDF và gửi Zalo.

## V3.55 – Xuất GIF và gửi Zalo trực tiếp

Nút XUẤT & GỬI ZALO tạo GIF từ dữ liệu ngày đang chọn, xác nhận ngày/nhóm, gửi file gốc qua Edge Function sags-shuttle-zalo và API sendFile; không cần tải xuống. Chỉ ĐH/ADMIN đang hoạt động; không gửi tự động khi mở màn hình. Chống trùng file theo nhóm/ngày/SHA-256, không tự gửi lại khi kết quả không rõ. Cần cấu hình bot và nhóm nhận riêng ở server trước khi bật; không lưu token trên web. Xuất GIF/PDF riêng vẫn giữ nguyên.

## V3.54 – Lịch sử báo cáo và tham chiếu 7 ngày

Lưu snapshot nội dung báo cáo theo ngày, Lần 1/Lần 2 riêng; ghi mới khi nội dung thay đổi, không xóa lịch sử, chống trùng bằng SHA-256. ĐH/ADMIN lưu tự động khi tạo bản xem trước và có nút LƯU LỊCH SỬ. Mở bản mới nhất mỗi ngày/lần trong 7 ngày trước và ngày đang chọn. Phân tích từ lịch đã lưu: sản lượng bình quân, cùng thứ tuần trước, cao điểm 30 phút cùng khung và GSE lặp lại có xác nhận PVSĐ. Không gọi lịch dự kiến là kết quả thực tế; dữ liệu thiếu không được coi bằng 0. Không tái tạo giả các báo cáo chưa từng lưu.

## V3.53 – Jingle Bells Cheerful Band mở đầu, âm lượng tối đa

Mỗi lần vào Xe giao ca bắt đầu từ Jingle Bells – Cheerful Band (Kevin MacLeod), không phải Electro Swing; âm lượng HTML audio 100%, giữ cài đặt tắt nhạc, đổi bài và tự chuyển bài. Sửa đóng gói file nhạc trên Pages do runner không có ffprobe: kiểm tra dung lượng và chữ ký định dạng MP3/M4A bằng Node, giữ nguồn dự phòng. Không thay đổi nghiệp vụ, quân số và báo cáo.

## V3.52 – Playlist nhạc lễ hội bản thu sẵn

Loại bỏ hoàn toàn nhạc mô phỏng bằng oscillator. Mặc định Jingle Bells Electro Swing (WSOS, CC0, 124 BPM); thêm Deck the Halls B, We Wish You a Merry Christmas và Jingle Bells Cheerful Band (Kevin MacLeod, CC BY 4.0). Có tên bài, nguồn/giấy phép, ĐỔI BÀI, tự chuyển bài khi kết thúc và tắt/bật. Nhạc được đóng gói vào Pages nếu tải và kiểm tra codec thành công; dự phòng nguồn trực tiếp, không quay lại nhạc tổng hợp. Không đổi báo cáo, quân số, GIF hoặc PDF.

## V3.51 – Premium Holiday GIF và mặc định QA/IT đầy đủ

Thiết kế lại ảnh lễ hội: nền trắng ngà, xanh thông, vàng champagne, tiêu đề gọn và quân số đậm; chỉ hiệu ứng ánh sáng/tuyết trong vùng cây thông riêng. Bảng màu GIF thích ứng nội dung, không ảnh nền tối sau chữ. QA/IT: T2–T7 4 người, CN 1 người tại 07:00 đi/16:30 về; mọi mốc khác kể cả bổ sung mặc định 0; ưu tiên dữ liệu lưu. Mặc định được tính khi hiển thị và xuất, không ghi đè dữ liệu. Giữ nhạc dance V3.50 và PDF.

## V3.50 – Nhạc Christmas Dance 138 BPM

Thay giai điệu sine đơn bằng bản phối dance Jingle Bells / Auld Lang Syne tự tổng hợp: kick, clap, bass, chuông, hợp âm và lead đa lớp; vào điệp khúc ngay, tăng cao trào nửa sau. Giữ tắt/bật, giới hạn âm lượng, dừng khi rời xe giao ca. Không thay đổi GIF, PDF hoặc số liệu.

## V3.49 – Xe giao ca Giáng sinh, nhạc lễ và GIF

QA/IT mặc định 4 người T2–T7 (3 QA + 1 IT), 1 IT Chủ nhật ở 07:00 đi và 16:30 về; dữ liệu đã lưu ưu tiên. MĐ là quy ước, không phải bản ghi xác nhận. GIF thay PNG, giữ PDF; dây đèn và tuyết ở viền trên, số liệu tĩnh, nhạc Jingle Bells/Auld Lang Syne phát riêng trong web khi trình duyệt cho phép. Link #shuttle vào trực tiếp sau đăng nhập. Không thay đổi quyền xuất báo cáo.

## V3.48 – Khôi phục ngày làm việc, xác nhận lưu và mobile

Lịch LB tự lưu qua RPC và đọc lại snapshot Lần 1; sau khi xác nhận, đồng bộ workspace và mở báo cáo. Ghi nhớ ngày và màn hình làm việc theo tài khoản trên trình duyệt. Giữ nguyên dữ liệu phòng; lưu phòng kiểm tra lại xác nhận trên máy chủ, bảo vệ thao tác đang lưu. Sửa lỗi mất panel khi đổi ngày và kết quả tải sai thứ tự. Mobile ≤600px dùng menu dọc thu gọn, nội dung toàn chiều rộng, font ô nhập tối thiểu 16px; desktop/tablet giữ menu bên trái. Báo cáo rộng cuộn trong vùng xem, không làm tràn trang. File Excel không đúng mẫu LB vẫn cần duyệt thủ công, Lần 2 vẫn cần duyệt.

## V3.47 – Tên file báo cáo theo ngày khai thác

Word/PDF có tên DỰ BÁO KHAI THÁC NGÀY DD.MM.YYYY.docx/pdf, lấy ngày khai thác từ bản xem trước đúng lịch bay đã chọn, không dùng ngày hiện tại. Lần 1/Lần 2 vẫn ghi trong báo cáo; tên file không thêm hậu tố lần. Sửa hai kiểm thử phát hành V3.46 còn ràng buộc cách đặt tên/cache cũ.

## V3.46 – Xuất theo bản xem trước

Xuất trực tiếp bản xem trước đang hiển thị đúng ngày, không tự tải lại dữ liệu khi bấm Word/PDF. Đồng bộ bảng quân số theo ca với mẫu web: nền xanh nhạt, chữ xanh đậm, tiêu đề/cột đơn vị căn giữa, cột ca sáng và tối bằng nhau, từng nhóm xuống dòng. PDF và Word vẫn phân trang theo A4; Word giữ khả năng chỉnh sửa.

## V3.45 – Bổ sung quân số Kho hàng và trình bày từng dòng

Bảng quân số Lần 1/Lần 2 gồm ĐH, PVHK, PVSĐ và Kho hàng. Kho hàng lấy đúng mã WAREHOUSE_CARGO đã xác nhận theo ca; ô chưa có số liệu là CHỜ XÁC NHẬN, số 0 được giữ nguyên. Mỗi nhóm nhân sự một dòng trong giao diện và Word/PDF; không gộp nhóm, không tự tính số người.

## V3.44 – Xác nhận xóa xe đã có dữ liệu

Khi ADMIN/ĐH xóa xe bổ sung đã có số liệu của bất kỳ đơn vị nào (kể cả số 0), phải nhập XÓA. Xe chưa có số liệu chỉ cần xác nhận thông thường. Máy chủ kiểm tra lại và từ chối nếu thiếu xác nhận; giữ nhật ký xóa và bảy giờ cố định. Bản này không tự xóa dữ liệu.

## V3.43 – Xóa xe giao ca bổ sung ngay trên bảng

ADMIN và ĐH có nút XÓA XE ngay cạnh giờ bổ sung, xác nhận trước khi xóa dữ liệu của các đơn vị. RPC hiện hữu ghi nhật ký và bảo vệ bảy giờ cố định. Sau xóa, bảng, xem trước, PNG/PDF đều đọc lại dữ liệu đã lưu. Không thay đổi giao diện lễ hoặc định mức xe.

## V3.42 – Đổi mật khẩu ngay trên Manager

Sau khi ADMIN reset hoặc tạo tài khoản, người dùng đăng nhập bằng mật khẩu tạm và đổi mật khẩu trực tiếp tại Manager. Dùng lại Edge Function sagscxr-rns-password xác thực phiên và xử lý cờ bắt buộc đổi mật khẩu. Sau khi lưu, đăng nhập bằng mật khẩu mới; phân quyền độc lập giữ nguyên. Không yêu cầu quyền RNS.

## V3.41 – Khắc phục tải thư viện đăng nhập

Đồng bộ phiên bản ứng dụng, sidebar bên trái, tài nguyên cache và kiểm thử phát hành. Giữ chức năng RESET MK 123456 của V3.40. Thư viện Supabase UMD được đóng gói cục bộ trong GitHub Pages; không dùng CDN ngoài.

## V3.39 — Sửa màn hình đăng nhập, workspace toàn màn hình và ảnh SAGS cũ (HDSD)

Bản V3.39 giải quyết ba lỗi được phản ánh ngày 27/11/2026:
1. **Màn hình đăng nhập không ổn định:** Lớp `v300-ready` của workspace được gỡ khi không có phiên đăng nhập hoặc tài khoản chưa đủ quyền; lớp này được tạo lại trên mỗi lần đăng nhập thành công, không chỉ lúc mở workspace lần đầu. Biểu mẫu đăng nhập được rút gọn nhãn và có kiểm tra ô trống, khóa nút khi đang gửi, thông báo mất kết nối rõ ràng.
2. **Sau đăng nhập chưa đầy màn hình:** Bỏ giới hạn chiều rộng `1680px` của `body.v300-ready .layout`, cho `#app`, `#v300Root`, `.v300-shell` chiếm toàn bộ chiều rộng/chiều cao còn lại của trình duyệt. Hỗ trợ máy tính màn hình lớn 2560px, tablet, điện thoại; không cuộn ngang.
3. **Chữ SAGS cũ trong ảnh:** Ảnh hero Tổng quan trước kia dùng `assets/holiday/apron-detail.webp` có sẵn dòng chữ **SAGS** trên xe phục vụ. V3.39 thay hero bằng **banner lễ hội nguyên gốc E-Report** `assets/holiday/banner.webp` không có chữ SAGS cũ, ẩn nhãn/lời chúc HTML trùng; giữ logo SAGS chuẩn ở phần điều hướng. Ảnh mẫu và ảnh xe giao ca nghiệp vụ vẫn giữ cấu trúc dữ liệu/giờ xe.
4. **Ảnh đăng nhập cũng chứa chữ SAGS in sẵn trên xe:** Thay lớp ảnh `apron.webp` ở nền đăng nhập bằng ảnh **sân đỗ ban đêm** `assets/branding/apron-night-v6494.webp` và **banner lễ hội** `assets/holiday/banner.webp` của E-Report; giữ bố cục trái/phải, không còn phần chữ SAGS cũ trên xe trong ảnh. Logo SAGS chính thức trong card đăng nhập vẫn được giữ.
5. **Khung đăng nhập chồng trên trang Tổng quan ở bản xem trước:** CSS toàn màn hình phải tuân thủ thuộc tính `hidden`, nên thêm quy tắc `main.layout[hidden]`, `#app.hidden` và `#v300Root[hidden]` có ưu tiên cao. Kiểm thử Chromium giờ kiểm tra khung đăng nhập thật sự biến mất khi chọn Trang chủ.

### Đăng nhập không phụ thuộc CDN
- Không tải `supabase-js` qua CDN jsDelivr khi mở ứng dụng. Gói GitHub Pages tự đóng bản `@supabase/supabase-js@2.50.0` từ npm vào `vendor/supabase.js` (cùng origin với ứng dụng), kiểm tra tồn tại trước khi deploy.
- Vẫn dùng **Supabase Authentication chính thức**, publishable key hiện có; không thay đổi quyền/RLS, không sử dụng tài khoản mẫu hay lưu mật khẩu trong mã.
- Nếu email/mật khẩu trống, hiển thị nhắc nhập; khi đăng nhập nút được khóa tạm để tránh gửi trùng; khi Supabase mất mạng hiển thị lỗi và cho thử lại. Đăng xuất vẫn dùng `sb.auth.signOut`.

### Cách kiểm tra
- Ứng dụng: `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/`, nhãn **V3.39**.
- Bản xem trước (không cần đăng nhập/dữ liệu thật): `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/festive-preview-v339.html`.
- Kiểm tra màn hình đăng nhập, đăng xuất, giao diện thường/lễ hội, Tổng quan full-width, các màn hình nghiệp vụ, ảnh xe giao ca, Word/PDF như trước. Các trường, thời gian xe, quân số và phương án vẫn giữ nguyên.

### Kiểm thử/triển khai
- CI tiếp tục chạy toàn bộ kiểm thử nghiệp vụ đã có, bổ sung static V3.39 và Chromium thật ở **2560×1440, 1440×900, 768×1024, 390×844, 320×640**.
- Bộ kiểm thử Chromium dùng danh tính **giả lập trong bộ nhớ**, không yêu cầu tài khoản thật và **chặn yêu cầu mạng đến Supabase**, để kiểm tra giao diện thực sự chuyển trạng thái đăng nhập → workspace → đăng nhập; đo `getBoundingClientRect()` của `main.layout`, `.v300-shell` và tràn ngang màn hình. Kiểm tra thư viện Supabase được tải từ file cục bộ.
- CI chụp ảnh lưu dưới artifact `ui-regression-v339`. Không thay đổi dữ liệu Supabase, không gửi Zalo. Kiểm thử đăng nhập bằng tài khoản thật chỉ xác nhận được trên hệ thống sản xuất với tài khoản được ủy quyền.

## V3.38 — Chỉnh lại khoảng cách trong ảnh xe sau khi xem ảnh chụp trình duyệt (HDSD)

V3.38 kế thừa toàn bộ các sửa lỗi giao diện/đăng nhập/header/biểu mẫu của V3.37. **Đã xem trực tiếp ảnh chụp Chromium V3.37** ở PC và điện thoại, phát hiện dòng xác nhận **“ĐỦ 4/4 ĐƠN VỊ”** quá sát các con số nhân sự ở cạnh dưới của mỗi thẻ giờ xe. Đây là lỗi trình bày có thật mà bài test tràn ngang chưa phát hiện.

### Thay đổi
- Ảnh xe giao ca có thẻ giờ xe cao từ **135px → 155px**, khoảng cách giữa hai thẻ từ **145px → 165px**; chiều cao toàn ảnh tự giãn theo số mốc xe. Không nới bề ngang, không thêm nội dung.
- Dòng tình trạng xác nhận (`ĐỦ 4/4`, `TẠM TÍNH`, `CHỜ 4 ĐƠN VỊ`) và gợi ý xe được đưa xuống **y+141** thay vì **y+127**, tạo một dòng chân thẻ riêng, không đè lên các trị số ở `y+108`.
- Giữ nguyên 7 mốc xe cố định, đúng tên 4 đơn vị, số người từng đơn vị, tính toán gợi ý sức chứa và phân biệt đủ/chưa đủ xác nhận. Dữ liệu không thay đổi.
- Cả ảnh **PNG/PDF** và **XEM MẪU ẢNH XE** sử dụng chung bộ vẽ. Khi tắt giao diện lễ hội, mẫu ảnh tự về màu thường.

### Cách kiểm tra
- Mở **ứng dụng chính** `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/` và kiểm tra nhãn `V3.38`. Sau khi đăng nhập, vào **XE GIAO CA → XEM TRƯỚC / XUẤT PNG / PDF** để xem ảnh với đúng dữ liệu của các đơn vị.
- Có thể kiểm tra **bản xem trước an toàn, không kết nối Supabase** tại `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/festive-preview-v338.html`; số liệu trong đây chỉ minh họa.
- CI kiểm thử cú pháp, 38 bài nghiệp vụ/UI và Chromium ở 4 kích thước PC/tablet/điện thoại. Bổ sung kiểm tra chiều cao ảnh xe ít nhất 915px khi có 4 hàng và kiểm riêng dòng chân thẻ, lưu screenshot `ui-regression-v338` để duyệt thị giác.

**Giới hạn:** Kiểm thử Chromium chạy với Supabase bị chặn, không sử dụng dữ liệu cá nhân/khai thác thực tế. Các nghiệp vụ yêu cầu tài khoản thật cần được kiểm tra trong môi trường người dùng được ủy quyền; không đánh đồng kiểm thử giao diện với toàn bộ quy trình sản xuất.

## V3.37 — Audit toàn dự án, sửa giao diện và kiểm thử bằng Chromium thật (HDSD)

Bản V3.37 tiếp tục dùng 6 ảnh gốc E-Report Premium V1.4, **không thay đổi nghiệp vụ dữ liệu**, và thay thế các tài nguyên giao diện V3.36 bằng `v337-festive.css`, `v337-festive.js`. Chỉ khi toàn bộ kiểm thử và deploy đều đạt mới dùng bản phát hành mới.

### Các lỗi sửa cụ thể
1. **Trùng/khó đọc nội dung biểu mẫu:** V3.36 áp đặt `--v300-ink` trắng và `--v300-line` tối cho toàn bộ `#v300Root`, nhưng nhiều trang nghiệp vụ sử dụng card nền trắng. V3.37 giữ token chữ tối/đường viền sáng mặc định ở phần nhập liệu, chỉ dùng token chữ sáng ở **Tổng quan**. Dữ liệu ĐH, PVHK, PVSĐ, Kho, báo cáo và các ô nhập không bị chuyển thành trắng trên trắng.
2. **Header tài khoản tràn màn hình:** Trên desktop vừa, tablet và điện thoại, tên nhân viên + phiên bản + nút đăng xuất + hai nút lễ hội làm rộng thanh header. V3.37 cho header tự xuống dòng, rút gọn chữ, giới hạn kích thước logo và hiển thị điều khiển theo độ rộng máy; không tự ép khung nghiệp vụ phóng to.
3. **Xem mẫu ảnh xe không theo chế độ:** Khi người dùng chọn **GIAO DIỆN THƯỜNG**, chức năng **XEM MẪU ẢNH XE** trước đây vẫn ép chế độ Giáng sinh từ khung thời gian. V3.37 lấy `currentSeason()` thay vì `windowSeason()`, nên mẫu ảnh phản ánh chính xác chế độ đang bật. **XUẤT PNG/PDF** giữ dữ liệu thật và trạng thái đã xác nhận.
4. **Trùng lớp cũ/mới:** `index.html` chỉ nạp **một** CSS và **một** JavaScript lễ hội V3.37. Không nạp V3.34/V3.35/V3.36 trong trang chính. Card đăng nhập dùng ảnh thật của E-Report, không chồng banner/lời chúc; Tổng quan có một hero, các form vẫn nguyên bố cục.

### Xem và sử dụng
- **Ứng dụng chính:** `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/`.
- **Bản xem trước V3.37 (không cần đăng nhập):** `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/festive-preview-v337.html`. Chọn **ĐĂNG NHẬP / TRANG CHỦ / ẢNH XE GIAO CA** và **GIÁNG SINH / TẾT DƯƠNG LỊCH / GIAO DIỆN THƯỜNG**; số liệu ảnh xe chỉ là minh họa, không phải nguồn nghiệp vụ.
- **Chế độ lễ hội tự động:** 27/11–26/12/2026: Giáng sinh. 27/12/2026–03/01/2027: Tết Dương lịch. Ngoài khoảng đó giao diện về bình thường.
- Các nút **XUẤT PNG, PDF, Word** và dữ liệu đã lưu không bị thay đổi; người dùng vẫn nhận ảnh xe theo chế độ đang bật. Hệ thống không tự gửi Zalo.

### Bảo đảm phát hành
- CI GitHub Actions tiếp tục kiểm tra cú pháp và **38 bài regression nghiệp vụ/giao diện**. Bổ sung bài kiểm tra static V3.37 và test mở **Chromium thật** ở 4 kích thước: 1440×900, 768×1024, 390×844 và 320×640.
- Test browser kiểm tra giao diện đăng nhập, header không chồng, card nằm trong bề ngang màn hình, hình/logo tải được, các tab Trang chủ/Ảnh xe, chuyển đổi giao diện thường/Tết Dương lịch, không tràn ngang và không lỗi JavaScript. Ảnh chụp QA được lưu vào artifact GitHub Actions `ui-regression-v337`.
- Trong browser QA, truy cập Supabase bị chặn; test không đăng nhập hoặc truy cập dữ liệu sản xuất. Vì không có tài khoản nghiệp vụ kiểm thử, **không coi đây là kiểm chứng end-to-end trên dữ liệu thật**. Mọi cập nhật dữ liệu vẫn phải được đánh giá khi sử dụng thực tế.

## V3.36 — Sửa lỗi chồng lấn giao diện cũ/mới, đồng bộ E-Report Premium và triển khai Pages (HDSD)

**Nguồn chuẩn:** E-REPORT-SAGS V1.4 Premium và sáu ảnh gốc lưu tại `assets/holiday/`, `assets/branding/`. V3.36 thay hoàn toàn lớp CSS/JS lễ hội V3.35 trong `index.html` bằng một lớp `v336-festive.css` + `v336-festive.js`; không chạy đồng thời controller V3.34/3.35.

### Các lỗi được xử lý

- **Lỗi chữ/ảnh trùng khi đăng nhập:** hình nền `assets/holiday/apron.webp` **đã chứa** lời chúc Merry Christmas & Happy New Year 2027; từ V3.36 không chèn thêm `sags-festive-login-greet` hay `sags-festive-banner`. Tắt header ứng dụng khi màn hình đăng nhập đang hiển thị, chỉ còn **một khối đăng nhập bên trái** và **ảnh nền E-Report bên phải**. Biểu tượng SAGS trong card login là ảnh thực, không chứa lời chúc lặp.
- **Lỗi header nhiều tầng:** Sau đăng nhập, header hiện đúng một lần; không có banner lễ hội rời kéo dãn đầu trang. Trang **TỔNG QUAN** có một khối `sags-premium-hero` duy nhất với hình `apron-detail.webp`. Khi chuyển sang các module nghiệp vụ, phần trang trí được ẩn và các bảng/biểu mẫu gốc giữ độ tương phản.
- **Lỗi chồng mode:** CSS hoạt động theo `html[data-sags-season]` và trạng thái `#authpanel.hidden` / `body.v300-ready`; chỉ một controller xử lý ngày mùa lễ hội, logo, nút bật/tắt. Tắt lễ hội sẽ loại bỏ CSS mùa lễ hội và ẩn logo phụ, trả lại trang nhập liệu gốc. Giảm chuyển động tuyết khi người dùng bật Reduce Motion.
- **Lỗi preview:** Bản cũ có toolbar, dải ghi chú màu kem, header, banner và chữ chúc phủ ảnh. Bản V3.36 **bỏ dải ghi chú và banner**, dùng toolbar xem trước duy nhất, ẩn header ở trang đăng nhập, bỏ chữ chúc HTML phủ lên nội dung đã có sẵn trong ảnh. Khi chọn TRANG CHỦ/ẢNH XE, điều kiện `hidden` được cập nhật đúng theo tab nên CSS login không lọt sang workspace.
- **Ảnh xe giao ca:** Bộ xuất PNG/PDF đọc controller V336, giữ hình sân đỗ E-Report, thẻ navy-champagne và dữ liệu theo 7 giờ xe; chuyển về ảnh V3.33 khi tắt lễ hội, không thay đổi quân số/giờ/nhóm đơn vị.
- **Lỗi pipeline Pages:** cập nhật `.github/workflows/pages.yml` để chép đủ `assets/holiday/*`, `assets/branding/*` và **hai trang xem trước** vào artifact deploy. Kiểm thử CI phiên bản cũ được cập nhật để tránh khóa cứng mã `V3.26`.

### Cách xem trước

Mở trang **`https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/festive-preview-v336.html`**. Dùng thanh trên chọn **ĐĂNG NHẬP / TRANG CHỦ / ẢNH XE GIAO CA** và **GIÁNG SINH / TẾT DƯƠNG LỊCH / GIAO DIỆN THƯỜNG**. Trang xem trước **không kết nối Supabase, không yêu cầu đăng nhập và dùng dữ liệu minh họa**.

Ứng dụng chính: **`https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/`**. Khi hiển thị **V3.36**, sử dụng nút **GIAO DIỆN THƯỜNG/BẬT GIAO DIỆN LỄ HỘI**; ảnh xuất xe giao ca dùng đúng chế độ đang bật.

**Thời gian mặc định như E-Report:** Giáng sinh 27/11–26/12/2026; Năm mới 27/12/2026–03/01/2027; sau đó tự tắt.

**Bảo toàn:** Không sửa Supabase, không gửi Zalo, không thay đổi nghiệp vụ tính xe, 7 mốc giờ, biểu mẫu hay số liệu báo cáo. Không tự kết luận dữ liệu chưa xác nhận.

## V3.35 — Đồng bộ giao diện lễ hội với E-Report Premium V1.4 (HDSD)

V3.35 **thay thế giao diện Giáng sinh V3.34**, khắc phục tình trạng khác hẳn E-Report. **Nguồn tham chiếu trực tiếp:** repository `sagsdieuhanh-gif/E-REPORT-SAGS`, giao diện **V1.4 — CHRISTMAS & NEW YEAR PREMIUM** ngày 27/11/2026.

### Tài nguyên và kiểu thiết kế được dùng đúng từ E-Report
- Đã sao chép **nguyên bản** 6 file, kiểm tra SHA giống nguồn: `assets/holiday/apron.webp`, `assets/holiday/apron-detail.webp`, `assets/holiday/mobile.webp`, `assets/holiday/banner.webp`, `assets/branding/apron-night-v6494.webp`, `assets/branding/logo.png`.
- CSS `v335-ereport-premium.css` lấy trực tiếp hệ màu E-Report Premium (navy `#071528`, vàng champagne `#efd09a`, viền vàng mờ `rgba(231,191,121,.35)`), ảnh sân đỗ được dùng cho giao diện đăng nhập và thẻ hero trang chủ; bảng điều khiển nền tối, menu chọn màu vàng. Logo chuẩn, hình PC/mobile và nền sân đỗ đúng tài nguyên gốc.
- Giữ nguyên giao diện nhập nghiệp vụ, bảng dữ liệu và bản báo cáo in khi ở chế độ thường; giao diện Premium không thay đổi số liệu, phân quyền, phép tính hoặc biểu mẫu.
- Đồng bộ với E-Report: **Giáng sinh 27/11–26/12/2026**, **Tết Dương lịch 27/12/2026–03/01/2027**. Tự ngắt sau giai đoạn này. Nút **GIAO DIỆN THƯỜNG / BẬT LỄ HỘI** còn hoạt động trên từng trình duyệt.

### Ảnh xe giao ca
- **XE GIAO CA → XEM TRƯỚC ẢNH / XUẤT PNG / PDF**: khi lễ hội bật, phần đầu ảnh dùng trực tiếp `apron-detail.webp`, card giờ xe xanh navy, viền champagne và chữ trắng/vàng giống kiểu E-Report Premium. **Không tô/che giá trị trong bảng**; các mốc 07:00, 17:30, 19:30, 16:30, 18:30, 02:00, 08:15 vẫn giữ nguyên và không có +1 trên mốc chuẩn.
- Khi người dùng tắt chủ đề, ảnh quay lại mẫu bình thường của V3.33; nguồn và kết quả phép tính không thay đổi.
- Trong ảnh có đúng 4 cột đơn vị ĐH/PVHK/PVSĐ/QA & IT, số người, trạng thái xác nhận, gợi ý xe ngắn và phân biệt chưa có dữ liệu.

### Xem trước chính thức trước khi dùng số liệu thật
- Mở **`https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/festive-preview-v335.html`**.
- Trang này là **mẫu độc lập không cần đăng nhập và không kết nối Supabase**. Cho phép đổi giữa **ĐĂNG NHẬP / TRANG CHỦ / ẢNH XE GIAO CA**; đổi qua **GIÁNG SINH / TẾT DƯƠNG LỊCH / GIAO DIỆN THƯỜNG**.
- Mẫu ảnh xe dùng số liệu **minh họa có đánh dấu rõ**. Nút `XEM MẪU ẢNH XE` trong ứng dụng vẫn hoạt động theo dữ liệu mẫu, không tải/ghi dữ liệu nghiệp vụ.

### Kiểm tra
- Đã kiểm tra mã JavaScript, đường dẫn asset, lịch và cơ chế bật/tắt chủ đề, 7 giờ xe chuẩn, số lượng 4 đơn vị, các trạng thái nguồn và phép vẽ ảnh thật theo đường dẫn `apron-detail.webp` bằng mô phỏng canvas. Không thực hiện cập nhật dữ liệu Supabase hoặc gửi Zalo.
- **Chưa xác minh thực địa bản triển khai GitHub Pages hoặc mở ảnh PNG/PDF bằng trình duyệt thực tế trên thiết bị người dùng**.

## V3.34 — Giao diện Giáng sinh/Năm mới giống E-Report và ảnh xe giao ca mùa lễ hội (HDSD)

V3.34 kế thừa màu sắc và thời gian hiển thị từ **E-REPORT-SAGS V1.2** (chủ đề Giáng sinh & New Year 2027). Chỉ thay đổi cách trình bày, tuyệt đối không thay đổi dữ liệu nghiệp vụ, biểu mẫu, quyền, số người hay cách tính xe.

### Thời gian áp dụng và bật/tắt
- **27/11–26/12/2026:** Giáng sinh, lời chúc **Merry Christmas & Happy New Year 2027**.
- **27/12/2026–03/01/2027:** Tết Dương lịch, lời chúc **Happy New Year 2027**.
- Sau 03/01/2027: tự trở lại giao diện thường, không cần sửa ứng dụng. Ngày được tính theo giờ Việt Nam.
- Trong giai đoạn lễ hội, giao diện mặc định BẬT. Ở thanh trên có nút **☀ GIAO DIỆN THƯỜNG / 🎄 BẬT LỄ HỘI** để mỗi người tự chọn. Lựa chọn chỉ lưu trên chính trình duyệt đang dùng, không thay đổi người khác và không lưu vào database.

### Giao diện
- Màu xanh navy, vàng champagne, đèn trang trí nhẹ và banner chúc mừng; giữ logo SAGS gốc.
- Màn hình đăng nhập có lời chúc và tuyết nhẹ trên nền, chỉ khi ở giao diện mùa lễ hội. Hỗ trợ chế độ giảm chuyển động, màn hình điện thoại.
- Trang chủ và khu vực điều hướng có viền, nhấn màu vàng; không đưa hình trang trí đè lên trường nhập liệu, dữ liệu, bảng theo dõi, nội dung báo cáo và bản in nghiệp vụ.

### Ảnh xe giao ca PNG/PDF
- Vào **XE GIAO CA** rồi chọn **XEM TRƯỚC / XUẤT PNG / XUẤT PDF** như trước. Khi giao diện lễ hội đang bật, ảnh sử dụng nền đầu/cuối navy, điểm nhấn vàng champagne, lời chúc Giáng sinh hoặc Năm mới, nhưng vẫn **giữ rõ 2 tuyến, 7 giờ xe, 4 đơn vị, quân số, trạng thái xác nhận và gợi ý sức chứa**.
- Khi người dùng tắt lễ hội thì ảnh xuất trở lại giao diện V3.33 thông thường.
- Đặc biệt có nút **🚌 XEM MẪU ẢNH XE** trên thanh trên, chỉ hiện trong mùa lễ hội. Nút này mở ảnh mẫu dựng bằng **dữ liệu minh họa** với watermark “BẢN XEM TRƯỚC · SỐ LIỆU MINH HỌA”, không truy cập Supabase và không tải/ghi dữ liệu thật. Chỉ để duyệt hình thức trước khi xuất ảnh chính thức.
- Ảnh PNG và PDF vẫn lấy từ cùng bộ vẽ, nội dung nghiệp vụ không bị suy đoán hay thay đổi. Không mở tính năng gửi Zalo tự động.

**Kiểm tra:** cú pháp JS, lịch kích hoạt, bật/tắt, việc giữ nguyên thông tin ca xe, màu ảnh PNG và không đọc nguồn trong bản xem trước được kiểm tra bằng mock. Chưa xác nhận hiển thị thực tế trên mọi thiết bị hoặc PDF đã mở thủ công.

## V3.33 — Ảnh xe giao ca tối giản, dễ đọc (HDSD)

Bản cập nhật V3.33 chỉ tinh gọn **ảnh/PDF tổng hợp XE GIAO CA** và phần xem trước ảnh tương ứng. Không thay đổi giờ xe, số lượng nhân sự, dữ liệu nguồn, cách tính gợi ý sức chứa, phân quyền hoặc thông tin được lưu.

### Nội dung ảnh mới

- Tiêu đề ngắn **XE GIAO CA · SAGS CXR** và **ngày khai thác**.
- **Hai cột tuyến xe:** NHA TRANG → CAM RANH (xe đi làm) và CAM RANH → NHA TRANG (xe về).
- **Mỗi mốc xe:** giờ chạy (lớn, nổi bật), **tổng số người đã nhập**, quân số từng đơn vị **ĐH / PVHK / PVSĐ / QA & IT**, trạng thái **ĐỦ 4/4 ĐƠN VỊ / TẠM TÍNH x/4 / CHỜ 4 ĐƠN VỊ**, gợi ý xe theo sức chứa ngắn gọn khi có quân số. Giờ bổ sung có nhãn riêng.
- Không đưa số **0 người** nếu chưa có đơn vị nào nhập; khi không có nguồn phải hiện **— / CHƯA NHẬP**. Với mốc chưa đủ 4 đơn vị, tổng số người và gợi ý xe vẫn ghi **TẠM TÍNH**, không tự kết luận số xe cần điều.
- Dòng cuối chỉ còn số mốc, số đủ xác nhận, số chưa xác nhận và một câu lưu ý: **gợi ý xe không xác nhận xe khả dụng**.

### Đã bỏ khỏi ảnh

- Dải **GỢI Ý XE THEO GIỜ** lặp ở đầu ảnh.
- Chi tiết **số ghế dư**, thống kê **trên 45 người**, bảng 5 chỉ số và 3 dòng chú thích dài ở cuối.
- Hình xe trang trí không còn sử dụng để tránh tải tài nguyên thừa. Số lượng/loại xe vẫn xuất ở dạng chữ dễ đối chiếu.

### Cách xuất

Vào **XE GIAO CA** trong MANAGER ON DUTY, nhập/xác nhận quân số theo từng mốc như trước, sau đó dùng chức năng **XEM TRƯỚC / XUẤT ẢNH PNG / XUẤT PDF** hiện có. Cả xem trước, PNG và PDF sử dụng **cùng bản vẽ**, không có mẫu khác nhau.

Giữ nguyên các mốc xe: **NHA→CXR 07:00, 17:30, 19:30; CXR→NHA 16:30, 18:30, 02:00, 08:15**. Mốc 08:15 hiển thị đúng **08:15**, không có dấu cộng.

**Kiểm thử:** mô phỏng 7 mốc, đủ/thiếu xác nhận, quân số bằng 0, phân bổ 4 đơn vị, gợi ý xe và giờ chuẩn. Chưa xác minh trực quan trên thiết bị người dùng hoặc file PDF thực tế.

## V3.32 — Đưa 10 mục nhận định vào khung như các bảng phía dưới (HDSD)

Từ **BÁO CÁO → TẠO / CẬP NHẬT BẢN XEM TRƯỚC**, phần **II. NHẬN ĐỊNH VÀ PHƯƠNG ÁN TỔ CHỨC PHỤC VỤ** hiển thị **10 khung có viền** cho các nội dung 01–10.

- **Mỗi khung:** hàng đầu có số mục và tên nội dung; dưới đó là 2 ô **NHẬN ĐỊNH TRỌNG TÂM** và **PHƯƠNG ÁN TỔ CHỨC PHỤC VỤ** với đường kẻ phân cách; cuối cùng là hàng **ĐƠN VỊ THỰC HIỆN** nếu có dữ liệu.
- **Bản xem trước:** dùng màu tiêu đề, đường viền và cấu trúc ô đồng nhất với bảng ở các mục III–IV. Điện thoại tự xếp hai nội dung theo chiều dọc nhưng vẫn giữ đủ khung.
- **XUẤT WORD:** 10 khung là các **bảng Word có đường viền thật**, tiêu đề và dòng đơn vị thực hiện là các ô gộp; không bị mất khung khi xuất.
- **XUẤT PDF:** giữ đường kẻ từng ô, hàng tiêu đề, hàng đơn vị thực hiện; nếu nội dung dài, ngắt trang và nhắc lại tiêu đề/nhãn cột để bảo toàn toàn bộ chữ.
- Không thay đổi bất kỳ dữ liệu, nhận định, phương án, số liệu sản lượng, biểu đồ Peak Hours, phân quyền hay tính toán nào. Không ghi/sửa dữ liệu ở Supabase.

**Kiểm tra:** đã kiểm tra mô phỏng đủ 10 khung, trường hợp thiếu đơn vị thực hiện và một mục dài phải sang trang, không cắt nội dung. Chưa kiểm thử trực quan file PDF/Word xuất từ trình duyệt thực tế.

## V3.31 — Xuất biểu đồ Peak Hours sắc nét (HDSD)

Khi xem hoặc xuất **Báo cáo điều hành D+1 → PHÂN BỔ LƯỢT BAY THEO GIỜ (STA / STD) → PEAK HOURS · 24 GIỜ**:

- **Trên màn hình:** biểu đồ vẫn hiển thị theo đúng nguồn và 4 nhóm màu hiện tại, không thay đổi số liệu/trục giờ.
- **XUẤT WORD:** dùng SVG gốc với tỷ lệ hình `1120 × 405` để tạo ảnh PNG `3360 × 1215` (3 lần độ phân giải). Không ép chiều cao biểu đồ vào khung 165 px như trước; cột, chữ, các nhãn trục và chú giải giữ đúng tỷ lệ.
- **XUẤT PDF:** trang báo cáo dùng kết xuất 3x A4 (1785 × 2526 px) thay cho 2x; biểu đồ được giữ đúng tỷ lệ và mã hóa ảnh chất lượng cao hơn. PDF có thể nặng hơn bản cũ, và số trang tùy nội dung thực tế.
- **Cách dùng:** mở **BÁO CÁO → TẠO / CẬP NHẬT BẢN XEM TRƯỚC → XUẤT WORD hoặc XUẤT PDF**, sau đó mở file và phóng to biểu đồ để kiểm tra.
- Không thay đổi cách tính Peak Hours, số chuyến, thứ tự màu, bố cục 10 nội dung báo cáo, các nguồn xác nhận hay quyền truy cập. Các hình ảnh không phải SVG tiếp tục sử dụng luồng xuất cũ.

**Lưu ý kiểm thử:** kiểm tra cú pháp và xác minh SVG Peak Hours được nhận đúng tỷ lệ/kích thước bằng bài thử tự động. Chưa kiểm chứng trực quan trên Word/PDF thực tế ở từng thiết bị.

## V3.30 — Báo cáo điều hành dễ đọc hơn (HDSD)

Bản V3.30 chỉ thay đổi **cách trình bày báo cáo**; không làm thay đổi dữ liệu nguồn, nghiệp vụ nhập/xác nhận, quyền truy cập, cách tính sản lượng, cao điểm, GSE hay booking.

### Xem báo cáo
1. Vào **BÁO CÁO** và chọn **TẠO / CẬP NHẬT BẢN XEM TRƯỚC**.
2. Phần **I. Tóm tắt khai thác** giữ số liệu, biến động và trọng điểm; biểu đồ theo giờ được mở rộng để dễ đọc.
3. Phần **II. Nhận định và phương án tổ chức phục vụ** vẫn có đủ **10 mục** như trước, nhưng mỗi mục có một tiêu đề riêng, bên dưới chia thành:
   - **NHẬN ĐỊNH TRỌNG TÂM**: dữ liệu và nguy cơ có căn cứ.
   - **PHƯƠNG ÁN TỔ CHỨC PHỤC VỤ**: việc cần phối hợp/chuẩn bị.
   - **ĐƠN VỊ THỰC HIỆN**: đầu mối theo đúng dữ liệu báo cáo.
4. Nội dung bổ sung từ các đơn vị đã xác nhận được tách thành **đoạn riêng**. Không gộp hết vào một dòng và không cắt bỏ thông tin đã cung cấp.
5. Phần **quân số theo ca**, **thông tin các phòng**, **khung giờ ưu tiên**, **phân công phối hợp** và **kiến nghị Ban TGĐ** vẫn ở cùng thứ tự nghiệp vụ như trước.

### Xuất Word và PDF

- Dùng nút **XUẤT WORD** hoặc **XUẤT PDF** như cũ.
- Phiên bản mới không cố nén báo cáo vào đúng hai trang; có thể phát sinh thêm trang khi dữ liệu dài để giữ cỡ chữ dễ đọc.
- Word/PDF dùng cùng trình tự nội dung và đầy đủ dữ liệu của bản xem trước. Các điều khiển ẩn thông tin chưa xác nhận khi xuất PDF giữ nguyên.
- Trên điện thoại, mục **Nhận định** và **Phương án** tự xếp dọc, tránh bảng ba cột chữ nhỏ.

**Kiểm tra nguồn:** Chỉ phản ánh dữ liệu đã có. Bản này không tự kết luận đủ nhân sự, đủ thiết bị, có booking hoặc đã khắc phục sự việc nếu chưa có xác nhận.

## V3.29 — Nhập dữ liệu theo cấu trúc báo cáo TGĐ (HDSD)

**Mục tiêu:** mỗi thông tin được đơn vị xác nhận phải đi vào đúng nội dung của báo cáo, không cần nhập lại dữ liệu có từ Excel lịch bay. Các chức năng nhập lịch Lần 1/Lần 2, booking, quân số, phân quyền, xác nhận và xuất Word/PDF giữ nguyên.

### 1. Các phòng nhập như sau

- **Phòng Điều hành:** nhập tổng quân số **ca sáng/ca tối**; Điều phối chỉ là nhóm bổ sung, không coi là toàn phòng. Mục nội dung bổ sung gồm AOC/bãi đỗ (Mục 04), ưu tiên cao điểm/yêu cầu hãng (Mục 02), kiến nghị hoặc vấn đề cần phối hợp (Mục 10).
- **PVHK:** nhập nhân sự 3 nhóm (Cán bộ Phòng, Đội khách đi, Đội khách đến) theo ca; nhập phương án quầy/gate/boarding (Mục 05), khách đặc biệt (Mục 03), bố trí chuyến thân rộng/khách đông (Mục 03), nguy cơ hành lý (Mục 07).
- **PVSĐ:** nhập nhân sự 6 nhóm theo ca, tách đúng chính/SKO/TC. Mục GSE: nhập mã xe, trạng thái, hư hỏng/hạn chế, **ảnh hưởng**, **phương án thay thế**, thời gian dự kiến (nếu được xác nhận). Khi muốn sửa xe cũ phải chọn mã ở “Chỉnh sửa thiết bị đã báo”, không ghi đè tùy tiện bằng cách nhập trùng mã. Các ghi chú điều phối, nhân lực, tàu thân rộng, GSE được ánh xạ lần lượt vào Mục 02, 05, 03, 06.
- **Kho hàng:** nhập booking **chuyến đi và chuyến đến** riêng từng bảng; có thể chọn sửa/xóa booking từng chuyến theo V3.27. Nhập ưu tiên bàn giao, nguy cơ chậm và hàng đặc biệt ở Mục 07; phần nhân sự Kho nằm trong khối **tùy chọn** và nếu được xác nhận sẽ được phản ánh ở Mục 07, không tự cộng vào bảng quân số ĐH/PVHK/PVSĐ.
- **QA/IT:** ghi thông tin an toàn, FOD, thời tiết đã xác nhận (Mục 09), ảnh hưởng và biện pháp phòng ngừa (Mục 09), tồn tại và kết quả theo dõi (Mục 10).

### 2. Xem trước / chỉnh sửa / xóa nội dung

- Mỗi ô ghi chú hiển thị **Mục báo cáo nhận thông tin**. Khi gõ hoặc xóa, khu vực **XEM TRƯỚC THÔNG TIN VÀO BÁO CÁO** cập nhật ngay mà **chưa ghi vào Supabase**.
- **XÓA NỘI DUNG** trên từng ghi chú chỉ làm trống nội dung đang nhập; để thay đổi bản đã lưu phải bấm **LƯU & XÁC NHẬN PHÒNG**. Với GSE dùng **XÓA NỘI DUNG ĐANG NHẬP** để bỏ bản nháp, không xóa thiết bị đã lưu.
- GSE đã báo: chọn mã xe có sẵn để điền lại toàn bộ trường, chỉnh sửa và xác nhận; hệ thống không tự xóa các giá trị chưa nhập của thiết bị khác.
- Khi lưu, dữ liệu đơn vị chỉ được tổng hợp khi trạng thái hồ sơ đơn vị là **CONFIRMED**. Các trường trống tiếp tục là **CHỜ XÁC NHẬN**, không có suy diễn “không phát sinh” hoặc “đủ nhân sự”.
- Mỗi ghi chú đã xác nhận được ánh xạ đến **nhận định hoặc phương án** ở 10 mục báo cáo *sau* các lớp tổng hợp tự động. Nội dung do Điều hành phê duyệt/nhập thủ công được giữ, không bị thay thế; thông tin đơn vị là bằng chứng bổ sung có nguồn.
- Bảng quân số ĐH/PVHK/PVSĐ vẫn theo chuẩn hiện tại và không được cộng trùng SKO/TC; các dòng booking hàng đi/đến vẫn tính riêng. Word/PDF sử dụng chung bản xem trước báo cáo đã tổng hợp.

### 3. Giới hạn

Đây là giao diện nhập và cầu nối báo cáo; **không** tạo nguồn booking, khối lượng, nhân lực, tình trạng GSE hoặc sự kiện mới nếu chưa có dữ liệu thực tế. Mọi dữ liệu đã lưu trước V3.29 giữ nguyên, không có migration hay ghi đè dữ liệu lịch sử.

## V3.28 — Sửa lỗi tự lưu Excel `INVALID_FLIGHT_ROW` (HDSD)

- **Lịch bay → Nhập Excel:** chọn file **LICH BAY SAGS** có sheet `LB`. Hệ thống đọc và kiểm tra các cặp chuyến trước khi tự lưu.
- **Giờ chuyến ngày hôm sau:** ký hiệu `+` được hiểu là ngày tiếp theo (ví dụ `07:00+` = phút 1860 tính từ 00:00 ngày khai thác). Mốc giờ hợp lệ theo bộ đọc Excel đến `23:59+`; dữ liệu được giữ nguyên khi lưu.
- **Ghép chuyến:** chỉ ghép đến–đi khi STD **sau** STA. Nếu hai chuyến có cùng giờ (hoặc không đủ căn cứ), ứng dụng không tự ghép và hiển thị trong các chuyến chưa ghép cần đối chiếu.
- **Nếu nguồn có dòng không hợp lệ:** ứng dụng hiển thị số dòng sheet `LB`, số hiệu chuyến và lý do (ví dụ `STD không sau STA`), không tự sửa giờ hoặc số hiệu. Sửa/kiểm tra file nguồn rồi chọn lại chính file đó để nhập.
- **Không ghi dữ liệu nửa chừng:** bản nhập dùng hàm `ops_import_sags_schedule` trong một giao dịch. Nếu kiểm tra thất bại, giao dịch bị hủy, không ghi một phần lịch.
- **Quy tắc máy chủ:** `ops_flights_valid_times` và hàm nhập lịch đã đồng bộ mức tối đa 2880 phút với cách đọc thời gian ngày hôm sau. Các quy tắc phân quyền, kiểm tra số lượng, trùng chuyến và nguồn bản Lần 1/Lần 2 giữ nguyên.

**Ghi chú kiểm thử:** đã kiểm thử mô phỏng 4 trường hợp: giờ bình thường, qua nửa đêm, giờ ngày hôm sau vượt 30:00, cặp có STA = STD. Chưa dùng lại file cụ thể từng báo lỗi vì file đó chưa được cung cấp trong cuộc trò chuyện.

## V3.27 — Xóa booking hàng hóa nhập sai (HDSD)

Trong **Kho hàng → 01 · Booking hàng hóa**, mỗi dòng ở bảng **Chuyến bay đi** và **Chuyến bay đến** có nút **XÓA**.

- **Dòng đang nhập, chưa bấm LƯU & XÁC NHẬN PHÒNG:** chọn **XÓA** để bỏ riêng dòng. Nếu dòng đã có dữ liệu, ứng dụng hỏi xác nhận. Chưa có thay đổi nào ở Supabase.
- **Booking đã lưu:** chọn **XÓA**, kiểm tra **số hiệu chuyến, ngày khai thác, trọng lượng** trên hộp thoại rồi xác nhận. Ứng dụng xóa *một bản ghi* đúng mã booking/ngày/chuyến trong `ops_warehouse_cargo_plan`; không xóa lịch bay, các booking khác hoặc dữ liệu nhân sự.
- **Booking không khớp lịch hiện tại:** mở khối “booking chưa khớp chuyến đi/đến”, dùng **XÓA BOOKING** tại dòng cần loại bỏ. Không tự gán sang hàng đi/đến.
- **Khi xóa thành công:** số tổng booking hiển thị được tính lại. Các ô đang nhập dở trên cùng trang không bị làm mới.
- **Khi xóa thất bại hoặc bản ghi đã được đồng nghiệp cập nhật:** không tự xóa khỏi màn hình; dùng nút **Đồng bộ** để kiểm tra trước khi thao tác lại.
- **Phân quyền:** chỉ người có quyền nhập Kho hàng (Kho hàng, Điều hành, ADMIN) được xóa theo chính sách RLS hiện hành.
- **Trường hợp chỉ muốn sửa khối lượng/PCS/giờ sẵn sàng:** chỉnh ngay trên dòng và bấm **LƯU & XÁC NHẬN PHÒNG**, không cần xóa rồi nhập lại.

**Lưu ý:** Nút xóa trong V3.27 áp dụng cho booking hàng hóa; không dùng nó để xóa dữ liệu lịch bay hoặc các loại bản ghi nghiệp vụ khác.

## V3.26 — Tài khoản dùng chung, phân quyền RNS / Báo cáo độc lập

- Supabase Authentication dùng chung email và mật khẩu, nhưng **quyền truy cập ứng dụng được cấp riêng** bằng `sags_docs_members` (RNS) và `ops_members` (Báo cáo khai thác ngày).
- Trong **ADMIN → Quản lý tài khoản**, tạo hoặc mời nhân viên mới phải tích chọn RNS, Báo cáo hoặc cả hai. **Không có mặc định được vào cả hai.**
- Dòng tài khoản có nút **PHÂN QUYỀN 2 ỨNG DỤNG** để bật/tắt từng quyền và chọn vai trò tương ứng. Tùy chọn **THU HỒI CẢ HAI QUYỀN** giữ nguyên tài khoản/mật khẩu và dữ liệu.
- Nút **XÓA TÀI KHOẢN** yêu cầu gõ đúng email và xác nhận hai lần. Backend bảo vệ ADMIN và dùng kiểm tra khóa ngoại để không xóa người có dữ liệu nghiệp vụ liên quan. Với tài khoản có lịch sử, hãy thu hồi hai quyền thay vì xóa.
- Người thao tác phải đồng thời là ADMIN của cả RNS và Báo cáo khi sửa hai quyền hoặc xóa tài khoản chung.
- **HDSD:** [HDSD_MANAGER_V3.26.md](HDSD_MANAGER_V3.26.md). SQL bảo vệ dữ liệu: `server/v326-shared-account-delete-check.sql`.

# BAOCAOMANAGERONDUTY — SAGS CXR · V3.10

Ứng dụng báo cáo **dự báo điều hành khai thác D+1**. Mục tiêu: từ lịch bay ngày hôm trước, dự báo các khung chồng lấn, hạn chế bãi/đường công vụ, nguồn lực và hàng hóa; đưa ra phương án phòng ngừa **ngắn gọn, có căn cứ**, đúng trách nhiệm từng đơn vị.

## Thiết kế V3.00

- Giao diện mới `v300-workspace.js` và `v300-workspace.css`: Tổng quan → Lịch bay → Cập nhật theo phòng → Phân tích nguy cơ → Báo cáo TGĐ; Cấu hình định mức và Xe giao ca là công cụ phụ, không thuộc luồng nhập liệu thường ngày.
- Một ngày khai thác; mỗi phòng có một giao diện nhập tập trung và một nút **XÁC NHẬN & GỬI ĐIỀU HÀNH**. Xác nhận chỉ áp dụng phần dữ liệu được nhập; ô trống không đồng nghĩa 0 hoặc đủ.
- Quân số theo vai trò và ca lưu ở `ops_staff_capacity`; ghi chú phòng và trạng thái xác nhận ở `ops_unit_forecasts`; GSE ở `ops_gse_capacity`/`ops_gse_issues`; booking Kho hàng ở `ops_warehouse_cargo_plan`. Không tạo bộ dữ liệu ngành dọc song song, không chép thông tin chuyến từ lịch vào các biểu mẫu phòng.
- Định mức phục vụ tối thiểu theo hãng/tàu/công đoạn được lưu riêng ở `ops_minimum_service_norms`, nhập một lần, chỉ được dùng khi có xác nhận. Thiếu một phần định mức, năng định hoặc quân số = **CHỜ XÁC NHẬN**, không suy diễn đủ.
- Dùng lịch bay Lần 1 làm nền; sau khi có Lần 2 thì cập nhật bãi đỗ và những thay đổi thực sự. Báo cáo Lần 2 giữ **mẫu 5 mục từ Lần 1**, bảng kiểm soát 10 nội dung, xuất Word/PDF. Bảng nhân sự ca riêng trong báo cáo đã bỏ.
- Trên trang Tổng quan luôn có nút CTA **XEM BÁO CÁO TGĐ**, trên phần Phân tích có nút CTA **XEM BẢN DỰ BÁO**, và trên trang phòng có CTA **XÁC NHẬN & GỬI ĐIỀU HÀNH**.
- Để bảo vệ dữ liệu và khả năng xuất báo cáo, phiên bản V3.00 **giữ cơ chế đăng nhập RNS/Supabase, bộ nhập lịch, bộ báo cáo và phần xuất file đã được kiểm chứng** dưới lớp tương thích. Những giao diện nhập trùng, mục Nhân sự/GSE tách rời và trình bày Lần 2 dài dòng không còn thuộc luồng chính. Không xóa bảng dữ liệu hoặc tài liệu lịch sử.

## Hướng dẫn sử dụng nhanh

1. **Đăng nhập:** sử dụng tài khoản RNS như cũ; số phiên bản hiển thị góc tài khoản.
2. **Lịch bay:** tải Excel của ngày D+1 để lập Lần 1; sau khi có bãi đỗ cập nhật Lần 2. Các cách nhập thủ công/đối chiếu chỉ mở khi cần.
3. **Các phòng:** chọn đúng phòng (PVSĐ, PVHK, Kho hàng, Điều hành, QA/IT). Nhập quân số thực có theo vai trò và ca, thiết bị hạn chế hoặc booking/ghi chú riêng nếu có. Người có quyền chỉ chỉnh đơn vị phụ trách, hoặc ĐH/ADMIN chỉnh hỗ trợ.
4. **Tham khảo hôm trước:** nút sao chép chỉ điền vào ô đang trống để tham khảo, **không tự lưu hay xác nhận**. Người dùng cần kiểm tra số liệu trước khi xác nhận ngày mới.
5. **Không có ngoại lệ mới:** đánh dấu ô này khi đã rà soát mà không có ngoại lệ ngoài dữ liệu đã lưu. Việc này không tự xác nhận quân số hay định mức còn thiếu.
6. **Phân tích nguy cơ:** hệ thống ưu tiên chồng lấn 30 phút, khu vực bãi 2–3, chuyến quay đầu ngắn, thiết bị hỏng/hạn chế và thiếu CO/bốc xếp/lái GSE khi có đầy đủ định mức + quân số xác nhận. Nguồn chưa xác nhận không được dùng làm kết luận đủ.
7. **Báo cáo TGĐ:** chọn tạo bản xem trước, rà soát Lần 1/Lần 2 và xuất Word hoặc PDF bằng tài khoản ĐH/ADMIN. Lần 2 chỉ bổ sung nhận định ở mục liên quan.
8. **Cấu hình định mức:** chọn hãng, thân rộng/thân hẹp và đơn vị; nhập định mức tối thiểu khi được xác nhận. Các con số VJ mẫu chỉ là gợi ý, chưa tự lưu.
9. **CTA:** các nút hành động quan trọng ở Tổng quan, Phân tích và màn hình đơn vị vẫn được giữ; không có module độc lập tên `CTA` được xác định trong mã nguồn phiên bản trước.

## Nguyên tắc nghiệp vụ quan trọng

- Một cặp đến–đi là **một cặp khai thác** khi phân tích chồng lấn, không cộng thành hai cặp.
- Thời lượng phục vụ quy ước: VJ/9G/VU/AK/FD 30 phút; hãng Hàn Quốc 60 phút; hãng khác theo lịch. Không tự coi STD là thời điểm GSE đã sẵn sàng cho chuyến kế tiếp.
- Khu 1: bãi 31–37, 51–55; khu 2: bãi 38–42; khu 3: bãi 56–71. PVSĐ chủ động chuẩn bị xe, người và phối hợp ATC đối với luồng đường công vụ theo quy trình; ĐH cập nhật AOC và phối hợp chung.
- Chuyến charter có ký hiệu `##`; Điều hành xác nhận yêu cầu riêng với hãng, thông tin tới PVSĐ/Kho khi liên quan.
- Hàng đi chỉ phân tích sau khi Kho xác nhận booking/khối lượng; các trường trống là **chờ xác nhận**, không phải 0.
- Không giả định việc chia sẻ nhân sự giữa check-in, boarding, bốc xếp hoặc lái xe khi chưa có cửa sổ công đoạn và khả năng di chuyển đã xác nhận.
- Báo cáo là dự báo trước ngày khai thác; không trình bày giả định như kết quả khai thác thực tế.

## Kỹ thuật và kiểm chứng

- Trang chạy tại `https://sagsdieuhanh-gif.github.io/BAOCAOMANAGERONDUTY/`.
- Mã nguồn triển khai nằm trên nhánh `main`, có thể xem lịch sử Git để quay lại V2.31 khi cần.
- Kiểm chứng của tác giả: cú pháp JavaScript, phép tính thử về thiếu 01 CO cho 05 cặp VJ với 04 CO, bản xem trước báo cáo đồng cấu trúc 5 mục. Kiểm thử giao diện đăng nhập + lưu dữ liệu trực tiếp bằng tài khoản thật cần được thực hiện trước khi vận hành chính thức.

## V3.01 – Bố cục thống nhất trên PC và mobile
- **Mọi thiết bị có cùng kiểu hiển thị:** thanh chức năng theo chiều dọc **bên trái** và khu vực làm việc **bên phải**. Không chuyển thành thanh menu ngang ở màn hình điện thoại; người dùng chọn và điều hướng các mục như nhau.
- PC: sidebar đủ tên chức năng và mô tả. Tablet: sidebar hẹp vừa. Mobile: thanh trái thu gọn còn 82 px (màn rất nhỏ: 74 px), hiển thị biểu tượng kèm tên ngắn, các phòng nằm trong nhóm CÁC PHÒNG, công cụ phụ trong nhóm CÔNG CỤ PHỤ.
- Thanh công cụ trái cuộn riêng khi có nhiều mục, nội dung phải cuộn dọc và bảng dài được cuộn ngang **bên trong bảng**, không bắt toàn trang cuộn ngang. Khi in, thanh công cụ ẩn để giữ nội dung báo cáo.
- CTA và toàn bộ luồng Lịch bay → Các phòng → Phân tích nguy cơ → Báo cáo TGĐ, quyền xem/nhập và xuất Word/PDF **giữ nguyên**.

## V3.02 – Gửi thư mời qua Supabase Auth
- Trong **QUẢN LÝ TÀI KHOẢN**, gửi thư mời qua `sagscxr-radar-register` chỉ được ghi là **Supabase đã tiếp nhận yêu cầu**, không thể khẳng định email đã đến Inbox. Nếu chưa nhận, vào SAGSCXR-RNS → QUẢN LÝ TÀI KHOẢN → CHỜ XÁC MINH → LẤY LINK MỜI để tạo link kích hoạt và chia sẻ riêng qua email/Zalo.
- Edge Function `sagscxr-radar-register` đã cập nhật redirect sang `https://sagsdieuhanh-gif.github.io/SAGSCXR-RNS/secure.html`, thay URL Vercel cũ; bảo toàn cấp quyền RNS Viewer/Radar và quy trình đăng nhập Supabase.
- Cấu hình SMTP chuyên dụng và nhật ký email provider cần được kiểm tra để xác nhận chuyển phát tự động; không được báo đã gửi thành công chỉ dựa vào HTTP 200 của Auth.

## V3.03 – Đăng ký trực tiếp và phân quyền tại thời điểm tạo
- ADMIN mở **CÔNG CỤ PHỤ → QUẢN LÝ TÀI KHOẢN → TẠO TÀI KHOẢN MỚI**.
- Nhập email, họ tên, quyền Manager/Radar (VIEWER, DH, KTS, PVHK, KHO, QA, IT), quyền RNS (VIEWER; EDITOR chỉ khi người tạo đồng thời là ADMIN RNS) và xác nhận email đã được kiểm tra.
- Backend `sagscxr-radar-register` action `create` dùng `auth.admin.createUser` và cùng Auth RNS, đồng thời ghi `ops_members` + `sags_docs_members`. Không thể tự cấp Manager ADMIN qua form này. Email tồn tại bị từ chối, không ghi đè tài khoản cũ.
- Mật khẩu tạm 20 ký tự được tạo ngẫu nhiên ở máy chủ, chỉ trả về sau khi hoàn tất hai bảng quyền và chỉ hiển thị trên phiên thao tác hiện tại. Không lưu bản rõ trong Firestore/Database/browser storage, không gửi email tự động. ADMIN phải chuyển riêng cho nhân viên.
- Tài khoản mới phải **đăng nhập RNS trước** và đổi mật khẩu tạm theo luồng bắt buộc. Manager không cho truy cập nghiệp vụ khi `rns_must_change_password` còn hiệu lực. Sau khi đổi thành công, một email/mật khẩu dùng được trên cả hai hệ thống.
- GỬI EMAIL MỜI vẫn giữ như phương án phụ, không bắt buộc để đăng ký. Danh sách đã có vẫn có chức năng cấp/chỉnh quyền Manager riêng mà không thay đổi quyền RNS.

## V3.04 – Khôi phục NHẬP NHÂN SỰ XE GIAO CA

**Lỗi:** V3.00–V3.03 chỉ mở bản xem trước/xuất của mục `Xe giao ca`. Bảng nhập số người theo từng giờ xe vẫn ở các tab phòng cũ đã ẩn, làm mất đường thao tác trong giao diện mới.

**Đã khắc phục:**
1. Sau đăng nhập, chọn **XE GIAO CA** trực tiếp từ thanh chức năng **bên trái** trên cả PC và điện thoại (không còn nằm trong nhóm CÔNG CỤ PHỤ).
2. Ngay trên cùng màn hình hiển thị **BẢNG NHẬP TRỰC TIẾP THEO GIỜ XE** theo cả hai chiều **Nha Trang → CXR** và **CXR → Nha Trang**, tiếp theo là khối **XEM TRƯỚC / XUẤT ẢNH PNG, PDF**.
3. Nhập **số người** trong cột được phân quyền, sau đó chọn **LƯU TẤT CẢ THAY ĐỔI**. Các cột phòng khác chỉ xem; ĐH/ADMIN được cập nhật theo phân quyền đã có.
4. Ô trống = chưa xác nhận, 0 = đã xác nhận không có người; giờ lưu lấy từ máy chủ. Mốc xe mặc định, các giờ tự thêm và lý do bổ sung theo cơ chế hiện hành, không tự thay đổi định mức xe.
5. Ngày khai thác lấy từ ngày được chọn chung ở đầu website; khi mở mục XE GIAO CA sẽ tự tải bảng xác nhận hiện hành. Không nhập lại vào bảng nhân sự phục vụ tàu bay.
6. Sau khi lưu, bản xem trước và xuất PNG/PDF tiếp tục dùng đúng dữ liệu xe giao ca đã lưu. Quyền xuất bản vẫn thuộc Điều hành/ADMIN.
7. Dữ liệu `ops_shift_transport_v2`, `ops_shift_transport_rows`, các RPC, quy tắc bảo mật hiện có được giữ nguyên; chỉ khôi phục đường dẫn tới giao diện nhập.

**Phạm vi:** Đây là sửa lỗi hiển thị của V3.03. Các module nghiệp vụ và báo cáo D+1 khác giữ nguyên.

## V3.05 – Tự sắp xếp giờ xe bổ sung

- Trong **XE GIAO CA → THÊM GIỜ XE KHÁC**, sau khi nhập giờ chạy và lý do rồi bấm THÊM MỐC GIỜ, hệ thống **tự chèn dòng theo thứ tự tăng dần của giờ xe**, không đưa giờ tự thêm xuống cuối bảng.
- Ví dụ chiều xe có **10:00** và **16:30**, thêm giờ **11:00** thì bảng nhập hiển thị **10:00 → 11:00 → 16:30**. Mỗi chiều xe sắp xếp riêng. Nhiều xe cùng giờ có dòng bổ sung nằm ngay dưới mốc chính.
- Giờ xe hiển thị theo thứ tự đồng hồ HH:MM của từng chiều xe, từ sớm đến muộn; mã phút lưu gốc vẫn giữ nguyên bao gồm các mốc qua ngày.
- Sau khi thêm, giao diện tự tải lại và đưa người dùng đến dòng vừa chèn để nhập số người; không cần tải lại trang thủ công. Các ô chưa xác nhận không tự coi là 0.
- Bản xem trước và xuất **PNG/PDF** dùng đúng bộ sắp xếp chung với màn hình nhập, bảo đảm cùng thứ tự giờ. Phân quyền theo phòng, quy tắc xe 29/45 chỗ, mốc xe và dữ liệu Supabase không thay đổi.
- Kiểm thử hồi quy mới: `tests/v305-shuttle-chronology.test.cjs` cho trường hợp 10:00, 11:00, 16:30, xe bổ sung cùng giờ và qua ngày.

## V3.06 – Khôi phục phần gợi ý loại xe 29/45 chỗ trực quan

**Lý do:** Bảng nhập xe giao ca trong V3.04/V3.05 có gợi ý xe tại **cột cuối**, nhưng trên màn hình mobile phải cuộn ngang mới thấy; nếu bốn đơn vị chưa xác nhận đủ, cột đó chưa có hình xe, khiến người dùng tưởng mất chức năng.

**Cách sử dụng:**
1. Vào mục **XE GIAO CA** ở menu bên trái. Ngay trước bảng nhập từng chiều, hệ thống hiển thị **🚌 GỢI Ý XE THEO GIỜ** và hình minh họa hai loại xe **29 chỗ/45 chỗ**.
2. Đối với các mốc đã có đủ 4 đơn vị ĐH, PVHK, PVSĐ và QA/IT xác nhận số người, bảng gợi ý hiển thị ngay **giờ xe → hình xe → số lượng ×N → loại xe/ghế dư**. Ví dụ tổng 60 người, gợi ý theo bộ tối ưu hiện có là **01 xe 45 chỗ + 01 xe 29 chỗ**. Các mốc không đủ xác nhận ghi rõ còn chờ; hình 29/45 ở phần đầu chỉ là danh mục minh họa, không phải lệnh điều xe.
3. Người dùng có thể cuộn ngang bảng để xem cột **GỢI Ý XE** như trước. Phần gợi ý bên trên được thiết kế để xem được trên PC và mobile **không cần vuốt ngang**.
4. Khi thêm giờ xe mới, mốc đó được tự chèn đúng thứ tự. Sau khi lưu đủ số liệu của cả 4 phòng, gợi ý tự xuất hiện trong bản xem trước/xuất PNG/PDF theo đúng thứ tự.
5. Các gợi ý chỉ mang tính dự kiến, quyết định loại và số xe triển khai thuộc Phòng Điều hành. Không thay đổi dữ liệu lịch xe, quy tắc gợi ý 29/45 chỗ, quyền sửa, cơ chế xác nhận, xuất PNG/PDF hay cấu hình Supabase.

**Kiểm thử:** `tests/v305-shuttle-chronology.test.cjs` và `tests/v306-shuttle-vehicle-recommendations.test.cjs` bảo vệ thứ tự giờ, hình xe, số xe và không suy đoán khi thiếu xác nhận.

## V3.07 – Sửa tận gốc thứ tự giờ xe và tối giản bảng

- Bảng XE GIAO CA sắp tăng dần theo **giờ chạy nhìn thấy** (giờ/phút, không phải khóa phút +1440 lưu trong database). Chiều **CXR → NHA** mặc định **02:00 → 08:15 → 16:30 → 18:30**; thêm 11:00 thành **02:00 → 08:15 → 11:00 → 16:30 → 18:30**. Chiều **NHA → CXR** mặc định **07:00 → 17:30 → 19:30**; giờ mới chèn đúng vị trí.
- Với các mốc chuẩn, hiển thị **08:15** và **02:00**, không gắn dấu (+1); **không thay đổi giá trị `departure_min`** hay dữ liệu đã lưu.
- Bảng chỉ còn **GIỜ CHẠY | ĐH | PVHK | PVSĐ | QA/IT | TỔNG | GỢI Ý XE**; chữ giờ chạy, tổng người và hình 29/45 chỗ được làm nổi bật. Bỏ các dòng xác nhận, ngày giờ và lý do lặp xen giữa các mốc.
- Mục **Quản lý giờ bổ sung** được thu gọn để sửa lý do và xóa xe đã thêm khi cần; giữ phân quyền và chức năng lưu.
- Gợi ý 29/45 chỗ theo từng giờ hiện phía trên bảng, kể cả giờ đang chờ 4 phòng xác nhận; giờ chưa đủ số liệu phải ghi **CHỜ XÁC NHẬN**, không tự suy đoán loại xe.
- Hiển thị bảng giờ chuẩn ngay cả trước khi Supabase trả dữ liệu; nếu lỗi truy vấn sẽ thông báo cụ thể. Trên màn hình mới, chọn **+ THÊM GIỜ XE** theo chiều → nhập giờ/lý do → bấm THÊM MỐC GIỜ → nhập quân số ở dòng được chèn → LƯU TẤT CẢ THAY ĐỔI. PNG/PDF dùng cùng thứ tự.
- Kiểm thử `tests/v307-shuttle-compact-order.test.cjs` kiểm tra chuỗi **02:00 → 08:15 → 10:00 → 11:00 → 16:30 → 18:30**, bố cục một dòng/giờ, hình xe, phân quyền và khả năng xuất.

## V3.10 – Gợi ý xe tính theo số người THỰC TẾ, không dùng hình minh họa sai chuyến

- Thuật toán tính từ tổng **số người đã nhập cho đúng giờ xe**; không gợi ý xe có tổng sức chứa nhỏ hơn số người. Quy tắc: 1–29 người → 1 xe 29; 30–45 → 1 xe 45; 46–74 → 1 xe 45 + 1 xe 29 (không ưu tiên 2 xe 29), 75–90 → 2 xe 45. Với nhiều người hơn, tiếp tục chọn số xe ít nhất, tránh dùng nhiều xe 29 nếu có phối hợp 45 phù hợp và đảm bảo đủ chỗ.
- **Bỏ 4 thẻ ví dụ cố định 20/40/50/60** trên màn hình XE GIAO CA, vì dễ gây hiểu nhầm hình xe 29 chỗ là gợi ý cho một chuyến thực tế có 40+ người. Thay bằng gợi ý theo từng mốc giờ ngay trên bảng với số người và loại xe tương ứng.
- **Phần trên của ảnh xuất PNG/PDF** chỉ hiển thị *tối đa 4 mốc xe thực tế có số người*, ưu tiên mốc đông người nhất. Mỗi thẻ: giờ xe, tổng số người, loại/số lượng xe với hình đúng. Mốc khác vẫn đầy đủ gợi ý trong ô giờ xe bên dưới. Nếu không có số người, không hiển thị hình xe minh họa sai; ghi rõ chưa nhập số người.
- Khi chưa có đủ 4 phòng, gợi ý hiển thị **TẠM TÍNH** dựa trên số người đã nhập, không cộng ô trống thành 0. Khi đủ 4/4 phòng và đã lưu, hiển thị **GỢI Ý**. Đây là phương án sức chứa, không xác nhận xe thật khả dụng hoặc lệnh điều xe.
- Các mốc giờ chuẩn đã cập nhật V3.08 vẫn giữ nguyên: NHA→CXR 07:00,17:30,19:30; CXR→NHA 08:30,16:30,18:30 trong ngày, 02:00/08:15 ngày hôm sau. Giờ bổ sung tiếp tục tự chèn đúng vị trí và cùng thứ tự trên ảnh xuất.
- Kiểm thử `tests/v310-shuttle-capacity-match.test.cjs` quét số người 0–180, đảm bảo sức chứa đủ, đồng thời kiểm tra 42 người = xe 45, 50 người = 45+29 và hình minh họa xuất lấy đúng số người của chuyến thật.


### V3.11 · Báo cáo D+1 và xe giao ca nhập gọn

- Dữ liệu lịch bay, cao điểm, bãi đỗ và charter được tự lấy từ nguồn ngày khai thác; phòng ban chỉ bổ sung quân số, thiết bị/hàng hóa có xác nhận, ngoại lệ và phương án.
- Kho hàng nhập nhiều chuyến có booking xác nhận trên cùng một bảng, lưu cùng lúc; các thông tin không xác nhận để trống, không coi bằng 0.
- Xe giao ca: bảng nhập chỉ có giờ, 4 phòng và tổng; không hiển thị ảnh/gợi ý xe. Hình xe trên ảnh PNG/PDF thu nhỏ. CXR→NHA có 16:30, 18:30, 02:00 và 08:15 ngày hôm sau; không có chuyến 08:30 trong ngày.
- Hướng dẫn cập nhật: [HDSD_MANAGER_V3.11.md](HDSD_MANAGER_V3.11.md).

### V3.12 · Phân công PVHK đúng công đoạn

- Báo cáo Lần 1/Lần 2: PVHK gồm **quầy làm thủ tục check-in, gate/boarding, đón khách chuyến đến và tiễn khách chuyến đi tại tàu bay**. Phương án diễn đạt theo lịch chuyến, giờ cao điểm và nguồn nhân sự xác nhận, không thu gọn thành chỉ “đón, tiễn khách”.
- Xem [HDSD_MANAGER_V3.12.md](HDSD_MANAGER_V3.12.md) để biết quy tắc diễn giải và các trường hợp cao điểm/đổi giờ/bãi.


### V3.13 · PDF báo cáo A4 dọc

- Xuất PDF báo cáo trên **A4 dọc**, có lề in, cỡ chữ gọn và bảng tự xuống dòng; bảng dài lặp lại tiêu đề khi chuyển trang, không làm mất nội dung. Xuất Word và PDF ảnh xe giao ca giữ nguyên cơ chế riêng.
- Hướng dẫn chi tiết: [HDSD_MANAGER_V3.13.md](HDSD_MANAGER_V3.13.md).


### V3.14 – Quân số đã nhập được đưa vào báo cáo

- ĐH/PVHK/PVSĐ đã xác nhận số người: báo cáo Lần 1 và Lần 2 tải trực tiếp từ `ops_staff_capacity` theo ngày, có bảng quân số từng vị trí và ca sáng/đêm. Trạng thái chưa đánh giá đủ/thiếu không làm mất số người đã nhập; không cộng trùng các nhóm PVSĐ.
- Chi tiết: [HDSD_MANAGER_V3.14.md](HDSD_MANAGER_V3.14.md).


### V3.15 – Báo cáo quân số và PDF có tùy chọn ẩn cảnh báo

- Quân số chỉ nêu số người thực tế theo ca/vị trí; không phán đoán đủ/thiếu theo định mức.
- Tích **“Ẩn thông tin chưa xác nhận khi xuất PDF”** để không đưa khối cảnh báo GSE/Kho hàng chờ xác nhận vào PDF. Bản xem trước và Word giữ nguyên nội dung; bỏ tích để đưa cảnh báo trở lại PDF.
- Xem [HDSD_MANAGER_V3.15.md](HDSD_MANAGER_V3.15.md).


### V3.16 · Dự báo Lần 2 tự dựng bản nhận định hoàn chỉnh

- Sau khi **DUYỆT VÀ LƯU LẦN 2**, hệ thống tự làm mới báo cáo và workspace từ dữ liệu đã lưu; giữ nguyên Lần 1 đối chiếu.
- Đầy đủ 10 mục, bố trí theo khu bãi thực tế, booking/PVHK, KG Kho hàng, quân số các phòng và ghi chú PVSĐ; không cắt câu, không chèn thông tin thiếu dạng chung chung, không suy đoán boarding hoặc đánh giá đủ/thiếu người.
- Chi tiết: [HDSD_MANAGER_V3.16.md](HDSD_MANAGER_V3.16.md).


### V3.17 – Quân số PVSĐ gọn trong một ô

- Màn hình PVSĐ hiện **một ô tóm tắt** gồm PVSĐ, PVHLNG, BỐC XẾP PVSĐ, SKYONE theo sáng/đêm; mục nhập chi tiết mặc định đóng sau khi đã lưu, vẫn mở được để sửa các nhóm GSE/Cobus và các nhóm khác.
- Báo cáo Lần 1/Lần 2 và bản Word/PDF hiện đúng **một ô PVSĐ**, không còn nhiều hàng cho từng nhóm; không cộng trùng quân số.
- [HDSD_MANAGER_V3.17.md](HDSD_MANAGER_V3.17.md).


### V3.18 – Bảng quân số tách 2 ô ca sáng/ca tối

- ĐH, PVHK, PVSĐ hiển thị **mỗi phòng một hàng, hai cột CA SÁNG | CA TỐI** trong báo cáo Lần 1/Lần 2. PVHK gộp Đội đến + Đội đi trong từng ô; PVSĐ gộp Tổng PVSĐ + PVHLNG + Bốc xếp PVSĐ + SKYONE trong từng ô. Không cộng trùng, không xóa dữ liệu.
- Màn hình PVHK/PVSĐ cũng có hai ô theo ca và mục **Nhập / chỉnh sửa quân số chi tiết** thu gọn sau khi đã lưu.
- Chi tiết tại [HDSD_MANAGER_V3.18.md](HDSD_MANAGER_V3.18.md).


### V3.19 – Tổng nhân sự ĐH, biên tập báo cáo L1/L2 và hồ sơ tài khoản
- Phòng ĐH nhập tổng quân số theo ca; Điều phối/CO là nhóm chức năng riêng.
- Biên tập lại nhận định/phương án theo cặp chuyến, STA/STD, 30 phút cao điểm, bãi đỗ, GSE, booking đã xác nhận; tách rõ nguy cơ và trách nhiệm nghiệp vụ.
- ADMIN có chức năng sửa thông tin, quyền Manager và reset mật khẩu tạm ngẫu nhiên dùng chung với RNS.
- [HDSD_MANAGER_V3.19.md](HDSD_MANAGER_V3.19.md).


### V3.20 – Nhân sự PVHK/PVSĐ theo tổ/đội, booking Kho Hàng hai chiều
- PVHK và PVSĐ có biểu mẫu ca sáng/ca tối theo nhóm thực tế; HLSĐ/HLNG tách SKO, PVTT tách TC và SKO. Báo cáo L1/L2 và PDF/Word dùng cùng nguồn.
- Kho Hàng nhập booking ở hai bảng **đi/đến**, chọn KG/TẤN cho từng dòng, tự cộng riêng theo chiều; dữ liệu cũ không bị viết đè.
- Chi tiết: [HDSD_MANAGER_V3.20.md](HDSD_MANAGER_V3.20.md).


### V3.21 – Báo cáo Ban TGĐ: rõ việc, rõ nguy cơ, rõ trách nhiệm

- Kiểm tra 6 bản báo cáo Lần 1/Lần 2 của **31/10, 01/11, 02/11/2026** theo dữ liệu Supabase đã lưu.
- Thay bảng 10 nội dung 4 cột đặc chữ bằng các khối 2 cột: **Nhận định → Phương án → Đơn vị thực hiện**; dàn hàng thẳng, có khoảng cách, hỗ trợ màn hình nhỏ và bản xuất Word/PDF. Chỉnh cả phần cao điểm, phối hợp và các thẻ nhận định trên workspace.
- **Không hiển thị** đoạn chú thích “Nguồn: quân số xác nhận…” và dòng nguồn tên file “Nguồn Lần 2: Book4.xlsx…” trong báo cáo trình Ban TGĐ. Dữ liệu nguồn vẫn được giữ để kiểm tra khi cần.
- Bộ lời nhận định/phương án mới dùng bãi, cặp chuyến, giờ khai thác, booking và GSE đã xác nhận; nhận diện cờ charter/ferry mâu thuẫn để yêu cầu xác minh thay vì khẳng định hai loại hình; không thay lời ĐH đã duyệt.
- [HDSD_MANAGER_V3.21.md](HDSD_MANAGER_V3.21.md).


### V3.22 – Báo cáo trình BGĐ gọn ~2 trang A4

- Giữ lời nhận định V3.21, đưa bảng 10 nội dung trở lại 3 cột gọn, tương tự cách trình bày cũ; thu nhỏ khoảng cách và tối ưu PDF/Word A4 dọc, không cắt dữ liệu để ép số trang.
- `##` chỉ xác định charter: các chuyến vẫn phục vụ bình thường, không phát cảnh báo hay mặc định ferry do ký hiệu này.
- [HDSD_MANAGER_V3.22.md](HDSD_MANAGER_V3.22.md).

- V3.95: The 1st / The 2nd / The 3rd là giờ kết sổ, hiển thị chung một hàng ngang. Chạm trực tiếp checkbox trên biểu mẫu để tích/bỏ tích. Header nhập nhanh tách khỏi CSS header hệ thống.

- V3.96 CHT: danh mục 22 sân bay dân dụng VN + LTH/SQH/VTG/PHA; bỏ TQO (Mexico). CHT theo chặng đến/đi riêng và ưu tiên cờ charter xác nhận kể cả raw_no không có ##. Không sửa dữ liệu lịch bay nguồn.

- V3.96 PDF/preview: cùng một bitmap của từng trang biểu mẫu đang hiển thị, xuất PDF từ chính bitmap đó. Không dựng chữ lại lúc xuất. Ô tương tác trong suốt, cập nhật lại bitmap khi nhập/sửa/zoom. Kiểm thử so sánh bytes ảnh trang PDF với canvas đang hiển thị.

- BBBT có tối đa 12 ảnh minh chứng local, trang ảnh tùy chọn theo mẫu tham chiếu; không thêm trang trắng khi không có ảnh. Ảnh nén tại máy và lưu chung hồ sơ/JSON/PDF.
