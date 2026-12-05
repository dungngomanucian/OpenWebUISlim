# Open WebUI

## Chạy hằng ngày trên Windows

Mở [http://127.0.0.1:8080](http://127.0.0.1:8080). Nếu giao diện đã mở được, bạn có thể dùng ngay. Nếu vừa khởi động lại Windows hoặc đã tắt WSL, thực hiện hai bước dưới đây.

### 1. Bật PostgreSQL trong Ubuntu WSL

Mở PowerShell và chạy:

```powershell
wsl -d Ubuntu -u root -- systemctl start postgresql@18-main.service
wsl -d Ubuntu -- pg_isready -h 127.0.0.1 -p 55432
wsl -d Ubuntu -- sleep infinity
```

Lệnh thứ hai phải báo `accepting connections`. Lệnh cuối giữ Ubuntu WSL hoạt động để PostgreSQL còn nhận kết nối từ Windows. Giữ nguyên cửa sổ này trong lúc dùng Open WebUI.

### 2. Bật Open WebUI

Mở **cửa sổ PowerShell thứ hai** và chạy:

```powershell
Set-Location 'D:\iVista\open-webui'
$env:PYTHONPATH = 'backend'
.\.venv\Scripts\python.exe -m open_webui serve --host 127.0.0.1 --port 8080
```

Khi thấy `Uvicorn running on http://127.0.0.1:8080`, mở địa chỉ đó trong trình duyệt. Để dừng Open WebUI, nhấn **Ctrl+C** ở cửa sổ thứ hai. Nếu cổng 8080 đang được ứng dụng dùng, mở giao diện đang chạy hoặc dừng phiên cũ trước khi chạy lại lệnh.

## Chuẩn bị khi chạy lần đầu hoặc khi cập nhật source

Dùng **Node.js 22**, **Python 3.12** và **uv**. Cấu hình trên máy này dùng database `openwebui_local` ở `127.0.0.1:55432`, đã bật pgvector. Sau khi PostgreSQL chạy, làm các bước sau trong PowerShell từ `D:\iVista\open-webui`.

### 1. Kiểm tra cấu hình database

Nếu đã có `.env`, giữ tệp đó. Nếu thiếu, chạy:

```powershell
if (!(Test-Path -LiteralPath .env)) { Copy-Item .env.example .env }
notepad .env
```

Trong `.env`, điền `DATABASE_URL` bằng tài khoản và mật khẩu PostgreSQL đã cấp. Ví dụ dưới đây dùng thông tin giữ chỗ. Mã hóa ký tự đặc biệt trong mật khẩu theo định dạng URL.

```dotenv
DATABASE_URL=postgresql://<ten_tai_khoan>:<mat_khau>@127.0.0.1:55432/openwebui_local
USE_SLIM=true
VECTOR_DB=pgvector
PGVECTOR_INITIALIZE_MAX_VECTOR_LENGTH=1024
```

Kích thước `1024` khớp bảng vector của database hiện tại và model `BAAI/bge-m3`. Nếu trỏ sang database khác đã có bảng vector, dùng kích thước đang có của bảng đó. `.env` được Git bỏ qua vì chứa mật khẩu.

### 2. Build giao diện và cài thư viện Python

```powershell
npm ci --force
npm run build
if (!(Test-Path -LiteralPath .venv\Scripts\python.exe)) { uv venv --python 3.12 .venv }
uv pip sync --python .venv\Scripts\python.exe --require-hashes backend/requirements-slim.lock
```

Sau khi hoàn tất, chạy lệnh ở mục **Bật Open WebUI**. Những lần chạy hằng ngày dùng lại `build` và `.venv` đã tạo. Trên database mới, Open WebUI tạo bảng khi khởi động. Tài khoản đăng ký đầu tiên là quản trị viên.

## Cấu hình LLM, embedding và rerank

Đăng nhập bằng tài khoản quản trị, vào **Admin Panel → Settings** rồi điền các mục sau:

| Dịch vụ | Vị trí | URL | Model |
| --- | --- | --- | --- |
| LLM | **Connections** → bật **OpenAI API** rồi chỉnh kết nối | `http://pub.ioit.science:13609/v1` | `google/gemma-4-26B-A4B-it` |
| Embedding | **Documents** → **Trình xử lý embedding** → **OpenAI** | `http://pub.ioit.science:13610/v1` | `BAAI/bge-m3` |
| Rerank | **Documents** → bật **Tìm kiếm Hybrid** → trình xếp hạng **External** | `http://pub.ioit.science:13615/v1/rerank` | `BAAI/bge-reranker-v2-m3` |

Nhập khóa của từng dịch vụ vào ô **API Key** rồi lưu. Nhập giá trị khóa, bỏ tiền tố `Bearer`. Với LLM và embedding, nhập Base URL kết thúc ở `/v1`. Rerank cần URL đầy đủ có `/v1/rerank`.

Sau khi lưu, mở chat mới, chọn **Gemma** và thử một câu chào. Để thử RAG, tải một tài liệu ngắn lên **Knowledge**, đợi lập chỉ mục rồi hỏi một câu có đáp án trong tài liệu. Nếu đổi model embedding, lập chỉ mục lại các tài liệu cũ.

Cấu hình lưu qua giao diện nằm trong PostgreSQL và được ưu tiên so với các giá trị mặc định trong `.env`. Với Gemma, `LEGACY_FUNCTION_CALLING_MODELS` bật chế độ gọi công cụ **Cũ**. Các URL trong bảng dùng HTTP. Khi triển khai qua mạng công cộng, dùng HTTPS trước khi gửi khóa API.

Tệp tải lên nằm ở `backend/data/uploads`. Giao diện hỗ trợ tiếng Việt và tiếng Anh. Chạy Python trong chat mặc định tắt và cần Jupyter bên ngoài nếu bật lại.
