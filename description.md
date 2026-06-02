Tôi muốn xây dựng một Chrome Extension sử dụng Manifest V3 và TypeScript.

Mục tiêu của extension là hỗ trợ kiểm tra việc đổi tên field response API sau khi hệ thống nâng cấp.

========================

1. CÔNG NGHỆ
   ========================

* Chrome Extension Manifest V3
* TypeScript
* HTML/CSS thuần
* Không sử dụng React, Angular hoặc framework frontend phức tạp
* Code theo hướng dễ bảo trì và mở rộng
* Cấu trúc project rõ ràng theo module/service

========================
2. YÊU CẦU CHỨC NĂNG
====================

Extension phải tự động bắt toàn bộ request/response API từ trình duyệt.

Phải hỗ trợ:

* fetch
* XMLHttpRequest

Sau khi nhận được response:

1. Lấy URL API
2. Đối chiếu với file mapping cấu hình
3. Nếu URL không nằm trong mapping thì bỏ qua
4. Nếu URL nằm trong mapping thì thực hiện kiểm tra response

========================
3. FILE MAPPING
===============

Mapping sẽ được lưu trong file JSON riêng.

Ví dụ:

```json
{
  "/api/v2/citizen/search": {
    "description": "Tra cứu công dân",
    "mappings": [
      {
        "oldPath": "fullName",
        "newPath": "citizenName"
      },
      {
        "oldPath": "$.data.phone",
        "newPath": "$.data.mobile"
      },
      {
        "oldPath": "$.data.address",
        "newPath": "$.data.permanentAddress"
      }
    ]
  }
}
```

Extension phải thiết kế để dễ dàng thay thế file mapping sau này.

========================
4. HỖ TRỢ 2 LOẠI PATH
=====================

4.1. Kiểu Field Name

Ví dụ:

```json
{
  "oldPath": "fullName",
  "newPath": "citizenName"
}
```

Nếu path KHÔNG bắt đầu bằng "$."

thì:

* Không coi là JSONPath
* Tìm kiếm đệ quy toàn bộ response
* Kiểm tra field có tồn tại ở bất kỳ vị trí nào trong JSON hay không

Ví dụ:

```json
{
  "data": {
    "person": {
      "citizenName": "Nguyen Van A"
    }
  }
}
```

Extension phải tìm được field citizenName.

========================
4.2. Kiểu JSONPath

Ví dụ:

```json
{
  "oldPath": "$.data.phone",
  "newPath": "$.data.mobile"
}
```

Nếu path bắt đầu bằng "$."

thì:

* Xử lý theo JSONPath
* Chỉ kiểm tra đúng vị trí được khai báo
* Không tìm kiếm toàn bộ JSON

Phải hỗ trợ:

```text
$.data.field
$.data.person.name
$.data[*].field
$.data[*].person.name
```

Có thể sử dụng thư viện JSONPath phù hợp.

========================
5. LOGIC KIỂM TRA
=================

Đối với mỗi mapping:

Kiểm tra:

* oldPath có tồn tại hay không
* newPath có tồn tại hay không

Quy tắc:

PASS:

* oldPath không tồn tại
* newPath tồn tại

FAIL:

* oldPath tồn tại
* hoặc newPath không tồn tại

Ví dụ:

oldExists = false
newExists = true

=> PASS

oldExists = true
newExists = true

=> FAIL

oldExists = false
newExists = false

=> FAIL

oldExists = true
newExists = false

=> FAIL

========================
6. GHI LOG
==========

Mỗi lần kiểm tra phải ghi log.

Thông tin log:

* Timestamp
* API URL
* Description của API
* oldPath
* newPath
* oldExists
* newExists
* PASS/FAIL
* Reason

Ví dụ:

```json
{
  "timestamp": "2026-06-02 15:00:00",
  "apiUrl": "/api/v2/citizen/search",
  "description": "Tra cứu công dân",
  "oldPath": "$.data.phone",
  "newPath": "$.data.mobile",
  "oldExists": true,
  "newExists": true,
  "status": "FAIL",
  "reason": "Old field still exists"
}
```

========================
7. LƯU TRỮ LOG
==============

Sử dụng:

chrome.storage.local

Yêu cầu:

* Lưu lịch sử các lần kiểm tra
* Không mất log khi refresh trang
* Có service riêng để quản lý log

========================
8. POPUP EXTENSION
==================

Tạo popup hiển thị:

* Tổng số API đã kiểm tra
* Tổng PASS
* Tổng FAIL
* Danh sách log gần nhất

Có khả năng lọc:

* PASS
* FAIL
* API URL

========================
9. EXPORT CSV
=============

Cho phép export toàn bộ log ra file CSV.

Ví dụ:

Timestamp,ApiUrl,OldPath,NewPath,OldExists,NewExists,Status,Reason

========================
10. THỐNG KÊ
============

Popup cần hiển thị:

* Tổng số request được kiểm tra
* Tổng số mapping PASS
* Tổng số mapping FAIL
* Top API bị FAIL nhiều nhất

========================
11. KIẾN TRÚC CODE
==================

Thiết kế rõ ràng theo module.

Ví dụ:

src/
├── background/
├── content/
├── popup/
├── services/
│   ├── ApiInterceptorService
│   ├── MappingService
│   ├── ResponseCheckerService
│   ├── LogService
│   └── CsvExportService
├── models/
│   ├── Mapping
│   ├── MappingRule
│   ├── CheckResult
│   └── LogRecord
├── utils/
│   ├── JsonPathUtil
│   ├── RecursiveFieldFinder
│   └── DateUtil

========================
12. CHẤT LƯỢNG CODE
===================

* TypeScript strict mode
* Interface đầy đủ
* Comment các phần quan trọng
* Xử lý lỗi khi response không phải JSON
* Xử lý lỗi khi JSONPath không hợp lệ
* Không làm crash extension khi API trả lỗi
* Dễ mở rộng để thêm loại rule mới trong tương lai

========================
13. KẾT QUẢ MONG MUỐN
=====================

Hãy sinh toàn bộ source code hoàn chỉnh cho project.

Bao gồm:

* manifest.json
* cấu trúc thư mục
* package.json
* tsconfig.json
* mã nguồn TypeScript
* popup UI
* cơ chế hook fetch/XHR
* cơ chế đọc mapping
* cơ chế kiểm tra response
* cơ chế lưu log
* cơ chế export CSV

Sau khi sinh code, hãy giải thích cách build, load extension vào Chrome và cách thay đổi file mapping.
