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

## V2.22 · Khắc phục / chẩn đoán Google Drive lịch làm việc

### AUTO ZALO V1.3.5 · Khắc phục ảnh nằm trong ô soạn

- Sau khi dán và xác minh đúng PNG, chờ tối đa 15 giây để ảnh, caption và nút Gửi ổn định; không dừng chỉ vì Zalo dựng lại nút hoặc ảnh cùng nguồn. Vẫn giữ một lần click/Enter, xác minh tin đi, không tự gửi lại khi chưa xác minh.
- Cài `SAGS-ZALO-WEB-V1.3.5.zip`, tắt bản cũ/bản TEST, reload extension và tab Zalo Web. Bản cũ phía dưới chỉ là lịch sử. Khi lỗi, đọc trạng thái trong popup tiện ích; nếu ảnh vẫn ở ô soạn, kiểm tra nhóm trực tiếp. Không tự mở khóa ngày chưa xác minh.
- Trong popup có THỬ ẢNH XE GIAO CA (NHÓM TEST): dùng bộ xuất PNG xe giao ca thật, dữ liệu trống và banner GỬI THỬ, không gọi claim nghiệp vụ. Chỉ gửi tới nhóm TEST/THỬ sau xác nhận.
- Kiểm thử DOM mô phỏng và lịch chạy nền không gửi nhóm thật; cần nghiệm thu trên Zalo Web thực tế tại TEST MANAGER.

- Sự cố 27/12/2026: POST HTTP 424, file nguồn chỉ còn quyền owner. Đã cấp lại Viewer cho đúng tài khoản dịch vụ đang cấu hình trong Supabase; Google xác nhận Reader, file vẫn riêng tư. Không thay đổi chủ sở hữu hoặc cấp quyền ghi. Nếu đổi file nguồn, cấp Viewer cho tài khoản này.
- Sau khi khôi phục quyền, API từng trả 546 (Memory limit exceeded). Workbook có rất nhiều dòng định dạng/bảng lặp ngoài bảng chính. Bộ đọc server dùng ZIP/XML nhẹ thay cho thư viện Excel nguyên workbook, chỉ đọc hai trang lịch và 40 dòng đầu, tối đa 720 cột, kiểm tra có đủ 2 nhóm và dòng tổng rồi mới trả dữ liệu; lỗi mẫu vượt giới hạn sẽ báo rõ, không tự cắt mất nhân sự. Mẫu thực tế hai bảng chính đều kết thúc dòng 36.

- Nguồn `LỊCH LÀM VIỆC PĐH.xlsx`: hai sheet lịch 2026/2027. Supabase RPC xác minh tài khoản MANAGER; Edge Function `cxr-roster-drive` đọc Drive bằng service account, chỉ scope đọc. HTTP 424 trước khi đọc workbook nghĩa là Drive từ chối hoặc không cấp nội dung. ADMIN cấp Viewer đúng tài khoản dịch vụ; không bật Anyone with link, không cấp Editor.
- Khi vào LỊCH LÀM hoặc quay lại từ CÔNG & PHÉP, tự gọi đọc lịch. Trạng thái phân biệt đã đọc Drive, lịch Drive lưu tạm và lịch công bố. Nếu thất bại, giữ dữ liệu gần nhất hợp lệ, hiển thị mốc thời gian thật; không báo đã cập nhật. Nếu lịch công bố mới hơn cache Drive, ưu tiên lịch công bố. Lỗi tạm thời 429/5xx thử lại một lần; lỗi quyền không retry vô hạn. ADMIN mới nhận định danh email service account khi Drive từ chối; không cung cấp khóa hoặc token.
- Không tự công bố lịch Drive cho công & phép; không đổi FC, quy tắc trừ phép, quyền nhập, dữ liệu lễ/Tết hoặc tháng đã chốt. Không thay đổi lịch nghỉ lễ.
- Kiểm tra: quyền Viewer đúng tài khoản, mở tab có kết quả Drive thành công, so sánh dữ liệu mới với file nguồn. Nếu chưa cấp quyền, không xác nhận lỗi đã hết. Phiên browser phải đăng nhập tài khoản hợp lệ.

## V2.21 · Viber D+1 / AUTO PDF nồng độ cồn (chưa kích hoạt xuất thật)

- Mở Ảnh Viber: tự chọn ngày mai theo giờ Việt Nam như Xe giao ca. Đổi ngày ngay tại ô Ngày khai thác; ảnh, nội dung gửi, dữ liệu nhập tay đều theo ngày đó. Ngày chung của MANAGER không thay đổi. Mở lại tab trở về D+1. Dòng QH vẫn ẩn.
- ADMIN → Quản trị hệ thống → AUTO PDF NỒNG ĐỘ CỒN: xem nhật ký điều kiện. Supabase cron theo GMT: 01:30/11:30 UTC = 08:30/18:30 Việt Nam; kiểm tra lại +5/+10/+15 phút. Khóa ngày/ca/lượt ngăn trùng lịch. Đây là lịch kiểm tra điều kiện, KHÔNG phải lịch upload đã hoạt động.
- Hai mẫu PDF Sáng 19DEC26 và Chiều 22DEC26 là biên bản đã điền; chỉ dùng đối chiếu bố cục. Cần mẫu sạch và dữ liệu đo thật được xác nhận, quyền chữ ký theo từng ca, mapping 7 người với lịch trực (đã chốt C/T đều là ca tối), quyền tài khoản server upload Drive, kiểm tra tệp sau ghi. Không dùng lại hình chữ ký của biên bản cũ. Không điền tự động Đạt, 0.000 hoặc kết quả giả.
- Drive root `1rhs7pALpsE94DrFuGQgS9pn1fK1oEA_B` là năm 2027, có 12 thư mục tháng; năm khác cần folder đúng năm được xác nhận. Không tạo báo cáo lùi ngày hoặc gửi vào nhóm nghiệp vụ. Khi đủ nguồn mới triển khai worker: khóa ngày/ca, chọn người đầu tiên theo thứ tự lịch đủ điều kiện, xác thực đo và chữ ký, render đúng 2 trang PDF, upload theo năm/tháng, kiểm tra Drive ID/tên/kích cỡ/hash, retry lỗi tạm thời tối đa 3 lần cách 5 phút; chỉ xác nhận thành công sau khi Drive trả về tệp tương ứng.
- SQL `server/manager-alcohol-readiness-v221.sql`: thiết lập monitor riêng, không thay đổi dữ liệu nghiệp vụ hiện hữu; API chỉ ADMIN đang hoạt động, không chứa kết quả đo hoặc chữ ký.

## V2.20 · Bản sửa đang kiểm thử
- Ảnh Viber: chỉ bỏ hàng QH, giữ phép tính tổng và dữ liệu lịch bay.
- Kho báo cáo: mở JSON báo cáo nhanh V32 trực tiếp, đọc kết luận cũ/mới, file FULL thiếu bảng mới chỉ xem phần hiện có; không ghi đè dữ liệu sống.
- Lịch làm việc: khi mở tab, hiển thị bản công bố rồi đọc Drive file LỊCH LÀM VIỆC PĐH.xlsx (2026/2027). Cột ngày không khớp bỏ trống và cảnh báo. Chỉ cán bộ được xác nhận công bố. Công & phép vẫn theo lịch đã công bố để không đổi số liệu đã chốt.
- Tra cứu văn bản: khi mở tab hoặc Làm mới, kiểm tra metadata Drive bằng quyền đọc của thành viên RnS, không cấp quyền ADMIN. Nếu lỗi giữ danh mục đã lưu. Không xóa bản ghi bị thiếu khi quét.
- Triển khai: cần deploy hai Edge Function `cxr-roster-drive` và `sagscxr-rns-sync`, kiểm tra Google Service Account đọc đúng file/thư mục. Không cấp quyền chỉnh sửa Drive. Kiểm tra với tài khoản viewer trước khi release.
- **AUTO ZALO V1.3.4:** bản TEST V1.3.3 đã được chủ dự án xác nhận tự gửi ảnh thật vào TEST MANAGER sau khi tải lại Chrome extension và Zalo Web. V1.3.4 giữ adapter gửi đã thử, thêm ping phiên bản, nạp lại content script vào duy nhất một tab Zalo khi thiếu receiver, khóa một lượt gửi, chỉ xác nhận khi thấy tin đi kèm ảnh/caption trong đúng nhóm và không đang gửi/lỗi. Không thử lại sau claim hoặc mất phản hồi; kiểm tra thủ công, không gửi trùng.
- Cài mới: tải `SAGS-ZALO-WEB-V1.3.4.zip`, giải nén, tắt/gỡ bản TEST V1.3.3 (và tránh chạy đồng thời bản cũ), vào chrome://extensions, bật chế độ nhà phát triển, tải thư mục giải nén; cấp quyền scripting cho chat.zalo.me. Mở duy nhất một tab Zalo Web đã đăng nhập. Thử 1 ảnh ở nhóm có chữ TEST/THỬ sau khi ghim, xác nhận. Nếu thấy ảnh trong cuộc trò chuyện mới coi là đạt. Không gửi ảnh mẫu vào nhóm nghiệp vụ.
- Để chạy chính thức: mở đúng nhóm nhận đã được quản lý phê duyệt, ghim, ADMIN vào MANAGER lưu cấu hình/cấp thiết bị. Chrome và máy PC phải bật, có Internet, không cần mở MANAGER. Alarm kiểm tra khoảng 30 giây/lần; chỉ gửi khi đủ các đơn vị theo cấu hình hiện hành và qua thời gian ổn định. Không đánh dấu SENT nếu chưa xác minh. Nếu DELIVERY_UNKNOWN kiểm tra cuộc trò chuyện trước, không tự gửi lại. V1.3.4 cần nghiệm thu alarm/nhận ảnh trên PC thật; CI dùng mô phỏng, không nhắn nhóm thật.
- PDF nồng độ cồn chưa kích hoạt; cần kết quả đo thực tế và chữ ký được phép.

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

## V1.5 – Lịch làm việc

Chọn ngày bất kỳ để mở tuần. Cột Công, NT, F, Lễ và Bù theo tháng hoặc năm đến ngày hiện tại. Bấm % phép để sắp xếp. Tổng S/C luôn giữ nguyên toàn nhóm. Ô trống và mã chưa rõ cần đối chiếu với lịch gốc.

ADMIN vào Quản lý tài khoản → Phân quyền CÁN BỘ để cấp hoặc thu hồi. Nhân viên chỉ đọc lịch và thống kê nhóm dưới. Cán bộ chọn Cập nhật từ Drive hoặc Nhập Excel (Lịch trực New), kiểm tra hai nhóm và các cột sai ngày trước khi xác nhận thay lịch. File gốc không thay đổi. Tài khoản dịch vụ Drive cần quyền đọc file.

Trong Công & phép, nhập hạn mức và số tồn đầu năm theo từng mã. Tồn được trừ trước đến hết 30/06. F nối qua NT tính một đợt, đếm theo năm nghỉ. Mức 3/4, 4/4 và trên 4 được cảnh báo. Tỷ lệ bằng số ngày F chia cho phép cấp cộng tồn sau khi loại số quá hạn chưa dùng. Tổng nhóm dùng tổng ngày của các hồ sơ đã nhập. Lịch là số liệu đối chiếu, chưa xác nhận chấm công. Cán bộ bổ sung ngày Tết và ngày liền kề Quốc khánh theo thông báo của đơn vị, rà soát ngày lễ từng năm. LE là nghỉ lễ thực tế trên lịch, dấu sao đánh dấu ngày lễ.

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
- Mỗi bộ phận ĐH, PVHK, PVSĐ lưu bảng xe ngày mai một lần. Chờ thời gian cấu hình sau khi đủ ba bộ phận; máy gửi cần ghim nhóm và được ADMIN bật. Không cần xác nhận dự báo.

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

- ĐIỀN DẤU: chọn NIL, N/A hoặc ╱, xác nhận số ô. Áp dụng toàn bộ các trang của mẫu đang mở, không cần chọn nhóm. Giữ ô đã có giá trị (kể cả 0, NIL), chữ ký, ảnh, nhận dạng chuyến, ô dẫn xuất và PCS/KG nhập dở. Các nút điền NIL/N/A/╱ hàng loạt trong nhập nhanh cũng áp dụng toàn mẫu; các thao tác ô đơn và tích checklist đã kiểm tra vẫn giữ riêng.
- NHẬP NHANH GIỜ: bàn phím số, Next/Tab/Enter hoặc TIẾP → chuyển ô giờ kế tiếp trong danh sách đang hiển thị, tự chọn nội dung và cuộn đến ô. Giờ chưa hợp lệ không chuyển; ô cuối có XONG GIỜ. Tự lưu cục bộ, không đổi nghiệp vụ.
- Đồng bộ cache EREPORT offline V5.49; giữ V5.48 cho phiên cũ. Không đổi schema hay dữ liệu Supabase.

## V5.48 – EREPORT gọn trên Mobile và PC

- Thanh công cụ: NHẬP NHANH, CHỮ KÍ, BBBT, ĐIỀN DẤU, TOÀN MÀN / THU NHỎ, XUẤT PDF, LƯU NHÁP, THÊM. Mobile 4 cột, PC 8 cột; chức năng không áp dụng cho mẫu hiện tại không hiển thị. Khi cuộn xuống ở chế độ toàn màn, thanh công cụ thu gọn icon; cuộn lên để hiện lại.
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

## V5.2 – Tùy chọn số khách và load trên ảnh Viber

Mở báo cáo Viber, chọn ngày khai thác. Nếu không cần nhập tay, bấm XUẤT ẢNH PNG ngay. Khi có số liệu, mở Khách trung bình / Load, nhập số khách/chuyến hoặc phần trăm hoặc cả hai. Xóa giá trị để trở về tự tính. Giá trị nhập tay được giữ theo ngày/tài khoản, và xuất đúng số đã nhập. Nếu để trống, hệ thống ưu tiên PAX nguồn; phần thiếu sử dụng ước lượng theo ngày, load tham chiếu 235 ghế/chuyến; từ V5.3 ảnh dùng nguyên mẫu câu. Không tính chuyến CGO/FERRY vào trung bình. Giá trị tự tính không phải booking/config đã xác nhận.

## V5.1 – Tích hợp FDS trên PC (thử nghiệm có xác nhận)

1. Tải [SAGS-FDS-UPLOAD.zip](https://sagsdieuhanh-lgtm.github.io/MANAGERONDUTY-CXR/SAGS-FDS-UPLOAD.zip), giải nén. Chrome: chrome://extensions, bật Developer mode, Load unpacked và chọn thư mục đã giải nén; Edge tương tự ở edge://extensions. Chỉ cài trên PC/profile được công ty cho phép. Không cài được thì sử dụng PDF như trước.
2. Tải lại Manager, mở biểu mẫu EREPORT và mục FDS ARR/DEP/CR, bật đưa PDF vào hàng đợi. Xuất PDF. Tiện ích giữ file tại PC và tạo từng đích từ lịch bay (có +1 khi qua ngày, thiếu dữ liệu thì chặn).
3. Đăng nhập FDS bằng tài khoản hiện có. Chọn ARRIVAL hoặc DEPARTURE, ngày khai thác, FlightNo và Refresh. Trong bảng SAGS bên góc trang, chọn Đối chiếu ARR/DEP → CR. Kiểm tra số hiệu, ngày, chặng, đăng bạ. Chỉ gửi khi hồ sơ đúng và CR chưa có file. Nếu không nhận diện được liên kết hay trường chọn file, không tự thao tác: upload thủ công từ Downloads.
4. Kiểm tra file trong CR rồi bấm xác nhận đã đối chiếu. Lặp với đích còn lại. Nếu kết quả gửi chưa rõ thì không thử tự động lần nữa. Bản này chưa xác thực DOM của FDS thật và chưa bật upload hoàn toàn tự động.
5. Không thay đổi EREPORT offline, sao lưu JSON hoặc phân quyền. Hàng đợi nằm riêng trong profile trình duyệt; không chia sẻ profile hoặc máy không được kiểm soát.

## V5.0 – Tự lưu và khôi phục EREPORT

Nhập liệu như hiện tại; popup tự lưu, Lưu ô xác nhận, Hủy khôi phục nội dung trước khi mở. Chỉ rời ứng dụng sau khi thấy ĐÃ LƯU TRÊN MÁY. Nếu báo lỗi, bấm Thử lưu lại. Mở lại EREPORT để tiếp tục ngày/chuyến/mẫu gần nhất. Điểm khôi phục cho phép xem các thời điểm đã lưu và khôi phục sau khi xác nhận; không ghi đè lịch sử chính thức. Dùng Bảo vệ bộ nhớ nếu có hỗ trợ, và thường xuyên xuất JSON. Dữ liệu chỉ nằm trên thiết bị, không được bảo đảm khi xóa dữ liệu trang web, mất máy hoặc tắt đột ngột trước khi ghi xong. Cần mở EREPORT OFFLINE khi có Internet để cập nhật tài nguyên V5.0.

## V4.9 – Thao tác nhanh theo nghiệp vụ

BTGĐ chọn bước cần thực hiện, mở Nhập liệu phòng hoặc Tùy chọn xuất / lịch sử khi cần. Viber chọn ngày, xuất ảnh và sao chép nội dung. Ca trực điền đủ dữ liệu và xác nhận; dùng nút ở cuối để lưu/Word/ảnh nhanh hoặc Xem & xuất thêm để mở PNG đầy đủ và JSON. EREPORT tải lịch, chọn chuyến/mẫu; chỉ tạo thủ công nếu thiếu chuyến. Kho dữ liệu ưu tiên Xuất JSON ngay; quyền ghi, lịch sao lưu, truy soát và khôi phục giữ nguyên. Không thay đổi quy trình, quyền hoặc mẫu xuất.

## V4.8 – Tự điền Route trong EREPORT

Tải lịch bay, chọn chuyến và mẫu. Route lấy trực tiếp chặng đến/đi của chuyến (ví dụ HAN-CXR và CXR-SGN → HAN / CXR / SGN). Dữ liệu có sẵn cả khi offline. Nếu lịch chưa có chặng, để trống để kiểm tra/nhập tay. Có thể chỉnh Route trên biểu mẫu; hệ thống không tự ghi đè nội dung đã nhập hoặc bản lưu lịch sử.

## V4.7 – Hướng dẫn giao diện thống nhất

Đăng nhập để mở Trang chủ. Các thẻ nghiệp vụ hiển thị đúng quyền ADMIN đã cấp. Trên điện thoại, chọn Trang chủ / Nghiệp vụ / Tài khoản ở thanh dưới cùng; mở tài khoản để xem Passkey, đổi giao diện lễ hội, phiên bản và đăng xuất. Trên máy tính, dùng menu trái hoặc thẻ Trang chủ. Đổi/khôi phục mật khẩu vẫn dùng luồng xác thực hiện tại. Mọi biểu mẫu, dữ liệu nghiệp vụ và EREPORT offline giữ nguyên.

## V4.4 – Lưu JSON đúng thư mục

Công thức ảnh Viber (so sánh chuyến đi quốc tế): ΔPAX = ΔQuốc tế − ΔCHT − ΔCGO. Dùng chênh lệch giữa hai ngày, không trừ số CHT tuyệt đối của ngày mai; giữ nguyên quy tắc nhận diện CHT. Thiếu tổng hoặc thiếu nguồn CHT/CGO thì không suy đoán. Không đổi bố cục ảnh.

Vào **XUẤT – LƯU DỮ LIỆU → SAO LƯU TOÀN BỘ → CHỌN THƯ MỤC SAO LƯU**. Trên Chrome/Edge PC chọn đúng thư mục, cấp quyền sửa/ghi file; nếu trình duyệt có lựa chọn duy trì quyền, chọn cho phép mỗi lần truy cập. Kiểm tra dòng Đích lưu và ĐÃ CẤP QUYỀN GHI; bấm XUẤT JSON NGAY để xác nhận file trong thư mục. Nếu thấy CHƯA CẤP QUYỀN GHI, bấm CẤP LẠI QUYỀN GHI / LƯU BÙ. Các file mới chưa ghi được sẽ tải dự phòng và giữ JSON chờ lưu bù, không ghi đè file khác. File đã tải ở phiên bản cũ không thể tự di chuyển từ Downloads; chuyển thủ công nếu cần. Tự sao lưu khi ứng dụng mở, tài khoản đăng nhập và có kết nối; nếu trình duyệt thu hồi quyền ghi thì cần cấp lại. EREPORT offline giữ lịch local riêng. Hàng đợi được lưu trong bộ nhớ trình duyệt, không xóa dữ liệu trang khi còn file chờ. 

## V4.3 – XUẤT – LƯU DỮ LIỆU

Chọn **XUẤT – LƯU DỮ LIỆU** ở menu chính bên trái. Trong tab **SAO LƯU TOÀN BỘ**: xuất JSON ngay, đặt lịch, chọn thư mục máy, mở JSON để xem báo cáo theo ngày hoặc khôi phục EREPORT local cùng tài khoản. Tab **SAO LƯU / XEM LỊCH SỬ**: hồ sơ ngày trên máy chủ. Chỉ ADMIN/DH được truy cập; EREPORT online không còn tab sao lưu. EREPORT offline vẫn giữ sao lưu local. Không thay đổi nội dung file JSON.

## V4.2 – Xem lại báo cáo từ JSON

Trong EREPORT → SAO LƯU, chọn **Mở file JSON để truy soát**, chọn ngày khai thác có trong file, mở mục báo cáo cần xem. Bản báo cáo đã lưu giữ dữ liệu tại lần lưu; dự báo, Radar, Viber và xe giao ca tái dựng từ nguồn hiện có trong file, không cam kết giống từng bản đã gửi trước đây nếu không lưu bản đó. Mục ca trực có đủ 9 nội dung và 10 tiêu chí; EREPORT/BBBT hiện theo biểu mẫu gốc nếu có trong file. Không có nguồn sẽ hiện thông báo. Không ghi dữ liệu về Supabase hoặc máy; khôi phục local là chức năng riêng. Tải PNG cho Viber/xe giao ca. File FULL vẫn theo UID và quyền hiện hành; JSON cũ được hỗ trợ nếu đúng schema.

# V4.1 – Giao diện mobile

- Menu thu gọn hiển thị module hiện tại; chạm để chọn chức năng. Ngày và đồng bộ nằm cùng thanh thao tác khi module sử dụng lịch bay chung.
- EREPORT: Biểu mẫu / Chuyến của tôi / Sao lưu / Lịch sử máy chủ. Ngày riêng, Hôm nay / Ngày mai, Tải lịch bay / Mở EREPORT offline. Tạo chuyến thủ công nổi bật ngay ở khu chọn chuyến; các mẫu và thanh thao tác theo lưới cố định, không tự xuống hàng theo độ dài nút.
- BTGĐ, Viber, xe giao ca, quản trị, RNS và báo cáo nhanh: bố cục một cột; nhóm nút có lưới, bảng rộng cuộn riêng; dữ liệu và bản xuất giữ nguyên.

# V4.0 — Nhập nhanh tập trung

- Chọn chuyến hoặc TẠO CHUYẾN THỦ CÔNG, mở mẫu. Bấm duy nhất nút NHẬP NHANH trên thanh thao tác. Với 42.1/42.3, mặc định mở mốc giờ; dùng Chọn nhóm nghiệp vụ ngay phía trên để đổi qua thông tin chuyến, số liệu khách/hành lý, các nhóm kiểm tra, chữ ký hoặc trở lại mốc giờ. Không cần đóng bảng. Các nhóm lưu tự động trên máy; nếu giờ sai định dạng phải sửa trước khi đổi nhóm. BBBT vẫn nhập nhanh theo một bảng riêng. Nút BBBT, máy tính và PDF giữ nguyên.

# V3.99

- Chạm BBBT trong biểu mẫu, nhập nhanh rồi Xong; nút VỀ MẪU quay lại đúng bản đang làm. Seri tự cấp khi tạo mới; hồ sơ cũ chưa có seri có thể bấm CẤP SERI BBBT (không sửa revision đã lưu). Seri hiển thị trên mẫu, PDF, lịch sử, JSON. Mã tài khoản có hậu tố định danh rút gọn để tránh trùng username; mã thiết bị 12 ký tự hex để giảm nguy cơ trùng giữa thiết bị; không phải dãy số liên tục toàn đơn vị.
- TẠO CHUYẾN THỦ CÔNG: nhập ít nhất một số hiệu, các trường còn lại tùy thực tế, chọn mẫu; lưu cùng hồ sơ local, không đẩy Supabase. Nếu dữ liệu thiết bị bị xóa, phục hồi bằng JSON đã sao lưu.

# V3.98 — Dấu tích trên giấy

- Chạm trực tiếp ô tích chỉ hiện dấu ✓ đậm, nền giấy giữ nguyên. Sửa CSS xung đột ở giao diện Manager trực tuyến, đồng thời giữ chế độ offline. Không xóa vùng đen in sẵn trên biểu mẫu.

# V3.97

- BBBT → NHẬP NHANH: một bảng gồm thông tin người liên quan, chi tiết bất thường và 5 nhóm checkbox. Tích/bỏ tích trực tiếp; không mặc định ghi nhận bất thường. Chữ ký và trường phụ mở ở mục thông tin khác. Máy tính bỏ túi dùng nút ▦, kéo thanh trên để dời vị trí; không tự điền kết quả. Chạm dấu tích trên giấy chỉ hiện ✓ đậm, không tô nền đen.

# V3.96 — PDF theo bản hiển thị

- Viber: CHT +/− = số chuyến charter đi của ngày dự kiến trừ ngày liền trước, tách QN/QT, dùng ký hiệu ##/cờ charter nguồn. Không suy đoán charter với mã hãng chưa phân loại; thiếu thông tin để đếm thì hiển thị —.

- XUẤT PDF (và nút In/PDF cũ) lấy bố cục thực tế của toàn bộ trang biểu mẫu đang mở, không dùng tọa độ/font vẽ độc lập. Không in viền ô tương tác, nền hover, nút chức năng hoặc dấu BẢN NHÁP không hiển thị trên giấy; trạng thái nháp/hoàn tất vẫn có trong tên file và hồ sơ local. Giữ nguyên dữ liệu, thứ tự trang, hướng giấy và chữ ký. Không cần Internet sau khi tài nguyên đã tải.

# V3.95 — Sao lưu toàn bộ để truy soát

- Khi có mạng vào EREPORT → SAO LƯU TOÀN BỘ → đặt lịch hoặc XUẤT JSON NGAY. File `BAO_CAO_MANAGER_FULL_...json` chứa nguồn và toàn bộ lịch sử đang có từ 29 bảng Manager, nhật ký xe giao ca, dữ liệu nguồn Viber, BTGĐ, ca trực, EREPORT legacy trên server và EREPORT local của UID trên thiết bị. Có schema, thời điểm trích xuất và số bản ghi từng bảng. Không cắt ngầm dữ liệu; nếu thiếu bảng/lỗi mạng thì báo chưa xuất FULL, lần sau thử lại. File giới hạn 100 MB, không ghi đè. Lịch FULL và lịch LOCAL độc lập.
- TRUY SOÁT JSON ĐÃ SAO LƯU: mở file của cùng UID, chọn nhóm, lọc ngày, tìm nội dung, mở chi tiết bản ghi chỉ đọc. KHÔI PHỤC JSON chỉ bổ sung hồ sơ EREPORT local chưa tồn tại; không nhập lại Supabase. File không chứa mật khẩu/token, tệp văn bản RNS, EREPORT ở thiết bị khác hoặc nội dung gửi Viber bên ngoài không được lưu trong hệ thống. Chưa có cơ chế sao lưu nền khi đóng trình duyệt.

# V3.95 — Sao lưu EREPORT theo lịch

- SAO LƯU LOCAL → bật lịch → chọn giờ Việt Nam → LƯU LỊCH. Lịch mặc định tắt, thời gian gợi ý 08:00; lần đầu chạy ở mốc tiếp theo sau khi lưu. Chọn thư mục nếu trình duyệt hỗ trợ; nếu không, tự yêu cầu tải JSON (có thể bị chặn, kiểm tra thư mục tải xuống). Khi app đóng hoặc bị hệ điều hành treo, không chạy nền; mở lại sẽ sao lưu bù mốc gần nhất. Không tự xuất file mỗi lần nhập, lưu nháp, hoàn tất hay PDF. Một bản JSON chứa lịch đã tải, nháp, phiên bản, chữ ký và trạng thái của UID. Khôi phục cùng UID; chỉ bổ sung các khóa chưa có, bỏ qua khóa trùng, không ghi đè. Không đưa dữ liệu lên Supabase.

# V3.94 — Hồ sơ chuyến bay cục bộ

- CHUYẾN BAY CỦA TÔI liệt kê các biểu mẫu của UID đang đăng nhập trên thiết bị; lọc ngày, tìm chuyến, trạng thái. MỞ / CHỈNH SỬA mở bản mới nhất hoặc bản tự lưu. LƯU NHÁP lưu revision. HOÀN TẤT là xác nhận thủ công, không khóa hồ sơ; sửa dữ liệu chuyển về nháp. XUẤT PDF tạo bản lưu có mốc xuất và số lần; giữ nguyên bản cũ. PDF hoàn tất không có dấu BẢN NHÁP. Hồ sơ lưu trên máy, không chuyển giữa thiết bị hoặc tài khoản. Tài khoản offline là UID đã xác thực khi chuẩn bị offline, không phải mật khẩu local mới.

# V3.93 — Nhập nhanh giờ chuyên biệt

- NHẬP NHANH mở riêng bảng giờ theo giao diện CXR Report; không có bộ chọn nhóm. Start/Finish cố định, gõ 4 số tự định dạng và chuyển ô kế tiếp. Chạm vào giờ để chọn toàn bộ; nút ⏱ lấy giờ CXR. Các mốc boarding nằm cuối bảng. NHẬP SỐ LIỆU mở nhóm PAX/BAG/thiết bị khác. Giữ trường gốc, lưu offline, không đồng bộ Supabase.

# V3.92 — Nhập nhanh dạng cửa sổ trượt

- Chọn 42.1/42.3 → NHẬP NHANH. Bảng ARR / DEP hiển thị tên công đoạn bên trái, Start và Finish bên phải. Chỉ hiện ô tồn tại trong biểu mẫu; gõ 4 số HHMM hoặc lấy giờ CXR bằng nút đồng hồ. Giờ hợp lệ tự lưu trên thiết bị, giờ sai được đánh dấu và không ghi đè. Đóng giữ bản tự lưu; Xong lưu nháp theo phiên bản. Chọn nhóm nghiệp vụ khác qua danh sách phía trên. Các mẫu khác dùng cùng cửa sổ với nhóm hiện có. Không đổi form gốc hoặc kết nối Supabase.

# V3.91 — Xóa tài khoản

- ADMIN của cả Manager và RNS chọn tài khoản thường → PHÂN QUYỀN → XÓA TÀI KHOẢN (hoặc nút trong danh sách). Nhập đúng email, xác nhận lần cuối. Xóa đăng nhập bằng Supabase Auth soft delete (không thể khôi phục thông tin đăng nhập cũ); giữ UUID phục vụ lịch sử, khóa cả hai quyền. Không xóa báo cáo, văn bản, nhật ký hoặc dữ liệu EREPORT trên thiết bị. Không xóa ADMIN hoặc chính mình. THU HỒI QUYỀN vẫn là chức năng riêng để cấp lại sau.
- Nếu máy chủ báo chưa xóa, tải lại kiểm tra; quyền có thể đã bị thu hồi trước khi lỗi. Không tự xóa dữ liệu nghiệp vụ.

# V3.90 — Nhập nhanh theo nghiệp vụ

- 42.1/42.3: nhóm mốc giờ ĐẾN / ĐI / KHÁC, hành khách, booking, boarding từng lần và PCS/KG, special info, delay, offload. 55.1: nhóm hàng, thiết bị, các mốc Planned/Actual. 54/94: checklist theo công đoạn, TVJ theo vùng bản gốc, BBBT theo nội dung biên bản.
- Chọn nhóm, nhập trực tiếp; nút đồng hồ lấy giờ CXR, Enter chuyển trường trong nhóm, CẬP NHẬT & LƯU NHÁP. Không tự điền NIL cho ô trống; trường dẫn xuất chỉ hiển thị giá trị đã lưu. Giữ nguyên biểu mẫu gốc, PDF, local storage và luồng offline.

# V3.89 — EREPORT offline và đăng nhập mobile

- Chọn chuyến/mẫu tự mở toàn màn hình; THU NHỎ để quay lại danh sách, không xóa dữ liệu. NHẬP NHANH trên thanh công cụ, lọc theo trang và tìm trường; nhập nhiều ô, bấm ÁP DỤNG & LƯU NHÁP. Thay đổi được tự lưu vào bản làm việc IndexedDB; khi mở lại cùng chuyến/mẫu, khôi phục bản làm việc nếu khớp phiên bản. XUẤT PDF tạo file trên thiết bị, giữ dấu BẢN NHÁP; In / PDF bản nháp là tùy chọn in hệ thống.
- Tải lịch bay khi có mạng, MỞ E-REPORT OFFLINE để chuẩn bị tài nguyên một lần và cấp quyền mở trên thiết bị được kiểm soát. Sau đó mở lại trang offline; phiên bản mới tái sử dụng ảnh mẫu không đổi. Không upload dữ liệu biểu mẫu lên Supabase; giữ nguyên 7 mục đang có, TVJ và BBBT, không khôi phục 208.
- Mobile: login thu gọn, input 16px và nút 44px; không đổi cơ chế xác thực.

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

# V3.72 — E-REPORT lưu cục bộ

Chỉ E-REPORT (5 mẫu) thay đổi. Đăng nhập Manager như bình thường, chọn ngày, bấm Tải lịch bay để lưu lịch vào IndexedDB riêng theo tài khoản/ngày. Chọn chuyến và mẫu, tạo hồ sơ, LƯU NHÁP để lưu revision vào thiết bị. Dữ liệu biểu mẫu mới không ghi hoặc đọc bảng ops_ereport_revisions. Các dữ liệu lịch sử cũ trên Supabase không bị xóa và vẫn được giữ trong chức năng sao lưu chung.

Để mở lại khi mất mạng: khi còn kết nối bấm MỞ E-REPORT OFFLINE, xác nhận chỉ dùng thiết bị kiểm soát, đợi trang riêng được mở. Lưu địa chỉ trang đó vào dấu trang. Service Worker chỉ có scope ereport-offline/ và cache 5 mẫu gốc, không cache các module Manager khác. Khi offline mở địa chỉ đã lưu, chọn ngày có lịch đã tải, mở hồ sơ đã lưu, chỉnh sửa, lưu hoặc in/PDF. Không có xác thực máy chủ khi mất mạng; bất cứ ai có quyền sử dụng cùng hồ sơ trình duyệt đều có thể truy cập dữ liệu cục bộ. KHÓA LỐI MỞ OFFLINE vô hiệu hóa lối mở thông thường mà không xóa dữ liệu, không phải cơ chế mã hóa. Không dùng trên máy công cộng. Không xóa dữ liệu trình duyệt; dữ liệu cục bộ không tự đồng bộ giữa máy. Bản này chưa có xuất/nhập kho IndexedDB riêng; PDF có thể lưu ra file. Các báo cáo khác, quyền online và sao lưu ngày hiện tại giữ nguyên.


---

# SAGS-CXR RADAR & DỰ BÁO – V1.5

Địa chỉ: https://sagsdieuhanh-gif.github.io/EREPORT/radar-cxr/

## Mục tiêu
Ứng dụng Radar và dự báo SAGS-CXR được xuất bản độc lập tại thư mục `radar-cxr/` trên GitHub Pages. Không sửa nghiệp vụ SAGS FORM LITE/E-Report hiện hành. Sử dụng Supabase Auth và hệ thống dữ liệu ops_* đã tạo trước đó.

## Quy trình
1. **Dự báo Lần 1**: nhận Excel lịch bay D+1 đầu ngày (chưa có vị trí đỗ). Phân tích sản lượng, khung giờ cao điểm, quốc nội/quốc tế, nhân sự; không suy đoán bãi.
2. **Dự báo Lần 2**: sau khoảng 21 giờ nhận lịch bay có bãi đỗ D+1. Cập nhật Radar theo khu vực bãi, GSE và ảnh hưởng đường công vụ. Giữ ảnh chụp dữ liệu Lần 1 trong ops_forecast_snapshots.
3. **Đầu vào nhân sự**: KTSĐ nhập bốc xếp/lái xe theo ca; bốc xếp thuê ngoài SKYONE theo khung giờ tùy chọn, cộng vào số bốc xếp. PVHK nhập đội chuyến đến và đội chuyến đi; hai ca mặc định 08:15–18:15, 18:15–08:15 ngày hôm sau, có thể thêm khung giờ.
4. **Door Close**: theo dõi chênh lệch >15 phút so với STD hoặc ETD nếu có; báo cáo D+1 lấy Door Close ngày D, đánh dấu nguyên nhân chưa xác minh để ĐH kiểm tra.

## Lưu ý
- Danh mục GSE và tương thích A330 là dữ liệu thiết bị; **không mặc định xe khả dụng** khi chưa được KTSĐ xác nhận.
- Phân quyền nằm ở Supabase Postgres RLS, không phụ thuộc khả năng truy cập tệp HTML.
- GitHub Pages là website tĩnh công khai; không lưu mật khẩu hoặc service-role key trong repo. Publishable key Supabase trong HTML là khóa dành cho trình duyệt, còn RLS mới quyết định quyền đọc/ghi.
- **Chưa nghiệm thu E2E đăng nhập tài khoản ADMIN**; cần tạo/cấp quyền đúng trong Supabase Auth trước khi dùng thực tế.
- **Nhập ảnh lịch bay** hiện chỉ là OCR hỗ trợ; không tự tin cậy hóa dữ liệu bảng chưa kiểm tra.


## V1.6 – DÙNG CHUNG TÀI KHOẢN RNS

- **Không đăng ký tài khoản mới:** Radar và RNS dùng chung dự án Supabase Authentication. Dùng đúng email/mật khẩu hiện có của RNS để đăng nhập Radar. Do website Radar và RNS có tên miền khác nhau, người dùng vẫn cần đăng nhập ở cả hai nơi; không tự động chia sẻ phiên đăng nhập.
- **Không tự phát sinh quyền:** Mặc định tài khoản RNS chưa được vào Radar. ADMIN Radar mở **PHÂN QUYỀN**, nhập đúng email RNS, chọn ĐIỀU HÀNH/KTSĐ/PVHK/CHỈ XEM và bấm **CẤP / CẬP NHẬT QUYỀN RADAR**.
- **Xem danh sách/thu hồi:** ADMIN bấm **XEM TÀI KHOẢN ĐÃ CẤP** rồi **KHÓA QUYỀN RADAR** để gỡ quyền ứng dụng Radar. Tài khoản và quyền RNS giữ nguyên.
- **Phân quyền nghiêm ngặt:** VIEWER chỉ xem; DH cập nhật lịch bay, Door Close, nhận định và phát hành; KTSĐ cập nhật GSE, bốc xếp, lái xe, SKYONE; PVHK cập nhật đội đến/đi. Chỉ ADMIN phân quyền, tài khoản không thể tự cấp hoặc nâng quyền. Không cấp ADMIN mới tại form thông thường.
- **Giới hạn:** Người có email RNS nhưng không cùng Supabase Auth hoặc không nằm trong auth.users chưa thể cấp bằng email; cần kiểm tra tài khoản đang dùng hệ thống xác thực nào. Chưa thử nghiệm E2E bằng mật khẩu của nhân viên thật.


## V1.7 – Tải file Excel và so sánh lịch bay

Trong **LỊCH BAY / EXCEL**, chọn ngày khai thác cùng Dự báo Lần 1 (file đầu ngày chưa bãi) hoặc Lần 2 (file cập nhật buổi tối có bãi). Bấm **File lịch bay**, chọn sheet, hàng tiêu đề, kiểm tra ghép cột **chuyến đến, chuyến đi, STA, STD, bãi**; có thể ghép thêm hãng, loại tàu, đăng bạ, cargo.

**ĐỌC EXCEL & SO SÁNH** hiển thị chuyến mới, thay đổi giờ/bãi, chuyến không còn trong file và giữ nguyên. Dự báo Lần 2 ưu tiên đối chiếu với snapshot Lần 1 đã lưu. Chỉ nhập vào bảng chờ, không tự cập nhật lịch hoặc xóa chuyến. Khi có cặp trùng, tạm chặn lưu để kiểm tra lại file.

Trực ban kiểm tra bảng chờ rồi bấm **LƯU DANH SÁCH ĐÃ DUYỆT** (có xác nhận nếu đụng dữ liệu đã lưu), tiếp theo bấm **XEM RADAR TỰ TẠO**. Radar tự tính 48 khung 30 phút theo STA/STD và thời lượng quy ước từng hãng; nhóm GSE và nhân sự dùng chung với những nguồn đã nhập. Không kết luận khả dụng nếu KTSĐ chưa xác nhận xe/nhân sự. Không gộp tự đoán các dòng chuyến rời và không tự lấy bãi từ lịch khác.

**Lưu ý:** Chưa có file Excel lịch bay CXR thực tế đính kèm ở lượt hiện tại, nên phải kiểm tra ghép cột và bảng chờ trước khi cập nhật dữ liệu nghiệp vụ.


## V1.8 – TỰ NHẬP EXCEL SAGS VÀ LẬP RADAR
**Chỉ dành cho tài khoản ĐH hoặc ADMIN.**
1. Vào **LỊCH BAY / EXCEL** và chọn đúng file lịch bay SAGS có sheet **LB** (ví dụ `LICH BAY SAGS 29OCT26 (1).xlsx`). Không cần chọn cột hoặc bấm lưu thủ công.
2. Hệ thống đọc ngày tại ô **A2** (29/10/2026 trong file mẫu), nhận diện **ARRIVAL FLIGHT** và **DEPARTURE FLIGHT** thành hai danh sách riêng. Không ghép theo cùng dòng; ưu tiên ghép đăng bạ + thứ tự thời gian, sau đó ghép theo hãng, chặng đảo chiều, giờ nếu cả hai bên có một ứng viên duy nhất. Những ghép không có đăng bạ được đánh dấu **chờ đối chiếu**.
3. Tự động gọi giao dịch Supabase `ops_import_sags_schedule`. Nếu file có lỗi hoặc giao dịch thất bại, dữ liệu cũ không bị ghi dở dang. Bảng `ops_schedule_uploads` lưu lịch sử nguồn; `ops_forecast_snapshots` giữ ảnh chụp Lần 1/Lần 2 bất biến; nhập lại đúng file (SHA-256) không nhân đôi bản ghi.
4. Tự ghi số chuyến đến/đi, giờ STA/STD, đăng bạ, loại tàu, chặng và số khách có nguồn; giá trị TBA giữ là chưa có dữ liệu. Bãi đỗ chưa có trong sheet LB nên **bản tự động luôn là Dự báo Lần 1**, không suy đoán bãi.
5. Sau khi nhập thành công, hệ thống chuyển sang **RADAR 30 PHÚT** và tự tính khung cao điểm, gồm các chuyến qua 00:00 có ký hiệu `+`. Chuyến đi không có chuyến đến vẫn giữ là **chưa ghép**, không cộng như một cặp đến–đi tự tạo.
6. Lịch **Lần 2 sau 21h** nếu có mẫu Excel cấu trúc khác hoặc có bãi đỗ sẽ vào luồng so sánh hiện có; cần kiểm tra cấu trúc mẫu Lần 2 trước khi tự động hóa tương tự. Mọi sự khác biệt được lưu kèm lịch sử, không xóa snapshot Lần 1.
7. Radar chỉ đưa ra nhu cầu nhân lực, SKYONE, PVHK và GSE theo dữ liệu đã có; không tự coi nhân sự hoặc thiết bị là đã xác nhận khi đơn vị chưa cập nhật.

**Lưu ý dữ liệu mẫu:** File 29/10/2026 có 34 chuyến đến và 36 chuyến đi, sheet LB; Sheet2 có nội dung khác cấu trúc nên không được tự cộng vào lịch LB.


## V1.9 – TRANG CHỦ THEO ĐƠN VỊ & XUẤT WORD DỰ BÁO LẦN 1 TỰ ĐỘNG

- **ĐH/ADMIN**: Trang Tổng quan 4 bước (Excel lịch bay, Radar tự tính, Báo cáo Lần 1, cập nhật bãi Lần 2). Nút **XUẤT DỰ BÁO LẦN 1 (.DOCX)** tải ngay file Word, không cần gõ lại 9 nhận định mỗi ngày.
- **KTSĐ**: Chỉ hiển thị 2 ca SÁNG/ĐÊM với bốc xếp, lái xe GSE, khung SKYONE bổ sung, và đường dẫn đến GSE khả dụng. Có thể để trống khi chưa xác nhận.
- **PVHK**: Chỉ hiển thị 2 ca đội ĐẾN/đội ĐI; khung giờ riêng thêm khi phát sinh. Không phải mở các bảng vận hành đơn vị khác.
- **VIEWER**: Xem Radar/bản tin, không ghi dữ liệu. Sử dụng chung tài khoản RNS và phân quyền Radar hiện có.
- **Ngày mặc định**: D+1 theo giờ Việt Nam; vẫn chỉnh được ngày.
- **Mẫu Word**: Giữ 5 mục theo tài liệu người dùng ngày 30/10: I. Tóm tắt khai thác; II. Bảng kiểm soát 9 mục; III. Cảnh báo cao điểm 30 phút; IV. Phối hợp thực hiện; V. Kiến nghị Ban TGĐ. File chỉ kèm liên kết trực tuyến cho phân tích Radar sâu, không nhét toàn bộ biểu đồ vào Word.
- **Nguồn dữ liệu**: Ưu tiên ảnh chụp dự báo Lần 1 đã lưu riêng, không sử dụng lẫn lịch Lần 2 có bãi. So sánh ngày D khi có số liệu. Chỉ kết luận về cargo, thời tiết, GSE khi có nguồn; chưa có thì ghi CHƯA XÁC NHẬN.
- **Ghi chú ngoại lệ**: Bên ĐH có 5 ô tùy chọn về AOC, thời tiết, tồn tại ca trước, kiến nghị và ghi chú điều hành; chỉ nhập khi có phát sinh. Lưu trong bảng Supabase ops_report_notes theo ngày.
- **HDSD**: Đăng nhập RNS được cấp quyền → tải Excel nếu chưa có lịch → chọn ngày → bấm XUẤT DỰ BÁO LẦN 1 ở Tổng quan; tài khoản KTSĐ/PVHK chỉ cập nhật phần mình.
- **Kiểm thử**: Kiểm tra cú pháp JS qua GitHub Actions; cần kiểm thử tải DOCX và ghi dữ liệu bằng tài khoản thực tế trước khi nghiệm thu vận hành chính thức.

## V2.0 – 3 phòng ban, một nơi nhập số liệu, XE GIAO CA trong từng tab

**Với tài khoản RNS đã được ADMIN cấp quyền Radar:**
- PVSĐ (mã quyền nội bộ KTS): chỉ mở tab **PVSĐ**, gồm bốc xếp công ty/lái xe GSE theo hai ca 08:15–18:15 và 18:15–08:15, SKYONE theo khung giờ, nhật ký xe hỏng/đang sửa/phục hồi/ảnh hưởng/xe thay thế và khu vực GSE khả dụng (nâng cao).
- PVHK: chỉ mở tab **PVHK**, gồm đội PVHK ĐẾN/đội PVHK ĐI theo hai ca và khung ngoài ca; không phải nhập lần hai ở tab Nhân sự cũ.
- KHO HÀNG: chỉ mở tab **KHO HÀNG**, có kế hoạch theo chuyến (KG, PCS, giờ kho sẵn sàng, ghi chú) và **dán nhanh nhiều chuyến**. Dữ liệu không có không được tự tạo.
- **Xe giao ca** đặt ngay trong mỗi tab PVSĐ, PVHK, KHO HÀNG, KHÔNG có tab XE riêng. 4 mốc chuẩn dùng để tổng hợp: xe về **16:30 / 18:45**, xe đi **17:30 / 19:30**. Mỗi phòng chỉ nhập người thuộc phòng mình. Dữ liệu xe được lưu riêng, kèm tài khoản xác nhận và ngày/giờ xác nhận; TAB ĐH/Radar/Báo cáo chỉ xem số cộng và trạng thái các phòng.
- **Thời điểm xác nhận quân số** theo ca cũng được hiển thị từ confirmed_at của dữ liệu nghiệp vụ, không dùng giờ người dùng tự nhập.
- Phòng Điều hành chỉ nhập Excel dự báo, ghi chú ngoại lệ và phát hành bản tin; không sửa dữ liệu PVSĐ/PVHK/Kho Hàng. ADMIN được quản lý toàn bộ đơn vị.
- **Radar và Báo cáo**: tất cả các vai trò đã được cấp quyền (PVSĐ/PVHK/KHO/ĐH/VIEWER) đều đọc được, không sửa thông tin nghiệp vụ đơn vị khác. Quyền này do RLS Supabase áp dụng đối với nhân sự, GSE, cargo, thiết bị và xe giao ca; ẩn tab UI chỉ là lớp hỗ trợ.
- **Nhận định TBĐH**: 9 mục ngắn, tập trung dữ liệu thật: nhóm chuyến/khoảng 30 phút chồng lấn, cặp ground-time ngắn, cargo theo STD/giờ sẵn sàng, số KG kế hoạch xác nhận, thiết bị hư hỏng ảnh hưởng nào, phương án xe thay thế/điều phối, quân số và xe giao ca. Không tự kết luận khối lượng, số xe sẵn sàng, mức độ đủ người khi thiếu dữ liệu. Cảnh báo thiếu thông tin phải ghi "CHƯA XÁC NHẬN".
- **Bản Word Lần 1** vẫn xuất một chạm, đủ 5 phần của mẫu, bảng rõ ràng, tông xanh hàng không, tiêu đề chuyên nghiệp. Link Radar trực tuyến ở cuối Word; biểu đồ chi tiết không nhét vào văn bản.
- Các tab dài kiểu NHÂN SỰ, GSE, CÔNG CỤ CHI TIẾT vẫn có cấu trúc kỹ thuật để không làm hỏng chương trình cũ nhưng không còn trong menu nghiệp vụ; bảng GSE khả dụng được chuyển vào mục nâng cao của tab PVSĐ.


## V2.1 – XE GIAO CA THEO ẢNH MẪU & XUẤT FILE TẬP TRUNG TẠI BÁO CÁO

**Hai chiều xe rõ ràng:**
- **NHA → CXR (đi làm):** 06:30, 07:00, 09:00, 17:30, 19:30.
- **CXR → NHA (xe về):** 08:15, 09:00, 16:30, 18:45, 01:00 ngày hôm sau (+1).
- Mốc 09:00 CXR → NHA của ảnh gốc có chú thích "ĐH họp chuyên môn", ghi chú này được giữ. **Không lấy con số nhân sự trong ảnh mẫu làm mặc định cho các ngày khác.**

**Nhập liệu:** Xe giao ca KHÔNG có tab riêng; phần nhập số người nằm **ngay trong ba tab PVSĐ, PVHK, KHO HÀNG**, mỗi phòng chỉ ghi được số người phòng mình. Có lựa chọn **+ THÊM KHUNG GIỜ / CHIỀU XE TÙY CHỌN**: tự chọn hai chiều NHA→CXR / CXR→NHA, giờ chạy, cùng ngày hoặc ngày hôm sau (+1), số người và ghi chú. Có thể cập nhật và xóa chuyến bổ sung. Nhập 0 có nghĩa đã xác nhận không có người, ô trống là chưa xác nhận. Mốc nhân sự không đổi không cập nhật lại thời gian xác nhận; thời gian xác nhận mới do máy chủ Supabase ghi.

**Xem và phát hành:** Người dùng mọi đơn vị được cấp quyền đều **xem tab RADAR và BÁO CÁO**, bao gồm bảng xe giao ca tổng hợp. Không còn nút xuất PNG/PDF ở tab nghiệp vụ hoặc RADAR. Chỉ trong **tab BÁO CÁO**, tài khoản **ĐH hoặc ADMIN** được bấm **XUẤT ẢNH PNG XE GIAO CA / XUẤT PDF XE GIAO CA** và **XUẤT DỰ BÁO LẦN 1 (DOCX)**. Các phòng khác chỉ cập nhật nguồn và xem; không có nút xuất. Điều này là phân tách luồng nghiệp vụ tại giao diện; tệp hiển thị và dữ liệu đã được xem vẫn có thể được người có quyền xem lưu thủ công bằng công cụ trình duyệt.

**File xe giao ca:** Xuất tổng hợp đủ PVSĐ, PVHK, KHO HÀNG theo hai chiều; đủ các mốc gốc và giờ bổ sung, số người từng phòng, giờ xác nhận và tổng mỗi chuyến. Dấu `~` trước tổng có nghĩa chỉ là số tạm tính do chưa đủ ba phòng xác nhận; không tự coi dữ liệu trống là 0. Có biểu mẫu PNG màu sắc và PDF nhiều trang khi cần.

**Cơ sở dữ liệu:** Dùng bảng `ops_shift_transport_v2`, ghi nguồn theo (ngày, phòng, chiều, số phút khởi hành) và phân quyền Supabase RLS. Dữ liệu từ bảng xe bốn mốc cũ được chuyển sang bảng v2 nếu có. HDSD phải được đồng bộ với mỗi cập nhật.


## V2.2 – CHỈ CÓ XE 29C VÀ 45C; ĐH NHẬP XE GIAO CA
- Xe giao ca do bốn đơn vị **ĐH, PVSĐ (mã KTS), PVHK, KHO HÀNG** nhập theo tài khoản của mình. ĐH nhập số người đi/về ngay tại trang **ĐIỀU HÀNH**, không tạo tab XE riêng.
- Supabase `ops_shift_transport_v2` cho phép vai trò ĐH tự ghi số người thuộc đơn vị DH, vẫn không được sửa PVSĐ/PVHK/KHO. ADMIN quản trị toàn bộ. Không tự điền số người từ hình minh họa hoặc ngày trước.
- Mỗi tuyến NHA→CXR hoặc CXR→NHA giữ 5 mốc chuẩn và các giờ tự thêm; thời điểm xác nhận do Supabase ghi; ô trống là chưa xác nhận, nhập 0 là đã xác nhận không có người.
- Bảng trên tab **BÁO CÁO** có ĐH, PVSĐ, PVHK, KHO HÀNG, tổng và loại xe dự kiến. Nếu chưa đủ **4/4** đơn vị thì ghi **~ tổng tạm tính** và **CHỜ CHỐT**, không gợi ý loại xe.
- Chỉ có **29 chỗ** và **45 chỗ**, không tồn tại xe vừa. Với tổng người đã chốt: 1–29 => **gợi ý xe 29C**; 30–45 => **gợi ý xe 45C**; trên 45 => **cảnh báo CẦN THÊM XE**, không tự phát sinh loại xe lớn hơn 45C hay suy đoán số xe thực tế; 0 => không có người, không gợi ý điều xe.
- PNG/PDF dùng bố cục báo cáo điều hành hiện đại: bảng cân đối, màu tiết chế, dấu địa điểm Nha Trang/Cam Ranh bằng biểu tượng tối giản, **chỉ hai kích thước icon xe 29C/45C**, số người từng phòng và giờ xác nhận từ dữ liệu thực. Không tạo ảnh bằng số liệu giả để phát hành.
- Chỉ **ĐH/ADMIN** bấm xuất tại tab BÁO CÁO; những tài khoản đã cấp quyền khác được xem dữ liệu chung. Phân tích Radar và các nghiệp vụ hiện có được giữ nguyên.


## V2.3 – ĐỒNG NHẤT ẢNH XEM TRƯỚC VỚI PNG/PDF XE GIAO CA

- Phần ảnh ở **BÁO CÁO** hiện là ảnh dựng trực tiếp từ đúng cùng một renderer Canvas mà nút xuất PNG và PDF sử dụng. Không còn một bảng HTML xem trước nhưng PNG/PDF có bố cục khác.
- Bố cục mới ngang, hai cột **NHA TRANG → CAM RANH (ĐI LÀM)** và **CAM RANH → NHA TRANG (XE VỀ)**; 10 mốc gốc và khung tự chọn xếp theo giờ, mỗi mốc gồm ĐH, PVSĐ, PVHK, KHO HÀNG, giờ xác nhận, tổng và đề xuất loại xe.
- **29C/45C là hai loại xe duy nhất**. Với số người đã xác nhận đủ 4/4: 1–29 người gợi ý 29C, 30–45 người gợi ý 45C, trên 45 người cảnh báo **BỔ SUNG XE**. Không tự chốt số xe hoặc điều xe. Nếu chưa đủ 4/4, không gợi ý xe, ghi tổng tạm tính.
- Biểu tượng Nha Trang sử dụng đường sóng biển đơn giản và Cam Ranh biểu tượng nhà ga/máy bay; phương tiện vẽ với đúng hai tỷ lệ hình xe 29/45. Thiết kế tiết chế, dùng nền trắng, navy, teal.
- **Logo gốc EREPORT:** GitHub Actions copy nguyên file `assets/branding/logo.png` từ repository E-REPORT-SAGS đã checkout tại commit cố định `41ad37fc9033f160fd00c21008ff9711ddfd7294`, xác nhận SHA Git `c5674a77f84b0bd9359d8eed423c074842ecc31a`, đưa vào `_site/radar-cxr/assets/logo-ereport.png` khi phát hành. Không chỉnh sửa hình/logo; cả header web và PNG/PDF sử dụng cùng tệp.
- **PNG:** tải một hình ảnh đúng như ảnh xem trước.
- **PDF:** in raster từ cùng Canvas, mặc định một trang A3 ngang nếu bảng có kích thước chuẩn; nếu số chuyến bổ sung quá lớn, tự chia trang để giữ kích thước chữ. Cả hai nút xuất chỉ nằm trong BÁO CÁO và chỉ ĐH/ADMIN được bấm.
- Nếu logo EREPORT chưa tải thành công, thông báo lỗi rõ ràng thay vì âm thầm thay bằng logo giả hoặc xuất file thiếu nhận diện.


## V2.4 – Một bảng nhập xe giao ca đẹp, phân quyền cột theo đơn vị, QA & IT chung cột

**Các tab:** ĐH, PVSĐ, PVHK, KHO HÀNG và QA / IT đều có một **bảng nhập xe giao ca chung**, đúng hai chiều Nha Trang → Cam Ranh và Cam Ranh → Nha Trang, đủ 10 giờ mẫu và giờ tự bổ sung. Bảng hiện 5 cột **ĐH | PVSĐ | PVHK | KHO HÀNG | QA / IT**. Tài khoản QA và IT được cấp quyền RNS riêng nhưng cùng nhập một cột QA / IT. Các cột không thuộc phòng mình vẫn xem được, nhưng chỉ đọc; ADMIN được quản trị tất cả. Tài khoản VIEWER được xem bảng xuất chung trong BÁO CÁO, không sửa.

**Thao tác:** Nhập số người trực tiếp trong ô dưới đúng mốc giờ. Nhấn **LƯU** ở dòng đó (hoặc Enter) để ghi đúng cột thuộc quyền và giờ máy chủ; không cập nhật lại mốc xác nhận khi dữ liệu không thay đổi. Ô để trống nghĩa là chưa xác nhận, nhập số 0 là xác nhận không có người. Bấm dấu **+** ở ngay cạnh giờ chính để chèn dòng **Bổ sung 1, Bổ sung 2...** ngay dưới cùng mốc giờ, vẫn trong bảng. Dòng mới được tạo tập trung cho mọi phòng cùng thấy. Dòng chính khi có thêm dòng con sẽ hiện **tổng cả khung giờ**. Có vùng **+ THÊM GIỜ XE KHÁC** trong từng chiều, chọn giờ và ngày +1, tạo mốc giờ mới ngay vào bảng.

**Quyền và dữ liệu:** Supabase `ops_shift_transport_v2` thêm `line_no` vào khóa chính để không ghi đè dữ liệu lịch sử; `ops_shift_transport_rows` lưu các dòng bổ sung kể cả khi chưa có phòng nào nhập. Các hàm `ops_add_shuttle_row` và `ops_add_shuttle_slot` xác thực quyền trực tiếp trên máy chủ. RLS của `ops_shift_transport_v2` chỉ cho phép ghi đúng đơn vị, riêng QA và IT đều được sửa hàng có `unit='QA_IT'`; ĐH không sửa số của các phòng khác. Giờ xác nhận máy chủ và người xác nhận được giữ nguyên.

**Tổng và xuất:** Tổng một dòng chỉ được chốt khi đủ **5/5 cột**; nếu thiếu ghi dấu **~** và CHỜ XÁC NHẬN. Đề xuất 29C cho 1–29 người, 45C cho 30–45 người, trên 45 người cảnh báo BỔ SUNG XE (không tự điều xe). Ảnh PNG và PDF được dựng từ đúng cùng bản vẽ xem trước, có cả cột QA / IT và các dòng bổ sung. Chỉ tài khoản ĐH/ADMIN có nút phát hành ở tab BÁO CÁO, các phòng được xem nhưng không tự phát hành.

**Chú ý:** Tài khoản QA/IT hiện có phải được ADMIN gán vai trò QA hoặc IT tại mục Phân quyền Radar (không tạo tài khoản đăng nhập mới). Cần kiểm thử nhập/lưu trên tài khoản thực tế trước khi nghiệm thu chính thức.


## V2.5 – ĐĂNG KÝ, QUẢN LÝ TÀI KHOẢN DÙNG CHUNG VỚI RNS

**Nguồn đăng nhập:** Giữ nguyên **Supabase Authentication chung** của SAGSCXR-RNS và Radar. Không sử dụng username/password Firestore, không lưu mật khẩu trên trang QUẢN LÝ. Người dùng chỉ cần một email và một mật khẩu để đăng nhập hai website, với quyền nghiệp vụ mỗi hệ thống tách riêng.

**Tại QUẢN LÝ TÀI KHOẢN (chỉ ADMIN):**
1. **ĐĂNG KÝ TÀI KHOẢN MỚI:** Nhập email/họ tên/chọn một trong ĐH, PVSĐ, PVHK, KHO HÀNG, QA, IT, VIEWER, bấm **GỬI LỜI MỜI TẠO TÀI KHOẢN RNS**. Một Supabase Edge Function riêng `sagscxr-radar-register` xác thực phiên đăng nhập và kiểm tra ADMIN còn active. Function gửi email mời bằng Supabase Auth đến RNS `/secure.html`, tạo một Auth user, ghi `ops_members` theo quyền Radar và cấp RNS role `viewer` tối thiểu trong `sags_docs_members`. Khi có lỗi provision, function cố gắng thu hồi invite mới tạo; không chỉnh sửa tài khoản tồn tại.
2. **DANH SÁCH TÀI KHOẢN RNS DÙNG CHUNG:** ADMIN được xem và tìm trong danh sách Auth user đã tồn tại, trạng thái kích hoạt email, vai trò RNS và vai trò Radar. Nút **CHỌN CẤP QUYỀN** điền thông tin vào form cấp quyền ở dưới. Danh sách tải qua cùng Edge Function và chỉ cho ADMIN.
3. **TÀI KHOẢN RNS ĐÃ CÓ:** Tiếp tục dùng RPC `ops_assign_existing_account` để cấp/đổi quyền Radar. Không tạo user trùng, không đổi mật khẩu hay vai trò RNS của user sẵn có. `ops_disable_existing_account` chỉ khóa quyền Radar, không ảnh hưởng RNS.

**Phân quyền an toàn:** API quản lý tài khoản yêu cầu Supabase JWT và `ops_members.unit = 'ADMIN'` cùng `active=true`, không dựa vào dữ liệu vai trò do trình duyệt gửi. Không đưa service-role hoặc key bí mật vào file HTML/JS. Tài khoản quản trị Radar không thể tạo tài khoản ADMIN mới từ biểu mẫu. Nhân viên nhận lời mời phải kích hoạt qua email; không khẳng định thư đã đến hộp thư cho đến khi người dùng xác nhận. Nếu email đã có tài khoản RNS, ADMIN chuyển sang mục cấp quyền hiện có, không lập tài khoản thứ hai.

**Cách sử dụng:** Đăng nhập tài khoản ADMIN Radar → QUẢN LÝ → nếu nhân viên chưa có tài khoản, GỬI LỜI MỜI; nếu đã có tài khoản RNS, chọn từ danh sách hoặc điền email, CẤP QUYỀN RADAR. Sau khi kích hoạt, nhân viên đăng nhập Radar bằng cùng email và mật khẩu RNS.


## V2.6 – KHẮC PHỤC TAB ĐIỀU HÀNH TRỐNG, KHÔI PHỤC BẢNG NHẬP XE GIAO CA ĐH

- **Nguyên nhân:** Từ V2.4, module tổng quan cũ `SagsUIV19.renderHome` không được gọi trong vòng đời đăng nhập và tải ngày; module bảng xe `SagsShuttleGridV24.setUnit` cũng không được khởi tạo. Giao diện trống là lỗi nối module, không phải thiếu quyền Supabase.
- **ĐIỀU HÀNH:** Khi tài khoản ĐH đăng nhập, khởi tạo dashboard với các ô chuyến đến, chuyến đi, đỉnh Radar, quy trình Dự báo Lần 1/Lần 2, tình trạng nguồn lực theo phòng và nút xem báo cáo. Khi chọn ngày hoặc tải lại dữ liệu, dashboard tự làm mới.
- **Xe giao ca:** Bảng nhập 5 cột ĐH, PVSĐ, PVHK, KHO HÀNG, QA/IT được khởi tạo ở tab ĐIỀU HÀNH ngay sau khi đăng nhập; tài khoản ĐH chỉ nhập cột ĐH. Mỗi khung giờ có nút + dòng bổ sung, lưu và xác nhận ngay trên đúng hàng. Khi tải ngày mới bảng tự nạp dữ liệu đúng ngày.
- **Ổn định:** Nếu riêng phần tổng quan lỗi hiển thị, hệ thống không chặn khởi tạo bảng xe. Đã thêm kiểm thử vòng đời cho role ĐH, QA, IT và đường đi dự phòng. Không thay đổi schema, dữ liệu, quyền RNS hoặc quyền ghi Supabase.


## V2.7 – Xóa giờ xe thừa an toàn, cảnh báo thiếu thông tin màu đỏ, đồng nhất file xuất

**Bảng xe giao ca:** Trong cột '+' cạnh giờ xe có thêm nút **× màu đỏ** dành cho mốc giờ **người dùng tự thêm** và các dòng **Bổ sung 1, 2...**. Giờ gốc 10 mốc theo ảnh không thể xóa. Khi bấm ×, ứng dụng yêu cầu xác nhận; máy chủ kiểm tra đúng ngày, chiều, giờ, dòng, vai trò người dùng. Nếu chưa có dữ liệu hoặc **chỉ có số liệu do phòng mình đã xác nhận**, có thể xóa; nếu phòng khác đã nhập, hệ thống từ chối để không xóa dữ liệu của phòng đó. ADMIN không xóa hàng đã có số liệu. Tài khoản VIEWER không có quyền xóa. RPC `ops_remove_shuttle_addition` thực thi kiểm tra bằng Supabase server-side, không thực hiện xóa trực tiếp từ trình duyệt.

**BÁO CÁO – CẢNH BÁO MÀU ĐỎ:** Có khối riêng phía trên BÁO CÁO tự tải dữ liệu theo ngày. Kiểm tra **từng đơn vị trong 5 cột** của hai chiều xe, kể cả dòng bổ sung, hiển thị thiếu theo phòng/chiều/giờ; ngoài xe, kiểm tra **PVSĐ bốc xếp/lái GSE theo ca**, **PVHK đội đến/đi theo ca**, **GSE khả dụng đã xác nhận**, và **Kho Hàng có kế hoạch KG/PCS/giờ hàng sẵn sàng**. Nếu chưa có kế hoạch cargo thì báo **chưa nhận kế hoạch hoặc chưa xác nhận không phát sinh**, không tự kết luận có hàng. Ghi rõ ô trống ≠ 0. Các dòng chưa đủ dữ liệu có **màu đỏ** trong xem trước và Word Dự báo Lần 1. Khi ngày đổi hoặc bấm XEM TRƯỚC, cảnh báo được tải lại.

**Ảnh/PDF XE GIAO CA:** Cùng một Canvas dựng giao diện xem trước và tải ảnh PNG, không dùng hai mẫu. PDF cho ngày bình thường được tạo theo **đúng tỷ lệ trang ảnh gốc** nhằm hạn chế co kéo/khác bố cục, số hàng nhiều thì chia trang. Dòng nào chưa đủ 5 đơn vị xác nhận có chữ màu đỏ; chỉ có xe 29/45 chỗ, không tạo xe cỡ khác. Logo SAGS giữ nguyên file gốc EREPORT. Mọi nút xuất tập trung tại BÁO CÁO, chỉ ĐH/ADMIN được phát hành.

**Nghiệm thu:** Đã thêm kiểm thử tự động về phân quyền và xóa mốc tự chọn, chuẩn hóa các tình huống missing QA/IT, hàng bổ sung và số 0 đã xác nhận. Cần thử trực tiếp trên tài khoản thực tế để xác nhận hiển thị/thiết bị.


## V3.11 – TỐI GIẢN NHẬP BÁO CÁO & XE GIAO CA (31/10/2026)

**Nhập báo cáo điều hành D+1:** Vào đúng phòng ở thanh bên. Khối "Dữ liệu tự lấy từ lịch bay" chỉ để xem số cặp chuyến, bãi đã có nguồn và số chuyến charter; không nhập lại lịch/STA/STD, bãi đỗ hoặc khung cao điểm. Nhập quân số ở bảng 2 ca, các vai trò chính ở trên; mở "Nhóm nhân sự bổ sung" nếu cần. Với PVSĐ, chỉ khai báo thiết bị mới hỏng/hạn chế/phục hồi hoặc số GSE khả dụng cần điều chỉnh; nhóm điều chỉnh GSE là tùy chọn. Với PVHK chỉ thêm phương án quầy/gate hoặc khách đặc biệt có nguồn. Với Điều hành chỉ thêm cập nhật AOC, yêu cầu riêng của hãng/charter và vấn đề xin ý kiến. Với QA/IT chỉ nhập an toàn/FOD/thời tiết/tồn tại có ảnh hưởng. Khối nhận định bổ sung được thu gọn; chỉ mở khi cần ghi ngoại lệ. **Không tự coi dữ liệu trống là 0 hoặc đã xác nhận đủ nguồn lực.**

**Kho hàng:** Trong "Hàng đi đã được Kho xác nhận", nhập mỗi chuyến một dòng (số hiệu chuyến, booking KG, PCS nếu có, giờ hàng sẵn sàng). Chọn **+ THÊM CHUYẾN CÓ HÀNG** để nhập nhiều chuyến; bấm **LƯU & XÁC NHẬN PHÒNG** một lần. Dòng hoàn toàn trống không được hiểu là không có hàng. Không tự suy đoán booking. Phân biệt nhóm 100–200 kg, dưới 2,5 tấn và từ 2,5 tấn trở lên theo xác nhận của Kho và thỏa thuận hiện hành. Các dòng đã lưu được tải lại để chỉnh khi cần.

**Xe giao ca:** Thanh bên **XE GIAO CA** hiển thị hai chiều xe, giờ chạy, 4 cột số người ĐH/PVHK/PVSĐ/QA & IT và cột tổng; **không hiển thị gợi ý xe/ảnh xe trong khu vực nhập**. Mỗi phòng nhập cột của mình, ô trống = chưa xác nhận, 0 = đã xác nhận không có người, ký hiệu ~ ở tổng = chưa đủ 4 phòng. Bấm **LƯU TẤT CẢ THAY ĐỔI** sau khi nhập cả hai chiều. Chức năng thêm giờ xe có lý do và quản lý giờ bổ sung vẫn nằm trong phần có thể mở. Bảng xuất PNG/PDF vẫn thể hiện gợi ý xe và hình xe minh họa **đã thu nhỏ**; ảnh xem trước và bản xuất dùng cùng nguồn tạo ảnh.

**Mốc xe đúng:** NHA → CXR: 07:00, 17:30, 19:30. CXR → NHA: 16:30, 18:30 trong ngày khai thác và 02:00, **08:15 ngày hôm sau**. Không có chuyến 08:30 trong ngày. 08:15 vẫn ghi "08:15" (không hậu tố +1), có nhãn "NGÀY HÔM SAU" để phân biệt. Dữ liệu 08:30 trùng của ngày khai thác 01/11/2026 được xóa có điều kiện sau khi xác nhận 08:15 ngày hôm sau đã có cùng số người của từng bộ phận. Dữ liệu xe thực có và giờ bổ sung khác không bị thay đổi.

## V3.12 – DIỄN GIẢI ĐÚNG CÁC CÔNG ĐOẠN PHỤC VỤ HÀNH KHÁCH (31/10/2026)

- Trong **báo cáo dự báo điều hành Lần 1, Lần 2**, không dùng câu PVHK chung chung “bố trí người đón, tiễn khách” như thể đó là toàn bộ nhiệm vụ. Phải diễn đạt đủ **phân công nhân sự làm thủ tục tại quầy check-in**, **phục vụ/kiểm tra thẻ lên tàu và hướng dẫn khách tại cửa ra tàu bay (gate/boarding)**, **đón khách chuyến đến và tiễn khách chuyến đi tại tàu bay**. Mô tả theo **lịch từng chuyến và từng công đoạn**, không tự nhận định đủ người khi thiếu dữ liệu xác nhận.
- Khi có **khung cao điểm, nhiều chuyến chồng lấn hoặc quay đầu ngắn**, PVHK phải **rà soát, điều tiết nhân sự giữa các vị trí** trên cơ sở quân số thực tế và các công đoạn đang triển khai; không đề nghị điều chuyển người khỏi quầy/gate/tàu bay khi chưa hoàn tất nhiệm vụ.
- Khi có **thay đổi STA/STD, bãi đỗ, gate hoặc giờ boarding**, báo cáo thể hiện việc PVHK điều chỉnh kế hoạch nhân sự tại quầy làm thủ tục, cửa boarding và tàu bay; ĐH theo dõi, phối hợp các đơn vị liên quan. Chỉ kết luận bố trí đủ/thiếu khi nguồn nhân sự, định mức và phân bổ theo giờ được xác nhận.
- **Bản xem trước, xuất Word/PDF dùng cùng nguồn báo cáo**; các đoạn phân tích Lần 2 về cao điểm/tàu thân rộng/boarding giữ nguyên mô tả công đoạn đầy đủ, không bị cắt thành câu thiếu nhiệm vụ. Ghi chú do người dùng xác nhận/biên tập thủ công vẫn được ưu tiên.
- Không thay đổi công thức tính giờ cao điểm, định mức phục vụ, dữ liệu chuyến bay, dữ liệu xe hoặc quyền nghiệp vụ ở phiên bản này.

**Ví dụ câu báo cáo chuẩn:** “PVHK chủ động sắp xếp nhân sự làm thủ tục hành khách tại quầy check-in, phục vụ tại cửa ra tàu bay (gate/boarding), đón khách chuyến đến và tiễn khách chuyến đi tại tàu bay theo lịch từng chuyến; trong giờ cao điểm rà soát điều tiết người theo công đoạn, không rút nhân sự khỏi vị trí vẫn đang phục vụ.”


## V3.13 – XUẤT PDF BÁO CÁO TRÊN KHỔ A4 DỌC (31/10/2026)

- Vào **BÁO CÁO TGĐ** hoặc mục **Báo cáo điều hành D+1**, tạo/xem lại bản dự báo Lần 1 hoặc Lần 2, sau đó chọn **XUẤT PDF**. File PDF báo cáo sử dụng **A4 dọc (210 × 297 mm)**, có lề khoảng **11 mm**, số trang ở cuối từng trang; nội dung được dàn riêng để dễ đọc, không ép nguyên bảng ngang thành một trang dọc.
- Tiêu đề và nội dung được thu gọn ở mức khoảng **10–13 pt**, phần bảng khoảng **8–9 pt**; các cột có độ rộng theo loại bảng (kiểm soát 10 nội dung, cao điểm, phối hợp), ưu tiên cột phương án và nội dung dài. Chữ được tự xuống dòng trong ô; **không cắt bỏ số liệu, nhận định, phương án hoặc thông tin chưa xác nhận** chỉ để tiết kiệm diện tích.
- Khi bảng dài sang trang tiếp theo, **lặp lại hàng tiêu đề**. Nếu một dòng bảng dài hơn phần còn lại của tờ giấy, dòng được tiếp tục ở tờ sau, vẫn đủ toàn bộ nội dung; không kéo dài khỏi lề in. Trang có số thứ tự **TRANG x/y**.
- Bản **Word vẫn giữ định dạng cũ** và dữ liệu gốc không bị chỉnh sửa. PDF xe giao ca (xuất từ ảnh xe) **tiếp tục theo định dạng riêng**, không bị chuyển thành báo cáo dọc. Mẫu PDF báo cáo Radar dùng chung bộ xuất báo cáo cũng được canh theo giấy dọc.
- Nếu PDF có nhiều trang hơn trước, đó là vì chữ phải giữ cỡ đọc được và không được cắt nội dung; không đặt mục tiêu ép tất cả thông tin lên một trang.


## V3.14 – HIỂN THỊ QUÂN SỐ ĐH, PVHK, PVSĐ TRONG BÁO CÁO (31/10/2026)

- Khi **ĐH, PVHK, PVSĐ** nhập và xác nhận nhân sự tại không gian làm việc, hệ thống lưu từng số người vào **ops_staff_capacity** theo ngày khai thác, đơn vị, vị trí công việc, ca sáng/đêm. Người dùng **không phải nhập lần thứ hai tại mục báo cáo**.
- Chọn **BÁO CÁO TGĐ** hoặc **Báo cáo điều hành D+1 → TẠO/CẬP NHẬT BẢN XEM TRƯỚC**. Báo cáo **Lần 1 và Lần 2** tự đọc lại dữ liệu nhân sự trực tiếp theo đúng ngày trong kho dữ liệu mỗi lần lập/xuất, không dùng bảng nhân sự trong bộ nhớ chưa được làm mới.
- Ngay trong **mục II – Bảng kiểm soát**, sau bảng 10 nội dung có **bảng CHI TIẾT QUÂN SỐ ĐÃ XÁC NHẬN**: ĐH, PVHK, PVSĐ → từng vị trí công việc → ca sáng → ca đêm. Hiển thị đầy đủ trong màn hình, xuất Word, xuất PDF A4 dọc. **0 người là số đã xác nhận**, không được đổi thành trống. Không có dữ liệu cho một ca thì ghi **CHỜ XÁC NHẬN**.
- Phân biệt 2 trạng thái: **ĐÃ XÁC NHẬN QUÂN SỐ** nghĩa là số người thực tế đã được phòng lưu; **CHƯA ĐÁNH GIÁ ĐỦ/THIẾU** nghĩa là chưa có kết luận nhân sự đáp ứng định mức/nhu cầu. Không dùng trạng thái PENDING của đánh giá đủ/thiếu để ẩn số người đã xác nhận.
- Với **PVSĐ**, các nhóm bốc xếp, lái GSE, lái Cobus, SKYONE, hành lý nhà ga là **các con số theo vị trí**; không cộng cơ học thành tổng số người độc lập do có khả năng kiêm nhiệm. Các dòng khung giờ SKYONE đặc biệt không được cộng trùng với số SKYONE ca sáng/đêm trong bảng chính.
- **Nếu dữ liệu không hiển thị**, kiểm tra ngày khai thác đã chọn; nếu báo cáo báo lỗi tải quân số thì kiểm tra kết nối/đăng nhập, không được tự suy đoán rằng các phòng chưa gửi.
- Báo cáo Lần 2 **không được rút ngắn phần nhân sự** để chèn ghi chú check-in, gate, boarding. Nhận định nghiệp vụ riêng vẫn hiển thị tại mục phù hợp.


## V3.15 – QUÂN SỐ THỰC TẾ, KHÔNG TỰ ĐÁNH GIÁ ĐỦ/THIẾU; TÙY CHỌN ẨN CẢNH BÁO TRONG PDF

- Mục **Nhân lực khai thác** trong báo cáo Lần 1/Lần 2 chỉ thể hiện **số người đã xác nhận** theo bộ phận, vị trí và ca sáng/đêm. Báo cáo không ghi “đủ”, “thiếu”, “đảm bảo”, “chưa đảm bảo”, “chưa đánh giá đủ/thiếu” hoặc tự so sánh tổng quân số với nhu cầu. Việc xác định đủ hay thiếu nhân sự là nghiệp vụ riêng và chỉ thực hiện khi có định mức/thỏa thuận được xác nhận, không suy đoán từ số liệu ca.
- Các nhóm PVSĐ có thể kiêm nhiệm; bảng quân số không cộng các vai trò thành tổng người độc lập khi chưa kiểm tra trùng. Dữ liệu nhân sự đã xác nhận không bị thay đổi.
- **Xuất PDF báo cáo:** phía trên báo cáo chính hoặc trong mục **Báo cáo điều hành D+1** có ô **“Ẩn thông tin chưa xác nhận khi xuất PDF”**, được tích sẵn. Khi tích, khối **“THÔNG TIN CHƯA XÁC NHẬN – YÊU CẦU CÁC ĐƠN VỊ BỔ SUNG”** (ví dụ cảnh báo GSE hoặc KG/PCS/giờ Kho hàng) chỉ được ẩn khỏi file PDF, không xóa dữ liệu, không làm biến mất khối này ở màn hình xem trước và không áp dụng cho bản Word.
- Nếu cần bản PDF đầy đủ cả các cảnh báo chờ bổ sung, **bỏ tích ô này trước khi chọn XUẤT PDF**. Cả hai chế độ vẫn giữ đầy đủ số liệu lịch bay, nhận định, phương án và bảng quân số.
- Xuất PDF vẫn dùng A4 dọc theo V3.13; không tác động xuất ảnh/PDF xe giao ca, kết quả Radar hoặc dữ liệu lịch bay.


## V3.16 – BÁO CÁO LẦN 2 TỰ HOÀN THIỆN TỪ LỊCH ĐÃ DUYỆT

**Luồng thực hiện:** Mở LỊCH BAY/EXCEL → tải file có đủ ARRIVAL và DEPARTURE → kiểm tra dữ liệu → chọn **DUYỆT VÀ LƯU LẦN 2**. Sau khi máy chủ xác nhận lưu, ứng dụng **tự dựng lại bản xem trước báo cáo** và **đồng bộ Báo cáo TGĐ trong workspace**, không cần nhập lại số liệu các phòng. Lần 1 không bị ghi đè và được dùng làm mốc đối chiếu.

**Quy tắc nhận định và trình bày:**
- Báo cáo Lần 2 sử dụng **đúng lịch, giờ STA/STD, bãi đỗ, gate, booking, tàu thân rộng, charter/ferry và các xác nhận của đơn vị đang lưu theo ngày**. Không lấy bãi ngày trước hoặc tự tạo giờ boarding. Booking không được coi là PAX thực đi.
- Mục I: thể hiện đối chiếu số lượt đến/đi **Lần 1 → Lần 2** theo số liệu từng snapshot; chỉ thêm so sánh ngày liền trước nếu có số liệu ngày đó được xác nhận, không chèn câu “chưa có dữ liệu ngày trước” làm kết luận chính khi đã có Lần 1.
- Mục II gồm **đủ 10 nội dung** với nhận định theo chứng cứ. Vị trí đỗ ghi số hồ sơ tại K1 (31–37, 51–55), K2 (38–42), K3 (56–71) và khung cao điểm liên quan; **PVSĐ là bộ phận trao đổi với ATC và tập kết phương tiện, thiết bị trước khi tàu bay lăn**. Phần nhân sự giữ quân số đã xác nhận và có bảng theo vị trí/ca; booking PVHK là thông tin tổ chức quầy, gate và đón/tiễn khách, không thay thế quân số, không tự kết luận đủ/thiếu theo định mức.
- Kho Hàng: nếu có KG booking đã nhập thì nêu rõ chuyến, KG và nhóm khối lượng có căn cứ; **không đánh giá bản báo cáo là chưa hoàn thiện chỉ do PCS hoặc ready-by đang trống**. Thông tin thực sự thiếu vẫn giữ trạng thái riêng tại nơi kiểm tra nguồn, không tự suy đoán. Cảnh báo có thể ẩn riêng trong PDF bằng tùy chọn từ V3.15.
- Các nội dung **an toàn, tồn tại và trang thiết bị** dùng ghi chú đã được đơn vị xác nhận nếu có; nếu không có ghi chú, chỉ trình bày nhiệm vụ theo lịch, không tự viết như đã xảy ra sự cố, và không khẳng định “không có tồn tại” khi chưa có nguồn.
- Không cắt câu bằng ký tự “…” hoặc các ngưỡng 155/225/290/460 ký tự khi dựng báo cáo Lần 2. Cả 3 khung cao điểm chọn lọc được giữ đầy đủ; Word/PDF theo bản xem trước. PDF tiếp tục A4 dọc. Các nội dung người dùng đã chỉnh và lưu trong kiểm soát báo cáo **được giữ ưu tiên**, không bị nhận định tự sinh ghi đè.
- Nếu file lịch Lần 2 thật sự thiếu dữ liệu bắt buộc, giữ cảnh báo kỹ thuật ở khâu duyệt/lưu và thông tin chờ xác nhận riêng, không tạo dữ liệu giả để làm báo cáo trông hoàn chỉnh.

**Ví dụ kiểm tra dữ liệu nguồn 01/11/2026:** Lần 1: 40 đến, 37 đi. Lần 2: 39 đến, 36 đi; 40 hồ sơ có bãi (K1 23, K2 6, K3 11), 36 chuyến đi có gate, 35 có booking, chưa có giờ boarding trong nguồn; Kho hàng đã lưu KG cho 9 chuyến. Những kết quả này là ví dụ kiểm tra tại thời điểm phát triển, không đóng cứng vào các ngày sau.


## V3.17 – QUÂN SỐ PVSĐ HIỂN THỊ GỌN TRONG MỘT Ô

- Khi vào **PHỤC VỤ SÂN ĐỖ → 01 · QUÂN SỐ THEO CA**, số liệu PVSĐ đã nhập và lưu được hiển thị trong **một khối/ô tóm tắt**, theo đúng thứ tự: **PVSĐ – PVHLNG – BỐC XẾP PVSĐ – SKYONE**. Mỗi nhóm hiển thị **Sáng x người / Đêm y người**; không trải năm nhóm thành nhiều dòng trên giao diện mặc định.
- **PVSĐ**: lấy tổng quân số theo ca đã được phòng xác nhận tại hồ sơ đơn vị; **PVHLNG**: nhóm Hành lý nhà ga; **BỐC XẾP PVSĐ**: bốc xếp tại tàu; **SKYONE**: bốc xếp thuê ngoài. Không suy diễn hoặc cộng ba nhóm còn lại thêm vào tổng PVSĐ do có thể nằm trong tổng đã nhập.
- Các ô nhập chi tiết về **Bốc xếp, Lái xe GSE, Cobus, SKYONE, PVHLNG** được giữ nguyên trong phần **NHẬP / CHỈNH SỬA QUÂN SỐ CHI TIẾT**. Nếu đã có số liệu, phần này **mặc định đóng**; bấm để mở ra chỉnh sửa. Nếu chưa có số liệu, phần này **mở sẵn** để nhập mới.
- Trong **BÁO CÁO LẦN 1/LẦN 2**, bên dưới bảng nhân lực của ĐH và PVHK, toàn bộ PVSĐ được trình bày **trong đúng một ô thuộc một hàng duy nhất**, với cùng bốn nhóm PVSĐ/PVHLNG/BỐC XẾP PVSĐ/SKYONE và đủ ca sáng, ca đêm. Phần nhập liệu, báo cáo Word và PDF sử dụng chung dữ liệu đã xác nhận.
- Số **0 người** là dữ liệu đã xác nhận và phải hiện là 0; phần chưa lưu/không xác nhận hiển thị **CHỜ XÁC NHẬN**, không suy đoán từ tổng ca hoặc nhóm khác.
- Định dạng hiển thị này không xóa hay sửa dữ liệu PVSĐ đã lưu, không thay đổi các cảnh báo/công thức Radar, và không đánh giá đủ/thiếu nhân sự. Để sửa số người, mở chi tiết và bấm **LƯU & XÁC NHẬN PHÒNG** như trước.


## V3.18 – NHÂN SỰ ĐH / PVHK / PVSĐ: MỖI PHÒNG MỘT HÀNG, HAI Ô CA SÁNG & CA TỐI

- Trong **BÁO CÁO LẦN 1 / LẦN 2** (và bản PDF/Word xuất từ phần Báo cáo TGĐ), bảng quân số có **ba hàng ĐH, PVHK và PVSĐ**, với các cột **Bộ phận | CA SÁNG | CA TỐI**. Một phòng không bị tách nhiều dòng theo vị trí.
- **ĐH:** ô CA SÁNG chứa quân số Điều phối ca sáng; ô CA TỐI chứa Điều phối ca tối.
- **PVHK:** ô CA SÁNG chứa **Đội đến: x người · Đội đi: y người**; ô CA TỐI chứa **Đội đến: a người · Đội đi: b người**. Các số vẫn độc lập, chỉ gộp cách hiển thị trong mỗi ca, không tự cộng thành số nhân viên độc lập.
- **PVSĐ:** ô CA SÁNG có **PVSĐ: ... · PVHLNG: ... · BỐC XẾP PVSĐ: ... · SKYONE: ...**; ô CA TỐI có bốn nhóm tương tự lấy từ nguồn ca tối. **PVSĐ** là tổng phòng đã được xác nhận, các nhóm còn lại không cộng thêm một lần vào tổng.
- Trong màn hình **PVHK** và **Phục vụ sân đỗ**, phía trên có **hai ô CA SÁNG và CA TỐI**, mỗi ô gộp các nhóm tương ứng để xem nhanh. Khi đã lưu, các ô nhập chi tiết thu gọn phía dưới, mở bằng **NHẬP / CHỈNH SỬA QUÂN SỐ CHI TIẾT**; khi chưa có dữ liệu chi tiết, mục mở sẵn để nhập.
- Cột hiển thị **CA TỐI** vẫn sử dụng bản ghi **ca ĐÊM** đã lưu ở cơ sở dữ liệu, **không đổi khóa ca hoặc điều chỉnh giờ ca**.
- Giá trị **0** đã xác nhận hiển thị **0 người**; thiếu bản ghi thì ghi **CHỜ XÁC NHẬN**, không ước đoán từ tổng phòng. Các số lái xe GSE/Cobus và các vai trò khác vẫn được giữ trong mục nhập chi tiết, không bị xóa khỏi cơ sở dữ liệu; cũng không đánh giá đủ/thiếu quân số theo định mức.
- Ví dụ dữ liệu nguồn 01/11/2026: **PVHK sáng** Đội đến 16, Đội đi 43; **PVHK tối** Đội đến 16, Đội đi 59. **PVSĐ sáng** Tổng 50, PVHLNG 15, Bốc xếp 8, SKYONE 9; **PVSĐ tối** Tổng 51, PVHLNG 15, Bốc xếp 7, SKYONE 11. Đây là ví dụ kiểm tra, không cố định cho các ngày sau.


## V3.19 – QUÂN SỐ TOÀN PHÒNG ĐH · NHẬN ĐỊNH NGHIỆP VỤ · QUẢN LÝ TÀI KHOẢN

### Nhập nhân sự Phòng ĐH
- **Phòng ĐH → NHÂN SỰ PHÒNG ĐIỀU HÀNH:** hai ô **CA SÁNG** và **CA TỐI** là tổng quân số **toàn Phòng ĐH**. Điều phối/CO chỉ là một bộ phận; nằm ở mục **Phân bổ chi tiết (tùy chọn)**.
- Dữ liệu tổng phòng đã xác nhận không tự tính từ số Điều phối hoặc bị thay khi chỉnh số Điều phối. Bỏ trống là chưa xác nhận, số 0 có nghĩa đã xác nhận không có.
- Báo cáo Lần 1, Lần 2, Word và PDF ghi **ĐH – Nhân sự** (không ghi “Điều phối”) theo ca sáng/tối. PVHK và PVSĐ vẫn có hai ô như V3.18.

### Nhận định và phương án điều hành Lần 1 và Lần 2
- Biên tập mười mục từ **cặp chuyến đến–đi**, STA/STD, cao điểm 30 phút, ground time (đối chiếu quy ước VJ/9G/VU/AK/FD 30 phút, hãng Hàn Quốc 60 phút), A330/B777, khu bãi K1/K2/K3, booking khách, KG hàng, nhân lực và GSE đã xác nhận.
- Bố cục từng mục: **tình huống chuyến/khung giờ/bãi → nguy cơ có điều kiện → phương án và đúng đơn vị thực hiện**. Khi có thay đổi về số liệu, loại nguy cơ hoặc vị trí, câu chữ tương ứng thay đổi; không chèn cách diễn đạt ngẫu nhiên và không bịa dữ liệu để tránh lặp.
- **PVSĐ** chủ động bố trí thiết bị tại bãi trước tàu lăn, liên hệ **ATC** về thứ tự tàu và phép qua đường công vụ khi cần. **ĐH** theo dõi STA/STD, truyền đạt lịch và làm rõ yêu cầu hãng/charter. **PVHK** bố trí check-in, gate/boarding và phục vụ khách tại tàu bay; **Kho Hàng** xác nhận booking. Không mặc định STD là giờ giải phóng GSE.
- Các nhận định/phương án đã chỉnh và lưu thủ công tiếp tục **ưu tiên hơn nội dung tự sinh**. Lần 1 và Lần 2 dùng đúng snapshot và không ghi đè nguồn.

### Quản lý tài khoản dùng chung Manager / RNS (chỉ ADMIN)
- **Quản lý tài khoản → 3. Danh sách tài khoản**, tìm email hoặc họ tên và chọn **SỬA / RESET**.
- **4. CẬP NHẬT HỒ SƠ / ĐẶT LẠI MẬT KHẨU**: sửa họ tên, email (xác nhận lại email mới), đơn vị/quyền Manager, trạng thái đang cấp/khóa quyền. Chọn **LƯU CẬP NHẬT HỒ SƠ**, xác nhận các thay đổi. Quyền RNS không thay đổi; họ tên được đồng bộ sang hồ sơ RNS.
- **ĐẶT LẠI MẬT KHẨU TẠM**: máy chủ sinh mật khẩu ngẫu nhiên mạnh, chỉ hiển thị một lần để bàn giao riêng; nhân viên đăng nhập RNS và buộc đổi mật khẩu trước khi vào Manager. Đây là mật khẩu **dùng chung cả RNS và Manager**, không có chức năng xem lại mật khẩu cũ.
- Hệ thống không cho ADMIN tự sửa quyền của mình, không cho sửa tài khoản ADMIN Manager/RNS, không cho cấp ADMIN qua biểu mẫu. Quyền được kiểm tra tại máy chủ; không có service key trong trình duyệt, mật khẩu không lưu trong hồ sơ.
- Tài khoản khóa quyền hoặc chưa đủ điều kiện đổi mật khẩu trên RNS sẽ được báo kiểm tra thay vì reset tùy tiện. Nhân viên có thể cần đăng nhập lại sau khi đổi quyền.


## V3.20 – NHẬP QUÂN SỐ THEO TỔ/ĐỘI VÀ BOOKING HÀNG ĐI/HÀNG ĐẾN

### Quân số PVHK
- Hai khung **CA SÁNG** và **CA TỐI**. Mỗi khung có ba ô độc lập: **Cán bộ Phòng**, **Đội PVHK đi**, **Đội PVHK đến**.
- Không bắt buộc ca tối có Cán bộ Phòng; ô trống là chưa xác nhận, không tự điền 0. Không dùng tổng số đội để suy ra tổng biên chế Phòng.
- Ví dụ để kiểm tra giao diện (không tự lưu dữ liệu vào ngày khai thác): sáng 01/33/14; tối chưa xác nhận/33/15.

### Quân số PVSĐ (KTS)
- Mỗi ca có sáu nhóm: **Cán bộ Phòng**, **Đội PVSĐ**, **HLSĐ**, **HLNG**, **Đội PVTT**, **Xưởng SC**.
- HLSĐ nhập 2 số: **Chính / SKO**; HLNG nhập 2 số: **Chính / SKO**; PVTT nhập 3 số: **Chính / TC / SKO**. Các nhóm còn lại mỗi nhóm nhập 1 số theo ca. **SKO** là SKYONE; **TC** là tăng cường. Không gán nhân sự SKYONE tổng cũ vào từng nhóm khi chưa xác nhận.
- Ví dụ thử giao diện: sáng Cán bộ 1, Đội PVSĐ 18, HLSĐ 9+9 SKO, HLNG 11+4 SKO, PVTT 13+3 SKO, Xưởng SC 7; tối Cán bộ 1, Đội PVSĐ 16, HLSĐ 7+11 SKO, HLNG 10+4 SKO, PVTT 13+3 TC+3 SKO, Xưởng SC 0.
- Phần **Các nhóm nhập theo cấu trúc cũ / bổ sung** vẫn giữ được các số lái xe GSE/COBUS và SKYONE tổng từ phiên bản trước để chỉnh sửa; không tự cộng số này vào nhóm mới. Dữ liệu đã có trong DB không bị xóa.
- Phần báo cáo L1/L2 và Word/PDF vẫn giữ 3 hàng ĐH / PVHK / PVSĐ, 2 cột ca sáng/tối. Trong ô PVHK hoặc PVSĐ, hiển thị đầy đủ từng nhóm có số liệu và riêng SKO/TC. Không cộng trùng hoặc suy đoán quân số phòng.

### Booking Kho Hàng
- **Kho Hàng → BOOKING HÀNG HÓA** chia 2 bảng riêng **CHUYẾN BAY ĐI** và **CHUYẾN BAY ĐẾN**.
- Mỗi dòng: **Số hiệu chuyến | Booking | KG/TẤN | PCS | Giờ hàng sẵn sàng**. KG/TẤN là lựa chọn bắt buộc, hệ thống **chuyển tất cả về kg để lưu**; số lượng được cộng tự động riêng theo từng chiều.
- **Hàng đi**, dòng mới mặc định **TẤN**; **hàng đến**, dòng mới mặc định **KG**. Phải kiểm tra đúng đơn vị từng dòng, không suy ra đơn vị từ giá trị số. Khi đọc số cũ đã lưu theo KG, biểu mẫu có thể hiển thị từ 1.000 kg trở lên dưới đơn vị tấn nhưng không thay đổi giá trị gốc.
- Kiểm tra ví dụ người dùng gửi, chưa lưu vào dữ liệu thật: hàng đi VU1270 1 tấn; VJ730 2,5 tấn; VJ1782 1,5 tấn; VJ1774 1,5 tấn; VJ770 2,5 tấn; TW034 1,5 tấn. **Tổng hàng đi 10,5 tấn = 10.500 kg.** Hàng đến VJ731 500 kg; VJ1781 500 kg; VJ771 300 kg. **Tổng hàng đến 1,3 tấn = 1.300 kg.**
- Mỗi booking chỉ được ghi cho số hiệu chuyến có trong đúng chiều lịch bay của ngày đang nhập. Booking đã lưu trước đây được đối chiếu với số hiệu trong lịch để đưa về bảng đi hoặc đến; nếu không khớp, nằm trong mục **Không xác định được chiều chuyến**, không tự phân vào bảng nào.
- **PCS và giờ hàng sẵn sàng là tùy chọn**, không bị coi là “thiếu booking KG” khi chưa có nguồn. 0 kg chỉ hợp lệ khi Kho Hàng đã xác nhận thực sự.
- Phần báo cáo tách tổng hàng đi và hàng đến, ưu tiên phương án xe kéo/xếp hàng đi theo booking và ground time; đối với hàng đến, lập phương án dỡ, tiếp nhận và vận chuyển về kho. Không cộng hàng đến vào trọng lượng hàng đi.
- Bản V3.20 giữ nguyên cơ chế lưu Supabase theo số chuyến/ngày, không tự điền số liệu ví dụ và không thay đổi các dòng dữ liệu thật nếu chưa có thao tác lưu.


## V3.21 – CHUẨN BÁO CÁO ĐIỀU HÀNH DÀNH CHO BAN TGĐ

**Tham chiếu:** [HDSD_MANAGER_V3.21.md](HDSD_MANAGER_V3.21.md).

Từ bản này, báo cáo Lần 1 và Lần 2 được biên tập theo quy tắc: (1) chỉ dùng dữ liệu có nguồn xác nhận; (2) nêu đúng chuyến, khung giờ, bãi và nguy cơ trước khi giao phương án; (3) phân biệt PVSĐ và ĐH khi liên hệ ATC, điều chuyển thiết bị; (4) không suy đoán số GSE khả dụng, quân số đủ/thiếu, booking hay kết quả xử lý; (5) không tạo câu khác nhau bằng cách đảo từ ngẫu nhiên.

Nội dung 10 mục hiển thị thành các khối riêng; từng khối gồm **Nhận định – Phương án tổ chức phục vụ – Đơn vị thực hiện**. Phần cao điểm, phối hợp và các thẻ phân tích trên workspace cũng được dàn lại rõ hàng. Hai chú thích kỹ thuật về cơ cấu quân số và tên file nguồn Book4.xlsx được ẩn khỏi báo cáo nhìn thấy/Word/PDF, nhưng dữ liệu gốc không xóa. Các ghi chú đã chỉnh thủ công được giữ quyền ưu tiên.

Bộ mẫu được kiểm tra bằng 6 phiên bản nguồn L1/L2 ngày 31/10, 01/11 và 02/11/2026; cách viết phải phù hợp dữ liệu từng ngày, kể cả khi Lần 1 chưa có bãi, Lần 2 có tuyến K2/K3, ngày có booking hàng đi hoặc ngày thiếu xác nhận.


## V3.22 – BÁO CÁO GỌN ~2 MẶT A4 VÀ QUY ƯỚC CHARTER ##

- **Nội dung nghiệp vụ Lần 1/Lần 2 giữ theo bộ nhận định chuyên ngành V3.21**: dữ liệu chuyến, khung giờ 30 phút, bãi K1/K2/K3, cargo, quân số theo đội, GSE, trách nhiệm phối hợp. Nội dung đã được ĐH chỉnh thủ công vẫn được ưu tiên; không tự thay đổi dữ liệu gốc.
- **Trình bày trở lại dạng bảng gọn**, không dùng 10 khối riêng cao nhiều trang: các mục trong một bảng gồm **Nội dung | Nhận định trọng tâm | Phương án / Đơn vị thực hiện**; cao điểm và phối hợp cũng dùng bảng 3 cột. Quân số vẫn theo ca sáng/tối; không ẩn đội, booking hoặc thông tin đã xác nhận.
- Xuất PDF tối ưu khổ **A4 dọc**, thu gọn khoảng cách, độ cao biểu đồ và thử mức dàn trang tối ưu hướng đến **khoảng 2 trang** cho lịch bình thường. Không có cơ chế cắt bỏ lời nhận định hoặc dữ liệu chỉ để ép chính xác 2 trang: nếu nguồn có nhiều chuyến đặc thù/ghi chú dài, số trang có thể cao hơn để bảo toàn nội dung và độ đọc được. Word cũng theo A4 dọc với bảng và font gọn.
- **Ký hiệu `##`** ở đầu số hiệu chuyến là dấu nhận diện **CHARTER – chuyến thuê chuyến không thường lệ**. Khi nhập lịch, phần mềm bỏ tiền tố đó khỏi mã chuẩn để ghép cặp nhưng giữ `raw_no` và `charter=true` để nhận biết. Chuyến Charter **phục vụ bình thường theo lịch, đăng bạ, booking và thỏa thuận hiện có**, không được tự xếp là ferry, chuyến cần xác minh, hoặc phát cảnh báo nghiệp vụ chỉ vì `##`.
- Nếu nguồn nghiệp vụ của **một chuyến không phải Charter** xác nhận ferry thì đánh giá ferry độc lập theo trường dữ liệu đó, không suy ra ferry từ `##`. Cũng không mặc định mọi charter đều có yêu cầu đặc biệt; chỉ thực hiện nếu hãng thông báo yêu cầu cụ thể.
- Ví dụ `##QQE530` được nhận diện Charter; không tự hiện cảnh báo `Charter/Ferry chưa thống nhất`, không tự yêu cầu ĐH xác minh loại hình chỉ vì ký hiệu `##`.
- Đã giữ ẩn các chú thích kỹ thuật về nguồn quân số và tên file Excel trong bản trình Ban TGĐ; thông tin nguồn vẫn lưu trong hồ sơ để truy vết. Bộ kiểm thử hồi quy giữ các tình huống Lần 1/Lần 2 của 31/10, 01/11 và 02/11.


## V3.40 – Reset mật khẩu tài khoản dùng chung
ADMIN mở QUẢN LÝ TÀI KHOẢN, chọn RESET MK 123456 ngay trên hàng của tài khoản, xác nhận và nhập đúng email. Không yêu cầu quyền Manager/RNS đang hoạt động; không thay đổi quyền. Với tài khoản ADMIN hoặc tài khoản ngoài Manager, cần quyền ADMIN cả hai ứng dụng; email đích phải đã xác minh. Sau reset, người dùng đăng nhập RNS bằng mật khẩu tạm và đổi sang mật khẩu riêng trước khi dùng Manager. Không gửi mật khẩu tạm vào nhóm chat. Chỉ reset từng tài khoản khi cần, không reset hàng loạt. Chức năng tạo mới giữ mật khẩu ngẫu nhiên.


## V3.41 – Khôi phục đăng nhập
Sửa kiểm thử lệch phiên bản để GitHub Pages đóng gói thư viện Supabase đầy đủ. Sau cập nhật, tải lại trang nếu trình duyệt còn lưu bản cũ. Chức năng reset của V3.40 giữ nguyên.


## V3.42 – Đổi mật khẩu tạm ngay trong Manager
Đăng nhập email/mật khẩu tạm → nhập mật khẩu mới (8–128 ký tự, khác mật khẩu tạm) và nhập lại → LƯU MẬT KHẨU MỚI. Hệ thống xác thực lại bằng mật khẩu mới rồi vào màn hình làm việc nếu có quyền Manager. Không cần mở RNS. Có thể chọn QUAY LẠI ĐĂNG NHẬP để hủy; cờ yêu cầu đổi mật khẩu chỉ được xóa khi máy chủ xác nhận đổi thành công.


## V3.43 – Xóa xe giao ca bổ sung
ADMIN/ĐH chọn ngày khai thác, vào XE GIAO CA, bấm XÓA XE ngay dưới mốc bổ sung (không có nút ở giờ cố định). Lưu số liệu chưa lưu trước khi thao tác. Xác nhận xóa; hệ thống ghi nhật ký và loại mốc xe, số người liên quan khỏi dữ liệu xuất PNG/PDF. Không thể hoàn tác trực tiếp. Không xóa xe thực tế trong lần phát hành này.


## V3.44 – Xác nhận xóa xe bổ sung có số liệu
Bấm XÓA XE. Nếu đã có số liệu, hệ thống liệt kê đơn vị và số người, yêu cầu gõ XÓA. Nhập sai hoặc hủy không xóa. Số 0 đã xác nhận cũng là dữ liệu. Xe chưa có số liệu dùng xác nhận thông thường. Nếu có số liệu mới phát sinh, máy chủ từ chối xóa thiếu xác nhận và yêu cầu thao tác lại.


## V3.45 – Quân số theo ca trong báo cáo
Bổ sung dòng Kho hàng từ Nhân sự Kho hàng theo ca (mã WAREHOUSE_CARGO). Lưu & xác nhận phòng trước khi xuất. Các nhóm nhân sự trong mỗi ca được trình bày từng dòng trên báo cáo xem trước, Word và PDF. Chưa có dữ liệu hiển thị CHỜ XÁC NHẬN; giữ đúng số 0 đã lưu.


## V3.46 – Xuất báo cáo theo bản đang xem
Xem báo cáo đúng ngày trước khi xuất. Bấm Word/PDF sẽ sử dụng chính nội dung bản xem trước; nếu chưa có bản đúng ngày thì tạo bản xem trước trước khi xuất. Nếu vừa cập nhật dữ liệu, hãy bấm xem lại báo cáo để cập nhật nội dung trước khi xuất. Bảng quân số giữ màu xanh nhạt và cấu trúc như web; số trang có thể thay đổi theo khổ A4 và Word.


## V3.47 – Tên file xuất
Tên Word/PDF tự động là DỰ BÁO KHAI THÁC NGÀY DD.MM.YYYY theo ngày khai thác lịch bay. Dùng dấu chấm thay dấu gạch chéo để tên file hợp lệ. Nếu xuất lại cùng ngày, trình duyệt có thể thêm số thứ tự để tránh trùng file.


## V3.48 – Lưu và khôi phục
Nhập file LB đúng mẫu, chỉ thoát khi thông báo đã lưu và đọc lại được Lần 1. Ứng dụng lưu ngày/màn hình gần nhất theo tài khoản trên trình duyệt; dữ liệu nghiệp vụ nằm trên Supabase. Phòng bấm LƯU & XÁC NHẬN PHÒNG, đợi xác nhận đã lưu trên máy chủ. Nếu mạng lỗi, đồng bộ và kiểm tra trước khi nhập lại. Mobile mở MENU CHỨC NĂNG để chọn màn hình, bảng rộng vuốt ngang trong khung. Không tự lưu file Excel khác mẫu hoặc duyệt Lần 2.


## V3.49 – Xe giao ca mùa lễ
Mở XE GIAO CA hoặc link #shuttle. QA/IT có sẵn số mặc định ở 07:00 và 16:30 theo thứ; MĐ là mặc định, có thể nhập số khác và lưu. Nhạc lễ tự phát nếu được phép hoặc bắt đầu khi chạm màn hình; nút TẮT/BẬT NHẠC. Chỉ ĐH/ADMIN xuất GIF Giáng sinh hoặc PDF, tạm bỏ PNG. GIF không có âm thanh.


## V3.50 – Nhạc lễ hội mới
Nhạc không lời phối dance 138 BPM phát khi mở XE GIAO CA hoặc lần chạm đầu tiên nếu trình duyệt chặn tự phát. Nút TẮT/BẬT NHẠC giữ nguyên. GIF vẫn không chứa âm thanh.


## V3.51 – QA/IT và ảnh xe giao ca
Tất cả giờ xe khác 07:00 đi và 16:30 về mặc định QA/IT = 0, kể cả giờ bổ sung. MĐ là quy tắc hiển thị, số đã lưu luôn ưu tiên. GIF lễ hội mới có chữ đậm trên nền sáng và chuyển động trong khu vực trang trí riêng, không che số liệu.


## V3.52 – Nhạc xe giao ca
Mở màn hình Xe giao ca để nghe playlist nhạc bản thu sẵn; nếu điện thoại chặn autoplay, bấm BẬT NHẠC. Bấm ĐỔI BÀI để nghe bài tiếp theo. Tên bài và nguồn ghi ngay dưới lời chúc. Tắt nhạc được ghi nhớ; nhạc dừng khi rời màn hình. GIF không có âm thanh.


## V3.53 – Âm nhạc
Jingle Bells Cheerful Band là bài mở đầu mỗi lần vào Xe giao ca. Âm lượng trình phát 100%; âm lượng thực tế còn phụ thuộc cài đặt của thiết bị. Nút tắt nhạc và đổi bài giữ nguyên.


## V3.54 – Lịch sử báo cáo
Tạo bản xem trước (ĐH/ADMIN) để lưu nội dung vào máy chủ, hoặc bấm LƯU LỊCH SỬ. Mở mục LỊCH SỬ BÁO CÁO và chọn ngày/Lần để xem bản lưu, bấm TẠO / CẬP NHẬT để trở về bản hiện hành. Xuất Word/PDF sử dụng bản đang xem và tên ngày đúng trên bản. Phần tham chiếu 7 ngày chỉ phân tích dữ liệu lịch bay đã lưu và GSE được xác nhận, không thay thế xác nhận ngày mới.


## V3.55 – Gửi GIF xe giao ca qua Zalo
ĐH/ADMIN chọn ngày khai thác, bấm XUẤT & GỬI ZALO, kiểm tra nhóm nhận và ngày rồi xác nhận. Trình phát gửi GIF nguyên bản dưới dạng tệp đính kèm (Zalo có thể hiển thị tệp thay vì ảnh tự chạy). Chỉ báo ĐÃ GỬI khi bot xác nhận thành công; nếu chưa rõ kết quả, kiểm tra nhóm trước khi thử lại. Không tự gửi. Nếu bot chưa cấu hình, vẫn xuất GIF/PDF như trước.


## V3.56 – Thiệp Noel xe giao ca
Bản xuất GIF và gửi Zalo sử dụng mẫu cây thông có quà, viền vàng, lời chúc Giáng sinh. Hiệu ứng ánh sáng chậm khoảng 9 giây/chu kỳ, chỉ vùng trang trí chuyển động. Ngày và số liệu luôn theo ngày khai thác đã chọn.


## V3.57 – Xuất ảnh và gửi Zalo
Bấm XUẤT ẢNH & GỬI ZALO. Nếu đã cấu hình bot, xác nhận nhóm/ngày để gửi thẳng. Nếu chưa, trên thiết bị hỗ trợ chọn Zalo trong bảng chia sẻ file; nếu cần bấm CHIA SẺ FILE GIF một lần nữa. Trên PC không hỗ trợ chia sẻ file, GIF được tải xuống và thử mở Zalo Web; chọn nhóm rồi đính kèm file vừa tải qua Zalo Web/PC. Nếu popup bị chặn, dùng nút MỞ ZALO WEB. Chỉ tải GIF khi không muốn gửi. Không tự gửi bằng tài khoản Zalo cá nhân.


## V3.58 – TẢI ẢNH
Bấm TẢI ẢNH để tải GIF Giáng sinh theo ngày khai thác, sau đó gửi file thủ công qua Zalo Web hoặc Zalo PC. Không bật bảng chia sẻ và không tự gửi qua bot. XUẤT PDF giữ nguyên. Hướng dẫn gửi Zalo tự động các bản trước không còn áp dụng cho giao diện hiện tại.


## V3.59 – Lý do xe bổ sung
Khi thêm giờ xe, ghi rõ nhu cầu thực tế, đơn vị/chuyến bay liên quan nếu có, tối đa 220 ký tự. Không để trống. Lý do hiện tại dòng xe và trên GIF/PDF; sửa trong Quản lý giờ bổ sung rồi lưu. Máy chủ lưu vết tạo/sửa/xóa lý do, không ghi đè lịch sử. Dữ liệu cũ thiếu lý do phải bổ sung theo thực tế, không tự điền.


## V3.60 – Giao diện duy nhất
Sau đăng nhập chỉ sử dụng menu MANAGER mới. Các màn hình cũ không được mở lại khi đồng bộ, đổi ngày hay lỗi mạng. Khi chưa tải được dữ liệu, bấm Đồng bộ. Không thay đổi các biểu mẫu, dữ liệu hoặc chức năng xuất ảnh.


## V3.61 – Giao diện chữ lớn
Ô nhập đăng nhập và nghiệp vụ nền sáng chữ xanh đậm, kể cả tự điền mật khẩu. Menu, nhãn và nút tăng cỡ chữ; bảng rộng cuộn ngang trong khung. Không đổi nội dung hay bố cục file báo cáo xuất.


## V3.62 – Ảnh kế hoạch sản lượng
Nhập Excel lịch bay ngày mai theo quy trình hiện tại. Mở Báo cáo TGĐ, chọn XUẤT ẢNH KẾ HOẠCH SẢN LƯỢNG để tải PNG riêng. Tự lấy lịch ngày trước và cùng thứ tuần trước từ lịch sử. Các ngày thiếu nguồn không vẽ cột; ký hiệu — là thiếu căn cứ. Nếu lịch cũ mất dấu charter, dùng nguồn đã xác nhận có đủ thông tin để đối chiếu. Không tự tính tỷ lệ load khi thiếu config ghế.


## V3.63 – Khôi phục đăng nhập
Khi thư viện đăng nhập không tải được, hệ thống tự thử nguồn dự phòng; nếu mạng vẫn lỗi, bấm ĐĂNG NHẬP để thử lại. Không cần reset mật khẩu. Dữ liệu và chức năng ảnh sản lượng giữ nguyên.


## V3.64 – Booking trên ảnh sản lượng
Booking quốc nội đi sử dụng tỷ lệ giả định lập kế hoạch 75–85%, đổi mỗi ngày, ổn định khi xuất lại cùng ngày. Đây không phải tỷ lệ booking đã xác nhận; số khách thực tế trong lịch vẫn giữ nguyên và được nêu riêng khi đủ nguồn. Không dùng tỷ lệ giả định để ghi đè số khách hoặc xác nhận báo cáo chính thức.


## V3.65 – Câu thuyết minh theo mẫu ảnh
Giữ nguyên câu “Booking các chuyến bay QN đi trung bình … khách/chuyến, tương ứng load khách khoảng …% config.” và câu tăng/giảm so với hôm nay. Tỷ lệ load dự kiến có ghi chú riêng, số khách lấy từ nguồn; ô thiếu nguồn hiện —.


## V3.66 – Tổng quân số theo ca
Trong báo cáo TGĐ, PVHK và PVSĐ có dòng cộng theo nhóm ở mỗi ca. PVSĐ gồm các vị trí TC/SKO, không phải tổng nhân sự duy nhất nếu có người kiêm nhiệm. Ô thiếu xác nhận được ghi rõ; tổng tạm tính chỉ cộng các số đã xác nhận. ĐH và Kho hàng giữ số tổng đã xác nhận từ phòng.


## V3.67 – Nội dung gửi kèm ảnh
Mở Báo cáo TGĐ, chọn ngày lịch bay rồi xuất ảnh sản lượng. Bấm SAO CHÉP NỘI DUNG GỬI để sao chép câu theo mẫu, tự cập nhật ngày trên lịch bay và ngày liền trước, gửi cùng PNG qua Zalo. Không tự gửi.


## Báo cáo nhanh ca trực V1.1 (10/12/2026)
Mở BÁO CÁO NHANH CA TRỰC. Nhập ngày/ca/người báo cáo, 8 mục xác nhận và 10 tiêu chí trên cùng màn hình (hai cột trên PC rộng, một cột trên điện thoại). Mục 8 **Đánh giá / Dự báo khai thác** tự tổng hợp từ 10 tiêu chí; giữ yêu cầu nhận xét cho mọi tiêu chí Không phù hợp. Xuất Word (.docx) đủ 9 mục + 10 tiêu chí, hoặc PNG nhanh/đầy đủ. Không xuất PDF, Excel hoặc TXT báo cáo ca trực; JSON sao lưu/IMPORT và CSV lịch sử vẫn giữ nguyên. Thư mục WORD, ANH_BAO_CAO, JSON được tạo khi có quyền; nếu không có quyền, tải file và dùng liên kết Tải lại. Header thống nhất nền trắng và chữ xanh đậm. Không thay đổi dữ liệu Supabase hoặc các module khác. Repository phát triển: `sagsdieuhanh-lgtm/BAOCAOMANAGERONDUTY`.


## V3.68 – Báo cáo nhanh V1.2 dùng chung dữ liệu
Truy cập https://sagsdieuhanh-lgtm.github.io/BAOCAOMANAGERONDUTY/ và đăng nhập tài khoản MANAGER. Hai mục Báo cáo TGĐ và Báo cáo nhanh ca trực nằm cùng menu, không mở tab riêng. Báo cáo nhanh: nhập đủ dữ liệu, bấm LƯU LÊN HỆ THỐNG, chờ xác nhận ĐÃ LƯU MÁY CHỦ. Máy khác đăng nhập quyền DH/ADMIN, mở Lịch sử hoặc bấm Đồng bộ dữ liệu để xem bản mới nhất. Một ngày/ca có lịch sử phiên bản bất biến; nếu máy khác đã lưu bản mới, đối chiếu trước khi lưu lại, không ghi đè. Dữ liệu dùng chung Supabase với TGĐ nhưng lưu bảng riêng để bảo toàn nghiệp vụ. Bản nháp chỉ ở màn hình đang nhập; xuất JSON để giữ. IMPORT báo cáo JSON hoàn chỉnh cũ lên máy chủ; bản trùng yêu cầu xác nhận. Word/PNG và sao lưu JSON giữ nguyên. Không tự chuyển dữ liệu từ máy cũ nếu chưa IMPORT.


## V3.69 – Báo cáo Viber
Báo cáo Viber là mục riêng trên menu bên trái MANAGER, dành cho DH/ADMIN. Chọn ngày lịch bay, xuất ảnh kế hoạch sản lượng PNG và sao chép câu gửi kèm để gửi Viber. Hai chức năng được chuyển khỏi Báo cáo TGĐ; không thay đổi mẫu ảnh, câu báo cáo, nguồn lịch bay hay dữ liệu Supabase. Báo cáo TGĐ Word/PDF và Báo cáo nhanh ca trực giữ nguyên.


## V3.70 – 4 nhóm nghiệp vụ MANAGER
Menu bên trái chỉ còn 4 nhóm nghiệp vụ chính theo quyền: Báo cáo BTGĐ, Báo cáo Viber, Báo cáo nhanh, Xe giao ca. Trong Báo cáo BTGĐ có điều hướng nội bộ Tổng quan, Lịch bay, Nhập liệu từng phòng (hiện trạng xác nhận), Phân tích, Báo cáo và Cài đặt/quản trị theo quyền. Form nhập được thu gọn khoảng cách, giữ trường, quy trình lưu và nguồn dữ liệu. Không nhập trùng lịch bay; không thay đổi mẫu xuất hoặc Supabase. Báo cáo Viber giữ ảnh PNG và câu gửi kèm; Báo cáo nhanh và Xe giao ca giữ nghiệp vụ hiện có.

## V3.71 PREVIEW – E-REPORT và sao lưu nguồn
- Giữ nguyên 4 nghiệp vụ Manager, thêm E-REPORT cho DH/ADMIN. Dùng chung tài khoản Supabase. 5 mẫu 42.1, 42.3, 55.1, 54, BBBT: sử dụng nền và registry gốc, nhập ô, ký nháp, lưu từng lần và in bản nháp. 94/208 không có trong module.
- Đây là bản thử nghiệm hồ sơ nháp, chưa thay thế luồng E-REPORT đang khai thác: chưa triển khai đầy đủ tính tự động, crosscheck, xác nhận nghiệp vụ và phân quyền riêng từng chức danh.
- Sao lưu / Xem lịch sử: chọn ngày khai thác, tạo snapshot dữ liệu nguồn 27 nhóm, xuất JSON hoặc nhập lại chỉ đọc. Không ghi đè cơ sở dữ liệu. AD chỉnh giờ tự động (mặc định 08:15 giờ Việt Nam của ngày hôm sau). Cron Supabase lưu phiên bản ngay cả khi web đóng. Không xuất thông tin xác thực.
- Chrome/Edge PC: chọn thư mục bằng hộp thoại, cấp quyền đọc/ghi. Khi mở web và đăng nhập DH/ADMIN, tự đồng bộ bản sao lưu đã có về thư mục này. Tắt máy/trình duyệt thì không ghi trực tiếp ổ D; lần mở sau đồng bộ lại nếu còn quyền. Tệp đính kèm ngoài DB chỉ được lưu tham chiếu nếu có trong dữ liệu nguồn. 
- Build nội bộ V3.71; nhãn công khai V1.0 giữ nguyên theo quy ước hiện tại.

- 42.1/42.3: cuối bảng nhập nhanh giờ có ba cột The 1st, The 2nd, The 3rd trên một hàng ngang (giờ kết sổ lần 1–3, không phải Boarding). Chạm ô tích trực tiếp trên giấy để tích, chạm lần nữa để xóa dấu tích; giữ lựa chọn NIL trong nhóm nhập số liệu. Tự lưu cục bộ, giữ lịch sử.

- CHT QN nếu DEST chuyến đi (hoặc ORIG chuyến đến) thuộc danh mục sân bay Việt Nam: HAN SGN HPH CXR VDO DLI DIN BMV THD PXU VII TBB VDH UIH HUI VCA DAD PQC VCL VKG VCS CAH LTH SQH VTG PHA. DEST ngoài danh mục, mã hợp lệ về hình thức, phân loại QT. Thiếu chặng hoặc cờ charter chưa xác nhận thì không tự đoán. TQO là Mexico.

- Cơ chế PDF dùng chung bitmap với màn hình: trang hiển thị và ảnh trang PDF cùng nguồn. Dữ liệu nhập/tích/ký được cập nhật vào ảnh; lớp ô tương tác vẫn chạm được và không xuất vào PDF. Chờ dựng đủ trang mới xuất; không tự dùng bố cục khác nếu lỗi.

- BBBT: Thêm ảnh minh chứng (tối đa 12), tự thu nhỏ và lưu local. Nếu có ảnh thì PDF thêm trang ảnh đúng layout hiển thị; nếu không có thì giữ một trang gốc. Xóa ảnh chỉ tác động bản đang sửa, không xóa bản lịch sử.

## E-REPORT 5.99 — hiệu năng PC và nhập liệu offline

- Khi mở E-REPORT trên PC (từ 1024 px, chuột), thanh điều hướng MANAGER tự ẩn, dùng nút **‹ VỀ MANAGER** để quay lại trang chủ. Danh sách 7 mẫu vẫn giữ nguyên.
- Tab/Enter chuyển sang ô tiếp, Shift+Tab quay lại ô trước. Dữ liệu hợp lệ được cập nhật tức thời trên biểu mẫu; không chờ ghi đĩa khi chuyển ô. Đóng popup/Xong vẫn đợi lưu xong và báo lỗi nếu lưu thất bại.
- Trạng thái **ĐANG TỰ LƯU…** nghĩa là bản nháp đang chờ ghi cục bộ. Đợi **ĐÃ LƯU** trước khi đóng tab hoặc tắt máy. Không có thay đổi phân quyền, dữ liệu cũ hoặc quy trình hoàn tất offline/online.
- Khi nhập và cuộn, ưu tiên ô HTML; Canvas độ phân giải gốc được dựng lại sau khi ngừng thao tác, hoặc ngay khi xuất PDF. PDF vẫn dùng đúng bitmap biểu mẫu và chữ ký; không hạ chất lượng hoặc đổi tọa độ.
- Sau cập nhật, mở MANAGER khi có mạng một lần để bộ tài nguyên offline 5.99 sẵn sàng. Không xóa dữ liệu trang web/IndexedDB để cập nhật.



## V2.24 hotfix (Báo cáo nhanh V1.8) – Khôi phục và xem báo cáo nhanh
- Mở **Báo cáo nhanh → Lịch sử / IMPORT → IMPORT JSON**. Nhận cả JSON V32 và file FULL backup cùng tài khoản; giữ đủ từng phiên bản, bỏ qua bản trùng nội dung và thông báo dòng không hợp lệ. Bản lưu nằm trên trình duyệt của tài khoản đăng nhập, không sửa Supabase.
- Chọn **Xem / sửa** ở BẢN LƯU TRÊN MÁY. Lưu tạo bản chỉnh sửa riêng, không ghi đè bản gốc, xuất JSON/PNG như trước. Xóa dữ liệu trình duyệt sẽ làm mất kho local, nên giữ JSON nguồn. Nhập V32 lên máy chủ là nút riêng có xác nhận và kiểm tra xung đột; FULL không ghi vào máy chủ.
- Trong XUẤT – LƯU DỮ LIỆU, mở file FULL để truy soát: mặc định chọn ngày mới nhất có báo cáo nhanh, vẫn chọn được toàn bộ ngày khác. Khôi phục Ereport local là thao tác bổ sung riêng, không phải phục hồi toàn bộ Cloud; bản xem được mở ngay khi chọn FULL.
- Kiểm thử private ngày 25–28/12/2026: 49/52/55/58 phiên bản, 214 lượt đọc, 58 phiên bản không trùng; không đưa file thật lên GitHub, không ghi dữ liệu LIVE. CI dùng fixture mô phỏng.
